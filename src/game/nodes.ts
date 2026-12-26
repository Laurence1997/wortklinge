import { inbox, postOpen } from '../core/post';
import { currentTask, isDone, mainStarScenes, mainTaskOfScene, targetScene } from '../core/mainline';
import { accentOf } from '../ui/theme';
import { faceIcon } from '../ui/icons';
import { RIFT } from '../core/rift';
import { adventurersIn } from '../core/adventurers';
import { activeGoes, errandsIn, favorOf, goTitle, isFieldScene, sceneHasTask, servicesIn, shortcutsFrom, soupFavor, spotsIn, troublesIn } from '../core/solve';
import { REGION_PERSUADE } from '../data/persuadeRegions';
// 0.5 小世界: point-and-click scenes on top of the 0.4 map. The world scene keeps drawing the map, monsters and
// other players; this class owns where you stand (a scene), moving along the route, where monsters spawn
// (4 per field scene since 1.0.37; the scene you stand in refills too), what a click on the map does, the scene panel on
// the right and the 操作条 at the bottom.
import { DUNGEON } from '../data/dungeon';
import { GRAM_DUNGEON } from '../core/gram/dungeons';
import { PARTNER } from '../core/gram/partner';
import { DUEL } from '../data/grammar/duels';
import { AI_TUTOR } from '../net/aiTutor';
import { sceneArtCanvas } from '../ui/sceneArt';
import { worldMap } from '../ui/worldMap';
import Phaser from 'phaser';
import { CONFIG } from '../core/config';
import { UNLOCK, has } from '../core/unlocks';
import { dialogOpen, toast } from '../ui/feedback';
import { isRetired, needsVerify, stageOf } from '../core/srs';
import { fieldCleared } from '../core/spawn';
import { lockedReason, sceneOpen, sceneProgress, sceneState } from '../core/sceneProgress';
import { erodeOpen, purified } from '../core/erosion';
import { challengeLevel } from '../core/challenge';
import { fastTrackWord } from '../core/combat';
import { fxOn, stackOf } from '../core/gearfx';
import { eliteLabel } from '../core/eliteRules';
import { isPlaced } from '../core/placement';
import type { ZoneId } from '../core/types';
import type { GameState } from '../core/state';
import { WORD_BY_ID } from '../data/words';
import { AREAS, HOME_SCENE, SCENE_BY_ID, SCENES, neighbours, nearestScene, routeTo, scenesOf, type SceneDef } from '../data/world';
import { h, isTyping } from '../ui/dom';
import { pxIcon, type PxIcon } from '../ui/pixelIcons';

/** UI 2.0 (1.0.81): the scene panel's pixel icons, one size. */
const ico = (n: PxIcon): HTMLElement => pxIcon(n, 24);
/** A person's own face; the plain figure only for someone nobody has drawn. */
const face = (who: string): HTMLElement => faceIcon(who) ?? ico('person');
import { giveKeys, type ThingKind } from './panelKeys';
import { sfx } from './audio';
import { MAP_H, ZONES, TILE, isBlocked, type NpcId } from './map';
import { clearOfBars, HERO_DY, nearestFirst, plateBelow, SPOTS } from './stand';
import { ERODE_DEFS, REGION_DEF, REGION_DEFS, regionLevels } from '../data/zones';
import type { MonsterEntity, WorldScene } from './WorldScene';

/** A 挑战怪's battle level as startBattle sets it: a 快速通道 / 推定会 word stands at max(its level, yours), others at challengeLevel. */
function tagLevel(s: GameState, m: MonsterEntity): number {
  return fastTrackWord(s, m.word) || isPlaced(s.words[m.word.id]) ? Math.max(m.word.lvl, s.level) : challengeLevel(s.level);
}

/** What kind of monster it is, for the tip under the mouse (1.0.11 试玩: a 挑战怪 says so, with its level, as on the map). */
export function monsterTag(s: GameState, m: MonsterEntity): string {
  return m.isEcho ? '回响' : m.elite ? eliteLabel(m.elite.rule) : m.phrase ? '残句' : m.rare ? '◆ 稀有' : m.challenge ? `▲ 挑战 Lv ${tagLevel(s, m)}` : !m.phrase && !m.isEcho && needsVerify(s, m.word) ? '待验证' : isRetired(s.words[m.word.id]) && !!m.word.art ? '复数 · 单数已斩杀' : m.kind === 'due' ? '! 复习' : m.kind === 'shadow' ? '旧识' : '新';
}

const NPC_ZH: Record<NpcId, string> = { hilde: '守火人 Hilde', greta: '导师 Greta', mira: '商人 Mira', konrad: '面包师傅 Konrad', examiner: '考官', brandt: '站长 Herr Brandt', lina: 'Lina', weber: '秩序会 Frau Weber' };
/** Short names for the panel's narrow buttons; the full name is in the tip, over the figure and in the dialog. */
const NPC_SHORT: Record<NpcId, string> = { hilde: '守火人', greta: '导师', mira: '商人', konrad: '面包师傅', examiner: '考官', brandt: '站长', lina: 'Lina', weber: '秩序会' };
const NPC_KIND: Partial<Record<NpcId, ThingKind>> = { hilde: 'keeper', examiner: 'examiner', mira: 'shop' };
const GATE_ZH: Record<number, string> = { 1: '穿过门回余烬营地', 2: '过桥回面包集市', 3: '过铁路桥去铁轨镇', ...Object.fromEntries(REGION_DEFS.map((d) => [d.region, `去${d.zh}`])) };
/** 纯键盘 (Lucas 2026-12-16, 1.0.103): arrow keys and WASD walk to the exit that way. */
const DIRS: Record<string, { x: number; y: number }> = {
  ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 }, s: { x: 0, y: 1 }, a: { x: -1, y: 0 }, d: { x: 1, y: 0 },
};
/** A button of the scene panel (1.0.108): what kind of thing it is decides its letter (panelKeys.ts). */
interface Thing {
  kind?: ThingKind;
  icon: HTMLElement;
  name: Array<HTMLElement | string>;
  tip?: string;
  /** How many things wait there: a small number on the icon. */
  count?: number;
  /** A whole row: a title, not a short name. */
  wide?: boolean;
  act: () => void;
}

/** Something on the map a click does something with (1.0.108): its name under the mouse, the scene it belongs to, and what
 *  happens once you stand there (nothing more for a circle). */
interface Spot {
  tip: string;
  scene: string;
  act?: () => void;
  /** Answers at once, wherever you are (a stall that is not open yet says so). */
  now?: () => void;
}

/** 0.6: each word's home scene (from the scene word groups). */
const HOME = HOME_SCENE; // own groups + 蚀变 groups (src/data/world.ts)

/** 1.0.12 试玩 #101: where you stand, for the status box (the field and its levels, or the scene's own name). */
export function placeLabel(sc: SceneDef): string {
  const zone = sc.zone ? ZONES.find((z) => z.id === sc.zone) : null;
  if (zone && sc.type === 'field') return `${zone.zh} · ${zone.levels}`;
  return sc.type === 'camp' ? `${sc.zh} · 安全区` : sc.zh;
}

export const anchorPx = (sc: SceneDef) => ({ x: sc.at.x * TILE + 8, y: sc.at.y * TILE + 8 });

/** 1.0.12 试玩 #27: a mouse button is held down somewhere; the scene panel waits so the click lands on the same button. */
let pressing = false;
let pressAt = 0;
let pressHooked = false;

/** 1.0.12 panel (Lucas 11-28): the scene panel can be folded to a slim bar so it stops covering the map's right side.
 *  Remembered per browser (localStorage, never in the save); a blocked storage just means it starts open. */
const MIN_KEY = 'wortklinge.scenePanelMin';
const readMin = (): boolean => {
  try {
    return localStorage.getItem(MIN_KEY) === '1';
  } catch {
    return false;
  }
};
const writeMin = (v: boolean): void => {
  try {
    localStorage.setItem(MIN_KEY, v ? '1' : '0');
  } catch {
    /* private window / blocked storage: only this page remembers */
  }
};

export class NodeNav {
  here!: SceneDef;
  hopping = false;
  private veil?: Phaser.GameObjects.Rectangle;
  private gfx?: Phaser.GameObjects.Graphics;
  private lines?: Phaser.GameObjects.Graphics;
  private labels: Phaser.GameObjects.Text[] = [];
  private panel: HTMLElement;
  /** 操作条 (1.0.108): the next step, at the bottom middle of the map. */
  private bar: HTMLElement;
  private dirty = true;
  private timer = 0;
  private hoverTimer = 0;
  private minimized = false;
  /** UI 2.0 (1.0.81): the folded exit list, open only while you keep it open (not saved). */
  private exitsOpen = false;

  constructor(private w: WorldScene) {
    let el = document.getElementById('scene-panel');
    if (!el) {
      el = h('div#scene-panel.panel');
      const modal = document.getElementById('modal');
      if (modal) modal.before(el);
      else document.body.append(el);
    }
    this.panel = el;
    this.panel.hidden = false;
    let bar = document.getElementById('scene-bar');
    if (!bar) {
      bar = h('div#scene-bar');
      el.before(bar); // before the panel: Tab goes through the bar first
    }
    this.bar = bar;
    this.minimized = readMin();
    this.panel.classList.toggle('min', this.minimized);
    if (!pressHooked) {
      pressHooked = true;
      document.addEventListener('pointerdown', () => ((pressing = true), (pressAt = Date.now())), true);
      for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, () => (pressing = false), true);
    }
  }

  get s() {
    return this.w.ctrl.state;
  }

  /** Hidden routes show once the sign's word can be read. */
  revealed = (sc: SceneDef): boolean => (!sc.hiddenBy || stageOf(this.s, WORD_BY_ID[sc.hiddenBy]) >= 3) && (!sc.openFlag || !!this.s.flags[sc.openFlag]);

  start(): void {
    const region = this.w.map.region;
    const hub = SCENE_BY_ID[AREAS.find((a) => a.region === region)!.hub];
    // First visit with the scene map: an old save wakes at the area's hub (游戏设计 第 5 块验收).
    if (!this.s.flags.nodeMap) {
      this.s.flags.nodeMap = true;
      this.here = hub;
    } else this.here = nearestScene(region, this.s.pos.x, this.s.pos.y, this.revealed);
    this.s.flags[`seenArea${region}`] = true;
    this.claim();
    if (this.here.type === 'road') this.s.flags[`road_${this.here.id}`] = true;
    // The 0.4 street map stays underneath (scenes stand on its tiles) but is veiled, so routes and monsters read first.
    this.veil?.destroy();
    this.veil = this.w.add.rectangle(0, 0, 8000, 8000, this.w.bright ? 0xfffaf0 : 0x07040a, this.w.bright ? CONFIG.map.veil * 0.4 : CONFIG.map.veil).setOrigin(0).setDepth(-1);
    this.place();
    this.draw();
  }

  stop(): void {
    this.panel.hidden = true;
    this.bar.hidden = true;
    this.point(null);
    this.veil?.destroy();
    this.veil = undefined;
  }

  private place(): void {
    this.w.refreshPlates();
    const p = anchorPx(this.here);
    this.w.player.setPosition(p.x, p.y + HERO_DY).setDepth(3002);
    this.s.pos = { x: p.x, y: p.y };
    this.w.cameras.main.centerOn(p.x, p.y);
    this.w.ctrl.refresh();
  }

  goHub(): void {
    const hub = scenesOf(this.w.map.region).find((x) => x.bonfire)!;
    this.here = hub;
    this.place();
    this.draw();
  }

  sceneOf(m: MonsterEntity): SceneDef {
    if (m.node && SCENE_BY_ID[m.node]) return SCENE_BY_ID[m.node];
    const sc = nearestScene(this.w.map.region, m.x, m.y);
    m.node = sc.id;
    return sc;
  }

  monstersIn(sc: SceneDef): MonsterEntity[] {
    return this.w.monsters.filter((m) => this.sceneOf(m) === sc);
  }

  /** The monsters of the scene you stand in, in the order of the numbers over their heads. */
  foes(): MonsterEntity[] {
    return this.here ? nearestFirst(this.monstersIn(this.here), anchorPx(this.here)) : [];
  }

  /** … and after them those one step away: who hears a name you call out (隔空点名). */
  near(): MonsterEntity[] {
    return [...this.foes(), ...neighbours(this.here.id).map((id) => SCENE_BY_ID[id]).filter(this.revealed).flatMap((sc) => nearestFirst(this.monstersIn(sc), anchorPx(this.here)))];
  }

  /** It comes over to where you stand. */
  fetch(m: MonsterEntity): void {
    if (this.sceneOf(m) === this.here) return;
    const { x, y } = this.freeSpotIn(this.here);
    m.node = this.here.id;
    Object.assign(m, { x, y, tx: x, ty: y });
    m.container.setPosition(x, y);
    this.w.refreshPlates();
  }

  open(sc: SceneDef): boolean {
    return sceneOpen(this.s, sc);
  }

  /** Slots of a scene: the zone keeps about CONFIG.map.zoneSlots monsters spread over its open scenes (at least
   *  CONFIG.map.slots each), so a zone with few open scenes is as full as one with many. */
  slotsOf(sc: SceneDef): number {
    if (sc.slots) return sc.slots;
    if (!this.open(sc)) return 0;
    const n = scenesOf(this.w.map.region).filter((x) => x.zone === sc.zone && !x.slots && x.type === 'field' && this.revealed(x) && this.open(x)).length;
    // 1.0.37 (Lucas 2026-12-04 按推荐): 4 per scene (1.0.35 had 4–6, too crowded); zone cap 48 stays a ceiling.
    return Math.min(CONFIG.map.slotsMax, Math.max(CONFIG.map.slots, Math.ceil(CONFIG.map.zoneSlots / Math.max(1, n))));
  }

  /** Field capacity of a zone in the scene map. */
  capacity(zone: ZoneId): number {
    return scenesOf(this.w.map.region)
      .filter((sc) => sc.zone === zone && this.revealed(sc))
      .reduce((a, sc) => a + this.slotsOf(sc), 0);
  }

  /** A free slot in this zone. 1.0.28 (Lucas 2026-12-03): the scene you stand in refills too, so a cleared scene no
   *  longer means walking to the next one and back.
   *  0.6 场景记忆法: a word with a home scene only ever stands there (null when its home is full);
   *  words without one (reviews from other zones, 残句, rare monsters) take any free scene of the zone.
   *  `nearYou` (复习来找你, 1.0.28): a due review leaves its home and comes to where you stand, else next door. */
  spot(zone: ZoneId, extra = false, wordId?: string, nearYou = false): { x: number; y: number; sc: SceneDef } | null {
    const home = wordId ? HOME[wordId] : undefined;
    const homeHere = home && home.region === this.w.map.region && home.zone === zone;
    const inZone = (sc: SceneDef | undefined): sc is SceneDef => !!sc && sc.zone === zone && sc.region === this.w.map.region && this.revealed(sc) && (sc.type === 'field' || sc.type === 'hidden');
    if (nearYou) {
      const near = [this.here, ...neighbours(this.here.id).map((id) => SCENE_BY_ID[id])].filter(inZone);
      for (const sc of near) if (this.slotsOf(sc) + (extra ? 1 : 0) - this.monstersIn(sc).length > 0) return this.freeSpotIn(sc);
    }
    const cands = homeHere
      ? [home].filter((sc) => this.revealed(sc))
      : scenesOf(this.w.map.region).filter((sc) => sc.zone === zone && this.revealed(sc));
    let best: SceneDef | null = null;
    let room = 0;
    for (const sc of cands) {
      const free = this.slotsOf(sc) + (extra ? 1 : 0) - this.monstersIn(sc).length;
      if (free > room || (free === room && free > 0 && Math.random() < 0.5)) (best = sc), (room = free);
    }
    if (!best || room <= 0) return null;
    return this.freeSpotIn(best);
  }

  freeSpotIn(sc: SceneDef): { x: number; y: number; sc: SceneDef } {
    const a = anchorPx(sc);
    // Clear of the monsters of the next scene too (the place under one circle is close to the one over the next).
    const free = SPOTS.filter(([dx, dy]) => clearOfBars(a.y + dy, plateBelow(dx, dy), MAP_H * TILE)).map(([dx, dy]) => ({ x: a.x + dx, y: a.y + dy })).filter((p) => !this.w.monsters.some((m) => Math.hypot(m.x - p.x, m.y - p.y) < 20));
    // Open ground first: nobody stands on a roof or in the water while there is room beside it (1.0.108).
    const open = free.find((p) => !isBlocked(this.w.map, Math.floor(p.x / TILE), Math.floor((p.y + 4) / TILE)));
    return { ...(open ?? free[0] ?? { x: a.x, y: a.y - 18 }), sc };
  }

  /** Hidden scenes are lucky: more 残句 in region 1, more rare monsters in region 2. */
  lucky(sc: SceneDef): boolean {
    return !!sc.lucky && Math.random() < CONFIG.map.luckyChance;
  }

  // ---- moving -------------------------------------------------------------------------------------

  /** 地图能直接点 (1.0.108): a click means the thing under it. What stands in another scene is walked to first. */
  click(px: number, py: number): void {
    if (this.w.ctrl.uiBlocking()) return;
    if (this.bar.contains(document.activeElement)) (document.activeElement as HTMLElement).blur(); // back to the map
    const spot = this.under(px, py);
    if (!spot) return;
    if (spot.now) spot.now();
    else if (this.hopping) this.instead = spot;
    else if (spot.scene === this.here.id) spot.act?.();
    else this.travel(spot.scene, spot.act);
  }

  /** Clicked while walking: from the next circle on, go there instead. */
  private instead: Spot | null = null;

  /** What lies under this point of the map: a monster, a person, the fire, a sign, a door, a way out, a circle. */
  private under(px: number, py: number): Spot | null {
    const s = this.s;
    const { map, ctrl } = this.w;
    const m = this.w.monsterAt(px, py);
    if (m) return { tip: `${this.w.nameOf(m).replace(/\n/g, ' ')} · ${monsterTag(s, m)}`, scene: this.sceneOf(m).id, act: () => this.w.monsters.includes(m) && this.fight(m) };
    const scenes = scenesOf(map.region).filter(this.revealed);
    const on = (t: { x: number; y: number }, up: number, down: number) => Math.abs(px - t.x * TILE - 8) <= 11 && py >= t.y * TILE + 8 - up && py <= t.y * TILE + 8 + down;
    const does = (sc: SceneDef | undefined, tip: string, kind: string, data?: string): Spot | null => (sc ? { tip, scene: sc.id, act: () => ctrl.interact({ kind, data }) } : null);
    for (const n of map.npcs) {
      const sc = on(n, 24, 9) ? scenes.find((x) => this.peopleIn(x).includes(n.id)) : undefined;
      if (!sc) continue;
      const shut = this.shut(n.id);
      if (shut) return { tip: shut, scene: sc.id, now: () => toast(shut) };
      return n.id === 'hilde' ? { tip: this.nameOfNpc(n.id), scene: sc.id, act: () => this.keeper() } : does(sc, this.nameOfNpc(n.id), 'npc', n.id);
    }
    if (on(map.bonfire, 14, 10)) return does(scenes.find((x) => x.bonfire), '篝火', 'bonfire');
    if (map.region === 1 && on(map.sign, 12, 10)) return { tip: '告示牌（语法）', scene: 'r1-camp', act: () => ctrl.panels.showRules() };
    const sign = this.w.signTexts.find((x) => Math.abs(px - x.x) <= 11 && Math.abs(py - x.y) <= 11);
    if (sign) return does(scenes.find((x) => x.signs?.includes(sign.wordId)), '路牌', 'sign', sign.wordId);
    if (on(map.door, 10, 26)) {
      const sc = scenes.find((x) => x.type === 'door' && x.door);
      return does(sc, sc?.zh ?? '', 'door', sc?.id);
    }
    const gate = map.gates.find((x) => on(x, 10, 10));
    if (gate) return does(scenes.find((x) => x.gate === gate.to), GATE_ZH[gate.to], 'gate', String(gate.to));
    const sc = scenes.find((x) => Math.hypot(anchorPx(x).x - px, anchorPx(x).y - py) < 18);
    return sc && sc !== this.here ? { tip: `去 ${sc.no} ${sc.zh}`, scene: sc.id } : null;
  }

  /** The hand and the name under the mouse. */
  private point(spot: Spot | null): void {
    const cv = this.w.game?.canvas;
    if (!cv) return;
    cv.style.cursor = spot ? 'pointer' : '';
    if (cv.title !== (spot?.tip ?? '')) cv.title = spot?.tip ?? '';
  }

  hover(): void {
    const p = this.w.input.activePointer;
    const at = this.w.cameras.main.getWorldPoint(p.x, p.y);
    this.point(this.w.ctrl.uiBlocking() ? null : this.under(at.x, at.y));
  }

  /** People of this scene (Lina once she is freed). */
  private peopleIn(sc: SceneDef): NpcId[] {
    return [...(sc.npcs ?? []), ...(sc.id === 'r3-platz' && this.s.flags.linaFreed ? (['lina'] as NpcId[]) : [])];
  }

  /** 三角度体检 6 (1.0.88): Mira from her shop level, the examiner from Lv2 (when the 入学测试 question comes); before
   *  that, one line that says so. */
  private shut(n: NpcId): string {
    if (n === 'mira' && !has(this.s.level, 'shop')) return `Mira 的摊子 ${UNLOCK.shop} 级开张`;
    if (n === 'examiner' && this.s.level < 2) return '考官：2 级再来找我';
    return '';
  }

  private nameOfNpc(n: NpcId): string {
    return n === 'weber' && this.s.flags.weber18 ? 'Frau Weber' : NPC_ZH[n];
  }

  /** Walk along the route to this scene; `then` runs once you stand in it. False when the walk could not start. */
  travel(id: string, then?: () => void): boolean {
    if (this.hopping || this.w.ctrl.uiBlocking() || id === this.here.id) return false;
    const path = routeTo(this.here.id, id, this.revealed);
    if (!path) return false;
    this.hopping = true;
    this.instead = null;
    this.dirty = true;
    let taken = 0;
    const step = () => {
      taken++;
      const next = SCENE_BY_ID[path.shift()!];
      // 越区引导: a field above your level asks first (the same question walking in asked).
      // 1.0.12 试玩 #56: answering 「进去」 resumes the trip to the same destination.
      if (!next || (next.zone && next.zone !== this.here.zone && !this.w.ctrl.mayEnterZone(next.zone, () => this.travel(id, then)))) return this.arrive();
      const p = anchorPx(next);
      sfx.step();
      this.w.player.setFlipX(p.x < this.w.player.x);
      this.w.player.play('walk', true);
      this.w.tweens.add({
        targets: this.w.player,
        x: p.x,
        y: p.y + HERO_DY,
        // 区内路网: one route and no side paths, so a long walk speeds up after the first steps (a step a third as long).
        duration: CONFIG.map.hopSec * 1000 * (taken >= 3 ? CONFIG.map.hopFast : 1),
        ease: 'Sine.easeInOut',
        onComplete: () => {
          this.here = next;
          this.s.pos = { x: p.x, y: p.y };
          this.w.ctrl.refresh();
          this.claim();
          const to = this.instead;
          this.instead = null;
          if (to?.scene === this.here.id) this.arrive(to.act);
          else if (to) {
            this.hopping = false;
            if (!this.travel(to.scene, to.act)) this.arrive();
          } else if (path.length) step();
          else this.arrive(then);
        },
      });
    };
    step();
    return true;
  }

  /** The status box's elite line (1.0.118): walk to it; in its scene already, fight it. */
  toElite(): void {
    const m = this.w.monsters.find((x) => x.elite);
    if (!m) return;
    if (this.sceneOf(m) === this.here) this.fight(m);
    else this.travel(this.sceneOf(m).id);
  }

  /** 近路 (说服对象): straight to another scene of this region. */
  jump(id: string): void {
    const sc = SCENE_BY_ID[id];
    if (!sc || this.hopping || this.w.ctrl.uiBlocking() || sc.region !== this.w.map.region) return;
    this.here = sc;
    this.place();
    this.arrive();
  }

  private arrive(then?: () => void): void {
    this.hopping = false;
    this.w.player.anims.stop();
    this.w.player.setTexture('hero0');
    // Fields left half-empty while you stood in them refill now that you have moved.
    for (const z of new Set(scenesOf(this.w.map.region).map((x) => x.zone).filter(Boolean))) this.w.fillZone(z as ZoneId);
    this.w.placeElite();
    this.claim();
    this.draw();
    // 驿站 (0.6 第 6 块): crossroads you have stood on become teleport targets from Lv21.
    if (this.here.type === 'road') this.s.flags[`road_${this.here.id}`] = true;
    if (this.here.id === 'r1-x') this.w.ctrl.sawNeighbour();
    if (this.here.zone === 'fahrplanhalle' && this.here.type === 'field') this.w.ctrl.maybeLina();
    if (this.here.id === 'r3-hide') this.s.flags.zeroSeen = true;
    if (this.here.id === 'r17-hide') this.w.ctrl.reveal17();
    // 怪物诅咒 教学: the first cursed monster waits just past the hall gate (Lv25+).
    if (this.here.id === 'r3-fx' && this.s.level >= CONFIG.curse.from && !this.s.flags.curseTaught) this.s.flags.curseNext = true;
    if (then && !this.w.ctrl.uiBlocking()) then();
  }

  /** 全量筛选: the words you named in town live here → pay their stored XP (one line in the scene panel). */
  private claimMsg: { scene: string; text: string } | null = null;
  private claim(): void {
    this.w.refreshPlates();
    const r = this.w.ctrl.claimScene(this.here.id);
    if (r) {
      this.claimMsg = { scene: this.here.id, text: `你在城里认出的 ${r.words} 个词就住在这里 · +${r.xp} 经验` };
      this.dirty = true;
    }
  }

  // ---- drawing ------------------------------------------------------------------------------------

  draw(): void {
    this.gfx?.destroy();
    this.lines?.destroy();
    for (const t of this.labels) t.destroy();
    this.labels = [];
    const g = (this.gfx = this.w.add.graphics().setDepth(3000));
    const ln = (this.lines = this.w.add.graphics().setDepth(-0.5)); // on the ground, under everybody's feet
    const list = scenesOf(this.w.map.region).filter(this.revealed);
    // 明亮画风: route and circles in the region's accent on a bright map; dark red on 蚀变 maps.
    const bright = this.w.bright;
    const accent = parseInt(accentOf(this.w.map.region).slice(1), 16);
    for (const a of list)
      for (const id of neighbours(a.id)) {
        const b = SCENE_BY_ID[id];
        if (!this.revealed(b) || a.id > b.id) continue;
        const secret = a.type === 'hidden' || b.type === 'hidden';
        // 1.0.108: on a bright map the road itself is the route; only a hidden path has no road under it.
        if (bright && !secret) continue;
        const pa = anchorPx(a);
        const pb = anchorPx(b);
        // 区内路网 (方案 3): one route; only the hidden path is gold. UI 到 7 分 (1.0.90): drawn as a worn dirt track
        // with pixel stepping stones instead of a flat line.
        const col = secret ? 0xb8963a : 0x7a2630;
        ln.lineStyle(bright ? 6 : 4, bright ? 0xd8b98c : 0x2a1418, bright ? 0.45 : 0.55);
        ln.lineBetween(pa.x, pa.y, pb.x, pb.y);
        const len = Math.hypot(pb.x - pa.x, pb.y - pa.y);
        const nx = -(pb.y - pa.y) / Math.max(1, len);
        const ny = (pb.x - pa.x) / Math.max(1, len);
        for (let d = 11, i = 0; d < len - 10; d += 6, i++) {
          const k = d / len;
          const off = i % 2 ? 1.2 : -1.2;
          const x = Math.round(pa.x + (pb.x - pa.x) * k + nx * off);
          const y = Math.round(pa.y + (pb.y - pa.y) * k + ny * off);
          ln.fillStyle(0x2d2118, bright ? 0.35 : 0.6).fillRect(x - 1, y, 3, 2);
          ln.fillStyle(col, bright ? 0.95 : 0.8).fillRect(x - 1, y - 1, 3, 2);
        }
      }
    const mainHere = mainStarScenes(this.s);
    for (const sc of list) {
      const p = anchorPx(sc);
      const color = bright
        ? sc.type === 'door' ? 0xc0392b : sc.type === 'hidden' ? 0xb8963a : sc.type === 'road' ? 0x8a7a68 : accent
        : sc.type === 'camp' ? 0xffb347 : sc.type === 'door' ? 0xff2040 : sc.type === 'hidden' ? 0xffcf4a : sc.type === 'road' ? 0x9a8a80 : 0xc23040;
      // 区内路网 进度 (方案 3): a field scene you have not started is a grey dashed ring; one under way has an arc of
      // its colour as far round as you have met its words; one whose words you have all met is filled, with a tick.
      const st = sc.type === 'field' ? sceneState(sceneProgress(this.s, sc)) : null;
      const pr = st === 'part' ? sceneProgress(this.s, sc) : null;
      const grey = bright ? 0xa09a90 : 0x6a6260;
      // UI 到 7 分: a pixel stone plate (octagon, drop shadow, dark edge) under the progress ring.
      const oct = (r: number, dx = 0, dy = 0) => { const c = r * 0.42; return [[-c, -r], [c, -r], [r, -c], [r, c], [c, r], [-c, r], [-r, c], [-r, -c]].map(([x, y]) => new Phaser.Math.Vector2(p.x + x + dx, p.y + y + dy)); };
      g.fillStyle(0x000000, bright ? 0.22 : 0.4).fillPoints(oct(10, 1, 2), true);
      g.fillStyle(bright ? 0x2d2118 : 0x000000, 1).fillPoints(oct(10.5), true);
      g.fillStyle(st === 'done' ? color : bright ? 0xfffaf0 : 0x07040a, st === 'done' ? 1 : bright ? 0.97 : 0.9).fillPoints(oct(9.5), true);
      if (st === 'new') {
        g.lineStyle(1.5, grey, 1);
        for (let a = 0; a < 12; a++) g.beginPath().arc(p.x, p.y, 9, (a * Math.PI) / 6, (a * Math.PI) / 6 + Math.PI / 12).strokePath();
      } else if (pr) {
        g.lineStyle(1, grey, 1).strokeCircle(p.x, p.y, 9);
        const end = -Math.PI / 2 + (Math.PI * 2 * pr.met) / Math.max(1, pr.total);
        g.lineStyle(bright ? 2.5 : 2, color, 1).beginPath().arc(p.x, p.y, 9, -Math.PI / 2, end).strokePath();
      } else g.lineStyle(bright ? 1.5 : 1, color, 1).strokeCircle(p.x, p.y, 9);
      if (sc === this.here) g.lineStyle(2, bright ? 0x2d2118 : 0xffffff, 1).strokeCircle(p.x, p.y, 12);
      // done: a small pixel pennant on the plate's top right (was a tick)
      if (st === 'done') {
        const fx = Math.round(p.x + 7), fy = Math.round(p.y - 15);
        g.fillStyle(0x2d2118, 1).fillRect(fx, fy, 1, 9);
        g.fillStyle(0x2d2118, 1).fillRect(fx + 1, fy - 1, 7, 6);
        g.fillStyle(bright ? 0x2f9e44 : 0x7ad08a, 1).fillRect(fx + 1, fy, 6, 4);
        g.fillStyle(0xffffff, 0.5).fillRect(fx + 1, fy, 6, 1);
      }
      // 全量筛选: XP waiting here (待领) → a small gold dot beside the circle until it is claimed.
      if (this.s.screen?.pending?.[sc.id]?.length) g.fillStyle(0xffcf4a, 1).fillCircle(p.x + 9, p.y - 8, 2.5);
      // 学习主线 (1.0.31): a gold ★ beside the scenes of the current task that still have a 必会词 to write.
      if (mainHere.has(sc.id))
        this.labels.push(
          this.w.add
            .text(p.x - 11, p.y - 9, '★', { fontFamily: '"Courier New", monospace', fontSize: '10px', color: '#ffcf4a', fontStyle: 'bold', stroke: '#2d2118', strokeThickness: 3, resolution: 4 })
            .setOrigin(0.5)
            .setDepth(3002),
        );
      // 用德语解决问题 (2026-12-04): a 麻烦事 or 办事 waits here → a 「?」 on the right of the circle.
      if (sceneHasTask(this.s, sc.id))
        this.labels.push(
          this.w.add
            .text(p.x + 11, p.y - 9, '?', { fontFamily: '"Courier New", monospace', fontSize: '11px', color: '#4ad0ff', fontStyle: 'bold', stroke: '#2d2118', strokeThickness: 3, resolution: 4 })
            .setOrigin(0.5)
            .setDepth(3002),
        );
      this.labels.push(
        this.w.add
          .text(p.x, p.y, String(sc.no), { fontFamily: '"Courier New", monospace', fontSize: '8px', color: st === 'done' ? '#ffffff' : st === 'new' ? (bright ? '#8a847a' : '#9a928a') : bright ? '#2d2118' : '#e8dccf', fontStyle: bright ? 'bold' : '', resolution: 4 })
          .setOrigin(0.5)
          .setDepth(3001),
      );
    }
    // 篝火「抽查和复习」(1.0.13): the 守火人 stands with a 「!」 and how many questions wait.
    const camp = this.w.ctrl.campBadge();
    const keeper = this.w.map.npcs.find((n) => n.id === 'hilde');
    if (camp && keeper)
      this.labels.push(
        this.w.add
          .text(keeper.x * TILE + 17, keeper.y * TILE + 4, `! ${camp > 99 ? '99+' : camp}`, { fontFamily: '"Courier New", monospace', fontSize: '10px', color: '#ffcf4a', fontStyle: 'bold', stroke: '#2d2118', strokeThickness: 3, resolution: 4 })
          .setOrigin(0, 0.5)
          .setDepth(3002),
      );
    this.dirty = true;
  }

  // ---- the scene panel ----------------------------------------------------------------------------

  tick(dtMs: number): void {
    // The battle screen may stay a moment after the fight is settled (归名): nothing of the map shows over it.
    const fighting = !!this.w.ctrl.battle || !!this.w.ctrl.boss || !(document.getElementById('battle')?.hidden ?? true);
    this.panel.hidden = fighting;
    this.bar.hidden = fighting || !this.bar.childElementCount || this.w.ctrl.uiBlocking(); // a dialog sits in the same place
    if ((this.hoverTimer += dtMs) > 150) (this.hoverTimer = 0), this.hover(); // the map moves under a still mouse
    this.timer += dtMs;
    if (!this.dirty && this.timer < 500) return;
    this.fitTop();
    // 1.0.12 试玩 #27: never rebuild under a pressed mouse button (mousedown and mouseup would hit different nodes),
    // and the 500 ms refresh only swaps the panel when its content actually changed.
    if (pressing && Date.now() - pressAt < 1500) return;
    this.timer = 0;
    const full = this.dirty;
    this.dirty = false;
    this.render(!full);
    this.w.fitPanelOffset();
  }

  /** 1.0.12 试玩 #28: the panel starts below the top menu, however many rows the menu wraps to. */
  private fitTop(): void {
    const menu = document.getElementById('menu');
    if (!menu) return;
    const top = Math.max(56, Math.round(menu.getBoundingClientRect().bottom + 8));
    if (this.panel.style.top === `${top}px`) return;
    this.panel.style.top = `${top}px`;
    this.panel.style.maxHeight = `calc(100vh - ${top + 164}px)`;
  }

  touch(): void {
    this.dirty = true;
  }

  /** Fold / unfold the scene panel (its header button, or P). */
  toggleMin(): void {
    this.minimized = !this.minimized;
    writeMin(this.minimized);
    this.panel.classList.toggle('min', this.minimized);
    this.dirty = true;
    this.render();
    this.w.fitPanelOffset();
  }

  /** 1–9 fight the monster with that number over its head; 空格 fights the nearest or, with none here, walks on. */
  key(e: KeyboardEvent): boolean {
    // 1.0.12 试玩 #85: M toggles the big map (a second M closes it).
    if (e.key.toLowerCase() === 'm' && this.w.ctrl.panels.open === 'bigmap' && !isTyping() && !dialogOpen()) {
      this.w.ctrl.panels.close();
      return true;
    }
    if (this.hopping || this.w.ctrl.uiBlocking()) return false;
    if (/^[1-9]$/.test(e.key) && !isTyping()) {
      const m = this.foes()[Number(e.key) - 1];
      if (m) this.fight(m);
      return !!m;
    }
    if (e.key.toLowerCase() === 'm') {
      this.bigMap();
      return true;
    }
    if (e.key.toLowerCase() === 'p' && !isTyping() && !e.ctrlKey && !e.metaKey && !e.altKey) {
      this.toggleMin();
      return true;
    }
    // 纯键盘 (Lucas 2026-12-16「按推荐」, 1.0.103): 方向键 / WASD = the exit that way; the letter on a panel button
    // presses it. 空格 / Enter: a monster here first (1.0.108, was 「去哪」 at once). Tab picks 「去哪」 (Enter presses
    // it), then goes on through the panel's buttons.
    if (isTyping() || e.ctrlKey || e.metaKey || e.altKey || dialogOpen()) return false;
    const focus = document.activeElement as HTMLElement | null;
    const onControl = !!focus && /^(BUTTON|INPUT|TEXTAREA|SELECT|SUMMARY|A)$/.test(focus.tagName);
    const go = this.bar.querySelector<HTMLButtonElement>('.sb-go:not([disabled])');
    // On the 「去哪」 button Enter walks; 空格 stays what the bar says it is.
    if ((e.key === 'Enter' && !onControl) || (e.key === ' ' && (!onControl || focus === go))) {
      if (e.repeat) return true; // a key held since the last fight starts nothing
      const m = this.foes()[0];
      if (m) this.fight(m);
      else go?.click();
      return !!m || !!go;
    }
    if (e.key === 'Tab' && !e.shiftKey && !onControl && go) {
      go.focus();
      return true;
    }
    const dir = DIRS[e.key] ?? DIRS[e.key.toLowerCase()];
    if (dir) {
      const to = this.exitToward(dir);
      if (to) this.travel(to.id);
      else toast('那个方向没有路');
      return true;
    }
    const k = e.key.toUpperCase();
    const btn = this.thingKeys.get(k);
    if (btn && !btn.disabled && btn.isConnected) {
      btn.click();
      return true;
    }
    // 武器的词条 out here (1.0.125, 信息栏 has their buttons): X cashes 叠写 in, unless this bonfire has the 裂隙 on it.
    if (k === 'X' && stackOf(this.s)) {
      if (!e.repeat) this.w.ctrl.cashOnMap();
      return true;
    }
    // 0 opens the box for 隔空点名.
    if (k === '0' && fxOn(this.s, 'call')) {
      if (!e.repeat) this.w.ctrl.lines.openCall();
      return true;
    }
    return false;
  }

  /** The 裂隙 stands here, and X is its letter. */
  get riftHere(): boolean {
    return !!this.here.bonfire && this.s.level >= RIFT.from;
  }

  /** 纯键盘: the revealed neighbour lying most nearly in direction `d` (within about 60°), or null. */
  exitToward(d: { x: number; y: number }): SceneDef | null {
    const at = this.here.at;
    let best: SceneDef | null = null;
    let bestScore = 0.5;
    for (const id of neighbours(this.here.id)) {
      const x = SCENE_BY_ID[id];
      if (!x || !this.revealed(x)) continue;
      const vx = x.at.x - at.x;
      const vy = x.at.y - at.y;
      const len = Math.hypot(vx, vy) || 1;
      const score = (vx * d.x + vy * d.y) / len;
      if (score > bestScore) (best = x), (bestScore = score);
    }
    return best;
  }

  /** 纯键盘: the arrow that points from here to a neighbour (for the exit buttons). */
  private arrowTo(x: SceneDef): string {
    const a = Math.atan2(x.at.y - this.here.at.y, x.at.x - this.here.at.x);
    return ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
  }

  /** 纯键盘: letter → panel button, rebuilt on every render. */
  private thingKeys = new Map<string, HTMLButtonElement>();

  private fight(m: MonsterEntity): void {
    if (this.hopping || this.w.ctrl.uiBlocking() || this.w.frozen) return;
    this.w.ctrl.encounter(m);
  }

  /** 蚀变 (rev 341): an open 蚀变 scene says so; once all its advanced words are gone it reads 已净化. */
  private erodeTag(sc: SceneDef): HTMLElement | string {
    if (!sc.erodeSeg || !erodeOpen(this.s, sc.erodeSeg)) return '';
    const lv = regionLevels(sc.erodeSeg).join('–');
    return purified(this.s, sc.eroded, sc.erodeSeg)
      ? h('span.small', { style: 'color:var(--gold, #ffcf4a)' }, ' · 已净化')
      : h('span.small', { style: 'color:#c06cff' }, ` · 蚀变 Lv ${lv}`);
  }

  /** 守火人: the review questions waiting, or a talk when there are none — from the panel, by R, or by a click on the map. */
  private keeper(): void {
    if (this.w.ctrl.campBadge()) this.w.ctrl.openCamp();
    else this.w.ctrl.interact({ kind: 'npc', data: 'hilde' });
  }

  /** What this scene offers, in a fixed order: the camp's own services, then what only this place has. Only what is open
   *  shows (三角度体检 6, 1.0.88). */
  private thingsOf(sc: SceneDef): Thing[] {
    const s = this.s;
    const ctrl = this.w.ctrl;
    const out: Thing[] = [];
    const go = (kind: string, data?: string) => () => ctrl.interact({ kind, data });
    const camp = sc.type === 'camp' && !!sc.bonfire;
    // 入学测试 paused half-way: the examiner's button carries on with it.
    const paused = !!sc.bonfire && !!s.placeRun && !s.placeRun.daily;
    if (paused) out.push({ kind: 'examiner', icon: face('examiner'), name: [`入学测试：接着测（已答 ${s.placeRun!.results?.length ?? 0} 题）`], wide: true, act: () => ctrl.openPlacement(false) });
    if (sc.bonfire && has(s.level, 'bonfireRest')) out.push({ kind: 'fire', icon: ico('fire'), name: ['篝火休息'], tip: '回满血，存下金币', act: go('bonfire') });
    for (const n of this.peopleIn(sc)) {
      if (this.shut(n) || (n === 'examiner' && paused)) continue;
      const due = n === 'hilde' ? ctrl.campBadge() : 0;
      out.push({
        kind: NPC_KIND[n] ?? 'people',
        icon: face(n),
        name: [n === 'weber' && s.flags.weber18 ? 'Frau Weber' : NPC_SHORT[n]],
        tip: due ? `${NPC_ZH[n]}：${due} 道复习题，一组 10 题，不扣血` : this.nameOfNpc(n),
        count: due,
        act: n === 'hilde' ? () => this.keeper() : go('npc', n),
      });
    }
    // 留存改版 (1.0.59): the 「今天」 card and the courier's bag at every bonfire.
    if (sc.bonfire && has(s.level, 'dailies')) out.push({ kind: 'today', icon: ico('today'), name: ['今天'], tip: '今天的三件事', act: () => ctrl.showDailies() });
    if (sc.bonfire && postOpen(s)) out.push({ kind: 'mail', icon: ico('mail'), name: ['信'], tip: '信使送来的信', count: inbox(s).length, act: () => ctrl.openPost() });
    // 审查修订: one 「AI 对话」 entry; the modes (决斗场, AI 批改造句, 小作文) are inside.
    if (camp && s.level >= Math.min(DUEL.from, AI_TUTOR.grade)) out.push({ kind: 'ai', icon: ico('chat'), name: ['AI 对话'], act: () => ctrl.openAiHub() });
    if (camp && s.level >= PARTNER.from) out.push({ icon: ico('partner'), name: ['复习伙伴'], act: () => ctrl.choosePartner() });
    if (camp && s.level >= RIFT.from) out.push({ kind: 'rift', icon: ico('rift'), name: ['裂隙'], tip: '一层一层往下打，只靠你会的德语', act: () => ctrl.enterRift() });
    if (camp && s.level >= GRAM_DUNGEON.from.ablaut) out.push({ kind: 'gram', icon: ico('cave'), name: ['语法秘境'], tip: '一层只练一条语法', act: () => ctrl.enterGramDungeon() });
    // 告示牌 (Lucas 2026-11-28): der/die/das and pronunciation rules at the spawn camp; the same book as the menu's 语法.
    if (sc.id === 'r1-camp') out.push({ kind: 'board', icon: ico('gram'), name: ['告示牌'], tip: '语法：der / die / das 和发音', act: () => ctrl.panels.showRules() });
    if (sc.signs?.length) out.push({ icon: ico('sign'), name: ['看路牌'], act: () => ctrl.readSigns(sc.signs!) });
    if (sc.bonfire && (s.post?.embers ?? 0) > 0) out.push({ icon: ico('ember'), name: ['火种'], tip: '手机上复习攒的：换铁箱，或让信使提前送信', count: s.post!.embers, act: () => ctrl.useEmber() });
    if (sc.id === 'r1-camp' && soupFavor(s)) out.push({ icon: ico('soup'), name: ['领一碗汤'], tip: '回血，每小时一碗', act: () => ctrl.takeSoupNow() });

    if (sc.id === 'r3-hide' && s.level >= DUNGEON.from) out.push({ kind: 'way', icon: ico('train'), name: ['进入零号站台'], wide: true, act: () => ctrl.enterDungeon() });
    // 用德语解决问题 (2026-12-04). A search under way comes first: every field scene could be the place.
    if (isFieldScene(sc.id)) for (const id of activeGoes(s, sc.region)) out.push({ kind: 'event', icon: ico('pin'), name: [`就是这儿？${goTitle(id)}`], wide: true, act: () => ctrl.solveHere(id) });
    for (const t of troublesIn(s, sc.id)) out.push({ kind: 'event', icon: ico('trouble'), name: [`麻烦：${t.title}`], tip: t.who, wide: true, act: () => ctrl.openTrouble(t.id) });
    for (const e of errandsIn(s, sc.id)) out.push({ kind: 'event', icon: ico('errand'), name: [`办事：${e.title}`], wide: true, act: () => ctrl.openErrand(e.id) });
    const talks: Thing[] = [];
    for (const sp of s.level >= 3 ? spotsIn(sc.id) : []) {
      const p = Object.values(REGION_PERSUADE).flat().find((x) => x.id === sp.id);
      if (!p) continue;
      const f = favorOf(s, sp.id);
      const name = `${f === 'full' ? '✓ ' : f === 'half' ? '½ ' : ''}${p.npc.split('（')[0]}：${p.title.split('：').pop()}`;
      talks.push({ kind: f === 'full' ? undefined : 'people', icon: ico('talk'), name: [name], tip: p.npc, wide: true, act: () => ctrl.openSpot(sp.id) });
    }
    out.push(...talks.filter((t) => t.kind), ...talks.filter((t) => !t.kind));
    // 游荡的冒险者: the AI players standing in this scene now (name plate always says AI).
    for (const a of adventurersIn(sc, !!sc.erodeSeg && erodeOpen(s, sc.erodeSeg))) out.push({ kind: 'ai', icon: face(a.name), name: [h('span.ai-tag', 'AI'), ` ${a.name}${a.erode ? '（被困的幸存者）' : ''}`], tip: a.origin, wide: true, act: go('adv', a.id) });
    for (const sv of servicesIn(s, sc.id)) if (sv.spot.effect.kind === 'service') out.push({ icon: ico('heart'), name: [sv.spot.effect.label], tip: '回血，每小时一次', wide: true, act: () => ctrl.takeServiceNow(sv.spot.id) });
    for (const c of shortcutsFrom(s, sc.id)) out.push({ icon: ico('shortcut'), name: [`近路：去 ${SCENE_BY_ID[c.to].no} ${SCENE_BY_ID[c.to].zh}`], wide: true, act: () => this.jump(c.to) });
    const eb = ERODE_DEFS.find((e) => e.scene === sc.id);
    const region = this.w.map.region;
    if (sc.door) out.push({ kind: 'way', icon: ico('door'), name: [eb ? eb.doorAct : REGION_DEF[region] ? REGION_DEF[region]!.doorAct : region === 3 ? '走上末班站台' : region === 2 ? '推开秤房的门' : '敲门'], wide: true, act: go('door', sc.id) });
    if (sc.gate) out.push({ kind: 'way', icon: ico('gate'), name: [GATE_ZH[sc.gate]], wide: true, act: go('gate', String(sc.gate)) });
    return out;
  }

  /** The buttons: two to a row (icon left, letter right), titles on a row of their own; a short one left over takes a row. */
  private thingButtons(things: Thing[], keyed: Map<string, HTMLButtonElement>): HTMLElement[] {
    const letters = giveKeys(things.map((t) => t.kind));
    let half: HTMLElement | null = null;
    const out = things.map((t, i) => {
      const b = h(
        'button.btn',
        { title: t.tip, onclick: () => void (!this.hopping && !this.w.ctrl.uiBlocking() && t.act()) },
        h('span.sp-ic', t.icon, t.count ? h('i.sp-n', t.count > 99 ? '99+' : String(t.count)) : ''),
        h('span.sp-nm', ...t.name),
        letters[i] ? h('kbd', letters[i]) : '',
      ) as HTMLButtonElement;
      if (letters[i]) keyed.set(letters[i], b);
      if (!t.wide) {
        b.classList.add('half');
        half = half ? null : b;
      } else {
        half?.classList.remove('half');
        half = null;
      }
      return b;
    });
    (half as HTMLElement | null)?.classList.remove('half');
    return out;
  }

  private lastSig = '';

  private render(onlyIfChanged = false): void {
    this.renderBar();
    const sc = this.here;
    const zone = sc.zone ? ZONES.find((z) => z.id === sc.zone) : null;
    // 纯键盘 (1.0.103): each kind of thing has its letter (1.0.108: a fixed one, panelKeys.ts).
    const keyed = new Map<string, HTMLButtonElement>();
    const things = this.thingButtons(this.thingsOf(sc), keyed);
    const exits = neighbours(sc.id)
      .map((id) => SCENE_BY_ID[id])
      .filter(this.revealed)
      .sort((a, b) => a.no - b.no)
      .map((x) => h('button.btn.sp-exit', { onclick: () => this.travel(x.id), title: '方向键或 WASD 也能走' }, h('kbd', this.arrowTo(x)), h('b.px', String(x.no)), h('span.sp-nm', x.zh)));
    const kids: Array<HTMLElement | string> = [
      h(
        'div.sp-head',
        h('button.sp-min', { onclick: () => this.toggleMin(), title: this.minimized ? '展开场景面板（P）' : '收起场景面板（P）' }, this.minimized ? '«' : '–'),
        h('b', `${sc.no} ${sc.zh}`), h('span.muted', zone ? ` ${zone.levels}` : sc.type === 'camp' ? ' 安全区' : ''), this.erodeTag(sc)),
      this.claimMsg?.scene === sc.id ? h('div.small', { style: 'color:var(--gold, #ffcf4a)' }, this.claimMsg.text) : '',
      sceneArtCanvas(sc.id, this.s) ?? '',
      sc.zone
        ? h(
            'div.sp-sec',
            sc.type === 'field' ? this.progressLine(sc) : '',
            sc.type === 'field' ? this.lockedLine(sc) : '',
            fieldCleared(this.s, sc.zone) ? h('div.small', { style: 'color:var(--gold, #ffcf4a)' }, '这里的词你大多会了，去下一区吧') : '',
          )
        : '',
      things.length ? h('div.sp-sec.sp-grid', ...things) : '',
      // The exits fold into one button (the circles on the map do the same job) beside the big map, on the same two columns.
      h(
        'div.sp-sec.sp-grid.sp-foot',
        exits.length
          ? h(
              'button.btn.half',
              { 'aria-expanded': String(this.exitsOpen), title: '也可以直接点地图上的圆牌', onclick: () => ((this.exitsOpen = !this.exitsOpen), this.render()) },
              h('span.sp-ic', ico('exit')),
              h('span.sp-nm', `出口 ${exits.length}`),
              h('span.sp-fold', this.exitsOpen ? '▾' : '▸'),
            )
          : '',
        h(`button.btn${exits.length ? '.half' : ''}`, { onclick: () => this.bigMap(), title: '大地图（M）' }, h('span.sp-ic', ico('map')), h('span.sp-nm', '大地图'), h('kbd', 'M')),
        ...(this.exitsOpen ? exits : []),
      ),
    ];
    const sig = kids.map((k) => (typeof k === 'string' ? k : k.outerHTML)).join('');
    if (onlyIfChanged && sig === this.lastSig) return;
    this.lastSig = sig;
    this.panel.replaceChildren(...kids);
    this.thingKeys = keyed;
  }

  private barSig = '';

  /** 操作条 (1.0.108): the next step, always in the same place. With monsters here 空格 fights the nearest and Tab picks
   *  「去哪」; with none 空格 walks on. */
  private renderBar(): void {
    const fight = !this.hopping && this.foes().length > 0;
    const go = this.goButton(this.hopping);
    const kids: HTMLElement[] = [];
    if (fight) kids.push(h('button.btn.primary.sb-fight', { onclick: () => this.foes()[0] && this.fight(this.foes()[0]), title: '也可以直接点一只怪，或者按它头上的数字' }, h('kbd', '空格'), '打最近的一只'));
    if (go) {
      go.classList.add('sb-go');
      go.classList.toggle('primary', !fight);
      go.prepend(h('kbd', fight ? 'Tab' : '空格'));
      kids.push(go);
    }
    const sig = kids.map((k) => k.outerHTML).join('');
    if (sig === this.barSig) return;
    this.barSig = sig;
    const kept = this.bar.contains(document.activeElement);
    // A click must not leave the button focused: the next 空格 means the map again.
    for (const k of kids) k.onmousedown = (e) => e.preventDefault();
    this.bar.replaceChildren(...kids);
    if (kept && !this.hopping) this.bar.querySelector<HTMLElement>('.sb-go')?.focus();
  }

  /** 区内路网 进度: 「这格的词 met / total」 at the top of the panel. */
  private progressLine(sc: SceneDef): HTMLElement {
    const pr = sceneProgress(this.s, sc);
    const st = sceneState(pr);
    const must = mainTaskOfScene(sc.id);
    return h(
      'div.small.muted',
      st === 'done' ? `${pr.total} 个词都打过了 ✓` : `打过 ${pr.met} / ${pr.total} 个词`,
      must ? h('span.gold', ` · 主线「${must.zh.split('：')[0]}」${isDone(this.s, must) ? ' ✓' : ''}`) : '',
    );
  }

  /** 1.0.40 (Lucas 2026-12-04): a scene with no new word you can meet now says why; the 操作条 says where to go. */
  private lockedLine(sc: SceneDef): HTMLElement | string {
    const pr = sceneProgress(this.s, sc);
    if (pr.open || sceneState(pr) === 'done') return '';
    const why = lockedReason(this.s, sc);
    return why ? h('div.small', { style: 'color:var(--gold, #b8963a)' }, why) : '';
  }

  /** 区内路网 (方案 3): the first scene along this region's route that still has a word you can meet now. */
  nextOpenScene(): SceneDef | null {
    return (
      scenesOf(this.w.map.region)
        .filter((x) => x.type === 'field' && x !== this.here && this.revealed(x))
        .sort((a, b) => a.no - b.no)
        .find((x) => sceneProgress(this.s, x).open) ?? null
    );
  }

  /** 学习主线 (1.0.31): walk to the current task's scene (in this region), when you're not standing in it. */
  private mainButton(busy: boolean): HTMLElement | null {
    const id = targetScene(this.s);
    const t = currentTask(this.s);
    const sc = id ? SCENE_BY_ID[id] : null;
    if (!sc || !t || sc.region !== this.w.map.region || sc === this.here || !this.revealed(sc)) return null;
    if (!this.s.flags.brotDone) return null; // 三角度体检 6: the bread first; the tutorial points at it
    return h('button.btn.primary', { disabled: busy, onclick: () => this.travel(sc.id), title: '沿着路走到当前主线任务的场景' }, h('span.gold', '★ '), `主线：去 ${sc.no} ${sc.zh}`);
  }

  /** 1.0.52 (试玩 12-04, Lucas 选 1): one 「去哪」 button. The main-line scene wins; 「下一个没学完的格子」 only when
   *  there is no main-line scene to walk to (none, another region, or you are standing in it). 1.0.108: in the 操作条. */
  private goButton(busy: boolean): HTMLElement | null {
    // the very first monster (and the talk that leads to it): nothing to do but call it
    if (!this.s.flags.brotDone && (!this.s.flags.intro || this.foes().some((m) => m.word.id === 'brot'))) return null;
    return this.bossButton(busy) ?? this.mainButton(busy) ?? this.nextButton(busy);
  }

  /** 试玩 12-09 #3 (Lucas 按推荐): once this region's boss door opens (level and 40% 半名) and the boss was never
   *  beaten, the one 「去哪」 button points at the door. */
  private bossButton(busy: boolean): HTMLElement | null {
    const r = this.w.map.region;
    const door = scenesOf(r).find((x) => x.type === 'door' && x.door);
    if (!door || door === this.here || !this.revealed(door) || !this.w.ctrl.bossDoorReady(r)) return null;
    return h('button.btn.primary', { disabled: busy, onclick: () => this.travel(door.id), title: '首领的门开了：沿着路走过去' }, ico('boss'), `首领：去 ${door.no} ${door.zh}`);
  }

  private nextButton(busy: boolean): HTMLElement | null {
    const t = this.nextOpenScene();
    if (!t) return null;
    return h('button.btn.primary', { disabled: busy, onclick: () => this.travel(t.id), title: '沿着路走到下一个没学完的格子' }, ico('exit'), `去 ${t.no} ${t.zh}`);
  }

  /** 驿站 (0.6 第 6 块 细则一): from Lv21, free jumps to any crossroads you have visited, only from a bonfire/hub. */
  private waystation(): HTMLElement | string {
    const s = this.s;
    if (!has(s.level, 'waystation')) return '';
    const atFire = !!this.here.bonfire;
    const roads = SCENES.filter((x) => x.type === 'road' && s.flags[`road_${x.id}`] && x.id !== this.here.id);
    return h(
      'div.waystation',
      h('h3', `驿站 · 片区路口${atFire ? '' : '（在篝火或主城才能用）'}`),
      roads.length
        ? h(
            'div.row',
            { style: 'flex-wrap:wrap;gap:6px' },
            ...roads.map((x) =>
              h(
                'button.btn',
                {
                  disabled: !atFire,
                  onclick: () => {
                    this.w.ctrl.panels.close();
                    if (x.region === this.w.map.region) {
                      this.here = x;
                      this.place();
                      this.arrive();
                    } else this.w.ctrl.travel(x.region, anchorPx(x));
                  },
                },
                `${AREAS.find((a) => a.region === x.region)!.zh} · ${x.zh}`,
              ),
            ),
          )
        : h('div.small.muted', '还没走到过任何路口。'),
    );
  }

  /** 大地图: every area; open ones you have visited can be entered (you arrive at their hub). */
  bigMap(): void {
    if (this.w.ctrl.uiBlocking() || this.hopping) return;
    const s = this.s;
    const open = (r: number) => r <= this.w.map.region || !!s.flags[`seenArea${r}`] || (r === 2 && !!s.flags.bossKills && s.level >= CONFIG.region2Level) || (r === 3 && !!s.flags.boss2Kills) || (r >= 4 && !!s.flags[`boss${r - 1}Kills`]);
    const go = (r: number) => {
      this.w.ctrl.panels.close();
      if (r === this.w.map.region) this.goHub();
      else {
        const hub = SCENE_BY_ID[AREAS.find((a) => a.region === r)!.hub];
        this.w.ctrl.travel(hub.region, anchorPx(hub));
      }
    };
    this.w.ctrl.panels.showBigMap(
      h(
        'div.bigmap',
        worldMap({
          current: this.w.map.region,
          level: s.level,
          open,
          visited: (r) => r === this.w.map.region || !!s.flags[`seenArea${r}`] || r === 1,
          killed: (f) => !!s.flags[f],
          zeroSeen: !!s.flags.zeroSeen,
          go,
        }),
        this.waystation(),
      ),
    );
    if (has(s.level, 'waystation') && !s.flags.waystationSeen) {
      s.flags.waystationSeen = true;
      toast('驿站开了：在篝火或主城，可以从大地图直接传到去过的片区路口，免费。', 'gold');
    }
  }
}
