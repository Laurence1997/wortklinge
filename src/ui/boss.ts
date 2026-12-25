import { portrait } from './icons';
import { bossEntries, bossEntryOf, bossKey, type BossFight, type BossVerdict } from '../core/boss';
import { ENTRY_DEFS } from '../data/rulesBookDefs';
import type { BossQuestion } from '../data/boss';
import type { Board } from '../data/boss3';
import { maxHp } from '../core/state';
import { VOICE } from '../core/combat';
import { canListen, listenOnce, listening } from './listen';
import { BOSS as BOSS1, modelFor } from '../data/boss';
import { BOSS2 } from '../data/boss2';
import { BOSS3, boardText } from '../data/boss3';
import { LINA } from '../data/lina';
import { WEBER } from '../data/weber';
import { LATER_BOSS } from '../data/bossesLater';
import { bossFigure, bossFigureKey } from './bossFigure';
import { bossBackdrop } from './bossStage';
import { ambient, bossAttack, lettersFly, phaseTwo, titleCard, winScene } from './bossFx';
import { hpGhost } from './battleFx';
import { HeroActor, heroPlay } from './heroActor';
import { pxIcon } from './pixelIcons';
import { lineKeys, saidLine, type SaidLine } from './saidLine';
import { DEFAULT_LOOK } from '../core/look';

const MIRA_ID = { name: '商人 Mira · 鉴定', de: 'Mira', healLine: '', healZh: '' };
/** 首领战标出考哪几条 (Lucas 2026-12-10 选 12): an entry's short name. */
const tabOf = (id: string): string => ENTRY_DEFS.find((e) => e.id === id)?.tab ?? id;
/** 「这一战考：A、B、C」 (at most 4 names). */
function fightTopics(f: BossFight): string {
  const ids = bossEntries(bossKey(f));
  if (!ids.length) return '';
  return `这一战考：${ids.slice(0, 4).map(tabOf).join('、')}${ids.length > 4 ? ' 等' : ''}`;
}
const GRETA_ENG = { name: '导师 Greta · 刻字', de: 'Greta', healLine: '', healZh: '' };
const single = (f: BossFight) => (f.current.id.startsWith('engrave-') ? GRETA_ENG : MIRA_ID);
import type { Controller } from '../game/controller';
import { $, bar, h, umlautButtons } from './dom';
import { dialogOpen } from './feedback';

export class BossUI {
  fight: BossFight | null = null;
  private deadline = 0;
  private tick = 0;
  private last: BossVerdict | null = null;
  private lastAnswer = '';
  private waiting = false;
  /** 1.0.12 试玩 23/29: the question just answered, shown (with its feedback) until Enter; answerBoss has already moved on. */
  private shown: { asked: string; current: BossQuestion; board?: Board; turn: number } | null = null;
  private lastTimedOut = false;
  /** Letters gained on the name plate by the last answer (the plate only grows when HP crosses a letter). */
  private gained = 0;
  /** 首领战动画 3.0: the hero's HP and the plate's letters before the last answer (HP ghost, flying letters). */
  private hpBefore = 0;
  private lettersBefore = 0;
  /** What it says now (先听后看, 1.0.115). */
  private said: SaidLine | null = null;
  /** 第二阶段 has started in this fight (half the boss's HP gone). */
  private phase2 = false;

  constructor(private ctrl: Controller) {}

  open(f: BossFight): void {
    this.fight = f;
    this.last = null;
    this.stageEl = null;
    this.phase2 = false;
    $('boss').hidden = false;
    this.ask();
  }

  close(): void {
    window.clearInterval(this.tick);
    $('boss').hidden = true;
    this.fight = null;
  }

  private ask() {
    const f = this.fight!;
    const s = this.ctrl.state;
    this.waiting = false;
    this.deadline = Infinity;
    const meta = f.which === 7 ? LATER_BOSS[f.region!]! : f.which === 6 ? single(f) : f.which === 5 ? WEBER : f.which === 4 ? LINA : f.which === 3 ? BOSS3 : f.which === 2 ? BOSS2 : BOSS1;
    const lead = f.delayNow ? BOSS3.delayLine : f.healing ? meta.healLine : '';
    this.said = saidLine(f.asked, f.current.zh, {
      // Mira and Greta point at a line with a gap in it: that one is read, not heard.
      level: f.which === 6 ? 1 : s.level,
      settings: s.settings,
      speak: (de, onEnd) => this.ctrl.speak(de, undefined, onEnd),
      spoken: lead ? `${lead} ${f.asked}` : undefined,
      closed: this.beaten(f),
      // The clock starts once the question can be read.
      onShown: () => f.seconds && !this.waiting && (this.deadline = Date.now() + f.seconds * 1000),
    });
    this.render();
    window.clearInterval(this.tick);
    this.tick = window.setInterval(() => this.onTick(), 250);
  }

  private onTick() {
    const left = this.deadline - Date.now();
    const t = document.querySelector('#boss .timer') as HTMLElement | null;
    if (t && !this.fight!.seconds) t.hidden = true;
    else if (t) {
      const pct = Number.isFinite(left) ? Math.max(0, left / (this.fight!.seconds * 1000)) * 100 : 100;
      (t.firstElementChild as HTMLElement).style.width = `${pct}%`;
      t.classList.toggle('low', pct < 25);
      // 首领战动画 3.0 ⑤: under a quarter of the time left, the stage darkens and pulses.
      this.stageEl?.classList.toggle('bf-urgent', pct < 25 && !this.waiting && !this.ctrl.state.settings.lessMotion);
    }
    if (left <= 0 && !this.waiting) this.submit('', true);
  }

  submit(value: string, timedOut = false): void {
    if (!this.fight || this.waiting) return;
    // An empty box is ignored (a double-tapped Enter after 继续), as in normal battles; only the timer submits ''.
    if (!timedOut && !value.trim()) return;
    window.clearInterval(this.tick);
    this.waiting = true;
    this.lastAnswer = value;
    this.lastTimedOut = timedOut;
    const f = this.fight;
    this.shown = { asked: f.asked, current: f.current, board: f.board ? { ...f.board, rows: f.board.rows } : undefined, turn: f.turn };
    const before = this.letters(f);
    this.hpBefore = this.ctrl.state.hp;
    this.lettersBefore = before;
    this.last = this.ctrl.answerBoss(value, timedOut);
    this.gained = (f.outcome === 'win' ? this.ctrl.state.name.length : this.letters(f)) - before;
    // Answered by ear or not: now it can be read; after a miss also what it means.
    this.said?.show();
    if (!this.last.ok) this.said?.more();
    this.render();
    this.hitFx(this.last, timedOut);
  }

  // ---- 首领舞台 2.0 (Lucas 2026-12-09, 方案 1) ------------------------------------------------------------------
  // The stage is built once per fight and stays in the DOM across re-renders (removing it would restart or cut its
  // animations); only the boss canvas is swapped when more of the name has been spelled back.
  private stageEl: HTMLElement | null = null;
  private figKey: string | null = null;

  private share(f: BossFight): number {
    return f.outcome === 'win' ? 1 : (f.maxHp - f.hp) / f.maxHp;
  }

  private stage(f: BossFight, key: string): HTMLElement {
    if (this.stageEl && this.figKey === key) return this.stageEl;
    this.figKey = key;
    const s = this.ctrl.state;
    const calm = !!s.settings.lessMotion;
    const region = f.which === 7 ? f.region ?? 0 : f.which;
    const size = key === '20' ? 'final' : region >= 13 && f.which === 7 ? 'big' : 'base';
    const st = h(`div.bs-stage${calm ? '.calm' : ''}`, { 'data-size': size });
    st.append(bossBackdrop(key));
    st.append(h('div.st-me', new HeroActor(s.look ?? DEFAULT_LOOK, true, calm).el));
    const fig = bossFigure(key, this.share(f));
    fig.classList.add('st-fig');
    const foeEl = h(`div.st-foe${calm ? '' : '.enter'}`, fig);
    st.append(foeEl);
    window.setTimeout(() => foeEl.classList.remove('enter'), 1700);
    st.append(h('div.bf-vig'));
    if (this.phase2) st.classList.add('bf-phase2');
    if (!calm) {
      ambient(st, key);
      // 登场卡: full the first time, a short flash on a rematch.
      const meta = f.which === 7 ? LATER_BOSS[f.region!]! : f.which === 4 ? LINA : f.which === 3 ? BOSS3 : f.which === 2 ? BOSS2 : BOSS1;
      const killed = f.which === 7 ? s.flags[`boss${f.region}Kills`] : f.which === 4 ? s.flags.linaFreed : f.which === 3 ? s.flags.boss3Kills : f.which === 2 ? s.flags.boss2Kills : s.flags.bossKills;
      const lv = f.which === 7 ? LATER_BOSS[f.region!]!.level : 0;
      const topics = fightTopics(f);
      titleCard(st, meta.de, meta.name, `第 ${f.which === 4 ? 3 : region} 区首领${lv ? ` · Lv ${lv}` : ''}${topics ? `\n${topics}` : ''}`, !!killed);
    }
    this.stageEl = st;
    return st;
  }

  /** Swap the boss canvas for one that shows the current share (after a hit animation has had time to play). */
  private refreshFigure(): void {
    const f = this.fight;
    const foe = this.stageEl?.querySelector('.st-foe');
    if (!f || !foe || !this.figKey) return;
    const fig = bossFigure(this.figKey, this.share(f));
    fig.classList.add('st-fig');
    foe.querySelector('canvas')?.replaceWith(fig);
  }

  /** 打击感 for the boss: right answer = hero strikes, boss flashes white, shakes and sheds shards; wrong or too late =
   *  the boss lunges, the hero is hurt, the stage flashes red; win = the boss lights up fully and breaks apart. */
  private hitFx(v: BossVerdict, timedOut: boolean): void {
    const st = this.stageEl;
    const f = this.fight;
    if (!st || !f) return;
    const foe = st.querySelector<HTMLElement>('.st-foe');
    const me = st.querySelector<HTMLElement>('.st-me');
    const calm = !!this.ctrl.state.settings.lessMotion;
    const kick = (el: HTMLElement | null, cls: string) => {
      if (!el || calm) return;
      el.classList.remove('enter', cls);
      void el.offsetWidth;
      el.classList.add(cls);
      // Drop the class once it has played, so the idle breathing comes back (it is off while any hit class is on).
      window.setTimeout(() => el.classList.remove(cls), 700);
    };
    const num = (el: HTMLElement | null, text: string, cls: string) => {
      if (!el) return;
      const n = h(`span.st-num${cls}`, text);
      el.append(n);
      window.setTimeout(() => n.remove(), 1100);
    };
    const shards = (n: number, spread: number) => {
      if (!foe || calm) return;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
        const d = h('i.bs-shard', { style: `--dx:${Math.round(Math.cos(a) * spread)}px;--dy:${Math.round(Math.sin(a) * spread - spread * 0.4)}px;animation-delay:${Math.round(Math.random() * 80)}ms` });
        foe.append(d);
        window.setTimeout(() => d.remove(), 900);
      }
    };
    if (v.ok) {
      heroPlay(me, 'strike');
      window.setTimeout(() => {
        kick(foe, f.outcome === 'win' ? 'hit-crit' : 'hit');
        num(foe, this.gained > 0 ? `+${this.gained} 字母` : '听懂了', '');
        shards(f.outcome === 'win' ? 4 : 7, 70);
        if (!calm) kick(st, 'quake');
      }, 160);
      window.setTimeout(() => this.refreshFigure(), calm ? 0 : 460);
      // 首领战动画 3.0 ②: the letters it gave back fly into the name plate.
      const name = this.ctrl.state.name;
      const won = name.slice(this.lettersBefore, this.lettersBefore + Math.max(0, this.gained));
      if (!calm && won) window.setTimeout(() => lettersFly(st, document.querySelector<HTMLElement>('#boss .tagplate'), won), 160);
      if (f.outcome === 'win')
        window.setTimeout(() => {
          foe?.classList.add('dying');
          shards(18, 140);
          heroPlay(me, 'cheer');
          // ③ the hero's name lights up and a beam falls on the hero.
          if (!calm) window.setTimeout(() => winScene(st, name), 700);
        }, calm ? 0 : 900);
      // ⑥ 第二阶段 at half HP (once per fight).
      else if (!this.phase2 && f.hp <= f.maxHp / 2) {
        this.phase2 = true;
        window.setTimeout(() => phaseTwo(st, this.figKey ?? '12', calm), calm ? 0 : 1100);
      }
    } else {
      if (!timedOut) num(foe, '没听懂', '.miss');
      st.classList.remove('bf-urgent');
      window.setTimeout(() => {
        // 首领战动画 3.0 ①: each boss attacks in its own way.
        const flinch = calm ? 0 : bossAttack(st, this.figKey ?? '12');
        window.setTimeout(() => {
          kick(me, 'hurt');
          heroPlay(me, this.ctrl.state.hp > 0 ? 'hurt' : 'down');
          kick(st, 'flash');
          if (v.damageTaken) num(me, `-${v.damageTaken}`, '.hurt');
          // ④ the hero's HP bar leaves a ghost of what was lost.
          const max = maxHp(this.ctrl.state);
          if (!calm && v.damageTaken) hpGhost(document.querySelector<HTMLElement>('#boss .bar.hp'), (this.hpBefore / max) * 100, (this.ctrl.state.hp / max) * 100);
        }, flinch || 140);
      }, 200);
      if (v.healed) window.setTimeout(() => this.refreshFigure(), 600);
    }
  }

  continue(): void {
    if (!this.fight || !this.waiting) return;
    if (this.fight.outcome) {
      this.ctrl.finishBoss();
      return;
    }
    this.last = null;
    this.shown = null;
    this.ask();
  }

  private letters(f: BossFight): number {
    return Math.round(((f.maxHp - f.hp) / f.maxHp) * this.ctrl.state.name.length);
  }

  onKey(e: KeyboardEvent): boolean {
    if ($('boss').hidden) return false;
    if (this.waiting && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.continue();
      return true;
    }
    if (this.waiting && this.said && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      if (e.key === 'ArrowUp') this.said.again();
      else this.said.more();
      return true;
    }
    return false;
  }

  /** Fought and beaten before: its Chinese stays closed at first. */
  private beaten(f: BossFight): boolean {
    const g = this.ctrl.state.flags;
    return !!(f.which === 7 ? g[`boss${f.region}Kills`] : f.which === 6 ? false : f.which === 5 ? g.weberForms : f.which === 4 ? g.linaFreed : f.which === 3 ? g.boss3Kills : f.which === 2 ? g.boss2Kills : g.bossKills);
  }

  render(): void {
    const f = this.fight!;
    const s = this.ctrl.state;
    const el = $('boss');
    const BOSS = f.which === 7 ? LATER_BOSS[f.region!]! : f.which === 6 ? single(f) : f.which === 5 ? WEBER : f.which === 4 ? LINA : f.which === 3 ? BOSS3 : f.which === 2 ? BOSS2 : BOSS1;
    const pips = h('div.pips');
    for (let i = 0; i < f.maxHp; i++) pips.append(h(`div.pip${i < f.hp ? '' : '.off'}`));
    const letters = this.letters(f);
    // While the feedback shows, the screen keeps the question that was answered (answerBoss already drew the next).
    const shown = this.waiting && this.shown ? this.shown : { asked: f.asked, current: f.current, board: f.board, turn: f.turn };
    const plate = s.name.slice(0, letters) + '▒'.repeat(Math.max(0, s.name.length - letters));

    const figKey = bossFigureKey(f.which, f.region);
    const panel = h('div.panel');
    panel.append(
      h('div.row', { style: 'justify-content:space-between' }, h('span.small.muted', f.which === 6 ? (f.current.id.startsWith('engrave-') ? 'Greta 在孔边写了半句话：把小词填上' : 'Mira 指着一行字：把空填上（写这个词在句子里的形式）') : f.which === 5 ? `登记表 第 ${Math.min(f.maxHp - f.hp + 1, f.maxHp)} / ${f.maxHp} 项 · 用完整的句子回答 · 不限时` : `第 ${shown.turn} 问 · ${f.current.id === 'greet' ? '用德语回答（打招呼回一句就行）' : '用完整的德语句子回答'}`), h('span.small', `生命 ${s.hp} / ${maxHp(s)}`)),
      bar('hp', s.hp, maxHp(s)),
      h('div.timer', h('i', { style: 'width:100%' })),
    );
    let box: HTMLInputElement | null = null;
    if (!this.waiting) {
      const input = (box = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: /^ich /i.test(modelFor(f.current, f.asked)) ? 'Ich …' : '…' }) as HTMLInputElement);
      input.style.cssText = 'flex:1 1 300px;background:#000;color:#fff;border:1px solid var(--line-hi);padding:9px 10px;font-size:20px;font-family:var(--mono)';
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (dialogOpen()) return; // it turns the page of the dialog on top (controller.onKey)
          e.stopPropagation();
          this.submit(input.value);
        }
      });
      if (this.said) lineKeys(input, this.said);
      // 开口作答: 34 级起可选；83 级起「说出来」是主按钮，打字照常能交（12-09 定：开口不做必修）.
      const st = this.ctrl.state;
      const canVoice = st.level >= VOICE.from && !st.settings.quiet && canListen();
      const mic = canVoice ? h(st.level >= VOICE.required ? 'button.btn.primary' : 'button.btn', { title: '按住说，松开就交' }, pxIcon('mic'), '说出来') : '';
      if (mic) {
        mic.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          if (listening()) return;
          mic.replaceChildren(pxIcon('mic'), '在听……松开就交');
          void listenOnce({ hold: true }).then((heard) => {
            mic.replaceChildren(pxIcon('mic'), '说出来');
            if (heard?.length) this.submit(heard[0]);
          });
        });
      }
      panel.append(h('div.row', input, umlautButtons(input), mic, h(st.level >= VOICE.required && canVoice ? 'button.btn' : 'button.btn.primary', { onclick: () => this.submit(input.value) }, canVoice && st.level >= VOICE.required ? '打字交 ↵' : '回答 ↵')));
    } else if (this.last) {
      const v = this.last;
      panel.append(
        h('div.feedback.' + (v.ok ? 'ok' : 'no'), h('b', f.which === 6 ? (f.current.id.startsWith('engrave-') ? (v.ok ? '字刻进去了。' : '刻歪了，这次没刻上。') : v.ok ? '「Genau!」Mira 擦掉灰：词缀亮了，而且每条都挑了更好的那个。' : '「Fast …」Mira 还是帮你把词缀擦亮了。') : f.which === 5 ? (v.ok ? 'Frau Weber 点点头，在表格上写了一行。' : v.later ? '这一项还没填好，她先问下一项，等会儿再回来问你。' : '这一项还没填好，再说一次。') : v.ok ? (f.which === 4 ? '她点点头，在票上打了个孔。' : `它听懂了。${this.gained > 1 ? `名牌上多了 ${this.gained} 个字母。` : this.gained === 1 ? '名牌上多了一个字母。' : ''}`) : f.which === 4 ? `${this.lastTimedOut ? '时间到了。' : ''}她皱起眉：「Schwarzfahren!」` : this.lastTimedOut ? `时间到了，它不等你了。你受到 ${v.damageTaken} 点伤害。` : v.healed && !v.damageTaken ? '它没听懂。' : `它没听懂，你受到 ${v.damageTaken} 点伤害。`)),
        // The right sentence first and biggest, what you said small under it (1.0.108).
        !v.ok ? h('div.bs-model', v.model) : '',
        this.lastAnswer || v.note ? h('div.small', this.lastAnswer ? h('span.muted', `你说：${this.lastAnswer}　`) : '', v.note ?? '') : '',
        v.healed ? h('div.small', { style: 'color:var(--bad)' }, '它趁机休息，回复了生命。') : '',
        f.outcome ? this.tallyEl(f) : '',
        h('div.small.muted', { style: 'margin-top:6px' }, f.outcome ? '按 Enter 结束' : '按 Enter 继续'),
      );
    }

    const stg = f.which === 5 || f.which === 6 || !figKey ? null : this.stage(f, figKey);
    for (const c of [...el.childNodes]) if (c !== stg) c.remove();
    if (stg && stg.parentNode !== el) el.append(stg);
    if (stg) stg.before(h('div.who', portrait(BOSS.name) ?? '', `${BOSS.de} · ${BOSS.name}`));
    else el.append(h('div.who', portrait(BOSS.name) ?? '', `${BOSS.de} · ${BOSS.name}`));
    el.append(
      f.which === 5 || f.which === 6 ? '' : h('div', { style: 'text-align:center' }, stg ? '' : h('div.figure', '▓▒█▒▓'), h('div', h('div.tagplate', plate || '▒▒▒▒'))),
      pips,
      f.healing && !this.waiting ? h('div', { style: 'color:var(--bad);font-family:var(--mono);font-size:18px' }, `「${BOSS.healLine}」`) : '',
      f.healing && !this.waiting ? h('div.askzh', BOSS.healZh) : '',
      f.finalAsked && !this.waiting ? h('div.askzh', LINA.finalZh) : '',
      f.delayNow && !this.waiting ? h('div', { style: 'color:var(--bad);font-family:var(--mono);font-size:18px' }, `「${BOSS3.delayLine}」`) : '',
      f.delayNow && !this.waiting ? h('div.askzh', BOSS3.delayZh) : '',
      this.said?.el ?? '',
      shown.current.visual
        ? h('div.tagplate', { style: `font-size:${f.which === 3 || f.which === 7 ? 18 : 22}px;margin:6px auto;display:inline-block;white-space:pre;text-align:left` }, shown.current.visual)
        : shown.board
          ? h('div.tagplate', { style: 'font-size:16px;margin:6px auto;display:inline-block;white-space:pre;text-align:left;opacity:.7' }, `Abfahrt\n${boardText(shown.board)}`)
          : '',
      this.topicEl(f, shown.current.id),
      panel,
    );
    box?.focus(); // at once, so that no key typed right after Enter is lost
  }

  /** 首领战标出考哪几条: 「这一问考：X」 under the question, and the fight's list (登场卡 also says it). */
  private topicEl(f: BossFight, qid: string): HTMLElement | string {
    const all = fightTopics(f);
    if (!all) return '';
    const one = bossEntryOf(bossKey(f), qid);
    // A question that asks no grammar entry is not marked: only the fight's list shows.
    return h('div.small.boss-topic', one ? h('span', `这一问考：${tabOf(one)}　·　`) : '', h('span.muted', all));
  }

  /** The fight's grammar, after the last answer: each entry right / asked; wrong ones went to 「最近答错」. */
  private tallyEl(f: BossFight): HTMLElement | string {
    const rows = Object.entries(f.book ?? {});
    if (!rows.length) return '';
    const wrong = rows.some(([, [r, n]]) => r < n);
    return h(
      'div.small.boss-tally',
      h('b', '这一战的语法：'),
      rows.map(([id, [r, n]]) => `${tabOf(id)} ${r < n ? '✗' : '✓'} 对 ${r}/${n}`).join(' · '),
      wrong ? h('div.muted', '答错的记进了语法页的「最近答错」，每条能练 5 道。') : '',
    );
  }
}
