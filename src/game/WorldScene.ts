import { starWords } from '../core/mainline';
import { nearestScene, neighbours, routeTo, SCENE_BY_ID, SCENES, scenesOf } from '../data/world';
import { accentOf, applyTheme } from '../ui/theme';
import { setMusicMood } from './audio';
import { RED, redAsleep, redEligible } from '../core/redname';
import { OPINION, opinionEligible } from '../core/opinion';
import { eliteFor, noteEliteRule, rhythmDue, type ElitePick } from '../core/elite';
import { ELITE_RULES, eliteLabel } from '../core/eliteRules';
import { toast } from '../ui/feedback';
import Phaser from 'phaser';
import { kindOf, needsVerify, stageOf, type Stage } from '../core/srs';
import { now } from '../core/state';
import type { Word, ZoneId } from '../core/types';
import { WORD_BY_ID, WORDS } from '../data/words';
import { has } from '../core/unlocks';
import { phraseCards, phraseWord } from '../core/combat';
import { mapPlate } from '../core/dedef';
import { SAYING_CFG, SAYINGS } from '../data/sayings';
import { FAMILIES } from '../data/families';
import type { Controller } from './controller';
import { DEFAULT_LOOK } from '../core/look';
import { generateMap, idx, isBlocked, T, MAP_H, MAP_W, TILE, walkableTilesIn, zonesOf, zoneAt, type MapData, type NpcId, type RegionId, type ZoneDef } from './map';
import { GLITCH, garbled, CHARM_W, setCharmTier, heroFramesKenney, dungeonTile, SHADE_RAMP, CHAR_RAMP, makeTextures, renderMapCanvas, PAL, BRIGHT, renderBrightMap, rawFigure } from './sprites';
import { bookTier } from '../core/gram/bands';
import { setProgress } from '../ui/loading';
import { NPC_TILE, isRestored, wordArt } from '../ui/icons';
import { artKey, monsterCanvas, type SheetId } from './monsterArt';
import { sfx } from './audio';
import { CONFIG } from '../core/config';
import { NodeNav, anchorPx } from './nodes';
import { BEYOND, buildingTile, openEdges, withPaths } from './mapTiles';
import { plateBelow, plateShift } from './stand';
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
  /** Rare (gold-rimmed) or 宝箱怪: flees at half HP / turn 3, drops a big wood chest. */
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
  /** 名牌 (1.0.108): the plate, the number on its left, the name, and what is special about this monster. */
  plate: Phaser.GameObjects.Graphics;
  num: Phaser.GameObjects.Text;
  label: Phaser.GameObjects.Text;
  marker: Phaser.GameObjects.Text;
  /** The half of the plate a click counts for (map pixels round the monster), null while it wears none. */
  plateBox: { x0: number; x1: number; y0: number; y1: number } | null;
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
  /** 词族 (a weapon's 大词条, core/gearmap.ts): the word that brought it. */
  kin?: string;
  /** The figure image (its own ref: the elite dress adds layers to the container). */
  body?: Phaser.GameObjects.Image;
  /** 精英外观 (1.0.76): outline and rune ring, built once. */
  eliteDress?: Phaser.GameObjects.GameObject[];
}

/** 精英外观 (1.0.76): elites stand 1.4× as big as other monsters, plates and marker move up with them. */
export const ELITE_SCALE = 1.4;
const ELITE_ORANGE = 0xff9a3c;
/** Where the head ends and the plate begins. */
const headTop = (m: MonsterEntity) => (m.elite ? -20 : -13);
/** Where the feet stand. */
const FEET = 5;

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
  /** The road signs, with the pixel their board stands on. */
  signTexts: Array<{ text: Phaser.GameObjects.Text; wordId: string; x: number; y: number }> = [];
  /** UI 2.0 (1.0.81): the zone name plates, so the ones the HUD, menu or scene panel cover can fade out. */
  private zonePlates: Array<{ text: Phaser.GameObjects.Text; plate: Phaser.GameObjects.Graphics; box: Box; hid: boolean }> = [];
  private plateTimer = 0;
  private uid = 1;
  private stepTimer = 0;
  private platesDirty = true;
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
    addCanvas('map', this.bright ? renderBrightMap(this.pictured(), town!, this.textures.exists('farm') ? (this.textures.get('farm').getSourceImage() as HTMLImageElement) : null, hidden, BRIGHT[region]) : renderMapCanvas(oldmap ? this.map : { ...this.map, tiles: openEdges(this.map.tiles, FOG_EDGE / TILE) }, town, hidden, this.ramp ? mapShades(this.ramp) : undefined));
    void tex;
    for (const k of ['hero0', 'hero1']) {
      if (this.textures.exists(k)) this.textures.remove(k);
      this.textures.createCanvas(k, 16 + 2 * CHARM_W, 16);
    }
    this.applyLook();
    addCanvas('fire0', tex.fire[0]);
    addCanvas('fire1', tex.fire[1]);
    addCanvas('sign', tex.sign);
    if (town) addCanvas('signpost', rawFigure(town, 83));
    addCanvas('glow', tex.glow);
    addCanvas('dot', tex.dot);

    this.add.image(0, 0, 'map').setOrigin(0, 0).setDepth(-2);
    const W = MAP_W * TILE;
    const H = MAP_H * TILE;
    // 雾边不进镜头 (Lucas 2026-11-27: 顶部灰白空带难看): the map's 2–3 tile fog border stays just off screen. On the scene
    // map the picture has ground there instead (openEdges, 1.0.108) and fitPanelOffset opens the bounds.
    this.cameras.main.setBounds(FOG_EDGE, FOG_EDGE, W - 2 * FOG_EDGE, H - 2 * FOG_EDGE);
    applyTheme(this.bright, region);
    setMusicMood(this.bright, region);
    this.cameras.main.setBackgroundColor(this.bright ? BRIGHT[region].fog : PAL.void);

    // Light sources.
    const b = this.map.bonfire;
    const bx = b.x * TILE + 8;
    const by = b.y * TILE + 8;
    // 1.0.108: by day only the fire itself glows a little; the lamps' halos bleached the ground they stood on.
    this.add.image(bx, by, 'glow').setScale(this.bright ? 1.3 : 2.2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(this.bright ? 0.35 : 0.9);
    const fire = this.add.sprite(bx, by - 2, 'fire0').setDepth(by);
    this.anims.create({ key: 'burn', frames: [{ key: 'fire0' }, { key: 'fire1' }], frameRate: 5, repeat: -1 });
    fire.play('burn');
    this.tweens.add({ targets: fire, scaleX: 1.08, yoyo: true, repeat: -1, duration: 420 });
    if (!this.bright) {
      for (const l of this.map.lamps) this.add.image(l.x * TILE + 8, l.y * TILE + 4, 'glow').setScale(0.9).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
      const d = this.map.door;
      this.add.image(d.x * TILE + 8, d.y * TILE + 16, 'glow').setScale(1.1).setTint(0xff2040).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
      for (const g of this.map.gates) this.add.image(g.x * TILE + 8, g.y * TILE + 8, 'glow').setScale(0.7).setTint(0xffcf4a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
    }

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
    const tileAt = (x: number, y: number) => this.map.tiles[idx(x, y)];
    for (const sg of this.map.signs) {
      // 1.0.108: a sign on a house wall stands beside the house now that the house is drawn whole.
      const beside = this.bright && buildingTile(tileAt, sg.x, sg.y) ? TILE : 0;
      const sx = sg.x * TILE + 8 + beside;
      const sy = sg.y * TILE + 8;
      // 1.0.108: by day a real wooden sign, with the word over it like the people's names (it stuck out of the board).
      this.add.image(sx, sy, this.bright ? 'signpost' : 'sign').setDepth(sy);
      const t = this.bright
        ? this.add.text(sx, sy - 8, '', { fontFamily: FONT, fontSize: '8px', fontStyle: 'bold', color: '#2d2118', stroke: '#fffdf8', strokeThickness: 2, resolution: 4 }).setOrigin(0.5, 1).setDepth(sy + 1)
        : this.add.text(sx, sy - 3, '', { fontFamily: FONT, fontSize: '7px', color: '#d8c8b8', resolution: 4 }).setOrigin(0.5).setDepth(sy + 1);
      this.signTexts.push({ text: t, wordId: sg.wordId, x: sx, y: sy });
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
    this.input.on('pointermove', () => this.nodes?.hover());
    kb.on('keydown', (e: KeyboardEvent) => {
      if (this.nodes?.key(e)) e.preventDefault();
    });
    this.events.once('shutdown', () => this.nodes?.stop());

    this.spawnAll();
    this.ctrl.onSceneReady(this);
  }

  /** The map as the bright picture shows it: with a footpath to every scene of the town (1.0.108). */
  private pictured(): MapData {
    const at = scenesOf(this.map.region).filter((a) => a.type !== 'hidden');
    const links = at.flatMap((a) => neighbours(a.id).map((id) => at.find((b) => b.id === id)).filter((b): b is SceneDef => !!b && a.id < b.id).map((b) => [a.at, b.at] as const));
    return { ...this.map, tiles: withPaths(openEdges(this.map.tiles, FOG_EDGE / TILE), links) };
  }

  fitZoom() {
    const w = this.scale.width;
    // Scene map: zoomed out so most of the route (and the next scenes) fits on screen; walking keeps the close view.
    const want = this.nodes ? (w < 1100 ? 1.5 : 2) : w < 900 ? 2 : w > 1700 ? 4 : 3;
    // A very wide or tall window would otherwise see past the bounds (the fog) on both sides: zoom in just enough.
    const fill = Math.max(w / (MAP_W * TILE - 2 * FOG_EDGE), this.scale.height / (MAP_H * TILE - (this.nodes ? 0 : 2 * FOG_EDGE)));
    this.cameras.main.setZoom(Math.max(want, fill));
    this.fitPanelOffset();
  }

  /** 1.0.12 panel (Lucas 11-28): the camera keeps the hero in the middle of the map area left of the open scene panel,
   *  not under it. 1.0.108: at the map's edges the view goes on over open ground, under the status strip, the action bar
   *  and as far as the panel reaches, so nothing that stands in a scene is covered. */
  fitPanelOffset() {
    const el = this.nodes ? document.getElementById('scene-panel') : null;
    const r = el && !el.hidden ? el.getBoundingClientRect() : null;
    const cover = r && r.width ? Math.max(0, this.scale.width - r.left) : 0;
    const cam = this.cameras.main;
    if (this.nodes) cam.setBounds(FOG_EDGE, 0, MAP_W * TILE - 2 * FOG_EDGE + (cover ? Math.min(cover / cam.zoom + TILE, FOG_EDGE + BEYOND * TILE) : 0), MAP_H * TILE);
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
    this.placeElite();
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

  /** Bring a zone back to its usual count, some seconds after a monster fell or when you walk on; an elite that is owed
   *  comes too, also when the zone is full. */
  refill(zone: ZoneId) {
    this.fillZone(zone);
    this.placeElite();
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
          open: sc.type === 'field' && (!sc.words?.length || sceneProgress(this.ctrl.state, sc).open), // C1: only words you know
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
    nav.touch();
  }

  /** 精英按节奏出现 (9 级; 1.0.118, Lucas 2026-12-25「刷10-15个普通怪会出精英怪」): once enough monsters are beaten one elite
   *  stands on the map until it is beaten. It comes to the field you last fought in, to the scene nearest to you that has
   *  words for it (one more than the scene's usual count), and says where. The plain monsters of its three words are gone
   *  into it: with nearly every word on the map, only the ones you have just beaten would be left for it. */
  placeElite(): void {
    const nav = this.nodes;
    const s = this.ctrl.state;
    if (!nav || !rhythmDue(s) || this.monsters.some((m) => m.elite)) return;
    const fields = scenesOf(this.map.region)
      .filter((sc) => sc.type === 'field' && sc.zone && nav.revealed(sc) && nav.open(sc))
      .map((sc) => ({ sc, hops: routeTo(nav.here.id, sc.id, (x) => nav.revealed(x))?.length ?? Infinity }))
      .sort((a, b) => a.hops - b.hops)
      .map((x) => x.sc);
    const zone = fields.find((sc) => sc.zone === s.flags.eliteZone)?.zone ?? fields[0]?.zone;
    const plain = (m: MonsterEntity) => !m.isEcho && !m.scripted && !m.rare && !m.challenge && !m.phrase && !m.red && !m.opinion && !m.kin && !this.ctrl.packEntities.includes(m);
    const taken = new Set(this.monsters.filter((m) => !plain(m)).map((m) => m.word.id));
    const pick = eliteFor(s, fields.filter((sc) => sc.zone === zone), taken, now(s), Math.random);
    if (!pick || !zone) return;
    for (const m of this.monsters.filter((x) => plain(x) && pick.words.includes(x.word.id))) this.drop(m);
    const sc = SCENE_BY_ID[pick.scene];
    const sp = nav.freeSpotIn(sc);
    const m = this.addMonster(WORD_BY_ID[pick.words[0]], pick.review ? 'due' : 'new', zone, sp.x, sp.y, { elite: pick });
    m.node = sc.id;
    noteEliteRule(s, pick.rule);
    nav.touch();
    this.time.delayedCall(50, () => this.sayElite()); // a new day fills the map a second time right away
  }

  /** Off the map at once: no way of falling, nothing comes back for it. */
  private drop(m: MonsterEntity): void {
    m.container.destroy();
    this.monsters = this.monsters.filter((o) => o !== m);
  }

  /** Each elite is announced once; after that the status box shows where it stands. */
  private sayElite(): void {
    const s = this.ctrl.state;
    this.ctrl.refresh();
    const el = this.monsters.find((m) => m.elite)?.elite;
    if (!el || s.flags.eliteSaid) return;
    s.flags.eliteSaid = true;
    toast(`◈ 精英出现在「${SCENE_BY_ID[el.scene].zh}」${el.rule ? `：${ELITE_RULES[el.rule].zh}（${ELITE_RULES[el.rule].short}）` : ''}`, 'gold');
  }

  /** 场景刷空: a backfill slot meant for a 残句 (removed again when the field already has one). */
  private phraseSlot(m: MonsterEntity, zone: ZoneId) {
    if (this.monsters.some((o) => o !== m && o.phrase && o.zone === zone)) return this.drop(m);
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

  addMonster(word: Word, kind: MonsterEntity['kind'], zone: ZoneId, x: number, y: number, opts: { isEcho?: boolean; scripted?: 'loss' | 'trial'; elite?: ElitePick; kin?: string } = {}): MonsterEntity {
    const plate = this.add.graphics();
    const num = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '9px', fontStyle: 'bold', color: '#ffffff', resolution: 4 }).setOrigin(0.5);
    const label = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '9px', fontStyle: 'bold', color: this.bright ? '#2d2118' : '#f1e6d8', resolution: 4 }).setOrigin(0, 0.5);
    const marker = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '8px', fontStyle: 'bold', color: '#ffcf4a', resolution: 4 }).setOrigin(0.5, 1);
    const shadow = this.add.ellipse(0, 4, 18, 4, 0x000000, 0.6);
    // 怪物美术: the word's look, own colours on bright maps, the map's dark ramp on 蚀变 maps.
    const art = wordArt(word);
    const bk = `mon-${artKey(art)}${this.bright ? '-raw' : this.ramp ? `-${this.ramp[3]}` : ''}`;
    const sheetKey: Record<SheetId, string> = { d: 'dungeon', t: 'town', f: 'farm', b: 'battle', c: '' };
    const src = art.sheet === 'c' ? null : this.textures.exists(sheetKey[art.sheet]) ? (this.textures.get(sheetKey[art.sheet]).getSourceImage() as HTMLImageElement) : undefined;
    if (!this.textures.exists(bk) && src !== undefined) this.textures.addCanvas(bk, monsterCanvas(src, art, this.bright ? null : this.ramp ? shadeRamp(this.ramp) : SHADE_RAMP));
    const body = this.add.image(0, FEET, bk).setOrigin(0.5, 1);
    const container = this.add.container(x, y, [shadow, body, plate, num, label, marker]);
    const m: MonsterEntity = {
      uid: this.uid++,
      word,
      kind,
      zone,
      isEcho: !!opts.isEcho,
      scripted: opts.scripted,
      elite: opts.elite,
      kin: opts.kin,
      x,
      y,
      tx: x,
      ty: y,
      wait: Math.random() * 2,
      container,
      plate,
      num,
      label,
      marker,
      plateBox: null,
      body,
      stage: stageOf(this.ctrl.state, word),
    };
    const plain = !opts.isEcho && !opts.scripted && !opts.elite && !opts.kin && kind !== 'shadow';
    // 红名怪 (81): some met verbs in the field come as born red-name 结构魔.
    if (plain && redEligible(this.ctrl.state, word) && Math.random() < RED.chance) m.red = true;
    // 开口表达观点 (121): some monsters you have met open with a claim.
    else if (plain && opinionEligible(this.ctrl.state, word) && Math.random() < OPINION.chance) m.opinion = true;
    this.styleMonster(m);
    this.monsters.push(m);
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
    // On the scene map it takes a free place of the scene you died in (it lies there with its loot, not on another monster).
    const sp = this.nodes?.freeSpotIn(nearestScene(this.map.region, e.x, e.y));
    this.addMonster(w, 'new', z, sp?.x ?? e.x, sp?.y ?? e.y, { isEcho: true });
  }

  styleMonster(m: MonsterEntity) {
    const s = this.ctrl.state;
    // 斩杀: a word waiting for verification shows no letters on the map either.
    m.stage = !m.phrase && needsVerify(s, m.word, now(s)) ? 0 : stageOf(s, m.word, now(s));
    m.container.setScale(m.kind === 'shadow' ? 0.85 : 1);
    if (m.elite) this.dressElite(m);
    this.platesDirty = true;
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
    m.eliteDress = [edge, rim, ring, ...runes];
    if (!this.ctrl.state.settings.lessMotion) {
      const spin = this.tweens.addCounter({ from: 0, to: 360, duration: 7000, repeat: -1, onUpdate: (tw) => place(tw.getValue() ?? 0) });
      const glow = this.tweens.add({ targets: ring, alpha: { from: 1, to: 0.55 }, yoyo: true, repeat: -1, duration: 1100, ease: 'Sine.easeInOut' });
      m.container.once('destroy', () => (spin.remove(), glow.remove()));
    }
  }

  /** Names, numbers or marks may have changed (you moved, somebody came or went): drawn again on the next frame. */
  refreshPlates(): void {
    this.platesDirty = true;
  }

  /** 名牌 (1.0.108, 游戏设计「界面减法版 · 地图画面」): the monsters of the scene you stand in wear a small plate over
   *  their heads — the number that fights them, their name, and 「!」 (复习) or 「★」 (主线) — and nobody else does. What
   *  makes a monster special stands above it wherever it is. */
  private drawPlates(): void {
    this.platesDirty = false;
    const nav = this.nodes;
    const foes = nav ? nav.foes() : this.monsters;
    const circle = nav ? anchorPx(nav.here) : null;
    const star = starWords(this.ctrl.state);
    const INK = this.bright ? 0x2d2118 : 0x7a2630;
    const PAPER = this.bright ? 0xfffaf0 : 0x1a0f13;
    for (const m of this.monsters) {
      const no = foes.indexOf(m) + 1;
      m.container.setDepth(no ? 3100 + m.y : m.y);
      m.plate.clear();
      m.plateBox = null;
      const mark = this.markOf(m);
      const due = m.kind === 'due' && !mark;
      const main = !m.phrase && star.has(m.word.id);
      const top = headTop(m);
      const below = !!no && !!circle && plateBelow(m.x - circle.x, m.y - circle.y);
      let y0 = top;
      if (no) {
        const side = `${main ? '★' : ''}${due ? '!' : ''}`;
        m.num.setText(nav ? String(no) : '');
        m.label.setText(this.nameOf(m) + (side ? ' ' + side : ''));
        const numW = nav ? 9 : 0;
        const w = Math.ceil(m.label.width) + numW + 7;
        const hgt = Math.ceil(m.label.height) + 1;
        const cx = circle ? plateShift(m.x - circle.x, w) : 0;
        const x0 = Math.round(cx - w / 2);
        y0 = below ? FEET + 4 : top - hgt;
        m.plate.fillStyle(INK, 1).fillRect(x0, y0, w, hgt);
        m.plate.fillStyle(PAPER, 1).fillRect(x0 + 1, y0 + 1, w - 2, hgt - 2);
        if (numW) m.plate.fillStyle(this.bright ? 0xd2691e : 0xb32a34, 1).fillRect(x0 + 1, y0 + 1, numW, hgt - 2);
        // 归名进度: the teeth hang from the plate (4 for a word never named, 2, 1, none once its name is back).
        const teeth = [4, 2, 1][m.stage] ?? 0;
        m.plate.fillStyle(INK, 1);
        for (let i = 0; i < teeth; i++) m.plate.fillRect(x0 + numW + 4 + i * 5, y0 + hgt, 3, 1).fillRect(x0 + numW + 5 + i * 5, y0 + hgt + 1, 1, 1);
        m.num.setPosition(x0 + 1 + numW / 2, y0 + hgt / 2);
        m.label.setPosition(x0 + numW + 4, y0 + hgt / 2);
        m.plateBox = { x0: m.x + x0, x1: m.x + x0 + w, y0: m.y + y0, y1: m.y + y0 + hgt };
      } else {
        m.num.setText('');
        m.label.setText('');
      }
      m.marker.setText(mark?.text ?? '').setColor(mark?.color ?? '#ffcf4a');
      if (mark) m.marker.setStroke(this.bright ? '#2d2118' : '#0c0608', 2).setPosition(m.plateBox ? Math.round((m.plateBox.x0 + m.plateBox.x1) / 2 - m.x) : 0, below ? top : y0 - 1);
    }
  }

  /** What sets a monster apart from the others of its scene, or null. */
  private markOf(m: MonsterEntity): { text: string; color: string } | null {
    if (m.isEcho) return { text: '回响', color: '#ffcf4a' };
    if (m.elite) return { text: eliteLabel(m.elite.rule), color: '#ff9a3c' };
    if (m.phrase) return { text: '残句', color: '#ffcf4a' };
    if (m.rare) return { text: '◆', color: '#ffcf4a' };
    if (m.red) return { text: redAsleep(this.ctrl.state) ? '红名 · 沉睡' : '红名', color: '#ff4a4a' };
    if (m.opinion) return { text: '❝ 观点', color: '#ff8a7a' };
    if (m.challenge) return { text: '▲ 挑战', color: '#7fd4ff' };
    if (m.kin) return { text: '词族', color: '#9fe07a' };
    return null;
  }

  /** 名牌 (Lucas 2026-11-25): the meaning in Chinese once you have met the word (德语释义, 1.0.12: its definition on two
   *  short lines); three signs for a word never met and for 蚀变 words, always the same three (1.0.108: they no longer
   *  flicker). No German letters, no article. */
  nameOf(m: MonsterEntity): string {
    const w = m.word;
    if (m.phrase) {
      const x = SAYINGS.find((y) => y.id === m.phrase);
      return x ? `${x.a} …` : '……';
    }
    const p = this.ctrl.state.words[w.id];
    if (!p || (w.erode && !this.ctrl.lines.lights(m))) return garbled(w.id);
    const name = mapPlate(w, this.ctrl.state.settings, 16);
    return p.placed && !p.retired ? `测试跳过·${name}` : name; // 快速通道
  }

  /** The monster under this point of the map (its figure or its plate), the one in front when two overlap. */
  monsterAt(x: number, y: number): MonsterEntity | null {
    let best: MonsterEntity | null = null;
    let near = Infinity;
    for (const m of this.monsters) {
      const b = m.plateBox;
      const k = m.elite ? ELITE_SCALE : 1;
      const on = (Math.abs(x - m.x) <= 10 * k && y >= m.y + headTop(m) - 1 && y <= m.y + FEET + 4) || (!!b && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
      const d = Math.hypot(x - m.x, y - m.y);
      if (on && d < near) (best = m), (near = d);
    }
    return best;
  }

  removeMonster(m: MonsterEntity, how: 'scatter' | 'guiming' | 'flee') {
    this.monsters = this.monsters.filter((x) => x !== m);
    if (how === 'scatter') {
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
      // Its name was called on the battle screen (归名), or it ran: here it just goes.
      this.tweens.add({ targets: m.container, alpha: 0, duration: 400, onComplete: () => m.container.destroy() });
    }
    this.refreshPlates();
    this.nodes?.touch();
    if (!m.isEcho && !m.scripted) {
      this.respawnTimers[m.zone] = (this.respawnTimers[m.zone] ?? 0) + 1;
      this.time.delayedCall(CONFIG.map.respawnMs[0] + Math.random() * CONFIG.map.respawnMs[1], () => { // 1.0.35: 5–8 s (was 9–15)
        this.respawnTimers[m.zone] = Math.max(0, (this.respawnTimers[m.zone] ?? 1) - 1);
        if (this.scene.isActive()) this.refill(m.zone);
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
      if (this.bright) {
        sg.text.setText(st >= 3 ? w.de : garbled(w.id)).setColor(st >= 3 ? '#2d2118' : '#7a6a58');
        continue;
      }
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
    if (this.nodes) return; // the battle screen covers the whole map (1.0.108)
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
    const covers = ['hud', 'menu', 'scene-panel', 'scene-bar']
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

  /** 待机 (1.0.108): a standing monster rises one pixel for a moment, each on its own beat. Still with 「减少动效」. */
  private breathe(t: number): void {
    const calm = this.ctrl.state.settings.lessMotion;
    for (const m of this.monsters) {
      const y = FEET - (!calm && Math.sin(t / 420 + m.uid * 1.7) > 0.55 ? 1 : 0);
      if (!m.body || m.body.y === y) continue;
      m.body.setY(y);
      (m.eliteDress?.[0] as Phaser.GameObjects.Image | undefined)?.setY(y + ELITE_SCALE);
    }
  }

  update(t: number, dtMs: number) {
    const dt = Math.min(0.05, dtMs / 1000);
    if (this.platesDirty) this.drawPlates();
    this.breathe(t);
    this.plateTimer += dtMs;
    if (this.plateTimer > 200) {
      this.plateTimer = 0;
      this.fadeCoveredPlates();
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
    for (const m of this.monsters) {
      m.container.setDepth(m.y);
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
