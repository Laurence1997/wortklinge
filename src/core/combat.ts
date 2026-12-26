// Turn-based combat as a reading game: the monster says its next move in German,
// you pick a counter, then answer a question. You act first.

import { askedRight, askKey, auxShown, bareForm, flat, floorOf, formInLine, formOf, hasPlural, justGave, lastAsk, layerOf, lineBack, lineDone, lineOf, mayAsk, newAsk, onPage, ownDone, shownBy, stormWrote, typedOf, written, type Asked } from './askOrder';
import { isPreviewed } from './preview';
import { genderHint } from './genderRules';
import { CONFIG, DAY, HOUR, monsterHpAt, playerBaseHp } from './config';
import { runMult } from './run';
import { boonBlocks, boonHurt, boonsOnAnswer, type BoonId } from './boons';
import { fxEarn, fxIn, gearOnAnswer, stackHurt, stackMult } from './gearfx';
import { gradeTyped, levenshtein, normalize, spellingNotes, type Verdict } from './grading';
import { ELEMENT_ZH, generateIntent, INTENT_ZH } from './intents';
import { between, makeRng, pick, shuffle, type Rng } from './rng';
import { noteKeep } from './keep';
import { contextFail, contextPass, finalReview, reviewedByUse, reviewedByWriting, reviewMon, failVerify, retire, setGuiming, isRetired, kindOf, stageOf, overdueSteps, verifyOf, type Kind, type Stage } from './srs';
import { typoOk } from './cut';
import { isPlaced, placedCheck, placedConfirm, regionFor } from './placement';
import { blindLine, blindTask, LISTEN, passageFor, passageTask, rollListen } from './listening';
import { fillGems, gemSum } from './gems';
import { dictMain, PHONES_PER_TIER } from './loot';
import { setOn } from './forge';
import { SET } from './sets';
import { itemTier } from './state';
import { addGearKill, gear, gearRegion, shardRegion, affinityOf, affixTotal, attack, engraved, critChance, gearPen, maxHp, now, throughCoat, throughGlasses, wearsLegend, type GameState } from './state';
import type { Article, Element, FxId, Intent, Item, LineOn, Move, Word, WordProgress } from './types';
import { gradeCombo, gradeCompose } from './aiPractice';
import { ELITE_SHIELD_MULT, type EliteRule } from './eliteRules';
import { clozeModeAt, noteCloze } from './adaptive';
import { gradeOrder, gradeSlot, ownOrder, linkTask, orderTask, SLOT_RECENT, slotNouns, slotTask, WRITE_CHANCE, type SlotTask } from './writing';
import type { LinkRow } from '../data/links';
import { has } from './unlocks';
import { B2_CFG, B2_MON, b2Task, rollB2Mon, type B2Mon } from './b2mons';
import { ownRewrites } from './gram/ownRewrite';
import { noteRewrite, pickRwKind, rwMonLine, type RwKind } from './gram/rewrite';
import { echoOptions, echoTask, notePron, PRON_MON, pronMonOk, type EchoTask } from './pron';
import { count } from './items';
import { fullForm, genderOf, hasArticleQuestion, objForms, WORD_BY_ID, WORDS, zhWithPos } from '../data/words';
import { LEX_REL } from '../data/lexicon';
import { defDe, defHintLine, defHintsFor, defTier, hidesZh, plateMeaning, plateZh, slotMeaning, synonymsOf } from './dedef';
export { plateZh };
import { canTarget, collocOf, gradeSplit, combatSkills, MULT, POOL, splitOf, type PoolId, type SplitTask } from './skillPool';
import { SAYING_CFG, SAYINGS } from '../data/sayings';
import { expectedSentence, nextPattern, PATTERNS, sentenceTags, type Pattern } from './sentence';
import { pastOf } from '../data/past';
import { PERFEKT, perfektFull, perfektParts } from '../data/perfekt';
import { ARTICLE_RE, EXAMPLES, caseOf, clozeWhy, maskZh, pluralSlot, pronounClozes, slotArticle, slotCase, type Case, type Stance, clozeOptions, exampleSplits, gradeCloze, gradeWholeSentence, hasExamples, makeCloze, parse, showsWord, voiceLine, wholeSentence, type ClozeMode } from './cloze';
import { CONJ, PERSONS, PERSON_LABEL, askable, subjectOf, type Person } from '../data/verbs';
import { QTYPES, type QKey } from '../data/questionTypes';
import { critRunNeeded, litStars, rank, resMax, STAR_BONUS, wrongHitShare } from './classes';
import { gradeStorm, stormForms, type StormForm } from './storm';
import { articlesOf, bothArticles, bothPlurals, gendersOf } from './bothRight';
import { otherWording, slotAlts, slotIn, type SlotAlt } from './slotAlt';
import { gradeGram, gramKey, type GramTask } from './gram/task';
import { gramOwn, GRAM_CFG, GRAM_LV, pickGramAsk } from './gram/hook';
import { noteGram } from './gram/pickGram';
import { entryForKind, entryForSys, noteBook } from './gram/bookStat';
import { boardDue, markBoard, type ShownBoard } from './gram/boards';
import { notePrep, prepBlankTask } from './gram/prepBlank';
import { dungeonTask } from './gram/dungeons';
import { hasMirror, mirrorTask, MIRROR } from './gram/mirror';
import { partnerOf } from './gram/partner';
import { findUse } from './journal';
import { praetForms } from './gram/praet';
import { weilOf } from './gram/weil';
import { formSlip, typedSlip, type Slip } from './formSlip';
import { nounHint, sepTwoBlank } from './reviewCloze';
import { articleOfWord, ARTICLE_B2_CFG, contextLine, regionArticleFor } from './gram/articleB2';
import { c1ArticleOpen, c1Hard } from './c1';
import { gradePat, isPattern, patCount, patLine, patOptions, optionText, type PatLine } from './satzmuster';
import { asWhole, countKind, nextKinds, pickWhole, WHOLE, wholeFor, type Whole, type WholeCtx, type WholeKind } from './whole';
import { isWritten, readAnswer, readNotes, settled, type ReadResult } from './written';
import { articleFor, KIND_ZH, noticeById, noticeFor, noticeTask, NOTICE_CFG } from './gram/notice';

/** A grammar task as a battle question (choice when it has options, typed otherwise). */
export function gramQuestion(t: GramTask, board: ShownBoard | null = null): Question {
  return { type: 'grammar', prompt: t.prompt, focus: t.focus, options: t.options, answer: t.answer, gram: t, ...(board ? { board } : {}) };
}
import { CHALLENGE_CFG } from './challenge';
import { addReviewLuck } from './chest';

/** callout = 点名 in packs (shout the target's article); conj = write a verb form (Lv12+); plural = write the plural (Lv11+). */
/** storm = 书写者「墨水风暴」(write 2–3 forms of the target's word); steady = 守护者「稳住」(an easy question on the target's word). */
export type QuestionType = 'article' | 'pickDe' | 'pickZh' | 'typed' | 'sentence' | 'skill' | 'callout' | 'conj' | 'plural' | 'storm' | 'steady' | 'saying' | 'cloze' | 'grammar';

export interface Question {
  type: QuestionType;
  /** What the player sees as the task, in Chinese. */
  prompt: string;
  /** Big text: the German word or the Chinese meaning, depending on the type. */
  focus: string;
  options?: string[];
  answer?: string;
  /** Typed questions on nouns need the article. */
  withArticle?: boolean;
  skillId?: string;
  /** 技能池: which pool skill asked this (split / colloc / seal / dictate; storm and steady have their own types). */
  pool?: PoolId;
  split?: SplitTask;
  /** 听写: the sentence the monster shouts (read aloud, no Chinese shown). */
  listen?: string;
  /** Milliseconds from the question showing to the answer (set by the battle screen; 速记 / 快答 / 一气呵成). */
  ms?: number;
  /** Answered by reading aloud (读音攻击). */
  spoken?: boolean;
  /** 读音攻击 on the page of a never-met word: a hit, not a question (it never kills and is not in the fight's order). */
  aloud?: boolean;
  /** 开口作答: the answer was said, not typed — counts as 认得, never as 会写 or the 归名 blow. */
  voiced?: boolean;
  /** 静听: extra time on this question's quick line. */
  earMs?: number;
  /** 格位连锁: the same noun in another case, asked right after; right → one more hit ×1.5, the monster doesn't act. */
  chain?: boolean;
  /** 即时战: a cast bar ran out (no answer; the monsters act in full). */
  tick?: boolean;
  /** Other right answers: a verb's second form, a noun's second article or plural (两种都对, 1.0.111). */
  alts?: string[];
  /** storm questions: the long word to write. */
  word?: Word;
  /** conj questions: which person to conjugate for. */
  person?: import('../data/verbs').Person;
  /** saying questions (接句怪): what it shouts and what you finish. */
  say?: SayLine;
  /** und (0.5, Lv13+ packs): the second monster the finisher names (Ich möchte einen Tee und eine Tasse.). */
  undWord?: Word;
  /** sentence questions: which pattern (Ich brauche …, Wo ist …). */
  pattern?: Pattern;
  /** cloze questions: pick / type the dictionary form / type the form the sentence needs. */
  clozeMode?: ClozeMode;
  /** 完形填空: the sentence's Chinese (decides whether another article of the same case also counts). */
  clozeZh?: string;
  /** cloze questions: the whole sentence, read aloud after answering. */
  full?: string;
  /** 铭刻: one step harder than usual, ×2 on a hit. */
  inscribed?: boolean;
  /** 低语: the first letter (typed) shown as a hint; ×0.5 on a hit. */
  whisper?: string;
  whispered?: boolean;
  /** 德语释义 (1.0.12, src/core/dedef.ts): the German definition this question shows in place of the Chinese. */
  defDe?: string;
  /** 德语释义: first letter + letter count of the word (「b _ _ _ _」), on a write prompt that shows a definition. */
  defHint?: string;
  /** 语境复习 / 抽查 (1.0.13): word class, the form wanted and the first letter, under the blank. */
  formHint?: string;
  /** 最后一次复习看中文写词 (手机复习页教学评估 4): the last review of a word, typed from the Chinese with no sentence;
   *  a slip of a letter or a missing article is 差一点 (gradeQuestion → slip). */
  finalReview?: boolean;
  /** 德语释义: the Chinese clue the definition replaced — one tap away, and shown once the question is answered. */
  zhHidden?: string;
  /** Its German definition would say the answer of a question to come: the Chinese stays. */
  keepZh?: boolean;
  /** 句型怪 (Lucas 2026-11-27): the key words of a classic pattern; typing the whole example also counts. */
  pat?: boolean;
  /** 句型怪 whole-sentence question: the key words that must all be there, in order (审核 1.0.9 M2). */
  patKeys?: string[];
  /** 先认后写 (Lucas 2026-11-27): the writing question after a new word's teaching choice, or the opener of the next
   *  fight of a word never written yet. */
  firstWrite?: boolean;
  /** 语境复习 (2026-11-24): the word id of a due 归名 word asked in this fight; counts as an attack on the target. */
  review?: string;
  /** 句中默写 (练中学): a typed cloze on the word's own example with no letters shown; counts as 会写 for 斩杀. */
  dict?: boolean;
  /** 直接叫名: right → retired on the spot (全量筛选 rule, 30-day 回响); wrong → learn it as usual, no penalty. */
  directName?: boolean;
  /** 代词空 (ihn / sie / es): the blank wants the pronoun, not the noun. */
  pron?: boolean;
  /** 复习伙伴 (43): this cloze is on the partner word (id); right → it strikes with you. */
  partner?: string;
  /** 精英 2.0 碎名: the letters were on screen (shuffled) — 认得, never 会写 or the 归名 blow. */
  scrambled?: boolean;
  /** 精英 2.0 三词合击: the elite's word ids; a sentence with at least two of them is its last blow. */
  combo?: string[];
  /** 药片 turn (物品栏): nothing to answer. */
  item?: boolean;
  /** 齐鸣: a correct answer hits every monster in the pack. */
  chorus?: boolean;
  /** 写整句 (1.0.115): the sentence the finisher asks for, its key words and what it has to use (whole.ts). */
  whole?: Whole;
  /** 终极技能 (30): the first finisher of a fight, ×3 when it is right. */
  big?: boolean;
  /** 终极技能最终形态 (97): the two hint word ids of 提示词造句, or the connector of a 小段落. all: every hint word used. */
  prompt97?: { hints: string[]; link?: string; all?: boolean };
  /** How the written sentence reads, settled before the turn (written.ts; the AI or the player on an open one). */
  read?: ReadResult;
  /** A1 写作 (2026-11-22): 排句 / 槽位造句 (on a cloze slot) or 连句 (a finisher). */
  write?: 'order' | 'slot' | 'link' | 'compose';
  /** 槽位造句: the frame and the monster's own sentence. */
  slot?: SlotTask;
  /** 连句: the pair and its answer. */
  link?: LinkRow;
  /** 回音怪 (2026-11-23): the minimal pair asked (type pickDe; options are the two words). */
  echo?: EchoTask;
  /** Several boxes in one question, sent joined with | (墨水风暴 forms, 齐鸣 mates): one label per box. */
  boxes?: string[];
  /** 墨水风暴 (rev 234): the forms of the target's word, in order. */
  forms?: StormForm[];
  /** 齐鸣 (点名齐鸣, rev 234): the same-stance mates, by word id; each one's box asks its own word with the article. */
  mates?: string[];
  /** 语法题 (0.6.x–0.8 语法线): the task behind a 'grammar' question. */
  gram?: GramTask;
  /** 规则怪谈看板: shown above the first question of a newly opened grammar system. */
  board?: ShownBoard;
  /** 武器的大词条 (1.0.125). 追写 / 影读 (gearask.ts): asked when the monster is down, no turn of the fight. */
  extra?: 'more' | 'shadow';
  /** 只听: a gap of one of its sentences, heard with its word swallowed; the sentence is not on the paper. */
  byEar?: boolean;
  /** 改一次: this is the second try. The first was wrong and was shown where, not what; `hinted`: it had a hint already. */
  fixed?: { first: string; hinted: boolean };
  /** 隔空点名: its name was called out on the map, before the fight; this is that answer. */
  called?: boolean;
}

/** Row of the 题型奖励表 (src/data/questionTypes.ts) this question belongs to. */
export function qKey(q: Question): QKey {
  if (q.echo) return q.echo.say ? 'echoSay' : 'echoListen';
  if (q.review) return 'clozeForm'; // 语境复习 is a hard question (breaks armor)
  if (q.gram) return q.gram.tier === 0 ? 'gramPick' : q.gram.tier === 1 ? 'gramTyped' : 'gramHard';
  if (q.write) return q.write;
  if (q.type === 'cloze') return q.clozeMode === 'form' ? 'clozeForm' : q.clozeMode === 'base' ? 'clozeBase' : 'clozePick';
  if (q.type === 'saying') return q.options ? 'sayingPick' : 'sayingTyped';
  if (q.type === 'grammar') return 'gramTyped';
  return q.type;
}

/** 0.4 题型档位: 0 = choice (full armor), 1 = typed (half armor), 2 = hard (breaks armor). */
export function qTier(q: Question): 0 | 1 | 2 {
  return QTYPES[qKey(q)].tier;
}

/** Name of the resource: the class's, or 言灵 before you pick one. */
export function resName(_s: GameState): string {
  return '言灵';
}

export interface MonsterState {
  lvl: number;
  hp: number;
  maxHp: number;
  dmg: number;
  vulnerable: number;
  burn: number;
  poison: number;
  chilled: boolean;
  /** 破甲: hits left that ignore armor (a hard question sets it to 3, counting its own hit). */
  broken: number;
}

export interface PlayerFx {
  /** 语境复习: this fight's one context question was asked and answered. */
  ctxAsked?: boolean;
  burn: number;
  poison: number;
  chilled: boolean;
  shield: boolean;
  /** 「Das ist zu teuer!」: this turn's hits on you are halved. */
  cheap?: boolean;
  /** 「Stimmt so.」: monsters killed this fight drop double gold. */
  stimmt?: boolean;
  /** 「Der Zug fährt ab!」: the next right answer hits twice as hard. */
  doubleNext?: boolean;
  /** 「Ich habe den Zug verpasst.」: the next wrong answer costs no resource. */
  keepRes?: boolean;
  /** 「Nächster Halt!」: when this monster dies, the next one starts with its armor one tier down. */
  nextHalt?: boolean;
  /** 「Könnten Sie das bitte wiederholen?」 (秩序会): one later question may be swapped for another of the same kind. */
  swap?: boolean;
  /** 秘术栏: what this fight's shouts set. */
  charm?: import('./charms').CharmFx;
  /** 套装 4 件「每场第一次答错不扣血」: used. */
  setSpared?: boolean;
}

/** Class resource for one fight (shared by a whole pack, like PlayerFx). */
export interface ClassFx {
  res: number;
  /** Typed answers right in a row (书写者 passive). */
  run: number;
  critReady: boolean;
  /** Talent 冷静: the first typed miss this fight keeps your combo. */
  calmUsed: boolean;
  /** Talent 以守为攻 (old flag, unused now). */
  yishou?: boolean;
  /** 稳住: wrong answers still covered (no HP lost, combo kept). */
  guard?: number;
  /** 铭刻 cooldown in turns: carries across fights (the doc's 30 s), cleared at the bonfire. */
  inscribeCd?: number;
  /** Talent state for this fight (天赋节点表), reset when a fight starts. */
  tf?: TalentFx;
}

export interface TalentFx {
  /** 余韵: turns left of the typed bonus after a finisher. */
  glow?: number;
  /** 锋利: the next hit's crit chance bonus. */
  sharp?: number;
  /** 声盾: the next hit on you is 30% lighter. */
  voiceShield?: boolean;
  /** 坚守: a shield (HP) that soaks hits first. */
  ward?: number;
  /** 抢先: the next question hits harder (after an interrupt). */
  preempt?: boolean;
  /** 心流: turns left; quickRun counts quick right answers in a row. */
  flow?: number;
  quickRun?: number;
  /** 一气呵成: some answer this fight took 8 s or more (or was wrong). */
  slow?: boolean;
  /** 无提示: 低语 was used this fight. */
  whispered?: boolean;
  /** 静听: the next question's quick line is 2 s longer; `ear` is set for the question it applies to. */
  earNext?: boolean;
}

export type Tutorial = 'loss' | 'packCharge' | null;

export interface Battle {
  word: Word;
  kind: Kind;
  stage: Stage;
  /** Intervals overdue when the fight started: fatter monster, bigger reward. */
  overdue: number;
  isEcho: boolean;
  tutorial: Tutorial;
  monster: MonsterState;
  fx: PlayerFx;
  cfx: ClassFx;
  /** 宝箱怪 and rare monsters run away (「Ich muss los!」) and drop a big wood chest. */
  flees: boolean;
  /** Old class trial flag (classes were cancelled): always null. */
  trial: string | null;
  intent: Intent;
  /** 0.6.x: this turn asks no haben/sein stance (its question would give the verb away). */
  perfektRest?: boolean;
  /** 词性三相 (0.5): the stance the player attacks in. Sticky for this monster until changed.
   *  From Lv7 (格位姿态) it is the declined article the monster's line needs (den, einem…). */
  phase?: Stance;
  /** The right stance has landed on it once: its gender shows from then on. */
  phaseHit?: boolean;
  /** 认过的词自动选相 (1.0.26): the stance on it was filled in because the gender is proven. */
  phaseAuto?: boolean;
  /** 一场只选一次 (1.0.26, Lucas 2026-12-03): the player's own pick landed right in this fight; a later case change
   *  in the same fight fills the new form in instead of asking again. */
  phaseOwn?: boolean;
  /** 认过 (1.0.26): the player picked a stance on it this fight that turned out wrong (no proof from this fight). */
  phaseMiss?: boolean;
  /** 相亲和: the +2 resource was paid for this pick (a case change asks for a new pick and pays again). */
  affinityPaid?: boolean;
  /** 群怪 (rev 49): the stance pick and case before this turn's line, so alignPairs can keep or clear it. */
  phasePrev?: { phase?: Stance; affinityPaid?: boolean; c: Case };
  /** 「Nächster Halt!」: this monster's armor is one tier down for the whole fight. */
  armorDown?: boolean;
  /** 结构魔 (B1 红名): its questions ask subordinate-clause word order; other answers hit for half. */
  structMon?: boolean;
  /** 搭配记忆 / 乘隙: turns left with its armor one tier down. */
  armorDownT?: number;
  /** 格位连锁: a follow-up question is due now; chainAt = the turn it was last offered (once per 3 turns). */
  chainOffer?: boolean;
  chainAt?: number;
  /** 即时战: the attack casting now will miss (set by a right answer during its cast). */
  parryReady?: boolean;
  /** 即时战: your last answer during the cast that is running: right or not, its grammar, and whether 稳住 or 「定」 took the miss. */
  rtAnswer?: { ok: boolean; sys?: GramTask['sys']; covered: boolean };
  /** 现在完成时 (0.6, region 3 Lv21+): a verb monster speaking in the Perfekt; its stance is haben / sein. */
  perfekt?: boolean;
  /** 复数怪 (0.5, Lv11+): a whole crowd of this word, die Äpfel. Only the die stance is right. */
  pluralMon?: boolean;
  /** 句型怪 (1.0.9): which of its examples this fight uses, picked once so its line and its questions match. */
  patK?: number;
  /** 残句 (0.5): a sentence monster with no word nameplate. Finish the half → pick its meaning → write it whole. */
  phrase?: SayLine;
  /** 残句: how many of its three steps are done. */
  phraseStep?: number;
  /** 野外精英 · 场景精英 (2026-11-23): this fight is part `seg` (0 写 / 1 用 / 2 造句) of a scene elite carrying `words`.
   *  精英 2.0 (1.0.79): `rule` = its rule (src/core/eliteRules.ts), null/absent = a plain elite. */
  elite?: { scene: string; words: string[]; seg: number; review: boolean; rule?: EliteRule | null; /** Wrong answers in the parts before this one. */ slips?: number };
  /** 精英 2.0 护盾: broken in this part (each part starts shielded). */
  shieldDown?: boolean;
  /** 精英 2.0 三词合击: 'due' = the last part holds at 1 HP and the next blow is the combo; then 'ok' / 'miss'. */
  eliteCombo?: 'due' | 'ok' | 'miss';
  turn: number;
  turnsSinceCharge: number;
  trapUsed: boolean;
  wrongStreak: number;
  slipped: boolean;
  qIndex: number;
  /** Correct answers so far: the question ladder moves on only when you get one right. */
  step: number;
  /** Pack fights: its article was called right (点名), so its card shows the article colour. */
  named: boolean;
  /** Lv11+: about 1 in 3 due nouns ask for the plural. */
  pluralDue: boolean;
  /** Rewards already paid (packs settle each kill at once). */
  settled?: boolean;
  /** 教学战: this fight started with a full 言灵 bar to try 终结技. */
  teachFin?: boolean;
  /** 怪物诅咒 (0.6, 25 级): 遗忘 = no 低语 and no Chinese hints; 沉默 = no 读出来 / 跟读. A hard question right lifts it. */
  curse?: 'forget' | 'silence';
  /** 锈名 (27 级): the rusted look of a review monster 3+ intervals overdue (越久越肥 layers 3–4). */
  rusty?: boolean;
  /** 1.0.54: sentences shown whole this fight (answered questions' sentences, the line read whole after an answer). */
  shownLines?: string[];
  /** Sentences it said with its own word swallowed: their order has been on screen. */
  saidLines?: string[];
  /** What stands on the paper, or was heard, with a question that is not answered yet. */
  paper?: string[];
  /** It carried a curse at the start (pays ×1.3 XP and one more shard even once lifted). */
  cursed?: boolean;
  /** 跟读 paid out in this fight (once per fight). */
  shadowed?: boolean;
  hintsLeft: number;
  /** 低语 used on this word and not yet answered right without a hint. */
  hinted?: boolean;
  firstCorrectDone: boolean;
  lastKillTyped: boolean;
  skillCooldown: number;
  /** 技能池 cooldowns in turns, per skill. */
  poolCd: Partial<Record<PoolId, number>>;
  /** 齐鸣 cooldown in turns (shared by a pack). 铭刻's lives on cfx and carries across fights. */
  chorusCd: number;
  /** Orange 冠词审判: the next hit after a correct article answer deals double. */
  judgement: boolean;
  /** 传说「回声」: the next hit is ×1.5. */
  echoNext?: boolean;
  /** 接句怪: the half sentence it shouts; its first attack question asks for the rest. */
  saying?: SayLine;
  sayingDone?: boolean;
  /** 回音怪: the sound pair this fight asks once its word is written, and whether it was answered (once per fight). */
  echoPair?: EchoTask;
  echoDone?: boolean;
  /** 发音怪 (83): every attack question is its sound pair. */
  pronMon?: boolean;
  /** B2 怪种 (转述怪, 数字怪, 改写怪, 时间线怪, 三语域怪, 回顾怪): every other attack question is its own. */
  b2Mon?: B2Mon;
  /** 改写怪 (改写题, 13+): the kind this one asks (时间词放句首 … 名词式). */
  rwKind?: RwKind;
  /** 听段题 (34, once its word is written) / 盲听 (91, it opens with it): this monster asks one listening question. */
  listenMon?: import('./listening').ListenKind;
  listenDone?: boolean;
  /** Replays left on the listening question (1, +1 with 「Wie bitte?」). */
  replays?: number;
  /** 言石 刻满 this turn (grammars): the controller pays the XP. */
  gemFilled?: import('./gram/task').GramSys[];
  /** Sentence attacks used on this monster this fight (each pattern once, in tag order). */
  sxUsed?: number;
  /** 终极技能 (30 级): used this fight; how many of its two blanks were right. */
  ultUsed?: boolean;
  ultHits?: number;
  /** 墨水风暴 (rev 234): forms written right in the last chain. */
  stormHits?: number;
  /** 齐鸣 (rev 234): mates whose own word was written right this turn (word ids). */
  chorusHits?: string[];
  /** 语法秘境: every attack question is this floor's grammar on the monster's word. */
  gramDungeon?: { kind: import('./gram/dungeons').DungeonKind; floor: string };
  /** 复习怪: its opening 句中默写 was right, so the word is back at 归名. */
  backToGuiming?: boolean;
  /** 复习伙伴: its question was asked this fight. */
  partnerDone?: boolean;
  /** 告示怪 / 信件怪 (15): the notice it carries, and how many of its questions were asked. */
  notice?: {
    id: string;
    /** Questions asked for the first time so far: 0 … i−1. */
    i: number;
    /** Answered right. */
    right?: number[];
    /** Answered wrong and still open, the one just missed last. */
    wrong?: number[];
    /** The one just missed: its own word comes before it is asked again. */
    last?: number;
    miss?: boolean;
    reread?: boolean;
  };
  /** 告示怪 / 信件怪 as its own monster (Lucas 2026-12-03, 1.0.35): the fight is only the notice or letter — no word,
   *  no stance, no word skills; all its content questions right once and it falls. The carrier is a shadow (普通怪), so
   *  nothing on the word's record moves. */
  letterMon?: boolean;
  /** C1 field monster (161+, src/core/c1.ts): stands at your level, pays at least the due rate. */
  c1?: boolean;
  /** C1 article bonus (src/core/c1.ts): this kill finished an unread C1 article all right (set on the kill). */
  c1Article?: boolean;
  /** 文章群怪 (121+): the article sentence this new word stands in; its own blow picks the meaning from it. */
  artCtx?: string;
  /** 镜像怪 (35): every attack question is the reflexive pronoun on this verb. */
  mirror?: boolean;
  /** 审查修订: an extra-damage question left it at 1 HP; the next attack asks its own word. */
  finishOwn?: boolean;
  /** 先认后写 (Lucas 2026-11-27): its own word was written right in this fight (a hint is fine). */
  wrote?: boolean;
  /** Its own word was said aloud right in this fight (开口作答), or a person form of it written: nothing easier comes after
   *  that either, but it proves no spelling. */
  saidOwn?: boolean;
  /** 先认后写: wrong answers on its first-write questions (1 → first letter, 2+ → the whole word to copy). */
  firstWriteMiss?: number;
  /** 语法线: grammar questions asked on this word this fight. */
  gramAsked?: number;
  /** 挑战怪 (rev 342): a word from the scene's challenge pool: your level + 2, ×1.75 XP, opens with a dictation,
   *  and written right before its spelling showed it takes the field's quick 斩杀 even in its first fight. */
  challenge?: boolean;
  /** The first written answer of this fight: right by dictation (no spelling seen yet), right, or wrong. */
  firstTry?: import('./challenge').FirstTry;
  /** 挑战怪 written right unseen in its first fight: the word goes 待验证 once the kill creates its entry. */
  pendOnWin?: boolean;
  /** 挑战怪开场 (Lucas 2026-12-16, 1.0.103): a never-met 挑战怪 opens like 直接叫名 (K 认识就写，写对打死；不认识按 A 先学，
   *  不罚), not with a forced dictation. Its ×1.75 XP is paid only when it was written right that way. */
  challengeDirect?: boolean;
  /** 挑战怪 named right at once: the 「可斩杀」 kill leaves the word 待验证 (会写 1/2), not retired. */
  cutPend?: boolean;
  /** 一场里的出题顺序 (askOrder.ts): every question answered in this fight, in order. */
  asks?: Asked[];
  /** What the last result page left on screen, as askOrder compares it. */
  justShown?: string[];
  /** The sentence the last question read aloud (its page may keep the word swallowed), and the one whose first half the
   *  monster shouted meanwhile. */
  justHeard?: string[];
  /** The sentence the monster said on that page with its own word mumbled (as flat() gives it), and what could be read of it. */
  justSaid?: { full: string; line: string };
  /** 先认识它 (Lucas 2026-12-25): the page of a never-met word was read. */
  met?: boolean;
  /** Its article (haben / sein with the participle, for a 完成时怪) stood on the page or on a result of this fight: the
   *  stance is filled in from then on. */
  artSeen?: boolean;
  /** Its own word was written right without a hint this fight (a noun with its article): the kill counts as typed,
   *  whatever question ends it. */
  wroteClean?: boolean;
  /** Which of its sentences the first line is (the word's answers so far: each fight starts on the next one). */
  lineAt?: number;
  /** 精英三选一 (1.0.119): a field fight of this trip, so the boons you hold work in it (set by the controller). */
  trip?: boolean;
  /** 一题没错 is gone: a wrong answer, a wrong stance or a hint in this fight. */
  unclean?: boolean;
  /** 终结技 written right in this fight (压轴). */
  finisherOk?: boolean;
  /** The boons that went off on the last answer (their chips flash). */
  boonHit?: BoonId[];
  /** 武器的词条 (1.0.125, gearfx.ts): how often each small line's 「做到什么」 was done in this fight, and what the big ones
   *  have earned so far. Paid with the harvest. */
  lineHit?: Partial<Record<LineOn, number>>;
  fxWon?: Partial<Record<FxId, number>>;
  /** 改一次 was used in this fight. */
  fixUsed?: boolean;
  /** 追写, 影读: asked in this fight (once each). */
  extraDone?: Partial<Record<'more' | 'shadow', boolean>>;
  /** 隔空点名: what was called out on the map, until it is answered with. */
  called?: string;
  /** 词族: the word (id) that brought this one. */
  kin?: string;
  /** 字条: this is the monster its sentence was about. */
  noted?: boolean;
  /** 斩杀 (0.6.x): this fight verifies a 待验证 word ('pend') or a retired word's 30-day 回响 check ('recheck'):
   *  glitched name, first question fixed (typing, no hint). */
  verify?: 'pend' | 'recheck';
  /** 斩杀: the verification question was answered. */
  verifyDone?: boolean;
  /** 斩杀: verified — the 「可斩杀」 button kills it on the spot, and its kill retires the word. */
  cutReady?: boolean;
  /** 直接叫名 (Lucas 2026-11-25): a word met for the first time offers an unhinted dictation before its first question. */
  directOffer?: boolean;
  /** This device has no German voice (the screen says so when it asks): nothing is asked by ear alone. */
  deaf?: boolean;
  /** 快速通道 (Lucas 2026-11-25): a 推定会 word met in the field. 「我认识它」 written right retires it (3 shards, no
   *  XP); declined or wrong, it is a missed word and is learned as new. */
  presumed?: boolean;
  /** 1.0.12 (#92): the 推定会 entry dropped at the start; put back if the fight ends with the word never answered. */
  presumedEntry?: WordProgress;
  /** The player took the 直接叫名 offer: the next attack question is that dictation. */
  direct?: boolean;
  /** 斩杀: this fight showed the word's spelling (a question with the German on screen, or a wrong answer's
   *  correction), so a typed answer after it no longer counts as 会写. */
  spellSeen?: boolean;
  /** 认得 / 会写 earned on this word this fight, not yet written to the wordbook (new words join it on the kill). */
  readOk?: number;
  writeOk?: number;
  /** 对 / 错 on a word not yet in the wordbook (its first fight), written on the kill like readOk (试玩 74). */
  rightN?: number;
  wrongN?: number;
  /** 归名 (2026-11-24): a cloze on this word was answered right in this fight (用). */
  usedOk?: boolean;
  /** 复习怪 (relapsed, or a 归名 word 2 gaps overdue): your level, ×1.5 XP, an extra shard. A learning respawn is not one. */
  reviewMon?: boolean;
  /** A 低语 was used at any point of this fight (C1 野怪出难题 pays its bonus only without one). */
  whispered?: boolean;
  /** C1 野怪出难题: at least one hard question (tier 2) was asked in this fight. */
  c1Up?: boolean;
  /** A wrong answer or a 低语 on this word in this fight (a clean 归名 skips the review schedule). */
  flawed?: boolean;
  /** Wrong answers on this word this fight (复习按表现: the first gap after 归名). */
  wrongs?: number;
  outcome: null | 'win' | 'lose' | 'fled';
  log: LogLine[];
  recap: string[];
}

export interface LogLine {
  text: string;
  tone: 'sys' | 'good' | 'bad' | 'crit' | 'info';
}

export function monsterStats(level: number, stage: Stage, kind: Kind, overdue: number) {
  const m = CONFIG.monster;
  const stageMult =
    kind === 'shadow' ? m.stageHp.shadow : stage === 0 ? m.stageHp.new : stage === 1 ? m.stageHp.cracked : m.stageHp.half;
  // 0.4: HP grows ×1.08 per level; one action takes a fixed share of a same-level player's HP.
  const hp = Math.max(4, Math.round(monsterHpAt(level) * stageMult * (1 + m.overdueHpStep * overdue)));
  const dmg = Math.max(1, Math.round(m.dmgPct(level) * playerBaseHp(level)));
  return { hp, dmg };
}

/** About what a wrong answer costs against a plain monster of your level (turn-based, no 连斩, no lines that raise the stakes). */
const plainMiss = (s: GameState): number => Math.max(1, Math.round(monsterStats(s.level, 1, 'due', 0).dmg * throughCoat(s) * throughGlasses(s) * wrongHitShare(s) * CONFIG.monster.wrongMult));
/** 「满血能错几次」: about how many of them in a row a full life takes. What the armour cards say (1.0.125). */
export const missesFrom = (s: GameState): number => Math.ceil(maxHp(s) / plainMiss(s));
/** What putting this coat or these glasses on does, in a number that says something: how many misses in a row a full life
 *  takes, or, where that stays the same, what one of them costs. */
export function armourSays(s: GameState, it: Item): string {
  const t: GameState = { ...s, equipped: { ...s.equipped, [it.slot]: it } };
  const now = missesFrom(s), then = missesFrom(t), a = plainMiss(s), b = plainMiss(t);
  if (then !== now) return `穿上它，满血大约能错 ${then} 次（现在 ${now} 次）`;
  return a === b ? `穿上它，满血大约能错 ${then} 次，和现在一样` : `穿上它，答错一次大约掉 ${b} 点血（现在 ${a} 点）`;
}
/** The share of a full life the next one costs on this trip, with its 连斩 and the layers of 叠写 you hold. */
export const missShare = (s: GameState): number => Math.min(1, (plainMiss(s) * runMult(s) * stackMult(s)) / maxHp(s));

/** 1.0.12 (#92): a 推定会 word whose fight ended without a single answer (fled, or the fight ended elsewhere) stays
 *  推定会 instead of turning into a new word. True when the entry was put back. */
export function restorePresumed(s: GameState, b: Pick<Battle, 'presumedEntry' | 'settled' | 'word'>): boolean {
  if (!b.presumedEntry || b.settled || s.words[b.word.id]) return false;
  s.words[b.word.id] = b.presumedEntry;
  return true;
}

export function startBattle(
  s: GameState,
  word: Word,
  rng: Rng,
  /** `plain`: a fight with questions of its own (语法秘境): the word comes as none of the special kinds. */
  opts: { isEcho?: boolean; tutorial?: Tutorial; trial?: string; rare?: boolean; elite?: boolean; plain?: boolean; challenge?: boolean; struct?: boolean; c1?: boolean; /** An elite's old word: it stands at least at this level. */ minLvl?: number; /** 隔空点名: what you called it. Its own word is written then, so it is none of the kinds that start with something else. */ called?: string } = {},
): Battle {
  const t = now(s);
  // 快速通道: a 推定会 word comes as a new monster with the 「我认识它」 offer; its entry is dropped (missed unless named).
  const presumed = !opts.tutorial && !opts.trial && isPlaced(s.words[word.id]);
  const presumedEntry = presumed ? s.words[word.id] : undefined;
  if (presumed) delete s.words[word.id];
  const kind = kindOf(s, word, t);
  const stage = stageOf(s, word, t);
  const lineAt = (s.words[word.id]?.correct ?? 0) + (s.words[word.id]?.wrong ?? 0);
  // The word holding your echo waits at your level, so you can win it back.
  // 0.4: armor doubles per level above you, and a zone mixes words of several levels (schilderstrasse 3–7,
  // kornspeicher 12–20), so a field monster stands at most one level above you.
  // A field you chose to enter above your level (越区引导) keeps its monsters' full level.
  // Review monsters (2026-11-21) stand at your level wherever they turn up: old word, current-region monster, full pay.
  const isReview = kind === 'due' && reviewMon(s.words[word.id], t);
  const challenge = !!opts.challenge && !opts.isEcho && !opts.tutorial && !opts.trial;
  // 审查修订 B2: Lv1–5 a challenge monster is your level (the 1–5 cap of 0 above), +2 from Lv6.
  // 快速通道: a placed player's not-yet-归名 words in the regions before the entry region stand at the player's level.
  const lvl0 = (presumed || fastTrackWord(s, word)) && !opts.isEcho ? Math.max(word.lvl, s.level) : challenge ? s.level + (s.level <= 5 ? 0 : CHALLENGE_CFG.levelAbove) : opts.isEcho ? Math.min(word.lvl, s.level) : isReview ? Math.max(word.lvl, s.level) : s.flags[`zoneOk_${word.zone}`] ? word.lvl : Math.min(word.lvl, s.level + CONFIG.monster.maxAbove(s.level));
  // C1 fields (161+, Lucas 2026-11-28「按推荐」): the known words that fill them stand at your level, as 复习怪 do, so
  // the level gap no longer cuts them to 1 XP; HP and damage are those of any monster of your level (src/core/c1.ts).
  const c1 = !!opts.c1 && !opts.isEcho && !opts.tutorial && !opts.trial;
  const lvl = Math.max(lvl0, c1 ? s.level : 0, opts.minLvl ?? 0);
  const overdue = overdueSteps(s, word, t);
  // 锈名 (27 级): 审查修订 — only the look of 越久越肥 layers 3–4 (3+ intervals overdue); the HP comes from 越久越肥.
  const rusty = isReview && overdue >= CONFIG.rusty.overdue && s.level >= CONFIG.rusty.from && !opts.tutorial && !opts.elite;
  const st = monsterStats(lvl, stage, kind, overdue);
  const hp0 = st.hp;
  const monster: MonsterState = { lvl, hp: hp0, maxHp: hp0, dmg: st.dmg, vulnerable: 0, burn: 0, poison: 0, chilled: false, broken: 0 };
  const tutorial = opts.tutorial ?? null;
  const special = !tutorial && !opts.trial && !opts.elite && !opts.plain;
  if (tutorial === 'loss') {
    monster.lvl = s.level + 6;
    monster.hp = monster.maxHp = 999;
    monster.dmg = Math.ceil(maxHp(s) / 2.5);
  }
  const b: Battle = {
    word,
    kind,
    challenge: challenge || undefined,
    c1: c1 || undefined,
    reviewMon: isReview || undefined,
    overdue,
    rusty: rusty || undefined,
    presumed: presumed || undefined,
    presumedEntry,
    stage,
    lineAt,
    patK: isPattern(word) ? lineAt % Math.max(1, patCount(word)) : undefined,
    isEcho: !!opts.isEcho,
    tutorial,
    monster,
    fx: { burn: 0, poison: 0, chilled: false, shield: false },
    // 墨水 / 沉着 and the typed streak carry over between fights (reset at the bonfire): the same object lives on the save.
    cfx: classFx(s),
    trial: opts.trial ?? null,
    flees: !!opts.rare || word.family === 'truhe',
    intent: null as unknown as Intent,
    turn: 1,
    turnsSinceCharge: 0,
    trapUsed: false,
    wrongStreak: 0,
    slipped: false,
    qIndex: 0,
    step: 0,
    named: false,
    pluralDue: false,
    hintsLeft: 0,
    firstCorrectDone: false,
    lastKillTyped: false,
    skillCooldown: 0,
    poolCd: {},
    chorusCd: 0,
    judgement: false,
    outcome: null,
    log: [],
    recap: [],
  };
  // 斩杀: a 待验证 word (from an earlier day) or a due 回响 check is verified in this fight.
  const verify = opts.tutorial || opts.trial ? null : verifyOf(s.words[word.id], t);
  if (verify) b.verify = verify;
  const canPlural = !verify && !!word.art && !!word.pl && word.pl !== '-' && !word.plOnly && has(s.level, 'plural') && (s.words[word.id]?.plOk ?? 0) < CONFIG.phase.pluralRetire;
  b.pluralDue = kind === 'due' && canPlural && rng() < 1 / 3;
  // 复数怪 (0.5): from Lv11 about one noun monster in five is a crowd of it (die Äpfel): only die is right,
  // its typed questions ask for the plural, and it is half again as tough.
  // 斩杀: a retired noun only comes back as its plural crowd (复数怪 don't retire with the word).
  const retiredPl = canPlural && !!s.words[word.id]?.retired;
  // 试玩 2026-12-09: a 挑战怪 or 复习怪 opens with a sentence of the singular word, so it never comes as a crowd; nor does a
  // word never met before (its page and its first writing are the singular), nor a C1 field monster (it asks the hard ones).
  if (canPlural && !c1 && kind !== 'new' && !opts.isEcho && !opts.called && special && word.family !== 'truhe' && (retiredPl || (!challenge && !isReview && rng() < CONFIG.phase.pluralChance))) {
    b.pluralMon = true;
    b.pluralDue = true;
    monster.hp = monster.maxHp = Math.round(monster.maxHp * CONFIG.phase.pluralHp);
  }
  if (s.flags.nextHalt && !tutorial) {
    b.armorDown = true;
    delete s.flags.nextHalt;
  }
  // 红名怪 (opts.struct) is always the 结构魔: no Perfekt, notice or mirror roll.
  b.perfekt = opts.struct ? false : perfektBattle(s, word, kind, rng, !!tutorial || !!opts.trial || !!opts.plain);
  // 告示怪 / 信件怪 (15): now and then a field monster of a zone with a notice carries it.
  if (!b.perfekt && !opts.struct && special && !opts.isEcho && !opts.called && !challenge && s.level >= NOTICE_CFG.from && kind !== 'new' && rng() < NOTICE_CFG.chance) {
    // A C1 field monster below region 17 stands in a 蚀变④ scene (s.region stays 9–12 there): it draws from the
    // segment-19 C1 articles, not the region's B1 ones. `reread`: the article was drawn before (the draw stamps it
    // read), so a C1 article bonus is for a really unread one only (review 1.0.12).
    const artRegion = c1 && (s.region ?? 1) < 17 ? 19 : s.region ?? 1;
    const read = (s.articlesRead ??= {});
    const readBefore = new Set(Object.keys(read));
    // 告示怪 / 信件怪 are their own monsters now (Lucas 2026-12-03): only an ordinary shadow becomes one, never a
    // review (遗忘之物, 复习怪, 斩杀 check), so no review is taken over and the word's record stays as it was.
    // 线索 (用德语解决问题 铺开, 2026-12-09): in a C1 field almost every monster is an old 归名 word, so a 归名 monster
    // there may carry the region's clue letter (clues only; the old regions' notices stay where they were), and from
    // 2026-12-09 the region's own C1 notices and letters (src/core/gram/notice.ts isC1Notice).
    const c1Clue = c1 && kind === 'guiming' && !b.verify && !b.reviewMon;
    const letterOk = (kind === 'shadow' && !b.verify && !b.reviewMon) || c1Clue;
    const n = s.level >= NOTICE_CFG.articleFrom && rng() < NOTICE_CFG.articleChance / NOTICE_CFG.chance ? (regionArticleFor(artRegion, rng, read, now(s)) ?? articleFor(rng)) : letterOk ? noticeFor(word.zone, rng, word.region, s.lettersDone, s.region ?? 1, c1Clue) : null;
    if (n) {
      b.notice = { id: n.id, i: 0, ...(readBefore.has(n.id) ? { reread: true } : {}) };
      if (n.kind !== 'article') {
        b.letterMon = true;
        b.pluralMon = false;
        b.pluralDue = false;
        b.log.push({ text: `${KIND_ZH[n.kind]}：一张${n.kind === 'letter' ? '信' : '告示'}「${n.title}」飘了过来。读懂它，把上面的问题都答对，它就散了。`, tone: 'info' });
      } else b.log.push({ text: `${KIND_ZH[n.kind]}：它身上带着一篇文章「${n.title}」。读懂它，答对上面的问题才打得中。`, tone: 'info' });
    }
  }
  // 文章群怪 (121+): a new word of a B2 article always comes with its article (the pack joins in the controller).
  if (!b.notice && !opts.struct && special && !opts.isEcho && !opts.called && !challenge && kind === 'new' && s.level >= ARTICLE_B2_CFG.from) {
    const a = articleOfWord(word);
    if (a) {
      b.notice = { id: a.id, i: 0 };
      b.perfekt = false;
      const line = contextLine(a, word);
      if (line) b.artCtx = line;
      b.log.push({ text: `文章群怪：它从文章「${a.title}」里爬出来。先读懂文章答内容题，最后按上下文认出它的意思。`, tone: 'info' });
    }
  }
  // 镜像怪 (35): a verb with a reflexive use sometimes comes as its mirror (not before you have met it).
  if (!b.perfekt && !b.notice && !opts.struct && special && s.level >= MIRROR.from && kind !== 'new' && hasMirror(word) && rng() < MIRROR.chance) {
    b.mirror = true;
    b.log.push({ text: `镜像怪：它照出了你的样子——这一战考反身代词（mich / dich / sich…）。`, tone: 'info' });
  }
  // 结构魔 (B1 红名): a verb you have met sometimes comes as a weil-worm — it drags the verb to the end of the clause.
  if (!b.perfekt && !b.notice && !b.mirror && special && s.level >= STRUCT.from && kind !== 'new' && word.pos === 'v' && structTasks(word).length && (opts.struct || rng() < STRUCT.chance)) {
    b.structMon = true;
    b.log.push({ text: `结构魔：weil 蠕虫缠在它身上，把动词拖到了句尾。用从句语序回答（…, weil ich … 动词），别的招式只刮掉一半。`, tone: 'info' });
  }
  // 发音怪 (83): a word on a hard sound pair sometimes comes as one.
  if (!b.perfekt && !b.notice && !b.mirror && !b.structMon && special && !opts.isEcho && s.level >= PRON_MON.from && kind !== 'new' && !b.pluralMon && pronMonOk(word) && rng() < PRON_MON.chance) {
    b.pronMon = true;
    b.log.push({ text: `发音怪：它只认清楚的发音——每一击都要分清它和它的近音词。别的招式只擦过它。`, tone: 'info' });
  }
  // B2 怪种 (121+; the 改写怪 from 13, Lucas 2026-12-10 选 14): a met word monster sometimes comes as one of the kinds
  // open at your level.
  if (!b.perfekt && !b.notice && !b.mirror && !b.structMon && !b.pronMon && special && !opts.isEcho && !challenge && kind !== 'new' && word.pos !== 'phr' && !b.pluralMon) {
    const k = rollB2Mon(s, word, rng);
    if (k) {
      b.b2Mon = k;
      if (k === 'rewrite') b.rwKind = pickRwKind(s, rng, ownRewrites(word)) ?? undefined;
      b.log.push({ text: `${k === 'rewrite' ? rwMonLine(b.rwKind!) : B2_MON[k].log}别的招式只擦过它。`, tone: 'info' });
    }
  }
  // 听段题 (34) / 盲听 (91): about 1 in 8 field monsters opens with a listening question.
  // (Not on a 斩杀 / 回响 check: that one has to be written before anything of it is heard.)
  if (!b.perfekt && !b.notice && !b.mirror && !b.structMon && !b.pronMon && !b.b2Mon && !b.verify && special && !opts.isEcho && kind !== 'new') {
    const lk = rollListen(s.level, word, rng);
    if (lk && !(opts.called && lk === 'blind')) {
      b.listenMon = lk;
      b.log.push({ text: lk === 'passage' ? '听段怪：写出它的词，它就放一段话，不给文字。听懂了回答它的问题（可以免费重听一次）。' : '盲听：它说一句话，不给文字，打出缺的那个词（可以免费重听一次）。', tone: 'info' });
    }
  }
  // 回音怪 (2026-11-23): a word with a minimal-pair partner sometimes asks the pair, once its own word is written.
  if (has(s.level, 'pron') && special && !b.pluralMon && !b.pronMon && !b.letterMon) b.echoPair = echoTask(s, word, rng) ?? undefined;
  b.intent = nextIntent(s, b, rng);
  perfektGuard(s, b);
  // 直接叫名: only on the very first meeting, once typing is open, never in teaching, trial, elite or phrase fights.
  // 挑战怪开场 (Lucas 2026-12-16): a never-met 挑战怪 gets the same offer instead of a forced dictation.
  if (kind === 'new' && !s.words[word.id] && has(s.level, 'typing') && special && !opts.isEcho && !b.pluralMon && word.family !== 'truhe' && word.pos !== 'phr') {
    b.directOffer = true;
    if (challenge) b.challengeDirect = true;
  }
  // (A 测试跳过 word is called like 「我认识它」: right, and it is retired.)
  if (opts.called) (b.called = opts.called), (b.direct = b.directOffer);
  return b;
}

/** 现在完成时 (0.6 第 5 块): from Lv21 every region-3 verb monster in region 3 speaks in the Perfekt, and a region-1/2
 *  verb coming back as a review does so one time in three (as plurals do in region 2). */
export function perfektBattle(s: GameState, w: Word, kind: Kind, rng: Rng, scripted = false): boolean {
  if (scripted || w.pos !== 'v' || !PERFEKT[w.de] || s.level < CONFIG.perfekt.from) return false;
  if ((w.region ?? 1) === 3) return (s.region ?? 1) === 3;
  return kind !== 'new' && rng() < CONFIG.perfekt.reviewChance;
}

/** 填分词 opens by kind: ge-…-t at Lv21, strong and mixed at Lv24, separable and prefixed at Lv27. */
export function ppOpen(level: number, w: Word): boolean {
  const e = PERFEKT[w.de];
  if (!e || level < CONFIG.perfekt.from) return false;
  return e.kind === 'reg' || (e.kind === 'irr' && level >= CONFIG.perfekt.irregularFrom) || level >= CONFIG.perfekt.prefixFrom;
}

/** 填分词: Ich habe Brot ___ (kaufen) → gekauft. Counts as a form cloze. */
export function ppQ(w: Word): Question | null {
  const e = PERFEKT[w.de];
  if (!e) return null;
  const x = perfektParts(e);
  return {
    type: 'cloze',
    prompt: `填分词：打出 Partizip II · ${x.zh}`,
    focus: `${x.before}${x.aux}${x.mid}___ (${w.de})${x.after}`.replace(/\s+/g, ' ').trim(),
    answer: x.pp,
    clozeMode: 'form',
    full: perfektFull(e),
  };
}

/** The Perfekt line a verb monster mumbles: its auxiliary swallowed (that is the stance to pick). */
function perfektLine(w: Word): { line: string; zh: string; full: string; fullZh: string } {
  const e = PERFEKT[w.de];
  const x = perfektParts(e);
  const line = `${x.before}… mmh …${x.mid}${x.pp}${x.after}`.replace(/\s+/g, ' ').trim();
  return { line, zh: maskZh(x.zh, w), full: perfektFull(e), fullZh: x.zh };
}

/** 完成时怪: its haben / sein has not come up in this fight. Until it has, a sentence with the participle and haben / sein in
 *  it waits: on its page the choice would be made already. */
const auxOpen = (b: Battle): boolean => !!b.perfekt && !b.phase && !b.artSeen;
const givesAux = (b: Battle, line: string | undefined): boolean => auxOpen(b) && auxShown(b.word, line);

/** 完成时台词: the line keeps the participle and asks haben / sein, except on a resting turn: a plain example (or just
 *  「… mmh …」) with no stance. It rests until its own word is written (the participle would spell it), then, once haben /
 *  sein was asked, every other turn while 填分词 can still be asked, and whenever that is the only question left. */
function perfektGuard(s: GameState, b: Battle): void {
  b.perfektRest = false;
  if (!b.perfekt || !b.intent?.full || b.intent.kind === 'charge' || b.intent.kind === 'flee') return;
  if (ownDone(b) && !(participleLeft(s, b) && ((!auxOpen(b) && b.turn % 2 === 0) || nothingNew(s, b)))) return;
  b.perfektRest = true;
  const v = ownVoice(s, b);
  b.intent = v && !givesAux(b, v.full)
    ? { ...b.intent, line: v.line, zh: v.zh, full: v.full, fullZh: v.fullZh, caseArt: undefined }
    : { ...b.intent, ...MUMBLE };
}

/** Its participle can still be asked in this fight: on its own (填分词) or in the gap of one of its sentences. */
function participleLeft(s: GameState, b: Battle): boolean {
  const pp = flat(PERFEKT[b.word.de].pp);
  if (floorOf(b) > 2 || written(b).has(pp)) return false;
  lookAt(b);
  return ppOpen(s.level, b.word) || formGaps(s, b).some((q) => flat(q.answer) === pp);
}

/** Nothing to read in its line this turn. */
const MUMBLE = { line: '… mmh …', zh: '（它含糊地念着什么，听不清。）', full: undefined, fullZh: undefined, caseArt: undefined };

/** 语法秘境: from here on this monster asks what its floor teaches. A 锁链怪 only mumbles: its sentences have the preposition
 *  in them. */
export function toDungeon(b: Battle, kind: NonNullable<Battle['gramDungeon']>['kind'], floor: string): void {
  b.gramDungeon = { kind, floor };
  b.listenMon = undefined;
  if (kind === 'prep' && b.intent.full) b.intent = { ...b.intent, ...MUMBLE };
}

/** Its line said this sentence with its own word swallowed: the order of the words has been on screen. */
function noteSaid(b: Battle): void {
  const k = b.intent.full ? lineKey(b.intent.full) : '';
  if (k && !b.saidLines?.includes(k)) (b.saidLines ??= []).push(k);
}

function nextIntent(s: GameState, b: Battle, rng: Rng): Intent {
  const tut = b.tutorial;
  const ctx = {
    level: s.level,
    family: b.word.family,
    hpRatio: b.monster.hp / b.monster.maxHp,
    turnsSinceCharge: b.turnsSinceCharge,
    trapUsed: b.trapUsed,
  };
  let intent: Intent;
  if (tut === 'loss') {
    intent = generateIntent(rng, { ...ctx, force: { kind: 'attack', hits: 3, line: 'Ich beiße dreimal!', zh: '我咬三下！', layers: ['count'] } });
  } else if (b.flees && b.turn >= 2 && (ctx.hpRatio < 0.5 || b.turn >= 3)) {
    intent = generateIntent(rng, { ...ctx, force: { kind: 'flee', line: 'Ich muss los!', zh: '我得走了！（这回合打不死它，它就跑了）' } });
  } else if (tut === 'packCharge' && b.turn === 1) {
    intent = generateIntent(rng, { ...ctx, force: { kind: 'charge', line: 'Moment!', zh: '等一下！（在蓄力）' } });
  } else if (b.monster.chilled && b.intent?.kind === 'charge') {
    // Ice pushed the charge back: it is still charging.
    intent = { ...b.intent, line: 'Moment … noch nicht …', zh: '等等……还没好……（冰把蓄力往后推了）' };
  } else {
    intent = generateIntent(rng, ctx);
  }
  if (intent.kind === 'charge') b.turnsSinceCharge = 0;
  else b.turnsSinceCharge += 1;
  // 怪的台词 (2026-11-21): outside tutorials it mumbles one of its own example sentences with its name swallowed
  // (a listening clue that never says the answer). Only the big attack keeps the shouted stock lines as a warning.
  if (b.phrase && intent.kind !== 'flee') {
    // 残句: it only ever shouts its half sentence (its big attack included).
    intent = { ...intent, ...shoutLine(b.phrase) };
  } else if (intent.kind !== 'charge' && intent.kind !== 'flee' && !intent.layers.includes('time') && b.gramDungeon?.kind === 'prep') {
    intent = { ...intent, ...MUMBLE };
  } else if (!tut && intent.kind !== 'charge' && intent.kind !== 'flee' && !intent.layers.includes('time') && b.saying && !b.sayingDone) {
    // 接句怪: until you finish its line, the line is its half sentence (no mumbled example giving the rest away).
    intent = { ...intent, ...shoutLine(b.saying), caseArt: undefined };
  } else if (!tut && intent.kind !== 'charge' && intent.kind !== 'flee' && !intent.layers.includes('time') && b.perfekt) {
    // 现在完成时: the Perfekt sentence with haben / sein swallowed.
    intent = { ...intent, ...perfektLine(b.word), caseArt: undefined };
  } else if (!tut && intent.kind !== 'charge' && intent.kind !== 'flee' && !intent.layers.includes('time') && b.pluralMon) {
    // 复数怪: its examples are singular (「… mmh … beginnt um neun」 asks der), so a crowd only mumbles; the stance is always die.
    intent = { ...intent, line: '… mmh … mmh …', zh: '一群同一个词的怪挤在一起嘟囔 · 复数一律 die', full: undefined, fullZh: undefined, caseArt: undefined };
  } else if (!tut && intent.kind !== 'charge' && intent.kind !== 'flee' && !intent.layers.includes('time') && isPattern(b.word)) {
    // 句型怪: it says the example its question is about, the key words swallowed (the Chinese is the question's anyway);
    // once they are written it only mumbles, the whole sentences come from the Chinese.
    const p = patNext(s, b);
    intent = { ...intent, ...(p ? { line: p.shown.replace(/___/g, '… mmh …').replace(/\s+/g, ' ').trim(), zh: p.zh, full: p.full, fullZh: p.zh, caseArt: undefined } : MUMBLE) };
  } else if (!tut && intent.kind !== 'charge' && intent.kind !== 'flee' && !intent.layers.includes('time')) {
    // 格位姿态 (Lv7+): only sentences whose slot is in a case this level reads, and the stance must match the slot.
    const g = genderOf(b.word);
    const open = casesOpen(s.level);
    const caseOk = (i: number) => {
      const c = caseOf(g, slotArticle(b.word, i));
      return !!c && open.includes(c);
    };
    const reads = !!b.word.art && s.level >= CONFIG.phase.accFrom;
    const v = ownVoice(s, b, reads ? caseOk : undefined);
    if (!v && b.rwKind) intent = { ...intent, ...MUMBLE };
    else if (v) intent = { ...intent, line: v.line, zh: v.zh, full: v.full, fullZh: v.fullZh, caseArt: reads && caseOk(v.idx) ? slotArticle(b.word, v.idx)! : undefined };
  }
  // 格位姿态: the stance stays picked while the case stays the same; a line in another case asks for a new pick.
  if (b.intent) b.phasePrev = { phase: b.phase, affinityPaid: b.affinityPaid, c: lineCase(b, b.intent) };
  if (b.phase && b.intent) {
    if (lineCase(b, b.intent) !== lineCase(b, intent)) (b.phase = undefined), (b.affinityPaid = false);
  }
  return intent;
}

/** Its sentences in the order voiceLine counts them, as lineKey has them. */
const ownSentences = (w: Word): string[] => (EXAMPLES[w.id] ?? []).map(parse).filter((x): x is Parsed => !!x).map((p) => lineKey(p.before + p.blank + p.after));

/** The sentences one of whose gaps may come next: for its own word, or, once that is written, for another form of it. */
function gapNext(s: GameState, b: Battle): Set<string> {
  lookAt(b);
  const qs = !ownDone(b) ? wordGaps(s, b) : floorOf(b) < 3 ? formGaps(s, b) : [];
  return new Set(qs.map((q) => lineKey(q.full!)));
}

/** The sentence it mumbles, one on screen at a time (1.0.54): the one whose gap comes next; with no gap left, one that was
 *  on screen already, so the others stay new for a question of their own. `fits`: the cases this level reads. */
function ownVoice(s: GameState, b: Battle, fits: (i: number) => boolean = () => true): ReturnType<typeof voiceLine> {
  const n = b.turn + (b.lineAt ?? 0);
  const lines = ownSentences(b.word);
  const next = gapNext(s, b);
  const seen = (i: number) => !!b.shownLines?.includes(lines[i]) || !!b.saidLines?.includes(lines[i]);
  // 改写怪: a sentence it will ask for (again) is not said before.
  const kept = new Set(rewritesLeft(b).map((t) => lineKey(t.full!)));
  const say = (ok: (i: number) => boolean) => {
    const free = (i: number) => !kept.has(lines[i]) && ok(i);
    const x = voiceLine(b.word, n, free);
    return x && free(x.idx) ? x : null;
  };
  return say((i) => fits(i) && next.has(lines[i])) ?? say((i) => fits(i) && seen(i)) ?? say(seen) ?? say(fits) ?? say(() => true);
}

/** The case a line asks for (nom when the stance comes from the name alone). */
function lineCase(b: Battle, it: Intent): Case {
  return !it.caseArt || b.pluralMon ? 'nom' : caseOf(genderOf(b.word), it.caseArt) ?? 'nom';
}

/** Whether this turn's line is a plain mumbled example (the only kind alignPairs may swap). */
function plainVoice(s: GameState, b: Battle): boolean {
  const it = b.intent;
  return !b.tutorial && it.kind === 'attack' && !it.layers.includes('time') && !b.phrase && !(b.saying && !b.sayingDone) && !b.perfekt && !b.pluralMon && !!b.word.art && s.level >= CONFIG.phase.accFrom;
}

/** Cases this monster has a line for at this level. */
export function voiceCases(s: GameState, b: Battle): Case[] {
  const g = genderOf(b.word);
  const open = casesOpen(s.level);
  const n = (EXAMPLES[b.word.id] ?? []).length;
  const out = new Set<Case>();
  for (let i = 0; i < n; i++) {
    const a = slotArticle(b.word, i);
    const c = caseOf(g, a);
    // kein lines don't count: a pair reads plain lines (voiceIn skips kein too).
    if (c && open.includes(c) && !a?.startsWith('kein')) out.add(c);
  }
  return [...out];
}

/** Re-voice a plain line in the wanted case (a mumble with the name stance when nothing fits and nom is wanted). */
function voiceIn(b: Battle, want: Case): void {
  const g = genderOf(b.word);
  const ok = (i: number) => caseOf(g, slotArticle(b.word, i)) === want && !slotArticle(b.word, i)?.startsWith('kein');
  const v = voiceLine(b.word, b.turn + (b.lineAt ?? 0), ok);
  if (v && ok(v.idx)) b.intent = { ...b.intent, line: v.line, zh: v.zh, full: v.full, fullZh: v.fullZh, caseArt: slotArticle(b.word, v.idx)! };
  else if (want === 'nom') b.intent = { ...b.intent, ...MUMBLE };
}

/** The key a pair shares: same article (a plural crowd only pairs with another crowd). */
function pairKey(b: Battle): string | null {
  if (!b.word.art || b.perfekt) return null;
  return b.pluralMon ? 'pl' : b.word.art;
}

/** 群怪 (rev 49): a same-article pair reads in one case, so the stance right on one is right on the other.
 *  A member whose line is fixed (charging, fleeing, 接句, crowd) stands in the name's case, so the others follow it;
 *  otherwise the pair takes a case every member has a line for (the first member's case when it can). */
export function alignPairs(s: GameState, pack: Battle[]): void {
  const groups = new Map<string, Battle[]>();
  for (const x of pack) {
    const k = !x.outcome ? pairKey(x) : null;
    if (k) groups.set(k, [...(groups.get(k) ?? []), x]);
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const free = g.filter((x) => plainVoice(s, x));
    let want: Case = 'nom';
    if (free.length === g.length) {
      const both = (['nom', 'acc', 'dat'] as Case[]).filter((c) => g.every((x) => voiceCases(s, x).includes(c)));
      // No case both have a line in (e.g. Tisch has only acc / dat examples): they can't read one case; leave them.
      if (!both.length) continue;
      const lead = lineCase(g[0], g[0].intent);
      want = both.includes(lead) ? lead : both[g[0].turn % Math.max(1, both.length)] ?? 'nom';
    } else if (free.length < g.length) want = 'nom';
    // A kein line takes only the exact kein stance, so a pair reads plain (non-kein) lines to share one stance.
    for (const x of free) {
      if (lineCase(x, x.intent) === want && !x.intent.caseArt?.startsWith('kein')) continue;
      voiceIn(x, want);
    }
    // Keep a stance pick the case did not change; clear it when it did.
    for (const x of g) {
      const pv = x.phasePrev;
      if (!pv) continue;
      const now = lineCase(x, x.intent);
      if (now === pv.c && !x.phase && pv.phase) (x.phase = pv.phase), (x.affinityPaid = pv.affinityPaid);
      else if (now !== pv.c && x.phase && x.phase === pv.phase) (x.phase = undefined), (x.affinityPaid = false);
    }
  }
}

/** 齐鸣 shows only when another monster still standing shares the target's stance (rev 49). */
export function chorusMates(b: Battle, pack: Battle[]): Battle[] {
  const ph = phaseOf(b);
  return pack.filter((o) => o !== b && !o.outcome && (ph ? needsPhase(o) && phasePair(o).includes(ph) : pairKey(o) === pairKey(b)));
}

/** What a 接句怪 shouts while its line is open. */
export function shoutLine(say: SayLine): { line: string; zh: string; full: undefined; fullZh: undefined } {
  return { line: `${say.a} …`, zh: '（它喊出半句，等你接上。）', full: undefined, fullZh: undefined };
}

// ---- Questions -------------------------------------------------------------

/** Meanings that overlap (a shared gloss) count as synonyms. */
const zhParts = (zh: string) => zh.split(/[、，,;；/（）()\s]+/).map((x) => x.trim()).filter((x) => x.length > 0);
function synonym(a: Word, b: Word): boolean {
  const pa = zhParts(a.zh);
  return zhParts(b.zh).some((x) => pa.includes(x));
}

/** 审查修订「干扰项」: same part of speech, same gender (nouns), and never a synonym. */
export function distractors(rng: Rng, w: Word, field: 'de' | 'zh', n: number): string[] {
  const fits = (x: Word) => x.id !== w.id && x.pos === w.pos && x[field] !== w[field] && !synonym(w, x) && (!w.art || x.art === w.art);
  // 试玩 #67: 'phr' holds single words (jetzt, nur) and whole sentences alike; wrong options take the same shape.
  const words = (v: string) => v.trim().split(/\s+/).length;
  const shaped = (x: Word) => words(x.de) === 1 ? words(w.de) === 1 : words(w.de) > 1 && Math.abs(words(x.de) - words(w.de)) <= 2;
  const sameShape = w.pos === 'phr' ? WORDS.filter((x) => fits(x) && shaped(x) && x.zh.length <= Math.max(4, w.zh.length * 2)) : [];
  const strict0 = sameShape.length >= n ? sameShape : WORDS.filter(fits);
  // 1.0.57 (试玩 12-04, Lucas 按推荐): wrong options from words of about the same level (±10), so a level-1 player
  // weighs Tisch against Stuhl, not against Lichtjahr or Arsenal. Wider only when too few fit.
  const nearLv = strict0.filter((x) => Math.abs((x.lvl ?? 0) - (w.lvl ?? 0)) <= 10 && !x.tutorial);
  const strict = nearLv.length >= Math.max(n, 4) ? nearLv : strict0;
  const samePos = strict.length >= n ? strict : WORDS.filter((x) => x.id !== w.id && x.pos === w.pos && x[field] !== w[field] && !synonym(w, x));
  const pool = samePos.length >= n ? samePos : WORDS.filter((x) => x.id !== w.id);
  const out: string[] = [];
  for (const x of shuffle(rng, pool)) {
    const v = field === 'de' ? x.de : x.zh;
    if (!out.includes(v) && v !== (field === 'de' ? w.de : w.zh)) out.push(v);
    if (out.length >= n) break;
  }
  return out;
}

/** 审查 C3 跟进 (Lucas 11-26 选 1): wrong options for 听整句选德语 must fit the sentence just as well, so only the ear
 *  decides: same part of speech (nouns: same article), and sounding or looking close (形近 from relations.tsv first,
 *  then the closest spellings). */
export function soundAlikes(rng: Rng, w: Word, n: number): string[] {
  const fits = (x: Word) => x.id !== w.id && x.pos === w.pos && x.de !== w.de && !synonym(w, x) && (!w.art || x.art === w.art) && !x.tutorial && x.pos !== 'phr';
  const out: string[] = [];
  for (const id of LEX_REL[w.id]?.[2] ?? []) {
    const x = WORD_BY_ID[id];
    if (x && fits(x) && !out.includes(x.de)) out.push(x.de);
    if (out.length >= n) return shuffle(rng, out);
  }
  const me = normalize(w.de);
  const near = WORDS.filter(fits)
    .map((x) => ({ de: x.de, d: levenshtein(me, normalize(x.de)) + Math.abs(x.de.length - w.de.length) * 0.3 + (x.de[0]?.toLowerCase() === w.de[0]?.toLowerCase() ? 0 : 0.8) }))
    .sort((a, b) => a.d - b.d);
  for (const x of near) {
    if (!out.includes(x.de)) out.push(x.de);
    if (out.length >= n) break;
  }
  return out.length >= n ? shuffle(rng, out) : [...out, ...distractors(rng, w, 'de', n - out.length)];
}

/** Moves on the bar. 0.4: no sentence button (the whole sentence is the finisher); 铭刻 / 齐鸣 change the next question.
 *  2026-11-22 (Lucas, 精简出手按钮): 低语 is no longer a move on the bar but a hint taken after the question is shown (canHint). */
export function availableMoves(s: GameState, b: Battle, alive = 1, mates = alive - 1): Move[] {
  if (b.tutorial === 'loss') return ['attack'];
  if (b.verify && !b.verifyDone) return ['attack']; // 斩杀: the verification question comes first, no 低语
  if (b.letterMon) return ['attack']; // 告示怪 / 信件怪: only the text is asked (低语纸条 and 药片 stay)
  if (b.eliteCombo === 'due') return ['attack']; // 精英 2.0 三词合击: the sentence is the only move (药片 stays)
  const moves: Move[] = ['attack'];
  if (has(s.level, 'inscribe')) moves.push('inscribe');
  if (has(s.level, 'chorus') && alive > 1 && mates > 0) moves.push('chorus');
  if (has(s.level, 'sentence') && !b.phrase) moves.push('sentence'); // 残句 fights ask their own steps (1.0.11 试玩)
  if (combatSkills(s).length && !b.tutorial) moves.push('skill');
  return moves;
}

/** 低语 is unlocked and allowed in this fight (not in the loss tutorial, not on the 斩杀 verification question). */
function hintOpen(s: GameState, b: Battle): boolean {
  return has(s.level, 'whisper') && b.tutorial !== 'loss' && !(b.verify && !b.verifyDone);
}

/** 低语 as a hint (2026-11-22): after seeing a normal attack's question, before answering. Same costs as before
 *  (not 会写, no resource, one armor tier lower, never the 归名 blow, the word is flagged). Not on 铭刻 / 齐鸣 /
 *  skill questions, and only once per question. A finisher's sentence gives its key words (1.0.115). */
export function canHint(s: GameState, b: Battle, move: Move, q: Question | null): boolean {
  if (!q || (move !== 'attack' && move !== 'sentence') || q.whispered || q.inscribed || q.chorus || !q.answer || q.item || q.review || q.combo || q.extra) return false;
  if (count(s, 'hint') <= 0) return false; // 物品栏: each 低语 uses a 纸条
  if ((q.type === 'sentence' && !q.whole) || q.type === 'skill' || q.type === 'storm' || q.type === 'steady' || q.echo) return false;
  return hintOpen(s, b) && moveReady(s, b, 'whisper');
}

/** The placeholder question of a 药片 turn (物品栏): nothing is asked. */
/** 终极技能最终形态 (97, 游戏设计 六). target: only its own word used, or a slip or two. text: how often it is a 小段落. */
export const ULT97 = { from: 97, full: 3, target: 1.5, sweep: 0.5, text: 1 / 3 };
/** What a 小段落 has to be tied together with. */
const TEXT_LINKS: Record<'B1' | 'B2', Array<[link: string, zh: string]>> = {
  B1: [['deshalb', '所以'], ['trotzdem', '尽管这样还是'], ['außerdem', '另外'], ['obwohl', '虽然'], ['damit', '好让']],
  B2: [['dennoch', '仍然'], ['hingegen', '相反'], ['infolgedessen', '因此'], ['zudem', '而且'], ['sofern', '只要'], ['indem', '通过']],
};

/** Two hint words for 提示词造句: learned (归名 or written) words other than the target, in Chinese. */
export function ult97Hints(s: GameState, w: Word, rng: Rng): string[] {
  const pool = Object.entries(s.words)
    .filter(([id, p]) => id !== w.id && WORD_BY_ID[id] && WORD_BY_ID[id].pos !== 'phr' && !WORD_BY_ID[id].digit && (p.stage === 3 || (p.write ?? 0) > 0))
    .map(([id]) => id);
  const out: string[] = [];
  while (out.length < 2 && pool.length) out.push(...pool.splice(Math.floor(rng() * pool.length), 1));
  return out;
}

export const ITEM_TURN: Question = { type: 'steady', prompt: '吃药片', focus: '', item: true };
/** 即时战: the placeholder for a cast bar running out. */
export const TICK_TURN: Question = { type: 'steady', prompt: '', focus: '', item: true, tick: true };

/** The hinted version of a question (choice: one wrong option removed; typed: the first letter). */
export function hintOf(b: Battle, q: Question): Question {
  return whisperOf(q, b.word);
}

/** Whether a move can be used right now (cooldown, resource). */
export function moveReady(s: GameState, b: Battle, move: Move): boolean {
  if (move === 'skill') return combatSkills(s).some((id) => poolReady(s, b, id));
  if (move === 'inscribe') return !b.cfx.inscribeCd;
  // 低语 is free, but a word you were hinted on is asked again without it first.
  if (move === 'whisper') return b.curse !== 'forget' && !b.hinted && !s.words[b.word.id]?.hinted;
  if (move === 'sentence') return !b.phrase && resMax(s) > 0 && b.cfx.res >= resMax(s);
  if (move === 'chorus') return b.chorusCd === 0;
  return true;
}

/** 拆词 and 搭配 show the word itself, so they wait until it was written in this fight (一场里的出题顺序). */
export const writeItFirst = (b: Battle, id: PoolId): boolean => (id === 'split' || id === 'colloc') && canTarget(id, b.word) && !ownDone(b);
/** Those two have one question for a word: answered right, it is not asked again in this fight. */
export const skillDone = (b: Battle, id: PoolId): boolean => (id === 'split' || id === 'colloc') && askedRight(b, `skill|${id}`);

/** 技能池: this skill is off cooldown and can target this monster's word. */
export function poolReady(s: GameState, b: Battle, id: PoolId): boolean {
  return combatSkills(s).includes(id) && !(b.poolCd[id] ?? 0) && canTarget(id, b.word) && !b.phrase && !writeItFirst(b, id) && !skillDone(b, id) && !(id === 'colloc' && b.gramDungeon?.kind === 'prep');
}

/** Share of a hit this monster's armor stops, for the given question tier (0.4 战斗修正版):
 *  A = 2^(monster level − your level) × (1 − gear penetration), halved for typed questions, 0 for hard ones
 *  or while broken; the hit is divided by (1 + A), i.e. A / (1 + A) is stopped (at most 90%). */
/** 词性三相: the stance that hits this monster's weak point (null for words without an article). */
export function phaseOf(b: Battle): Stance | null {
  if (b.perfekt) return b.perfektRest ? null : PERFEKT[b.word.de].aux;
  if (!b.word.art) return null;
  if (b.pluralMon) return 'die';
  // 格位姿态 (Lv7+): the article its line's slot needs; otherwise (no usable line) the name's own der/die/das.
  return (b.intent?.caseArt as Stance | undefined) ?? b.word.art;
}

/** 同格同性都算对 (0.6.x, Lucas 2026-11-22): on a stance from the line's slot, the definite and the indefinite
 *  article of the same case and gender both land (den or einen, das or ein); the stance tests case and gender,
 *  not definite vs indefinite. A stance from the name alone, plural monsters and Perfekt stay exact. */
export function phasePair(b: Battle): Stance[] {
  const ph = phaseOf(b);
  if (!ph) return [];
  if (b.perfekt || b.pluralMon) return [ph];
  if (!b.intent?.caseArt) return [ph, ...(b.word.art2 ?? [])]; // der / das Laptop: both
  const g = genderOf(b.word);
  const c = phaseCase(b);
  if (!g) return [ph];
  const T: Record<Case, Record<'m' | 'f' | 'n' | 'pl', Stance[]>> = {
    nom: { m: ['der', 'ein', 'kein'], f: ['die', 'eine', 'keine'], n: ['das', 'ein', 'kein'], pl: ['die', 'keine'] },
    acc: { m: ['den', 'einen', 'keinen'], f: ['die', 'eine', 'keine'], n: ['das', 'ein', 'kein'], pl: ['die', 'keine'] },
    dat: { m: ['dem', 'einem', 'keinem'], f: ['der', 'einer', 'keiner'], n: ['dem', 'einem', 'keinem'], pl: ['den', 'keinen'] },
  };
  const pair = T[c][g];
  // Ich habe ___ Laptop: den / einen, and das / ein with its other article.
  const p = b.word.art2 ? slotIn(b.word, b.intent.full) : null;
  const more = (p ? slotAlts(b.word, p) : []).flatMap((x) => (x.g && x.c && x.c !== 'gen' ? T[x.c][x.g] : []));
  return [...(pair.includes(ph) ? pair : [ph]), ...more.filter((x) => !pair.includes(x))];
}

/** Masculine: der/ein is only nominative. */
function g2(b: Battle): boolean {
  return genderOf(b.word) === 'm';
}

/** 相栏只留定冠词 (Lucas 2026-12-03, 1.0.35): the button that stands for the right stance — the definite article of
 *  the slot's case and gender (ein Bett → das, keinen Tee → den); the name's der/die/das without a slot. */
export function phaseShown(b: Battle): Stance | null {
  return phasePair(b)[0] ?? phaseOf(b);
}

export function phaseRight(b: Battle, p: Stance | undefined = b.phase): boolean {
  return !!p && phasePair(b).includes(p);
}

/** What the player picks before a blow, by its plain name (界面减法版 7: 「相」 is not said to the player any more). */
export const stanceZh = (b: Battle): string => (b.perfekt ? ' haben 或 sein' : '冠词');

/** 选错相时的说明 (0.6.x): a stance from the line's slot says the noun's own article and the form the slot needs,
 *  so a right der/die/das is not read as wrong; a stance from the name alone keeps the answer hidden. */
export function phaseWrongWhy(b: Battle): string {
  const ph = phaseOf(b);
  if (b.perfekt) return b.phase ? `${b.word.de} 的完成时用 ${ph}` : '出手前要先选一个';
  if (!ph || !b.intent?.caseArt || b.pluralMon) return b.pluralMon ? '复数一律 die' : b.phase ? `它不是 ${b.phase} 词` : '出手前要先选一个';
  const c = phaseCase(b);
  // Neuter/feminine forms look the same in nom and acc, so only a form that shows its case names it.
  const why = [ph.startsWith('kein') ? '否定 kein' : ph.startsWith('ein') ? '不定冠词' : '定冠词', ...(c === 'acc' ? ['第四格'] : c === 'dat' ? ['第三格'] : [])].join('，');
  const pair = phasePair(b);
  const arts = articlesOf(b.word).join(' / '), own = articlesOf(b.word).includes(b.phase as Article);
  if (pair.length > 1) {
    const cz = c === 'acc' ? '第四格' : c === 'dat' ? '第三格' : g2(b) ? '第一格' : '';
    // Neuter/feminine nom and acc look the same: no case named (docs 0.6.x).
    return `${own ? '没错，' : ''}${b.word.de} 是 ${arts} 词，${cz ? `但这句的空要${cz}：` : '这句的空填 '}${pair[0]}${ph !== pair[0] ? `（句中是 ${ph}，按定冠词选）` : ''}`;
  }
  return `${own ? '没错，' : ''}${b.word.de} 是 ${arts} 词，但这句的空要填 ${ph}（${why}）`;
}

/** The case the right stance stands for (nom when it comes from the name alone). */
export function phaseCase(b: Battle): Case {
  if (!b.intent?.caseArt || b.pluralMon || b.perfekt) return 'nom';
  return caseOf(genderOf(b.word), b.intent.caseArt) ?? 'nom';
}

/** Which cases this level reads from the line: accusative from Lv7, dative from Lv15. */
export function casesOpen(level: number): Case[] {
  return ['nom', ...(level >= CONFIG.phase.accFrom ? (['acc'] as Case[]) : []), ...(level >= CONFIG.phase.datFrom ? (['dat'] as Case[]) : [])];
}

/** Stance buttons (1.0.35 相栏只留定冠词): der/die/das; with a slot in the line also den (Lv7) and dem (dat level). */
export function stancesFor(level: number, b?: Battle): Stance[] {
  if (b?.perfekt) return ['haben', 'sein'];
  // 相栏只留定冠词 (Lucas 2026-12-03, 1.0.35): the definite and the indefinite (or kein) form of one case and gender
  // always counted the same, so only the definite buttons stay — der/die/das, plus den (Lv7) and dem (dat level)
  // when the line has a slot. A line without a slot (or a 复数怪) asks the name's der/die/das only.
  const out: Stance[] = ['der', 'die', 'das'];
  if (b && (!b.intent?.caseArt || b.pluralMon)) return out;
  if (level >= CONFIG.phase.accFrom) out.push('den');
  if (level >= CONFIG.phase.datFrom) out.push('dem');
  return out;
}

/** A pack mate never comes as a 告示怪 / 信件怪 (they fight alone): take the notice off again. */
export function dropLetter(b: Battle): void {
  if (!b.letterMon) return;
  delete b.letterMon;
  delete b.notice;
  b.log = b.log.filter((l) => !l.text.startsWith(KIND_ZH.notice) && !l.text.startsWith(KIND_ZH.letter));
}

/** Whether attacks on this monster need a stance (every noun outside the scripted tutorial fights). */
export function needsPhase(b: Battle): boolean {
  // 试玩 #64/#71: 直接叫名 is a plain dictation (no line, no stance); the stance comes back if it is written wrong.
  // 精英 2.0: the 三词合击 sentence uses three words, so it has no stance of its own.
  return !!phaseOf(b) && !b.direct && !b.letterMon && b.eliteCombo !== 'due' && (!b.tutorial || b.tutorial === 'packCharge');
}

/** 精英 2.0 护盾 (1.0.79): the shield of this part still stands (each part starts shielded; the first hit with the right
 *  article, picked or written, breaks it). Only on a fight with a stance to pick. */
export function shieldUp(b: Battle): boolean {
  return b.elite?.rule === 'shield' && !b.shieldDown && !b.outcome && needsPhase(b);
}

/** 写出的冠词就算选相 (1.0.108, Lucas 2026-12-23「按推荐」): the answer itself holds the monster's own noun with its
 *  article, so the stance is not asked first — writing it right is picking it right, writing it wrong is just a wrong
 *  answer. An elite's shield breaks on it just as on a right pick (1.0.122). Still asked first: a question that shows no
 *  article to write, haben / sein (Perfekt), a sentence of your own (it may leave the article out). */
export function writesStance(q: Question, b: Battle): boolean {
  if (!needsPhase(b) || b.perfekt) return false;
  if (q.options || q.review || q.partner || q.combo || q.prompt97 || q.write === 'compose' || !q.answer) return false;
  return !!typedArticle(q.answer, b.word);
}

/** The stance has to be picked before this question is answered (the battle screen holds the question meanwhile). */
export function stanceFirst(q: Question, b: Battle): boolean {
  return needsPhase(b) && !b.phase && !writesStance(q, b);
}

/** 试玩 #52: why a noun's stance comes from its name and not its line: 'closed' = the line's slot is in a case this
 *  level hasn't opened yet (with that case), 'bare' = the slot carries no article to pick (im Keller, meine, no line). */
export function nameStanceWhy(s: GameState, b: Battle): { why: 'closed'; c: Case } | { why: 'bare' } {
  const w = b.word;
  const full = b.intent?.full?.replace(/\s+/g, ' ').trim();
  const p = full ? (EXAMPLES[w.id] ?? []).map(parse).find((x) => !!x && (x.before + x.blank + x.after).replace(/\s+/g, ' ').trim() === full) : null;
  if (!p) return { why: 'bare' };
  const prev = p.before.trim().split(/\s+/).pop()?.toLowerCase() ?? '';
  const fused: Record<string, Case> = { im: 'dat', am: 'dat', vom: 'dat', beim: 'dat', zum: 'dat', zur: 'dat', ins: 'acc', ans: 'acc' };
  const sc = slotCase(w, p);
  const c = sc === 'gen' ? null : sc ?? fused[prev] ?? null;
  return c && !casesOpen(s.level).includes(c) ? { why: 'closed', c } : { why: 'bare' };
}

// ---- 先认识它 (Lucas 2026-12-25「1」) -------------------------------------------------------------------
// A never-met word opens with its page: the word (with its article), its meaning, its sound and one sentence. It is no
// question and takes no turn. Enter goes on, and the word is written from memory at once, in another sentence.

export interface MeetPage {
  /** The word as it is learned: der Raum, kaufen, a pattern. */
  de: string;
  zh: string;
  /** 德语释义: its German definition; hideZh: it stands in for the Chinese, which is one tap away. */
  def?: string;
  hideZh?: boolean;
  /** One of its sentences, another one than the line on its lips when it has one; `word` = its form in there. */
  ex?: { de: string; zh: string; word: string };
  /** die Räume, once plurals are open. */
  pl?: string;
  /** 词性规律: the gender rule it falls under. */
  rule?: string;
}

/** Its page still has to be read before the first question. Not in the scripted loss, for a 残句, a letter, an article
 *  pack (its text says the meaning) or a word studied on the phone; the 「认识它吗？」 offer comes first. */
export function meetDue(s: GameState, b: Battle): boolean {
  if (b.met || b.kind !== 'new' || b.stage !== 0 || b.qIndex > 0 || b.outcome || b.wrote) return false;
  if (b.tutorial === 'loss' || b.trial || b.phrase || isPhraseWord(b.word) || b.letterMon || b.artCtx || b.direct || b.cutReady) return false;
  return !isPreviewed(s, b.word.id);
}

export function meetPage(s: GameState, b: Battle): MeetPage {
  const w = b.word;
  const tier = defTier(w, s.settings);
  const def = tier === 'zh' ? undefined : defDe(w) ?? undefined;
  const line = b.intent?.full ? lineKey(b.intent.full) : '';
  const say = b.saying ? lineKey(`${b.saying.a} ${b.saying.b}`) : '';
  let ex: MeetPage['ex'];
  if (isPattern(w)) {
    const p = patLine(w, b.patK ?? 0);
    if (p) ex = { de: p.full, zh: p.zh, word: '' };
  } else {
    const own = (EXAMPLES[w.id] ?? []).map(parse).filter((p): p is Parsed => !!p && !!p.zh).map((p) => ({ de: `${p.before}${p.blank}${p.after}`.replace(/\s+/g, ' ').trim(), zh: p.zh, word: p.blank }));
    const free = own.filter((x) => lineKey(x.de) !== line && lineKey(x.de) !== say);
    ex = free.find((x) => !(b.perfekt && auxShown(w, x.de))) ?? free[0] ?? own.find((x) => lineKey(x.de) !== say) ?? own[0];
  }
  return {
    de: hasArticleQuestion(w) ? fullForm(w) : w.de,
    zh: w.digit ? `${w.digit} · ${w.zh}` : w.zh,
    ...(def ? { def, hideZh: tier === 'de' && !w.digit } : {}),
    ...(ex ? { ex } : {}),
    ...(w.art && w.pl && w.pl !== '-' && !w.plOnly && has(s.level, 'plural') ? { pl: `die ${w.pl}` } : {}),
    // (An exception waits for the first wrong pick: a new word doesn't open with a warning.)
    ...(genderHint(w)?.follows ? { rule: genderHint(w)!.text } : {}),
  };
}

/** The page was read: its article and spelling have been on screen, and the writing comes next. */
export function meet(s: GameState, b: Battle): void {
  const p = meetPage(s, b);
  b.met = true;
  b.directOffer = false;
  b.spellSeen = true;
  if (b.word.art || (b.perfekt && auxShown(b.word, p.ex?.de))) b.artSeen = true;
  b.asks = [];
  b.justShown = shownBy([p.de, p.ex?.de, p.pl]);
  if (p.ex) (b.shownLines ??= []).push(lineKey(p.ex.de));
}

/** 认过的词自动选相 (1.0.26, Lucas 2026-12-03): the noun's gender counts as proven once it was written right with its
 *  article (or a first stance pick was right in a later fight). Old saves: written or retired = proven. */
export function artKnown(s: GameState, w: Word): boolean {
  const p = s.words[w.id];
  if (!p || !w.art) return false;
  if (p.artOk !== undefined) return p.artOk;
  return (p.write ?? 0) > 0 || isRetired(p);
}

/** Set or clear the proof (only for nouns already in the word book). */
export function setArtKnown(s: GameState, w: Word, ok: boolean): void {
  const p = s.words[w.id];
  if (p && w.art) p.artOk = ok;
}

/** Genders an article form can stand for (any case). Plural is left out: a 复数怪 never revokes. */
const ART_GENDERS: Record<string, Array<'m' | 'f' | 'n'>> = {
  der: ['m', 'f'], die: ['f'], das: ['n'], den: ['m'], dem: ['m', 'n'], des: ['m', 'n'],
  ein: ['m', 'n'], eine: ['f'], einen: ['m'], einem: ['m', 'n'], einer: ['f'], eines: ['m', 'n'],
  kein: ['m', 'n'], keine: ['f'], keinen: ['m'], keinem: ['m', 'n'], keiner: ['f'], keines: ['m', 'n'],
};

/** True when this article form cannot belong to the noun in any case (das Tisch, einen Tasse): a gender slip.
 *  A case slip (der/den on a masculine) is not one. Unknown words / forms → false. */
export function genderSlip(w: Word, art: string | undefined): boolean {
  const g = genderOf(w);
  const set = art ? ART_GENDERS[art.toLowerCase()] : undefined;
  if (!g || g === 'pl' || !set) return false;
  return !gendersOf(w).some((x) => set.includes(x));
}

/** The article a typed answer put in front of the noun, when the answer holds the noun (umlaut folds, any case). A
 *  possessive counts as the ein-word it is declined like (meine Tasse → eine). */
export function typedArticle(input: string, w: Word): string | undefined {
  const toks = normalize(input).split(' ').filter(Boolean);
  const noun = normalize(w.de);
  const art = (i: number): string | undefined => {
    if (i < 0) return undefined;
    if (ART_GENDERS[toks[i]]) return toks[i];
    const m = /^(?:mein|dein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?$/.exec(toks[i]);
    // Inside a sentence a bare ihr or sein may be the pronoun or the verb (Habt ihr Zeit?).
    return m && (i === 0 || m[1] || !/^(ihr|sein)$/.test(toks[i])) ? `ein${m[1] ?? ''}` : undefined;
  };
  const n = noun.split(' ').length; // die E-Mail is three words here
  for (let i = 1; i + n <= toks.length; i++) {
    if (levenshtein(toks.slice(i, i + n).join(' '), noun) > 1) continue;
    const a = art(i - 1) ?? art(i - 2); // an adjective may stand between article and noun (ein neues Bett)
    if (a) return a;
  }
  return undefined;
}

/** Is the article in front of the monster's own noun one of the slips of this sentence (fix = without them)? */
function articleOff(input: string, fix: string | undefined, w: Word): boolean {
  const art = typedArticle(input, w);
  return !!art && (genderSlip(w, art) || (!!fix && art !== typedArticle(fix, w)));
}

/** 认过的词自动选相: fill in the right stance on a proven noun (and on a 复数怪, always die), and on any noun whose article
 *  this fight has shown or you have picked or written right, whatever case its line takes next (一场里的出题顺序). haben /
 *  sein is filled in only once a sentence of this fight has shown it. Call at each turn start. Returns true when it filled
 *  one in. */
export function autoPhase(s: GameState, b: Battle): boolean {
  if (!needsPhase(b) || b.phase || (b.perfekt && !b.artSeen)) return false;
  // 文章群怪: the text names a never-met word with its article.
  const seen = b.phaseOwn || b.artSeen || (!!b.artCtx && b.kind === 'new' && b.stage === 0);
  // 复习也复习相 (Lucas 2026-12-03): a review fight (due, 复习怪, 斩杀 check) asks the pick once even on a proven word.
  const review = b.kind === 'due' || !!b.reviewMon || !!b.verify;
  // 精英 2.0 护盾: the article is the key to it, so one proven in an earlier fight is picked by hand again.
  if (!b.pluralMon && !seen && (review || shieldUp(b) || !artKnown(s, b.word))) return false;
  b.phase = phaseShown(b)!;
  b.phaseAuto = true;
  return true;
}

/** 读音攻击 (0.5, Lv5+ with 跟读): on the page of a never-met word, reading it aloud is a sure hit (it never kills).
 *  Returns what to read (nouns with their article), or null when not offered. */
export function readTarget(s: GameState, b: Battle): string | null {
  if (!has(s.level, 'shadowing') || b.curse === 'silence' || b.tutorial || shieldUp(b) || !meetDue(s, b)) return null;
  const de = hasArticleQuestion(b.word) ? fullForm(b.word) : b.word.de;
  return de.includes('…') ? null : de;
}

/** 读音攻击 on a word you have met (Lv5+): say it from its Chinese, nothing German on screen. Heard close enough →
 *  a 低语 hit (one armor tier lower, not 会写, no resource, never the 归名 blow; same per-word lock as 低语). */
export function readRecall(s: GameState, b: Battle): string | null {
  if (!has(s.level, 'shadowing') || b.curse === 'silence' || readTarget(s, b) || b.tutorial || b.pluralMon || b.phrase || b.trial) return null;
  if (!hintOpen(s, b) || !moveReady(s, b, 'whisper')) return null;
  return b.word.art ? fullForm(b.word) : b.word.de;
}

/** What the monster card may show: its plural crowd name or the word, never the article. */
export function shownDe(b: Battle): string {
  return b.pluralMon ? b.word.pl! : b.word.de;
}

/** 相亲和: the amulet's affinity is the monster's own gender (plural = die; a case change still counts the name's
 *  der/die/das) and the stance is right. Wrong-stance turns get nothing. */
export function affinityMatch(s: GameState, b: Battle): boolean {
  const aff = affinityOf(s);
  if (!aff || !b.word.art || !b.phase || !phaseRight(b)) return false;
  return b.pluralMon ? aff === 'die' : articlesOf(b.word).includes(aff as Article);
}

export function effArmor(s: GameState, b: Battle, tier: 0 | 1 | 2, factor = 1): number {
  const C = CONFIG.armor;
  if ((b.armorDown || (b.armorDownT ?? 0) > 0) && tier < 2) tier = (tier + 1) as 1 | 2;
  if (tier === 2 || b.monster.broken > 0) return 0;
  let a = Math.pow(C.base, b.monster.lvl - s.level) * Math.max(0, 1 - gearPen(s) - affixTotal(s, 'pen')) * factor;
  if (tier === 1) a *= C.typedFactor;
  return Math.min(C.maxReduction, a / (1 + a));
}

/** Chinese for a whole-sentence finisher (看中文写整句). */
const SENTENCE_ZH: Record<Pattern, (zh: string) => string> = {
  moechte: (z) => `我想要一个${z}。`,
  brauche: (z) => `我需要一个${z}。`,
  nehme: (z) => `我要一个${z}。（买东西）`,
  moechte0: (z) => `我想要${z}。`,
  brauche0: (z) => `我需要${z}。`,
  woist: (z) => `${z}在哪儿？`,
  suche: (z) => `我在找那个${z}。`,
  habe: (z) => `我有一个${z}。`,
  mein: (z) => `这是我的${z}。`,
  sind: (z) => `这是我的${z}。（复数）`,
};

/** 语境复习 / 抽查 question for one word (1.0.13, Lucas 2026-11-28: asked at the bonfire's 「抽查和复习」, never slipped
 *  into a fight any more): the word's example sentence with that word blanked (nouns with the declined article,
 *  verbs conjugated), typed, with a hint line (word class, the form wanted, first letter — not the whole
 *  dictionary form, or it turns into copying a conjugation). Words without an example sentence: 看中文写. */
export function reviewQuestion(s: GameState, id: string, rng: Rng, opts: ReviewOpts = {}): Question | null {
  const rw = WORD_BY_ID[id];
  if (!rw) return null;
  const p = s.words[id];
  const placed = isPlaced(p);
  // 手机复习页教学评估 8: the phone leaves the 复习伙伴 line out (a computer-only companion).
  const partner = placed || opts.noPartner ? null : partnerOf(s);
  // A companion that is due itself never stands in its own question (1.0.108): that would be the answer.
  const pw = partner?.id === id ? null : partner;
  const tag = placed ? '抽查' : pw ? `复习 · ${fullForm(pw)} 陪你` : '复习';
  // 复习句轮换 (手机复习页教学评估 4): every answer on the word moves its review to the next sentence.
  const at = (p?.correct ?? 0) + (p?.wrong ?? 0);
  // 最后一次复习看中文写词: no sentence, the Chinese and the first letter; nouns with the article.
  if (!opts.sentence && finalReview(p)) return finalTyped(s, rw, tag);
  const pl = isPattern(rw) ? patLine(rw, at % patCount(rw)) : null;
  if (pl) return dedefQ(s, rw, { type: 'cloze', review: id, pat: true, prompt: `${tag} · 句型：按顺序打出空里的关键词（空格隔开）· ${pl.zh}`, focus: pl.shown, answer: pl.answer, clozeMode: 'base', full: pl.full, clozeZh: pl.zh });
  // 可分动词挖两个空 (手机复习页教学评估 2, 1.0.83): the prefix standing apart in the sentence is blanked too.
  const c0 = makeCloze(rw, 'form', rng, undefined, { at, avoid: opts.avoid });
  const c = c0 && sepTwoBlank(rw, c0);
  if (c) return dedefQ(s, rw, { type: 'cloze', review: id, prompt: `${tag}：${c.answer.includes('…') ? '打出两个空里的词（空格隔开）' : '打出空里的词'} · ${c.zh}`, focus: c.shown, answer: c.answer, clozeMode: 'form', full: c.full, clozeZh: c.zh, formHint: formHint(rw, c.answer, c.shown) });
  return dedefQ(s, rw, { type: 'typed', review: id, prompt: `${tag}：${hasArticleQuestion(rw) ? '默写，带上冠词' : '默写这个词'}`, focus: zhWithPos(rw), withArticle: hasArticleQuestion(rw), answer: fullForm(rw) });
}

export interface ReviewOpts {
  /** 手机复习页 (教学评估 8): no 「复习伙伴 X 陪你」 in the prompt. */
  noPartner?: boolean;
  /** 「再练一遍」 (教学评估 4): the sentence just asked; another one is taken when the word has one. */
  avoid?: string;
  /** Always a sentence (学习主线「语块」): never the final review typed from the Chinese. */
  sentence?: boolean;
}

/** 最后一次复习看中文写词 (游戏设计 七「语境复习换句子、最后一次看中文写词」, 手机复习页教学评估 4): the review that
 *  would end a word's reviews is typed from the Chinese, no sentence (remembering the word, not that one sentence).
 *  The first letter keeps a Chinese with several German words fair (方案 = Variante / Lösung / Option); a German
 *  definition (德语释义) brings its own letter hint. */
function finalTyped(s: GameState, w: Word, tag: string): Question {
  const art = hasArticleQuestion(w);
  const q = dedefQ(s, w, { type: 'typed', review: w.id, finalReview: true, prompt: `${tag} · 这次不给句子：看中文写出这个词${art ? '，带上冠词' : ''}`, focus: zhWithPos(w), withArticle: art, answer: fullForm(w) });
  return q.defHint ? q : { ...q, formHint: `首字母 ${w.de.replace(/^sich /i, '').charAt(0)}` };
}

const REFL = new Set(['mich', 'dich', 'sich', 'uns', 'euch', 'mir', 'dir']);

/** The hint line under a 语境复习 / 抽查 blank: word class, the form the sentence wants, the first letter.
 *  Er ___ viel Geld bei.（beisteuern → steuerte）reads 「动词 · 过去式 · 首字母 s」. Nouns say what the blank really
 *  holds (提示照实写, 手机复习页教学评估 3, 1.0.83): with an article or not, a number, plural; `shown` is the sentence
 *  with the blank (an article merged into im / zum is named). */
export function formHint(w: Word, answer: string, shown = ''): string {
  const toks = normalize(answer).split(' ').filter((x) => x && !REFL.has(x));
  const first = toks[0] ?? '';
  const letter = (x: string) => `首字母 ${x.charAt(0)}`;
  if (hasArticleQuestion(w)) return nounHint(w, answer, shown);
  if (w.pos === 'v') {
    const inf = w.de.replace(/^sich /, '');
    const k = (x: string) => normalize(x).split(' ')[0];
    let form = '按句子变位';
    const pp = PERFEKT[w.de]?.pp ?? PERFEKT[inf]?.pp ?? pastOf(inf)?.pp;
    const present = CONJ[inf] ? Object.values(CONJ[inf].forms).map(k) : [];
    if (first === normalize(inf) || toks.join('') === normalize(inf).replace(/ /g, '')) form = '原形（不定式）';
    else if (pp && first === normalize(pp)) form = '完成时分词（Partizip II）';
    else if (PERSONS.some((p) => praetForms(inf, p).some((f) => k(f) === first))) form = '过去式';
    else if (present.includes(first)) form = '现在时变位';
    else if (/^(ge|.+ge).+(t|en)$/.test(first) && !normalize(inf).startsWith('ge')) form = '完成时分词（Partizip II）';
    return `动词 · ${answer.includes('…') ? '可分动词，两个空（变位的动词 … 前缀）· ' : ''}${form} · ${letter(first)}`;
  }
  if (w.pos === 'adj') return `形容词 · ${first === normalize(w.de) ? '原形' : '按句子加词尾或比较'} · ${letter(first)}`;
  if (w.pos === 'num') return `数词 · ${letter(first)}`;
  return `按句子要的形式 · ${letter(first)}`;
}

/** One whole example sentence of the word (for 「听整句，选出你听到的那个词」), or null. */
function exampleOf(w: Word, rng: Rng, ok: (full: string) => boolean): string | null {
  const xs = (EXAMPLES[w.id] ?? []).map(parse).filter((x): x is Parsed => !!x).map((p) => `${p.before}${p.blank}${p.after}`.replace(/\s+/g, ' ').trim()).filter(ok);
  return xs.length ? xs.find(preferIt) ?? pick(rng, xs) : null;
}

/** 造句 (场景精英 ③): write a short sentence of your own with the word. `answer` is only the word, for 低语 and notes. */
function composeQ(s: Pick<GameState, 'settings'>, w: Word): Question {
  const name = w.art ? `${w.art} ${w.de}` : w.de;
  const tail = `写一句你自己的短句（德语${w.art ? '，名词带冠词' : ''}）`;
  // 德语释义 (1.0.12): a de-tier word is given by its definition, with its first letter; the Chinese a tap away.
  const def = defDe(w);
  if (def && hidesZh(w, s.settings)) return { type: 'cloze', write: 'compose', prompt: `造句：用下面这个释义说的那个词${tail}`, focus: def, answer: name, defDe: def, defHint: defHintLine(w), zhHidden: w.zh };
  // 审查修订「题面露词」: the word is given in Chinese only, or writing it would prove nothing.
  return { type: 'cloze', write: 'compose', prompt: `造句：用「${w.zh}」这个词${tail}`, focus: w.zh, answer: name };
}

/** 精英 2.0 三词合击 (游戏设计「精英 2.0」, 1.0.79): the elite's last blow — one sentence with at least two of its three
 *  words. They are given in Chinese only (the fight has just shown them), so a right sentence with the 3rd word is
 *  also that word written by heart. A miss is not punished: the elite falls anyway, without the combo bonus. */
export function comboQ(_s: Pick<GameState, 'settings'>, b: Battle): Question {
  const ws = (b.elite?.words ?? []).map((id) => WORD_BY_ID[id]).filter((x): x is Word => !!x);
  return {
    type: 'cloze',
    write: 'compose',
    combo: ws.map((x) => x.id),
    prompt: '三词合击：用这 3 个词里至少 2 个写一句话（至少 4 个词，名词带冠词）。写对就收掉它，奖励再加 50%；写错不罚，它照样倒下',
    focus: ws.map((x) => x.zh).join('  ·  '),
    answer: ws.map((x) => fullForm(x)).join(' / '),
  };
}

/** 德语释义 (1.0.12) in the example-sentence finisher (the usual one at Lv121+, whose words have no 句型): the word's
 *  Chinese in the sentence becomes 〔definition〕 (maskZh finds every sense), with the first letter; the whole Chinese
 *  a tap away. A sentence whose Chinese does not contain the gloss word for word stays as it is (nothing to hide). */
function dedefWhole(s: Pick<GameState, 'settings'>, w: Word, q: Question): Question {
  const def = defDe(w);
  if (!def || w.digit || !hidesZh(w, s.settings)) return q;
  const hint = `原形 ${defHintLine(w)}`;
  if (q.focus === w.zh) return { ...q, prompt: '终结技：看释义，写出来', focus: def, defDe: def, defHint: hint, zhHidden: q.focus };
  const masked = maskZh(q.focus, w);
  if (!masked.includes('……') || masked.startsWith('（')) return q;
  return { ...q, prompt: q.prompt.replace('看中文', '看中文和释义'), focus: masked.replace('……', `〔${def}〕`), defDe: def, defHint: hint, zhHidden: q.focus };
}

/** 德语释义 (1.0.12) in a 看中文写整句 finisher: a de-tier word's slot in the Chinese reads 〔definition〕, the hint
 *  line gives each such word's first letter and letter count, and the all-Chinese prompt is a tap away. */
function dedefSentence(s: Pick<GameState, 'settings'>, q: Question, words: Word[], zhFocus: string): Question {
  const hint = defHintsFor(words, s.settings);
  if (!hint) return { ...q, focus: zhFocus };
  const first = words.find((x) => hidesZh(x, s.settings))!;
  return { ...q, prompt: q.prompt.replace('看中文', '看中文和释义'), defDe: defDe(first)!, defHint: hint, zhHidden: zhFocus };
}

type Parsed = NonNullable<ReturnType<typeof parse>>;

/** 句中默写 (练中学, rev 425): the word's slot blanked in one of its examples, the whole Chinese given, no letters. Here:
 *  every such question its own sentences give. Nouns only from slots that carry the article (einen Tee), so the answer
 *  shows the article and case. */
export function dictAll(w: Word, open: (p: Parsed) => boolean = () => true): Question[] {
  const noun = hasArticleQuestion(w);
  return (EXAMPLES[w.id] ?? [])
    .map(parse)
    // (Es ___ manchmal vor, dass der Bus einfach nicht kommt.: the answer stands in the rest of the sentence.)
    .filter((p): p is Parsed => !!p && !!p.zh && (!noun || ARTICLE_RE.test(`${p.blank} `)) && !showsWord(w, `${p.before} ${p.after}`) && !hasWords(`${p.before} ${p.after}`, p.blank) && open(p))
    .map((p) => {
      // The dictionary form in its sentence (das Brot, kaufen) is a typed question; a changed form (einen Tee, kaufst) is 填变形.
      const same = normalize(p.blank) === normalize(fullForm(w)) || normalize(p.blank) === normalize(w.de);
      return {
        type: 'cloze',
        clozeMode: same ? 'base' : 'form',
        dict: true,
        prompt: `句中默写：看整句中文，打出空里的词${noun ? `（带冠词${adjInSlot(p.blank) ? '和形容词' : ''}，按句子变格）` : '（按句子变形）'} · ${p.zh}`,
        focus: `${p.before}___${p.after}`.replace(/\s+/g, ' ').trim(),
        answer: p.blank,
        full: `${p.before}${p.blank}${p.after}`.replace(/\s+/g, ' ').trim(),
        clozeZh: p.zh,
      };
    });
}

/** 只听: does what is heard around this gap say what goes into it? Swallowed with the word are its article (any that fits the
 *  case counts, gradeQuestion) and its ending. A kein, a mein, a number, an adjective in front of the noun, a plural or a past
 *  tense would be a guess. */
function earOpen(s: GameState, w: Word, p: Parsed): boolean {
  const toks = p.blank.trim().split(/\s+/), f = flat(p.blank);
  if (flat(`${p.before} ${p.after}`).split(' ').length < 2) return false;
  if (hasArticleQuestion(w)) return toks.length === 2 && /^(d(er|ie|as|en|em|es)|ein(e|en|em|er|es)?)$/i.test(toks[0]) && (!!w.plOnly || !pluralSlot(w, p));
  if (f === flat(w.de)) return true;
  if (w.pos === 'v') return personForms(s, w).has(f) || f === flat(PERFEKT[w.de]?.pp);
  // ein neues Haus: the noun behind it says the ending.
  return w.pos === 'adj' && /^\s*[A-ZÄÖÜ]/.test(p.after) && ['e', 'er', 'es', 'en', 'em'].some((x) => f === flat(w.de) + x);
}

/** One of these whose sentence this fight has not shown whole yet, the one on the monster's lips first (1.0.28, 1.0.54). */
function takeNew(qs: Question[], rng: Rng): Question | null {
  const left = qs.filter((q) => !seenNow.has(lineKey(q.full!)));
  return left.length ? left.find((q) => preferIt(q.full!)) ?? pick(rng, left) : null;
}

export function dictQ(w: Word, rng: Rng, level?: number): Question | null {
  return takeNew(dictAll(w, level === undefined ? undefined : (p) => dictSlotOpen(w, p.blank, level, p)), rng);
}

/** 试玩 #59: a noun slot with an adjective between article and noun (ein neues Bett, eine schwarze Hose). */
function adjInSlot(blank: string): boolean {
  const t = blank.trim().split(/\s+/);
  return t.length >= 3 && ARTICLE_RE.test(`${blank.trim()} `) && /^[a-zäöüß]/.test(t[1]) && /^[A-ZÄÖÜ]/.test(t[t.length - 1]);
}

/** 试玩 #16: whether a 句中默写 slot fits this level's grammar. Before 填变形 (Lv11) only the dictionary form, or a
 *  noun as article + noun in a case the stances already read (nom; acc from Lv7; dat from Lv15). From Lv11 any
 *  form, but a case the level hasn't opened yet (einem Stock before Lv15) still stays out. */
export function dictSlotOpen(w: Word, blank: string, level: number, at?: { before: string; after: string }): boolean {
  const formOpen = level >= 11;
  const toks = blank.trim().split(/\s+/);
  if (!hasArticleQuestion(w)) return formOpen || normalize(blank) === normalize(w.de) || normalize(blank) === normalize(fullForm(w));
  // Possessives read like ein (meinen → einen); plural slots and the like have no stance case.
  const art = toks[0].toLowerCase().replace(/^(mein|dein|sein|ihr|unser|eur)/, 'ein');
  // kein comes with the negation (Lv5).
  if (art.startsWith('kein') && level < 5) return false;
  // The genitive (des Monats, eines Freundes) opens with its grammar floor (Lv81).
  if ((art === 'des' || art === 'eines' || art === 'keines') && level < 81) return false;
  if (at && level < 81 && slotCase(w, { before: at.before, blank: [art, ...toks.slice(1)].join(' '), after: at.after }) === 'gen') return false;
  // A plural slot reads its case as a plural (den Taschen, ihren Zimmern = dative plural, not open before Lv15).
  const last = normalize(toks[toks.length - 1]);
  const pl = !!w.pl && w.pl !== '-' && last !== normalize(w.de) && (last === normalize(w.pl) || last === normalize(`${w.pl}n`));
  const g = pl ? 'pl' : genderOf(w);
  const c = caseOf(g, g === 'pl' ? art.replace(/^ein/, 'kein') : art);
  if (c && !casesOpen(level).includes(c)) return false;
  if (formOpen) return true;
  return !!c && toks.length === 2 && normalize(toks[1]) === normalize(w.de) && (STANCE_ARTS as readonly string[]).includes(toks[0].toLowerCase());
}
const STANCE_ARTS = ['der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'einen', 'einem', 'einer', 'kein', 'keine', 'keinen', 'keinem', 'keiner'] as const;

/** 审查修订: sentences already shown in this fight (the monster's lines, sentences shown after answers). Until every
 *  word has 3 examples, these are not reused for a writing question. Set by makeQuestion, read by clozeQ. */
let seenNow: Set<string> = new Set();
/** 1.0.54 写的题用框里这句 (Lucas 2026-12-09): the sentence the monster is saying this turn (its lineKey), while it
 *  has not been shown whole yet. A writing question on its word takes it first, so one sentence is on screen. */
let preferNow = '';
const preferIt = (full: string) => !!preferNow && lineKey(full) === preferNow;
export const lineKey = (x: string) => x.replace(/\s+/g, ' ').replace(/[.!?…]+$/, '').trim().toLowerCase();

export function makeQuestion(s: GameState, b: Battle, move: Move, rng: Rng, skillId?: string, inPack = false, mates: Battle[] = []): Question {
  // 精英 2.0 三词合击: whatever the move, the elite's last blow is the combo sentence (a 药片 turn stays a 药片 turn).
  if (b.eliteCombo === 'due' && b.elite && move !== 'item') return comboQ(s, b);
  // A finisher or a skill takes the place of the question on the paper, whose sentence was read or heard a moment ago.
  const page = b.justShown;
  if (b.paper && (move === 'sentence' || move === 'skill')) b.justShown = [...(page ?? []), ...b.paper];
  const q = makeQuestionRaw(s, b, move, rng, skillId, inPack, mates);
  b.justShown = page;
  // (接句怪 shouted one half only, and a sentence to write from the Chinese is not there at all: both are still to be written.)
  const unsaid = q.type === 'saying' || (q.type === 'sentence' && !q.write);
  if (move === 'attack') b.paper = shownBy([unsaid ? undefined : lineOf(q), q.focus]);
  return dedefQ(s, (q.review && WORD_BY_ID[q.review]) || b.word, q);
}

/**
 * 德语释义界面规则 (1.0.12): a question about a word that shows its German definition (the page of a never-met word has it
 * too, see meetPage). In the de tier the Chinese clue of 看中文选德语 / 默写 / 句中默写 / 完形填空 is replaced by the definition (the sentence's Chinese comes
 * after answering) and a write prompt (默写 / 墨水风暴 / 句中默写) adds the first letter and letter count. A question that asks the meaning
 * (Chinese options) is left alone, so the definition never gives its answer away.
 */
export function dedefQ(s: Pick<GameState, 'settings'>, w: Word, q: Question): Question {
  const tier = defTier(w, s.settings);
  const def = defDe(w);
  if (tier === 'zh' || !def || q.keepZh || q.gram || q.echo || q.listen || q.say || q.mates?.length) return q;
  const out = q;
  if (tier !== 'de' || w.digit) return out;
  if (out.type === 'pickDe' && out.focus === w.zh) return { ...out, focus: def, defDe: def, zhHidden: w.zh };
  if (out.type === 'storm' && out.focus === zhWithPos(w)) return { ...out, focus: def, defDe: def, defHint: defHintLine(w), zhHidden: out.focus };
  // 1.0.12 sweep: 稳住·选冠词 shows the definition (the options are der/die/das, so nothing is given away). 拆词 keeps
  // its Chinese: its prompt spells the German word out, so the Chinese is only a gloss and a letter hint would be moot.
  if (out.type === 'steady' && out.focus === zhWithPos(w) && out.options?.every((o) => o === 'der' || o === 'die' || o === 'das')) return { ...out, focus: def, defDe: def, zhHidden: out.focus };
  if (out.type === 'typed' && !out.split && out.focus === zhWithPos(w)) return { ...out, focus: def, defDe: def, defHint: defHintLine(w), zhHidden: out.focus };
  if (out.type === 'cloze' && out.clozeZh && !out.pat && !out.write && out.prompt.endsWith(` · ${out.clozeZh}`)) {
    const writing = out.clozeMode !== 'pick' && !out.options?.length;
    const head = out.prompt.slice(0, -out.clozeZh.length - 3).replace('看整句中文，', '看释义，').replace('看中文，不看提示直接写', '看释义直接写');
    return { ...out, prompt: `${head} · 释义：${def}`, defDe: def, defHint: writing ? `原形 ${defHintLine(w)}` : undefined, zhHidden: out.clozeZh };
  }
  return out;
}

/** A question that may come next: its share next to the others of its layer; `first` = before all of them. */
interface Cand {
  q: Question;
  wt: number;
  first?: boolean;
}

/** After the word is written: how often another form of it comes when a sentence could come as well. */
const FORM_SHARE = 0.55;
/** Person questions without a sentence (「du ___（kaufen）」): at most this many in a fight, and only while none of the
 *  verb's own sentences gives a person form. */
const CONJ_MAX = 2;

/** Its own sentences as they are read; `mmh` = with its word swallowed, undefined where the word stands in it twice. */
function ownLines(w: Word): Array<{ de: string; zh: string; mmh?: string }> {
  const text = (x: string) => x.replace(/\s+/g, ' ').trim();
  if (isPattern(w)) return Array.from({ length: patCount(w) }, (_, i) => patLine(w, i)).filter((p): p is PatLine => !!p && !!p.zh).map((p) => ({ de: p.full, zh: p.zh, mmh: text(p.shown.replace(/___/g, '… mmh …')) }));
  return (EXAMPLES[w.id] ?? []).map(parse).filter((p): p is Parsed => !!p && !!p.zh).map((p) => ({
    de: text(`${p.before}${p.blank}${p.after}`),
    zh: p.zh,
    ...(showsWord(w, `${p.before} ${p.after}`) ? {} : { mmh: text(`${p.before}… mmh …${p.after}`) }),
  }));
}

/** The question wants the word as the list has it (a noun in the first case: ein Raum, mein Raum). */
const plainForm = (w: Word, q: Question): boolean => flat(q.answer) === flat(w.de) || formOf(w, q) === flat(fullForm(w));

/**
 * 一场里的出题顺序 (Lucas 2026-12-25; the four rules are in askOrder.ts): write the word → its other forms → sentences and
 * the grammar of its own sentences. `next` is null when the fight has nothing new left to ask. `again` is for that case
 * when the monster still stands: the last answer was wrong and only that question is left, or the hit did not land.
 */
function asker(s: GameState, b: Battle, move: Move, rng: Rng, skillId?: string, inPack = false, mates: Battle[] = []): { next: () => Question | null; again: () => Question; moreWhole: (head: string) => Question | null } {
  const w = b.word;
  /** The fight as it stands. `again` goes on with a copy in which less has been on screen. */
  const page = b;
  lookAt(b);
  const isNoun = hasArticleQuestion(w);
  const canType = has(s.level, 'typing');
  const canConj = w.pos === 'v' && conjOpen(s, w);
  const promptZh = w.digit ? w.digit : w.zh;
  const unmet = b.kind === 'new' && b.stage === 0;
  const missed = lastAsk(b)?.ok === false;
  const formLv = formLevel(s);
  const open = (p: Parsed) => dictSlotOpen(w, p.blank, formLv, p);
  /** 难题就是预告 (0.4): a charging monster, one that strikes several times and 铭刻 take the hardest of what may come. */
  const hard = move === 'inscribe' || b.intent?.kind === 'charge' || (b.intent?.kind === 'attack' && b.intent.hits > 1);
  /** German can be heard here (朗读 is on, the device has a voice): without it nothing is asked by ear alone. */
  const ears = s.settings.tts !== false && !b.deaf;
  /** 现在完成时: this turn its line shows the participle. */
  const ppShown = !!b.perfekt && !b.perfektRest && !!b.intent?.full;

  // ---- the questions ----
  const pickDe = (): Question => ({ type: 'pickDe', prompt: '选出对应的德语', focus: promptZh, options: shuffle(rng, [w.de, ...distractors(rng, w, 'de', 2)]), answer: w.de });
  // 审查 C3 (Lucas 11-26「按推荐」): hear the whole sentence and pick the German word.
  const listenDe = (): Question | null => {
    const ex = ears ? exampleOf(w, rng, (x) => !(b.justShown ?? []).includes(flat(x)) && !b.justHeard?.includes(flat(x))) : null;
    return ex ? { type: 'pickDe', prompt: '听整句，选出你听到的那个词', focus: '🔊 …', listen: ex, full: ex, options: shuffle(rng, [w.de, ...soundAlikes(rng, w, 2)]), answer: w.de } : null;
  };
  /** 介词秘境: its German definition says the preposition of this floor (sich mit etwas beschäftigen). */
  const defTells = b.gramDungeon?.kind === 'prep' && hasWords(defDe(w) ?? '', b.gramDungeon.floor);
  /** 看中文写 (nouns with the article). */
  const bareTyped = (): Question => ({ type: 'typed', prompt: isNoun ? '默写：带上冠词（der / die / das）' : '默写这个词', focus: zhWithPos(w), withArticle: isNoun, answer: fullForm(w), ...(defTells ? { keepZh: true } : {}) });
  const conj = (person: Person): Question => {
    const c = CONJ[w.de];
    return { type: 'conj', prompt: `写出变位：${PERSON_LABEL[person]} ___（${w.de}）`, focus: `${subjectOf(w.de, person)} … (${w.de})`, answer: c.forms[person], person, alts: c.alt?.[person] };
  };
  const plural = (): Question => ({ type: 'plural', prompt: '写出复数（带 die）', focus: `${fullForm(w)} → die …`, answer: w.pl!, alts: w.pl2 });
  /** 听整句，选出整句的意思: one of its own sentences by ear alone; the wrong meanings are its other sentences' first. It
   *  only stands between two tries at the same question. While the word is still to be written, the page keeps it swallowed
   *  (「… mmh …」). With no German voice the sentence is read. `again` = one asked before will do, `any` = also the one that
   *  was just read; `not` = an answer the sentence must not say. */
  const hearQ = (again = false, not: string[] = [], any = false): Question | null => {
    const hide = canType && !ownDone(b);
    // (A pattern that is a whole sentence: its Chinese is its name, which stands in every task.)
    const own = ownLines(w).filter((x) => (!hide || x.mmh) && x.zh !== w.zh && !not.some((a) => hasWords(x.de, a)));
    const ask = (x: { de: string; zh: string; mmh?: string }): Question => {
      const full = hide ? x.mmh! : x.de;
      return ears
        ? { type: 'pickZh', prompt: '听整句，选出整句的意思', focus: '🔊 …', listen: x.de, full, answer: x.zh }
        : { type: 'pickZh', prompt: `读这句${hide ? '（它的词听不清）' : ''}，选出整句的意思`, focus: full, full, answer: x.zh };
    };
    const left = own.filter((x) => (again || (newAsk(b, ask(x)) && !lineDone(b, flat(x.de)))) && (any || !justGave(b, ask(x))));
    if (!left.length) return null;
    // (All of them on the last page: rather one that was only said there, its word swallowed, than one that stands there whole.)
    const quiet = left.filter((y) => !onPage(page, flat(y.de))), from = quiet.length ? quiet : left;
    const x = from.find((y) => !seenNow.has(lineKey(y.de))) ?? pick(rng, from);
    const wrong = shuffle(rng, own.filter((y) => y.zh !== x.zh).map((y) => y.zh));
    for (let i = 0; i < 60 && wrong.length < 2; i++) {
      const o = pick(rng, ownLines(pick(rng, WORDS)).concat({ de: '', zh: '' })).zh;
      if (o && o !== x.zh && !wrong.includes(o) && Math.abs(o.length - x.zh.length) <= 6) wrong.push(o);
    }
    return { ...ask(x), options: shuffle(rng, [x.zh, ...wrong.slice(0, 2)]) };
  };
  /** Between two tries at the same question when the word has no other sentence. A word that was written is not picked. */
  const between = (): Question | null => hearQ() ?? (ownDone(b) ? null : [pickDe(), listenDe()].find((q): q is Question => !!q && newAsk(b, q)) ?? null);
  /** Shown whole, or said with only its own word swallowed: its order has been on screen. A 现在完成时 monster keeps saying
   *  its Perfekt sentence. */
  const heard = (full: string) => seenNow.has(lineKey(full)) || (b.saidLines ?? []).includes(lineKey(full)) || (!!b.perfekt && lineKey(perfektFull(PERFEKT[w.de])) === lineKey(full));
  /** The words given with a sentence, and which sentences come first (whole.ts). */
  const wholeCtx: WholeCtx = { level: s.level, met: (id) => !!s.words[id], seen: heard, rng };
  const finisher = move === 'sentence' ? '终结技：' : '';
  // Read the Chinese, write the whole sentence with this monster's noun on a frame (Ich möchte einen Tee.).
  const sentenceQ = (head = finisher): Question | null => {
    const pat = sentencePattern(s, b);
    if (!pat) return null;
    const extra = pat === 'nehme' ? '（也可以 zwei + 复数）' : '';
    const zh = SENTENCE_ZH[pat](w.digit ?? w.zh), answer = expectedSentence(w, pat);
    const q: Question = { type: 'sentence', prompt: `${head}看中文，写整句${extra}`, focus: SENTENCE_ZH[pat](slotMeaning(w, s.settings)), pattern: pat, answer, whole: asWhole(answer, zh, w, wholeCtx) };
    return dedefSentence(s, q, [w], zh);
  };
  /** One of the word's own sentences from the Chinese, with a connector or an opening to use when it has one. */
  const wholeQ = (x: Whole, head = finisher): Question => {
    const task = x.conj ? `用 ${x.conj} 写成一句话` : x.front ? `用「${x.front}」开头写整句` : '写整句';
    return dedefWhole(s, w, { type: 'sentence', prompt: `${head}看中文，${task}`, focus: x.zh, answer: x.answer, full: x.answer, whole: x });
  };
  /** One of its own sentences from the Chinese that this fight has not shown, or null. */
  const ownWhole = (head = ''): Question | null => {
    // A short one when the long ones have been on screen.
    for (const kind of s.level < WHOLE.full ? (['short'] as const) : (['zh', 'short'] as const)) {
      const x = pickWhole(w, kind, wholeCtx);
      const q = x && !heard(x.answer) ? wholeQ(x, head) : null;
      if (q && mayAsk(b, q)) return q;
    }
    return null;
  };
  /** 追写 (a weapon's 大词条, gearask.ts): one more sentence of its own that this fight has not shown, the kind written least
   *  first, else its word on a frame. */
  const moreWhole = (head: string): Question | null => {
    const kinds: WholeKind[] = s.level < WHOLE.full ? ['short'] : [...nextKinds(String(s.flags.wholeDone ?? '')), 'short'];
    for (const kind of kinds) {
      const x = pickWhole(w, kind, wholeCtx);
      const q = x && !heard(x.answer) ? wholeQ(x, head) : null;
      if (q && mayAsk(b, q)) return q;
    }
    const frame = sentenceQ(head);
    return frame && !heard(frame.answer!) && mayAsk(b, frame) ? frame : null;
  };
  /** 槽位造句 (2026-11-22): it asks, you answer with its word. The same form goes into every frame, so once a fight, and
   *  only while that form is still to be written (after einen Onkel no 「Was hast du?」). */
  const slotQ = (who = ''): Question | null => {
    if (!isNoun || (b.asks ?? []).some((a) => a.ok && a.k.startsWith('slot|'))) return null;
    const t = slotTask(w, rng, (p) => lastAsk(b)?.k !== `slot|${p}`);
    return t && { type: 'cloze', write: 'slot', slot: t, prompt: `${who}它问「${t.ask}」（${t.askZh}）用${who ? '它的词回答一整句' : '眼前这只怪的词回答'}，冠词和格要对`, focus: `${t.ask}  →  ${t.frame}`, answer: t.answer };
  };

  return { next, again, moreWhole };

  function next(): Question | null {
    // 告示怪 / 信件怪 (Lucas 2026-12-03): every question is the notice's own, whatever the move.
    if (b.letterMon && b.notice) {
      const q = noticeQ();
      if (q) return q;
    }
    if (move === 'skill') return skillQ();
    // 格位连锁: the same noun in another case.
    if (b.chainOffer && move === 'attack') {
      const c = chainQ(s, b, rng);
      if (c) return c;
    }
    // 直接叫名 (Lucas 2026-11-25): plain dictation, no hint, nouns with the article.
    if (b.direct && move === 'attack') return { ...bareTyped(), directName: true, prompt: b.challengeDirect ? `挑战怪 · 直接写：不看提示写出它${isNoun ? '（带冠词）' : ''}。写对一下打死（明天再写对就斩杀），写错不扣血、照常学` : `直接叫名：不看提示写出它${isNoun ? '（带冠词）' : ''}。写对就能斩杀，写错照常学、不罚` };
    // 隔空点名 (a weapon's 大词条): the name you called out on the map is the first answer.
    if (b.called && move === 'attack') return bareTyped();
    if (b.phrase) return phraseQ();
    if (move === 'sentence') return isPattern(w) ? patFinisher() : finisherQ();
    if (b.tutorial === 'loss') return lessonQ();
    if (b.elite) return eliteQ();
    // 盲听 (91): it opens with a sentence, its word is written by ear.
    const blind = b.finishOwn ? null : listenAsk('blind');
    if (blind) return blind;
    // The page of a new word says 「写它」: that comes first, also with a text to ask about or the steps of a 秘境 (there
    // without a sentence: the preposition would be in it).
    // (A finisher or a skill pressed first is not that question.)
    if (b.met && unmet && canType && !(b.asks ?? []).some((a) => a.ok || a.lv !== null) && !isPattern(w) && !b.pluralMon) {
      return b.gramDungeon ? { ...bareTyped(), firstWrite: true, prompt: `刚认识它，马上写一次：${bareTyped().prompt}` } : openQ();
    }
    // 文章群怪: what its text says first; then, for a new word not written yet, its meaning from the sentence it stands in (once).
    if (b.notice && !b.finishOwn) {
      const q = noticeQ();
      if (q) return q;
    }
    if (b.artCtx && unmet && !ownDone(b) && !(b.asks ?? []).some((a) => a.k === 'pickZh')) {
      return { type: 'pickZh', prompt: `文章群怪：按上下文推出 ${fullForm(w)} 的意思：「${b.artCtx}」`, focus: fullForm(w), options: shuffle(rng, [w.zh, ...distractors(rng, w, 'zh', 2)]), answer: w.zh };
    }
    if (b.gramDungeon) {
      const q = dungeonQ();
      if (q) return q;
      // Every step answered: nothing left. Only the one just missed is left: its own word in between, in a form that no
      // step had (er gleicht is not written into a sentence once more).
      const { kind, floor } = b.gramDungeon;
      if (dungeonTask(s, kind, floor, w, rng, 0)) {
        if (!missed) return null;
        const own = b.wrote || !canType ? null : takeNew(wordGaps(s, b).filter((x) => mayAsk(b, x)), rng);
        return own ?? between() ?? (canType ? writeWord() : null);
      }
    }
    // 听段怪 (34): the talk has its word in it, so the word is written first.
    const talk = ownDone(b) ? listenAsk('passage') : null;
    if (talk) return talk;
    if (isPattern(w)) return patternQ();
    if (!canType) return chooseQ();
    if (b.pluralMon) return crowdQ();
    if (!ownDone(b)) return openQ();
    // A new word that was only said aloud so far still has to be written once: last, when saying it lies a while back.
    const owed = firstWriteDue(s, b);
    if (owed && b.monster.hp <= 1) return openQ();
    return ownKindQ() ?? deeper() ?? (owed ? openQ() : null);
  }

  function again(): Question {
    const asks = b.asks ?? [], lost = new Set(asks.filter((a) => !a.ok).map((a) => a.k));
    const talk = [...lost].some((k) => /^gram\|(listen|blind)\|/.test(k)) ? { listenDone: false } : {};
    /** What was missed once more, with a hint. Its sentences may have been on screen; `off` = also on the last page. */
    const retry = (off: boolean, ear = true): Question | null => {
      b = { ...page, ...talk, asks: asks.filter((a) => a.ok), ...(off ? { justShown: [], justHeard: [], justSaid: undefined } : {}), shownLines: [], saidLines: [], gramAsked: 0, ...(page.notice ? { notice: { ...page.notice, last: undefined } } : {}) };
      lookAt(b);
      for (let i = 0; i < 8; i++) {
        const x = next() ?? (ear ? hearQ() : null);
        if (!x) continue; // (its grammar is drawn)
        if (lost.has(askKey(x))) return whisperOf(x, w);
        if (!off || !justGave(page, x)) return x;
      }
      return null;
    };
    // Its shield stopped a right answer and this part has nothing left: a form or a sentence that no part asks for.
    const more = b.elite && !missed && !isPattern(w) ? deeper() : null;
    if (more) return more;
    // One question by ear between two tries is enough. That one was missed too: back to what it stood between.
    if (missed && canType && /^(hear\||pickDe$|listenDe$)/.test(lastAsk(b)!.k)) {
      const q = retry(false, false);
      if (q) return q;
      b = page;
      lookAt(b);
    }
    const q = between() ?? (ownDone(b) && has(s.level, 'sentence') ? ownWhole() : null);
    if (q) return q;
    // Nothing stands between any more: only a missed one may come from the last page.
    const x = retry(false) ?? retry(true);
    if (x) return x;
    // (A word that was written is not written again.)
    const h = ownDone(b) ? hearQ(false, [], true) ?? hearQ(true, [], true) : null;
    return h && !lost.has(askKey(h)) ? h : whisperOf(h ?? (canType ? bareTyped() : pickDe()), w);
  }

  // ---- the word itself ----

  /** The first question on a word met before, and on a new one after its page: write it from memory. */
  function openQ(): Question {
    // 斩杀 (0.6.x): a verification fight opens with typing, no hint (nouns with the article).
    if (b.verify && !b.verifyDone) {
      // 回响抽查 (手机复习页教学评估 4): typed from the Chinese, no sentence, the same as on the phone.
      if (b.verify === 'recheck') return { ...bareTyped(), prompt: `回响抽查——不给句子，看中文写出它${isNoun ? '（带冠词）' : ''}` };
      const v = writeWord();
      return { ...v, prompt: `你昨天会写它——不看提示再写一次${isNoun ? '（带冠词）' : ''}${v.clozeZh ? ` · ${v.clozeZh}` : ''}` };
    }
    // C1 野怪出难题 (Lucas 2026-12-09「按推荐」): a known word in a C1 field goes straight to a form its sentence needs or to
    // a whole sentence of its own (c1.ts pays it ×C1_CFG.hardXpMult); 铭刻 skips the plain word in the same way.
    if ((c1Hard(b) || (move === 'inscribe' && !unmet)) && !missed) {
      const up = [...forms().filter((x) => x.q.dict), ...wholeCands()].filter((x) => qTier(x.q) === 2);
      const v = up.length ? weigh(up) : c1Hard(b) ? slotQ() : null;
      if (v) return v;
    }
    if (move === 'attack' && !b.qIndex && ears && s.words[w.id]?.write && !b.reviewMon && !b.challenge && fxIn(s, b, 'ear')) {
      const q = earQ();
      if (q) return q;
    }
    const v = writeWord();
    if (b.qIndex > 0) return v;
    // 复习怪 (rev 425): right brings it straight back to 归名.
    if (b.reviewMon) return { ...v, prompt: `复习怪（写对直接回到归名）· ${v.prompt}` };
    // 挑战怪 (rev 342): no hint — know it and you can cut it today.
    if (b.challenge && !b.challengeDirect) return { ...v, prompt: `挑战怪：比你高两级的词——看中文，不看提示直接写${isNoun ? '（带冠词）' : ''}${v.clozeZh ? ` · ${v.clozeZh}` : ''}` };
    return v;
  }

  /** 只听 (a weapon's 大词条): one of its sentences by ear alone, the word swallowed (「… mmh …」). Neither the sentence nor its
   *  Chinese is on the paper until it is answered. The word itself is never said: writing that down would be copying. */
  function earQ(): Question | null {
    const d = takeNew(dictAll(w, (p) => open(p) && earOpen(s, w, p)).filter((q) => mayAsk(b, q)), rng);
    const task = `只听：听它这句话，写出它含糊带过的那个词（${isNoun ? '带冠词，按句子变格' : '按句子变形'}）`;
    return d && { ...d, byEar: true, listen: d.focus.replace('___', ' … mmh … ').replace(/\s+/g, ' ').trim(), focus: '🔊 …', prompt: task };
  }

  /** The word from memory: in one of its sentences that this fight has not shown (a new word only as the list has it),
   *  else from the Chinese; after a miss in another sentence. A word never written right gets its first letter after one
   *  miss, the word itself after two. */
  function writeWord(): Question {
    const last = lastAsk(b)?.k;
    const other = (q: Question): boolean => askKey(q) !== last;
    const all = dictAll(w, (p) => open(p) && (!isNoun || !!w.plOnly || !pluralSlot(w, p))).filter(other);
    const old = all.filter((q) => !justGave(b, q));
    // (Der ___ ist schnell vorbei. would leave der Vormittag on the page, the very answer that is still open.)
    const base = isNoun ? clozeQ(s, w, rng, 'base') : null;
    const bare = base && !` ${flat(base.full)} `.includes(` ${flat(fullForm(w))} `) ? base : null;
    const gaps = wordGaps(s, b).filter(other), plain = last !== 'typed' ? bareTyped() : null;
    const v =
      // (Its text said eine Elfe: die Elfe comes first.)
      takeNew(gaps.filter((q) => !justGave(b, q)), rng) ??
      (plain && !justGave(b, plain) ? plain : null) ??
      takeNew(gaps, rng) ??
      plain ??
      takeNew(all, rng) ??
      (old.length ? pick(rng, old) : null) ??
      (bare && bare.clozeMode === 'base' && mayAsk(b, bare) ? bare : null) ??
      between() ??
      // Nothing stands between any more: the same again, with a hint.
      (missed && last === 'typed' ? whisperOf(bareTyped(), w) : bareTyped());
    const p = s.words[w.id];
    if (p?.write || p?.retired || p?.placed || v.options) return v;
    const miss = b.firstWriteMiss ?? 0;
    const head = miss ? '再写一次' : isPreviewed(s, w.id) ? '手机上预习过它，直接写' : unmet ? '刚认识它，马上写一次' : '上一场没来得及写它，这场先写一次';
    const first: Question = { ...v, firstWrite: true, prompt: `${head}：${v.prompt}` };
    if (miss >= 2) return { ...first, whisper: v.answer, whispered: true, prompt: `${head}：照着写一遍 ${v.answer}${v.clozeZh ? ` · ${v.clozeZh}` : ''}` };
    return miss ? whisperOf(first, w) : first;
  }

  /** Before typing opens (Lv1), and in the 认 part of an elite: each choice once. */
  function chooseQ(): Question | null {
    const gapDone = canType || (b.asks ?? []).some((a) => a.ok && a.k.startsWith('pick|'));
    // (A sentence that was on the last page is not the next gap.)
    const gaps = gapDone ? [] : Array.from({ length: 8 }, () => clozeQ(s, w, rng, 'pick'));
    return [pickDe(), listenDe(), ...gaps].find((q): q is Question => !!q && newAsk(b, q) && !justGave(b, q)) ?? null;
  }

  /** 复数怪: die Äpfel, then the plural in a sentence that wants it in another case. */
  function crowdQ(): Question | null {
    const inLine = () => takeNew(dictAll(w, (p) => pluralSlot(w, p) && open(p)).filter((q) => mayAsk(b, q)), rng);
    if (ownDone(b)) return inLine();
    const q = plural();
    return newAsk(b, q) ? q : inLine() ?? between() ?? q;
  }

  // ---- one layer deeper ----

  function deeper(): Question | null {
    const two = floorOf(b) < 3 ? forms() : [];
    const three = sentences();
    const first = [...two, ...three].find((x) => x.first);
    if (first) return first.q;
    if (!two.length && !three.length) return null;
    const q = hard ? hardest([...two, ...three]) : weigh(!three.length || (two.length && rng() < FORM_SHARE) ? two : three);
    const last = lastAsk(b);
    return last?.ok && last.lv === 1 && two.some((x) => x.q === q) ? { ...q, prompt: `写对了它，再深一层：${q.prompt}` } : q;
  }

  /** 变形: the forms its own sentences want, the plural, the participle, the pronoun; a person form alone only when no
   *  sentence of its own has one. */
  function forms(): Cand[] {
    const out: Cand[] = [];
    const add = (q: Question | null, wt: number, first = false) => {
      if (q && mayAsk(b, q) && !(ppShown && flat(q.answer) === flat(PERFEKT[w.de]?.pp))) out.push({ q, wt, first });
    };
    const persons = personForms(s, w);
    const gaps = formGaps(s, b);
    add(takeNew(gaps, rng), 3);
    if (isNoun && w.pl && w.pl !== '-' && !w.plOnly && has(s.level, 'plural')) add(plural(), (s.words[w.id]?.plOk ?? 0) < CONFIG.phase.pluralRetire ? 2 : 0.7, b.pluralDue);
    if (w.pos === 'v' && ppOpen(s.level, w)) add(ppQ(w), 2);
    if (canConj && !gaps.some((q) => persons.has(flat(q.answer))) && (b.asks ?? []).filter((a) => a.k.startsWith('conj|')).length < CONJ_MAX) {
      // Strong verbs: ask the forms that change (du, er) more often. wir and sie are the word itself.
      const c = CONJ[w.de];
      const pool: Person[] = c.strong ? ['du', 'du', 'er', 'er', 'ich', 'ihr'] : ['ich', 'du', 'er', 'ihr'];
      const ok = askable(w.de, pool).filter((p) => flat(c.forms[p]) !== flat(w.de) && mayAsk(b, conj(p)));
      if (ok.length) add(conj(pick(rng, ok)), 2);
    }
    if (isNoun && s.level >= CONFIG.phase.accFrom) {
      const pr = pronounClozes(w).map((p): Question => ({ type: 'cloze', pron: true, prompt: `代词：把名词换成 ihn / sie / es · ${p.zh}`, focus: p.shown, answer: p.answer, clozeMode: 'form', full: p.full, clozeZh: p.zh })).filter((q) => mayAsk(b, q));
      if (pr.length) add(pick(rng, pr), 0.6);
    }
    return out;
  }

  /** 句子: finishing its shouted half, the grammar of its own sentences, 介词空, 槽位造句, 排句, 回音. */
  function sentences(): Cand[] {
    if (sayingDue(s, b, inPack)) return [{ q: sayingQuestion(s, b.saying!, rng), wt: 1, first: true }];
    const out: Cand[] = [];
    // (What a 改写怪 still wants rewritten is not shown by a gap in it.)
    const pending = new Set(rewritesLeft(b).map((t) => lineKey(t.full!)));
    const ok = (t: GramTask) => !(t.full && pending.has(lineKey(t.full))) && mayAsk(b, gramQuestion(t));
    if ((b.gramAsked ?? 0) < GRAM_CFG.perFight) {
      const g = pickGramAsk(s, gramOwn(s, w, rng, ok), rng);
      if (g) out.push({ q: gramQuestion(g.task, g.board), wt: unmet ? 1.5 : 3, first: !!g.board });
    }
    const pb = prepBlankTask(s, w, rng, (full) => seenNow.has(lineKey(full)), ok);
    if (pb) out.push({ q: gramQuestion(pb, boardDue(s, pb.sys)), wt: 1.5 });
    const slot = has(s.level, 'slot') ? slotQ() : null;
    if (slot && mayAsk(b, slot)) out.push({ q: slot, wt: 2 });
    if (has(s.level, 'wordOrder')) {
      const order = (answer: string, prompt = '', focus = ''): Question => ({ type: 'cloze', write: 'order', prompt, focus, answer, full: answer });
      const t = orderTask(w, rng, (full) => !heard(full) && mayAsk(b, order(full)));
      if (t) out.push({ q: order(t.answer, `排句：用「${t.first}」开头，把词块排成一句，打出整句 · ${t.zh}`, t.shown.join('  /  ')), wt: 2 });
    }
    // 回音怪 (2026-11-23): a word with a minimal-pair partner sometimes asks the pair (rolled when the fight starts).
    if (b.echoPair && !b.echoDone && ears) out.push({ q: echoQ(b.echoPair, '回音怪'), wt: 3 });
    if (c1Hard(b)) out.push(...wholeCands());
    return out;
  }

  function wholeCands(): Cand[] {
    const q = has(s.level, 'sentence') ? ownWhole(c1Hard(b) ? 'C1 · ' : '') : null;
    return q ? [{ q, wt: 2 }] : [];
  }

  function echoQ(t: EchoTask, who: string): Question {
    const options = echoOptions(t, rng);
    return { type: 'pickDe', echo: t, prompt: `${who}：${options.join(' 还是 ')}？`, focus: t.target, options, answer: t.target };
  }

  function weigh(xs: Cand[]): Question {
    let r = rng() * xs.reduce((n, x) => n + x.wt, 0);
    for (const x of xs) if ((r -= x.wt) < 0) return x.q;
    return xs[xs.length - 1].q;
  }

  function hardest(xs: Cand[]): Question {
    const top = Math.max(...xs.map((x) => qTier(x.q)));
    return weigh(xs.filter((x) => qTier(x.q) === top));
  }

  // ---- monsters with questions of their own ----

  /** A whole sentence written right in this fight had it in it (终结技: Achte auf die Rechtschreibung!). */
  function wroteIt(x: string): boolean {
    return (b.asks ?? []).some((a) => a.ok && !a.slip && a.k.startsWith('whole|') && hasWords(a.k.slice(6), flat(x)));
  }

  /** The first of several draws that is new to the fight. */
  function draw(gen: () => GramTask | null, board = true): Question | null {
    for (let i = 0; i < 12; i++) {
      const t = gen();
      if (!t) return null;
      const q = gramQuestion(t, board ? boardDue(s, t.sys) : null);
      if (newAsk(b, q) && (q.gram!.lock ? !wroteIt(q.answer!) && !readOff(q) : !justGave(b, q))) return q;
    }
    return null;
  }

  /** The sentence of this lock was the 终结技 a moment ago and stands whole on its page, with a slip, a miss or the player's own
   *  words beside it. */
  function readOff(lock: Question): boolean {
    return !!lastAsk(b)?.k.startsWith('whole|') && justGave(b, lock);
  }

  /** The questions not asked yet, in order; then the missed ones, the oldest first. One just missed waits while its
   *  monster has a word of its own to ask (a letter has none). */
  function noticeQ(): Question | null {
    const n = noticeById(b.notice!.id);
    const at = b.notice!;
    const i = n && at.i < n.qs.length ? at.i : at.wrong?.[0];
    if (!n || i === undefined || (i === at.last && !b.letterMon)) return null;
    return gramQuestion(noticeTask(n, i, rng));
  }

  /** 秘境: its steps in order; one just missed waits for the others. Not the locks of a 锁链怪: they stand in one sentence and
   *  each shows what the one before asked, so a missed lock is tried again before the next, with something in between that
   *  doesn't say it. The same for one that could be read off the last page. */
  function dungeonQ(): Question | null {
    const { kind, floor } = b.gramDungeon!;
    for (let step = 0; step < 3; step++) {
      let stuck: Question | null = null;
      const q = draw(() => {
        const t = dungeonTask(s, kind, floor, w, rng, step);
        const lock = t?.lock ? gramQuestion(t) : null;
        if (lock && ((missed && askKey(lock) === lastAsk(b)?.k) || (!wroteIt(lock.answer!) && readOff(lock)))) stuck = lock;
        return t;
      });
      if (q) return q;
      if (stuck) return aside(stuck);
    }
    return null;
  }

  /** Between two tries at a lock: the verb itself while it is still to be written, else a sentence by ear, neither with the
   *  answer in it. With neither, the lock again with a hint. */
  function aside(lock: Question): Question {
    const own = canType && !b.wrote ? bareTyped() : null;
    const clue = own && `${own.answer} ${hidesZh(w, s.settings) && !own.keepZh ? defDe(w) ?? '' : ''}`; // (sich freuen: lock 1 is sich)
    return (own && !hasWords(clue!, lock.answer!) ? own : hearQ(false, [lock.answer!])) ?? whisperOf(lock, w);
  }
  /** What the steps of a 秘境 still ask for: no sentence that a skill brings may say it. */
  function stepsLeft(): string[] {
    if (!b.gramDungeon) return [];
    const { kind, floor } = b.gramDungeon;
    return [0, 1, 2].flatMap((step) => {
      const t = dungeonTask(s, kind, floor, w, rng, step);
      return t && !askedRight(b, askKey(gramQuestion(t))) && !wroteIt(t.answer) ? [t.answer] : [];
    });
  }

  /** 听段题 / 盲听, once a fight. */
  function listenAsk(kind: 'passage' | 'blind'): Question | null {
    if (b.listenMon !== kind || b.listenDone || !ears) return null;
    const p = kind === 'passage' ? passageFor(w) : null, line = kind === 'blind' ? blindLine(w, rng, (full) => !lineDone(b, flat(full)) && !onPage(b, flat(full))) : null;
    const t = p ? passageTask(p, rng) : line ? blindTask(w, line) : null;
    return t && { ...gramQuestion(t), listen: t.full };
  }

  /** 镜像怪, 发音怪, 结构魔, B2 怪种: once their word is written, their own kind (the last two every other question). */
  function ownKindQ(): Question | null {
    if (b.pronMon && ears) {
      for (let i = 0; i < 8; i++) {
        const t = echoTask(s, w, rng, PRON_MON.cats);
        const q = t && echoQ(t, '发音怪');
        if (q && newAsk(b, q)) return q;
      }
      return null;
    }
    if (b.mirror) return draw(() => mirrorTask(w, rng, s.level));
    const kind = b.b2Mon;
    const tasks = b.structMon ? structTasks(w) : rewritesLeft(b);
    const own = kind && kind !== 'rewrite' ? draw(() => b2Task(s, w, rng, kind), false) : tasks.length ? draw(() => pick(rng, tasks), false) : null;
    return own && lastAsk(b)?.lv === null ? deeper() ?? own : own;
  }

  /** 剧情必败战 (Lv4): easy choices by turns, never the same twice running. */
  function lessonQ(): Question {
    const article: Question | null = isNoun ? { type: 'article', prompt: '选对冠词', focus: w.de, options: ['der', 'die', 'das'], answer: w.art!, alts: w.art2 } : null;
    const qs = [article, pickDe(), listenDe()].filter((q): q is Question => !!q);
    return qs[b.qIndex % qs.length];
  }

  /** 残句 (0.5): finish the half, pick its meaning, write it whole, whatever the move. A missed half comes back once the
   *  meaning was asked, a missed whole after the half; writing it whole ends it. */
  function phraseQ(): Question {
    const x = b.phrase!;
    const asks = b.asks ?? [];
    const last = lastAsk(b);
    const tried = (k: string) => asks.some((a) => a.k === k);
    const whole = (k: string) => k !== 'saying' && k !== 'pickZh';
    if (!tried('saying') || (last && !last.ok && whole(last.k)) || (last?.k === 'pickZh' && !askedRight(b, 'saying'))) {
      // No Chinese here: the next step asks for the meaning.
      const q = sayingQuestion(s, { ...x, cardId: undefined }, rng);
      return { ...q, prompt: `残句 1/3：它只喊了上半句，${q.options ? '选出' : '打出'}下半句` };
    }
    if (!tried('pickZh')) {
      const others = shuffle(rng, SAYINGS.filter((o) => o.zh !== x.zh).map((o) => o.zh)).slice(0, 2);
      return { type: 'pickZh', prompt: '残句 2/3：它把整句喊出来了，选出意思', focus: `${x.a} ${x.b}`, options: shuffle(rng, [x.zh, ...others]), answer: x.zh };
    }
    return { type: 'sentence', prompt: '残句 3/3：看中文，写出整句', focus: x.zh, answer: `${x.a} ${x.b}` };
  }

  // ---- 场景精英 ----

  /** Each part asks every question once (Lucas 2026-12-25: write first, no choices): ① 写 the word from memory, by ear or
   *  from its letters; ② 用 the word, its forms and its sentences; ③ 造句 two of its forms, then a sentence of your own.
   *  Nothing new left ends the part. */
  function eliteQ(): Question | null {
    const { seg } = b.elite!;
    const rule = b.elite!.rule === 'echo' && !ears ? null : b.elite!.rule ?? null;
    if (!canType) return chooseQ();
    if (seg === 0) {
      if (ownDone(b)) return null;
      const letters = rule === 'scramble' ? scrambledQ() : null;
      if (letters) return newAsk(b, letters) ? letters : missed ? between() : null;
      return (rule === 'echo' && echoedQ()) || writeWord();
    }
    const ruled = rule === 'shift' ? shiftedQ() : rule === 'echo' ? echoedQ() : rule === 'syn' && seg === 1 && !ownDone(b) ? synQ() : null;
    if (ruled) return ruled;
    // 反问者: its question has the word written, with its article; after that it would only be the same again.
    const asks = rule === 'ask' && seg === 2 ? slotQ('反问者：') : null;
    if (!ownDone(b)) return asks && !missed ? asks : writeWord();
    if (seg === 1) return deeper();
    // ③ 写 (rev 425/459): rule-checked here; from level 10 a logged-in player's sentence also goes to the AI teacher.
    const more = [asks && mayAsk(b, asks) ? asks : null, ...((b.asks ?? []).filter((a) => a.ok && a.lv === 2).length < 2 && floorOf(b) < 3 ? forms().map((x) => x.q) : []), composeQ(s, w)];
    return more.find((q): q is Question => !!q && newAsk(b, q)) ?? null;
  }

  // 精英 2.0 规则 (1.0.79, src/core/eliteRules.ts). 护盾 asks nothing of its own: the article is asked on the stance.
  /** 变形者: the form the sentence needs — case and article for a noun, the person form for a verb. */
  function shiftedQ(): Question | null {
    const fs = floorOf(b) < 3 ? forms().map((x) => x.q) : [];
    const q = fs.find((x) => x.type === 'conj' || (x.dict && x.clozeMode === 'form')) ?? fs.find((x) => x.dict);
    return q ? { ...q, prompt: `变形者：${q.prompt}` } : null;
  }
  /** 回声: hear the sentence, type its word as the sentence has it; nothing to read (the plate still says which word). */
  function echoedQ(): Question | null {
    const d = takeNew(dictAll(w, open).filter((q) => mayAsk(b, q)), rng);
    return d && { ...d, listen: d.full, clozeZh: undefined, focus: '🔊 …', prompt: `回声：只听不看。听它喊出的句子，打出你听到的它的词（按句子里的样子${isNoun ? '，带冠词' : ''}）` };
  }
  /** 碎名: the letters of its name, shuffled; spell it back (the letters are shown, so this is 认得, not 会写). */
  function scrambledQ(): Question | null {
    const letters = [...w.de.toLowerCase()];
    if (letters.length < 4) return null;
    let mixed = shuffle(rng, letters);
    for (let i = 0; i < 6 && mixed.join('') === letters.join(''); i++) mixed = shuffle(rng, letters);
    if (mixed.join('') === letters.join('')) return null;
    return { type: 'typed', scrambled: true, prompt: `碎名：它的名字碎了，把字母拼回原词打出来${isNoun ? '（带冠词）' : ''}`, focus: `${mixed.join(' ')}  ·  ${w.zh}`, withArticle: isNoun, answer: fullForm(w) };
  }
  /** 近义影: it shows up as a near-synonym; write the word itself. */
  function synQ(): Question | null {
    const ss = synonymsOf(w, true);
    const q: Question | null = ss.length ? { type: 'typed', prompt: `近义影：它装成近义词的样子。写出它本人${isNoun ? '（带冠词）' : ''}，别写成近义词`, focus: `${ss.slice(0, 2).map((x) => fullForm(x)).join(' / ')}  ≈  ？  ·  ${w.zh}`, withArticle: isNoun, answer: fullForm(w) } : null;
    return q && newAsk(b, q) ? q : null;
  }

  // ---- 句型怪 (Lucas 2026-11-27 选 1; src/core/satzmuster.ts) ----

  function patWords(p: PatLine): Question {
    const head = b.verify && !b.verifyDone ? '不看提示再写一次 · ' : b.challenge ? '挑战怪 · ' : '';
    const n = p.blanks.length;
    const q = { type: 'cloze' as const, pat: true, focus: p.shown, full: p.full, clozeZh: p.zh };
    return canType
      ? { ...q, clozeMode: 'base', prompt: `${head}句型怪：${n > 1 ? `按顺序打出 ${n} 个空里的词` : '打出空里的关键词'} · ${p.zh}`, answer: p.answer }
      : { ...q, clozeMode: 'pick', prompt: `句型怪：选出填进空里的关键词 · ${p.zh}`, answer: optionText(p), options: patOptions(w, p, rng) };
  }
  /** The key words once (after a miss in another sentence), then its other sentences whole, from the Chinese. */
  function patternQ(): Question | null {
    const lines = patLines(s, b);
    if (!patDone(b)) {
      // (After a finisher that missed, its sentence stands on the page: another one, the one it is saying.)
      const open = lines.map(patWords).filter((q) => newAsk(b, q));
      return open.find((q) => !onPage(page, flat(q.full))) ?? open[0] ?? null;
    }
    if (!has(s.level, 'sentence')) return null;
    const whole = lines.map((p): Question => ({ type: 'sentence', pat: true, patKeys: p.blanks, prompt: '句型怪：看中文写出整句（关键词齐全、顺序对就算对）', focus: p.zh, answer: p.full, full: p.full })).filter((q) => mayAsk(b, q));
    // One already on screen in this fight is not asked, unless it is the one that was missed.
    return whole.find((q) => !seenNow.has(lineKey(q.full!)) || (b.asks ?? []).some((a) => a.k === askKey(q))) ?? null;
  }
  // 终结技: write the whole example from the Chinese.
  function patFinisher(): Question | null {
    const lines = patLines(s, b);
    const p = lines.find((x) => !seenNow.has(lineKey(x.full))) ?? lines.find((x) => mayAsk(b, { type: 'sentence', prompt: '', focus: '', answer: x.full })) ?? lines[0];
    if (!p) return null;
    const big = has(s.level, 'ultimate') && !b.ultUsed;
    const { right, near } = CONFIG.ultimate;
    return { type: 'sentence', pat: true, patKeys: p.blanks, big, prompt: `${big ? '终极技能' : '终结技'} · 句型：看中文，写出整句${big ? `。写对 ×${right}，有小错 ×${near}` : ''}`, focus: p.zh, answer: p.full, full: p.full };
  }

  // ---- 技能池 (游戏设计 十): every skill asks a layer of the target's own word that the plain attack doesn't. ----

  function skillQ(): Question {
    const id = ((skillId as PoolId) && POOL[skillId as PoolId] ? skillId : combatSkills(s).find((x) => poolReady(s, b, x)) ?? 'storm') as PoolId;
    // (Its key words are not asked twice: with no sentence left to write, one by ear.)
    if (isPattern(w)) return { ...(patternQ() ?? hearQ() ?? hearQ(true, [], true) ?? patWords(patLines(s, b)[0])), pool: id };
    if (id === 'steady') {
      const tip = '答对，接下来 2 次答错不扣血、不断连击（答错只保 1 次）';
      // Nothing German on screen, and no article that this fight has shown or that was written already.
      if (isNoun && !b.wrote && !b.artSeen && !b.phaseOwn) return { type: 'steady', pool: id, prompt: `稳住：选对它的冠词。${tip}`, focus: zhWithPos(w), options: ['der', 'die', 'das'], answer: w.art!, alts: w.art2 };
      // (Its own meaning would leave the word on the page while it is still to be written; it is not picked twice.)
      const not = stepsLeft();
      // (Rather the sentence it just said with its word swallowed than one picked right before.)
      const said = hearQ(false, not, true);
      const h = hearQ(false, not) ?? (said && !onPage(b, lineOf(said)) ? said : null) ?? hearQ(true, not) ?? (ownDone(b) && !askedRight(b, 'skill|steady') ? null : hearQ(true, not, true));
      if (h) return { ...h, type: 'steady', pool: id, prompt: `稳住：${h.prompt}。${tip}` };
      // A fixed phrase has no sentence around it: by ear while it is still to be written.
      const hide = ears && canType && !ownDone(b);
      return { type: 'steady', pool: id, prompt: `稳住：${hide ? '听它，选出意思' : '选出它的意思'}。${tip}`, focus: hide ? '🔊 …' : fullForm(w), ...(hide ? { listen: fullForm(w), full: '… mmh …' } : {}), options: shuffle(rng, [w.zh, ...distractors(rng, w, 'zh', 2)]), answer: w.zh };
    }
    if (id === 'split') {
      const t = splitOf(w)!;
      return { type: 'typed', pool: id, split: t, prompt: t.prompt, focus: zhWithPos(w), answer: t.answer };
    }
    if (id === 'colloc') {
      const c = collocOf(w)!;
      const shown = c.ex.replace(new RegExp(`\\b${c.prep}\\b`, 'i'), '___');
      return { type: 'typed', pool: id, prompt: `搭配：${c.combo.split(' ')[0]} 后面跟哪个介词？（${c.zh}）`, focus: `${shown}\n（${c.exZh}）`, answer: c.prep };
    }
    if (id === 'seal') {
      // 格之封印: the word put into a short sentence that needs a case or person form, one not written yet if there is one.
      const more = '（写对：伤害 ×1.4，破甲 3 下）';
      const not = stepsLeft(), quiet = (q: Question) => !not.some((a) => hasWords(q.full ?? q.answer ?? '', a));
      const form = forms().find(({ q }) => (q.dict || q.type === 'conj') && quiet(q))?.q ?? (hasExamples(w) && !not.length ? clozeQ(s, w, rng, 'form') : null);
      if (form) return { ...form, pool: id, prompt: `格之封印：${form.prompt}${more}` };
      return { ...bareTyped(), pool: id, prompt: `格之封印：默写${isNoun ? '（带冠词）' : ''}${more}` };
    }
    if (id === 'dictate') {
      const not = stepsLeft();
      const all = dictAll(w, open).filter((q) => !not.some((a) => hasWords(q.full ?? '', a)));
      const d = takeNew(all.filter((q) => mayAsk(b, q)), rng) ?? takeNew(all, rng);
      if (d && ears) return { ...d, pool: id, listen: d.full, clozeZh: undefined, prompt: '听写：听它喊出的句子，打出被挖掉的词（不给中文）' };
      if (d) return { ...d, pool: id };
      return { ...bareTyped(), pool: id, listen: w.de, prompt: '听写：听它喊出的词，打出来' };
    }
    const not = stepsLeft(), forms3 = stormForms(s.level, w, canConj, (x) => not.some((a) => hasWords(x, a)));
    return { type: 'storm', pool: 'storm', prompt: `墨水风暴：连写这只怪的词的 ${forms3.length} 种形式，写错一个就停（每写对一个伤害 +50%）`, focus: zhWithPos(w), boxes: forms3.map((f) => f.label), forms: forms3, answer: forms3.map((f) => f.answer).join(' · '), word: w };
  }

  // ---- 终结技 ----

  /** 终结技 (0.4) spends the whole bar on a sentence with this monster's word; every word has one. It grows with the level
   *  (游戏设计 六「终结技写句子」, 1.0.115): a short sentence first, on a frame or from the word's examples; from 30 a full
   *  one, alone, with a given connector or with a given opening. From 30 the first of a fight is 终极技能 (×3); from 97
   *  that one is a sentence or a short text of your own. */
  function finisherQ(): Question {
    const big = has(s.level, 'ultimate') && !b.ultUsed;
    if (big && s.level >= ULT97.from && s.owner) {
      const own = ownTextQ();
      if (own) return own;
    }
    const frame = s.level < WHOLE.full ? sentenceQ() : null;
    const q = (big ? null : undQ() ?? linkQ()) ?? (frame && mayAsk(b, frame) ? frame : null) ?? fullQ();
    const { right, near } = CONFIG.ultimate;
    return big ? { ...q, big, prompt: `${q.prompt.replace('终结技', '终极技能')}。写对 ×${right}，有小错 ×${near}` } : q;
  }

  /** One of its own sentences, not the one that stands on the last page or was written whole already; else a frame. That one
   *  again only for a word that has nothing else. */
  function fullQ(): Question {
    const kinds = nextKinds(String(s.flags.wholeDone ?? ''));
    const given = (answer: string) => !mayAsk(b, { type: 'sentence', prompt: '', focus: '', answer });
    const x = wholeFor(w, kinds, { ...wholeCtx, given });
    if (x) return wholeQ(x);
    const frame = sentenceQ();
    if (frame && mayAsk(b, frame)) return frame;
    // Else one it has shouted half of a moment ago, then one of the last page, last of all one written whole.
    const but = (out: (full: string) => boolean) => wholeFor(w, kinds, { ...wholeCtx, given: (answer) => out(flat(answer)) });
    const old = but((full) => lineDone(b, full) || onPage(b, full)) ?? but((full) => lineDone(b, full)) ?? but(() => false);
    return old ? wholeQ(old) : frame ?? wholeQ(templateWhole());
  }

  function templateWhole(): Whole {
    const t = wholeSentence(w, rng);
    return asWhole(t.answer, t.zh, w, wholeCtx);
  }

  /** 97: 提示词造句 with two words you know, or now and then a 小段落 on a connector. Logged in only: the AI reads it. */
  function ownTextQ(): Question | null {
    const { full, target } = ULT97;
    const own = hidesZh(w, s.settings) ? slotMeaning(w, s.settings) : plateZh(w);
    if (rng() < ULT97.text) {
      const [link, zh] = pick(rng, TEXT_LINKS[s.level >= 121 ? 'B2' : 'B1']);
      const prompt = `终极技能 · 小段落：写两三句话，用上它的词，并用 ${link}（${zh}）连起来。写对 ×${full} 加横扫，有小错 ×${target}`;
      return dedefSentence(s, { type: 'sentence', prompt, focus: `${own} + ${link}`, answer: '', prompt97: { hints: [], link } }, [w], `${plateZh(w)} + ${link}`);
    }
    const hints = ult97Hints(s, w, rng);
    if (hints.length < 2) return null;
    const mates = hints.map((id) => WORD_BY_ID[id]);
    const prompt = `终极技能 · 提示词造句：用这三个词写一句话。写对 ×${full} 加横扫；有小错，或者只用上第一个词，×${target}`;
    return dedefSentence(
      s,
      { type: 'sentence', prompt, focus: [own, ...mates.map((x) => slotMeaning(x, s.settings))].join(' + '), answer: '', prompt97: { hints } },
      [w, ...mates],
      [plateZh(w), ...mates.map((x) => x.zh)].join(' + '),
    );
  }

  /** und (0.5, 13): in a pack one sentence can name a second monster, and hits both. */
  function undQ(): Question | null {
    const fin = has(s.level, 'und') ? sentenceQ() : null;
    if (!fin?.pattern || !(['moechte', 'brauche', 'suche', 'habe', 'nehme'] as Pattern[]).includes(fin.pattern)) return null;
    const pat = fin.pattern;
    // (A mate whose page was not read yet is not asked for by name.)
    const mate = mates.find((o) => o !== b && !o.outcome && !!o.word.art && o.word.id !== w.id && !meetDue(s, o) && sentenceTags(o.word).includes(pat));
    if (!mate) return null;
    const lead = PATTERNS[pat].lead;
    const objOf = (x: Word) => expectedSentence(x, pat).slice(lead.length + 1).replace(/[.?]$/, '');
    const und = (x: (y: Word) => string) => SENTENCE_ZH[pat](x(w)).replace(/。.*$/, `，还有${pat === 'suche' ? '那个' : '一个'}${x(mate.word)}。`);
    const uq: Question = {
      type: 'sentence',
      prompt: '终结技 · und：看中文，一句话说出两只怪，两只都挨打',
      focus: und((y) => slotMeaning(y, s.settings)),
      pattern: pat,
      answer: `${lead} ${objOf(w)} und ${objOf(mate.word)}.`,
      undWord: mate.word,
    };
    return dedefSentence(s, uq, [w, mate.word], und((y) => y.digit ?? y.zh));
  }

  /** 连句 (2026-11-22): two short sentences joined into one (und / oder / aber / denn; later weil / dass / wenn, verb to
   *  the end). From 30 on the connector comes with the Chinese alone (whole.ts). */
  function linkQ(): Question | null {
    // (Its word stands in the two sentences: not before it was written.)
    if (!has(s.level, 'link') || s.level >= WHOLE.full || b.tutorial || !ownDone(b) || rng() >= WRITE_CHANCE.link) return null;
    const r = linkTask(w, rng, has(s.level, 'linkSub'));
    if (!r) return null;
    const tip = ['weil', 'dass', 'wenn'].includes(r.conj) ? '（动词放到句末）' : r.conj === 'aber' || r.conj === 'denn' ? '（前面加逗号）' : '';
    return { type: 'sentence', write: 'link', link: r, prompt: `终结技 · 连句：用 ${r.conj} 把两句连成一句${tip} · ${r.zh}`, focus: `${r.a}  +  ${r.b}`, answer: r.answer };
  }
}

/** 句型怪: its sentences, the one for the key words first; the one its page showed comes last. */
function patLines(s: GameState, b: Battle): PatLine[] {
  const from = (b.patK ?? 0) + (b.met || meetDue(s, b) ? 1 : 0);
  return Array.from({ length: patCount(b.word) }, (_, i) => patLine(b.word, from + i)).filter((p): p is PatLine => !!p);
}

/** Its key words were written (or, before typing opens, picked) right in this fight, alone or in a whole sentence. */
const patDone = (b: Battle) => (b.asks ?? []).some((a) => a.ok && /^(pat|pick|whole)\|/.test(a.k));

/** The sentence whose key words come next: after a miss another one. Null once they are done. */
function patNext(s: GameState, b: Battle): PatLine | null {
  if (patDone(b)) return null;
  const last = lastAsk(b)?.k.split('|')[1];
  const lines = patLines(s, b);
  return lines.find((p) => flat(p.full) !== last) ?? lines[0] ?? null;
}

/** Sentence forms open at 11, earlier for a player who gets nearly all blanks right (adaptive.ts). */
const formLevel = (s: GameState): number => (clozeModeAt(s) === 'form' ? Math.max(s.level, 11) : s.level);

/** The gaps that ask its own word: singular, in a form this level writes; a never-met word only as the list has it. */
function wordGaps(s: GameState, b: Battle): Question[] {
  const w = b.word, lv = formLevel(s);
  const all = dictAll(w, (p) => dictSlotOpen(w, p.blank, lv, p) && (!hasArticleQuestion(w) || !!w.plOnly || !pluralSlot(w, p)));
  return (b.kind === 'new' && b.stage === 0 ? all.filter((q) => plainForm(w, q)) : all).filter((q) => !seenNow.has(lineKey(q.full!)) && !givesAux(b, q.full));
}

/** The gaps that ask another form of it than the ones written in this fight (person forms as soon as they are open). */
function formGaps(s: GameState, b: Battle): Question[] {
  const w = b.word, lv = formLevel(s);
  const persons = personForms(s, w);
  return dictAll(w, (p) => dictSlotOpen(w, p.blank, lv, p) || persons.has(flat(p.blank))).filter((q) => !seenNow.has(lineKey(q.full!)) && !givesAux(b, q.full) && mayAsk(b, q));
}

/** What a verb's person forms look like, once this level conjugates it. */
const personForms = (s: GameState, w: Word): Set<string> => new Set(w.pos === 'v' && conjOpen(s, w) ? Object.values(CONJ[w.de].forms).map((f) => bareForm(w, flat(f))) : []);

/** What the sentence pickers below have to know about this fight. */
function lookAt(b: Battle): void {
  seenNow = new Set(b.shownLines ?? []);
  // Its shouted half comes back as a question of its own, so no other question shows that sentence first.
  if (b.saying && !b.sayingDone) seenNow.add(lineKey(`${b.saying.a} ${b.saying.b}`));
  for (const t of rewritesLeft(b)) seenNow.add(lineKey(t.full!));
  const cur = b.intent?.full ? lineKey(b.intent.full) : '';
  preferNow = cur && !seenNow.has(cur) ? cur : '';
}

/** 追写 (gearask.ts): one more whole sentence of this monster's own that the fight has not shown. */
export function wholeLeft(s: GameState, b: Battle, rng: Rng, head: string): Question | null {
  lookAt(b);
  return asker(s, b, 'attack', rng).moreWhole(head);
}

/** 改写怪: what it can still ask to be rewritten: sentences not on screen yet, and the ones missed. */
function rewritesLeft(b: Battle): GramTask[] {
  return ((b.rwKind && ownRewrites(b.word).get(b.rwKind)) || []).filter((t) => {
    const k = askKey(gramQuestion(t)), had = (b.asks ?? []).filter((a) => a.k === k);
    return had.length ? !had.some((a) => a.ok) : !b.shownLines?.includes(lineKey(t.full!));
  });
}

/** Several draws: a generator that came up with a known question may still have a new one. */
const DRAWS = 3;

/** 没有新的可问就打死 (一场里的出题顺序): everything this monster could ask was answered right. A chain offer (格位连锁) is a
 *  bonus on a monster that stands, not a reason to keep it standing. */
export function nothingNew(s: GameState, b: Battle, inPack = false): boolean {
  if (b.tutorial === 'loss' || b.letterMon) return false;
  const a = asker(s, b.chainOffer || b.direct ? { ...b, chainOffer: false, direct: false } : b, 'attack', makeRng(b.qIndex * 7919 + b.turn), undefined, inPack);
  for (let i = 0; i < DRAWS; i++) if (a.next()) return false;
  return true;
}

function makeQuestionRaw(s: GameState, b: Battle, move: Move, rng: Rng, skillId?: string, inPack = false, mates: Battle[] = []): Question {
  const said = b.saidLines?.slice(), ownLine = b.intent;
  noteSaid(b);
  let a = asker(s, b, move, rng, skillId, inPack, mates);
  let q: Question | null = null, told: Question | null = null;
  const look = (): void => {
    // (After a right answer it stands because nothingNew drew something new: it is there to be found.)
    for (let i = 0; i < (lastAsk(b)?.ok ? 4 * DRAWS : DRAWS) && !q; i++) {
      q = a.next();
      // Its line is on screen while the article (haben / sein) is picked: not with the answer of this question in it.
      if (q && move !== 'skill' && stanceFirst(q, b) && lineLeaks(b.intent?.line, q)) (told = q), (q = null);
    }
  };
  look();
  if (!q && !told && lastAsk(b)?.ok && b.intent?.full) {
    // All that was left is the sentence it is just saying: it only mumbles this turn.
    Object.assign(b, { intent: { ...ownLine, ...MUMBLE }, saidLines: said });
    a = asker(s, b, move, rng, skillId, inPack, mates);
    look();
    if (!q) b.intent = ownLine;
  }
  if (!q && told) {
    // Nothing else to ask: it only mumbles this turn.
    b.intent = { ...b.intent, ...MUMBLE };
    b.perfektRest = !!b.perfekt;
    q = told;
  }
  q ??= a.again();
  if (move === 'attack' && !q.chain) b.chainOffer = false;
  if (move === 'attack' && b.called) q = { ...q, called: true, prompt: '隔空点名：它听见自己的名字，过来了' };
  if (q.gram?.sys === 'listen' || q.gram?.sys === 'blind') b.replays = LISTEN.replays + (b.fx.charm?.replay ?? 0);
  if (move !== 'skill' && move !== 'sentence' && c1Hard(b) && qTier(q) === 2) b.c1Up = true;
  if (move === 'inscribe') return { ...q, inscribed: true };
  if (move === 'whisper') return whisperOf(q, b.word);
  // 点名齐鸣 (rev 234): after the target's answer, write each same-stance mate's own word (with the article).
  if (move === 'chorus') return { ...q, chorus: true, mates: mates.length ? chorusMates(b, mates).map((o) => o.word.id) : undefined };
  return q;
}

/** 低语: choice questions lose one wrong option, typed ones show the first letter. */
function whisperOf(q: Question, w: Word): Question {
  if (q.options && q.options.length > 2) {
    const wrong = q.options.find((o) => o !== q.answer)!;
    return { ...q, options: q.options.filter((o) => o !== wrong), whispered: true };
  }
  const a = q.answer ?? '';
  let hint = `${a[0] ?? ''}…`;
  if (q.write === 'order') hint = `${a.split(' ').slice(0, 2).join(' ')} …`;
  else if (q.write === 'compose') hint = `${a} …（随便一句，比如 Ich habe … / Das ist …）`;
  else if (q.write === 'slot' && q.slot) hint = `${PATTERNS[q.slot.pattern].lead} …（比如眼前这只怪）`;
  else if (q.whole) {
    const { all, cues, front } = q.whole;
    hint = all.length > cues.length ? `关键词 ${all.join(' · ')}` : `${a.split(' ').slice(0, (front ? front.split(' ').length : 0) + 2).join(' ')} …`;
  } else if (q.write === 'link' && q.link) hint = `… ${q.link.conj} ${q.answer!.split(` ${q.link.conj} `)[1]?.split(' ')[0] ?? ''} …`;
  else if (q.type === 'sentence' && q.pattern) hint = `${PATTERNS[q.pattern].lead} …`;
  // 审查修订: only the word's first letter, never the article.
  else if (q.withArticle && w.art) hint = `${w.de[0]}…`;
  else if (q.type === 'cloze' && a.includes(' ')) hint = `${(a.split(' ').find((x) => !/^(der|die|das|den|dem|des|ein|eine|einen|einem|einer)$/i.test(x)) ?? a)[0]}…`;
  return { ...q, whisper: hint, whispered: true };
}

/** 完形填空 for this word at the player's level, or null when no sentence fits. */
export function clozeQ(s: GameState, w: Word, rng: Rng, mode: ClozeMode = clozeModeAt(s)): Question | null {
  // ihn / sie / es (0.5, Lv7+): now and then the cloze asks for the pronoun instead (counts as 填变形).
  if (s.level >= CONFIG.phase.accFrom && mode !== 'pick') {
    const pr = pronounClozes(w);
    if (pr.length && rng() < CONFIG.phase.pronounChance) {
      const p = pick(rng, pr);
      return { type: 'cloze', prompt: `代词：把名词换成 ihn / sie / es · ${p.zh}`, focus: p.shown, answer: p.answer, clozeMode: 'form', full: p.full, clozeZh: p.zh };
    }
  }
  let c = makeCloze(w, mode, rng, preferIt) ?? (mode === 'base' ? makeCloze(w, 'form', rng, preferIt) : null);
  // Writing modes: not on a sentence this fight already showed (try a few, else no cloze here).
  if (mode !== 'pick') for (let i = 0; i < 4 && c && seenNow.has(lineKey(c.full)); i++) c = makeCloze(w, mode, rng);
  if (!c || (mode !== 'pick' && seenNow.has(lineKey(c.full)))) return null;
  const real: ClozeMode = mode === 'base' && c.answer !== w.de && !c.answer.endsWith(w.de) ? 'form' : mode;
  const tip = real === 'pick' ? '选出填进去的词' : real === 'base' ? '打出填进去的词' : hasArticleQuestion(w) && adjInSlot(c.answer) ? '打出这里要的形式（带冠词和形容词，按句子变格）' : '打出这里要的形式（带冠词、变位或复数）';
  return {
    type: 'cloze',
    prompt: `完形填空：${tip} · ${c.zh}`,
    focus: c.shown,
    answer: c.answer,
    options: real === 'pick' ? clozeOptions(w, c.answer, rng) : undefined,
    clozeMode: real,
    full: c.full,
    clozeZh: c.zh,
  };
}

/** 接句怪 (2026-11-21): always about this monster's own word. a = what it shouts, b = what you answer (contains the word). */
export interface SayLine {
  a: string;
  b: string;
  zh: string;
  /** Set when it is one of the 20 short sayings: a right answer drops its card. */
  cardId?: string;
}

const sayKey = (v: string) => normalize(v).replace(/\s+/g, ' ').trim();
const bareDe = (w: Word) => normalize(w.art ? w.de.replace(/^(der|die|das)\s+/i, '') : w.de).replace(/\s+/g, ' ').trim();
const hasWord = (text: string, w: Word) => ` ${sayKey(text)} `.includes(` ${bareDe(w)} `);

/** The 接句 line for this word: a short saying that contains it, else one of its example sentences split before it. */
export function sayLineFor(w: Word, rng: Rng): SayLine | undefined {
  const card = SAYINGS.filter((x) => hasWord(x.b, w));
  if (card.length) {
    const x = pick(rng, card);
    return { a: x.a, b: x.b, zh: x.zh, cardId: x.id };
  }
  const ex = exampleSplits(w).filter((p) => p.a.split(' ').length >= 2);
  return ex.length ? pick(rng, ex) : undefined;
}

/** 残句 (0.5): the short sayings no word monster carries, and the ones marked `gold`; never none. */
export function phraseCards(): typeof SAYINGS {
  return SAYINGS.filter((x) => x.gold || !WORDS.some((w) => hasWord(x.b, w)));
}

/** The stand-in word of a 残句 (never enters the wordbook: ids start with say_). */
export function phraseWord(id: string, level: number, zone: Word['zone']): Word {
  const x = SAYINGS.find((y) => y.id === id)!;
  return { id: `say_${x.id}`, de: `${x.a} ${x.b}`, zh: x.zh, pos: 'phr', family: 'echo', lvl: level, zone };
}

export function isPhraseWord(w: Word): boolean {
  return w.id.startsWith('say_');
}

/** A fight against a 残句: same-level monster, its line is the half sentence. */
export function startPhraseBattle(s: GameState, id: string, rng: Rng, zone: Word['zone']): Battle {
  const x = SAYINGS.find((y) => y.id === id)!;
  const b = startBattle(s, phraseWord(id, s.level, zone), rng);
  b.phrase = { a: x.a, b: x.b, zh: x.zh, cardId: x.id };
  b.phraseStep = 0;
  b.pluralMon = false;
  b.intent = { ...b.intent, ...shoutLine(b.phrase) };
  return b;
}

/** 接句怪: the monster shouts the first half, you finish it (pick from three below Lv6, typed from Lv6). */
export function sayingQuestion(s: GameState, say: SayLine, rng: Rng): Question {
  const prompt = `接句怪：它喊出上半句，接上下半句（答对必暴击）· ${say.zh}`;
  const focus = `「${say.a} …」`;
  if (s.level >= SAYING_CFG.typedFrom) return { type: 'saying', prompt: prompt.replace(/[。.！!？?]$/, '') + '，打字', focus, answer: say.b, say };
  // Wrong endings come from other words' sentences, so the right one is the one that carries this word.
  const pool = say.cardId ? SAYINGS.map((o) => o.b) : Object.keys(EXAMPLES).flatMap((id) => (WORD_BY_ID[id] ? exampleSplits(WORD_BY_ID[id]).map((p) => p.b) : []));
  const others = shuffle(rng, pool.filter((o) => sayKey(o) !== sayKey(say.b))).slice(0, 2);
  return { type: 'saying', prompt, focus, options: shuffle(rng, [say.b, ...others]), answer: say.b, say };
}

/** Rolls whether a fresh one-on-one monster is a 接句怪 (Lv3+, about 1 in 8) — only when its word has a line (a 改写怪: one it
 *  will not ask to be rewritten). */
export function rollSaying(s: GameState, b: Battle, rng: Rng): SayLine | undefined {
  if (s.level < SAYING_CFG.fromLevel || rng() >= SAYING_CFG.chance) return undefined;
  const say = sayLineFor(b.word, rng);
  return say && rewritesLeft(b).some((t) => lineKey(t.full!) === lineKey(`${say.a} ${say.b}`)) ? undefined : say;
}

/** The sentence pattern the next 句式 on this monster uses: only for words in your wordbook, each pattern once per fight. */
export function sentencePattern(s: GameState, b: Battle): Pattern | null {
  if (!has(s.level, 'sentence') || !s.words[b.word.id]) return null;
  return nextPattern(b.word, b.sxUsed ?? 0);
}

/** A long word you have met (longest few of them), for 墨水风暴. Falls back to the target's word. */
export function stormWord(s: GameState, rng: Rng, fallback: Word): Word {
  const known = WORDS.filter((x) => s.words[x.id] && x.pos !== 'phr' && x.pos !== 'num' && !x.digit);
  const byLength = (xs: Word[]) => [...xs].sort((a, b) => letters(b) - letters(a));
  // 2026-11-21: words due within 12 hours or written wrong and seen in the last 3 days come first, so the
  // big attack doubles as review; fewer than 4 of them → topped up with the longest words you know.
  const t = now(s);
  const urgent = known.filter((x) => {
    const st = s.words[x.id];
    return (!st.retired && st.due <= t + 12 * HOUR) || (st.wrong > 0 && t - st.lastSeen <= 3 * DAY);
  });
  let pool = byLength(urgent).slice(0, 12);
  if (pool.length < 4) pool = [...pool, ...byLength(known.filter((x) => !pool.includes(x))).slice(0, 12 - pool.length)];
  return pool.length ? pick(rng, pool) : fallback;
}

export function letters(w: Word): number {
  return w.de.replace(/[^A-Za-zÄÖÜäöüß]/g, '').length;
}

/** 0.5: regular verbs are conjugated from Lv6, strong ones (nehmen → nimmt) from Lv12. */
export function conjOpen(s: GameState, w: Word): boolean {
  const c = CONJ[w.de];
  return !!c && has(s.level, 'conjugation') && (!c.strong || has(s.level, 'conjStrong'));
}

/** Region 2 (Lv11+): the sentence attack is 「Ich nehme …」, with plurals. */
export function nehmeRegion(s: GameState): boolean {
  return s.region === 2 && has(s.level, 'plural');
}

/** The class resource object kept on the save; 冷静 (calmUsed) is per fight. */
export function classFx(s: GameState): ClassFx {
  s.cfx ??= { res: 0, run: 0, critReady: false, calmUsed: false };
  s.cfx.calmUsed = false;
  s.cfx.tf = {};
  return s.cfx;
}

export function resetClassFx(s: GameState): void {
  s.cfx = { res: 0, run: 0, critReady: false, calmUsed: false };
}

export function knownMoechteNouns(s: GameState): Word[] {
  return WORDS.filter((w) => w.moechte && s.words[w.id]);
}

/** 词性规律 (Lucas 2026-11-28): the one gender rule a noun falls under, as a note ([] when none covers it). */
function ruleNote(w: Word | undefined): string[] {
  const g = w ? genderHint(w) : null;
  return g ? [g.text] : [];
}

/** 词性规律 after a wrong (or not yet punished) stance: only when the pick missed the noun's own der/die/das, so a
 *  right gender in the wrong case is not lectured about gender. Not for 复数怪 or Perfekt. */
export function stanceRuleNote(b: Battle): string {
  if (b.pluralMon || b.perfekt || !b.word.art || articlesOf(b.word).includes(b.phase as Article)) return '';
  return genderHint(b.word)?.text ?? '';
}

/** 大小写和 ae / oe / ue / ss 不扣分，但提醒 (手机复习页教学评估 5, 1.0.83): a right fill-in says what to fix. When
 *  another article of the same case was taken (den / einen), only the noun is compared. */
function clozeSpelling(q: Question, input: string): string[] {
  const ans = q.answer ?? '';
  const start = (q.focus ?? '').trim().startsWith('___');
  if (normalize(input).replace(/ /g, '') === normalize(ans).replace(/ /g, '')) return spellingNotes(input, ans, { sentenceStart: start });
  const last = (x: string) => x.trim().split(/\s+/).pop() ?? '';
  return normalize(last(input)) === normalize(last(ans)) ? spellingNotes(last(input), last(ans)) : [];
}

/** The other right fillings of a fill-in, when it blanks the noun as its example sentence has it. */
function clozeAlts(q: Question, w: Word): SlotAlt[] {
  const p = w.art2 || w.pl2 ? slotIn(w, q.full) : null;
  return p && normalize(p.blank) === normalize(q.answer ?? '') ? slotAlts(w, p) : [];
}

export function gradeQuestion(s: GameState, b: Battle, q: Question, input: string): Verdict & { word?: Word; slip?: Slip; read?: ReadResult } {
  // 齐鸣 (点名齐鸣, rev 234): the mates' boxes come after the target's answer, joined with |; each mate written right
  // (its own word with the article) is hit, the others are not.
  if (q.mates?.length) {
    const parts = input.split('|');
    input = parts[0] ?? '';
    b.chorusHits = q.mates.filter((id, i) => WORD_BY_ID[id] && gradeTyped(parts[i + 1] ?? '', WORD_BY_ID[id], hasArticleQuestion(WORD_BY_ID[id])).ok);
  }
  if (q.pool === 'split' && q.split) {
    const ok = gradeSplit(q.split, input);
    // Ich rege auf: cut right, but the verb never goes without its mich.
    const whole = !!q.split.sich && !normalize(input).split(' ').includes(q.split.sich);
    return { ok, notes: !ok ? [`正确答案：${q.answer}`] : whole ? [`完整说法：${q.answer}`] : [], correct: q.answer! };
  }
  if (q.pool === 'colloc') {
    const ok = input.trim().toLowerCase() === q.answer!.toLowerCase();
    return { ok, notes: ok ? [] : [`正确答案：${q.answer}`], correct: q.answer! };
  }
  switch (q.type) {
    case 'grammar': {
      return gradeGram(q.gram!, input);
    }
    case 'article':
    case 'callout':
    case 'pickDe':
    case 'pickZh': {
      const also = !!q.alts?.includes(input);
      const ok = input === q.answer || also;
      return { ok, notes: also ? [bothArticles(b.word)] : ok ? [] : [`正确答案：${q.type === 'article' ? fullForm(b.word) : q.answer}`, ...(q.type === 'article' ? ruleNote(b.word) : [])], correct: q.answer! };
    }
    case 'typed': {
      const tw = q.review ? WORD_BY_ID[q.review] : b.word;
      const v = gradeTyped(input, tw, !!q.withArticle);
      // 最后一次复习看中文写词 (手机复习页教学评估 4): a letter or two off, or the noun without its article, is 差一点.
      const slip = !v.ok && q.finalReview ? typedSlip(input, tw, !!q.withArticle) : null;
      if (slip) return { ...v, notes: [`正确答案：${v.correct}`, ...slip.lines], slip };
      // 词性规律 (2026-11-28): a wrong article says the rule the noun falls under, if any.
      return v.notes.some((n) => n.startsWith('冠词错了')) ? { ...v, notes: [...v.notes, ...ruleNote(tw)] } : v;
    }
    case 'storm': {
      if (!q.forms) return gradeTyped(input, q.word!, !!q.withArticle);
      const g = gradeStorm(q.word!, q.forms, input, false);
      b.stormHits = g.n;
      const all = g.all;
      return { ok: g.n > 0, notes: all ? [] : [...g.notes, `全部：${q.answer}`], correct: q.answer!, word: all ? q.word : undefined };
    }
    case 'steady': {
      if (!q.options && q.answer && !q.item) return gradeTyped(input, b.word, !!q.withArticle);
      const ok = !q.options || input === q.answer || !!q.alts?.includes(input);
      return { ok, notes: ok ? [] : [`正确答案：${q.answer}（这次只挡一半）`], correct: q.answer! };
    }
    case 'cloze': {
      if (q.write === 'order') {
        const ok = gradeOrder(input, q.answer!);
        return { ok, notes: !ok ? [`正确语序：${q.answer}`] : ownOrder(input, q.answer!) ? [] : [`你的语序也对。原句：${q.answer}`], correct: q.answer! };
      }
      if (q.combo) {
        const v = gradeCombo(input, q.combo.map((id) => WORD_BY_ID[id]).filter((x): x is Word => !!x));
        return { ok: v.ok, notes: v.notes, correct: v.ok ? input.trim() : q.answer!, word: v.ok && v.used.some((x) => x.id === b.word.id) ? b.word : undefined };
      }
      if (q.write === 'compose') {
        const v = gradeCompose(input, b.word);
        return { ok: v.ok, notes: v.notes, correct: v.ok ? input.trim() : q.answer!, word: v.ok ? b.word : undefined };
      }
      if (q.write === 'slot' && q.slot) {
        const recent = String(s.flags.slotRecent ?? '').split(',').filter(Boolean);
        const v = gradeSlot(input, q.slot, slotNouns(q.slot.pattern, (x) => !!s.words[x.id], b.word), recent, b.word.id);
        if (v.ok && v.used && v.used.id !== b.word.id) s.flags.slotRecent = [v.used.id, ...recent.filter((x) => x !== v.used!.id)].slice(0, SLOT_RECENT).join(',');
        return { ok: v.ok, notes: v.notes, correct: v.ok ? input.trim() : q.answer!, word: v.ok && v.used?.id === b.word.id ? b.word : undefined };
      }
      const cw = q.review ? WORD_BY_ID[q.review] : q.partner ? WORD_BY_ID[q.partner] : b.word;
      // 只听: nobody can hear whether it was den or einen, so either counts (as where the Chinese doesn't say).
      const zh = q.byEar ? '' : q.clozeZh;
      const ok = q.pat ? gradePat(input, q.answer!, q.full!) : gradeCloze(input, q.answer!, cw, zh);
      // 两种都对 (1.0.111): ein Laptop where the sentence has einen Laptop, die Risikos where it has die Risiken.
      const other = ok || q.pat ? null : clozeAlts(q, cw).find((x) => gradeCloze(input, x.blank, x.w, zh));
      if (other) return { ok: true, notes: [q.full!, `你写的也对。原句是 ${q.answer}（${other.g ? bothArticles(cw) : bothPlurals(cw)}）`], correct: q.answer! };
      if (ok) return { ok, notes: [q.full!, ...(q.pat ? [] : clozeSpelling(q, input))], correct: q.answer! };
      // 语境复习三档判分 (手机复习页教学评估 1, 1.0.83): the right word with its form off is a slip — the caller counts it
      // as 勉强通过 (shaky); the lines say what was off, in place of the case note.
      const slip = q.review ? formSlip(q, input, cw) : null;
      if (slip) return { ok, notes: [`正确答案：${q.answer}`, q.full!, ...slip.lines], correct: q.answer!, slip };
      return { ok, notes: [`正确答案：${q.answer}`, q.full!, ...clozeWhy(q.answer!, cw, input, q.focus)], correct: q.answer! };
    }
    case 'saying': {
      const x = q.say!;
      // The second half alone, or the whole sentence typed out, both count.
      const all = `${x.a} ${x.b}`;
      const ok = sayKey(input) === sayKey(x.b) || sayKey(input) === sayKey(all) || !!otherWording(all, `${x.a} ${input}`) || !!otherWording(all, input);
      return { ok, notes: ok ? [`${x.a} ${x.b} —— ${x.zh}`] : [`正确答案：${x.a} ${x.b}（${x.zh}）`], correct: x.b };
    }
    case 'sentence': {
      if (q.prompt97 || isWritten(q)) {
        const r = q.read ?? (q.prompt97 ? { as: 'wrong' as const, notes: [] } : settled(readAnswer(q, b.word, input)));
        const ok = r.as !== 'wrong';
        b.ultHits = !ok ? 0 : r.as === 'right' && q.prompt97?.all ? 2 : 1;
        // Only a sentence without a slip says the word can be written. A text of one's own has no other right answer.
        const correct = ok || q.prompt97 ? r.fix ?? input.trim() : q.answer!;
        return { ok, notes: q.prompt97 ? r.notes : readNotes(r, input, q.answer!), correct, word: r.as === 'right' ? b.word : undefined, read: r };
      }
      // 残句 3/3: a saying is said word for word.
      // 1.0.11 试玩: key words in order; sehr, gern/gerne and the like may be added or left out.
      const g = gradeWholeSentence(input, q.answer!, b.word, q.focus);
      const also = g.ok ? null : otherWording(q.answer!, input);
      if (also) return { ok: true, notes: [`你写的也对。原句：${q.answer}（${also}）`], correct: input.trim(), word: b.word };
      return { ok: g.ok, notes: g.ok ? (g.exact ? [] : [`原句：${q.answer}`]) : [`正确答案：${q.answer}`], correct: g.ok ? input.trim() : q.answer!, word: g.ok ? b.word : undefined };
    }
    case 'skill': {
      const fake: Word = { id: 'skill', de: q.answer ?? '', zh: '', pos: 'phr', family: 'echo', lvl: 1, zone: 'camp' };
      return gradeTyped(input, fake, false);
    }
    case 'conj':
    case 'plural': {
      // "du nimmst" and "nimmst" both count; "die Äpfel" and "Äpfel" both count.
      const prefix = q.type === 'conj' ? (q.person ?? '') : 'die';
      let v = input.trim();
      if (prefix && v.toLowerCase().startsWith(prefix.toLowerCase() + ' ')) v = v.slice(prefix.length + 1);
      if (q.type === 'conj' && q.person === 'er') v = v.replace(/^(er|sie|es) /i, '');
      if (q.type === 'conj' && q.person === 'sie') v = v.replace(/^(sie|Sie) /, '');
      const fake: Word = { id: 'q', de: q.answer!, zh: '', pos: 'phr', family: 'echo', lvl: 1, zone: 'camp' };
      let r = gradeTyped(v, fake, false);
      for (const a of q.alts ?? []) {
        if (r.ok) break;
        const ra = gradeTyped(v, { ...fake, de: a }, false);
        if (ra.ok) r = { ...ra, notes: [q.type === 'plural' ? `复数 die ${[q.answer, ...q.alts!].join(' / ')} 都对` : `也对；更常见的是 ${q.answer}`, ...ra.notes] };
      }
      return { ...r, correct: q.type === 'conj' ? `${q.person === 'er' ? 'er' : q.person === 'sie' ? 'sie' : q.person} ${q.answer}` : `die ${q.answer}` };
    }
  }
}

/** 改一次 (a weapon's 大词条, 1.0.125): may this miss be put right before it counts? I: the first one of a fight, II: one of
 *  every question. Only what is typed: a choice has nothing to mark. */
export function mayFix(s: GameState, b: Battle, q: Question, input: string): boolean {
  const lv = fxIn(s, b, 'retry');
  if (!lv || q.fixed || (lv === 1 && b.fixUsed) || !input.trim() || !q.answer) return false;
  if (q.options || q.boxes || q.mates || q.combo || q.echo || q.split || q.write === 'slot' || q.write === 'compose') return false;
  if (q.item || q.directName || q.chain || q.extra || q.voiced || q.aloud) return false;
  return !gradeQuestion(s, b, q, input).ok;
}
/** The same question once more. From here on it counts like one with a hint, and its first try is what is remembered. */
export function toFix(b: Battle, q: Question, input: string): Question {
  b.fixUsed = true;
  return { ...q, fixed: { first: input, hinted: !!q.whispered }, whispered: true, read: undefined, ms: undefined };
}

// ---- Resolution --------------------------------------------------------------

export interface TurnReport {
  correct: boolean;
  /** read: how a written sentence was taken (right, with a slip, by the player's word). */
  verdict: Verdict & { read?: ReadResult };
  playerDamage: number;
  crit: boolean;
  newSpell: boolean;
  monsterDamage: number;
  /** You missed, were hit and lost nothing: 稳住, 「定」 or a set took it. */
  guarded?: boolean;
  parried: boolean;
  element: Element | null;
  log: LogLine[];
  outcome: Battle['outcome'];
  readRight: boolean;
  /** Monsters that died this turn (packs settle each kill at once). */
  kills: Battle[];
  /** Those of them whose name comes back with this kill (归名 / 斩杀, 1.0.108): the stage keeps them for their moment. */
  named?: Battle[];
  /** On a loss: the monster that dealt the last blow (it keeps your echo). */
  killer: Battle | null;
  /** 词性三相 result of this hit. */
  phase?: 'right' | 'wrong' | 'soft' | null;
  /** 斩杀: pend = first 会写 (待验证 from tomorrow), ready = verified (可斩杀), fail = verification missed. */
  cut?: 'pend' | 'ready' | 'fail';
  /** 斩杀: the 会写 / verification was a 笔误 (one letter off) — counted, but not a hit. */
  cutTypo?: boolean;
  /** 叠写: the layers were cashed in on this page, in words. */
  stack?: string;
  /** 语境复习 answered this turn: the word, right or wrong, and the next gap (null = no more reviews). */
  review?: { word: Word; ok: boolean; next: number | null; placed?: boolean; reverted?: number; confirmed?: number };
}

function comboMult(combo: number): number {
  for (const tier of CONFIG.combo) if (combo >= tier.at) return 1 + tier.dmg;
  return 1;
}

export function comboTier(combo: number): string | null {
  for (const tier of CONFIG.combo) if (combo >= tier.at) return tier.name;
  return null;
}

const ELEMENT_BY_GENDER: Record<'m' | 'f' | 'n' | 'pl', Element> = { m: 'ice', f: 'fire', n: 'poison', pl: 'lightning' };

/** What the log calls a monster (一场里的出题顺序: no line names a word that is still to be written): with its article once
 *  that was on screen in this fight, the bare word once its spelling was, before that `zh`, its meaning. */
export function logName(b: Battle, zh: string): string {
  const over = !!b.outcome || !!b.verifyDone;
  if (!b.spellSeen && !b.wrote && !over) return zh;
  if (b.pluralMon && b.word.pl) return `die ${b.word.pl}`;
  return over || b.wrote || b.artSeen || !hasArticleQuestion(b.word) ? fullForm(b.word) : b.word.de;
}

/** What is read aloud when a question has no German sentence of its own (a crit, V on the result page): the monster's name,
 *  nothing while that word is still to be written. */
export function sayName(s: GameState, b: Battle): string {
  return has(s.level, 'typing') && !ownDone(b) && !b.outcome ? '' : fullForm(b.word);
}

/**
 * 墨水风暴 overkill in a pack spills once onto the next monster (charging first, then lowest HP),
 * under that monster's own intent. It never kills:
 * the monster stays at 1 HP at least, so the last hit is still its own word (归名, review, kill count).
 */
export function spillStorm(s: GameState, pack: Battle[], from: Battle, overkill: number, typedLike: boolean, log: LogLine[]): number {
  const rest = pack.filter((x) => x !== from && !x.outcome && x.monster.hp > 1);
  if (!rest.length) return 0;
  const next = rest.find((x) => x.intent.kind === 'charge') ?? rest.reduce((a, x) => (x.monster.hp < a.monster.hp ? x : a));
  void typedLike; // kept for the call sites
  let d = overkill;
  d = Math.min(Math.round(d), next.monster.hp - 1);
  if (d <= 0) return 0;
  next.monster.hp -= d;
  log.push({ text: `墨水溅到${next.word.erode ? '旁边那只' : ` ${logName(next, plateMeaning(next.word, s.settings))} `}身上：${d}。最后一下，得写它自己的名字。`, tone: 'good' });
  return d;
}

/** Makes separate battles one pack fight: shared statuses, hints and resource; each monster has 0.6× HP (0.4). */
export function linkPack(pack: Battle[]): void {
  if (pack.length < 2) return;
  for (const b of pack) {
    b.fx = pack[0].fx;
    b.cfx = pack[0].cfx;
    b.hintsLeft = pack[0].hintsLeft;
    b.monster.hp = b.monster.maxHp = Math.max(1, Math.round(b.monster.maxHp * CONFIG.pack.hpMult));
  }
}

/** Per-monster damage multiplier in a pack (2 together ≈ 0.5×, 3 ≈ 0.45× one monster per turn; packs last longer since there is no parry any more). */
export function packDamageMult(alive: number): number {
  return alive <= 1 ? 1 : alive === 2 ? CONFIG.pack.dmgMult[0] : CONFIG.pack.dmgMult[1];
}

/** Pack-wide values live on every member; copy them from the one that acted. */
/** 秘术: damage effects of this fight's shouts. */
function charmDamage(s: GameState, b: Battle, typedLike: boolean): number {
  const f = b.fx.charm;
  if (!f) return 1;
  let m = 1 + (f.dmg ?? 0);
  if (f.firstQ && b.qIndex === 1) m *= f.firstQ;
  if (f.firstThree && b.qIndex <= 3) m *= 1 + f.firstThree;
  if (f.vsReview && b.reviewMon) m *= 1 + f.vsReview;
  if (f.vsHigher && b.monster.lvl > s.level) m *= 1 + f.vsHigher;
  if (f.typed && typedLike) m *= 1 + f.typed;
  return m;
}

/** 秘术: hits taken (Schon gut, slang −20/25%, Sicher ist sicher on the first wrong, backfire +50%). */
function charmTaken(b: Battle, ok: boolean): number {
  const f = b.fx.charm;
  if (!f) return 1;
  let m = 1 - Math.min(0.5, f.taken ?? 0);
  if (!ok && f.firstWrongHalf && !f.firstWrongDone) m *= 0.5;
  if (!ok && f.backfire) m *= 1.5;
  return m;
}

function syncShared(from: Battle, pack: Battle[]) {
  for (const o of pack) {
    if (o === from) continue;
    o.skillCooldown = from.skillCooldown;
    o.poolCd = from.poolCd;
    o.chorusCd = from.chorusCd;
    o.hintsLeft = from.hintsLeft;
    o.judgement = from.judgement;
    o.fx = from.fx;
    o.cfx = from.cfx;
  }
}

/** A pack mate's name in the log before its spelling has been shown: article (once it is a known noun) + half. */


/** Question types that put the word's German spelling on screen (斩杀: a typed answer after one is not 会写). */
const SHOWS_SPELLING = new Set(['article', 'callout', 'pickZh', 'pickDe', 'conj', 'plural', 'saying']);

/**
 * 斩杀 (0.6.x). Field: typing the word right (or a 笔误) before its spelling showed in this fight, no 低语, not in the
 * word's first fight → 待验证 from tomorrow. Verification fight: its first (typed) question right or a 笔误 →
 * 可斩杀; wrong → back to the normal reviews. The hit itself is judged as usual (a 笔误 is still a miss).
 */
function cutCheck(s: GameState, b: Battle, q: Question, input: string, ok: boolean): { notes: string[]; report: Pick<TurnReport, 'cut' | 'cutTypo'> } {
  const notes: string[] = [];
  const report: Pick<TurnReport, 'cut' | 'cutTypo'> = {};
  const w = b.word;
  const p = s.words[w.id];
  // A typed cloze counts too when its answer is the word's dictionary form (nouns with der/die/das) and the
  // question doesn't show the word (no conjugated / declined form, no «(gehen)» hint).
  const shown = normalize(`${q.prompt} ${q.focus ?? ''}`);
  const clozeDict = q.type === 'cloze' && q.clozeMode !== 'pick' && q.answer === fullForm(w) && !shown.includes(normalize(w.de));
  // 句中默写 (练中学): its answer is the slot's form (einen Tee), shown nowhere on screen.
  const plainTyped = (((q.type === 'typed' || clozeDict) && q.answer === fullForm(w)) || !!q.dict) && !q.whispered && !b.phrase && !q.scrambled;
  const typo = !ok && plainTyped && q.answer === fullForm(w) && typoOk(input, w, !!w.art);
  if (b.verify && !b.verifyDone && (q.type === 'typed' || q.dict || (q.pat && !q.options))) {
    b.verifyDone = true;
    if (b.verify === 'recheck') noteKeep(s, p, ok || typo);
    if (ok || typo) {
      b.cutReady = true;
      retire(s, w); // retired now, so fleeing or falling afterwards keeps it
      report.cut = 'ready';
      report.cutTypo = typo || undefined;
      const pass = b.verify !== 'recheck' ? '可以斩杀了' : p?.sure ? '还记得，永久斩杀' : '还记得，三周后再查最后一次';
      notes.push(typo ? `差一个字母：${fullForm(w)}。算你会，${pass}` : `✓ ${pass}`);
    } else {
      failVerify(s, w);
      report.cut = 'fail';
      notes.push(b.verify === 'recheck' ? '有点忘了，它回到复习里。' : '还没牢，它会按复习再来。会写 0/2');
    }
  } else if (plainTyped && (ok || typo) && b.challenge && b.kind === 'new' && !p && !b.spellSeen && !b.pendOnWin) {
    // 挑战怪: written right in its first fight, before seeing it → 待验证 tomorrow like any field word.
    b.pendOnWin = true;
    report.cut = 'pend';
    report.cutTypo = typo || undefined;
    notes.push(typo ? `差一个字母：${fullForm(w)}。算你会，会写 1/2` : '✓ 挑战怪写对了 · 打赢它，明天再写对就能斩杀');
  } else if (plainTyped && (ok || typo) && p && (b.kind !== 'new' || b.challenge) && !b.spellSeen && !b.verify && !b.pluralMon && !b.tutorial && !p.pend && !p.retired) {
    p.pend = now(s);
    report.cut = 'pend';
    report.cutTypo = typo || undefined;
    notes.push(typo ? `差一个字母：${fullForm(w)}。算你会，会写 1/2` : '✓ 会写 1/2 · 明天再遇到写对就能斩杀');
  }
  // Anything that put the spelling on screen (the question itself, or a wrong answer's correction).
  // 审查修订: the full sentence shown after a right answer counts as having seen the spelling too.
  if (SHOWS_SPELLING.has(q.type) || (q.type === 'cloze' && q.clozeMode === 'pick') || !ok || q.whispered || (ok && !!(q.full || q.gram?.full)) || (q.read && q.read.as !== 'right')) b.spellSeen = true;
  return { notes, report };
}

/** The answer holds the monster's own word: a noun with its article, a crowd's plural, a pattern's key words, a sentence by
 *  what its check found, the gap of a 盲听. A person form, a pronoun, a grammar question or the bare noun is not the word
 *  itself. */
function answersOwn(b: Battle, q: Question, found: Word | undefined): boolean {
  if (q.gram?.sys === 'blind') return b.pluralMon ? hasPlural(b.word, q.answer) : !hasArticleQuestion(b.word) || !!typedArticle(q.answer ?? '', b.word);
  if (q.gram || q.pron || q.split || q.pool === 'colloc' || q.review || q.partner || q.options) return false;
  if (q.type === 'sentence' || q.write || q.type === 'storm') return found?.id === b.word.id;
  if (q.type === 'plural') return !!b.pluralMon;
  if (q.type !== 'typed' && q.type !== 'cloze' && q.type !== 'steady') return false;
  return !!q.pat || !!q.dict || !!b.pluralMon || !hasArticleQuestion(b.word) || !!typedArticle(q.answer ?? '', b.word);
}

/** What this right answer wrote of the monster's own word: the word, a form of it, or the form it has in the sentence. */
export function ownWritten(b: Battle, q: Question, found: Word | undefined): string | undefined {
  if (q.options || b.phrase || b.letterMon) return undefined;
  if (formOf(b.word, q) !== undefined) return typedOf(q);
  return answersOwn(b, q, found) ? formInLine(b.word, q.type === 'sentence' ? q.answer : undefined) ?? b.word.de : undefined;
}

/** A sentence with a slip in it, or right by the player's own word, still has the word right: a noun with its article. */
const ownInLine = (input: string, fix: string | undefined, w: Word): boolean => !!findUse(input, w) && (!hasArticleQuestion(w) || !fix || typedArticle(input, w) === typedArticle(fix, w));

/** A pack mate's own word was written in an answer to the target (齐鸣, und). */
function nameWritten(o: Battle, k: string, f: string | undefined, clean: boolean): void {
  o.wrote = true;
  o.direct = o.directOffer = false;
  if (clean) o.wroteClean = true;
  if (o.word.art) o.artSeen = true;
  (o.asks ??= []).push({ k, ...(f ? { f } : {}), lv: null, ok: true });
  o.justShown = shownBy([fullForm(o.word)]);
}

/** 一场里的出题顺序 (askOrder.ts): what was asked, and what its result page leaves on screen. The sentences on it are not
 *  asked for again (1.0.54); the line comes back whole after a right answer. */
export function noteAsk(b: Battle, q: Question, lv: Asked['lv'], ok: boolean, correct: string): void {
  const w = b.word;
  const whole = q.type === 'sentence' ? q.full ?? q.answer : q.write ? correct : undefined;
  const f = formOf(w, q) ?? (ok ? formInLine(w, whole) : undefined);
  const storm = q.type === 'storm' ? q.forms ?? [] : [];
  for (const x of stormWrote(w, storm.slice(0, b.stormHits ?? 0))) (b.asks ??= []).push({ k: `storm|${x}`, f: x, lv: null, ok: true });
  (b.asks ??= []).push({ k: askKey(q), ...(f ? { f } : {}), a: flat(typedOf(q)), line: lineOf(q), lv, ok });
  // (The sentences in the boxes of 墨水风暴 stand there with the form in them.)
  const boxes = storm.map((x) => (x.label.includes('___') ? x.label.replace(/^[^A-Za-zÄÖÜäöü]*：/, '').replace('___', x.answer) : x.answer));
  const lines = [q.full, q.gram?.full, q.say ? `${q.say.a} ${q.say.b}` : undefined, whole, ...boxes, lineBack(b, q, ok) ? b.intent?.full : undefined].filter((x): x is string => !!x);
  for (const x of [...lines, ...(q.listen ? [q.listen] : [])]) (b.shownLines ??= []).push(lineKey(x));
  b.paper = undefined;
  // (A word picked from a list, or by ear, stands on its result page with its article: die Rechnung.)
  const page = [...lines, q.focus, correct, b.intent?.line, ...(q.type === 'pickDe' && !q.gram && hasArticleQuestion(w) ? [fullForm(w)] : [])];
  b.justShown = shownBy(page);
  b.justSaid = b.intent?.full && b.intent.line.includes('mmh') ? { full: flat(b.intent.full), line: flat(b.intent.line) } : undefined;
  const shout = b.saying && b.intent.line === shoutLine(b.saying).line ? `${b.saying.a} ${b.saying.b}` : undefined;
  b.justHeard = shownBy([q.listen, shout]);
  if (w.art && (q.type === 'article' || (q.type === 'steady' && !!q.options?.includes('der')) || page.some((x) => !!typedArticle(x, w)))) b.artSeen = true;
  if (b.perfekt && page.some((x) => auxShown(w, x))) b.artSeen = true;
}

/** Did the answer give the fighting monster's word (der/die/das + noun, or the bare word) instead of the reviewed one? */
export function saidOwnWord(input: string, own: Word, reviewed: string): boolean {
  const rw = WORD_BY_ID[reviewed];
  const mine = normalize(own.de);
  if (!mine || (rw && normalize(rw.de) === mine)) return false;
  return normalize(input).split(' ').includes(mine) || normalize(input) === normalize(fullForm(own));
}

/** 语境复习 / 抽查 answered (at the bonfire, 1.0.13): right → next gap (or retired, for a 推定会 word), +1 shard and the
 *  next kill's drop ×1.5; wrong → the word relapses to a 半名 review monster. */
/** `quality` 'shaky' (手机复习页: fill-in right, own sentence still wrong after one fix) puts a 2/7/30 word on the
 *  adaptive schedule instead of the next clean step. */
export function answerReview(s: GameState, q: Question, ok: boolean, quality: 'clean' | 'shaky' = 'clean', slipBook?: string): TurnReport['review'] {
  const w = WORD_BY_ID[q.review!];
  if (!w) return undefined;
  const p = s.words[w.id];
  if (p?.placed && !p.retired) {
    // 入学测试 spot check: right → retired; wrong → review monster (and maybe the whole band).
    // 三角度体检 11 (12-10): the right word with its form off still confirms the word, but the grammar entry behind
    // the slip gets one wrong (语法书 圆点 / 薄弱条目).
    if (ok && quality === 'shaky' && slipBook) noteBook(s, slipBook, false);
    const reverted = placedCheck(s, w, ok);
    const confirmed = ok ? placedConfirm(s, w) : 0;
    if (ok) addGearKill(s, shardRegion(s, w.region ?? 1), 1, 1);
    return { word: w, ok, next: null, placed: true, reverted, confirmed };
  }
  noteKeep(s, p, ok);
  if (p) {
    if (ok) p.correct += 1;
    else p.wrong += 1;
  }
  if (ok && p?.artHalf && p.stage === 2) {
    // 文章群怪 半名 written right in a new sentence: 归名 (with the normal context schedule).
    delete p.artHalf;
    setGuiming(p, now(s), false);
    addGearKill(s, shardRegion(s, w.region ?? 1), 1, 1);
    addReviewLuck(s);
    return { word: w, ok, next: p.due - now(s) };
  }
  if (!ok && p?.artHalf && p.stage === 2) {
    p.due = now(s) + CONFIG.srs.respawn;
    return { word: w, ok, next: null };
  }
  if (ok) {
    const next = contextPass(s, w, now(s), quality);
    // 审查修订: the review rewards live here now — an extra shard, and a better chance of gear in the next elite's chest.
    addGearKill(s, shardRegion(s, w.region ?? 1), 1, 1);
    addReviewLuck(s);
    return { word: w, ok, next };
  }
  contextFail(s, w);
  return { word: w, ok, next: null };
}

/**
 * One turn. `b` is the monster you target; `pack` holds every monster in the fight
 * (just [b] for a one-on-one). You act first, then every monster still standing acts.
 */
export function resolveTurn(
  s: GameState,
  b: Battle,
  move: Move,
  q: Question,
  input: string,
  rng: Rng,
  pack: Battle[] = [b],
  /** 即时战 (81): 'act' = your answer only (the monsters act on their own cast bar), 'tick' = a cast bar ran out. */
  rt?: 'act' | 'tick',
): TurnReport {
  b.boonHit = undefined;
  if (q.called) b.called = undefined;
  if (q.directName) return directTurn(s, b, q, input);
  if (q.chain) return chainTurn(s, b, q, input, rng);
  if (q.combo) return comboTurn(s, b, q, input);
  b.directOffer = false; // the offer stands only before the first question
  const log: LogLine[] = [];
  const multi = pack.length > 1;
  const tagOf = (x: Battle) => (multi ? `${logName(x, x.word.erode ? '它' : plateMeaning(x.word, s.settings))} ` : '它');
  const alive0 = pack.filter((x) => !x.outcome);
  const dmgMult = packDamageMult(alive0.length);
  // 药片 (物品栏): no answer this turn; the monsters act as after a right one (a charged hit still lands).
  const itemTurn = move === 'item';
  const verdict: Verdict & { word?: Word; read?: ReadResult } = itemTurn ? { ok: true, correct: '', notes: [] } : gradeQuestion(s, b, q, input);
  const m = b.monster;
  const intent = b.intent;
  const ok = verdict.ok;
  // 改一次: right at the second try takes no hit, but what is kept about the word and its grammar goes by the first try.
  const knew = ok && !q.fixed;
  const first = q.fixed?.first ?? input;
  const cued = q.fixed ? q.fixed.hinted : !!q.whispered;
  // 一场里的出题顺序: its layer and whether its article was known, as the question was asked.
  const layer = layerOf(b, q, move);
  const artBefore = !!b.artSeen;
  // 题型跟准确率走: gaps in the target's sentences count toward the step up / down (not the first writing of a new word).
  if (q.type === 'cloze' && !q.write && !q.review && !q.partner && !q.gram && !q.firstWrite) noteCloze(s, knew);
  // 点名 that names another monster in the pack hits that one for half damage (and counts as wrong).
  const stray = q.type === 'callout' && !ok ? alive0.find((x) => x !== b && articlesOf(x.word).includes(input as Article)) ?? null : null;
  const clozeTyped = q.type === 'cloze' && q.clozeMode !== 'pick';
  // 墨水风暴 with every form right counts as written (rev 234: it can be the 归名 blow).
  const stormAll = q.type === 'storm' && !!q.forms && verdict.word?.id === b.word.id;
  // 写整句 (1.0.115): right with a slip or two, or right by the player's own word. A hit, but no proof of anything.
  const near = verdict.read?.as === 'near';
  const unsure = near || verdict.read?.as === 'mine';
  // 审查修订 A6/A11: 排句 and 连句 show the words on screen: copying them is not 会写, 用过 or the 归名 blow.
  const shownWords = q.write === 'order' || q.write === 'link' || !!q.scrambled || unsure; // 精英 2.0 碎名: the letters were shown
  const typedQ = !q.voiced && !shownWords && (q.type === 'typed' || q.type === 'sentence' || q.type === 'conj' || q.type === 'plural' || clozeTyped || stormAll);
  // 先认后写: its own word written right (with or without a hint) opens what lies deeper, and the killing blow; without a
  // hint the kill counts as typed, whatever question ends it. Said aloud it opens the same, but proves no spelling.
  if (ok && !itemTurn && !shownWords && answersOwn(b, q, verdict.word)) {
    if (q.voiced) b.saidOwn = true;
    else {
      b.wrote = true;
      if (!q.whispered) b.wroteClean = true;
    }
  } else if (ok && !itemTurn && unsure && ownInLine(input, verdict.read?.fix, b.word)) b.wrote = true;
  // The first box of 墨水风暴 is the word itself: written, also when a later one went wrong (no proof for the word book).
  else if (ok && !itemTurn && q.type === 'storm' && q.forms && !b.pluralMon) b.wrote = true;
  else if (ok && q.type === 'conj') b.saidOwn = true;
  // 认过的词自动选相 (1.0.26): its own noun written with a right-gender article proves the gender; a wrong-gender one
  // (das Tisch, einen Tasse) takes the proof back. A case slip (der/den) is neither.
  if ((typedQ || near) && b.word.art && !b.pluralMon && !cued && !q.review && !q.partner && (q.type !== 'sentence' || !verdict.word || verdict.word.id === b.word.id)) {
    const art = typedArticle(first, b.word);
    if (art && genderSlip(b.word, art)) setArtKnown(s, b.word, false);
    else if (knew && art && !near) {
      setArtKnown(s, b.word, true);
      // 包含关系 (Lucas 2026-12-16): written with its article this fight = its gender is proven for the rest of it,
      // even on a first meeting (no word-book entry yet), so the stance is filled in from the next turn.
      b.phaseOwn = true;
    }
  }
  if (!ok && q.firstWrite) b.firstWriteMiss = (b.firstWriteMiss ?? 0) + 1;
  // 写出的冠词就算选相 (1.0.108): decided on the question as it was asked; byWriting = this answer set the stance.
  const writes = ok && !itemTurn && writesStance(q, b);
  let byWriting = false;
  // A sentence whose slip is this very article neither picks the stance nor is punished for it on top of the slip.
  const artOff = writes && unsure && !b.phase && articleOff(input, verdict.read?.fix, b.word);
  const kills: Battle[] = [];
  let lastHitter: Battle | null = null;
  let playerDamage = 0;
  let crit = false;
  let newSpell = false;
  let perfect = false;
  let element: Element | null = null;
  /** 词性三相 result of this hit: right = weak point, wrong = resisted (Lv6+), soft = wrong but not punished yet. */
  let phaseFx: TurnReport['phase'] = null;
  // 读对意图: a correct hit that interrupts (蓄力/回血/逃跑) or a written answer that breaks a guard.
  const writtenQ = q.type === 'typed' || q.type === 'conj' || q.type === 'plural' || q.type === 'storm' || clozeTyped || (q.type === 'callout' && !!q.withArticle);
  const readRight = !itemTurn && ok && move !== 'cls' && ['charge', 'flee'].includes(intent.kind);
  let blocking = false;
  /** 稳住 answered wrong (rev 234): still blocks half of the first hit. */
  let halfBlock = false;
  /** 稳住 covered this wrong answer: the monsters' hits this turn cost no HP. */
  let guarded = false;
  /** 稳住, then the rift's 「定」, take this miss: no HP lost, the combo stays. */
  const covers = (): boolean => {
    if (b.cfx.guard) {
      b.cfx.guard -= 1;
      log.push({ text: `稳住护着你：这次答错不扣血、连击还在${b.cfx.guard ? `（还能护 ${b.cfx.guard} 次）` : ''}。`, tone: 'info' });
    } else if (s.rift?.calmLeft) {
      s.rift.calmLeft = false;
      log.push({ text: '裂隙祝福「定」：这一层第一次答错，不扣血、连击还在。', tone: 'info' });
    } else return false;
    return true;
  };
  let interrupted = false;
  const chorusStopped = new Set<Battle>();
  let cutFx: ReturnType<typeof cutCheck> = { notes: [], report: {} };
  let reviewFx: TurnReport['review'];
  if (!itemTurn) {
    b.qIndex += 1;
    if (q.type === 'sentence') b.sxUsed = (b.sxUsed ?? 0) + 1;
    if (q.gram && layer === 3 && !q.gram.pb?.blank) b.gramAsked = (b.gramAsked ?? 0) + 1;
    // 介词空 / 介词秘境: per-preposition and per-kind accuracy (more questions where you miss, 3-choice below 60%).
    if (q.gram?.pb && !cued) notePrep(s, q.gram.pb, knew);
    // 按需出语法 (1.0.50): right / asked per grammar, so weak and long-unseen grammar comes first.
    if (q.gram && !q.gram.pb && !cued && GRAM_LV[q.gram.sys] !== undefined) noteGram(s, q.gram.sys, knew);
    if (q.gram) noteRewrite(s, q.gram);
    // 规律书 2.0 (1.0.78): the same answer counted on its book entry (我的语法、三档、弱项).
    if (!cued && !unsure) noteBook(s, bookEntryOfQuestion(q, b.word), knew);
    if (b.notice) {
      const at = b.notice;
      const i = q.gram?.sys === 'notice' ? q.gram.nq ?? at.i : undefined;
      at.last = i !== undefined && !ok ? i : undefined;
      if (i !== undefined) {
        // Right once and it is not asked again; missed, it comes back after the others. A hint or a miss ends the C1
        // article bonus.
        if (ok) at.right = [...new Set([...(at.right ?? []), i])];
        if (!ok || q.whispered) at.miss = true;
        at.wrong = [...(at.wrong ?? []).filter((x) => x !== i), ...(ok ? [] : [i])];
        if (i === at.i) at.i += 1;
      }
    }
    if (q.gram?.sys === 'listen' || q.gram?.sys === 'blind') {
      b.listenDone = true;
      log.push({ text: `原文：${q.gram.full ?? ''}${q.gram.zh ? `（${q.gram.zh}）` : ''}`, tone: 'info' });
    }
    // 词族秘境: a mixed-up contrast only marks the word 易混 (审查修订: no progress is taken back).
    if (q.gram?.mix && !ok && s.words[b.word.id]) {
      const p = s.words[b.word.id];
      p.mix = [...new Set([...(p.mix ?? []), q.gram.mix])];
    }
    if (q.partner) b.partnerDone = true;
    // 单词记得牢不牢 (1.0.124): a 归名 word that waited too long is asked cold here, like a review at the 守火人.
    if (b.reviewMon && (q.dict || q.type === 'typed') && b.qIndex === 1) noteKeep(s, s.words[b.word.id], ok && !q.whispered);
    // 复习怪: its opening writing right → back to 归名 now (the gap restarts at 1 day).
    if (b.reviewMon && (q.dict || q.type === 'typed') && ok && !q.whispered && b.qIndex === 1) {
      const p = s.words[b.word.id];
      if (p && !p.retired && (p.lapsed || p.stage === 3)) {
        p.relapse += p.lapsed && !p.gap ? 1 : 0;
        delete p.gap;
        setGuiming(p, now(s), false, true);
        b.backToGuiming = true;
        log.push({ text: `✓ 还记得：${fullForm(b.word)} 回到归名。`, tone: 'good' });
      }
    }
    if (q.board) markBoard(s, q.board.sys);
    if (q.big || q.prompt97) b.ultUsed = true;
    if (q.whole) s.flags.wholeDone = countKind(String(s.flags.wholeDone ?? ''), q.whole.kind);
    if (q.echo) {
      b.echoDone = true;
      notePron(s, q.echo.cat, ok);
    }
    // 低语 (2026-11-21): a hinted answer is not 会写/认得, earns no resource and cannot be the 归名 blow.
    // The word is marked so its next appearance asks it again without the hint.
    if (q.whispered) {
      b.hinted = true;
      b.whispered = true;
      if (s.words[b.word.id] && !b.letterMon) s.words[b.word.id].hinted = true;
    } else if (ok && b.hinted) {
      b.hinted = false;
      if (s.words[b.word.id]) delete s.words[b.word.id].hinted;
    }
    // 审查修订: reading the page aloud (the answer was on screen) is teaching only: not 认得, not part of 全对跳阶.
    const taughtNow = !!q.aloud;
    if (!taughtNow && !q.review && !q.partner && q.type !== 'saying' && (!ok || q.whispered || near)) b.flawed = true;
    if (!taughtNow && !q.review && !q.partner && q.type !== 'saying' && !knew) b.wrongs = (b.wrongs ?? 0) + 1;
    if (ok && !q.whispered && !q.review && !q.partner && q.type === 'cloze' && !shownWords) b.usedOk = true;
    // 介词空 right: one review of the word and 会用 (not 会写).
    if (ok && !q.whispered && q.gram?.pb?.blank) {
      b.usedOk = true;
      reviewedByUse(s, b.word);
    }
    if (ok && !q.whispered && !q.review && !q.partner && !taughtNow) {
      if (q.voiced || shownWords) b.readOk = (b.readOk ?? 0) + 1; // 开口作答 / 抄词块: 认得, not 会写
      else if (q.type === 'typed' || q.type === 'conj' || q.type === 'plural' || q.type === 'sentence' || stormAll || (q.type === 'cloze' && q.clozeMode !== 'pick')) {
        b.writeOk = (b.writeOk ?? 0) + 1;
        if (!b.phrase) reviewedByWriting(s, verdict.word ?? b.word); // 写对就算复习 (rev 51)
        else for (const id of Object.keys(s.words)) if (WORD_BY_ID[id] && hasWord(`${b.phrase.a} ${b.phrase.b}`, WORD_BY_ID[id])) reviewedByWriting(s, WORD_BY_ID[id]);
      }
      else if (q.type === 'article' || q.type === 'pickDe' || q.type === 'pickZh' || q.type === 'callout' || q.type === 'cloze') b.readOk = (b.readOk ?? 0) + 1;
    }
    // 挑战怪 share (rev 342): the first written answer of a fight, and whether its spelling had shown before.
    if (!b.firstTry && !q.review && !q.partner && writtenQ) b.firstTry = !ok || q.whispered ? 'bad' : b.spellSeen ? 'ok' : 'dict';
    if (q.partner) {
      /* 复习伙伴: company, not a test — nothing on either word's record */
    } else if (q.voiced) {
      /* 开口作答: says nothing about spelling, so no 斩杀 check either way */
    } else if (!q.review) cutFx = cutCheck(s, b, q.fixed ? { ...q, whispered: cued } : q, first, knew);
    if (cutFx.notes.length) verdict.notes.push(...cutFx.notes);
    if (!q.review && !q.partner && !q.aloud) {
      noteAsk(b, q, layer, ok, verdict.correct);
      if (near) lastAsk(b)!.slip = true;
    }
    if (b.saying && ownDone(b) && !sayingDue(s, b, multi)) b.sayingDone = true;
    if (q.type === 'saying') {
      b.sayingDone = true;
      const x = q.say!;
      if (ok && x.cardId) {
        const id = x.cardId;
        s.sayings ??= {};
        const first = !s.sayings[id];
        s.sayings[id] = (s.sayings[id] ?? 0) + 1;
        log.push({ text: first ? `短句卡「${x.a} ${x.b}」收进了收集册。` : `又接上了「${x.a} ${x.b}」。`, tone: 'good' });
      } else if (ok) log.push({ text: `接上了：「${x.a} ${x.b}」`, tone: 'good' });
      else log.push({ text: `它替你说完：「${x.a} ${x.b}」`, tone: 'bad' });
    }

    // 言灵 (the only resource) and the 一气呵成 typed streak.
    const cfx = b.cfx;
    const critWasReady = cfx.critReady; // earned this turn = the *next* hit crits
    const typedLike = q.type === 'typed' || q.type === 'conj' || q.type === 'plural' || q.type === 'storm' || clozeTyped || (q.type === 'grammar' && !q.gram?.options);
    // 技能池: the cooldown starts when the skill is used, right or wrong.
    if (move === 'skill' && q.pool) b.poolCd[q.pool] = poolCdFor(s, q.pool, q.type === 'storm' && stormAll);
    // 0.4 techniques: 低语 is free (its price: no 会写, no resource, no 归名); 铭刻 / 齐鸣 cooldowns.
    // 天赋「滔滔不绝」: the finisher costs 3 instead of all of it.
    if (move === 'sentence') cfx.res = rank(s, 'taotao') ? Math.max(0, cfx.res - 3) : 0;
    const tf = (cfx.tf ??= {});
    // 静听: this question had 2 s more on its quick line (the answer before was a right listening one).
    if (tf.earNext) q.earMs = 2000;
    tf.earNext = false;
    if (b.fx.charm?.quickMs) q.earMs = (q.earMs ?? 0) + b.fx.charm.quickMs; // 秘术 Alles klar.
    if (q.whispered) tf.whispered = true;
    if (!ok || q.ms === undefined || q.ms >= 8000) tf.slow = true;
    // 铭刻 has no cooldown (Lucas 2026-11-20: encourage it); a miss on an inscribed question costs 1 resource.
    const kept = !ok && !!b.fx.keepRes;
    if (kept) {
      b.fx.keepRes = false;
      log.push({ text: '「Ich habe den Zug verpasst.」——这次答错，什么也没丢。', tone: 'good' });
    }
    if (q.inscribed && !ok && !kept) cfx.res = Math.max(0, cfx.res - CONFIG.tech.inscribeMissCost);
    // 言灵反噬 (语法线, Lucas 2026-11-25 provisional): breaking a grammar rule costs 1 resource point, never HP.
    if (q.gram && !ok && !kept && cfx.res > 0) {
      cfx.res -= 1;
      log.push({ text: '言灵反噬：规则没守住，资源 −1。', tone: 'bad' });
    }
    if (move === 'inscribe') cfx.inscribeCd = CONFIG.tech.inscribeCd;
    if (move === 'chorus') b.chorusCd = Math.max(1, CONFIG.tech.chorusCd);
    // 题型奖励表: a correct answer earns its row's resource (guardians: +1 for every answer instead, their passive).
    if (ok && move !== 'skill' && !q.whispered) cfx.res += QTYPES[qKey(q)].res;
    if (critRunNeeded(s) && typedLike && q.type !== 'storm') {
      if (knew) {
        cfx.run += 1;
        if (cfx.run >= critRunNeeded(s) && !cfx.critReady) {
          cfx.critReady = true;
          cfx.run = 0;
          log.push({ text: `连写对 ${critRunNeeded(s)} 个：下一击必暴。`, tone: 'good' });
        }
      }
    }
    // Any wrong answer breaks the writer's streak (it carries across fights otherwise).
    if (!knew && !kept) cfx.run = 0;
    cfx.res = Math.min(cfx.res, resMax(s));

    // 齐鸣: a mate's name written right is not asked for again, whatever became of the target (no ring, no hit).
    const named = q.mates && multi ? pack.filter((o) => o !== b && !o.outcome && q.mates!.includes(o.word.id) && b.chorusHits?.includes(o.word.id)) : [];
    for (const o of named) nameWritten(o, 'typed', flat(fullForm(o.word)), !q.whispered);

    // --- 1. You act first.
    if (ok) {
      const afterWrong = b.wrongStreak > 0;
      b.wrongStreak = 0;
      if (q.type === 'callout') b.named = true;
      if (q.type !== 'saying' && !q.review && q.gram?.sys !== 'listen') b.step += 1; // 听段题 doesn't move the ladder
      s.combo += 1;
      if (readRight && move !== 'skill') s.combo += 1; // 读对意图并出对克制招式，连击额外 +1
      talentOnRight(s, b, q, log, afterWrong);
      // 即时战 (系统审查 2026-11-26, replaces 弹反): a right answer while its attack is casting means you take no hit.
      if (rt === 'act' && intent.kind === 'attack' && !b.parryReady) {
        b.parryReady = true;
        log.push({ text: '读条里答对了：它这一下打不中你。', tone: 'good' });
      }
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      if (q.fixed) {
        fxEarn(s, b, 'retry');
        log.push({ text: '改一次：改对了，这一下没挨打。这个词还是记成写错过。', tone: 'info' });
      }
      if (q.byEar && !q.whispered) fxEarn(s, b, 'ear');
      if (q.called) fxEarn(s, b, 'call');
      // 传说「余烬」: every 5th combo heals 5% of max HP.
      if (s.combo % 5 === 0 && wearsLegend(s, 'comboHeal')) {
        const heal = Math.max(1, Math.round(maxHp(s) * 0.05));
        s.hp = Math.min(maxHp(s), s.hp + heal);
        log.push({ text: `余烬：连击 ${s.combo}，回复 ${heal} 生命。`, tone: 'good' });
      }

      if (move === 'skill' && q.type === 'steady') {
        // 稳住 (rev 425): no damage; the next 2 wrong answers cost no HP and keep the combo.
        cfx.guard = 2;
        log.push({ text: `「稳住」——你沉下身子。接下来${cfx.guard === 3 ? '三' : '两'}次答错，都不扣血、不断连击。`, tone: 'good' });
        if (ownDone(b) && !b.cutReady && !shieldUp(b) && nothingNew(s, b, multi)) {
          m.hp = 0;
          log.push({ text: `${tagOf(b)}该问的都答对了，它撑不住了。`, tone: 'good' });
        }
      } else {
        const atk = attack(s);
        // 低语: the hinted question hits like one tier easier (typed → choice armor, hard → typed, no armor break).
        const tier = (q.whispered ? Math.max(0, qTier(q) - 1) : qTier(q)) as 0 | 1 | 2;
        let mult = between(rng, CONFIG.damage.roll[0], CONFIG.damage.roll[1]);
        const pen = 0.05 * rank(s, 'bifeng'); // 落笔
        // 0.4: the question type no longer multiplies damage (armor does that, below). Gear affixes stay.
        if (q.type === 'storm') {
          // rev 234: attack × (1 + 0.5 × forms right); talent 连写 +10% per form per point.
          const n = q.forms ? b.stormHits ?? 0 : 1;
          mult *= (1 + 0.5 * n) * (1 + pen);
          log.push({ text: `墨水风暴：连写对 ${n}${q.forms ? ` / ${q.forms.length}` : ''} 种形式。`, tone: 'good' });
        } else if (typedLike) mult *= 1 + pen; // 天赋「笔锋」; no question-type gear affix
        if (q.pool && MULT[q.pool]) {
          mult *= MULT[q.pool]!;
          log.push({ text: `${POOL[q.pool].zh}：×${MULT[q.pool]}。`, tone: 'good' });
        }
        if (q.type === 'sentence') {
          if (has(s.level, 'layerElement')) element = ELEMENT_BY_GENDER[genderOf(b.word) ?? 'n'];
        }
        if (q.inscribed) mult *= CONFIG.tech.inscribeMult;
        if (rt && q.spoken) mult *= REALTIME.spokenMult; // 即时战: 开口说对的攻击伤害 +20%
        if (q.prompt97) {
          const full = b.ultHits === 2;
          mult *= full ? ULT97.full : ULT97.target;
          const text = near ? '有小错' : full ? (q.prompt97.link ? '写得没错' : '三个词都用上了') : '只用上了它的词';
          log.push({ text: `${q.prompt97.link ? '小段落' : '提示词造句'}：${text}，×${full ? `${ULT97.full}，横扫！` : `${ULT97.target}。`}`, tone: 'good' });
        } else if (q.big) {
          const x = unsure ? CONFIG.ultimate.near : CONFIG.ultimate.right;
          mult *= x;
          log.push({ text: `终极技能：${near ? '有小错' : unsure ? '你判自己写对了' : '整句写对了'}，×${x}。`, tone: 'good' });
        } else if (near) {
          mult *= CONFIG.nearMiss;
          log.push({ text: `有小错：这一击 ×${CONFIG.nearMiss}。`, tone: 'info' });
        }
        if (b.fx.doubleNext) {
          mult *= 2;
          b.fx.doubleNext = false;
          log.push({ text: '「Der Zug fährt ab!」——这一击翻倍。', tone: 'good' });
        }
        // 怪物诅咒: a hard question answered right breaks it.
        if (tier === 2 && b.curse) {
          log.push({ text: b.curse === 'forget' ? '遗忘解除：提示和中文回来了。' : '沉默解除：又能读出来了。', tone: 'good' });
          delete b.curse;
        }
        // 刻字 denn (0.6, 25 级): a hard question answered right hits +20% per engraved item.
        if (tier === 2 && engraved(s, 'denn')) mult *= 1 + CONFIG.engrave.bonus * engraved(s, 'denn');
        // 语气词孔 mal / doch (45): a right 终结技 that uses the engraved particle in its pattern.
        if (isFinisher(q)) {
          const pb = particleBonus(s, input);
          if (pb) {
            mult *= 1 + pb.add;
            log.push({ text: `语气词 ${pb.word}：+${Math.round(pb.add * 100)}%${pb.varied ? '（连用三个不同的小词）' : ''}。`, tone: 'good' });
          }
        }

        const g = genderOf(b.word);
        mult *= comboMult(s.combo);
        mult *= charmDamage(s, b, typedLike);
        const gsys = q.gram?.sys;
        if (!q.whispered) for (const g of fillGems(s, gsys)) (b.gemFilled ??= []).push(g.sys);
        const gDmg = gemSum(s, gsys, 'dmg');
        if (gDmg) mult *= 1 + gDmg; // 言石
        const phones = gear(s).phones;
        if (phones && listenQ(q)) mult *= 1 + phones.main + PHONES_PER_TIER * itemTier(phones, gearRegion(s)); // 耳机
        if (typedLike) mult *= 1 + dictMain(gear(s).dict); // 词典 (系统审查 2026-11-26)

        // Crits: forced ones first (接句怪, 初识暴击), then the random roll.
        if (q.type === 'saying') {
          crit = true;
        } else if (b.stage === 0 && b.kind === 'new' && !b.firstCorrectDone) {
          crit = true;
          newSpell = true;
        } else if (!unsure && perfectSpell(s, q, input, ok)) {
          // 完美言灵 (B1 起): a flawless sentence with a clause or a modifier — a sure crit at ×2.5.
          crit = true;
          perfect = true;
        } else if ((s.flags.wortgewalt as number) > 0) {
          crit = true;
        } else if (critWasReady) {
          crit = true;
          cfx.critReady = false;
        } else if (speedCrit(s, q)) {
          crit = true;
        } else {
          const chance = Math.min(CONFIG.player.critCap, critChance(s) + (tf.sharp ?? 0) + (b.fx.charm?.crit ?? 0) + (typedLike && wearsLegend(s, 'inkCrit') ? 0.1 : 0) + (typedLike && setOn(s, 'typedCrit') ? SET.crit : 0));
          crit = rng() < chance;
        }
        if (q.type !== 'saying') b.firstCorrectDone = true;
        tf.sharp = 0;
        if (perfect) {
          mult *= PERFECT.mult;
          log.push({ text: '完美言灵：整句没错，还用了从句或修饰语。', tone: 'crit' });
        } else if (crit) mult *= critMultFor();
        // 护甲和破甲: a hard question (or writing through a guard) breaks the armor for this hit and the next two.
        const stanceMove = move === 'attack' || move === 'inscribe' || move === 'whisper' || move === 'chorus' || move === 'sentence';
        if (stanceMove && needsPhase(b) && !artOff) {
          const pc = phaseCase(b);
          // Not punished yet: Lv1–5, and the first level of each case (acc at 7, dat at 15).
          const soft = (b.perfekt && s.level <= CONFIG.perfekt.softUntil) || s.level <= CONFIG.phase.softUntil || (pc === 'acc' && s.level === CONFIG.phase.accFrom) || (pc === 'dat' && s.level === CONFIG.phase.datFrom);
          if (writes && !phaseRight(b)) (b.phase = phaseShown(b)!), (b.phaseAuto = false), (byWriting = true);
          phaseFx = phaseRight(b) ? 'right' : soft ? 'soft' : 'wrong';
          if (b.perfekt && phaseFx !== 'soft' && !q.whispered && !b.phaseAuto) noteBook(s, entryForKind('perfekt'), phaseFx === 'right');
        }
        if (phaseFx === 'wrong') {
          // Resisted: whatever break it had is gone, and this hit meets doubled armor.
          if (m.broken > 0) log.push({ text: '破甲被抵消了。', tone: 'bad' });
          m.broken = 0;
        }
        const wasBroken = m.broken > 0;
        if ((tier === 2 || q.pool === 'seal') && !wasBroken && phaseFx !== 'wrong') {
          // 誊写 (笔锋大天赋; 系统审查 2026-11-26 加强): a break lasts 5 hits instead of 3.
          m.broken = CONFIG.armor.breakHits + (rank(s, 'tengxie') ? 2 : 0);
          log.push({ text: `难题破甲：这一下和之后 ${m.broken - 1} 下无视护甲。`, tone: 'good' });
        }
        // Right stance = the hit meets armor one tier lower (a choice answer as if typed, a typed one ignores it).
        const armor = phaseFx === 'right' ? effArmor(s, b, tier === 0 ? 1 : 2) : phaseFx === 'wrong' ? effArmor(s, b, tier === 2 ? 1 : tier, CONFIG.phase.wrongArmor) : effArmor(s, b, tier);
        if (m.broken > 0) m.broken -= 1;
        // 按性别的伤害词缀 (游戏设计 九): only on a right stance; a 复数怪 has no gender bonus.
        if (phaseFx === 'right' && !b.pluralMon) mult *= 1 + affixTotal(s, g === 'm' ? 'vsMasc' : g === 'f' ? 'vsFem' : g === 'n' ? 'vsNeut' : '-');
        const chorusMult = mult; // 齐鸣: the mates take the same hit before their own armor
        mult *= 1 - armor * (1 - Math.min(0.9, gemSum(s, q.gram?.sys, 'pen'))); // 言石 穿透
        const ph = phaseOf(b);
        if (phaseFx === 'right') {
          b.phaseHit = true;
          // 相亲和: the first right hit on a matching monster (per pick) gives +2 instead of +1.
          const aff = affinityMatch(s, b) && !b.affinityPaid;
          if (aff) b.affinityPaid = true;
          const gain = aff ? CONFIG.gear.affinityRes : CONFIG.phase.rightRes;
          if (resMax(s) && move !== 'sentence') cfx.res = Math.min(resMax(s), cfx.res + gain);
          if (has(s.level, 'layerElement')) element = ELEMENT_BY_GENDER[b.pluralMon ? 'pl' : genderOf(b.word) ?? 'n'] ?? element;
          if (wearsLegend(s, 'articleJudgement')) b.judgement = true;
          log.push({ text: `${b.phase} 选对了：护甲降一档${resMax(s) && move !== 'sentence' ? `，${resName(s)} +${gain}${aff ? `（护符亲和 ${affinityOf(s)} 共鸣）` : ''}` : ''}。`, tone: 'good' });
        } else if (phaseFx === 'wrong') log.push({ text: `${b.phase ? `${b.phase} 选错了` : `没选${stanceZh(b)}`}：${phaseWrongWhy(b)}。护甲翻倍。`, tone: 'bad' });
        else if (phaseFx === 'soft') log.push({ text: `${b.phase ? `${b.phase} 不对` : `没选${stanceZh(b)}`}：这里要 ${phaseShown(b) ?? ph}${b.pluralMon ? '（复数一律 die）' : phaseCase(b) === 'acc' ? '（第四格）' : phaseCase(b) === 'dat' ? '（第三格）' : ''}。这一级还不罚。`, tone: 'sys' });
        // 认过 (1.0.26): a first pick right in a fight that taught nothing proves the gender; a picked wrong-gender
        // stance takes the proof back (a wrong case form on a known gender does not).
        // 1.0.108: an article that was written is judged by the typed-article rule above (a hinted or copied one proves nothing).
        if (phaseFx === 'right' && !byWriting && !b.phaseAuto) b.phaseOwn = true;
        if (phaseFx === 'right' && !byWriting && !b.phaseAuto && !b.phaseMiss && !artBefore && !b.pluralMon && !b.perfekt) setArtKnown(s, b.word, true);
        else if ((phaseFx === 'wrong' || phaseFx === 'soft') && b.phase && !b.phaseAuto) {
          b.phaseMiss = true;
          if (!b.perfekt && !b.pluralMon && genderSlip(b.word, b.phase)) setArtKnown(s, b.word, false);
          // The log just said the right one (not haben: that says sein).
          if (phaseFx === 'soft' || intent.caseArt || b.perfekt) b.artSeen = true;
        }
        mult *= talentDamage(s, b, q, { typedLike, clozeTyped, tier, phaseRight: phaseFx === 'right', broken: wasBroken || tier === 2, log });
        if (b.structMon && q.gram?.sys !== 'struct') mult *= STRUCT.otherMult;
        if (b.pronMon && !q.echo) mult *= PRON_MON.otherMult;
        if (b.b2Mon && !q.gram?.special && (!b.rwKind || rewritesLeft(b).length)) mult *= B2_CFG.otherMult;
        const judged = b.judgement;
        if (judged) {
          mult *= 2;
          b.judgement = false;
        }
        if (q.type === 'article' && wearsLegend(s, 'articleJudgement')) b.judgement = true;
        // 传说「回声」: a listening question answered right makes the next hit ×1.5.
        if (b.echoNext) {
          mult *= 1.5;
          b.echoNext = false;
        }
        if (listenQ(q) && wearsLegend(s, 'listenEcho')) b.echoNext = true;

        const charging = intent.kind === 'charge';
        mult = Math.min(mult, CONFIG.damage.maxMultiplierOfBase);
        playerDamage = Math.max(1, Math.round(atk * mult));
        if (b.tutorial === 'loss') playerDamage = Math.min(playerDamage, 3);
        // 精英 2.0 护盾 (1.0.79): the article is asked on the stance, not by a question of its own (the stance already
        // is the article question). While the shield stands, a hit with the wrong stance does not get through and the
        // stance is cleared for a fresh pick; the first right-stance hit breaks it and lands in full. A move with no
        // stance (a skill) breaks it when the article was written in its answer, else it does half and cannot break it.
        // A stance this level does not punish yet ('soft') does half.
        let shieldBlocked = false;
        if (shieldUp(b)) {
          if (move === 'skill' && !q.options && (q.type === 'storm' || typedArticle(q.answer ?? '', b.word))) {
            b.shieldDown = true;
            log.push({ text: '护盾碎了：冠词写对了。', tone: 'good' });
          } else if (!(stanceMove && needsPhase(b))) playerDamage = Math.max(1, Math.round(playerDamage * ELITE_SHIELD_MULT));
          else if (phaseFx === 'right') {
            b.shieldDown = true;
            log.push({ text: `护盾碎了：冠词${byWriting ? '写' : '选'}对了。`, tone: 'good' });
          } else if (phaseFx === 'soft') playerDamage = Math.max(1, Math.round(playerDamage * ELITE_SHIELD_MULT));
          else {
            shieldBlocked = true;
            playerDamage = 0;
            b.phase = undefined;
            b.phaseAuto = false;
            log.push({ text: '护盾挡住了：冠词不对，重选再打。', tone: 'bad' });
          }
        }
        // The saying alone never finishes it: the word itself still has to be answered. Nor does reading its page aloud.
        if ((q.type === 'saying' && !ownDone(b)) || q.aloud) playerDamage = Math.max(1, Math.min(playerDamage, m.hp - 1));
        // 残句: each right step takes a third; only writing it whole finishes it.
        if (b.phrase) {
          const whole = q.type === 'sentence';
          b.phraseStep = whole ? 3 : Math.min(2, (b.phraseStep ?? 0) + 1);
          playerDamage = whole ? m.hp : Math.max(1, Math.min(Math.ceil(m.maxHp / 3), m.hp - 1));
        }
        const dealt = playerDamage;
        // 没有新的可问就打死 (一场里的出题顺序): nothing it could still ask is new, so this answer ends it.
        if (playerDamage < m.hp && !shieldBlocked && !b.cutReady && !shieldUp(b) && !q.aloud && nothingNew(s, b, multi)) {
          playerDamage = m.hp;
          log.push({ text: `${tagOf(b)}该问的都答对了，它撑不住了。`, tone: 'good' });
        }

        m.hp -= playerDamage;
        // 提示词造句 sweep: every other monster takes half, never below 1 HP (the last blow answers its own word).
        if (q.prompt97 && b.ultHits === 2 && multi) {
          const hit: string[] = [];
          for (const o of alive0) {
            if (o === b || o.outcome) continue;
            const d = Math.min(o.monster.hp - 1, Math.round(playerDamage * ULT97.sweep));
            if (d <= 0) continue;
            o.monster.hp -= d;
            hit.push(String(d));
          }
          if (hit.length) log.push({ text: `横扫：其余的怪各吃 ${hit.join('、')}。`, tone: 'good' });
        }
        const gHeal = gemSum(s, q.gram?.sys, 'heal');
        if (gHeal) s.hp = Math.min(maxHp(s), s.hp + Math.max(1, Math.round(maxHp(s) * gHeal))); // 言石 回血
        s.stats.maxHit = Math.max(s.stats.maxHit, dealt);
        if (crit) s.stats.crits += 1;
        // (A crit calls it by its name aloud: der Durst!)
        if (crit && b.word.art && sayName(s, b)) b.artSeen = true;
        if ((charging || intent.kind === 'flee') && !shieldBlocked) interrupted = true;
        if (tier === 2 && rank(s, 'fengli')) tf.sharp = 0.1 * rank(s, 'fengli');
        if (rank(s, 'gesuo') && phaseFx === 'right' && caseQ(b, q) && b.turn - (b.chainAt ?? -99) >= 3 && chainForms(b.word)) {
          b.chainOffer = true;
          b.chainAt = b.turn;
          log.push({ text: '格位连锁：趁它还没回神，换一个格再叫它一次！', tone: 'good' });
        }
        if (isFinisher(q) && rank(s, 'yuyun')) tf.glow = 3; // this turn + the next 2
        if (rank(s, 'yishou') && (cfx.guard ?? 0) > 0 && move !== 'skill' && !shieldBlocked) {
          const d = Math.max(1, Math.round(attack(s) * (1 - effArmor(s, b, 0)) * between(rng, CONFIG.damage.roll[0], CONFIG.damage.roll[1])));
          m.hp -= d;
          playerDamage += d;
          log.push({ text: `以守为攻：顺势再一下，${d}。`, tone: 'good' });
        }
        // 心流: each right answer adds a 30% chase (never the 归名 blow: it lands only while the monster has HP to spare).
        if ((tf.flow ?? 0) > 0 && m.hp > 1 && !shieldBlocked) {
          const d = Math.max(1, Math.min(m.hp - 1, Math.round(playerDamage * 0.3)));
          m.hp -= d;
          playerDamage += d;
          log.push({ text: `心流追击 ${d}。`, tone: 'good' });
        }
        if (element === 'ice' && !shieldBlocked) m.chilled = true;
        if (element === 'fire' && !shieldBlocked) m.burn = CONFIG.status.burnTurns;
        if (element === 'poison' && !shieldBlocked) m.poison = Math.min(CONFIG.status.poisonMaxStacks, m.poison + 1);

        // 齐鸣 (rev 49): only when the target's stance is right (or there is no stance to pick, e.g. 复数 crowds
        // without a pick yet are excluded by needsPhase). The mates sharing that stance take the same hit (crit, hard
        // question, combo all count) against their own right-stance armor; 刻字 auch +20% each. A charging mate is
        // interrupted. A wrong or soft stance on the target: only the target is hit, no chorus.
        if (q.chorus && multi) {
          const hitOthers: string[] = [];
          const rings = needsPhase(b) ? phaseFx === 'right' : true;
          if (!rings) log.push({ text: '冠词没选对：齐鸣没响，只打中了目标。', tone: 'bad' });
          for (const o of rings ? chorusMates(b, pack).filter((x) => !q.mates?.includes(x.word.id) || named.includes(x)) : []) {
            const auch = 1 + CONFIG.engrave.bonus * engraved(s, 'auch');
            const oArmor = needsPhase(o) ? effArmor(s, o, tier === 0 ? 1 : 2) : effArmor(s, o, tier);
            const d = Math.max(1, Math.round(atk * Math.min(chorusMult, CONFIG.damage.maxMultiplierOfBase) * auch * (1 - oArmor)));
            o.monster.hp = Math.max(0, o.monster.hp - d);
            if (o.monster.broken > 0) o.monster.broken -= 1;
            if (o.intent.kind === 'charge' || o.intent.kind === 'flee') chorusStopped.add(o);
            o.phaseHit = true;
            if (nothingNew(s, o, true)) o.monster.hp = 0;
            hitOthers.push(`${logName(o, o.word.erode ? '另一只' : plateMeaning(o.word, s.settings))} ${d}${chorusStopped.has(o) ? '（打断）' : ''}`);
          }
          if (hitOthers.length) log.push({ text: `齐鸣：${hitOthers.join('，')}。`, tone: 'good' });
        }
        // und: the second named monster takes the same blow (against its own armor; a finisher breaks it anyway).
        if (q.undWord && multi) {
          const o = pack.find((x) => x !== b && !x.outcome && x.word.id === q.undWord!.id);
          if (o) {
            const d = Math.max(1, Math.round(dealt * (1 - effArmor(s, o, tier))));
            const clean = verdict.read?.as === 'right';
            if (clean || ownInLine(input, verdict.read?.fix, o.word)) nameWritten(o, askKey(q), formInLine(o.word, q.answer), clean && !q.whispered);
            o.monster.hp = nothingNew(s, o, true) ? 0 : Math.max(0, o.monster.hp - d);
            log.push({ text: `und：${logName(o, plateMeaning(o.word, s.settings))} 也挨了 ${d}。`, tone: 'good' });
          }
        }

        const tag = (judged ? '冠词审判！' : '') + (crit ? (newSpell ? '初识暴击 ' : '暴击 ') : '');
        const el = element ? `（${ELEMENT_ZH[element]}）` : '';
        log.push({ text: `${tag}你造成 ${playerDamage} 点伤害${el}。`, tone: crit ? 'crit' : 'good' });
      }

      // 审查修订 (额外伤害): a context-review question, a notice question, the mirror's pronoun and the 结构魔's weil
      // clause never finish it — at most down to 1 HP; the last blow has to answer its own word.
      // 告示怪 / 信件怪: every content question right once and it falls; a right answer may also finish it.
      if (b.letterMon && q.gram?.sys === 'notice' && ok && b.notice) {
        const n = noticeById(b.notice.id);
        if (n && (b.notice.right?.length ?? 0) >= n.qs.length) m.hp = Math.min(m.hp, 0);
      }
      if (m.hp <= 0 && extraHit(q) && !b.letterMon && !ownDone(b)) {
        m.hp = 1;
        // C1 文章 not read yet: it holds at 1 HP until every content question was asked, so all-right can pay.
        const artLeft = q.gram?.sys === 'notice' && c1ArticleOpen(s, b) && b.notice!.i < (noticeById(b.notice!.id)?.qs.length ?? 0);
        if (!artLeft) {
          b.finishOwn = true;
          log.push({ text: `${tagOf(b)}只剩一口气：最后一下要答它自己的词。`, tone: 'info' });
        } else log.push({ text: `${tagOf(b)}只剩一口气，可文章还有题没答：答完它们，最后一下再答它自己的词。`, tone: 'info' });
      }
      const due = m.hp <= 0 ? owes(s, b, multi) : null;
      if (due) {
        m.hp = 1;
        log.push({ text: `${tagOf(b)}${due}`, tone: 'info' });
      }
      // 精英 2.0 三词合击: the last part holds at 1 HP; its last blow is the combo sentence.
      if (m.hp <= 0 && holdForCombo(b)) holdCombo(b, log);
      if (m.hp <= 0) {
        const overkill = -m.hp;
        m.hp = 0;
        b.outcome = 'win';
        if (q.type === 'storm' && multi && overkill > 0) spillStorm(s, pack, b, overkill, typedLike, log);
        b.lastKillTyped = typedQ && !q.whispered && !q.review && (q.type === 'sentence' ? verdict.word?.id === b.word.id : true);
        if (q.type === 'typed' && !q.withArticle && hasArticleQuestion(b.word)) b.lastKillTyped = false;
        // A noun's 归名 blow must write the article: only a form cloze that includes one (den Tee) counts.
        if (q.type === 'cloze' && hasArticleQuestion(b.word) && !((q.clozeMode === 'form' || q.dict) && ARTICLE_RE.test(q.answer ?? ''))) b.lastKillTyped = false;
        if (b.wroteClean) b.lastKillTyped = true; // written by heart earlier in this fight
        log.push({ text: `${tagOf(b)}散了。`, tone: 'sys' });
        kills.push(b);
      }
    } else {
      if (move === 'skill' && q.type === 'steady') {
        cfx.guard = 1;
        log.push({ text: '「稳住」——没答对，只保得住下一次答错。', tone: 'info' });
      } else if (covers()) {
        guarded = true;
      } else if (b.fx.charm?.keepCombo) {
        b.fx.charm.keepCombo = false;
        log.push({ text: '「Keine Ahnung.」——这次答错，连击还在。', tone: 'info' });
      } else {
        const half = starOf(s, q) ? '星位' : setOn(s, 'comboHalf');
        s.combo = half ? Math.floor(s.combo / 2) : 0;
        if (s.combo) log.push({ text: `${half}：连击只减半（${s.combo}）。`, tone: 'info' });
      }
      b.wrongStreak += 1;
      // haben / sein picked wrong as well: said here and not asked again (of two, a second try is no question).
      if (b.perfekt && b.phase && !b.phaseAuto && needsPhase(b) && !phaseRight(b)) {
        phaseFx = s.level <= CONFIG.perfekt.softUntil ? 'soft' : 'wrong';
        if (phaseFx === 'wrong' && !q.whispered) noteBook(s, entryForKind('perfekt'), false);
        log.push({ text: `${b.phase} 不对：这里要 ${phaseShown(b)}。`, tone: 'bad' });
        b.artSeen = true;
      }
      if (b.stage === 2 && !b.slipped && b.kind === 'due' && !q.review) {
        b.slipped = true;
        log.push({ text: '错了。它长回一颗牙（归名 1/3）。', tone: 'bad' });
      }
      if (stray) {
        const d = Math.max(1, Math.round(attack(s) * (1 - effArmor(s, stray, 0)) * CONFIG.pack.strayMult * between(rng, CONFIG.damage.roll[0], CONFIG.damage.roll[1])));
        stray.monster.hp = Math.max(firstWriteDue(s, stray) ? 1 : 0, stray.monster.hp - d);
        log.push({ text: `你喊 ${input}，应声的是 ${fullForm(stray.word)}：只有 ${d}。`, tone: 'bad' });
        if (stray.monster.hp <= 0) {
          stray.outcome = 'win';
          stray.lastKillTyped = !!stray.wroteClean;
          kills.push(stray);
          log.push({ text: `${fullForm(stray.word)} 被打散了。`, tone: 'sys' });
        }
      } else log.push({ text: q.type === 'callout' ? `没有谁叫 ${input}。落空。` : '没叫对。它没反应。', tone: 'bad' });
      // 接句怪: its other half is asked once. When that was all it had left, it has said it now, and goes.
      if (q.type === 'saying' && ownDone(b) && !b.cutReady && !shieldUp(b) && !owes(s, b, multi) && nothingNew(s, b, multi)) {
        m.hp = 0;
        b.outcome = 'win';
        b.lastKillTyped = !!b.wroteClean;
        log.push({ text: `${tagOf(b)}话说完了，没有别的可问，自己散了。`, tone: 'sys' });
        kills.push(b);
      }
    }

    // A cast that this broke is over: the next one starts with nothing answered yet.
    if (rt === 'act') b.rtAnswer = interrupted ? undefined : { ok, sys: q.gram?.sys, covered: guarded };

    for (const o of named) if (!o.outcome && nothingNew(s, o, true)) o.monster.hp = 0;

    // 这一趟的强化 (boons.ts): the streaks, 满墨, 硬骨头. A teaching turn, a review question and the like count for nothing.
    if (!taughtNow && !q.review && !q.partner && q.type !== 'saying') {
      const bo = boonsOnAnswer(s, b, { ok, hinted: !!q.whispered, written: typedQ, hard: qTier(q) === 2, inscribed: !!q.inscribed, finisher: isFinisher(q), slip: phaseFx === 'wrong' }, log);
      if (bo.res && resMax(s) && move !== 'sentence') cfx.res = Math.min(resMax(s), cfx.res + bo.res);
      if (bo.heal) heal(s, bo.heal, '硬骨头', log);
      // 武器的词条 (gearfx.ts): written right, without a hint.
      if (ok && !q.whispered && !q.voiced) gearOnAnswer(s, b, { own: ownWritten(b, q, verdict.word), inscribed: q.inscribed, whole: q.type === 'sentence' }, log);
    }

    // Target died and nobody else is left: the fight ends before anyone acts.
    if (pack.every((x) => x.outcome === 'win')) {
      syncShared(b, pack);
      return finish(s, b, { correct: ok, verdict, playerDamage, crit, newSpell, monsterDamage: 0, parried: false, element, log, outcome: 'win', readRight, kills, killer: null, phase: phaseFx, ...cutFx.report, review: reviewFx });
    }
  }

  // --- 2. Every monster still standing acts (即时战: only when its cast bar runs out).
  let monsterDamage = 0;
  let parried = false;
  const target = b;
  if (rt === 'tick' && b.parryReady) {
    // Answered right during its cast: this attack misses.
    blocking = true;
    b.parryReady = false;
  }
  // Do the hits that land now follow a miss? In 即时战 a cast that ran out before a right answer is one (1.0.123: its hits
  // used to count as after a right answer, so glasses, 守心, 稳住 and all else that softens a miss did nothing there).
  const last = rt === 'tick' ? b.rtAnswer : undefined;
  if (rt === 'tick') b.rtAnswer = undefined;
  const missed = rt === 'tick' ? !blocking && !last?.ok : !ok;
  const missSys = last ? last.sys : q.gram?.sys;
  let struck = false;
  /** Does this miss cost no HP? Asked when a hit is about to land, so a monster that only talks uses nothing up. */
  const spared = (): boolean => {
    if (last?.covered) log.push({ text: '刚才那次答错被护住了：这一下不扣血。', tone: 'good' });
    else if (rt !== 'tick' || last || !covers()) {
      // 套装 4 件 「每场第一次答错不扣血」: everything that hits you for that one miss.
      const set = b.fx.setSpared ? '' : setOn(s, 'firstMissFree');
      if (!set) return false;
      b.fx.setSpared = true;
      log.push({ text: `${set}：这次答错不扣血。`, tone: 'good' });
    }
    return true;
  };
  if (rt !== 'act')
    for (const actor of pack) {
      if (actor.outcome) continue;
      actAs(actor);
    }
  function actAs(b: Battle) {
    const m = b.monster;
    const intent = b.intent;
    const say = (l: LogLine) => log.push(multi ? { ...l, text: `${tagOf(b)}：${l.text}` } : l);
  const monsterCrit = target.wrongStreak >= 2;
  // 防具 (1.0.125): the coat works on every hit, the glasses only after a wrong answer.
  const armor = throughCoat(s) * (missed ? throughGlasses(s) : 1);
  // 铁壁: the turn the right stance landed, hits on you are lighter.
  const takenMult = (phaseFx === 'right' ? 1 - 0.05 * rank(s, 'tiebi') : 1) * (missed ? 1 - Math.min(0.5, gemSum(s, missSys, 'guard')) : 1);
  const chillMult = (m.chilled ? CONFIG.status.iceDamageMult : 1) * (1 + CONFIG.armor.monsterDmgPerLevelBelow * Math.max(0, m.lvl - s.level));

  // 答对不挨打 (游戏性评估 2026-12-09): turn-based only. A right answer (not a 药片 turn) makes the target's action miss;
  // a wrong one hits ×wrongMult, × the trip's 连斩 risk (src/core/run.ts). Pack mates still act (齐鸣 stops them).
  const turnBased = !rt;
  let warded: boolean | undefined; // 护身 takes the whole of one monster's action
  const parryRight = turnBased && ok && !itemTurn && b.tutorial !== 'loss'; // the scripted Lv4 loss must still land
  const wrongTurnMult = turnBased && !itemTurn ? CONFIG.monster.wrongMult * runMult(s) : 1;
  const hitPlayer = (raw: number) => {
    let d = Math.max(1, Math.round(raw * armor * (missed ? wrongHitShare(s) * wrongTurnMult : 1) * (b.fx.cheap ? 0.5 : 1) * takenMult * charmTaken(target, !missed) * boonHurt(s, target) * (missed ? stackHurt(s, target) : 1)));
    struck = true;
    if (missed) guarded ||= spared();
    if (guarded) d = 0;
    if (d > 0 && (warded ??= boonBlocks(s, target, log))) d = 0;
    const tfx = target.cfx.tf;
    if (d > 0 && tfx?.voiceShield) {
      d = Math.max(1, Math.round(d * 0.7));
      tfx.voiceShield = false;
    }
    if (d > 0 && (tfx?.ward ?? 0) > 0) {
      const soak = Math.min(d, tfx!.ward!);
      tfx!.ward! -= soak;
      d -= soak;
    }
    monsterDamage += d;
    s.hp -= d;
    if (d > 0) lastHitter = b;
  };

  const cf = b.fx.charm;
  if (b === target && (cf?.delay ?? 0) > 0 && !b.outcome && intent.kind !== 'wait' && !interrupted) {
    cf!.delay! -= 1;
    say({ text: '它被你那句话拖住了，这回合没出手。', tone: 'good' });
  } else if ((interrupted && b === target) || chorusStopped.has(b)) {
    // 「Wie bitte?」 cancels silently; a charge (on the target, or a mate hit by 齐鸣) says it broke.
    if (intent.kind === 'charge') say({ text: '打断了！它憋的那口气散了。', tone: 'good' });
  } else {
    if (parryRight && b === target && (intent.kind === 'attack' || intent.kind === 'charge')) {
      parried = true;
      say({ text: intent.kind === 'charge' ? '你答对了：它憋的那一下没砸下来。' : '你答对了：它这一下落空。', tone: 'good' });
      return;
    }
    switch (intent.kind) {
      case 'attack': {
        if (blocking && b === target) {
          parried = true;
          say({ text: '你在它读条时答对了：这一下躲开了。', tone: 'good' });
          break;
        }
        let per = m.dmg * dmgMult * chillMult * (monsterCrit ? 1.5 : 1);
        // 多段: a correct answer on this monster stops it after the first hit.
        const hitsN = ok && !q.tick && b === target && intent.hits > 1 ? 1 : intent.hits;
        if (hitsN < intent.hits) say({ text: '它只咬到一口。', tone: 'good' });
        for (let i = 0; i < hitsN; i++) {
          if (i === 0 && halfBlock) {
            hitPlayer(per / 2);
            continue;
          }
          hitPlayer(per);
        }
        if (monsterDamage > 0) {
          const hitsTxt = hitsN > 1 ? `${hitsN} 下` : '';
          const el = intent.element !== 'phys' ? `（${ELEMENT_ZH[intent.element]}）` : '';
          say({ text: `${monsterCrit ? '它看准你的破绽，暴击！' : ''}它${hitsTxt}打中你，共 ${monsterDamage} 点${el}。`, tone: 'bad' });
          if (intent.element === 'ice') b.fx.chilled = true;
          if (intent.element === 'fire') b.fx.burn = CONFIG.status.burnTurns;
          if (intent.element === 'poison') b.fx.poison = Math.min(CONFIG.status.poisonMaxStacks, b.fx.poison + 1);
        }
        per = 0;
        break;
      }
      case 'charge': {
        if (m.chilled) {
          say({ text: '冻住了。大的推迟了。', tone: 'good' });
          break;
        }
        let heavy = m.dmg * dmgMult * chillMult * CONFIG.monster.chargeMult * (monsterCrit ? 1.5 : 1);
        if (b.fx.charm?.chargeHalf) {
          heavy /= 2;
          b.fx.charm.chargeHalf = false;
          say({ text: '「Na und?」——大招只砸下来一半。', tone: 'good' });
        }
        if (blocking || halfBlock) {
          hitPlayer(blocking ? heavy / 2 : heavy * 0.75);
          say({ text: `你挡下一半大招，受到 ${monsterDamage} 点伤害。`, tone: 'bad' });
        } else {
          hitPlayer(heavy);
          say(monsterDamage ? { text: `憋了很久的那一下砸在你身上：${monsterDamage}！`, tone: 'bad' } : { text: '憋了很久的那一下砸下来，没伤到你。', tone: 'good' });
        }
        break;
      }
      case 'flee':
        b.outcome = 'fled';
        say({ text: '「Ich muss los!」——它抱着箱子钻进人堆，没了。', tone: 'bad' });
        break;
      case 'wait':
        if (intent.layers.includes('object')) log.push({ text: blocking ? '它说的是 mich——挠的是它自己。格挡白费了。' : '它说的是 mich，对着自己出手，没打你。', tone: 'info' });
        else log.push({ text: blocking ? '它根本没出手——nicht 的意思是「不」。格挡白费了。' : '它说了不打，就真的没打。', tone: 'info' });
        break;
    }
  }

  }

  if (multi) b = target;
  // Misreads for the post-fight recap.
  if (!ok && intent.kind === 'charge')
    b.recap.push(`第 ${b.turn} 回合：「${intent.line}」是蓄力，这题答对就能打断。`);


  // --- 3. Damage over time and status ticks (every monster still standing; your own statuses once).
  if (rt !== 'act') for (const x of pack) if (!x.outcome) tickMonster(x);
  function tickMonster(b: Battle) {
    const m = b.monster;
    const say = (l: LogLine) => log.push(multi ? { ...l, text: `${tagOf(b)}：${l.text}` } : l);
    if (m.burn > 0) {
      const d = Math.max(1, Math.round(attack(s) * CONFIG.status.burnPctOfAtk));
      m.hp = Math.max(0, m.hp - d);
      m.burn -= 1;
      say({ text: `灼烧：它掉了 ${d} 点。`, tone: 'good' });
    }
    if (m.poison > 0) {
      const d = Math.max(1, Math.round(attack(s) * CONFIG.status.poisonPerStackPctOfAtk * m.poison));
      m.hp = Math.max(0, m.hp - d);
      say({ text: `中毒（${m.poison} 层）：它掉了 ${d} 点。`, tone: 'good' });
    }
    if (m.vulnerable > 0) m.vulnerable -= 1;
    if (b !== target || move !== 'sentence' || element !== 'ice') m.chilled = false;
  }
  const strongest = Math.max(...pack.filter((x) => !x.outcome).map((x) => x.monster.dmg), 1);
  if (rt !== 'act') endOfRound();
  if (rt !== 'tick') talentEndTurn(s, b, q, ok, interrupted, log);
  function endOfRound() {
  const cfe = b.fx.charm;
  if (cfe?.lowHeal && s.hp > 0 && s.hp < maxHp(s) * 0.3) {
    cfe.lowHeal = false;
    const before = s.hp;
    s.hp = Math.min(maxHp(s), s.hp + Math.round(maxHp(s) * 0.25));
    log.push({ text: `「Kopf hoch!」——回了 ${s.hp - before} 点生命。`, tone: 'good' });
  }
  if (missed && (rt !== 'tick' || last || struck) && cfe) {
    cfe.firstWrongDone = true;
    cfe.backfire = false;
  }
  if (b.fx.burn > 0) {
    const d = Math.max(1, Math.round(strongest * 0.4 * throughCoat(s)));
    s.hp -= d;
    b.fx.burn -= 1;
    log.push({ text: `你被灼烧，掉了 ${d} 点。`, tone: 'bad' });
  }
  if (b.fx.poison > 0) {
    const d = Math.max(1, Math.round(strongest * 0.15 * b.fx.poison * throughCoat(s)));
    s.hp -= d;
    log.push({ text: `你中毒了（${b.fx.poison} 层），掉了 ${d} 点。`, tone: 'bad' });
  }
  if (b.skillCooldown > 0) b.skillCooldown -= 1;
  for (const k of Object.keys(b.poolCd) as PoolId[]) if (b.poolCd[k]! > 0) b.poolCd[k]! -= 1;
  for (const x of pack) if ((x.armorDownT ?? 0) > 0) x.armorDownT! -= 1;
  if ((b.cfx.inscribeCd ?? 0) > 0) b.cfx.inscribeCd! -= 1;
  if (b.chorusCd > 0) b.chorusCd -= 1;
  b.fx.cheap = false;
  if ((s.flags.wortgewalt as number) > 0) s.flags.wortgewalt = (s.flags.wortgewalt as number) - 1;
  if (s.combo >= 50 && !s.flags.wortgewaltUsedAt50) {
    s.flags.wortgewalt = 3;
    s.flags.wortgewaltUsedAt50 = true;
  }
  if (s.combo < 50) s.flags.wortgewaltUsedAt50 = false;
  }

  for (const x of pack) {
    if (x.outcome || x.monster.hp > 0) continue;
    // 1.0.28: burn, poison, 齐鸣 and und never finish one that still has to be written or heard either.
    const due = owes(s, x, multi);
    if (due) {
      x.monster.hp = 1;
      log.push({ text: `${tagOf(x)}${due}`, tone: 'info' });
      continue;
    }
    if (holdForCombo(x)) {
      holdCombo(x, log);
      continue;
    }
    // Held for its combo by this very blow: burn and poison leave it that last breath.
    if (x.eliteCombo === 'due') {
      x.monster.hp = 1;
      continue;
    }
    x.outcome = 'win';
    x.lastKillTyped = !!x.wroteClean;
    kills.push(x);
    log.push({ text: `${tagOf(x)}被打散了。`, tone: 'sys' });
  }
  let killer: Battle | null = null;
  if (pack.every((x) => x.outcome === 'win')) {
    /* everyone down */
  } else if (s.hp <= 0) {
    s.hp = 0;
    killer = lastHitter ?? pack.find((x) => !x.outcome) ?? b;
    for (const x of pack) if (!x.outcome) x.outcome = 'lose';
    log.push({ text: '你倒下了……', tone: 'bad' });
  } else if (rt === 'act') {
    // 即时战: your answer alone; an interrupted cast (蓄力 / 回血 / 逃跑) gives way to its next move at once.
    if (interrupted && !b.outcome) {
      b.intent = nextIntent(s, b, rng);
      perfektGuard(s, b);
    }
  } else {
    for (const x of pack) {
      if (x.outcome) continue;
      x.turn += 1;
      x.intent = nextIntent(s, x, rng);
      perfektGuard(s, x);
    }
    if (multi) alignPairs(s, pack);
  }
  syncShared(b, pack);
  const outcome: Battle['outcome'] = pack.every((x) => x.outcome === 'win') ? 'win' : s.hp <= 0 ? 'lose' : b.outcome;
  return finish(s, b, { correct: ok, verdict, playerDamage, crit, newSpell, monsterDamage, guarded: struck && guarded, parried, element, log, outcome, readRight, kills, killer, phase: phaseFx, ...cutFx.report, review: reviewFx });
}

/** 精英 2.0 三词合击: the last part of a scene elite stops at 1 HP until the combo was asked (once). */
export function holdForCombo(b: Battle): boolean {
  return !!b.elite && b.elite.seg === b.elite.words.length - 1 && !b.eliteCombo && !b.tutorial;
}

function holdCombo(b: Battle, log: LogLine[]): void {
  b.monster.hp = 1;
  b.eliteCombo = 'due';
  log.push({ text: '它只剩一口气：最后一下是三词合击——用这只精英的 3 个词里至少 2 个写一句话。', tone: 'info' });
}

/** 精英 2.0 三词合击 answered: not a combat turn (nobody hits back). Right → the blow that ends it, +50% reward on
 *  this part (outcomes.ts), no word counts as written (三角度体检 3); wrong → no penalty, it falls anyway, no bonus. */
function comboTurn(s: GameState, b: Battle, q: Question, input: string): TurnReport {
  const ws = (q.combo ?? []).map((id) => WORD_BY_ID[id]).filter((x): x is Word => !!x);
  const v = gradeCombo(input, ws);
  const ok = v.ok;
  // 三角度体检 3 (12-10): a combo sentence is graded by rule only, so it gives the +50% reward but no longer counts as
  // writing any word (a loose rule check must not retire words).
  const verdict: Verdict & { word?: Word } = { ok, notes: v.notes, correct: ok ? input.trim() : q.answer! };
  const log: LogLine[] = [];
  const m = b.monster;
  const dealt = m.hp;
  b.qIndex += 1;
  b.eliteCombo = ok ? 'ok' : 'miss';
  m.hp = 0;
  b.outcome = 'win';
  b.lastKillTyped = false;
  if (ok) {
    boonsOnAnswer(s, b, { ok }, log); // a right answer more in the streak; a miss is free here
    log.push({ text: `三词合击！${v.used.map((x) => fullForm(x)).join(' + ')}：这一句收掉了它（这一段奖励 +50%）。`, tone: 'crit' });
  } else log.push({ text: `合击没成${v.notes.length ? `：${v.notes.join('；')}` : ''}。不罚，它还是散了。`, tone: 'info' });
  log.push({ text: '它散了。', tone: 'sys' });
  return finish(s, b, { correct: ok, verdict, playerDamage: ok ? dealt : 0, crit: ok, newSpell: false, monsterDamage: 0, parried: false, element: null, log, outcome: b.outcome, readRight: false, kills: [b], killer: null });
}

/** 直接叫名 answered: not a combat turn (nobody hits). Right → retired now and 可斩杀; wrong → the spelling is shown and
 *  the word is learned as usual. Either way the offer is gone. */
function directTurn(s: GameState, b: Battle, q: Question, input: string): TurnReport {
  b.direct = false;
  b.directOffer = false;
  const w = b.word;
  const verdict = gradeTyped(input, w, !!q.withArticle);
  const log: LogLine[] = [];
  const t = now(s);
  let cut: TurnReport['cut'];
  if (verdict.ok) {
    boonsOnAnswer(s, b, { ok: true, written: true }, log);
    gearOnAnswer(s, b, { own: w.de }, log);
    if (q.called) fxEarn(s, b, 'call');
    s.words[w.id] ??= { stage: 1, due: t, firstSeen: t, lastSeen: t, relapse: 0, correct: 0, wrong: 0, read: 0 };
    const p = s.words[w.id];
    p.correct += 1;
    p.write = (p.write ?? 0) + 1;
    p.lastSeen = t;
    b.cutReady = true;
    if (b.challenge) {
      // 挑战怪开场 (1.0.103): one blow kills it; the word is 会写 1/2 and is verified tomorrow, like a field word.
      b.cutPend = true;
      b.pendOnWin = true;
      b.firstTry = 'dict';
      cut = 'pend';
      log.push({ text: `✓ 挑战怪认出来了：${fullForm(w)}。按 Enter 一下打死它 · 会写 1/2，明天再写对就斩杀`, tone: 'good' });
    } else {
      retire(s, w, t, true);
      cut = 'ready';
      log.push({ text: `✓ 直接叫名：${fullForm(w)}，你本来就会，永久斩杀${b.presumed ? '。测试跳过的词给 3 碎片，不给经验' : ''}`, tone: 'good' });
    }
  } else {
    b.spellSeen = true;
    noteAsk(b, q, null, false, verdict.correct);
    if (b.challenge) b.firstTry = 'bad';
    log.push({ text: b.challenge ? `没写出来：${fullForm(w)}。不扣血，照常学它。` : `没叫出来：${fullForm(w)}。没关系，照常学它。`, tone: 'info' });
  }
  return finish(s, b, { correct: verdict.ok, verdict, playerDamage: 0, crit: false, newSpell: false, monsterDamage: 0, parried: false, element: null, log, outcome: b.outcome, readRight: false, kills: [], killer: null, cut });
}

function finish(s: GameState, b: Battle, r: TurnReport): TurnReport {
  setHeal(s, r.kills, r.log);
  b.log.push(...r.log);
  return r;
}

/** 套装 4 件 「每打倒一只怪回 8% 生命」: every monster of a pack, an elite once (its first parts are not down yet). */
export function setHeal(s: GameState, kills: Battle[], log: LogLine[]): void {
  const n = kills.filter((k) => !k.elite || k.elite.seg === k.elite.words.length - 1).length;
  const set = n && s.hp > 0 ? setOn(s, 'killHeal') : '';
  if (set) heal(s, SET.heal * n, set, log);
}

/** 套装 4 件 「每场开打时言灵 +1」: called once a fight (the three parts of an elite are one). Returns its log line, if any. */
export function setStart(s: GameState, b: Battle): string {
  const set = b.cfx.res < resMax(s) ? setOn(s, 'startRes') : '';
  if (set) b.cfx.res += SET.res;
  return set && `${set}：${resName(s)} +${SET.res}。`;
}

/** 快速通道: a placed player's word in a region before the one the test put them in, not yet 归名 or retired. */
export function fastTrackWord(s: GameState, w: Word): boolean {
  if (!s.placement || s.placement.level <= 1) return false;
  const entry = regionFor(s.placement.level);
  if ((w.region ?? 1) >= entry) return false;
  const p = s.words[w.id];
  return !p || (!p.retired && p.stage < 3);
}

export function intentLabel(i: Intent): string {
  return INTENT_ZH[i.shown];
}

export function pickHint(b: Battle, q: Question): string | null {
  if (!q.answer || b.hintsLeft <= 0) return null;
  b.hintsLeft -= 1;
  const a = q.answer;
  // 审查修订 A14: the first letter of the word only, never the article.
  const bare = a.replace(/^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines)\s+/i, '');
  return `${(q.withArticle && b.word.art ? b.word.de : bare)[0]}…`;
}

export function randomFrom<T>(rng: Rng, arr: T[]): T {
  return pick(rng, arr);
}

// ---- 天赋节点表 (游戏设计 十, rev 488) ---------------------------------------------------------------
// Every node rewards one kind of answering (typing, forms, cases, whole sentences, listening, quick answers, speaking)
// or changes one skill. None of them touches 认得 / 会写 / 归名 or spelling; all of it stays under the crit caps and the
// 6× single-hit cap (applied where the multipliers meet).

/** 终结技: the finisher in any of its shapes (整句, 连句, und 句, 句型填空). */
export function isFinisher(q: Question): boolean {
  return q.type === 'sentence';
}

/** 语气词 in a typed sentence: mal only in a request (imperative, bitte, kannst du / können Sie …), doch anywhere. */
export function particleIn(input: string): Array<'mal' | 'doch'> {
  const t = ` ${input.toLowerCase().replace(/[.,!?;:]/g, ' ')} `;
  const out: Array<'mal' | 'doch'> = [];
  const request = /!\s*$/.test(input.trim()) || /\b(bitte|kannst du|können sie|könnten sie|könntest du|würden sie|würdest du)\b/i.test(input) || /^\s*[a-zäöü]+(e|t|en)?\s+(mal|doch)\b/i.test(input);
  if (/ mal /.test(t) && request) out.push('mal');
  if (/ doch /.test(t)) out.push('doch');
  return out;
}

/** The engraved mal / doch bonus for this sentence, with the repeat decay over the last 5 sentences (state). */
export function particleBonus(s: GameState, input: string): { word: 'mal' | 'doch'; add: number; varied: boolean } | null {
  if (s.level < CONFIG.engrave.particleFrom) return null;
  const used = particleIn(input).filter((p) => engraved(s, p) > 0);
  const hist = String(s.flags.particleHist ?? '').split(',').filter(Boolean);
  const word = used[0];
  const next = [...hist, word ?? '-'].slice(-5);
  s.flags.particleHist = next.join(',');
  if (!word) return null;
  const rep = hist.filter((x) => x === word).length;
  const decay = CONFIG.engrave.decay[Math.min(rep, CONFIG.engrave.decay.length - 1)];
  const last3 = next.slice(-3);
  const varied = last3.length === 3 && !last3.includes('-') && new Set(last3).size === 3;
  return { word, add: CONFIG.engrave.bonus * engraved(s, word) * decay + (varied ? CONFIG.engrave.varied : 0), varied };
}

/** 变形题: plural, conjugation, or a cloze that wants the form the sentence needs. */
function formQ(q: Question): boolean {
  return q.type === 'conj' || q.type === 'plural' || (q.type === 'cloze' && q.clozeMode === 'form');
}

/** 格位题: the article or case the sentence needs. */
function caseQ(b: Battle, q: Question): boolean {
  if (q.gram) return ['kein', 'datPron', 'mein', 'prep', 'timePrep', 'prepDat', 'prepAcc', 'twoway', 'adj', 'article'].includes(q.gram.sys);
  if (q.write === 'slot') return true;
  return q.type === 'cloze' && q.clozeMode === 'form' && !!b.word.art;
}

/** 变位题: a person form or a tense form of a verb. */
function conjQ(b: Battle, q: Question): boolean {
  if (q.gram) return ['modal', 'praetSein', 'praetModal', 'praet', 'ablaut', 'mirror', 'imp'].includes(q.gram.sys);
  return q.type === 'conj' || (q.type === 'cloze' && q.clozeMode === 'form' && b.word.pos === 'v');
}

/** 语序题: separable verbs at the end, verbs at the end of a clause, putting blocks in order. */
function orderQ(q: Question): boolean {
  return q.write === 'order' || q.gram?.sys === 'sep' || q.gram?.sys === 'nicht';
}

/** 不规则动词形式: strong-verb past, participle, irregular present. */
function irregularQ(b: Battle, q: Question): boolean {
  if (q.gram) return ['ablaut', 'praet', 'praetSein', 'praetModal'].includes(q.gram.sys);
  return (q.type === 'conj' && !!CONJ[b.word.de]?.strong) || !!b.perfekt;
}

/** 听力题: pick by ear (听整句选意思), 回音怪, 听写. */
/** 审查修订: damage that doesn't come from answering the monster's own word (语境复习, 告示/信件, 镜像, 结构魔). */
/** 先认后写 (Lucas 2026-11-27): a new word in its first fight, typing open, not yet written here. Scripted fights,
 *  scene elites (their own 认/用/写 parts), sentence monsters, crowds and grammar floors keep their own rules. */
export function firstWriteDue(s: GameState, b: Battle): boolean {
  return b.kind === 'new' && b.stage === 0 && !b.wrote && has(s.level, 'typing') && !ownRules(b);
}

const ownRules = (b: Battle) => !!(b.tutorial || b.trial || b.elite || b.phrase || b.pluralMon || b.gramDungeon || isPattern(b.word) || isPhraseWord(b.word));

/** 接句怪: its half sentence is still to be asked (it comes once its own word is written). One whose other half is only
 *  the word just written has nothing left to ask. */
function sayingDue(s: GameState, b: Battle, inPack: boolean): boolean {
  if (!b.saying || b.sayingDone || inPack || !has(s.level, 'typing') || ownRules(b)) return false;
  return mayAsk(b, { type: 'saying', prompt: '', focus: '', answer: b.saying.b, say: b.saying });
}

/** 听段怪: its talk is still to be heard (it comes once its word is written). */
function talkDue(s: GameState, b: Battle, inPack: boolean): boolean {
  return b.listenMon === 'passage' && !b.listenDone && !inPack && !b.gramDungeon && s.settings.tts !== false && !b.deaf && !!passageFor(b.word);
}

/** What it holds on to its last point for: the other half of what it shouted (接句怪), its talk (听段怪), being written
 *  for the first time (1.0.28 新词第一场走完认和写, Lucas 2026-12-03; misses add hints, never a lock). */
function owes(s: GameState, b: Battle, inPack: boolean): string | null {
  if (sayingDue(s, b, inPack)) return '还有半句话没说完：接上它。';
  if (talkDue(s, b, inPack)) return '还有一段话没放：听完它。';
  return firstWriteDue(s, b) ? '只剩一口气：写一次它的名字，收掉它。' : null;
}

export function extraHit(q: Question): boolean {
  return !!q.review || ['notice', 'mirror', 'struct', 'listen'].includes(q.gram?.sys ?? '');
}

function listenQ(q: Question): boolean {
  return !!q.echo || !!q.listen || (q.type === 'pickZh' && q.prompt.startsWith('听'));
}

/** A2 快答线 (游戏设计: 选择 2 秒、默写约每 3 个字母 1 秒). Only from 31; turn-based stays without a penalty. */
export const QUICK_FROM = 31;
export function quickLineMs(q: Question): number {
  if (q.options?.length) return 2000;
  return Math.max(1, Math.ceil((q.answer ?? '').replace(/\s+/g, '').length / 3)) * 1000;
}
export function isQuick(s: GameState, q: Question): boolean {
  // From 81 the quick bonus lives in 即时战: turn-based and slow mode don't get it.
  if (s.level >= REALTIME.from && (s.settings.realtime === false || s.settings.realtimeSlow)) return false;
  return s.level >= QUICK_FROM && q.ms !== undefined && q.ms <= quickLineMs(q) + (q.earMs ?? 0);
}

/** 速答暴击 (2026-11-25): right inside the first half of the quick line is a sure crit; 抢答 widens it to 60% / 70%.
 *  Boss dialogue has no speed crit (审查修订). */
export function speedCrit(s: GameState, q: Question): boolean {
  if (!isQuick(s, q) || q.ms === undefined) return false;
  const share = 0.5 + 0.1 * rank(s, 'qiangda');
  return q.ms <= (quickLineMs(q) + (q.earMs ?? 0)) * share;
}

/** Crit multiplier, capped. */
function critMultFor(): number {
  return Math.min(CONFIG.player.critMultCap, CONFIG.player.critMult);
}

/** Pool skill cooldown after talents (墨渍, 稳步, 拆解, 封印熟练). */
export function poolCdFor(s: GameState, id: PoolId, _stormAll = false): number {
  const cut: Partial<Record<PoolId, number>> = { storm: rank(s, 'mozi'), steady: rank(s, 'wenbu'), split: rank(s, 'chaijie'), seal: rank(s, 'fengyin') };
  return Math.max(1, POOL[id].cd - (cut[id] ?? 0));
}

/** 语法星位 this question belongs to (lit ones only), for +10% and the halved combo loss. */
export function starOf(s: GameState, q: Question): string | null {
  const lit = litStars(s);
  if (!lit.length) return null;
  const sys = q.gram?.sys;
  const key =
    sys === 'praet' || sys === 'praetSein' || sys === 'praetModal' ? 'praet'
    : sys === 'ablaut' ? 'irregular'
    : sys === 'modal' ? 'modal'
    : sys === 'sep' ? 'separable'
    : sys === 'adj' ? 'adjEnd'
    : q.gram?.pb?.blank && q.gram.pb.kase === 'D' && q.gram.pb.cat !== 'two' ? 'dat'
    : q.gram?.pb?.blank && q.gram.pb.kase === 'A' && q.gram.pb.cat !== 'two' ? 'acc'
    : sys === 'prepDat' ? 'dat'
    : sys === 'twoway' ? 'twoway'
    : sys === 'prepAcc' ? 'acc'
    : sys === 'prep' || sys === 'timePrep' ? 'twoway'
    : sys === 'datPron' ? 'dat'
    : sys === 'kein' || sys === 'mein' || sys === 'article' ? 'article'
    : q.type === 'plural' ? 'plural'
    : q.type === 'conj' ? 'present'
    : q.type === 'article' ? 'article'
    : null;
  return key && lit.includes(key) ? key : null;
}

function heal(s: GameState, pct: number, why: string, log: LogLine[]): void {
  const max = maxHp(s);
  const d = Math.min(max - s.hp, Math.round(max * pct));
  if (d <= 0) return;
  s.hp += d;
  log.push({ text: `${why}：回 ${d} 点生命。`, tone: 'good' });
}

/** Right answer, before the hit: heals (改过, 温故), combo (乘胜), 声盾, and the 心流 count. */
function talentOnRight(s: GameState, b: Battle, q: Question, log: LogLine[], afterWrong: boolean): void {
  const tf = (b.cfx.tf ??= {});
  if (afterWrong && rank(s, 'gaiguo')) heal(s, 0.03 * rank(s, 'gaiguo'), '改过', log);
  if (q.review && rank(s, 'wengu2')) heal(s, 0.02 * rank(s, 'wengu2'), '温故', log);
  if (isFinisher(q) && rank(s, 'chengsheng')) {
    s.combo += 3;
    log.push({ text: '乘胜：连击 +3。', tone: 'good' });
  }
  if (rank(s, 'xinliu')) {
    tf.quickRun = isQuick(s, q) ? (tf.quickRun ?? 0) + 1 : 0;
    if (tf.quickRun >= 5 && !(tf.flow ?? 0)) {
      tf.flow = 4; // ticks down at the end of this turn → 3 turns
      tf.quickRun = 0;
      log.push({ text: '心流：连续 5 题快答，接下来 3 回合每次答对追加一击。', tone: 'good' });
    }
  }
}

/** Damage multiplier from talents and lit stars for a right answer (the 6× cap is applied after). */
function talentDamage(s: GameState, b: Battle, q: Question, c: { typedLike: boolean; clozeTyped: boolean; tier: 0 | 1 | 2; phaseRight: boolean; broken: boolean; log: LogLine[] }): number {
  const tf = (b.cfx.tf ??= {});
  const r = (id: string) => rank(s, id);
  let add = 0;
  const writing = c.typedLike || q.type === 'sentence';
  // 笔锋 (落笔 is applied with the storm above)
  if (formQ(q)) add += 0.08 * r('xingbi');
  if (q.dict || isFinisher(q)) add += 0.04 * r('changju');
  if (writing && b.stage === 2) add += 0.15 * r('dingming');
  if (c.typedLike && c.broken && r('tengxie')) add += 0.25; // 誊写: typed hits into a broken shell
  // 守势
  if (s.hp < maxHp(s) * 0.3) add += 0.2 * r('gangyi');
  // 言辞
  if (isFinisher(q)) add += 0.05 * r('chengju');
  if (q.write === 'link' || q.whole?.conj) add += 0.08 * r('lianci');
  if (q.spoken) add += 0.15 * r('kaikou');
  if (c.typedLike && (tf.glow ?? 0) > 0) add += 0.05 * r('yuyun');
  if (q.big || q.prompt97) add += 0.1 * r('juxing');
  if (q.pool === 'colloc') add += 0.1 * r('cikuai') / (MULT.colloc ?? 1.6); // ×1.6 → ×1.7/×1.8
  // 秩序
  const cq = caseQ(b, q) || conjQ(b, q);
  if (cq) add += 0.05 * r('gelv');
  if (c.phaseRight) add += 0.1 * r('shiruo');
  if (orderQ(q)) add += 0.06 * r('cixu');
  if (irregularQ(b, q) && writing) add += 0.04 * r('guizheng');
  // 迅捷
  const quick = isQuick(s, q);
  if (quick) add += 0.05 * r('kuaibi');
  if (listenQ(q)) add += 0.06 * r('tingyin');
  if (c.typedLike && q.ms !== undefined && q.ms <= 5000) add += 0.04 * r('suji');
  if (q.pool === 'dictate' || q.gram?.sys === 'blind') add += 0.06 * r('erchong');
  if (tf.preempt) {
    tf.preempt = false;
  }
  // 语法星位
  if (starOf(s, q)) add += STAR_BONUS;
  return 1 + add;
}

/** End of turn: the per-turn counters. */
function talentEndTurn(_s: GameState, b: Battle, _q: Question, _ok: boolean, _interrupted: boolean, _log: LogLine[]): void {
  const tf = (b.cfx.tf ??= {});
  if ((tf.glow ?? 0) > 0) tf.glow! -= 1;
  if ((tf.flow ?? 0) > 0) tf.flow! -= 1;
}

/** 一气呵成: every answer this fight right within 8 s → XP +3% per point. */
export function quickFightXp(s: GameState, b: Battle): number {
  return b.cfx.tf && !b.cfx.tf.slow ? 1 + 0.04 * rank(s, 'yiqi') : 1;
}

// ---- 格位连锁 (秩序 大天赋) ---------------------------------------------------------------------------

const DEF_ART: Record<'m' | 'f' | 'n', Record<Case, string>> = {
  m: { nom: 'der', acc: 'den', dat: 'dem' },
  f: { nom: 'die', acc: 'die', dat: 'der' },
  n: { nom: 'das', acc: 'das', dat: 'dem' },
};
const CASE_ZH: Record<Case, string> = { nom: '第一格', acc: '第四格', dat: '第三格' };

/** Not masculine, but they change too: dem Herzen, der Vorsitzenden. */
const CHAIN_OUT = new Set(['Herz', 'Angehörige', 'Geliebte', 'Vorgesetzte', 'Vorsitzende']);

/** The noun with the definite article in each case, or null when the noun itself changes too (der Kollege, den Kollegen):
 *  this asks for the article. */
export function chainForms(w: Word): Record<Case, string> | null {
  const g = genderOf(w);
  if (!w.art || !g || g === 'pl' || w.de.includes(' ')) return null;
  if (CHAIN_OUT.has(w.de) || objForms(w).join() !== w.de) return null;
  const t = DEF_ART[g as 'm' | 'f' | 'n'];
  return { nom: `${t.nom} ${w.de}`, acc: `${t.acc} ${w.de}`, dat: `${t.dat} ${w.de}` };
}

function chainQ(s: GameState, b: Battle, rng: Rng): Question | null {
  const f = chainForms(b.word);
  if (!f) return null;
  const from = phaseCase(b);
  const open = casesOpen(s.level).filter((c) => c !== from && f[c] !== f[from]);
  if (!open.length) return null;
  const to = open[Math.floor(rng() * open.length)];
  return { type: 'typed', chain: true, prompt: `格位连锁：${f[from]} 换成${CASE_ZH[to]}（定冠词 + 名词）。答对再打一次 ×1.5`, focus: `${f[from]}（${CASE_ZH[from]}）→ ${CASE_ZH[to]}`, answer: f[to] };
}

function chainTurn(s: GameState, b: Battle, q: Question, input: string, rng: Rng): TurnReport {
  b.chainOffer = false;
  const ok = gramKey(input) === gramKey(q.answer ?? '');
  const verdict: Verdict = { ok, correct: q.answer!, notes: ok ? [] : [`正确答案：${q.answer}`] };
  noteAsk(b, q, null, ok, q.answer!);
  const log: LogLine[] = [];
  let dmg = 0;
  if (ok) {
    const mult = Math.min(CONFIG.damage.maxMultiplierOfBase, 1.5 * between(rng, CONFIG.damage.roll[0], CONFIG.damage.roll[1]) * comboMult(s.combo));
    // Never the 归名 blow: it leaves the monster at 1 HP at least.
    dmg = Math.max(1, Math.min(b.monster.hp - 1, Math.round(attack(s) * mult * (1 - effArmor(s, b, 1)))));
    if (b.monster.hp <= 1) dmg = 0;
    b.monster.hp -= dmg;
    log.push({ text: `格位连锁：${q.answer}，再打 ${dmg}。`, tone: 'good' });
  } else log.push({ text: `格位连锁没接上：${q.answer}。`, tone: 'info' });
  return finish(s, b, { correct: ok, verdict, playerDamage: dmg, crit: false, newSpell: false, monsterDamage: 0, parried: false, element: null, log, outcome: b.outcome, readRight: false, kills: [], killer: null });
}

// ---- 即时战 (B1, 81 级; 游戏设计「六、战斗」) ---------------------------------------------------------
// Time no longer stops: each monster acts when its cast bar runs out (about 6 s, a charge twice as long, longer lines
// take longer), you answer whenever you like with a 1 s global cooldown, a wrong choice answer staggers you 2 s.
// A right answer during an attack's cast means its hit misses (系统审查 2026-11-26, replaces the last-second parry);
// a right answer during a charge / heal / flee breaks it. Slow mode: casts ×1.5. Turn-based stays available as a setting.

export const REALTIME = {
  from: 81,
  /** Seconds: base cast, per character of the monster's line, and the bounds. */
  castBase: 4,
  castPerChar: 0.06,
  castMin: 4,
  castMax: 9,
  chargeMult: 2,
  slowMult: 1.5,
  gcd: 1,
  stagger: 2,
  spokenMult: 1.2,
};

/** Is this fight played in real time? From 81, unless the player picked turn-based; never in tutorials or trials. */
export function realtimeOn(s: GameState, b: Battle): boolean {
  return s.level >= REALTIME.from && s.settings.realtime !== false && !b.tutorial && !b.trial && !b.phrase;
}

/** Cast length (ms) of the monster's current move. */
export function castMs(s: GameState, b: Battle): number {
  const line = b.intent.line ?? '';
  let sec = Math.min(REALTIME.castMax, Math.max(REALTIME.castMin, REALTIME.castBase + REALTIME.castPerChar * line.length));
  if (b.intent.kind === 'charge') sec *= REALTIME.chargeMult;
  if (s.settings.realtimeSlow) sec *= REALTIME.slowMult;
  return Math.round(sec * 1000);
}

/** Global cooldown after an answer (疾行 −0.2 s per point), and the stagger after a wrong choice answer. */
export function gcdMs(s: GameState, q: Question, ok: boolean): number {
  if (!ok && q.options?.length) return REALTIME.stagger * 1000;
  return Math.round((REALTIME.gcd - 0.3 * rank(s, 'jixing')) * 1000);
}

// ---- 开口作答 (游戏设计「开口说的路线」) ---------------------------------------------------------------
// 34 级起 any typed answer may be said instead (optional); judged on whether it is understood, not on accent.
// A said answer is 认得: no 会写, no 斩杀 check, never the 归名 blow.

export const VOICE = { from: 34, required: 83 };

export function voiceOpen(s: GameState, b: Battle, q: Question): boolean {
  if (s.level < VOICE.from || b.curse === 'silence' || s.settings.quiet) return false;
  if (q.firstWrite && firstWriteDue(s, b)) return false; // a new word is learned by writing it
  return !q.options && !q.boxes?.length && !q.prompt97 && !q.echo && !q.mates?.length && !q.directName;
}

/** The recogniser's alternatives: one that matches the answer (ignoring case and punctuation) wins, else the first. */
export function bestHeard(heard: string[], answer: string): string {
  const k = (x: string) => x.toLowerCase().replace(/[.,!?;:„“"']/g, '').replace(/\s+/g, ' ').trim();
  return heard.find((x) => k(x) === k(answer)) ?? heard[0];
}

// ---- 完美言灵 (B1 起; 游戏设计「暴击」) ---------------------------------------------------------------
// A written sentence with no mistake that uses a subordinate clause or a modifier: a sure crit at ×2.5 (修饰 ×2.8).
// It is one of the sure crits (they never stack); the 6× single-hit cap still holds.

export const PERFECT = { from: 81, mult: 2.5 };
const CLAUSE_RE = /(^|,\s*)(weil|dass|wenn|ob|obwohl|als|damit|bevor|nachdem|während|seit|bis|sodass|falls)\b|,\s*(der|die|das|den|dem|deren|dessen|denen|wo|was)\s/i;
const MODIFIER_RE = /\b(ein|eine|einen|einem|einer|der|die|das|den|dem|des|mein|meine|meinen|meinem|dein|deine|sein|seine|ihr|ihre|kein|keine|keinen)\s+[a-zäöüß]+(e|en|er|es|em)\s+[A-ZÄÖÜ][a-zäöüß]+/;

export function hasClauseOrModifier(text: string): boolean {
  return CLAUSE_RE.test(text) || MODIFIER_RE.test(text);
}

function perfectSpell(s: GameState, q: Question, input: string, ok: boolean): boolean {
  if (s.level < PERFECT.from || !ok || q.whispered || q.voiced) return false;
  const sentence = q.write === 'compose' || q.write === 'link' || q.type === 'sentence';
  return sentence && input.trim().split(/\s+/).length >= 4 && hasClauseOrModifier(input);
}

// ---- 结构魔 (B1 红名怪; 游戏设计「怪物图谱」连词和从句) ------------------------------------------------
// The weil worm: the word's own main-clause examples turned into a weil clause, the conjugated verb at the end
// (./gram/weil.ts reads the sentence). It answers 「Warum?」: that fits every sentence (Ich gehe jetzt nach Hause. →
// Warum? – Weil ich jetzt nach Hause gehe.), a fixed first half like «Ich bleibe hier, …» doesn't.

export const STRUCT = { from: 81, chance: 0.2, otherMult: 0.5 };

export function structTasks(w: Word): GramTask[] {
  const out: GramTask[] = [];
  for (const line of EXAMPLES[w.id] ?? []) {
    const p = parse(line);
    if (!p) continue;
    const de = `${p.before}${p.blank}${p.after}`.replace(/\s+/g, ' ').trim();
    const c = weilOf(de, p.zh);
    if (!('ok' in c)) continue;
    const big = (x: string) => `W${x.slice(1)}`;
    const ways = (x: string) => [big(x), `Warum? – ${big(x)}`, `Warum? ${big(x)}`];
    out.push({
      sys: 'struct',
      prompt: '结构魔：用这句话回答「Warum?」，写成 weil 从句（动词放句尾）',
      focus: `Warum? – … \n${de}（${p.zh}）`,
      answer: big(c.ok),
      alts: [...ways(c.ok).slice(1), ...(c.alts ?? []).flatMap(ways)],
      tier: 2,
      rule: '从句里变位动词放句末：weil ich heute arbeiten muss；可分动词在句末合起来：weil ich um sieben aufstehe。',
      full: `Warum? – ${big(c.ok)}.`,
      zh: p.zh,
      wordId: w.id,
    });
  }
  return out;
}

/** 审查 C1 / C2 / C5 (2026-11-26): does the monster's shown line give this question's answer away (a grammar blank in the
 *  same sentence, a perfect participle read out, the word twice in one example)? Then it only mumbles while answering. */
/** 1.0.54 整句中文单独一行 (Lucas 2026-12-09): a fill-in or grammar question's sentence Chinese, taken off the end of
 *  the grey prompt line so it can stand on its own line under the German. 物主冠词 never had it on the prompt.
 *  Listening questions and anything whose Chinese was hidden (德语释义) keep their way. */
export function splitSentenceZh(q: Question): { prompt: string; zh: string | null } {
  const g = q.gram;
  if (g?.sys === 'listen' || g?.sys === 'blind' || q.listen) return { prompt: q.prompt, zh: null };
  const zh = g ? g.zh : q.type === 'cloze' ? q.clozeZh : undefined;
  if (!zh) return { prompt: q.prompt, zh: null };
  const tail = ` · ${zh}`;
  if (q.prompt.endsWith(tail)) return { prompt: q.prompt.slice(0, -tail.length), zh };
  if (g?.sys === 'mein') return { prompt: q.prompt, zh };
  return { prompt: q.prompt, zh: null };
}

export function lineLeaks(line: string | undefined, q: Question | null | undefined): boolean {
  if (!line || !q) return false;
  const l = line.replace(/…\s*mmh\s*…/g, ' ');
  // All of a sentence is to be written, and this is how it begins (what a 接句怪 shouted).
  if (q.type === 'sentence' && /\S\s+\S*[a-zäöüß]/i.test(l.trim()) && hasWords(q.answer ?? '', l)) return true;
  return [typedOf(q), ...(q.alts ?? []), ...(q.gram?.alts ?? [])].some((a) => !!a && hasWords(l, a));
}
/** These words stand in the text, one after the other. */
function hasWords(text: string, part: string): boolean {
  const norm = (x: string) => ` ${x.toLowerCase().replace(/[^a-zäöüß\s]/g, ' ').replace(/\s+/g, ' ').trim()} `;
  const n = norm(part).trim();
  return n.length >= 2 && norm(text).includes(` ${n} `);
}

/** 规律书 2.0 (1.0.78): the book entry a question belongs to (counted, and 「看语法」 after a wrong answer), or null. */
export function bookEntryOfQuestion(q: Question, w: Word | undefined): string | null {
  if (q.gram) return q.gram.entry ?? entryForSys(q.gram.sys);
  if (q.type === 'plural') return entryForKind('plural');
  if (q.type === 'conj') return w && CONJ[w.de]?.strong ? 'ablaut' : entryForKind('conj');
  return null;
}
