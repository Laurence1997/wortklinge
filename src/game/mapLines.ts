// 武器的大词条 out on the map (1.0.125; what they choose is in core/gearmap.ts, what they pay in core/gearfx.ts): the box you call a
// name into (隔空点名), the monster that a word brings (词族), the sentence that a beaten one leaves (字条). Nothing here is saved,
// because who stands on the map is not either.

import type { Battle } from '../core/combat';
import { fxOn } from '../core/gearfx';
import { calledBy, kinOf, known, noteOf, type Note } from '../core/gearmap';
import { meaningShort } from '../core/dedef';
import { fullForm, posTag, WORD_BY_ID } from '../data/words';
import { openCallBox } from '../ui/callBox';
import { toast } from '../ui/feedback';
import { logLine } from '../ui/gamelog';
import type { HudMap } from '../ui/hud';
import { sfx } from './audio';
import type { Controller } from './controller';
import type { MonsterEntity } from './WorldScene';

export class MapLines {
  /** 隔空点名: nobody answered. The next call waits for a won fight. */
  private silent = false;
  /** 字条: the sentence you hold, good for the next fight only. */
  private note: Note<MonsterEntity> | null = null;
  /** The one this fight started with, and whether it was about this monster. */
  private read: { note: Note<MonsterEntity>; hit: boolean } | null = null;

  constructor(private readonly ctrl: Controller) {}

  /** What the 信息栏 shows of them. */
  hud(): Pick<HudMap, 'call' | 'note'> {
    // Its monster is gone (a rest, another region): so is the note.
    if (this.note && !this.ctrl.scene?.monsters.includes(this.note.m)) this.note = null;
    return { call: fxOn(this.ctrl.state, 'call') ? (this.silent ? 'wait' : 'open') : undefined, note: this.note?.shown };
  }

  /** The names of 蚀变 words are eaten. While you hold a 字条 those around it can be read, or there would be nothing to
   *  choose from. */
  lights(m: MonsterEntity): boolean {
    const nav = this.ctrl.scene?.nodes;
    return !!this.note && !!nav && nav.sceneOf(m) === nav.sceneOf(this.note.m);
  }

  /** You rested: the camp starts everything anew. */
  clear(): void {
    this.silent = false;
    this.note = null;
    this.ctrl.scene?.refreshPlates();
  }

  // ---- 隔空点名 ----

  /** 0 on the map, or its button in the 信息栏. */
  openCall(): void {
    const { ctrl } = this, nav = ctrl.scene?.nodes;
    if (!nav || nav.hopping || ctrl.uiBlocking() || !fxOn(ctrl.state, 'call')) return;
    if (this.silent) return toast('刚才没人应。先打赢一只怪，再叫');
    const near = () => nav.near().filter((m) => known(ctrl.state, m));
    if (!near().length) return toast('附近没有你认识的怪');
    openCallBox({
      names: near().map((m) => ({ zh: meaningShort(m.word, ctrl.state.settings), pos: posTag(m.word).replace('名词·带冠词', '名词'), here: nav.sceneOf(m) === nav.here })),
      call: (name) => {
        const r = calledBy(name, near());
        if (r.m) {
          nav.fetch(r.m);
          ctrl.encounter(r.m, { called: name });
          return null;
        }
        if (r.again) return r.say!;
        this.silent = true;
        sfx.wrong();
        toast(`${r.say}。先打赢一只怪，再叫`);
        ctrl.refresh();
        return null;
      },
    });
  }

  // ---- a fight in the field ----

  /** It begins: who was brought by a word, and was the note about one of them? */
  begin(pack: Battle[], ents: MonsterEntity[]): void {
    ents.forEach((m, i) => (pack[i].kin = m.kin));
    const { note } = this;
    this.read = note && { note, hit: ents.includes(note.m) };
    this.note = null;
    if (note && this.read!.hit) pack[ents.indexOf(note.m)].noted = true;
  }

  /** It is over and the map is back. */
  end(won: boolean, b: Battle): void {
    const { ctrl, read } = this, { state: s, scene, rng } = ctrl, nav = scene?.nodes;
    this.read = null;
    scene?.refreshPlates();
    // (Without the German: its monster may be the next you fight.)
    if (read && !read.hit) toast(`字条作废了。它说的是：${read.note.zh}`);
    if (!won || !nav) return;
    this.silent = false;
    if (read?.hit) logLine(`字条：${read.note.full}（${read.note.zh}）`, 'good');
    if (b.kin) toast(`词族：${fullForm(WORD_BY_ID[b.kin])} — ${fullForm(b.word)}（${meaningShort(b.word, s.settings)}）`, 'gold');
    if (b.elite || b.phrase || b.letterMon) return;
    const { zone } = nav.here;
    // (No monster comes to the fire: from there you can only call one over.)
    if (zone && fxOn(s, 'kin') && b.wroteClean && !scene.monsters.some((x) => x.kin)) {
      const kin = kinOf(s, b.word, scene.aliveIds(), rng);
      if (kin) {
        const at = nav.freeSpotIn(nav.here);
        scene.addMonster(kin.word, kin.kind, zone, at.x, at.y, { kin: b.word.id }).node = nav.here.id;
        toast(`词族：${fullForm(b.word)} 引来了${s.words[kin.word.id] ? `「${meaningShort(kin.word, s.settings)}」` : '一个生词'}，它们同根`, 'gold');
      }
    }
    this.note = noteOf(s, nav.monstersIn(nav.here), rng);
    if (this.note) toast(`掉了一张字条：${this.note.shown}`, 'gold');
  }
}
