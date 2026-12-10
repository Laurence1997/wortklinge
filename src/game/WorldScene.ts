import { starWords } from '../core/mainline';
import { neighbours, SCENES, scenesOf } from '../data/world';
import { accentOf, applyTheme } from '../ui/theme';
import { setMusicMood } from './audio';
import { RED, redAsleep, redEligible } from '../core/redname';
import { OPINION, opinionEligible } from '../core/opinion';
import { elitePick, noteEliteRule, resetRhythm, rhythmDue, type ElitePick } from '../core/elite';
import { ELITE_RULES, eliteLabel } from '../core/eliteRules';
import { shuffle } from '../core/rng';
import { toast } from '../ui/feedback';
import Phaser from 'phaser';
import { kindOf, needsVerify, stageOf, type Stage } from '../core/srs';
import { now } from '../core/state';
import type { Word, ZoneId } from '../core/types';
import { fullForm, WORD_BY_ID, WORDS } from '../data/words';
import { has } from '../core/unlocks';
import { phraseCards, phraseWord } from '../core/combat';
import { mapPlate } from '../core/dedef';
import { SAYING_CFG, SAYINGS } from '../data/sayings';
import { FAMILIES } from '../data/families';
import type { Controller } from './controller';
import { DEFAULT_LOOK } from '../core/look';
import { generateMap, idx, isBlocked, T, MAP_H, MAP_W, TILE, walkableTilesIn, zonesOf, zoneAt, type MapData, type NpcId, type RegionId, type ZoneDef } from './map';
import { GLITCH, CHARM_W, setCharmTier, heroFramesKenney, dungeonTile, SHADE_RAMP, CHAR_RAMP, makeTextures, renderMapCanvas, PAL, BRIGHT, renderBrightMap, rawFigure } from './sprites';
import { bookTier } from '../core/gram/bands';
import { setProgress } from '../ui/loading';
import { NPC_TILE, isRestored, wordArt } from '../ui/icons';
import { artKey, monsterCanvas, type SheetId } from './monsterArt';
import { sfx } from './audio';
import { CONFIG } from '../core/config';
import { NodeNav } from './nodes';
import { sceneProgress } from '../core/sceneProgress';
import type { SpawnPick } from '../core/spawn';
import type { SceneDef } from '../data/world';
import { charRamp, mapRamp, mapShades, shadeRamp, type Ramp5 } from './palette';
import { REGION_DEF } from '../data/zones';
import { fieldPlatePref, placeFieldLabel, labelObstacles, placeZoneLabel, ZONE_LABEL_DEPTH, ZONE_LABEL_DEPTH_ROUTE, HUD_MAP_PX, TOP_BAR_MAP_PX, type Box } from './zoneLabels';

export interface MonsterEntity {
  uid: number;
  word: Word;
  kind: 'new' | 'due' | 'shadow';
  zone: ZoneId;
  isEcho: boolean;
  scripted?: 'loss' | 'trial';
  /** Rare (gold-rimmed) or 宝箱怪: flees at half HP / turn 3, drops an iron chest. */
  rare?: boolean;
  /** 挑战怪 (rev 342): from the scene's challenge pool. */
  challenge?: boolean;
  /** 残句 (0.5): a sentence monster carrying this short saying (no word nameplate). */
  phrase?: string;
  x: number;
  y: number;
  tx: number;
  ty: number;
  wait: number;
  container: Phaser.GameObjects.Container;
  label: Phaser.GameObjects.Text;
  teeth: Phaser.GameObjects.Text;
  marker: Phaser.GameObjects.Text;
  reveal: boolean[];
  stage: Stage;
  /** 小世界 (0.5): the scene this monster stands in. */
  node?: string;
  /** 野外精英 · 场景精英 (2026-11-23): the scene quiz it carries (its word is the first part's). */
  elite?: ElitePick;
  /** 红名怪 (81): rushes you on sight; `chasing` while it runs at you (contact starts the fight with its 结构魔). */
  red?: boolean;
  /** 开口表达观点 (121): throws out a claim before the fight. */
  opinion?: boolean;
  chasing?: boolean;
  /** The figure image (its own ref: the elite dress adds layers to the container). */
  body?: Phaser.GameObjects.Image;
  /** 精英外观 (1.0.76): outline and rune ring, built once. */
  eliteDress?: Phaser.GameObjects.GameObject[];
}

/** 精英外观 (1.0.76): elites stand 1.4× as big as other monsters, plates and marker move up with them. */
export const ELITE_SCALE = 1.4;
const ELITE_ORANGE = 0xff9a3c;
const plateTop = (m: MonsterEntity) => (m.elite ? -19 : -14);

const SPEED = 72;
const FONT = '"JetBrains Mono", "Courier New", ui-monospace, monospace';

/** The map's fog border (map.ts: 2 tiles, plus a ragged third) in world pixels, kept outside the camera. */
const FOG_EDGE = 3 * TILE;

export class WorldScene extends Phaser.Scene {
  ctrl!: Controller;
  /** 各区色调: this map's 5-step ramp, or null for the classic red (src/game/palette.ts). */
  ramp: Ramp5 | null = null;
  bright = false;
  map!: MapData;
  player!: Phaser.GameObjects.Sprite;
  monsters: MonsterEntity[] = [];
  keys!: Record<string, Phaser.Input.Keyboard.Key>;
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  moveTarget: { x: number; y: number } | null = null;
  frozen = false;
  graceUntil = 0;
  ring?: Phaser.GameObjects.Graphics;
  signTexts: Array<{ text: Phaser.GameObjects.Text; wordId: string; x: number; y: number }> = [];
  /** UI 2.0 (1.0.81): the zone name plates, so the ones the HUD, menu or scene panel cover can fade out. */
  private zonePlates: Array<{ text: Phaser.GameObjects.Text; plate: Phaser.GameObjects.Graphics; box: Box; hid: boolean }> = [];
  private plateTimer = 0;
  private uid = 1;
  private stepTimer = 0;
  private jitterTimer = 0;
  private respawnTimers: Partial<Record<ZoneId, number>> = {};
  zones: ZoneDef[] = [];
  /** 小世界 (0.5): set when the scene map is on (CONFIG.map.nodes, ?oldmap turns it off). */
  nodes: NodeNav | null = null;
  private interactable: { kind: 'bonfire' | 'npc' | 'door' | 'sign' | 'gate'; data?: string } | null = null;

  constructor() {
    super('world');
  }

  init(data: { ctrl: Controller }) {
    this.ctrl = data.ctrl;
  }

  preload() {
    this.load.on('progress', (p: number) => setProgress(p));
    if (!this.textures.exists('town')) this.load.image('town', './art/kenney-tiny-town.png');
    if (!this.textures.exists('farm')) this.load.image('farm', './art/kenney-tiny-farm.png');
    if (!this.textures.exists('battle')) this.load.image('battle', './art/kenney-tiny-battle.png');
    if (!this.textures.exists('dungeon')) this.load.image('dungeon', './art/kenney-tiny-dungeon.png');
  }

  create() {
    const region: RegionId = this.ctrl.state.region ?? 1;
    this.map = generateMap(region);
    this.ramp = mapRamp(region, this.ctrl.state.flags);
    this.zones = zonesOf(region);
    this.monsters = [];
    this.signTexts = [];
    this.respawnTimers = {};
    this.interactable = null;
    const tex = makeTextures();
    // A scene restart (travel between regions) re-adds these textures; animations made from the old ones would point
    // at destroyed frames and crash create(), so drop them first and build them again below.
    for (const k of ['burn', 'walk']) if (this.anims.exists(k)) this.anims.remove(k);
    const addCanvas = (key: string, cv: HTMLCanvasElement) => {
      if (this.textures.exists(key)) this.textures.remove(key);
      this.textures.addCanvas(key, cv);
    };
    const oldmap = !CONFIG.map.nodes || new URLSearchParams(location.search).has('oldmap');
    const town = !oldmap && this.textures.exists('town') ? (this.textures.get('town').getSourceImage() as HTMLImageElement) : null;
    const hidden = SCENES.filter((x) => x.region === region && x.type === 'hidden').map((x) => x.at);
    // 明亮地图 (Lucas 2026-11-25): everyday maps in their own colours; 蚀变 maps keep their dark ramp (?dark = old look).
    const eroded = this.ramp !== ((REGION_DEF[region]?.palette as Ramp5 | undefined) ?? null);
    this.bright = !!town && !new URLSearchParams(location.search).has('dark') && !eroded && !!BRIGHT[region];
    addCanvas('map', this.bright ? renderBrightMap(this.map, town!, this.textures.exists('farm') ? (this.textures.get('farm').getSourceImage() as HTMLImageElement) : null, hidden, BRIGHT[region]) : renderMapCanvas(this.map, town, hidden, this.ramp ? mapShades(this.ramp) : undefined));
    void tex;
    for (const k of ['hero0', 'hero1']) {
      if (this.textures.exists(k)) this.textures.remove(k);
      this.textures.createCanvas(k, 16 + 2 * CHARM_W, 16);
    }
    this.applyLook();
    addCanvas('fire0', tex.fire[0]);
    addCanvas('fire1', tex.fire[1]);
    addCanvas('sign', tex.sign);
    addCanvas('glow', tex.glow);
    addCanvas('dot', tex.dot);

    this.add.image(0, 0, 'map').setOrigin(0, 0).setDepth(-2);
    const W = MAP_W * TILE;
    const H = MAP_H * TILE;
    // 雾边不进镜头 (Lucas 2026-11-27: 顶部灰白空带难看): the map's 2–3 tile fog border stays just off screen.
    this.cameras.main.setBounds(FOG_EDGE, FOG_EDGE, W - 2 * FOG_EDGE, H - 2 * FOG_EDGE);
    applyTheme(this.bright, region);
    setMusicMood(this.bright, region);
    this.cameras.main.setBackgroundColor(this.bright ? BRIGHT[region].fog : PAL.void);

    // Light sources.
    const b = this.map.bonfire;
    const bx = b.x * TILE + 8;
    const by = b.y * TILE + 8;
    this.add.image(bx, by, 'glow').setScale(2.2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.9);
    const fire = this.add.sprite(bx, by - 2, 'fire0').setDepth(by);
    this.anims.create({ key: 'burn', frames: [{ key: 'fire0' }, { key: 'fire1' }], frameRate: 5, repeat: -1 });
    fire.play('burn');
    this.tweens.add({ targets: fire, scaleX: 1.08, yoyo: true, repeat: -1, duration: 420 });
    for (const l of this.map.lamps) {
      this.add.image(l.x * TILE + 8, l.y * TILE + 4, 'glow').setScale(0.9).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
    }
    const d = this.map.door;
    this.add.image(d.x * TILE + 8, d.y * TILE + 16, 'glow').setScale(1.1).setTint(0xff2040).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);

    // NPCs and signs: each NPC stands as its dialog portrait (Kenney Tiny Dungeon, red ramp).
    const NPC_LABEL: Record<NpcId, string> = { hilde: 'Hilde', greta: 'Greta', mira: 'Mira', konrad: 'Konrad', examiner: '考官 Prüfer', brandt: 'Herr Brandt', lina: 'Lina', weber: 'Frau Weber' };
    for (const n of this.map.npcs) {
      // Lina stays a shadow (two darkest steps) until she is freed, like her dialog portrait.
      const shadow = n.id === 'lina' && !isRestored('lina');
      const figure = this.ramp ? charRamp(this.ramp) : CHAR_RAMP;
      const nk = `npc-${n.id}${shadow ? '-s' : ''}${this.bright && !shadow ? '-raw' : this.ramp ? `-${this.ramp[3]}` : ''}`;
      if (!this.textures.exists(nk)) this.textures.addCanvas(nk, this.bright && !shadow ? rawFigure(this.dsheet(), NPC_TILE[n.id] ?? 111) : dungeonTile(this.dsheet(), NPC_TILE[n.id] ?? 111, shadow ? figure.slice(0, 2) : figure));
      const npcSprite = this.add.sprite(n.x * TILE + 8, n.y * TILE + 6, nk).setDepth(n.y * TILE + 8);
      // 美术和动画 2.0 (方案 6): NPCs breathe a little (1 px), each on its own beat.
      if (!this.ctrl.state.settings.lessMotion) this.tweens.add({ targets: npcSprite, y: npcSprite.y - 1, yoyo: true, repeat: -1, duration: 900 + Math.random() * 500, delay: Math.random() * 800, ease: 'Stepped' });
      if (this.map.region >= 2 || n.id !== 'hilde')
        this.add
          .text(n.x * TILE + 8, n.y * TILE - 6, NPC_LABEL[n.id], { fontFamily: FONT, fontSize: '8px', color: this.bright ? '#2d2118' : '#e8dccf', fontStyle: this.bright ? 'bold' : '', stroke: this.bright ? '#fffdf8' : '#0c0608', strokeThickness: 2, resolution: 4 })
          .setOrigin(0.5, 1)
          .setDepth(4000 + n.y); // 方案 4: names stay above the hero and the monsters (was hidden behind the hero at the hub)
    }
    this.waterGlints();
    this.ambientFx();
    for (const g of this.map.gates) {
      this.add.image(g.x * TILE + 8, g.y * TILE + 8, 'glow').setScale(0.7).setTint(0xffcf4a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
    }
    for (const sg of this.map.signs) {
      const sx = sg.x * TILE + 8;
      const sy = sg.y * TILE + 8;
      this.add.image(sx, sy, 'sign').setDepth(sy);
      const t = this.add
        .text(sx, sy - 3, '', { fontFamily: FONT, fontSize: '7px', color: '#d8c8b8', resolution: 4 })
        .setOrigin(0.5)
        .setDepth(sy + 1);
      this.signTexts.push({ text: t, wordId: sg.wordId, x: sg.x, y: sg.y });
    }
    this.refreshSigns();

    // Zone names with their level ranges. 1.0.12 试玩: they used to be dark red on dark maps (barely readable), faded
    // on bright maps and under lamps and houses. 1.0.12 试玩 (Lucas 11-28「修改」): still faint straight on the roofs,
    // so each name now sits on a small plate (parchment on bright maps, near-black on dark and 蚀变 maps, like the
    // scene circles) in the freest spot near its old place (zoneLabels.ts): on the scene map above the route, below its circles.
    const obs = labelObstacles(this.map, region, !oldmap);
    const placed: Box[] = [];
    this.zonePlates = [];
    const accent = parseInt(accentOf(region).slice(1), 16);
    const depth = oldmap ? ZONE_LABEL_DEPTH : ZONE_LABEL_DEPTH_ROUTE;
    for (const z of this.zones) {
      if (z.id === 'camp' || z.id === 'markt') continue;
      // 区内路网 (方案 3): on the scene map a field's name stands in the freest spot next to one of its own scenes
      // along the route (1.0.12 试玩 #105: never on the map's top edge, where it hid under the top menu).
      const at = oldmap ? [] : SCENES.filter((x) => x.region === region && x.type === 'field' && x.zone === z.id).map((x) => x.at);
      const band = at.length ? fieldPlatePref(at) : null;
      // A town's name on the scene map starts from the right part of its top edge: the left part lies under the
      // status box whenever the camera stands at the map's west edge.
      const pref = band ?? { x: (z.rect.x + z.rect.w * (oldmap ? 0.5 : 0.75)) * TILE, y: Math.max((z.rect.y + 1.2) * TILE, FOG_EDGE + 9) }; // 雾边不进镜头
      // 美术小修 A (2026-11-26): two short lines instead of one long one (now on dark maps too), so neighbouring zone
      // names no longer run into each other or under the scene panel.
      const t = this.add
        .text(0, 0, `${z.zh} · ${z.levels}\n${z.de}`, {
          fontFamily: FONT,
          fontSize: '8px',
          color: this.bright ? '#3a2716' : '#f0e4d6',
          fontStyle: this.bright ? 'bold' : '',
          align: 'center',
          resolution: 4,
        })
        .setOrigin(0.5)
        .setDepth(depth + 0.1);
      const w = Math.ceil(t.width) + 10;
      const h = Math.ceil(t.height) + 4;
      // A town plate on the scene map keeps right of the status box even at the smallest zoom (1.5).
      const x0 = FOG_EDGE + (band || oldmap ? 2 : HUD_MAP_PX);
      const args = { tiles: this.map.tiles, w, h, obs, placed, above: !oldmap, bounds: { x0, x1: MAP_W * TILE - FOG_EDGE - 2, y0: FOG_EDGE + (oldmap ? 2 : TOP_BAR_MAP_PX), y1: MAP_H * TILE - FOG_EDGE - 2 } };
      const c = band ? placeFieldLabel(args, at) : placeZoneLabel({ ...args, pref });
      const box = { x0: c.x - w / 2, x1: c.x + w / 2, y0: c.y - h / 2, y1: c.y + h / 2 };
      placed.push(box);
      t.setPosition(c.x, c.y);
      const plate = this.add
        .graphics()
        .setDepth(depth)
        .fillStyle(this.bright ? 0xfffaf0 : 0x07040a, this.bright ? 0.9 : 0.82)
        .fillRoundedRect(box.x0, box.y0, w, h, 3)
        .lineStyle(1, this.bright ? accent : 0x7a2630, this.bright ? 0.75 : 0.9)
        .strokeRoundedRect(box.x0 + 0.5, box.y0 + 0.5, w - 1, h - 1, 3);
      this.zonePlates.push({ text: t, plate, box, hid: false });
    }

    // Player.
    const s = this.ctrl.state;
    const start = s.pos.x ? s.pos : { x: this.map.start.x * TILE + 8, y: this.map.start.y * TILE + 8 };
    this.player = this.add.sprite(start.x, start.y, 'hero0').setOrigin(0.5, 0.85);
    this.anims.create({ key: 'walk', frames: [{ key: 'hero0' }, { key: 'hero1' }], frameRate: 6, repeat: -1 });
    this.cameras.main.startFollow(this.player, true, 0.15, 0.15);
    this.cameras.main.setZoom(3);
    this.cameras.main.roundPixels = true;
    this.scale.on('resize', () => this.fitZoom());
    this.fitZoom();

    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.keys = kb.addKeys('W,A,S,D,E') as Record<string, Phaser.Input.Keyboard.Key>;
    kb.disableGlobalCapture();
    // Everything below may call back into the controller (scene claim → level-up, spawns → bread), which uses
    // ctrl.scene: hand it over now instead of waiting for onSceneReady (载入崩溃, Lucas 2026-11-27).
    this.ctrl.scene = this;
    this.nodes?.stop();
    this.nodes = CONFIG.map.nodes && !new URLSearchParams(location.search).has('oldmap') ? new NodeNav(this) : null;
    this.nodes?.start();
    this.fitZoom();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.frozen) return;
      if (this.nodes) this.nodes.click(p.worldX, p.worldY);
      else this.moveTarget = { x: p.worldX, y: p.worldY };
    });
    kb.on('keydown', (e: KeyboardEvent) => {
      if (this.nodes?.key(e)) e.preventDefault();
    });
    this.events.once('shutdown', () => this.nodes?.stop());

    this.spawnAll();
    this.ctrl.onSceneReady(this);
  }

  fitZoom() {
    const w = this.scale.width;
    // Scene map: zoomed out so most of the route (and the next scenes) fits on screen; walking keeps the close view.
    const want = this.nodes ? (w < 1100 ? 1.5 : 2) : w < 900 ? 2 : w > 1700 ? 4 : 3;
    // A very wide or tall window would otherwise see past the bounds (the fog) on both sides: zoom in just enough.
    const fill = Math.max(w / (MAP_W * TILE - 2 * FOG_EDGE), this.scale.height / (MAP_H * TILE - 2 * FOG_EDGE));
    this.cameras.main.setZoom(Math.max(want, fill));
    this.fitPanelOffset();
  }

  /** 1.0.12 panel (Lucas 11-28): the camera keeps the hero in the middle of the map area left of the open scene panel,
   *  not under it. The map bounds still win at the map's right edge. */
  fitPanelOffset() {
    const el = this.nodes ? document.getElementById('scene-panel') : null;
    const r = el && !el.hidden ? el.getBoundingClientRect() : null;
    const cover = r && r.width ? Math.max(0, this.scale.width - r.left) : 0;
    const cam = this.cameras.main;
    const x = -cover / 2 / cam.zoom;
    if (Math.abs(cam.followOffset.x - x) > 0.5) cam.setFollowOffset(x, cam.followOffset.y);
  }

  // ---- Monsters ------------------------------------------------------------

  aliveIds(): Set<string> {
    // A scene elite holds all three of its words: none of them spawns on its own meanwhile.
    return new Set(this.monsters.flatMap((m) => m.elite?.words ?? [m.word.id]));
  }

  spawnAll() {
    for (const m of this.monsters) m.container.destroy();
    this.monsters = [];
    for (const z of this.zones) if (z.monsters) this.fillZone(z.id);
    this.placeEcho();
    this.ctrl.afterSpawnAll(this);
  }

  fillZone(zone: ZoneId) {
    const z = this.zones.find((q) => q.id === zone);
    if (!z) return;
    const have = this.monsters.filter((m) => m.zone === zone && !m.isEcho).length;
    if (this.nodes) return this.fillScenes(zone, have);
    const need = z.monsters - have;
    if (need <= 0) return;
    const picks = this.ctrl.pickSpawns(zone, need, this.aliveIds());
    const tiles = walkableTilesIn(this.map, z.rect);
    for (const p of picks) {
      let spot = tiles[Math.floor(Math.random() * tiles.length)];
      for (let tries = 0; tries < 12; tries++) {
        const c = tiles[Math.floor(Math.random() * tiles.length)];
        const dx = c.x * TILE - this.player.x;
        const dy = c.y * TILE - this.player.y;
        if (dx * dx + dy * dy > 90 * 90 && !this.monsters.some((m) => Math.abs(m.x - c.x * TILE) < 20 && Math.abs(m.y - c.y * TILE) < 20)) {
          spot = c;
          break;
        }
      }
      const m = this.addMonster(p.word, p.kind, zone, spot.x * TILE + 8, spot.y * TILE + 8);
      if (p.challenge) {
        m.challenge = true;
        this.styleMonster(m);
      }
      if (p.phrase) this.phraseSlot(m, zone);
    }
    this.maybeRare(zone, picks.length, tiles);
    this.maybePhrase(zone, picks.length, tiles);
  }

  /** 小世界: fill free slots of this zone's scenes (1.0.28: the one you stand in too). Hidden scenes are lucky. */
  private fillScenes(zone: ZoneId, have: number) {
    const nav = this.nodes!;
    const need = nav.capacity(zone) - have;
    if (need <= 0) return;
    // Words only stand in their home scene: place the usual picks that fit, then top up from a longer list.
    const first = this.ctrl.pickSpawns(zone, need, this.aliveIds());
    const more = this.ctrl.pickSpawns(zone, Math.max(need * 4, 24), new Set([...this.aliveIds(), ...first.map((p) => p.word.id)]), need);
    // 1.0.40 (Lucas 2026-12-04 按推荐): new words first. A scene that still has new words you can meet now takes at
    // most 2 reviews and at most (slots − 2) 旧识, so 2 places stay for new words; a scene with none takes reviews and
    // at most 1 旧识 and leaves the rest empty (旧识 kills don't move 归名, a field full of them is running in place).
    const rank = (p: SpawnPick) => (p.phrase ? 3 : p.kind === 'due' || p.verify ? 0 : p.kind === 'new' ? 1 : 2);
    const picks = [...first, ...more].map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).map((x) => x.p);
    const quota = new Map<string, { open: boolean; slots: number; rev: number; old: number }>();
    const quotaOf = (sc: SceneDef) => {
      let q = quota.get(sc.id);
      if (!q) {
        const ms = nav.monstersIn(sc).filter((m) => !m.isEcho && !m.elite && !m.rare && !m.phrase);
        q = {
          open: sc.type === 'field' && sceneProgress(this.ctrl.state, sc).open,
          slots: nav.slotsOf(sc),
          rev: ms.filter((m) => m.kind === 'due').length,
          old: ms.filter((m) => m.kind === 'shadow').length,
        };
        quota.set(sc.id, q);
      }
      return q;
    };
    // 试玩 12-09 #7 (Lucas 按推荐): with a big review backlog (≥ CONFIG.map.backlogDue words due) a scene that still
    // has new words keeps only 1 place for them; the rest may be reviews, so the backlog shrinks while you play.
    const backlog = picks.some((p) => rank(p) === 0) && WORDS.filter((w) => kindOf(this.ctrl.state, w) === 'due').length >= CONFIG.map.backlogDue;
    let added = 0;
    for (const p of picks) {
      if (added >= need) break;
      if (p.phrase && this.monsters.some((o) => o.phrase && o.zone === zone)) continue;
      if (!p.phrase && this.monsters.some((m) => m.word.id === p.word.id)) continue;
      const sp = nav.spot(zone, false, p.word.id, p.kind === 'due'); // 1.0.28 复习来找你: a due review comes to you
      if (!sp) continue;
      if (!p.phrase && sp.sc.type === 'field') {
        const q = quotaOf(sp.sc);
        const r = rank(p);
        if (r === 0 && q.open && q.rev >= (backlog ? Math.max(2, q.slots - 1) : 2)) continue;
        if (r === 2 && q.old >= (q.open ? Math.max(1, q.slots - 2) : 1)) continue;
        if (r === 0) q.rev++;
        else if (r === 2) q.old++;
      }
      const m = this.addMonster(p.word, p.kind, zone, sp.x, sp.y);
      m.node = sp.sc.id;
      if (p.challenge) {
        m.challenge = true;
        this.styleMonster(m);
      }
      added++;
      if (p.phrase) {
        this.phraseSlot(m, zone);
        continue;
      }
      if (nav.lucky(sp.sc)) {
        if (this.map.region >= 2 && has(this.ctrl.state.level, 'flee')) {
          m.rare = true;
          this.styleMonster(m);
        } else if (this.map.region === 1 && this.ctrl.state.level >= SAYING_CFG.fromLevel) this.makePhrase(m, zone);
      }
    }
    const spot = () => nav.spot(zone, true);
    this.maybeRare(zone, added, [], spot);
    this.maybePhrase(zone, added, [], spot);
    this.maybeElite(zone);
    nav.touch();
  }

  /** 场景精英 (9 级): at most one per field; it stands in its own scene (one slot over the usual count).
   *  精英 2.0 按节奏 (1.0.79): after 12–15 field wins the next refill sends one even when no scene's own condition
   *  holds (three words of a revealed scene you have met), and says where. Any elite that comes restarts the count. */
  maybeElite(zone: ZoneId) {
    const nav = this.nodes;
    const s = this.ctrl.state;
    if (!nav || !has(s.level, 'elite') || this.monsters.some((m) => m.elite && m.zone === zone)) return;
    const taken = this.aliveIds();
    const due = rhythmDue(s);
    const scenes = scenesOf(this.map.region).filter((sc) => sc.zone === zone && sc.type === 'field' && sc !== nav.here && nav.revealed(sc));
    for (const rhythm of due ? [false, true] : [false]) {
      for (const sc of rhythm ? shuffle(Math.random, scenes) : scenes) {
        const pick = elitePick(s, sc, taken, undefined, Math.random, { rhythm });
        if (!pick) continue;
        const sp = nav.spot(zone, true, pick.words[0]);
        if (!sp || sp.sc.id !== sc.id) continue;
        const w = WORD_BY_ID[pick.words[0]];
        const m = this.addMonster(w, pick.review ? 'due' : 'new', zone, sp.x, sp.y);
        m.node = sc.id;
        m.elite = pick;
        this.styleMonster(m);
        resetRhythm(s, Math.random);
        noteEliteRule(s, pick.rule);
        if (due) toast(`◈ 精英出现在「${sc.zh}」${pick.rule ? `：${ELITE_RULES[pick.rule].zh}（${ELITE_RULES[pick.rule].short}）` : ''}`, 'gold');
        return;
      }
    }
  }

  /** 场景刷空: a backfill slot meant for a 残句 (removed again when the field already has one). */
  private phraseSlot(m: MonsterEntity, zone: ZoneId) {
    if (this.monsters.some((o) => o !== m && o.phrase && o.zone === zone)) {
      m.container.destroy();
      this.monsters = this.monsters.filter((o) => o !== m);
      return;
    }
    this.makePhrase(m, zone);
  }

  /** Turn a freshly placed monster into a 残句 carrying a card you don't have yet (or any card). */
  private makePhrase(m: MonsterEntity, zone: ZoneId) {
    const s = this.ctrl.state;
    if (this.monsters.some((o) => o.phrase && o.zone === zone)) return;
    const cards = phraseCards();
    const fresh = cards.filter((x) => !s.sayings?.[x.id]);
    const pickFrom = fresh.length ? fresh : cards;
    const x = pickFrom[Math.floor(Math.random() * pickFrom.length)];
    m.container.destroy();
    this.monsters = this.monsters.filter((o) => o !== m);
    const p = this.addMonster(phraseWord(x.id, s.level, zone), 'new', zone, m.x, m.y);
    p.node = m.node;
    p.phrase = x.id;
    this.styleMonster(p);
  }

  /** 残句 (0.5, Lv3+): about 1 spawn slot in 10 (1 in 30 once every card is in), at most one per field. */
  private maybePhrase(zone: ZoneId, added: number, tiles: Array<{ x: number; y: number }>, spot?: () => { x: number; y: number; sc: { id: string } } | null) {
    const s = this.ctrl.state;
    if (s.level < SAYING_CFG.fromLevel || !added || (!tiles.length && !spot) || this.monsters.some((m) => m.phrase && m.zone === zone)) return;
    const cards = phraseCards();
    const fresh = cards.filter((x) => !s.sayings?.[x.id]);
    const per = fresh.length ? 0.1 : 1 / 30;
    if (Math.random() >= 1 - Math.pow(1 - per, added)) return;
    const pickFrom = fresh.length ? fresh : cards;
    const x = pickFrom[Math.floor(Math.random() * pickFrom.length)];
    const sp = spot ? spot() : null;
    if (spot && !sp) return;
    const c = tiles.length ? tiles[Math.floor(Math.random() * tiles.length)] : { x: 0, y: 0 };
    const m = this.addMonster(phraseWord(x.id, s.level, zone), 'new', zone, sp ? sp.x : c.x * TILE + 8, sp ? sp.y : c.y * TILE + 8);
    if (sp) m.node = sp.sc.id;
    m.phrase = x.id;
    this.styleMonster(m);
  }

  /** Region 2 (Lv11+): about 1 respawn in 10 brings a 宝箱怪 or turns a new monster rare. */
  private maybeRare(zone: ZoneId, added: number, tiles: Array<{ x: number; y: number }>, spot?: () => { x: number; y: number; sc: { id: string } } | null) {
    const s = this.ctrl.state;
    if (this.map.region < 2 || !has(s.level, 'flee') || (!tiles.length && !spot) || Math.random() >= 0.1) return;
    if (this.monsters.some((m) => m.rare && m.zone === zone)) return;
    const truhe = WORD_BY_ID['truhe'];
    if (truhe && Math.random() < 0.5) {
      const sp = spot ? spot() : null;
      if (spot && !sp) return;
      const c = tiles.length ? tiles[Math.floor(Math.random() * tiles.length)] : { x: 0, y: 0 };
      const m = this.addMonster(truhe, 'new', zone, sp ? sp.x : c.x * TILE + 8, sp ? sp.y : c.y * TILE + 8);
      if (sp) m.node = sp.sc.id;
      m.rare = true;
      this.styleMonster(m);
    } else if (added > 0) {
      const m = this.monsters[this.monsters.length - 1];
      if (m.zone === zone && !m.isEcho) {
        m.rare = true;
        this.styleMonster(m);
      }
    }
  }

  addMonster(word: Word, kind: MonsterEntity['kind'], zone: ZoneId, x: number, y: number, opts: { isEcho?: boolean; scripted?: 'loss' | 'trial' } = {}): MonsterEntity {
    const label = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '9px', fontStyle: 'bold', color: '#fff', align: 'center', resolution: 4 }).setOrigin(0.5, 1);
    const teeth = this.add.text(0, 1, '', { fontFamily: FONT, fontSize: '5px', color: '#ff3040', resolution: 4 }).setOrigin(0.5, 0);
    const marker = this.add.text(0, -12, '', { fontFamily: FONT, fontSize: '8px', fontStyle: 'bold', color: '#ffcf4a', resolution: 4 }).setOrigin(0.5, 1);
    const shadow = this.add.ellipse(0, 4, 18, 4, 0x000000, 0.6);
    // 怪物美术: the word's look, own colours on bright maps, the map's dark ramp on 蚀变 maps.
    const art = wordArt(word);
    const bk = `mon-${artKey(art)}${this.bright ? '-raw' : this.ramp ? `-${this.ramp[3]}` : ''}`;
    const sheetKey: Record<SheetId, string> = { d: 'dungeon', t: 'town', f: 'farm', b: 'battle', c: '' };
    const src = art.sheet === 'c' ? null : this.textures.exists(sheetKey[art.sheet]) ? (this.textures.get(sheetKey[art.sheet]).getSourceImage() as HTMLImageElement) : undefined;
    if (!this.textures.exists(bk) && src !== undefined) this.textures.addCanvas(bk, monsterCanvas(src, art, this.bright ? null : this.ramp ? shadeRamp(this.ramp) : SHADE_RAMP));
    const body = this.add.image(0, 5, bk).setOrigin(0.5, 1);
    label.setY(-14);
    teeth.setY(5);
    marker.setY(-25);
    const container = this.add.container(x, y, [shadow, body, label, teeth, marker]);
    const reveal = [...word.de].map(() => Math.random() < 0.5);
    const m: MonsterEntity = {
      uid: this.uid++,
      word,
      kind,
      zone,
      isEcho: !!opts.isEcho,
      scripted: opts.scripted,
      x,
      y,
      tx: x,
      ty: y,
      wait: Math.random() * 2,
      container,
      label,
      teeth,
      marker,
      body,
      reveal,
      stage: stageOf(this.ctrl.state, word),
    };
    // 红名怪 (81): some met verbs in the field come as born red-name 结构魔.
    if (!opts.isEcho && !opts.scripted && kind !== 'shadow' && redEligible(this.ctrl.state, word) && Math.random() < RED.chance) m.red = true;
    // 开口表达观点 (121): some monsters you have met open with a claim.
    else if (!opts.isEcho && !opts.scripted && kind !== 'shadow' && !m.elite && opinionEligible(this.ctrl.state, word) && Math.random() < OPINION.chance) m.opinion = true;
    this.styleMonster(m);
    this.monsters.push(m);
    this.declutterPlates();
    this.nodes?.touch();
    container.setAlpha(0);
    this.tweens.add({ targets: container, alpha: m.kind === 'shadow' ? 0.5 : 1, duration: 600 });
    return m;
  }

  placeEcho() {
    const e = this.ctrl.state.echo;
    if (!e) return;
    const w = this.ctrl.wordById(e.wordId);
    if (!w) return;
    this.monsters = this.monsters.filter((m) => {
      if (m.word.id === w.id) {
        m.container.destroy();
        return false;
      }
      return true;
    });
    // 1.0.11 试玩: it stands where you died (a 挑战怪 word can come from another region); older saves: the word's region.
    if ((e.region ?? w.region ?? 1) !== this.map.region) return;
    const z = zoneAt(e.x, e.y, this.map.region)?.id ?? w.zone;
    this.addMonster(w, 'new', z, e.x, e.y, { isEcho: true });
  }

  styleMonster(m: MonsterEntity) {
    const s = this.ctrl.state;
    // 斩杀: a word waiting for verification shows no letters on the map either.
    m.stage = !m.phrase && needsVerify(s, m.word, now(s)) ? 0 : stageOf(s, m.word, now(s));
    // 词性三相 (0.5): the map never shows a monster's gender either (no article colors).
    const color = m.phrase ? '#ffcf4a' : m.stage === 0 ? PAL.bone : '#c3a9ff';
    m.label.setColor(color);
    m.label.setShadow(0, 0, m.stage === 0 ? '#ff1830' : color, 6, true, true);
    m.teeth.setText('▼'.repeat(m.stage === 0 ? 4 : m.stage === 1 ? 2 : 1));
    m.marker.setText(m.isEcho ? '回响' : m.elite ? eliteLabel(m.elite.rule) : m.rare ? '◆' : m.red ? (redAsleep(s) ? '红名 · 沉睡' : '红名') : m.opinion ? '❝ 观点' : m.challenge ? '▲ 挑战' : m.kind === 'due' ? '!' : '');
    m.marker.setColor(m.isEcho || m.rare ? '#ffcf4a' : m.elite ? '#ff9a3c' : '#ff5a5a');
    if (m.rare) m.label.setShadow(0, 0, '#ffcf4a', 8, true, true);
    if (m.elite) m.label.setShadow(0, 0, '#ff9a3c', 8, true, true);
    if (m.red) (m.label.setColor('#ff4a4a'), m.label.setShadow(0, 0, '#ff1830', 10, true, true), m.marker.setColor('#ff4a4a'));
    if (m.challenge && !m.elite && !m.rare && !m.isEcho) m.marker.setColor('#7fd4ff');
    // 学习主线 (1.0.31): a small gold ★ on the current task's 必会词 not 达标 yet (gone once written right).
    if (!m.phrase && starWords(s).has(m.word.id)) {
      const had = m.marker.text;
      m.marker.setText(had ? `★ ${had}` : '★');
      if (!had) m.marker.setColor('#ffcf4a');
    }
    // 美术小修 A (2026-11-26): on bright maps light plates and markers get a dark edge so they read on grass and sand.
    if (this.bright) {
      m.label.setStroke('#2d2118', 2);
      m.marker.setStroke('#2d2118', 2);
    }
    this.updateGlyph(m);
    m.container.setScale(m.kind === 'shadow' ? 0.85 : 1);
    if (m.elite) this.dressElite(m);
  }

  /** 精英外观 (1.0.76, 游戏设计「场景精英的外观」): bigger figure, a 1px orange outline, a slowly turning ring of
   *  runes under its feet. Built once per monster; 「减少动效」 keeps the ring still. */
  private dressElite(m: MonsterEntity): void {
    if (m.eliteDress || !m.body) return;
    const body = m.body;
    const k = ELITE_SCALE;
    body.setScale(k);
    const key = `${body.texture.key}-elo`;
    if (!this.textures.exists(key)) {
      const src = body.texture.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      const w = src.width + 2, hh = src.height + 2;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = hh;
      const g = c.getContext('2d')!;
      for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2], [0, 0], [2, 0], [0, 2], [2, 2]]) g.drawImage(src, dx!, dy!);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#ff9a3c';
      g.fillRect(0, 0, w, hh);
      this.textures.addCanvas(key, c);
    }
    // The outline canvas is 1px bigger on each side: same bottom-centre origin, 1px lower.
    const edge = this.add.image(0, body.y + k, key).setOrigin(0.5, 1).setScale(k);
    // The ring sits around the feet, wider than the body, with a dark rim so it reads on orange paths and sand too.
    const rim = this.add.ellipse(0, 6, 36, 11).setStrokeStyle(1, 0x4a1f04, 0.7);
    const ring = this.add.ellipse(0, 6, 34, 9).setStrokeStyle(1, 0xffd27a, 0.95).setFillStyle(ELITE_ORANGE, 0.28);
    const runes = Array.from({ length: 6 }, (_, i) => this.add.rectangle(0, 6, 2, 2, i % 2 ? 0xfff0b0 : ELITE_ORANGE, 1).setStrokeStyle(0.5, 0x4a1f04, 0.8));
    const place = (deg: number) =>
      runes.forEach((r, i) => {
        const a = ((deg + i * 60) * Math.PI) / 180;
        r.setPosition(Math.cos(a) * 17, 6 + Math.sin(a) * 4.5);
        r.setAlpha(Math.max(0, Math.min(1, Math.sin(a) * 2.5 + 0.3))); // runes stand in front of the feet: they fade out going round the back
      });
    place(0);
    const shadow = m.container.list[0] as Phaser.GameObjects.Ellipse;
    shadow.setSize(24, 5);
    m.container.addAt([rim, ring], 1);
    m.container.addAt(edge, m.container.getIndex(body));
    m.container.addAt(runes, m.container.getIndex(body) + 1); // in front of the feet
    m.label.setY(plateTop(m));
    m.marker.setY(-31);
    m.eliteDress = [edge, rim, ring, ...runes];
    if (!this.ctrl.state.settings.lessMotion) {
      const spin = this.tweens.addCounter({ from: 0, to: 360, duration: 7000, repeat: -1, onUpdate: (tw) => place(tw.getValue() ?? 0) });
      const glow = this.tweens.add({ targets: ring, alpha: { from: 1, to: 0.55 }, yoyo: true, repeat: -1, duration: 1100, ease: 'Sine.easeInOut' });
      m.container.once('destroy', () => (spin.remove(), glow.remove()));
    }
  }

  private plateNear(m: MonsterEntity): boolean {
    const here = this.nodes?.here?.id;
    if (!here || !m.node) return true;
    return m.node === here || neighbours(here).includes(m.node);
  }

  refreshPlates(): void {
    for (const m of this.monsters) this.updateGlyph(m);
    this.declutterPlates();
  }

  /** 1.0.12 试玩 #98: name plates on the scene map must not cover each other (long 「推定会·…」 plates side by side,
   *  also those of the next scene over): a plate that would overlap one already placed moves below its monster
   *  (under the ▼ teeth). Plates that jitter (stage 0) stay where they are and only count as taken space. */
  declutterPlates(): void {
    if (!this.nodes) return;
    type Box = { x0: number; x1: number; y0: number; y1: number };
    const taken: Box[] = [];
    const rect = (m: MonsterEntity, top: number): Box => {
      const k = m.container.scale || 1;
      const w = m.label.width * k;
      const hgt = m.label.height * k;
      const { x, y } = m.container;
      return { x0: x - w / 2, x1: x + w / 2, y0: y + top * k, y1: y + top * k + hgt };
    };
    const hits = (r: Box) => taken.some((t) => r.x0 < t.x1 && t.x0 < r.x1 && r.y0 < t.y1 && t.y0 < r.y1);
    const fixed = (m: MonsterEntity) => m.stage === 0 || !m.label.text;
    for (const m of this.monsters) if (fixed(m) && m.label.text) taken.push(rect(m, m.label.y - m.label.height));
    // 试玩 12-09 #4 (Lucas 按推荐): plates of the scene you stand in are placed first; a plate of the next scene over
    // that finds no free spot above or below is hidden instead of being drawn over another one.
    const here = this.nodes.here?.id;
    const order = [...this.monsters].sort((a, b) => Number(b.node === here) - Number(a.node === here));
    for (const m of order) {
      if (fixed(m)) continue;
      const above = rect(m, plateTop(m) - m.label.height);
      const below = rect(m, 12);
      if (hits(above) && hits(below) && m.node && m.node !== here) {
        m.label.setText('');
        continue;
      }
      const under = hits(above) && !hits(below);
      m.label.setOrigin(0.5, under ? 0 : 1).setY(under ? 12 : plateTop(m));
      taken.push(under ? below : above);
    }
  }

  /** 名牌 (Lucas 2026-11-25): the meaning in Chinese once you have met the word; glitch for a word never met and for
   *  蚀变 words. No German letters, no article. */
  updateGlyph(m: MonsterEntity) {
    const w = m.word;
    if (m.phrase) {
      const x = SAYINGS.find((y) => y.id === m.phrase);
      m.label.setText(x ? `${x.a} …` : '……');
      return;
    }
    // 0.8.4 (Lucas 11-26「按推荐」): only monsters in your scene and the scenes next to it wear a name plate; far
    // ones show just their figure, so a new character's map is not a sea of glitches.
    if (!this.plateNear(m)) {
      m.label.setText('');
      return;
    }
    const rnd = () => GLITCH[Math.floor(Math.random() * GLITCH.length)];
    const p = this.ctrl.state.words[w.id];
    const met = !!p;
    const presumed = !!p?.placed && !p.retired; // 快速通道: 名牌标「推定会」
    // 德语释义 (1.0.12): a word whose Chinese is hidden wears its definition on two short lines (the garble rule above
    // stays first).
    const plate = mapPlate(w, this.ctrl.state.settings, 16);
    m.label.setText(!met || w.erode ? Array.from({ length: Math.max(3, Math.min(9, w.de.length)) }, rnd).join('') : presumed ? `推定会·${plate}` : plate);
  }

  removeMonster(m: MonsterEntity, how: 'scatter' | 'guiming' | 'flee') {
    this.monsters = this.monsters.filter((x) => x !== m);
    if (how === 'guiming') {
      m.label.setText(fullForm(m.word));
      m.teeth.setText('');
      m.marker.setText('');
      this.tweens.add({ targets: m.container, y: m.y - 22, scale: 1.6, alpha: 0, duration: 1600, ease: 'Sine.easeOut', onComplete: () => m.container.destroy() });
    } else if (how === 'scatter') {
      const parts = this.add.particles(m.x, m.y, 'dot', {
        speed: { min: 20, max: 70 },
        lifespan: 600,
        quantity: 14,
        tint: [0xff2a3a, 0xe8dccf],
        scale: { start: 1, end: 0 },
        emitting: false,
      });
      parts.explode(14);
      this.time.delayedCall(800, () => parts.destroy());
      m.container.destroy();
    } else {
      this.tweens.add({ targets: m.container, alpha: 0, duration: 400, onComplete: () => m.container.destroy() });
    }
    this.nodes?.touch();
    if (!m.isEcho && !m.scripted) {
      this.respawnTimers[m.zone] = (this.respawnTimers[m.zone] ?? 0) + 1;
      this.time.delayedCall(CONFIG.map.respawnMs[0] + Math.random() * CONFIG.map.respawnMs[1], () => { // 1.0.35: 5–8 s (was 9–15)
        this.respawnTimers[m.zone] = Math.max(0, (this.respawnTimers[m.zone] ?? 1) - 1);
        if (this.scene.isActive()) this.fillZone(m.zone);
      });
    }
  }

  /** 美术和动画 2.0: a column of light in the drop's quality colour where the monster fell. */
  lootBeam(x: number, y: number, quality: string, calm = false) {
    if (calm) return;
    const col = ({ white: 0xf4efe6, green: 0x4ad66a, purple: 0xb07cff, orange: 0xffa23a, red: 0xff3a3a } as Record<string, number>)[quality] ?? 0xffffff;
    const tall = quality === 'orange' || quality === 'red' ? 90 : quality === 'purple' ? 70 : 50;
    const g = this.add.graphics({ x, y }).setDepth(y + 5);
    g.fillStyle(col, 0.35).fillRect(-6, -tall, 12, tall);
    g.fillStyle(col, 0.7).fillRect(-2, -tall, 4, tall);
    g.fillStyle(col, 0.9).fillRect(-5, -4, 10, 6);
    g.setScale(1, 0);
    this.tweens.add({ targets: g, scaleY: 1, duration: 220, ease: 'Back.easeOut' });
    this.tweens.add({ targets: g, alpha: 0, delay: 1000, duration: 500, onComplete: () => g.destroy() });
  }

  restyleAll() {
    for (const m of this.monsters) this.styleMonster(m);
    this.refreshSigns();
  }

  refreshSigns() {
    for (const sg of this.signTexts) {
      const w = this.ctrl.wordById(sg.wordId);
      if (!w) continue;
      const st = stageOf(this.ctrl.state, w);
      const glyphs = [...w.de].map((ch, i) => (st >= 3 || (st === 2 && i < w.de.length / 2) ? ch : GLITCH[(i * 7 + w.de.length) % GLITCH.length])).join('');
      sg.text.setText(glyphs);
      sg.text.setColor(st >= 3 ? '#f2e6d8' : '#6a4a4a');
    }
  }

  // ---- Battle focus ----------------------------------------------------------

  focusBattle(m: MonsterEntity) {
    this.frozen = true;
    this.moveTarget = null;
    this.player.anims.stop();
    // Step back so you and the monster stand face to face instead of on top of each other.
    const dx = this.player.x - m.x;
    const dy = this.player.y - m.y;
    const d = Math.hypot(dx, dy) || 1;
    const bx = m.x + (dx / d) * 18;
    const by = m.y + (dy / d) * 18;
    if (this.canStand(bx, by)) this.player.setPosition(bx, by);
    this.player.setFlipX(m.x < this.player.x);
    const cx = (m.x + this.player.x) / 2;
    const cy = (m.y + this.player.y) / 2;
    this.cameras.main.stopFollow();
    this.cameras.main.pan(cx, cy + 18, 400, 'Sine.easeInOut');
    this.cameras.main.zoomTo(this.cameras.main.zoom * 1.25, 400);
    this.ring?.destroy();
    this.ring = this.add.graphics().setDepth(5000);
    const r = Math.max(26, Math.hypot(m.x - this.player.x, m.y - this.player.y) / 2 + 16);
    this.ring.lineStyle(1, 0xff2a3a, 0.8);
    this.ring.strokeCircle(cx, cy, r);
    this.ring.lineStyle(1, 0xff2a3a, 0.3);
    this.ring.strokeCircle(cx, cy, r + 3);
    this.tweens.add({ targets: this.ring, alpha: 0.4, yoyo: true, repeat: -1, duration: 700 });
  }

  endFocus() {
    this.ring?.destroy();
    this.ring = undefined;
    this.fitZoom();
    this.cameras.main.startFollow(this.player, true, 0.15, 0.15);
    this.frozen = false;
    this.graceUntil = this.time.now + 1500;
  }

  shake(intensity = 0.006) {
    this.cameras.main.shake(160, intensity);
  }

  flashMonster(m: MonsterEntity) {
    this.tweens.add({ targets: m.container, x: m.x + 3, yoyo: true, repeat: 2, duration: 40 });
  }

  teleportToBonfire() {
    if (this.nodes) return this.nodes.goHub();
    const b = this.map.bonfire;
    this.player.setPosition(b.x * TILE + 8 + 16, b.y * TILE + 8 + 20);
    this.cameras.main.centerOn(this.player.x, this.player.y);
  }

  // ---- Update loop -------------------------------------------------------------

  /** UI 2.0 (1.0.81, 美术吸引力评估: 区名标签被截断、互相压): a zone plate half under the status strip, the menu bar
   *  or the scene panel read as a cut-off label. Such a plate fades out while it is covered (the camera moves, the
   *  plates stay put) and comes back once it is clear. */
  private fadeCoveredPlates(): void {
    if (!this.zonePlates.length) return;
    const cam = this.cameras.main;
    const canvas = this.game.canvas.getBoundingClientRect();
    const covers = ['hud', 'menu', 'scene-panel']
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el && !el.hidden)
      .flatMap((el) => (el.id === 'menu' ? [...el.children] : [el]).map((c) => c.getBoundingClientRect()))
      .filter((r) => r.width > 0 && r.height > 0);
    for (const zp of this.zonePlates) {
      const x0 = canvas.left + (zp.box.x0 - cam.worldView.x) * cam.zoom;
      const y0 = canvas.top + (zp.box.y0 - cam.worldView.y) * cam.zoom;
      const x1 = x0 + (zp.box.x1 - zp.box.x0) * cam.zoom;
      const y1 = y0 + (zp.box.y1 - zp.box.y0) * cam.zoom;
      const hid = covers.some((r) => x0 < r.right && r.left < x1 && y0 < r.bottom && r.top < y1);
      if (hid === zp.hid) continue;
      zp.hid = hid;
      this.tweens.add({ targets: [zp.text, zp.plate], alpha: hid ? 0 : 1, duration: 160 });
    }
  }

  update(_t: number, dtMs: number) {
    const dt = Math.min(0.05, dtMs / 1000);
    this.jitterTimer += dtMs;
    if (this.jitterTimer > 110) {
      this.jitterTimer = 0;
      for (const m of this.monsters) {
        if (m.stage === 0 || m.stage === 1) this.updateGlyph(m);
        if (m.stage === 0) m.label.setPosition((Math.random() - 0.5) * 1.5, (m.elite ? plateTop(m) + 14 : 0) + (Math.random() - 0.5) * 1.5);
      }
    }
    this.plateTimer += dtMs;
    if (this.plateTimer > 200) {
      this.plateTimer = 0;
      this.fadeCoveredPlates();
      // UI 到 7 分 (1.0.90): the ▼ teeth show only on monsters close to you (the scene map skips updateMonsters).
      if (this.nodes) for (const m of this.monsters) m.teeth.setAlpha(Math.hypot(this.player.x - m.x, this.player.y - m.y) < 70 ? 1 : 0);
    }
    if (this.nodes) {
      this.nodes.tick(dtMs);
      return;
    }
    this.updateMonsters(dt);
    if (this.frozen || this.ctrl.uiBlocking()) {
      this.player.anims.stop();
      return;
    }
    this.updatePlayer(dt);
    this.checkInteractions();
  }

  /** 越区引导: stepping into a field whose monsters are above your level asks first (once per field). */
  private zoneGate(x: number, y: number): boolean {
    const to = zoneAt(x, y, this.map.region);
    if (!to || !to.monsters) return true;
    const from = zoneAt(this.player.x, this.player.y, this.map.region);
    if (from?.id === to.id) return true;
    return this.ctrl.mayEnterZone(to.id);
  }

  private updatePlayer(dt: number) {
    let vx = 0;
    let vy = 0;
    const k = this.keys;
    if (this.cursors.left.isDown || k.A.isDown) vx -= 1;
    if (this.cursors.right.isDown || k.D.isDown) vx += 1;
    if (this.cursors.up.isDown || k.W.isDown) vy -= 1;
    if (this.cursors.down.isDown || k.S.isDown) vy += 1;
    if (vx || vy) this.moveTarget = null;
    else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.player.x;
      const dy = this.moveTarget.y - this.player.y;
      const d = Math.hypot(dx, dy);
      if (d < 2) this.moveTarget = null;
      else {
        vx = dx / d;
        vy = dy / d;
      }
    }
    if (!vx && !vy) {
      this.player.anims.stop();
      this.player.setTexture('hero0');
      return;
    }
    const len = Math.hypot(vx, vy);
    const nx = this.player.x + (vx / len) * SPEED * dt;
    const ny = this.player.y + (vy / len) * SPEED * dt;
    let moved = false;
    if (!this.zoneGate(nx, ny)) {
      this.moveTarget = null;
      this.player.anims.stop();
      return;
    }
    if (this.canStand(nx, this.player.y)) {
      this.player.x = nx;
      moved = true;
    }
    if (this.canStand(this.player.x, ny)) {
      this.player.y = ny;
      moved = true;
    }
    if (!moved) this.moveTarget = null;
    if (vx) this.player.setFlipX(vx < 0);
    if (!this.player.anims.isPlaying) this.player.play('walk');
    this.player.setDepth(this.player.y);
    this.stepTimer += dt;
    if (this.stepTimer > 0.3) {
      this.stepTimer = 0;
      sfx.step();
    }
    this.ctrl.state.pos = { x: Math.round(this.player.x), y: Math.round(this.player.y) };
  }

/** Redraws your own hero from state.look (title, login prompt, bonfire). */
  dsheet(): HTMLImageElement {
    return this.textures.get('dungeon').getSourceImage() as HTMLImageElement;
  }

  applyLook(): void {
    // 一段语法全部掌握 (Lucas 2026-12-10 选 13): the shoulder book in the highest band's colour (icons drawn later too).
    setCharmTier(bookTier(this.ctrl.state));
    const frames = heroFramesKenney(this.ctrl.state.look ?? DEFAULT_LOOK, this.dsheet(), true, this.bright);
    ['hero0', 'hero1'].forEach((k, i) => {
      const t = this.textures.get(k) as Phaser.Textures.CanvasTexture;
      t.context.clearRect(0, 0, 16 + 2 * CHARM_W, 16);
      t.context.drawImage(frames[i], 0, 0);
      t.refresh();
    });
  }

  canStand(x: number, y: number): boolean {
    const pts = [
      [x - 4, y - 1],
      [x + 4, y - 1],
      [x - 4, y + 2],
      [x + 4, y + 2],
    ];
    return pts.every(([px, py]) => !isBlocked(this.map, Math.floor(px / TILE), Math.floor(py / TILE)));
  }

  /** UI 到 7 分 (1.0.90): drifting particles per region (petals, leaves, motes, snow; ash on 蚀变 maps) and, on bright
   *  maps, slow cloud shadows. Off with 「减少动效」. */
  private ambientFx() {
    if (this.ctrl.state.settings.lessMotion) return;
    const W = MAP_W * TILE;
    const Hh = MAP_H * TILE;
    const kinds = [
      { cols: [0xffc7d9, 0xffffff, 0xf7a8c4], w: 2, h: 1, fall: 50, sway: 14 }, // petals
      { cols: [0xe8873a, 0xc95b2a, 0xf2b84b], w: 2, h: 2, fall: 60, sway: 18 }, // leaves
      { cols: [0xfff3b0, 0xffffff], w: 1, h: 1, fall: -24, sway: 10 }, // motes rise
      { cols: [0xffffff, 0xe8f4ff], w: 1, h: 1, fall: 70, sway: 8 }, // snow
    ];
    const k = this.bright ? kinds[this.map.region % 4] : { cols: [0x8a6a6a, 0x5a4040, 0xc04050], w: 1, h: 1, fall: -30, sway: 12 };
    const n = Math.min(90, Math.round((W * Hh) / 9000));
    for (let i = 0; i < n; i++) {
      const p = this.add.rectangle(0, 0, k.w, k.h, k.cols[i % k.cols.length], 1).setDepth(2600).setAlpha(0);
      const run = () => {
        const x = Math.random() * W;
        const y = Math.random() * Hh;
        p.setPosition(x, y).setAlpha(0);
        this.tweens.add({ targets: p, y: y + k.fall + Math.random() * 20, x: x + (Math.random() - 0.5) * k.sway * 2, duration: 4000 + Math.random() * 3000, ease: 'Sine.easeInOut', onComplete: run });
        this.tweens.add({ targets: p, alpha: { from: 0, to: 0.8 }, yoyo: true, duration: 2000 + Math.random() * 1200 });
      };
      this.time.delayedCall(Math.random() * 5000, run);
    }
    if (!this.bright) return;
    for (let i = 0; i < 3; i++) {
      // soft edge: three nested ellipses of very low alpha
      const x0 = Math.random() * W, y0 = Math.random() * Hh, ew = 180 + i * 50, eh = 70 + i * 20;
      const c = this.add.container(x0, y0, [1, 0.75, 0.5].map((f) => this.add.ellipse(0, 0, ew * f, eh * f, 0x203040, 0.025))).setDepth(2500);
      const drift = () => {
        if (c.x > W + 150) c.setPosition(-150, Math.random() * Hh);
        this.tweens.add({ targets: c, x: c.x + 120, duration: 30000, ease: 'Linear', onComplete: drift });
      };
      drift();
    }
  }

  /** 美术和动画 2.0 (方案 6): a few glints wander over the water. */
  private waterGlints() {
    if (this.ctrl.state.settings.lessMotion) return;
    const spots: Array<{ x: number; y: number }> = [];
    const m = this.map;
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (m.tiles[idx(x, y)] === T.Water) spots.push({ x, y });
    if (!spots.length) return;
    const n = Math.min(40, Math.ceil(spots.length / 12));
    for (let i = 0; i < n; i++) {
      const sp = spots[Math.floor(Math.random() * spots.length)]!;
      const g = this.add.rectangle(sp.x * TILE + 3 + Math.random() * 10, sp.y * TILE + 3 + Math.random() * 10, 3, 1, 0xffffff, 1).setAlpha(0).setDepth(2);
      this.tweens.add({ targets: g, alpha: { from: 0, to: 0.85 }, yoyo: true, repeat: -1, duration: 700 + Math.random() * 900, delay: Math.random() * 3000, repeatDelay: 1500 + Math.random() * 3000 });
    }
  }

  private updateMonsters(dt: number) {
    if (this.frozen) return;
    const calm = !!this.ctrl.state.settings.lessMotion;
    const t = this.time.now;
    for (const m of this.monsters) {
      m.container.setDepth(m.y);
      // 方案 4: the ▼ marks are quiet from afar, full when you are close; 方案 6: bodies hop a pixel now and then.
      const near = Math.hypot(this.player.x - m.x, this.player.y - m.y) < 60;
      m.teeth.setAlpha(near ? 1 : 0); // UI 到 7 分: the teeth show only up close (the map was a field of red marks)
      if (!calm && m.body) {
        const y = Math.sin(t / 420 + m.uid * 1.7) > 0.55 ? 4 : 5;
        m.body.setY(y);
        if (m.eliteDress) (m.eliteDress[0] as Phaser.GameObjects.Image).setY(y + ELITE_SCALE);
      }
      if (m.isEcho || m.scripted) continue;
      // 红名怪: sees you within RED.sight and runs at you (asleep after a long absence).
      if (m.red && !redAsleep(this.ctrl.state) && !this.ctrl.uiBlocking()) {
        const px = this.player.x - m.x;
        const py = this.player.y - m.y;
        const pd = Math.hypot(px, py);
        if (pd < RED.sight && pd > 1) {
          m.chasing = true;
          const st = Math.min(pd, RED.speed * dt);
          const nx = m.x + (px / pd) * st;
          const ny = m.y + (py / pd) * st;
          if (!isBlocked(this.map, Math.floor(nx / TILE), Math.floor(ny / TILE))) {
            m.x = m.tx = nx;
            m.y = m.ty = ny;
            m.container.setPosition(m.x, m.y);
          }
          continue;
        }
        m.chasing = false;
      }
      m.wait -= dt;
      if (m.wait > 0) continue;
      const dx = m.tx - m.x;
      const dy = m.ty - m.y;
      const d = Math.hypot(dx, dy);
      if (d < 1) {
        m.wait = 1.5 + Math.random() * 3;
        const z = this.zones.find((q) => q.id === m.zone);
        if (!z) continue;
        const ntx = m.x + (Math.random() - 0.5) * 60;
        const nty = m.y + (Math.random() - 0.5) * 60;
        const r = z.rect;
        const inside = ntx > r.x * TILE && ntx < (r.x + r.w) * TILE && nty > r.y * TILE && nty < (r.y + r.h) * TILE;
        if (inside && !isBlocked(this.map, Math.floor(ntx / TILE), Math.floor(nty / TILE))) {
          m.tx = ntx;
          m.ty = nty;
        }
        continue;
      }
      const step = Math.min(d, 18 * dt);
      const nx = m.x + (dx / d) * step;
      const ny = m.y + (dy / d) * step;
      if (isBlocked(this.map, Math.floor(nx / TILE), Math.floor(ny / TILE))) {
        m.tx = m.x;
        m.ty = m.y;
        continue;
      }
      m.x = nx;
      m.y = ny;
      m.container.setPosition(m.x, m.y);
    }
  }

  private checkInteractions() {
    const px = this.player.x;
    const py = this.player.y;
    if (this.time.now > this.graceUntil) {
      for (const m of this.monsters) {
        if (Math.abs(m.x - px) < 11 && Math.abs(m.y - py) < 11) {
          if (m.red && m.chasing) return this.ctrl.redCatch(m);
          if (m.opinion) return this.ctrl.opinion(m);
          this.ctrl.encounter(m);
          return;
        }
      }
    }
    const near = (tx: number, ty: number, r = 22) => Math.hypot(tx * TILE + 8 - px, ty * TILE + 8 - py) < r;
    let it: WorldScene['interactable'] = null;
    if (near(this.map.bonfire.x, this.map.bonfire.y, 26)) it = { kind: 'bonfire' };
    else if (this.map.npcs.some((n) => near(n.x, n.y))) it = { kind: 'npc', data: this.map.npcs.find((n) => near(n.x, n.y))!.id };
    else if (this.map.gates.some((g) => near(g.x, g.y, 20))) it = { kind: 'gate', data: String(this.map.gates[0].to) };
    else if (near(this.map.door.x, this.map.door.y, 30) || near(this.map.door.x, this.map.door.y + 1, 30)) it = { kind: 'door' };
    else for (const sg of this.map.signs) if (near(sg.x, sg.y, 18)) it = { kind: 'sign', data: sg.wordId };
    if (it?.kind !== this.interactable?.kind || it?.data !== this.interactable?.data) {
      this.interactable = it;
      this.ctrl.setPrompt(it);
    }
    if (it && Phaser.Input.Keyboard.JustDown(this.keys.E)) this.ctrl.interact(it);
  }

  familyName(m: MonsterEntity): string {
    return FAMILIES[m.word.family].zh;
  }
}
