import { monsterCanvas, wordArt } from '../game/monsterArt';
import { pxIcon, type PxIcon } from './pixelIcons';
import { aiEssay, AI_TUTOR, knownWords, type AiGrade } from '../net/aiTutor';
import { entryBrief, rulesBoard, type RulesKind } from './rulesBoard';
import { ENTRY_DEFS as BOOK_DEFS } from '../data/rulesBookDefs';
import { loadPron, MODEL_MB, pronForget, pronStatus } from './phoneme';
import { heroIcon, icon, SLOT_TILE, portrait } from './icons';
import { DEFAULT_LOOK } from '../core/look';
import { CONFIG, xpToNext } from '../core/config';
import { levelCapFor } from '../core/stages';
import { studySeries, studyTotals } from '../core/studyLog';
import { AFFIX_ZH, itemScore, LEGENDARY, mainStatText, QUALITY_ZH, requiredLevel, SLOT_ZH } from '../core/loot';
import { cutStatus, gapZh, kindOf, stageOf } from '../core/srs';
import { affinityOf, attack, critChance, dayKey, maxHp, now } from '../core/state';
import type { AffixKey, Item, Slot, Word, WordProgress } from '../core/types';
import { has, UNLOCK } from '../core/unlocks';
import { BLIND_FROM, blindBoxes, boxLabel, boxPrice, buyBox } from '../core/blindbox';
import { FAMILIES } from '../data/families';
import { loadout, owned, POOL, slotCount } from '../core/skillPool';
import { phraseCards, splitSentenceZh } from '../core/combat';
import { gemText } from '../core/gems';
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
import { $, autoGrow, clear, h, umlautButtons } from './dom';
import { artMark, nounEl } from './noun';
import { BREAK, examParts, examPassed, PART_ZH, type Exam } from '../core/breakthrough';
import { BATCH_ZH, pendingScenes, regionLeft, screenBatches, screenPool, typoMark, type ScreenRun } from '../core/screen';
import type { CampRun } from '../core/campCheck';
import { bandRange, levelFor, PLACE, PLACE_CAP, regionFor, topPassed, type PickBoard, type PlaceRun } from '../core/placement';
import { CHEST_ZH, type ChestKind } from '../core/chest';
import { playChest } from './chestFx';
import { favour, FAVOUR, QUESTS, type QuestId } from '../core/quests';
import { canCheck, chapterOf, chapterTasks, currentItem, currentTask, isDone, placedPast, isMust, MAIN, MAIN_TASKS, mainTaskOfScene, taskMinutes, taskProgress, upcoming, type MainRun } from '../core/mainline';
import { MAIN_CHAPTERS, type MainTask } from '../data/mainline';
import { gramPageFor } from './rulesGrammar';
import { BOOK_CFG, STATE_ZH, bookState, entryForSys, weakEntries } from '../core/gram/bookStat';
import { bandRange as trialBand, TRIAL_WRITE, trialReport, wordCount, writingPasses } from '../core/gram/trialReport';
import { BAND_COLOR_ZH, BAND_TITLE, bandProgress } from '../core/gram/bands';
import { noteWriting } from '../core/gram/writeTag';
import { entryById } from './rulesBook';
import type { GramSys } from '../core/gram/task';
import { gradeTyped } from '../core/grading';
import { DEF_LANG_ZH, defDe, defHintLine, defLangOf, defTier, hidesZh, letterHint, meaningLine, meaningShort, SYN_NOTE, synonymHit, type DefLang } from '../core/dedef';
import { recordAnswer, reviewedByWriting } from '../core/srs';
import { onlineNicks, track } from '../net/social';
import { BOARD, cefrName, cefrStat, localBoard, type BoardKind } from '../core/board';
import { cloud, cloudHeld, leaderboard, loadProfile, mustChangePassword, push, setNickname, signOut, type BoardRow } from '../net/cloud';
import { loginView } from './account';
import { toast } from './feedback';
import { ACHIEVEMENTS, NOTES } from '../data/achievements';
import { canListen, lastConfidence, listening, listenOnce, stopHold } from './listen';
import { clarity, shadowOk } from '../core/shadow';
import { DIARY, DIARY_WRITER, type DiaryBlank } from '../data/diary';
import { AREAS, SCENE_BY_ID } from '../data/world';
import { archive, isRead, LETTER_BY_ID } from '../core/letters';
import { inbox } from '../core/post';
import { blanksOf, checkBlank, DIARY_MISSES, DIARY_XP, lineText, pageLines, pageNo, pageRegion, pageState } from '../core/diary';
import { lookPicker, ORIGINS, originPicker } from './title';
import { CONSUMABLE, cap as itemCap, count as itemCount, itemPrice, type Consumable } from '../core/items';
import { matchRows, mergeImport, readTable } from '../core/wordImport';
import { checkJournal, type JournalHint } from '../core/journal';
import { ensureShop, price, refreshCost, sellPrice, SLOT_NOUN } from '../core/shop';
import { buyPattern, saidPrice, saidSellPrice, SELL_PATTERN } from '../core/shopTalk';
import { solveBody, solveTitle, type SolveView } from './solveUi';
import { regionSolveList, shopFactor } from '../core/solve';

export type PanelName = 'hero' | 'talents' | 'quests' | 'codex' | 'words' | 'data' | 'account' | 'settings' | 'help' | 'shop' | 'chest' | 'quiz' | 'screen' | 'bigmap' | 'diary' | 'ask' | 'exam' | 'journal' | 'place' | 'letter' | 'gram' | 'rules' | 'camp' | 'rest' | 'mainrun' | 'solve' | 'today';

/** UI 到 7 分 (1.0.90): the pixel icon of each tab (the same icons as the top menu). */
const TAB_ICON: Record<string, PxIcon> = { hero: 'hero', talents: 'skill', quests: 'quest', words: 'codex', rules: 'gram', data: 'log', account: 'rank', settings: 'gear', help: 'help' };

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

  show(name: PanelName): void {
    hideTip();
    this.open = name;
    this.dropAsk = null;
    this.render();
    $('modal').hidden = false;
  }

  close(): void {
    hideTip();
    const wasChest = this.open === 'chest';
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
    if (wasChest && this.chest && !this.chest.result) {
      // Closing an unopened chest opens it without the lock bonus.
      this.chest.result = this.ctrl.openLockedChest(this.chest.kind, this.chest.ilvl, this.chest.word, null);
    }
    this.chest = null;
    this.open = null;
    $('modal').hidden = true;
    this.ctrl.persist();
    if (wasChest) this.ctrl.chestClosed();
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
    const panel = h('div.panel');
    if (this.open === 'chest' && this.chest) {
      panel.append(h('h2', h('span', CHEST_ZH[this.chest.kind]), h('button.btn.ghost', { onclick: () => this.close() }, this.chest.result ? '收下 Esc' : '直接打开 Esc')), this.chestBody());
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
          speak: (de) => this.ctrl.speak(de),
          finish: (id, tier) => {
            this.close();
            this.ctrl.solveFinish(id, tier);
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
      panel.append(h('h2', h('span', '抽查和复习 · 守火人'), h('button.btn.ghost', { onclick: () => this.close() }, '离开 Esc')), this.campBody());
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('input.duel, button.duel-next') as HTMLElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'screen' && this.screen) {
      const run = this.screen;
      const leave = () => {
        // Leaving shows the small summary first (in the examiner's panel, not a popup).
        if (!run.over && (run.cut.length || run.skipped || run.wrong)) {
          run.over = true;
          this.render();
        } else this.close();
      };
      // 1.0.46: the rules sit behind 「?」 (like the 1.0.45 board); the prompt and the input are the main area.
      const q = h(`button.btn.tiny.lb-q.scr-q${this.screenHelp ? '.on' : ''}`, { title: '规则', onclick: () => { this.screenHelp = !this.screenHelp; this.render(); } }, '?');
      panel.classList.add('screen-panel');
      panel.append(h('h2', h('span.scr-title', '全量筛选 · 考官', q), h('button.btn.ghost', { onclick: leave }, '离开 Esc')), this.screenBody());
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
      const pause = pl.run && !pl.run.outcome && !pl.daily && !pl.run.over ? h('button.btn.ghost', { onclick: () => { pl.paused = true; this.close(); }, title: '已答的题存着，不算结果；之后在营地的考官那里接着做' }, '先去打怪，回头接着测') : '';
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
      window.setTimeout(() => (el.querySelector('input.exam') as HTMLElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'ask' && this.asking) {
      const a = this.asking;
      // 1.0.10 (Lucas): every reply box is a full-width multi-line box that grows with the text. Enter sends,
      // Shift+Enter starts a new line; 小作文 (multi) keeps Ctrl+Enter to send so Enter can start a new line.
      const input = h('textarea.ask', {
        rows: a.multi ? 6 : 3,
        autocomplete: 'off',
        spellcheck: 'false',
        placeholder: a.multi ? 'Ich …（Enter 换行，Ctrl + Enter 交）' : 'Ich …（Enter 发送，Shift + Enter 换行）',
        style: 'width:100%;box-sizing:border-box;font-size:18px;line-height:1.5;resize:vertical',
      }) as HTMLTextAreaElement;
      autoGrow(input);
      // 冒险者语音对话: hold to speak German (Chrome's recognition); the text goes the same way as typed.
      let heard = '';
      const go = () => {
        if (!input.value.trim()) return;
        this.asking = null;
        this.close();
        a.onAnswer(input.value, !!heard && input.value.trim() === heard);
      };
      const mic = a.voice && canListen()
        ? h('button.btn', {
            title: '按住说德语，松开结束',
            onmousedown: async () => {
              const s = this.ctrl.state;
              if (!s.flags.voiceChatNote) {
                s.flags.voiceChatNote = true;
                toast('提示：Chrome 的语音识别会把录音发给 Google 处理。不想用就继续打字。');
              }
              mic!.textContent = '🎤 在听……';
              const r = await listenOnce({ hold: true });
              mic!.textContent = '🎤 按住说';
              if (r?.[0]) {
                heard = r[0].trim();
                input.value = heard;
                input.focus();
              } else if (r === null) toast('用不了麦克风：在地址栏左边的网站设置里允许麦克风');
            },
            onmouseup: () => stopHold(),
            onmouseleave: () => stopHold(),
          }, '🎤 按住说')
        : null;
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229) {
          // 不回答 Esc (an Esc that cancels an IME composition is left alone).
          e.preventDefault();
          e.stopPropagation();
          this.close();
          return;
        }
        if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && (a.multi ? e.ctrlKey || e.metaKey : !e.shiftKey)) {
          e.preventDefault();
          e.stopPropagation();
          go();
        } else e.stopPropagation(); // typing in the box never reaches the game's keys
      });
      panel.append(h('h2', h('span', a.title), h('button.btn.ghost', { onclick: () => this.close() }, '不回答 Esc')), h('p', { style: 'white-space:pre-line' }, a.prompt), input, h('div.typing', umlautButtons(input), mic, h('button.btn.primary', { onclick: go }, a.multi ? '交 Ctrl+↵' : '回复 ↵')));
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => input.focus(), 0);
      return;
    }
    if (this.open === 'quiz' && this.quiz) {
      panel.append(h('h2', h('span', this.quiz.title), h('button.btn.ghost', { onclick: () => this.close() }, this.quiz.queue.length ? '先不教 Esc' : '完成 Esc')), this.quizBody());
      clear(el).append(panel);
      el.onclick = null;
      window.setTimeout(() => (el.querySelector('input.quiz') as HTMLInputElement | null)?.focus(), 0);
      return;
    }
    if (this.open === 'today' && this.todayView) {
      panel.append(h('h2', h('span', '📋 今天'), h('button.btn.ghost', { onclick: () => this.close() }, '出发 Esc')), this.todayView());
      clear(el).append(panel);
      el.onclick = null;
      return;
    }
    if (this.open === 'rest' && this.restCard) {
      panel.append(h('h2', h('span', '🔥 篝火 · 这一段'), h('button.btn.ghost', { onclick: () => this.close() }, '继续 Esc')), this.restBody());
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
      panel.append(h('h2', h('span', `✉ ${l.title}`), h('button.btn.ghost', { onclick: () => this.close() }, '合上 Esc')), this.letterBody());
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
    const titles: Record<Exclude<PanelName, 'shop' | 'chest' | 'quiz' | 'screen' | 'bigmap' | 'diary' | 'ask' | 'exam' | 'journal' | 'place' | 'letter' | 'gram' | 'camp' | 'rest' | 'mainrun' | 'solve' | 'today' | 'codex'>, string> = { hero: '角色与装备', talents: '技能与天赋', quests: '任务', words: '图鉴', rules: '规律', data: '学习记录', account: '排行榜', settings: '设置', help: '怎么玩' };
    const tabs = h('div.tabs');
    (Object.keys(titles) as Array<Exclude<PanelName, 'shop' | 'chest' | 'quiz' | 'screen' | 'bigmap' | 'diary' | 'ask' | 'exam' | 'journal' | 'place' | 'letter' | 'gram' | 'camp' | 'rest' | 'mainrun' | 'solve' | 'today' | 'codex'>>).forEach((k) =>
      tabs.append(h(`button.btn${this.open === k ? '.on' : ''}`, { onclick: () => this.show(k) }, pxIcon(TAB_ICON[k], 18), titles[k])),
    );
    panel.append(h('h2', h('span', pxIcon(TAB_ICON[(this.open === 'codex' ? 'words' : this.open) as keyof typeof TAB_ICON] ?? 'codex', 28), titles[(this.open === 'codex' ? 'words' : this.open) as Exclude<PanelName, 'shop' | 'chest' | 'quiz' | 'screen' | 'bigmap' | 'diary' | 'ask' | 'exam' | 'journal' | 'place' | 'letter' | 'gram' | 'camp' | 'rest' | 'mainrun' | 'solve' | 'today' | 'codex'>]), h('button.btn.ghost', { onclick: () => this.close() }, '关闭 Esc')), tabs);
    const body = { gram: () => h('div'), letter: () => h('div'), journal: () => h('div'), exam: () => h('div'), ask: () => h('div'), diary: () => h('div'), bigmap: () => h('div'), shop: () => h('div'), chest: () => h('div'), quiz: () => h('div'), place: () => h('div'), screen: () => h('div'), camp: () => h('div'), rest: () => h('div'), mainrun: () => h('div'), solve: () => h('div'), today: () => h('div'), hero: () => this.hero(), talents: () => this.talents(), quests: () => this.questsBody(), codex: () => this.wordbook(), words: () => this.wordbook(), rules: () => rulesBoard(this.rulesStart, { state: this.ctrl.state, persist: () => this.ctrl.persist() }), data: () => this.data(), account: () => this.account(), settings: () => this.settings(), help: () => this.help() }[this.open]();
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
    const stats: Array<[string, string]> = [
      ['等级', `${s.level}`],
      ['经验', `${s.xp} / ${xpToNext(s.level)}`],
      ['生命', `${s.hp} / ${maxHp(s)}`],
      ['攻击', String(Math.round(attack(s)))],
      ['暴击率', `${(critChance(s) * 100).toFixed(1)}%`],
      ['金币', String(s.gold)],
      ['低语纸条上限', '5'],
      ['最高连击', String(s.bestCombo)],
      ['击杀 / 倒下', `${s.stats.kills} / ${s.stats.deaths}`],
    ];
    const HS_ICON: Record<string, PxIcon> = { 等级: 'star', 经验: 'sparkle', 生命: 'heart', 攻击: 'skill', 暴击率: 'combo', 金币: 'coin', 低语纸条上限: 'mail', 最高连击: 'combo', '击杀 / 倒下': 'monster' };
    left.append(h('div.hero-stats', ...stats.map(([k, v]) => h('div.hero-stat', HS_ICON[k] ? pxIcon(HS_ICON[k], 20) : '', h('span', k), h('b', v)))));
    if (this.ctrl.nearBonfire()) {
      const originZh = ORIGINS.find(([id]) => id === s.origin)?.[1] ?? '未选';
      left.append(
        h(
          'details.sl-details',
          h('summary', `外观和出身（现在：${originZh}）· 篝火旁免费改`),
          lookPicker(s.look, (l) => this.ctrl.setLook(l)).el,
          h('p.small.muted', { style: 'margin:10px 0 6px' }, '出身不加数值，只决定常遇到的话题。'),
          h('div.origin-wrap', originPicker(s.origin, () => s.look?.gender ?? 0, (v) => this.ctrl.setOrigin(v)).el),
        ),
      );
    }
    if (s.level >= UNLOCK.affinity) {
      const aff = affinityOf(s);
      left.append(h('h3', '偏爱的冠词'), h('p.small.muted', `${aff ? `现在：${aff}。` : '现在没选。'}选一个冠词：这个冠词的怪（复数算 die）第一次选对相时多回 1 点资源。`));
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
    const flashSlot = this.justEquipped;
    this.justEquipped = null;

    const slotCell = (slot: Slot) => {
      const it = s.equipped[slot];
      const key = `eq:${slot}`;
      const cell = h(
        `button.pd-slot${it ? `.q-${it.quality}` : '.empty'}${this.invSel === key ? '.sel' : ''}${flashSlot === slot ? '.flash' : ''}`,
        { type: 'button', 'aria-label': `${SLOT_ZH[slot]}${it ? `：${it.name}` : '：空'}`, onclick: () => { if (!it) return; this.invSel = this.invSel === key ? null : key; this.render(); } },
        icon(SLOT_TILE[slot], 3, !it, 'pd-ic'),
        h('span.pd-lab', SLOT_ZH[slot]),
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
        h('div.pd-fig', h('div.pd-name', `${s.name} · ${s.level} 级`), h('div.pd-stand', fig), h('div.pd-score', `装备分 ${Math.round(score)}`)),
        h('div.pd-col', ...(['dict', 'glasses', 'phones'] as Slot[]).map(slotCell)),
      ),
    );

    wrap.append(h('h3.pd-h', h('span', `背包 ${s.bag.length} / ${CONFIG.loot.bagSize}`), h('span.small.muted', '停在格子上看属性 · 点一下选中 · 双击穿上')));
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
      det.append(this.itemBody(it), h('div.acts', h('button.btn', { disabled: full, title: full ? '背包满了' : '', onclick: () => { this.invSel = null; this.ctrl.unequip(slot); } }, '卸下')));
    } else if (sel) {
      const it = s.bag.find((x) => x.id === sel)!;
      const cur = s.equipped[it.slot];
      const diff = cur ? itemScore(it) - itemScore(cur) : 1;
      const tooHigh = requiredLevel(it) > s.level;
      det.classList.add(`q-${it.quality}`);
      det.append(
        h('div', this.itemBody(it), this.compareLine(it, diff, tooHigh)),
        h(
          'div.acts',
          h('button.btn.primary', { disabled: tooHigh, title: tooHigh ? `需要 ${requiredLevel(it)} 级` : '', onclick: () => { this.justEquipped = it.slot; this.invSel = `eq:${it.slot}`; this.ctrl.equip(it.id); } }, '穿上'),
          this.dropAsk === it.id
            ? h('button.btn.danger', { title: '丢掉就找不回来了', onclick: () => { if (Date.now() - this.dropAt < 400) return; this.dropAsk = null; this.invSel = null; this.ctrl.discard(it.id); } }, '确定丢弃')
            : h('button.btn.ghost', { onclick: () => ((this.dropAsk = it.id), (this.dropAt = Date.now()), this.render()) }, '丢弃'),
        ),
      );
      if (cur) det.append(h('div.pd-cur', h('div.small.muted', '身上的：'), this.itemBody(cur)));
    } else det.append(h('p.small.muted', s.bag.length ? '点一下背包里的格子，这里显示它和身上那件的对比，可以穿上或丢弃。' : '空。打败小怪有 20% 的机会掉装备；首领第一次打倒给金箱。'));
    wrap.append(det);
    if (s.bag.length) wrap.append(h('p.small.muted', has(s.level, 'shop') ? '不要的装备可以卖给商人 Mira（营地和每个主城都有她的摊子）。' : `${UNLOCK.shop} 级后可以把装备卖给营地的商人 Mira，现在只能丢弃。`));
    return wrap;
  }

  private compareLine(it: Item, diff: number, tooHigh: boolean): HTMLElement | string {
    if (tooHigh) return h('div.worse', `需要 ${requiredLevel(it)} 级才能穿`);
    return diff > 0 ? h('div.better', '▲ 比身上的好') : diff < 0 ? h('div.worse', '▼ 不如身上的') : '';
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
    const mark = done ? '✓' : t === cur ? '★' : t.kind === 'boss' ? '⚔' : t.kind === 'trial' ? '🎓' : t.kind === 'gram' ? '📜' : '·';
    const btns: Array<HTMLElement | string> = [];
    if (!done && t.kind === 'scene' && pr.ready) btns.push(h('button.btn.primary.small', { onclick: () => this.ctrl.mainFinale(t.id) }, t.talk ? '章末对话 ▶' : '收尾 ▶'));
    if (!done && canCheck(t) && !(t.kind === 'scene' && pr.ready)) btns.push(h('button.btn.ghost.small', { onclick: () => this.ctrl.mainCheck(t.id), title: `会了就直接考：${MAIN.checkN} 题对 ${MAIN.checkNeed} 题算完成，不挨打，没过不罚` }, '直接验收'));
    const page = t.kind === 'gram' ? gramPageFor((t.gram ?? []).find((k) => !k.includes(':')) as GramSys | undefined) : null;
    if (page) btns.push(h('button.btn.ghost.small', { onclick: () => this.showRules('book', page) }, '📜 看规律'));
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
      h('p.small.muted', '每个任务是一件用德语能做的事，大约 30 分钟。必会词（歌德 A1 词表）都写对过一次，就可以「收尾」：听一句、填一个语块、说一整句。不锁任何内容，可以跳着打；会了就点「直接验收」。名牌上的 ★ 是当前任务还没写对的必会词。'),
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
        if (waitingGram.length) wrap.append(h('p.small.muted', `前面还有 ${waitingGram.length} 个语法任务要到更高等级才出题：${waitingGram.map((t) => `${t.zh.split('：')[0]}（${t.lv} 级）`).join('、')}`));
      } else wrap.append(h('h3', MAIN_TASKS.every((t) => isDone(s, t)) ? 'A1 主线全部完成！' : MAIN_TASKS.some((t) => !isDone(s, t) && placedPast(s, t)) ? `入学测试定到 ${s.placement?.level} 级，A1 主线不用再做` : '剩下的任务要到更高等级才开'));
      const skipped = MAIN_TASKS.filter((t) => !isDone(s, t) && placedPast(s, t)).length;
      if (skipped) wrap.append(h('p.small.muted', `入学测试已经测过的 ${skipped} 个任务不再出现在状态框里，也不算完成、不给奖励；想补可以点「展开整条主线」去做。`));
    } else {
      for (const c of MAIN_CHAPTERS) {
        const ts = chapterTasks(c.ch);
        wrap.append(h('h3', `第 ${c.ch} 章 · ${c.zh}（${ts.filter((t) => isDone(s, t)).length} / ${ts.length}）`), h('div.small.muted', sideOf(c.ch)), ...ts.map((t) => this.mainRow(t, cur)));
      }
    }
    wrap.append(h('div.row', { style: 'margin-top:8px' }, h('button.btn.ghost', { onclick: () => { this.mainAll = !this.mainAll; this.render(); } }, this.mainAll ? '只看当前任务' : '展开整条主线')));
    const here = this.ctrl.scene?.nodes?.here;
    const ht = here ? mainTaskOfScene(here.id) : null;
    if (ht && ht !== cur && !isDone(s, ht)) wrap.append(h('p.small.muted', `你现在站的格子属于主线「${ht.zh.split('：')[0]}」，在这儿打也算它的进度。`));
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
      else fb.append(h('b', '没答上'), h('span.note', `你写的：${l.input || '（空）'}`), h('span.note', h('b', `参考答案：${l.answer}`)));
      for (const nn of l.notes.slice(0, 3)) fb.append(h('span.note', nn));
      wrap.append(fb);
    }
    if (run.over) {
      const pass = run.over === 'pass';
      wrap.append(
        h('h3', pass ? `完成：${t.zh}` : run.mode === 'check' ? '这次没过验收，没关系：在野外照常打，进度一样算。' : '先到这儿，下次再来收尾。'),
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
        h('div.ml-talk-npc', lt.de, ' ', h('button.btn.ghost.tiny', { onclick: () => this.ctrl.speak(lt.de) }, '🔊')),
        h('div.small.muted', lt.zh),
        h('div.prompt', h('span', lt.ask)),
      );
    } else {
      const q = it.q!;
      if (q.listen) window.setTimeout(() => this.ctrl.speak(q.listen!), 50);
      wrap.append(
        h('div.prompt', h('span', `${it.back ? '回顾前面学过的 · ' : ''}${splitSentenceZh(q).prompt}`)),
        q.listen ? h('div.row', h('button.btn', { onclick: () => this.ctrl.speak(q.listen!) }, '🔊 再听一遍')) : h('div.focus', { style: q.type === 'cloze' ? 'font-size:22px;line-height:1.4;' : '' }, q.focus),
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
        h('p.small.muted', '麻烦事：写、读、打三选一；办事：看告示 → 填表 → 窗口；线索：读懂的信里写着地方，自己去找。地图格子上的「?」就是还没做的麻烦事和办事。'),
        ...list.map((x) => h('div.small', `${x.kind} · ${x.title}${x.scene ? `（${SCENE_BY_ID[x.scene]?.zh ?? ''}）` : ''} — ${x.state}`)),
      );
    }
    const ids = Object.keys(s.quests ?? {}) as QuestId[];
    if (!ids.length) wrap.append(h('p.muted', '还没有剧情任务。第 2 区（面包集市）开始有剧情任务。'));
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
    if (!pages.length) diaryRow.append(h('span.small.muted', '一个场景的一组词全到半名，就掉一页邻居的日记。'));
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
  private examWriting: { text: string; busy?: boolean; err?: string; result?: AiGrade; tagged?: string[] } | null = null;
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
          : `这一段还差 ${bp.left.length} 条掌握，就能拿称号「${BAND_TITLE[stage]}」，肩旁的书换成${BAND_COLOR_ZH[stage]}（只是外观）。`,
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
          h('div.small.muted', `完整的在语法书「${x.title}」，也能在那里练 5 道。`),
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
        ? h('div', h('div.small.muted', '要补的条目（这次错的在前，其次是这一段的弱项）。点一下展开；离开后语法书首页「突破试炼要补」里也有：'), ...r.fix.map(row))
        : h('p.small.muted', '这一段没有要补的条目。'),
    );
  }

  /** 语法补全 A: one piece of writing for the AI 小作文 grader; it reports, it never decides the pass. */
  private trialWriting(e: Exam): HTMLElement {
    const s = this.ctrl.state;
    const st = this.examWriting!;
    const stage = e.stage ?? 'A1';
    const w = TRIAL_WRITE[stage];
    const back = () => ((this.examWriting = null), this.render());
    const wrap = h('div.trial-write', h('h3', `写一段 · ${stage}（AI 批改，不算过关）`), h('p', w.task));
    if (st.result) {
      const r = st.result;
      wrap.append(
        h('p', `${wordCount(st.text)} 词，要约 ${w.words} 词；AI 改了 ${r.errors?.length ?? 0} 处。${e.write ? '达到这一段的要求。' : '还要练：太短，或者错得多。'}`),
        ...(r.errors ?? []).slice(0, 6).map((x) => h('div.small', `「${x.bad}」${x.fix ? ` →「${x.fix}」` : ''}${x.why ? `：${x.why}` : ''}`)),
        r.better ? h('p.small.muted', `改好的：${r.better}`) : '',
        st.tagged?.length ? h('p.small', `记进语法书：${st.tagged.map((id) => entryById(id)?.tab ?? id).join('、')}。`) : '',
        h('div.row', h('button.btn.primary', { onclick: back }, '回到结果')),
      );
      return wrap;
    }
    const essay = this.stageEssay();
    const ta = h('textarea.trial-ta', { rows: 8, spellcheck: 'false', placeholder: '用德语写在这里……' }) as HTMLTextAreaElement;
    ta.value = st.text;
    const count = h('span.small.muted', `${wordCount(st.text)} / 约 ${w.words} 词`);
    ta.addEventListener('input', () => ((st.text = ta.value), (count.textContent = `${wordCount(ta.value)} / 约 ${w.words} 词`)));
    const send = h('button.btn.primary', { disabled: !!st.busy }, st.busy ? '批改中……' : st.err ? '再试一次' : '交给 AI 批改') as HTMLButtonElement;
    send.onclick = () => {
      const text = ta.value.trim();
      if (!text || !essay || st.busy) return;
      st.text = text;
      st.busy = true;
      st.err = undefined;
      this.render();
      void essay(text, `突破试炼 ${stage} 写作：${w.task}`).then((r) => {
        st.busy = false;
        if ('error' in r) st.err = `AI 没回应（${r.error}）。可以再试，或者不写了。`;
        else {
          st.result = r;
          st.tagged = noteWriting(s, r.errors);
          e.write = writingPasses(stage, text, r) ? 1 : 0;
          this.ctrl.persist();
        }
        if (this.open === 'exam' && this.examWriting === st) this.render();
      });
    };
    wrap.append(ta, h('div.row', { style: 'gap:8px;align-items:center;margin-top:6px' }, send, h('button.btn.ghost', { onclick: back }, '不写了'), count), st.err ? h('p.small', st.err) : '');
    if (!st.busy) window.setTimeout(() => ta.focus(), 0);
    return wrap;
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
    if (e.last) {
      const l = e.last;
      const fb = h(`div.feedback.${l.ok ? 'ok' : 'no'}`, h('b', l.ok ? '对' : '不对'));
      if (!l.ok) fb.append(h('span.note', '正确：', l.q.part === 'write' ? nounEl(l.q.word) : l.q.full ?? l.q.answer));
      if (!l.ok && l.q.hint) fb.append(h('span.note', l.q.hint));
      if (!l.ok && l.q.alts && l.q.alts.length > 1) fb.append(h('span.note', `这里填 ${l.q.alts.slice(0, 2).join(' 或 ')} 都对。`));
      if (l.q.say) fb.append(h('span.note', `听到的是：${l.q.say}`));
      wrap.append(fb);
    }
    if (e.over) {
      if (this.examWriting) return this.trialWriting(e);
      const ok = examPassed(e);
      const essay = this.stageEssay();
      wrap.append(
        h('h3', ok ? (e.grammarOnly ? '语法补考通过。' : `${e.stage ?? 'A1'} 突破试炼通过。`) : '这次没过。'),
        h('p', ok ? '考官在你的证件上盖了一个章。等级上限往上走了，存着的经验接着算。' : `每部分要对 ${BREAK.pass} 题。不罚，随时再考，题目会换。`),
        this.trialReportEl(e),
        e.write !== undefined
          ? h('p.small', `写作：${e.write ? '达到这一段的要求' : '还要练（太短，或者错得多）'}。只是参考，不算过关。`)
          : '',
        h(
          'div.row',
          { style: 'gap:8px' },
          h('button.btn.primary', { onclick: () => this.close() }, '离开'),
          essay && e.write === undefined && e.gram?.length ? h('button.btn', { onclick: () => ((this.examWriting = { text: '' }), this.render()) }, '写一段（AI 批改，不算过关）') : '',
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
      wrap.append(h('p', '听，选出意思。'), h('div.row', h('button.btn', { onclick: () => this.ctrl.speak(q.say!) }, '🔊 再听一遍')));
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
      row('词', `新见 ${r.newWords} 个 · 写对归名 ${r.guiming} 个 · 斩杀退役 ${r.retired} 个`),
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
    wrap.append(h('p.small.muted', `今天累计：新见 ${r.today.newWords} 个词 · 归名 ${r.today.guiming} 个 · ${r.today.minutes} 分钟`));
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
      h('p', `用下面 3 个今天打过的词（给的是${j.words.some((w) => hidesZh(w, this.ctrl.state.settings)) ? '中文或德语释义' : '中文'}，德语要自己想起来）写两三句你自己的话。写什么都行：今天去了哪儿、看见了什么、想要什么。登录后 AI 会批改，每天一篇。`),
      h('p.small.muted', '这里不判对错。「检查」只会指出规则能确定的错：没用到给的词、冠词和名词对不上、ich / du / er 后面的动词形式不对。查不出的就不管。写完记进日记，每天第一篇给一点经验。'),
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
        h('button.btn.primary', { onclick: save, title: '要用到 3 个词、至少两句；冠词和变位的提示不拦你' }, '记进日记'),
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
    wrap.append(h('p.small.muted', `${l.region} 区第 ${l.n} 封 · 写信的人：${l.from}${l.main === 'Ilse' && !l.from.includes('Ilse') ? '（Ilse 的信）' : ''}。德语一段一段读，读不懂的段落点「看中文」。`));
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
    wrap.append(h('p.small.muted', `写日记的人：${writer}。${done ? '' : '把这一页的词填回去（每个空下面是中文，上面的小字是原形）。错两次就亮答案，这一页照样能复原。'}`));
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
      if (s.flags[`diaryRead_${d.scene}`]) wrap.append(h('p.small.muted', '这一页已经读过了。可以点「听」再听一遍。'));
      else if (canListen()) {
        const btn = h('button.btn', {}, `按住读第 ${d.readAt + 1} 句（S）`);
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          void this.diaryReadLine();
        });
        wrap.append(h('p.small', `可选：一句一句读出来（读得像就过，七成的词对上就行），全读完经验 +${DIARY_XP.read}。`), btn);
        if (d.readMsg) wrap.append(h('div.small', d.readMsg));
      } else wrap.append(h('p.small.muted', '朗读要用 Chrome 的麦克风；设置里可以试麦克风。'));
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
    else if (!heard.length) d.readMsg = '没听清，再读一次（不扣任何东西）';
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
        h('div.place-head', portrait('考官', 3) ?? '', h('div', h('div.place-say', '「Was kannst du schon?」'), h('div.small.muted', '先点出你认识的词（知道大概意思就算），我从你认识到的地方开始考几道打字题确认。会的直接斩杀，测出的等级只会往上调，随时可以结束。里面混了几个不存在的词，别乱点。'))),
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
        h('h3', o.gained.length ? `测完了：从 ${o.level} 级起步，进第 ${o.region} 区「${rz}」。` : top < 0 ? '测完了：从头开始最合适。' : `测完了：你现在的等级已经够了（测出 ${levelFor(top)} 级）。`),
        h('p', `写对 ${o.retired} 个，直接斩杀。` + (o.half ? `冠词或拼写差一点的 ${o.half} 个记成半名，野外再写对一次就归名。` : '')),
        o.gaps ? h('p', `会的那几段里有 ${o.gaps} 个词没写出来或没点，它们会作为复习怪跟着你，按你的等级出、经验照拿。`) : '',
        o.placed ? h('p', `没抽到的 ${o.placed} 个词先算你会了（推定会）。之后在篝火找守火人「抽查和复习」：写对就斩杀，写错就变成复习怪；同一段抽查够多又几乎全对，整段一起确认。想快点清掉，可以找考官做全量筛选。`) : '',
        // 1.0.12 (#94): the 入学礼 and a button straight to the entry region.
        o.kit ? h('p', `入学礼：第 ${o.region} 区的碎片记到第 ${o.kit.tier} 档，换上一套 ${o.kit.tier} 档装备，${o.kit.gold} 金币${o.kit.tablets ? `，药片补了 ${o.kit.tablets} 片` : ''}。`) : '',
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
    wrap.append(h('div.place-progress', h('b', `${lo}–${hi} 级`), pips, h('span.small.muted', `目前测出：${top < 0 ? '从头开始' : `${lv} 级起步（第 ${regionFor(lv)} 区）`}`)));
    // 1.0.12 (#93): say when a band was skipped after 5/5, or when the test went back to check a skipped band.
    if (run.verifying) wrap.append(h('p.small.muted', `上一段没过，回头确认刚才跳过的 ${lo}–${hi} 级：这一段过了就定在这里，没过就定在它下面。`));
    else if (run.skipped !== null && run.skipped === run.band - 1) {
      const [slo, shi] = bandRange(run.skipped);
      wrap.append(h('p.small.muted', `上一段全对，${slo}–${shi} 级先跳过（算你会）。这一段要是没过，会回头确认那一段。`));
    }
    const c = run.claim;
    if (c && !run.results.length)
      wrap.append(
        h(
          'p.small.muted',
          (c.top < 0 ? '你点的词不多，从头开始考。' : `按你点的词，先从 ${bandRange(run.start)[0]}–${bandRange(run.start)[1]} 级考起${run.start < c.top ? `（比你点到的 ${bandRange(c.top)[0]} 级低一点，先稳着来）` : ''}：答得好往上走，答不上往下退。`) +
            (c.fakes.length ? `你点了 ${c.fakes.length} 个不存在的词（${c.fakes.join('、')}），起点往下调了。` : ''),
        ),
      );
    const l = run.last;
    if (l) {
      const fb = h(`div.feedback.${l.res === 'ok' ? 'ok' : 'no'}`);
      if (l.other) fb.append(h('b', `换一个词再写`), h('span.note', '你写的 ', nounEl(l.other), ` 是「${meaningShort(l.other, this.ctrl.state.settings)}」。这题要的是另一个词，再想想；想不起来就点「不会」。`));
      else if (l.res === 'ok') fb.append(h('b', '✓ ', nounEl(l.word)));
      else if (l.res === 'half') fb.append(h('b', '差一点 · ', nounEl(l.word)), h('span.note', `你写的：${l.input}`), ...l.verdict.notes.slice(0, 1).map((n) => h('span.note', n)));
      else if (l.res === 'skip') fb.append(h('b', '不会 · ', nounEl(l.word)));
      else fb.append(h('b', '✗ ', nounEl(l.word)), h('span.note', `你写的：${l.input}`));
      wrap.append(fb);
    }
    if (run.over) {
      wrap.append(h('div.row', h('button.btn.primary.duel-next', { onclick: () => this.ctrl.placeFinish(run, pl.daily) }, '看结果 ↵')));
      return wrap;
    }
    if (pl.hold && l && l.res !== 'ok') {
      const next = h('button.btn.primary.duel-next', { onclick: () => { pl.hold = false; this.render(); } }, '下一个 ↵') as HTMLButtonElement;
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
    const w = run.current!;
    const input = h('input.duel', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: w.art ? 'der / die / das + 名词' : '写出德语' }) as HTMLInputElement;
    const go = () => {
      if (!input.value.trim()) return;
      this.ctrl.placeAnswer(run, input.value);
      pl.hold = run.last?.res !== 'ok' && !run.last?.other && !run.over;
      this.render();
    };
    const skip = () => {
      this.ctrl.placeAnswer(run, '', true);
      pl.hold = false;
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
      ...this.typedClue(w),
      h('div.place-typing', input, h('button.btn.primary', { onclick: go }, '写 ↵'), h('button.btn', { onclick: skip }, '不会')),
      h('div.place-typing', umlautButtons(input)),
      h('div.place-typing', h('button.btn.ghost.small', { onclick: () => { this.ctrl.placeStop(run); this.render(); } }, '后面都不会了，结束')),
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

  private campBody(): HTMLElement {
    const run = this.camp!;
    const wrap = h('div');
    const total = run.ids.length;
    wrap.append(h('p.small.muted', `第 ${Math.min(run.at + 1, total)} / ${total} 题 · 对 ${run.right}${run.shaky ? ` · 差一点 ${run.shaky}` : ''} · 错 ${run.wrong}${run.xp ? ` · +${run.xp} 经验` : ''}。不扣血、不限时，随时离开，答过的都算数。`));
    const l = run.last;
    // 大小写和 ae / oe / ue / ss 不扣分，但提醒 (手机复习页教学评估 5): a right answer goes straight on, the reminder stays above.
    const tips = l && l.ok && !l.slip ? l.notes.filter((n) => n !== l.full && !n.startsWith('正确答案')) : [];
    if (l && tips.length && !this.campHold && run.q) wrap.append(h('div.small.camp-tip', '上一题 ✓ ', nounEl(l.review.word), ` · 提醒：${tips.join('；')}`));
    if (l && (this.campHold || !run.q)) {
      const w = l.review.word;
      const fb = h(`div.feedback.${l.slip ? 'shaky' : l.ok ? 'ok' : 'no'}`);
      // 三档判分 (手机复习页教学评估 1): 差一点 = the right word with its form off, counted as 勉强通过.
      if (l.slip)
        fb.append(
          h('b', `差一点 · 词对了，${l.slip.what}。${l.review.placed ? '抽查算确认会了，永久斩杀' : `复习得勤一点，不算复发${l.review.next ? `，下次 ${gapZh(l.review.next)}` : ''}`}`),
          h('span.note', `你写的：${l.input}`),
          h('span.note', h('b', `正确答案：${l.answer}`)),
        );
      else if (l.ok) fb.append(h('b', l.review.placed ? '✓ 抽查 · ' : '✓ 复习 · ', nounEl(w), l.review.placed ? '：入学测试推定你会，这下确认了，永久斩杀' : `，${l.review.next ? `下次 ${gapZh(l.review.next)}` : '以后不用再复习了'}`));
      else
        fb.append(
          h('b', '没答上：', nounEl(w), l.review.placed ? '。它会作为复习怪（半名）回到野外，多练几遍就好，等级和经验不受影响。' : ' 复发了，会作为复习怪（半名）回到野外。'),
          h('span.note', `你写的：${l.input || '（空）'}`),
          h('span.note', h('b', `正确答案：${l.answer}`)),
        );
      if (l.full) fb.append(h('span.note', l.full));
      if (l.slip) {
        for (const line of l.slip.lines) fb.append(h('span.note', line));
        const def = l.slip.book ? BOOK_DEFS.find((d) => d.id === l.slip!.book) : undefined;
        if (def) {
          const box = h('div');
          let open = false;
          // Enter still goes on after opening it: the focus goes back to 「下一题」.
          const toggle = () => ((open = !open), clear(box).append(open ? entryBrief(def.id) ?? '' : ''), (wrap.querySelector('button.duel-next') as HTMLButtonElement | null)?.focus());
          fb.append(h('div.row', h('button.btn.small.ghost', { onclick: toggle }, `📖 语法书：${def.tab}`)), box);
        }
      } else if (tips.length) fb.append(...tips.map((t) => h('span.note', `提醒：${t}`)));
      if (l.review.confirmed) fb.append(h('span.note', `这一段抽查得够多、几乎全对：同段另外 ${l.review.confirmed} 个推定会的词一起确认了。`));
      wrap.append(fb);
    }
    if (!run.q) {
      const left = this.ctrl.campLeft();
      const more = this.ctrl.campBadge();
      wrap.append(
        h('h3', `这一组做完了：对 ${run.right}${run.shaky ? `，差一点 ${run.shaky}` : ''}，错 ${run.wrong}${run.xp ? `，+${run.xp} 经验` : ''}。`),
        h('p', left.due || left.placed ? `还剩：到期复习 ${left.due} 个${left.placed ? `，推定会待抽查 ${left.placed} 个（同一段抽查够 8 个、最多错 1 个，整段一起确认）` : ''}。` : '都问完了。'),
        h('div.row', ...(more ? [h('button.btn.primary.duel-next', { onclick: () => { this.close(); this.ctrl.openCamp(); } }, '再来一组 ↵')] : []), h('button.btn', { onclick: () => this.close() }, '离开')),
      );
      return wrap;
    }
    if (this.campHold) {
      const next = h('button.btn.primary.duel-next', { onclick: () => { this.campHold = false; this.render(); } }, '下一题 ↵') as HTMLButtonElement;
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
    const q = run.q;
    const input = h('input.duel', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: q.withArticle ? 'der / die / das + 名词' : '打出空里的词' }) as HTMLInputElement;
    const go = () => {
      if (!input.value.trim()) return;
      this.ctrl.campAnswer(run, input.value);
      this.campHold = !run.last?.ok || !!run.last?.slip;
      this.render();
    };
    const skip = () => {
      this.ctrl.campAnswer(run, '');
      this.campHold = true;
      this.render();
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        go();
      }
    });
    let zhOpen = false;
    const zhRow = h('div');
    const drawZh = () => clear(zhRow).append(q.zhHidden ? (zhOpen ? h('div.small.muted', `中文：${q.zhHidden}`) : h('button.btn.ghost.tiny', { onclick: () => { zhOpen = true; drawZh(); } }, '看中文')) : '');
    drawZh();
    wrap.append(
      h('div.prompt', h('span', q.prompt)),
      h('div.focus', { style: q.type === 'cloze' ? 'font-size:22px;line-height:1.4;' : '' }, q.focus),
      q.formHint ? h('div.def-hint', { style: 'margin:2px 0 4px' }, `提示：${q.formHint}`) : '',
      q.defHint ? h('div.def-hint', { style: 'font-family:var(--mono);font-size:18px;letter-spacing:1px;margin:2px 0 4px' }, q.defHint) : '',
      zhRow,
      h('div.typing', input, umlautButtons(input), h('button.btn.primary', { onclick: go }, '写 ↵'), h('button.btn', { onclick: skip }, '不会')),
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
    const scopeZh = run.scope === 'all' ? '全部' : run.scope === 'placed' ? '推定会的词' : `第 ${run.scope} 区`;
    const wrap = h('div');
    // 1.0.103 (Lucas 2026-12-16): where you are in the round, and a bar. 1.0.105 (Lucas 2026-12-22): by batch —
    // never asked → wrong or skipped → 待验证; k / N count inside the batch and start again at a new one.
    const b = screenBatches(s, run.scope);
    const done = Math.min(run.batchDone, run.total);
    const batchZh = run.batch ? BATCH_ZH[run.batch] : '';
    wrap.append(
      h('p.small.muted.scr-stat', `${scopeZh} · ${batchZh} 第 ${Math.min(done + 1, Math.max(1, run.total))} / ${run.total} 个 · 没考过 ${b.fresh.length} · 写错 ${b.redo.length} · 待验证 ${b.verify.length}${b.today ? `（明天再来 ${b.today}）` : ''} · 已斩杀 ${b.cut} · 这次斩杀 ${run.cut.length}`),
      h('div.scr-bar', { title: `${batchZh}已问 ${done} / ${run.total}` }, h('div', { style: `width:${run.total ? Math.round((done / run.total) * 100) : 0}%` })),
    );
    if (this.screenHelp)
      wrap.append(
        h('div.lb-help',
          h('p', '只给中文（释义语言让它显示德语释义的词，给释义和首字母），名词连冠词写，必须完全写对。写对直接斩杀，经验存在它住的场景，走到那里就领。'),
          h('p', '出题顺序：先问 6 个最常用的语气词（ja、doch、mal、aber、auch、denn），再从易到难：A1 → A2 → B1 → 更难的；同一档里按野外遇到的先后，先实词（名词、动词、形容词）后虚词。'),
          h('p', '分三批：先把没考过的词过完，再问写错和跳过的，最后问待验证的。待验证的要隔一天：在这里写对就斩杀，和野外验证一样；写错或跳过就退回正常学习。'),
          h('p', '写成意思相近的另一个词（比如「寻找」写成 finden）不算错：会告诉你写的是什么意思，给题目词的几句例句，再写一次。'),
          h('p', '只差一个字母（冠词对、错在词中间，比如 die dochter）也不算不会：标出错的字母，记「待验证」，明天在野外再写对一次就斩杀。'),
          h('p.small.muted', '不扣血、不限时，随时离开，下次从上次停下的地方接着问。'),
        ),
      );
    // 近义容错 (1.0.103): the word stays; the feedback is about this answer, not the last word.
    const l = run.near ? undefined : run.last;
    if (run.near) {
      const x = run.near.wrote;
      wrap.append(
        h(
          'div.feedback.no',
          h('b', '你写的 ', nounEl(x), ` 是「${x.zh}」：意思接近，但这里要的是另一个词。再想想`),
          ...(run.near.hints.length ? [h('span.note', '它的例句（空里是题目要的那个词）：')] : []),
          ...run.near.hints.map((x) => h('span.note', `${x.line}　${x.zh}`)),
        ),
      );
    }
    if (l) {
      const fb = h(`div.feedback.${l.ok ? 'ok' : 'no'}`);
      if (!l.skipped || l.failed) {
        const sw = l.wrote ?? l.word;
        fb.append(h('button.btn.ghost.tiny', { title: '再听一遍', style: 'float:right', onclick: () => this.ctrl.speak(fullForm(sw)) }, '🔊'));
      }
      if (l.ok) {
        const w = l.wrote ?? l.word;
        if (l.typo) {
          // 1.0.104: one letter off → 待验证, with the letter marked.
          const m = typoMark(l.input, fullForm(w));
          fb.append(
            h('b', `差一个字母 · 算你基本会`),
            h('span.note', `你写的：${l.input}`),
            h('span.note', h('b', '正确写法：', m.pre, m.bad ? h('u.typo-bad', m.bad) : '', m.post), m.extra ? `（多了一个 ${m.extra}）` : ''),
            h('span.note', '先记「待验证」：明天在野外再写对一次就斩杀，不用从头学'),
          );
        } else if (l.verified) fb.append(h('b', '✓ 验证通过 · 斩杀 ', nounEl(w)), h('span.note', l.scene ? `隔天还写得出来，和野外验证一样算斩杀。经验存在「${l.scene.zh}」，到那里领` : '隔天还写得出来，和野外验证一样算斩杀'));
        else if (l.pend) fb.append(h('b', '✓ 写对了 · ', nounEl(w)), h('span.note', '之前在这里看过它的答案，所以先记「待验证」：明天在野外再写对一次就斩杀'));
        else fb.append(h('b', '✓ 斩杀 · ', nounEl(w)), h('span.note', l.scene ? `经验存在「${l.scene.zh}」，到那里领` : l.placed ? '入学测试推定你会，这下确认了（等级已经按它给过，不另存经验）' : '它已经斩杀过了'));
        // 1.0.103 (Lucas 2026-12-16): a same-Chinese word retires the one you wrote; the one asked stays to learn.
        if (l.wrote && l.wrote.id !== l.word.id) fb.append(h('span.note', '同一个中文还有别的词：这次斩杀的是你写的 ', nounEl(w), '，题目想问的那个没斩杀，之后在野外还会遇到'));
        if (!l.typo) for (const n of l.verdict?.notes ?? []) fb.append(h('span.note', n));
      } else if (l.skipped) fb.append(h('b', l.failed ? '没通过验证，退回正常学习，在野外再练。' : '这个留到野外学。'), l.failed ? h('span.note', h('b', '正确写法：', nounEl(l.word, fullFormLong(l.word)))) : '');
      else
        fb.append(
          h('b', l.failed ? '没通过验证，退回正常学习，在野外再练。' : '这个留到野外学。'),
          h('span.note', `你写的：${l.input || '（空）'}`),
          h('span.note', h('b', '正确写法：', nounEl(l.word, fullFormLong(l.word)))),
        );
      wrap.append(fb);
    }
    const summary = () => {
      const lines: Array<HTMLElement | string> = [];
      if (run.scope === 'placed') lines.push(h('p', `推定会的词还剩 ${screenPool(s, 'placed').length} 个没确认。`));
      const regions = run.scope === 'all' ? Array.from({ length: Math.max(3, s.region ?? 1) }, (_, i) => i + 1) : [run.scope === 'placed' ? (s.region ?? 1) : Number(run.scope)];
      for (const r of regions) {
        const x = regionLeft(s, r);
        lines.push(h('p', `第 ${r} 区：归名 ${x.learned} 个，还剩 ${x.left} 个要学（共 ${x.total} 个）。`));
        // A region more than half retired → the placement test can move you up.
        if (x.left * 2 < x.total && this.ctrl.canPlaceNow())
          lines.push(h('div.row', h('button.btn.primary', { onclick: () => { this.close(); this.ctrl.openPlacement(true); } }, `第 ${r} 区的词你大多会了，可以试试分级考核 →`)));
      }
      return lines;
    };
    if (run.over) {
      wrap.append(h('h3', `这次斩杀 ${run.cut.length} 个词。${run.current ? '' : `${scopeZh}这一轮问完了。`}`), b.today ? h('p', `还有 ${b.today} 个是今天刚记的待验证，明天再来考官这里或在野外写对就斩杀。`) : '', ...summary(), h('div.row', h('button.btn', { onclick: () => this.close() }, '离开')));
      return wrap;
    }
    if (this.screenHold && l && (!l.ok || l.typo)) {
      const next = h('button.btn.primary.duel-next', { onclick: () => { this.screenHold = false; this.render(); } }, '下一个 ↵') as HTMLButtonElement;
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
    const w = run.current!;
    const input = h('input.duel.scr-input', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: w.art ? 'der / die / das + 名词' : '写出德语' }) as HTMLInputElement;
    const go = () => {
      if (!input.value.trim()) return;
      this.ctrl.screenAnswer(run, input.value);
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
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        go();
      }
    });
    wrap.append(
      h('div.scr-clue', ...this.typedClue(w)),
      h('div.scr-main', input),
      h('div.scr-actions', umlautButtons(input), h('span.scr-gap'), h('button.btn.primary', { onclick: go }, '写 ↵'), h('button.btn', { onclick: skip }, '不会，下一个')),
      run.cut.length || run.skipped || run.wrong ? h('details', h('summary.small.muted', '结算'), ...summary()) : '',
    );
    return wrap;
  }

  // ---- Chest (言灵锁) -------------------------------------------------------------

  private chest: { kind: ChestKind; ilvl: number; word: Word; result?: ReturnType<Controller['openLockedChest']>; syn?: string } | null = null;

  showChest(c: { kind: ChestKind; ilvl: number; word: Word }): void {
    this.chest = { ...c };
    this.show('chest');
  }

  private chestBody(): HTMLElement {
    const c = this.chest!;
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
        c.result = this.ctrl.openLockedChest(c.kind, c.ilvl, c.word, input.value);
        this.render();
        if (this.ctrl.state.settings.chestAnim !== false) playChest({ kind: c.kind, title: `${CHEST_ZH[c.kind]} · ${c.result.ok ? '锁开了，品质各掷两次' : '锁没认出来，箱子照样打开'}`, result: c.result }, () => {}, this.ctrl.chestSfx);
      };
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          go();
        }
      });
      wrap.append(
        h('p', '箱子上有一道言灵锁，锁上浮着一个你最该复习的词。写对它，每件东西的品质都会再掷一次、取更好的那个；写错了箱子照样打开。'),
        ...this.writeClue(c.word),
        c.syn ? h('div.note', { style: 'color:var(--gold, #ffcf4a)' }, c.syn) : '',
        h('div.typing', input, umlautButtons(input), h('button.btn.primary', { onclick: go }, '开锁 ↵')),
      );
      return wrap;
    }
    const r = c.result;
    wrap.append(h(`div.feedback.${r.ok ? 'ok' : 'no'}`, r.ok ? '锁开了：' : '锁没认出来，正确是 ', nounEl(c.word), r.ok ? '。品质各掷了两次。' : '。箱子还是开了。'));
    const bag = h('div.bag');
    for (const it of r.items) bag.append(h(`div.item.${it.quality}`, h('div', this.itemBody(it))));
    if (r.bagFull) bag.append(h('p.small.muted', `背包满了，${r.bagFull} 件没装下。`));
    wrap.append(bag);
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
      h('p.small.muted', `直接点「买」「卖」就行。点「用德语说」用德语跟 Mira 讲，说对了买打九折、卖多给一成。你这一级（${pat.cefr}）买东西说「${pat.show}」，卖东西说「${SELL_PATTERN.show}」。`),
      shopFactor(s) < 1 ? h('p.small', `本区买东西再打 ${Math.round(shopFactor(s) * 100) / 10} 折（地图上帮你的人，已算进价格）。`) : '',
    );
    // Wishlist.
    const wishSlot = h('select', { onchange: (e: Event) => { shop.wish.slot = ((e.target as HTMLSelectElement).value || undefined) as Slot | undefined; this.ctrl.persist(); } }) as HTMLSelectElement;
    wishSlot.append(h('option', { value: '' }, '任意部位'));
    for (const sl of ['pen', 'coat', 'amulet', 'dict', 'glasses', 'phones'] as Slot[]) wishSlot.append(h('option', { value: sl, selected: shop.wish.slot === sl }, SLOT_ZH[sl]));
    const wishAffix = h('select', { onchange: (e: Event) => { shop.wish.affix = ((e.target as HTMLSelectElement).value || undefined) as AffixKey | undefined; this.ctrl.persist(); } }) as HTMLSelectElement;
    wishAffix.append(h('option', { value: '' }, '任意词条'));
    for (const k of Object.keys(AFFIX_ZH) as AffixKey[]) wishAffix.append(h('option', { value: k, selected: shop.wish.affix === k }, AFFIX_ZH[k](0).replace(/[+\-]?0(\.0)?%?/, '').trim() || k));
    wrap.append(h('div.hud-row.small', h('span.muted', '心愿单（刷新时出现的概率约 ×3）：'), wishSlot, wishAffix));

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
          this.shopMsg = { text: `Mira：「${r.said ? 'Gern, für Sie zehn Prozent billiger!' : 'Bitte schön!'}」花了 ${r.paid} 金币，现在有 ${itemCount(s, k)} 个${c.zh}。`, tone: 'ok' };
        } else if (r.reason === 'sentence') this.shopMsg = { text: `Mira 没听懂。可以说：${r.verdict?.correct ?? ''} ${r.verdict?.notes.join(' ') ?? ''}`, tone: 'no' };
        else if (r.reason === 'full') this.shopMsg = { text: `${c.zh}已经带满了（上限 ${itemCap(s, k)}）。`, tone: 'no' };
        else this.shopMsg = { text: `钱不够：要 ${r.paid} 金币。`, tone: 'no' };
        this.render();
      };
      const key = `c:${k}`;
      cons.append(
        h(
          'div.item.buy',
          h('div', h('b', `${c.zh}（${c.de}）`), h('div.small', c.use), h('div.small', `价格 ${full} 金币 · 现有 ${itemCount(s, k)} / ${itemCap(s, k)}`)),
          h('div.acts', h('button.btn', { onclick: () => buyIt() }, `买 ${full}`), h('button.btn.ghost', { onclick: () => this.toggleSay(key) }, `用德语说 ${saidPrice(full)}`)),
          this.saying === key ? this.sayBox(`${endZh(pat.show)}东西：${c.de}`, '买 ↵', (t) => buyIt(t)) : null,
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
          this.shopMsg = { text: `Mira：「${r.said ? 'Gern, für Sie zehn Prozent billiger!' : 'Bitte schön!'}」花了 ${r.paid} 金币，${it.name} 放进了背包。`, tone: 'ok' };
        } else if (r.reason === 'sentence') this.shopMsg = { text: `Mira 没听懂。正确说法：${r.verdict?.correct ?? ''} ${r.verdict?.notes.join(' ') ?? ''}`, tone: 'no' };
        else if (r.reason === 'gold') this.shopMsg = { text: `钱不够：要 ${r.paid} 金币。`, tone: 'no' };
        else this.shopMsg = { text: '背包满了，先卖掉一些。', tone: 'no' };
        this.render();
      };
      const key = `b:${i}`;
      shelf.append(
        h(
          `div.item.shopc.${it.quality}`,
          h('div', this.itemBody(it), h('div.small', `价格 ${p} 金币`)),
          h('div.acts', h('button.btn', { disabled: s.gold < p, onclick: () => buyIt(null) }, `买 ${p}`), h('button.btn.ghost', { onclick: () => this.toggleSay(key) }, `用德语说 ${saidPrice(p)}`)),
        ),
      );
      if (this.saying === key) shelf.append(this.sayBox(`用德语说「我要这个${n.zh}」：${endZh(pat.show)}东西：${n.nom}。说对了只要 ${saidPrice(p)} 金币。`, '买 ↵', (t) => buyIt(t), true));
    });
    if (!shop.items.length) shelf.append(h('p.muted.small', '货架空了。刷新一下吧。'));
    wrap.append(h('h3', '货架'), shelf);

    // 盲盒摊 (0.6, 26 级): read the German label to know what is inside.
    if (s.level >= BLIND_FROM) {
      const boxes = blindBoxes(s, this.ctrl.rng);
      wrap.append(
        h('h3', '盲盒摊（读懂盒子上的德语，就知道里面是什么）'),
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
    wrap.append(h('h3', `卖掉或分解背包里的东西（卖价是买价的五分之一，用德语说多给一成；分解得 3 片本区碎片，本区余额 ${s.shardBal?.[String(s.region ?? 1)] ?? 0} 片，在篝火换档）`));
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
      wrap.append(h('h3', '俚语卷轴（流浪商人）'), h('p.small.muted', '买下就学会这句俚语，可以选给「俚语」技能。只对写明的场合管用。'), list);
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
      wrap.append(h('p.muted.small', `${TALENT_FROM_LEVEL} 级起每 2 级得 1 点天赋（31–120 级每 3 级 1 点，121 级起每 2 级 1 点）。`));
      return wrap;
    }
    // 外圈：语法星位 (141+).
    wrap.append(h('h3', `语法星位（${litStars(s).length} / ${STARS.length} 已点亮）`));
    if (s.level < STARS_FROM) wrap.append(h('p.muted.small', `${STARS_FROM} 级起：每个星位是一条语法。先过这条语法的试炼（${STAR_TRIAL.n} 题对 ${STAR_TRIAL.pass}，不挨打、随时重考），再花 1 点点亮：这条语法的题伤害 +10%，答错连击只减半；每点亮 5 个生命 +3%。`));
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
      wrap.append(h('p.muted.small', '满级后每攒满一级的经验得 1 点；裂隙深层第一次到达每 10 层也给 1 点。'));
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
    wrap.append(h('p.small.muted', s.flags.freeRespec ? '洗点：在导师 Greta 那里，这一次免费（入学测试跳级时天赋是按推荐自动点的）。' : '洗点：在导师 Greta 那里花一小时的金币。'));
    return wrap;
  }

  /** 语法星位试炼: 8 questions one after another in the answer box; 6 right passes. */
  private runStarTrial(id: string, zh: string): void {
    const s = this.ctrl.state;
    const tasks = starTrial(s, id, Math.random);
    if (!tasks) {
      this.ask(`试炼 · ${zh}`, `你见过的这类句子还不够 ${STAR_TRIAL.n} 句。多打一些用到「${zh}」的怪再来。（随便写点什么关掉）`, () => this.show('talents'));
      return;
    }
    const answers: string[] = [];
    const next = (i: number) => {
      if (i >= tasks.length) {
        const r = finishStarTrial(s, id, tasks, answers);
        this.ctrl.persist();
        this.ask(`试炼 · ${zh}`, `${r.right} / ${tasks.length} 题对。${r.passed ? '过了：回天赋页花 1 点点亮它。' : `差一点，要对 ${STAR_TRIAL.pass} 题。随时可以重考。`}（随便写点什么关掉）`, () => this.show('talents'));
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

  private itemBody(it: Item): HTMLElement {
    return h(
      'div',
      { style: 'flex:1' },
      h(`div.item-name.${it.quality}`, icon(SLOT_TILE[it.slot], 1, false, `slot-icon q-${it.quality}`), `${it.name}`, h('span.small.muted', `  ${QUALITY_ZH[it.quality]} · ${SLOT_ZH[it.slot]} · 物品等级 ${it.ilvl}`)),
      h('div.small', mainStatText(it)),
      it.tier ? h('div.small', { style: 'color:var(--gold, #ffcf4a)' }, `第 ${it.tier} 档（${it.region ?? '?'} 区）${it.slot === 'pen' ? `：伤害 +${Math.round(it.tier * CONFIG.gear.dmg * 100)}%` : it.slot === 'coat' ? `：生命 +${Math.round(it.tier * CONFIG.gear.hp * 100)}%` : it.slot === 'amulet' ? `：穿透 +${Math.round(it.tier * CONFIG.gear.pen * 100)}%` : ''}（在下一区减半，再往后不算）`) : '',
      ...(it.unidentified ? [h('div.aff', { style: 'color:var(--muted)' }, `未鉴定：${it.affixes.length} 条词缀还没生效（找 Mira 鉴定）`)] : it.affixes.map((a) => h('div.aff', AFFIX_ZH[a.key](a.value)))),
      it.socket === undefined ? '' : h('div.aff', { style: 'color:var(--gold, #ffcf4a)' }, it.socket === '' ? '语气词孔：空的（找导师 Greta 刻 auch、denn，45 级起 mal、doch）' : it.socket === 'auch' ? '语气词 auch：齐鸣打到的其他怪伤害 +20%' : it.socket === 'denn' ? '语气词 denn：难题答对伤害 +20%' : it.socket === 'mal' ? '语气词 mal：终结技整句在请求句里用上 mal，伤害 +20%' : '语气词 doch：终结技整句里用上 doch，伤害 +20%'),
      it.gem ? h('div.aff', { style: 'color:#7fd6ff' }, `${QUALITY_ZH[it.gem.q]}${gemText(it.gem)}`) : '',
      it.legendary ? h('div.aff', { style: 'color:var(--q-orange)' }, `传说：${LEGENDARY[it.legendary].zh}——${LEGENDARY[it.legendary].fx}`) : '',
    );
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
        toast(`读了 ${r.rows} 个词：${r.matched.length} 个游戏里有，标成优先；${r.missing.length} 个游戏里还没有，放进待收录${r.skipped ? `；表里有排名，只取了排名最前的 ${r.rows} 个` : ''}`);
        this.render();
      } catch {
        toast('读不了这个文件。请导出成 CSV（或 Language Reactor 的 xlsx）再试');
      }
    };
    const n = imp?.ids.length ?? 0;
    const learned = (imp?.ids ?? []).filter((id) => s.words[id]).length;
    box.append(
      h('h3', '导入要学的词'),
      h('p.small.muted', '从 Language Reactor、Anki、Excel 导出 CSV（或 Language Reactor 的 xlsx），游戏里有的词会标成「优先」，在它所在的场景里先出来；还没到那个区的，到了才出现。只改先学哪些词，不加经验和掉落。文件只在你的浏览器里读，不会上传。'),
      h(
        'div.row',
        h('button.btn', { onclick: () => file.click() }, n ? '再导入一个文件' : '选择文件导入'),
        file,
        n || imp?.pending.length
          ? h('button.btn.ghost', { onclick: () => { if (window.confirm('清除导入的优先词和待收录清单？（学习进度不受影响）')) { s.wordImport = undefined; this.ctrl.persist(); this.render(); } } }, '清除导入')
          : null,
      ),
    );
    if (imp && (n || imp.pending.length)) {
      box.append(h('p.small', `优先 ${n} 个（已经见过 ${learned} 个）· 待收录 ${imp.pending.length} 个`));
      if (imp.pending.length) {
        const det = h('details.small');
        det.append(h('summary', '待收录：游戏里还没有的词'), h('p.small.muted', '这些词以后补进词库后会自动标成优先。'), h('p.small', imp.pending.join('、')));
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
      h(`button.wb-tile${this.codexState === st ? '.on' : ''}${cls}`, { onclick: () => { this.codexState = this.codexState === st && st !== 'all' ? 'all' : st; this.render(); } }, pxIcon(({ all: 'monster', done: 'check', learning: 'word', shaky: 'alert', due: 'due' } as Record<string, PxIcon>)[st] ?? 'word', 24), h('b', String(n)), h('span', label));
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
      h('p.small.muted', [pendN ? `有 ${pendN} 个词明天要再写一次确认。` : '', claims.length ? `待领经验：${claims.map((x) => x.zh).join('、')}（走到那里就领）。` : '', '该复习的词去篝火守火人那里复习。点卡片听发音、看例句。「认得」= 选择题答对过，「会写」= 默写、变位或整句写对过。'].join('')),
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
    const plain: Record<string, string> = { 待验证: '明天再写一次确认', 复发中: '忘了，要重新打', '推定会（入学测试，等抽查）': '入学测试判会，等抽查' };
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
        w.pl && w.pl !== '-' ? h('div.small.muted.codex-pl', `复数 die ${w.pl}`) : '',
        h('div.codex-prog', ...[1, 2, 3].map((i) => h(`i${i <= st ? '.on' : ''}`))),
        h('div.codex-st', status, isDue ? h('b', ' · 该复习了') : weak ? h('b', ' · 常错') : ''),
        h('div.codex-stat', h(`span${p.read ? '.on' : ''}`, `认得 ${p.read ? '✓' : '—'}`), h(`span${p.write ? '.on' : ''}`, `会写 ${p.write ? '✓' : '—'}`), h('span', `对 ${p.correct} / 错 ${p.wrong}`)),
      );
      if (open) {
        const c = cutStatus(p, t);
        if (c && c !== '学习中') card.append(h('div.small.muted', { style: 'margin-top:6px' }, plain[c] ?? c));
        if (reflNote(w)) card.append(h('div.small.muted', reflNote(w)));
        if (p.mix?.length) card.append(h('div.small.muted', `易混：${p.mix.map((x) => WORD_BY_ID[x]?.de ?? x).join('、')}`));
        const ex = (EXAMPLES[w.id] ?? []).map(parse).find((x) => !!x);
        if (ex) {
          const de = `${ex.before}${ex.blank}${ex.after}`.replace(/\s+/g, ' ').trim();
          card.append(
            h('div.codex-ex', h('span', de), h('button.btn.ghost.tiny', { onclick: (e: Event) => { e.stopPropagation(); this.ctrl.speak(de); } }, '🔊')),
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
    if (this.codexScope === 'region' && unseen) wrap.append(h('p.small.muted', { style: 'margin-top:10px' }, `本区还有 ${unseen} 个词没遇见，在这一区的格子里打怪就会遇到。`));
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
        h('p.small.muted', `大部分卡从野外金色的「残句」怪身上掉；怪的词正好在这句里时，接句怪也会喊它。「短句」技能每场从你收到的卡里轮换抽一张（10 级前自动带上，之后要在技能格里带上）：战斗里打出整句生效，每场一次；${s.level < CHARM.bonusFrom ? '33 级前喊一次占一回合' : '不占回合'}。`),
        got.length ? tb : h('p.small.muted', '还没有收到短句卡。'),
        rest ? h('details', h('summary.small', `还没收到的 ${rest} 张（看看能从哪儿收）`), locked) : '',
      );
      if (s.level >= CHARM.slangFrom) {
        const st = h('table.log');
        st.append(h('tr', h('th', '俚语'), h('th', '中文'), h('th', '场合'), h('th', '效果'), h('th', '')));
        for (const x of SLANG) {
          const have = !!s.slang?.[x.id];
          st.append(h('tr', h('td', have ? x.de : '……'), h('td', have ? x.zh : '？'), h('td', x.when ?? ''), h('td.small', have ? x.fx : x.source), h('td', have ? equipBtn(x.id) : '')));
        }
        wrap.append(h('h3', `俚语（${SLANG.filter((x) => s.slang?.[x.id]).length} / ${SLANG.length}）`), h('p.small.muted', '在这里选一条给「俚语」技能（要在技能格里带上）。只对写明的场合管用；用错场合会反噬：不生效，本场下一次答错伤害 +50%。'), st);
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
      wrap.append(h('h3', '选一个外观'), h('p.small.muted', '你在地图上的样子。之后在篝火旁可以免费改。'), pick.el, h('button.btn.primary', { onclick: () => { this.ctrl.setLook(pick.value()); this.render(); } }, '就这样'));
      return wrap;
    }
    if (!cloud.profile && !cloud.profileKnown) {
      const again = h('button.btn', { onclick: async () => { again.disabled = true; again.textContent = '正在读…'; await loadProfile(); this.render(); } }, '再试一次') as HTMLButtonElement;
      wrap.append(h('h3', '排行榜'), h('p.small.muted', '现在读不到你的昵称和排行榜，可能是网络或服务器的问题。游戏照常玩，连上后会自动再读。'), again);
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
      daily: '今日 · 答对：今天（柏林时间）答对的题数，零点清零。只比学习量。',
      dmin: '今日 · 时长：今天（柏林时间）实际玩的分钟数，页面开着、2 分钟内有操作才算，由服务器每 5 分钟计一次。只是鼓励，不给经验。',
      total: '总榜 · 归名：确认会的词数（归名，或在考核、鉴词里写对直接毕业的词）。入学测试推定会、还没抽查过的词不算。',
      tmin: '总榜 · 时长：从开始玩到现在实际玩的总时长（同样只算有操作的分钟）。只是鼓励，不给经验。',
      gram: `总榜 · 语法：通过的语法星位试炼和阶段突破数；答过 ${BOARD.gramMin} 道语法题才上榜，小字是语法题正确率。`,
      cefr: `水平榜：按每一档（A1 1–30 级、A2 31–80 级、B1 81–120 级、B2 121–200 级的词）你证明过会的词算，一档确认会 ${share}% 就算达到。推定会的词不算。小字是下一档已确认的比例。`,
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
        h('p.small.muted', (k === 'dmin' || k === 'tmin' ? '服务器每 5 分钟更新一次。' : '数据在你同步存档时更新，最多晚半分钟。') + ' 昵称后的绿点是在线的人；🔥 是连续玩了几天（3 天起显示）。'),
        h('p.small.muted', `你的各档已确认：${cs.bands.map((b) => `${b.name} ${b.ok}/${b.all}`).join(' · ')}。只算你在游戏里证明过会的词。`),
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
          h('div.lb-name', h('b', r.nickname), opts.online ? h('i.lb-on', { title: '在线' }) : '', opts.me ? h('span.lb-tag', '你') : '', (r.streak ?? 0) >= 3 ? h('span.lb-fire', { title: `连续 ${r.streak} 天` }, `🔥${r.streak}`) : ''),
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
    const SL_ICON: Record<string, PxIcon> = { 总游玩时长: 'today', 会的词: 'check', 学过的新词: 'word', 累计归名: 'sparkle', 连续学习: 'fire', 正确率: 'star' };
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
        h('p.small.muted', `答得最差的几条语法（至少做过 ${BOOK_CFG.weakMinN} 道、正确率不到 ${Math.round(BOOK_CFG.weakAcc * 100)}%）。战斗里会多出这几种，答对就慢慢少出。`),
        ...weak.map((g) => {
          const e = entryById(g.id);
          return h(
            'div.row',
            { style: 'gap:8px;align-items:center;margin:2px 0' },
            h('b', e?.tab ?? g.id),
            h('span.small.muted', `对 ${g.right} / ${g.asked}（${Math.round((100 * g.right) / g.asked)}%）`),
            h('button.btn.ghost.small', { onclick: () => this.showRules('book', g.id) }, '📜 看规律'),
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
        h('p.small.muted', '存档会同步到云端，换电脑登录就能接着玩；断网时先存在这个浏览器里，联网后自动同步。导出的文件可以留作备份，需要时再导入。'),
        h(
          'div.row',
          h('button.btn.primary', { onclick: () => this.ctrl.exportSave() }, '导出存档'),
          h('button.btn', { onclick: () => file.click() }, '导入存档'),
          file,
        ),
        h('p.small.muted', { style: 'margin:8px 0 0' }, '想从头开始：刷新页面，在标题页点「开始一个新角色」。'),
      ),
    );
    return wrap;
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
    return [h('div', { style: 'overflow-wrap:anywhere;line-height:1.35' }, def), h('button.btn.ghost.tiny', { onclick: open, title: '看中文不花任何代价' }, '看中文')];
  }

  /** A word given by its meaning as a tag (篝火日记): 「中文」, or the definition + first letter, tap for the Chinese. */
  private wordTag(w: Word, extra = ''): HTMLElement {
    const m = meaningLine(w, this.ctrl.state.settings);
    if (m.tier !== 'de') return h('span.tag', `「${w.zh}」${extra}`);
    const open = this.zhOpened.has(w.id);
    return h(
      'span.tag.def-tag',
      { style: 'cursor:pointer;white-space:normal;overflow-wrap:anywhere;line-height:1.35', title: '点一下看中文，不花任何代价', onclick: () => { this.zhOpened.add(w.id); this.render(); } },
      `〔${m.main}〕${extra}`,
      h('span', { style: 'font-family:var(--mono);margin-left:6px' }, letterHint(w.de)),
      open ? h('span.muted', { style: 'margin-left:8px' }, `中文：${w.zh}`) : '',
    );
  }

  /** The typed clue of 分级考核 and 主城全量筛选. 德语释义 (1.0.12): it follows the same tiers as the game's own 默写
   *  at that word's level (the test checks what the player will be asked there): a de-tier word shows its definition
   *  with first letter and letter count, the Chinese one free tap away; zhDe adds the German line under the Chinese.
   *  Opening the Chinese takes the letter hint away (review 1.0.12): Chinese plus first letter plus length was more help
   *  than the old Chinese-only clue, and a passed band marks its untested words 推定会. */
  private typedClue(w: Word): HTMLElement[] {
    const m = meaningLine(w, this.ctrl.state.settings);
    if (m.tier === 'zhDe') return [h('div.place-word', zhWithPos(w)), h('div.small.muted', { style: 'text-align:center;overflow-wrap:anywhere' }, m.sub!)];
    if (m.tier !== 'de') return [h('div.place-word', zhWithPos(w))];
    const open = this.zhOpened.has(w.id);
    return [
      h('div.place-word', { style: 'font-size:20px;line-height:1.4;white-space:normal;overflow-wrap:anywhere' }, m.main),
      open ? h('div') : h('div.def-hint', { style: 'font-family:var(--mono);font-size:18px;letter-spacing:1px;text-align:center;margin:2px 0 4px' }, defHintLine(w)),
      h('div', { style: 'text-align:center' }, open ? h('span.small.muted', `中文：${zhWithPos(w)}`) : h('button.btn.ghost.tiny', { onclick: () => { this.zhOpened.add(w.id); this.render(); }, title: '看中文不花任何代价' }, '看中文')),
    ];
  }

  /** The clue of a write prompt outside battle (教词小测, 言灵锁): the Chinese, or the definition with its letter hint. */
  private writeClue(w: Word): HTMLElement[] {
    const def = defDe(w);
    if (!def || w.digit || defTier(w, this.ctrl.state.settings) !== 'de') return [h('div.focus', { style: 'font-size:28px;margin:10px 0' }, w.zh)];
    const open = this.zhOpened.has(w.id);
    return [
      h('div.focus', { style: 'font-size:20px;line-height:1.4;margin:10px 0 4px' }, def),
      h('div', { style: 'font-family:var(--mono);font-size:18px;letter-spacing:1px;margin-bottom:6px' }, defHintLine(w)),
      open ? h('div.small.muted', `中文：${w.zh}`) : h('button.btn.ghost.tiny', { onclick: () => { this.zhOpened.add(w.id); this.render(); }, title: '看中文不花任何代价' }, '看中文'),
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
    return h('label.toggle', h('span', { style: 'white-space:nowrap' }, '释义语言'), sel, h('span.small.muted', '自动：1–80 级的词看中文，81–120 级的词在中文下面多一行德语释义，121 级起的词用德语释义（中文点一下就能看）。随时能改，不影响奖励'));
  }

  // ---- Settings -----------------------------------------------------------------

  private settings(): HTMLElement {
    const s = this.ctrl.state;
    const wrap = h('div');
    const toggle = (label: string, key: 'tts' | 'autoZh' | 'chestAnim' | 'realtime' | 'realtimeSlow' | 'quiet' | 'mainStar' | 'lessMotion', note: string) => {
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
    if (s.level >= 34) battleRows.push(toggle('安静模式', 'quiet', '不方便出声时打开：不出现「说出来」，要开口的内容等你关掉再做'));
    if (s.level >= 81) battleRows.push(toggle('即时战', 'realtime', '关掉就回到回合制（拿不到快答加成）'), toggle('即时战慢速', 'realtimeSlow', '怪的读条 ×1.5'));
    battleRows.push(toggle('减少动效', 'lessMotion', '战斗里只弹伤害数字：主角不前冲、怪不闪不晃、不震屏也不闪红'));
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
          toggle('自动显示台词的中文', 'autoZh', '关掉时怪的台词先只显示德语，点一下再看中文，当阅读练习；台词多是这个词的例句，7 级起也决定选相要哪个格（1–3 级总是显示）'),
          this.defLangRow(),
          toggle('主线 ★ 标记', 'mainStar', '名牌和路网上用小金色 ★ 标出当前主线任务还没写对的必会词，写对就消失'),
          toggle('开箱动画', 'chestAnim', '宝箱抖一下再打开，东西一件件飞出来；任意键跳过'),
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
    const note = h('span.small.muted', st.status === 'ready' ? '模型已就绪：回音怪的 ü / ö / ch / r 这几类可以读出来打' : st.status === 'loading' ? `下载中… ${Math.round(st.progress * 100)}%` : st.status === 'error' ? `出错了：${st.error}` : `回音怪可以读出来打（读错不罚）。要先下载一个约 ${MODEL_MB} MB 的发音模型，存在浏览器里，录音不上传。建议连 Wi-Fi`);
    const load = () => {
      void loadPron((p) => (note.textContent = `下载中… ${Math.round(p * 100)}%`))
        .then(() => (note.textContent = '模型已就绪：回音怪的 ü / ö / ch / r 这几类可以读出来打'))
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
  private stageEssay(): ((text: string, task: string) => ReturnType<typeof aiEssay>) | undefined {
    const s = this.ctrl.state;
    if (!s.owner || s.level < AI_TUTOR.essay) return undefined;
    return (text, task) => aiEssay(text, [], task, s.level, knownWords(s));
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
          ['移动', '点地图上的圆牌，一站一站走过去；远处的会自动走到。画面下方的按钮告诉你下一步去哪。'],
          ['互动', '怪、人物、篝火、告示牌、路牌和门都直接点。点别的格子里的，会先走过去。'],
          ['学习主线', '状态框下面那行 ★ 是当前任务：一件用德语能做的事，大约 30 分钟。必会词都写对过一次就能「收尾」：听一句、填语块、说整句；每章最后是一段章末对话。什么都不锁，会了就点「直接验收」。名牌上的小金色 ★ 是当前任务还没写对的必会词。{J} 打开。'],
          ['麻烦事和办事', '地图格子上的「?」是还没做的麻烦事和办事：麻烦事可以写、读或打来解决，办事是看告示、填表、到窗口写几句。写错不罚，换个写法再来。{J} 任务的「剧情」页能看本区还有哪些。'],
        ],
      },
      {
        title: '战斗',
        items: [
          ['选相', '名词怪要先选 {1} der · {2} die · {3} das，对这只怪一直有效，随时能换。要你连冠词一起写的题不用先选，写对冠词就算选对。选对：护甲降一档、回 1 点资源、附带元素；6 级起选错：护甲翻倍、破甲清零。复数怪一律 die。写对过冠词的词会自动选好；哪次写错了它的性别，就退回自己选。'],
          ['出招', '每回合直接出攻击题。想用别的招就按它的键换题（打字时先按 {Esc} 离开输入框，写了一半的字会留着）：{Q} 铭刻、{E} 齐鸣（只打同相的怪）、{F} 终结技（言灵满了才出现）、{R} {G} {T} {Y} 技能（冷却制）。{H} 吃药片回血（打字题里点药片按钮），不占回合；群怪时 {Tab} 换目标。新词出现「我认识它」时按 {K} 直接叫名。'],
          ['挨打', '答对，眼前这只怪的这一下就落空；答错才挨打，而且比平常疼一半。群怪里别的怪照打（齐鸣能一起打断）。所以掉多少血只看你错了几次。'],
          ['这一趟', '从上次在篝火休息起连着打赢的场数叫连斩：每场经验金币 +1%，最多 +20%，答错也会疼一点点。回篝火休息就把金币存下、连斩从头算；死了，没存的金币留在回响上，连斩也断。守火人的抽查和读信不用休息。'],
          ['答题', '{1} {2} {3} 选答案，打字题按 {Enter} 交卷；结果会自动进下一题。卡住了按 {W} 用一张低语纸条（打字时按 ?）。{Z} 看中文，{V} 再听。5 级起答对后可以按 {S} 跟读那句德语，读得像每场多给一次经验，读不好不扣东西。'],
          ...(s.level >= 81 ? [['即时战', '81 级起默认开启：怪会读条出招，读条时答对，攻击就落空、蓄力被打断；答得快有快答加成。不想赶时间，可以在设置里关掉回到回合制，或打开「即时战慢速」。'] as [string, string]] : []),
        ],
      },
      {
        title: '学习与复习',
        items: [
          ['新词', '第一次见先出一道选择题教你，同时显示整个词、中文和发音；2 级起这一场最后一下一定要写一次它。会的词点「我认识它」直接叫名，写对就永久斩杀。'],
          ['归名', '一个词就是一只怪。一般打败它 3 次（认、用、写），最后一下默写带冠词的全名，它才变回原样。第一场就写对、没答错也没用提示，打 2 次就够。'],
          ['复习', '到期的词攒到篝火守火人的「抽查和复习（N）」里，用例句挖空打字填回（每次换一句），战斗里不插题。一次写对的词 2 天、7 天、30 天各复习一次，30 天那次不给句子、看中文写，三次都对就毕业；答错过的词间隔更密。'],
          ['遗忘之物', '名牌上有「!」的怪是复习答错或太久没复习的词，会刷到你附近，经验和掉落同普通怪。'],
          ['影子', '半透明的怪是还没到期的词：给金币和经验，但不推进归名。'],
          ['规律书', '面板顶上的「规律」页（余烬营地的告示牌也能打开）：一本按语法体系排的书，上篇词法、下篇句法，每条有一句话规律、为什么、形象地记和常见坑；打开先看到「我的语法」：最近答错、弱项和新点亮的条目。每条标 ○ 还没考 / ◐ 在练 / ● 掌握，能搜索，能「练 5 道」（算进对错，不给奖励）。另有发音一栏。例词点一下能听；战斗里语法题、复数、变位答错或选错相，点「📜 看规律」直接跳到那一条。'],
          ['变音字母', '点 ä ö ü ß 按钮，或写 ae oe ue ss，大小写也不算错。'],
        ],
      },
      {
        title: '倒下了',
        items: [['回响', '学习进度永远不丢。金币和这一级的经验留在打倒你的那个词上，回去打败它就能捡回；再倒下一次，上一份回响就散了。']],
      },
    ];
    const keys: Array<[string[], string]> = [
      [['M'], '大地图'],
      [['P'], '收起 / 展开场景面板'],
      [['空格', 'Enter'], '有怪时打最近的一只，没怪时去主线或下一个没学完的格子'],
      [['1–9'], '打头上标着这个数字的怪'],
      [['Tab'], '有怪也想走：选中「去哪」，再按 Enter。接着按就是面板上的按钮'],
      [['↑↓←→', 'WASD'], '往那个方向的出口走'],
      [['F', 'R', 'Q', 'E…'], '按场景面板按钮上标的字母（篝火、NPC、信……）'],
      [['C'], '角色与装备'],
      ...(talents ? [[['T'], '技能与天赋'] as [string[], string]] : []),
      [['J'], '任务（学习主线）'],
      [['B', 'N'], '图鉴'],
      [['G'], '语法书（语法树、搜索：按 / 跳到搜索框）'],
      [['H'], '这页帮助'],
      [['Esc'], '关闭面板'],
    ];
    const battleKeys: Array<[string[], string]> = [
      [['A'], '攻击'],
      [['Q'], '铭刻'],
      [['E'], '齐鸣'],
      [['F'], '终结技'],
      [['R', 'G', 'T', 'Y'], '技能'],
      [['H'], '药片'],
      [['Tab'], '换目标'],
      [['1', '2', '3'], '选相、选答案'],
      [['Enter'], '交卷 / 继续'],
      [['Esc'], '离开输入框，再按两下撤退'],
      [['W'], '低语'],
      [['Z'], '看中文'],
      [['V'], '再听'],
      [['S'], '跟读'],
    ];
    const keyList = (title: string, rows: Array<[string[], string]>) =>
      h('div.hp-keys', h('div.hp-keys-title', title), ...rows.map(([ks, d]) => h('div.hp-key', h('span.hp-caps', ...ks.map((k) => h('kbd.key', k))), h('span', d))));
    const wrap = h('div.howto');
    const cards = h('div.hp-cards');
    for (const g of groups) {
      cards.append(h('section.hp-card', h('h3', g.title), ...g.items.map(([k, v]) => h('div.hp-item', h('b', k), rich(v)))));
    }
    wrap.append(cards, h('section.hp-card.hp-shortcuts', h('h3', '快捷键'), keyList('地图上', keys), keyList('战斗里', battleKeys)), h('p.small.muted', `1–${CONFIG.releaseCap} 级已开放。当前 ${s.level} 级，等级上限 ${levelCapFor(s.flags)}（过突破试炼再往上）。`));
    return wrap;
  }
}

/** A hint that already ends in ?/!/. gets no extra 「。」 (Könnten Sie … geben?。, 试玩 80). */
function endZh(t: string): string {
  return /[。.！!？?]$/.test(t) ? t + ' ' : t + '。';
}

/** 篝火日记 draft key: the day's given words. */
function journalKey(words: Word[]): string {
  return words.map((w) => w.id).join(',');
}

/** Hide the bag's hover card (re-render, close, or the mouse left the cell). */
function hideTip(): void {
  const t = document.getElementById('pd-tip');
  if (t) t.hidden = true;
}
