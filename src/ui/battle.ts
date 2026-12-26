import { entryForGenderRule, entryForSys } from './rulesBook';
import { gramMark } from './gramMark';
import { battleBackdropURL, SH, SW } from './battleStage';
import { normalize } from '../core/grading';
import { castFx, comboFx, critFx, dodgeFx, elementColor, eliteBanner, eliteCoreBreak, eliteFinaleFx, foeAttackFx, foeAttackOf, hpGhost, kick as fxKick, shatterFx, type FxKind } from './battleFx';
import { askLine, doneLine, ems, fitLine, gapParts, gapWidth, LINE_STEPS, longOptions, markDiff, MISSING, offLine, onPaper, whyNotes, type DonePart, type LinePart } from './battleLine';
import { coloured, lineEl, mineEl, offEl, type LineOpts } from './lineEl';
import { SCENE_BY_ID } from '../data/world';
import { noteFoePoint } from './rewardFx';
import { monsterArt, monsterIcon, heroIcon } from './icons';
import { HeroActor, heroPlay, moveMs } from './heroActor';
import { genderHint } from '../core/genderRules';
import { genderOfText, nounParts } from '../core/nounPhrase';
import { asUsed } from '../core/slotAlt';
import type { FxId, Word } from '../core/types';
import { DEFAULT_LOOK } from '../core/look';
import { B2_MON } from '../core/b2mons';
import { ELITE_PARTS, ELITE_RULES } from '../core/eliteRules';
import { rwMonLine } from '../core/gram/rewrite';
import type { Battle, Question, TurnReport } from '../core/combat';
import { count as itemCount, itemsOpen, tabletHeal } from '../core/items';
import { CHARM, equippedCharms } from '../core/charms';
import { listenRate } from '../core/listening';
import { bestHeard, lineLeaks, logName, missShare, plateZh, sayName, castMs, gcdMs, realtimeOn, voiceOpen } from '../core/combat';
import { bookEntryOfQuestion } from '../core/combat';
import { availableMoves, chorusMates, canHint, comboTier, effArmor, moveReady, poolReady, needsPhase, resName, stanceFirst, stancesFor, phaseRight, phaseShown, autoPhase, meet, meetDue, meetPage, readTarget, readRecall, phaseWrongWhy, stanceZh, stanceRuleNote, nameStanceWhy, shieldUp, skillDone, writeItFirst } from '../core/combat';
import { lineBack } from '../core/askOrder';
import { articleSlip, clarity, shadowOk } from '../core/shadow';
import { has } from '../core/unlocks';
import { CONFIG } from '../core/config';
import type { Stance } from '../core/cloze';
import { isRetired } from '../core/srs';
import { maxHp } from '../core/state';
import type { Move } from '../core/types';
import { FAMILIES } from '../data/families';
import { carriesShout, combatSkills, POOL, type PoolId } from '../core/skillPool';
import { resMax } from '../core/classes';
import { fullForm, fullFormLong, WORD_BY_ID, zhWithPos } from '../data/words';
import type { Controller } from '../game/controller';
import { garbled } from '../game/sprites';
import { GRAM_DUNGEON } from '../core/gram/dungeons';
import { KIND_ZH, noticeById } from '../core/gram/notice';
import { $, h, isTyping } from './dom';
import { reportButton } from './report';
import { logLine } from './gamelog';
import { dialogOpen } from './feedback';
import { momentOpen, momentsPending, playMoments, releaseMoments, type MomentFigure } from './moment';
import { heldBoons, type BoonId } from '../core/boons';
import type { Extras } from '../core/gearask';
import { fxIn, stackOf, stackWorth } from '../core/gearfx';
import { FX, fxPay, MORE_NEAR, TAUNT } from '../core/gearlines';
import { boonChips, stackChip } from './boonPick';
import { canListen, lastConfidence, listenOnce, listening, stopHold, stopListening } from './listen';
import { clipDef, defDe, defTier, letterHint, meaningLine, SYN_NOTE, synonymHit, type DefTier } from '../core/dedef';
import { isRecording, judgePair, playRecording, pronReady, startRecording, stopRecording } from './phoneme';
import { ECHO_RETRIES, echoVerdict, listenSide, notePron } from '../core/pron';
import type { Reading } from '../core/readSentence';
import { wholeNote } from '../core/whole';
import { byPlayer, isWritten, readAnswer, settled, synonymIn, unfinished, type ReadResult } from '../core/written';
import { PRON_TIP } from '../data/pairs';

type Phase = 'choose' | 'answer' | 'result';
/** An answer box; a sentence gets one that wraps. */
type Box = HTMLInputElement | HTMLTextAreaElement;

/** 撤退: how long the first press stays open for the second. */
const LEAVE_MS = 3000;
/** The paper's head line and its row of keys (px); what is left between them holds the question. */
const PAPER_HEAD = 38;
const PAPER_FOOT = 66;

/** 0.4: the Chinese of a monster line without the old intent label in brackets (「别烦我！（要防御）」→「别烦我！」). */
function plainZh(zh: string): string {
  return zh.replace(/（[^）]*）/g, '').trim();
}

/** 界面减法版: a move is a key cap and a name; what it does shows on hover. */
const MOVE_INFO: Partial<Record<Move, { key: string; zh: string; tip: string }>> = {
  attack: { key: 'A', zh: '攻击', tip: '普通题' },
  sentence: { key: 'F', zh: '终结技', tip: '用它的词写一句话，破甲' },
  inscribe: { key: 'Q', zh: '铭刻', tip: '题难一级，答对 ×1.5，答错丢 1 资源' },
  chorus: { key: 'E', zh: '齐鸣', tip: '一题打中所有同冠词的怪' },
};

/** 试玩 #45/#52: the stance hint when the line gives no article to copy (the stance is the name's der/die/das). */
function nameStanceTip(s: Parameters<typeof nameStanceWhy>[0], b: Battle): string {
  const r = nameStanceWhy(s, b);
  if (r.why === 'closed') return `这句的空要用${r.c === 'dat' ? '第三格' : '第四格'}，${r.c === 'dat' ? CONFIG.phase.datFrom : CONFIG.phase.accFrom} 级才学到，先按名字选`;
  return '';
}

/** 「… mmh …」 in the monster's line, as a blank. */
const mmhGap = (line: string) => line.replace(/\s*…\s*mmh\s*…\s*/g, ' ___ ').replace(/\s+([.,!?])/g, '$1').trim();
/** Two German sentences are the same one (blanks, case and punctuation aside). */
const bareDe = (x: string) => x.toLowerCase().replace(/mmh/g, ' ').replace(/[^a-zäöüß]+/g, ' ').trim();

/** A right answer goes on by itself: the Enter meant to skip it may land in the next question's blank. For this long an
 *  empty blank is not sent (1.0.108); after that an empty Enter still means 「不会」. */
const STRAY_ENTER_MS = 700;

/** A small pixel loudspeaker. */
function speaker(onclick: () => void, title = '再听一遍（V）'): HTMLElement {
  return h('button.bt-spk', {
    type: 'button', tabindex: -1, title, onclick, onmousedown: (e: Event) => e.preventDefault(),
    html: '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5zM7 4h1v4H7zM9 2h1v8H9z"/></svg>',
  });
}

/** What the paper asks while no question is up. */
type Stop = 'stance' | 'cut' | 'direct' | 'meet' | 'move';

export class BattleUI {
  phase: Phase = 'choose';
  move: Move = 'attack';
  question: Question | null = null;
  report: TurnReport | null = null;
  zhShown = false;
  input: Box | null = null;
  private autoTimer = 0;
  /** 即时战: on for this fight, when the current cast started and how long it is, the 100 ms loop. */
  private rtOn = false;
  private castStart = 0;
  private castLen = 0;
  private rtLoop = 0;
  /** 1.0.11 试玩 15: when the cast loop last ran (performance.now()); held time is added back to the cast. */
  private rtLast = 0;
  /** 试玩 12-09 #1: when the player last pressed a key / clicked / typed (performance.now()), and how many casts landed
   *  since then. One cast may land while nobody is there; the next one waits until the player is back. */
  private lastInput = 0;
  private idleHits = 0;
  private lastValue = '';
  /** What stood in each blank (or on the one line) when the answer went in: the answered line shows it. */
  private typed: string[] = [];
  /** The question's text boxes, in order (blanks of the line, the one line, labelled forms). */
  private boxes: Box[] = [];
  /** 齐鸣 (rev 234): one box per same-stance mate, sent after the target's answer joined with |. */
  private mateBoxes: Box[] = [];
  /** Where the player had scrolled the current notice / article to. */
  private passageAt: { text: string; top: number } | null = null;
  private voicedFull = '';
  /** 1.0.12 试玩 107: the line the monster said for the question just answered; the result screen keeps showing it. */
  private answeredLine: { b: Battle; intent: Battle['intent'] } | null = null;
  /** The answered monster as it stood when the answer went in (stance, line), for the result line: after the
   *  answer the target may be dead (this.b is the next monster) or already on its next line. */
  private answeredAs: Battle | null = null;
  /** 跟读: the German sentence just read aloud after a right answer, and the last attempt's feedback. */
  private shadowText = '';
  private readMsg = '';
  /** 德语释义 (1.0.12): words whose Chinese was opened this fight (a tap, or a miss); the question's own Chinese clue. */
  private zhOpen = new Set<string>();
  private qZhOpen = false;
  /** 近义容错: the note under the box after a synonym was typed (the question stays open). */
  private synMsg = '';
  /** When the current question showed (performance.now()). */
  private askedAt = 0;
  private shadowMsg = '';
  private renderedQ: Question | null = null;
  /** 写词的题不先选相 (1.0.108): a question that does need the stance first waits here while it is picked, with what was
   *  already typed (即时战: a cast can clear the stance in the middle of an answer). */
  private held: { move: Move; q: Question; b: Battle; kept: KeptInputs | null; asked: boolean } | null = null;
  /** 撤退: the first press asks, a second one within 3 s leaves (performance.now() of the first; 0 = not asked). */
  private leaveAt = 0;
  /** Esc left the text box: letters are keys until Enter or a click goes back into it. */
  private away = false;
  /** 先认识它 before a 齐鸣: the mate whose page is on the paper (the target's own page needs none of this). */
  private mateDue: Battle | null = null;
  /** The monster's line has not been read out yet this turn. */
  private lineDue = false;
  /** The font size of the current question's big line, kept for its answer so nothing jumps. */
  private lineFs: { q: Question; fs: number } | null = null;
  /** 秘术栏: the charm being shouted (its input row is open). */
  private charmId: string | null = null;
  /** A written sentence the rules can't settle (1.0.115): the AI is reading it, or (open) it waits for the player's own word. */
  private reading: { q: Question; value: string; typed: string[]; open?: Reading } | null = null;
  // 回音怪 (2026-11-23): the pair's two options, re-reads used, the last message, a judgement in progress.
  private echoOpts: string[] = [];
  private echoTries = 0;
  private echoMsg = '';
  private echoBusy = false;

  constructor(private ctrl: Controller) {
    const touch = () => {
      this.lastInput = performance.now();
      this.idleHits = 0;
    };
    for (const ev of ['keydown', 'pointerdown', 'input', 'wheel']) window.addEventListener(ev, touch, true);
    // Push-to-talk: releasing S ends the recording.
    window.addEventListener('keyup', (e) => {
      if (e.key.toLowerCase() === 's' && listening()) stopHold();
    });
    window.addEventListener('pointerup', () => listening() && stopHold());
    window.addEventListener('keyup', (e) => {
      if (e.key === ' ' && isRecording()) void this.echoStop();
    });
    window.addEventListener('resize', () => this.refit());
  }

  /** 回音怪: read aloud when 发音训练 is on and the pair can be judged, otherwise listen and pick. */
  private echoSetup(): void {
    const q = this.question;
    if (!q?.echo) return;
    this.echoOpts = q.options ?? [q.echo.target, q.echo.partner];
    this.echoTries = 0;
    this.echoMsg = '';
    if (q.echo.sayable && this.ctrl.state.settings.pron && pronReady()) {
      this.question = { ...q, echo: { ...q.echo, say: true }, options: undefined, prompt: `${this.b?.pronMon ? '发音怪' : '回音怪'} · 读出来：按住空格（或按住下面的按钮）读这个词，松开就判`, focus: `${q.echo.target}   /${q.echo.ipaT.replace(/ /g, '')}/` };
    } else this.echoListen();
  }

  private echoListen(): void {
    const q = this.question;
    if (!q?.echo) return;
    const e = q.echo.say === false ? q.echo : listenSide(q.echo, Math.random);
    this.question = { ...q, echo: { ...e, say: false }, answer: e.target, options: this.echoOpts, prompt: `${this.b?.pronMon ? '发音怪' : '回音怪'} · 听辨：它读的是 ${this.echoOpts.join(' 还是 ')}？`, focus: '🔊 ？' };
    this.ctrl.speak(e.target);
  }

  private async echoStart(): Promise<void> {
    if (this.phase !== 'answer' || !this.question?.echo?.say || this.echoBusy || isRecording()) return;
    const ok = await startRecording();
    if (!ok) {
      this.echoMsg = '用不了麦克风，这题改成听';
      this.echoListen();
    } else this.echoMsg = '在听……松开就判';
    this.render();
  }

  private async echoStop(): Promise<void> {
    if (!isRecording()) return;
    const wave = await stopRecording();
    const q = this.question;
    if (!q?.echo || this.phase !== 'answer') return;
    if (!wave) {
      this.echoMsg = '太短了，读完整个词再松开';
      this.render();
      return;
    }
    const t = q.echo;
    this.echoBusy = true;
    this.echoMsg = '在判……';
    this.render();
    try {
      const r = await judgePair(wave, t.ipaT, t.ipaP);
      const v = echoVerdict(r.target, r.partner);
      if (v === 'ref') {
        this.echoBusy = false;
        this.submit(t.target);
        return;
      }
      if (v === 'tie') {
        this.echoTries += 1;
        if (this.echoTries > ECHO_RETRIES) {
          this.echoMsg = `还是没听清，这题改成听`;
          this.echoListen();
        } else this.echoMsg = `没听清，再读一次`;
      } else {
        // 读错不罚 (2026-11-23): no turn spent; show what it sounded like, play the model and the recording, then listen.
        notePron(this.ctrl.state, t.cat, false);
        this.ctrl.persist();
        this.echoMsg = `听起来像 ${t.partner}（${t.zhP}），不扣血。${PRON_TIP[t.cat]}`;
        this.ctrl.speak(t.target);
        window.setTimeout(() => playRecording(wave), 1300);
        window.setTimeout(() => {
          if (this.question === q) {
            this.echoListen();
            this.render();
          }
        }, 3200);
      }
    } catch (e) {
      this.echoMsg = '发音功能出错了，这题改成听';
      this.echoListen();
    }
    this.echoBusy = false;
    this.render();
  }

  /** A hold-to-talk button: press starts recording, release (or leaving the button) stops it. */
  private holdBtn(sel: string, attrs: Record<string, string | boolean>, start: () => void, ...kids: Array<HTMLElement | string>): HTMLElement {
    const el = h(sel, attrs, ...kids);
    el.addEventListener('pointerdown', (e) => {
      if ((el as HTMLButtonElement).disabled || listening()) return;
      e.preventDefault();
      start();
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, () => listening() && stopHold());
    return el;
  }

  get b(): Battle {
    return this.ctrl.battle!;
  }

  open(): void {
    this.phase = 'choose';
    this.report = null;
    this.zhShown = false;
    this.zhOpen.clear();
    this.shadowText = '';
    this.shadowMsg = '';
    this.held = null;
    this.leaveAt = 0;
    this.charmId = null;
    this.reading = null;
    this.answeredLine = null;
    this.stageEl = null; // a new fight never starts on the last one's fallen figures
    $('toasts').replaceChildren(); // the map's small notes don't hang over the stage (the 记录 box keeps them)
    $('battle').hidden = false;
    this.rtSetup();
    this.startTurn();
    this.eliteEntrance();
  }

  /** 精英外观 (1.0.76): a banner 「◈ 场景精英 · 场景名」 slides in when an elite fight opens (first part only). */
  private eliteEntrance(): void {
    const el = this.ctrl.battle?.elite;
    const st = $('battle').querySelector<HTMLElement>('.b-stage');
    if (!el || el.seg !== 0 || !st) return;
    const scene = SCENE_BY_ID[el.scene]?.zh ?? '';
    const parts = el.words.map((_, i) => ELITE_PARTS[i] ?? String(i + 1)).join(' · ');
    // 精英 2.0 画面: a rule elite says its rule in the banner (name in the title, its short line in the subtitle).
    const rule = el.rule ? ELITE_RULES[el.rule] : null;
    const title = `◈ ${rule ? rule.zh : el.review ? '复习精英' : '精英'}${scene ? ` · ${scene}` : ''}`;
    const sub = `${rule ? `${rule.short} · ` : ''}${el.words.length} 段：${parts}`;
    eliteBanner(st, title, sub, !!this.ctrl.state.settings.lessMotion, rule ? 2600 : 1700);
  }

  /** The fight is decided: its clocks stop, the picture stays (归名 plays on it) until close(). */
  freeze(): void {
    window.clearTimeout(this.autoTimer);
    window.clearInterval(this.rtLoop);
    this.rtOn = false;
    this.ctrl.realtime = false;
    stopListening();
  }

  close(): void {
    this.freeze();
    $('battle').hidden = true;
    this.input = null;
    this.held = null;
    this.reading = null; // an answer the AI still reads has no fight to go to
  }

  /** `prefer`: the move that was up when the target changed (群怪, Tab) — its question comes for the new target too. */
  private startTurn(prefer?: Move) {
    const b = this.b;
    // 德语释义 (1.0.12): a word shown by its German definition keeps its example's Chinese until the answer.
    this.zhShown = (this.ctrl.state.settings.autoZh || this.ctrl.state.level <= 3) && this.defView(b)?.tier !== 'de';
    this.qZhOpen = false;
    this.synMsg = '';
    this.stanceMsg = '';
    this.readMsg = '';
    this.voiceMsg = '';
    this.held = null;
    this.reading = null;
    this.away = false;
    this.leaveAt = 0;
    this.mateDue = null;
    this.lineDue = false;
    // 直接叫名 (审查修订: chosen before the fight): straight to the dictation — no teaching, nothing read aloud. The same for
    // 隔空点名 (a weapon's 大词条), which is answered already: with the name you called out on the map.
    if (b.direct || b.called) {
      const name = b.called;
      this.zhShown = false;
      this.move = 'attack';
      this.show(this.ctrl.askQuestion('attack'));
      if (name) this.submit(name);
      return;
    }
    this.phase = 'choose';
    this.question = null;
    this.lookForExtras('');
    if (this.stop() === 'meet') return this.openPage();
    // 1.0.12 (#47): while the 「我认识它」 button stands, the monster's line (often the word's own example) is not read.
    this.lineDue = !this.offerDirect() && !b.letterMon;
    // A stance that missed is asked again; one that was right stays for this monster.
    if (needsPhase(b) && b.phase && !phaseRight(b)) b.phase = undefined;
    autoPhase(this.ctrl.state, b); // 1.0.26: a proven noun (or a plural crowd) has its stance filled in
    const moves = this.readyMoves();
    // 1.0.28 默认攻击 (Lucas 2026-12-03): no stop at 「选招式」 every turn. The attack question comes at once; Q / E / F /
    // R G T Y (or a click) swap it for that move's question. It stops only when there is something to decide first:
    // 斩杀, 「我认识它」, the page of a never-met word (a stance is asked with its question waiting, see choose()).
    const next = prefer && prefer !== 'skill' && moves.includes(prefer) ? prefer : moves.includes('attack') ? 'attack' : moves[0];
    if (!b.cutReady && next && !this.offerDirect()) return this.choose(next);
    this.sayLine(null);
    this.render();
  }

  // ---- 先认识它 (Lucas 2026-12-25「1」): the page of a never-met word --------------------------------------------

  /** Whose page is on the paper now. */
  private get pageOf(): Battle | null {
    return this.phase === 'choose' && this.stop() === 'meet' ? this.mateDue ?? this.b : null;
  }

  private openPage(): void {
    this.phase = 'choose';
    this.question = null;
    this.held = null;
    this.askedAt = performance.now();
    this.speakPage();
    this.render();
  }

  /** The word, a short pause, then its sentence (1.0.54), as long as its page is up. */
  private speakPage(): void {
    const at = this.pageOf;
    if (!at) return;
    const { de, ex } = meetPage(this.ctrl.state, at);
    this.ctrl.speak(de, undefined, ex ? () => window.setTimeout(() => this.pageOf === at && this.ctrl.speak(ex.de), 350) : undefined);
  }

  /** Enter: the page was read, its first question comes. */
  private readPage(): void {
    const at = this.pageOf;
    if (!at || performance.now() - this.askedAt < STRAY_ENTER_MS) return;
    meet(this.ctrl.state, at);
    this.readMsg = '';
    if (at === this.b) return this.startTurn();
    this.mateDue = null;
    this.choose('chorus');
  }

  /** Its line is read out once a turn, when the question that comes with it is known: not over a question that says
   *  something itself, and never when the line gives the answer away. */
  private sayLine(q: Question | null): void {
    if (!this.lineDue) return;
    this.lineDue = false;
    if (q && (q.listen || q.echo || q.type === 'saying' || q.type === 'pickZh' || this.move === 'sentence')) return;
    if (!this.tells(q)) this.ctrl.speak(this.b.intent.line);
  }

  /** Its line would give the answer away, or be the sentence to copy while one of your own is asked for (造句, 三词合击). */
  private tells(q: Question | null | undefined): boolean {
    return q?.write === 'compose' || lineLeaks(this.b.intent.line, q);
  }

  /** What the paper asks while no question is up. */
  private stop(): Stop {
    if (this.held) return 'stance';
    if (this.mateDue) return 'meet';
    if (this.b.cutReady && !this.b.outcome) return 'cut';
    if (this.offerDirect()) return 'direct';
    if (meetDue(this.ctrl.state, this.b)) return 'meet';
    return 'move';
  }

  /** 词性三相: pick der / die / das for the question that waits (keys 1–5 or a click). */
  setPhase(p: Stance): void {
    if (this.phase === 'result' || !needsPhase(this.b)) return;
    this.b.phase = p;
    this.b.phaseAuto = false; // picked by hand from here on
    this.stanceMsg = '';
    const held = this.held;
    if (!held) return this.render();
    this.held = null;
    this.move = held.move;
    if (!held.asked) return this.show(held.q);
    // It was already on the paper: the same question goes on with what was typed.
    this.question = held.q;
    this.renderedQ = held.q;
    this.phase = 'answer';
    this.render(held.kept);
  }

  /** 技能池: keys R G T Y for the loadout's skills, in order. */
  static readonly SKILL_KEYS = ['R', 'G', 'T', 'Y'];
  private skillId: PoolId | undefined;

  chooseSkill(id: PoolId): void {
    if (this.phase === 'result' || this.reading || !poolReady(this.ctrl.state, this.b, id)) return;
    this.skillId = id;
    this.choose('skill');
  }

  choose(move: Move): void {
    if (!(this.moves().includes(move) || move === 'whisper') || !moveReady(this.ctrl.state, this.b, move)) return;
    if (move !== 'skill') this.skillId = undefined;
    stopListening();
    // 先认识它: no question on a word before its page was read (「不认识，先学它」 leads here; 齐鸣 names the mates too).
    if (meetDue(this.ctrl.state, this.b)) {
      this.b.directOffer = false;
      return this.openPage();
    }
    this.mateDue = (move === 'chorus' && chorusMates(this.b, this.ctrl.pack).find((o) => meetDue(this.ctrl.state, o))) || null;
    if (this.mateDue) return this.openPage();
    this.move = move;
    this.held = null;
    this.charmId = null;
    const q = this.ctrl.askQuestion(move, move === 'skill' ? this.skillId : undefined);
    // 写词的题不先选相 (1.0.108): a question that has you write the noun with its article is its own stance; the others
    // wait until der / die / das is picked, then come up as they are.
    if (move !== 'skill' && stanceFirst(q, this.b)) {
      this.held = { move, q, b: this.b, kept: null, asked: false };
      this.question = null;
      this.phase = 'choose';
      this.sayLine(q);
      this.render();
      return;
    }
    this.show(q);
  }

  /** Puts a question on the paper and says what it says. */
  private show(q: Question): void {
    this.question = q;
    this.phase = 'answer';
    this.sayLine(q);
    if (q.byEar) this.ctrl.speakMumbled(q.listen!);
    else if (q.listen) this.ctrl.speak(q.listen, q.gram?.sys === 'listen' || q.gram?.sys === 'blind' ? listenRate(this.ctrl.state.level) : undefined);
    this.echoSetup();
    // Listening step: the monster says its own name, the player picks the meaning.
    if (q.type === 'pickZh' && q.focus && !q.listen) this.ctrl.speak(q.focus);
    if (q.type === 'saying') this.ctrl.speak(q.say!.a);
    this.away = false;
    this.askedAt = performance.now();
    this.render();
  }

  /** 秘术栏: type the whole sentence; before 33 it spends the turn like a tablet. */
  shout(id: string, input: string): void {
    if (this.phase === 'result') return;
    const target = this.b;
    const from = target.log.length;
    const r = this.ctrl.shoutCharm(id, input);
    this.charmId = null;
    if (!r) return;
    logLine(`喊出：${r.res.text}`, r.res.ok && !r.res.backfire ? 'good' : 'bad');
    if (!r.report) {
      this.shoutMsg = r.res.text;
      this.render();
      return;
    }
    stopListening();
    this.held = null;
    this.report = r.report;
    this.question = { type: 'steady', prompt: '喊出短句', focus: r.res.text, item: true };
    this.move = 'item';
    this.answeredAs = null;
    this.answeredLine = null; // 1.0.12 试玩 107: no line was answered; show its current one
    this.phase = 'result';
    this.lastValue = '';
    this.typed = [];
    this.voicedFull = '';
    this.shadowText = '';
    this.offer = {};
    for (const l of target.log.slice(from + 1)) logLine(`  ${l.text}`, l.tone === 'good' ? 'good' : l.tone === 'bad' ? 'bad' : l.tone === 'crit' ? 'gold' : 'info');
    this.render();
    window.clearTimeout(this.autoTimer);
    this.autoTimer = window.setTimeout(() => this.continue(), this.ctrl.fightOver() ? 1600 : 1400);
  }

  /** 药片 (物品栏): heal at once, no turn spent (Lucas 2026-11-27): usable while choosing or answering. */
  tablet(): void {
    if (this.phase !== 'choose' && this.phase !== 'answer') return;
    const r = this.ctrl.useTablet();
    if (!r) return;
    logLine(`吃了一片药：生命 +${r.heal}`, 'good');
    if (this.question) this.renderedQ = this.question; // keep what was typed so far
    this.render();
    const st = $('battle').querySelector<HTMLElement>('.b-stage');
    const me = st?.querySelector<HTMLElement>('.st-me');
    if (st && me) this.num(me, `+${r.heal}`, '.heal');
  }

  /** 低语 as a hint on the question already shown (2026-11-22, Lucas: 精简出手按钮). */
  hint(): void {
    if (this.phase !== 'answer' || !this.question || this.reading) return;
    const q = this.ctrl.hint(this.move, this.question);
    if (!q) return;
    this.question = q;
    this.renderedQ = q; // keep what was typed so far
    if (this.lineFs) this.lineFs.q = q;
    if (this.move !== 'sentence') this.move = 'whisper'; // a finisher stays one: it spends the bar
    this.render();
  }

  /** The moves that can be made now. */
  private readyMoves(): Move[] {
    return this.moves().filter((m) => moveReady(this.ctrl.state, this.b, m));
  }

  private moves(): Move[] {
    return availableMoves(this.ctrl.state, this.b, this.ctrl.pack.filter((x) => !x.outcome).length, chorusMates(this.b, this.ctrl.pack).length);
  }

  /** What the boxes on the paper hold, joined the way the question is graded. */
  private send(): void {
    const q = this.question;
    if (!q || this.phase !== 'answer') return;
    // (齐鸣 on a choice question: only the mates have boxes. ↵ leaves them like Enter in the last one, the options answer it.)
    if (q.options && !this.boxes.length) return (document.activeElement as HTMLElement | null)?.blur();
    const v = this.boxes.map(textOf);
    if (q.extra && !v.some((x) => x.trim())) return this.skipExtra();
    if (q.boxes?.length) return this.submit(v.join('|'), v);
    if (q.write === 'slot' && q.slot) {
      // The frame is on the paper: only the blank is typed. Writing the whole sentence into it counts too.
      const lead = q.slot.frame.split('___')[0].trim().toLowerCase();
      const x = v[0].trim();
      return this.submit(!x || x.toLowerCase().startsWith(lead) ? x : q.slot.frame.replace('___', x), v);
    }
    this.submit(v.map((x) => x.trim()).join(' ').trim(), v);
  }

  /** `typed`: what stood in each blank of the line (the answered line shows it in place). */
  submit(value: string, typed: string[] = [value]): void {
    if (this.phase !== 'answer' || !this.question) return;
    if (this.reading) return;
    const own = value;
    if (this.question.mates?.length) value = [value, ...this.mateBoxes.map((x) => x.value)].join('|');
    // 精英 2.0 三词合击: an empty Enter (say, one meant for a dialog on top) does not throw the combo away.
    if (this.question.combo && !value.trim()) return;
    // 近义容错 (1.0.12): a 近义 word of the target is not wrong — no HP, no record; the same question stays open.
    const synOf = this.question.review ? WORD_BY_ID[this.question.review] : this.b.word;
    if (synOf && (synonymHit(this.question, synOf, value) || synonymIn(this.question, synOf, value))) {
      this.synMsg = isWritten(this.question) ? SYN_NOTE : `${own.trim()}：${SYN_NOTE}`;
      this.lastValue = value;
      logLine(`你写的 ${value.trim()}：${SYN_NOTE}`, 'info');
      this.render();
      return;
    }
    // 97: what the text still lacks is said before it is read, so nothing is lost.
    this.synMsg = unfinished(this.question, this.b.word, value);
    if (this.synMsg) return this.render();
    // 答题用时 (速记 / A2 快答 / 一气呵成): from the question showing to the answer.
    this.question.ms ??= Math.round(performance.now() - this.askedAt);
    if (!this.settle(this.question, own, typed)) return;
    if (this.question.extra) return this.answerExtra(this.question, value, typed);
    if (this.fixFirst(this.question, value, typed)) return;
    this.lastValue = value;
    this.typed = typed;
    const intentBefore = this.b.intent;
    const hpBefore = this.ctrl.state.hp;
    const voiced = this.b.intent;
    const target = this.b;
    const logFrom = target.log.length;
    this.answeredAs = { ...target };
    this.stanceMsg = '';
    this.shoutMsg = '';
    this.report = this.ctrl.answer(this.move, this.question, value);
    // 写出冠词就算选相 (1.0.108): the stance the answer brought with it is what the result line talks about.
    if (!this.answeredAs.phase && target.phase) this.answeredAs.phase = target.phase;
    // 德语释义: a miss on the monster's own word opens its Chinese for the rest of the fight (free).
    if (!this.report.correct && !this.question.review) this.zhOpen.add(target.word.id);
    this.answeredLine = { b: target, intent: intentBefore };
    this.phase = 'result';
    this.logTurn(target, this.question, value, this.report, logFrom);
    // 完形填空, 写整句: read the question's own sentence once it is answered.
    const asked = this.question.type === 'cloze' || this.question.type === 'sentence' ? this.question.full : '';
    if (asked) this.ctrl.speak(asked);
    // 归名的奖励: a right answer gives the mumbled sentence back whole, read aloud.
    // Reading its page aloud is no answer yet: the sentence stays open for the question that comes next.
    const { aloud } = this.question;
    const back = !aloud && lineBack(target, this.question, this.report.correct) ? voiced.full ?? '' : '';
    this.voicedFull = back ? `${back}（${voiced.fullZh}）` : '';
    if (this.voicedFull && this.question.type !== 'cloze' && !asked) this.ctrl.speak(voiced.full!);
    this.shadowText = this.report.correct && !aloud ? asked || back : '';
    this.shadowMsg = '';
    this.lookForExtras(this.shadowText);
    this.render();
    this.hitFx(this.report, target, intentBefore, hpBefore);
    // Auto-advance: about a second for a clean hit, longer when there is a correction to read.
    // 1.0.12 试玩 51: a clean hit that gives the whole sentence back stays long enough to read it (Enter skips).
    const clean = this.report.correct && !this.report.verdict.notes.length && this.report.phase !== 'wrong' && this.report.phase !== 'soft';
    // Our wording of a sentence the player wrote another way is there to be read.
    const long = isWritten(this.question) && !clean ? resultReadMs(this.question.answer ?? '') : 0;
    const delay = this.ctrl.fightOver() ? Math.max(this.overMs(), long) : clean ? (this.voicedFull ? resultReadMs(this.voicedFull) : 1000) : Math.max(2600, long);
    window.clearTimeout(this.autoTimer);
    if (this.corrected()) return; // 有小错 (1.0.115): the correction stands until Enter, in 即时战 and after the last blow too
    if (this.rtOn) {
      // 即时战: an interrupted cast restarts with its next move; the next question comes after the global cooldown
      // (a wrong choice answer staggers you longer). Time keeps running meanwhile: the cooldown is the cost.
      if (this.b && this.b.intent !== intentBefore) this.startCast();
      this.autoTimer = window.setTimeout(() => this.continue(), this.ctrl.fightOver() ? this.overMs() : gcdMs(this.ctrl.state, this.question, this.report.correct));
      return;
    }
    // 答错停住 (Lucas 2026-12-03, 1.0.35): any wrong answer waits for Enter, so the correction can be read; a right
    // answer goes on by itself.
    if (!this.report.correct && !this.ctrl.fightOver()) return;
    this.autoTimer = window.setTimeout(() => this.continue(), delay);
  }

  /** The answer on the paper is a written sentence with something put right in it. */
  private corrected(): boolean {
    const as = this.phase === 'result' ? this.report?.verdict.read?.as : undefined;
    return as === 'near' || (as === 'wrong' && !!this.lastValue.trim() && (!!this.question?.extra || !this.ctrl.fightOver()));
  }

  // ---- 武器的大词条 (1.0.125): 改一次, 追写, 影读 ---------------------------------------------------------------

  /** 改一次: what was wrong in the first try, marked. */
  private off: { q: Question; el: DonePart[] } | null = null;
  /** The question whose right sentence was laid out over the player's (readSheet): nothing is left to put right. */
  private ours: Question | null = null;

  /** 改一次: a wrong answer comes back once, marked where it is off. What was typed stays in the boxes. */
  private fixFirst(q: Question, value: string, typed: string[]): boolean {
    const again = this.ours === q ? null : this.ctrl.fix(q, value);
    if (!again) return false;
    this.off = { q: again, el: offLine(again, typed) };
    this.question = again;
    this.renderedQ = again;
    if (this.lineFs) this.lineFs.q = again;
    this.render();
    return true;
  }

  /** What the weapons still ask of a monster that is down, or that waits for its 斩杀 (gearask.ts). */
  private offer: Extras = {};
  private lookForExtras(line: string): void {
    const over = this.b.outcome === 'win' ? this.ctrl.fightOver() : this.phase === 'choose' && this.stop() === 'cut';
    this.offer = over ? this.ctrl.extras(line, this.spoken()) : {};
  }

  /** How long the last page of a won fight stays: a little longer when there is a key to press on it. */
  private overMs(): number {
    return this.offer.more || this.offer.shadow ? 2600 : 1600;
  }

  private canOffer(kind: 'more' | 'shadow'): boolean {
    return !!this.offer[kind] && (this.phase === 'result' || (this.phase === 'choose' && this.stop() === 'cut'));
  }

  private startExtra(kind: 'more' | 'shadow'): void {
    const q = this.offer[kind];
    if (!q || !this.canOffer(kind)) return;
    window.clearTimeout(this.autoTimer);
    stopListening();
    this.move = 'attack';
    this.held = null;
    this.synMsg = '';
    this.voiceMsg = '';
    this.readMsg = '';
    this.voicedFull = '';
    this.shadowText = '';
    this.shadowMsg = '';
    // (影读 has no box when it is spoken, and its own words for the two ways.)
    this.show(kind === 'shadow' ? { ...q, prompt: this.spoken() ? '影读：听完，按住 S 跟着读出来' : '影读：听完，把这句话写下来' } : q);
  }

  /** 影读 is spoken where that can be; else it is written down. */
  private spoken(): boolean {
    return canListen() && !this.ctrl.state.settings.quiet && this.b.curse !== 'silence';
  }

  /** 影读: hold S and say it. A try that did not sound right costs nothing, it can be said again. */
  private async sayExtra(): Promise<void> {
    const q = this.question;
    if (q?.extra !== 'shadow' || this.phase !== 'answer' || listening()) return;
    this.voiceMsg = '录音中……松开结束';
    this.render();
    const heard = await listenOnce({ hold: true });
    if (this.question !== q || this.phase !== 'answer') return;
    this.voiceMsg = heard === null ? '' : heard.length ? `听到的是「${heard[0]}」，还差一点。按 V 再听，再读一次` : '没听清，再读一次';
    if (heard?.length && shadowOk(q.answer!, heard)) return this.answerExtra(q, heard[0], [], heard);
    this.render();
  }

  private answerExtra(q: Question, value: string, typed: string[], heard?: string[]): void {
    const b = this.b, from = b.log.length;
    this.lastValue = value;
    this.typed = typed;
    this.answeredAs = { ...b };
    this.answeredLine = { b, intent: b.intent };
    this.stanceMsg = '';
    this.shoutMsg = '';
    this.voiceMsg = '';
    this.voicedFull = '';
    this.report = this.ctrl.extra(q, value, heard);
    this.phase = 'result';
    this.logTurn(b, q, value, this.report, from);
    this.ctrl.speak(q.full ?? q.answer!);
    // The sentence that was just written can be said, too.
    this.shadowText = this.report.correct && q.extra === 'more' ? q.full ?? q.answer! : '';
    this.lookForExtras(this.shadowText);
    this.render();
    window.clearTimeout(this.autoTimer);
    if (!this.report.correct || this.corrected()) return; // there is something to read
    this.autoTimer = window.setTimeout(() => this.continue(), Math.max(this.overMs(), this.report.verdict.notes.length ? 2600 : 0));
  }

  /** Left alone: on to the harvest, or back to the monster that waits for its 斩杀. */
  private skipExtra(): void {
    const q = this.question;
    if (!q?.extra || this.phase !== 'answer') return;
    (this.b.extraDone ??= {})[q.extra] = true;
    this.reading = null;
    stopListening();
    if (this.ctrl.fightOver()) this.ctrl.finishBattle();
    else this.startTurn();
  }

  /** A sentence of the player's own is read before the turn (写整句 1.0.115, 提示词造句 97): the rules settle most of them.
   *  What they leave open goes to the AI once; without it the paper lays both sentences out and the player says which it
   *  is. False while that takes; the answer is sent again once it is settled. */
  private settle(q: Question, value: string, typed: string[]): boolean {
    if (q.read || !(q.prompt97 || isWritten(q))) return true;
    const open = q.prompt97 ? undefined : readAnswer(q, this.b.word, value);
    if (open && open.read !== 'ask') {
      q.read = settled(open);
      return true;
    }
    const at: NonNullable<typeof this.reading> = (this.reading = { q, value, typed });
    this.render();
    void (open ? this.ctrl.readOpen(q, value, open) : this.ctrl.ultCheck(q, value)).then((r) => {
      if (this.reading !== at || this.question !== q || this.phase !== 'answer') return;
      if (r) return this.settleAs(r);
      at.open = open;
      this.render();
    });
    return false;
  }

  private settleAs(r: ReadResult): void {
    const at = this.reading;
    if (!at) return;
    this.reading = null;
    if (at.open) this.ours = at.q;
    at.q.read = r;
    this.submit(at.value, at.typed);
  }

  /** 「我的也对」 / 「我写错了」. */
  private judge(right: boolean): void {
    if (this.reading?.open) this.settleAs(byPlayer(this.reading.open, right));
  }

  /** 德语释义 (1.0.12): how this monster's word shows its meaning, or null for plain Chinese. */
  private defView(b: Battle): { tier: DefTier; def: string; open: boolean } | null {
    if (!b || b.phrase) return null;
    const def = defDe(b.word);
    const tier = defTier(b.word, this.ctrl.state.settings);
    if (!def || tier === 'zh') return null;
    return { tier, def, open: tier === 'zhDe' || this.zhOpen.has(b.word.id) };
  }

  /** The word's meaning as the player sees it now: the definition while its Chinese is hidden, else the Chinese. */
  private meaningText(b: Battle): string {
    const v = this.defView(b);
    return v && !v.open ? v.def : b.word.zh;
  }

  /** The meaning in a short label (move button, stance bar): a long definition is clipped. */
  private shortMeaning(b: Battle): string {
    const v = this.defView(b);
    return v && !v.open ? clipDef(v.def) : b.word.zh;
  }

  /** 「这句有问题」: the German sentence this question showed, if any, and where it came from. */
  private reportable(qq: Question): { sentence: string; context: Record<string, unknown> } | null {
    const sentence = qq.full ?? (qq.type === 'sentence' && !qq.prompt97 ? qq.answer : '');
    const voiced = this.b.intent.full ?? '';
    const s = sentence || voiced || (qq.say ? `${qq.say.a} ${qq.say.b}` : '');
    if (!s || !/[a-zäöüß]{2,}\s+\S/i.test(s)) return null;
    return {
      sentence: s,
      context: {
        type: qq.type,
        word: this.b.word?.id ?? null,
        answer: qq.answer ?? null,
        input: this.lastValue.slice(0, 120),
        correct: !!this.report?.correct,
        zh: qq.clozeZh ?? this.b.intent.fullZh ?? null,
        level: this.ctrl.state.level,
      },
    };
  }

  /** 记录: one line per answer (question, your answer, the right one, damage), then the fight's own log lines. */
  private logTurn(b: Battle, q: Question, value: string, r: TurnReport, from: number): void {
    const name = logName(b, nameGlyph(b));
    const said = q.focus?.replace(/^[🔊🎧]\s*(……|…|？)?/u, '') ?? '';
    const ask = said ? `「${said}」` : q.focus ? '听题' : '';
    // 1.0.10 (Lucas: 「你答 das Bar ✗，正确：das Bar」): 造句 / 句式题 have no single right answer — q.answer is only
    // the word to use, so the log says what was asked instead of a 「正确」 that equals the input.
    const free = q.write === 'compose' || q.write === 'slot';
    const right = free ? '' : r.verdict.correct || q.answer || '';
    const head = r.correct
      ? `${name}：${ask} 你答 ${value} ✓${r.verdict.read?.as === 'near' ? `（有小错，应该是 ${right}）` : ''}${r.crit ? ' 暴击' : ''}`
      : `${name}：${ask} 你答 ${value || '（空）'} ✗${right ? `，正确：${right}` : free ? `（${q.combo ? `三词合击：要用 ${q.answer} 里至少 2 个写一句` : q.write === 'compose' ? '造句题：要用这个词写一句完整的句子' : '句式题：要按句式写一整句'}）` : ''}`;
    if (!q.aloud) logLine(head, r.correct ? 'good' : 'bad'); // (读音攻击 has written its own line)
    for (const n of r.verdict.notes) if (!n.startsWith('正确答案')) logLine(`  ${n}`, 'info');
    // 1.0.12 试玩 66: the fight's own log already says every hit (「你造成 N 点伤害」, 「它打中你，共 N 点」), so no second one here.
    for (const l of b.log.slice(from)) logLine(`  ${l.text}`, l.tone === 'good' ? 'good' : l.tone === 'bad' ? 'bad' : l.tone === 'crit' ? 'gold' : 'info');
  }


  /** 跟读 (Lv5+, optional): read the sentence back, on the result screen or on the next turn before choosing
   *  (the result screen moves on by itself). Sounding right pays XP once per fight, a miss costs nothing. */
  private shadowReady(): boolean {
    return !!this.shadowText && this.phase === 'result' && !this.offer.shadow && canListen() && this.ctrl.canShadow();
  }

  async shadow(): Promise<void> {
    const text = this.shadowText;
    if (!this.shadowReady() || listening()) return;
    window.clearTimeout(this.autoTimer); // the player is reading: wait for Enter
    this.shadowMsg = `录音中……读出「${text}」，松开结束`;
    this.render();
    const heard = await listenOnce({ hold: true });
    if (this.phase !== 'result' || this.shadowText !== text) return;
    if (heard === null) this.shadowMsg = '';
    else if (!heard.length) this.shadowMsg = '没听清，可以再读一次';
    else {
      const r = this.ctrl.shadowed(text, heard);
      const c = clarity(text, heard, lastConfidence);
      this.shadowMsg = r.ok ? `读得像！清晰度 ${c}${r.xp ? `，经验 +${r.xp}` : ''}` : `听到的是「${heard[0]}」，差一点，可以再读一次`;
    }
    this.render();
  }

  /** 读音攻击 (a never-met word) or 凭记忆说出来 (a met one): is there a word to say now? */
  private readable(): string | null {
    if (this.phase === 'result' || this.question?.extra || !canListen() || this.b.tutorial || this.b.outcome || !moveReady(this.ctrl.state, this.b, 'attack')) return null;
    return readTarget(this.ctrl.state, this.b) ?? (this.question?.whispered || this.question?.directName ? null : readRecall(this.ctrl.state, this.b));
  }

  /** 读音攻击: read a never-met word aloud from its page. Heard close enough → a sure hit that takes the turn, and the
   *  writing comes next; otherwise nothing is spent (read again or go on). */
  async readAttack(): Promise<void> {
    const s = this.ctrl.state;
    const target = this.readable();
    if (!target || listening()) return;
    const b = this.b;
    const fresh = readTarget(s, b);
    // 护盾精英: the stance is the key to its shield, so it is still picked by hand.
    if (shieldUp(b) && !b.phase) {
      this.readMsg = '它有护盾：先选冠词，再读';
      this.render();
      return;
    }
    const from = this.phase;
    const zh = this.meaningText(b);
    this.readMsg = (fresh ? `录音中……读出「${fresh}」` : `录音中……说出「${zh}」的德语${b.word.art ? '（带冠词）' : ''}`) + '，松开结束';
    this.render();
    const heard = await listenOnce({ hold: true });
    if (this.phase !== from || this.ctrl.battle !== b) return;
    const retry = fresh ? '，再读一次，或者按 Enter 继续' : '，再说一次，或者直接答题';
    if (heard === null) this.readMsg = '';
    else if (!heard.length) this.readMsg = `没听清${retry}`;
    else if (!shadowOk(target, heard)) {
      const slip = articleSlip(target, heard);
      this.readMsg =
        slip === null
          ? `听到的是「${heard[0]}」${retry}`
          : slip
            ? `冠词读错了：你读的是 ${slip}${retry}`
            : `没听清冠词${retry}`;
    } else {
      this.readMsg = '';
      const c = clarity(target, heard, lastConfidence);
      logLine(fresh ? `读音攻击：「${target}」读对了，清晰度 ${c}，必中` : `读音攻击：说对了「${target}」，清晰度 ${c}，算一次弱击`, 'good');
      // Saying the noun with its article picks the stance, as writing it does (1.0.108).
      if (needsPhase(b) && !b.phase && b.word.art) (b.phase = phaseShown(b) ?? undefined), (b.phaseAuto = false);
      if (fresh) {
        meet(s, b);
        this.move = 'attack';
        this.question = { type: 'pickZh', prompt: '读音攻击', focus: fresh, answer: b.word.zh, spoken: true, aloud: true };
        this.phase = 'answer';
        this.submit(b.word.zh);
        return;
      }
      this.choose('whisper');
      const q = this.question;
      if (q) q.spoken = true;
      if ((this.phase as Phase) === 'answer' && q) this.submit(q.answer ?? '');
      return;
    }
    this.render();
  }

  // ---- 即时战 (81) ---------------------------------------------------------------------------------

  private rtSetup(): void {
    window.clearInterval(this.rtLoop);
    this.rtOn = realtimeOn(this.ctrl.state, this.b);
    this.ctrl.realtime = this.rtOn;
    if (!this.rtOn) return;
    this.startCast();
    this.rtLast = performance.now();
    this.lastInput = this.rtLast; // a new fight counts as being here
    this.idleHits = 0;
    this.rtLoop = window.setInterval(() => this.rtStep(), 100);
  }

  private startCast(): void {
    this.castStart = performance.now();
    this.castLen = castMs(this.ctrl.state, this.b);
  }

  private castLeft(): number {
    return Math.max(0, this.castStart + this.castLen - performance.now());
  }

  /** 1.0.11 试玩 15: the cast waits while a long text or a listening passage is answered, while a dialog or panel is
   *  open and while the tab is hidden. The feedback after an answer is not held: in 即时战 it lasts exactly the global
   *  cooldown / the 2 s stagger of a wrong choice (REALTIME.gcd / stagger), and that time is meant to cost. */
  private castHeld(): boolean {
    if (this.phase === 'answer' && longRead(this.question)) return true;
    // 「认识它吗？」 and the page of a new word take no turn.
    if (this.phase === 'choose' && ['direct', 'meet'].includes(this.stop())) return true;
    // 1.0.12 试玩 40: 直接叫名 (nobody hits during it) and a sentence of your own wait too, and so does its correction.
    if (this.phase === 'answer' && (this.question?.directName || this.question?.write === 'compose' || this.question?.type === 'sentence')) return true;
    if (this.corrected()) return true;
    if (dialogOpen() || momentOpen()) return true;
    if (typeof document === 'undefined') return false;
    if (document.visibilityState === 'hidden') return true;
    if (this.awayReason()) return true;
    const modal = document.getElementById('modal');
    return !!modal && !modal.hidden;
  }

  /** 试玩 12-09 #1 (Lucas 按推荐): 即时战 also waits while the browser window is not focused (another app or window in
   *  front) and after one cast landed with no key, click or typing since — someone who stepped away is not beaten to
   *  death and does not leave all their gold on an echo. Any key or click resumes it. */
  private awayReason(): string {
    if (typeof document !== 'undefined' && typeof document.hasFocus === 'function' && !document.hasFocus()) return '窗口不在前台，暂停中';
    if (this.idleHits >= 1 && this.lastInput < this.castStart) return '暂停中，按任意键继续';
    return '';
  }

  private rtStep(): void {
    if (!this.rtOn || !this.ctrl.battle || this.ctrl.fightOver()) return;
    // A held cast keeps its time; a long gap between steps (a throttled background tab) counts as held too.
    const now = performance.now();
    const dt = Math.max(0, now - (this.rtLast || now));
    this.rtLast = now;
    const held = this.castHeld();
    this.castStart += held ? dt : Math.max(0, dt - 250);
    const left = this.castLeft();
    const bar = document.getElementById('rt-cast');
    if (bar) bar.style.width = `${Math.round((100 * left) / this.castLen)}%`;
    const lab = document.getElementById('rt-cast-label');
    const away = held ? this.awayReason() : '';
    if (lab) lab.textContent = `${(left / 1000).toFixed(1)} 秒${away ? `（${away}）` : held ? '（暂停）' : ''}`;
    if (held || left > 0) return;
    const target = this.b;
    const from = target.log.length;
    const heldStance = this.phase === 'answer' ? target.phase : undefined;
    const r = this.ctrl.tick(this.phase === 'answer' ? this.question : null);
    if (!r) return;
    if (this.lastInput < this.castStart) this.idleHits += 1;
    if (!target.outcome && !target.direct && !this.question?.directName) autoPhase(this.ctrl.state, target); // 1.0.26: a proven noun has the new line's stance filled in
    // The new line asks for another case and the stance was cleared: say so, so the open answer is not sent without one.
    // (写出冠词的题不用选相, 1.0.108: only a question that does need the stance goes back to waiting for it.)
    if (heldStance && !target.phase && !target.outcome && this.phase === 'answer' && this.question && this.move !== 'skill' && stanceFirst(this.question, target)) {
      this.held = { move: this.move, q: this.question, b: target, kept: keepInputs($('battle')), asked: true };
      this.question = null;
      this.phase = 'choose';
      this.stanceMsg = '它换了一句话：重新选冠词，再接着答';
    }
    for (const l of target.log.slice(from)) logLine(`  ${l.text}`, l.tone === 'good' ? 'good' : l.tone === 'bad' ? 'bad' : l.tone === 'crit' ? 'gold' : 'info');
    if (this.ctrl.fightOver()) {
      this.report = r;
      this.question = { type: 'steady', prompt: '它出手了', focus: '', item: true, tick: true };
      this.answeredLine = null;
      this.answeredAs = null;
      this.phase = 'result';
      this.render();
      window.clearTimeout(this.autoTimer);
      this.autoTimer = window.setTimeout(() => this.continue(), 1600);
      return;
    }
    this.startCast();
    this.render();
    if (this.blocked(r, target)) this.num($('battle').querySelector<HTMLElement>('.st-me'), '挡住', '.miss');
  }

  private voiceMsg = '';
  /** 即时战: a cast landed while a question was open and its new line cleared the stance (another case). */
  private stanceMsg = '';

  /** 开口作答: hold to speak; the best heard version is sent as the answer (spoken = 认得, never 会写). */
  async voiceAnswer(): Promise<void> {
    const q = this.question;
    if (!q || this.phase !== 'answer' || this.reading || listening() || !canListen()) return;
    this.voiceMsg = '录音中……说出答案，松开结束';
    this.render();
    const heard = await listenOnce({ hold: true });
    if (this.question !== q || this.phase !== 'answer') return;
    if (!heard?.length) {
      this.voiceMsg = heard === null ? '' : '没听清，再说一次或者打字';
      this.render();
      return;
    }
    this.voiceMsg = '';
    const pick = bestHeard(heard, q.answer ?? '');
    q.spoken = true;
    q.voiced = true;
    this.submit(pick);
  }

  /** 1.0.12 (#47): 「认识它吗？」 stands, before the page of a new word. Not in the first levels, which know only one move. */
  private offerDirect(): boolean {
    const b = this.b;
    return !!b.directOffer && !b.outcome && this.readyMoves().length > 1;
  }

  /** 直接叫名: the next attack question is a plain dictation. */
  directName(): void {
    if (this.phase !== 'choose' || !this.offerDirect()) return;
    this.b.direct = true;
    this.startTurn(); // straight to the dictation, like the offer before the fight (no stance first)
  }

  /** 斩杀: the verified monster dies on the spot. */
  cut(): void {
    if (this.phase !== 'choose' || !this.b.cutReady || this.b.outcome) return;
    stopListening();
    const st = $('battle').querySelector<HTMLElement>('.b-stage');
    const foe = st?.querySelectorAll<HTMLElement>('.st-foe')[Math.max(0, this.ctrl.pack.indexOf(this.b))] ?? null;
    noteFoePoint(foe?.querySelector('.st-fig') ?? foe);
    // 1.0.12 试玩 66: the controller's 斩杀 toast is the log line (toast() logs it); no second one here.
    if (this.ctrl.cut()) return; // the fight is over
    this.moment(() => this.startTurn());
  }

  /** 归名独占画面 (1.0.108): names called back this turn get their moment on the stage before the fight goes on. */
  private moment(then: () => void): void {
    if (!momentsPending()) {
      releaseMoments();
      return then();
    }
    window.clearTimeout(this.autoTimer);
    void playMoments().then(() => {
      releaseMoments();
      if (this.ctrl.battle) then();
    });
  }

  continue(): void {
    if (this.phase !== 'result' || momentOpen()) return;
    window.clearTimeout(this.autoTimer);
    stopListening();
    if (this.ctrl.fightOver()) {
      // 场景精英: the next part starts right away (same fight, no heal).
      if (this.ctrl.nextElitePart()) {
        this.moment(() => this.startTurn());
        return;
      }
      this.ctrl.finishBattle();
      return;
    }
    this.moment(() => {
      // 格位连锁: the follow-up question comes right away, before the monster's next turn.
      if (this.b.chainOffer) this.choose('attack');
      else this.startTurn();
    });
  }

  /** 群怪: change target. Mid-question the question is asked again for the new target. */
  target(i: number): void {
    if (this.phase === 'result' || this.reading) return;
    const before = this.b;
    const move = this.held?.move ?? (this.phase === 'answer' ? this.move : 'attack');
    this.ctrl.setTarget(i);
    if (this.b === before) return;
    stopListening();
    this.startTurn(move === 'whisper' ? 'attack' : move);
  }

  /** 撤退: asked once, done on the second press within 3 seconds. */
  private leave(): void {
    if (this.phase === 'result') return;
    if (this.question?.extra) return this.skipExtra();
    if (this.leaveAt && performance.now() - this.leaveAt < LEAVE_MS) {
      this.leaveAt = 0;
      this.ctrl.flee();
      return;
    }
    this.leaveAt = performance.now();
    this.syncLeave();
    window.setTimeout(() => this.syncLeave(), LEAVE_MS + 40);
  }

  private syncLeave(): void {
    const btn = $('battle').querySelector<HTMLElement>('.bt-leave');
    if (!btn) return;
    const on = !!this.leaveAt && performance.now() - this.leaveAt < LEAVE_MS;
    if (!on) this.leaveAt = 0;
    btn.classList.toggle('armed', on);
    btn.querySelector('span')!.textContent = on ? '再按一次撤退 · 连击清零' : '撤退';
  }

  /** The missed question's page in the grammar book, when there is one. */
  private rulePage(): string | null {
    const q = this.question, r = this.report;
    if (this.phase !== 'result' || !q || !r || q.item) return null;
    const own = !r.correct || r.phase === 'wrong' ? entryAfterTurn(q, this.answeredAs ?? this.b, r.phase) : null;
    // 1.0.78: a 规则怪谈 board just taught this grammar → its full entry, one key away (after the answer).
    return own ?? (q.board ? entryForSys(q.board.sys) : null);
  }

  private openRule(): void {
    const page = this.rulePage();
    if (!page) return;
    window.clearTimeout(this.autoTimer);
    this.ctrl.panels.showRules('book', page);
  }

  /** A page of the dialog on top was read: what lies under it counts as new from now on. A second Enter right after the
   *  last page is a stray one (it sends no empty blank, it skips no new word's page), and the reading is no answer time. */
  uncover(): void {
    this.askedAt = performance.now();
  }

  /** Keyboard: type, Enter sends. Esc leaves the text box, then the letters are keys: A Q E F R G T Y moves, W 提示,
   *  H 药片, S 说, V 再听, Z 中文, 1–9 options; Tab the next monster; Esc twice more leaves the fight. */
  onKey(e: KeyboardEvent): boolean {
    if ($('battle').hidden || momentOpen()) return false;
    // 1.0.11 试玩 9: a panel on top gets the keys (Esc closes it); the fight waits behind it.
    if (!$('modal').hidden) return false;
    // Any text box (墨水风暴 forms, ult frame, 齐鸣 mates), not only the main one: Z/V/S are letters there.
    const typing = isTyping();
    const k = e.key.toLowerCase();
    if (this.phase === 'result' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.continue();
      return true;
    }
    if (e.key === 'Escape') {
      if (this.phase === 'result') return true;
      e.preventDefault();
      if (this.phase === 'answer' && this.question?.extra) {
        if (!e.repeat) this.skipExtra();
        return true;
      }
      if (typing && this.charmId) this.closeCharm();
      else if (typing) {
        // The first Esc only leaves the box: what was typed stays, the letters are keys now.
        this.away = true;
        this.leaveAt = 0;
        (document.activeElement as HTMLElement | null)?.blur();
        this.syncAway();
      } else if (this.charmId) this.closeCharm();
      else if (!e.repeat) this.leave();
      return true;
    }
    if (e.key === 'Tab' && this.ctrl.pack.length > 1) {
      e.preventDefault();
      const n = this.ctrl.pack.length;
      const cur = this.ctrl.pack.indexOf(this.b);
      for (let d = 1; d < n; d++) {
        const i = (cur + d) % n;
        if (!this.ctrl.pack[i].outcome) {
          this.target(i);
          break;
        }
      }
      return true;
    }
    if (typing) return false;
    if (this.phase === 'answer' && this.question?.extra) {
      // 追写, 影读: nobody waits for a move here.
      if (e.repeat) return true;
      if (k === 's') void this.sayExtra();
      else if (k === 'v') this.replay();
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (this.boxes.length && !this.reading) this.back();
        else if (!this.reading && performance.now() - this.askedAt > STRAY_ENTER_MS) this.skipExtra();
      } else if (this.reading && /^[12]$/.test(e.key)) this.judge(e.key === '1');
      return true;
    }
    if (k === 'x' && this.canCash()) {
      e.preventDefault();
      if (!e.repeat) this.cashStack();
      return true;
    }
    if ((k === 'n' && this.canOffer('more')) || (k === 's' && this.canOffer('shadow'))) {
      e.preventDefault(); // not typed into the box that comes
      if (!e.repeat) this.startExtra(k === 'n' ? 'more' : 'shadow');
      return true;
    }
    if (e.key === 'Enter' && this.phase !== 'result') {
      e.preventDefault();
      if (e.repeat) return true; // a held Enter (the one that ended the last fight) decides nothing here
      if (this.phase === 'answer' || this.charmId) {
        this.back();
        return true;
      }
      const st = this.stop();
      if (st === 'cut') this.cut();
      else if (st === 'direct') this.choose('attack');
      else if (st === 'meet') this.readPage();
      return true;
    }
    if (k === 's') {
      if (e.repeat || listening()) return true;
      if (this.shadowReady()) void this.shadow();
      else if (this.phase === 'answer' && this.question && voiceOpen(this.ctrl.state, this.b, this.question) && canListen()) void this.voiceAnswer();
      else if (this.readable()) void this.readAttack();
      return true;
    }
    if (this.phase === 'result') {
      if (k === 'g' && this.rulePage()) {
        this.openRule();
        return true;
      }
      if (k === 'v') {
        this.speakAnswer();
        return true;
      }
      return false;
    }
    if (k === 'k' && this.phase === 'choose' && this.offerDirect()) {
      e.preventDefault();
      this.directName();
      return true;
    }
    if (this.phase === 'answer' && this.question?.echo?.say && e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) void this.echoStart();
      return true;
    }
    if (k === 'h') {
      this.tablet();
      return true;
    }
    if (k === 'w' && this.phase === 'answer') {
      this.hint();
      return true;
    }
    const si = BattleUI.SKILL_KEYS.indexOf(k.toUpperCase());
    const lo = combatSkills(this.ctrl.state);
    if (si >= 0 && lo[si]) {
      e.preventDefault(); // the letter that picks a move is not typed into the new blank
      this.pickMove('skill', lo[si]);
      return true;
    }
    const map: Record<string, Move> = { a: 'attack', q: 'inscribe', e: 'chorus', f: 'sentence' };
    if (map[k]) {
      e.preventDefault();
      this.pickMove(map[k]);
      return true;
    }
    if (/^[0-9]$/.test(e.key)) {
      const i = (Number(e.key) + 9) % 10;
      if (this.held) {
        const st = stancesFor(this.ctrl.state.level, this.b)[i];
        if (st) this.setPhase(st);
        e.preventDefault();
        return true;
      }
      if (this.reading) {
        if (i < 2) this.judge(i === 0);
        return true;
      }
      const o = this.phase === 'answer' ? this.question?.options?.[i] : undefined;
      if (o !== undefined) {
        this.submit(o);
        return true;
      }
    }
    if (k === 'z') {
      this.toggleZh();
      return true;
    }
    if (k === 'v') {
      this.replay();
      return true;
    }
    return false;
  }

  /** A move key or a click on it. The move that is already up only takes you back to its question. */
  private pickMove(move: Move, skill?: PoolId): void {
    if (this.phase === 'result' || this.reading || this.question?.fixed) return;
    if (this.pageOf) return move === 'attack' ? this.readPage() : undefined;
    const now = this.held?.move ?? (this.phase === 'answer' ? (this.move === 'whisper' ? 'attack' : this.move) : null);
    if (now === move && (move !== 'skill' || this.skillId === skill)) return this.charmId ? this.closeCharm() : this.back();
    if (move === 'skill') this.chooseSkill(skill!);
    else this.choose(move);
  }

  // ---- the picture: one stage, one sheet of paper (游戏设计「界面减法版 · 战斗画面」, 1.0.108) ------------------------
  // The stage fills everything above the paper and never moves; question, answer and moves change only inside the
  // paper, whose height is fixed. What hangs over the stage: 撤退 (top left), the combo (top right), a speech bubble,
  // and a board for texts that have to be read.

  render(restore: KeptInputs | null = null): void {
    if (!this.ctrl.battle) return; // the fight is being settled: the last picture stays for its moment
    const el = $('battle');
    const q = this.question;
    const sameQ = !!q && this.renderedQ === q;
    // 1.0.11 试玩 13: a re-render of the same question keeps every box, the one that had the focus and its caret.
    const kept = restore ?? (this.charmId || (this.phase === 'answer' && sameQ) ? keepInputs(el) : null);
    // 1.0.12 试玩 36: a paper that scrolls keeps its place too.
    const top = sameQ ? (el.querySelector('.bt-body')?.scrollTop ?? 0) : 0;
    this.renderedQ = q;
    const stg = this.stage();
    const board = this.board();
    const stood = this.standing(stg);
    el.className = ['bt', stg.classList.contains('lit') ? 'lit' : '', stg.classList.contains('calm') ? 'calm' : '', board ? 'boarded' : '', momentOpen() ? 'moment' : ''].filter(Boolean).join(' ');
    this.fit();
    const over = h('div.bt-over', this.corner(), board ?? this.bubble(), this.tip());
    const paper = this.paper();
    // The stage stays attached while nothing on it changed, so its animations run on through a re-render.
    for (const c of [...el.childNodes]) if (c !== stg) c.remove();
    if (stg.parentNode !== el) el.append(stg);
    el.append(over, paper);
    this.syncStage(stg);
    this.placeBubble();
    this.syncLeave();
    const again = kept ? restoreInputs(el, kept) : null;
    this.fitGaps();
    this.squeeze();
    this.syncAway();
    this.glide(stg, stood);
    if (top) paper.querySelector('.bt-body')!.scrollTop = top;
    if (!this.away && (this.charmId || this.phase === 'answer')) window.setTimeout(() => (again ? again() : this.focusBox()), 0);
  }

  /** Where the two sides stand now (null while the stage is not up yet). */
  private standing(st: HTMLElement): number[] | null {
    if (st.parentNode !== $('battle') || this.ctrl.state.settings.lessMotion) return null;
    return ['.st-me', '.st-foes'].map((s) => st.querySelector(s)!.getBoundingClientRect().left);
  }

  /** A board of text sends both sides to the edges and calls them back: they walk there (until 1.0.111 they jumped). It
   *  starts with the next picture, so whatever is measured right after a render finds them where they will stand. */
  private glide(st: HTMLElement, was: number[] | null): void {
    if (!was) return;
    ['.st-me', '.st-foes'].forEach((s, i) => {
      const el = st.querySelector<HTMLElement>(s)!;
      const dx = was[i]! - el.getBoundingClientRect().left;
      if (Math.abs(dx) > 8) requestAnimationFrame(() => el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }));
    });
  }

  /** Whole-pixel sizes: a figure is 16 × N px high and the backdrop a whole multiple of 320 × 80, so no art pixel is ever
   *  cut in half. Everything follows from the window, so the stage is the same height all through a fight. */
  private fit(): void {
    const el = $('battle');
    const { w, st, paper } = paperSize();
    const n = this.stagePack.length;
    const px = (share: number) => Math.max(3, Math.round((st * share) / 16)) * 16;
    const k = Math.ceil(Math.max(w / SW, st / SH));
    const set = (name: string, v: number) => el.style.setProperty(name, `${v}px`);
    set('--paper', paper);
    set('--st-h', st);
    set('--foe-h', px(n > 3 ? 0.27 : n > 2 ? 0.32 : n > 1 ? 0.36 : 0.48));
    set('--me-h', px(0.36));
    el.style.setProperty('--mv', String(Math.round((parseFloat(el.style.getPropertyValue('--foe-h')) / 96) * 100) / 100));
    set('--back-w', SW * k);
    set('--back-h', SH * k);
  }

  private refit(): void {
    if ($('battle').hidden || !this.stageEl) return;
    this.fit();
    this.placeBubble();
    this.fitGaps();
    this.squeeze();
  }

  // ---- over the stage ------------------------------------------------------------------------------

  private corner(): HTMLElement {
    // 语法秘境 run (1.0.10): which dungeon, floor and fight this is.
    const gr = this.ctrl.gramRun;
    return h(
      'div.bt-tl',
      h('button.bt-leave', { type: 'button', tabindex: -1, disabled: this.phase === 'result' || !!this.question?.extra, title: '撤退：连击清零', onmousedown: (e: Event) => e.preventDefault(), onclick: () => this.leave() }, h('span', '撤退'), h('kbd', 'Esc')),
      gr ? h('div.bt-tag', `${GRAM_DUNGEON.name[gr.kind]} · ${gr.floor.label} · 第 ${gr.i + 1}/${gr.words.length} 场`) : '',
    );
  }

  /** 教学战 (0.5 节奏表): the first fights after a new move opens point at it. */
  private tip(): HTMLElement | string {
    const b = this.b;
    if (this.phase === 'result' || this.held || (this.phase === 'choose' && this.stop() !== 'move')) return '';
    const key = (k: string) => (this.phase === 'answer' && !this.question?.options ? `先按 Esc 再按 ${k}` : `按 ${k}`);
    if (this.ctrl.state.flags.teachSkills && !b.tutorial) return h('div.bt-tip', `新招：${key('Q')} 铭刻，题难一级，伤害 ×1.5。卡住了用 W 提示`);
    if (b.teachFin) return h('div.bt-tip', `言灵已满：${key('F')} 放终结技，用它的词写一句话`);
    return '';
  }

  /** What the monster says, when it is not the sentence of the question itself. 0.4 难题就是预告: no intent icon or rule
   *  text; what it is about to do shows in the question it asks. */
  private bubble(): HTMLElement | string {
    const said = this.saying();
    if (!said) return '';
    const zhNow = this.zhShown || (this.phase === 'result' && this.defView(said.b)?.tier === 'de'); // 德语释义: a definition word's example shows its Chinese once answered
    const zh = said.b.curse !== 'forget' && zhNow ? plainZh(said.zh) : '';
    const el = h(
      'div.bt-say',
      h('div.de', said.de),
      zh ? h('div.zh', zh) : '',
      h(
        'div.ib',
        speaker(() => (said.whole ? this.ctrl.speak(said.de) : this.speakLine())),
        said.b.curse === 'forget' ? '' : h('button.bt-zhb', { type: 'button', tabindex: -1, title: this.zhShown ? '隐藏中文（Z）' : '看中文（Z）', onmousedown: (e: Event) => e.preventDefault(), onclick: () => this.toggleZh() }, '中'),
      ),
    );
    el.dataset.i = String(Math.max(0, this.stagePack.indexOf(said.b)));
    return el;
  }

  /** The line for the bubble, or null: a letter says nothing, a line that is (or holds) the answer is not shown, a line
   *  that is the question's own sentence would only repeat it, and a line with nothing left of it says nothing. */
  private saying(): { b: Battle; de: string; zh: string; whole: boolean } | null {
    const q = this.question;
    const done = this.phase === 'result';
    if (q?.extra || (q?.byEar && !done) || (done && q?.item)) return null;
    const { b, intent } = done && this.answeredLine ? this.answeredLine : { b: this.b, intent: this.b.intent };
    if (b.letterMon || b.outcome === 'lose') return null;
    // 归名的奖励: a right answer gives the mumbled sentence back whole.
    const whole = done && !!this.voicedFull && !!intent.full;
    const de = whole ? intent.full! : intent.line;
    const zh = whole ? intent.fullZh ?? intent.zh : intent.zh;
    if (!bareDe(de)) return null;
    // 审查修订: the line often is the word's own example — while a finisher / ultimate or 直接叫名 is answered it only mumbles.
    if (!done && (b.direct || (this.phase === 'choose' && ['direct', 'meet'].includes(this.stop())) || (this.phase === 'answer' && (this.move === 'sentence' || this.tells(q))))) return null;
    const mine = bareDe(de);
    const asked = this.held ? (this.stanceLine() ? intent.line : '') : q ? [q.full, q.gram?.full, q.listen, q.focus, q.answer].filter(Boolean).join(' ¦ ') : '';
    if (asked && asked.split(' ¦ ').some((x) => bareDe(x.replace(/_{3,}/g, ' ')) === mine)) return null;
    if (q && intent.full && [q.full, q.gram?.full].some((x) => !!x && bareDe(x) === bareDe(intent.full!))) return null;
    return { b, de, zh, whole };
  }

  /** A long name near the edge moves in, so the whole plate stays on the stage. */
  private placePlates(): void {
    const S = this.stageEl?.getBoundingClientRect();
    if (!S?.width) return;
    for (const p of this.stageEl!.querySelectorAll<HTMLElement>('.st-plate')) {
      p.style.removeProperty('--dx');
      const r = p.getBoundingClientRect();
      const dx = Math.max(S.left + 12 - r.left, Math.min(0, S.right - 12 - r.right));
      if (dx) p.style.setProperty('--dx', `${Math.round(dx)}px`);
    }
  }

  /** The bubble sits beside a single monster, over the head of the one that speaks in a pack. */
  private placeBubble(): void {
    this.placePlates();
    const el = $('battle').querySelector<HTMLElement>('.bt-say');
    const foe = this.stageEl?.querySelectorAll<HTMLElement>('.st-foe')[Number(el?.dataset.i ?? 0)];
    const fig = foe?.querySelector<HTMLElement>('.st-fig');
    if (!el || !foe || !fig || !this.stageEl) return;
    const S = this.stageEl.getBoundingClientRect(), f = fig.getBoundingClientRect(), p = (foe.querySelector('.st-plate') ?? fig).getBoundingClientRect();
    if (!f.width) return;
    const mid = f.left + f.width / 2 - S.left;
    if (this.stagePack.length > 1) {
      const x = Math.max(14, Math.min(S.width - el.offsetWidth - 14, mid - el.offsetWidth / 2));
      el.dataset.at = 'top';
      el.style.left = `${Math.round(x)}px`;
      el.style.top = `${Math.round(Math.max(58, p.top - S.top - el.offsetHeight - 18))}px`;
      el.style.setProperty('--tail', `${Math.round(mid - x)}px`);
    } else {
      el.dataset.at = 'side';
      el.style.left = `${Math.round(Math.max(14, f.left - S.left - el.offsetWidth - 26))}px`;
      el.style.top = `${Math.round(f.top - S.top + f.height * 0.14)}px`;
    }
  }

  /** What has to be read hangs over the stage: a notice, a letter, an article, or the rule a new grammar system opens
   *  with (规则怪谈看板). Its question stays on the paper. */
  private board(): HTMLElement | null {
    const q = this.question;
    if (!q) return null;
    if (q.gram?.passage) {
      // Long texts (B2 articles are 300–450 words) scroll inside the board; the place you read to is kept across
      // questions on the same text.
      const text = q.gram.passage;
      const title = q.gram.sys === 'notice' && !text.startsWith(q.focus ?? '') ? q.focus : '';
      const box = h('div.bd-text', title ? h('b.bd-title', title) : '', text);
      box.addEventListener('scroll', () => (this.passageAt = { text, top: box.scrollTop }));
      window.setTimeout(() => {
        if (this.passageAt?.text === text) box.scrollTop = this.passageAt.top;
      }, 0);
      return h('div.bt-board', box, this.moreBelow(box));
    }
    if (q.board && this.phase === 'answer') {
      const box = h(
        'div.bd-text',
        h('b.bd-title', q.board.title),
        ...q.board.lines.map((l) => h('div', l)),
        ...(q.board.examples.length ? [h('div.bd-ex.first', '你见过的句子：'), ...q.board.examples.map((x) => h('div.bd-ex', x))] : []),
      );
      return h('div.bt-board.rule', box, this.moreBelow(box));
    }
    return null;
  }

  /** 「↓ 往下滚动看全文」 under a board higher than the stage (long texts, rules in a small window); gone at its end. */
  private moreBelow(box: HTMLElement): HTMLElement {
    const more = h('div.bd-more', '↓ 往下滚动看全文');
    const sync = () => (more.hidden = box.scrollTop + box.clientHeight >= box.scrollHeight - 4);
    box.addEventListener('scroll', sync);
    window.setTimeout(sync, 0);
    return more;
  }

  // ---- the paper -----------------------------------------------------------------------------------

  private paper(): HTMLElement {
    this.boxes = [];
    this.mateBoxes = [];
    this.input = null;
    const sheet = this.charmId ? this.charmSheet() : this.phase === 'result' ? this.doneSheet() : this.phase === 'answer' && this.question ? this.askSheet(this.question) : this.stopSheet();
    const typed = this.boxes.length + this.mateBoxes.length > 0;
    const body = h('div.bt-body', ...sheet.body);
    // A click on the bare paper goes back into the box.
    body.addEventListener('click', (e) => {
      if (this.phase !== 'answer' && !this.charmId) return;
      if ((e.target as HTMLElement).closest('button, input, textarea, a') || window.getSelection()?.toString()) return;
      this.back();
    });
    return h('div.bt-paper', h('div.bt-head', h('div.bt-task', h('span', sheet.task), ...(sheet.chips ?? [])), typed ? this.umlauts() : ''), body, this.foot());
  }

  /** ä ö ü ß and ↵, for the box that has the caret (Shift = capitals). */
  private umlauts(): HTMLElement {
    const all = () => [...this.mateBoxes, ...this.boxes];
    const put = (ch: string) => {
      const box = (all().find((x) => x === document.activeElement) ?? all().find((x) => x === this.lastBox) ?? all()[0]) as Box | undefined;
      if (!box) return;
      const a = box.selectionStart ?? box.value.length, z = box.selectionEnd ?? a;
      box.value = box.value.slice(0, a) + ch + box.value.slice(z);
      this.away = false;
      box.focus();
      box.setSelectionRange(a + 1, a + 1);
      box.dispatchEvent(new Event('input'));
    };
    const key = (label: string, title: string, act: (e: Event) => void) => h('button', { type: 'button', tabindex: -1, title, onmousedown: (e: Event) => e.preventDefault(), onclick: act }, label);
    return h(
      'div.bt-uml',
      ...['ä', 'ö', 'ü', 'ß'].map((ch) => key(ch, `输入 ${ch}（按住 Shift 是大写）`, (e) => put((e as MouseEvent).shiftKey && ch !== 'ß' ? ch.toUpperCase() : ch))),
      key('↵', '出招（Enter）', () => (this.charmId ? this.sendCharm() : this.send())),
    );
  }

  /** A text box of the paper; `long`: one that wraps, for a sentence; `start`: what stands in it already. Enter goes to
   *  the next one, or sends. */
  private box(k: string, opts: { hint?: string; mate?: boolean; long?: boolean; start?: string } = {}): Box {
    const attrs = { autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: opts.hint ?? '', 'data-k': k };
    const el = (opts.long ? h('textarea.bt-in', { ...attrs, rows: 1 }) : h('input.bt-in', { ...attrs, type: 'text' })) as Box;
    if (opts.start) (el.value = `${opts.start} `), (el.dataset.start = opts.start);
    (el as HTMLElement).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (dialogOpen()) return; // the elite's lesson on top turns its page with it (controller.onKey), nothing is sent
        e.stopPropagation(); // the same Enter must not also press "continue"
        if (e.repeat) return;
        const all = [...this.mateBoxes, ...this.boxes];
        const next = all[all.indexOf(el) + 1];
        if (next) next.focus();
        else if (opts.mate && !this.boxes.length) el.blur(); // 齐鸣 on a choice question: the numbers answer it
        else if (this.charmId) this.sendCharm();
        else if (all.some(written) || performance.now() - this.askedAt > STRAY_ENTER_MS) this.send();
      } else if (e.key === '?' && this.phase === 'answer' && this.question && !(el.value.trim() && this.question.answer?.includes('?')) && canHint(this.ctrl.state, this.b, this.move, this.question)) {
        // 低语 while typing (W would be a letter): grading ignores '?', so it is free to use as the key — except at the
        // end of an answer that is a question itself.
        e.preventDefault();
        this.hint();
      }
    });
    el.addEventListener('focus', () => {
      this.lastBox = el;
      this.away = false;
      this.syncAway();
    });
    el.addEventListener('input', () => (opts.long ? this.squeeze() : this.fitGaps()));
    (opts.mate ? this.mateBoxes : this.boxes).push(el);
    return el;
  }

  private lastBox: Box | null = null;

  /** Back into the box (Enter, or a click on the paper). */
  private back(): void {
    this.away = false;
    this.focusBox();
  }

  private focusBox(): void {
    const all = [...this.mateBoxes, ...this.boxes];
    if (all.length && !all.some((x) => x === document.activeElement)) (all.find((x) => x === this.lastBox) ?? all[0]).focus();
  }

  /** Whether letters are typed or are keys now: the key caps say so. */
  private syncAway(): void {
    const el = $('battle');
    const typing = !this.away && this.phase !== 'result' && this.boxes.length + this.mateBoxes.length > 0;
    el.classList.toggle('typing', typing);
    const cap = el.querySelector<HTMLElement>('.bt-key.hint kbd');
    if (cap) cap.textContent = typing ? '?' : 'W';
  }

  /** The blanks grow with what is typed. */
  private fitGaps(): void {
    const gaps = this.boxes.filter((x) => x.classList.contains('gap'));
    const max = paperSize().text;
    for (const x of gaps) x.style.width = `${Math.min(max, gapWidth(x.value, parseFloat(x.dataset.fs ?? '44'), gaps.length))}px`;
    for (const x of this.boxes) {
      if (!x.classList.contains('own')) continue;
      x.style.width = `${Math.min(max, Math.max(Number(x.dataset.min ?? 360), (ems(x.value) + 2) * parseFloat(x.dataset.fs ?? '32')))}px`;
      if (x.tagName !== 'TEXTAREA') continue;
      x.style.height = 'auto';
      x.style.height = `${x.scrollHeight + x.offsetHeight - x.clientHeight}px`;
    }
  }

  /** The paper's height is fixed: when a question or its correction needs a little more room, its big line takes the next
   *  smaller size down to 32 px, then the rows move closer together (and options that were neither picked nor right step
   *  aside), then the line gets smaller still. What does not fit even so scrolls inside the paper. */
  private squeeze(): void {
    const body = $('battle').querySelector<HTMLElement>('.bt-body');
    if (!body) return;
    const fits = () => body.scrollHeight <= body.clientHeight + 1;
    body.classList.remove('tight', 'tighter');
    this.fitGaps();
    const line = body.querySelector<HTMLElement>('.bt-line');
    for (const fs of LINE_STEPS) {
      if (fits() || !line) break;
      if (fs >= parseFloat(line.style.fontSize)) continue;
      if (fs < 32 && !body.classList.contains('tight')) {
        body.classList.add('tight');
        if (fits()) break;
      }
      line.style.fontSize = `${fs}px`;
      if (this.phase === 'answer' && this.lineFs) this.lineFs.fs = fs;
      for (const x of this.boxes) if (x.classList.contains('gap')) x.dataset.fs = String(fs);
      this.fitGaps();
    }
    if (!fits()) body.classList.add('tight');
    if (!fits()) body.classList.add('tighter');
  }

  /** The big line. `gap` builds a blank. */
  private line(parts: Array<LinePart | DonePart>, fs: number, o: LineOpts = {}): HTMLElement {
    return lineEl(parts, fs, { done: this.phase === 'result', sound: () => this.sound(), ...o });
  }

  /** A word with its article in its colour (初见, 斩杀). */
  private wordLine(de: string, w: Word, fs: number, tail: HTMLElement | string = ''): HTMLElement {
    const m = /^(der|die|das) (.+)$/.exec(de);
    const g = genderOfText(de, w);
    const el = h('div.bt-line', ...(m && g ? [h(`span.g-${g}`, m[1]), ` ${m[2]}`] : [de]), tail);
    el.style.fontSize = `${Math.min(fs, fitLine(ems(de) + 1.5, 0, paperSize().text, 60))}px`;
    return el;
  }

  /** The loudspeaker of a question that is heard. 听段题 / 盲听: a free replay (or two with 「Wie bitte?」). */
  private sound(): HTMLElement {
    const q = this.question!;
    const limited = (q.gram?.sys === 'listen' || q.gram?.sys === 'blind') && this.phase === 'answer';
    const left = this.b.replays ?? 0;
    const el = speaker(() => this.replay(), limited ? `重听（V），还剩 ${left} 次` : '再听一遍（V）');
    el.classList.add('big');
    if (limited) {
      if (!left) el.setAttribute('disabled', '');
      return h('span.bt-heard', el, h('small', left ? `还能听 ${left} 次` : '听完了'));
    }
    return el;
  }

  /** V: the question's own sound when it has one, else the monster's line. */
  private replay(): void {
    if (this.pageOf) return this.speakPage();
    const q = this.phase === 'answer' ? this.question : null;
    if (q?.gram?.sys === 'listen' || q?.gram?.sys === 'blind') {
      const left = this.b.replays ?? 0;
      if (!q.listen || left <= 0) return;
      this.b.replays = left - 1;
      this.ctrl.speak(q.listen, listenRate(this.ctrl.state.level));
      this.render();
    } else if (q?.echo) this.ctrl.speak(q.echo.target);
    else if (q?.byEar) this.ctrl.speakMumbled(q.listen!);
    else if (q?.listen) this.ctrl.speak(q.listen);
    else if (!q?.extra) this.speakLine();
  }

  /** Is there something V would say that the paper has no loudspeaker for yet? */
  private canReplay(): boolean {
    const b = this.b, q = this.question;
    if (q?.listen && !q.gram) return true;
    if (q?.extra) return false;
    return !b.letterMon && !b.direct && !q?.gram?.passage && !!q && !this.tells(q) && this.move !== 'sentence' && !!bareDe(b.intent.line);
  }

  /** The font size of a question's big line: kept while the question stands (a hint, a re-render) and for its answer. */
  private sizeOf(q: Question, em: number, gapPx: number, used: number): number {
    if (this.lineFs?.q !== q) this.lineFs = { q, fs: fitLine(em, gapPx, paperSize().text, Math.max(56, paperSize().body - used)) };
    return this.lineFs.fs;
  }

  private askSheet(q: Question): Sheet {
    if (this.reading) return this.readSheet(this.reading);
    const s = this.ctrl.state, b = this.b;
    const ask = askLine(q);
    if (q.extra === 'shadow' && this.spoken()) ask.mode = 'none';
    const chips: HTMLElement[] = [];
    if (q.inscribed) chips.push(h('b', '铭刻 ×1.5'));
    if (q.chorus) chips.push(h('b', '齐鸣'));
    if (q.whispered) chips.push(h('b', q.fixed && !q.fixed.hinted ? '改一次 · 不算会写' : '用了提示 · 不算会写'));
    if (b.fx.swap && this.move !== 'skill')
      chips.push(
        h('button.bt-link', {
          type: 'button', tabindex: -1, title: 'Könnten Sie das wiederholen?',
          onclick: () => {
            this.b.fx.swap = false;
            this.show(this.ctrl.askQuestion(this.move));
          },
        }, '换一题'),
      );
    const body: Array<HTMLElement | string> = [];
    const word = q.review ? WORD_BY_ID[q.review] : q.partner ? WORD_BY_ID[q.partner] : b.word;

    // 齐鸣 (rev 234): write each same-stance mate's own word (with the article); each right one is hit.
    if (q.mates?.length)
      body.push(
        h(
          'div.bt-mates',
          ...q.mates.map((id, i) => {
            const mw = WORD_BY_ID[id];
            // 德语释义 (1.0.12): a mate whose Chinese is hidden is named by its clipped definition and first letter.
            const mm = mw ? meaningLine(mw, s.settings) : null;
            const name = !mw ? id : mm!.tier === 'de' ? `〔${clipDef(mm!.main, 30)}〕 ${letterHint(mw.de)}` : zhWithPos(mw);
            return h('label', h('span', name), this.box(`mate${i}`, { hint: 'der / die / das + 词', mate: true }));
          }),
        ),
      );

    const { parts, under } = ask;
    const rows = (q.mates?.length ? 52 : 0) + (ask.mode === 'line' ? 62 : ask.mode === 'boxes' ? 74 : ask.mode === 'gap' ? 6 : ask.mode === 'options' ? this.optionRoom(q) : 58);
    if (parts.length) {
      const em = ems(parts.map((p) => (p.k === 'gap' ? '' : p.k === 'hint' ? ` ${p.s.slice(0, Math.ceil(p.s.length / 2))}` : p.s)).join('')) + (parts.some((p) => p.k === 'chip') ? parts.length * 1.1 : 0) + 1.2;
      const gapPx = ask.mode === 'gap' ? ask.gaps * gapWidth('', 44, ask.gaps) : ask.gaps * 130;
      const fs = this.sizeOf(q, em, gapPx, rows + under.length * 28 + (q.defHint ? 26 : 0));
      const heard = parts.some((p) => p.k === 'sound');
      const line = this.line(parts, fs, {
        word,
        gap: ask.mode !== 'gap' ? undefined : (i) => {
          const el = this.box(i ? `gap${i}` : 'main', { hint: i ? '' : this.placeholder(q) });
          el.classList.add('gap');
          el.dataset.fs = String(fs);
          return el;
        },
        tail: !heard && !(this.saying()) && this.canReplay() ? speaker(() => this.replay()) : '',
      });
      body.push(line);
    }
    // 德语释义 (1.0.12): first letter + letter count, and the Chinese clue — a tap away, at the end of the last of these rows.
    const letters = q.defHint ?? q.formHint ?? '';
    const link = q.zhHidden && !this.qZhOpen ? this.zhLink() : '';
    under.forEach((x, i) => body.push(h(i ? 'div.bt-note2' : 'div.bt-zh', x, !i && !letters && link ? h('span', link) : '')));
    if (letters) body.push(h('div.bt-letters', letters, link ? h('span', link) : ''));
    if (q.zhHidden && (this.qZhOpen || !(letters || under.length))) body.push(h('div.bt-zh', link || q.zhHidden));

    // 告示怪 / 语境题: the answer's own row.
    if (ask.mode === 'say') body.push(this.sayRow(q));
    else if (ask.mode === 'options') body.push(this.optionRow(q));
    else if (ask.mode === 'boxes')
      body.push(h('div.bt-boxes', ...q.boxes!.map((label, i) => h('label', h('span', label), this.box(i ? `box${i}` : 'box0')))));
    else if (ask.mode === 'line') {
      // The width only tells a word from a sentence, as the task line does.
      const whole = tokensOf(q.answer) > 2 || !!q.write || q.type === 'sentence';
      const el = this.box('main', { hint: this.placeholder(q), long: whole, start: q.whole?.front });
      el.classList.add('own');
      const fs = q.prompt97?.link ? 22 : whole ? 26 : 32;
      el.dataset.min = String(whole ? 760 : 360);
      el.dataset.fs = String(fs);
      el.style.fontSize = `${fs}px`;
      body.push(h('div.bt-own', el));
    }
    this.input = this.boxes[0] ?? null;

    // 改一次: where it is off, not what belongs there.
    if (this.off?.q === q) body.push(offEl(this.off.el), h('div.bt-why', `${q.type === 'sentence' ? '红框里和原句对不上' : '红框里不对'}${this.off.el.some((p) => p.s === MISSING) ? '，空框是少了东西' : ''}。改一次：改对不挨打，词还是记成写错过`));
    const hintLong = q.whisper && q.whisper.length > 16 ? q.whisper : '';
    for (const x of [hintLong, this.synMsg, q.echo ? this.echoMsg : '', this.voiceMsg, this.readMsg, this.shoutMsg]) if (x) body.push(h('div.bt-msg', x));
    return { task: ask.task, chips: [...chips, ...this.gramChip(q, word)], body };
  }

  /** A sentence the rules leave open: while the AI reads it, and, when there is none, ours over the player's own. */
  private readSheet({ q, value, open }: NonNullable<typeof this.reading>): Sheet {
    const zh = q.zhHidden ?? askLine(q).parts.map((p) => p.s).join('');
    const line = (parts: DonePart[], room: number) => this.line(parts, Math.min(36, fitLine(ems(parts.map((p) => p.s).join('')) + 1, 0, paperSize().text, room)));
    if (!open) return { task: '正在看你写的……', body: [line([{ k: 'text', s: value }], 120), h('div.bt-zh', zh)] };
    const pick = (k: string, name: string, sub: string, right: boolean) => h('button.bt-opt', { type: 'button', tabindex: -1, onclick: () => this.judge(right) }, h('kbd', k), h('span', name), h('small', sub));
    const { near } = CONFIG.ultimate;
    return {
      task: '和原句不一样。意思一样、德语没错，就算对',
      body: [
        line(markDiff(q.answer!, value).right, 90),
        h('div.bt-zh', zh),
        h('div.bt-mine', `你写的：${value}`),
        ...open.notes.map((x) => h('div.bt-why', `再看一眼：${x}`)),
        h('div.bt-opts', pick('1', '我的也对', q.extra ? `收获 +${pct(this.pays('more') * MORE_NEAR)}，不算会写` : q.big ? `×${near}，不算会写` : '照样打中，不算会写', true), pick('2', '我写错了', q.extra ? '不扣什么' : '按答错算', false)),
      ],
    };
  }

  /** 「语法 · kein：没有」 beside the task (Lucas 2026-12-25「1加标记」): the page of the grammar book a question belongs to,
   *  one tap away. */
  private gramChip(q: Question, w: Word | undefined): HTMLElement[] {
    const m = gramMark(q, w, this.phase === 'result');
    if (!m) return [];
    const open = () => {
      window.clearTimeout(this.autoTimer);
      this.ctrl.panels.showRules('book', m.page);
    };
    return [h('button.bt-link', { type: 'button', tabindex: -1, title: '翻到语法书这一条', onmousedown: (e: Event) => e.preventDefault(), onclick: open }, `语法 · ${m.zh}`)];
  }

  private placeholder(q: Question): string {
    if (q.whisper && q.whisper.length <= 16) return q.whisper;
    return q.withArticle ? 'der / die / das + 名词' : '';
  }

  private zhLink(): HTMLElement {
    return h('button.bt-link', { type: 'button', tabindex: -1, onclick: () => { this.qZhOpen = true; this.render(); } }, '看中文');
  }

  private optionRow(q: Question): HTMLElement {
    const done = this.phase === 'result', r = this.report;
    // 1.0.12 试玩 51: the picked option and the right one are marked once it is answered.
    const mark = (o: string): string => {
      if (!done || !r || q.item) return '';
      if (o === this.lastValue.split('|')[0]) return r.correct ? 'right' : 'wrong';
      return !r.correct && (o === q.answer || o === r.verdict.correct) ? 'right' : '';
    };
    const row = h(`div.bt-opts${longOptions(q) ? '.long' : ''}`);
    q.options!.forEach((o, i) => {
      const m = mark(o) || (done && !q.item ? 'rest' : '');
      row.append(h(`button.bt-opt${m ? `.${m}` : ''}`, { type: 'button', tabindex: -1, disabled: done, onmousedown: (e: Event) => e.preventDefault(), onclick: () => this.submit(o) }, h('kbd', String((i + 1) % 10)), h('span', o), m === 'right' || m === 'wrong' ? h('i', m === 'right' ? '✓' : '✗') : ''));
    });
    return row;
  }

  /** The height the options will take, so the line above them gets a size that fits. */
  private optionRoom(q: Question): number {
    if (longOptions(q)) return 14 + q.options!.length * 46;
    const wide = q.options!.reduce((n, o) => n + ems(o) * 20 + 76, 0);
    return 16 + Math.ceil(wide / paperSize().text) * 54;
  }

  private sayRow(q: Question): HTMLElement {
    const off = this.phase !== 'answer';
    const btn = h('button.bt-opt.go', { type: 'button', tabindex: -1, disabled: off || this.echoBusy }, h('kbd', '空格'), h('span', isRecording() ? '在听，松开就判' : '按住读'));
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      void this.echoStart();
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, () => void this.echoStop());
    return h(
      'div.bt-opts',
      btn,
      h('button.bt-opt', { type: 'button', tabindex: -1, disabled: off, onclick: () => this.ctrl.speak(q.echo!.target) }, h('kbd', 'V'), h('span', '听示范')),
      h('button.bt-opt', { type: 'button', tabindex: -1, disabled: off, onclick: () => { this.echoMsg = ''; this.echoListen(); this.render(); } }, h('span', '改成听辨')),
    );
  }

  /** After the answer: the right line in the same place and size. Right: the word stays in its blank. Wrong: the big line
   *  is the right one with the changed words marked, the reason under it, and what you wrote small below. */
  private doneSheet(): Sheet {
    const q = this.question, r = this.report;
    if (!q || !r) return { task: '', body: [] };
    if (q.item) {
      const head = q.tick ? '它出手了' : '喊出了短句';
      const hurt = r.monsterDamage ? (q.tick ? `你受到 ${r.monsterDamage} 点伤害` : `它趁机出手：${r.monsterDamage} 点伤害`) : '';
      return { task: head, body: [this.line([{ k: 'text', s: q.focus || head }], Math.min(36, fitLine(ems(q.focus || head), 0, paperSize().text, 90))), hurt ? h('div.bt-zh', hurt) : ''] };
    }
    const b = this.answeredAs ?? this.b;
    const ask = askLine(onPaper(q));
    const right = r.verdict.correct || q.answer || '';
    const word = q.review ? WORD_BY_ID[q.review] : q.partner ? WORD_BY_ID[q.partner] : b.word;
    // 有小错 (1.0.115): a hit, but the line shows the sentence put right, like a wrong one.
    const near = r.verdict.read?.as === 'near';
    // 影读 written down passes with a slip or two: they are still marked.
    const slip = q.extra === 'shadow' && !!this.typed[0]?.trim() && sayOf(this.typed[0]) !== sayOf(right);
    const good = r.correct && !near && !slip;
    const d = doneLine(q, ask, good, this.typed, right);
    const shown = d.parts.map((p) => p.s).join('');
    // das Laptop is green though we show der Laptop first.
    const used = word && r.correct ? asUsed(word, d.parts.find((p) => p.k === 'ok')?.s ?? this.typed[0] ?? '', q.full ?? q.gram?.full) : word;
    const why = whyNotes(q, r.verdict.notes, shown);
    let under = q.whole ? ask.under.filter((x) => x !== wholeNote(q.whole!)) : [...ask.under];
    // A Chinese (or one-word) question whose line became the German answer keeps its text under it.
    const asked = ask.parts.some((p) => p.k === 'chip') ? '' : ask.parts.map((p) => p.s).join('').trim();
    if (ask.mode === 'line' && !good && asked && !shown.includes(asked) && (/[\u3400-\u9fff]/.test(asked) || tokensOf(asked) <= 2)) under.unshift(asked);
    if (q.zhHidden && !under.includes(q.zhHidden)) under.push(q.zhHidden); // 德语释义: the Chinese comes after the answer
    if ((q.byEar || q.extra === 'shadow') && q.clozeZh) under.push(q.clozeZh); // so does what was only heard
    // 读音攻击 / 选出对应的德语: the German word itself is the line, with its article, whatever was picked.
    const asWord = q.aloud ? q.focus : q.type === 'pickDe' && !q.gram && word && bareDe(q.answer ?? '') === bareDe(word.de) ? fullForm(word) : '';
    if (asWord) under = [q.zhHidden ?? word.zh, ...(q.zhHidden && asked && !shown.includes(q.zhHidden) ? [asked] : [])];
    // The dictionary form (with its plural), and the meaning unless it stands there already.
    if (r.correct && b.word && (q.type === 'article' || q.type === 'typed')) {
      const long = fullFormLong(b.word), zh = [shown, ...under].some((x) => x.includes(b.word.zh)) ? '' : ` · ${b.word.zh}`;
      if (zh || sayOf(long) !== sayOf(this.typed[0] ?? '')) under.push(`${long}${zh}`);
    }
    if (q.echo) under.push(`${q.echo.target}（${q.echo.zhT}） · ${q.echo.partner}（${q.echo.zhP}）`);
    // What the stance did, when it was not simply right (that shows on the stage as 弱点).
    if (r.phase === 'wrong') why.unshift(`${b.phase ? `${b.phase} 选错了` : `没选${stanceZh(b)}`}：${phaseWrongWhy(b)}`);
    // 词性规律 (2026-11-28): the rule this noun falls under, after a stance that missed its gender.
    if ((r.phase === 'wrong' || r.phase === 'soft') && stanceRuleNote(b)) why.push(stanceRuleNote(b));
    if (r.readRight) why.push('读懂了它：连击 +1');
    if (q.fixed && r.correct) why.push(`改对了，这一下没挨打，收获 +${pct(this.pays('retry'))}。这个词还是记成写错过`);
    if (q.extra) why.push(this.earned(q));
    if (this.shadowMsg) why.push(this.shadowMsg);
    if (r.stack) why.push(r.stack);

    const body: Array<HTMLElement | string> = [];
    const mates = q.mates?.length ? this.mateLine(q) : '';
    const extra = (mates ? 30 : 0) + (d.mine.length ? 28 : 0) + why.length * 25 + under.length * 28 + (ask.mode === 'options' ? this.optionRoom(q) : ask.mode === 'boxes' ? 70 : ask.mode === 'line' && good ? 58 : 0);
    const em = ems(shown) + (d.parts.some((p) => p.k === 'chip') ? d.parts.length * 1.1 : 0) + 1.2;
    const room = Math.max(56, paperSize().body - extra);
    const fs = Math.min(this.lineFs?.q === q ? this.lineFs.fs : 44, fitLine(em, 0, paperSize().text, room));
    const say = this.answerSound();
    const again = say ? speaker(() => this.ctrl.speak(say)) : '';
    if (mates) body.push(mates);
    if (asWord) body.push(this.wordLine(asWord, word, 44, again));
    else if (d.parts.length) body.push(this.line(d.parts, fs, { word: used, tail: again, plural: q.type === 'plural', whole: ask.mode === 'line' }));
    under.forEach((x, i) => body.push(h(i ? 'div.bt-note2' : 'div.bt-zh', x)));
    if (ask.mode === 'options') body.push(this.optionRow(q));
    else if (ask.mode === 'boxes') body.push(this.stormRow(q));
    else if (ask.mode === 'line' && good && this.typed[0]?.trim()) {
      body.push(h('div.bt-own', h('span.own', ...coloured(nounParts(this.typed[0].trim(), used, '', q.type === 'plural')))));
    }
    for (const x of why) body.push(h('div.bt-why', x));
    if (d.mine.length) body.push(mineEl(d.mine));
    else if (!r.correct && !q.options && !this.typed.some((x) => x.trim())) body.push(h('div.bt-mine', '你没写'));
    return { task: ask.task, chips: [...(near ? [h('b', '有小错')] : []), ...(again && !asWord && !d.parts.length ? [again] : []), ...this.gramChip(q, word)], body };
  }

  private pays(id: FxId): number {
    return fxPay(id, fxIn(this.ctrl.state, this.b, id) || 1);
  }

  /** 追写, 影读 answered: what it brought. */
  private earned(q: Question): string {
    const got = this.b.fxWon?.[q.extra!] ?? 0;
    return this.report?.correct && got ? `${FX[q.extra!].zh}：这一场的收获 +${pct(got)}` : `${FX[q.extra!].zh}没成，不扣什么`;
  }

  /** The German a loudspeaker (or V) gives back after an answer: the whole sentence, else the word. */
  private answerSound(): string {
    const q = this.question, r = this.report;
    if (this.phase !== 'result' || !q || !r || q.item) return '';
    if (q.echo) return q.echo.target;
    const right = q.full ?? q.gram?.full ?? (q.say ? `${q.say.a} ${q.say.b}` : '');
    if (right) return right;
    const a = r.verdict.correct || q.answer || '';
    if (/[\u3400-\u9fff]/.test(a) || q.forms) return sayName(this.ctrl.state, this.answeredLine?.b ?? this.b);
    return a;
  }

  private speakAnswer(): void {
    const x = this.answerSound();
    if (x) this.ctrl.speak(x);
  }

  /** 墨水风暴 answered: each form in place, right or wrong. */
  private stormRow(q: Question): HTMLElement {
    return h(
      'div.bt-boxes.done',
      ...q.boxes!.map((label, i) => {
        const got = (this.typed[i] ?? '').trim(), f = q.forms?.[i], want = f?.answer ?? '';
        const ok = !!f && [want, ...(f.alts ?? [])].some((x) => sayOf(got) === sayOf(x));
        const g = genderOfText(want, (this.answeredAs ?? this.b).word);
        return h(`label${ok ? '.ok' : '.no'}`, h('span', label), h(`b${g ? `.g-${g}` : ''}`, ok ? got : want), !ok && got ? h('s', got) : '');
      }),
    );
  }

  /** 齐鸣 answered: what each mate should have been called, and what was written when that was something else. */
  private mateLine(q: Question): HTMLElement {
    const got = this.lastValue.split('|').slice(1);
    return h(
      'div.bt-mates.done',
      ...q.mates!.map((id, i) => {
        const w = WORD_BY_ID[id];
        const want = w ? fullForm(w) : id, mine = (got[i] ?? '').trim();
        const ok = sayOf(mine) === sayOf(want);
        const g = genderOfText(want, w);
        return h(`span${ok ? '.ok' : '.no'}`, h(`b${g ? `.g-${g}` : ''}`, want), !ok && mine ? h('s', mine) : '', ok ? ' ✓' : ' ✗');
      }),
    );
  }

  /** The line a stance is read off, when it has a slot for one (it is then the big line of the stance stop). */
  private stanceLine(): string | null {
    const b = this.b;
    return b.perfekt || b.intent.caseArt ? mmhGap(b.intent.line) : null;
  }

  /** The paper while no question is up: pick the stance, cut it down, say whether you know it, get to know it. */
  private stopSheet(): Sheet {
    const s = this.ctrl.state, b = this.b;
    const meaning = this.meaningText(b);
    const size = (x: string, room = 90) => fitLine(ems(x) + 1, 0, paperSize().text, room);
    const opt = (k: string, zh: string, sub: string, act: () => void, go = false) => h(`button.bt-opt${go ? '.go' : ''}`, { type: 'button', tabindex: -1, onclick: act }, h('kbd', k), h('span', zh), sub ? h('small', sub) : '');
    const msg = this.readMsg ? h('div.bt-msg', this.readMsg) : '';
    switch (this.stop()) {
      case 'stance': {
        const slot = this.stanceLine();
        const list = stancesFor(s.level, b);
        const task = shieldUp(b)
          ? '护盾：选对冠词才打得进去'
          : b.perfekt
            ? '这句完成时用 haben 还是 sein？'
            : slot
              ? '空里的名词，这句用哪个冠词？'
              : '它是 der、die 还是 das？';
        const why = b.perfekt
          ? s.level <= 22 ? '移动和变化多用 sein（fahren、aufstehen），其余用 haben' : ''
          : slot
            ? s.level < CONFIG.phase.datFrom + 5 ? '按第几格选；空里是 ein、kein 也选定冠词' : ''
            : nameStanceTip(s, b) || (s.level <= 5 ? '选对了护甲降一档' : '');
        const big = slot ? this.line(gapParts(slot), size(slot.replace(/_{3,}/g, '      '))) : this.line([{ k: 'text', s: meaning }], size(meaning));
        return {
          task,
          body: [
            big,
            slot && b.curse !== 'forget' ? h('div.bt-zh', `它是「${this.shortMeaning(b)}」`) : '',
            h('div.bt-opts', ...list.map((p, i) => opt(String((i + 1) % 10), p, '', () => this.setPhase(p)))),
            this.stanceMsg ? h('div.bt-msg', this.stanceMsg) : why ? h('div.bt-note2', why) : '',
            msg,
          ],
        };
      }
      case 'cut': {
        const de = b.pluralMon && b.word.pl ? `die ${b.word.pl}` : fullForm(b.word);
        return {
          task: b.cutPend ? '写对了：一下打死，明天再写对就斩杀' : '你已经会写它了：一下斩杀',
          body: [this.wordLine(de, b.word, 44, speaker(() => this.ctrl.speak(de))), h('div.bt-zh', b.word.zh), h('div.bt-opts', opt('Enter', b.cutPend ? '打死它' : '斩杀', '', () => this.cut(), true)), msg],
        };
      }
      case 'direct':
        return {
          task: b.presumed ? '入学测试跳过了它：写一次看看' : b.challengeDirect ? '挑战怪：认识它吗？' : '认识它吗？',
          body: [
            this.line([{ k: 'text', s: meaning }], size(meaning)),
            h('div.bt-opts', opt('K', '认识，直接写', b.challengeDirect ? '写对一下打死，写错不罚' : '写对就斩杀，写错不罚', () => this.directName()), opt('A', '不认识，先学它', '', () => this.choose('attack'), true)),
          ],
        };
      case 'meet': {
        const at = this.mateDue ?? b;
        const p = meetPage(s, at);
        const zhOn = !p.hideZh || this.qZhOpen || this.zhOpen.has(at.word.id);
        const more = [p.def ?? '', p.pl ? `复数 ${p.pl}` : '', p.rule ?? ''].filter(Boolean).map((x) => h('span.bt-def', x));
        const i = p.ex?.word ? p.ex.de.indexOf(p.ex.word) : -1;
        const ex: LinePart[] = !p.ex ? [] : i < 0 ? [{ k: 'text', s: p.ex.de }] : [{ k: 'text', s: p.ex.de.slice(0, i) }, { k: 'mark', s: p.ex.word }, { k: 'text', s: p.ex.de.slice(i + p.ex.word.length) }];
        const line = ex.length ? this.line(ex.filter((x) => x.s), Math.min(26, size(p.ex!.de, 40)), { word: at.word, done: true }) : '';
        if (line) line.classList.add('sub');
        return {
          task: this.mateDue ? '新词：齐鸣前先认识它' : has(s.level, 'typing') ? '新词：先认识它，接着凭记忆写' : '新词：先认识它',
          body: [
            this.wordLine(p.de, at.word, 44, speaker(() => this.speakPage(), p.ex ? '再听一遍，词和例句（V）' : '再听一遍（V）')),
            h('div.bt-zh', zhOn ? p.zh : this.zhLink(), ...more),
            line,
            p.ex && zhOn ? h('div.bt-note2', p.ex.zh) : '',
            msg,
          ],
        };
      }
      default:
        return { task: '选一招', body: [this.line([{ k: 'text', s: meaning }], size(meaning)), msg] };
    }
  }

  // ---- 短句 / 俚语 (秘术栏) ------------------------------------------------------------------------------

  private charmKept: KeptInputs | null = null;
  private shoutMsg = '';

  private openCharm(id: string): void {
    if (this.phase === 'result' || this.reading) return;
    if (this.charmId === id) return this.closeCharm();
    if (!this.charmId) this.charmKept = this.phase === 'answer' ? keepInputs($('battle')) : null;
    this.charmId = id;
    this.away = false;
    this.shoutMsg = '';
    this.render({ values: {}, focus: null });
  }

  private closeCharm(): void {
    this.charmId = null;
    const kept = this.charmKept;
    this.charmKept = null;
    this.render(kept);
  }

  private sendCharm(): void {
    const v = this.boxes[0]?.value ?? '';
    if (this.charmId && v.trim()) this.shout(this.charmId, v);
  }

  private charmSheet(): Sheet {
    const s = this.ctrl.state;
    const c = equippedCharms(s, carriesShout(s)).find((x) => x.id === this.charmId);
    if (!c) return { task: '', body: [] };
    const el = this.box('charm');
    el.classList.add('own');
    el.dataset.min = '560';
    el.dataset.fs = '28';
    el.style.fontSize = '28px';
    return {
      task: `${c.kind === 'slang' ? '俚语' : '短句'}：打出整句就生效，每场一次`,
      body: [this.line([{ k: 'text', s: c.zh }], Math.min(40, fitLine(ems(c.zh), 0, paperSize().text, 60))), h('div.bt-zh', `${c.fx}${s.level < CHARM.bonusFrom ? ' · 占一回合' : ' · 不占回合'}`), h('div.bt-own', el)],
    };
  }

  // ---- the row of keys -----------------------------------------------------------------------------

  private key(k: string, zh: string, o: { on?: boolean; off?: boolean; tip?: string; n?: number | string; cls?: string }, act: () => void): HTMLElement {
    return h(`button.bt-key${o.on ? '.on' : ''}${o.cls ? `.${o.cls}` : ''}`, { type: 'button', tabindex: -1, disabled: !!o.off, title: o.tip, onmousedown: (e: Event) => e.preventDefault(), onclick: act }, k ? h('kbd', k) : '', h('span', zh), o.n === undefined || o.n === '' ? '' : h('i', String(o.n)));
  }

  private foot(): HTMLElement {
    const s = this.ctrl.state, b = this.b, q = this.question, r = this.report;
    const foot = h('div.bt-foot');
    if (this.reading) return foot; // no move until the sentence on the paper is settled
    const done = this.phase === 'result';
    const rule = this.rulePage();
    if (q?.fixed && !done) {
      // 改一次: this answer first, no other move.
      foot.append(h('div.bt-keys', this.key('Enter', '改好了，再交', { on: true }, () => this.send())));
    } else if (q?.extra && !done) {
      foot.append(h('div.bt-keys', this.key('Esc', q.extra === 'more' ? '不写了' : '跳过', {}, () => this.skipExtra())), h('div.bt-side', this.voiceKey() ?? ''));
    } else if (this.pageOf) {
      foot.append(h('div.bt-keys', this.key('Enter', has(s.level, 'typing') ? '记住了，写它' : '记住了，继续', { on: true }, () => this.readPage()), this.voiceKey() ?? ''));
    } else if (done && q && r && !q.item && (!r.correct || this.corrected())) {
      foot.append(h('div.bt-keys', this.key('Enter', this.ctrl.fightOver() ? '继续' : '我看懂了，继续', { on: true }, () => this.continue()), rule ? this.key('G', '看语法', {}, () => this.openRule()) : '', ...this.offerKeys(), ...this.cashKey()));
    } else if (done && (q?.extra || (this.ctrl.fightOver() && (this.offerKeys().length || this.canCash())))) {
      foot.append(h('div.bt-keys', this.key('Enter', '继续', { on: true }, () => this.continue()), ...this.offerKeys(), ...this.cashKey()), h('div.bt-side', this.voiceKey() ?? ''));
    } else {
      // The moves: a key cap and a name, what it does on hover. One move only (low levels) needs no row.
      const now = this.held?.move ?? (this.phase === 'choose' ? null : this.move === 'whisper' ? 'attack' : this.move);
      const moves = this.moves();
      const keys = h(`div.bt-keys${done ? '.done' : ''}`);
      if (moves.length > 1)
        for (const mv of moves) {
          // 2026-11-22 精简出手按钮: the finisher shows only when the resource bar is full.
          if (mv === 'sentence' && !moveReady(s, b, mv)) continue;
          if (mv === 'skill') {
            // 技能池: one key per skill in the loadout; a cooling one shows the turns left.
            combatSkills(s).forEach((id, i) => {
              const sk = POOL[id];
              const cd = b.poolCd[id] ?? 0;
              const off = !poolReady(s, b, id);
              keys.append(this.key(BattleUI.SKILL_KEYS[i], sk.zh, { on: now === 'skill' && this.skillId === id, off, n: cd || '', tip: `${sk.zh}：${sk.asks}。${sk.effect}（冷却 ${sk.cd} 回合）${off && !cd ? (writeItFirst(b, id) ? '。先写对它的名字才能用' : skillDone(b, id) ? '。这场已经写对过了' : '。这只怪用不了') : ''}` }, () => this.pickMove('skill', id)));
            });
            continue;
          }
          const info = MOVE_INFO[mv];
          if (!info) continue;
          const cd = mv === 'inscribe' ? b.cfx.inscribeCd : mv === 'chorus' ? b.chorusCd : 0;
          keys.append(this.key(info.key, info.zh, { on: now === mv, off: !moveReady(s, b, mv), n: cd || '', tip: `${info.zh}：${info.tip}` }, () => this.pickMove(mv)));
        }
      const side = h('div.bt-side', ...this.offerKeys(), ...this.cashKey());
      // 短句 / 俚语 (秘术栏): once a fight.
      if (!b.tutorial)
        for (const c of equippedCharms(s, carriesShout(s))) {
          const used = (b.fx.charm?.used ?? []).includes(c.id);
          side.append(this.key('', `${c.kind === 'slang' ? '俚语' : '短句'} ${c.zh}`, { on: this.charmId === c.id, off: done || used, cls: 'charm', tip: `${c.zh}：${c.fx}${c.kind === 'slang' ? `（只对${(c as { when?: string }).when}）` : ''}。打出整句生效，每场一次${s.level < CHARM.bonusFrom ? '，占一回合' : ''}${used ? '。这场用过了' : ''}` }, () => this.openCharm(c.id)));
        }
      const voice = this.voiceKey();
      if (voice) side.append(voice);
      if (has(s.level, 'whisper') && b.tutorial !== 'loss' && !(b.verify && !b.verifyDone))
        side.append(this.key('W', '提示', { cls: 'hint', n: itemCount(s, 'hint'), off: this.phase !== 'answer' || !canHint(s, b, this.move, q), tip: '用一张提示纸条：选择题去掉一个错的，打字题给首字母。这题不算会写' }, () => this.hint()));
      if (itemsOpen(s) && !b.tutorial)
        side.append(this.key('H', '药片', { n: itemCount(s, 'tablet'), off: done || itemCount(s, 'tablet') <= 0 || s.hp >= maxHp(s), tip: `药片：回 ${tabletHeal(s)} 生命，不占回合` }, () => this.tablet()));
      if (done && rule) side.append(this.key('G', '看语法', { cls: 'live' }, () => this.openRule()));
      foot.append(keys, side);
    }
    const rep = done && q ? this.reportable(q) : null;
    if (rep) foot.append(h('div.bt-report', reportButton(rep.sentence, rep.context, () => window.clearTimeout(this.autoTimer))));
    return foot;
  }

  /** 追写 (N) and 影读 (S), while the monster is down (or waits for its 斩杀). */
  private offerKeys(): HTMLElement[] {
    const one = (kind: 'more' | 'shadow', k: string, tip: string) => (this.canOffer(kind) ? [this.key(k, `${FX[kind].zh} +${pct(this.pays(kind))}`, { cls: 'offer', tip }, () => this.startExtra(kind))] : []);
    return [...one('more', 'N', '看中文，再写它的一整句。写对，这一场的经验和金币更多；写错不扣什么'), ...one('shadow', 'S', '听它的一句话，不看字，跟着读出来。读对，这一场的经验和金币更多；读错不扣什么')];
  }

  /** 开口 (one key, S): say the answer, say the word from memory, or read the sentence back after a right answer. */
  private voiceKey(): HTMLElement | null {
    if (!canListen()) return null;
    const s = this.ctrl.state, q = this.question;
    const make = (zh: string, tip: string, act: () => void, live = false) => this.holdBtn(`button.bt-key${live ? '.live' : ''}`, { type: 'button', tabindex: '-1', title: `${tip}。按住 S 说，松开就交` }, act, h('kbd', 'S'), h('span', listening() ? '在听' : zh));
    if (q?.extra && this.phase === 'answer') return q.extra === 'shadow' && this.spoken() ? make('按住说', '听完，跟着读出来', () => void this.sayExtra(), true) : null;
    if (this.phase === 'answer' && q && voiceOpen(s, this.b, q)) return make('说出来', '说出答案，算「认得」，不算「会写」', () => void this.voiceAnswer());
    if (this.pageOf) return !this.mateDue && this.readable() ? make('读出来', '照着读出这个词，读对了必中', () => void this.readAttack()) : null;
    if (this.shadowReady()) return make('跟读', '把整句读一遍，读得像多给经验，读不好不扣', () => void this.shadow(), true);
    if (this.phase === 'answer' && this.readable()) return make('说出它', `凭记忆说出「${this.shortMeaning(this.b)}」的德语，算一次弱击，说错不罚`, () => void this.readAttack());
    return null;
  }

  // ---- the stage -----------------------------------------------------------------------------------

  /** 战斗舞台 (美术打磨 2026-12-03): hero on the left, the monster(s) big on the right, on the region's own backdrop. */
  private stageEl: HTMLElement | null = null;
  private stagePack: Battle[] = [];
  private boons: { sig: string; el: HTMLElement; hit?: BoonId[] } | null = null;
  private stageKey = '';
  private stage(): HTMLElement {
    const s = this.ctrl.state;
    const pack = this.ctrl.pack.length > 1 ? this.ctrl.pack : [this.b];
    const last = this.ctrl.dungeon?.left === 1;
    const bright = !last && !!this.ctrl.scene?.bright;
    const calm = !!s.settings.lessMotion;
    const el = this.b.elite;
    // One that fell with this answer still stands while the answer shows: the blow, and its moment, need it. A fight you
    // lost has not felled anyone: whoever won stays as it is (until 1.0.111 it faded away as beaten).
    const down = (pb: Battle) => !!pb.outcome && pb.outcome !== 'lose' && !(this.phase === 'result' && !!this.report?.kills.includes(pb));
    // Kept across re-renders while nothing on it changes, so a hit animation is not cut off by the next render.
    const key = [bright, calm, JSON.stringify(s.look ?? ''), el ? `el${el.seg}:${shieldUp(this.b)}:${this.b.eliteCombo ?? ''}` : '', ...pack.map((pb) => `${pb.word.id}:${!!pb.letterMon}:${down(pb)}:${pb === this.b}`)].join('|');
    if (this.stageEl && key === this.stageKey) return this.stageEl;
    this.stageKey = key;
    this.stagePack = [...pack];
    const st = h(`div.b-stage${bright ? '.lit' : ''}${calm ? '.calm' : ''}${el ? '.el' : ''}`);
    this.stageEl = st;
    const back = h('img.st-back', { alt: '', draggable: 'false' }) as HTMLImageElement;
    back.src = battleBackdropURL(s.region ?? 1, bright);
    st.append(back, h('div.st-fx'));
    st.dataset.n = String(Math.min(4, pack.length));
    const hero = new HeroActor(s.look ?? DEFAULT_LOOK, document.body.classList.contains('bright'), calm);
    st.append(h('div.st-me', hero.el));
    const foes = h('div.st-foes');
    pack.forEach((pb, i) => {
      const dead = down(pb);
      const cv = monsterIcon(monsterArt(pb, last), 4, dead, 'st-fig', bright);
      const f = h(`div.st-foe${pb === this.b && pack.length > 1 ? '.sel' : ''}${dead ? '.dead' : ''}`, cv);
      f.dataset.i = String(i);
      if (pack.length > 1 && !dead) f.onclick = () => this.target(i);
      if (pb.elite) this.eliteShell(f, pb);
      foes.append(f);
    });
    st.append(foes);
    return st;
  }

  /** Over each head: the name, one tag, the HP bar (refreshed every render; the bar itself stays, so it can shrink). */
  private syncStage(st: HTMLElement): void {
    const s = this.ctrl.state, b = this.b;
    const mine: string[] = [];
    if (b.fx.burn > 0) mine.push(`灼烧 ${b.fx.burn}`);
    if (b.fx.poison > 0) mine.push(`中毒 ×${b.fx.poison}`);
    if (b.fx.shield) mine.push('护盾');
    if (resMax(s) && b.cfx.critReady) mine.push('必暴击');
    const tier = comboTier(s.combo);
    const res = resMax(s) ? ` · ${resName(s)} ${b.cfx.res}/${resMax(s)}` : '';
    this.plate(st.querySelector('.st-me'), 'me', s.hp, maxHp(s), this.boonRow(), mine.length ? [mine.join(' · ')] : [], `${s.name} · Lv ${s.level}${res}${tier ? ` · ${tier}` : ''}`);
    st.querySelectorAll<HTMLElement>('.st-foe').forEach((f, i) => this.foePlate(f, this.stagePack[i]));
    // 连击: the number is right at every render; hitFx makes it pop.
    let c = st.querySelector<HTMLElement>(':scope > .st-combo');
    if (s.combo < 2) c?.remove();
    else {
      if (!c) st.append((c = h('div.st-combo')));
      c.replaceChildren(h('b', String(s.combo)), ' 连击');
    }
  }

  /** 这一趟的强化 (1.0.119) over the hero's HP bar: the one that just went off jumps once. */
  private boonRow(): HTMLElement[] {
    const held = this.b.trip ? heldBoons(this.ctrl.state) : [];
    const layers = this.stackChip();
    if (!held.length) return layers;
    // The same element while nothing changed, or every render would start the jump again.
    const sig = JSON.stringify(held);
    if (sig !== this.boons?.sig) this.boons = { sig, el: boonChips(held), hit: this.boons?.hit };
    const row = this.boons;
    if (this.b.boonHit !== row.hit) {
      row.hit = this.b.boonHit;
      for (const x of row.el.children) {
        x.classList.remove('hit');
        void (x as HTMLElement).offsetWidth;
        x.classList.toggle('hit', !!row.hit?.includes((x as HTMLElement).dataset.boon as BoonId));
      }
    }
    return [row.el, ...layers];
  }

  /** 叠写 beside them: how many layers, and what the next miss costs. A new layer makes it jump. */
  private layers: { n: number; miss: number; el: HTMLElement } | null = null;
  private stackChip(): HTMLElement[] {
    const s = this.ctrl.state, n = this.b.trip ? stackOf(s) : 0;
    if (!n) {
      this.layers = null;
      return [];
    }
    const miss = missShare(s), was = this.layers;
    if (was?.n !== n || was.miss !== miss) {
      const { xp, gold } = stackWorth(s);
      const el = stackChip(n, miss, `现在收，得 ${xp} 经验、${gold} 金币`);
      el.classList.toggle('hit', !!was && n > was.n);
      this.layers = { n, miss, el };
    }
    return [this.layers!.el];
  }

  /** 叠写 (X): the layers become XP and gold. Only on the page of an answer: with a question open you could cash in each time
   *  you are not sure of it. */
  private canCash(): boolean {
    return this.phase === 'result' && !!this.report && this.b.trip === true && this.b.outcome !== 'lose' && stackOf(this.ctrl.state) > 0;
  }
  private cashStack(): void {
    if (!this.canCash()) return;
    this.report!.stack = this.ctrl.cashStack();
    // A page that goes on by itself stays long enough to read it.
    if (this.report!.correct && !this.corrected()) {
      window.clearTimeout(this.autoTimer);
      this.autoTimer = window.setTimeout(() => this.continue(), 1600);
    }
    this.render();
  }
  private cashKey(): HTMLElement[] {
    if (!this.canCash()) return [];
    const s = this.ctrl.state, { xp, gold } = stackWorth(s);
    return [this.key('X', `收 ${stackOf(s)} 层`, { cls: 'offer', tip: `叠写：现在收，得 ${xp} 经验、${gold} 金币。不收就留着，下一次答错更疼` }, () => this.cashStack())];
  }

  private foePlate(f: HTMLElement, pb: Battle): void {
    const m = pb.monster, w = pb.word;
    if (f.classList.contains('dead')) return this.plate(f, 'foe', 0, m.maxHp, [h('span.nm', pb.pluralMon && w.pl ? `die ${w.pl}` : fullForm(w))], [], pb.outcome === 'fled' ? '跑掉了' : '已打散');
    const target = pb === this.b;
    const letter = pb.letterMon && pb.notice ? noticeById(pb.notice.id) : undefined;
    const hide = this.phase === 'answer' && asksMeaning(this.question);
    // 德语释义 (1.0.12): the garble rule comes first; then the definition under (zhDe) or instead of (de) the Chinese.
    const dv = hide || w.erode || letter ? null : this.defView(pb);
    const defOnly = !!dv && dv.tier === 'de' && !dv.open;
    const single = this.stagePack.length === 1;
    const name = letter
      ? h('span.nm', letter.title)
      : defOnly
        ? h('span.nm.def', { title: `${dv!.def}\n点一下看中文`, onclick: (e: Event) => { e.stopPropagation(); this.zhOpen.add(w.id); this.render(); } }, single ? dv!.def : clipDef(dv!.def, 26))
        : h(`span.nm${(hide || w.erode) && !pb.phrase ? '.garble' : ''}`, nameGlyph(pb, hide));
    const tags = this.tagsOf(pb);
    const st: string[] = [];
    if (m.burn > 0) st.push(`灼烧 ${m.burn}`);
    if (m.poison > 0) st.push(`中毒 ×${m.poison}`);
    if (m.chilled) st.push('冰冻');
    const sub: Array<HTMLElement | string> = [];
    if (dv && !defOnly && single) sub.push(h('div.df', dv.def));
    if (st.length) sub.push(st.join(' · '));
    // 即时战: its cast bar; answer right while an attack casts and it misses, during a charge and it breaks.
    const charging = pb.intent.kind === 'charge';
    const cast = this.rtOn && target
      ? h('div.st-hp.cast', { title: charging ? '读条结束前答对就打断' : '读条结束前答对就躲开这一下' }, h(`i#rt-cast${charging ? '.charge' : ''}`, { style: `width:${Math.round((100 * this.castLeft()) / (this.castLen || 1))}%` }), h('b#rt-cast-label', `${(this.castLeft() / 1000).toFixed(1)} 秒`))
      : '';
    // 战斗面板减负 (游戏性评估 2026-12-09): kind, level, stage and armor are results, not choices — on hover.
    const armor = m.broken > 0 ? `破甲还剩 ${m.broken} 下` : `护甲 ${Math.round(effArmor(this.ctrl.state, pb, 0) * 100)}%`;
    const kind = letter ? `${KIND_ZH[letter.kind]} · Lv ${m.lvl}` : `${FAMILIES[w.family].zh} · Lv ${m.lvl} · ${pb.presumed && pb.stage === 0 ? '测试跳过' : `归名 ${pb.stage}/3`}`;
    const title = [kind, armor, ...tags.map((t) => (t.tip ? `${t.zh}：${t.tip}` : t.zh)), single ? '' : '点它选为目标（Tab 换下一只）'].filter(Boolean).join('\n');
    this.plate(f, 'foe', m.hp, m.maxHp, [name, tags[0] ? h(`span.tg${tags[0].hot ? '.hot' : ''}`, tags[0].zh) : ''], sub, title, cast);
  }

  private plate(host: HTMLElement | null, cls: 'me' | 'foe', hp: number, max: number, name: Array<HTMLElement | string>, sub: Array<HTMLElement | string>, title: string, cast: HTMLElement | string = ''): void {
    if (!host) return;
    let p = host.querySelector<HTMLElement>(':scope > .st-plate');
    if (!p) host.append((p = h('div.st-plate', h('div.st-name'), h(`div.st-hp.${cls}`, h('i'), h('b')), h('div.st-rt'), h('div.st-sub'))));
    p.title = title;
    const nm = p.querySelector('.st-name')!;
    if (name.length !== 1 || nm.firstChild !== name[0]) nm.replaceChildren(...name.filter(Boolean));
    p.querySelector('.st-rt')!.replaceChildren(...(cast ? [cast] : []));
    p.querySelector('.st-sub')!.replaceChildren(...sub.filter(Boolean));
    p.querySelector<HTMLElement>('.st-hp > i')!.style.width = `${Math.max(0, Math.min(100, (100 * hp) / Math.max(1, max)))}%`;
    p.querySelector('.st-hp > b')!.textContent = `${hp}/${max}`;
  }

  /** Everything special about this monster, the most pressing first: the plate shows the first, the rest is on hover. */
  private tagsOf(pb: Battle): Array<{ zh: string; tip?: string; hot?: boolean }> {
    const s = this.ctrl.state;
    const out: Array<{ zh: string; tip?: string; hot?: boolean }> = [];
    const el = pb.elite;
    if (pb.intent.kind === 'charge' && !pb.outcome) out.push({ zh: '蓄力 · 答对打断', hot: true });
    if (pb.cutReady && !pb.outcome) out.push({ zh: pb.cutPend ? '一下打死' : '可斩杀', hot: true });
    if (shieldUp(pb)) out.push({ zh: '护盾 · 冠词对了才破', tip: ELITE_RULES.shield.tip, hot: true });
    if (el) out.push({ zh: `◈ ${el.rule ? `${ELITE_RULES[el.rule].zh} ` : '精英 '}${el.seg + 1}/${el.words.length}${pb.eliteCombo === 'due' ? ' · 三词合击' : ''}`, tip: el.rule ? ELITE_RULES[el.rule].tip : undefined });
    if (pb.noted && fxIn(s, pb, 'note')) out.push({ zh: '字条', tip: `字条说的就是它：打倒它，收获 +${pct(this.pays('note'))}` });
    if (pb.kin && fxIn(s, pb, 'kin')) out.push({ zh: '词族', tip: `和 ${fullForm(WORD_BY_ID[pb.kin])} 同根：打倒它，收获 +${pct(this.pays('kin'))}` });
    if (el && pb.trip && fxIn(s, pb, 'taunt')) out.push({ zh: '招惹', tip: `你的武器惹恼了它：打人疼 ${pct(TAUNT.hurt - 1)}，打完从 ${TAUNT.cards} 张强化里挑` });
    if (pb.verify && !pb.verifyDone) out.push(pb.verify === 'recheck' ? { zh: s.words[pb.word.id]?.midCheck === 0 ? '抽查 · 斩杀满 7 天' : '抽查 · 写对永久斩杀' } : { zh: '待验证 · 写对就斩杀' });
    if (pb.curse) out.push(pb.curse === 'forget' ? { zh: '诅咒 · 遗忘', tip: '没有提示和中文，答对一道难题就破' } : { zh: '诅咒 · 沉默', tip: '不能读出来和跟读，答对一道难题就破' });
    if (pb.isEcho) out.push({ zh: '带着你的回响', tip: '打败它，拿回上次掉的金币和经验' });
    if (pb.phrase) out.push({ zh: `残句 ${pb.phraseStep ?? 0}/3` });
    if (pb.saying && !pb.sayingDone) out.push({ zh: '接句怪' });
    if (pb.rusty) out.push({ zh: '锈名', tip: '过期很久的词' });
    if (pb.letterMon) out.push({ zh: '只考这段短文' });
    if (pb.b2Mon) out.push({ zh: `${B2_MON[pb.b2Mon].zh} · ${B2_MON[pb.b2Mon].tag}`, tip: (pb.rwKind ? rwMonLine(pb.rwKind) : B2_MON[pb.b2Mon].log).replace(/^[^：]+：/, '') });
    if (pb.stage === 2 && pb.kind === 'due' && !pb.verify) out.push({ zh: '可归名', tip: '最后一下写出全名，名字就叫回来了' });
    if (pb.presumed) out.push({ zh: '测试跳过', tip: '入学测试跳过的词，写对一次就斩杀' });
    if (pb.pluralMon) out.push({ zh: '一律 die', tip: isRetired(s.words[pb.word.id]) ? '单数已斩杀，这只考复数' : '复数的冠词都是 die' });
    if (!pb.letterMon && !pb.phrase && !pb.rusty && !pb.presumed && !el) out.push(pb.kind === 'due' ? { zh: '该复习了' } : pb.kind === 'new' ? { zh: '新' } : { zh: '没到期', tip: '还没到复习时间，打它不算复习' });
    return out;
  }

  /** The figure a moment shows (归名 / 升级): a fresh drawing of it, and where it stands on the stage now. */
  figure(who: Battle | 'me'): MomentFigure {
    const st = $('battle').hidden ? null : this.stageEl;
    const host = who === 'me' ? st?.querySelector('.st-me') : st?.querySelectorAll('.st-foe')[this.stagePack.indexOf(who)];
    const r = host?.querySelector('.st-fig')?.getBoundingClientRect();
    const last = this.ctrl.dungeon?.left === 1;
    const canvas = who === 'me' ? heroIcon(this.ctrl.state.look ?? DEFAULT_LOOK, 8) : monsterIcon(monsterArt(who, last), 8, false, '', !last && !!this.ctrl.scene?.bright);
    return { canvas, from: r?.width ? r : undefined };
  }

  /** 精英外观 (1.0.76): the elite's shell — one word core per part circling the figure (the parts already won are
   *  gone); a new part's figure lights up out of white instead of a hard cut. */
  private eliteSeg = '';
  private eliteShieldAt = '';
  private eliteShell(f: HTMLElement, pb: Battle): void {
    const el = pb.elite!;
    const n = el.words.length;
    const cores = h('div.el-cores');
    cores.style.setProperty('--n', String(n));
    for (let i = 0; i < n; i++) {
      const c = h(`i.el-core${i < el.seg ? '.gone' : ''}${i === el.seg ? '.cur' : ''}`);
      c.style.setProperty('--i', String(i));
      cores.append(c);
    }
    // 精英 2.0 画面: the three-word combo pulls the cores together in the middle of the figure.
    if (pb.eliteCombo === 'due') cores.classList.add('combo');
    f.append(cores);
    // 护盾: a hex shield over the figure while it is up; when it breaks it shatters once.
    const calm = !!this.ctrl.state.settings.lessMotion;
    const shieldKey = `${el.scene}:${el.seg}`;
    if (shieldUp(pb)) {
      f.append(h('div.el-shield'));
      this.eliteShieldAt = shieldKey;
    } else if (this.eliteShieldAt === shieldKey && pb.shieldDown) {
      this.eliteShieldAt = '';
      if (!calm) {
        const br = h('div.el-shield.break');
        f.append(br);
        window.setTimeout(() => br.remove(), 600);
      }
    }
    const seg = `${el.scene}:${el.words.join(',')}:${el.seg}`;
    if (seg !== this.eliteSeg) {
      this.eliteSeg = seg;
      if (el.seg > 0 && !pb.outcome && !this.ctrl.state.settings.lessMotion) {
        f.classList.add('el-in');
        window.setTimeout(() => f.classList.remove('el-in'), 700);
      }
    }
  }

  /** A number (and a word) that jumps off a figure. */
  private num(host: HTMLElement | null | undefined, text: string, cls: string, note = ''): void {
    if (!host) return;
    const n = h(`span.st-num${cls}`, note ? h('small', note) : '', text);
    host.append(n);
    window.setTimeout(() => n.remove(), 1100);
  }

  /** 稳住, 「定」 or a set took the blow, or 强化「护身」 did (it is used up, so it is not the turn that earned it). */
  private blocked(r: TurnReport, b: Battle): boolean {
    return !!r.guarded || (!!b.boonHit?.includes('guard') && !heldBoons(this.ctrl.state).some((x) => x.id === 'guard' && x.on));
  }

  /** 打击感: the hero strikes or casts, the monster flashes and shakes with the damage number; its hit back throws the
   *  hero back. The stage says how the answer went (hit, weak point, resisted, missed), so the paper needs no red or
   *  green words. */
  private hitFx(r: TurnReport | null, target: Battle, intent?: Battle['intent'], hpBefore?: number): void {
    const st = $('battle').querySelector<HTMLElement>('.b-stage');
    if (!r || !st) return;
    const foe = st.querySelectorAll<HTMLElement>('.st-foe')[Math.max(0, this.stagePack.indexOf(target))] ?? null;
    const me = st.querySelector<HTMLElement>('.st-me');
    const s = this.ctrl.state;
    const calm = !!s.settings.lessMotion;
    const kick = (el: HTMLElement | null | undefined, cls: string) => {
      if (!el || calm) return;
      fxKick(el, cls);
    };
    const q = this.question;
    const dark = !st.classList.contains('lit');
    // 美术和动画 2.0: each move has its own look (battleFx.ts). 「减少动效」: numbers only, as before.
    const kind: FxKind = q?.item ? 'item' : this.move === 'inscribe' ? 'inscribe' : q?.type === 'storm' ? 'storm' : q?.type === 'steady' ? 'steady'
      : q?.type === 'saying' || q?.skillId === 'slang' ? 'shout' : q?.pool === 'split' || q?.pool === 'colloc' || q?.pool === 'seal' || q?.pool === 'dictate' ? q.pool : 'attack';
    const color = elementColor(r.element);
    const travel = calm || q?.tick || (!r.correct && kind === 'attack') ? 0 : castFx(st, me, foe, kind, r.correct, color, target.word.de ?? '');
    if (!q?.tick) heroPlay(me, kind === 'attack' ? 'strike' : 'cast');
    if (r.correct && r.playerDamage > 0) {
      const note = r.crit ? (r.newSpell ? '初识暴击' : '暴击') : r.phase === 'right' ? '弱点' : r.phase === 'wrong' ? '抵抗' : '';
      window.setTimeout(() => {
        kick(foe, r.crit ? 'hit-crit' : 'hit');
        this.num(foe, String(r.playerDamage), r.crit ? '.crit' : r.phase === 'wrong' ? '.weak' : '', note);
        if (r.crit && !calm) { critFx(st, foe, color); kick(st, 'quake'); }
      }, travel);
    } else if (!r.correct && !q?.item) {
      this.num(foe, '落空', '.miss');
      if (!calm) window.setTimeout(() => dodgeFx(foe), kind === 'attack' && !q?.tick ? 110 : 0);
    }
    // 即时战: answered inside its cast, so the blow went past you.
    if (this.rtOn && r.parried) {
      this.num(me, '躲开', '.miss');
      window.setTimeout(() => heroPlay(me, 'dodge'), moveMs('strike'));
    }
    if (this.blocked(r, target)) window.setTimeout(() => this.num(me, '挡住', '.miss'), r.correct ? 520 : 200);
    for (const k of r.kills) {
      const body = st.querySelectorAll<HTMLElement>('.st-foe')[this.stagePack.indexOf(k)];
      if (!body) continue;
      window.setTimeout(() => {
        noteFoePoint(body.querySelector('.st-fig') ?? body); // UI 2.0: XP and gold fly from here to the HUD
        // 归名独占画面 (1.0.108): a name that comes back is not shattered; it stands, lit up, until its moment.
        if (r.named?.includes(k)) {
          if (!calm) body.classList.add('naming');
          return;
        }
        body.classList.add('dying');
        if (!calm) shatterFx(st, body, !!k.cutReady);
        // 精英外观 (1.0.76): the part's word core breaks; the last part adds orange shards and a column of light.
        const el = k.elite;
        if (el && k.outcome === 'win' && !calm) {
          eliteCoreBreak(st, body.querySelector<HTMLElement>('.el-core.cur') ?? null);
          if (el.seg >= el.words.length - 1) eliteFinaleFx(st, body);
        }
      }, travel + 260);
    }
    if (r.kills.length && s.hp > 0 && this.ctrl.fightOver()) window.setTimeout(() => heroPlay(me, 'cheer'), travel + 520);
    if (r.monsterDamage > 0) {
      const style = foeAttackOf(intent, target.word.id);
      window.setTimeout(() => {
        const land = calm ? 0 : foeAttackFx(st, me, foe, style, dark);
        window.setTimeout(() => {
          kick(me, 'hurt');
          heroPlay(me, s.hp > 0 ? 'hurt' : 'down');
          kick(st, 'flash');
          this.num(me, `−${r.monsterDamage}`, '.hurt');
          const hpBar = $('battle').querySelector<HTMLElement>('.st-me .st-hp');
          if (!calm && hpBefore !== undefined) { const mx = maxHp(s); hpGhost(hpBar, (hpBefore / mx) * 100, (s.hp / mx) * 100); }
        }, land);
      }, (r.correct ? 520 : 200) + travel);
    }
    if (!calm) comboFx(st, s.combo);
  }

  // ---- what is said --------------------------------------------------------------------------------

  /** 审查 C1/C2: while answering, never read out a line that contains the answer (a participle, an article …). */
  private speakLine(): void {
    const line = this.b.intent.line;
    if (this.b.letterMon) return; // 告示怪 / 信件怪 say nothing
    if (this.phase === 'answer' && this.tells(this.question)) return;
    if (this.b.direct || (this.phase === 'choose' && this.offerDirect())) return; // 1.0.12 (#47): it only mumbles
    this.ctrl.speak(line);
  }

  private toggleZh(): void {
    this.zhShown = !this.zhShown;
    this.render();
  }
}

/** The window cut in two: a paper of fixed height at the bottom, the stage above it. `text` = the width a line may take,
 *  `body` = the height between the paper's head line and its row of keys. */
function paperSize(): { w: number; st: number; paper: number; text: number; body: number } {
  const w = window.innerWidth, hgt = window.innerHeight;
  const paper = Math.round(Math.min(340, Math.max(276, hgt * 0.38)));
  return { w, st: hgt - paper, paper, text: Math.min(1360, w - 120), body: paper - 4 - PAPER_HEAD - PAPER_FOOT };
}

/** What goes on the paper: a small task line, small marks beside it, and the body under it. */
interface Sheet {
  task: string;
  chips?: HTMLElement[];
  body: Array<HTMLElement | string>;
}

/** Something of the player's own stands in this box. */
const pct = (v: number): string => `${Math.round(v * 100)}%`;
const written = (x: Box): boolean => x.value.trim() !== (x.dataset.start ?? '');
/** What the player wrote in it; '' while only the given opening stands there. That opening typed once more counts once. */
const textOf = (x: Box): string => {
  if (!written(x)) return '';
  const start = x.dataset.start ?? '';
  return start && x.value.trim().toLowerCase().startsWith(`${start} ${start} `.toLowerCase()) ? x.value.trim().slice(start.length + 1) : x.value;
};

const tokensOf = (s: string | undefined): number => (s ?? '').trim().split(/\s+/).filter(Boolean).length;
const sayOf = (s: string) => normalize(s).replace(/\s+/g, ' ').trim();

/** 名牌 (Lucas 2026-11-25, replaces 「作答时乱码、平时半名」): the meaning in Chinese in battle (the fight means you
 *  have met it); glitch only for 蚀变 words and, while a question that asks the meaning is answered, hidden. No
 *  article, no letters; 半名 shows in the stage label, not in the plate. */
function nameGlyph(b: Battle, hide = false): string {
  if (b.phrase) return `${b.phrase.a} …`;
  if (b.word.erode || hide) return garbled(b.word.id);
  return plateZh(b.word) + (b.pluralMon ? ' · 复数' : '');
}

/** 1.0.11 试玩 13: what was typed in each answer box (by data-k) and which box had the focus, with its caret. */
export interface KeptInputs {
  values: Record<string, string>;
  focus: { k: string; start: number | null; end: number | null } | null;
}

type BoxRoot = Pick<ParentNode, 'querySelectorAll'>;

export function keepInputs(root: BoxRoot | null, active: Element | null = typeof document === 'undefined' ? null : document.activeElement): KeptInputs {
  const out: KeptInputs = { values: {}, focus: null };
  if (!root) return out;
  for (const box of Array.from(root.querySelectorAll<Box>('[data-k]'))) {
    const k = box.dataset.k!;
    out.values[k] = box.value;
    if (box === active) out.focus = { k, start: box.selectionStart, end: box.selectionEnd };
  }
  return out;
}

/** Puts kept values back into the new boxes; returns how to give the focus back (null when no box had it). */
export function restoreInputs(root: BoxRoot, kept: KeptInputs): (() => void) | null {
  let focusBox: Box | null = null;
  for (const box of Array.from(root.querySelectorAll<Box>('[data-k]'))) {
    const k = box.dataset.k!;
    if (kept.values[k] !== undefined && !box.disabled) box.value = kept.values[k];
    if (kept.focus?.k === k) focusBox = box;
  }
  const f = kept.focus;
  if (!focusBox || !f) return null;
  const box = focusBox;
  return () => {
    box.focus();
    if (f.start !== null) {
      try {
        box.setSelectionRange(f.start, f.end ?? f.start);
      } catch {
        /* not a text box */
      }
    }
  };
}

/** 1.0.11 试玩 15: a question with a text to read (告示 / 信件 / 文章) or a passage to listen to. */
/** 1.0.12 试玩 51: how long a clean hit's result stays when it gives the whole sentence back (ms). */
export function resultReadMs(full: string): number {
  return Math.min(4000, Math.max(1800, 1000 + 45 * full.length));
}

export function longRead(q: Question | null | undefined): boolean {
  if (!q?.gram) return false;
  return !!q.gram.passage || ((q.gram.sys === 'listen' || q.gram.sys === 'blind') && !!q.listen);
}

/** The question on screen asks the meaning (pick the Chinese, listen and pick, 回音听辨, Chinese options). */
function asksMeaning(q: Question | null | undefined): boolean {
  if (!q) return false;
  return q.type === 'pickZh' || (!!q.echo && !q.echo.say) || !!q.options?.some((o) => /[\u4e00-\u9fff]/.test(o));
}

/** 答错跳转 after a turn: the question's own entry, else (a stance that missed) 完成时 or the gender page. */
function entryAfterTurn(q: Question, b: Pick<Battle, 'word' | 'perfekt'>, phase: TurnReport['phase']): string | null {
  const own = bookEntryOfQuestion(q, b.word);
  if (own) return own;
  if (phase !== 'wrong') return null;
  if (b.perfekt) return 'perfekt';
  return b.word?.art ? entryForGenderRule(genderHint(b.word)?.rule?.id) : null;
}
