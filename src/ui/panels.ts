import { monsterCanvas, wordArt } from '../game/monsterArt';
import { pxIcon, sayButton, type PxIcon } from './pixelIcons';
import { aiEssay, AI_TUTOR, knownWords, type EssayGrade } from '../net/aiTutor';
import { entryBrief, rulesBoard, type RulesKind } from './rulesBoard';
import { ENTRY_DEFS as BOOK_DEFS } from '../data/rulesBookDefs';
import { loadPron, MODEL_MB, pronForget, pronStatus } from './phoneme';
import { heroIcon, icon, SLOT_TILE, portrait } from './icons';
import { DEFAULT_LOOK } from '../core/look';
import { CONFIG, xpToNext } from '../core/config';
import { levelCapFor, STAGE_DEF, type Stage } from '../core/stages';
import { studySeries, studyTotals } from '../core/studyLog';
import { KEEP, keepRows } from '../core/keep';
import { fxOn, fxTwin } from '../core/gearfx';
import { FX, FX_IDS, fxName, fxText, isWeapon } from '../core/gearlines';
import { AFFIX_ZH, itemScore, LEGENDARY, mainStatText, PHONES_PER_TIER, QUALITY_ZH, requiredLevel, SLOT_ZH, WEAPON_AFFIX } from '../core/loot';
import { cutStatus, gapZh, isDense, kindOf, setDense, stageOf } from '../core/srs';
import { affinityOf, attack, critChance, dayKey, gearRegion, maxHp, now } from '../core/state';
import { FORGE, setChange, setDef, setText, shardBalance } from '../core/forge';
import { setCounts } from '../core/sets';
import type { AffixKey, FxId, Item, Slot, Word, WordProgress } from '../core/types';
import { has, UNLOCK } from '../core/unlocks';
import { BLIND_FROM, blindBoxes, boxLabel, boxPrice, buyBox } from '../core/blindbox';
import { FAMILIES } from '../data/families';
import { loadout, owned, POOL, slotCount } from '../core/skillPool';
import { missesFrom, phraseCards, splitSentenceZh, type Question } from '../core/combat';
import { GEM, gemText } from '../core/gems';
import { CHARM, CHARM_BY_ID, equipCharm, equippedCharms, SLANG } from '../core/charms';
import { SAYINGS, SAYING_CFG } from '../data/sayings';
import { MASTERY, masteryFree, masteryIn, masteryPts, spendMastery, type MasteryTrack } from '../core/mastery';
import { canLight, lightStar, litStars, STARS, STARS_FROM, starsPassed, TALENT_FROM_LEVEL } from '../core/classes';
import { skillCards, talentSky } from './talentSky';
import { gramMap } from './gramMap';
import { finishStarTrial, starTrial, STAR_ENTRY, STAR_TRIAL } from '../core/stars';
import { gramDot, gramDotLabel } from './gramDot';
import type { RestSummary } from '../core/restSummary';
import { EXAMPLES, parse } from '../core/cloze';
import { fullForm, fullFormLong, genderOf, reflNote, hasArticleQuestion, WORD_BY_ID, WORDS, zhWithPos } from '../data/words';
import type { Controller } from '../game/controller';
import { $, autoGrow, clear, h, isTyping, umlautButtons } from './dom';
import { artMark, nounEl } from './noun';
import { BREAK, examParts, examPassed, PART_ZH, type Exam } from '../core/breakthrough';
import { BATCH_ZH, pendingScenes, regionLeft, screenBatches, screenPool, type ScreenRun } from '../core/screen';
import { campTotal, newGram, type CampRun } from '../core/campCheck';
import { bandRange, levelFor, PLACE, PLACE_CAP, regionFor, topPassed, type PickBoard, type PlaceRun } from '../core/placement';
import { chestName, isEliteChest, type ChestResult, type HeldChest } from '../core/chest';
import { chestPicture, lockRule, lockSays, lootLine, noItemLine, playChest, stoneRow } from './chestFx';
import { favour, FAVOUR, QUESTS, type QuestId } from '../core/quests';
import { canCheck, chapterOf, chapterTasks, currentItem, currentTask, isDone, placedPast, isMust, MAIN, MAIN_TASKS, mainTaskOfScene, taskMinutes, taskProgress, upcoming, type MainRun } from '../core/mainline';
import { MAIN_CHAPTERS, type MainTask } from '../data/mainline';
import { gramPageFor } from './rulesGrammar';
import { STATE_ZH, bookState, entryForSys, weakEntries } from '../core/gram/bookStat';
import { bandRange as trialBand, TRIAL_WRITE, trialReport, wordCount, writingLacks } from '../core/gram/trialReport';
import { BAND_COLOR_ZH, BAND_TITLE, bandProgress } from '../core/gram/bands';
import { noteWriting } from '../core/gram/writeTag';
import { entryById } from './rulesBook';
import type { GramSys } from '../core/gram/task';
import { bothArticles, pluralsOf } from '../core/bothRight';
import { gradeTyped } from '../core/grading';
import { DEF_LANG_ZH, defDe, defHintLine, defLangOf, defTier, hidesZh, letterHint, meaningLine, meaningShort, SYN_NOTE, synonymHit, type DefLang } from '../core/dedef';
import { recordAnswer, reviewedByWriting } from '../core/srs';
import { onlineNicks, track } from '../net/social';
import { BOARD, cefrName, cefrStat, localBoard, type BoardKind } from '../core/board';
import { cloud, cloudHeld, leaderboard, loadProfile, mustChangePassword, push, setNickname, signOut, type BoardRow } from '../net/cloud';
import { loginView } from './account';
import { banner, toast } from './feedback';
import { THING_KEY } from '../game/panelKeys';
import { ACHIEVEMENTS, NOTES } from '../data/achievements';
import { canListen, lastConfidence, listening, listenOnce } from './listen';
import { clarity, shadowOk } from '../core/shadow';
import { DIARY, DIARY_WRITER, type DiaryBlank } from '../data/diary';
import { AREAS, SCENE_BY_ID } from '../data/world';
import { archive, isRead, LETTER_BY_ID } from '../core/letters';
import { inbox } from '../core/post';
import { blanksOf, checkBlank, DIARY_MISSES, DIARY_XP, lineText, pageLines, pageNo, pageRegion, pageState } from '../core/diary';
import { MENU, MENU_BY_ID, menuFor, type MenuId } from './menu';
import { answerBox, answerSheet, askRows, doneRows, nextKey, pickRows, wordAnswer, wordHint } from './sheet';
import { gramMark } from './gramMark';
import { lookPicker, ORIGINS, originPicker } from './title';
import { CONSUMABLE, cap as itemCap, count as itemCount, itemPrice, type Consumable } from '../core/items';
import { matchRows, mergeImport, readTable } from '../core/wordImport';
import { checkJournal, type JournalHint } from '../core/journal';
import { ensureShop, price, refreshCost, sellPrice, SLOT_NOUN } from '../core/shop';
import { buyPattern, saidPrice, saidSellPrice, SELL_PATTERN, type ShopVerdict } from '../core/shopTalk';
import { solveBody, solveTitle, type SolveView } from './solveUi';
import { replyBox } from './replyBox';
import { HEAR_FIRST } from './saidLine';
import { talkPage, type TalkPage } from './talkPage';
import { canReforge, lineAt, lineZh, REFORGE, spotsOf, stones, waiting, type Spot } from '../core/reforge';
import { ReforgePage } from './reforgePage';
import { askEl, essayPage, markedText, marksEl, saidEl, type EssayActs, type EssayPage } from './essayPage';
import { essayLine, marksOf, sameText, tooShort } from '../core/essay';
import { wholeNote } from '../core/whole';
import { KIND_ZH, type EssayAsk } from '../data/essayTasks';
import { regionSolveList, shopFactor } from '../core/solve';

export type PanelName = 'hero' | 'talents' | 'quests' | 'codex' | 'words' | 'data' | 'account' | 'settings' | 'help' | 'shop' | 'chest' | 'quiz' | 'screen' | 'bigmap' | 'diary' | 'ask' | 'talk' | 'essay' | 'exam' | 'journal' | 'place' | 'letter' | 'gram' | 'rules' | 'camp' | 'rest' | 'mainrun' | 'solve' | 'today' | 'reforge';

/** UI 到 7 分 (1.0.90): the pixel icon of each tab (the same icons as the top menu). */

export class Panels {
  open: PanelName | null = null;
  private lastRendered: PanelName | null = null;
  /** 单词本 ★: only the 学习主线 必会词 (游戏设计 学习主线). */

  constructor(private ctrl: Controller) {
    cloud.onChange = () => {
      if (this.open === 'account') this.render();
    };
    // 日记残页: hold S to read the current line (release ends it; battle.ts stops the hold on keyup).
    window.addEventListener('keydown', (e) => this.examKey(e));
    window.addEventListener('keydown', (e) => this.mainKey(e));
    window.addEventListener('keydown', (e) => this.campKey(e));
    window.addEventListener('keydown', (e) => this.reforgeKey(e));
    window.addEventListener('keydown', (e) => {
      if (this.open !== 'diary' || e.repeat || e.key.toLowerCase() !== 's' || document.activeElement?.tagName === 'INPUT') return;
      e.preventDefault();
      void this.diaryReadLine();
    });
  }

  private bigmap: HTMLElement | null = null;
  /** 告示牌「德语小规律」: which section opens (the board at 余烬营地 opens der/die/das; the menu tab keeps the last). */
  private rulesStart: { kind: RulesKind; page?: string } = { kind: 'book' };

  /** 告示牌 (Lucas 2026-11-28): der/die/das and pronunciation rules. */
  showRules(kind: RulesKind = 'book', page?: string): void {
    this.rulesStart = { kind, page };
    this.show('rules');
  }

  /** 大地图 (0.5): the body comes from the scene map. */
  showBigMap(body: HTMLElement): void {
    this.bigmap = body;
    this.show('bigmap');
  }

  /** The panel pops in when it opens; an answer, a tab or a filter inside it only changes what it says (1.0.108). */
  private popIn = false;

  show(name: PanelName): void {
    hideTip();
    if (name !== 'reforge') this.reforge?.pause();
    this.popIn = $('modal').hidden;
    this.open = name;
    this.dropAsk = null;
    this.render();
    $('modal').hidden = false;
  }

  /** Esc, and the examiner's 「离开 Esc」: leaving a round of 筛选 shows its small summary first, in the same panel. */
  leave(): void {
    if (this.open === 'reforge') return this.reforge!.back();
    const run = this.open === 'screen' ? this.screen : null;
    if (run && !run.over && (run.cut.length || run.skipped || run.wrong)) {
      run.over = true;
      this.render();
    } else this.close();
  }

  close(): void {
    hideTip();
    this.reforge?.pause();
    let after: (() => void) | null = this.open === 'chest' ? () => this.ctrl.chestClosed() : null;
    if (this.open === 'rest' && this.restCard) {
      const done = this.restCard.done;
      this.restCard = null;
      window.setTimeout(done, 0);
    }
    this.screen = null;
    this.camp = null;
    if (this.open === 'place' && this.place) {
      // Closing mid-test keeps what was answered (it only ever raises the level).
      const run = this.place.run;
      const daily = this.place.daily;
      const go = !!this.place.go;
      const paused = !!this.place.paused;
      this.place = null;
      // 三角度体检 1 (1.0.88): 「先去打怪，回头接着测」 keeps the run in the save and applies nothing yet.
      window.setTimeout(() => (paused ? this.ctrl.placePaused() : this.ctrl.placeClosed(run, daily, go)), 0);
    }
    if (this.open === 'exam' && this.exam) {
      const e = this.exam;
      this.exam = null;
      this.examWriting = null;
      if (e.over) window.setTimeout(() => this.ctrl.examDone(e), 0);
    }
    if (this.open === 'ask' && this.asking) {
      // Closing without answering counts as an empty answer, so the caller always continues.
      const a = this.asking;
      this.asking = null;
      window.setTimeout(() => a.onAnswer(''), 0);
    }
    if (this.open === 'talk' && this.talking) {
      const t = this.talking;
      this.talking = null;
      t.asking = !t.over; // from now on, before the question is even up: what comes in waits
      window.setTimeout(() => (t.over ? t.over.then?.() : t.onLeave()), 0);
    }
    if (this.open === 'essay' && this.essaying) {
      const { away } = this.essaying;
      this.essaying = null;
      window.setTimeout(away, 0);
    }
    if (this.open === 'journal' && this.journalState) {
      // 审核 1.0.10: closing an unsaved entry keeps the draft (per session, for the same words).
      const j = this.journalState;
      this.journalDraft = j.saved === null && j.text.trim() ? { key: journalKey(j.words), text: j.text } : null;
      this.journalState = null;
    }
    if (this.open === 'letter') this.letter = null;
    if (this.open === 'solve') this.solveView = null;
    if (this.open === 'quiz' && this.quiz) {
      const q = this.quiz;
      this.quiz = null;
      if (!q.queue.length) window.setTimeout(() => q.onDone(), 0);
    }
    if (after && this.chest && !this.chest.result) {
      // Closing an unopened chest opens it without the lock bonus. 1.0.117: it is shown opening too (it used to slip
      // the items into the bag without a word); the next chest waits until it is over.
      const c = this.chest;
      const r = this.ctrl.openLockedChest(c.chest, c.word, null);
      // Gear that can still be given up for the 言石 (62+): the page with that button comes after all.
      const then = () => (r.swap ? this.showChest({ ...c, result: r, plain: true }) : this.ctrl.chestClosed());
      if (this.ctrl.state.settings.chestAnim !== false) after = () => this.playChest(c.chest, r, chestName(c.chest), then);
      else {
        banner(chestName(c.chest), [...r.items.map((it) => it.name), lootLine(r), noItemLine(c.chest.kind, r)].filter(Boolean).join('、'));
        after = then;
      }
    }
    this.chest = null;
    this.open = null;
    $('modal').hidden = true;
    this.ctrl.persist();
    after?.();
  }

  toggle(name: PanelName): void {
    if (this.open === name) this.close();
    else if (this.ctrl.battle || this.ctrl.boss) toast('战斗中不能打开菜单，打完再看'); // 1.0.11 试玩 9
    else this.show(name);
  }

  render(): void {
    hideTip();
    if (!this.open) return;
    const el = $('modal');
    // Re-rendering the same tab (点亮 a talent, 带上 a skill) keeps the scroll position.
    const keepTop = this.open === 'talents' && this.lastRendered === 'talents' ? ((el.querySelector('.panel') as HTMLElement | null)?.scrollTop ?? 0) : 0;
    this.lastRendered = this.open;
    const panel = h(this.popIn ? 'div.panel' : 'div.panel.still');
    this.popIn = false;
    if (this.open === 'chest' && this.chest) {
      panel.append(h('h2', h('span', chestName(this.chest.chest)), h('button.btn.ghost', { onclick: () => this.close() }, this.chest.result ? '收下 Esc' : '直接打开 Esc')), this.chestBody());
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('input.lock') as HTMLInputElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'mainrun' && this.mainRun) {
      const run = this.mainRun;
      const tk = MAIN_TASKS.find((x) => x.id === run.task)!;
      panel.append(h('h2', h('span', `${run.mode === 'check' ? '直接验收' : run.mode === 'talk' ? '章末对话' : '收尾'} · ${tk.zh.split('：')[0]}`), h('button.btn.ghost', { onclick: () => this.close() }, '先不做 Esc')), this.mainRunBody());
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('textarea.duel, button.duel-next, button.ml-opt') as HTMLElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'solve' && this.solveView) {
      const v = this.solveView;
      panel.append(
        h('h2', h('span', solveTitle(v)), h('button.btn.ghost', { onclick: () => this.close() }, '先不做 Esc')),
        solveBody(v, {
          render: () => this.render(),
          close: () => this.close(),
          level: this.ctrl.state.level,
          settings: this.ctrl.state.settings,
          speak: (de, onEnd) => this.ctrl.speak(de, undefined, onEnd),
          finish: (id, tier, plus) => {
            this.close();
            this.ctrl.solveFinish(id, tier, plus);
          },
          go: (id, zh) => {
            this.close();
            this.ctrl.solveGo(id, zh);
          },
        }),
      );
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('textarea.duel, button.duel-next, button.ml-opt') as HTMLElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'camp' && this.camp) {
      panel.append(h('h2', h('span', '复习 · 守火人'), h('button.btn.ghost', { onclick: () => this.close() }, '离开 Esc')), this.campBody());
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('input.duel, button.duel-next') as HTMLElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'screen' && this.screen) {
      // 1.0.46: the rules sit behind 「?」 (like the 1.0.45 board); the prompt and the input are the main area.
      const q = h(`button.btn.tiny.lb-q.scr-q${this.screenHelp ? '.on' : ''}`, { title: '规则', onclick: () => { this.screenHelp = !this.screenHelp; this.render(); } }, '?');
      panel.classList.add('screen-panel');
      panel.append(h('h2', h('span.scr-title', '筛选 · 考官', q), h('button.btn.ghost', { onclick: () => this.leave() }, '离开 Esc')), this.screenBody());
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('input.duel, button.duel-next') as HTMLElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'gram') {
      // 语法秘境 (1.0.10, Lucas 「秘境」方案 1): three towers and a path of floors, see src/ui/gramMap.ts.
      panel.append(h('h2', h('span', '语法秘境'), h('button.btn.ghost', { onclick: () => this.close() }, '先不进 Esc')), gramMap(this.ctrl.state, (k, f) => { this.close(); this.ctrl.startGramRun(k, f); }));
      clear(el).append(panel);
      el.onclick = (e) => {
        if (e.target === el) this.close();
      };
      return;
    }
    if (this.open === 'place' && this.place) {
      const pl = this.place;
      const title = pl.daily ? '分级考核 · 考官' : '入学测试';
      const btn = pl.run?.outcome ? '出发 Esc' : pl.run ? '结束测试 Esc' : '先不测了 Esc';
      const pause = pl.run && !pl.run.outcome && !pl.daily && !pl.run.over ? h('button.btn.ghost', { onclick: () => { pl.paused = true; this.close(); }, title: '已答的题存着，回头找考官接着测' }, '先去打怪，回头接着测') : '';
      panel.append(h('h2', h('span', title), h('span', pause, ' ', h('button.btn.ghost', { onclick: () => this.close() }, btn))), this.placeBody());
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('input.duel, button.duel-next') as HTMLElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'exam' && this.exam) {
      panel.append(h('h2', h('span', `${this.exam.stage ?? 'A1'} 突破试炼 · 考官`), h('button.btn.ghost', { onclick: () => this.close() }, this.exam.over ? '离开 Esc' : '放弃 Esc')), this.examBody());
      clear(el).append(panel);
      el.onclick = null;
      // 1.0.12 试玩 26: only a text box gets the focus; a choice is picked with 1–4 or a click, never by a stray Enter.
      window.setTimeout(() => (el.querySelector('input.exam, textarea.exam, button.duel-next') as HTMLElement | null)?.focus({ preventScroll: true }), 0);
      return;
    }
    if (this.open === 'ask' && this.asking) {
      const a = this.asking;
      const box = replyBox({
        state: this.ctrl.state,
        multi: a.multi,
        voice: a.voice,
        onEsc: () => this.close(),
        onSend: (text, spoken) => {
          this.asking = null;
          this.close();
          a.onAnswer(text, spoken);
        },
      });
      panel.append(h('h2', h('span', a.title), h('button.btn.ghost', { onclick: () => this.close() }, '不回答 Esc')), h('p', { style: 'white-space:pre-line' }, a.prompt), box.el);
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => box.input.focus(), 0);
      return;
    }
    if (this.open === 'talk' && this.talking) {
      const t = this.talking;
      const leave = () => this.close();
      panel.append(h('h2', h('span', t.title), h('button.btn.ghost', { onclick: leave }, t.over ? '好 Esc' : '离开 Esc')), talkPage(t, this.ctrl.state, (de, onEnd) => this.ctrl.speak(de, undefined, onEnd), leave));
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('textarea.ask, button.duel-next') as HTMLElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'essay' && this.essaying) {
      const { page, acts } = this.essaying;
      panel.append(h('h2', h('span', `小作文 · ${KIND_ZH[page.task.kind]}`), h('button.btn.ghost', { onclick: () => this.close() }, page.step === 'done' ? '好 Esc' : '先放着 Esc')), essayPage(page, this.ctrl.state, (w) => this.wordTag(w), acts));
      clear(el).append(panel);
      el.onclick = null;
      // The top stays in view: what the AI said comes before the box.
      window.setTimeout(() => (el.querySelector('textarea.ask, button.duel-next') as HTMLElement | null)?.focus({ preventScroll: true }), 0);
      return;
    }
    if (this.open === 'quiz' && this.quiz) {
      panel.append(h('h2', h('span', this.quiz.title), h('button.btn.ghost', { onclick: () => this.close() }, this.quiz.queue.length ? '先不教 Esc' : '完成 Esc')), this.quizBody());
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('input.quiz') as HTMLInputElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'reforge' && this.reforge) {
      panel.append(h('h2', h('span', pxIcon('reforge'), '重铸'), h('button.btn.ghost', { onclick: () => this.leave() }, '返回 Esc')), this.reforge.draw());
      clear(el).append(panel);
      el.onclick = null;
      const box = el.querySelector<HTMLElement>('textarea.duel, button.duel-next');
      box?.focus(); // at once, so that no letter typed right after a number or Enter is lost
      if (el.hidden) window.setTimeout(() => box?.focus(), 0);
      return;
    }
    if (this.open === 'today' && this.todayView) {
      panel.append(h('h2', h('span', pxIcon('today'), '今天'), h('button.btn.ghost', { onclick: () => this.close() }, '出发 Esc')), this.todayView());
      clear(el).append(panel);
      el.onclick = null;
      return;
    }
    if (this.open === 'rest' && this.restCard) {
      panel.append(h('h2', h('span', pxIcon('fire'), '篝火 · 这一段'), h('button.btn.ghost', { onclick: () => this.close() }, '继续 Esc')), this.restBody());
      clear(el).append(panel);
      el.onclick = null;
      return;
    }
    if (this.open === 'journal' && this.journalState) {
      panel.append(h('h2', h('span', '篝火日记'), h('button.btn.ghost', { onclick: () => this.close() }, this.journalState.saved ? '合上 Esc' : '先不写 Esc')), this.journalBody());
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('textarea.journal') as HTMLTextAreaElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'letter' && this.letter) {
      const l = LETTER_BY_ID[this.letter.id];
      panel.append(h('h2', h('span', pxIcon('mail'), l.title), h('button.btn.ghost', { onclick: () => this.close() }, '合上 Esc')), this.letterBody());
      clear(el).append(panel);
      el.onclick = (e) => {
        if (e.target === el) this.close();
      };
      return;
    }
    if (this.open === 'diary' && this.diary) {
      panel.append(h('h2', h('span', portrait('Jonas', 2) ?? '', `日记残页 · 第 ${pageRegion(this.diary.scene)} 区第 ${pageNo(this.diary.scene)} 页`), h('button.btn.ghost', { onclick: () => this.close() }, '合上 Esc')), this.diaryBody());
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('input.diary') as HTMLInputElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'bigmap' && this.bigmap) {
      panel.append(h('h2', h('span', '大地图'), h('button.btn.ghost', { onclick: () => this.close() }, '关闭 Esc')), this.bigmap);
      clear(el).append(panel);
      el.onclick = (e) => {
        if (e.target === el) this.close();
      };
      return;
    }
    if (this.open === 'shop') {
      panel.append(h('h2', h('span', '商人 Mira 的摊子'), h('button.btn.ghost', { onclick: () => this.close() }, '离开 Esc')), this.shop());
      clear(el).append(panel);
      el.onclick = (e) => {
        if (e.target === el) this.close();
      };
      if (this.saying !== null) window.setTimeout(() => (el.querySelector('input.buy-line') as HTMLInputElement | null)?.focus(), 0);
      return;
    }
    // The tabs are the menu (menu.ts): what the menu does not show yet has no tab either, except the page you are on.
    const here = MENU_BY_ID[(this.open === 'codex' ? 'words' : this.open) as MenuId] ?? MENU_BY_ID.words;
    const shown = menuFor(this.ctrl.state.level, document.body.classList.contains('opening'));
    const tabs = h('div.tabs', ...MENU.filter((m) => m === here || shown.includes(m)).map((m) => h(`button.btn${m === here ? '.on' : ''}`, { onclick: () => this.show(m.id) }, pxIcon(m.icon, 18), m.zh)));
    panel.append(h('h2', h('span', pxIcon(here.icon, 28), here.zh), h('button.btn.ghost', { onclick: () => this.close() }, '关闭 Esc')), tabs);
    const body = { gram: () => h('div'), letter: () => h('div'), journal: () => h('div'), exam: () => h('div'), ask: () => h('div'), talk: () => h('div'), essay: () => h('div'), diary: () => h('div'), bigmap: () => h('div'), shop: () => h('div'), chest: () => h('div'), quiz: () => h('div'), place: () => h('div'), screen: () => h('div'), camp: () => h('div'), rest: () => h('div'), mainrun: () => h('div'), solve: () => h('div'), today: () => h('div'), reforge: () => h('div'), hero: () => this.hero(), talents: () => this.talents(), quests: () => this.questsBody(), codex: () => this.wordbook(), words: () => this.wordbook(), rules: () => rulesBoard(this.rulesStart, { state: this.ctrl.state, persist: () => this.ctrl.persist() }), data: () => this.data(), account: () => this.account(), settings: () => this.settings(), help: () => this.help() }[this.open]();
    panel.append(body);
    clear(el).append(panel);
    if (keepTop) panel.scrollTop = keepTop;
    el.onclick = (e) => {
      if (e.target === el) this.close();
    };
  }

  // ---- Hero & gear -----------------------------------------------------------

  private hero(): HTMLElement {
    const s = this.ctrl.state;
    const left = h('div');
    // 1.0.43: the numbers first, as small tiles; look and origin folded (they used to push the stats off screen).
    const stats: Array<[PxIcon, string, string]> = [
      ['level', '等级', `${s.level}`],
      ['xp', '经验', `${s.xp} / ${xpToNext(s.level)}`],
      ['sword', '攻击', String(Math.round(attack(s)))],
      ['heart', '生命', `${s.hp} / ${maxHp(s)}`],
      ['crit', '暴击率', `${(critChance(s) * 100).toFixed(1)}%`],
      ['coin', '金币', String(s.gold)],
      ['combo', '最高连击', String(s.bestCombo)],
      ['skull', '击杀 / 倒下', `${s.stats.kills} / ${s.stats.deaths}`],
    ];
    left.append(h('div.hero-stats', ...stats.map(([icon, k, v]) => h('div.hero-stat', pxIcon(icon), h('span', k), h('b', v)))));
    if (this.ctrl.nearBonfire()) {
      const originZh = ORIGINS.find(([id]) => id === s.origin)?.[1] ?? '未选';
      const origin = originPicker(s.origin, () => s.look?.gender ?? 0, (v) => this.ctrl.setOrigin(v));
      left.append(
        h(
          'details.sl-details',
          h('summary', `改外观和出身（现在：${originZh}）`),
          lookPicker(s.look, (l) => {
            this.ctrl.setLook(l);
            origin.refresh();
          }).el,
          h('p.small.muted', { style: 'margin:14px 0 6px' }, '出身不加数值，只决定常遇到的话题。'),
          origin.el,
        ),
      );
    }
    if (s.level >= UNLOCK.affinity) {
      const aff = affinityOf(s);
      left.append(h('h3', '偏爱的冠词'), h('p.small.muted', `${aff ? `现在：${aff}。` : ''}选一个冠词，第一次选对它的怪时多回 1 点资源。`));
      if (this.ctrl.nearBonfire()) {
        const row = h('div.row');
        for (const a of ['der', 'die', 'das', null] as const)
          row.append(h(`button.btn${aff === a ? '.primary' : ''}`, { onclick: () => (this.ctrl.setAffinity(a), this.render()) }, a ?? '不选'));
        left.append(row);
      } else left.append(h('p.small.muted', '到篝火旁可以免费换。'));
    }
    if (owned(s).length) {
      const lo = loadout(s);
      left.append(h('h3', `技能（出战 ${lo.length} / ${slotCount(s.level)} 格，按 T 换）`));
      for (const id of lo) left.append(h('div.slot', h('div.k', POOL[id].zh), h('div.small.muted', `${POOL[id].asks} · ${POOL[id].effect}`)));
    }

    const right = h('div');
    if (!has(s.level, 'gear')) {
      right.append(h('p.muted', `${UNLOCK.gear} 级开放装备。`));
      return h('div.grid2', left, right);
    }
    right.append(this.paperDoll());
    return h('div.grid2.hero-grid', left, right);
  }

  // ---- 纸娃娃和图标背包 (UI 2.0 方案 4, Lucas 2026-12-10 选) -------------------------------------------
  // The hero stands big in the middle with the six gear slots round them; the bag is a grid of icon cells. Hovering
  // a cell shows the item's card (暗黑式); clicking picks it (the card and its buttons stay below the grid);
  // double-clicking puts it on. Quality reads from a glowing frame; a new item better than what you wear flashes.

  /** Bag item ids already shown once (null until the first look, so opening the panel doesn't flash the old bag). */
  private seenBag: Set<string> | null = null;
  /** The cell picked by a click: a bag item id, or `eq:<slot>`. */
  private invSel: string | null = null;
  /** The slot just filled from the bag (flashes once). */
  private justEquipped: Slot | null = null;

  private paperDoll(): HTMLElement {
    const s = this.ctrl.state;
    const wrap = h(`div.pd-wrap${s.settings.lessMotion ? '.calm' : ''}`);
    const seen = this.seenBag ?? new Set(s.bag.map((x) => x.id));
    const fresh = new Set(s.bag.filter((x) => !seen.has(x.id)).map((x) => x.id));
    for (const it of s.bag) seen.add(it.id);
    this.seenBag = seen;
    if (this.invSel && !this.invSel.startsWith('eq:') && !s.bag.some((x) => x.id === this.invSel)) this.invSel = null;
    if (this.invSel?.startsWith('eq:') && !s.equipped[this.invSel.slice(3) as Slot]) this.invSel = null;
    const flashSlot = this.justEquipped, newLine = this.newLine;
    this.justEquipped = null;
    this.newLine = undefined;

    const slotCell = (slot: Slot) => {
      const it = s.equipped[slot];
      const fx = it?.unidentified ? undefined : it?.fx; // (what a weapon does says more than which one it is)
      const key = `eq:${slot}`;
      const cell = h(
        `button.pd-slot${it ? `.q-${it.quality}` : '.empty'}${this.invSel === key ? '.sel' : ''}${flashSlot === slot ? '.flash' : ''}`,
        { type: 'button', 'aria-label': `${SLOT_ZH[slot]}${it ? `：${it.name}` : '：空'}`, onclick: () => { if (!it) return; this.invSel = this.invSel === key ? null : key; this.render(); } },
        icon(SLOT_TILE[slot], 3, !it, 'pd-ic'),
        h(`span.pd-lab${fx ? '.fx' : ''}`, fx ? FX[fx.id].zh : SLOT_ZH[slot]),
        it?.legendary ? h('i.pd-star', '★') : '',
      );
      if (it) this.tipOn(cell, () => this.itemBody(it));
      return cell;
    };
    const score = (['pen', 'coat', 'amulet', 'dict', 'glasses', 'phones'] as Slot[]).reduce((n, sl) => n + (s.equipped[sl] ? itemScore(s.equipped[sl]!) : 0), 0);
    const fig = heroIcon(s.look ?? DEFAULT_LOOK, 6);
    fig.className = 'pd-hero';
    wrap.append(
      h(
        'div.pd-doll',
        h('div.pd-col', ...(['pen', 'coat', 'amulet'] as Slot[]).map(slotCell)),
        h('div.pd-fig', h('div.pd-name', `${s.name} · ${s.level} 级`), h('div.pd-stand', fig), h('div.pd-score', { title: '满血时一题接一题地错，大约错这么多次才会倒下' }, `装备分 ${Math.round(score)} · 能错约 ${missesFrom(s)} 次`)),
        h('div.pd-col', ...(['dict', 'glasses', 'phones'] as Slot[]).map(slotCell)),
      ),
    );
    // 主题套装: the sets whose bonus is on, and what two more pieces would add.
    for (const [r, n] of Object.entries(setCounts({ equipped: s.equipped })).map((x) => x.map(Number)))
      if (n >= 2) wrap.append(h('div.small', { style: 'margin-top:8px' }, h('b', { style: 'color:var(--good)' }, `${setDef(r)?.zh} ${n} 件`), `：${setText(r, 2)}`, n >= 4 ? `，${setText(r, 4)}` : h('span.muted', `。4 件：${setText(r, 4)}`)));

    // 重铸石: nothing here until there is one, or new lines wait for a choice (then for that piece alone).
    const wait = waiting(s);
    if (wait) wrap.append(h('div.pd-stone', pxIcon('reforge'), h('span', `「${wait.it.name}」的新词条还没选`), h('button.btn', { onclick: () => this.openReforge(wait.item) }, '去选')));
    else if (stones(s)) wrap.append(h('div.pd-stone', pxIcon('reforge'), h('b', `重铸石 ${stones(s)}`), h('span', '点一件武器（笔、护符、词典、耳机），换它的一条词条')));
    const reforgeBtn = (it: Item) => (!wait && stones(s) && canReforge(it) ? h('button.btn', { title: '用 1 颗重铸石换一条词条，要写对一句德语', onclick: () => this.openReforge(it.id) }, '重铸') : '');

    wrap.append(h('h3.pd-h', h('span', `背包 ${s.bag.length} / ${CONFIG.loot.bagSize}`), h('span.small.muted', '点一下看属性，双击穿上')));
    const grid = h('div.pd-bag');
    const sorted = s.bag.slice().sort((a, b) => itemScore(b) - itemScore(a));
    for (const it of sorted) {
      const cur = s.equipped[it.slot];
      const diff = cur ? itemScore(it) - itemScore(cur) : 1;
      const tooHigh = requiredLevel(it) > s.level;
      const cell = h(
        `button.pd-cell.q-${it.quality}${this.invSel === it.id ? '.sel' : ''}${tooHigh ? '.locked' : ''}${fresh.has(it.id) && diff > 0 && !tooHigh ? '.flash' : ''}`,
        {
          type: 'button',
          'aria-label': it.name,
          onclick: () => { this.invSel = this.invSel === it.id ? null : it.id; this.dropAsk = null; this.render(); },
          ondblclick: () => { if (tooHigh) return; this.justEquipped = it.slot; this.invSel = `eq:${it.slot}`; this.ctrl.equip(it.id); },
        },
        icon(SLOT_TILE[it.slot], 2, false, 'pd-ic'),
        diff > 0 && !tooHigh ? h('i.pd-up', '▲') : '',
        it.unidentified ? h('i.pd-q', '?') : '',
        fresh.has(it.id) ? h('i.pd-new', '新') : '',
      );
      this.tipOn(cell, () => h('div', this.itemBody(it), this.compareLine(it, diff, tooHigh)));
      grid.append(cell);
    }
    for (let i = s.bag.length; i < CONFIG.loot.bagSize; i++) grid.append(h('div.pd-cell.void'));
    wrap.append(grid);

    // The picked cell's card, with its buttons (the hover card can't hold buttons).
    const det = h('div.pd-detail');
    const sel = this.invSel;
    if (sel?.startsWith('eq:')) {
      const slot = sel.slice(3) as Slot;
      const it = s.equipped[slot]!;
      const full = s.bag.length >= CONFIG.loot.bagSize;
      det.classList.add(`q-${it.quality}`);
      det.append(this.itemBody(it, newLine), h('div.acts', h('button.btn', { disabled: full, title: full ? '背包满了' : '', onclick: () => { this.invSel = null; this.ctrl.unequip(slot); } }, '卸下'), reforgeBtn(it)));
    } else if (sel) {
      const it = s.bag.find((x) => x.id === sel)!;
      const cur = s.equipped[it.slot];
      const diff = cur ? itemScore(it) - itemScore(cur) : 1;
      const tooHigh = requiredLevel(it) > s.level;
      det.classList.add(`q-${it.quality}`);
      det.append(
        h('div', this.itemBody(it, newLine), this.compareLine(it, diff, tooHigh)),
        h(
          'div.acts',
          h('button.btn.primary', { disabled: tooHigh, title: tooHigh ? `需要 ${requiredLevel(it)} 级` : '', onclick: () => { this.justEquipped = it.slot; this.invSel = `eq:${it.slot}`; this.ctrl.equip(it.id); } }, '穿上'),
          reforgeBtn(it),
          this.dropAsk === it.id
            ? h('button.btn.danger', { title: '丢掉就找不回来了', onclick: () => { if (Date.now() - this.dropAt < 400) return; this.dropAsk = null; this.invSel = null; this.ctrl.discard(it.id); } }, '确定丢弃')
            : h('button.btn.ghost', { onclick: () => ((this.dropAsk = it.id), (this.dropAt = Date.now()), this.render()) }, '丢弃'),
        ),
      );
      if (cur) det.append(h('div.pd-cur', h('div.small.muted', '身上的：'), this.itemBody(cur)));
    } else det.append(h('p.small.muted', s.bag.length ? '点一件装备，这里比较它和身上那件。' : has(s.level, 'elite') ? '还没有装备。精英的宝箱里有，首领第一次打倒给金箱。' : '还没有装备。打怪会掉，首领第一次打倒给金箱。'));
    wrap.append(det);
    if (s.bag.length) wrap.append(h('p.small.muted', has(s.level, 'shop') ? '不要的可以卖给商人 Mira。' : `${UNLOCK.shop} 级起，不要的可以卖给商人 Mira。`));
    return wrap;
  }

  private reforge: ReforgePage | null = null;
  /** The line of the picked piece that a 重铸石 has just changed (flashes once). */
  private newLine: Spot | undefined;

  private openReforge(id: string): void {
    this.reforge ??= new ReforgePage({
      state: () => this.ctrl.state,
      rng: this.ctrl.rng,
      ...this.ctrl.reforge,
      speak: (de) => this.ctrl.speak(de),
      draw: () => this.render(),
      leave: (at, line) => {
        const slot = (Object.keys(this.ctrl.state.equipped) as Slot[]).find((x) => this.ctrl.state.equipped[x]?.id === at);
        this.invSel = slot ? `eq:${slot}` : at;
        this.newLine = line;
        this.show('hero');
      },
    });
    this.reforge.start(id);
    this.show('reforge');
  }

  /** 1–4 pick a line, or say whether a sentence was right. */
  reforgeKey(e: KeyboardEvent): boolean {
    if (this.open !== 'reforge' || !/^[1-9]$/.test(e.key) || e.repeat || isTyping() || !this.reforge?.key(Number(e.key))) return false;
    e.preventDefault();
    return true;
  }

  private compareLine(it: Item, diff: number, tooHigh: boolean): HTMLElement | string {
    if (tooHigh) return h('div.worse', `需要 ${requiredLevel(it)} 级才能穿`);
    const s = this.ctrl.state;
    const { opens, ends } = setChange(s, it);
    // Armour in the only number that says something: how many misses in a row a full life takes.
    const on = missesFrom({ ...s, equipped: { ...s.equipped, [it.slot]: it } });
    return h(
      'div',
      diff > 0 ? h('div.better', '▲ 比身上的好') : diff < 0 ? h('div.worse', '▼ 不如身上的') : '',
      isWeapon(it.slot) ? '' : h('div.small', `穿上它，满血大约能错 ${on} 次（现在 ${missesFrom(s)} 次）`),
      ...opens.map((x) => h('div.better', `会开${x}`)),
      ...ends.map((x) => h('div.worse', `会丢掉${x}`)),
    );
  }

  /** The hover card (one floating box for the whole page; it follows the mouse and never takes clicks). */
  private tipOn(el: HTMLElement, body: () => HTMLElement): void {
    const tip = () => {
      let t = document.getElementById('pd-tip');
      if (!t) {
        t = h('div#pd-tip');
        document.body.append(t);
      }
      return t;
    };
    const place = (e: MouseEvent) => {
      const t = tip();
      const w = t.offsetWidth;
      const hh = t.offsetHeight;
      const x = e.clientX + 16 + w > window.innerWidth ? e.clientX - 16 - w : e.clientX + 16;
      const y = Math.min(window.innerHeight - hh - 8, Math.max(8, e.clientY + 12));
      t.style.left = `${Math.max(8, x)}px`;
      t.style.top = `${y}px`;
    };
    el.addEventListener('mouseenter', (e) => {
      const t = tip();
      clear(t).append(body());
      t.className = el.className.split(' ').filter((c) => c.startsWith('q-')).join(' ');
      t.hidden = false;
      place(e);
    });
    el.addEventListener('mousemove', place);
    el.addEventListener('mouseleave', () => hideTip());
  }


  // ---- Quests (J) and the small typing quiz (Konrad's lesson) ----------------------------

  // ---- 学习主线 (1.0.31): the J panel's first page; the story quests moved to 「剧情」 ----------------------
  private questTab: 'main' | 'story' = 'main';
  private mainAll = false;
  private mainRun: MainRun | null = null;
  private mainHold = false;

  showMain(): void {
    this.questTab = 'main';
    this.show('quests');
  }

  private questsBody(): HTMLElement {
    const tab = (k: 'main' | 'story', zh: string) => h(`button.btn${this.questTab === k ? '.primary' : '.ghost'}`, { onclick: () => { this.questTab = k; this.render(); } }, zh);
    return h('div', h('div.ml-tabs', tab('main', '★ 学习主线'), tab('story', '剧情')), this.questTab === 'main' ? this.mainBody() : this.storyBody());
  }

  private mainRow(t: MainTask, cur: MainTask | null): HTMLElement {
    const s = this.ctrl.state;
    const done = isDone(s, t);
    const pr = taskProgress(s, t);
    const mark = done ? '✓' : t === cur ? '★' : t.kind === 'boss' ? pxIcon('boss') : t.kind === 'gram' ? pxIcon('gram') : '·';
    const btns: Array<HTMLElement | string> = [];
    if (!done && t.kind === 'scene' && pr.ready) btns.push(h('button.btn.primary.small', { onclick: () => this.ctrl.mainFinale(t.id) }, t.talk ? '章末对话 ▶' : '收尾 ▶'));
    if (!done && canCheck(t) && !(t.kind === 'scene' && pr.ready)) btns.push(h('button.btn.ghost.small', { onclick: () => this.ctrl.mainCheck(t.id), title: `会了就考：${MAIN.checkN} 题对 ${MAIN.checkNeed} 题算完成，没过不罚` }, '直接验收'));
    const page = t.kind === 'gram' ? gramPageFor((t.gram ?? []).find((k) => !k.includes(':')) as GramSys | undefined) : null;
    if (page) btns.push(h('button.btn.ghost.small', { onclick: () => this.showRules('book', page) }, pxIcon('gram'), '看语法'));
    if (!done && t.kind === 'scene' && t === cur) btns.push(h('button.btn.ghost.small', { onclick: () => this.ctrl.mainGo() }, '去那里'));
    const min = done ? taskMinutes(s, t) : null;
    const what = t.kind === 'scene' ? (t.scenes ?? []).map((id) => SCENE_BY_ID[id]?.zh.split(' · ').pop()).join('、') : '';
    // 语法掌握度 (Lucas 2026-12-10 选 11): a grammar task shows its 语法书 entry's state.
    const mainEntry = (k: string): string | null => (k === 'conj' ? 'present' : k === 'link' ? 'subClause' : k === 'stance:perfekt' ? 'perfekt' : k.includes(':') ? null : entryForSys(k as GramSys));
    const gEntry = t.kind === 'gram' ? (t.gram ?? []).map(mainEntry).find((x): x is string => !!x) ?? null : null;
    return h(
      `div.ml-task${done ? '.done' : t === cur ? '.cur' : ''}`,
      h('span.ml-mark', mark),
      h(
        'div.ml-body',
        h('div', h('b', t.zh)),
        t.chunk ? h('div.ml-chunk', t.chunk) : '',
        h('div.small.muted', done ? `完成${min !== null ? ` · 用时约 ${min} 分钟` : ''}` : `${pr.text}${t.kind === 'scene' && pr.ready ? ' · 可以收尾' : ''}${what ? ` · 场景：${what}` : ''}`, gEntry ? h('span', '　', gramDotLabel(s, gEntry)) : ''),
        btns.length ? h('div.row', { style: 'gap:6px;margin-top:4px;flex-wrap:wrap' }, ...btns) : '',
      ),
    );
  }

  private mainBody(): HTMLElement {
    const s = this.ctrl.state;
    const wrap = h('div');
    const cur = currentTask(s);
    const n = MAIN_TASKS.filter((t) => isDone(s, t)).length;
    wrap.append(
      h('p.small.muted', '每个任务是一件用德语能做的事。必会词都写对一次就能「收尾」；会了就点「直接验收」。'),
      h('div', h('b', `A1 主线：${n} / ${MAIN_TASKS.length}`)),
      h('div.ml-bar', h('i', { style: `width:${Math.round((100 * n) / MAIN_TASKS.length)}%` })),
    );
    const sideOf = (ch: number) => {
      const scenes = chapterTasks(ch).flatMap((t) => t.scenes ?? []);
      return `本章支线（场景的词都见过）${scenes.filter((id) => s.main?.side?.[id]).length} / ${scenes.length}`;
    };
    if (!this.mainAll) {
      if (cur) {
        const c = chapterOf(cur);
        const ts = chapterTasks(c.ch);
        wrap.append(
          h('h3', `第 ${c.ch} 章 · ${c.zh}`),
          h('div.small.muted', `本章 ${ts.filter((t) => isDone(s, t)).length} / ${ts.length} · ${sideOf(c.ch)} · 做完一章得一个铁箱`),
          ...upcoming(s, 2).map((t) => this.mainRow(t, cur)),
        );
        const waitingGram = MAIN_TASKS.filter((t) => t.kind === 'gram' && !isDone(s, t) && (t.lv ?? 0) > s.level && MAIN_TASKS.indexOf(t) < MAIN_TASKS.indexOf(cur));
        if (waitingGram.length) wrap.append(h('p.small.muted', `前面 ${waitingGram.length} 个语法任务要等级够了才开：${waitingGram.map((t) => `${t.zh.split('：')[0]}（${t.lv} 级）`).join('、')}`));
      } else wrap.append(h('h3', MAIN_TASKS.every((t) => isDone(s, t)) ? 'A1 主线全部完成！' : MAIN_TASKS.some((t) => !isDone(s, t) && placedPast(s, t)) ? `测试定到 ${s.placement?.level} 级，A1 主线不用再做` : '剩下的任务要等级够了才开'));
      const skipped = MAIN_TASKS.filter((t) => !isDone(s, t) && placedPast(s, t)).length;
      if (skipped) wrap.append(h('p.small.muted', `测试跳过了 ${skipped} 个任务。想补就点「展开整条主线」。`));
    } else {
      for (const c of MAIN_CHAPTERS) {
        const ts = chapterTasks(c.ch);
        wrap.append(h('h3', `第 ${c.ch} 章 · ${c.zh}（${ts.filter((t) => isDone(s, t)).length} / ${ts.length}）`), h('div.small.muted', sideOf(c.ch)), ...ts.map((t) => this.mainRow(t, cur)));
      }
    }
    wrap.append(h('div.row', { style: 'margin-top:8px' }, h('button.btn.ghost', { onclick: () => { this.mainAll = !this.mainAll; this.render(); } }, this.mainAll ? '只看当前任务' : '展开整条主线')));
    const here = this.ctrl.scene?.nodes?.here;
    const ht = here ? mainTaskOfScene(here.id) : null;
    if (ht && ht !== cur && !isDone(s, ht)) wrap.append(h('p.small.muted', `你站的格子属于「${ht.zh.split('：')[0]}」，在这儿打也算它的进度。`));
    return wrap;
  }

  /** 用德语解决问题: a 麻烦事 page (写 / 读) or an 办事 (src/ui/solveUi.ts). */
  private solveView: SolveView | null = null;

  showSolve(v: SolveView): void {
    this.solveView = v;
    this.show('solve');
  }

  /** Start a 收尾 / 直接验收 run (the controller built it). */
  showMainRun(run: MainRun): void {
    this.mainRun = run;
    this.mainHold = false;
    this.show('mainrun');
  }

  private mainRunBody(): HTMLElement {
    const run = this.mainRun!;
    const s = this.ctrl.state;
    const t = MAIN_TASKS.find((x) => x.id === run.task)!;
    const wrap = h('div');
    const rule = run.mode === 'check' ? `${run.max} 题对 ${run.need} 题算完成` : `对 ${run.need} 题就完成，答错会换一题再来`;
    wrap.append(h('p.small.muted', `${t.zh} · ${rule} · 对 ${run.right} · 错 ${run.wrong}。不扣血、不限时。`));
    const l = run.last;
    if (l && (this.mainHold || run.over)) {
      const fb = h(`div.feedback.${l.ok ? 'ok' : 'no'}`);
      if (l.ok) fb.append(h('b', '✓ 对了'));
      else fb.append(h('b', '没答上'), h('span.note', `你写的：${l.input || '（空）'}`), h('span.note', h('b', l.answer)));
      for (const nn of l.notes.slice(0, 3)) fb.append(h('span.note', nn));
      wrap.append(fb);
    }
    if (run.over) {
      const pass = run.over === 'pass';
      wrap.append(
        h('h3', pass ? `完成：${t.zh}` : run.mode === 'check' ? '这次没过。照常打怪，进度一样算。' : '先到这儿，下次再来收尾。'),
        h('div.row', h('button.btn.primary.duel-next', { onclick: () => { this.close(); if (pass) this.showMain(); } }, pass ? '看下一个任务 ↵' : '好 ↵')),
      );
      return wrap;
    }
    if (this.mainHold) {
      const next = h('button.btn.primary.duel-next', { onclick: () => { this.mainHold = false; this.render(); } }, '下一题 ↵') as HTMLButtonElement;
      next.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          next.click();
        }
      });
      wrap.append(h('div.row', next));
      return wrap;
    }
    const it = currentItem(run)!;
    const answer = (v: string) => {
      this.ctrl.mainAnswer(run, v);
      this.mainHold = !run.last?.ok && !run.over;
      this.render();
    };
    if (it.talk) {
      const lt = it.talk;
      const say = t.talk!.who;
      window.setTimeout(() => this.ctrl.speak(lt.de), 50);
      wrap.append(
        h('div.prompt', h('span', `${say}：`)),
        h('div.ml-talk-npc', lt.de, ' ', sayButton(() => this.ctrl.speak(lt.de))),
        h('div.small.muted', lt.zh),
        h('div.prompt', h('span', lt.ask)),
      );
    } else {
      const q = it.q!;
      if (q.listen) window.setTimeout(() => this.ctrl.speak(q.listen!), 50);
      wrap.append(
        h('div.prompt', h('span', `${it.back ? '回顾前面学过的 · ' : ''}${splitSentenceZh(q).prompt}`)),
        q.listen ? h('div.row', h('button.btn', { onclick: () => this.ctrl.speak(q.listen!) }, pxIcon('sound'), '再听一遍')) : h('div.focus', { style: q.type === 'cloze' ? 'font-size:22px;line-height:1.4;' : '' }, q.focus),
        splitSentenceZh(q).zh ? h('div.q-zh', { style: 'font-size:16px;line-height:1.4;margin:-4px 0 8px;opacity:0.85' }, splitSentenceZh(q).zh!) : '',
        q.formHint ? h('div.def-hint', { style: 'margin:2px 0 4px' }, `提示：${q.formHint}`) : '',
      );
      if (q.options?.length) {
        wrap.append(h('div.row', { style: 'flex-wrap:wrap;gap:6px' }, ...q.options.map((o, i) => h('button.btn.ml-opt', { onclick: () => answer(o) }, `${i + 1}. ${o}`))));
        return wrap;
      }
    }
    // Lucas 12-03: a multi-line box like every other reply box (1.0.10): grows with the text, Enter sends, Shift+Enter new line.
    const input = h('textarea.duel', {
      rows: 2,
      autocomplete: 'off',
      spellcheck: 'false',
      placeholder: it.talk ? '用德语回答（Enter 交，Shift + Enter 换行）' : '打字作答（Enter 交）',
      style: 'width:100%;box-sizing:border-box;font-size:18px;line-height:1.5;resize:vertical',
    }) as HTMLTextAreaElement;
    autoGrow(input);
    const go = () => {
      if (input.value.trim()) answer(input.value.replace(/\s*\n\s*/g, ' '));
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        go();
      }
    });
    wrap.append(input, h('div.typing', umlautButtons(input), h('button.btn.primary', { onclick: go }, '写 ↵'), h('button.btn', { onclick: () => answer('') }, '不会')));
    void s;
    return wrap;
  }

  /** 1–3 pick an option in a 收尾 listening / grammar choice. */
  mainKey(e: KeyboardEvent): boolean {
    if (this.open !== 'mainrun' || !this.mainRun || this.mainHold || this.mainRun.over || e.repeat) return false;
    const it = currentItem(this.mainRun);
    const opts = it?.q?.options;
    if (!opts?.length) return false;
    const n = Number(e.key);
    if (!Number.isInteger(n) || n < 1 || n > opts.length) return false;
    e.preventDefault();
    this.ctrl.mainAnswer(this.mainRun, opts[n - 1]);
    this.mainHold = !this.mainRun.last?.ok && !this.mainRun.over;
    this.render();
    return true;
  }

  private storyBody(): HTMLElement {
    const s = this.ctrl.state;
    const wrap = h('div');
    // 用德语解决问题 (2026-12-04): this region's 麻烦事, 办事 and the clues being looked for.
    const region = s.region ?? 1;
    const list = regionSolveList(s, region);
    if (list.length) {
      wrap.append(
        h('h3', `用德语解决问题 · 第 ${region} 区`),
        h('p.small.muted', '地图格子上的「?」就是还没做的麻烦事和办事。线索藏在你读懂的信里。'),
        ...list.map((x) => h('div.small', `${x.kind} · ${x.title}${x.scene ? `（${SCENE_BY_ID[x.scene]?.zh ?? ''}）` : ''} — ${x.state}`)),
      );
    }
    const ids = Object.keys(s.quests ?? {}) as QuestId[];
    if (!ids.length) wrap.append(h('p.muted', '第 2 区开始有剧情任务。'));
    for (const id of ids) {
      const def = QUESTS[id];
      const p = s.quests![id]!;
      const box = h('div.slot', h('div.k', def.giver), h('div'));
      const body = box.lastChild as HTMLElement;
      body.append(h('div', h('b', def.zh), p.done ? h('span.muted', '  已完成') : ''));
      def.steps.forEach((st, i) => {
        const mark = i < p.step || p.done ? '✓' : i === p.step ? '▸' : '·';
        const cnt = i === p.step && !p.done && st.count ? `（${p.count}/${st.count}）` : '';
        if (i <= p.step || p.done) body.append(h(`div.small${i < p.step || p.done ? '.muted' : ''}`, `${mark} ${st.zh}${cnt}`));
      });
      if (id === 'konrad') body.append(h('div.small', `好感：${FAVOUR[favour(s)]}`));
      wrap.append(box);
    }
    wrap.append(this.collectionBox());
    return wrap;
  }

  /** 成就 / 日记残页 / 纸条 (moved here from the old 图鉴 in 1.0.43), each folded with its progress. */
  private collectionBox(): HTMLElement {
    const s = this.ctrl.state;
    const box = h('div', { style: 'margin-top:14px' }, h('h3', '收集'));
    const got = ACHIEVEMENTS.filter((a) => s.flags[`ach_${a.id}`]).length;
    const achBox = h('div.codex-ach', ...ACHIEVEMENTS.map((a) => {
      const on = !!s.flags[`ach_${a.id}`];
      return h(`div.codex-ach-item${on ? '.on' : ''}`, h('span', on ? '★' : '☆'), h('b', `${a.zh}${on ? a.title : ''}`), h('span.small.muted', a.how));
    }));
    box.append(h('details.sl-details', h('summary', `成就 ${got} / ${ACHIEVEMENTS.length}`), achBox));
    const pages = DIARY.filter((p) => pageState(s, p.scene));
    const diaryRow = h('div.row', { style: 'flex-wrap:wrap;gap:6px' });
    if (!pages.length) diaryRow.append(h('span.small.muted', '一格里的一组词都打赢两次，就掉一页邻居的日记。'));
    for (const p of pages) {
      const st = pageState(s, p.scene);
      diaryRow.append(h(`button.btn.tiny${st === 2 ? '.ghost' : ''}`, { title: SCENE_BY_ID[p.scene]?.zh ?? '', onclick: () => this.showDiary(p.scene) }, `${pageRegion(p.scene)}-${pageNo(p.scene)}${st === 2 ? (s.flags[`diaryRead_${p.scene}`] ? ' ✓读' : ' ✓') : ' 待复原'}`));
    }
    box.append(h('details.sl-details', { open: pages.some((p) => pageState(s, p.scene) !== 2) }, h('summary', `日记残页 ${pages.length} / ${DIARY.length}`), diaryRow));
    const notes = NOTES.filter((n) => s.flags[`note_${n.id}`]);
    if (notes.length) box.append(h('details.sl-details', h('summary', `纸条 ${notes.length}`), ...notes.map((n) => h('p.small', `【${n.zh}】${n.text}`))));
    return box;
  }

  private exam: Exam | null = null;
  /** 1.0.12 试玩 26: the current choice question's options, for the 1–4 keys. */
  private examPick: ((v: string) => void) | null = null;
  /** 语法补全 A: the optional AI writing on the trial's result page. */
  private examWriting: { text: string; busy?: boolean; err?: string; result?: EssayGrade; tagged?: string[] } | null = null;
  private examOpts: string[] = [];

  /** 突破试炼: 1–4 answer a choice question (the buttons are labelled 1. 2. 3. 4.). */
  examKey(e: KeyboardEvent): boolean {
    if (this.open !== 'exam' || !this.exam || this.exam.over || !this.examPick || e.repeat) return false;
    const a = document.activeElement as HTMLElement | null;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) return false;
    const n = Number(e.key);
    if (!Number.isInteger(n) || n < 1 || n > this.examOpts.length) return false;
    e.preventDefault();
    this.examPick(this.examOpts[n - 1]);
    return true;
  }

  showExam(e: Exam): void {
    this.exam = e;
    this.show('exam');
    this.speakExam();
  }

  /** 语法补全 A: the band's entries with their state, this try's wrong ones and the ones to go back to. */
  private trialReportEl(e: Exam): HTMLElement | string {
    if (!e.gram?.length) return '';
    const s = this.ctrl.state;
    const stage = e.stage ?? 'A1';
    const r = trialReport(s, stage, e.gram);
    const [lo, hi] = trialBand(stage);
    const n = r.counts.master + r.counts.practice + r.counts.todo;
    const tab = (id: string) => entryById(id)?.tab ?? id;
    // 一段语法全部掌握 (Lucas 2026-12-10 选 13): how far this band is from its title and book colour.
    const bandLine = () => {
      const bp = bandProgress(s, stage);
      return h(
        'p.small.tr-band',
        bp.earned
          ? `已拿到「${BAND_TITLE[stage]}」，肩旁的书是${BAND_COLOR_ZH[stage]}的。`
          : `再掌握 ${bp.left.length} 条就拿到称号「${BAND_TITLE[stage]}」，肩旁的书换成${BAND_COLOR_ZH[stage]}。`,
      );
    };
    // A row opens the entry's 一句话 / 为什么 / 常见坑 right here: leaving for the book would skip examDone.
    const row = (id: string) => {
      const x = entryById(id);
      if (!x) return '';
      const st = bookState(x, s);
      return h(
        'details.tr-entry',
        h('summary.tr-row', h(`span.tr-mark.${st}`, { title: STATE_ZH[st] }), h('b', x.tab), x.one ? h('span.small.muted', x.one) : ''),
        h(
          'div.tr-body',
          x.why ? h('p.small', x.why) : '',
          ...(x.pit ?? []).slice(0, 3).map((p) => h('div.small', p)),
          h('div.small.muted', `完整的在语法书「${x.title}」。`),
        ),
      );
    };
    return h(
      'div.trial-report',
      h('h4', `语法逐条 · ${stage} 段（${lo}–${hi} 级）`),
      h('p.small', `这一段会考的语法 ${n} 条：`, h('span.tr-mark.master'), ` 掌握 ${r.counts.master}　`, h('span.tr-mark.practice'), ` 在练 ${r.counts.practice}　`, h('span.tr-mark.todo'), ` 还没考 ${r.counts.todo}`),
      r.wrong.length ? h('p.small', `这次语法段错在：${r.wrong.map(tab).join('、')}。`) : h('p.small', '这次语法段全对。'),
      bandLine(),
      r.fix.length
        ? h('div', h('div.small.muted', '这些要补，点一下展开（语法书首页也有）：'), ...r.fix.map(row))
        : h('p.small.muted', '这一段没有要补的条目。'),
    );
  }

  /** 语法补全 A: one piece of writing for the AI 小作文 grader; it reports, it never decides the pass. 1.0.115: a reader and
   *  points to cover like any 小作文, and what was marked can be put right and handed in again. */
  private trialWriting(e: Exam): HTMLElement {
    const s = this.ctrl.state;
    const st = this.examWriting!;
    const stage = e.stage ?? 'A1';
    const ask = TRIAL_WRITE[stage];
    const back = () => {
      e.draft = st.text;
      this.examWriting = null;
      this.render();
    };
    const wrap = h('div.essay', h('h3', `写一段 · ${stage}（AI 批改，不算过关）`), askEl(ask, st.result?.points));
    if (st.result) {
      const r = st.result;
      const marks = marksOf(st.text, r.errors);
      const lacks = writingLacks(stage, st.text, r);
      wrap.append(
        h('p', h('b', lacks.length ? `还要练：${lacks.join('、')}。` : '达到这一段的要求。'), ` ${wordCount(st.text)} 词，标出 ${marks.length} 处错。`),
        saidEl(ask, st.text, r),
        marks.length ? marksEl(marks, new Set(marks.keys())) : '',
        markedText(st.text, marks),
        st.tagged?.length ? h('p.small', `记进语法书：${st.tagged.map((id) => entryById(id)?.tab ?? id).join('、')}。`) : '',
        h('div.row.talk-go', nextKey('回到结果 ↵', back), h('button.btn', { onclick: () => ((st.result = undefined), this.render()) }, '改一改再交')),
      );
      if (r.better) wrap.append(h('div.small.muted', marks.length ? 'AI 改好的全文' : '更自然的写法'), markedText(r.better, marksOf(r.better, marks.map((m) => ({ bad: m.fix }))), true));
      return wrap;
    }
    if (st.busy) {
      wrap.append(h('div.es-text', st.text), h('p.muted', 'AI 在看……'));
      return wrap;
    }
    const essay = this.stageEssay(stage);
    const send = (text: string) => {
      st.text = text.trim();
      st.err = tooShort(ask, st.text) ?? undefined;
      if (st.err || !essay) return this.render();
      st.busy = true;
      this.render();
      void essay(st.text, ask).then((r) => {
        st.busy = false;
        if ('error' in r) st.err = `AI 没回应（${r.error}）。可以再试，或者不写了。`;
        else {
          st.result = r;
          st.tagged = noteWriting(s, r.errors);
          e.write = writingLacks(stage, st.text, r).length ? 0 : 1;
          this.ctrl.persist();
        }
        if (this.open === 'exam' && this.examWriting === st) this.render();
      });
    };
    const box = replyBox({ state: s, multi: true, lines: 18, onEsc: back, onSend: send, send: st.err ? '再交一次 Ctrl+↵' : '交给 AI 批改 Ctrl+↵' });
    box.input.value = st.text;
    box.input.placeholder = '（Enter 换行，Ctrl + Enter 交）';
    const count = h('span.small.muted.es-count');
    const drawCount = () => (count.textContent = `${wordCount(box.input.value)} / 约 ${ask.words} 词`);
    drawCount();
    box.input.addEventListener('input', () => ((st.text = box.input.value), drawCount()));
    wrap.append(box.el, st.err ? h('div.feedback.no', st.err) : '', h('div.row.es-more', count, h('button.btn.ghost', { onclick: back }, '先不写了 Esc')));
    window.setTimeout(() => box.input.focus({ preventScroll: true }), 0);
    return wrap;
  }

  /** What the last answer was worth, over the next question. */
  private examSaid(l: NonNullable<Exam['last']>): HTMLElement {
    const { q, ok } = l;
    const fb = h(`div.feedback.${l.open ? 'shaky' : ok ? 'ok' : 'no'}`, h('b', l.open ? '这句判不准，不算对也不算错，换一题。' : ok ? (l.fix ? '对，有一处小错。' : '对') : '不对'));
    const note = (...x: Array<string | HTMLElement>) => fb.append(h('span.note', ...x));
    if (q.whole) {
      // A sentence: the player's own, what is off in it, and ours (it need not be word for word the same).
      const clean = ok && !l.notes?.length;
      if (!clean) note(`你写的：${l.input.trim()}`);
      for (const x of l.notes ?? []) note(x);
      if (ok && l.fix) note('改好的：', h('b', l.fix));
      else if (!clean || !sameText(l.input, q.answer)) note(clean ? '原句：' : '参考：', h('b', q.answer));
      return fb;
    }
    if (!ok) note(h('b', q.part === 'write' ? nounEl(q.word) : q.full ?? q.answer));
    if (!ok && q.hint) note(q.hint);
    if (!ok && q.alts && q.alts.length > 1) note(`这里填 ${q.alts.slice(0, 2).join(' 或 ')} 都对。`);
    if (q.say) note(`听到的是：${q.say}`);
    return fb;
  }

  private speakExam() {
    const q = this.exam?.qs[this.exam.at];
    if (q?.say && !this.exam!.over) this.ctrl.speak(q.say);
  }

  private examBody(): HTMLElement {
    const e = this.exam!;
    const wrap = h('div');
    const parts = examParts(e).map((p) => `${PART_ZH[p]} ${e.right[p]} / ${BREAK.perPart}`).join(' · ');
    wrap.append(h('p.small.muted', `每部分对 ${BREAK.pass} 题算过。${parts}`));
    if (e.over && this.examWriting) return this.trialWriting(e);
    if (e.last) wrap.append(this.examSaid(e.last));
    if (e.over) {
      const ok = examPassed(e);
      const essay = this.stageEssay(e.stage ?? 'A1');
      wrap.append(
        h('h3', ok ? (e.grammarOnly ? '语法补考通过。' : `${e.stage ?? 'A1'} 突破试炼通过。`) : '这次没过。'),
        h('p', ok ? '考官盖了章：等级上限往上走了，存着的经验接着算。' : `每部分要对 ${BREAK.pass} 题。不罚，随时再考，题目会换。`),
        this.trialReportEl(e),
        e.write !== undefined
          ? h('p.small', `写作：${e.write ? '达到这一段的要求' : '还要练'}。只是参考，不算过关。`)
          : '',
        h(
          'div.row',
          { style: 'gap:8px' },
          h('button.btn.primary', { onclick: () => this.close() }, '离开'),
          essay && !e.write && e.gram?.length ? h('button.btn', { onclick: () => ((this.examWriting = { text: e.draft ?? '' }), this.render()) }, e.draft ? '接着写那一段' : '写一段（AI 批改，不算过关）') : '',
        ),
      );
      return wrap;
    }
    const q = e.qs[e.at];
    this.examPick = null;
    this.examOpts = [];
    const go = (v: string) => {
      if (!v.trim()) return;
      this.ctrl.examAnswer(e, v);
      this.render();
      this.speakExam();
    };
    wrap.append(h('h3', `${PART_ZH[q.part]} · 第 ${e.at + 1} / ${e.qs.length} 题`));
    if (q.part === 'listen') {
      wrap.append(h('p', '听，选出意思。'), h('div.row', h('button.btn', { onclick: () => this.ctrl.speak(q.say!) }, pxIcon('sound'), '再听一遍')));
    } else if (q.part === 'read') wrap.append(h('p', '选出空里的词。'), h('div.focus', { style: 'font-size:22px;margin:10px 0' }, q.prompt));
    if (q.part === 'grammar' && q.options) {
      // A2 / B1 语法段: some items are a contrast to choose (stellen / stehen, wegen / trotz …).
      const row = h('div.choices');
      q.options.forEach((o, i) => row.append(h(`button.btn${i === 0 ? '.exam-first' : ''}`, { onclick: () => go(o) }, `${i + 1}. ${o}`)));
      this.examPick = go;
      this.examOpts = q.options;
      wrap.append(h('p', '选出空里的词。'), h('div.focus', { style: 'font-size:22px;margin:10px 0' }, q.prompt), q.zh ? h('div.small.muted', q.zh) : '', row);
      return wrap;
    }
    if (q.part === 'grammar') {
      // 语法: type into the sentence; the Perfekt has two blanks (auxiliary, participle), sent as "a|b".
      const boxes = (q.blanks ?? ['']).map(() => h('input.exam', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: '填空' }) as HTMLInputElement);
      const send = () => go(boxes.map((b) => b.value.trim()).join('|').replace(/^\|+|\|+$/g, '') ? boxes.map((b) => b.value).join('|') : '');
      boxes.forEach((b, i) =>
        b.addEventListener('keydown', (ev) => {
          if (ev.key !== 'Enter') return;
          ev.preventDefault();
          ev.stopPropagation();
          if (i < boxes.length - 1) boxes[i + 1].focus();
          else send();
        }),
      );
      wrap.append(
        h('p', boxes.length > 1 ? '在句子里填两个空：助动词和分词。' : '在句子里填空。'),
        h('div.focus', { style: 'font-size:22px;margin:10px 0' }, q.prompt),
        q.zh ? h('div.small.muted', q.zh) : '',
        h('div.typing', ...boxes, umlautButtons(boxes[boxes.length - 1]), h('button.btn.primary', { onclick: send }, '写 ↵')),
      );
      return wrap;
    }
    if (q.options) {
      const row = h('div.choices');
      q.options.forEach((o, i) => row.append(h(`button.btn${i === 0 ? '.exam-first' : ''}`, { onclick: () => go(o) }, `${i + 1}. ${o}`)));
      this.examPick = go;
      this.examOpts = q.options;
      wrap.append(row);
      return wrap;
    }
    if (q.whole) {
      const { conj, tense, all } = q.whole;
      const box = replyBox({ state: this.ctrl.state, onSend: go, onEsc: () => this.close(), send: '写 ↵' });
      box.input.classList.add('exam');
      box.input.placeholder = '写整句（Enter 交）';
      wrap.append(h('p', `把这句话写成德语${conj ? '，要用 ' : ''}`, conj ? h('b', conj) : '', '。'), h('div.focus', { style: 'font-size:24px;margin:10px 0' }, q.prompt), h('p', wholeNote({ tense, cues: all })), box.el);
      return wrap;
    }
    const input = h('input.exam', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: hasArticleQuestion(q.word) ? 'der / die / das + 名词' : '写出德语' }) as HTMLInputElement;
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        go(input.value);
      }
    });
    // 德语释义 (1.0.12): 写 of a de-tier word gives its definition with first letter and letter count, Chinese a tap away.
    const clue = q.part === 'write' && hidesZh(q.word, this.ctrl.state.settings) ? this.writeClue(q.word) : [h('div.focus', { style: 'font-size:28px;margin:10px 0' }, q.prompt)];
    wrap.append(...clue, h('div.typing', input, umlautButtons(input), h('button.btn.primary', { onclick: () => go(input.value) }, '写 ↵')));
    return wrap;
  }

  private asking: { title: string; prompt: string; onAnswer: (text: string, spoken?: boolean) => void; multi?: boolean; voice?: boolean } | null = null;

  /** One free-text answer (the night guard's formal question in 零号站台). `multi`: a few sentences (小作文). */
  ask(title: string, prompt: string, onAnswer: (text: string, spoken?: boolean) => void, multi = false, voice = false): void {
    this.asking = { title, prompt, onAnswer, multi, voice };
    this.show('ask');
  }

  private talking: TalkPage | null = null;

  /** AI 对话和说服 (1.0.115): the page of a talk, opened or drawn again after each line. */
  talk(page: TalkPage): void {
    this.talking = page;
    this.show('talk');
  }

  /** Put the page away without its Esc (an error is about to be told). */
  hideTalk(): void {
    if (this.open !== 'talk') return;
    this.talking = null;
    this.close();
  }

  private essaying: { page: EssayPage; acts: EssayActs; away: () => void } | null = null;

  /** 小作文 (1.0.115): the page of a text, opened or drawn again after each step. `away` runs once it is closed. */
  essay(page: EssayPage, acts: EssayActs, away: () => void): void {
    this.essaying = { page, acts, away };
    this.show('essay');
  }

  private quiz: { title: string; intro: string; queue: Word[]; done: Word[]; last?: { ok: boolean; text: string; word?: Word; tail?: string; syn?: boolean }; onDone: () => void } | null = null;

  /** Type each word (German with article, from the Chinese); a miss goes back into the queue. */
  showQuiz(title: string, intro: string, words: Word[], onDone: () => void): void {
    this.quiz = { title, intro, queue: words.slice(), done: [], onDone };
    this.show('quiz');
  }

  private quizBody(): HTMLElement {
    const q = this.quiz!;
    const wrap = h('div', h('p', q.intro));
    if (q.last) wrap.append(q.last.syn ? h('div.note', { style: 'color:var(--gold, #ffcf4a)' }, q.last.text) : h(`div.feedback.${q.last.ok ? 'ok' : 'no'}`, q.last.text, q.last.word ? nounEl(q.last.word) : '', q.last.tail ?? ''));
    if (!q.queue.length) {
      wrap.append(h('p', '都教会了。'));
      return wrap;
    }
    const w = q.queue[0];
    const input = h('input.quiz', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: hasArticleQuestion(w) ? 'der / die / das + 名词' : '' }) as HTMLInputElement;
    const go = () => {
      // 近义容错 (1.0.12): a 近义 word is not wrong — nothing recorded, the same word stays.
      if (synonymHit({ type: 'typed', answer: fullForm(w), withArticle: hasArticleQuestion(w) }, w, input.value)) {
        q.last = { ok: false, syn: true, text: `${input.value.trim()}：${SYN_NOTE}` };
        return this.render();
      }
      const v = gradeTyped(input.value, w, hasArticleQuestion(w));
      recordAnswer(this.ctrl.state, w, v.ok, 'write');
      q.queue.shift();
      if (v.ok) q.done.push(w);
      else q.queue.push(w);
      q.last = v.ok ? { ok: true, text: '对：', word: w } : { ok: false, text: '不对，是 ', word: w, tail: '。待会儿再问一次。' };
      this.render();
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        go();
      }
    });
    wrap.append(
      h('div.small.muted', `${q.done.length} / ${q.done.length + q.queue.length}`),
      ...this.writeClue(w),
      h('div.typing', input, umlautButtons(input), h('button.btn.primary', { onclick: go }, '答 ↵')),
    );
    return wrap;
  }

  // ---- 篝火日记 (2026-11-22): write freely; only sure mistakes are pointed out, nothing is graded ----

  private journalState: { words: Word[]; text: string; hints: JournalHint[] | null; saved: number | null } | null = null;

  private journalDraft: { key: string; text: string } | null = null;

  // ---- 篝火小结 (1.0.26, Lucas 2026-12-03): the stretch since the last rest, before the bonfire talk ----

  private restCard: { sum: RestSummary; done: () => void } | null = null;

  // ---- 「今天」卡 (留存改版 1.0.59): the controller builds the body; re-rendered on each open ----
  private todayView: (() => HTMLElement) | null = null;

  showToday(body: () => HTMLElement): void {
    this.todayView = body;
    this.show('today');
  }

  showRest(sum: RestSummary, done: () => void): void {
    this.restCard = { sum, done };
    this.show('rest');
  }

  private restBody(): HTMLElement {
    const r = this.restCard!.sum;
    const st = this.ctrl.state.settings;
    const wrap = h('div');
    const n = r.correct + r.wrong;
    const pct = n ? Math.round((100 * r.correct) / n) : 0;
    const row = (k: string, v: string) => h('p', h('b', k), '　', v);
    wrap.append(
      h('p.small.muted', r.sinceRest ? '从上次坐篝火到现在：' : '今天到现在：'),
      row('词', `新词 ${r.newWords} · 归名 ${r.guiming} · 斩杀 ${r.retired}`),
      row('答题', n ? `${n} 题，对 ${r.correct} 题（${pct}%）${r.minutes ? ` · 用时 ${r.minutes} 分钟` : ''}` : '这段没答题'),
    );
    if (r.gram.length) wrap.append(row('语法', r.gram.map((g) => `${g.label} ${g.n} 题对 ${g.ok}`).join('；')));
    if (r.miss.length) {
      const ws = r.miss.map((id) => WORD_BY_ID[id]).filter(Boolean);
      wrap.append(h('p', h('b', '答错过'), '　'), h('div.row', { style: 'flex-wrap:wrap;gap:6px' }, ...ws.map((w) => {
        const det = h('details.small', { style: 'display:inline-block;margin-right:8px' });
        const ex = (EXAMPLES[w.id] ?? []).map(parse).find((x) => !!x);
        det.append(h('summary', nounEl(w), hidesZh(w, st) ? '' : ` · ${w.zh}`), ...(ex ? [h('p.small', `${ex.before}${ex.blank}${ex.after}`.replace(/\s+/g, ' ').trim()), ...(ex.zh ? [h('p.small.muted', ex.zh)] : [])] : []));
        return det;
      })));
    }
    // 学习主线 (1.0.31): what moved on the main line in this stretch, and what the current task still needs.
    {
      const s = this.ctrl.state;
      const fin = MAIN_TASKS.filter((t) => (s.main?.done[t.id] ?? 0) > (r.since ?? Infinity));
      const cur = currentTask(s);
      const pr = cur ? taskProgress(s, cur) : null;
      const curText = cur && pr ? `当前「${cur.zh.split('：')[0]}」${cur.kind === 'scene' && pr.ready ? '可以收尾了（按 J）' : pr.text}` : '';
      if (fin.length || cur) wrap.append(row('主线', [fin.length ? `这段完成 ${fin.length} 个任务（${fin.map((t) => t.zh.split('：')[0]).join('、')}）` : '', curText].filter(Boolean).join(' · ')));
    }
    wrap.append(h('p.small.muted', `今天：新词 ${r.today.newWords} · 归名 ${r.today.guiming} · ${r.today.minutes} 分钟`));
    // 留存改版 (1.0.59): what waits tomorrow.
    const tm = this.ctrl.tomorrowLine();
    if (tm) wrap.append(row('明天', tm));
    wrap.append(h('div.row', h('button.btn.primary', { onclick: () => this.close() }, '继续')));
    return wrap;
  }

  showJournal(words: Word[]): void {
    const text = this.journalDraft?.key === journalKey(words) ? this.journalDraft.text : '';
    this.journalState = { words, text, hints: null, saved: null };
    this.show('journal');
  }

  private journalBody(): HTMLElement {
    const j = this.journalState!;
    const wrap = h('div');
    wrap.append(
      h('p', '用下面 3 个今天打过的词，写两三句你自己的话，写什么都行。登录后 AI 会批改，每天一篇。'),
      h('p.small.muted', '「检查」只指出能确定的错：没用到给的词、冠词不对、动词变位不对。'),
      // 审查修订: the words in Chinese, so writing them is recall. 德语释义 (1.0.12): a de-tier word shows its
      // definition and first letter instead; tapping the tag shows the Chinese, free.
      h('div.row', { style: 'flex-wrap:wrap;gap:6px' }, ...j.words.map((w) => this.wordTag(w, w.art ? '（名词，带冠词）' : ''))),
    );
    if (j.saved !== null) {
      wrap.append(h('div.feedback.ok', j.saved ? `记进日记了。经验 +${j.saved}` : '记进日记了。'), h('pre.small', j.text));
      return wrap;
    }
    const ta = h('textarea.journal', { rows: 5, spellcheck: 'false', autocomplete: 'off', placeholder: 'Heute …', style: 'width:100%;box-sizing:border-box;font-size:18px;line-height:1.5;resize:vertical' }) as HTMLTextAreaElement;
    autoGrow(ta, 16);
    ta.value = j.text;
    ta.oninput = () => (j.text = ta.value);
    const check = () => {
      j.text = ta.value;
      j.hints = checkJournal(j.text, j.words, this.ctrl.state.settings);
      this.render();
    };
    const save = () => {
      j.text = ta.value;
      const hints = checkJournal(j.text, j.words, this.ctrl.state.settings);
      if (hints.some((x) => x.kind === 'short' || x.kind === 'missing')) {
        j.hints = hints;
        this.render();
        return;
      }
      j.saved = this.ctrl.saveJournal(j.words, j.text);
      this.render();
    };
    wrap.append(h('div', ta), h('div', umlautButtons(ta as unknown as HTMLInputElement)));
    if (j.hints) {
      if (!j.hints.length) wrap.append(h('div.feedback.ok', '没查出问题。可以记进日记了。'));
      else wrap.append(h('div.feedback.no', h('ul', ...j.hints.map((x) => h('li', x.text)))));
    }
    wrap.append(
      h(
        'div.row',
        h('button.btn', { onclick: check }, '检查'),
        h('button.btn.primary', { onclick: save, title: '要用到 3 个词，至少两句' }, '记进日记'),
      ),
    );
    const s = this.ctrl.state;
    const past = (s.journal ?? []).slice(-3).reverse();
    if (past.length) {
      const det = h('details.small');
      det.append(h('summary', `以前的日记（${(s.journal ?? []).length} 篇）`), ...past.map((e) => h('p.small', h('b', e.day), ' ', e.text)));
      wrap.append(det);
    }
    return wrap;
  }

  // ---- 失语者的遗书 (1.0) ----------------------------------------------------------------

  private letter: { id: string; zh: Set<number> } | null = null;

  showLetter(id: string): void {
    if (!LETTER_BY_ID[id]) return;
    this.letter = { id, zh: new Set() };
    this.show('letter');
  }

  private letterBody(): HTMLElement {
    const lt = this.letter!;
    const l = LETTER_BY_ID[lt.id];
    const s = this.ctrl.state;
    const wrap = h('div.letter-page');
    wrap.append(h('p.small.muted', `${l.region} 区第 ${l.n} 封 · 写信的人：${l.from}${l.main === 'Ilse' && !l.from.includes('Ilse') ? '（Ilse 的信）' : ''}。读不懂的段落点「看中文」。`));
    l.de.forEach((para, i) => {
      const row = h('div.letter-para');
      row.append(h('p.letter-de', para));
      if (lt.zh.has(i)) row.append(h('p.small.muted.letter-zh', l.zh[i] ?? ''));
      row.append(
        h('div.letter-acts',
          h('button.btn.ghost.tiny', { onclick: () => { if (lt.zh.has(i)) lt.zh.delete(i); else lt.zh.add(i); this.render(); } }, lt.zh.has(i) ? '收起中文' : '看中文'),
          h('button.btn.ghost.tiny', { title: '听这一段', onclick: () => this.ctrl.speak(para) }, '听'),
        ),
      );
      wrap.append(row);
    });
    if (l.words.length) wrap.append(h('p.small', `本区的词：${l.words.join('、')}`));
    if (l.grammar) wrap.append(h('p.small', `语法：${l.grammar}`));
    if (isRead(s, l.id)) {
      if (l.clue) wrap.append(h('p.small', { style: 'color:var(--gold, #ffcf4a)' }, `线索：${l.clue}`));
      wrap.append(h('p.small.muted', '已收进图鉴的「档案」，可以随时重读。'));
    } else wrap.append(h('button.btn.primary', { onclick: () => { this.ctrl.letterRead(l.id); this.render(); } }, '读完了，收进档案'));
    // 信使 (1.0.59): the next letter in the bag, straight from here.
    const more = inbox(s).filter((x) => x !== l.id);
    if (isRead(s, l.id) && more.length) wrap.append(h('div.row', h('button.btn', { onclick: () => this.showLetter(more[0]) }, `下一封（信袋里还有 ${more.length} 封）`)));
    return wrap;
  }

  /** 档案: read letters by region, Ilse's line first. */
  private letterArchive(): HTMLElement | string {
    const a = archive(this.ctrl.state);
    if (!a.byRegion.length) return '';
    const wrap = h('div.sp-sec');
    wrap.append(h('h3', '档案 · 失语者的遗书'));
    if (a.main.length) wrap.append(h('p.small', 'Ilse 的信：', ...a.main.map((l) => h('button.btn.ghost.tiny', { onclick: () => this.showLetter(l.id) }, `${l.region}-${l.n} ${l.title}`))));
    for (const r of a.byRegion) wrap.append(h('p.small', `${r.region} 区（${r.letters.length}/${r.total}）：`, ...r.letters.map((l) => h('button.btn.ghost.tiny', { onclick: () => this.showLetter(l.id) }, l.title))));
    return wrap;
  }

  // ---- 日记残页 (0.6) --------------------------------------------------------------------

  private diary: { scene: string; at: number; misses: number; firstTry: number; revealed: Set<number>; msg: string; readAt: number; readMsg: string } | null = null;

  showDiary(scene: string): void {
    const restored = pageState(this.ctrl.state, scene) === 2;
    const n = blanksOf(DIARY.find((p) => p.scene === scene)!).length;
    this.diary = { scene, at: restored ? n : 0, misses: 0, firstTry: 0, revealed: new Set(), msg: '', readAt: 0, readMsg: '' };
    this.show('diary');
  }

  private diaryBody(): HTMLElement {
    const d = this.diary!;
    const s = this.ctrl.state;
    const page = DIARY.find((p) => p.scene === d.scene)!;
    const lines = pageLines(page);
    const blanks = blanksOf(page);
    const done = d.at >= blanks.length;
    const writer = s.flags.bossKills ? DIARY_WRITER : 'J▒▒▒s K▒▒l▒r';
    const wrap = h('div.diary-page');
    wrap.append(h('p.small.muted', `写日记的人：${writer}。${done ? '' : '把词填回去：空下面是中文，上面是原形。错两次就亮答案。'}`));
    let k = 0;
    lines.forEach((parts, li) => {
      const row = h(`div.diary-line${done && d.readAt === li && pageState(s, d.scene) === 2 && !s.flags[`diaryRead_${d.scene}`] ? '.reading' : ''}`);
      for (const part of parts) {
        if (typeof part === 'string') {
          row.append(h('span', part));
          continue;
        }
        const i = k++;
        const zh = WORD_BY_ID[part.id]?.zh ?? '';
        const cell = h('span.diary-blank');
        if (part.base && i >= d.at) cell.append(h('small.base', part.base));
        if (i < d.at) cell.append(h(`b.${d.revealed.has(i) ? 'revealed' : 'filled'}`, part.form));
        else if (i === d.at) {
          const input = h('input.diary', { type: 'text', autocomplete: 'off', spellcheck: 'false', style: `width:${Math.max(4, part.form.length + 2)}ch` }) as HTMLInputElement;
          input.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            e.stopPropagation();
            this.diaryAnswer(input.value, part);
          });
          cell.append(input);
        } else cell.append(h('span.hole', '＿'.repeat(Math.min(8, Math.max(2, Math.ceil(part.form.length / 2))))));
        if (i >= d.at) cell.append(h('small.zh', zh));
        row.append(cell);
      }
      if (done) row.append(h('button.btn.ghost.tiny', { title: '听这一句', onclick: () => this.ctrl.speak(lineText(parts)) }, '听'));
      wrap.append(row);
    });
    if (!done) {
      const cur = wrap.querySelector('input.diary') as HTMLInputElement | null;
      if (cur) wrap.append(h('div.typing', umlautButtons(cur), h('button.btn.primary', { onclick: () => this.diaryAnswer(cur.value, blanks[d.at]) }, '填 ↵')));
      wrap.append(h('div.small.muted', `${d.at} / ${blanks.length}`));
    }
    if (d.msg) wrap.append(h('div.feedback.' + (d.msg.startsWith('对') || d.msg.startsWith('复原') ? 'ok' : 'no'), d.msg));
    if (done && pageState(s, d.scene) === 2) {
      if (s.flags[`diaryRead_${d.scene}`]) wrap.append(h('p.small.muted', '读过了。点「听」可以再听一遍。'));
      else if (canListen()) {
        const btn = h('button.btn', {}, `按住读第 ${d.readAt + 1} 句（S）`);
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          void this.diaryReadLine();
        });
        wrap.append(h('p.small', `可选：一句一句读出来，读得像就过，读完经验 +${DIARY_XP.read}。`), btn);
        if (d.readMsg) wrap.append(h('div.small', d.readMsg));
      } else wrap.append(h('p.small.muted', '朗读要用麦克风，设置里可以试。'));
    }
    return wrap;
  }

  private diaryAnswer(value: string, b: DiaryBlank): void {
    const d = this.diary!;
    if (!value.trim()) return;
    if (checkBlank(value, b)) {
      if (d.misses === 0) d.firstTry++;
      if (WORD_BY_ID[b.id]) reviewedByWriting(this.ctrl.state, WORD_BY_ID[b.id]); // 写对就算复习 (rev 51)
      d.msg = `对：${b.form}`;
      d.at++;
      d.misses = 0;
    } else if (++d.misses >= DIARY_MISSES) {
      d.msg = `是「${b.form}」。记住它，接着填。`;
      d.revealed.add(d.at);
      d.at++;
      d.misses = 0;
    } else {
      d.msg = `不对，再想想（还能错 ${DIARY_MISSES - d.misses} 次）`;
    }
    const page = DIARY.find((p) => p.scene === d.scene)!;
    if (d.at >= blanksOf(page).length && pageState(this.ctrl.state, d.scene) !== 2) {
      const xp = this.ctrl.diaryDone(d.scene, d.firstTry);
      d.msg = `复原了这一页。${xp ? `经验 +${xp}（一次填对 ${d.firstTry} 空）` : ''}`;
    }
    this.render();
  }

  private async diaryReadLine(): Promise<void> {
    const d = this.diary;
    const s = this.ctrl.state;
    if (!d || listening() || !canListen() || pageState(s, d.scene) !== 2 || s.flags[`diaryRead_${d.scene}`]) return;
    const lines = pageLines(DIARY.find((p) => p.scene === d.scene)!);
    const at = d.readAt;
    const target = lineText(lines[at]);
    d.readMsg = '录音中……读完松开';
    this.render();
    const heard = await listenOnce({ hold: true });
    if (this.diary !== d || d.readAt !== at) return;
    if (heard === null) d.readMsg = '';
    else if (!heard.length) d.readMsg = '没听清，再读一次';
    else if (!shadowOk(target, heard)) d.readMsg = `听到的是「${heard[0]}」，清晰度 ${clarity(target, heard, lastConfidence)}，再读一次`;
    else {
      d.readAt++;
      d.readMsg = `第 ${at + 1} 句读得像，清晰度 ${clarity(target, heard, lastConfidence)}`;
      if (d.readAt >= lines.length) {
        const xp = this.ctrl.diaryRead(d.scene);
        d.readMsg = `整页读完了。${xp ? `经验 +${xp}` : ''}`;
      }
    }
    this.render();
  }

  // ---- 默写对决 ---------------------------------------------------------------------

  /** 默写对决: after a wrong answer the next word waits until Enter. */

  private screen: ScreenRun | null = null;
  /** 入学测试 / 分级考核: run is null while picking the starting band. */
  private place: { run: PlaceRun | null; daily: boolean; hold: boolean; board?: PickBoard; picked: Set<string>; go?: boolean; paused?: boolean } | null = null;

  showPlacement(daily: boolean, run: PlaceRun | null = null): void {
    this.place = { run, daily, hold: false, picked: new Set() };
    this.show('place');
  }

  private placeBody(): HTMLElement {
    const pl = this.place!;
    const wrap = h('div');
    const run = pl.run;
    if (!run) {
      // Lucas 11-26: whole words to click instead of truncated band lines; invented words mixed in; the typing check
      // then starts where the clicks point.
      if (!pl.board) pl.board = this.ctrl.placeBoard();
      const board = pl.board;
      const picked = pl.picked;
      const count = h('span.small.muted', `已点 ${picked.size} 个`);
      wrap.append(
        h('div.place-head', portrait('考官', 3) ?? '', h('div', h('div.place-say', '「Was kannst du schon?」'), h('div.small.muted', '点出你认识的词，我再考几道打字题。等级只会往上调，随时能停。有几个词是假的，别乱点。'))),
        h('p.place-ask', '点出你认识的词：'),
      );
      // 1.0.12 (#99): the groups reach the test's cap (200), so the 161–200 bands are on the board too.
      const groups: Array<[string, number, number]> = [['A1', 1, 30], ['A2', 31, 80], ['B1', 81, 120], ['B2', 121, 160], ['C1', 161, PLACE_CAP]];
      for (const [label, glo, ghi] of groups) {
        const tiles = board.items.filter((it) => {
          const lo = bandRange(it.band)[0];
          return lo >= glo && lo <= ghi;
        });
        if (!tiles.length) continue;
        const grid = h('div.place-words');
        for (const it of tiles) {
          const btn = h(`button.place-word-tile${picked.has(it.key) ? '.on' : ''}`, {}, it.label) as HTMLButtonElement;
          btn.onclick = () => {
            if (picked.has(it.key)) picked.delete(it.key);
            else picked.add(it.key);
            btn.classList.toggle('on', picked.has(it.key));
            count.textContent = `已点 ${picked.size} 个`;
          };
          grid.append(btn);
        }
        wrap.append(h('div.place-stage', label), grid);
      }
      wrap.append(
        h(
          'div.row.place-go',
          { style: 'margin-top:12px;align-items:center;gap:10px' },
          h('button.btn.primary', { onclick: () => this.ctrl.placeFromPicks(board, picked) }, '点好了，开始确认 →'),
          h('button.btn', { onclick: () => this.ctrl.placeStart(0) }, '不点了，从头开始测'),
          count,
        ),
      );
      return wrap;
    }
    const top = topPassed(run);
    const lv = levelFor(top);
    if (run.outcome) {
      const o = run.outcome;
      const rz = o.region === 1 ? '余烬营地' : AREAS.find((a) => a.region === o.region)?.zh ?? '';
      const far = o.region > (this.ctrl.state.region ?? 1);
      wrap.append(
        h('h3', o.gained.length ? `测完了：从 ${o.level} 级起步，进第 ${o.region} 区「${rz}」。` : top < 0 ? '测完了：从头开始最合适。' : `测完了：测出 ${levelFor(top)} 级，你现在的等级已经够了。`),
        o.retired || o.half ? h('p', [o.retired ? `写对 ${o.retired} 个，直接斩杀。` : '', o.half ? `差一点的 ${o.half} 个，野外再写对一次就归名。` : ''].join('')) : '',
        o.gaps ? h('p', `没写出来的 ${o.gaps} 个会作为复习怪跟着你，经验照拿。`) : '',
        o.placed ? h('p', `没考到的 ${o.placed} 个先算你会，守火人以后会抽着问。想快点问完，就找考官筛选。`) : '',
        // 1.0.12 (#94): the 入学礼 and a button straight to the entry region.
        o.kit ? h('p', `入学礼：一套 ${o.kit.tier} 档装备，${o.kit.gold} 金币${o.kit.tablets ? `，药片补了 ${o.kit.tablets} 片` : ''}。`) : '',
        far
          ? h('div.row', h('button.btn.primary.duel-next', { onclick: () => { pl.go = true; this.close(); } }, `去第 ${o.region} 区「${rz}」 ↵`), h('button.btn', { onclick: () => this.close() }, '先留在这里'))
          : h('div.row', h('button.btn.primary.duel-next', { onclick: () => this.close() }, '出发 ↵')),
      );
      return wrap;
    }
    const [lo, hi] = bandRange(run.band);
    const need = run.extended ? PLACE.per + PLACE.extra : PLACE.per;
    const mine = run.results.filter((r) => r.band === run.band).slice(-run.asked);
    const pips = h('div.place-pips', ...Array.from({ length: need }, (_, k) => h(`i${mine[k] ? (mine[k].res === 'ok' || mine[k].res === 'half' ? '.ok' : '.no') : ''}`)));
    const at = h('span.place-at', h('b', `${lo}–${hi} 级`), pips);
    const sum = `目前测出：${top < 0 ? '从头开始' : `${lv} 级起步（第 ${regionFor(lv)} 区）`}`;
    const l = run.last;
    const finish = () => this.ctrl.placeFinish(run, pl.daily);
    // The answer that was wrong stays, corrected, until Enter (also after the last one).
    if (l && !l.other && (l.res === 'half' || l.res === 'wrong') && (pl.hold || run.over)) {
      const a = wordAnswer(l.word, l.input, sayButton(() => this.ctrl.speak(fullForm(l.word))));
      const next = run.over ? nextKey('看结果 ↵', finish) : nextKey('下一个 ↵', () => { pl.hold = false; this.render(); });
      wrap.append(answerSheet({ at, sum, ...this.clueRows(l.word, true), entry: a.entry, notes: [a.mine, l.res === 'half' ? `差一点，也算会。${l.verdict.notes[0] ?? ''}` : ''], keys: [next] }));
      return wrap;
    }
    const last = !l || l.other ? '' : l.res === 'skip' ? h('span', '不会 · ', nounEl(l.word)) : h('span', '✓ ', nounEl(l.word));
    if (run.over) {
      wrap.append(answerSheet({ at, sum, last, line: h('div.qs-word', '测完了'), keys: [nextKey('看结果 ↵', finish)] }));
      return wrap;
    }
    const w = run.current!;
    const c = run.claim;
    // 1.0.12 (#93): say when a band was skipped after 5/5, or when the test went back to check a skipped band.
    const task = run.verifying
      ? `上一段没过，回头确认刚才跳过的 ${lo}–${hi} 级。`
      : run.skipped !== null && run.skipped === run.band - 1
        ? `上一段全对，${bandRange(run.skipped).join('–')} 级先跳过；这一段没过会回头问。`
        : c && !run.results.length
          ? (c.top < 0 ? '你点的词不多，从头开始考。' : `按你点的词，先从 ${bandRange(run.start).join('–')} 级考起${run.start < c.top ? `（比你点到的 ${bandRange(c.top)[0]} 级低一点，从有把握的地方开始）` : ''}。`) +
            (c.fakes.length ? `你点了 ${c.fakes.length} 个不存在的词（${c.fakes.join('、')}），起点往下调了。` : '')
          : '';
    const go = (v: string) => {
      this.ctrl.placeAnswer(run, v);
      const wrong = run.last?.res !== 'ok' && !run.last?.other;
      if (run.over && !wrong) return finish();
      pl.hold = wrong && !run.over;
      this.render();
    };
    const skip = () => {
      this.ctrl.placeAnswer(run, '', true);
      pl.hold = false;
      if (run.over) return finish();
      this.render();
    };
    const box = answerBox({ hint: wordHint(w), send: go });
    // 近义容错: the word stays; what you wrote is a real word, only not this one.
    const other = l?.other ? h('div.bt-why', '你写的 ', nounEl(l.other), ` 是「${meaningShort(l.other, this.ctrl.state.settings)}」。这题要的是另一个词，想不起来就点「不会」。`) : '';
    wrap.append(
      answerSheet({
        at, sum, last, task,
        ...this.clueRows(w),
        entry: box,
        notes: [other],
        uml: umlautButtons(box),
        keys: [
          h('button.btn.ghost', { onclick: () => { this.ctrl.placeStop(run); this.render(); } }, '后面都不会了，结束'),
          h('button.btn', { onclick: skip }, '不会'),
          h('button.btn.primary', { onclick: () => box.value.trim() && go(box.value) }, '写 ↵'),
        ],
      }),
    );
    return wrap;
  }

  /** Called by the controller once a run starts or its outcome is in. */
  setPlaceRun(run: PlaceRun): void {
    if (!this.place) return;
    this.place.run = run;
    this.place.hold = false;
    this.render();
  }
  private screenHold = false;
  private screenHelp = false;

  // ---- 篝火「抽查和复习」(1.0.13): due 语境复习 + 推定会 spot checks, a round at a time, nothing at stake ----
  private camp: CampRun | null = null;
  private campHold = false;

  showCamp(run: CampRun): void {
    this.camp = run;
    this.campHold = false;
    this.show('camp');
  }

  /** The question that was answered last: its line stays on the paper, corrected. */
  private campAsked: CampRun['q'] = null;
  /** What picks an answer of the question on the page (keys 1–9). */
  private campPick: ((v: string) => void) | null = null;

  private campKey(e: KeyboardEvent): void {
    const o = this.open === 'camp' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey ? this.camp?.q?.options?.[Number(e.key) - 1] : undefined;
    if (o === undefined || !this.campPick) return;
    e.preventDefault();
    this.campPick(o);
  }

  /** 语法补考: the mark that opens the entry under the question, and the box it opens in. */
  private campBook(q: Question, done: boolean, back: () => void): { chip: HTMLElement; box: HTMLElement } | null {
    const m = q.gram ? gramMark(q, q.word, done) : null;
    if (!m) return null;
    const box = h('div.qs-book');
    let open = false;
    const chip = h('button.bt-link', { type: 'button', tabindex: -1, title: '看语法书这一条', onmousedown: (e: Event) => e.preventDefault(), onclick: () => ((open = !open), clear(box).append(open ? entryBrief(m.page) ?? '' : ''), back()) }, `语法 · ${m.zh}`);
    return { chip, box };
  }

  private campBody(): HTMLElement {
    const run = this.camp!;
    const wrap = h('div');
    const total = campTotal(run);
    const l = run.last;
    const held = this.campHold && l && this.campAsked;
    const at = `第 ${Math.min(held ? run.at : run.at + 1, total)} / ${total} 题${!l && total > 1 ? '。随时能离开，答过的都算数' : (held ? this.campAsked : run.q)?.gram ? ' · 很久没练的语法' : ''}`;
    const sum = [run.right ? `对 ${run.right}` : '', run.shaky ? `差一点 ${run.shaky}` : '', run.wrong ? `错 ${run.wrong}` : '', campGain(run)].filter(Boolean).join(' · ');
    const bar = Math.min(run.at, total) / total;
    const r1 = l?.review;
    const w = r1?.word;
    const tips = l ? l.notes.filter((n) => n !== l.full && !n.startsWith('正确答案')) : [];
    const more = r1?.confirmed ? `这一段几乎全对，另外 ${r1.confirmed} 个测试跳过的词一起确认了。` : '';
    this.campPick = null;
    // Wrong, or 差一点: the sentence with the right word in it, until Enter.
    if (held) {
      const asked = this.campAsked!;
      const said = l.full ?? l.answer;
      const d = doneRows(asked, false, l.input, l.answer, w, sayButton(() => this.ctrl.speak(said)));
      const next = () => (wrap.querySelector('button.duel-next') as HTMLButtonElement | null)?.focus();
      const book = this.campBook(asked, true, next);
      const notes: Array<HTMLElement | string> = [...(d.notes ?? [])];
      if (l.slip && r1) {
        // 三档判分 (手机复习页教学评估 1): 差一点 = the right word with its form off, counted as 勉强通过.
        notes.push(`差一点：词对了，${l.slip.what}。${r1.placed ? '确认会了，永久斩杀' : `不算忘${r1.next ? `，下次 ${gapZh(r1.next)}` : ''}`}`, ...l.slip.lines);
        const def = l.slip.book ? BOOK_DEFS.find((x) => x.id === l.slip!.book) : undefined;
        if (def) {
          const box = h('div.qs-book');
          let open = false;
          // Enter still goes on after opening it: the focus goes back to 「下一题」.
          const toggle = () => ((open = !open), clear(box).append(open ? entryBrief(def.id) ?? '' : ''), next());
          notes.push(h('div', h('button.btn.small.ghost', { onclick: toggle }, pxIcon('gram'), `语法：${def.tab}`)), box);
        }
      } else if (w && r1) notes.push(h('div.bt-why', nounEl(w, fullFormLong(w)), r1.placed ? '　它会作为复习怪跟着你，等级不受影响。' : '　它会作为复习怪跟着你。'), ...tips);
      else notes.push(...tips);
      wrap.append(answerSheet({ at, sum, bar, ...d, task: book ? h('span', d.task ?? '', ' · ', book.chip) : d.task, notes: [...notes, more, book?.box ?? ''], keys: [nextKey(run.q ? '下一题 ↵' : '看结果 ↵', () => { this.campHold = false; this.render(); })] }));
      return wrap;
    }
    // Right: straight on, one line about the last one. 大小写和 ae / oe / ue / ss 不扣分，但提醒 (手机复习页教学评估 5).
    const reminder = tips.length ? `　提醒：${tips.join('；')}` : '';
    const last = l?.ok && !l.slip
      ? w && r1
        ? h('span', '✓ ', nounEl(w), r1.placed ? '　确认会了，永久斩杀' : r1.next ? `　下次 ${gapZh(r1.next)}` : '　以后不用再复习了', reminder, more ? `　${more}` : '')
        : h('span', `✓ ${l.full ?? l.answer}`, reminder)
      : '';
    if (!run.q) {
      const left = this.ctrl.campLeft();
      const again = this.ctrl.campBadge();
      const rest = [left.due || !left.gram ? `到期的 ${left.due} 个` : '', left.placed ? `测试跳过的 ${left.placed} 个` : '', left.gram ? '几条很久没练的语法' : ''].filter(Boolean).join('，');
      wrap.append(
        answerSheet({
          at, sum: campGain(run), bar: 1, last,
          line: h('div.qs-word', `对 ${run.right}${run.shaky ? `，差一点 ${run.shaky}` : ''}，错 ${run.wrong}`),
          under: [again ? `还剩：${rest}。` : '都问完了。'],
          keys: again ? [h('button.btn', { onclick: () => this.close() }, '离开'), nextKey('再来一组 ↵', () => { this.close(); this.ctrl.openCamp(); })] : [nextKey('离开 ↵', () => this.close())],
        }),
      );
      return wrap;
    }
    const q = run.q;
    const send = (v: string) => {
      this.campAsked = q;
      this.ctrl.campAnswer(run, v);
      this.campHold = !run.last?.ok || !!run.last?.slip;
      this.render();
    };
    const book = this.campBook(q, false, () => (wrap.querySelector('input.duel') as HTMLInputElement | null)?.focus());
    // A grammar that never came: its rule in one line first.
    const rule = q.gram && newGram(this.ctrl.state, q.gram) ? entryById(gramMark(q, q.word)?.page)?.one : undefined;
    const notes = [rule ? h('div.bt-why', `规则：${rule}`) : '', book?.box ?? ''];
    const task = (t: HTMLElement | string | undefined) => (book ? h('span', t ?? '', ' · ', book.chip) : t);
    const skip = h('button.btn', { onclick: () => send('') }, '不会');
    if (q.options) {
      const rows = pickRows(q, send);
      this.campPick = send;
      wrap.append(answerSheet({ at, sum, bar, last, ...rows, task: task(rows.task), notes, keys: [skip] }));
      return wrap;
    }
    // 德语释义: the Chinese is a tap away.
    const zh = q.zhHidden ? h('button.bt-link', { type: 'button', tabindex: -1, onclick: (e: Event) => { const el = e.currentTarget as HTMLElement; el.replaceWith(q.zhHidden!); r.box.focus(); } }, '看中文') : undefined;
    const { box, ...r0 } = askRows(q, send, zh);
    const r = { box };
    wrap.append(
      answerSheet({
        at, sum, bar, last, ...r0, task: task(r0.task), notes,
        keys: [skip, h('button.btn.primary', { onclick: () => box.value.trim() && send(box.value) }, '写 ↵')],
      }),
    );
    return wrap;
  }

  /** 主城全量筛选 (0.6.x): one word at a time, Chinese only, no damage, no timer. */
  showScreen(run: ScreenRun): void {
    this.screen = run;
    this.screenHold = false;
    this.show('screen');
  }

  private screenBody(): HTMLElement {
    const run = this.screen!;
    const s = this.ctrl.state;
    const scopeZh = run.scope === 'all' ? '全部' : run.scope === 'placed' ? '测试跳过的词' : `第 ${run.scope} 区`;
    const wrap = h('div');
    if (this.screenHelp)
      wrap.append(
        h('div.lb-help',
          h('p', '看中文写德语，名词带冠词。写对就永久斩杀，经验存在它住的格子。'),
          h('p', '从易到难：先问没考过的，再问写错和跳过的。'),
          h('p.small.muted', '随时能离开，下次接着问。'),
        ),
      );
    // 1.0.103 (Lucas 2026-12-16): where you are in the round, and a bar. 1.0.105 (Lucas 2026-12-22): by batch —
    // never asked → wrong or skipped → 待验证; k / N count inside the batch and start again at a new one.
    // 1.0.108: the other batches only while they hold something.
    const b = screenBatches(s, run.scope);
    const done = Math.min(run.batchDone, run.total);
    const l = run.near ? undefined : run.last;
    const held = !!l && this.screenHold && (!l.ok || !!l.typo);
    const at = `${scopeZh} · ${run.batch ? BATCH_ZH[run.batch] : ''} ${Math.min(held ? Math.max(1, done) : done + 1, Math.max(1, run.total))} / ${run.total}`;
    const sum = [
      run.batch !== 'redo' && b.redo.length ? `写错 ${b.redo.length}` : '',
      run.batch !== 'verify' && b.verify.length ? `待验证 ${b.verify.length}` : '',
      b.today ? `明天再验证 ${b.today}` : '',
      b.cut ? `已斩杀 ${b.cut}` : '',
      run.cut.length ? `这次斩杀 ${run.cut.length}` : '',
    ].filter(Boolean).join(' · ');
    const bar = run.total ? done / run.total : 0;

    // Wrong, or one letter off: the right form stands where the box was, until Enter.
    if (held && l) {
      const w = l.typo ? l.wrote ?? l.word : l.word;
      const a = wordAnswer(w, l.input, sayButton(() => this.ctrl.speak(fullForm(w))));
      wrap.append(
        answerSheet({
          at, sum, bar, ...this.clueRows(l.word, true),
          entry: a.entry,
          notes: [a.mine, l.typo ? '差一个字母，算你基本会。明天再写对一次就斩杀。' : l.failed ? '没写出来，回野外再练。' : '这个留到野外学。'],
          keys: [nextKey('下一个 ↵', () => { this.screenHold = false; this.render(); })],
        }),
      );
      return wrap;
    }

    // The last answer, one line: the page went straight on.
    const lastRow = (): HTMLElement | string => {
      if (!l) return '';
      if (l.skipped) return l.failed ? h('span', '没写出来，回野外再练 · ', nounEl(l.word, fullFormLong(l.word))) : h('span', '跳过，留到野外学');
      if (!l.ok || l.typo) return '';
      const w = l.wrote ?? l.word;
      const where = l.scene ? `经验在「${l.scene.zh}」，到那里领` : '';
      return h(
        'span',
        ...(l.verified ? ['✓ 验证通过，斩杀 · ', nounEl(w), `　${where || '隔天还写得出来'}`] : l.pend ? ['✓ 写对了 · ', nounEl(w), '　之前看过它的答案，明天再写对一次就斩杀'] : ['✓ 斩杀 · ', nounEl(w), `　${where || (l.placed ? '测试跳过的词，确认会了' : '它已经斩杀过了')}`]),
        ' ', sayButton(() => this.ctrl.speak(fullForm(w))),
        // 1.0.103 (Lucas 2026-12-16): a same-Chinese word retires the one you wrote; the one asked stays to learn.
        l.wrote && l.wrote.id !== l.word.id ? h('div', '同一个中文有两个词。斩杀的是你写的 ', nounEl(w), '，另一个以后还会遇到') : '',
        ...(l.verdict?.notes ?? []).map((n) => h('div', n)),
      );
    };
    const last = lastRow();

    if (run.over) {
      const lines: Array<HTMLElement | string> = [];
      let exam = false;
      if (run.scope === 'placed') lines.push(h('p', `测试跳过的词还剩 ${screenPool(s, 'placed').length} 个没确认。`));
      const regions = run.scope === 'all' ? Array.from({ length: Math.max(3, s.region ?? 1) }, (_, i) => i + 1) : [run.scope === 'placed' ? (s.region ?? 1) : Number(run.scope)];
      for (const r of regions) {
        const x = regionLeft(s, r);
        lines.push(h('p', `第 ${r} 区：归名 ${x.learned} 个，还剩 ${x.left} 个要学（共 ${x.total} 个）。`));
        // A region more than half retired → the placement test can move you up.
        if (x.left * 2 < x.total && this.ctrl.canPlaceNow())
          exam = !!lines.push(h('div.row', h('button.btn.primary', { onclick: () => { this.close(); this.ctrl.openPlacement(true); } }, `第 ${r} 区的词你大多会了，去分级考核 →`)));
      }
      wrap.append(last ? h('div.qs-last', last) : '', h('h3', `这次斩杀 ${run.cut.length} 个词。${run.current ? '' : `${scopeZh}这一轮问完了。`}`), b.today ? h('p', `还有 ${b.today} 个，明天再写对一次就斩杀。`) : '', ...lines, h('div.row', exam ? h('button.btn', { onclick: () => this.close() }, '离开') : nextKey('离开 ↵', () => this.close())));
      return wrap;
    }

    const w = run.current!;
    const go = (v: string) => {
      this.ctrl.screenAnswer(run, v);
      this.screenHold = !run.near && (!run.last?.ok || !!run.last?.typo);
      // 1.0.106 (Lucas 2026-12-22「写对后能不能做个读音」): read the right form once the answer is judged — right or
      // wrong (the right form is what to remember). Not before: the question itself stays silent.
      const said = !run.near && run.last && !run.last.skipped ? run.last.wrote ?? run.last.word : null;
      if (said) this.ctrl.speak(fullForm(said));
      this.render();
    };
    const skip = () => {
      this.ctrl.screenAnswer(run, '', true);
      this.screenHold = false;
      this.render();
    };
    const box = answerBox({ hint: wordHint(w), send: go });
    // 近义容错 (1.0.103): the word stays; the feedback is about this answer, not the last word.
    const near = run.near
      ? [
          h('div.bt-why', '你写的 ', nounEl(run.near.wrote), ` 是「${run.near.wrote.zh}」：意思接近，这里要的是另一个词。${run.near.hints.length ? '看例句，空里就是它：' : ''}`),
          ...run.near.hints.map((x) => h('div.bt-why', x.line, h('span.qs-hint', x.zh))),
        ]
      : [];
    wrap.append(
      answerSheet({
        at, sum, bar, last, ...this.clueRows(w),
        entry: box, notes: near, uml: umlautButtons(box),
        keys: [h('button.btn', { onclick: skip }, '不会，下一个'), h('button.btn.primary', { onclick: () => box.value.trim() && go(box.value) }, '写 ↵')],
      }),
    );
    return wrap;
  }

  // ---- Chest (言灵锁) -------------------------------------------------------------

  /** `plain`: it was opened without trying the lock. */
  private chest: { chest: HeldChest; word: Word; result?: ReturnType<Controller['openLockedChest']>; plain?: boolean; syn?: string; seen?: boolean } | null = null;

  showChest(c: NonNullable<Panels['chest']>): void {
    this.chest = { ...c };
    this.show('chest');
  }

  private playChest(c: HeldChest, result: ChestResult, title: string, done: () => void): void {
    playChest({ kind: c.kind, title, result, calm: !!this.ctrl.state.settings.lessMotion }, done, this.ctrl.chestSfx);
  }

  private chestBody(): HTMLElement {
    const c = this.chest!;
    const { kind } = c.chest;
    const wrap = h('div');
    if (!c.result) {
      const input = h('input.lock', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: hasArticleQuestion(c.word) ? 'der / die / das + 名词' : '' }) as HTMLInputElement;
      const go = () => {
        // 1.0.12 试玩 25: an empty box does not try the lock (a stray Enter would waste the reroll); Esc opens it plain.
        if (!input.value.trim()) return input.focus();
        // 近义容错 (1.0.12): a 近义 word does not try the lock — write it again.
        if (synonymHit({ type: 'typed', answer: fullForm(c.word), withArticle: hasArticleQuestion(c.word) }, c.word, input.value)) {
          c.syn = `${input.value.trim()}：${SYN_NOTE}`;
          return this.render();
        }
        c.result = this.ctrl.openLockedChest(c.chest, c.word, input.value);
        this.render();
        // 精英宝箱 with the lock right and no item: the animation has said it all, so there is no second page to close.
        const over = c.result.ok && !!noItemLine(kind, c.result);
        if (this.ctrl.state.settings.chestAnim !== false) this.playChest(c.chest, c.result, `${chestName(c.chest)} · ${lockSays(kind, c.result.ok)}`, () => over && this.chest === c && this.close());
      };
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          go();
        }
      });
      const still = !!c.seen || !!this.ctrl.state.settings.lessMotion;
      c.seen = true;
      wrap.append(
        h('div.lock-top',
          chestPicture(kind, still, (n) => this.ctrl.chestSfx.rune(n)),
          h('div', h('p', lockRule(kind)), ...this.writeClue(c.word)),
        ),
        c.syn ? h('div.note', { style: 'color:var(--gold, #ffcf4a)' }, c.syn) : '',
        h('div.typing', input, umlautButtons(input), h('button.btn.primary', { onclick: go }, '开锁 ↵')),
      );
      return wrap;
    }
    const r = c.result;
    if (!c.plain) wrap.append(h(`div.feedback.${r.ok ? 'ok' : 'no'}`, r.ok ? '锁开了：' : '锁没认出来，正确是 ', nounEl(c.word), r.ok ? (!isEliteChest(kind) ? `。品质${r.rolls.length > 1 ? '各' : ''}掷了两次。` : r.rolls.length ? '。碎片翻倍，品质掷了两次。' : '。碎片翻倍。') : '。箱子还是开了。'));
    if (lootLine(r)) wrap.append(h('p', lootLine(r)));
    if (noItemLine(kind, r)) wrap.append(h('p.muted', `${noItemLine(kind, r)}。`));
    if (r.stone) wrap.append(h('p.stone-row', ...stoneRow()));
    const bag = h('div.bag');
    for (const it of r.items) bag.append(h(`div.item.${it.quality}`, h('div', this.itemBody(it))));
    wrap.append(bag);
    // 精英 2.0 专属奖励 (62+): the item, or every 言石 you wear one question further.
    if (r.swap) wrap.append(h('div.acts', h('button.btn', { title: '这件装备就不要了', onclick: () => { this.ctrl.swapChestGear(r); this.render(); } }, `不要装备，${r.swap} 颗言石各 +1 题`)));
    return wrap;
  }

  // ---- Shop (Mira) ---------------------------------------------------------------

  /** Which 「用德语说」 box is open: `c:hint` (consumable), `b:3` (shelf item 3), `s:<item id>` (selling), or null. */
  saying: string | null = null;
  /** 三角度体检 7: the 「一键卖白绿」 button was pressed once and now asks to confirm. */
  sellAllArmed = false;
  /** The bag item whose 「丢弃」 was clicked once: a second click on 「确定丢弃」 deletes it (试玩 30). */
  dropAsk: string | null = null;
  /** When 「丢弃」 was clicked: a double click doesn't count as the confirm. */
  private dropAt = 0;
  shopMsg: { text: string; tone: 'ok' | 'no' } | null = null;

  private toggleSay(key: string): void {
    this.saying = this.saying === key ? null : key;
    this.shopMsg = null;
    this.render();
  }

  /** The optional German box under a card (商店说德语, 1.0.10): one input, umlauts and a button across the card. */
  private sayBox(hint: string, btn: string, go: (text: string) => void, wide = false): HTMLElement {
    const line = h('input.buy-line', { type: 'text', autocomplete: 'off', spellcheck: 'false' }) as HTMLInputElement;
    const send = () => line.value.trim() && go(line.value);
    line.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        send();
      }
    });
    return h(wide ? 'div.buybox' : 'div.saybox', h('div.small.muted', hint), h('div.typing', line, umlautButtons(line), h('button.btn.primary', { onclick: send }, btn)));
  }

  private shop(): HTMLElement {
    const s = this.ctrl.state;
    const shop = ensureShop(s);
    const wrap = h('div');
    const rc = refreshCost(s);
    const pat = buyPattern(s.level);
    wrap.append(
      h(
        'div.hud-row',
        h('span', `金币 `, h('b', String(s.gold))),
        h('button.btn.small', { disabled: s.gold < rc, onclick: () => { this.ctrl.shopRefresh(); } }, rc ? `刷新货架（${rc} 金币）` : '刷新货架（这小时免费）'),
      ),
      h('p.small.muted', '直接点就能买卖。点「用德语说」：说对了买打九折，用上你这一级的说法打八五折；卖多给一成。'),
      shopFactor(s) < 1 ? h('p.small', `有人替你说了话：本区再打 ${Math.round(shopFactor(s) * 100) / 10} 折，已算进价格。`) : '',
    );
    // Wishlist.
    const wishSlot = h('select', { onchange: (e: Event) => { shop.wish.slot = ((e.target as HTMLSelectElement).value || undefined) as Slot | undefined; this.ctrl.persist(); } }) as HTMLSelectElement;
    wishSlot.append(h('option', { value: '' }, '任意部位'));
    for (const sl of ['pen', 'coat', 'amulet', 'dict', 'glasses', 'phones'] as Slot[]) wishSlot.append(h('option', { value: sl, selected: shop.wish.slot === sl }, SLOT_ZH[sl]));
    // A purple weapon has a 大词条, a green one a percentage (1.0.125): one of the two can be wished for.
    const wishLine = h('select', { onchange: (e: Event) => {
      const [kind, key] = (e.target as HTMLSelectElement).value.split(':');
      shop.wish.fx = kind === 'fx' ? (key as FxId) : undefined;
      shop.wish.affix = kind === 'aff' ? (key as AffixKey) : undefined;
      this.ctrl.persist();
    } }) as HTMLSelectElement;
    wishLine.append(
      h('option', { value: '' }, '任意词条'),
      h('optgroup', { label: '史诗武器' }, ...FX_IDS.map((k) => h('option', { value: `fx:${k}`, selected: shop.wish.fx === k }, FX[k].zh))),
      h('optgroup', { label: '优秀武器' }, ...WEAPON_AFFIX.map((k) => h('option', { value: `aff:${k}`, selected: shop.wish.affix === k }, AFFIX_ZH[k](0).replace(/[+\-]?0(\.0)?%?/, '').trim() || k))),
    );
    wrap.append(h('div.hud-row.small', { style: 'justify-content:flex-start;align-items:center' }, h('span.muted', '心愿单（刷新时出现的概率约 ×3）：'), wishSlot, wishLine));

    if (this.shopMsg) wrap.append(h(`div.feedback.${this.shopMsg.tone}`, this.shopMsg.text));

    // 物品栏 (2026-11-22): 纸条 and 药片, one at a time.
    const cons = h('div.bag');
    for (const k of ['hint', 'tablet'] as Consumable[]) {
      const c = CONSUMABLE[k];
      const full = itemPrice(s, k);
      const buyIt = (text?: string) => {
        const r = this.ctrl.buyConsumable(k, text);
        if (r.ok) {
          this.saying = null;
          this.shopMsg = { text: `Mira：「${miraSays(r.verdict)}」花了 ${r.paid} 金币，现在有 ${itemCount(s, k)} 个${c.zh}。${r.verdict?.notes.join(' ') ?? ''}`, tone: 'ok' };
        } else if (r.reason === 'sentence') this.shopMsg = { text: `Mira 没听懂。可以说：${r.verdict?.correct ?? ''} ${r.verdict?.notes.join(' ') ?? ''}`, tone: 'no' };
        else if (r.reason === 'full') this.shopMsg = { text: `${c.zh}已经带满了（上限 ${itemCap(s, k)}）。`, tone: 'no' };
        else this.shopMsg = { text: `钱不够：要 ${r.paid} 金币。`, tone: 'no' };
        this.render();
      };
      const key = `c:${k}`;
      cons.append(
        h(
          'div.item.buy',
          h('div', h('b', `${c.zh}（${c.de}）`), h('div.small', c.use), h('div.small', `现有 ${itemCount(s, k)} / ${itemCap(s, k)}`)),
          h('div.acts', h('button.btn', { onclick: () => buyIt() }, `买 ${full}`), h('button.btn.ghost', { onclick: () => this.toggleSay(key) }, `用德语说 ${saidPrice(full, true)} 起`)),
          this.saying === key ? this.sayBox(`${endZh(pat.show)}东西：${c.de}。别的说法说对了也打九折。`, '买 ↵', (t) => buyIt(t)) : null,
        ),
      );
    }
    wrap.append(h('h3', '消耗品'), cons);

    const shelf = h('div.bag');
    shop.items.forEach((it, i) => {
      const p = price(s, it);
      const n = SLOT_NOUN[it.slot];
      const buyIt = (text: string | null) => {
        const r = this.ctrl.shopBuy(i, text);
        if (r.ok) {
          this.saying = null;
          this.shopMsg = { text: `Mira：「${miraSays(r.verdict)}」花了 ${r.paid} 金币，${it.name} 放进了背包。${r.verdict?.notes.join(' ') ?? ''}`, tone: 'ok' };
        } else if (r.reason === 'sentence') this.shopMsg = { text: `Mira 没听懂。正确说法：${r.verdict?.correct ?? ''} ${r.verdict?.notes.join(' ') ?? ''}`, tone: 'no' };
        else if (r.reason === 'gold') this.shopMsg = { text: `钱不够：要 ${r.paid} 金币。`, tone: 'no' };
        else this.shopMsg = { text: '背包满了，先卖掉一些。', tone: 'no' };
        this.render();
      };
      const key = `b:${i}`;
      shelf.append(
        h(
          `div.item.shopc.${it.quality}`,
          h('div', this.itemBody(it)),
          h('div.acts', h('button.btn', { disabled: s.gold < p, onclick: () => buyIt(null) }, `买 ${p}`), h('button.btn.ghost', { onclick: () => this.toggleSay(key) }, `用德语说 ${saidPrice(p, true)} 起`)),
        ),
      );
      if (this.saying === key) shelf.append(this.sayBox(`用德语说「我要这个${n.zh}」：${endZh(pat.show)}东西：${n.nom}。这样说只要 ${saidPrice(p, true)} 金币，别的说法说对了 ${saidPrice(p)}。`, '买 ↵', (t) => buyIt(t), true));
    });
    if (!shop.items.length) shelf.append(h('p.muted.small', '货架空了。刷新一下吧。'));
    wrap.append(h('h3', '货架'), shelf);

    // 盲盒摊 (0.6, 26 级): read the German label to know what is inside.
    if (s.level >= BLIND_FROM) {
      const boxes = blindBoxes(s, this.ctrl.rng);
      wrap.append(
        h('h3', '盲盒摊：读懂盒子上的德语，就知道里面是什么'),
        h(
          'div.row',
          { style: 'flex-wrap:wrap;gap:8px' },
          ...boxes.map((b, i) =>
            h(
              'div.panel',
              { style: 'padding:8px 10px;min-width:220px' },
              h('div', { style: 'font-family:var(--mono);color:var(--gold, #ffcf4a)' }, `「${boxLabel(b)}」`),
              h('button.btn.small', {
                disabled: s.gold < boxPrice(s, b),
                onclick: () => {
                  const r = buyBox(s, i, this.ctrl.rng, CONFIG.loot.bagSize);
                  this.shopMsg = r.ok ? { text: `打开盒子：${r.item!.name}`, tone: 'ok' } : { text: r.why ?? '买不了', tone: 'no' };
                  this.ctrl.persist();
                  this.render();
                },
              }, `买（${boxPrice(s, b)} 金币）`),
            ),
          ),
        ),
      );
    }
    // Selling.
    wrap.append(h('h3', `卖掉，或分解成 3 片碎片（现在有 ${shardBalance(s, gearRegion(s))} 片，在篝火换装备）`));
    // 三角度体检 7 (12-10): one click sells every plain white / green piece in the bag (never worn, set, engraved or gemmed).
    const junk = s.bag.filter((it) => (it.quality === 'white' || it.quality === 'green') && !it.set && !it.socket && !it.gem);
    if (junk.length) {
      const total = junk.reduce((n, it) => n + sellPrice(s, it), 0);
      wrap.append(
        h('div.row', {},
          ...(this.sellAllArmed
            ? [
                h('button.btn', { onclick: () => { this.sellAllArmed = false; this.ctrl.shopSellAll(junk.map((it) => it.id)); } }, `确认卖掉 ${junk.length} 件，共 ${total} 金币`),
                h('button.btn.ghost', { onclick: () => { this.sellAllArmed = false; this.render(); } }, '算了'),
              ]
            : [h('button.btn.ghost', { onclick: () => { this.sellAllArmed = true; this.render(); } }, `一键卖掉白色和绿色（${junk.length} 件，${total} 金币）`)]),
          h('span.muted.small', ' 不含穿着的、套装、刻了字或镶了言石的'),
        ),
      );
    } else this.sellAllArmed = false;
    const bag = h('div.bag');
    for (const it of s.bag) {
      const g = sellPrice(s, it);
      const key = `s:${it.id}`;
      bag.append(
        h(
          `div.item.shopc.${it.quality}`,
          h('div', this.itemBody(it)),
          h(
            'div.acts',
            h('button.btn.ghost', { onclick: () => this.ctrl.shopSell(it.id) }, `卖 ${g}`),
            h('button.btn.ghost', { onclick: () => this.toggleSay(key) }, `用德语说 ${saidSellPrice(g)}`),
            h('button.btn.ghost', { title: '分解成本区碎片', onclick: () => this.ctrl.salvageItem(it.id) }, '分解'),
          ),
        ),
      );
      if (this.saying === key)
        bag.append(
          this.sayBox(`用德语说「我想卖这个${SLOT_NOUN[it.slot].zh}」：${endZh(SELL_PATTERN.show)}东西：${SLOT_NOUN[it.slot].nom}。说对了给 ${saidSellPrice(g)} 金币。`, '卖 ↵', (t) => {
            this.saying = null;
            const r = this.ctrl.shopSell(it.id, t);
            this.shopMsg = r.ok ? { text: `Mira：「Abgemacht!」${it.name} 卖了 ${r.gold} 金币。`, tone: 'ok' } : { text: `Mira 没听懂。正确说法：${r.verdict?.correct ?? ''} ${r.verdict?.notes.join(' ') ?? ''}`, tone: 'no' };
            if (!r.ok) this.saying = key;
            this.render();
          }, true),
        );
    }
    if (!s.bag.length) bag.append(h('p.muted.small', '背包是空的。'));
    wrap.append(bag);
    // 流浪商人的俚语卷轴 (50 级; 行商团 merged into the shop).
    if (s.level >= CHARM.slangFrom) {
      const price = this.ctrl.slangPrice();
      const list = h('div.bag');
      for (const x of SLANG.filter((y) => y.source.includes('商人'))) {
        const have = !!s.slang?.[x.id];
        list.append(h('div.item', h('div', h('b', have ? x.de : '俚语卷轴'), h('div.small', `${x.when} · ${x.fx}`)), h('div.acts', have ? h('span.small.muted', '已学会') : h('button.btn.ghost', { disabled: s.gold < price, onclick: () => { this.ctrl.buySlang(x.id); this.render(); } }, `买 ${price}`))));
      }
      wrap.append(h('h3', '俚语卷轴（流浪商人）'), h('p.small.muted', '买下就学会，在图鉴里选给「俚语」技能。只对写明的场合管用。'), list);
    }
    return wrap;
  }

  // ---- 技能池 & 天赋树 (游戏设计 十) ----------------------------------------------------------------

  private talents(): HTMLElement {
    const s = this.ctrl.state;
    const wrap = h('div.talents-page');
    const save = () => { this.ctrl.persist(); this.ctrl.refresh(); this.render(); }; // refresh: an HP talent changes the HUD's max HP
    // 技能池: 出战栏 + 卡片网格; 天赋: 5 个星座的星图 (src/ui/talentSky.ts, Lucas 2026-11-27).
    wrap.append(skillCards(s, save));
    // Before 12 the sky is shown as a preview (no points yet).
    wrap.append(talentSky(s, save));
    if (s.level < TALENT_FROM_LEVEL) {
      wrap.append(h('p.muted.small', `${TALENT_FROM_LEVEL} 级起，每升 2–3 级得 1 点天赋。`));
      return wrap;
    }
    // 外圈：语法星位 (141+).
    wrap.append(h('h3', `语法星位（${litStars(s).length} / ${STARS.length} 已点亮）`));
    if (s.level < STARS_FROM) wrap.append(h('p.muted.small', `${STARS_FROM} 级起，每颗星是一条语法：过了试炼再花 1 点点亮，这条语法的题伤害 +10%。`));
    else {
      const row = h('div.gstar-grid');
      for (const st of STARS) {
        const lit = litStars(s).includes(st.id);
        const passed = starsPassed(s).includes(st.id);
        row.append(
          h(
            `div.gstar${lit ? '.lit' : passed ? '.passed' : ''}`,
            h('div.k', gramDot(s, STAR_ENTRY[st.id]), `${lit ? '✦' : passed ? '✧' : '·'} ${st.zh}`),
            h('div.small', lit ? '已点亮' : passed ? '试炼已过，可以点亮' : '还没过试炼'),
            lit ? '' : passed
              ? h('button.btn.small', { disabled: !canLight(s, st.id), onclick: () => { lightStar(s, st.id); this.ctrl.persist(); this.render(); } }, '点亮')
              : h('button.btn.small', { onclick: () => this.runStarTrial(st.id, st.zh) }, '试炼'),
          ),
        );
      }
      wrap.append(row);
    }
    // 言灵精通 (满级后).
    if (s.level >= CONFIG.levelCap || masteryPts(s.flags) > 0) {
      wrap.append(h('h3', `言灵精通（可用 ${masteryFree(s.flags)} / 共 ${masteryPts(s.flags)} 点）`));
      wrap.append(h('p.muted.small', '满级后攒满一级的经验得 1 点；裂隙第一次每下 10 层也得 1 点。'));
      const row = h('div.talent-row');
      for (const t of Object.keys(MASTERY) as MasteryTrack[]) {
        const m = MASTERY[t];
        const n = masteryIn(s.flags, t);
        row.append(
          h(
            'div.slot',
            h('div.k', `${m.zh} ${n} / ${m.max}`),
            h('div.small', `+${Math.round(n * m.per * 1000) / 10}%（每点 +${m.per * 100}%）`),
            h('button.btn.small', { disabled: masteryFree(s.flags) <= 0 || n >= m.max, onclick: () => { spendMastery(s.flags, t); this.ctrl.persist(); this.render(); } }, '加点'),
          ),
        );
      }
      wrap.append(row);
    }
    wrap.append(h('p.small.muted', s.flags.freeRespec ? '洗点：找导师 Greta，这一次免费。' : '洗点：找导师 Greta，花一小时的金币。'));
    return wrap;
  }

  /** 语法星位试炼: 8 questions one after another in the answer box; 6 right passes. */
  private runStarTrial(id: string, zh: string): void {
    const s = this.ctrl.state;
    const tasks = starTrial(s, id, Math.random);
    if (!tasks) {
      toast(`你见过的「${zh}」句子还不够 ${STAR_TRIAL.n} 句，多打几只再来`);
      return;
    }
    const answers: string[] = [];
    const next = (i: number) => {
      if (i >= tasks.length) {
        const r = finishStarTrial(s, id, tasks, answers);
        this.ctrl.persist();
        toast(r.passed ? `${r.right} / ${tasks.length} 题对，过了！花 1 点点亮它` : `${r.right} / ${tasks.length} 题对，要对 ${STAR_TRIAL.pass} 题。随时能重考`, r.passed ? 'gold' : '');
        this.show('talents');
        return;
      }
      const t = tasks[i];
      const opts = t.options ? `\n可选：${t.options.join(' / ')}` : '';
      this.ask(`试炼 · ${zh}（${i + 1} / ${tasks.length}）`, `${t.prompt}\n${t.focus}${opts}`, (text) => {
        if (!text.trim()) return; // closed: the trial stops, nothing counted
        answers.push(text.trim());
        next(i + 1);
      });
    };
    next(0);
  }

  private itemBody(it: Item, flash?: Spot): HTMLElement {
    const twin = it.fx && fxTwin(this.ctrl.state, it.slot, it.fx);
    // What its tier adds. A dictionary and glasses get nothing from it, so they do not say that it runs out.
    const per: Partial<Record<Slot, [string, number]>> = { pen: ['伤害', CONFIG.gear.dmg], coat: ['生命', CONFIG.gear.hp], amulet: ['穿透', CONFIG.gear.pen], phones: ['听力题伤害', PHONES_PER_TIER] };
    const [what, each] = per[it.slot] ?? ['', 0];
    const tier = it.tier && what ? `${what} +${Math.round(it.tier * each * 100)}%` : '';
    return h(
      'div',
      { style: 'flex:1' },
      h(`div.item-name.${it.quality}`, icon(SLOT_TILE[it.slot], 1, false, `slot-icon q-${it.quality}`), `${it.name}`, h('span.small.muted', `  ${QUALITY_ZH[it.quality]} · ${SLOT_ZH[it.slot]} · 物品等级 ${it.ilvl}`)),
      h('div.small', mainStatText(it)),
      tier ? h('div.small', { style: 'color:var(--gold, #ffcf4a)' }, `第 ${it.tier} 档（${it.region ?? '?'} 区）：${tier}（在下一区减半，再往后不算）`) : '',
      ...(it.unidentified
        ? [h('div.aff', { style: 'color:var(--muted)' }, '未鉴定：词条还看不到，也没生效（找 Mira 鉴定）')]
        : spotsOf(it).map((x) => {
            const isNew = flash?.kind === x.kind && flash.i === x.i ? '.new' : '';
            return x.kind === 'fx' ? h(`div.aff.fx${isNew}`, h('b', fxName(it.fx!)), fxText(it.fx!), twin ? h('i', `身上的${SLOT_ZH[twin.slot]}已经有，同一种只算一次`) : null) : h(`div.aff${isNew}`, lineZh(x.kind, lineAt(it, x)!));
          })),
      it.socket === undefined ? '' : h('div.aff', { style: 'color:var(--gold, #ffcf4a)' }, it.socket === '' ? '语气词孔：空的（找导师 Greta 刻 auch、denn，45 级起 mal、doch）' : it.socket === 'auch' ? '语气词 auch：齐鸣打到的其他怪伤害 +20%' : it.socket === 'denn' ? '语气词 denn：难题答对伤害 +20%' : it.socket === 'mal' ? '语气词 mal：终结技整句在请求句里用上 mal，伤害 +20%' : '语气词 doch：终结技整句里用上 doch，伤害 +20%'),
      it.gem ? h('div.aff', { style: 'color:#7fd6ff' }, `${QUALITY_ZH[it.gem.q]}${gemText(it.gem)}`) : '',
      it.legendary ? h('div.aff', { style: 'color:var(--q-orange)' }, `传说：${LEGENDARY[it.legendary].zh}——${LEGENDARY[it.legendary].fx}`) : '',
      ...this.setRows(it),
    );
  }

  /** 主题套装 (101 级): how many pieces of this one's set you wear and what 2 and 4 give; the bonus that is on has a tick. */
  private setRows(it: Item): HTMLElement[] {
    const d = it.set ? setDef(it.set) : null;
    if (!d) return [];
    const n = setCounts({ equipped: this.ctrl.state.equipped })[d.region] ?? 0;
    const row = (k: number) => h('div.aff', n >= k ? { style: 'color:var(--good)' } : {}, `${n >= k ? '✓ ' : ''}${k} 件：${setText(d.region, k)}`);
    return [h('div.aff', `「${d.zh}」身上 ${n} 件`), row(2), row(4)];
  }

  // ---- Codex -------------------------------------------------------------------

  // ---- 单词本 filters (1.0.43; were the 图鉴 page in 1.0.42 drafts): 范围 / 状态 / 词性, wide cards with a progress bar ----

  private codexScope: 'region' | 'all' | 'must' = 'region';
  private codexState: 'all' | 'due' | 'shaky' | 'learning' | 'done' = 'all';
  private codexPos: 'all' | 'der' | 'die' | 'das' | 'verb' | 'other' = 'all';
  private codexOpen = new Set<string>();

  // ---- 词表导入 (2026-11-22): bring a word list from another app; only changes what you meet first ----

  private importBox(): HTMLElement {
    const s = this.ctrl.state;
    const box = h('div.import-box');
    const imp = s.wordImport;
    const file = h('input', { type: 'file', accept: '.csv,.tsv,.txt,.xlsx,text/csv,text/plain', hidden: true }) as HTMLInputElement;
    file.onchange = async () => {
      const f = file.files?.[0];
      if (!f) return;
      try {
        const table = await readTable(f);
        const r = matchRows(table, WORDS);
        if (!r.rows) {
          toast('没在这个文件里找到单词');
          return;
        }
        s.wordImport = mergeImport(s.wordImport, r);
        this.ctrl.persist();
        toast(`读了 ${r.rows} 个词：${r.matched.length} 个游戏里有，会先出来；${r.missing.length} 个还没有${r.skipped ? `（只取了排名最前的 ${r.rows} 个）` : ''}`);
        this.render();
      } catch {
        toast('读不了这个文件，请导出成 CSV 再试');
      }
    };
    const n = imp?.ids.length ?? 0;
    const learned = (imp?.ids ?? []).filter((id) => s.words[id]).length;
    box.append(
      h('h3', '导入要学的词'),
      h('p.small.muted', '从 Language Reactor、Anki 或 Excel 导出 CSV，游戏里有的词会先出来。文件不会上传。'),
      h(
        'div.row',
        h('button.btn', { onclick: () => file.click() }, n ? '再导入一个文件' : '选择文件导入'),
        file,
        n || imp?.pending.length
          ? h('button.btn.ghost', { onclick: () => { if (window.confirm('清除导入的词？学习进度不受影响。')) { s.wordImport = undefined; this.ctrl.persist(); this.render(); } } }, '清除导入')
          : null,
      ),
    );
    if (imp && (n || imp.pending.length)) {
      box.append(h('p.small', `会先出来 ${n} 个（已经见过 ${learned} 个）· 还没有 ${imp.pending.length} 个`));
      if (imp.pending.length) {
        const det = h('details.small');
        det.append(h('summary', '游戏里还没有的词'), h('p.small.muted', '以后补进词库了，会自动先出来。'), h('p.small', imp.pending.join('、')));
        box.append(det);
      }
    }
    return box;
  }

  // ---- 单词本: what you know, what you're learning, what you keep getting wrong ----------------

  private wordbook(): HTMLElement {
    // 单词本 (1.0.43, Lucas 2026-12-04): the old 图鉴 cards and filters, merged with the word list. One page for every
    // word met; 成就 / 日记残页 / 纸条 moved to 任务 ·「剧情」.
    const s = this.ctrl.state;
    const t = now(s);
    const wrap = h('div.codex-page');
    const region = Number(s.region) || 1;
    const area = AREAS.find((a) => a.region === region);
    const inScope = (w: Word) => (this.codexScope === 'all' ? true : this.codexScope === 'must' ? isMust(w.id) : (w.region ?? 1) === region);
    const isShaky = (p: WordProgress) => !p.retired && ((p.wrong >= 2 && p.wrong / Math.max(1, p.correct + p.wrong) >= 0.34) || p.relapse > 0);

    // Counts for the scope (before the state / word-class filters).
    let met = 0, learning = 0, done = 0, due = 0, shaky = 0, unseen = 0;
    for (const w of WORDS) {
      if (!inScope(w)) continue;
      const st = stageOf(s, w, t);
      if (!st) { unseen++; continue; }
      met++;
      const p = s.words[w.id];
      if (kindOf(s, w, t) === 'due') due++;
      if (p && isShaky(p)) shaky++;
      if (st === 3) done++;
      else learning++;
    }
    const scopeZh = this.codexScope === 'all' ? '全部区' : this.codexScope === 'must' ? 'A1 主线必会词' : `第 ${region} 区 · ${region === 1 ? '余烬营地' : area?.zh ?? ''}`;
    const pendN = Object.values(s.words).filter((p) => p.pend).length;
    const claims = pendingScenes(s);
    // Number tiles; a tile is also the 状态 filter.
    const statTile = (n: number, label: string, st: typeof this.codexState, cls = '') =>
      h(`button.wb-tile${this.codexState === st ? '.on' : ''}${cls}`, { onclick: () => { this.codexState = this.codexState === st && st !== 'all' ? 'all' : st; this.render(); } }, pxIcon(({ all: 'eye', done: 'check', learning: 'word', shaky: 'alert', due: 'due' } as Record<string, PxIcon>)[st] ?? 'word', 24), h('b', String(n)), h('span', label));
    wrap.append(
      h('div.small.muted', { style: 'margin-bottom:6px' }, scopeZh),
      h(
        'div.wb-tiles',
        statTile(met, '见过', 'all'),
        statTile(done, '已经会了', 'done'),
        statTile(learning, '学习中', 'learning'),
        statTile(shaky, '常错', 'shaky', shaky ? '.warn' : ''),
        statTile(due, '今天该复习', 'due', due ? '.warn' : ''),
      ),
      h('p.small.muted', [pendN ? `${pendN} 个词明天要再写一次。` : '', claims.length ? `走到这里领经验：${claims.map((x) => x.zh).join('、')}。` : '', '点卡片听发音、看例句。「认得」是选对过，「会写」是写对过。'].join('')),
    );

    // 冠词分色 (1.0.108): the der / die / das chips carry the mark and its colour, so the filter is also the legend.
    const markOf: Record<string, 'm' | 'f' | 'n'> = { der: 'm', die: 'f', das: 'n' };
    const group = <T extends string>(label: string, cur: T, opts: Array<[T, string]>, set: (v: T) => void) =>
      h('div.codex-filter', h('span.small.muted', label), ...opts.map(([v, zh]) => h(`button.chip${cur === v ? '.on' : ''}`, { onclick: () => { set(v); this.render(); } }, markOf[v] ? artMark(markOf[v]) : '', zh)));
    wrap.append(
      h(
        'div.codex-filters',
        group('范围', this.codexScope, [['region', '本区'], ['all', '全部'], ['must', '★ 必会词']], (v) => (this.codexScope = v)),
        group('词性', this.codexPos, [['all', '全部'], ['der', 'der'], ['die', 'die'], ['das', 'das'], ['verb', '动词'], ['other', '其他']], (v) => (this.codexPos = v)),
      ),
    );

    type Row = { w: Word; p: WordProgress; st: number; isDue: boolean; weak: boolean };
    const rows: Row[] = [];
    for (const w of WORDS) {
      if (!inScope(w)) continue;
      const st = stageOf(s, w, t);
      const p = s.words[w.id];
      if (!st || !p) continue; // words not met yet are only counted (0.8.4)
      const isDue = kindOf(s, w, t) === 'due';
      const weak = isShaky(p);
      if (this.codexState === 'due' && !isDue) continue;
      if (this.codexState === 'shaky' && !weak) continue;
      if (this.codexState === 'learning' && st === 3) continue;
      if (this.codexState === 'done' && st !== 3) continue;
      const gg = genderOf(w);
      const pc = gg === 'm' ? 'der' : gg === 'f' || gg === 'pl' ? 'die' : gg === 'n' ? 'das' : w.pos === 'v' ? 'verb' : 'other';
      if (this.codexPos !== 'all' && this.codexPos !== pc) continue;
      rows.push({ w, p, st, isDue, weak });
    }
    // Due first, then the shaky ones, then learning by review time, then the words already known.
    const rank = (r: Row) => (r.isDue ? 0 : r.weak ? 1 : r.st < 3 ? 2 : 3);
    rows.sort((a, b) => rank(a) - rank(b) || a.p.due - b.p.due);

    const grid = h('div.codex');
    const plain: Record<string, string> = { 待验证: '明天再写一次', 复发中: '忘了，要重新打' };
    for (const { w, p, st, isDue, weak } of rows) {
      const status = p.retired ? '已斩杀' : st === 3 ? '已归名' : p.pend ? '明天再写一次确认' : `归名 ${st}/3`;
      const open = this.codexOpen.has(w.id);
      const card = h(
        `div.card.codex-card${isDue ? '.due' : ''}${st === 3 ? '.done' : ''}${open ? '.open' : ''}`,
        {
          title: '点一下听发音、看例句',
          onclick: () => {
            this.ctrl.speak(fullForm(w));
            if (open) this.codexOpen.delete(w.id);
            else this.codexOpen.add(w.id);
            this.render();
          },
        },
        h('span.codex-fam', FAMILIES[w.family].zh),
        h('div.w', nounEl(w)),
        ...this.meaningEls(w, true),
        w.pl && w.pl !== '-' ? h('div.small.muted.codex-pl', `复数 die ${pluralsOf(w).join(' / ')}`) : '',
        h('div.codex-prog', ...[1, 2, 3].map((i) => h(`i${i <= st ? '.on' : ''}`))),
        h('div.codex-st', status, isDue ? h('b', ' · 该复习了') : weak ? h('b', ' · 常错') : ''),
        h('div.codex-stat', h(`span${p.read ? '.on' : ''}`, `认得 ${p.read ? '✓' : '—'}`), h(`span${p.write ? '.on' : ''}`, `会写 ${p.write ? '✓' : '—'}`), h('span', `对 ${p.correct} / 错 ${p.wrong}`)),
      );
      if (open) {
        const c = cutStatus(p, t);
        if (c && c !== '学习中') card.append(h('div.small.muted', { style: 'margin-top:6px' }, plain[c] ?? c));
        if (reflNote(w)) card.append(h('div.small.muted', reflNote(w)));
        if (w.art2) card.append(h('div.small.muted', bothArticles(w)));
        if (p.mix?.length) card.append(h('div.small.muted', `易混：${p.mix.map((x) => WORD_BY_ID[x]?.de ?? x).join('、')}`));
        const ex = (EXAMPLES[w.id] ?? []).map(parse).find((x) => !!x);
        if (ex) {
          const de = `${ex.before}${ex.blank}${ex.after}`.replace(/\s+/g, ' ').trim();
          card.append(
            h('div.codex-ex', h('span', de), sayButton((e) => { e.stopPropagation(); this.ctrl.speak(de); }, '念这一句')),
            ex.zh ? h('div.small.muted', ex.zh) : '',
          );
        }
      }
      grid.append(card);
    }
    if (grid.childElementCount) wrap.append(grid);
    else if (met) wrap.append(h('p.muted', '没有符合这些条件的词。'));
    // UI 到 7 分 (1.0.90): an empty 图鉴 page shows three of the creatures waiting outside instead of a bare line.
    else wrap.append(h('div.empty-art', h('div.ea-figs', ...['brot', 'tuer', 'schluessel'].map((id) => { const c = monsterCanvas(null, wordArt({ id, pos: 'n', cat: '物' }), null); c.className = 'ea-fig'; return c; })), h('p', '这里的词还没遇见过。出去打几只吧。')));
    if (this.codexScope === 'region' && unseen) wrap.append(h('p.small.muted', { style: 'margin-top:10px' }, `本区还有 ${unseen} 个词没遇见。`));
    if (s.level >= SAYING_CFG.fromLevel) {
      const got = SAYINGS.filter((x) => s.sayings?.[x.id]);
      const phraseIds = new Set(phraseCards().map((x) => x.id));
      const head = () => h('tr', h('th', '短句'), h('th', '中文'), h('th', '什么时候说'), h('th', '效果'), h('th', ''));
      const tb = h('table.log.text', head());
      const locked = h('table.log.text', h('tr', h('th', '短句'), h('th', '怎么收'), h('th', '效果')));
      const on = new Set(equippedCharms(s).map((c) => c.id));
      const equipBtn = (id: string) => h('button.btn.small' + (on.has(id) ? '.primary' : ''), { onclick: () => { equipCharm(s, id); this.ctrl.persist(); this.render(); } }, on.has(id) ? '已选' : '选这张');
      for (const x of SAYINGS) {
        const c = CHARM_BY_ID[x.id];
        if (s.sayings?.[x.id]) tb.append(h('tr', h('td', `${x.a} ${x.b}`), h('td', x.zh), h('td', x.when), h('td.small', c ? c.fx : ''), h('td', on.has(x.id) ? h('span.small', '这场') : '')));
        else locked.append(h('tr', h('td', `${x.a} ……`), h('td.small.muted', phraseIds.has(x.id) ? '金色「残句」怪：接上、听懂、写出整句' : '接句怪：接上下半句'), h('td.small', c ? c.fx : '')));
      }
      // 还没收到的卡折起来：开局一张都没有时，整页不该被 20 行问号占满。
      const rest = SAYINGS.length - got.length;
      wrap.append(
        h('h3', `短句卡（${got.length} / ${SAYINGS.length}）`),
        h('p.small.muted', `卡片从金色的「残句」怪身上掉。「短句」技能每场抽一张，打出整句就生效${s.level < CHARM.bonusFrom ? '，占一回合' : '，不占回合'}。`),
        got.length ? tb : h('p.small.muted', '还没有收到短句卡。'),
        rest ? h('details', h('summary.small', `还没收到的 ${rest} 张`), locked) : '',
      );
      if (s.level >= CHARM.slangFrom) {
        const st = h('table.log');
        st.append(h('tr', h('th', '俚语'), h('th', '中文'), h('th', '场合'), h('th', '效果'), h('th', '')));
        for (const x of SLANG) {
          const have = !!s.slang?.[x.id];
          st.append(h('tr', h('td', have ? x.de : '……'), h('td', have ? x.zh : '？'), h('td', x.when ?? ''), h('td.small', have ? x.fx : x.source), h('td', have ? equipBtn(x.id) : '')));
        }
        wrap.append(h('h3', `俚语（${SLANG.filter((x) => s.slang?.[x.id]).length} / ${SLANG.length}）`), h('p.small.muted', '选一条给「俚语」技能。场合不对会反噬：不生效，下一次答错更疼。'), st);
      }
    }
    wrap.append(this.letterArchive());
    // Importing a word list is a one-off setup step: it sits at the end, after the player's own words (0.8 UI pass).
    wrap.append(this.importBox());
    return wrap;
  }

  // ---- Data & saves --------------------------------------------------------------

  private account(): HTMLElement {
    const s = this.ctrl.state;
    const wrap = h('div');
    if (!cloud.session || mustChangePassword()) {
      loginView(wrap, () => {
        // Another account than the one being played: start over with its own save (this one is put aside, net/keptSaves.ts).
        if (s.owner && cloud.session?.user.id !== s.owner) {
          this.ctrl.persist();
          return location.reload();
        }
        void push(s);
        this.render();
      });
      return wrap;
    }
    if (!s.look) {
      const pick = lookPicker();
      wrap.append(h('h3', '选一个外观'), h('p.small.muted', '你在地图上的样子，之后在篝火旁还能改。'), pick.el, h('button.btn.primary', { onclick: () => { this.ctrl.setLook(pick.value()); this.render(); } }, '就这样'));
      return wrap;
    }
    if (!cloud.profile && !cloud.profileKnown) {
      const again = h('button.btn', { onclick: async () => { again.disabled = true; again.textContent = '正在读…'; await loadProfile(); this.render(); } }, '再试一次') as HTMLButtonElement;
      wrap.append(h('h3', '排行榜'), h('p.small.muted', '现在读不到昵称和排行榜。游戏照常玩，连上后会自动再读。'), again);
      return wrap;
    }
    if (!cloud.profile) {
      const nick = h('input', { placeholder: '昵称（1–16 个字）', maxlength: 16, value: s.name }) as HTMLInputElement;
      const msg = h('p.small');
      const saveNick = async () => {
        const err = await setNickname(s, nick.value);
        msg.textContent = err ?? '';
      };
      wrap.append(h('h3', '起个昵称'), h('p.small.muted', '排行榜和聊天只显示昵称和等级，不显示邮箱。'), h('div.row', nick, h('button.btn.primary', { onclick: () => void saveNick() }, '保存')), msg);
      return wrap;
    }
    wrap.append(this.boardView());
    return wrap;
  }

  // ---- 排行榜 (1.0.45, Lucas 2026-12-04 选推荐): three tabs, rank cards, your card pinned at the bottom ----

  private lbPage: 'today' | 'total' | 'cefr' = 'today';
  private lbKind: Record<'today' | 'total', BoardKind> = { today: 'daily', total: 'total' };
  private lbHelp = false;

  private boardView(): HTMLElement {
    const s = this.ctrl.state;
    const box = h('div.lb');
    const nick = cloud.profile?.nickname ?? s.name;
    const share = Math.round(BOARD.cefrShare * 100);
    const kindOf = (): BoardKind => (this.lbPage === 'cefr' ? 'cefr' : this.lbKind[this.lbPage]);
    // The other number on each card: 答对 ↔ 今天时长, 已归名 ↔ 总时长; 语法 and 水平 carry their own (extra).
    const PAIR: Partial<Record<BoardKind, BoardKind>> = { daily: 'dmin', dmin: 'daily', total: 'tmin', tmin: 'total' };
    const NOTE: Record<BoardKind, string> = {
      daily: '今天答对的题数，零点（柏林时间）清零。',
      dmin: '今天玩的分钟数，2 分钟没操作就不算。只是鼓励，不给经验。',
      total: '你证明过会的词数。测试跳过、还没问过的不算。',
      tmin: '从开始玩到现在的总时长，没操作的时间不算。',
      gram: `过了的语法试炼和突破数，答过 ${BOARD.gramMin} 道语法题才上榜。小字是正确率。`,
      cefr: `一档的词证明会了 ${share}% 就算达到。小字是下一档到了多少。`,
    };
    const SUB_ZH: Partial<Record<BoardKind, string>> = { daily: '答对', dmin: '时长', total: '归名', tmin: '时长', gram: '语法' };
    const hm = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} 小时 ${m % 60} 分` : `${m} 分`);
    const big = (k: BoardKind, score: number): HTMLElement => {
      if (k === 'dmin' || k === 'tmin') return score >= 60 ? h('div.lb-big', String(Math.floor(score / 60)), h('small', '小时'), String(score % 60), h('small', '分')) : h('div.lb-big', String(score), h('small', '分'));
      if (k === 'cefr') return h(`div.lb-big${score ? '' : '.lb-start'}`, score ? cefrName(score) : '起步');
      return h('div.lb-big', String(score), h('small', k === 'daily' ? '题' : k === 'total' ? '词' : '项'));
    };
    const sub = (k: BoardKind, r: { score: number; extra: number }, other: number | undefined): string => {
      if (k === 'cefr') return r.score >= 4 ? '最高档' : `${cefrName(r.score + 1)} 已确认 ${r.extra}%`;
      if (k === 'gram') return `正确率 ${r.extra}%`;
      if (other === undefined) return '—';
      return { daily: `今天 ${hm(other)}`, dmin: `答对 ${other} 题`, total: `总时长 ${hm(other)}`, tmin: `已归名 ${other} 词` }[k as 'daily'] ?? '';
    };

    // Top bar: title, page tabs, 「?」.
    const pages: Array<['today' | 'total' | 'cefr', string]> = [['today', '今日'], ['total', '总榜'], ['cefr', '水平榜']];
    const help = h('div.lb-help');
    const helpBtn = h(`button.btn.tiny.lb-q${this.lbHelp ? '.on' : ''}`, { title: '这一页怎么算', onclick: () => { this.lbHelp = !this.lbHelp; this.render(); } }, '?');
    box.append(
      h('div.lb-top', h('span.lb-you', `你是 ${nick}`), h('div.lb-tabs', ...pages.map(([p, zh]) => h(`button.chip${this.lbPage === p ? '.on' : ''}`, { onclick: () => { this.lbPage = p; this.render(); } }, zh))), helpBtn),
    );
    const k = kindOf();
    if (this.lbPage !== 'cefr') {
      const opts: BoardKind[] = this.lbPage === 'today' ? ['daily', 'dmin'] : ['total', 'tmin', 'gram'];
      box.append(h('div.lb-sub', h('span.small.muted', '按'), ...opts.map((x) => h(`button.btn.tiny${x === k ? '.on' : ''}`, { onclick: () => { this.lbKind[this.lbPage as 'today' | 'total'] = x; this.render(); } }, SUB_ZH[x]!)), h('span.small.muted', '排')));
    }
    if (this.lbHelp) {
      const cs = cefrStat(s);
      help.append(
        h('p', NOTE[k]),
        h('p.small.muted', (k === 'dmin' || k === 'tmin' ? '服务器每 5 分钟更新一次。' : '数据在你同步存档时更新，最多晚半分钟。') + ' 绿点是在线，', pxIcon('streak', 12), ' 是连续玩了几天。'),
        h('p.small.muted', `你的各档：${cs.bands.map((b) => `${b.name} ${b.ok}/${b.all}`).join(' · ')}`),
      );
      box.append(help);
    }

    const list = h('div.lb-list', h('p.small.muted', '加载中…'));
    const mine = h('div.lb-mine');
    box.append(list, mine);

    const card = (r: { pos: number | string; nickname: string; level: number; score: number; extra: number; streak?: number | null }, other: number | undefined, opts: { me?: boolean; online?: boolean; pinned?: boolean }) => {
      const medal = typeof r.pos === 'number' && r.pos <= 3 ? `.lb-m${r.pos}` : '';
      return h(
        `div.lb-row${opts.me ? '.me' : ''}${opts.pinned ? '.pinned' : ''}`,
        h(`span.lb-pos${medal}${typeof r.pos === 'string' ? '.lb-pos-txt' : ''}`, String(r.pos)),
        h(
          'div.lb-who',
          h('div.lb-name', h('b', r.nickname), opts.online ? h('i.lb-on', { title: '在线' }) : '', opts.me ? h('span.lb-tag', '你') : '', (r.streak ?? 0) >= 3 ? h('span.lb-fire', { title: `连续 ${r.streak} 天` }, pxIcon('streak', 12), String(r.streak)) : ''),
          h('div.lb-lv', `Lv ${r.level}`),
        ),
        h('div.lb-score', big(k, r.score), h('div.lb-sub2', sub(k, r, other))),
      );
    };

    const pair = PAIR[k];
    const LIM = 100;
    const SHOW = 30;
    Promise.all([leaderboard(k, LIM), pair ? leaderboard(pair, LIM).catch(() => [] as BoardRow[]) : Promise.resolve([] as BoardRow[])])
      .then(([rows, pairRows]) => {
        const otherOf = new Map(pairRows.map((r) => [r.nickname.toLowerCase(), r.score]));
        const otherFor = (n: string) => (pair ? otherOf.get(n.toLowerCase()) : undefined);
        const online = onlineNicks();
        clear(list);
        if (!rows.length) list.append(h('p.small.muted.lb-empty', '还没有人上榜。'));
        let meCard: HTMLElement | null = null;
        for (const r of rows.slice(0, SHOW)) {
          const c = card(r, otherFor(r.nickname), { me: r.me, online: !!online?.has(r.nickname.toLowerCase()) });
          if (r.me) meCard = c;
          list.append(c);
        }
        // The pinned card hides while your own card in the list is on screen.
        if (meCard && typeof IntersectionObserver !== 'undefined') {
          const io = new IntersectionObserver((es) => mine.classList.toggle('lb-away', es.some((e) => e.isIntersecting)), { threshold: 0.6 });
          io.observe(meCard);
        }
        // Your card, always at the bottom: the server row when you are in the fetched rows, else your local numbers.
        const meRow = rows.find((r) => r.me);
        const loc = localBoard(s);
        if (meRow) {
          mine.append(card(meRow, otherFor(meRow.nickname) ?? (pair ? loc[pair].score : undefined), { me: true, pinned: true }));
        } else {
          const pos = s.settings.hideBoard ? '隐身中' : '未上榜';
          mine.append(card({ pos, nickname: nick, level: s.level, score: loc[k].score, extra: loc[k].extra }, pair ? loc[pair].score : undefined, { me: true, pinned: true }));
        }
      })
      .catch(() => clear(list).append(h('p.small.muted', navigator.onLine ? '排行榜加载失败，可能是网络不好，稍后再试。' : '现在没联网，排行榜联网后才能看。')));

    const hide = h('input', { type: 'checkbox' }) as HTMLInputElement;
    hide.checked = !!s.settings.hideBoard;
    hide.onchange = () => {
      s.settings.hideBoard = hide.checked;
      this.ctrl.persist();
      void track();
      void push(s);
    };
    box.append(h('label.toggle.lb-hide', hide, h('span', '隐身'), h('span.small.muted', '不上排行榜，也不算进「当前在线」；聊天照样能看能说')));
    return box;
  }

  // ---- 学习记录 (1.0.42, Lucas 2026-12-04「按推荐」; was 「数据与存档」) ----

  private logRange: 7 | 30 = 7;

  private data(): HTMLElement {
    const s = this.ctrl.state;
    const wrap = h('div.studylog');
    const t = studyTotals(s);
    // UI 到 7 分 (1.0.90): each tile is a badge with its pixel icon.
    const SL_ICON: Record<string, PxIcon> = { 总游玩时长: 'clock', 会的词: 'check', 学过的新词: 'sparkle', 累计归名: 'tag', 连续学习: 'streak', 正确率: 'target' };
    const tile = (num: string, label: string, sub = '', unit = '') => h('div.sl-tile', SL_ICON[label] ? pxIcon(SL_ICON[label], 28) : '', h('div.sl-num', num, unit ? h('small', unit) : ''), h('div.sl-label', label), sub ? h('div.sl-sub', sub) : '');
    const hours = t.minutes >= 60;
    wrap.append(
      h(
        'div.sl-tiles',
        tile(hours ? String(Math.round(t.minutes / 6) / 10) : String(t.minutes), '总游玩时长', t.daysPlayed ? `玩了 ${t.daysPlayed} 天` : '', hours ? '小时' : '分钟'),
        tile(String(t.known), '会的词', '归名或斩杀'),
        tile(String(t.newWords), '学过的新词'),
        tile(String(t.guiming), '累计归名', '复发后再归名也算一次'),
        tile(String(t.streak), '连续学习', t.streak ? '今天也来就续上' : '今天来一场就开始', '天'),
        tile(t.accuracy === null ? '—' : String(t.accuracy), '正确率', '', t.accuracy === null ? '' : '%'),
      ),
    );

    wrap.append(this.keepBlock());

    // Bar charts: minutes per day; new words and 归名 per day side by side.
    const days = studySeries(s, this.logRange);
    const today = dayKey(now(s));
    const rangeBtn = (n: 7 | 30) => h(`button.btn.tiny${this.logRange === n ? '.on' : ''}`, { onclick: () => { this.logRange = n; this.render(); } }, `${n} 天`);
    const label = (d: string) => (d === today ? '今天' : `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`);
    const showLabel = (i: number) => this.logRange === 7 || i % 5 === (days.length - 1) % 5;
    const chart = (title: string, series: Array<{ key: 'minutes' | 'newWords' | 'guiming'; cls: string; name: string }>, unit: string) => {
      const max = Math.max(1, ...days.flatMap((d) => series.map((x) => d[x.key])));
      const sum = series.map((x) => `${x.name} ${days.reduce((a, d) => a + d[x.key], 0)}${unit}`).join(' · ');
      const bars = h(`div.sl-bars${this.logRange === 30 ? '.dense' : ''}`);
      days.forEach((d, i) => {
        const tip = `${d.day}：` + series.map((x) => `${x.name} ${d[x.key]}${unit}`).join('，');
        const col = h(`div.sl-col${d.day === today ? '.today' : ''}`, { title: tip });
        const stack = h('div.sl-stack');
        for (const x of series) {
          const v = d[x.key];
          stack.append(h(`div.sl-bar.${x.cls}`, { style: `height:${v ? Math.max(3, (100 * v) / max) : 0}%` }));
        }
        col.append(stack, h('div.sl-day', showLabel(i) ? label(d.day) : ''));
        bars.append(col);
      });
      const legend = series.length > 1 ? h('div.sl-legend', ...series.map((x) => h('span', h(`i.${x.cls}`), x.name))) : '';
      return h('div.sl-chart', h('div.sl-chart-head', h('b', title), h('span.small.muted', `最近 ${this.logRange} 天：${sum}`)), legend, bars);
    };
    wrap.append(
      h('div.sl-head', h('h3', '每天'), h('div.sl-range', rangeBtn(7), rangeBtn(30))),
      h(
        'div.sl-charts',
        chart('游玩时长', [{ key: 'minutes', cls: 'c-min', name: '时长' }], ' 分'),
        chart('新词和归名', [{ key: 'newWords', cls: 'c-new', name: '新词' }, { key: 'guiming', cls: 'c-gm', name: '归名' }], ''),
      ),
    );

    // 语法弱项 (1.0.50, 语法体检 选 1; 1.0.78 规律书 2.0 counts per book entry, so 复数、完成时、从句 show here too).
    const weak = weakEntries(s);
    if (weak.length) {
      wrap.append(
        h('div.sl-head', h('h3', '语法弱项')),
        h('p.small.muted', '答得最差的几条。战斗里会多出，答对就慢慢少。'),
        ...weak.map((g) => {
          const e = entryById(g.id);
          return h(
            'div.row',
            { style: 'gap:8px;align-items:center;margin:2px 0' },
            h('b', e?.tab ?? g.id),
            h('span.small.muted', `对 ${g.right} / ${g.asked}（${Math.round((100 * g.right) / g.asked)}%）`),
            h('button.btn.ghost.small', { onclick: () => this.showRules('book', g.id) }, pxIcon('gram'), '看语法'),
          );
        }),
      );
    }

    // 每日明细: the old table, folded.
    const logDays = Object.keys(s.log).sort().reverse();
    const table = h('table.log');
    table.append(h('tr', h('th', '日期'), h('th', '分钟'), h('th', '击杀'), h('th', '答对'), h('th', '答错'), h('th', '新词'), h('th', '归名')));
    for (const d of logDays) {
      const l = s.log[d];
      table.append(h('tr', h('td', d === today ? `${d}（今天）` : d), h('td', l.minutes), h('td', l.kills), h('td', l.correct), h('td', l.wrong), h('td', l.newWords), h('td', l.guiming)));
    }
    if (!logDays.length) table.append(h('tr', h('td', { colspan: 7 }, '还没有记录。')));
    wrap.append(h('details.sl-details', h('summary', `每日明细（${logDays.length} 天）`), table));

    // 开局计时 (0.5): milestone minutes with code names — a dev check, only in dev mode (?dev on localhost).
    const ms = Object.entries(s.flags).filter(([k]) => k.startsWith('ms_')).sort((a, b) => Number(a[1]) - Number(b[1]));
    if (this.ctrl.dev && ms.length) {
      const MS: Record<string, string> = { lv: '升到', place: '入学测试定级到 ', q_: '题型：', mv_: '招式：', m_: '遇到：', z_: '第一次在这片打怪：', gear: '装备升到第', drop: '第一次掉装备', card: '第一张短句卡', guiming: '第一次归名', duel: '第一次默写对决', screen: '第一次全量筛选', cut: '第一次斩杀', bonfire: '第一次篝火休息', shadow: '第一次跟读成功' };
      const lbl = (k: string) => { const key = k.slice(3); const p = Object.keys(MS).find((x) => key.startsWith(x)); return p ? `${MS[p]}${key.slice(p.length)}` : key; };
      const lines = ms.map(([k, v]) => `${String(v).padStart(5)} 分  ${lbl(k)}`);
      wrap.append(
        h(
          'details.sl-details',
          h('summary', `开局计时（开发模式，累计游玩 ${Math.round(((s.flags.playSec as number) ?? 0) / 60)} 分钟）`),
          h('pre.small', lines.join('\n')),
          h('button.btn.tiny', { onclick: () => void navigator.clipboard?.writeText(lines.join('\n')).then(() => toast('已复制')).catch(() => undefined) }, '复制开局计时'),
        ),
      );
    }

    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true }) as HTMLInputElement;
    file.onchange = async () => {
      const f = file.files?.[0];
      if (f) this.ctrl.importSave(await f.text());
    };
    wrap.append(
      h(
        'div.sl-save',
        h('h3', '存档'),
        h('p.small.muted', '存档自动同步到云端，断网时先存在这个浏览器里。导出的文件可以留作备份。'),
        h(
          'div.row',
          h('button.btn.primary', { onclick: () => this.ctrl.exportSave() }, '导出存档'),
          h('button.btn', { onclick: () => file.click() }, '导入存档'),
          file,
        ),
        h('p.small.muted', { style: 'margin:8px 0 0' }, '想从头开始：刷新页面，在标题页点「新角色」。'),
      ),
    );
    return wrap;
  }

  /** 单词记得牢不牢 (1.0.124, Lucas 2026-12-25「推荐」): the share still known after about 2, 7 and 30 days, and 复习加密
   *  when the 30-day one is clearly under 80 % (src/core/keep.ts). */
  private keepBlock(): HTMLElement {
    const s = this.ctrl.state;
    const rows = keepRows(s);
    const dense = isDense(s);
    const pct = (x: number) => `${Math.round(100 * x)}%`;
    const box = h('div.sl-keep');
    const low = rows.filter((r) => r.verdict === 'low');
    const open = rows.filter((r) => r.verdict === 'none' || r.verdict === 'few');
    const cell = (r: (typeof rows)[number]) =>
      h(
        `div.sl-kc${r.verdict === 'low' ? '.low' : r.verdict === 'good' ? '.good' : ''}`,
        h('div.sl-kh', h('span', `隔 ${r.days} 天`), h('b.sl-num', r.share === null ? '—' : pct(r.share))),
        h('div.sl-kb', h('i', { style: `width:${Math.round(100 * (r.share ?? 0))}%` }), h('u', { style: `left:${100 * KEEP.good}%`, title: '八成' })),
        h('div.sl-sub', r.asked ? `${r.asked} 次记得 ${r.right} 次${r.verdict === 'few' ? `，再考 ${KEEP.enough - r.asked} 次才算得准` : ''}` : r.waiting ? '切换后斩杀的词还没满 30 天' : '还没有复习记录'),
        r.before !== null ? h('div.sl-sub', `切换前 ${pct(r.before)}`) : '',
      );
    const toggle = (on: boolean) => {
      const n = setDense(s, on);
      this.ctrl.persist();
      toast(on ? `复习加密了${n ? `，最近斩杀的 ${n} 个词第 7 天先查一次` : ''}` : '改回平常的复习', 'gold');
      this.render();
    };
    const last = rows[rows.length - 1];
    const ask = last.verdict === 'low' && !dense;
    const names = (v: string) => `隔 ${rows.filter((r) => r.verdict === v).map((r) => r.days).join('、')} 天的`;
    const say = ask
      ? `隔 ${last.days} 天的明显低于八成，建议加密：斩杀的词第 7 天多查一次。`
      : last.verdict === 'low'
        ? `已经加密，隔 ${last.days} 天的还是明显低于八成。先少学些新词，把复习做完。`
        : low.length
          ? `${names('low')}明显低于八成。答错的词会自动从隔 1 天重新复习，先少学些新词。`
          : open.length === rows.length
            ? `每一格考满 ${KEEP.enough} 次才下结论。`
            : rows.some((r) => r.verdict === 'near')
              ? `${names('near')}接近八成，先不用改。`
              : open.length
                ? `${names('good')}记得牢，其余的还在攒。`
                : '记得牢，不用改。';
    box.append(
      h('div.sl-head', h('h3', '单词记得牢不牢'), h('span.small.muted', dense ? '已加密：斩杀的词第 7 天和第 30 天各查一次' : '')),
      h('div.sl-kcs', ...rows.map(cell)),
      h(
        'div.sl-kf',
        h('span', say),
        dense ? h('button.btn', { onclick: () => toggle(false) }, '改回平常') : ask ? h('button.btn.primary', { onclick: () => toggle(true) }, '复习加密') : '',
      ),
    );
    return box;
  }

  // ---- 德语释义 (1.0.12): the word's meaning in Chinese, with or instead of its German definition ----

  /** Words whose Chinese the player opened on a card (德语优先 / 121+ words hide it until tapped). */
  private zhOpened = new Set<string>();

  /** The meaning lines of a word card / 单词本 row. */
  private meaningEls(w: Word, seen: boolean, row = false): HTMLElement[] {
    if (!seen) return [h('div.z', FAMILIES[w.family].zh)];
    const def = defDe(w);
    const tier = defTier(w, this.ctrl.state.settings);
    const tag = row ? 'span' : 'div.z';
    if (!def || tier === 'zh') return [h(tag, w.zh)];
    const defEl = h('div.small.muted', { style: 'overflow-wrap:anywhere;line-height:1.35' }, def);
    if (tier === 'zhDe' || this.zhOpened.has(w.id)) return [h(tag, w.zh), defEl];
    const open = (e: Event) => {
      e.stopPropagation();
      this.zhOpened.add(w.id);
      this.render();
    };
    return [h('div', { style: 'overflow-wrap:anywhere;line-height:1.35' }, def), h('button.btn.ghost.tiny', { onclick: open, title: '随时能看，不扣东西' }, '看中文')];
  }

  /** A word given by its meaning as a tag (篝火日记): 「中文」, or the definition + first letter, tap for the Chinese. */
  private wordTag(w: Word, extra = ''): HTMLElement {
    const m = meaningLine(w, this.ctrl.state.settings);
    if (m.tier !== 'de') return h('span.tag', `「${w.zh}」${extra}`);
    const open = this.zhOpened.has(w.id);
    return h(
      'span.tag.def-tag',
      { style: 'cursor:pointer;white-space:normal;overflow-wrap:anywhere;line-height:1.35', title: '点一下看中文', onclick: () => { this.zhOpened.add(w.id); this.render(); } },
      `〔${m.main}〕${extra}`,
      h('span', { style: 'font-family:var(--mono);margin-left:6px' }, letterHint(w.de)),
      open ? h('span.muted', { style: 'margin-left:8px' }, `中文：${w.zh}`) : '',
    );
  }

  /** The word 分级考核 and 主城全量筛选 ask for, as the paper's line. 德语释义 (1.0.12): it follows the same tiers as the
   *  game's own 默写 at that word's level (the test checks what the player will be asked there): a de-tier word shows its
   *  definition with first letter and letter count, the Chinese one free tap away; zhDe adds the German line under the
   *  Chinese. Opening the Chinese takes the letter hint away (review 1.0.12): Chinese plus first letter plus length was
   *  more help than the old Chinese-only clue, and a passed band marks its untested words 推定会. */
  private clueRows(w: Word, answered = false): { line: HTMLElement; under: Array<HTMLElement | string> } {
    const m = meaningLine(w, this.ctrl.state.settings);
    const [, zh, tag] = /^([\s\S]*?)(〔[^〔〕]*〕)?$/.exec(zhWithPos(w))!;
    if (m.tier !== 'de') return { line: h('div.qs-word', zh, tag ? h('small', tag.slice(1, -1)) : ''), under: m.tier === 'zhDe' ? [h('div.bt-note2', m.sub!)] : [] };
    const link = h('button.bt-link', { type: 'button', tabindex: -1, onclick: () => { this.zhOpened.add(w.id); this.render(); }, title: '随时能看，不扣东西' }, '看中文');
    return { line: h('div.qs-word.de', m.main), under: [answered || this.zhOpened.has(w.id) ? h('div.bt-zh', zhWithPos(w)) : h('div.bt-letters', defHintLine(w), h('span', link))] };
  }

  /** The clue of a write prompt outside battle (教词小测, 言灵锁): the Chinese, or the definition with its letter hint. */
  private writeClue(w: Word): HTMLElement[] {
    const def = defDe(w);
    if (!def || w.digit || defTier(w, this.ctrl.state.settings) !== 'de') return [h('div.focus', { style: 'font-size:28px;margin:10px 0' }, w.zh)];
    const open = this.zhOpened.has(w.id);
    return [
      h('div.focus', { style: 'font-size:20px;line-height:1.4;margin:10px 0 4px' }, def),
      h('div', { style: 'font-family:var(--mono);font-size:18px;letter-spacing:1px;margin-bottom:6px' }, defHintLine(w)),
      open ? h('div.small.muted', `中文：${w.zh}`) : h('button.btn.ghost.tiny', { onclick: () => { this.zhOpened.add(w.id); this.render(); }, title: '随时能看，不扣东西' }, '看中文'),
    ];
  }

  /** 释义语言: 自动 / 中文优先 / 德语优先 (any time; rewards are the same). */
  private defLangRow(): HTMLElement {
    const s = this.ctrl.state;
    const sel = h('select') as HTMLSelectElement;
    for (const k of ['auto', 'zh', 'de'] as DefLang[]) sel.append(h('option', { value: k }, DEF_LANG_ZH[k]));
    sel.value = defLangOf(s.settings);
    sel.onchange = () => {
      const v = sel.value as DefLang;
      if (v === 'auto') delete s.settings.defLang;
      else s.settings.defLang = v;
      this.ctrl.persist();
    };
    return h('label.toggle', h('span', { style: 'white-space:nowrap' }, '释义语言'), sel, h('span.small.muted', '自动：80 级前看中文，81 级起加德语释义，121 级起只给德语'));
  }

  // ---- Settings -----------------------------------------------------------------

  private settings(): HTMLElement {
    const s = this.ctrl.state;
    const wrap = h('div');
    const toggle = (label: string, key: 'tts' | 'autoZh' | 'hearFirst' | 'chestAnim' | 'realtime' | 'realtimeSlow' | 'quiet' | 'mainStar' | 'lessMotion', note: string) => {
      const cb = h('input', { type: 'checkbox' }) as HTMLInputElement;
      cb.checked = key === 'realtimeSlow' || key === 'quiet' || key === 'lessMotion' ? !!s.settings[key] : s.settings[key] !== false;
      cb.onchange = () => {
        s.settings[key] = cb.checked;
        this.ctrl.persist();
        if (key === 'mainStar') this.ctrl.restyleMonsters();
      };
      return h('label.toggle', cb, h('span', label), h('span.small.muted', note));
    };
    const slider = (label: string, key: 'music' | 'sfx') => {
      const r = h('input', { type: 'range', min: 0, max: 1, step: 0.05 }) as HTMLInputElement;
      r.value = String(s.settings[key]);
      r.oninput = () => {
        s.settings[key] = Number(r.value);
        this.ctrl.applyVolumes();
      };
      return h('label.toggle', h('span', { style: 'width:60px' }, label), r);
    };
    // 1.0.43: four groups; each note sits under its name instead of running off to the right.
    const group = (title: string, ...rows: Array<HTMLElement | ''>) => h('section.set-group', h('h3', title), ...rows);
    const battleRows: HTMLElement[] = [];
    if (s.level >= 34) battleRows.push(toggle('安静模式', 'quiet', '不出现要开口的题'));
    if (s.level >= 81) battleRows.push(toggle('即时战', 'realtime', '关掉就是回合制，没有快答加成'), toggle('即时战慢速', 'realtimeSlow', '怪的读条 ×1.5'));
    battleRows.push(toggle('减少动效', 'lessMotion', '战斗里不冲、不震、不闪，只弹数字'));
    // 跟读试音: check the microphone and Chrome's recognition at any level (跟读 itself opens at Lv5).
    const out = h('span.small.muted', canListen() ? '读一句德语，比如「Ich trinke Kaffee.」' : '没检测到麦克风，或者这个网站的麦克风权限被拒绝了');
    const btn = h('button.btn', '试麦克风') as HTMLButtonElement;
    btn.onclick = async () => {
      btn.disabled = true;
      out.textContent = '在听……请说德语';
      const heard = await listenOnce();
      btn.disabled = false;
      out.textContent = heard === null ? '用不了麦克风：在地址栏左边的网站设置里允许麦克风，再刷新' : heard.length ? `听到：${heard[0]}` : '没听清，再试一次';
    };
    wrap.append(
      h(
        'div.set-groups',
        this.accountGroup(group),
        group('声音', toggle('朗读怪物的台词', 'tts', this.ctrl.voiceNote()), slider('音乐', 'music'), slider('音效', 'sfx'), h('p.small.muted', '音乐：Juhani Junkala、RandomMind、cynicmusic 等（名单见 music/CREDITS.txt）；音效：Kenney、artisticdude（均为 CC0，来自 OpenGameArt）')),
        group(
          '显示',
          toggle('自动显示台词的中文', 'autoZh', '关掉就先只给德语，点一下再看中文'),
          s.level >= HEAR_FIRST ? toggle('对话先听后看', 'hearFirst', '首领、麻烦事、说服、AI 对话：先念，念完再出德语字') : '',
          this.defLangRow(),
          toggle('主线 ★ 标记', 'mainStar', '在地图上标出主线还没写对的词'),
          toggle('开箱动画', 'chestAnim', '铁箱、金箱和精英宝箱的光会一档档升到里面最好的品质，任意键跳过'),
        ),
        group('战斗', ...battleRows),
        group('麦克风和发音', h('label.toggle.set-mic', h('span.set-name', '跟读'), btn, out), this.pronSetting()),
      ),
    );
    return wrap;
  }

  /** 1.0.45: login state, 立即同步 and 退出登录 moved here from the leaderboard. */
  private accountGroup(group: (title: string, ...rows: Array<HTMLElement | ''>) => HTMLElement): HTMLElement | '' {
    const s = this.ctrl.state;
    if (!cloud.session) return '';
    const st = { off: '未同步', syncing: '同步中…', ok: `已同步${cloud.lastSync ? `（${new Date(cloud.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}）` : ''}`, offline: '连不上服务器，先存在本地，联网后自动同步' }[cloud.status];
    const line = cloudHeld() ? '云端有这个页面没见过（或读不出来）的进度，先不上传，免得盖掉它。请刷新页面' : st;
    // An upload may take up to half a minute on a slow line (1.0.107): the button says what it is waiting for.
    const upload = (tag: string, label: string, then: () => unknown) => {
      const b = h(tag, { onclick: async () => { b.disabled = true; b.textContent = '正在上传存档…'; this.ctrl.persist(); await push(s); await then(); } }, label) as HTMLButtonElement;
      return b;
    };
    return group(
      '账号',
      h('p.small', `已登录：${cloud.session.user.email ?? ''}${cloud.profile ? ` · 昵称 ${cloud.profile.nickname}` : ''}`),
      h('p.small.muted', `云存档：${line}`),
      h('div.row', upload('button.btn', '立即同步', () => this.render()), upload('button.btn.ghost', '退出登录', async () => { await signOut(); location.reload(); })),
    );
  }

  /** 发音训练 (2026-11-23): opt-in phoneme model for reading 回音怪 pairs aloud. */
  private pronSetting(): HTMLElement {
    const s = this.ctrl.state;
    const cb = h('input', { type: 'checkbox' }) as HTMLInputElement;
    cb.checked = !!s.settings.pron;
    const st = pronStatus();
    const note = h('span.small.muted', st.status === 'ready' ? '可以用了：回音怪的 ü / ö / ch / r 能读出来打' : st.status === 'loading' ? `下载中… ${Math.round(st.progress * 100)}%` : st.status === 'error' ? `出错了：${st.error}` : `把回音怪读出来打。要先下载 ${MODEL_MB} MB，录音不上传`);
    const load = () => {
      void loadPron((p) => (note.textContent = `下载中… ${Math.round(p * 100)}%`))
        .then(() => (note.textContent = '可以用了：回音怪的 ü / ö / ch / r 能读出来打'))
        .catch((e) => (note.textContent = `出错了：${(e as Error).message}（可以关掉再打开重试）`));
    };
    cb.onchange = () => {
      s.settings.pron = cb.checked;
      this.ctrl.persist();
      if (cb.checked) load();
    };
    const del = h('button.btn.small', { onclick: async () => { await pronForget(); s.settings.pron = false; this.ctrl.persist(); this.render(); } }, '删除模型');
    return h('label.toggle', cb, h('span', '发音训练'), note, st.status === 'ready' ? del : '');
  }

  // ---- 怎么玩 (1.0.42): grouped cards, left-aligned, keys drawn as keycaps ----

  /** 突破试炼的写作段 (语法补全 A): the AI 小作文 grader, when this player can use it. */
  private stageEssay(stage: Stage): ((text: string, ask: EssayAsk) => ReturnType<typeof aiEssay>) | undefined {
    const s = this.ctrl.state;
    if (!s.owner || s.level < AI_TUTOR.essay) return undefined;
    return (text, ask) => aiEssay(text, [], `突破试炼 ${stage} 写作：${essayLine(ask)}`, STAGE_DEF[stage].cap, knownWords(s), ask.points);
  }

  private help(): HTMLElement {
    const s = this.ctrl.state;
    const talents = s.level >= CONFIG.region2Level;
    /** Text with {A}-style keys turned into keycaps. */
    const rich = (text: string) => {
      const el = h('span');
      text.split(/\{([^}]+)\}/).forEach((part, i) => el.append(i % 2 ? h('kbd.key', part) : part));
      return el;
    };
    const groups: Array<{ title: string; items: Array<[string, string]> }> = [
      {
        title: '入门',
        items: [
          ['移动', '点地图上的圆牌，一站一站走；远的会自动走到。'],
          ['互动', '怪、人、篝火、牌子和门都直接点。'],
          ['主线', '状态栏下面的 ★ 是当前任务：一件用德语能做的事。必会词都写对一次就能「收尾」。{J} 打开。'],
          ['「?」', '有人遇到麻烦，或者有事要办：写几句德语、读懂一张纸，或者打赢几只怪。写错不罚。'],
        ],
      },
      {
        title: '战斗',
        items: [
          ['选冠词', '名词怪先选 {1} der {2} die {3} das，选对它的护甲就降一档。复数一律 die。题目要你写冠词，或者冠词这一场已经露过，就不用选。'],
          ['出招', '每回合直接出一道题。想用别的招就按它的键：{Q} 铭刻，{E} 齐鸣，{F} 终结技，{R} {G} {T} {Y} 技能，{H} 药片。打字时先按 {Esc}。'],
          ['挨打', '答对，它这一下就落空；答错才挨打。'],
          ['出题', '先写这个词，再写它的变形，再进它的句子。答对过的不再问；没有新的可问，它就倒下。'],
          ['答题', '{1} {2} {3} 选，打字按 {Enter} 交。卡住了按 {W} 用纸条，{Z} 看中文，{V} 再听，{S} 跟读。'],
          ...(s.level >= 5 ? [['写句子', '终结技写一句话：意思一样、德语没错就算对，不必和原句一样。错一两处也打中，伤害少一些，改好的句子会摆出来。'] as [string, string]] : []),
          ['连斩', '离开篝火后连着打赢，每场经验金币 +1%，最多 +20%。回篝火把金币存下。'],
          ...(has(s.level, 'elite') ? [['三选一', '打倒精英后挑一个强化：{1} {2} {3} 拿，{4} 不要，换成金币。最多带 3 个，回篝火休息就清空。倒下了，它们和金币一起留在那只怪身上。'] as [string, string]] : []),
          ...(s.level >= 81 ? [['即时战', '怪会读条出招，读条时答对它就落空。读条走完还没答对，就照答错挨打。不想赶时间，就在设置里关掉。'] as [string, string]] : []),
        ],
      },
      ...(has(s.level, 'elite')
        ? [{
            title: '装备',
            items: [
              ['精英 ◈', '每打倒 10–15 只怪来一只，状态栏写着还差几只。普通怪不掉装备，精英的宝箱里才有。'],
              ['宝箱', '三种，◈ 越多，越可能有装备，品质也越好。打精英时一题都没答错，更容易掉好箱子。连着两箱没有，下一箱必有。'],
              ['首领', '第一次打倒给金箱。之后每天前 3 次给铁箱，所有首领合在一起算。'],
              ['武器', '笔、护符、词典、耳机。紫色以上带一条大词条和几条小的，写对德语才起作用，点开武器看怎么用。'],
              ['防具', '外套和眼镜，只管减伤：写错的时候少疼一点。'],
              ['碎片换档', '打怪攒碎片，每够一档就回篝火换一件高一档的，第一件免费。笔的档位加伤害，外套加生命，护符加穿透。'],
              ...(s.level >= REFORGE.from ? [['重铸石', `精英的宝箱里有时会有，用来换掉武器的一条词条。按 {C} 点一件武器，点「重铸」，写对一句德语；新的不好就留原来的。${s.level >= GEM.from ? '它不是言石：言石刻着语法，镶在装备上。' : ''}`] as [string, string]] : []),
              ...(s.level >= FORGE.setFrom ? [['套装', '精英的宝箱里有时是本区的套装件，名字带「套」。同一套穿齐 2 件、4 件各有奖励，点开装备就看得到是什么。'] as [string, string]] : []),
            ] as Array<[string, string]>,
          }]
        : []),
      {
        title: '学习',
        items: [
          ['新词', '第一次见先看一页：词、读音和一句话。按 {Enter} 继续，马上写一次。本来就会的，点「我认识它」直接写，写对就永久斩杀。'],
          ['归名', '一个词就是一只怪。一般打赢 3 次，最后写出带冠词的全名，它就变回原样。'],
          ['复习', '到期的词由守火人来问：2 天、7 天、30 天各一次，都对就毕业。每组最后补几道你很久没碰到的语法。单词记得牢不牢，看「记录」。'],
          ['带「!」的怪', '复习答错，或者太久没复习的词。'],
          ['半透明的怪', '还没到期的词：给金币和经验，不算进度。'],
          ['语法', '一本语法书，每条能练 5 道。战斗里的语法题标着「语法 · …」，点它就翻到那一条。'],
          ...(s.level >= AI_TUTOR.essay ? [['小作文', '在篝火边写便条、邮件、论坛发言，等级越高越长。AI 先只标出错在哪，你自己改一遍，再看改法。'] as [string, string]] : []),
          ['ä ö ü ß', '点按钮，或写 ae oe ue ss。大小写不算错。'],
        ],
      },
      {
        title: '倒下了',
        items: [['回响', '学过的词不会丢。金币和这一级的经验留在打倒你的怪身上，打败它就捡回；再倒下一次就没了。']],
      },
    ];
    const keys: Array<[string[], string]> = [
      [['空格', 'Enter'], '打最近的怪；没怪就去下一站'],
      [['1–9'], '打头上标着这个数字的怪'],
      [['↑↓←→', 'WASD'], '往那个方向走'],
      [['Tab'], '选下一个按钮，再按 Enter'],
      [['M'], '大地图'],
      [['P'], '收起 / 展开右边的面板'],
      ...(fxOn(s, 'call') ? [[['0'], '隔空点名'] as [string[], string]] : []),
      ...(fxOn(s, 'stack') ? [[['X'], '收「叠写」的层'] as [string[], string]] : []),
      [['C'], '角色'],
      ...(talents ? [[['T'], '技能'] as [string[], string]] : []),
      [['J'], '任务'],
      [['B'], '图鉴'],
      [['G'], '语法'],
      [['H'], '帮助'],
      [['Esc'], '关闭'],
    ];
    // 固定字母 (1.0.108, src/game/panelKeys.ts): the same letter in every town.
    const townKeys: Array<[string[], string]> = [
      [[THING_KEY.fire], '篝火休息'],
      [[THING_KEY.keeper], '守火人（复习）'],
      [[THING_KEY.examiner], '考官'],
      [[THING_KEY.shop], '商人'],
      [[THING_KEY.people], '导师和这里的人'],
      [[THING_KEY.today], '今天'],
      [[THING_KEY.mail], '信'],
      [[THING_KEY.ai], 'AI 对话'],
      [[THING_KEY.rift], '裂隙'],
      [[THING_KEY.gram], '语法秘境'],
      [[THING_KEY.event], '这里的事（「?」）'],
      [[THING_KEY.way], '门、去另一区'],
    ];
    const battleKeys: Array<[string[], string]> = [
      [['1', '2', '3'], '选冠词、选答案'],
      [['Enter'], '交卷、继续'],
      [['A'], '攻击'],
      [['Q'], '铭刻'],
      [['E'], '齐鸣'],
      [['F'], '终结技'],
      [['R', 'G', 'T', 'Y'], '技能'],
      [['H'], '药片'],
      [['W'], '纸条'],
      [['Z'], '看中文'],
      [['V'], '再听'],
      [['S'], '跟读'],
      [['Tab'], '换目标'],
      [['Esc'], '离开输入框；再按两下撤退'],
    ];
    const keyList = (title: string, rows: Array<[string[], string]>) =>
      h('div.hp-keys', h('div.hp-keys-title', title), ...rows.map(([ks, d]) => h('div.hp-key', h('span.hp-caps', ...ks.map((k) => h('kbd.key', k))), h('span', d))));
    const wrap = h('div.howto');
    const cards = h('div.hp-cards');
    for (const g of groups) {
      cards.append(h('section.hp-card', h('h3', g.title), ...g.items.map(([k, v]) => h('div.hp-item', h('b', k), rich(v)))));
    }
    wrap.append(cards, h('section.hp-card.hp-shortcuts', h('h3', '快捷键'), keyList('地图上', keys), keyList('在营地', townKeys), keyList('战斗里', battleKeys)), h('p.small.muted', `当前 ${s.level} 级，上限 ${levelCapFor(s.flags)} 级${levelCapFor(s.flags) < CONFIG.releaseCap ? '，过了突破试炼再往上' : ''}。`));
    return wrap;
  }
}

/** A hint that already ends in ?/!/. gets no extra 「。」 (Könnten Sie … geben?。, 试玩 80). */
function endZh(t: string): string {
  return /[。.！!？?]$/.test(t) ? t + ' ' : t + '。';
}

/** Mira at the till: a sentence of the player's own level gets the bigger discount. */
function miraSays(v?: ShopVerdict): string {
  return !v ? 'Bitte schön!' : v.own ? 'Sehr gern! Für Sie fünfzehn Prozent billiger!' : 'Gern, für Sie zehn Prozent billiger!';
}

/** What a round of 篝火抽查 brought: its XP, and what the 词条 of your weapons added. */
const campGain = (run: CampRun): string => [run.xp && `+${run.xp} 经验`, run.gold && `+${run.gold} 金币`, run.shards && `碎片 +${run.shards}`].filter(Boolean).join(' · ');

/** 篝火日记 draft key: the day's given words. */
function journalKey(words: Word[]): string {
  return words.map((w) => w.id).join(',');
}

/** Hide the bag's hover card (re-render, close, or the mouse left the cell). */
function hideTip(): void {
  const t = document.getElementById('pd-tip');
  if (t) t.hidden = true;
}
