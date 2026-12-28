import { garbled } from './sprites';
import { nearGoals, type GoalKind } from '../core/goals';
import { freshNote } from '../core/npcNotes';
import { answered, noteMine, type TalkPage } from '../ui/talkPage';
import { articleB2ById, ARTICLE_B2_CFG, isArticleWord } from '../core/gram/articleB2';
import { loadArticlesB1, loadArticlesB2, loadArticlesC1 } from '../data/articlesB2';
import { revealLines, SYSTEM_TYPOS } from '../data/reveal17';
import { WEBER18 } from '../data/weber18';
import { LETTER_BY_ID, readLetter } from '../core/letters';
import { notePlayMinute, playUid } from '../net/cloud';
import { loadPassages } from '../data/passages';
import { carriesShout } from '../core/skillPool';
import { track } from '../net/social';
import { noteGram, stampBoard } from '../core/board';
import { entryForSys, litAtLevel, noteBook } from '../core/gram/bookStat';
import { awardBands, BAND_COLOR_ZH, BAND_TITLE } from '../core/gram/bands';
import { saveTrial, trialReport } from '../core/gram/trialReport';
import { noteGram as noteGramStat } from '../core/gram/pickGram';
import { GRAM_LV } from '../core/gram/hook';
import { pkOpen, runPk } from '../ui/pk';
import { ORIGINS } from '../ui/title';
import { ADV, adventurerById, adventurerPrompt, adventurerScene, GREET, notePkPaid, noteAnswer, pkPaidLeft, regionGrammar, regionGrammarPick, type Adventurer } from '../core/adventurers';
import { TICK_TURN } from '../core/combat';
import { noteRestGram, noteRestMiss, takeRestSummary } from '../core/restSummary';
import { loadPron, pronCached } from '../ui/phoneme';
import { icon, setRestored, SLOT_TILE } from '../ui/icons';
import { answerPlacement, applyPlacement, backfillPlacementKit, PLACE_KIT_TIER, canPlaceAgain, estimatePicks, loadPlaceRun, pickBoard, placeAgainIn, regionFor, savePlaceRun, startFromPicks, startPlacement, stopPlacement, type PickBoard, type PlaceRun } from '../core/placement';
import { answerCamp, campBadge, campPending, CAMP, startCamp, type CampRun } from '../core/campCheck';
import { foldReviews, phoneOpenWords, type ReviewEvent } from '../core/mobileReview';
import { answerScreen, claimScene, SCREEN, screenBatches, startScreen, type ScreenRun, type ScreenScope } from '../core/screen';
import type { Look } from '../core/look';
// The game controller: owns the save, runs battles and tutorials, and glues the
// Phaser world to the DOM interface. Game rules live in src/core and stay pure.

import { answerBoss, bossPay, bossTally, EARLY_BOSS_LEVEL, startBoss, type BossFight } from '../core/boss';
import { addItem, bonfireRefill, grantStarter, tabletHeal, useItem, CONSUMABLE, count as itemCount, buyConsumable, type Consumable } from '../core/items';
import { activateClue, ERRAND_BY_ID, effectZh, favorOf, finishSolve, goTitle, grantFavor, noteWins, payCost, startFight, startGo, startTalk, takeSoup, soupReadyIn, takeService, serviceReadyIn, TIER_ZH, TROUBLE_BY_ID, tryGoal, SOLVE, type Tier } from '../core/solve';
import { PERSUADE_SPOTS } from '../data/solve';
import { alignPairs, dropLetter, phaseCase, canHint, hintOf, holdForCombo, ITEM_TURN, linkPack, phraseCards, startPhraseBattle, makeQuestion, mayFix, monsterStats, pickHint, resetClassFx, resolveTurn, restorePresumed, rollSaying, setHeal, setStart, sayName, shoutLine, startBattle, toDungeon, toFix, type Battle, type LogLine, type Question, type TurnReport, type Tutorial } from '../core/combat';
import { CONFIG, xpToNext } from '../core/config';
import { favour, FAVOUR, KONRAD_WORDS, QUESTS, questEvent, questState, startQuest, type QuestEvent, type QuestId } from '../core/quests';
import { bigWood, CHESTS, chestName, isEliteChest, lockWord, openChest, rollEliteChest, swapGear, type ChestResult, type HeldChest } from '../core/chest';
import { lootLine, playChest } from '../ui/chestFx';
import { chestCanvas } from '../ui/chestArt';
import { gradeTyped } from '../core/grading';
import { buy as buyItem, openShop, refresh as refreshShop, sell as sellItem, SLOT_NOUN } from '../core/shop';
import { buyModel } from '../core/shopTalk';
import { autoTalents, hourGold, resetOldTree, resMax, respec, respecCost, spent, talentPoints } from '../core/classes';
import { noteVisit } from '../core/redname';
import { BLESSINGS, blessCount, blessScale, bossFloor, canDescend, descend, endRift, offerBlessings, RIFT, riftAct, riftItemLevel, riftOpen, riftWord, silenceLeft, startRift, takeBlessing } from '../core/rift';
import { makeItem, slotsAt, QUALITY_ZH, SLOT_ZH } from '../core/loot';
import { RUN, runEnd, runWin, runWins } from '../core/run';
import { boonName, clearBoons, heldBoons, pushedOut, rollOffer, skipBoons, skipGold, takeBoon, type Boon } from '../core/boons';
import { extrasOf, extraTurn, type Extras } from '../core/gearask';
import { cashStack, fxOn, gearOnShadow, stackOf } from '../core/gearfx';
import { FX, STACK, TAUNT } from '../core/gearlines';
import { boonPickOpen, openBoonPick } from '../ui/boonPick';
import { callBoxOpen } from '../ui/callBox';
import { applyLoss, applyWin, bankGold, bringsNameBack, eliteLuck, lossTutorialDue, postFightHeal } from '../core/outcomes';
import { defaultRng, type Rng } from '../core/rng';
import { gradeLines } from '../core/aiVerdict';
import { atLeastHalfShare, countAnswer, flushSkill, gapZh, instantGuiming, kindOf, progressSummary, recordAnswer, reviewedByWriting, stageOf, writingCounts } from '../core/srs';
import { dailyBoard, dailyKill, dailyScene, dailySpecial, dailyText, type SpecialKind } from '../core/dailies';
import { checkPost, dailyBonus, emberProgress, extraLetter, inbox, letterOpened, lettersTomorrow, nextLetter, POST, postOpen, spendEmber, takePhoneNews } from '../core/post';
import { identify, socketItems, unidentifiedItems } from '../core/identify';
import { pickSpawns, zoneMinLevel, zoneWords } from '../core/spawn';
import { c1Field, dungeonClearMult } from '../core/c1';
import {
  addXp,
  type Affinity,
  dayKey,
  exportJson,
  checkImport,
  importPrompt,
  maxHp,
  newGame,
  now,
  replaceSave,
  rollDay,
  save,
  todayLog,
  type GameState,
} from '../core/state';
import { shadowScore } from '../core/shadow';
import { sayEachOther } from '../core/askOrder';
import { eliteBeaten, noteEliteWin, type ElitePick } from '../core/elite';
import { ELITE_PARTS, ELITE_RULES } from '../core/eliteRules';
import type { Move, Quality, Slot, Word, ZoneId } from '../core/types';
import { has, UNLOCK, UNLOCK_TEXT, unlockHead } from '../core/unlocks';
import { draftOf, essayLine, essayWords, essayXp, keepEssay, marksOf, pickEssay, repairsOf, reworked, tooShort, wordsUsed } from '../core/essay';
import { checkJournal, isMistake, JOURNAL_KEEP, JOURNAL_WORDS, JOURNAL_XP_SHARE, journalWords, usesWord, type JournalEntry } from '../core/journal';
import { BOSS } from '../data/boss';
import { BOSS2 } from '../data/boss2';
import { BOSS3 } from '../data/boss3';
import { LATER_BOSS, laterBossGold, laterBossXp } from '../data/bossesLater';
import { ERODE_DEF, ERODE_DEFS, REGION_DEF, regionLevels } from '../data/zones';
import { erodeOpen } from '../core/erosion';
import { capAdvice, examinerTrial, levelCapFor, STAGE_DEF, stagePassFlag, stagePassed, type Stage } from '../core/stages';
import { LINA } from '../data/lina';
import { WEBER, WEBER_POOL, usesDu } from '../data/weber';
import { answerExam, BREAK, BREAK_EARLY, examPassed, PART_ZH, startExam, startGrammarExam, type Exam } from '../core/breakthrough';
import { DUNGEON, RULES, type Rule } from '../data/dungeon';
import { OPINION, opinionRule, pickClaim } from '../core/opinion';
import { addGearKill, gearRegion, shardRegion, stampTiers, throughCoat } from '../core/state';
import { bossRed, rollSetDrop, salvage, shardBalance, tradeInfo, tradeShards, tradesOpen } from '../core/forge';
import { aiOpinion, AI_TUTOR, aiEssay, aiGrade, aiGradeText, duelTurn, knownWords, persuadeTurn, OFFLINE_AI, type AiGrade } from '../net/aiTutor';
import { duelGoal, essayTargets, goalHits, noteWriting, type DuelGoal } from '../core/gram/writeTag';
import { ENTRY_DEFS as BOOK_DEFS } from '../data/rulesBookDefs';
import { DUEL, duelTurns, type DuelScene } from '../data/grammar/duels';
import { scriptPrompt, scriptsFor, type Script } from '../data/grammar/scripts';
import { drawPractice, duelShare } from '../core/aiPractice';
import { noticeById } from '../core/gram/notice';
import { partnerChoices, partnerOf, setPartner } from '../core/gram/partner';
import { allGems, craftGem, recarve, recarveChoices, GEM, GEM_KIND_ZH, gemChoiceLabel, gemGrammars, gemItems, gemText, gemTitle, rankGemGrammars, setGem, unsetGem } from '../core/gems';
import type { GramSys } from '../core/gram/task';
import { PERSUADE, PERSUADE_SCENES, type PersuadeScene } from '../core/persuade';
import { REGION_PERSUADE, regionPersuade } from '../data/persuadeRegions';
import { ltCheck } from '../net/languageTool';
import { aiTask, byAi, type ReadResult } from '../core/written';
import type { Reading } from '../core/readSentence';
import { stones, stoneWords, type StoneTask } from '../core/reforge';
import { berlinHour, CHARM, CHARM_BY_ID, equippedCharms, grantSlang, rotateCard, shoutCharm, SLANG, slangOwed, type ShoutResult } from '../core/charms';
import { floorRun, floorsOf, GRAM_DUNGEON, markCleared, type DungeonKind, type Floor } from '../core/gram/dungeons';
import { fullForm, fullFormLong, genderOf, hasArticleQuestion, WORD_BY_ID, WORDS, zhWithPos } from '../data/words';
import { initAudio, setBattleMusic, setBonfireDistance, setDungeonMusic, setLowHp, setVolumes, sfx, speak, speakMumbled, speechAvailable, hasGermanVoice, onSpeechTrouble } from './audio';
import type { MonsterEntity, WorldScene } from './WorldScene';
import type { RegionId } from './map';
import { BattleUI } from '../ui/battle';
import { BossUI } from '../ui/boss';
import { dropCard, rewardFly } from '../ui/rewardFx';
import { advance, banner, dialogHasChoices, dialogOpen, say, setPrompt, toast, waitToast, type Choice, type Line } from '../ui/feedback';
import { addMoment, afterMoment, holdMoments, momentOpen, momentsPending, playMoments, releaseMoments } from '../ui/moment';
import { logLine } from '../ui/gamelog';
import { ACHIEVEMENTS, NOTES } from '../data/achievements';
import { AREAS, SCENES, SCENE_BY_ID } from '../data/world';
import { dropPages, pageNo, pageRegion, readPage, regionRestored, restorePage } from '../core/diary';
import { SAYING_CFG, SAYINGS } from '../data/sayings';
import { onHudElite, onHudGear, onHudMain, renderHud } from '../ui/hud';
import { answerMain, canDoLine, doneSentence, finishTask, MAIN_BY_ID, mainTick, noteMainGram, startCheck, startFinale, targetScene, type MainRun } from '../core/mainline';
import { MAIN_CHAPTERS } from '../data/mainline';
import { MapLines } from './mapLines';
import { placeLabel } from './nodes';
import { hideLoading } from '../ui/loading';
import { menuFor } from '../ui/menu';
import { newEssayPage, type EssayPage } from '../ui/essayPage';
import { Panels } from '../ui/panels';
import { $, h, isTyping } from '../ui/dom';
import { pxIcon, type PxIcon } from '../ui/pixelIcons';
import { meaningLine, meaningShort, wordCue } from '../core/dedef';

/** How long a fight waits for the AI to read a sentence (ms). */
const READ_MS = 12_000;
/** The answer, or null when it takes longer. */
const within = <T>(ms: number, p: Promise<T>): Promise<T | null> => Promise.race([p, new Promise<null>((done) => window.setTimeout(() => done(null), ms))]);

const SYS = '系统';
/** 突破试炼: what the examiner says before it. */
const trialRules = (stage: Stage) =>
  `【${stage} 突破试炼】「写」是 ${BREAK.perPart - BREAK.sentences} 个词和 ${BREAK.sentences} 句${stage === 'A1' ? '短句' : '整句'}，句子意思一样、德语没错就算对。每部分对 ${BREAK.pass} 题算过，没过随时再考`;
const HILDE = '守火人 Hilde';
const GRETA = '导师 Greta';
const MIRA = '商人 Mira';
/** 「今天」 card › 差一点. */
const GOAL_ICON: Record<GoalKind, PxIcon> = { boss: 'boss', tier: 'shield', level: 'level', unlock: 'lock', gem: 'gem', set: 'shield' };

type DuelRun = { d: DuelScene; page: TalkPage; turns: number; targets: Word[]; used: Set<string>; leaked: Set<string>; known: string[]; gramShown: Set<string>; grammar?: string[]; prefer?: string[]; onIdle?: () => void; cues?: string[]; goal?: DuelGoal | null; goalN?: number };
type PersuadeRun = { p: PersuadeScene; page: TalkPage; key: string; attempt: number; known: string[]; onWin: () => void; onNoAi?: () => void; rounds: number };
/** What was said so far, as the AI gets it. */
type Said = Array<{ who: 'npc' | 'me'; de: string }>;

export class Controller {
  state: GameState;
  scene!: WorldScene;
  rng: Rng = defaultRng;
  /** 武器的词条 out on the map (1.0.125). */
  readonly lines = new MapLines(this);
  battle: Battle | null = null;
  entity: MonsterEntity | null = null;
  /** 群怪: every battle in the current fight (just [battle] one-on-one) and its world entity. */
  pack: Battle[] = [];
  packEntities: MonsterEntity[] = [];
  private killer: Battle | null = null;
  boss: BossFight | null = null;
  battleUI = new BattleUI(this);
  bossUI = new BossUI(this);
  panels = new Panels(this);
  dev: boolean;
  private lastInput = Date.now();

  constructor(state: GameState, dev: boolean) {
    onHudMain(() => this.panels.showMain());
    onHudElite(() => this.scene?.nodes?.toElite());
    onHudGear({ cash: () => this.cashOnMap(), call: () => this.lines.openCall() });
    // 告示牌没声音 (Lucas 2026-11-28): when a German line cannot be read aloud, say why once per page load.
    let toldSpeech = false;
    onSpeechTrouble((t) => {
      if (toldSpeech) return;
      toldSpeech = true;
      toast(t === 'noVoice'
        ? '没有声音：这台电脑的浏览器里没有德语语音。Windows：设置 → 时间和语言 → 语音 → 添加语音，选「Deutsch (Deutschland)」，装好后重开 Chrome。'
        : '德语语音没读出来（Chrome 的在线语音可能连不上 Google）。可以在 Windows 设置 → 时间和语言 → 语音 → 添加语音 里装「Deutsch (Deutschland)」，装好后重开 Chrome，就会改用这台电脑自己的德语语音。', 'bad');
    });
    // Jonas is the neighbour (boss 1): lit once you have beaten him; Lina once her name is back.
    setRestored((who) => (who === 'lina' ? !!this.state.flags.linaFreed : !!this.state.flags.bossKills));
    this.state = state;
    this.dev = dev;
    // 裂隙: a run cut off by closing the page ends there (gold already banked stays; blessings and pills are gone).
    // 红名怪: back after more than 3 days, they all sleep through the first day.
    noteVisit(state);
    if (state.rift) {
      const depth = endRift(state);
      window.setTimeout(() => toast(`上次的裂隙之行在第 ${depth} 层断了：祝福和药片留在了里面`), 1500);
    }
    // 天赋树瘦身 (2026-11-25): an old 15-node tree gets every point back once.
    const kit = backfillPlacementKit(state);
    if (kit) window.setTimeout(() => toast(`补给你一套 ${kit.tier} 档装备、${kit.gold} 金币${kit.tablets ? `和 ${kit.tablets} 片药片` : ''}。`, 'gold'), 3500);
    if (resetOldTree(state)) window.setTimeout(() => toast('天赋改版了：点数全部退回，按 T 重新点。', 'gold'), 3000);
    // Levels gained when an old save was re-levelled on the faster curve: play their lessons once.
    const catchUp = String(state.flags.catchUpLevels ?? '');
    if (catchUp) {
      delete state.flags.catchUpLevels;
      window.setTimeout(() => {
        for (const l of catchUp.split(',').map(Number).filter(Boolean)) this.onLevelUp(l);
        this.refresh();
      }, 2500);
    }
    // Classes were cancelled (游戏设计 十): a save from before forgets its class.
    delete state.flags.trialPrev;
    state.cls = null;
    // 物品栏 (2026-11-22): saves already past Lv4 get the starter 纸条 / 药片 once.
    grantStarter(state);
    // 发音训练 (2026-11-23): start the phoneme model in the background when it is on and already downloaded.
    if (state.settings.pron) void pronCached().then((c) => (c ? loadPron().catch(() => undefined) : undefined));
    window.addEventListener('keydown', (e) => this.onKey(e));
    for (const ev of ['keydown', 'mousedown', 'mousemove']) window.addEventListener(ev, () => (this.lastInput = Date.now()), { passive: true });
    // Count active minutes for the playtest log (idle > 2 min doesn't count).
    window.setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - this.lastInput < 120_000) {
        todayLog(this.state).minutes += 1;
        notePlayMinute();
        this.persist();
      }
    }, 60_000);
    // 开局计时 (0.5 block 6): active play seconds, so milestones can be checked against the 60-minute table.
    window.setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - this.lastInput < 120_000 && $('title').hidden)
        this.state.flags.playSec = ((this.state.flags.playSec as number) ?? 0) + 10;
    }, 10_000);
    window.setInterval(() => (this.checkDiary(), this.persist()), 20_000);
    // 1.0.70 音乐: bonfire distance, 零号站台 and low HP, checked once a second.
    window.setInterval(() => this.audioTick(), 1000);
    window.addEventListener('beforeunload', () => this.persist());
  }

  /** 成就: a title in the codex and a gold toast; nothing else. */
  achieve(id: string): void {
    const k = `ach_${id}`;
    if (this.state.flags[k]) return;
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) return;
    this.state.flags[k] = true;
    this.milestone(k);
    sfx.levelUp();
    toast(`成就：${a.zh} · 称号${a.title}`, 'gold');
    logLine(`成就：${a.zh}（${a.how}）`, 'good');
  }

  // ---- 学习主线 (1.0.31) ----------------------------------------------------------------------------

  private mainTicking = false;
  /** 低血提醒 asked since HP was last over half (not saved). */
  private lowHpAsked = false;
  /** Look at the main line: finished tasks, 收尾 ready, chapters (iron chest), titles, 支线. */
  mainTickNow(): void {
    if (this.mainTicking) return;
    this.mainTicking = true;
    try {
      const s = this.state;
      const r = mainTick(s);
      if (r.backfill) {
        toast(`你已经会的 ${r.backfill} 个任务直接打勾了，按 J 看下一个`, 'gold');
        logLine(`主线：已完成 ${r.backfill} 个任务。`, 'good');
      }
      for (const d of r.done) {
        toast(`主线完成：${d.task.zh} · +${d.xp} 经验`, 'gold');
        logLine(`主线完成：${d.task.zh}`, 'good');
        for (const lv of d.levelUp.levels) this.onLevelUp(lv);
      }
      for (const t of r.ready) {
        toast(`主线「${t.zh.split('：')[0]}」的必会词都写对了：按 J ${t.talk ? '做章末对话' : '收尾'}`, 'gold');
        logLine(`主线「${t.zh}」可以收尾了（按 J）。`, 'good');
      }
      for (const ch of r.chapters) {
        const c = MAIN_CHAPTERS.find((x) => x.ch === ch);
        toast(`主线第 ${ch} 章「${c?.zh ?? ''}」完成：铁箱一个`, 'gold');
        this.gotChest({ kind: 'iron', ilvl: s.level });
      }
      for (const a of r.achievements) this.achieve(a);
      for (const x of r.side) {
        const sc = SCENE_BY_ID[x.scene];
        toast(`支线：「${sc?.zh ?? x.scene}」的词都见过了 · +${x.gold} 金币 · 碎片 +1`);
      }
      if (r.backfill || r.done.length || r.ready.length || r.chapters.length || r.side.length) {
        this.persist();
        this.restyleMonsters();
      }
    } finally {
      this.mainTicking = false;
    }
  }

  /** 学习主线 (1.0.31): the ★ moved (a task finished, the setting changed): restyle the map's monsters and circles. */
  restyleMonsters(): void {
    this.scene?.restyleAll();
    this.scene?.nodes?.draw();
  }

  mainFinale(id: string): void {
    const t = MAIN_BY_ID[id];
    const run = t ? startFinale(this.state, t, this.rng) : null;
    if (!run) return toast('这个任务现在出不了收尾题');
    this.panels.showMainRun(run);
  }

  mainCheck(id: string): void {
    const t = MAIN_BY_ID[id];
    const run = t ? startCheck(this.state, t, this.rng) : null;
    if (!run) return toast('这个任务现在凑不齐验收题，先在野外打一打');
    this.panels.showMainRun(run);
  }

  mainAnswer(run: MainRun, input: string): void {
    const s = this.state;
    answerMain(s, run, input, this.rng);
    (run.last?.ok ? sfx.correct : sfx.wrong)();
    if (run.over !== 'pass') return this.persist();
    const t = MAIN_BY_ID[run.task];
    const res = finishTask(s, t);
    sfx.levelUp();
    banner('主线完成', `你现在能用德语${canDoLine(t)}了`);
    logLine(`主线完成：${t.zh}${res.xp ? `（+${res.xp} 经验）` : ''}`, 'good');
    const line = doneSentence(s, t);
    if (line) window.setTimeout(() => this.speak(line), 600);
    for (const lv of res.levelUp.levels) this.onLevelUp(lv);
    this.mainTickNow();
    this.restyleMonsters();
    this.persist();
    this.refresh();
  }

  /** Walk to the current task's scene (this region), or say where it is. */
  mainGo(): void {
    const id = targetScene(this.state);
    const sc = id ? SCENE_BY_ID[id] : null;
    if (!sc) return;
    this.panels.close();
    if (sc.region !== (this.state.region ?? 1)) return toast(`这个任务在第 ${sc.region} 区：${sc.zh}`);
    this.scene?.nodes?.travel(sc.id);
  }

  /** 日记残页: drop the pages whose word group is all 半名 (old saves get theirs on the first check). */
  checkDiary(): void {
    const ps = dropPages(this.state);
    if (!ps.length) return;
    this.milestone('diary_drop');
    sfx.levelUp();
    for (const p of ps) {
      const sc = SCENE_BY_ID[p.scene];
      toast(`日记残页：第 ${pageRegion(p.scene)} 区第 ${pageNo(p.scene)} 页（${sc?.zh ?? p.scene}）。按 J 在任务的「剧情」页里复原`, 'gold');
      logLine(`掉落日记残页：${sc?.zh ?? p.scene} 这组词都打赢两次了。按 J 在「剧情」页填回去。`, 'good');
    }
    this.persist();
  }

  /** 日记残页 rewards (no level-gap decay); the region title once every page of it is restored. */
  diaryDone(scene: string, firstTry: number): number {
    const xp = restorePage(this.state, scene, firstTry);
    if (xp) this.diaryXp(xp, `复原日记残页（一次填对 ${firstTry} 空）`);
    const r = pageRegion(scene);
    if (regionRestored(this.state, r)) this.achieve(`diary${r}`);
    this.persist();
    return xp;
  }

  diaryRead(scene: string): number {
    const xp = readPage(this.state, scene);
    if (xp) this.diaryXp(xp, '把日记残页读出来');
    this.persist();
    return xp;
  }

  /** 篝火日记: today's 3 words, or null when locked, already written today or too few words fought. */
  journalOffer(): Word[] | null {
    const s = this.state;
    if (!has(s.level, 'diaryWrite')) return null;
    const today = dayKey(now(s));
    if ((s.journal ?? []).some((e) => e.day === today)) return null;
    const start = new Date(`${today}T00:00:00`).getTime() + CONFIG.dayStartHour * 3600_000;
    const ws = journalWords(s.words, start);
    return ws.length >= JOURNAL_WORDS ? ws : null;
  }

  /** Save a 篝火日记 entry; the first of the day gives a little XP. */
  saveJournal(words: Word[], text: string): number {
    const s = this.state;
    const today = dayKey(now(s));
    const first = !(s.journal ?? []).some((e) => e.day === today);
    const e: JournalEntry = { day: today, words: words.map((w) => w.id), text: text.trim() };
    s.journal = [...(s.journal ?? []), e].slice(-JOURNAL_KEEP);
    // 写对就算复习 (rev 51): a given word the entry uses without a flagged problem counts as reviewed.
    const hints = checkJournal(text, words).filter(isMistake);
    const bare = (w: Word) => w.de.replace(/^(der|die|das|sich) /i, '');
    for (const w of words) if (usesWord(text, w) && !hints.some((x) => x.text.includes(bare(w)))) reviewedByWriting(s, w);
    const xp = first ? Math.max(1, Math.round(xpToNext(s.level) * JOURNAL_XP_SHARE)) : 0;
    if (xp) this.diaryXp(xp, '写了篝火日记');
    if (first) this.dailySpecialTick('journal');
    this.persist();
    // AI 批改 (10 级): logged-in players get a teacher's note on the entry; offline or over the cap, nothing changes.
    // 审核 1.0.10: graded as a whole text (essay mode: 1200 characters, up to 5 errors), not as one clipped sentence;
    // every failure says why in a toast (the entry is saved either way).
    if (s.level >= AI_TUTOR.grade && s.owner) {
      const entry = text.trim();
      void aiEssay(entry, words, '篝火日记：用今天打过的词写两三句话', s.level, knownWords(s)).then((r) => {
        if ('error' in r) return toast(r.error === 'model' ? 'AI 暂时不可用，日记照常记下了' : `${aiErrorZh(r.error)}日记照常记下了。`);
        say(gradeLines(r, entry));
      });
    }
    return xp;
  }

  private diaryXp(xp: number, why: string): void {
    const lv = addXp(this.state, xp);
    logLine(`${why}，经验 +${xp}`, 'good');
    for (const l of lv.levels) this.onLevelUp(l);
    this.refresh();
  }

  /** 失语者的遗书: reading files the letter in the archive. Since 1.0.59 (信使) it gives no XP: the story never gates. */
  letterRead(id: string): void {
    const s = this.state;
    if (!readLetter(s, id)) return;
    letterOpened(s, id);
    sfx.letter();
    logLine(`读完遗书「${LETTER_BY_ID[id]?.title ?? id}」，收进了档案`, 'good');
    this.scene?.nodes?.draw();
    this.refresh();
    this.persist();
  }

  /** 纸条: a story note found as a drop, kept in the codex. */
  findNote(id: string): void {
    const n = NOTES.find((x) => x.id === id);
    if (!n || this.state.flags[`note_${id}`]) return;
    this.state.flags[`note_${id}`] = true;
    this.milestone(`note_${id}`);
    window.setTimeout(() => say([{ who: SYS, text: `它散开的地方留下一张纸。【${n.zh}】` }, { who: '纸条', text: n.text }, { who: SYS, text: '纸条收进了任务的「剧情」页。' }]), 400);
  }

  /** 剧情片段 (节奏表 45–50 分): the first time you reach the crossroads, the neighbour's door is in sight. */
  /** 全量筛选: walking into a scene pays the XP its town-named words stored there. */
  claimScene(sceneId: string): { words: number; xp: number } | null {
    const r = claimScene(this.state, sceneId);
    if (!r) return null;
    logLine(`你在城里认出的 ${r.words} 个词就住在这里 · +${r.xp} 经验`, 'good');
    for (const l of r.levelUp.levels) this.onLevelUp(l);
    this.checkDiary();
    this.refresh();
    this.persist();
    return r;
  }

  sawNeighbour(): void {
    if (this.state.flags.sawNeighbour) return;
    this.state.flags.sawNeighbour = true;
    this.milestone('story_door');
    say([
      { who: SYS, text: '路的尽头有一扇门。门缝里漏出红光，一下一下，像在呼吸。' },
      { who: SYS, text: '门后有人在念名字。念一个，停一下。听不清是谁的。' },
      { who: HILDE, text: '（远远地喊）别过去！那是「邻居」。你现在叫不出它的名字。' },
      { who: SYS, text: '【无名的邻居】区域首领。8 级起可以敲门，这片街区的名字叫回四成，门才会开' },
    ]);
  }

  /** 开局计时: the active-play minute something happened for the first time (kept once). */
  milestone(key: string): void {
    const k = `ms_${key}`;
    if (k in this.state.flags) return;
    this.state.flags[k] = Math.round((((this.state.flags.playSec as number) ?? 0) / 60) * 10) / 10;
  }

  // ---- Scene hooks ---------------------------------------------------------------

  onSceneReady(scene: WorldScene): void {
    this.scene = scene;
    initAudio(this.state.settings.music, this.state.settings.sfx);
    this.renderMenu();
    this.refresh();
    if (rollDay(this.state)) this.scene.spawnAll();
    if (this.state.region === 2 && startQuest(this.state, 'main2')) questEvent(this.state, 'enterMarket');
    if (!this.state.flags.intro) {
      // 三角度体检 1 (1.0.88, Lucas 12-10): play first, test later. A new game starts with the opening; the question
      // 「学过德语吗」 comes after the Lv2 card (askPlacementLater). A test interrupted by a reload still carries on.
      if (!this.state.flags.placeAsked && this.state.placeRun && !this.state.placeRun.daily) this.openPlacement(false);
      else if (!this.state.flags.placeAsked) {
        this.state.flags.placeLater = true;
        this.intro();
      } else this.opening(regionFor(this.state.level));
    } else {
      this.welcomeBack();
      this.askPlacementLater();
      this.chestSoon(); // a chest not opened yet, or the three cards of 精英三选一, when the page was closed
    }
    hideLoading();
  }

  wordById(id: string): Word | undefined {
    return WORD_BY_ID[id];
  }

  pickSpawns(zone: ZoneId, n: number, alive: Set<string>, dueCap?: number) {
    // The tutorial bread only lives by the bonfire until it is named.
    if (!this.state.flags.brotDone) alive.add('brot');
    const s = this.state;
    const phraseOk = s.level >= SAYING_CFG.fromLevel && phraseCards().some((x) => !s.sayings?.[x.id]);
    return pickSpawns(s, zone, n, alive, this.rng, { phraseOk, dueCap });
  }

  /** Called by the scene after every full respawn. */
  afterSpawnAll(scene: WorldScene): void {
    // The first spawn runs inside the scene's create(), before onSceneReady: without this a save that has had the
    // intro but not yet named the bread crashed on load (no HUD, no menu, empty scene panel; Lucas 2026-11-27).
    this.scene = scene;
    if (this.state.flags.intro && !this.state.flags.brotDone) this.spawnBread();
  }

  private spawnBread() {
    if (this.scene.monsters.some((m) => m.word.id === 'brot')) return;
    const b = this.scene.map.bonfire;
    this.scene.addMonster(WORD_BY_ID['brot'], 'new', 'camp', (b.x + 2) * 16 + 8, (b.y - 1) * 16 + 8);
  }

  private audioTick() {
    if (!this.scene) return;
    setDungeonMusic(!!this.dungeon);
    setBonfireDistance(this.bonfireDist());
    setLowHp(!!(this.battle || this.boss) && this.state.hp < maxHp(this.state) * 0.3);
  }

  /** Pixels from the hero to this map's bonfire (0 in the camp scene, Infinity without one), for the fire's sound. */
  private bonfireDist(): number {
    if (this.scene?.nodes?.here?.bonfire) return 0;
    if (this.scene?.nodes) return Infinity;
    const b = this.scene?.map?.bonfire;
    const p = this.scene?.player;
    return b && p ? Math.hypot(b.x * 16 + 8 - p.x, b.y * 16 + 8 - p.y) : Infinity;
  }

  /** Standing by the bonfire (looks can be changed there for free). */
  nearBonfire(): boolean {
    // 1.0.12 试玩 #18: on the scene map, standing in a scene with a bonfire (the camp) counts.
    if (this.scene?.nodes?.here?.bonfire) return true;
    const b = this.scene?.map?.bonfire;
    const p = this.scene?.player;
    return !!b && !!p && Math.hypot(b.x * 16 + 8 - p.x, b.y * 16 + 8 - p.y) < 40;
  }

  /** 相亲和: switch the amulet's affinity (free, at a bonfire). */
  setAffinity(a: Affinity | null): void {
    if (a) this.state.flags.affinity = a;
    else delete this.state.flags.affinity;
    this.persist();
  }

  /** 出身: free to change at a bonfire (游戏设计 十二). */
  setOrigin(origin: string): void {
    this.state.origin = origin;
    this.persist();
  }

  setLook(look: Look): void {
    this.state.look = look;
    this.scene?.applyLook();
    this.persist();
  }

  uiBlocking(): boolean {
    return !!this.battle || !!this.boss || this.ambushing || momentOpen() || dialogOpen() || !$('modal').hidden || !$('title').hidden || pkOpen() || boonPickOpen() || callBoxOpen();
  }

  refresh(): void {
    const here = this.scene?.nodes?.here;
    if (!this.battle && !this.boss) {
      this.mainTickNow();
      this.gramBandTick();
    }
    const elite = this.scene?.monsters.find((m) => m.elite);
    renderHud(this.state, here ? placeLabel(here) : undefined, elite && SCENE_BY_ID[elite.elite!.scene]?.zh, { noX: !!this.scene?.nodes?.riftHere, ...this.lines.hud() });
    this.showOpening();
    if (this.menuNow() !== this.menuSig) this.renderMenu(); // a new level brings its button
    this.talentDot();
  }

  /** 一段语法全部掌握 (Lucas 2026-12-10 选 13, core/gram/bands.ts): out of fights, earn every band whose battle grammar is
   *  all 掌握 now — the title 「A1 语法通」… and the book at the shoulder in that band's colour. Looks only; kept for good. */
  private gramBandTick(): void {
    const got = awardBands(this.state);
    if (!got.length) return;
    const top = got[got.length - 1];
    this.state.flags.title = BAND_TITLE[top];
    for (const st of got.slice(0, -1)) logLine(`称号「${BAND_TITLE[st]}」：${st} 战斗会考的语法全部掌握。`, 'good');
    banner(BAND_TITLE[top], `${top} 的语法全部掌握 · 肩旁的书换成${BAND_COLOR_ZH[top]}`);
    this.scene?.applyLook();
    this.persist();
  }

  /** 1.0.10: a red dot on 「技能」 while talent points are left; the first time, one line says so. */
  private talentDot(): void {
    const left = talentPoints(this.state) - spent(this.state);
    const b = document.querySelector<HTMLElement>('#menu button[data-k="talents"]');
    if (b) b.classList.toggle('has-dot', left > 0);
    if (left > 0 && b && !this.state.flags.talentDotSeen) {
      this.state.flags.talentDotSeen = true;
      toast(`还有 ${left} 个天赋点没点，按 T 加生命和伤害`, 'gold');
    }
  }

  persist(): void {
    stampTiers(this.state);
    stampBoard(this.state);
    // 1.0.12 (#92): a 推定会 word in a fight not yet answered is saved as 推定会, so a reload mid-fight keeps it.
    const back = this.pack.filter((x) => restorePresumed(this.state, x));
    save(this.state);
    for (const x of back) delete this.state.words[x.word.id];
  }

  speak(text: string, rate?: number, onEnd?: () => void): void {
    speak(text, this.state.settings.tts, rate, onEnd);
  }

  /** 只听: the sentence with its word swallowed. */
  speakMumbled(text: string): void {
    speakMumbled(text, this.state.settings.tts);
  }

  voiceNote(): string {
    if (!speechAvailable()) return '这个浏览器不支持朗读';
    return hasGermanVoice() ? '使用浏览器自带的德语语音' : '没找到德语语音：Windows 设置 → 时间和语言 → 语音 → 添加语音，装「Deutsch (Deutschland)」后重开 Chrome';
  }

  applyVolumes(): void {
    setVolumes(this.state.settings.music, this.state.settings.sfx);
    this.persist();
  }

  // ---- Story & tutorials --------------------------------------------------------------

  /** 1.0.12 (#88): the level-1 opening (heartbeat, the bread) only for a level-1 start; a placed player skips it. */
  private opening(region?: number, go = false) {
    const s = this.state;
    if (s.level <= 1) return this.intro();
    s.flags.intro = true;
    s.flags.brotDone = true;
    // The tutorial bread never spawns again: it counts as 推定会 like the rest of the passed bands.
    if (!s.words.brot) s.words.brot = { stage: 3, due: 9e15, ctxDone: true, placed: now(s), firstSeen: now(s), lastSeen: now(s), relapse: 0, correct: 0, wrong: 0, read: 0, write: 0 };
    const reset = this.resetLines();
    this.persist();
    const far = region !== undefined && region > (s.region ?? 1);
    if (far && go) return reset.length ? say(reset, () => this.travel(region as RegionId)) : this.travel(region as RegionId);
    say([...reset, { who: HILDE, text: '醒了？看来你早就认得不少名字，用不着我从火边那块面包教起。' }], () => {
      if (far) this.offerPlaceTravel(region!);
    });
  }

  /** 6000 词导入: the one save reset, explained once to players who were here before. */
  private resetLines(): Line[] {
    const reset: Line[] = this.state.flags.reset6000
      ? [
          { who: SYS, text: '词表换成了 6000 词，旧存档里的词对不上，所以这一次从头开始。以后的更新不会再清档。' },
          { who: SYS, text: '学过的词写对一次就能跳过。' },
        ]
      : [];
    delete this.state.flags.reset6000;
    return reset;
  }

  private intro() {
    const reset = this.resetLines();
    const lines: Line[] = [
      ...reset,
      { who: SYS, text: '……心跳恢复。' },
      { who: HILDE, text: '醒了？别动。火边那块面包，刚才咬了我一口。' },
      { who: HILDE, text: '它怕名字。叫它。' },
      { who: SYS, text: '【名词带上 der / die / das，错一个字它都不认】' },
    ];
    say(lines, () => {
      this.state.flags.intro = true;
      this.spawnBread();
      this.persist();
      toast(this.scene.nodes ? '点一下那块面包，或者按空格' : '走过去碰它（WASD 或方向键移动）');
    });
  }

  private welcomeBack() {
    const s = this.state;
    const due = WORDS.filter((w) => kindOf(s, w) === 'due').length;
    if (due > 0) toast(`${due} 个名字又长出了牙（名牌上有「!」）`, 'gold');
    // 0.5: existing players get one note on what moved, instead of the level-up lessons they already passed.
    if (!s.flags.seen05) {
      s.flags.seen05 = true;
      if (s.level < 2) return;
      const lines: Line[] = [{ who: SYS, text: '地图改成一站一站走：点圆牌走过去，点怪开打，M 打开大地图。' }];
      if (s.level >= 3) lines.push({ who: SYS, text: '装备提前到 3 级开放。' });
      if (s.level >= 4) lines.push({ who: SYS, text: '铭刻 Q、提示 W 提前到 4 级。' });
      if (s.level >= 5) lines.push({ who: SYS, text: '终结技 F、跟读 S 提前到 5 级。' });
      if (s.level >= 3) lines.push({ who: SYS, text: '金色名牌的「残句」是句子怪，打散它收短句卡。' });
      window.setTimeout(() => say(lines), 800);
    }
    // 0.6 note removed in 1.0.12 (#42/#49/#60/#69/#87): every save alive now was
    // started after the 0.7+0.8 reset, so nobody is a 0.6 player any more; the flag is set silently.
    s.flags.seen06 = true;
  }

  /** Lessons tied to a level (游戏设计 › 新手引导). */
  /** `quiet` (入学测试 jumps): set the level's flags and gifts but say nothing; the caller shows one summary. */
  private onLevelUp(level: number, quiet = false) {
    if (level >= 30) void loadPassages();
    if (level >= ARTICLE_B2_CFG.from - 6) void loadArticlesB2();
    if (level >= 155) void loadArticlesC1();
    if (level >= 75 && level <= 125) void loadArticlesB1();
    void track();
    const s = this.state;
    // 入学测试 jumps record one line (place<N>) instead of 升到2 … 升到25 all at the same minute (Lucas 11-27 log).
    if (!quiet) this.milestone(`lv${level}`);
    if (!quiet) {
      // The unlocks themselves are read in the dialog right after; the moment only counts them (试玩 75).
      const n = (UNLOCK_TEXT[level] ?? []).length;
      const sub = n ? `${n} 项新能力` : '';
      logLine(`【Lv ${level}】${sub}`, 'gold');
      addMoment({ kind: 'level', word: `Lv ${level}`, sub, cap: '升级', calm: !!s.settings.lessMotion, speak: () => sfx.levelUp(), figure: () => this.battleUI.figure('me') });
    }
    if (level === CHARM.slangFrom) this.grantOwedSlang();
    const unlocked = UNLOCK_TEXT[level] ?? [];
    const lines: Line[] = unlocked.map((t) => ({ who: SYS, text: `【新能力】${t}` }));
    // 规律书 2.0 (1.0.78): entries that light at this level, one line (they get a dot in the book until opened).
    const lit = litAtLevel(level);
    if (lit.length) lines.push({ who: SYS, text: `【语法】新开了${lit.map((e) => `「${e.tab}」`).join('、')}，按 G 看。` });
    if (grantStarter(s)) lines.push({ who: SYS, text: `【物品】送你 ${itemCount(s, 'hint')} 张提示纸条和 ${itemCount(s, 'tablet')} 片药片。${CONSUMABLE.hint.zh}：${CONSUMABLE.hint.use}。${CONSUMABLE.tablet.zh}：${CONSUMABLE.tablet.use}。篝火休息会把纸条补到 3 张。` });
    switch (level) {
      case 23:
        if (!s.flags.glassesGift) {
          s.flags.glassesGift = true;
          const g = makeItem(this.rng, level, 'white', 'glasses');
          if (!s.equipped.glasses) s.equipped.glasses = g;
          else if (s.bag.length < CONFIG.loot.bagSize) s.bag.push(g);
          lines.push(
            { who: HILDE, text: '拿着。站台上捡的，镜片裂了一片，还能用。' },
            { who: SYS, text: `【眼镜】${g.name}已经戴上：答错时挨的那一下会轻 ${Math.round(g.main * 100)}%。` },
          );
        }
        break;
      case 34:
        if (!s.flags.phonesGift) {
          s.flags.phonesGift = true;
          const g = makeItem(this.rng, level, 'white', 'phones');
          if (!s.equipped.phones) s.equipped.phones = g;
          else if (s.bag.length < CONFIG.loot.bagSize) s.bag.push(g);
          lines.push({ who: SYS, text: `【耳机】${g.name}已经戴上：听力题（听音、回音怪、听段题、盲听、听写）伤害 +${Math.round(g.main * 100)}%。` });
        }
        break;
      case 2:
        lines.push({ who: SYS, text: '【默写】有些怪要你把名字打出来。名词带冠词：der Tee' });
        break;
      case 3:
        lines.push({ who: HILDE, text: this.scene.nodes ? '累了就回营地坐坐。打散的东西会再长出来。牙少一点。' : '累了就回来坐（E）。打散的东西会再长出来。牙少一点。' });
        lines.push({ who: SYS, text: `【装备】${s.flags.firstGreen ? '刚才那只怪掉了一件装备。' : '下一只怪会掉东西。'}按 C 穿上。打怪还会攒碎片，每够一档就回篝火换一件高一档的，第一件免费。` });
        s.flags.teachRest = true;
        if (!quiet) s.flags.taughtGear = true; // the line above already says C (试玩 48: no second 【装备】 popup on the drop)
        break;
      case 4:
        // 入学测试 jumps past Lv4 skip the scripted loss (1.0.11 试玩).
        if (!quiet || s.level <= 4) s.flags.pendingLoss = true;
        s.flags.teachSkills = true;
        break;
      case 5:
        s.flags.teachFinisher = true;
        lines.push(
          { who: HILDE, text: '光叫名字不够。说一整句，它们更怕。' },
          { who: HILDE, text: '「Ich möchte einen Tee.」听见了？der 到了这里变成 einen。die 变 eine，das 变 ein。' },
          { who: SYS, text: '【终结技 F】下一场言灵是满的，试一下：吃的喝的 Ich möchte，地方 Wo ist，人 Ich habe。' },
        );
        break;
      case 8:
        lines.push({ who: HILDE, text: `东边那扇门后面，住着个「邻居」。这片街区的名字你叫回四成，它才肯开门。` });
        break;
      case 10:
        lines.push(
          { who: HILDE, text: s.flags.bossKills ? '门开了。后面是面包集市。人多，东西也多。' : '雾在退。门后那个邻居倒下，路就通到集市。' },
          { who: HILDE, text: '到了那边，找 Greta。她会教你怎么打。' },
        );
        break;
      case 13:
        lines.push({ who: SYS, text: '【mich / dich】「Ich kratze dich!」挠你。「Ich kratze mich.」挠它自己' });
        break;
      case 18:
        lines.push({ who: SYS, text: '粮仓尽头，秤房的门开了。里面那个东西只认数字：价签上写多少，就用德语说多少。' });
        break;
    }
    // 1.0.28 (Lucas 2026-12-03): one card per level — the new abilities as a list, the rest of the lines under it —
    // closed with one press instead of 「继续」 page after page.
    if (lines.length && !quiet) say(levelCard(level, lines));
    if (level === 2 && !quiet) this.askPlacementLater(); // 三角度体检 1: 「学过德语吗」 after the first level card
    this.scene.restyleAll();
  }

  // ---- Encounters ----------------------------------------------------------------------

  /** 红名怪 caught you: the fight starts at once (审查修订: the 先手检定 question is cut; the red look stays). */
  redCatch(m: MonsterEntity): void {
    if (this.battle || this.ambushing) return;
    m.chasing = false;
    this.encounter(m, { struct: true });
  }

  /** 开口表达观点 (121): the monster throws out a claim before the fight. A sound answer (rule check, then the AI when
   *  logged in) starts the fight with it at half health; a weak one lets it strike first. An answer nobody could judge
   *  (the rule is unsure, no AI) just starts the fight. */
  opinion(m: MonsterEntity): void {
    if (this.battle || this.ambushing) return;
    this.ambushing = true;
    const s = this.state;
    const c = pickClaim(this.rng);
    m.opinion = false;
    this.milestone('m_opinion');
    // `ambushing` stays on (and uiBlocking() with it) until the verdict is in, so no plain fight starts meanwhile.
    const go = (ok: boolean | null, lines: Line[], skipped = false) => {
      this.ambushing = false;
      const start = () => {
        if (this.battle) return;
        this.encounter(m);
        const b = this.battle as Battle | null; // encounter() set it; TS still narrows from the check above
        if (!b || this.entity !== m) return;
        if (ok) {
          b.monster.hp = Math.max(1, Math.round(b.monster.hp * (1 - OPINION.hpCut)));
          b.log.push({ text: '开口表达观点：说得通，它的气势弱了一半。', tone: 'good' });
        } else if (ok === null) {
          b.log.push({ text: '开口表达观点：这次没有裁判，直接开打。', tone: 'info' });
        } else {
          const d = Math.max(1, Math.round(b.monster.dmg * throughCoat(s)));
          s.hp = Math.max(1, s.hp - d);
          b.log.push({ text: skipped ? `开口表达观点：你没开口，它先动手了（−${d}）。` : `开口表达观点：没说服它，它先动手了（−${d}）。`, tone: 'bad' });
        }
      };
      if (lines.length) say(lines, start);
      else start();
    };
    this.panels.ask('开口表达观点', `「${c.de}」\n（${c.zh}）\n用德语回应：表态 + 理由（Ich bin der Ansicht, dass … weil …）。不回答，它先动手。`, (text: string) => {
      const t = text.trim();
      if (!t) return go(false, [], true);
      const rule = opinionRule(t);
      if (!rule.ok && !rule.unsure) return go(false, [{ who: SYS, text: rule.why! }]);
      // The world is frozen while we wait, so a request that never comes back must not keep it frozen.
      let done = false;
      let timer = 0;
      const verdict = (ok: boolean | null, lines: Line[]) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        go(ok, lines);
      };
      // Without the AI: what the rule recognizes counts, the rest is neither won nor lost.
      const alone = (why: string) =>
        rule.ok ? verdict(true, [{ who: SYS, text: `${why}这次先按规则判：句式和理由都有。` }]) : verdict(null, [{ who: SYS, text: `${why}光靠规则判不准这一句，不算输赢，直接开打。${rule.why}` }]);
      if (!s.owner) return alone('没登录，这次不请 AI 判。');
      waitToast('裁判在想……');
      timer = window.setTimeout(() => alone('AI 没及时回应。'), 20000);
      void aiOpinion(c.de, t, s.level, knownWords(s))
        .then((r) => {
          if ('error' in r) return alone(r.error === 'model' ? 'AI 暂时不可用。' : aiErrorZh(r.error));
          const lines: Line[] = [{ who: '裁判', text: r.note || (r.ok ? '说得通。' : '说不通。') }, ...(r.errors ?? []).map((x) => ({ who: '批改', text: x.bad ? `「${x.bad}」→「${x.fix}」：${x.why}` : x.why })), ...(r.better ? [{ who: '批改', text: `可以这样说：${r.better}` }] : [])];
          verdict(!!r.ok, lines);
        })
        .catch(() => alone('AI 暂时不可用。'));
    });
  }

  /** `called`: the name you called it by (隔空点名, mapLines.ts). */
  encounter(m: MonsterEntity, opts: { trial?: string; struct?: boolean; called?: string } = {}): void {
    if (this.battle) return;
    const s = this.state;
    rollDay(s);
    rotateCard(s, this.rng);
    this.milestone(m.phrase ? 'm_phrase' : m.rare ? 'm_rare' : m.isEcho ? 'm_echo' : `m_${m.word.pos ?? 'n'}`);
    let tutorial: Tutorial = null;
    if (lossTutorialDue(s, m.word.id, !!m.isEcho)) tutorial = 'loss';
    // 1.0.52 低血提醒 (试玩 12-04, Lucas 选 1): field fights don't heal, and a loss leaves gold and XP on the monster. Under
    // 30 % (from Lv3, when the bonfire rests) ask once before the next fight; asked again only after HP was back over half.
    const hpMax = maxHp(s);
    if (s.hp >= hpMax * 0.5) this.lowHpAsked = false;
    if (!tutorial && !opts.trial && !this.lowHpAsked && has(s.level, 'bonfireRest') && s.hp < hpMax * 0.3) {
      this.lowHpAsked = true;
      const hub = AREAS.find((a) => a.region === (s.region ?? 1))?.hub;
      const pills = itemCount(s, 'tablet');
      say([{ who: SYS, text: `生命只剩 ${s.hp} / ${hpMax}。先回篝火休息${pills ? `，还是开打后按 H 吃药片（还有 ${pills} 片）` : ''}？` }], undefined, [
        { label: '回营地篝火', act: () => hub && this.scene?.nodes?.travel(hub) },
        { label: '继续打', act: () => this.encounter(m, opts) },
      ]);
      return;
    }

    // The forced loss uses a dog that bites three times (Lv4 lesson).
    if (tutorial === 'loss') {
      const dog = WORD_BY_ID['hund'];
      this.entity = m;
      this.battle = startBattle(s, dog, this.rng, { tutorial: 'loss' });
    } else if (m.elite && !tutorial) {
      // 场景精英 (9 级): part 1 of 3 (ELITE_PARTS), one word of its scene each.
      this.entity = m;
      this.battle = this.eliteBattle(m.elite, 0, undefined, c1Field(s, m.zone, m.node));
      const lesson: Line[] = [];
      if (!s.flags.eliteTaught) {
        s.flags.eliteTaught = true;
        lesson.push(
          { who: SYS, text: '【精英】它把 3 个词攥在一起来考你。' },
          { who: SYS, text: '分 3 段，一段一个词。最后一下是「三词合击」：用里面至少 2 个词写一句话，写错也不罚。' },
        );
      }
      // 装备从哪里来 (1.0.118): also once for whoever met elites before the chests.
      if (!s.flags.eliteChestTaught) {
        s.flags.eliteChestTaught = true;
        lesson.push(
          { who: SYS, text: '【精英宝箱】打赢必掉一个。箱子有三种，上面的 ◈ 越多，里面越可能有装备，品质也越好。一题都没答错，更容易掉好箱子。' },
          { who: SYS, text: '输了或逃了它还会再来，不用重新打那 10–15 只怪。' },
        );
      }
      // 精英 2.0 规则 (1.0.79): the first meeting with each rule says what it changes.
      const rule = m.elite.rule;
      if (rule && !s.flags[`eliteRule_${rule}`]) {
        s.flags[`eliteRule_${rule}`] = true;
        lesson.push({ who: SYS, text: `【◈ ${ELITE_RULES[rule].zh}】这只精英带着规则：${ELITE_RULES[rule].tip}。` });
      } else if (rule) logLine(`◈ ${ELITE_RULES[rule].zh}：${ELITE_RULES[rule].tip}`, 'info');
      if (lesson.length) say(lesson);
    } else if (m.phrase && !tutorial) {
      // 残句 (0.5): a sentence monster, no word behind it.
      this.entity = m;
      this.battle = startPhraseBattle(s, m.phrase, this.rng, m.zone);
    } else {
      this.entity = m;
      this.battle = startBattle(s, m.word, this.rng, { isEcho: m.isEcho, tutorial, trial: opts.trial, plain: !!this.gramRun, rare: m.rare, challenge: m.challenge, struct: opts.struct || m.red, c1: c1Field(s, m.zone, m.node), called: opts.called });
      // 斩杀: a word being verified shouts no half sentence (it could show its letters).
      // 试玩 #22/#81: a 复数怪 (its stance is always die) and a grammar-dungeon fight (every question asks the floor's rule) shout none either.
      if (!tutorial && !opts.trial && !this.battle.verify && !this.battle.pluralMon && !this.battle.letterMon && !this.gramRun) {
        const say = rollSaying(s, this.battle, this.rng);
        if (say) {
          this.milestone('m_saying');
          this.battle.saying = say;
          if (this.battle.intent.kind !== 'charge' && this.battle.intent.kind !== 'flee') this.battle.intent = { ...this.battle.intent, ...shoutLine(say), caseArt: undefined };
        }
      }
      if (this.battle.rusty && !s.flags.rustyTaught) {
        s.flags.rustyTaught = true;
        say([{ who: SYS, text: '【锈名】这个词拖了太久没复习：血更多，奖励不变。' }]);
      }
      // 怪物诅咒 (0.6, 25 级): about one in ten carries 遗忘 or 沉默; the first one after the hall gate is certain.
      // 一场最多一种特殊层 (瘦身 2026-11-25): a 锈名 monster rolls no curse (it stays a plain one).
      if (s.level >= CONFIG.curse.from && !m.isEcho && !this.battle.rusty && !this.battle.letterMon && (s.flags.curseNext || this.rng() < CONFIG.curse.chance)) {
        const first = !!s.flags.curseNext;
        delete s.flags.curseNext;
        this.battle.curse = first ? 'forget' : this.rng() < 0.5 ? 'forget' : 'silence';
        this.battle.cursed = true;
        if (!s.flags.curseTaught) {
          s.flags.curseTaught = true;
          say([
            { who: SYS, text: '【诅咒】名牌上标着。遗忘：这场没有纸条和中文。沉默：这场不能读出来。' },
            { who: SYS, text: '答对一道难题就能破咒。这种怪经验 ×1.3。' },
          ]);
        }
      }
      if (m.rare && m.word.family !== 'truhe') {
        // Rare monsters: half again as tough. They carry an iron chest and run when hurt.
        const mon = this.battle.monster;
        mon.hp = mon.maxHp = Math.round(mon.maxHp * 1.5);
      }
    }
    if (opts.trial) {
      // Trial monsters fight at your level, whatever word they carry.
      const st = monsterStats(s.level, 1, 'new', 0);
      Object.assign(this.battle.monster, { lvl: s.level, hp: st.hp, maxHp: st.hp, dmg: st.dmg });
    }
    if (m.word.id === 'brot' && !s.flags.brotDone) {
      this.battle.monster.hp = this.battle.monster.maxHp = 1;
      this.battle.monster.dmg = 1;
    }
    // 教学战 (Lv5): the first fight after 终结技 opens starts with a full 言灵 bar.
    if (s.flags.teachFinisher && !tutorial && !opts.trial && !m.phrase && has(s.level, 'sentence') && resMax(s)) {
      delete s.flags.teachFinisher;
      this.battle.cfx.res = resMax(s);
      this.battle.teachFin = true;
    }
    this.pack = [this.battle];
    this.packEntities = [m];
    this.killer = null;
    if (!tutorial && !opts.trial && !opts.called) this.gatherPack(m);
    const start = setStart(s, this.battle);
    if (start) logLine(start, 'good');
    // 这一趟的强化 (1.0.119) and the 词条 (1.0.125): like 连斩 they work in the field only.
    if (!tutorial && !opts.trial && !this.dungeon && !this.gramRun && !this.inRift) {
      for (const x of this.pack) x.trip = true;
      this.lines.begin(this.pack, this.packEntities);
    }
    this.scene.focusBattle(m);
    setBattleMusic(true, this.battle?.elite ? 'elite' : 'normal');
    setPrompt(null);
    // 直接叫名 (审查修订): asked before the fight, so nothing about the word is shown or read first.
    const b0 = this.battle;
    // 1.0.12 试玩: every grammar-dungeon fight asks the floor's rule, so 直接叫名 is not offered there.
    if (this.gramRun) b0.directOffer = false;
    // 「我认识它」: a button in the fight (key K), never a pop-up before it. 1.0.12 (#47) did this for 「没学过」 players;
    // 1.0.57 (试玩 12-04, Lucas 按推荐) for everyone, since a placed player met the pop-up before every new monster.
    // Answering anything else first declines it: the 推定会 entry was already dropped at startBattle (#92).
    this.battleUI.open();
    // 试玩 #35: the same-article lesson goes with the teaching pack (packCharge) only; an article pack (文章群怪) has
    // words of one text whose articles differ, so it gets its own note, once (flags.articlePackTaught, optional).
    const tutPack = this.pack.some((x) => x.tutorial === 'packCharge');
    const articlePack = this.pack.some((x) => !!x.notice && noticeById(x.notice.id)?.kind === 'article');
    if (this.pack.length > 1 && tutPack && !s.flags.firstPackDone) {
      say([
        { who: HILDE, text: '一群！这两只是同一个冠词。' },
        { who: HILDE, text: '按「齐鸣」：冠词对了，一题打两只，连那只喊「Moment!」的蓄力也一起打断。冠词错了，齐鸣不响，只打到目标。' },
      ]);
    } else if (this.pack.length > 1 && articlePack && !s.flags.articlePackTaught) {
      s.flags.articlePackTaught = true;
      say([
        { who: HILDE, text: '一群文章群怪！它们都是同一篇文章里的词，冠词不一定一样，每只都要看清自己的名字。' },
        { who: HILDE, text: '文章就显示在题目上面。它们会问文章里写了什么，先读懂文章再答。' },
      ]);
    }
  }

  /** 场景精英: the battle for one part. Never rusty, plural or cursed; hits ×1.2; statuses and hints carry over. */
  private eliteBattle(pick: ElitePick, seg: number, prev?: Battle, c1 = false): Battle {
    const w = WORD_BY_ID[pick.words[seg]];
    const region = SCENE_BY_ID[pick.scene]?.region ?? 1;
    // A word brought in from an earlier region stands like this region's monsters, not at its own low level.
    const minLvl = (w.region ?? 1) < region ? Math.min(this.state.level, regionLevels(region)[1]) : 0;
    const b = startBattle(this.state, w, this.rng, { elite: true, c1, minLvl });
    const slips = prev ? (prev.elite?.slips ?? 0) + (prev.wrongs ?? 0) : 0;
    b.elite = { scene: pick.scene, words: pick.words, seg, review: pick.review, rule: pick.rule ?? null, slips };
    // 挑战怪 in the 3rd part (rev 342): same elite level, but ×1.75 XP and the quick 斩杀 if written unseen.
    if (pick.challengeSeg === seg) b.challenge = true;
    b.monster.dmg = Math.max(1, Math.round(b.monster.dmg * CONFIG.elite.dmgMult * (fxOn(this.state, 'taunt') ? TAUNT.hurt : 1)));
    if (prev) {
      b.fx = prev.fx;
      b.hintsLeft = prev.hintsLeft;
      b.skillCooldown = prev.skillCooldown;
      b.turn = prev.turn + 1;
      b.trip = prev.trip;
    }
    return b;
  }

  /** 场景精英: a part is down and another follows. Settles that word (no heal) and starts the next part. */
  nextElitePart(): boolean {
    const b = this.battle;
    const m = this.entity;
    if (!b?.elite || b.outcome !== 'win' || !m?.elite || b.elite.seg >= b.elite.words.length - 1) return false;
    holdMoments(); // the battle screen plays what this brings, then goes on (BattleUI.moment)
    this.settleKill(b, m, true, true);
    const nb = this.eliteBattle(m.elite, b.elite.seg + 1, b, !!b.c1);
    this.battle = nb;
    this.pack = [nb];
    this.packEntities = [m];
    const rz = nb.elite!.rule ? ` · ${ELITE_RULES[nb.elite!.rule].zh}` : '';
    toast(`精英第 ${nb.elite!.seg + 1} / ${nb.elite!.words.length} 段：${ELITE_PARTS[nb.elite!.seg]}${rz}`, 'gold');
    this.refresh();
    this.persist();
    return true;
  }

  /** Region 2 (Lv11+): nearby nouns of the same scene join the fight (群怪, 游戏设计 六「群怪」 rev 49).
   *  Lv11–12: 2, same or different article half each (the first pack: 2 of the same article, the mate charging);
   *  Lv13+: up to 3 = a same-article pair + one with another article; B1: up to 4 with at least one pair.
   *  A pair's lines use the same case (alignPairs), so a stance right on one is right on the other. */
  private gatherPack(m: MonsterEntity) {
    const s = this.state;
    // 文章群怪 (121+): the article's other new words standing in this scene join, wherever they are in it.
    const art = this.pack[0].notice ? articleB2ById(this.pack[0].notice.id) : undefined;
    if (art && this.pack[0].kind === 'new') {
      const mates = this.scene.monsters.filter((o) => o !== m && !o.isEcho && !o.scripted && !o.rare && !o.phrase && !o.elite && o.zone === m.zone && o.word.id !== m.word.id && isArticleWord(art, o.word) && kindOf(s, o.word) === 'new');
      for (const o of mates.slice(0, ARTICLE_B2_CFG.packMax - 1)) {
        const ob = startBattle(s, o.word, this.rng, { c1: c1Field(s, o.zone, o.node) });
        // 试玩 #86: the pack shares one question counter, so no two members ask the same content question.
        ob.notice = this.pack[0].notice!.id === art.id ? this.pack[0].notice : { id: art.id, i: this.pack.length };
        ob.directOffer = false;
        this.pack.push(ob);
        this.packEntities.push(o);
      }
      if (this.pack.length > 1) {
        this.pack[0].directOffer = false;
        linkPack(this.pack);
        this.retarget();
      }
      return;
    }
    if (this.pack[0].letterMon) return; // 告示怪 / 信件怪 fight alone (1.0.35)
    if (!has(s.level, 'packs') || (s.region ?? 1) < 2 || m.isEcho || m.scripted || m.rare || m.phrase || m.elite || !m.word.art || m.word.family === 'truhe') return;
    const firstPack = !s.flags.firstPackDone;
    const max = firstPack || s.level < CONFIG.pack.max3From ? 2 : s.level >= CONFIG.pack.max4From ? CONFIG.pack.max4 : CONFIG.pack.max;
    const r = CONFIG.pack.radiusTiles * 16;
    const near = this.scene.monsters
      .filter((o) => o !== m && !o.isEcho && !o.scripted && !o.rare && !o.phrase && !o.elite && o.zone === m.zone && !!o.word.art && o.word.family !== 'truhe' && o.word.id !== m.word.id && Math.hypot(o.x - m.x, o.y - m.y) <= r)
      .sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y));
    const same = near.filter((o) => o.word.art === m.word.art);
    const diff = near.filter((o) => o.word.art !== m.word.art);
    // Wanted articles after the target, in order: 'same' or 'diff'.
    const want: Array<'same' | 'diff'> = firstPack ? ['same'] : max === 2 ? [this.rng() < 0.5 ? 'same' : 'diff'] : max === 3 ? ['same', 'diff'] : ['same', 'diff', this.rng() < 0.5 ? 'same' : 'diff'];
    const picked: MonsterEntity[] = [];
    const take = (list: MonsterEntity[]) => {
      // (Not one whose name stands in a sentence of another one: it is still to be written.)
      const o = list.find((x) => !picked.includes(x) && ![m, ...picked].some((y) => sayEachOther(x.word, y.word)));
      if (o) picked.push(o);
      return !!o;
    };
    for (const w of want) if (!take(w === 'same' ? same : diff)) take(w === 'same' ? diff : same);
    if (firstPack && (!picked.length || picked[0].word.art !== m.word.art)) return; // the teaching pack waits for a same-article pair
    const tut = firstPack ? 'packCharge' : null;
    const lead = this.pack[0];
    for (const o of picked.slice(0, max - 1)) {
      const ob = startBattle(s, o.word, this.rng, { tutorial: tut, challenge: o.challenge, c1: c1Field(s, o.zone, o.node) });
      dropLetter(ob);
      // 文章群怪 (81): the whole pack carries the lead's article, each asking from the next question.
      if (lead.notice && noticeById(lead.notice.id)?.kind === 'article') (ob.notice = lead.notice), (ob.mirror = undefined); // 试玩 #86: one shared question counter
      // A same-article pair stays a pair: a crowd (复数怪, always die) pairs with a crowd, a single with a single.
      if (o.word.art === m.word.art && !!ob.pluralMon !== !!lead.pluralMon && o.word.pl && o.word.pl !== '-' && !o.word.plOnly && !tut) {
        const k = CONFIG.phase.pluralHp;
        ob.pluralMon = !!lead.pluralMon;
        ob.pluralDue = ob.pluralMon;
        ob.monster.hp = ob.monster.maxHp = Math.max(1, Math.round(ob.monster.maxHp * (ob.pluralMon ? k : 1 / k)));
        if (ob.pluralMon && ob.intent.kind === 'attack') ob.intent = { ...ob.intent, line: '… mmh … mmh …', zh: '一群同一个词的怪挤在一起嘟囔 · 复数一律 die', full: undefined, fullZh: undefined, caseArt: undefined };
      }
      this.pack.push(ob);
      this.packEntities.push(o);
    }
    if (this.pack.length === 1) return;
    // Pack-wide values (player statuses, hints, skill cooldown) are shared; same-article pairs read in one case.
    linkPack(this.pack);
    alignPairs(s, this.pack);
    this.retarget();
  }

  /** 今日三件事 (was 每日委托): count a kill (zone) or a right 语境复习 answer toward today's tasks and pay what finished. */
  private dailyTick(zone: ZoneId | undefined, reviewOk: boolean): void {
    const s = this.state;
    if (!has(s.level, 'dailies')) return;
    const d = dailyKill(s, this.rng, zone, reviewOk);
    for (const p of d.paid) {
      toast(`今日的事完成：${dailyText(p.task)} · +${p.xp} 经验 · +${p.gold} 金币 · 碎片 +2`, 'gold');
      for (const lv of p.levelUp.levels) this.onLevelUp(lv);
    }
    if (d.chest) this.dailyAllDone();
  }

  /** 今日三件事 ② 特别的事 (1.0.59): a side activity was done. */
  dailySpecialTick(sp: SpecialKind): void {
    const s = this.state;
    if (!has(s.level, 'dailies')) return;
    const d = dailySpecial(s, this.rng, sp);
    for (const p of d.paid) {
      toast(`今日的事完成：${dailyText(p.task)} · +${p.xp} 经验 · +${p.gold} 金币 · 碎片 +2`, 'gold');
      for (const lv of p.levelUp.levels) this.onLevelUp(lv);
    }
    if (d.chest) this.dailyAllDone();
    this.persist();
  }

  /** All three things done: an iron chest and the courier's extra letter (an ember when there is none). */
  private dailyAllDone(): void {
    const s = this.state;
    const b = dailyBonus(s);
    toast(`今天的三件事都做完了：铁箱一个${b.letter ? '，信使多送来一封信' : b.ember ? '，火种一颗' : ''}`, 'gold');
    this.gotChest({ kind: 'iron', ilvl: s.level });
    if (b.letter) logLine(`信使送来遗书「${b.letter.title}」，回篝火按 L 读`, 'good');
    this.scene?.nodes?.draw();
  }

  // ---- 留存改版 (游戏设计 十一, Lucas 2026-12-09, 1.0.59): 「今天」卡、信使、火种 ----

  /** 「今天」 card. auto = the first open of a game day (once a day, from Lv5, waits for a free moment). */
  todayCard(auto = false, tries = 0): void {
    const s = this.state;
    if (!has(s.level, 'dailies')) return;
    const day = dayKey(now(s));
    if (auto && s.flags.todayCard === day) return;
    if (this.uiBlocking() || this.gramRun || this.dungeon || this.inRift) {
      if (auto && tries < 20) window.setTimeout(() => this.todayCard(true, tries + 1), 3000);
      return;
    }
    s.flags.todayCard = day;
    rollDay(s);
    const arrived = checkPost(s);
    const phone = takePhoneNews(s);
    this.persist();
    const body = (): HTMLElement => {
      const b = dailyBoard(s, this.rng);
      const bag = inbox(s);
      const embers = s.post?.embers ?? 0;
      const bar = (pct: number) => h('div.td-bar', h('i', { style: `width:${Math.round(Math.max(0, Math.min(1, pct)) * 100)}%` }));
      const walk = (id: string, label: string) => {
        const sc = SCENE_BY_ID[id];
        if (!sc || sc.region !== (s.region ?? 1) || !this.scene?.nodes) return '';
        return h('button.btn.td-go', { onclick: () => { this.panels.close(); window.setTimeout(() => this.scene.nodes?.travel(sc.id), 60); } }, label);
      };
      const wrap = h('div.td');
      const d = new Date(now(s) - 4 * 3600_000);
      wrap.append(h('div.td-date', `${d.getMonth() + 1} 月 ${d.getDate()} 日 · 周${'日一二三四五六'[d.getDay()]}`));
      // 消息: phone, courier, embers.
      const tiles: HTMLElement[] = [];
      if (phone.answers || phone.embers) tiles.push(h('div.td-tile', h('div.td-ico', pxIcon('phone')), h('div', h('b', '手机复习'), h('span', `${phone.answers} 题已并入${phone.embers ? ` · +${phone.embers} 火种` : ''}`))));
      if (arrived.length || bag.length) {
        const t = h('div.td-tile.td-click', { onclick: () => bag.length && this.panels.showLetter(bag[0]), title: '读信' }, h('div.td-ico', pxIcon('mail')), h('div', h('b', arrived.length ? '信使来过' : '信袋'), h('span', arrived.length ? arrived.map((l) => `「${l.title}」`).join('') : `${bag.length} 封没读`)));
        tiles.push(t);
      }
      if (embers) tiles.push(h('div.td-tile', h('div.td-ico', pxIcon('ember')), h('div', h('b', `火种 ${embers} 颗`), h('span', '篝火旁换铁箱或提前送信'))));
      if (tiles.length) wrap.append(h('div.td-tiles', ...tiles));
      // 差一点.
      const goals = nearGoals(s);
      if (goals.length) {
        wrap.append(h('div.td-h', '差一点'));
        for (const g of goals) {
          wrap.append(h(`div.td-goal${g.kind === 'boss' ? '.boss' : ''}`,
            h('div.td-ico', pxIcon(GOAL_ICON[g.kind])),
            h('div.td-main', h('div.td-title', g.title, g.kind === 'boss' ? h('span.td-badge', '首杀金箱') : ''), h('div.td-text', g.text), g.kind === 'boss' ? '' : bar(1 - g.left)),
            g.scene ? walk(g.scene, '去 ' + (SCENE_BY_ID[g.scene]?.zh ?? '')) : ''));
        }
      }
      // 今日三件事.
      const doneN = b.list.filter((x) => x.done).length;
      wrap.append(h('div.td-h', '今日三件事', h('span.td-count', `${doneN} / ${b.list.length}`)));
      const TAG: Record<string, string> = { half: '推进', special: '特别的事', review: '复习', kill: '打怪' };
      b.list.forEach((x, i) => {
        const sc = dailyScene(x);
        wrap.append(h(`div.td-task${x.done ? '.done' : ''}`,
          h('div.td-num', x.done ? '✓' : String(i + 1)),
          h('div.td-main', h('div.td-title', h('span.td-tag', TAG[x.kind] ?? ''), h('span.td-n', `${x.have} / ${x.need}`)), h('div.td-text', dailyText(x)), bar(x.have / Math.max(1, x.need))),
          !x.done && sc ? walk(sc, '去这里') : ''));
      });
      wrap.append(h('div.td-reward', pxIcon('chest'), b.bonus ? '今天的铁箱已经领了。' : `三件都做完：铁箱一个${nextLetter(s) ? ' + 信使多送一封信' : ' + 火种一颗'}`));
      const camp = this.campBadge();
      wrap.append(h('p.td-foot', `${camp ? `守火人那里有 ${camp > CAMP.badgeMax ? `${CAMP.badgeMax}+` : camp} 道复习题 · ` : ''}没做完也不扣东西，明早 4 点换新的`));
      const btns: HTMLElement[] = [];
      if (bag.length) btns.push(h('button.btn.primary', { onclick: () => this.panels.showLetter(bag[0]) }, pxIcon('mail'), `读信（${bag.length}）`));
      btns.push(h('button.btn', { onclick: () => this.panels.close() }, '出发'));
      wrap.append(h('div.td-btns', ...btns));
      return wrap;
    };
    this.panels.showToday(body);
  }

  /** The courier's bag at a bonfire: read the oldest letter. */
  openPost(): void {
    const s = this.state;
    checkPost(s);
    const bag = inbox(s);
    if (bag.length) return this.panels.showLetter(bag[0]);
    const nx = nextLetter(s);
    say([{ who: SYS, text: nx ? '信袋空了。信使明天会再来。' : postOpen(s) ? '能送的信都送完了，到了新的区再来。' : '5 级起，信使每天会送来一封失语者的遗书。' }]);
  }

  /** 火种 at a bonfire: an iron chest, or the next letter now. */
  useEmber(): void {
    const s = this.state;
    const n = s.post?.embers ?? 0;
    const pr = emberProgress(s);
    const how = `手机上每做完一组复习攒 1 颗，每天最多 ${POST.emberPerDay} 颗${pr.left ? `，今天还能攒 ${pr.left} 颗` : '，今天攒满了'}。`;
    if (!n) return say([{ who: SYS, text: `还没有火种。${how}` }]);
    const nx = nextLetter(s);
    say([{ who: '守火人', text: `你带回了 ${n} 颗火种。用一颗？` }, { who: SYS, text: how }], undefined, [
      { label: '换一个铁箱', act: () => { if (spendEmber(s)) { this.gotChest({ kind: 'iron', ilvl: s.level }); this.persist(); this.scene?.nodes?.draw(); } } },
      ...(nx ? [{ label: `让信使提前送一封（「${nx.title}」）`, act: () => { if (spendEmber(s)) { const l = extraLetter(s); this.persist(); this.scene?.nodes?.draw(); if (l) this.panels.showLetter(l.id); } } }] : []),
      { label: '先留着', act: () => undefined },
    ]);
  }

  /** 篝火小结 「明天」 line. */
  tomorrowLine(): string {
    const s = this.state;
    const t = now(s) + 24 * 3600_000;
    // 1.0.67: what the phone can ask tomorrow (语境复习, 复发, 待确认, 回响), the same list the phone builds.
    const dueTomorrow = phoneOpenWords(s, t).length;
    const parts: string[] = [];
    const n = lettersTomorrow(s);
    if (n) parts.push(`信使送 ${n} 封信`);
    if (has(s.level, 'dailies')) parts.push('3 件新的事');
    if (dueTomorrow) parts.push(`手机上 ${dueTomorrow} 个复习`);
    const g = nearGoals(s, 1)[0];
    if (g) parts.push(`差一点：${g.short}`);
    return parts.join(' · ');
  }

  /** Default target: a monster that is charging, else the first one still standing. */
  retarget(): void {
    const alive = this.pack.map((b, i) => ({ b, i })).filter((x) => !x.b.outcome);
    if (!alive.length) return;
    const pickOne = alive.find((x) => x.b.intent.kind === 'charge') ?? alive[0];
    this.setTarget(pickOne.i);
  }

  setTarget(i: number): void {
    const b = this.pack[i];
    if (!b || b.outcome) return;
    this.battle = b;
    this.entity = this.packEntities[i];
  }

  /** The whole fight is over (everyone down, you died, or you fled). */
  fightOver(): boolean {
    if (!this.pack.length) return true;
    return this.pack.every((b) => b.outcome === 'win') || this.pack.some((b) => b.outcome === 'lose' || b.outcome === 'fled');
  }

  /** 跟读 (Lv5+): can the player still earn the read-along bonus in this fight? */
  canShadow(): boolean {
    return has(this.state.level, 'shadowing') && !!this.battle && this.battle.curse !== 'silence' && !this.pack.some((b) => b.shadowed) && !this.battle.tutorial;
  }

  /** 跟读 result. Sounding right pays CONFIG.shadow.xp once per fight; a miss costs nothing. */
  shadowed(target: string, heard: string[]): { ok: boolean; score: number; xp: number } {
    const score = shadowScore(target, heard);
    const ok = score >= CONFIG.shadow.match;
    if (!ok || !this.canShadow()) return { ok, score, xp: 0 };
    for (const b of this.pack.length ? this.pack : [this.battle!]) b.shadowed = true;
    this.milestone('shadow');
    const xp = CONFIG.shadow.xp;
    const lv = addXp(this.state, xp);
    logLine(`跟读：「${target}」读得像，经验 +${xp}`, 'good');
    gearOnShadow(this.state, this.battle!, this.battle!.log);
    for (const l of lv.levels) this.onLevelUp(l);
    return { ok, score, xp };
  }

  askQuestion(move: Move, skillId?: string): Question {
    this.battle!.deaf = !hasGermanVoice();
    const q = makeQuestion(this.state, this.battle!, move, this.rng, skillId, this.pack.length > 1, this.pack);
    this.milestone(`q_${q.type}${q.type === 'cloze' && q.prompt.startsWith('代词') ? '_pron' : ''}`);
    if (move !== 'attack') this.milestone(`mv_${move}`);
    if (move === 'inscribe') delete this.state.flags.teachSkills;
    if (this.dungeon) this.dungeon.asked = Date.now();
    if (move === 'whisper') this.onWhisper();
    return q;
  }

  /** 低语 taken as a hint on the question already shown (2026-11-22); null when not allowed. */
  hint(move: Move, q: Question): Question | null {
    if (!canHint(this.state, this.battle!, move, q) || !useItem(this.state, 'hint')) return null;
    this.milestone('mv_whisper');
    this.persist();
    this.onWhisper();
    return hintOf(this.battle!, q);
  }

  /** 即时战: this fight runs on cast bars (set by the battle screen when it opens). */
  realtime = false;
  /** A pre-fight dialog (开口表达观点) is open. */
  ambushing = false;

  /** 即时战: the target's cast bar ran out — every monster standing acts. `open`: the question it interrupts. */
  tick(open?: Question | null): TurnReport | null {
    const s = this.state;
    const b = this.battle;
    if (!b || b.outcome) return null;
    const r = resolveTurn(s, b, 'item', open?.gram ? { ...TICK_TURN, gram: open.gram } : TICK_TURN, '', this.rng, this.pack, 'tick');
    if (r.killer) this.killer = r.killer;
    if (r.parried) sfx.parry();
    if (r.monsterDamage > 0) {
      sfx.hurt();
      this.scene.shake(0.004);
    }
    this.refresh();
    return r;
  }

  /** 药片 (物品栏): heal, then the monsters act (the turn is spent). Null when there is none or HP is full. */
  /** 药片: heal at once; it does not take the turn (Lucas 2026-11-27「用药不占回合」), the monsters don't act. */
  useTablet(): { heal: number } | null {
    const s = this.state;
    const b = this.battle;
    if (!b || b.outcome || b.tutorial || s.hp >= maxHp(s) || itemCount(s, 'tablet') <= 0) return null;
    useItem(s, 'tablet');
    const before = s.hp;
    s.hp = Math.min(maxHp(s), s.hp + tabletHeal(s));
    const heal = s.hp - before;
    this.milestone('tablet');
    this.refresh();
    this.persist();
    return { heal };
  }

  /** 秘术栏: shout an equipped charm. Before 33 it spends the turn (the monsters act); from 33 it is a bonus action. */
  shoutCharm(id: string, input: string): { res: ShoutResult; report: TurnReport | null } | null {
    const s = this.state;
    const b = this.battle;
    if (!b || b.outcome || b.tutorial || !equippedCharms(s, carriesShout(s)).some((c) => c.id === id)) return null;
    const res = shoutCharm(s, b.fx, id, input, { struct: !!b.structMon, cursed: !!b.curse, pack: this.pack.filter((x) => !x.outcome).length > 1, red: !!b.structMon, challenge: !!b.challenge, elite: !!b.elite, hour: berlinHour() });
    if (res.special === 'curse') delete b.curse;
    b.log.push({ text: res.text, tone: res.ok && !res.backfire ? 'good' : 'bad' });
    let report: TurnReport | null = null;
    if (res.turn) {
      report = resolveTurn(s, b, 'item', ITEM_TURN, '', this.rng, this.pack);
      if (report.killer) this.killer = report.killer;
      if (report.monsterDamage > 0) {
        sfx.hurt();
        this.scene.shake(0.004);
      }
    } else if (res.ok && !res.backfire) sfx.loot();
    this.refresh();
    this.persist();
    return { res, report };
  }

  /** 写整句 (1.0.115): the rules can't tell whether this sentence is right, so the AI reads it once. Null when it can't
   *  (below level 10, not logged in, offline, out of turns, too slow): the player decides then. */
  async readOpen(q: Parameters<typeof aiTask>[0], input: string, open: Reading, w: Word | Word[] | undefined = this.battle?.word): Promise<ReadResult | null> {
    const s = this.state;
    if (!w || !s.owner || s.level < AI_TUTOR.grade) return null;
    const r = await within(READ_MS, aiGrade(input.trim(), w, aiTask(q), s.level, knownWords(s)));
    return !r || 'error' in r ? null : byAi(r, open);
  }

  /** 提示词造句 and 小段落 (97): read by the AI. LanguageTool only decides when the AI can't be reached (it also flags
   *  right sentences; 1.0.95, Lucas 12-10 按推荐). */
  async ultCheck(q: Question, input: string): Promise<ReadResult> {
    const s = this.state, w = this.battle!.word, text = input.trim(), own = q.prompt97!;
    if (!text) return { as: 'wrong', notes: [`它的词是 ${fullForm(w)}`] };
    const hints = own.hints.map((id) => WORD_BY_ID[id]);
    const left = hints.filter((x) => !usesWord(text, x));
    own.all = !left.length;
    const miss = left.length ? [`没用上提示词：${left.map((x) => x.zh).join('、')}`] : [];
    const task = own.link ? `终极技能：用 ${w.de} 写两三句意思连贯的话，用 ${own.link} 连起来` : `终极技能：用 ${[w, ...hints].map((x) => x.de).join('、')} 造一句意思通顺的句子`;
    const [r, lt] = await Promise.all([within(READ_MS * 2, aiGrade(text, w, task, s.level, knownWords(s))), ltCheck(text)]);
    if (r && !('error' in r)) {
      const read = byAi(r, { read: 'ask', notes: [] });
      return { ...read, notes: [...read.notes, ...(read.as === 'wrong' && r.better ? [`可以这样写：${r.better}`] : miss)] };
    }
    if (lt?.length) return { as: 'wrong', notes: lt.slice(0, 3).map((m) => (m.bad ? `「${m.bad}」${m.fix ? `→「${m.fix}」` : ''}：${m.message}` : m.message)) };
    const why = !r || r.error === 'model' ? 'AI 暂时不可用' : aiErrorZh(r.error).replace(/[。，]$/, '');
    return { as: 'right', notes: [...miss, `${why}，这次只按规则${lt ? '和语法检查' : ''}判`] };
  }

  buyConsumable(k: Consumable, sentence?: string) {
    const r = buyConsumable(this.state, k, sentence);
    if (r.ok) sfx.loot();
    this.refresh();
    this.persist();
    return r;
  }

  private onWhisper(): void {
    delete this.state.flags.teachSkills;
    if (this.dungeon?.rule.id === 'keineHilfe' && this.dungeon.kept) {
      this.dungeon.kept = false;
      toast('「Keine Hilfe.」你用了提示：这次的规则加成作废了。');
    }
  }

  useHint(q: Question): string | null {
    return pickHint(this.battle!, q);
  }

  answer(move: Move, q: Question, input: string): TurnReport {
    const s = this.state;
    const b = this.battle!;
    // 归名独占画面 (1.0.108): what this answer brings waits until the player has seen the answer itself.
    holdMoments();
    if (this.dungeon?.rule.id === 'schnell' && this.dungeon.kept && Date.now() - this.dungeon.asked > DUNGEON.seconds * 1000) {
      this.dungeon.kept = false;
      toast('「Schnell!」超过 10 秒了：这次的规则加成作废了。');
    }
    const r = resolveTurn(s, b, move, q, input, this.rng, this.pack, this.realtime ? 'act' : undefined);
    if (r.killer) this.killer = r.killer;
    r.named = r.kills.filter((k) => bringsNameBack(s, k));
    // 言石 刻满: XP + shards, one step stronger, a free re-carve waits at the bonfire.
    for (const sys of b.gemFilled ?? []) {
      const lv = addXp(s, Math.round(xpToNext(s.level) * GEM.fillXp));
      toast(`言石「${gemTitle(sys)}」刻满了：效果升一档，+${GEM.fillShards} 碎片`, 'gold');
      for (const l of lv.levels) this.onLevelUp(l);
    }
    b.gemFilled = undefined;
    if (r.review) {
      const rv = r.review;
      if (rv.placed) {
        logLine(rv.ok ? `✓ ${fullForm(rv.word)}：确认会了，斩杀` : `没答上：${fullForm(rv.word)} 会作为复习怪跟着你。`, rv.ok ? 'good' : 'bad');
        if (rv.reverted) toast(`这一段错得多，剩下 ${rv.reverted} 个测试跳过的词改成复习怪`, 'gold');
      } else
      logLine(rv.ok ? `✓ 复习 · ${fullForm(rv.word)}，${rv.next ? `下次 ${gapZh(rv.next)}` : '不用再复习了'}` : `复习没答上：${fullForm(rv.word)} 会作为复习怪跟着你。`, rv.ok ? 'good' : 'bad');
      if (rv.ok) this.dailyTick(undefined, true);
    }
    // 成就 · 五连弱点: right stances in a row (a wrong one resets; turns without a stance don't count).
    if (r.phase === 'right') {
      s.flags.weakRun = ((s.flags.weakRun as number) ?? 0) + 1;
      if ((s.flags.weakRun as number) >= 5) this.achieve('weak5');
    } else if (r.phase === 'wrong' || r.phase === 'soft') s.flags.weakRun = 0;
    if (b.tutorial === 'packCharge' || this.pack.some((x) => x.tutorial === 'packCharge')) s.flags.firstPackDone = true;
    // Packs settle every kill at once; the fight goes on with the next target.
    if (this.pack.length > 1) {
      for (const k of r.kills) {
        const i = this.pack.indexOf(k);
        if (!this.fightOver() || r.outcome === 'lose') this.settleKill(k, this.packEntities[i]);
      }
      if (!this.fightOver() && b.outcome) this.retarget();
    }
    // 直接叫名 missed: no penalty, so it isn't counted as a wrong answer either.
    // 格位连锁 is a bonus, not a record on the word; a missed 三词合击 (精英 2.0) is not a miss on the 3rd word either.
    const free = (!!q.directName && !r.correct) || !!q.chain || (!!q.combo && !r.correct);
    if (q.directName && !r.correct) delete b.presumedEntry; // a missed 直接叫名 on a 推定会 word stays missed (#92)
    // 改一次: put right at the second try, it still was a miss.
    const knew = r.correct && !q.fixed;
    if (!free) countAnswer(s, b.word, knew, b);
    flushSkill(s, b.word, b);
    // 场景精英 ③ 造句 (rev 459): from level 10 a logged-in player's sentence also goes to the AI teacher. The rule check
    // already decided the hit; when the AI finds a real mistake the rule missed, the word gets a slip (shorter review gap).
    if (q.combo && input.trim() && s.level >= AI_TUTOR.elite && s.owner) {
      // 精英 2.0 三词合击: the AI only adds its note; the rule check already decided the blow.
      const ws = q.combo.map((id) => WORD_BY_ID[id]).filter((x): x is Word => !!x);
      void aiGradeText(input.trim(), ws, `精英三词合击：用 ${ws.map((x) => `${x.de}（${x.zh}）`).join('、')} 里至少两个写一句话`, s.level, knownWords(s)).then((g) => {
        if ('error' in g) return g.error === 'quota' ? toast('今天的 AI 批改次数用完了') : g.error === 'offline' ? toast('现在没联网，这次先按规则判') : g.error === 'model' ? toast('AI 暂时不可用，这次先按规则判') : undefined;
        for (const l of gradeLines(g)) logLine(`${l.who}：${l.text}`, g.ok ? 'good' : 'bad');
      });
    } else if (q.write === 'compose' && input.trim() && s.level >= AI_TUTOR.elite && s.owner) {
      const w = b.word;
      void aiGrade(input.trim(), w, `精英：用 ${w.de}（${w.zh}）写一句短句`, s.level, knownWords(s)).then((g) => {
        if ('error' in g) return g.error === 'quota' ? toast('今天的 AI 批改次数用完了') : g.error === 'offline' ? toast('现在没联网，这次先按规则判') : g.error === 'model' ? toast('AI 暂时不可用，这次先按规则判') : undefined;
        if (!g.ok && r.correct) {
          const p = s.words[w.id];
          if (p) p.flawN = (p.flawN ?? 0) + 1;
          this.persist();
        }
        for (const l of gradeLines(g)) logLine(`${l.who}：${l.text}`, g.ok ? 'good' : 'bad');
      });
    }
    if (r.correct) this.checkDiary();
    const log = todayLog(s);
    if (knew) log.correct += 1;
    else if (!free) log.wrong += 1;
    if (q.gram && move !== 'item') noteGram(s, knew);
    // 篝火小结 (1.0.26): grammar points practised (stances picked by hand count too) and words missed since the last rest.
    if (move !== 'item' && !free) {
      if (q.gram) noteRestGram(s, q.gram.sys, knew);
      if (r.phase && !b.phaseAuto) noteRestGram(s, b.perfekt ? 'stance:perfekt' : `stance:${phaseCase(b)}`, r.phase === 'right');
      // 学习主线 (1.0.31): grammar tasks count right answers of their point.
      if (q.gram) noteMainGram(s, q.gram.sys, knew);
      if (r.phase && !b.phaseAuto) noteMainGram(s, b.perfekt ? 'stance:perfekt' : `stance:${phaseCase(b)}`, r.phase === 'right');
      if (q.type === 'conj') noteMainGram(s, 'conj', knew);
      if (q.write === 'link' || q.whole?.conj) noteMainGram(s, 'link', knew);
      if (!knew && !b.phrase) noteRestMiss(s, q.review ?? b.word.id);
    }
    if (move !== 'item' && !free) noteAnswer(s, q.gram ? 'gram' : q.options?.length ? 'pick' : 'typed', knew, q.ms); // 冒险者 PK pace
    // Feedback.
    if (r.correct) (r.crit ? sfx.crit : sfx.correct)();
    else sfx.wrong();
    if (r.parried) sfx.parry();
    if (r.monsterDamage > 0) {
      sfx.hurt();
      this.scene.shake(0.004);
    }
    if (r.playerDamage > 0 && this.entity) this.scene.flashMonster(this.entity);
    if (r.crit) {
      this.scene.shake(0.008);
      const name = sayName(s, b);
      if (name) this.speak(name);
    }
    // Tutorial bookkeeping.
    // 前 10 级连错 2 次自动给中文提示
    // 试玩 #46: not when the question already gave the whole Chinese sentence (句中默写, 完形填空) or the word's Chinese,
    // nor after a grammar question, which does not ask for the word.
    if (!r.correct && b.wrongStreak >= 2 && s.level <= 10 && !q.gram && !q.clozeZh && !q.focus?.includes(b.word.zh)) r.verdict.notes.push(`提示：${b.word.zh}`);
    // 叠写: the last layer there is room for cashes in by itself.
    if (stackOf(s) >= STACK.max) r.stack = this.cashStack();
    this.refresh();
    if (!momentsPending()) releaseMoments();
    return r;
  }

  /** 叠写: the layers become XP and gold. What to say about it; '' when there are none. */
  cashStack(): string {
    const r = cashStack(this.state);
    if (!r) return '';
    sfx.loot();
    for (const l of r.levelUp.levels) this.onLevelUp(l);
    const said = `叠写收了 ${r.n} 层：经验 +${r.xp}，金币 +${r.gold}`;
    logLine(said, 'gold');
    this.refresh();
    this.persist();
    return said;
  }

  /** … on the map (X, or the button in the 信息栏). */
  cashOnMap(): void {
    if (this.uiBlocking()) return;
    const said = this.cashStack();
    if (said) toast(said, 'gold');
  }

  /** 改一次 (gearfx.ts): this answer is wrong and may be put right once. The question that comes back, or null. */
  fix(q: Question, input: string): Question | null {
    const b = this.battle!;
    if (!mayFix(this.state, b, q, input)) return null;
    sfx.wrong();
    return toFix(b, q, input);
  }

  /** 追写, 影读 (gearask.ts): what this monster still asks when it is down. `line`: the sentence on the paper; `spoken`: 影读 is
   *  said, not written. */
  extras(line: string, spoken: boolean): Extras {
    const b = this.battle;
    if (!b || this.pack.length > 1) return {};
    b.deaf = !hasGermanVoice();
    return extrasOf(this.state, b, this.rng, line, { sound: !b.deaf && this.state.settings.tts, written: !spoken });
  }

  /** … answered (`heard`: said aloud). No turn of the fight: nothing hits, a miss counts for nothing. */
  extra(q: Question, input: string, heard?: string[]): TurnReport {
    const s = this.state, b = this.battle!;
    const r = extraTurn(s, b, q, input, heard);
    if (r.correct) {
      if (q.extra === 'more') {
        countAnswer(s, b.word, true, b);
        flushSkill(s, b.word, b);
        todayLog(s).correct += 1;
        if (q.whole?.conj) noteMainGram(s, 'link', true);
        this.checkDiary();
      } else this.milestone('shadow');
      sfx.correct();
    } else sfx.wrong();
    this.refresh();
    return r;
  }

  /** 斩杀 (0.6.x): a verified monster dies in one click; XP and drops as usual. True when the fight is over. */
  cut(): boolean {
    const b = this.battle;
    if (!b || !b.cutReady || b.outcome) return false;
    // 精英 2.0 三词合击: 斩杀 on the elite's last part takes it down to its last breath; the combo is the last blow.
    if (holdForCombo(b)) {
      b.monster.hp = 1;
      b.eliteCombo = 'due';
      b.cutReady = false; // the word stays retired; the button goes, the combo is the last blow
      b.log.push({ text: '最后一下是三词合击：用这 3 个词里至少 2 个写一句话。', tone: 'info' });
      sfx.crit();
      this.refresh();
      return false;
    }
    b.monster.hp = 0;
    b.outcome = 'win';
    b.lastKillTyped = true;
    // 审查修订: 斩杀 and 直接叫名 pay 3 shards (the kill's own 1 + 2), so learning fast never means weaker gear.
    addGearKill(this.state, shardRegion(this.state, b.word.region ?? 1), 1, 2);
    const heals: LogLine[] = [];
    setHeal(this.state, [b], heals);
    for (const l of heals) logLine(l.text, 'good');
    sfx.crit();
    this.milestone('cut');
    if (this.pack.length > 1 && !this.fightOver()) {
      holdMoments();
      this.settleKill(b, this.packEntities[this.pack.indexOf(b)]);
      this.retarget();
      this.refresh();
      return false;
    }
    this.finishBattle();
    return true;
  }

  flee(): void {
    if (!this.battle) return;
    if (this.battle.tutorial === 'loss') {
      toast('逃不掉。');
      return;
    }
    this.state.combo = 0;
    this.battle.outcome = 'fled';
    this.finishBattle();
  }

  /** 归名独占画面 (1.0.108): the word called back, alone on the dark stage and read aloud once. */
  private nameMoment(kind: '归名' | '斩杀', b: Battle): void {
    const w = b.word;
    logLine(`【${kind}】${fullFormLong(w)} · ${w.zh}`, 'gold');
    addMoment({
      kind: 'name',
      word: fullForm(w),
      gender: genderOf(w),
      sub: w.zh,
      cap: `${kind} · 你叫回来的第 ${progressSummary(this.state, WORDS).guiming} 个名字`,
      calm: !!this.state.settings.lessMotion,
      speak: () => {
        sfx.guiming();
        this.speak(fullForm(w));
      },
      figure: () => this.battleUI.figure(b),
    });
  }

  /** Rewards for one dead monster: XP, gold, 归名, drops, lessons. Packs call it per kill. */
  private settleKill(b: Battle, m: MonsterEntity, inPack = this.pack.length > 1, keepEntity = false) {
    if (b.settled) return;
    b.settled = true;
    const s = this.state;
    {
      const isBread = b.word.id === 'brot' && !s.flags.brotDone;
      const res = applyWin(s, b, this.rng, { heal: !inPack, pack: inPack });
      if (isBread) {
        // 1.0.12 (#41): a 直接叫名 / 斩杀 kill already retired the word; the lent 归名 must not overwrite it.
        const cut = !!b.cutReady || !!s.words[b.word.id]?.retired;
        if (!cut) instantGuiming(s, b.word);
        s.flags.brotDone = true;
        this.scene.removeMonster(m, 'guiming');
        this.nameMoment(cut ? '斩杀' : '归名', b);
        say([
          { who: SYS, text: '牙一颗颗掉下来。它又是一块面包了。' },
          cut
            ? { who: SYS, text: '【斩杀】没看提示就写对了全名：das Brot 不用再练了' }
            : { who: SYS, text: `【归名】这次是借你的。以后一个词要打赢 3 次，最后一次写出全名${s.level < 2 ? '。现在先做选择题，2 级开始自己打字' : ''}` }, // 1.0.12 (#103)
          { who: HILDE, text: cut ? '……一口就叫回来了。东边回声巷，这种东西到处都是。去吧。火我守着。' : '……真叫回来了。东边回声巷，这种东西到处都是。去吧。火我守着。' },
        ], () => {
          const target = regionFor(s.level);
          if (target > (s.region ?? 1)) this.offerPlaceTravel(target);
        });
      } else {
        if (!keepEntity) this.scene.removeMonster(m, res.kill.guiming || b.cutReady ? 'guiming' : 'scatter');
        if (b.cutPend) {
          // 挑战怪开场 (1.0.103): named right at once — dead, and 会写 1/2 (verified tomorrow), not retired yet.
          sfx.guiming();
          toast(`挑战怪 · ${fullForm(b.word)}（${b.word.zh}）一下打死 · 明天再写对就斩杀`, 'gold');
          this.speak(fullForm(b.word));
        } else if (b.cutReady) {
          this.nameMoment('斩杀', b);
          const cut = s.words[b.word.id];
          toast(`斩杀 · ${fullForm(b.word)}（${b.word.zh}）${cut?.sure ? '永久退役' : cut?.midCheck ? '还记得，三周后再抽查最后一次' : cut?.midCheck === 0 ? '已退役，第 7 天和第 30 天各回响抽查一次' : '已退役，30 天后回响抽查一次'}`, 'gold');
        } else if (res.kill.guiming) this.nameMoment('归名', b);
        if (res.card) this.achieve('card1');
        if (b.c1Article) toast(`文章「${noticeById(b.notice!.id)?.title ?? ''}」的题全答对了：经验 ×1.75`, 'gold');
        if (stageOf(s, b.word) >= 2) this.achieve('half1');
        // 剧情片段 (节奏表 20–25 分): from Lv2 the first kill drops the neighbour's note.
        // 试玩 2026-12-09: only in region 1 (a placed player starting in region 13 got the neighbour's note there).
        if (s.level >= 2 && !s.flags.note_neighbour && !b.phrase && (s.region ?? 1) === 1) this.findNote('neighbour');
        logLine(b.phrase ? `击败残句：${b.phrase.a} ${b.phrase.b}（${b.phrase.zh}）` : `击败 ${fullForm(b.word)}（${b.word.zh}）`, 'good');
        if (res.card) {
          const x = SAYINGS.find((y) => y.id === res.card!.id);
          if (x) toast(res.card.first ? `短句卡「${x.a} ${x.b}」收进收集册：${x.when}` : `又打散一个「${x.a} ${x.b}」`, res.card.first ? 'gold' : '');
        }
        const bits = [`+${res.xp} 经验`, `+${res.gold} 金币`];
        if (res.review) bits.push('复习 +50%');
        const paid = [...(res.boons?.names ?? []), ...(res.lines ?? [])]; // the boons and the 词条 that paid
        if (paid.length) bits.push(paid.join('、'));
        if (res.kill.to > res.kill.from && !res.kill.guiming) bits.push(`${b.word.de}：归名 ${res.kill.to}/3`);
        toast(bits.join(' · '));
        afterMoment(() => rewardFly(res.xp, res.gold, !!s.settings.lessMotion)); // UI 2.0 奖励反馈
        if (res.kill.needsTypedFinal && !s.flags.taughtFinal) {
          s.flags.taughtFinal = true;
          say([{ who: SYS, text: '【差一步】选择题叫不回名字。下次遇到它，要写出全名' }]);
        }
        if (res.kill.kind === 'shadow' && !s.flags.taughtShadow) {
          s.flags.taughtShadow = true;
          toast('半透明的是影子：还没到时候，打它不算复习');
        }
        if (res.echoRecovered) {
          const back = res.echoRecovered.boons?.length;
          banner('回响', `取回 ${res.echoRecovered.gold} 金币和 ${res.echoRecovered.xp} 经验${back ? `，${back} 个强化也回来了` : ''}`);
        }
        this.milestone(`z_${m.zone}`);
        if (res.drop) this.milestone('drop');
        if (res.card) this.milestone('card');
        if (res.gearUp) this.milestone(`gear${res.gearUp}`);
        if (res.kill.guiming) this.milestone('guiming');
        if (res.drop) {
          const d = res.drop;
          afterMoment(() => {
            this.scene.lootBeam(m.x, m.y, d.quality, !!s.settings.lessMotion);
            (d.quality === 'orange' || d.quality === 'red' ? sfx.orange : sfx.loot)();
            dropCard(icon(SLOT_TILE[d.slot], 3, false, `slot-icon q-${d.quality}`), d.name, d.quality, QUALITY_ZH[d.quality], !!s.settings.lessMotion);
          });
          toast(`掉落：${d.name}（${QUALITY_ZH[d.quality]}）`, d.quality === 'white' ? '' : 'gold', icon(SLOT_TILE[d.slot], 1, false, `slot-icon q-${d.quality}`));
          // 1.0.12 试玩: the kill that opens gear says it in its level-up line (no second, different 【装备】 tip).
          if (!s.flags.taughtGear && !res.levelUp.levels.includes(UNLOCK.gear)) {
            s.flags.taughtGear = true;
            say([{ who: SYS, text: '【装备】C 打开角色，点「穿上」' }]);
          }
        }
        if (res.bagFull) toast('背包满了，没捡起来（C 整理）');
        for (const k of res.items) toast(`捡到：${CONSUMABLE[k].zh}（现有 ${itemCount(s, k)}）`);
        if (res.boons?.lured) afterMoment(() => this.scene.placeElite()); // 引怪: at once, not with the next refill
        if (res.boons?.item) toast(`捡漏：${CONSUMABLE[res.boons.item].zh}（现有 ${itemCount(s, res.boons.item)}）`);
        if (res.gearUp) {
          afterMoment(() => sfx.loot());
          toast(`碎片攒到第 ${res.gearUp} 档：回篝火「碎片换档」，第一件免费（笔到这一档伤害 +${Math.round(CONFIG.gear.dmg * 100 * res.gearUp)}%）`, 'gold');
        }
        if (res.chest) {
          if (isEliteChest(res.chest.kind)) toast(`掉落：${chestName(res.chest)}`, 'gold', chestCanvas(res.chest.kind, { open: false }, 1));
          this.gotChest(res.chest);
        }
        // 精英 2.0 (1.0.79): the combo bonus.
        if (res.combo) toast(`三词合击：+${res.combo.xp} 经验 · +${res.combo.gold} 金币`, 'gold');
        // 装备从哪里来 (1.0.118): once, for a save that was past 9 级 already (the 9 级 card says it to the others).
        if (!b.elite && has(s.level, 'elite') && !s.flags.gearSourceTold) {
          s.flags.gearSourceTold = true;
          if (!res.levelUp.levels.includes(UNLOCK.elite)) say([{ who: SYS, text: '【装备】普通怪只给经验、金币和碎片，不掉装备。每打倒 10–15 只怪来一只精英 ◈，它掉的宝箱里才可能有装备。还差几只，看状态栏。' }]);
        }
        if (b.word.family === 'krume') this.questFire('krumeKill');
        this.dailyTick(m.zone, false);
        for (const lv of res.levelUp.levels) this.onLevelUp(lv);
        if (res.levelUp.mastery) banner('言灵精通', `+${res.levelUp.mastery} 点，在技能页加`);
        // 1.0.11 试玩: once per cap (30 keeps the old flag), so 80 / 120 / 160 say it too.
        const capKey = levelCapFor(s.flags) <= 30 ? 'taughtCapLevel' : `taughtCap${levelCapFor(s.flags)}`;
        if (res.levelUp.capped && !s.flags[capKey]) {
          s.flags[capKey] = true;
          const adv = capAdvice(s.level, s.flags);
          say([{ who: SYS, text: `【等级上限 ${levelCapFor(s.flags)}】经验先存着（最多存一级）。${adv ? `${adv}，过了才能继续升级。` : ''}归名和装备照样涨` }]);
        }
      }
    }
  }

  finishBattle(): void {
    const s = this.state;
    const pack = this.pack;
    const ents = this.packEntities;
    const target = this.battle!;
    const m = this.entity!;
    // 「新招：试试 Q / W」 shows in the first 3 fights after Lv4, not until you press Q or W (试玩 53 / 65).
    if (s.flags.teachSkills && !target.tutorial) {
      const n = ((s.flags.teachSkillsN as number) || 0) + 1;
      if (n < 3) s.flags.teachSkillsN = n;
      else {
        delete s.flags.teachSkills;
        delete s.flags.teachSkillsN;
      }
    }
    // 归名独占画面 (1.0.108): the fight is settled and saved at once; the stage stays up for the names and levels it
    // brought, and only then the map, the notes, the drops and the dialogs come (over() below).
    holdMoments();
    this.battleUI.freeze();
    this.battle = null;
    this.entity = null;
    this.pack = [];
    this.packEntities = [];
    const won = pack.length > 0 && pack.every((x) => x.outcome === 'win');
    const lost = pack.some((x) => x.outcome === 'lose');
    const b = lost ? (this.killer ?? target) : target;
    if (lost) b.outcome = 'lose';
    else if (won) b.outcome = 'win';
    else b.outcome = 'fled';
    if (!won) for (const x of pack) restorePresumed(s, x);
    const over = () => {
      this.battleUI.close();
      setBattleMusic(false);
      releaseMoments();
      this.scene.endFocus();
      this.scene.restyleAll();
      if (this.dungeon) this.dungeonNext(won);
      else if (this.gramRun) this.gramRunNext(won);
      else if (this.inRift) this.riftNext(won, lost, b);
      if (b.outcome === 'fled' && b.flees && !lost) toast('它抱着大木箱跑了。下次，在它喊「Ich muss los!」之前。');
      if (b.trip) this.lines.end(won, b);
      this.refresh();
      this.persist();
      this.nextChest();
    };
    try {
      this.settleFight(pack, ents, b, m, won);
      this.persist();
    } finally {
      if (momentsPending()) void playMoments().then(over);
      else over();
    }
  }

  /** What a finished fight brings: rewards, or what the loss takes. */
  private settleFight(pack: Battle[], ents: MonsterEntity[], b: Battle, m: MonsterEntity, won: boolean): void {
    const s = this.state;
    const streakWas = runWins(s);
    if (won && !this.dungeon && !this.gramRun && !this.inRift && !b.tutorial && !b.trial) runWin(s); // 连斩 (src/core/run.ts)
    // The next elite comes to the field you last fought in (WorldScene.placeElite).
    if (won && !this.dungeon && !this.gramRun && !this.inRift && !m.scripted) s.flags.eliteZone = m.zone;
    if (won) {
      if (b.tutorial === 'loss') s.flags.pendingLoss = false;
      if (pack.length > 1) {
        pack.forEach((x, i) => { if (!x.settled) this.settleKill(x, ents[i], true); });
        postFightHeal(s);
      } else this.settleKill(b, m);
      // 用德语解决问题: wins count for a 麻烦事 being fought through; a beaten 线索 letter starts its search.
      if (!this.dungeon && !this.gramRun && !this.inRift) {
        if (b.letterMon && b.notice && activateClue(s, b.notice.id)) toast('信里写着一个地方。去地图上找找，到了那一格点「在这儿找」', 'gold');
        this.solveWins(m.node ?? this.scene?.nodes?.here?.id, pack.length);
      }
      if (b.elite && m.elite) {
        noteEliteWin(s, b.elite.scene);
        eliteBeaten(s, this.rng);
        this.milestone('elite');
        if (b.trip) rollOffer(s, this.rng, fxOn(s, 'taunt') ? TAUNT.cards : 3); // 精英三选一: saved at once, shown when the chest is put away
        banner(b.elite.rule ? `精英 · ${ELITE_RULES[b.elite.rule].zh}` : '精英', `${SCENE_BY_ID[b.elite.scene]?.zh ?? ''} · ${b.elite.words.map((id) => fullForm(WORD_BY_ID[id])).join(' · ')}`);
      }
    } else if (b.outcome === 'lose') {
      sfx.death();
      const km = ents[pack.indexOf(b)] ?? m;
      const at = { x: km.x, y: km.y };
      const loss = this.inRift ? ({ newEcho: null, lostEcho: null, stack: 0 } as unknown as ReturnType<typeof applyLoss>) : applyLoss(s, b, at);
      if (this.inRift) s.hp = maxHp(s); // 裂隙: death ends the run (riftNext), nothing is lost on the main line
      if (b.tutorial === 'loss') s.flags.pendingLoss = false;
      pack.forEach((x, i) => { if (!x.settled) this.scene.removeMonster(ents[i], 'flee'); });
      this.scene.teleportToBonfire();
      this.scene.spawnAll();
      const lines: Line[] = [{ who: SYS, text: '火光。焦味。你又回来了。' }];
      if (b.tutorial === 'loss' && has(s.level, 'echo') && !this.inRift) {
        lines.push({ who: SYS, text: '【回响】以后倒下了，金币和经验会留在打倒你的怪身上，打败它就捡回。这次不算，什么都没丢。' });
      } else if (has(s.level, 'echo') && !this.inRift && loss.newEcho) {
        lines.push(
          { who: SYS, text: '记住的名字还在。这个，它们拿不走。' },
          { who: SYS, text: `【回响】${loss.newEcho?.gold ?? 0} 金币和 ${loss.newEcho?.xp ?? 0} 经验留在了「${fullForm(b.word)}」身上，打败它就能捡回；再倒下一次就没了${s.gold ? `。之前存下的 ${s.gold} 金币还在` : ''}` },
        );
        const left = loss.newEcho.boons;
        if (left?.length) lines.push({ who: SYS, text: `${left.length} 个强化（${left.map(boonName).join('、')}）也在它身上，打败它一起拿回。` });
        if (loss.lostEcho) lines.push({ who: SYS, text: `上一份回响（${loss.lostEcho.gold} 金币、${loss.lostEcho.xp} 经验${loss.lostEcho.boons?.length ? `、${loss.lostEcho.boons.length} 个强化` : ''}）散了。` });
        if (streakWas >= RUN.showFrom) lines.push({ who: SYS, text: `这一趟的 ${streakWas} 连斩断了。` });
      }
      if (loss.stack) lines.push({ who: SYS, text: `叠写的 ${loss.stack} 层散了。` });
      // 1.0.28: after the first death the lines come as one page (where the 回响 is, how much).
      if (s.flags.diedOnce && lines.length > 1) say([{ who: SYS, text: lines.map((l) => l.text).join('\n') }]);
      else say(lines);
      if (!this.inRift && b.tutorial !== 'loss') s.flags.diedOnce = true;
    } else {
      pack.forEach((x, i) => { if (!x.settled) this.scene.removeMonster(ents[i], 'flee'); });
      if (!m.isEcho) this.scene.time.delayedCall(10, () => this.scene.refill(m.zone));
    }
  }

  // ---- Chests -----------------------------------------------------------------------------

  /** A chest with a 言灵锁 waits in the save (state.chests) until the fight or the run is over; the others open on the spot. */
  private gotChest(c: HeldChest): void {
    const s = this.state;
    if (CHESTS[c.kind].locked) {
      (s.chests ??= []).push(c);
      this.chestSoon();
      return;
    }
    const r = openChest(s, c, this.rng);
    if (r.gem) toast(`${QUALITY_ZH[r.gem.q]}${gemText(r.gem)}（在篝火镶嵌）`, 'gold');
    if (s.settings.chestAnim !== false) {
      afterMoment(() => playChest({ kind: c.kind, title: chestName(c), result: r, calm: !!s.settings.lessMotion, big: (c.times ?? 1) > 1 }, () => this.refresh(), this.chestSfx));
      return;
    }
    afterMoment(() => sfx.loot());
    banner(chestName(c), lootLine(r));
  }

  readonly chestSfx = { open: () => sfx.loot(), rune: (n: number) => sfx.chestRune(n), rise: (step: number) => sfx.chestRise(step), item: (q: Quality) => (q === 'orange' ? sfx.orange : q === 'white' ? () => {} : sfx.loot)() };

  private chestWait = 0;
  private chestSoon(): void {
    window.clearTimeout(this.chestWait);
    this.chestWait = window.setTimeout(() => this.nextChest(), 300);
  }

  /** The next waiting chest, once nothing else is on the screen (1.0.12 试玩 25: Enter goes to the dialog, not to the lock).
   *  After an elite's own chest come its three cards (精英三选一), then the other chests.
   *  Not during a run (零号站台, 秘境, 裂隙): its end calls this again, as the end of a fight does. */
  nextChest(): void {
    window.clearTimeout(this.chestWait);
    const s = this.state;
    const c = s.chests?.[0];
    const cards = s.chests?.some((x) => x.elite) ? undefined : s.trip?.offer;
    const lesson = c || cards ? null : this.gearLesson();
    if ((!c && !cards && !lesson) || this.battle || this.boss || this.dungeon || this.gramRun || s.rift || this.panels.open === 'chest') return;
    const fighting = !(document.getElementById('battle')?.hidden ?? true); // the stage stays up while a name is called
    if (fighting || this.uiBlocking() || momentsPending() || document.body.classList.contains('chest-playing')) return this.chestSoon();
    if (cards) this.showBoons(cards);
    else if (c) this.panels.showChest({ chest: c, word: lockWord(s, WORDS[0]) });
    else if (lesson) {
      s.flags[lesson.flag] = lesson.told;
      say(lesson.text.map((text) => ({ who: SYS, text })));
      this.persist();
    }
  }

  /** 大词条 (1.0.125): how one works is said once, when it is on you and the map is free, one at a time. A save from before
   *  first hears that its weapons were given one. */
  private gearLesson(): { flag: string; told: boolean; text: string[] } | null {
    const s = this.state;
    if (s.flags.fxNews)
      return {
        flag: 'fxNews',
        told: false,
        text: [
          '【词条】紫色以上的笔、护符、词典、耳机现在各有一条大词条，写对德语就起作用。原来的词缀都还在。',
          '外套不再加生命，改成和眼镜一样减伤：写错的时候少疼一点。按 C 点开一件，看它是什么、怎么用。',
        ],
      };
    for (const it of Object.values(s.equipped)) {
      const id = it?.unidentified ? undefined : it?.fx?.id;
      if (id && !s.flags[`fxTaught_${id}`]) return { flag: `fxTaught_${id}`, told: true, text: FX[id].teach.map((x, i) => (i ? x : `【${FX[id].zh}】${x}`)) };
    }
    return null;
  }

  /** The elite's chest that was opened last: what follows a beaten elite waits until it is put away. */
  private eliteOpened: string | null = null;

  /** 言灵锁: right = every item's quality is rolled twice (keep the better), an elite's chest also gives twice the shards.
   *  Wrong still opens. */
  openLockedChest(c: HeldChest, word: Word, input: string | null): ChestResult & { ok: boolean } {
    const s = this.state;
    const ok = input !== null && gradeTyped(input, word, hasArticleQuestion(word)).ok;
    if (input !== null) recordAnswer(s, word, ok, 'write');
    const r = openChest(s, c, this.rng, ok);
    s.chests = (s.chests ?? []).filter((x) => x !== c);
    this.eliteOpened = c.elite ?? null;
    // With the animation on, the sounds come with each item as it pops out (ui/chestFx).
    if (s.settings.chestAnim === false) for (const it of r.items) (it.quality === 'orange' ? sfx.orange : sfx.loot)();
    this.refresh();
    this.persist();
    return { ok, ...r };
  }

  /** 62+: the piece of gear in an open elite chest given up for one question more on every worn 言石. */
  swapChestGear(r: ChestResult): void {
    if (!swapGear(this.state, r)) return;
    sfx.loot();
    this.refresh();
    this.persist();
  }

  chestClosed(): void {
    const elite = this.eliteOpened;
    this.eliteOpened = null;
    if (elite) this.eliteDone(elite);
    this.teachStone();
    this.nextChest();
  }

  /** The first 重铸石 (1.0.121): what it is for, once, as soon as its chest is put away. */
  private teachStone(): void {
    const s = this.state;
    if (s.flags.stoneTaught || !stones(s)) return;
    s.flags.stoneTaught = true;
    say([
      { who: SYS, text: '【重铸石】能换掉一件武器的一条词条（笔、护符、词典、耳机都算武器）。按 C，点那件武器，再点「重铸」。' },
      { who: SYS, text: '要写对一句德语。写错不扣石头；新的不好，就留着原来的。' },
      ...(s.level >= GEM.from ? [{ who: SYS, text: '它不是言石：言石刻着语法，镶在装备上；重铸石用一次就没了。' }] : []),
    ]);
  }

  /** A field elite is beaten and its chest is put away (once per elite, also when the page was reloaded in between). The
   *  three cards (精英三选一) come next, from nextChest. */
  private eliteDone(_scene: string): void {
    this.scene?.placeElite(); // monsters beaten while it stood there may have earned the next one already
  }

  /** 精英三选一 (1.0.119, src/core/boons.ts): the three cards after an elite. They stay in the save until one is taken, so
   *  closing the page here loses nothing: the next visit asks again. */
  private showBoons(offer: Boon[]): void {
    const s = this.state;
    const done = () => {
      this.refresh();
      this.persist();
      this.nextChest(); // the chests behind it
    };
    sfx.questStep();
    setPrompt(null);
    openBoonPick({ cards: offer.map((boon) => ({ boon, out: pushedOut(s, boon) })), held: heldBoons(s), gold: skipGold(s), calm: !!s.settings.lessMotion }, {
      take: (i) => {
        const r = takeBoon(s, i)!;
        sfx.loot();
        toast(`${r.got.lv > 1 ? '强化升级' : '拿到强化'}：${boonName(r.got)}${r.out ? `，换掉了「${boonName(r.out)}」` : ''}`, 'gold');
        done();
      },
      skip: () => {
        toast(`+${skipBoons(s)} 金币`);
        done();
      },
    });
  }

  // ---- Quests and Konrad -------------------------------------------------------------------

  questFire(ev: QuestEvent): void {
    this.renderMenu();
    for (const a of questEvent(this.state, ev)) {
      const def = QUESTS[a.id];
      if (a.done) {
        sfx.questDone();
        banner('任务完成', def.zh);
      } else {
        sfx.questStep();
        toast(`任务：${def.steps[a.finished].zh} ✓  下一步：${def.steps[a.finished + 1].zh}`, 'gold');
      }
      if (a.id === 'konrad') toast(`Konrad 好感：${FAVOUR[favour(this.state)]}`);
    }
    this.grantOwedSlang();
  }

  /** 俚语秘术 (50 级): side-quest finales hand out their slang; finished before 50, it comes at 50 (补发). */
  private grantOwedSlang(): void {
    const s = this.state;
    for (const id of slangOwed(s, (q) => !!questState(s, q as QuestId)?.done)) {
      grantSlang(s, id);
      const c = CHARM_BY_ID[id];
      toast(`俚语「${c.de}」：${c.zh}。在图鉴里选它，再带上「俚语」技能`, 'gold');
    }
  }

  /** 流浪商人的俚语卷轴 (暂定 price: 0.3 一小时金币). */
  slangPrice(): number {
    return Math.max(50, Math.round(hourGold(this.state) * 0.3));
  }

  buySlang(id: string): boolean {
    const s = this.state;
    const price = this.slangPrice();
    if (s.level < CHARM.slangFrom || s.slang?.[id] || s.gold < price || !SLANG.some((x) => x.id === id && x.source.includes('商人'))) return false;
    s.gold -= price;
    grantSlang(s, id);
    sfx.loot();
    this.refresh();
    this.persist();
    return true;
  }

  private talkKonrad() {
    const s = this.state;
    const K = '面包师傅 Konrad';
    if (!has(s.level, 'quests')) {
      say([{ who: K, text: '「Brot……Brot。」他只剩这一个词。手里攥着张纸条，上面的字在爬。（12 级）' }]);
      return;
    }
    const p = questState(s, 'konrad');
    if (!p) {
      say(
        [
          { who: K, text: 'Brot……Brot！你听得懂？' },
          { who: K, text: '起雾那天，面粉袋长了嘴，自己跑了。跑去菜摊街。没面粉，我什么也烤不出来。' },
          { who: K, text: '还有我女儿。她叫……' },
        ],
        () => {
          startQuest(s, 'konrad');
          this.renderMenu();
          toast('新任务：面包师傅的名字（按 J 查看）', 'gold');
          this.persist();
        },
      );
      return;
    }
    if (p.done && s.flags.apronOwed) {
      this.giveApron();
      return;
    }
    if (p.done && s.flags.linaFreed && !s.flags.konradReunion) {
      s.flags.konradReunion = true;
      say([
        { who: K, text: 'Lina … Lina! Meine Tochter heißt Lina!' },
        { who: K, text: '她回来了？在铁轨镇？……我这就烤一炉最好的面包。Die Bäckerei ist wieder offen!' },
        { who: SYS, text: '面包房重新开张了。' },
      ]);
      this.persist();
      return;
    }
    if (p.done) {
      const last = (s.flags.konradBread as number) ?? 0;
      if (now(s) - last >= 3600_000) {
        s.flags.konradBread = now(s);
        const heal = Math.round(maxHp(s) * 0.5);
        s.hp = Math.min(maxHp(s), s.hp + heal);
        say([{ who: K, text: `「Ein Brot für dich!」还烫手。生命 +${heal}。（每小时一个）` }]);
        this.refresh();
      } else say([{ who: K, text: '「Das Brot ist noch nicht fertig.」还在炉子里。' }]);
      return;
    }
    if (p.step === 0) {
      say([{ who: K, text: `面粉还在菜摊街那些碎屑兽肚子里。（${p.count}/5）` }]);
      return;
    }
    if (p.step === 1) {
      say(
        [
          { who: K, text: '面粉回来了。可店里这些东西……我叫不出来。你教我。带冠词。' },
        ],
        () => {
          const words = KONRAD_WORDS.map((id) => WORD_BY_ID[id]).filter(Boolean);
          this.panels.showQuiz('教 Konrad 说话', 'Konrad 指着店里的东西。用德语说出来（名词带冠词）。', words, () => {
            this.questFire('taughtKonrad');
            say([{ who: K, text: 'das Brot。das Brötchen。der Kuchen。……还差一个名字。让我想想，你待会儿再来找我。' }]);
            this.persist();
          });
        },
      );
      return;
    }
    // Step 2: the story, the apron.
    say(
      [
        { who: K, text: '她每天早上来。买两个 Brötchen。' },
        { who: K, text: 'L……是 L 开头的。' },
        { who: K, text: '雾是从粮仓后面那条路来的。她也往那边去了。你哪天走那条路，替我看一眼。' },
        { who: K, text: '围裙你拿着。饿了就来。' },
      ],
      () => {
        this.questFire('heardKonrad');
        const it = makeItem(this.rng, s.level, 'green', 'coat');
        it.name = 'Konrads Schürze';
        this.giveApron();
        this.refresh();
        this.persist();
      },
    );
  }

  private giveApron() {
    const s = this.state;
    if (s.bag.length >= CONFIG.loot.bagSize) {
      s.flags.apronOwed = true;
      toast('背包满了。Konrad 先替你收着围裙。');
      return;
    }
    const it = makeItem(this.rng, s.level, 'green', 'coat');
    it.name = 'Konrads Schürze';
    s.bag.push(it);
    s.flags.apronOwed = false;
    banner('获得', 'Konrads Schürze（优秀 · 外套）');
  }

  // ---- Shop (Mira) ---------------------------------------------------------------------

  private talkMira() {
    const s = this.state;
    if (!has(s.level, 'shop')) {
      say([{ who: MIRA, text: `货还没到。你也还没长大。（${UNLOCK.shop} 级）` }]);
      return;
    }
    this.questFire('metMira');
    const open = () => {
      openShop(s, this.rng, now(s));
      this.panels.saying = null;
      this.panels.shopMsg = null;
      this.panels.show('shop');
    };
    const unid = unidentifiedItems(s);
    if (unid.length && s.flags.miraMet) {
      say([{ who: MIRA, text: `你身上有 ${unid.length} 件没鉴定的紫装。先看哪件？鉴定不要钱。` }], undefined, [
        ...unid.slice(0, 3).map((it) => ({
          label: `鉴定「${it.name}」`,
          act: () => {
            this.singleTask = { kind: 'identify', itemId: it.id };
            this.boss = startBoss(s, this.rng, 6);
            setPrompt(null);
            this.bossUI.open(this.boss);
          },
        })),
        { label: '先看看货', act: open },
      ]);
      return;
    }
    if (!s.flags.miraMet) {
      s.flags.miraMet = true;
      say(
        [
          { who: MIRA, text: (s.region ?? 1) === 1 ? 'Hallo! 集市回不去，我先在火边摆个摊。笔、外套、护符、词典。要什么？' : 'Hallo! 笔、外套、护符、词典。要什么？' },
          { who: MIRA, text: `看中了就直接点「买」。想便宜点？用德语跟我说：「${buyModel(s.level, SLOT_NOUN.pen.noun)}」。说得简单些也行，听得懂就给你打九折。` },
          { who: MIRA, text: 'der Stift 做宾语要变 den Stift，die 和 das 不变。卖东西也一样，说「Ich möchte den Stift verkaufen.」，我多给一成。' },
        ],
        open,
      );
      return;
    }
    open();
  }

  shopBuy(i: number, sentence: string | null) {
    const r = buyItem(this.state, i, sentence, CONFIG.loot.bagSize);
    if (r.ok) sfx.loot();
    this.refresh();
    this.persist();
    return r;
  }

  /** 分解: a bag item becomes shards of the region you are in. */
  salvageItem(id: string): void {
    const r = salvage(this.state, id);
    toast(r.ok ? `分解了，本区碎片 +${r.shards}` : r.why ?? '分解不了');
    this.refresh();
    this.persist();
    this.panels.render();
  }

  /** 言石 at the bonfire (62): craft behind a 言灵锁, set into a purple / orange item, take out for shards. */
  gemMenu(): void {
    const s = this.state;
    const bal = shardBalance(s, gearRegion(s));
    const lines: Line[] = [];
    if (!s.flags.gemSeen) {
      s.flags.gemSeen = true;
      lines.push({ who: SYS, text: `【言石】每颗刻着一条你学过的语法。花 ${GEM.craftCost} 片碎片合成，镶进紫装或橙装，答对这条语法的题就有加成。` });
    }
    const worn = gemItems(s).filter((it) => it.gem);
    lines.push({ who: SYS, text: `本区碎片 ${bal} 片 · 背包里的言石 ${(s.gems ?? []).length} 颗${worn.length ? ` · 已镶 ${worn.map((it) => `「${it.name}」${gemTitle(it.gem!.sys)}`).join('、')}` : ''}` });
    const gs = gemGrammars(s);
    say(lines, undefined, [
      ...(allGems(s).some((g) => g.recarve) && recarveChoices(s).length ? [{ label: '免费重刻（刻满的言石）', act: () => this.gemRecarvePick() }] : []),
      ...(gs.length ? [{ label: `合成（${GEM.craftCost} 片）`, act: () => this.gemCraftPick() }] : []),
      ...((s.gems ?? []).length && gemItems(s).length ? [{ label: '镶嵌', act: () => this.gemSetPick() }] : []),
      ...(worn.length ? [{ label: `取下（${GEM.moveCost} 片）`, act: () => say([{ who: SYS, text: '从哪件取下？' }], undefined, [...worn.map((it) => ({ label: `「${it.name}」${gemTitle(it.gem!.sys)}`, act: () => { const r = unsetGem(s, it.id); toast(r.ok ? '取下了，放回言石袋' : r.why!); this.refresh(); this.persist(); } })), { label: '算了', act: () => undefined }]) }] : []),
      { label: '回去', act: () => undefined },
    ]);
  }

  private gemRecarvePick(): void {
    const s = this.state;
    const ready = allGems(s).filter((g) => g.recarve);
    say([{ who: SYS, text: '重刻哪颗？' }], undefined, [
      ...ready.slice(0, 6).map((g) => ({
        label: `${QUALITY_ZH[g.q]} ${gemTitle(g.sys)} · ${GEM_KIND_ZH[g.kind]}`,
        act: () => say([{ who: SYS, text: '换成哪条？括号里是掌握程度，在练的先刻。' }], undefined, [
          ...rankGemGrammars(s, recarveChoices(s)).slice(0, 12).map((sys) => ({ label: gemChoiceLabel(s, sys), act: () => { recarve(s, g.id, sys); toast(`重刻成「${gemTitle(sys)}」`, 'gold'); this.refresh(); this.persist(); } })),
          { label: '算了', act: () => undefined },
        ]),
      })),
      { label: '算了', act: () => undefined },
    ]);
  }

  private gemCraftPick(): void {
    const s = this.state;
    // 语法掌握度 (Lucas 2026-12-10 选 11): 在练 grammars first, marked 推荐.
    const gs = rankGemGrammars(s, gemGrammars(s)).slice(0, 12);
    say([{ who: SYS, text: '刻哪条语法？括号里是掌握程度，在练的先刻。' }], undefined, [
      ...gs.map((sys) => ({
        label: gemChoiceLabel(s, sys),
        act: () => {
          const bal = shardBalance(s, gearRegion(s));
          if (bal < GEM.craftCost) return say([{ who: SYS, text: `碎片不够（要 ${GEM.craftCost} 片，本区余额 ${bal}）。` }]);
          this.singleTask = { kind: 'gem', itemId: '', sys };
          this.boss = startBoss(s, this.rng, 6); // 言灵锁: the most overdue word
          setPrompt(null);
          this.bossUI.open(this.boss);
        },
      })),
      { label: '算了', act: () => undefined },
    ]);
  }

  private gemSetPick(): void {
    const s = this.state;
    say([{ who: SYS, text: '镶哪颗？' }], undefined, [
      ...(s.gems ?? []).slice(0, 8).map((g) => ({
        label: `${QUALITY_ZH[g.q]} ${gemTitle(g.sys)} · ${GEM_KIND_ZH[g.kind]}`,
        act: () => say([{ who: SYS, text: `${gemText(g)}。镶进哪件？` }], undefined, [
          ...gemItems(s).slice(0, 8).map((it) => ({ label: `「${it.name}」${it.gem ? `（现在：${gemTitle(it.gem.sys)}）` : ''}`, act: () => { setGem(s, g.id, it.id); toast(`「${it.name}」镶上了言石`, 'gold'); this.refresh(); this.persist(); } })),
          { label: '算了', act: () => undefined },
        ]),
      })),
      { label: '算了', act: () => undefined },
    ]);
  }

  /** 碎片换档 at the bonfire: pick a slot for a piece at the tier unlocked in this region. */
  private shardTrade(): void {
    const s = this.state;
    const region = gearRegion(s); // on a 蚀变 map the shards go to its segment, not to the map's own region
    const i = tradeInfo(s, region);
    const slots: Slot[] = slotsAt(s.level);
    const price = i.free ? '这次免费' : `花 ${i.cost} 片碎片（余额 ${shardBalance(s, region)}）`;
    say([{ who: SYS, text: `【碎片换档】本区第 ${i.tier} 档，${price}。换哪个部位？笔加伤害，外套加生命，护符加穿透。` }], undefined, [
      ...slots.map((sl) => ({
        label: SLOT_ZH[sl],
        act: () => {
          const r = tradeShards(s, region, sl, this.rng);
          if (!r.ok) return say([{ who: SYS, text: r.why! }]);
          banner('碎片换档', r.item!.name);
          logLine(`碎片换档：${r.item!.name}（${QUALITY_ZH[r.item!.quality]} · 第 ${r.item!.tier} 档）${r.cost ? `，花了 ${r.cost} 片` : ''}，放进了背包`, 'good');
          this.refresh();
          this.persist();
        },
      })),
      { label: '下次再换', act: () => undefined },
    ]);
  }

  /** Plain sell (toast), or with the German sentence (the shop panel shows the result). */
  shopSell(id: string, sentence?: string) {
    const r = sellItem(this.state, id, sentence);
    if (r.ok && sentence === undefined) toast(`卖掉了，+${r.gold} 金币`);
    if (r.ok) {
      this.refresh();
      this.persist();
    }
    this.panels.render();
    return r;
  }

  /** 三角度体检 7: sell several bag items at the plain price in one go. */
  shopSellAll(ids: string[]): void {
    let gold = 0;
    let n = 0;
    for (const id of ids) {
      const r = sellItem(this.state, id);
      if (r.ok) { gold += r.gold ?? 0; n += 1; }
    }
    if (n) {
      toast(`卖掉了 ${n} 件，+${gold} 金币`);
      this.refresh();
      this.persist();
    }
    this.panels.render();
  }

  shopRefresh(): void {
    if (!refreshShop(this.state, this.rng)) toast('金币不够');
    this.refresh();
    this.persist();
    this.panels.render();
  }

  // ---- Classes (Greta) ---------------------------------------------------------------------

  private talkGreta() {
    const s = this.state;
    if (s.level < CONFIG.region2Level) {
      say([{ who: GRETA, text: `太嫩。${CONFIG.region2Level} 级再来。` }]);
      return;
    }
    // 语气词孔 (25 级; mal / doch from 45): Greta engraves a particle into a socket (again any time, one 言灵锁 each).
    const sockets = s.level >= CONFIG.engrave.from && s.flags.gretaMet ? socketItems(s) : [];
    if (sockets.length && !this.gretaPlain) {
      const intro: Line[] = s.flags.engraveSeen
        ? [{ who: GRETA, text: '要刻字？挑一件，再挑一个词。' }]
        : [
            { who: GRETA, text: '这几件带孔。孔里能刻一个小词，德国人天天挂在嘴边的那种。' },
            { who: SYS, text: `【语气词孔】auch：齐鸣打到的其他怪伤害 +20%。denn：难题答对伤害 +20%。${s.level >= CONFIG.engrave.particleFrom ? 'mal、doch：终结技整句里用上它，伤害 +20%。' : '45 级起还能刻 mal 和 doch。'}` },
          ];
      s.flags.engraveSeen = true;
      say(intro, undefined, [
        ...sockets.slice(0, 3).flatMap((it) =>
          ((s.level >= CONFIG.engrave.particleFrom ? ['auch', 'denn', 'mal', 'doch'] : ['auch', 'denn']) as Array<'auch' | 'denn' | 'mal' | 'doch'>).map((w) => ({
            label: `「${it.name}」${it.socket ? `（现在：${it.socket}）` : ''}刻 ${w}`,
            act: () => {
              this.singleTask = { kind: 'engrave', itemId: it.id, word: w };
              this.boss = startBoss(s, this.rng, 6); // 言灵锁: the most overdue word
              setPrompt(null);
              this.bossUI.open(this.boss);
            },
          })),
        ),
        {
          label: '别的事',
          act: () => {
            this.gretaPlain = true;
            this.talkGreta();
            this.gretaPlain = false;
          },
        },
      ]);
      return;
    }
    const lines: Line[] = [];
    // 技能池打开 (游戏设计 十, replaces 选职业): at 10 Greta hands over 墨水风暴 and 稳住; later skills come with the level.
    if (!s.flags.gretaMet) {
      s.flags.gretaMet = true;
      lines.push(
        { who: GRETA, text: '营地来的？Hilde 说过你。在这儿光会叫名字，活不久。' },
        { who: GRETA, text: '你技能栏里那两招会用吗？墨水风暴，一口气写出它的几种样子；稳住，先答一道简单的，稳了再说。两招都问眼前那只怪自己的词。' },
        { who: SYS, text: '【技能】墨水风暴、稳住已经在你的技能栏里，战斗里按 R / G。用完要等几回合。按 T 换技能。' },
      );
      this.renderMenu();
    }
    const choices: Array<{ label: string; act: () => void }> = [];
    choices.push({ label: '看技能和天赋（T）', act: () => this.panels.show('talents') });
    if (spent(s) > 0) choices.push({ label: respecCost(s) ? `洗点（${respecCost(s)} 金币）` : '洗点（这次免费）', act: () => this.doRespec() });
    choices.push({ label: '离开', act: () => undefined });
    if (!lines.length) lines.push({ who: GRETA, text: '今天想练什么？' });
    say(lines, undefined, choices);
    this.persist();
  }

  private doRespec() {
    const s = this.state;
    const cost = respecCost(s);
    if (!respec(s)) {
      say([{ who: GRETA, text: `${cost} 金币。你没有。` }]);
      return;
    }
    toast(cost ? `天赋已重置，花了 ${cost} 金币` : '天赋已重置（免费）');
    this.refresh();
    this.persist();
  }

  // ---- World interactions -------------------------------------------------------------------

  setPrompt(it: { kind: string; data?: string } | null): void {
    if (!it || this.uiBlocking()) return setPrompt(null);
    const text: Record<string, string> = {
      bonfire: '<kbd>E</kbd>在篝火旁休息',
      npc: '<kbd>E</kbd>和守火人 Hilde 说话',
      door: REGION_DEF[this.state.region] ? `<kbd>E</kbd>${REGION_DEF[this.state.region]!.doorAct}` : this.state.region === 3 ? '<kbd>E</kbd>走上末班站台' : this.state.region === 2 ? '<kbd>E</kbd>推开秤房的门' : '<kbd>E</kbd>敲门',
      sign: '<kbd>E</kbd>看路牌',
      gate: REGION_DEF[Number(it.data)] ? `<kbd>E</kbd>去${REGION_DEF[Number(it.data)]!.zh}` : it.data === '3' ? '<kbd>E</kbd>过铁路桥去铁轨镇' : it.data === '2' ? '<kbd>E</kbd>过桥回面包集市' : '<kbd>E</kbd>回余烬营地',
    };
    const NPC_TEXT: Record<string, string> = {
      hilde: '<kbd>E</kbd>和守火人 Hilde 说话',
      greta: '<kbd>E</kbd>和导师 Greta 说话',
      mira: '<kbd>E</kbd>和商人 Mira 说话',
      konrad: '<kbd>E</kbd>和面包师傅 Konrad 说话',
      examiner: '<kbd>E</kbd>找考官筛选你会的词',
      brandt: '<kbd>E</kbd>和站长 Herr Brandt 说话',
      lina: '<kbd>E</kbd>和 Lina 说话',
      weber: '<kbd>E</kbd>去秩序会办事处找 Frau Weber',
    };
    setPrompt(it.kind === 'npc' ? NPC_TEXT[it.data ?? 'hilde'] : text[it.kind]);
  }

  interact(it: { kind: string; data?: string }): void {
    if (it.kind === 'bonfire') this.rest();
    else if (it.kind === 'npc') this.talkNpc(it.data ?? 'hilde');
    else if (it.kind === 'adv' && it.data) this.talkAdventurer(it.data);
    else if (it.kind === 'door') this.knockDoor(it.data);
    else if (it.kind === 'letter' && it.data) this.panels.showLetter(it.data);
    else if (it.kind === 'gate') this.travel((Number(it.data) || Math.max(1, this.state.region - 1)) as RegionId);
    else if (it.kind === 'sign') {
      const w = WORD_BY_ID[it.data!];
      const st = stageOf(this.state, w);
      if (st >= 3) {
        say([{ who: '路牌', text: `「${fullForm(w)}」——${meaningLine(w, this.state.settings).main}。字不动了。` }]);
        this.speak(fullForm(w));
      } else say([{ who: '路牌', text: '字母在木板上爬。读不出来。（这个词归名后，字会停下）' }]);
    }
  }

  /** The signs of a scene, all on one page (场景面板「看路牌」, 1.0.108): the ones you can read are read out. */
  readSigns(ids: string[]): void {
    if (ids.length === 1) return this.interact({ kind: 'sign', data: ids[0] });
    const words = ids.map((id) => WORD_BY_ID[id]);
    const known = words.filter((w) => stageOf(this.state, w) >= 3);
    const lines = words.map((w) => (known.includes(w) ? `「${fullForm(w)}」 ${meaningLine(w, this.state.settings).main}` : `${garbled(w.id)} 还读不出来`));
    say([{ who: '路牌', text: `${lines.join('\n')}${known.length < words.length ? '\n（把这个词打到归名，牌子上的字就停下来）' : ''}` }]);
    if (known.length) this.speak(known.map(fullForm).join('. '));
  }

  /** 越区引导: a field above your level asks once; after a yes its monsters keep their full level. */
  mayEnterZone(zone: ZoneId, then?: () => void): boolean {
    const s = this.state;
    const gap = zoneMinLevel(zone) - s.level;
    if (gap <= 0 || s.flags[`zoneOk_${zone}`]) return true;
    // 1.0.12 试玩 #56: 「进去」 carries on with the move that asked (then), instead of leaving you where you stood.
    say([{ who: SYS, text: `这里的怪比你高 ${gap} 级起，护甲厚得多，打得也疼。` }], undefined, [
      { label: '进去', act: () => { s.flags[`zoneOk_${zone}`] = true; this.persist(); then?.(); } },
      { label: '先回去', act: () => undefined },
    ]);
    return false;
  }

  rest(sure = false): void {
    const s = this.state;
    if (!has(s.level, 'bonfireRest')) {
      say([{ who: HILDE, text: '火还弱。先去把名字叫回来。（3 级）' }]);
      return;
    }
    // 精英三选一 (1.0.119): a rest clears the boons, so it asks first. What else the fire is for needs no rest.
    const held = heldBoons(s);
    if (held.length && !sure) {
      say([{ who: SYS, text: `身上有 ${held.length} 个强化：${held.map(boonName).join('、')}。休息会清掉它们。` }], undefined, [
        { label: '休息', act: () => this.rest(true) },
        ...this.campChoices(),
        { label: '先不了', act: () => undefined },
      ]);
      return;
    }
    clearBoons(s);
    const layers = this.cashStack(); // 叠写: a rest cashes in what you hold, before the gold is banked
    this.lines.clear();
    rollDay(s);
    const summary = takeRestSummary(s); // 篝火小结 (1.0.26): the stretch since the last rest
    bankGold(s); // 试玩 12-09 #1: gold carried away from a rest never goes on an echo
    this.milestone('bonfire');
    // 一趟出门 = 一局: a rest banks the trip and ends its 连斩 (the 守火人's 抽查 and the courier's letters don't need a rest).
    const streak = runEnd(s);
    s.hp = maxHp(s);
    s.combo = 0;
    resetClassFx(s);
    const notes = bonfireRefill(s);
    if (notes) toast(`提示纸条补到了 ${itemCount(s, 'hint')} 张`);
    this.scene.spawnAll();
    const due = WORDS.filter((w) => kindOf(s, w) === 'due').length;
    banner('篝火', '生命回满');
    const lines: Line[] = [{ who: SYS, text: due ? `火噼啪响。外面有 ${due} 个名字又长出了牙（名牌上有「!」）。` : '火噼啪响。外面很安静。明天，昨天打散的东西会回来。' }];
    if (streak >= RUN.showFrom) lines.push({ who: SYS, text: `这一趟连斩 ${streak} 场，金币都存下了。` });
    if (layers) lines.push({ who: SYS, text: `${layers}。` });
    // 越区引导: about 70% of this region written → point at the higher fields and the examiner (once per region).
    const region = s.region ?? 1;
    const rw = WORDS.filter((w) => (w.region ?? 1) === region && w.pos !== 'phr');
    const written = rw.filter((w) => (s.words[w.id]?.write ?? 0) > 0).length / Math.max(1, rw.length);
    if (written >= 0.7 && !s.flags[`moveOn${region}`]) {
      s.flags[`moveOn${region}`] = true;
      lines.push({ who: region === 1 ? HILDE : '守火人', text: `这片的名字你写得出七成了（${Math.round(written * 100)}%）。这里的东西认得你了，不会再扑上来。往更深的野外走走，或者去找考官。` });
      lines.push({ who: SYS, text: '【分级考核】去主城找考官：会的词直接跳过，等级只往上调' });
    }
    // 篝火日记 (Lv16+, 2026-11-22): once a day, write a few sentences with words fought today.
    const jw = this.journalOffer();
    // 碎片换装备 (九): a tier reached in this region can be traded for a piece here.
    const gr = gearRegion(s);
    const free = tradesOpen(s, gr);
    const ti = tradeInfo(s, gr);
    // 1.0.28: said once per newly unlocked tier; afterwards the choice button below is the way in.
    const seenTier = (s.flags[`tradeSaid${gr}`] as number) ?? 0;
    if (free && ti.tier > seenTier) {
      lines.push({ who: SYS, text: `【碎片换档】本区开了第 ${ti.tier} 档，换一件免费${free > 1 ? `（还有 ${free} 次）` : ''}。` });
      s.flags[`tradeSaid${gr}`] = ti.tier;
    }
    // 篝火「抽查和复习」(1.0.13): nothing is slipped into fights; the 守火人 asks here, when you choose.
    const camp = this.campBadge();
    this.scene.nodes?.draw(); // the 守火人's 「!」
    if (camp) lines.push({ who: SYS, text: `守火人那里有 ${camp > CAMP.badgeMax ? `${CAMP.badgeMax}+` : camp} 道复习题等你。` });
    // 信使 (1.0.59): the courier's daily visit; the bag and 火种 are offered here.
    const arrived = checkPost(s);
    if (arrived.length) lines.push({ who: SYS, text: `信使来过：带来了 ${arrived.map((l) => `「${l.title}」`).join('')}。` });
    const tradeOpt = this.campChoices();
    const talk = () => {
    if (jw) {
      lines.push({ who: SYS, text: `【篝火日记】今天打过 ${jw.map((w) => wordCue(w, s.settings)).join('、')}。用它们写两三句话？` });
      say(lines, undefined, [{ icon: 'word', label: '写日记', act: () => this.panels.showJournal(jw) }, ...tradeOpt, { label: '今天不写', act: () => undefined }]);
    } else if (tradeOpt.length) say(lines, undefined, [...tradeOpt, { label: '先不了', act: () => undefined }]);
    else say(lines);
    };
    // 留存改版 (1.0.59): with no summary card, the 「明天」 line goes into the bonfire talk.
    const tm = summary ? '' : this.tomorrowLine();
    if (tm) lines.push({ who: SYS, text: `明天：${tm}。` });
    // The summary card first; the bonfire talk (抽查和复习, 日记, 碎片换档) once it is closed.
    if (summary) this.panels.showRest(summary, talk);
    else talk();
    if (s.flags.teachRest) s.flags.teachRest = false;
    this.refresh();
    this.persist();
  }

  /** What the bonfire offers besides the rest itself: letters, 火种, 复习, 碎片换档, 言石, the way to your own region. */
  private campChoices(): Choice[] {
    const s = this.state;
    const region = s.region ?? 1;
    const bag = inbox(s);
    const embers = s.post?.embers ?? 0;
    const camp = this.campBadge();
    const free = tradesOpen(s, region);
    const ti = tradeInfo(s, region);
    return [
      ...(bag.length ? [{ icon: 'mail' as const, label: `读信（${bag.length}）`, act: () => this.panels.showLetter(bag[0]) }] : []),
      ...(embers ? [{ icon: 'ember' as const, label: `火种（${embers}）`, act: () => this.useEmber() }] : []),
      ...(camp ? [{ icon: 'due' as const, label: `复习（${camp > CAMP.badgeMax ? `${CAMP.badgeMax}+` : camp}）`, act: () => this.openCamp() }] : []),
      ...(ti.can ? [{ icon: 'shield' as const, label: free ? '碎片换档（免费）' : `碎片换档（${ti.cost} 片）`, act: () => this.shardTrade() }] : []),
      ...(s.level >= GEM.from ? [{ icon: 'gem' as const, label: '言石', act: () => this.gemMenu() }] : []),
      // 快速通道 不硬锁: from the camp bonfire, straight to the region the test placed you in.
      ...(region === 1 && s.placement && regionFor(s.placement.level) > 1 ? [{ icon: 'map' as const, label: `传送到第 ${regionFor(s.placement.level)} 区（定级）`, act: () => this.travel(regionFor(s.placement!.level) as RegionId) }] : []),
    ];
  }

  private talkHilde() {
    const s = this.state;
    const tips: Line[][] = [
      [{ who: HILDE, text: '光叫「Tee」，它不理你。叫「der Tee」，它才抖。' }],
      [{ who: HILDE, text: '头上带「!」的，今天该叫了。拖久了，会变凶。' }],
      [{ who: HILDE, text: '听它说什么。喊「Moment!」的，在憋大的。那时候打。' }],
      [{ who: HILDE, text: '一天别叫太多新名字。睡一觉，明天再叫一遍，才长得牢。' }],
    ];
    if (s.level >= 8) {
      const share = Math.round(atLeastHalfShare(s, this.regionWords()) * 100);
      tips.push([{ who: HILDE, text: `东边那扇门……这片街区你叫回了 ${share}%。到 ${Math.round(CONFIG.boss.halfNameShare * 100)}%，它会开。` }]);
    }
    if (s.level >= 6) tips.push([{ who: HILDE, text: 'Wo ist der Tisch。Ich suche den Tisch。同一个词，换句话，冠词就变。' }]);
    const i = ((s.flags.hildeIdx as number) ?? 0) % tips.length;
    s.flags.hildeIdx = i + 1;
    say(tips[i]);
  }

  private talkExaminer() {
    const s = this.state;
    const region = s.region ?? 1;
    // 1.0.11 试玩: the A2 / B1 / B2 trial sits in both menus (it was only in the under-Lv2 one, so Lv80/120/160 got stuck).
    const trial = examinerTrial(s.level, s.flags);
    const atCap = capAdvice(s.level, s.flags);
    // 三角度体检 1: an 入学测试 paused mid-way is finished here, in as many sittings as you like.
    if (s.placeRun && !s.placeRun.daily)
      return say([{ who: '考官', text: `「Weiter?」入学测试做到一半（已答 ${s.placeRun.results?.length ?? 0} 题），接着做吗？` }], undefined, [
        { label: '接着做入学测试', act: () => this.openPlacement(false) },
        { label: '先不了', act: () => {} },
      ]);
    if (s.level < SCREEN.fromLevel)
      return say([{ who: '考官', text: `「Noch nicht.」筛选 ${SCREEN.fromLevel} 级再来。不过你要是以前学过德语，可以先考分级考核。` }], undefined, [
        ...(trial ? [{ label: trial.label, act: () => this.stageExam(trial.stage) }] : []),
        ...(canPlaceAgain(s) ? [{ label: s.placeRun?.daily ? '分级考核（接着考）' : '分级考核', act: () => this.openPlacement(true) }] : [{ label: `分级考核（再会 ${placeAgainIn(s)} 个词才能考）`, act: () => {}, disabled: true }]),
        { label: '先不了', act: () => {} },
      ]);
    const intro = !s.flags.screenIntro;
    s.flags.screenIntro = true;
    // 试玩 44: the regions around where you are (1–3 early on, then the current one and the two before it), plus
    // 推定会 only when the placement test left some.
    const hi = Math.max(3, region);
    const scopes: Array<{ label: string; scope: ScreenScope }> = [];
    // 1.0.103 (Lucas 2026-12-16): each region button says how many of its words are left to screen.
    // 1.0.105 (Lucas 2026-12-22): by batch — never asked · wrong or skipped · 待验证 · retired.
    const count = (sc: ScreenScope) => {
      const b = screenBatches(s, sc);
      // 1.0.108 删字: a batch with nothing in it is not named.
      const n = Object.entries({ 没考过: b.fresh.length, 写错: b.redo.length, 待验证: b.verify.length + b.today, 已斩杀: b.cut }).filter((x) => x[1]);
      return n.length ? `（${n.map((x) => x.join(' ')).join(' · ')}）` : '';
    };
    const anyLeft = (sc: ScreenScope) => {
      const b = screenBatches(s, sc);
      return b.fresh.length + b.redo.length + b.verify.length > 0;
    };
    for (let r = hi - 2; r <= hi; r++) scopes.push({ label: `${r === region && region > 3 ? `筛第 ${r} 区（这里）` : `筛第 ${r} 区`}${count(`${r}`)}`, scope: `${r}` });
    if (anyLeft('placed')) scopes.push({ label: `测试跳过的词${count('placed')}`, scope: 'placed' });
    scopes.push({ label: `全部筛一遍${count('all')}`, scope: 'all' });
    say([
      intro
        ? { who: '考官', text: '「Was kannst du schon?」你会的词先写给我，就不用在野外再打一遍。' }
        : { who: '考官', text: '「Weiter?」接着写你会的词。' },
      ...(intro ? [{ who: SYS, text: '【筛选】看中文写德语，名词带冠词。写对就永久斩杀，不会就跳过。' }] : []),
      ...(atCap ? [{ who: SYS, text: `【等级上限 ${levelCapFor(s.flags)}】经验先存着（最多存一级）。${atCap.replace('去主城找考官', '在这里')}，过了就接着升级。` }] : []),
    ], undefined, [
      ...scopes.map((x) => ({ label: x.label, act: () => (this.milestone('screen'), this.panels.showScreen(startScreen(s, x.scope))) })),
      ...(trial ? [{ label: trial.label, act: () => this.stageExam(trial.stage) }] : []),
      ...((s.level >= BREAK.from || BREAK_EARLY) && !s.flags.a1Passed ? [{ label: s.level >= BREAK.from ? 'A1 突破试炼' : 'A1 突破试炼（提前考）', act: () => this.breakExam() }] : []),
      ...((s.level >= BREAK.from || BREAK_EARLY) && s.flags.a1Passed && !s.flags.a1Grammar ? [{ label: '补考语法', act: () => this.grammarRetake() }] : []),
      ...(canPlaceAgain(s) ? [{ label: s.placeRun?.daily ? '分级考核（接着考）' : '分级考核', act: () => this.openPlacement(true) }] : [{ label: `分级考核（再会 ${placeAgainIn(s)} 个词才能考）`, act: () => {}, disabled: true }]),
      { label: '先不了', act: () => {} },
    ]);
  }

  /** A1 突破试炼 (30 级): 听 读 写 语法 8 questions each, 5 right per part. */
  private breakExam() {
    say([
      { who: '考官', text: `「Die Prüfung A1. Hören, Lesen, Schreiben, Grammatik.」听、读、写、语法，各八题。${this.state.level >= BREAK.from ? '只考你见过的词。' : '你还没到 30 级，这次从整个 A1 词表里抽；过了，到 30 级不用再考。'}` },
      { who: SYS, text: trialRules('A1') },
    ], () => this.panels.showExam(startExam(this.state, Math.random)));
  }

  /** 补考语法 (0.6.x): saves that passed the three parts before the grammar part existed keep the title; 0.7 needs it for Lv31. */
  private grammarRetake() {
    say([
      { who: '考官', text: '「Noch ein Teil: Grammatik.」上次的章还算数，不过结业考现在多了一段语法。' },
      { who: SYS, text: `【补考语法】8 题：第四格、第三格、变位、完成时各 2 题，对 ${BREAK.pass} 题算过。升 31 级前要补过` },
    ], () => this.panels.showExam(startGrammarExam(this.state, Math.random)));
  }

  examAnswer(e: Exam, input: string): void {
    const q = e.qs[e.at];
    answerExam(e, input);
    const l = e.last;
    if (l?.ok && q?.part === 'write' && (!q.whole || usesWord(input, q.word))) reviewedByWriting(this.state, q.word);
    // 语法补全 A: the grammar part counts on its 语法书 entry (and the system's own statistics), like practice.
    if (l && q?.part === 'grammar' && q.entry) {
      noteBook(this.state, q.entry, l.ok);
      if (q.sys && GRAM_LV[q.sys] !== undefined) noteGramStat(this.state, q.sys, l.ok);
    }
    const right = q?.whole ? q.answer : q?.part === 'write' ? fullForm(q.word) : q?.full ?? q?.answer;
    if (l && q) logLine(`突破试炼（${PART_ZH[q.part]}）：${l.open ? `判不准，换一题。原句：${right}` : l.ok ? '✓' : `✗ 正确：${right}`}`, l.open ? 'info' : l.ok ? 'good' : 'bad');
  }

  /** Called when the exam panel closes after the last question. */
  examDone(e: Exam): void {
    const s = this.state;
    this.saveTrialTry(e);
    if (!examPassed(e)) return void this.persist();
    if (e.stage && e.stage !== 'A1') return this.stageExamDone(e.stage);
    if (e.grammarOnly) {
      if (s.flags.a1Grammar) return;
      s.flags.a1Grammar = true;
      for (const l of addXp(s, 0).levels) this.onLevelUp(l);
      banner('语法补考通过', 'A1 四段全过');
      say([{ who: '考官', text: '「Gut. Jetzt ist alles komplett.」四段都盖章了。' }]);
      this.persist();
      return;
    }
    if (s.flags.a1Passed && s.flags.a1Grammar) return;
    s.flags.a1Passed = true;
    s.flags.a1Grammar = true;
    s.flags.title = 'A1 突破者';
    // XP kept at the cap (up to one level) now counts.
    const lv = addXp(s, 0);
    banner('A1 突破试炼通过', '称号「A1 突破者」');
    say([
      { who: '考官', text: '「Bestanden.」章盖好了。' },
      { who: SYS, text: s.level >= BREAK.from ? `【A1 突破】等级上限升到 ${levelCapFor(s.flags)}。打败晚点之王，去租屋城的路就开了。` : `【A1 突破】章先盖上了。到 ${BREAK.from} 级时上限直接打开，不用再考。` },
    ], () => {
      for (const l of lv.levels) this.onLevelUp(l);
      this.refresh();
      this.persist();
    });
  }

  /** 语法补全 A: keep this try's grammar result and the entries to go back to (passed or not). */
  private saveTrialTry(e: Exam): void {
    if (!e.gram?.length) return;
    const stage = e.stage ?? 'A1';
    const asked = e.qs.filter((q) => q.part === 'grammar').length;
    saveTrial(this.state, stage, { at: Date.now(), g: [e.right.grammar, asked], fix: trialReport(this.state, stage, e.gram).fix, w: e.write, pass: examPassed(e) });
  }

  // ---- 入学测试 / 分级考核 (2026-11-25) -------------------------------------------------------

  /** New game (daily = false) or the examiner's 分级考核 (again after 30 more words learned). */
  openPlacement(daily: boolean): void {
    this.placeDaily = daily;
    const saved = this.state.placeRun;
    const run = saved && saved.daily === daily ? loadPlaceRun(saved) : null;
    if (saved && !run) delete this.state.placeRun;
    if (run) toast(run.results.length ? `接着上次的测试：已经答了 ${run.results.length} 题` : '接着上次的测试');
    this.panels.showPlacement(daily, run);
  }

  private placeDaily = false;

  /** 1.0.12 (#37): the run so far goes into the save after every step, so a reload does not lose it. */
  private keepPlaceRun(run: PlaceRun): void {
    if (run.outcome) delete this.state.placeRun;
    else this.state.placeRun = savePlaceRun(run, this.placeDaily);
    this.persist();
  }

  canPlaceNow(): boolean {
    return canPlaceAgain(this.state);
  }

  placeBoard(): PickBoard {
    return pickBoard(this.state, this.rng);
  }

  placeFromPicks(board: PickBoard, picked: Set<string>): void {
    const run = startFromPicks(this.state, this.rng, estimatePicks(board, picked));
    this.keepPlaceRun(run);
    this.panels.setPlaceRun(run);
  }

  placeStart(band: number): void {
    const run = startPlacement(this.state, this.rng, band);
    this.keepPlaceRun(run);
    this.panels.setPlaceRun(run);
  }

  placeAnswer(run: PlaceRun, input: string, skip = false): void {
    answerPlacement(this.state, run, input, this.rng, skip);
    const l = run.last;
    if (l && !l.other) logLine(`入学测试：${zhWithPos(l.word)} ${l.res === 'ok' ? `✓ ${fullForm(l.word)}` : l.res === 'half' ? `差一点 · ${fullForm(l.word)}` : `✗ ${fullForm(l.word)}`}`, l.res === 'ok' ? 'good' : 'bad');
    this.keepPlaceRun(run);
  }

  placeStop(run: PlaceRun): void {
    stopPlacement(run, this.state, this.rng);
    this.keepPlaceRun(run);
  }

  /** Apply the result (levels without a lesson each; one summary comes when the panel closes). */
  placeFinish(run: PlaceRun, daily: boolean): void {
    if (!run.outcome) {
      stopPlacement(run);
      const o = applyPlacement(this.state, run, undefined, { daily });
      for (const l of o.gained) this.onLevelUp(l, true);
      if (o.gained.length) this.milestone(`place${o.gained[o.gained.length - 1]}`);
      delete this.state.placeRun;
      this.refresh();
      this.persist();
    }
    this.panels.setPlaceRun(run);
  }

  /** The test panel closed: apply what was answered, sum up the levels, then carry on (the opening for a new game). */
  placeClosed(run: PlaceRun | null, daily: boolean, go = false): void {
    const s = this.state;
    if (run && !run.outcome && run.results.length) {
      stopPlacement(run);
      const o = applyPlacement(s, run, undefined, { daily });
      for (const l of o.gained) this.onLevelUp(l, true);
      if (o.gained.length) this.milestone(`place${o.gained[o.gained.length - 1]}`);
    }
    delete s.placeRun;
    s.flags.placeAsked = true;
    this.refresh();
    this.persist();
    const o = run?.outcome;
    const next = () => {
      // 1.0.12 (#94): 「去第 N 区」 on the result page goes straight there.
      const far = !!o && o.region > (s.region ?? 1);
      if (!s.flags.intro) return this.opening(far ? o!.region : undefined, go);
      if (far && go) return this.travel(o!.region as RegionId);
      if (far) this.offerPlaceTravel(o!.region);
    };
    if (!o?.gained.length) return next();
    banner(`Lv ${o.level}`, '分级入场');
    sfx.levelUp();
    const heads = o.gained.map((l) => ((UNLOCK_TEXT[l] ?? [])[0] ? `${l} 级 ${unlockHead((UNLOCK_TEXT[l] ?? [])[0])}` : '')).filter(Boolean);
    const lines: Line[] = [{ who: SYS, text: `【跳到 ${o.level} 级】这一路的功能都开了，第一次用到时会提示。标「测试跳过」的怪，写对一次就斩杀。营地篝火能传送到第 ${o.region} 区。` }];
    if (o.region > 1 && o.kit) lines.push({ who: SYS, text: `入学礼：一套 ${PLACE_KIT_TIER} 档装备${o.kit?.gold ? `，${o.kit.gold} 金币` : ''}，药片装满。` });
    // 三角度体检 8 (12-10): a jump lands with many talent points (27 at Lv61) — spend them by the recommended order,
    // and give one free respec at Greta so nobody is stuck with it.
    const auto = autoTalents(s);
    if (auto > 0) {
      s.flags.freeRespec = true;
      lines.push({ who: SYS, text: `天赋：自动点了 ${auto} 点。想自己点，找 Greta 免费洗一次。` });
    }
    const tLeft = talentPoints(s) - spent(s);
    if (tLeft > 0) lines.push({ who: SYS, text: `还有 ${tLeft} 个天赋点没点，按 T 加生命和伤害。` });
    // 1.0.57 (试玩 12-04, Lucas 按推荐): one page, not one per 8 levels (a 111 级 jump was 6 pages of names). The newest
    // few, since those are the ones coming up next; the rest are in 怎么玩 (H).
    if (heads.length) lines.push({ who: SYS, text: `开了 ${heads.length} 样功能，最近的几样：${heads.slice(-6).join(' · ')}。` });
    this.persist();
    // 三角度体检 8: one page, not one per paragraph.
    say([{ who: SYS, text: lines.map((l) => l.text).join('\n\n') }], next);
  }

  private offerPlaceTravel(region: number): void {
    const zh = region === 1 ? '余烬营地' : AREAS.find((a) => a.region === region)?.zh ?? `第 ${region} 区`;
    say([{ who: HILDE, text: `你叫得出的名字比我想的多。这片营地留不住你，去${zh}吧。` }], undefined, [
      { label: `去${zh}`, act: () => this.travel(region as RegionId) },
      { label: '先在这里转转', act: () => toast('以后在大地图（M）上随时能过去') },
    ]);
  }

  /** 三角度体检 1 (1.0.88): a new game is asked once it has played a little (from Lv2, after the level card), when
   *  nothing else is on screen. Only games started with this flow (flags.placeLater); older saves are never asked. */
  askPlacementLater(tries = 0): void {
    const s = this.state;
    if (!s.flags.placeLater || s.flags.placeAsked || s.level < 2) return;
    if (this.uiBlocking() || dialogOpen() || this.panels.open) {
      if (tries < 120) window.setTimeout(() => this.askPlacementLater(tries + 1), 1000);
      return;
    }
    this.askPlacement();
  }

  private askPlacement(): void {
    say([{ who: HILDE, text: '你叫名字叫得挺顺。以前学过德语？' }, { who: SYS, text: '学过的话，做一次入学测试：会的词直接跳过，等级只会往上调。随时能停，回头找考官接着测。' }], undefined, [
      { label: '没学过，接着打', act: () => { this.state.flags.placeAsked = true; this.state.flags.noGerman = true; this.persist(); } },
      { label: '学过一些，做入学测试', act: () => this.openPlacement(false) },
    ]);
  }

  /** 三角度体检 1: 「先去打怪，回头接着测」 — the answers so far stay in the save (keepPlaceRun), nothing is applied yet. */
  placePaused(): void {
    this.state.flags.placeAsked = true;
    this.persist();
    this.refresh();
    toast('测试先存着，回营地找考官接着测', 'gold');
  }

  /** 全量筛选: called by the panel after each answer (skip = 「不会，下一个」). */
  /** 篝火「抽查和复习」(1.0.13): how many wait at the 守火人 (0 before typing opens). */
  campBadge(): number {
    return has(this.state.level, 'typing') ? campBadge(this.state) : 0;
  }

  /** 手机复习页 (游戏设计 三): fold the phone's answers into the save. false = not now (a fight is on), try later. */
  foldMobile(events: ReviewEvent[]): boolean {
    if (this.battle || this.boss) return false;
    const r = foldReviews(this.state, events);
    if (!events.length) return true;
    for (const l of r.lines) {
      const w = WORD_BY_ID[l.word];
      if (!w) continue;
      if (l.placed) logLine(l.ok ? `✓ 手机复习 · ${fullForm(w)}：确认会了，斩杀` : `手机复习没答上：${fullForm(w)} 会作为复习怪跟着你。`, l.ok ? 'good' : 'bad');
      else if (l.kind === 'pend' || l.kind === 'recheck') logLine(l.ok ? `✓ 手机上再写对 · ${fullForm(w)}：${l.kind !== 'recheck' ? '斩杀' : this.state.words[w.id]?.sure ? '永久斩杀' : '还记得，三周后再查最后一次'}` : `手机上没写对：${fullForm(w)}${l.kind === 'recheck' ? ' 会作为复习怪跟着你。' : '，回到正常复习。'}`, l.ok ? 'good' : 'bad');
      else if (l.kind === 'relearn') logLine(l.ok ? `✓ 手机重学 · ${fullForm(w)}：回到归名，${l.next ? `下次 ${gapZh(l.next)}` : '明天再复习'}` : `手机重学没写对：${fullForm(w)} 明天手机上再来。`, l.ok ? 'good' : 'bad');
      else logLine(l.ok ? `✓ 手机复习 · ${fullForm(w)}，${l.next ? `下次 ${gapZh(l.next)}` : '不用再复习了'}` : `手机复习没答上：${fullForm(w)} 会作为复习怪跟着你。`, l.ok ? 'good' : 'bad');
      if (l.ok) this.dailyTick(undefined, true);
    }
    if (r.applied) toast(`手机上复习了 ${r.applied} 个词，已并入存档${r.xp ? `（+${r.xp} 经验）` : ''}${r.embers ? `，火种 +${r.embers}` : ''}`, 'gold');
    if (r.previewed) logLine(`手机上预习了 ${r.previewed} 个新词：第一次遇到就直接写。`, 'good');
    if (r.previewed && !r.applied) toast(`手机上预习了 ${r.previewed} 个新词，已记下`, 'gold');
    for (const lv of r.levels) this.onLevelUp(lv);
    this.scene?.nodes?.draw();
    this.refresh();
    this.persist();
    return true;
  }

  /** Start a round of 抽查和复习 at the bonfire (守火人). */
  openCamp(): void {
    const s = this.state;
    const run = startCamp(s, this.rng);
    if (!run) return say([{ who: '守火人', text: '今天没什么要问你的。去外面走走吧。' }]);
    if (!s.flags.campIntro) {
      s.flags.campIntro = true;
      say([{ who: '守火人', text: `坐下，我问你几句。一组最多 ${CAMP.round} 句，句子里挖了个空，填你会的那个词。答对的就算数，答不上的明天在外面再碰见它。最后再问你几句很久没练的语法。` }], () => this.panels.showCamp(run));
      return;
    }
    this.panels.showCamp(run);
  }

  campAnswer(run: CampRun, input: string): void {
    const s = this.state;
    const q = run.q;
    answerCamp(s, run, input, this.rng);
    const l = run.last;
    if (l && q?.gram) {
      // 语法补考 (1.0.122)
      noteGram(s, l.ok);
      logLine(`${l.ok ? '✓ 语法' : '语法没答上'} · ${l.full ?? l.answer}`, l.ok ? 'good' : 'bad');
      if (l.ok) this.dailyTick(undefined, true);
      for (const lv of l.levels) this.onLevelUp(lv);
    } else if (l?.review) {
      const w = l.review.word;
      if (l.review.placed) {
        logLine(l.ok ? `✓ ${fullForm(w)}：${l.slip ? `差一点（${l.slip.what}），也算` : ''}确认会了，斩杀` : `没答上：${fullForm(w)} 会作为复习怪跟着你。`, l.ok ? 'good' : 'bad');
        if (l.review.reverted) toast(`这一段错得多，剩下 ${l.review.reverted} 个测试跳过的词改成复习怪`, 'gold');
        if (l.review.confirmed) toast(`这一段几乎全对，另外 ${l.review.confirmed} 个测试跳过的词一起确认了`, 'gold');
      } else if (l.slip) logLine(`差一点 · ${fullForm(w)}：词对了，${l.slip.what}。不算忘${l.review.next ? `，下次 ${gapZh(l.review.next)}` : ''}`, 'good');
      else logLine(l.ok ? `✓ 复习 · ${fullForm(w)}，${l.review.next ? `下次 ${gapZh(l.review.next)}` : '不用再复习了'}` : `复习没答上：${fullForm(w)} 会作为复习怪跟着你。`, l.ok ? 'good' : 'bad');
      if (l.ok) this.dailyTick(undefined, true);
      for (const lv of l.levels) this.onLevelUp(lv);
    }
    this.scene.nodes?.draw();
    this.refresh();
    this.persist();
  }

  /** What is waiting at the 守火人, for the round's end screen. */
  campLeft(): { due: number; placed: number; gram: number } {
    return campPending(this.state);
  }

  screenAnswer(run: ScreenRun, input: string, skip = false): void {
    answerScreen(this.state, run, input, skip);
    if (run.near?.same) {
      // 同中文 (1.0.126): the word written has its credit already, so keep it even if you leave now.
      this.scene.nodes?.draw();
      logLine(`筛选：${zhWithPos(run.current!)} 你写 ${fullForm(run.near.wrote)} ✓${run.near.same.got === 'cut' ? ' 斩杀' : ''}${run.near.same.scene ? `（经验存在「${run.near.same.scene.zh}」）` : ''}，再写另一个`, 'good');
      this.refresh();
      return this.persist();
    }
    if (run.near) return this.refresh(); // 近义容错 (1.0.103): the same word stays; nothing decided yet
    this.scene.nodes?.draw(); // gold dots for scenes with XP waiting
    const l = run.last;
    if (l && !l.skipped) {
      logLine(
        l.ok
          ? `筛选：${zhWithPos(l.word)} 你写 ${l.input} ✓ 斩杀 · ${fullForm(l.wrote ?? l.word)}${l.scene ? `（经验存在「${l.scene.zh}」）` : ''}`
          : `筛选：${zhWithPos(l.word)} 你写 ${l.input || '（空）'} ✗，正确：${fullForm(l.word)}`,
        l.ok ? 'good' : 'bad',
      );
    }
    this.refresh();
    this.persist();
  }

  private talkNpc(id: string) {
    if (id === 'hilde') return this.talkHilde();
    if (id === 'greta') return this.talkGreta();
    if (id === 'mira') return this.talkMira();
    if (id === 'konrad') return this.talkKonrad();
    if (id === 'examiner') return this.talkExaminer();
    if (id === 'brandt') return this.talkBrandt();
    if (id === 'lina') return this.talkLina();
    if (id === 'weber') return this.talkWeber();
    // Region-2 NPCs: their systems (class, shop, Konrad's quest) open with the region-2 build.
    const lines: Record<string, string> = {
      greta: '导师 Greta：「营地来的？10 级再来。」',
      mira: '商人 Mira：「货还没到。摊子摆好了，你用德语跟我买。」',
      konrad: '面包师傅 Konrad：「Brot……Brot。」他只剩这一个词。',
    };
    say([{ who: id === 'greta' ? 'Greta' : id === 'mira' ? 'Mira' : 'Konrad', text: lines[id] ?? '……' }]);
  }

  /** Walk between regions: the neighbour's door (region 1) and the market's west gate (region 2). */
  travel(to: RegionId, arrive?: { x: number; y: number }): void {
    const s = this.state;
    if (s.region === to) return;
    const from = s.region ?? 1;
    s.region = to;
    if (to === 2 && startQuest(s, 'main2')) this.questFire('enterMarket');
    if (to === 3) this.enterRegion3();
    if (REGION_DEF[to]) this.enterLater(to);
    // Arrive next to the door you came through (大地图: at the area's hub). 0.7/0.8: going up you arrive at the
    // town, going back down at the road on to the region you came from.
    s.pos =
      arrive ??
      (to > from
        ? to === 2
          ? { x: 4 * 16 + 8, y: 24 * 16 + 8 }
          : { x: 13 * 16 + 8, y: 24 * 16 + 8 }
        : to === 1
          ? { x: 67 * 16 + 8, y: 24 * 16 + 12 }
          : { x: 67 * 16 + 8, y: 44 * 16 + 8 });
    this.persist();
    this.scene.scene.restart({ ctrl: this });
  }

  /** First steps into 铁轨镇 (0.6 第 5 块). */
  private enterRegion3() {
    const s = this.state;
    s.flags.seenArea3 = true;
    if (startQuest(s, 'main3')) {
      this.questFire('enterRails');
      say([
        { who: SYS, text: '铁路桥那头是一座小镇。铁轨从镇子正中穿过去，站台上的钟全停在 23:59。' },
        { who: SYS, text: '【第 3 章】去站长室找站长 Herr Brandt（广场北边）。' },
      ]);
    }
  }

  /** 站长 Herr Brandt (0.6 第 5 块): main chapter 3; his first talk is the Perfekt teaching fight. */
  private talkBrandt() {
    const s = this.state;
    const B = '站长 Herr Brandt';
    if (!s.flags.brandtMet) {
      say(
        [
          { who: B, text: 'Guten Tag! Ich bin Herr Brandt, der Stationsvorsteher. Willkommen in Gleisdorf.' },
          { who: B, text: '这里的东西不说现在，只说过去。它们一直在说自己「做过了」什么。' },
          { who: B, text: 'Und Sie? Was haben Sie gestern gemacht?' },
          { who: SYS, text: '【现在完成时】haben / sein 的变位 + 句末的分词：Ich habe Brot gekauft. Ich bin nach Hause gefahren.' },
          { who: SYS, text: '移动和变化（fahren、kommen、gehen、aufstehen）多用 sein，其余大多用 haben。' },
          { who: SYS, text: '【haben / sein】动词怪说完成时，先选它用的是 haben 还是 sein。23 级前选错不罚。' },
          { who: B, text: '外面那个就是。它说它「坐车走了」。听听它用的是哪个。' },
        ],
        () => {
          s.flags.brandtMet = true;
          this.questFire('metBrandt');
          this.persist();
          const p = this.scene.player;
          const m = this.scene.addMonster(WORD_BY_ID['fahren'], 'new', 'gleisdorf', p.x + 20, p.y, { scripted: 'trial' });
          this.encounter(m);
        },
      );
      return;
    }
    const lines: Line[] = [];
    if (!has(s.level, 'boss3')) lines.push({ who: B, text: '末班站台那个东西，28 级以前别去。它会问你几点、怎么走、为什么来晚了。' });
    else if (!s.flags.boss3Kills) lines.push({ who: B, text: '末班站台在大厅最里面。看时刻牌，看地图，说完成时。Viel Glück!' });
    else lines.push({ who: B, text: 'Die Uhren gehen wieder. 钟又走了。谢谢你。' });
    // 1.0.12 试玩 63: Lina waits for Konrad's quest; without it, Brandt points back to the bakery.
    if (!questState(s, 'konrad')?.done && !s.flags.linaFreed && s.level >= CONFIG.lina.fromLevel)
      lines.push({ who: B, text: '听说大厅里有人在查票，可谁也没看清她的样子，只知道她系着一条面包房的围裙。面包集市的 Konrad 也许认得她，你先去帮帮他。' });
    else if (questState(s, 'konrad')?.done && !s.flags.linaFreed)
      lines.push({ who: B, text: s.level >= CONFIG.lina.fromLevel ? '大厅里有个检票员，穿着面包房的围裙。她总在问别人要票，却说不出自己的名字。' : '最近大厅里有人在查票。等你再强一点（25 级）去看看。' });
    if (!s.flags.zeroSeen) lines.push({ who: B, text: '时刻表墙上原来有个零号站台。等你认得 Fahrkarte 这个词，也许就能看见。' });
    say(lines);
  }

  /** 幽灵检票员 Lina: entering a timetable-hall scene may bring her (Lv25+, after Konrad's quest). */
  private gretaPlain = false;
  /** The one-question task the which-6 conversation is for (Mira's 鉴定 or Greta's 刻字). */
  singleTask: { kind: 'identify' | 'engrave' | 'gem'; itemId: string; word?: 'auch' | 'denn' | 'mal' | 'doch'; sys?: GramSys } | null = null;

  private finishIdentify(f: BossFight) {
    const s = this.state;
    const task = this.singleTask;
    this.singleTask = null;
    if (task?.kind === 'gem') {
      const r = craftGem(s, task.sys!, f.misses.length === 0, this.rng);
      if (r.ok) toast(`合成了${QUALITY_ZH[r.gem!.q]}${gemText(r.gem!)}${f.misses.length ? '' : '（言灵锁答对，掷了两次）'}`, 'gold');
      else toast(r.why!);
      this.persist();
      this.refresh();
      return;
    }
    if (task?.kind === 'engrave') {
      const it = socketItems(s).find((x) => x.id === task.itemId);
      if (!it) return;
      // 言灵锁: the engraving happens either way; the question is the overdue word's review.
      it.socket = task.word!;
      toast(`「${it.name}」刻上了 ${task.word}${f.misses.length ? '' : '（言灵锁答对）'}`, 'gold');
      this.persist();
      this.refresh();
      return;
    }
    const it = unidentifiedItems(s).find((x) => x.id === task?.itemId);
    if (!it) return;
    identify(it, f.misses.length === 0, this.rng);
    this.persist();
    this.refresh();
    toast(`${it.name} 鉴定好了${f.misses.length ? '' : '：每条小词条都挑了更好的那个'}`, 'gold');
    this.nextChest();
  }

  /** 审查修订: the one 「AI 对话」 entry at a camp; each mode inside keeps its own rules. */
  openAiHub(): void {
    const s = this.state;
    if (!s.owner) return say([{ who: SYS, text: 'AI 对话要先登录。' }]);
    const modes = [
      ...(s.level >= AI_TUTOR.grade ? [{ icon: 'word' as const, label: '批改造句：用一个词写一句', act: () => this.openAiSentence() }] : []),
      ...(s.level >= AI_TUTOR.essay ? [{ icon: 'note' as const, label: this.essaying?.text.trim() || s.essay?.now?.text.trim() ? '小作文：接着写上次那篇' : '小作文：便条、邮件、论坛，自己改一遍', act: () => this.openEssay() }] : []),
      ...(s.level >= PERSUADE.from ? [{ icon: 'talk' as const, label: '说服：用德语说服一个人', act: () => this.openPersuade() }] : []),
    ];
    say([{ who: SYS, text: '选一种。想和人聊天，就去找地图上挂「AI」牌子的冒险者。' }], undefined, [...modes, { label: '先不了', act: () => undefined }]);
  }

  // ---- 游荡的冒险者 (AI 玩家, Lucas 2026-11-25): talk (the duel engine) or PK; below 10 only a greeting ---------
  talkAdventurer(id: string): void {
    const s = this.state;
    const a = adventurerById(id);
    if (!a) return;
    const who = `${a.name}（AI）`;
    if (s.level < ADV.from) {
      const [de, zh] = GREET[Math.floor(this.rng() * GREET.length)];
      return say([{ who, text: `${de.replace('{n}', a.name)}\n（${zh.replace('{n}', a.name)}）` }, { who: SYS, text: `挂「AI」牌子的是 AI 扮演的冒险者，${ADV.from} 级起能聊天和 PK。` }]);
    }
    const lines: Line[] = [];
    if (!s.flags.advSeen) {
      s.flags.advSeen = true;
      lines.push({ who: SYS, text: `【冒险者】AI 扮演的，不是真人。聊天：用德语聊这个区的事，每天前 ${CONFIG.aiPaidPerDay} 场给金币。PK：抢答学过的词，先拿 ${ADV.pkWin} 分赢。` });
    }
    lines.push({ who, text: `${a.origin}。（${a.manner}）` });
    say(lines, undefined, [
      { icon: 'chat', label: '聊天（德语）', act: () => this.chatAdventurer(a) },
      { icon: 'mask', label: '剧本模式（演一场戏）', act: () => this.openScripts(a) },
      { icon: 'sword', label: `PK（今天还有 ${pkPaidLeft(s)} 场有奖励）`, act: () => this.pkAdventurer(a) },
      { label: '走开', act: () => undefined },
    ]);
  }

  private chatAdventurer(a: Adventurer): void {
    const s = this.state;
    if (!s.owner) return say([{ who: SYS, text: '和冒险者聊天要先登录。PK 不用。' }]);
    const sc = adventurerScene(a);
    const pick = regionGrammarPick(a.region, s.level, this.rng);
    const grammar = pick.names;
    // AI 对话 小目标 (Lucas 2026-12-10 选 15): prefer the grammar this adventurer brings into the talk.
    const prefer = [...pick.sys.map((x) => entryForSys(x)), ...pick.entries].filter((x): x is string => !!x);
    const originZh = ORIGINS.find(([v]) => v === s.origin)?.[1] ?? s.origin;
    const d: DuelScene = { id: `adv-${a.id}`, title: `和 ${a.name} 聊天`, npc: `${a.name}（AI）`, scene: adventurerPrompt(a, sc, originZh, grammar) };
    if (grammar.length) toast(`这场会用到：${grammar.join('、')}`);
    this.startDuel(d, {
      grammar,
      prefer,
      onIdle: () => say([{ who: `${a.name}（AI）`, text: '……（在发呆）' }, { who: SYS, text: 'AI 暂时不可用，冒险者在发呆。可以和它 PK。' }], undefined, [{ icon: 'sword', label: 'PK', act: () => this.pkAdventurer(a) }, { label: '走开', act: () => undefined }]),
    });
  }

  /** 剧本模式 (十五 151; opens from an adventurer): the player plays a role from a script, the AI the other part. */
  private openScripts(a: Adventurer): void {
    const s = this.state;
    if (!s.owner) return say([{ who: SYS, text: '剧本模式要先登录。' }]);
    const lines: Line[] = [];
    if (!s.flags.scriptSeen) {
      s.flags.scriptSeen = true;
      lines.push({ who: SYS, text: '【剧本模式】你演一个角色，照提示每轮写一句德语，AI 演另一方接话。' });
    }
    lines.push({ who: `${a.name}（AI）`, text: '我来演对手。挑一个剧本：' });
    say(lines, undefined, [...scriptsFor(s.level).map((sc) => ({ label: `${sc.title}（你演${sc.role}）`, act: () => this.startScript(a, sc) })), { label: '先不', act: () => undefined }]);
  }

  private startScript(a: Adventurer, sc: Script): void {
    const d: DuelScene = { id: `script-${sc.id}`, title: `剧本「${sc.title}」`, npc: sc.npc, scene: scriptPrompt(sc) };
    say([{ who: SYS, text: `${sc.title}\n${sc.setting}\n你演：${sc.role}。对手：${sc.npc}（${a.name} 来演）。` }], () =>
      this.startDuel(d, {
        cues: sc.beats,
        onIdle: () => say([{ who: `${a.name}（AI）`, text: '……（忘词了）' }, { who: SYS, text: 'AI 暂时不可用，先演不了。可以和它 PK。' }], undefined, [{ icon: 'sword', label: 'PK', act: () => this.pkAdventurer(a) }, { label: '走开', act: () => undefined }]),
      }),
    );
  }

  private pkAdventurer(a: Adventurer): void {
    const s = this.state;
    const region = a.erode ? (s.region ?? 1) : a.region;
    const ok = runPk(
      s,
      a,
      region,
      this.rng,
      (q, right) => {
        recordAnswer(s, q.word, right, q.kind === 'typed' ? 'write' : 'read');
        (right ? sfx.correct : sfx.wrong)();
        if (q.gram) noteGram(s, right);
        // 语法掌握度 (Lucas 2026-12-10 选 11): a PK grammar question counts on its 语法书 entry too.
        if (q.gram) {
          noteBook(s, q.gram.entry ?? entryForSys(q.gram.sys), right);
          if (GRAM_LV[q.gram.sys] !== undefined) noteGramStat(s, q.gram.sys, right);
        }
        const log = todayLog(s);
        if (right) log.correct += 1;
        else log.wrong += 1;
      },
      (r) => {
        if (r.rival < 0) return this.persist();
        this.dailySpecialTick('pk');
        const paid = notePkPaid(s);
        if (paid) {
          const n = r.won ? ADV.pkShardsWin : ADV.pkShardsLose;
          addGearKill(s, region, 1, n);
          const gold = r.won ? Math.round(ADV.pkGoldKills * CONFIG.gold.perKill(s.level)) : 0;
          s.gold += gold;
          toast(`${r.won ? 'PK 赢了' : 'PK 输了'}（${r.me}:${r.rival}）：碎片 +${n}${gold ? `、金币 +${gold}` : ''}`, 'gold');
        } else toast(`PK ${r.won ? '赢了' : '输了'}（${r.me}:${r.rival}）：今天的奖励已领完`);
        this.refresh();
        this.persist();
      },
    );
    if (!ok) say([{ who: `${a.name}（AI）`, text: 'Hmm … du kennst hier noch zu wenig Wörter.' }, { who: SYS, text: 'PK 只出你打赢过两次的词，至少要 4 个。先去打几只怪。' }]);
  }

  // ---- 决斗场 · AI 对话 (10): the chat with a wandering adventurer (chatAdventurer) and the scripts run on it ----
  private startDuel(d: DuelScene, opt: { grammar?: string[]; prefer?: string[]; onIdle?: () => void; cues?: string[] } = {}): void {
    const s = this.state;
    const [a, b] = DUEL.words;
    const targets = drawPractice(s, a + Math.floor(this.rng() * (b - a + 1)), this.rng);
    const run: DuelRun = { d, page: this.talkPage(d.title, d.npc), turns: opt.cues?.length ?? duelTurns(s.level, this.rng), targets, used: new Set<string>(), leaked: new Set<string>(), known: knownWords(s), gramShown: new Set<string>(), ...opt };
    // AI 对话 小目标 (Lucas 2026-12-10 选 15): one grammar point to use N times, checked here on each line you send.
    run.goal = duelGoal(s, opt.prefer ?? [], this.rng);
    run.goalN = 0;
    run.page.todo = [
      targets.length ? `这场要用上：${targets.map((w) => wordCue(w, s.settings)).join('、')}。最多 ${run.turns} 轮。` : '',
      run.goal ? `小目标：用 ${run.goal.need} 次「${run.goal.tab}」（只是建议）。` : '',
    ].filter(Boolean);
    this.duelStep(run, [], '');
  }

  /** The page of a talk; `who` without the 「（AI）」 and the job behind the name. */
  private talkPage(title: string, npc: string): TalkPage {
    return { title, who: npc.replace(/[（(].*$/, ''), rows: [], now: null, todo: [], onAnswer: () => undefined, onLeave: () => undefined };
  }

  /** AI 对话 小目标: how far the goal is, for the round prompt and the end lines ('' without a goal). */
  private goalNote(run: DuelRun): string {
    if (!run.goal) return '';
    const n = run.goalN ?? 0;
    return n >= run.goal.need ? `小目标「${run.goal.tab}」：用了 ${n} 次 ✓` : `小目标「${run.goal.tab}」：${n}/${run.goal.need}`;
  }

  private duelStep(run: DuelRun, history: Said, reply: string, spoken = false): void {
    const s = this.state;
    const d = run.d;
    const page = run.page;
    const left = run.targets.filter((w) => !run.used.has(w.id));
    const round = history.filter((x) => x.who === 'me').length + (reply ? 1 : 0);
    const leave = () => this.leaveDuel(run);
    page.failed = false;
    this.showTalk(page, leave);
    void duelTurn(d.scene, history, reply, s.level, left, run.known, run.grammar, round, run.turns).then((r) => {
      if (page.left) return;
      if ('error' in r) {
        page.failed = true;
        this.panels.hideTalk();
        // 审核 1.0.10: mid-talk, a model or network error keeps the talk and the typed line; the player can retry.
        if ((r.error === 'net' || r.error === 'model') && history.length) {
          return say([{ who: SYS, text: `${r.error === 'model' ? 'AI 暂时不可用。' : '连不上 AI。'}刚才那句还在，可以重试。` }], undefined, [
            { label: '重试', act: () => this.duelStep(run, history, reply, spoken) },
            { label: '结束', act: leave },
          ]);
        }
        // 冒险者: when the AI is out it stands 「在发呆」 and only PK is left.
        if (r.error === 'model' && run.onIdle) return run.onIdle();
        return say([{ who: SYS, text: r.error === 'offline' ? OFFLINE_AI : r.error === 'quota' ? '今天的 AI 对话次数用完了，明天再来。' : r.error === 'login' ? '登录过期了，重新登录后再来。' : r.error === 'model' ? 'AI 暂时不可用，稍后再来。' : '连不上 AI，稍后再试。' }]);
      }
      // What there is to say about your line stands under it, about theirs under theirs.
      const mine: string[] = [];
      const theirs: string[] = [];
      r.note = freshNote(run, r.note, reply); // 审核 1.0.10: a correction shows once, in the round it is about
      if (r.note) mine.push(`纠错：${r.note}`);
      // 防泄露 ②: a target the reply could not keep quiet about. 1.0.95 (Lucas 12-10 按推荐): it stays in the talk
      // (the player did nothing wrong); using it still counts as used, but not as a review, since it was shown.
      for (const id of r.dropped ?? []) {
        const w = run.targets.find((x) => x.id === id);
        if (w && !run.used.has(id) && !run.leaked.has(id)) {
          run.leaked.add(id);
          theirs.push(`「${meaningShort(w, s.settings)}」被对方先说出来了。你用上它还是算用上，只是不算复习。`);
        }
      }
      // 1.0.95: a target the game finds in the line but the AI did not count was judged used wrong (the AI function
      // gets the found forms, so it never misses one): it still counts as used for this talk, with no review, and
      // the player is told so instead of 「没用上」.
      if (reply) {
        const wrong = new Set(r.wrong ?? []);
        for (const w of left) {
          if (run.used.has(w.id) || r.used?.includes(w.id) || r.dropped?.includes(w.id) || !run.targets.includes(w)) continue;
          if (!wrong.has(w.id) && !usesWord(reply, w)) continue;
          run.used.add(w.id);
          mine.push(`△ 用上了 ${w.art ? `${w.art} ` : ''}${w.de}，但用得不太对（看纠错），不算复习。`);
        }
      }
      // Each target word used right counts as a context review (写对就算复习). Said aloud: a review, never 会写.
      for (const id of r.used ?? []) {
        const w = run.targets.find((x) => x.id === id);
        if (!w || run.used.has(id)) continue;
        run.used.add(id);
        // 审核 1.0.10: say 「算复习一次」 only when reviewedByWriting really records one (same test as in srs.ts).
        // 1.0.95: a word the NPC said first is no review.
        const counted = !run.leaked.has(w.id) && !(spoken && s.words[w.id]?.placed) && reviewedByWriting(s, w);
        mine.push(`✓ 用上了 ${w.art ? `${w.art} ` : ''}${w.de}${counted ? `（算复习一次${spoken ? '；说出来的不算会写' : ''}）` : ''}`);
      }
      for (const g of r.gramOk ?? []) {
        if (run.gramShown.has(g)) continue; // praised once per talk
        run.gramShown.add(g);
        mine.push(`✓ 这句用对了「${g}」`);
      }
      // AI 对话 小目标: checked on the line you sent, by rule (no extra AI call); one note per use until it is reached.
      if (reply && run.goal) {
        const before = run.goalN ?? 0;
        run.goalN = before + goalHits(reply, run.goal.id);
        if (run.goalN > before && before < run.goal.need)
          mine.push(run.goalN >= run.goal.need ? `✓ 小目标达成：「${run.goal.tab}」用了 ${run.goalN} 次` : `✓ 小目标：这句用上了「${run.goal.tab}」（${run.goalN}/${run.goal.need}）`);
      }
      if (r.used?.length) this.persist();
      const h2: Said = [...history, ...(reply ? [{ who: 'me' as const, de: reply }] : []), { who: 'npc' as const, de: r.de }];
      const turns = h2.filter((x) => x.who === 'me').length;
      noteMine(page, mine);
      page.now = { de: r.de, zh: r.zh, notes: theirs };
      page.todo = [];
      // 审核 1.0.10: never done before the player has said anything; an adventurer chat or 剧本 that reaches its
      // last round counts as done (its goal is to talk the rounds through) once at least half its words were used,
      // so a talk of 「ja」「ok」 does not pay.
      // 1.0.95 (Lucas 12-10 按推荐): the reward follows the share of words used, not a cut at one half. A talk
      // that used none of its words pays nothing and keeps the day's paid slot; the day's XP still needs half.
      const freeChat = d.id.startsWith('adv-') || d.id.startsWith('script-');
      const share = duelShare(run.used.size, run.targets.length);
      const halfUsed = share >= 0.5;
      const done = turns > 0 && (r.done || (freeChat && turns >= run.turns));
      if (done || turns >= run.turns) {
        if (done && share > 0) {
          const today = dayKey(now(s));
          // 审查修订 C8: AI sessions pay XP and gold for the first 5 a day; after that only the reviews count.
          if (s.flags.aiPayDay !== today) (s.flags.aiPayDay = today), (s.flags.aiPayN = 0);
          s.flags.aiPayN = ((s.flags.aiPayN as number) ?? 0) + 1;
          const paid = (s.flags.aiPayN as number) <= CONFIG.aiPaidPerDay;
          const gold = paid ? Math.max(1, Math.round(DUEL.goldPerLevel * s.level * share)) : 0;
          s.gold += gold;
          logLine(paid ? `「${d.title}」：金币 +${gold}${share < 1 ? `（用上 ${run.used.size}/${run.targets.length} 个词，按比例）` : ''}` : `「${d.title}」：今天的奖励已领完，这场只算复习`, paid ? 'good' : 'info');
          if (paid && halfUsed && s.flags.duelDay !== today) {
            s.flags.duelDay = today;
            this.diaryXp(Math.max(1, Math.round(xpToNext(s.level) * DUEL.xpShare)), `「${d.title}」办成了`);
          }
          this.persist();
          this.refresh();
        }
        page.over = { lines: [done ? `${freeChat ? (d.id.startsWith('script-') ? '演完了。' : '聊完了。') : `「${d.title}」办成了。`}${share === 0 ? '要用的词一个都没用上，这场没有奖励。' : ''}` : '时间到了，这次先到这里。', ...this.duelSum(run)] };
        return this.showTalk(page, leave);
      }
      const need = left.filter((w) => !run.used.has(w.id)).map((w) => wordCue(w, s.settings)); // 审查修订: targets in Chinese (德语释义 1.0.12: or the definition + first letter)
      page.todo = [
        run.cues?.[turns] ? `这一句：${run.cues[turns]}` : '',
        `${need.length ? `还要用上：${need.join('、')} · ` : ''}第 ${turns + 1}/${run.turns} 轮`,
        run.goal && (run.goalN ?? 0) < run.goal.need ? this.goalNote(run) : '',
      ].filter(Boolean);
      this.showTalk(page, leave, (text, sp) => this.duelStep(run, h2, text, sp));
    });
  }

  /** The words and the goal of a finished talk, one line each. */
  private duelSum(run: DuelRun): string[] {
    const miss = run.targets.filter((w) => !run.used.has(w.id));
    const goal = this.goalNote(run);
    return [run.targets.length ? `用上了 ${run.used.size}/${run.targets.length} 个词${miss.length ? `；没用上：${miss.map((w) => w.de).join('、')}` : ''}。` : '', goal ? `${goal}。` : ''].filter(Boolean);
  }

  /** Show the page of a talk; `answer` once their line is there. Esc asks before it ends the talk, and what comes in
   *  while it asks only waits. */
  private showTalk(page: TalkPage, leave: () => void, answer?: (text: string, spoken: boolean) => void): void {
    page.onAnswer = (text, spoken) => {
      answered(page, text);
      answer?.(text, spoken);
    };
    page.onLeave = () => {
      page.asking = true;
      this.confirmLeave(
        () => {
          page.asking = false;
          if (!page.failed) this.panels.talk(page);
        },
        () => {
          page.asking = false;
          if (page.over) return this.panels.talk(page); // it came to its end meanwhile
          page.left = true;
          leave();
        },
      );
    };
    if (!page.asking) this.panels.talk(page);
  }

  /** 审核 1.0.10: 「不回答」 in a talk asks first, since leaving ends the whole talk, not just this line. */
  private confirmLeave(back: () => void, leave: () => void): void {
    say([{ who: SYS, text: '不回答就是离开，这场不算办成。要走吗？' }], undefined, [
      { label: '回去接着说', act: back },
      { label: '离开对话', act: leave },
    ]);
  }

  private leaveDuel(run: DuelRun): void {
    say([{ who: SYS, text: ['这次先到这里。', ...this.duelSum(run)].join('') }]);
  }

  // ---- 说服段 (21, AI 对话; the story's persuasion scenes use persuade() with their own scene) -------------------
  // ---- 用德语解决问题 (游戏设计 十一, Lucas 2026-12-04「按推荐」): 麻烦事, 线索, 说服对象上地图, 办事 -------------

  /** A 麻烦事 in the scene panel: choose 写 / 读 / 打. */
  openTrouble(id: string): void {
    const s = this.state;
    const t = TROUBLE_BY_ID[id];
    if (!t) return;
    const lines: Line[] = [];
    if (!s.flags.solveSeen) {
      s.flags.solveSeen = true;
      lines.push({ who: SYS, text: '【麻烦事】三种帮法：写，用德语回他的话；读，看他的纸条自己去找地方；打，打赢 3 只怪，奖励最少。写错不罚。' });
    }
    lines.push({ who: t.who, text: t.intro });
    const go = s.solve?.go?.[id];
    const fight = s.solve?.fight?.[id];
    const choices: Choice[] = [
      { icon: 'word', label: '写：用德语回他的话', act: () => this.panels.showSolve({ kind: 'talk', t, run: startTalk(t), hold: false }) },
      { icon: 'note', label: go ? `读：再看一遍${t.doc.kind}（已经在找了）` : `读：看${t.doc.kind}，自己去找地方`, act: () => this.panels.showSolve({ kind: 'read', t, zh: !!go?.zh }) },
      { icon: 'sword', label: fight !== undefined ? `打：在这一格打赢 ${SOLVE.fightN} 只（已赢 ${fight}）` : `打：在这一格打赢 ${SOLVE.fightN} 只怪（奖励最少）`, act: () => this.solveFight(id) },
      { label: '先不管', act: () => undefined },
    ];
    say(lines, undefined, choices);
  }

  private solveFight(id: string): void {
    startFight(this.state, id);
    this.persist();
    toast(`在这一格打赢 ${SOLVE.fightN} 只怪就算帮完`);
    this.scene?.nodes?.draw();
  }

  /** 读 → walking: every field scene of the region offers 「就是这儿」. */
  solveGo(id: string, zh: boolean): void {
    startGo(this.state, id, zh);
    this.persist();
    toast('在地图上走到你觉得对的格子，点「就是这儿」');
    this.scene?.nodes?.draw();
  }

  /** 「就是这儿」 pressed in a scene. */
  solveHere(id: string): void {
    const here = this.scene?.nodes?.here;
    if (!here) return;
    const r = tryGoal(this.state, id, here.id);
    if (!r.right) {
      this.persist();
      sfx.wrong();
      toast('不是这儿。再想想纸上写的地方');
      this.scene?.nodes?.draw();
      return;
    }
    const t = TROUBLE_BY_ID[id];
    if (t) say([{ who: t.who, text: `「${t.thanks[0]}」\n（${t.thanks[1]}）` }], () => this.solveFinish(id, r.tier!));
    else this.solveFinish(id, r.tier!);
  }

  /** Battle wins in a scene count for 打. */
  private solveWins(scene: string | undefined, n: number): void {
    for (const t of noteWins(this.state, scene, n)) {
      say([{ who: t.who, text: `「${t.thanks[0]}」\n（${t.thanks[1]}）` }, { who: SYS, text: '你一路打过去，总算把事情办了。' }], () => this.solveFinish(t.id, 'low'));
    }
  }

  /** Pay a finished 麻烦事 / 办事 / 线索 (`plus` = lines said with the grammar of the region). */
  solveFinish(id: string, tier: Tier, plus = 0): void {
    const s = this.state;
    if (s.solve?.done[id]) return;
    const r = finishSolve(s, id, tier, plus);
    window.setTimeout(() => this.dailySpecialTick('solve'), 1200);
    const e = ERRAND_BY_ID[id];
    const t = TROUBLE_BY_ID[id];
    const what = e ? `办事「${e.title}」` : t ? `麻烦事「${t.title}」` : goTitle(id);
    const got: string[] = [`${r.xp} 经验`];
    if (r.gold) got.push(`${r.gold} 金币`);
    if (r.item && addItem(s, r.item)) got.push(CONSUMABLE[r.item].zh);
    if (r.gear) {
      const it = makeItem(this.rng, s.level, r.gear);
      if (s.bag.length < CONFIG.loot.bagSize) {
        s.bag.push(it);
        got.push(`${QUALITY_ZH[r.gear]}「${it.name}」`);
      } else {
        const g = 10 * CONFIG.gold.perKill(s.level);
        s.gold += g;
        got.push(`${g} 金币（背包满了，装备换成了钱）`);
      }
    }
    if (r.chest) got.push('一个铁箱');
    sfx.solved();
    banner(`${TIER_ZH[tier]}档 · ${what}`, got.join('、'));
    logLine(`完成${what}（${TIER_ZH[tier]}档）：${got.join('、')}`, 'good');
    if (e) this.achieve(e.achieve);
    if (r.chest) this.gotChest({ kind: r.chest, ilvl: s.level });
    for (const lv of r.levelUp.levels) this.onLevelUp(lv);
    this.persist();
    this.refresh();
    this.scene?.nodes?.draw();
    this.nextChest();
  }

  /** An 办事 in the scene panel. */
  openErrand(id: string): void {
    const e = ERRAND_BY_ID[id];
    if (!e) return;
    say([{ who: e.who, text: e.intro }], undefined, [
      { icon: 'errand', label: '开始办', act: () => this.panels.showSolve({ kind: 'errand', e, step: 'read', zh: false, qi: 0, qWrong: null, values: [], errs: [], hold: false }) },
      { label: '先不办', act: () => undefined },
    ]);
  }

  /** A persuasion person standing on the map: persuade (AI, 21+) for the full effect, or pay for half. */
  openSpot(id: string): void {
    const s = this.state;
    const spot = PERSUADE_SPOTS.find((x) => x.id === id);
    const region = Number(Object.keys(REGION_PERSUADE).find((r) => REGION_PERSUADE[+r].some((p) => p.id === id)) ?? 1);
    const p = REGION_PERSUADE[region]?.find((x) => x.id === id);
    if (!spot || !p) return;
    const f = favorOf(s, id);
    const full = effectZh(spot, 'full');
    const half = effectZh(spot, 'half');
    if (f === 'full') return say([{ who: p.npc, text: p.intro.split('。')[0] + '。' }, { who: SYS, text: `已经说服了：${full}。` }]);
    const lines: Line[] = [{ who: SYS, text: `${p.intro}\n说服了：${full}。\n花钱了事：${half}。` }];
    if (f === 'half') lines.push({ who: SYS, text: `你之前花钱了事（${half}）。说服他还能拿到完整的效果。` });
    const cost = payCost(s);
    const win = () => {
      grantFavor(s, id, 'full');
      toast(`说服成功：${full}`, 'gold');
      logLine(`说服了 ${p.npc}：${full}`, 'good');
      this.persist();
      this.refresh();
      this.scene?.nodes?.draw();
    };
    const choices: Choice[] = [];
    if (s.level >= PERSUADE.from && s.owner) {
      const g = regionGrammar(region, s.level, this.rng);
      const run: PersuadeScene = g.length ? { ...p, scene: `${p.scene}说话时自然用到这些语法（别讲语法）：${g.join('、')}。` } : p;
      choices.push({ icon: 'talk', label: '用德语说服他（AI）', act: () => this.persuade(run, win) });
    } else choices.push({ icon: 'talk', label: s.level < PERSUADE.from ? `说服要 ${PERSUADE.from} 级` : '说服要先登录', act: () => this.openSpot(id) });
    if (!f)
      choices.push({
        icon: 'coin',
        label: `花 ${cost} 金币了事（${spot.payZh}）`,
        act: () => {
          if (s.gold < cost) return toast(`钱不够：要 ${cost} 金币`);
          s.gold -= cost;
          grantFavor(s, id, 'half');
          toast(`花钱了事：${half}`);
          this.persist();
          this.refresh();
          this.scene?.nodes?.draw();
        },
      });
    choices.push({ label: '先不', act: () => undefined });
    say(lines, undefined, choices);
  }

  /** 伙房的汤 (说服对象 r1-suppe). */
  takeSoupNow(): void {
    const left = soupReadyIn(this.state);
    if (left > 0) return toast(`汤还在锅里，约 ${Math.ceil(left / 60000)} 分钟后再来`);
    const heal = takeSoup(this.state);
    if (!heal) return;
    say([{ who: 'Frau Albers（伙房）', text: `「Eine Suppe für dich. Guten Appetit!」生命 +${heal}。（每小时一碗）` }]);
    this.persist();
    this.refresh();
  }

  /** 小服务 (说服对象 of regions 4–20). */
  takeServiceNow(id: string): void {
    const spot = PERSUADE_SPOTS.find((x) => x.id === id);
    if (spot?.effect.kind !== 'service') return;
    const left = serviceReadyIn(this.state, id);
    if (left > 0) return toast(`还要等约 ${Math.ceil(left / 60000)} 分钟（每小时一次）`);
    const heal = takeService(this.state, id);
    if (!heal) return;
    const p = Object.values(REGION_PERSUADE).flat().find((x) => x.id === id);
    const [de, zh] = spot.effect.line;
    say([{ who: p?.npc ?? SYS, text: `「${de}」（${zh}）生命 +${heal}。（每小时一次）` }]);
    this.persist();
    this.refresh();
  }

  openPersuade(): void {
    const s = this.state;
    if (!s.owner) return say([{ who: SYS, text: '说服要先登录。' }]);
    const lines: Line[] = [];
    if (!s.flags.persuadeSeen) {
      s.flags.persuadeSeen = true;
      lines.push({ who: SYS, text: `【说服】用德语说服他，最多 ${PERSUADE.rounds} 轮，说到点子上他才答应。对房东、官员用 Sie，对室友、同事用 du。没说服可以重来。` });
    }
    // 各区说服对象 (Lucas 2026-11-28): this region's people first (蚀变段: the old region you stand in), then the five
    // 通用. A region's NPC works its grammar in at your level.
    const region = s.region ?? 1;
    const local = regionPersuade(region);
    const where = region === 1 ? '余烬营地' : AREAS.find((a) => a.region === region)?.zh ?? `第 ${region} 区`;
    lines.push({ who: SYS, text: local.length ? `选一个人，前 ${local.length} 个是${where}本地的：` : '选一个人：' });
    const pick = (p: PersuadeScene, tag: string, run: PersuadeScene = p) => ({ icon: tag ? ('pin' as const) : undefined, label: `${s.flags[`persuaded_${p.id}`] ? '✓ ' : ''}${tag}${p.title}`, act: () => this.persuade(run, () => undefined) });
    const withGram = (p: PersuadeScene): PersuadeScene => {
      const g = regionGrammar(region, s.level, this.rng);
      return g.length ? { ...p, scene: `${p.scene}说话时自然用到这些语法（别讲语法）：${g.join('、')}。` } : p;
    };
    say(lines, undefined, [...local.map((p) => pick(p, `${where} · `, withGram(p))), ...PERSUADE_SCENES.map((p) => pick(p, '')), { label: '先不', act: () => undefined }]);
  }

  /** Run one persuasion. `onWin` after the NPC is convinced; `onNoAi` when the AI can't be reached (the story then
   *  falls back to fighting through). */
  persuade(p: PersuadeScene, onWin: () => void, onNoAi?: () => void): void {
    const s = this.state;
    const key = `persuade_${p.id}`;
    // 审核 1.0.10: the attempt is counted in persuadeStep, once the player's first line got an answer.
    const attempt = ((s.flags[key] as number) ?? 0) + 1;
    const run: PersuadeRun = { p, page: this.talkPage(p.title, p.npc), key, attempt, known: knownWords(s), onWin, onNoAi, rounds: 0 };
    say([{ who: SYS, text: `${p.intro}${attempt >= 2 ? '（又来了，留意他在意什么）' : ''}` }], () => this.persuadeStep(run, [], ''));
  }

  private persuadeStep(run: PersuadeRun, history: Said, reply: string): void {
    const s = this.state;
    const p = run.p;
    const page = run.page;
    const leave = () => say([{ who: SYS, text: '你转身走了。不罚，可以再来。' }]);
    page.failed = false;
    this.showTalk(page, leave);
    void persuadeTurn({ scene: p.scene, cares: p.cares, formal: p.formal, argue: s.level >= PERSUADE.argueFrom }, run.attempt, history, reply, s.level, run.known).then((r) => {
      if (page.left) return;
      if ('error' in r) {
        page.failed = true;
        this.panels.hideTalk();
        say([{ who: SYS, text: r.error === 'model' ? 'AI 暂时不可用，这次不算。' : aiErrorZh(r.error) }]);
        run.onNoAi?.();
        return;
      }
      // 审核 1.0.10: the NPC's opening line can't convince itself or flag the player's register.
      if (!reply) (r.convinced = false), (r.registerWrong = false);
      else if (s.flags[run.key] !== run.attempt) s.flags[run.key] = run.attempt;
      const h2: Said = [...history, ...(reply ? [{ who: 'me' as const, de: reply }] : []), { who: 'npc' as const, de: r.de }];
      // A round with the wrong Sie / du doesn't count.
      if (reply && !r.registerWrong) run.rounds += 1;
      const counted = run.rounds;
      r.note = freshNote(run, r.note, reply); // 审核 1.0.10: a correction shows once, in the round it is about
      // The wrong Sie / du already gets the NPC's reaction and a line of its own: the note need not say it a third time.
      if (r.registerWrong && /\b(sie|du|dich|dir|dein\w*|ihnen|ihr\w*)\b|duzen|siezen|称呼|您/i.test(r.note)) r.note = '';
      noteMine(page, [r.note ? `纠错：${r.note}` : '', r.registerWrong ? `称呼用错了（这里要用 ${p.formal ? 'Sie' : 'du'}），这一轮不算。` : ''].filter(Boolean));
      page.now = { de: r.de, zh: r.zh };
      page.todo = [];
      if (r.convinced) {
        s.flags[`persuaded_${p.id}`] = true;
        const today = dayKey(now(s));
        if (s.flags.aiPayDay !== today) (s.flags.aiPayDay = today), (s.flags.aiPayN = 0);
        s.flags.aiPayN = ((s.flags.aiPayN as number) ?? 0) + 1;
        const paid = (s.flags.aiPayN as number) <= CONFIG.aiPaidPerDay;
        const gold = paid ? Math.round(DUEL.goldPerLevel * s.level) : 0;
        s.gold += gold;
        page.over = { lines: [`说服了！${paid ? `金币 +${gold}` : `今天前 ${CONFIG.aiPaidPerDay} 场 AI 对话的奖励已领完`}`], then: run.onWin };
        this.persist();
        this.refresh();
        return this.showTalk(page, leave);
      }
      if (counted >= PERSUADE.rounds) {
        page.over = { lines: [`这次没说服他，可以再来${run.attempt === 1 ? '；下次他会透露自己在意什么' : '；留意他说过在意什么'}。`] };
        this.persist();
        return this.showTalk(page, leave);
      }
      page.todo = [`第 ${counted + 1}/${PERSUADE.rounds} 轮 · 用 ${p.formal ? 'Sie' : 'du'}`];
      this.showTalk(page, leave, (text) => this.persuadeStep(run, h2, text));
    });
  }

  // ---- AI 批改造句 (10) · 小作文 (20), rev 459 --------------------------------------------------------
  /** Write one sentence with a learned-but-not-mastered word; the AI only corrects (no score). Right = reviewed. */
  openAiSentence(): void {
    const s = this.state;
    if (s.level < AI_TUTOR.grade) return;
    if (!s.owner) return say([{ who: SYS, text: 'AI 批改要先登录。' }]);
    const w = drawPractice(s, 1, this.rng)[0];
    if (!w) return say([{ who: SYS, text: '现在没有要练的词，先去打几只怪。' }]);
    const name = `${w.art ? `${w.art} ` : ''}${w.de}`;
    // 审核 1.0.10: only promise a review when writing it right really records one (a 半名 word gets none).
    const credit = writingCounts(s, w) ? '写对算它复习一次。' : '这个词还在学，写对了也先不算复习。';
    this.panels.ask('AI 批改造句', `用${wordCue(w, s.settings)}写一句你自己的话${w.art ? '，名词带冠词' : ''}。AI 只改错、不打分；${credit}`, (text) => {
      if (!text.trim()) return;
      waitToast('批改中……');
      void aiGrade(text.trim(), w, `用 ${name}（${w.zh}）写一句话`, s.level, knownWords(s)).then((r) => {
        if ('error' in r) return say([{ who: SYS, text: aiErrorZh(r.error) }]);
        const lines = gradeLines(r, text.trim());
        lines.push(...this.writingGramLines(r.errors));
        if (r.ok) {
          if (reviewedByWriting(s, w)) lines.push({ who: SYS, text: `${name} 算复习了一次。` });
        }
        this.persist();
        say(lines);
      });
    });
  }

  /** The 小作文 on the table, from the task to the text put right; it stays there while its page is closed. */
  private essaying: EssayPage | null = null;

  /** 小作文 (20; 1.0.115 分文体、自己改一遍): goes on with the unfinished one, else a new task. */
  openEssay(): void {
    const s = this.state;
    if (s.level < AI_TUTOR.essay) return;
    if (!s.owner) return say([{ who: SYS, text: '小作文要先登录。' }]);
    const d = this.essaying ? null : draftOf(s);
    this.showEssay(this.essaying ?? (d ? newEssayPage(d.task, d.words, essayTargets(s, this.rng), d.text) : this.newEssay()));
  }

  private newEssay(skipped: string[] = []): EssayPage {
    const s = this.state;
    const task = pickEssay(s, this.rng, skipped);
    return newEssayPage(task, essayWords(s, task, this.rng), essayTargets(s, this.rng), '', skipped);
  }

  private showEssay(p: EssayPage): void {
    const s = this.state;
    this.essaying = p;
    const draft = (text: string) => {
      p.text = text;
      (s.essay ??= {}).now = { id: p.task.id, words: p.words.map((w) => w.id), text };
    };
    if (p.step !== 'done') draft(p.text);
    this.panels.essay(
      p,
      {
        draft,
        send: () => this.sendEssay(p),
        check: () => {
          p.err = tooShort(p.task, p.text) ?? '';
          if (p.err) return this.showEssay(p);
          p.repairs = repairsOf(p.sent, p.text, p.marks);
          this.essayDone(p);
          this.showEssay(p);
        },
        mend: () => ((p.step = p.marks.length ? 'mend' : 'write'), this.showEssay(p)),
        swap: () => this.showEssay(this.newEssay([...p.skipped, p.task.id])),
        next: () => this.showEssay(this.newEssay()),
        leave: () => this.panels.close(),
      },
      () => {
        if (p.step === 'done' && !p.busy) this.essaying = null;
        else if (p.text.trim() && !p.busy) toast('写的留着，回篝火接着写。');
      },
    );
  }

  private sendEssay(p: EssayPage): void {
    const s = this.state;
    const text = p.text.trim();
    p.err = tooShort(p.task, text) ?? '';
    if (p.err) return this.showEssay(p);
    p.busy = true;
    this.showEssay(p);
    // Only the words the text uses go along: nobody has to use them.
    void aiEssay(text, p.words.filter((w) => usesWord(text, w)), essayLine(p.task), s.level, knownWords(s), p.task.points).then((r) => {
      p.busy = false;
      if ('error' in r) p.err = `${aiErrorZh(r.error)}写的还在。`;
      else {
        p.sent = text;
        p.said = r;
        p.marks = marksOf(text, r.errors);
        p.opened.clear();
        p.repairs = [];
        p.notes = this.writingGramLines(r.errors).map((l) => l.text);
        if (p.marks.length) p.step = 'mend';
        else this.essayDone(p);
      }
      this.persist();
      if (this.panels.open === 'essay') this.showEssay(p);
      else toast(p.err ? '小作文没批改成，写的还在，回篝火再交一次。' : '小作文批改好了，回篝火看。');
    });
  }

  /** The text is done with, for now: kept, the day's XP when half of the mistakes were dealt with, its words reviewed. */
  private essayDone(p: EssayPage): void {
    const s = this.state;
    const today = dayKey(now(s));
    keepEssay(s, p.task, p.text, today, p.kept);
    p.kept = true;
    p.step = 'done';
    if (s.flags.essayDay !== today) {
      if (reworked(p.repairs)) {
        s.flags.essayDay = today;
        const xp = Math.max(1, Math.round(xpToNext(s.level) * essayXp(p.task)));
        p.notes.push(`今天的小作文写完了，经验 +${xp}。`);
        this.diaryXp(xp, '写了小作文');
      } else p.notes.push('标出来的地方改好一半，才算今天的小作文。');
    }
    const counted = wordsUsed(p.text, p.words, p.marks, p.repairs).filter((w) => !p.credited.has(w.id) && reviewedByWriting(s, w));
    for (const w of counted) p.credited.add(w.id);
    if (counted.length) p.notes.push(`${counted.map((w) => fullForm(w)).join('、')} 算复习了一次。`);
    this.persist();
  }

  /** 写作接语法 (1.0.78): count the AI's corrections on their 语法书 entries; one line naming them, or none. */
  private writingGramLines(errors: AiGrade['errors'] | undefined): Line[] {
    const ids = noteWriting(this.state, errors);
    if (!ids.length) return [];
    return [{ who: SYS, text: `这次改的地方记到了语法书：${ids.map((id) => BOOK_DEFS.find((e) => e.id === id)?.tab ?? id).join('、')}。` }];
  }

  // ---- 复习伙伴 (43) -----------------------------------------------------------------------------
  choosePartner(): void {
    const s = this.state;
    const cur = partnerOf(s);
    const list = partnerChoices(s).sort((a, b) => (s.words[b.id].lastSeen ?? 0) - (s.words[a.id].lastSeen ?? 0)).filter((w) => w.id !== cur?.id).slice(0, 5);
    const lines: Line[] = [];
    if (!s.flags.partnerSeen) {
      s.flags.partnerSeen = true;
      lines.push({ who: SYS, text: '【复习伙伴】选一个归名的词陪你，复习题由它来出。' });
    }
    lines.push({ who: SYS, text: cur ? `现在的伙伴：${fullForm(cur)}（${meaningShort(cur, s.settings)}）。换一个？` : '还没有归名的词可以当伙伴。' });
    say(lines, undefined, [...list.map((w) => ({ label: `${fullForm(w)} · ${meaningShort(w, s.settings)}`, act: () => (setPartner(s, w.id), toast(`复习伙伴：${fullForm(w)}`), this.persist()) })), { label: '不换', act: () => {} }]);
  }

  // ---- 语法秘境 (0.7–0.8: 变音 24 · 介词 31 · 词族 37), entered from a camp's 「语法秘境」 button -------------------
  gramRun: { kind: DungeonKind; floor: Floor; words: string[]; i: number } | null = null;

  /** The camp button: pick a dungeon, then a floor. */
  enterGramDungeon(): void {
    const s = this.state;
    if (this.battle || this.boss || this.dungeon || this.gramRun) return;
    const kinds = (Object.keys(GRAM_DUNGEON.from) as DungeonKind[]).filter((k) => s.level >= GRAM_DUNGEON.from[k] && floorsOf(k, s).length);
    if (!kinds.length) return say([{ who: SYS, text: `语法秘境的门还关着。（${GRAM_DUNGEON.from.ablaut} 级）` }]);
    const lines: Line[] = [];
    if (!s.flags.gramDungeonSeen) {
      s.flags.gramDungeonSeen = true;
      lines.push({ who: SYS, text: '【语法秘境】一层只练一条规则，题出在怪自己的词上。打通一层有奖励。' });
    }
    // 1.0.10 (Lucas 「秘境」方案 1): the towers-and-floors panel replaces the two choice dialogs.
    if (lines.length) say(lines, () => this.panels.show('gram'));
    else this.panels.show('gram');
  }

  startGramRun(kind: DungeonKind, floor: Floor): void {
    if (this.battle || this.boss || this.dungeon || this.gramRun) return;
    this.gramRun = { kind, floor, words: floorRun(floor, this.rng), i: 0 };
    toast(`${GRAM_DUNGEON.name[kind]} · ${floor.label}：${this.gramRun.words.length} 场`);
    this.gramFight();
  }

  private gramFight(): void {
    const s = this.state;
    const r = this.gramRun!;
    const word = WORD_BY_ID[r.words[r.i]];
    const p = this.scene.player;
    const m = this.scene.addMonster(word, s.words[word.id] ? 'due' : 'new', word.zone, p.x + 20, p.y, { scripted: 'trial' });
    this.encounter(m);
    if (!this.battle) return;
    const b = this.battle;
    toDungeon(b, r.kind, r.floor.id === 'fam' ? '' : r.floor.id);
    // Every fight stands at your level, whatever the word's own level (零号站台 frame).
    const mon = b.monster;
    const st = monsterStats(s.level, b.stage, b.kind, b.overdue);
    mon.lvl = s.level;
    mon.hp = mon.maxHp = st.hp;
    mon.dmg = st.dmg;
  }

  private gramRunNext(won: boolean): void {
    const s = this.state;
    const r = this.gramRun!;
    if (!won) {
      this.gramRun = null;
      say([{ who: SYS, text: `你被推出了${GRAM_DUNGEON.name[r.kind]}。这一层还在，下次再来。` }]);
      return;
    }
    r.i += 1;
    if (r.i < r.words.length) {
      toast(`${GRAM_DUNGEON.name[r.kind]}：还剩 ${r.words.length - r.i} 场`);
      this.scene.time.delayedCall(500, () => this.gramFight());
      return;
    }
    this.gramRun = null;
    const first = markCleared(s, r.kind, r.floor.id);
    const xp = Math.round(xpToNext(s.level) * GRAM_DUNGEON.clearXp * (r.words.length / GRAM_DUNGEON.fights) * dungeonClearMult(s.level));
    const lv = addXp(s, xp);
    banner(`${GRAM_DUNGEON.name[r.kind]} · ${r.floor.label}`, `打通 · ${xp} 经验`);
    if (first && r.kind === 'ablaut' && r.floor.id !== 'praet') say([{ who: SYS, text: `${r.floor.id} 族打通了：这些动词在野外也会考变音${s.level >= CONFIG.perfekt.irregularFrom ? '和完成时' : ''}。` }]);
    if (first) this.gotChest({ kind: 'iron', ilvl: s.level });
    for (const l of lv.levels) this.onLevelUp(l);
    this.persist();
    this.nextChest();
  }

  // ---- 裂隙 (0.8, 91 级) ------------------------------------------------------------------------
  /** A rift fight is under way (s.rift holds the run itself, so a reload can close it). */
  inRift = false;

  /** The camp button. */
  enterRift(): void {
    const s = this.state;
    if (this.battle || this.boss || this.dungeon || this.gramRun) return;
    if (!riftOpen(s)) return say([{ who: SYS, text: `裂隙还没向你张开。（${RIFT.from} 级）` }]);
    const lines: Line[] = [];
    if (!s.flags.riftSeen) {
      s.flags.riftSeen = true;
      lines.push({ who: SYS, text: `【裂隙】装备不算数，只靠你会的德语。每层 ${RIFT.fights} 只怪，走完选一个祝福；待太久会掉血。每 ${RIFT.bossEvery} 层一个首领，打倒后可以离开。金币和首领宝箱都带得回去。` });
    }
    lines.push({ who: SYS, text: s.flags.riftBest ? `你最深到过第 ${s.flags.riftBest} 层。` : '裂隙在篝火后面嗡嗡作响。' });
    say(lines, undefined, [{ label: '进入裂隙', act: () => { startRift(s); this.dailySpecialTick('rift'); this.persist(); this.riftFloor(); } }, { label: '先不', act: () => {} }]);
  }

  private riftFloor(note?: string): void {
    const s = this.state;
    const r = s.rift;
    if (!r) return;
    const left = silenceLeft(r);
    const head = `裂隙第 ${r.floor} 层${bossFloor(r) ? '（首领层）' : ''} · 生命 ${s.hp}/${maxHp(s)} · ${left > 0 ? `静默还有 ${left} 步才到` : '静默已经漫进来，每一步都掉血'}${r.bless.length ? ` · 祝福：${r.bless.map((b) => BLESSINGS[b].zh).join('')}` : ''}`;
    const opts: Array<{ label: string; act: () => void }> = [];
    if (r.fightsLeft > 0) opts.push({ label: bossFloor(r) ? '迎战首领' : `打一只怪（这层还剩 ${r.fightsLeft}）`, act: () => this.riftFight() });
    if (r.chestsLeft > 0) opts.push({ label: '开宝箱（药片或金币）', act: () => this.riftChest() });
    if (canDescend(r)) opts.push({ label: '下楼', act: () => this.riftDescend() });
    opts.push({ label: '离开裂隙（这一局结束）', act: () => this.riftLeave(false) });
    say([...(note ? [{ who: SYS, text: note }] : []), { who: SYS, text: head }], undefined, opts);
  }

  private riftSilence(): string {
    const d = riftAct(this.state, maxHp(this.state));
    return d ? `静默啃了你一口：−${d}。` : '';
  }

  private riftFight(): void {
    const s = this.state;
    const r = s.rift!;
    const word = riftWord(s, this.rng);
    if (!word) return this.riftFloor('这里没有你见过的词可抽了。');
    (r.had ??= []).push(word.id);
    const bite = this.riftSilence();
    if (bite) toast(bite);
    const p = this.scene.player;
    const m = this.scene.addMonster(word, s.words[word.id] ? 'due' : 'new', word.zone, p.x + 20, p.y, { scripted: 'trial' });
    this.inRift = true;
    this.encounter(m);
    if (!this.battle) {
      this.inRift = false;
      return this.riftFloor();
    }
    const b = this.battle;
    const mon = b.monster;
    const boss = bossFloor(r);
    const lvl = s.level + (boss ? RIFT.bossLvl : 0);
    const st = monsterStats(lvl, b.stage, b.kind, b.overdue);
    mon.lvl = lvl;
    mon.hp = mon.maxHp = Math.round(st.hp * (boss ? RIFT.bossHp : 1));
    mon.dmg = Math.round(st.dmg * (boss ? 1.2 : 1));
    if (boss) toast(`第 ${r.floor} 层的首领站了起来`);
  }

  private riftNext(won: boolean, lost: boolean, b: Battle): void {
    const s = this.state;
    this.inRift = false;
    const r = s.rift;
    if (!r) return;
    if (lost || !won) {
      if (lost) return this.riftLeave(true);
      return this.riftFloor('它跑了。');
    }
    r.fightsLeft -= 1;
    const mend = blessCount(s, 'mend');
    if (mend) s.hp = Math.min(maxHp(s), s.hp + Math.round(maxHp(s) * 0.1 * mend * blessScale(s)));
    if (bossFloor(r) && r.fightsLeft === 0) {
      // 首领宝箱 comes home whatever happens next.
      const il = riftItemLevel(s, s.level);
      const red = bossRed(s, this.rng, { riftFloor: r.floor });
      if (red) (s.bag.push(red), sfx.orange(), banner('套装最高档', red.name));
      // Any number of runs a day, so it follows the elites' rule (1.0.118): deep down at full level always a 水晶符文箱.
      const { chest } = rollEliteChest(s, il, this.rng, { ...eliteLuck(b), kind: s.level >= RIFT.deepFrom && r.floor >= 10 ? 'crystal' : undefined });
      this.gotChest(chest);
      this.persist();
      return say([{ who: SYS, text: `第 ${r.floor} 层的首领倒下了，掉下一个${chestName(chest)}。出了裂隙再开。` }], undefined, [
        { label: '带着出口宝箱离开', act: () => this.riftLeave(false, true) },
        { label: '继续往下', act: () => this.riftDescend() },
      ]);
    }
    this.persist();
    this.riftFloor();
  }

  private riftChest(): void {
    const s = this.state;
    const r = s.rift!;
    const bite = this.riftSilence();
    r.chestsLeft -= 1;
    let got: string;
    if (this.rng() < 0.5) {
      r.pills += 1;
      got = '一片药片（这一局用）';
    } else {
      const g = Math.round(CONFIG.gold.perKill(s.level) * 3);
      r.gold += g;
      s.gold += g;
      got = `${g} 金币（带得回去）`;
    }
    this.persist();
    this.riftFloor(`${bite}箱子里：${got}。`);
  }

  private riftDescend(): void {
    const s = this.state;
    const offer = offerBlessings(s, this.rng);
    say([{ who: SYS, text: '下楼之前，裂隙递给你三样东西，只能拿一样：' }], undefined, offer.map((id) => ({
      label: `${BLESSINGS[id].zh}：${BLESSINGS[id].about}`,
      act: () => {
        takeBlessing(s, id);
        descend(s);
        if (id === 'hp') s.hp = Math.min(maxHp(s), s.hp + Math.round(maxHp(s) * 0.2));
        this.persist();
        this.riftFloor();
      },
    })));
  }

  private riftLeave(dead: boolean, exitChest = false): void {
    const s = this.state;
    const r = s.rift;
    if (!r) return;
    const il = riftItemLevel(s, s.level);
    const gold = r.gold;
    const depth = endRift(s);
    const today = dayKey(now(s));
    const exit: HeldChest | null = !exitChest ? null : s.flags.riftGoldDay === today ? bigWood(il) : { kind: 'gold', ilvl: il };
    if (exit?.kind === 'gold') s.flags.riftGoldDay = today;
    if (exit) this.gotChest(exit);
    s.hp = Math.min(s.hp, maxHp(s));
    this.persist();
    this.refresh();
    say([{ who: SYS, text: `${dead ? '你倒在了裂隙里。' : '你从裂隙里走了出来。'}这一局到第 ${depth} 层${gold ? `，带回 ${gold} 金币` : ''}${exit ? `，出口给了一个${chestName(exit)}${exit.kind === 'gold' ? '' : '（金箱每天一个）'}` : ''}。祝福和药片都留在了里面。` }]);
    this.nextChest();
  }

  // ---- 零号站台 地下城 (0.6 第 6 块, 28 级) ----------------------------------------------------
  dungeon: { rule: Rule; left: number; kept: boolean; asked: number; redrawn: boolean } | null = null;

  /** Entered from the 零号站台 scene panel. */
  enterDungeon(): void {
    const s = this.state;
    if (this.battle || this.boss || this.dungeon) return;
    if (s.level < DUNGEON.from) return say([{ who: SYS, text: `站台尽头的门锁着。（${DUNGEON.from} 级）` }]);
    const draw = (redrawn: boolean, not?: string) => {
      const pool = RULES.filter((r) => r.id !== not);
      const rule = pool[Math.floor(this.rng() * pool.length)];
      const lines: Line[] = [];
      if (!s.flags.dungeonSeen) {
        s.flags.dungeonSeen = true;
        lines.push({ who: SYS, text: '【零号站台】5 场战斗加一个首领。门口有一张德语规则卡，守规矩有加成。每天第一次通关给金箱。' });
      }
      lines.push({ who: '规则卡', text: `「${rule.de}」` });
      say(lines, undefined, [
        { label: `接受（通关奖励 ×${rule.mult}）`, act: () => this.startDungeon(rule, redrawn) },
        ...(redrawn ? [] : [{ label: '重抽一次', act: () => draw(true, rule.id) }]),
        { label: '先不进', act: () => {} },
        { label: '这张卡什么意思？', act: () => say([{ who: SYS, text: rule.zh }], () => draw(redrawn, undefined)) },
      ]);
    };
    draw(false);
  }

  private startDungeon(rule: Rule, redrawn: boolean) {
    this.dungeon = { rule, left: DUNGEON.fights + 1, kept: true, asked: Date.now(), redrawn };
    toast(`零号站台：${DUNGEON.fights} 场，然后是站台尽头的那个东西`);
    this.dungeonFight();
  }

  private dungeonFight() {
    const s = this.state;
    const d = this.dungeon!;
    const boss = d.left === 1;
    const pool = WORDS.filter((w) => w.region === 3 && w.lvl <= s.level && w.family !== 'truhe' && w.pos !== 'phr' && (d.rule.id !== 'verben' || w.pos === 'v') && (!boss || w.pos === 'n' || d.rule.id === 'verben'));
    const word = pool[Math.floor(this.rng() * pool.length)];
    const p = this.scene.player;
    const m = this.scene.addMonster(word, s.words[word.id] ? 'due' : 'new', 'fahrplanhalle', p.x + 20, p.y, { scripted: 'trial' });
    this.encounter(m);
    if (this.battle) {
      // Every fight stands at your level (the boss DUNGEON.bossLvl above), whatever the word's own level.
      const b = this.battle;
      const mon = b.monster;
      const lvl = s.level + (boss ? DUNGEON.bossLvl : 0);
      if (mon.lvl < lvl) {
        const st = monsterStats(lvl, b.stage, b.kind, b.overdue);
        mon.lvl = lvl;
        mon.hp = mon.maxHp = st.hp;
        mon.dmg = st.dmg;
      }
      if (boss) {
        mon.hp = mon.maxHp = Math.round(mon.maxHp * DUNGEON.bossHp);
        mon.dmg = Math.round(mon.dmg * 1.2);
        toast('站台尽头的东西站起来了');
      }
    }
  }

  private dungeonNext(won: boolean) {
    const s = this.state;
    const d = this.dungeon!;
    if (!won) {
      this.dungeon = null;
      say([{ who: SYS, text: '你被推回了站台入口。规则卡还贴在门上，下次再来。' }]);
      return;
    }
    d.left -= 1;
    if (d.left > 0) {
      const go = () => this.scene.time.delayedCall(500, () => this.dungeonFight());
      // 「Bitte siezen!」: the night guard asks one formal question between fights.
      if (d.rule.id === 'siezen' && d.left % 2 === 0) {
        const q = WEBER_POOL[Math.floor(this.rng() * WEBER_POOL.length)];
        const ask = q.ask[0];
        say([{ who: '守夜人', text: `「${ask}」（回答你自己的情况。他用的是 Sie，你也别用 du）` }], undefined, [
          { label: '回答', act: () => this.siezenAnswer(ask, go) },
        ]);
        return;
      }
      toast(`零号站台：还剩 ${d.left === 1 ? '最后的小首领' : `${d.left - 1} 场`}`);
      go();
      return;
    }
    this.dungeon = null;
    this.dailySpecialTick('station');
    const today = dayKey(now(s));
    const daily = s.flags.dungeonDay !== today;
    s.flags.dungeonDay = today;
    s.flags.dungeonClears = ((s.flags.dungeonClears as number) ?? 0) + 1;
    const mult = d.kept ? d.rule.mult : 1;
    const xp = Math.round(xpToNext(s.level) * DUNGEON.clearXp * mult * dungeonClearMult(s.level));
    const gold = Math.round(CONFIG.gold.perKill(s.level) * DUNGEON.clearGoldKills * mult);
    const lv = addXp(s, xp);
    s.gold += gold;
    if (daily) this.gotChest({ kind: 'gold', ilvl: s.level });
    banner('零号站台通关', `${xp} 经验 · ${gold} 金币${daily ? ' · 金箱' : ''}`);
    say([{ who: SYS, text: d.kept ? `规矩守住了（「${d.rule.de}」）：奖励 ×${d.rule.mult}。` : '这次破了规矩，只拿基础奖励。' }]);
    for (const l of lv.levels) this.onLevelUp(l);
    this.persist();
    this.nextChest();
  }

  /** The night guard's formal question (Bitte siezen!): du voids the bonus, any answer goes on. */
  private siezenAnswer(ask: string, go: () => void) {
    this.panels.ask('守夜人', `「${ask}」`, (text: string) => {
      if (!text) toast('你没说话。守夜人哼了一声，还是让开了。');
      else if (this.dungeon && usesDu(text) && this.dungeon.kept) {
        this.dungeon.kept = false;
        toast('「Bitte siezen!」你用了 du：这次的规则加成作废了。');
      } else toast('守夜人点点头，让开了路。');
      go();
    });
  }

  /** 秩序会 (0.6 第 6 块): Frau Weber's 登记表, untimed; reputation 10 / 25 / 50 forms. */
  private talkWeber() {
    const s = this.state;
    const W = WEBER.name;
    if (!has(s.level, 'order')) return say([{ who: W, text: '「Bitte warten Sie.」（21 级再来）' }]);
    const forms = (s.flags.weberForms as number) ?? 0;
    const next = WEBER.tiers.find((t) => t > forms);
    // 18 区之后 (Frau Weber 的选择): she has left the 秩序会 and now helps people with their forms; the forms stay.
    const left: Line[] = s.flags.weber18 ? [{ who: W, text: '「Ich bin nicht mehr beim Orden. Aber beim Ausfüllen helfe ich gern.」\n（我已经不在秩序会了。不过帮大家填表，我很乐意。）' }] : [];
    const lines: Line[] = left.length && forms
      ? left
      : forms
      ? [{ who: W, text: `「Guten Tag. Noch ein Formular?」（已交 ${forms} 份${next ? `，再交 ${next - forms} 份升下一档声望` : '，秩序会声望已满'}）` }]
      : [...left, ...bossLines(WEBER.intro, W)];
    say(lines, undefined, [
      {
        label: '填一份登记表',
        act: () => {
          this.boss = startBoss(this.state, this.rng, 5);
          setPrompt(null);
          this.bossUI.open(this.boss);
        },
      },
      { label: '下次再说', act: () => {} },
    ]);
  }

  private finishWeber(f: BossFight) {
    const s = this.state;
    if (f.outcome !== 'win') return;
    const forms = ((s.flags.weberForms as number) ?? 0) + 1;
    s.flags.weberForms = forms;
    const W = WEBER.name;
    const lines: Line[] = [{ who: W, text: `「Danke schön. Alles richtig ausgefüllt.」（秩序会登记表 ${forms} 份）` }];
    if (forms === WEBER.tiers[0]) {
      const it = makeItem(this.rng, s.level, 'green', 'dict');
      s.bag.push(it);
      lines.push({ who: SYS, text: `【秩序会声望 1 档】Frau Weber 送你一本${it.name}。` });
      this.achieve('order10');
    } else if (forms === WEBER.tiers[1]) {
      // 句子技能整类删除 (游戏设计 十): the tier-2 reward is a gold chest now.
      this.gotChest({ kind: 'gold', ilvl: s.level });
      lines.push({ who: SYS, text: '【秩序会声望 2 档】Frau Weber 给了你一个金箱。' });
    } else if (forms === WEBER.tiers[2]) {
      const it = makeItem(this.rng, s.level, 'purple', 'dict');
      s.bag.push(it);
      s.flags.title = '秩序会书记';
      lines.push({ who: SYS, text: `【秩序会声望 3 档】称号「秩序会书记」，还有一本${it.name}。` });
    }
    this.persist();
    say(lines);
  }

  /** 今日三件事 (was 每日委托): the 「今天」 card. */
  showDailies(): void {
    if (!this.state.flags.dailiesSeen) {
      this.state.flags.dailiesSeen = true;
      toast('今日三件事：每天清晨 4 点换新的，没做完不扣东西', 'gold');
    }
    this.todayCard(false);
  }

  maybeLina(): void {
    const s = this.state;
    if (this.battle || this.boss || s.flags.linaFreed || s.level < CONFIG.lina.fromLevel) return;
    if (!questState(s, 'konrad')?.done) {
      // 1.0.12 试玩 63: once, say why she is not here yet (she comes after Konrad's quest).
      if (!s.flags.linaHint) {
        s.flags.linaHint = true;
        this.persist();
        say([{ who: SYS, text: '大厅里好像有人在查票，可你一个人也没看见。先去面包集市帮帮 Konrad 吧。' }]);
      }
      return;
    }
    const miss = (s.flags.linaMiss as number) ?? 0;
    if (miss + 1 < LINA.pity && this.rng() >= LINA.chance) {
      s.flags.linaMiss = miss + 1;
      return;
    }
    s.flags.linaMiss = 0;
    if (startQuest(s, 'lina')) toast('新任务：末班车上的人（按 J 查看）', 'gold');
    this.questFire('brandtTalk');
    say(
      bossLines(LINA.intro, LINA.name),
      () => {
        this.boss = startBoss(this.state, this.rng, 4);
        setBattleMusic(true, 'storyBoss');
        setPrompt(null);
        this.bossUI.open(this.boss);
      },
    );
  }

  private finishLina(f: BossFight) {
    const s = this.state;
    if (f.outcome === 'win') {
      s.flags.linaFreed = true;
      this.questFire('linaFreed');
      const o = makeItem(this.rng, s.level, 'orange');
      s.bag.push(o);
      s.flags.title = '还名者';
      sfx.orange();
      banner('Lina', '她的名字回来了 · 传说装备 + 称号「还名者」');
      say(bossLines(LINA.outroWin, SYS));
    } else {
      const fine = Math.min(s.gold, LINA.fine);
      s.gold -= fine;
      const miss = f.misses.slice(-1).map((m) => ({ who: '回顾', text: `她问「${m.asked}」——可以答：${m.model}` }));
      say([{ who: LINA.name, text: LINA.outroFine }, { who: SYS, text: `罚票：−${fine} 金币。她还会再出现。` }, ...miss]);
    }
  }

  private talkLina() {
    const s = this.state;
    const lines: Line[] = [
      { who: 'Lina', text: 'Ich heiße Lina. 我记得了。' },
      { who: 'Lina', text: '那天晚上我想赶末班车去找工作。车一直没来。我就一直站在那里，问别人要票。' },
    ];
    if (!s.flags.konradReunion) lines.push({ who: 'Lina', text: '我爸爸还在集市吗？告诉他，我很快回去。' });
    else lines.push({ who: 'Lina', text: 'Papa backt wieder. 爸爸又开始烤面包了。' });
    say(lines);
  }

  /** 末班站台: 晚点之王 (Lv28). */
  private knockRegion3() {
    const s = this.state;
    if (!has(s.level, 'boss3')) {
      say([{ who: '末班站台', text: '站台尽头的钟停在 23:59。有什么在等车，等了很久。（28 级）' }]);
      return;
    }
    const go = () =>
      say(
        bossLines(BOSS3.intro, BOSS3.name),
        () => {
          this.boss = startBoss(this.state, this.rng, 3);
          setBattleMusic(true, 'boss');
          setPrompt(null);
          this.bossUI.open(this.boss);
        },
      );
    if (s.hp < maxHp(s) * 0.5) {
      say([{ who: SYS, text: '你身上的血不到一半。先回火边？' }], undefined, [
        { label: '直接走上站台', act: go },
        { label: '先去休息', act: () => undefined },
      ]);
      return;
    }
    go();
  }

  /** 审查修订 C5: a gold chest only on the very first kill; then an iron chest for the first 3 boss kills of a day, all
   *  bosses together (1.0.118: it was 3 of each, so the more bosses you knew the more gear); after that XP and gold only. */
  private bossChest(key: string, first = false): 'gold' | 'iron' | null {
    const s = this.state;
    const today = dayKey(now(s));
    if (s.flags[`${key}Day`] !== today) {
      s.flags[`${key}Day`] = today;
      s.flags[`${key}DayN`] = 0;
    }
    s.flags[`${key}DayN`] = ((s.flags[`${key}DayN`] as number) ?? 0) + 1; // bossPay reads it
    if (first) return 'gold';
    if (s.flags.bossChestDay !== today) {
      s.flags.bossChestDay = today;
      s.flags.bossChestN = 0;
    }
    const got = Number(s.flags.bossChestN ?? 0);
    if (got >= CONFIG.boss.chestsPerDay) return null;
    s.flags.bossChestN = got + 1;
    return 'iron';
  }

  /** 晚点之王 rewards (as 吞秤者): gold chest on the first kill each day, orange + title 「准点者」 the first time,
   *  then one of its three sentences as a skill. */
  private finishBoss3() {
    const s = this.state;
    const first = !s.flags.boss3Kills;
    s.flags.boss3Kills = ((s.flags.boss3Kills as number) ?? 0) + 1;
    const chest = this.bossChest('boss3', first);
    const xp = bossPay(CONFIG.boss3.xp, first, s.flags.boss3DayN as number, s.level, EARLY_BOSS_LEVEL[3]);
    const gold = bossPay(CONFIG.boss3.gold, first, s.flags.boss3DayN as number, s.level, EARLY_BOSS_LEVEL[3]);
    const lv = addXp(s, xp);
    s.gold += gold;
    this.questFire('boss3');
    if (chest) this.gotChest({ kind: chest, ilvl: s.level });
    this.bossRedDrop(!!chest);
    if (first) {
      const o = makeItem(this.rng, s.level, 'orange');
      s.bag.push(o);
      s.flags.title = '准点者';
    }
    (first ? sfx.firstKill : sfx.orange)();
    banner('晚点之王倒下了', first ? '首杀：传说装备 + 称号「准点者」' : chest === 'gold' ? '金箱' : chest ? '铁箱' : '今天的宝箱已领完');
    const lines: Line[] = first ? bossLines(BOSS3.outro, SYS) : [againLine(BOSS3.name)];
    lines.push({ who: SYS, text: `获得 ${xp} 经验、${gold} 金币${chest ? `和一个${chest === 'gold' ? '金' : '铁'}箱` : ''}。` });
    const after = () => {
      for (const l of lv.levels) this.onLevelUp(l);
      this.refresh();
      this.persist();
      this.nextChest();
    };
    say(lines, after);
  }

  private knockRegion2() {
    const s = this.state;
    if (!has(s.level, 'boss2')) {
      say([{ who: '秤房', text: '门后，秤砣一下一下地响。有什么在数。数你兜里有多少。（18 级）' }]);
      return;
    }
    const go = () =>
      say(
        bossLines(BOSS2.intro, BOSS2.name),
        () => {
          this.boss = startBoss(this.state, this.rng, 2);
          setBattleMusic(true, 'boss');
          setPrompt(null);
          this.bossUI.open(this.boss);
        },
      );
    if (s.hp < maxHp(s) * 0.5) {
      say([{ who: SYS, text: '你身上的血不到一半。先回火边？' }], undefined, [
        { label: '直接推门', act: go },
        { label: '先去休息', act: () => undefined },
      ]);
      return;
    }
    go();
  }

  /** 吞秤者 rewards: gold chest on the first kill each day (iron after), orange + title the first time. */
  private finishBoss2(f: BossFight) {
    const s = this.state;
    const first = !s.flags.boss2Kills;
    s.flags.boss2Kills = ((s.flags.boss2Kills as number) ?? 0) + 1;
    const chest = this.bossChest('boss2', first);
    const xp = bossPay(CONFIG.boss2.xp, first, s.flags.boss2DayN as number, s.level, EARLY_BOSS_LEVEL[2]);
    const gold = bossPay(CONFIG.boss2.gold, first, s.flags.boss2DayN as number, s.level, EARLY_BOSS_LEVEL[2]);
    const lv = addXp(s, xp);
    s.gold += gold;
    this.questFire('boss2');
    if (chest) this.gotChest({ kind: chest, ilvl: s.level });
    this.bossRedDrop(!!chest);
    if (first) {
      const o = makeItem(this.rng, s.level, 'orange');
      s.bag.push(o);
      s.flags.title = 'Preisbrecher';
    }
    (first ? sfx.firstKill : sfx.orange)();
    banner('吞秤者倒下了', first ? '首杀：传说装备 + 称号「Preisbrecher」' : chest === 'gold' ? '金箱' : chest ? '铁箱' : '今天的宝箱已领完');
    const lines: Line[] = first ? bossLines(BOSS2.outro, SYS) : [againLine(BOSS2.name)];
    lines.push({ who: SYS, text: `获得 ${xp} 经验、${gold} 金币${chest ? `和一个${chest === 'gold' ? '金' : '铁'}箱` : ''}。` });
    const after = () => {
      for (const l of lv.levels) this.onLevelUp(l);
      this.refresh();
      this.persist();
      this.nextChest();
    };
    say(lines, after);
    void f;
  }

  // ---- 0.7 + 0.8 · regions 4–12 (src/data/zones.ts, src/data/bossesLater.ts) --------------------------------------

  /** First steps into a region 4–12 town. */
  private enterLater(r: number) {
    const d = REGION_DEF[r];
    const s = this.state;
    if (!d || s.flags[`enteredArea${r}`]) return;
    s.flags[`enteredArea${r}`] = true;
    const cap = levelCapFor(s.flags);
    const lines: Line[] = d.enter.map((t) => ({ who: SYS, text: t }));
    if (cap < (r - 1) * 10 + 1) lines.push({ who: SYS, text: `【等级上限 ${cap}】这里的怪比你能到的等级高。先找考官过突破试炼。` });
    window.setTimeout(() => say(lines), 0);
  }

  /** A boss door. 蚀变 (rev 341): once a segment is open, its boss waits behind an old door (停摆的钟 at 铁轨镇's
   *  末班站台, 驳回书 in 租屋城's hall), offered next to the door's own boss. */
  private knockDoor(scene?: string) {
    const r = this.state.region;
    // A 蚀变 boss with a scene of its own (枯林之母 in 林底): that scene's button leads straight to it.
    const here = scene ? ERODE_DEFS.find((x) => x.scene === scene && erodeOpen(this.state, x.seg)) : undefined;
    if (here) return this.knockLater(here.seg);
    const own = () => (REGION_DEF[r] ? this.knockLater(r) : r === 3 ? this.knockRegion3() : r === 2 ? this.knockRegion2() : this.knock());
    const e = ERODE_DEFS.find((x) => x.bossRegion === r && !x.scene && erodeOpen(this.state, x.seg));
    if (!e) return own();
    const b = LATER_BOSS[e.seg]!;
    say([{ who: SYS, text: `门后有两种声音。一种是你熟悉的，一种是${e.zh}之后才有的。` }], undefined, [
      { label: `${e.doorAct}（${b.name}）`, act: () => this.knockLater(e.seg) },
      { label: '找原来的首领', act: own },
      { label: '先不去', act: () => undefined },
    ]);
  }

  /** 17 区揭示: once, at Ilse's workbench or before the region's boss (then the door opens after it). */
  reveal17(then?: () => void): boolean {
    const s = this.state;
    if (s.flags.reveal17) return false;
    s.flags.reveal17 = true;
    const seen = SYSTEM_TYPOS.filter((t) => s.flags[`enteredArea${t.region}`]).map((t) => t.region);
    this.persist();
    window.setTimeout(() => say(revealLines(seen), then), 0);
    return true;
  }

  /** The boss door of a region 4–12 or a 蚀变 segment (游戏设计 四: shows once 40% of its words are at least 半名). */
  private knockLater(r: number) {
    const s = this.state;
    if (r === 17 && !s.flags.reveal17 && s.level >= (LATER_BOSS[17]?.level ?? 0) && this.reveal17(() => this.knockLater(17))) return;
    const b = LATER_BOSS[r];
    const d = REGION_DEF[r] ?? ERODE_DEF[r];
    if (!b || !d) return;
    if (s.level < b.level) {
      say([{ who: d.doorZh, text: `门后有什么在等你。它还不想见你。（${b.level} 级）` }]);
      return;
    }
    // C1 regions and 蚀变④ add no words (rev 488): nothing to learn first, the door only waits for the level.
    const own = WORDS.filter((w) => w.region === r && w.family !== 'truhe');
    const share = own.length ? atLeastHalfShare(s, own) : 1;
    if (share < CONFIG.boss.halfNameShare && !this.dev) {
      say([{ who: d.doorZh, text: `门没动。这一区的词它还不认得你。（打赢过两次的词：${Math.round(share * 100)}% / ${Math.round(CONFIG.boss.halfNameShare * 100)}%）` }]);
      return;
    }
    const go = () =>
      say(
        bossLines(b.intro, b.name),
        () => {
          this.boss = startBoss(this.state, this.rng, 7, undefined, r);
          setBattleMusic(true, ERODE_DEF[r] && !REGION_DEF[r] ? 'erodedBoss' : 'boss');
          setPrompt(null);
          this.bossUI.open(this.boss);
        },
      );
    if (s.hp < maxHp(s) * 0.5) {
      say([{ who: SYS, text: '你身上的血不到一半。先回火边？' }], undefined, [
        { label: d.doorAct, act: go },
        { label: '先去休息', act: () => undefined },
      ]);
      return;
    }
    go();
  }

  /** Region 4–12 boss rewards, as 吞秤者 / 晚点之王: gold chest on the first kill each day (iron after), orange +
   *  title + one more gold chest the first time (Lucas 2026-11-25: replaces the sentence-skill pick); XP ≈ 30% of the
   *  boss level's level-up (游戏设计 五). */
  private finishLater(f: BossFight) {
    const s = this.state;
    const r = f.region!;
    const b = LATER_BOSS[r]!;
    const first = !s.flags[`boss${r}Kills`];
    s.flags[`boss${r}Kills`] = ((s.flags[`boss${r}Kills`] as number) ?? 0) + 1;
    const chest = this.bossChest(`boss${r}`, first);
    const xp = bossPay(laterBossXp(b.level), first, s.flags[`boss${r}DayN`] as number, s.level, b.level);
    const gold = bossPay(laterBossGold(b.level), first, s.flags[`boss${r}DayN`] as number, s.level, b.level);
    const lv = addXp(s, xp);
    s.gold += gold;
    if (chest) this.gotChest({ kind: chest, ilvl: s.level });
    this.bossRedDrop(!!chest);
    if (first) {
      const o = makeItem(this.rng, s.level, 'orange');
      s.bag.push(o);
      s.flags.title = b.title;
    }
    (first ? sfx.firstKill : sfx.orange)();
    banner(`${b.name}倒下了`, first ? `首杀：传说装备 + 称号「${b.title}」+ 金箱` : chest === 'gold' ? '金箱' : chest ? '铁箱' : '今天的宝箱已领完');
    const lines: Line[] = first ? bossLines(b.outro, SYS) : [againLine(b.name)];
    lines.push({ who: SYS, text: `获得 ${xp} 经验、${gold} 金币${chest ? `和一个${chest === 'gold' ? '金' : '铁'}箱` : ''}。` });
    // 18 区 Frau Weber 的选择 (Lucas 2026-11-26): once, after the first win over 审判者.
    if (first && r === 18 && !s.flags.weber18) {
      s.flags.weber18 = true;
      lines.push(...WEBER18.map((l) => (l.who === 'weber' ? { who: 'Frau Weber', text: `「${l.de}」\n（${l.text}）` } : { who: SYS, text: l.text })));
    }
    if (first) lines.push(...this.afterBossLines(r));
    const after = () => {
      for (const l of lv.levels) this.onLevelUp(l);
      this.refresh();
      this.persist();
      this.nextChest();
    };
    say(lines, after);
  }

  /** What opens when boss `r` falls for the first time: a 蚀变 segment (7 → 蚀变①, 10 → 蚀变②) or the road on. */
  private afterBossLines(r: number): Line[] {
    const e = ERODE_DEFS.find((x) => x.after === r);
    if (e) return e.open.map((text) => ({ who: SYS, text }));
    const road = SCENES.find((sc) => sc.openFlag === `boss${r}Kills` && sc.gate);
    if (!road) return [];
    const to = AREAS.find((a) => a.region === road.gate);
    const via = REGION_DEF[road.region] ? `（${REGION_DEF[road.region]!.zh}第三片野外里）` : '';
    return [{ who: SYS, text: `去${to?.zh ?? '下一区'}的路开了：${road.zh}${via}。` }];
  }

  /** A2 (80) and B1 (120) 突破试炼: the A1 format on this stage's words (游戏设计 七). */
  private stageExam(stage: Stage) {
    say([
      { who: '考官', text: `「Die Prüfung ${stage}. Hören, Lesen, Schreiben, Grammatik.」听、读、写、语法，各八题。` },
      { who: SYS, text: trialRules(stage) },
    ], () => this.panels.showExam(startExam(this.state, Math.random, stage)));
  }

  private stageExamDone(stage: Stage) {
    const s = this.state;
    if (stagePassed(s.flags, stage)) return;
    s.flags[stagePassFlag(stage)] = true;
    s.flags.title = STAGE_DEF[stage].title;
    banner(`${stage} 突破试炼通过`, `称号「${STAGE_DEF[stage].title}」`);
    // XP kept at the cap (up to one level) now counts.
    const lv = addXp(s, 0);
    say([
      { who: '考官', text: '「Bestanden.」章盖好了。' },
      { who: SYS, text: stage === 'B2' ? `【B2 突破】等级上限升到 ${levelCapFor(s.flags)}。从这里开始是 C1：不再有新词，只用你学过的词。` : `【${stage} 突破】等级上限升到 ${levelCapFor(s.flags)}。` },
    ], () => {
      for (const l of lv.levels) this.onLevelUp(l);
      this.refresh();
      this.persist();
    });
  }

  /** 试玩 12-09 #3 (Lucas 按推荐): this region's boss door would open now and its boss was never beaten — the scene
   *  panel then points at the door instead of leaving the player to find it on the map. */
  bossDoorReady(r: number): boolean {
    const s = this.state;
    if (r === 1) return has(s.level, 'boss') && !s.flags.bossKills && atLeastHalfShare(s, this.regionWords()) >= CONFIG.boss.halfNameShare;
    if (r === 2) return has(s.level, 'boss2') && !s.flags.boss2Kills;
    if (r === 3) return has(s.level, 'boss3') && !s.flags.boss3Kills;
    const b = LATER_BOSS[r];
    if (!b || !REGION_DEF[r] || s.level < b.level || s.flags[`boss${r}Kills`]) return false;
    const own = WORDS.filter((w) => w.region === r && w.family !== 'truhe');
    return (own.length ? atLeastHalfShare(s, own) : 1) >= CONFIG.boss.halfNameShare;
  }

  regionWords(): Word[] {
    return [...zoneWords('echogasse'), ...zoneWords('schilderstrasse'), ...zoneWords('aschehof')];
  }

  private knock() {
    const s = this.state;
    if (s.flags.bossKills && s.level >= CONFIG.region2Level) {
      say([{ who: '门', text: '门开着。后面不是屋子，是一条集市街。有面包的味道。' }], undefined, [
        { label: '穿过门去面包集市', act: () => this.travel(2) },
        { label: '再和无名的邻居打一场', act: () => this.knockBoss() },
        { label: '先不去', act: () => undefined },
      ]);
      return;
    }
    this.knockBoss();
  }

  private knockBoss() {
    const s = this.state;
    if (!has(s.level, 'boss')) {
      say([{ who: '门', text: '门后有东西在呼吸。（8 级）' }]);
      return;
    }
    const share = atLeastHalfShare(s, this.regionWords());
    if (share < CONFIG.boss.halfNameShare && !this.dev) {
      say([{ who: '门', text: `门没动。它还不认得你。（这片街区打赢过两次的词：${Math.round(share * 100)}% / ${Math.round(CONFIG.boss.halfNameShare * 100)}%）` }]);
      return;
    }
    if (s.hp < maxHp(s) * 0.5) {
      say([{ who: SYS, text: '你身上的血不到一半。先回火边？' }], undefined, [
        { label: '直接敲门', act: () => this.openBoss() },
        { label: '先去休息', act: () => undefined },
      ]);
      return;
    }
    this.openBoss();
  }

  private openBoss() {
    say(
      bossLines(this.state.flags.bossKills ? BOSS.introAgain : BOSS.intro, BOSS.name),
      () => {
        this.boss = startBoss(this.state, this.rng);
        setBattleMusic(true, 'boss');
        setPrompt(null);
        this.bossUI.open(this.boss);
      },
    );
  }

  answerBoss(input: string, timedOut: boolean) {
    const qid = this.boss!.current.id;
    const v = answerBoss(this.state, this.boss!, input, this.rng, timedOut);
    // 首领战标出考哪几条 / 一份掌握度 (Lucas 2026-12-10 选 11、12): the question's entry, on the fight's tally and the book.
    const entry = bossTally(this.boss!, qid, v, timedOut);
    if (entry) noteBook(this.state, entry, v.ok);
    (v.ok ? sfx.correct : sfx.wrong)();
    const log = todayLog(this.state);
    if (v.ok) log.correct += 1;
    else log.wrong += 1;
    this.refresh();
    return v;
  }

  /** 套装最高档 (111, 原红装) from any boss kill; 套装 (101) from one that gives a chest: a set piece of this region. */
  private bossRedDrop(chest: boolean): void {
    const s = this.state;
    const red = bossRed(s, this.rng);
    const piece = red ?? (chest ? rollSetDrop(s, s.region ?? 1, this.rng) : null);
    if (!piece) return;
    s.bag.push(piece);
    sfx.orange();
    banner(red ? '套装最高档' : '套装', piece.name);
  }

  finishBoss(): void {
    const s = this.state;
    const f = this.boss!;
    this.bossUI.close();
    setBattleMusic(false);
    this.boss = null;
    // 今日三件事: a region boss won (4 Lina, 5 Weber, 6 identify are story fights, not bosses).
    if (f.outcome === 'win' && ![4, 5, 6].includes(f.which as number)) window.setTimeout(() => this.dailySpecialTick('boss'), 1500);
    // 1.0.11 试玩: a lost region 4–12 / 蚀变 boss (which 7) falls through to the usual death below (it left you at 0 HP).
    if (f.which === 7 && f.outcome === 'win') {
      this.finishLater(f);
    } else if (f.which === 6) {
      this.finishIdentify(f);
    } else if (f.which === 5) {
      this.finishWeber(f);
    } else if (f.which === 4) {
      this.finishLina(f);
    } else if (f.outcome === 'win' && f.which === 3) {
      this.finishBoss3();
    } else if (f.outcome === 'win' && f.which === 2) {
      this.finishBoss2(f);
    } else if (f.outcome === 'win') {
      const first = !s.flags.bossKills;
      s.flags.bossKills = ((s.flags.bossKills as number) ?? 0) + 1;
      const chest = this.bossChest('boss', first);
      const dailyFirst = chest === 'gold';
      const xp = bossPay(CONFIG.xp.boss, first, s.flags.bossDayN as number, s.level, EARLY_BOSS_LEVEL[1]);
      const gold = bossPay(120, first, s.flags.bossDayN as number, s.level, EARLY_BOSS_LEVEL[1]);
      const lv = addXp(s, xp);
      s.gold += gold;
      // 金箱 (first kill only): ≥1 purple and an orange. Then an iron chest for the day's first 3 kills.
      const drops = dailyFirst
        ? [makeItem(this.rng, 9, 'purple'), makeItem(this.rng, 9, 'green'), makeItem(this.rng, 9, this.rng() < 0.3 ? 'purple' : 'green')]
        : chest === 'iron'
          ? [makeItem(this.rng, 9, 'green')]
          : [];
      if (first) drops.unshift(makeItem(this.rng, 9, 'orange'));
      const red = bossRed(s, this.rng);
      if (red) drops.unshift(red);
      s.bag.push(...drops);
      (first ? sfx.firstKill : sfx.orange)();
      banner('首领被唤醒', first ? '首杀：传说装备 + 称号「被记住的人」' : dailyFirst ? '金箱' : chest ? '铁箱' : '今天的宝箱已领完');
      const lines: Line[] = bossLines(first ? BOSS.outro : BOSS.outroAgain, SYS);
      lines.push({ who: SYS, text: `获得 ${xp} 经验、${gold} 金币和 ${drops.length} 件装备（按 C 查看）。` });
      const after = () => {
        for (const l of lv.levels) this.onLevelUp(l);
        this.refresh();
        this.persist();
      };
      say(lines, after);
    } else {
      sfx.death();
      s.hp = maxHp(s);
      this.scene.teleportToBonfire();
      const miss = f.misses.slice(-3).map((m) => ({ who: '回顾', text: `它问「${m.asked}」——可以答：${m.model}` }));
      say([{ who: SYS, text: '它不听了。你在火边醒来。它问的事不会变，问法会变。' }, ...miss]);
    }
    this.scene.restyleAll();
    this.refresh();
    this.persist();
  }

  // ---- Gear -----------------------------------------------------------------------------

  equip(id: string): void {
    const s = this.state;
    const i = s.bag.findIndex((x) => x.id === id);
    if (i < 0) return;
    const it = s.bag[i];
    const old = s.equipped[it.slot];
    s.bag.splice(i, 1);
    if (old) s.bag.push(old);
    s.equipped[it.slot] = it;
    s.hp = Math.min(s.hp, maxHp(s));
    sfx.ui();
    this.panels.render();
    this.refresh();
    this.nextChest(); // (a new 大词条 is explained once the panel is closed)
  }

  unequip(slot: Slot): void {
    const s = this.state;
    const it = s.equipped[slot];
    if (!it || s.bag.length >= CONFIG.loot.bagSize) return;
    delete s.equipped[slot];
    s.bag.push(it);
    s.hp = Math.min(s.hp, maxHp(s));
    this.panels.render();
    this.refresh();
  }

  discard(id: string): void {
    this.state.bag = this.state.bag.filter((x) => x.id !== id);
    this.panels.render();
  }

  /** 重铸石 (1.0.121): what its page (ui/reforgePage.ts) needs from the game besides drawing. */
  readonly reforge = {
    read: (t: StoneTask, input: string, open: Reading) => this.readOpen({ whole: t.whole, answer: t.whole.answer }, input, open, stoneWords(t)),
    sound: { right: () => sfx.correct(), wrong: () => sfx.wrong(), take: () => sfx.loot() },
    changed: () => {
      this.state.hp = Math.min(this.state.hp, maxHp(this.state));
      this.refresh();
      this.persist();
      this.nextChest();
    },
  };

  // ---- Saves ---------------------------------------------------------------------------------

  exportSave(): void {
    const blob = new Blob([exportJson(this.state)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `wortklinge-${this.state.name}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('存档已导出');
  }

  importSave(text: string): void {
    const r = checkImport(text);
    if (!r.ok) return toast(r.why);
    // A plain confirm guards an irreversible overwrite (审查 A4).
    if (!window.confirm(importPrompt(r.s, this.state))) return;
    if (!replaceSave(r.s, playUid())) return toast('没导入成：这个浏览器的存储空间不够。当前存档没有变。', 'bad');
    location.reload();
  }

  // ---- Menu & keys -----------------------------------------------------------------------------

  private menuSig = '';

  /** What the menu shows: by level (menu.ts), and in the first minute only 设置 and 帮助. */
  private menuNow(): string {
    return `${menuFor(this.state.level, this.firstMinute()).map((m) => m.id)}`;
  }

  /** 开场 (1.0.108, 界面减法版 8): until the first monster is beaten there is the map, the talk, your bars and the next step;
   *  the scene panel, the counters, the log and the rest of the menu come after it. Walking off from the fire ends it too:
   *  nobody is held there. */
  private firstMinute(): boolean {
    const s = this.state;
    return !s.flags.brotDone && s.level <= 1 && !s.stats.kills && (s.region ?? 1) === 1 && !!this.scene?.nodes?.here?.bonfire;
  }

  private showOpening(): void {
    const on = this.firstMinute();
    const c = document.body.classList;
    if (on === c.contains('opening')) return;
    c.toggle('opening', on);
    if (on || !this.scene) return;
    // The rest of the screen arrives together, once.
    c.add('opened');
    window.setTimeout(() => c.remove('opened'), 700);
    this.scene.nodes?.draw();
  }

  renderMenu(): void {
    const menu = $('menu');
    menu.replaceChildren();
    this.menuSig = this.menuNow();
    // UI 2.0 像素图标栏 (1.0.81): each entry is a pixel icon over a two-character name, its key on a small corner
    // badge; the full name and key are in the tooltip. data-k stays (技能's 「新」 dot finds its button by it).
    for (const m of menuFor(this.state.level, this.firstMinute())) {
      menu.append(
        h(
          'button.btn.panel.mi',
          { 'data-k': m.id, title: m.key ? `${m.zh}（${m.key}）` : m.zh, onclick: () => this.panels.toggle(m.id) },
          pxIcon(m.icon, 24),
          h('span.mi-t', m.zh),
          m.key ? h('kbd.mi-k', m.key) : '',
        ),
      );
    }
    const btn = (label: string, act: () => void) => menu.append(h('button.btn.panel', { title: label, onclick: act }, label));
    if (this.dev) {
      btn('+1 天', () => this.devSkip(24));
      btn('+1 级', () => {
        const lv = addXp(this.state, xpToNext(this.state.level) - this.state.xp);
        for (const l of lv.levels) this.onLevelUp(l);
        this.refresh();
      });
      btn('刷新怪', () => this.scene.spawnAll());
    }
  }

  devSkip(hours: number): void {
    this.state.timeOffset += hours * 3600_000;
    rollDay(this.state);
    this.scene.spawnAll();
    toast(`时间前进 ${hours} 小时`);
    this.refresh();
  }

  private onKey(e: KeyboardEvent) {
    if (!$('title').hidden) return;
    // 三角度体检 4 (1.0.88): a dialog over a fight (the elite lesson, a story note) turns its page with Enter first;
    // the fight underneath used to take the key, so only a click went on.
    if (dialogOpen() && e.key === 'Enter' && !e.isComposing && !dialogHasChoices() && (this.battle || this.boss)) {
      e.preventDefault();
      if (e.repeat) return; // a held one (it ended the last fight) reads no page
      advance();
      this.battleUI.uncover();
      return;
    }
    if (this.bossUI.onKey(e)) return;
    if (this.battleUI.onKey(e)) return;
    if (dialogOpen() && !isTyping()) {
      if ((e.key === 'Enter' || e.key === ' ') && !dialogHasChoices()) {
        e.preventDefault();
        advance();
      }
      return;
    }
    // Esc closes a panel even while its text box has focus (先不教 Esc / 先不写 Esc / 放弃 Esc), but not mid-IME.
    if (e.key === 'Escape' && this.panels.open && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      this.panels.leave();
      return;
    }
    // 语法树 (考纲对照, Lucas 2026-12-10): 「/」 in the grammar book jumps to its search box.
    if (e.key === '/' && this.panels.open === 'rules' && !isTyping()) {
      const box = document.querySelector<HTMLInputElement>('.rb-search');
      if (box) {
        e.preventDefault();
        box.focus();
        return;
      }
    }
    if (isTyping()) return;
    if (this.battle || this.boss) return;
    const k = e.key.toLowerCase();
    if (k === 'c' || k === 'i') this.panels.toggle('hero');
    else if (k === 'b') this.panels.toggle('words'); // 1.0.43: 图鉴 merged into 单词本; B still works
    else if (k === 'n') this.panels.toggle('words');
    // 1.0.12 试玩 #76: T / J only where the menu shows 技能 / 任务.
    else if (k === 't' && this.state.level >= CONFIG.region2Level) this.panels.toggle('talents');
    else if (k === 'j') this.panels.toggle('quests');
    else if (k === 'g') this.panels.toggle('rules');
    else if (k === 'h') this.panels.toggle('help');
    // First interaction unlocks audio in browsers.
    initAudio(this.state.settings.music, this.state.settings.sfx);
  }
}

export function freshState(name: string, origin: string): GameState {
  return newGame(name, origin);
}

/** 1.0.12 试玩 55/96: boss intro/outro lines. A 「系统：」 line is said by the system, without the prefix shown twice. */
function bossLines(texts: string[], who: string): Line[] {
  return texts.map((t) => (t.startsWith('系统：') ? { who: SYS, text: t.slice(3) } : { who, text: t }));
}

/** 1.0.12 试玩 20: a replay ends without the first-kill story. */
const againLine = (name: string): Line => ({ who: SYS, text: `${name}又倒下了。它换了问法，你还是答上来了。` });

function aiErrorZh(e: string): string {
  return e === 'offline' ? OFFLINE_AI : e === 'quota' ? '今天的 AI 批改次数用完了，明天再来。' : e === 'login' ? '登录过期了，重新登录后再来。' : e === 'model' ? 'AI 暂时不可用，稍后再试。' : '连不上 AI，稍后再试。';
}

/** 1.0.28: the level-up lines folded into one dialog page (a single line stays as it is). */
export function levelCard(level: number, lines: Line[]): Line[] {
  if (lines.length <= 1) return lines;
  const news = lines.filter((l) => l.who === SYS && l.text.startsWith('【新能力】')).map((l) => `· ${l.text.slice('【新能力】'.length)}`);
  const rest = lines.filter((l) => !(l.who === SYS && l.text.startsWith('【新能力】'))).map((l) => (l.who === SYS ? `· ${l.text}` : `${l.who}：${l.text}`));
  const head = news.length ? `Lv ${level} · ${news.length} 项新能力` : `Lv ${level}`;
  return [{ who: SYS, text: [head, ...news, ...(rest.length ? ['', ...rest] : [])].join('\n') }];
}
