// 音频 (游戏设计 十三「音频」). 1.0.72 (Lucas 2026-12-09 选方案 1「混合」+ 附加 A): the music is CC0 track files
// (src/game/music.ts), loaded only when a scene needs them, cross-faded, played once (twice if short) and then rested
// for 1.5–2.5 minutes, picked from a pool of 4–6 tracks per region; code adds the layers around them (wind and birds on daily maps, the fire by the bonfire, the drone and
// whispers on 蚀变 maps and in 零号站台, a heartbeat at low HP). Sound effects are CC0 files with the old code bleeps
// as fallback. If a track cannot be loaded (offline, single-file build) the old code-generated tune / drone plays.
// Spoken lines use the browser's German voice; music ducks while it speaks.

import { battleTracks, mapTracks, normalBattleTracks, SFX_FILES, TRACKS, type BattleKind, type SfxFile } from './music';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** Track files (gain = music volume × FILE_GAIN) → duck → master. */
let songBus: GainNode | null = null;
let duckBus: GainNode | null = null;
/** Code layers and the fallback tune (gain = music volume × 0.35, as before 1.0.72). */
let musicBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let sfxVerb: ConvolverNode | null = null;
let musicVol = 0.5;
let sfxVol = 0.7;
const FILE_GAIN = 0.6;
const BASE = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';

function makeCtx(): boolean {
  if (ctx) return true;
  try {
    ctx = new AudioContext();
  } catch {
    return false;
  }
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  duckBus = ctx.createGain();
  duckBus.connect(master);
  songBus = ctx.createGain();
  songBus.gain.value = musicVol * FILE_GAIN;
  songBus.connect(duckBus);
  musicBus = ctx.createGain();
  musicBus.gain.value = musicVol * 0.35;
  musicBus.connect(master);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = sfxVol * 0.5;
  sfxBus.connect(master);
  // A short room for the code-made chimes.
  sfxVerb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 1.6);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  sfxVerb.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.25;
  sfxVerb.connect(wet).connect(sfxBus);
  void loadSfx();
  return true;
}

export function initAudio(music: number, sfx: number): void {
  musicVol = music;
  sfxVol = sfx;
  const fresh = !ctx;
  if (!makeCtx() || !ctx) return;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
  setVolumes(music, sfx);
  if (fresh) direct();
}

export function setVolumes(music: number, sfx: number): void {
  musicVol = music;
  sfxVol = sfx;
  if (songBus) songBus.gain.value = music * FILE_GAIN;
  if (musicBus) musicBus.gain.value = music * 0.35;
  if (sfxBus) sfxBus.gain.value = sfx * 0.5;
}

/** 标题页: the theme starts with the first click or key (browsers keep audio locked until then). */
export function titleMusic(music: number, sfx: number): void {
  want.title = true;
  const go = () => {
    window.removeEventListener('pointerdown', go, true);
    window.removeEventListener('keydown', go, true);
    if (want.title) initAudio(music, sfx);
  };
  window.addEventListener('pointerdown', go, true);
  window.addEventListener('keydown', go, true);
}

// ---- Track loading ------------------------------------------------------------------------------------------------

const buffers = new Map<string, AudioBuffer | null>();
const loading = new Map<string, Promise<AudioBuffer | null>>();

function load(name: string): Promise<AudioBuffer | null> {
  if (buffers.has(name)) return Promise.resolve(buffers.get(name) ?? null);
  const had = loading.get(name);
  if (had) return had;
  const p = fetch(`${BASE}music/${name}.ogg`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((ab) => ctx!.decodeAudioData(ab))
    .catch(() => null)
    .then((b) => {
      loading.delete(name);
      buffers.set(name, b);
      // Decoded tracks are big (≈ 30 MB for 90 s): keep only the last five (map, fight and the prefetched fight tune).
      const live = [...buffers.keys()].filter((k) => buffers.get(k));
      while (live.length > 5) buffers.delete(live.shift()!);
      return b;
    });
  loading.set(name, p);
  return p;
}

// ---- The director: what should play now ---------------------------------------------------------------------------

const want = {
  title: false,
  bright: false,
  region: 1,
  mapSeen: false,
  battle: 'normal' as BattleKind,
  inBattle: false,
  fightHold: false,
  dungeon: false,
  camp: false,
  story: false,
};

type Plan = { key: string; list: readonly string[]; rest: boolean; layer: 'birds' | 'drone' | 'none'; fallback: 'tune' | 'drone' };

function plan(): Plan | null {
  if (want.title && !want.mapSeen) return { key: 'title', list: TRACKS.title, rest: false, layer: 'none', fallback: 'tune' };
  if (!want.mapSeen) return null;
  if (want.inBattle && want.battle !== 'normal') {
    const list = battleTracks(want.battle, want.region);
    return { key: `b-${want.battle}-${want.region}`, list, rest: false, layer: 'none', fallback: 'drone' };
  }
  // 普通战斗也换曲 (Lucas 12-10, 1.0.96): the region's lively tune. It stays on for a few seconds after a fight
  // (want.fightHold) so a run of fights in one cell plays one tune instead of flipping back and forth.
  // 1.0.99: a fight beats a story dialog (tutorial fights come with named-speaker talk, which used to keep the calm
  // map/story tune on through the fight — Lucas 12-10「打怪是舒缓的」).
  if ((want.inBattle || want.fightHold) && !want.dungeon) {
    const list = normalBattleTracks(want.bright, want.region);
    if (list) return { key: `n-${list.join(',')}`, list, rest: false, layer: 'none', fallback: 'tune' };
  }
  if (want.story && !want.inBattle) return { key: 'story', list: TRACKS.story, rest: false, layer: 'none', fallback: 'tune' };
  const dark = want.dungeon || !want.bright;
  if (want.dungeon) return { key: 'zero', list: TRACKS.zero, rest: true, layer: 'drone', fallback: 'drone' };
  if (want.camp && want.bright) return { key: 'camp', list: TRACKS.camp, rest: false, layer: 'none', fallback: 'tune' };
  const list = mapTracks(want.bright, want.region);
  return { key: `m-${list.join(',')}`, list, rest: true, layer: dark ? 'drone' : 'birds', fallback: dark ? 'drone' : 'tune' };
}

let curKey = '';
let curLayer: Plan['layer'] = 'none';
let gen = 0;
let song: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
let cycleTimer: number | null = null;
/** The last two tracks per plan, never picked again right away. */
const recent = new Map<string, string[]>();
/** A track already chosen (and downloaded) ahead of time for a plan, see prefetchFight(). */
const preset = new Map<string, string>();
function pickTrack(p: Plan): string {
  const pre = preset.get(p.key);
  if (pre) {
    preset.delete(p.key);
    return pre;
  }
  const last = recent.get(p.key) ?? [];
  const pool = p.list.filter((t) => !last.includes(t));
  const name = (pool.length ? pool : p.list)[Math.floor(Math.random() * (pool.length || p.list.length))];
  recent.set(p.key, [name, ...last].slice(0, Math.min(2, new Set(p.list).size - 1)));
  return name;
}

function direct(): void {
  if (!ctx) return;
  const p = plan();
  updateLayers(p);
  if (!p) return;
  if (p.key === curKey) return;
  curKey = p.key;
  start(p, false);
  prefetchFight();
}

/** On a daily map, choose and download the next fight tune now, so a fight's music starts with the fight instead of
 *  a download later (1.0.99: it used to arrive late and keep playing on the map after the fight). */
function prefetchFight(): void {
  if (want.inBattle || want.fightHold || want.dungeon || !want.mapSeen) return;
  const list = normalBattleTracks(want.bright, want.region);
  if (!list) return;
  const p: Plan = { key: `n-${list.join(',')}`, list, rest: false, layer: 'none', fallback: 'tune' };
  if (!preset.has(p.key)) preset.set(p.key, pickTrack(p));
  void load(preset.get(p.key)!);
}

function stopSong(fade: number) {
  if (cycleTimer) window.clearTimeout(cycleTimer);
  cycleTimer = null;
  if (!song || !ctx) return;
  const { src, gain } = song;
  const t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setValueAtTime(gain.gain.value, t);
  gain.gain.linearRampToValueAtTime(0.0001, t + fade);
  try {
    src.stop(t + fade + 0.05);
  } catch {
    /* already stopped */
  }
  song = null;
}

/** Play the plan's next track; `afterRest` = this follows a quiet minute. */
function start(p: Plan, afterRest: boolean): void {
  const my = ++gen;
  stopSong(afterRest ? 0.1 : 1.6);
  const name = pickTrack(p);
  void load(name).then((buf) => {
    if (my !== gen || !ctx || !songBus) return;
    if (!buf) return fallback(p);
    stopFallback();
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(1, t + 1.6);
    src.connect(gain).connect(songBus);
    src.start(t);
    song = { src, gain };
    nameOf.set(src, name);
    // 播一阵歇一阵 (不听腻, Lucas 12-09): a track plays once (twice if under a minute), then fades and rests 90–150 s.
    const playFor = buf.duration * (buf.duration < 60 ? 2 : 1);
    if (!p.rest && p.list.length < 2) return;
    cycleTimer = window.setTimeout(() => {
      if (my !== gen) return;
      if (!p.rest) return start(p, false);
      stopSong(4);
      const quiet = 90_000 + Math.random() * 60_000;
      cycleTimer = window.setTimeout(() => my === gen && start(p, true), quiet);
    }, playFor * 1000);
  });
}

/** For tests and the console: what the director chose and what is sounding. */
export function musicDebug(): { key: string; track: string | null; layer: string; ctx: string; fallback: boolean; ducked: number } {
  return { key: curKey, track: song ? nameOf.get(song.src) ?? null : null, layer: curLayer, ctx: ctx?.state ?? 'none', fallback: fbNodes.length > 0, ducked };
}
const nameOf = new WeakMap<AudioBufferSourceNode, string>();

// ---- Public hooks -------------------------------------------------------------------------------------------------

/** Called whenever a map is drawn: a bright daily map, or (false) a 蚀变 / C1 map. */
export function setMusicMood(bright: boolean, region: number): void {
  want.bright = bright;
  want.region = region;
  want.mapSeen = true;
  want.title = false;
  direct();
}

/** A fight starts / ends. Normal fights keep the map's music; elite fights and bosses bring their own. */
let holdTimer = 0;
/** How long the fight tune keeps going after a normal fight ends (the next monster in the cell): 8 s in 1.0.96 made it
 *  sound like map music (Lucas 12-10), 4 s since 1.0.99. */
export const FIGHT_HOLD_MS = 4000;
export function setBattleMusic(on: boolean, kind: BattleKind = 'normal'): void {
  clearTimeout(holdTimer);
  const wasNormal = want.inBattle && want.battle === 'normal';
  want.inBattle = on;
  want.battle = on ? kind : 'normal';
  want.fightHold = !on && wasNormal;
  if (want.fightHold) holdTimer = window.setTimeout(() => ((want.fightHold = false), direct()), FIGHT_HOLD_MS);
  if (!on) setLowHp(false);
  direct();
}

/** 零号站台 run: its own track and the drone, fights inside keep it. */
let storyOff = 0;
/** A long talk with a named character (ui/feedback say(), Lucas 12-09 选 2) plays a story tune. Closing waits 4 s so a
 *  scene told in several dialogs back to back keeps one tune instead of flipping between map and story music. */
export function setStoryMusic(on: boolean): void {
  clearTimeout(storyOff);
  if (on) {
    if (!want.story) (want.story = true), direct();
  } else if (want.story) storyOff = window.setTimeout(() => ((want.story = false), direct()), 4000);
}

export function setDungeonMusic(on: boolean): void {
  want.dungeon = on;
  direct();
}

let campSince = 0;
let fireGain: GainNode | null = null;
/** Polled every second: distance to the bonfire in pixels (0 = in the camp scene, Infinity = none). Near it the fire
 *  crackles; standing by it for ~3 s brings the camp tune, walking off (> 100 px) the map's music again. */
export function setBonfireDistance(d: number): void {
  if (!ctx) return;
  const near = d < 40;
  if (near && !campSince) campSince = Date.now();
  if (!near) campSince = 0;
  const camp = want.camp ? d < 100 : near && Date.now() - campSince > 2500;
  if (camp !== want.camp) {
    want.camp = camp;
    direct();
  }
  const level = want.inBattle || want.dungeon || !want.mapSeen ? 0 : Math.max(0, Math.min(1, 1 - d / 160));
  if (level > 0 && !fireGain) startFire();
  if (fireGain) fireGain.gain.setTargetAtTime(level * 0.5, ctx.currentTime, 0.4);
}

// ---- Code layers --------------------------------------------------------------------------------------------------

let layerNodes: AudioNode[] = [];
let layerTimer: number | null = null;

function updateLayers(p: Plan | null) {
  const layer = p?.layer ?? 'none';
  if (layer === curLayer) return;
  curLayer = layer;
  for (const n of layerNodes) {
    try {
      (n as AudioScheduledSourceNode).stop?.();
    } catch {
      /* already stopped */
    }
    n.disconnect();
  }
  layerNodes = [];
  if (layerTimer) window.clearTimeout(layerTimer);
  layerTimer = null;
  if (layer === 'birds') startBirds();
  if (layer === 'drone') startDroneLayer();
}

let noise: AudioBuffer | null = null;
function noiseBuffer(): AudioBuffer {
  if (noise) return noise;
  const buf = ctx!.createBuffer(1, ctx!.sampleRate * 3, ctx!.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (noise = buf);
}
function noiseSrc(loop = true): AudioBufferSourceNode {
  const s = ctx!.createBufferSource();
  s.buffer = noiseBuffer();
  s.loop = loop;
  return s;
}

/** Daily maps: a soft breeze and a bird now and then, under the music and through the rests. */
function startBirds() {
  if (!ctx || !musicBus) return;
  const wind = noiseSrc();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 500;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.08;
  const lg = ctx.createGain();
  lg.gain.value = 250;
  lfo.connect(lg).connect(lp.frequency);
  const g = ctx.createGain();
  g.gain.value = 0.06;
  wind.connect(lp).connect(g).connect(musicBus);
  wind.start();
  lfo.start();
  layerNodes.push(wind, lfo, lg, lp, g);
  const chirp = () => {
    if (!ctx || !musicBus || curLayer !== 'birds') return;
    const t = ctx.currentTime;
    const base = 2400 + Math.random() * 1800;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(musicBus);
    const n = 2 + Math.floor(Math.random() * 4);
    for (let k = 0; k < n; k++) {
      const at = t + k * (0.09 + Math.random() * 0.05);
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(base, at);
      o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.4), at + 0.05);
      o.frequency.exponentialRampToValueAtTime(base * 0.9, at + 0.08);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0001, at);
      og.gain.exponentialRampToValueAtTime(0.05, at + 0.01);
      og.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
      o.connect(og).connect(pan);
      o.start(at);
      o.stop(at + 0.1);
    }
    layerTimer = window.setTimeout(chirp, 3000 + Math.random() * 7000);
  };
  layerTimer = window.setTimeout(chirp, 2000);
}

/** 蚀变 maps and 零号站台: the old low drone and whispers, quieter, under the track. */
function startDroneLayer() {
  if (!ctx || !musicBus) return;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 380;
  const g = ctx.createGain();
  g.gain.value = 0.5;
  lp.connect(g).connect(musicBus);
  layerNodes.push(lp, g);
  for (const f of [55, 55 * 1.5, 55 * 1.007]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    const og = ctx.createGain();
    og.gain.value = 0.08;
    o.connect(og).connect(lp);
    o.start();
    layerNodes.push(o, og);
  }
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lg = ctx.createGain();
  lg.gain.value = 160;
  lfo.connect(lg).connect(lp.frequency);
  lfo.start();
  layerNodes.push(lfo, lg);
  const next = () => {
    if (curLayer !== 'drone') return;
    whisper(0.18);
    layerTimer = window.setTimeout(next, 8000 + Math.random() * 14000);
  };
  layerTimer = window.setTimeout(next, 5000);
}

/** Unintelligible whispering: band-passed noise with a wobbling formant. */
function whisper(vol: number) {
  if (!ctx || !musicBus) return;
  const src = noiseSrc(false);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 6;
  const t = ctx.currentTime;
  for (let i = 0; i < 8; i++) bp.frequency.setValueAtTime(700 + Math.random() * 1600, t + i * 0.25);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.4);
  g.gain.linearRampToValueAtTime(0, t + 2.3);
  const pan = ctx.createStereoPanner();
  pan.pan.value = Math.random() * 2 - 1;
  src.connect(bp).connect(g).connect(pan).connect(musicBus);
  src.start(t, Math.random(), 2.4);
}

/** The bonfire: crackles and a low roar, level set by setBonfireDistance. */
function startFire() {
  if (!ctx || !musicBus) return;
  fireGain = ctx.createGain();
  fireGain.gain.value = 0;
  fireGain.connect(musicBus);
  const roar = noiseSrc();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 280;
  const rg = ctx.createGain();
  rg.gain.value = 0.25;
  roar.connect(lp).connect(rg).connect(fireGain);
  roar.start();
  const crackle = () => {
    if (!ctx || !fireGain) return;
    if (fireGain.gain.value > 0.01) {
      const t = ctx.currentTime;
      const s = noiseSrc(false);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1500 + Math.random() * 3000;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.15 + Math.random() * 0.35, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.01 + Math.random() * 0.04);
      s.connect(hp).connect(g).connect(fireGain);
      s.start(t, Math.random() * 2, 0.08);
    }
    window.setTimeout(crackle, 30 + Math.random() * 260);
  };
  crackle();
}

let heartbeatTimer: number | null = null;
/** Low HP in a fight (< 30 %): a heartbeat over everything. */
export function setLowHp(on: boolean): void {
  if (on === !!heartbeatTimer) return;
  if (heartbeatTimer) window.clearInterval(heartbeatTimer);
  heartbeatTimer = null;
  if (!on || !ctx) return;
  const beat = () => {
    thump(0);
    thump(0.22);
  };
  beat();
  heartbeatTimer = window.setInterval(beat, 1000);
}

function thump(delay: number) {
  if (!ctx || !musicBus) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(70, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.18);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(g).connect(musicBus);
  o.start(t);
  o.stop(t + 0.25);
}

let ducked = 0;
/** Music steps back while a German line is read aloud. */
function duck(on: boolean) {
  if (!ctx || !duckBus) return;
  ducked = Math.max(0, ducked + (on ? 1 : -1));
  duckBus.gain.setTargetAtTime(ducked ? 0.45 : 1, ctx.currentTime, 0.15);
}

// ---- Fallback: the 0.8.4–1.0.69 code-made music, only when a track file cannot be loaded ---------------------------

let fbNodes: AudioNode[] = [];
let tuneTimer: number | null = null;

function stopFallback() {
  if (tuneTimer) window.clearInterval(tuneTimer);
  tuneTimer = null;
  for (const n of fbNodes) {
    try {
      (n as AudioScheduledSourceNode).stop?.();
    } catch {
      /* already stopped */
    }
    n.disconnect();
  }
  fbNodes = [];
}

function fallback(p: Plan) {
  stopFallback();
  if (p.fallback === 'tune') startTune(want.region);
  else startDrone();
}

const TUNE_KEY = [0, 0, 5, 2, 7, 9, 3, 4, 10, 2, 7, 5, 9, 0, 5, 2, 7];
const TUNE_BPM = [0, 92, 104, 98, 100, 86, 94, 96, 102, 108, 90, 98, 84, 92, 104, 98, 100];
const PENTA = [0, 2, 4, 7, 9];
const PROG: Array<[number, boolean]> = [[0, true], [7, true], [9, false], [5, true]];

function hz(semi: number): number {
  return 261.63 * Math.pow(2, semi / 12);
}

function note(freq: number, t: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function startTune(region: number) {
  if (!ctx || !musicBus) return;
  const bus = ctx.createBiquadFilter();
  bus.type = 'lowpass';
  bus.frequency.value = 3200;
  bus.connect(musicBus);
  fbNodes.push(bus);
  let seed = region * 9301 + 49297;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const melody: Array<number | null> = [];
  let deg = 2;
  for (let i = 0; i < 32; i++) {
    if (i % 2 === 1 && rnd() < 0.45) {
      melody.push(null);
      continue;
    }
    deg = Math.max(0, Math.min(9, deg + Math.round((rnd() - 0.5) * 3)));
    melody.push(deg);
  }
  const key = TUNE_KEY[region] ?? 0;
  let step = 0;
  let next = ctx.currentTime + 0.1;
  const tick = () => {
    if (!ctx) return;
    const spb = 60 / (TUNE_BPM[region] ?? 96) / 2;
    while (next < ctx.currentTime + 0.25) {
      const bar = Math.floor(step / 8) % 4;
      const [root, major] = PROG[bar];
      const s8 = step % 8;
      if (s8 === 0 || s8 === 4) note(hz(key + root - 24), next, spb * 1.8, 'triangle', 0.32, bus);
      const arp = [0, major ? 4 : 3, 7, 12][s8 % 4];
      if (s8 % 2 === 1) note(hz(key + root + arp - 12), next, spb * 0.9, 'square', 0.035, bus);
      const m = melody[step % 32];
      if (m !== null && m !== undefined && (step < 32 || rnd() > 0.15)) note(hz(key + PENTA[m % 5] + 12 * Math.floor(m / 5)), next, spb * 1.6, 'triangle', 0.16, bus);
      next += spb;
      step = (step + 1) % 64;
    }
  };
  tick();
  tuneTimer = window.setInterval(tick, 90);
}

function startDrone() {
  if (!ctx || !musicBus) return;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 420;
  lp.connect(musicBus);
  fbNodes.push(lp);
  for (const f of [55, 55 * 1.5, 55 * 1.007]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = 0.12;
    o.connect(g).connect(lp);
    o.start();
    fbNodes.push(o, g);
  }
}

// ---- Sound effects ------------------------------------------------------------------------------------------------

const sfxBuf = new Map<SfxFile, AudioBuffer>();
async function loadSfx() {
  await Promise.all(
    SFX_FILES.map((n) =>
      fetch(`${BASE}sfx/${n}.ogg`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((ab) => ctx!.decodeAudioData(ab))
        .then((b) => void sfxBuf.set(n, b))
        .catch(() => undefined),
    ),
  );
}

/** Play a file; false when it is not loaded (the caller then bleeps). */
const JINGLES = new Set<SfxFile>(['quest-step', 'quest-done', 'letter', 'solved', 'first-kill']);
function file(name: SfxFile, vol = 1, rate = 1): boolean {
  const b = sfxBuf.get(name);
  if (!ctx || !sfxBus || !b) return false;
  const s = ctx.createBufferSource();
  s.buffer = b;
  // Jingles keep their pitch so they stay in tune with the music; hits and steps vary a little.
  s.playbackRate.value = JINGLES.has(name) ? rate : rate * (0.96 + Math.random() * 0.08);
  const g = ctx.createGain();
  g.gain.value = vol;
  s.connect(g).connect(sfxBus);
  s.start();
  return true;
}
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];

function blip(freqs: number[], dur = 0.08, type: OscillatorType = 'square', vol = 0.4) {
  if (!ctx || !sfxBus) return;
  let t = ctx.currentTime;
  for (const f of freqs) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
    t += dur * 0.9;
  }
}

/** Bell-like FM notes in a small room: level-up, 归名, orange gear. */
function chime(freqs: number[], step: number, vol: number, decay = 1.4) {
  if (!ctx || !sfxBus || !sfxVerb) return;
  let t = ctx.currentTime;
  for (const f of freqs) {
    const car = ctx.createOscillator();
    car.frequency.value = f;
    const mod = ctx.createOscillator();
    mod.frequency.value = f * 2;
    const mg = ctx.createGain();
    mg.gain.setValueAtTime(f * 1.5, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.1, t + decay * 0.5);
    mod.connect(mg).connect(car.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    car.connect(g);
    g.connect(sfxBus);
    g.connect(sfxVerb);
    car.start(t);
    mod.start(t);
    car.stop(t + decay + 0.1);
    mod.stop(t + decay + 0.1);
    t += step;
  }
}

/** A soft string pad under the chimes (level-up / 归名). */
function swell(freqs: number[], dur: number, vol: number) {
  if (!ctx || !sfxBus || !sfxVerb) return;
  const t = ctx.currentTime;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1800;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.25);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  lp.connect(g);
  g.connect(sfxBus);
  g.connect(sfxVerb);
  for (const f of freqs)
    for (const dt of [-7, 7]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = dt;
      o.connect(lp);
      o.start(t);
      o.stop(t + dur + 0.1);
    }
}

export const sfx = {
  correct: () => file('correct', 0.8) || blip([660, 990], 0.07),
  wrong: () => file('wrong', 0.8) || blip([180, 120], 0.12, 'sawtooth', 0.35),
  hit: () => file(pick(['hit1', 'hit2', 'hit3'] as const), 0.7) || blip([220, 110], 0.05, 'square', 0.3),
  crit: () => (file('crit', 0.8) && file('hit2', 0.7, 0.8)) || blip([523, 784, 1047, 1568], 0.06),
  hurt: () => file(pick(['hurt1', 'hurt2'] as const), 0.8) || blip([140, 90], 0.1, 'sawtooth', 0.4),
  parry: () => file('parry', 0.7) || blip([1200, 600, 1200], 0.04),
  levelUp: () => {
    chime([392, 523, 659, 784, 1047], 0.09, 0.22, 1.6);
    swell([262, 330, 392], 1.4, 0.05);
  },
  guiming: () => {
    chime([523, 659, 784, 1047, 1319, 1568], 0.1, 0.2, 1.8);
    swell([262, 392, 523], 1.8, 0.05);
    file('glass', 0.5);
  },
  loot: () => file('loot', 0.6) || blip([880, 1175], 0.06, 'triangle'),
  /** 精英宝箱: one ◈ after the other lights up on the lock panel. */
  chestRune: (n: number) => chime([[659], [784], [988]][n - 1] ?? [988], 0.06, 0.16, 0.5),
  /** 开箱动画: the light climbs a quality, one chord tone higher each time. */
  chestRise: (step: number) => chime([392, 494, 587, 784].slice(0, step + 1).slice(-2), 0.07, 0.16, 0.7),
  orange: () => {
    chime([392, 494, 587, 784, 988, 1175], 0.08, 0.24, 2);
    swell([196, 294, 392], 2, 0.06);
    file('glass', 0.6);
  },
  step: () => file(pick(['step0', 'step2', 'step4', 'step6'] as const), 0.18) || blip([90], 0.02, 'square', 0.05),
  ui: () => file('ui', 0.6) || blip([700], 0.03, 'square', 0.15),
  /** Quest and story jingles (Kenney Music Jingles, CC0; Lucas 12-09 选 1). */
  questStep: () => file('quest-step', 0.7) || blip([523, 784], 0.08, 'triangle'),
  questDone: () => file('quest-done', 0.8) || chime([523, 659, 784, 1047], 0.09, 0.2, 1.2),
  letter: () => file('letter', 0.7) || blip([659, 880], 0.08, 'triangle'),
  solved: () => file('solved', 0.8) || chime([392, 523, 659, 784], 0.09, 0.2, 1.2),
  firstKill: () => file('first-kill', 0.9),
  death: () => {
    blip([330, 262, 196, 131, 98], 0.18, 'sawtooth', 0.3);
    swell([65, 69, 98], 2.2, 0.08);
  },
};

// ---- Speech ---------------------------------------------------------------

let germanVoice: SpeechSynthesisVoice | null = null;
/** Chrome's Google voices are online; when one stays silent the local German voice takes over for this session. */
let onlineFailed = false;

function findVoice() {
  if (typeof speechSynthesis === 'undefined') return;
  const voices = speechSynthesis.getVoices();
  const local = voices.find((v) => v.lang.startsWith('de') && v.localService) ?? null;
  germanVoice =
    (onlineFailed ? local : null) ??
    voices.find((v) => v.lang === 'de-DE' && /Google/.test(v.name)) ??
    voices.find((v) => v.lang === 'de-DE') ??
    voices.find((v) => v.lang.startsWith('de')) ??
    null;
}

if (typeof speechSynthesis !== 'undefined') {
  findVoice();
  speechSynthesis.onvoiceschanged = findVoice;
}

export function speechAvailable(): boolean {
  return typeof speechSynthesis !== 'undefined';
}

/** What is read aloud: the monster's swallowed word (mmh) and … become short pauses, never spelled out. */
export function spokenText(text: string): string {
  return text.replace(/\bm+h+\b/gi, ' ').replace(/…/g, ', ').replace(/(\s*,\s*)+/g, ', ').replace(/^[\s,]+/, '').trim();
}

let speakSeq = 0;
/** Chrome drops callbacks (and sometimes the sound) of an utterance it has garbage-collected: keep the current one. */
let current: SpeechSynthesisUtterance | null = null;

/** Why nothing could be heard (告示牌没声音, Lucas 2026-11-28): no German voice on this computer, or the voice failed. */
export type SpeechTrouble = 'noVoice' | 'failed';
let troubleHook: ((t: SpeechTrouble) => void) | null = null;
export function onSpeechTrouble(fn: (t: SpeechTrouble) => void): void {
  troubleHook = fn;
}
function trouble(t: SpeechTrouble) {
  try {
    troubleHook?.(t);
  } catch {
    /* never a blocker */
  }
}

/** Voices load late in Chrome: wait up to 1.5 s for the list before deciding there is no German voice. */
function voicesReady(): Promise<void> {
  if (typeof speechSynthesis === 'undefined' || speechSynthesis.getVoices().length) return Promise.resolve();
  return new Promise((res) => {
    const done = () => (findVoice(), res());
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    window.setTimeout(done, 1500);
  });
}

/** `onEnd` runs once this line has been read to the end (not when cut off by a newer line): 1.0.54 初见教学 reads
 *  the word, then its example sentence. */
export function speak(text: string, enabled: boolean, rate = 0.9, onEnd?: () => void): void {
  if (!enabled || typeof speechSynthesis === 'undefined') return;
  const said = spokenText(text);
  if (!said) return;
  const seq = ++speakSeq;
  const go = (retry: boolean) => {
    try {
      if (seq !== speakSeq) return;
      if (!germanVoice) findVoice();
      // No German voice at all: Chrome would read German with a Chinese voice (or stay silent). Say why instead.
      if (!germanVoice) return trouble('noVoice');
      const u = new SpeechSynthesisUtterance(said);
      current = u;
      u.lang = germanVoice.lang || 'de-DE';
      u.voice = germanVoice;
      u.rate = rate;
      u.pitch = 0.85;
      let started = false;
      u.onstart = () => (started = true);
      // Music steps back while the line is read (1.0.72); released on end, error or after 10 s at most.
      let held = false;
      const release = () => held && ((held = false), duck(false));
      u.onend = () => {
        release();
        if (current === u) current = null;
        if (onEnd && seq === speakSeq) onEnd();
      };
      const online = !germanVoice.localService;
      const fallBack = () => {
        if (seq !== speakSeq) return;
        const before = germanVoice;
        if (!retry && online) {
          onlineFailed = true;
          findVoice();
          if (germanVoice && germanVoice !== before) return go(true);
        }
        trouble('failed');
      };
      u.onerror = (e) => {
        release();
        if (e.error !== 'interrupted' && e.error !== 'canceled') fallBack();
      };
      speechSynthesis.speak(u);
      held = true;
      duck(true);
      window.setTimeout(release, 10_000);
      // A voice that has not started within 2.5 s is stuck (Chrome's online Google voices do this): try the local one.
      window.setTimeout(() => !started && seq === speakSeq && (speechSynthesis.cancel(), fallBack()), 2500);
    } catch {
      /* speech is a bonus, never a blocker */
    }
  };
  // Chrome sometimes swallows an utterance queued in the same tick as cancel(): cancel, then speak a moment later.
  let busy = false;
  try {
    busy = speechSynthesis.speaking || speechSynthesis.pending;
    speechSynthesis.cancel();
    speechSynthesis.resume();
  } catch {
    /* no TTS */
  }
  void voicesReady().then(() => window.setTimeout(() => go(false), busy ? 80 : 0));
}

/** Somebody mumbles for a third of a second. */
function mumble(): void {
  if (!ctx || !sfxBus) return;
  const t = ctx.currentTime, end = t + 0.36;
  const g = ctx.createGain(), low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 420;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.05);
  g.gain.setValueAtTime(0.5, end - 0.1);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  for (const f of [118, 236]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t);
    o.frequency.linearRampToValueAtTime(f * 0.88, end);
    o.connect(low);
    o.start(t);
    o.stop(end + 0.02);
  }
  low.connect(g).connect(sfxBus);
}

/** 只听: a sentence whose word is swallowed (「Ich kaufe … mmh … im Laden.」): the voice breaks off, mumbles and goes on. */
export function speakMumbled(text: string, enabled: boolean, rate?: number): void {
  if (!enabled) return;
  const [before, after = ''] = text.split('… mmh …').map((x) => x.trim());
  const rest = () => {
    mumble();
    const seq = speakSeq;
    if (/\p{L}/u.test(after)) window.setTimeout(() => seq === speakSeq && speak(after, enabled, rate), 400);
  };
  if (/\p{L}/u.test(before)) speak(before, enabled, rate, rest);
  else rest();
}

export function hasGermanVoice(): boolean {
  return !!germanVoice;
}
