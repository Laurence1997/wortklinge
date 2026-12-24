// 1.0.115: the first thing a German speaker would say to each boss question counts, and what is surely wrong does not.
// [region, question id, part of the question or the picture (when it matters), answer].
import { describe, expect, it } from 'vitest';
import { judgeBoss } from '../src/core/boss';
import { makeRng } from '../src/core/rng';
import { BOSS_QUESTIONS, type BossQuestion } from '../src/data/boss';
import { boss2Questions } from '../src/data/boss2';
import { boss3Questions, makeBoard } from '../src/data/boss3';
import { LATER_BOSS } from '../src/data/bossesLater';
import { linaQuestions } from '../src/data/lina';
import { weberQuestions } from '../src/data/weber';
import type { LaterRegionNo } from '../src/core/types';

type Case = [number | 'lina' | 'weber', string, RegExp | null, string];

const pool = new Map<number | string, BossQuestion[]>();
function questions(r: number | string): BossQuestion[] {
  let all = pool.get(r);
  if (!all) {
    all = [];
    for (let seed = 1; seed <= 120; seed++) {
      const rng = makeRng(seed);
      all.push(...(r === 1 ? BOSS_QUESTIONS : r === 2 ? boss2Questions(rng, false) : r === 3 ? boss3Questions(rng, makeBoard(rng)) : r === 'lina' ? linaQuestions(rng) : r === 'weber' ? weberQuestions(rng) : LATER_BOSS[r as LaterRegionNo]!.questions(rng)));
      if (r === 1) break;
    }
    pool.set(r, all);
  }
  return all;
}
const find = ([r, id, about]: Case) => {
  const q = questions(r).find((x) => (x.id === id || x.id.startsWith(`${id}-`)) && (!about || about.test(`${x.ask.join(' ')} ${x.visual ?? ''}`)));
  if (!q) throw new Error(`no question ${r} ${id} ${about}`);
  return q;
};
const check = (cases: Case[], want: boolean) => {
  const off = cases.filter((c) => judgeBoss(find(c), c[3]).ok !== want).map((c) => `${c[0]} ${c[1]}: ${c[3]}`);
  expect(off).toEqual([]);
};

describe('首领：平常会说的回答都收', () => {
  it('1–3 区、Lina、Frau Weber', () => check([
    [1, 'greet', null, 'Tag!'], [1, 'name', null, 'Guten Tag, ich heiße Lucas.'], [1, 'origin', null, 'Ich komme ursprünglich aus China.'], [1, 'home', null, 'Ich wohne jetzt in Berlin.'], [1, 'home', null, 'Jetzt wohne ich in Köln.'],
    [1, 'lang', null, 'Ich kann Chinesisch und ein bisschen Deutsch.'], [1, 'lang', null, 'Chinesisch und Englisch.'], [1, 'job', null, 'Ich arbeite im Restaurant.'], [1, 'job', null, 'Ich mache eine Ausbildung.'], [1, 'age', null, 'Ich bin vierundzwanzig.'], [1, 'age', null, 'Ich bin schon dreißig Jahre alt.'],
    [1, 'phone', null, 'Meine Nummer ist null eins sieben sechs.'], [1, 'siblings', null, 'Nur eine Schwester.'], [1, 'mood', null, 'Danke, geht so.'],
  ], true));

  it('2 区：报价和数量', () => {
    const word = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'];
    for (const q of questions(2).filter((x) => x.id.startsWith('price-') && /[2-9],50 €/.test(x.visual!)).slice(0, 20)) {
      const e = word[Number(/(\d),50/.exec(q.visual!)![1])];
      const [art] = q.visual!.split(' ');
      for (const a of [`${art[0].toUpperCase()}${art.slice(1)} kostet ${e} Euro fünfzig.`, `Es kostet ${e} fünfzig.`, `Das macht ${e} Euro fünfzig, bitte.`]) expect([q.visual, a, judgeBoss(q, a).ok]).toEqual([q.visual, a, true]);
      expect(judgeBoss(q, `Das kosten ${e} Euro fünfzig.`).ok).toBe(false);
    }
    const sum = questions(2).find((x) => x.id.startsWith('total-'))!;
    const total = /macht zusammen (.+)\./.exec(sum.model)![1];
    for (const a of [`Zusammen kostet das ${total}.`, `Das sind zusammen ${total}.`, `Insgesamt ${total}.`]) expect([a, judgeBoss(sum, a).ok]).toEqual([a, true]);
    const coffee = questions(2).find((x) => x.id === 'count-kaffee')!;
    const n = /möchte (\S+) /.exec(coffee.model)![1];
    for (const a of [`Ich möchte ${n} Kaffee.`, `Ich brauche ${n} Kaffees.`, `${n}, bitte.`]) expect([a, judgeBoss(coffee, a).ok]).toEqual([a, true]);
    const egg = questions(2).find((x) => x.id === 'count-ei')!;
    expect(judgeBoss(egg, egg.model.replace('Eier', 'Ei')).ok).toBe(false);
  });

  it('3 区：几点开、怎么走、完成时', () => {
    for (const q of questions(3).filter((x) => x.id.startsWith('time-')).slice(0, 40)) {
      const at = /um (.+)\.$/.exec(q.model)![1], dest = q.id.slice(5);
      for (const a of [`Der geht um ${at}.`, `Der Zug nach ${dest} fährt um ${at}.`, `Um ${at} fährt der Zug.`, `Der nächste Zug fährt um ${at} ab.`]) expect([a, judgeBoss(q, a).ok]).toEqual([a, true]);
      expect([at, judgeBoss(q, `Der Zug fährt ${at}.`).ok]).toEqual([at, false]); // um missing
    }
    const way = (side: string, first: boolean) => questions(3).find((x) => x.id.startsWith('way-') && x.model === (first ? `Gehen Sie geradeaus und dann ${side}.` : `Gehen Sie ${side} und dann geradeaus.`))!;
    for (const a of ['Gehen Sie hier geradeaus, dann nach links.', 'Zuerst geradeaus und danach links.', 'Sie müssen immer geradeaus gehen und dann links.']) expect([a, judgeBoss(way('links', true), a).ok]).toEqual([a, true]);
    for (const a of ['Biegen Sie rechts ab und gehen Sie dann geradeaus.', 'Gehen Sie nach rechts und dann immer geradeaus bis zum Gleis.']) expect([a, judgeBoss(way('rechts', false), a).ok]).toEqual([a, true]);
    for (const a of ['Gehen Sie links und dann geradeaus.', 'Gehen Sie geradeaus.', 'Gehen Sie geradeaus, dann links und dann rechts.']) expect([a, judgeBoss(way('links', true), a).ok]).toEqual([a, false]);
    check([[3, 'perfekt', /spät/, 'Mein Zug ist ausgefallen.'], [3, 'perfekt', /gestern/, 'Ich habe Deutsch gelernt und bin dann ins Kino gegangen.'], ['lina', 'wohin', null, 'Ich möchte nach Köln.'], ['weber', 'wohnen', null, 'Ich wohne jetzt in Gleisdorf.'], ['weber', 'seit', null, 'Ich wohne schon seit einem Jahr hier.'], ['weber', 'alter', null, 'Dreiundzwanzig.']], true);
  });

  it('4–8 区', () => check([
    [4, 'name', null, 'Lucas Liu.'], [4, 'name', null, 'Mein Nachname ist Liu.'], [4, 'address', null, 'Schillerplatz 3.'], [4, 'address', null, 'Ich wohne am Markt 5.'], [4, 'rooms', null, 'Sie hat 50 Quadratmeter.'], [4, 'alone', null, 'Nein, wir wohnen zu dritt.'], [4, 'landlord', null, 'Das ist Herr Schmidt.'], [4, 'paper', null, 'Ja, natürlich.'], [4, 'paper', null, 'Ja, die habe ich dabei.'],
    [4, 'room-wohin', /Schlafzimmer/, 'In das Schlafzimmer.'], [4, 'room-wo', /Küche/, 'Der Tisch steht jetzt in der Küche.'],
    [5, 'pain', /Bein/, 'Ich habe Schmerzen im Bein.'], [5, 'pain', /Hand/, 'Ich habe Schmerzen in der Hand.'], [5, 'pain', /Rücken/, 'Ich habe starke Rückenschmerzen.'], [5, 'pain', /Ohr/, 'Mir tun die Ohren weh.'], [5, 'pain', /Kopf/, 'Mein Kopf tut sehr weh.'],
    [5, 'since', null, 'Das hat gestern angefangen.'], [5, 'since', null, 'Ich habe die Schmerzen seit Montag.'], [5, 'sleep', null, 'Ich schlafe nicht so gut.'], [5, 'sleep', null, 'Zurzeit schlafe ich schlecht.'], [5, 'fever', null, 'Ja, ich habe 38 Grad Fieber.'], [5, 'smoke', null, 'Ich trinke ab und zu ein Bier.'], [5, 'meds', null, 'Im Moment nehme ich nichts.'], [5, 'allergy', null, 'Ja, gegen Pollen.'], [5, 'better', null, 'Heute ist es etwas schlimmer.'],
    [6, 'weather', /晴天/, 'Heute ist es sonnig.'], [6, 'weather', /晴天/, 'Das Wetter ist schön.'], [6, 'weather', /下雨/, 'Morgen regnet es.'], [6, 'weather', /有风/, 'Es ist sehr windig.'], [6, 'weather', /有雾/, 'Draußen ist dichter Nebel.'], [6, 'where', null, 'Am liebsten nach Italien.'], [6, 'where', null, 'Ich fahre in die Türkei.'], [6, 'how', null, 'Ich nehme den Zug.'], [6, 'wish', null, 'Einen Tee, bitte.'], [6, 'like', null, 'Am liebsten liege ich am Strand.'], [6, 'hotel', null, 'In einer Pension.'], [6, 'ticket', null, 'Ja, die habe ich hier.'], [6, 'long', null, 'Nur das Wochenende.'], [6, 'if', null, 'Dann würde ich den Zug nehmen.'],
    [7, 'long', /24 Monate/, 'Zwei Jahre.'], [7, 'long', /12 Monate/, 'Ein Jahr.'], [7, 'understood', null, 'Nein, nicht ganz.'], [7, 'cancel', null, 'Mit einem Einschreiben.'],
    [8, 'child', null, 'Als ich klein war, durfte ich nicht allein fernsehen.'], [8, 'child', null, 'Ich wohnte in Shanghai, als ich ein Kind war.'], [8, 'rain', null, 'Wenn es regnete, sind wir zu Hause geblieben.'], [8, 'always', null, 'Wenn ich freihatte, bin ich schwimmen gegangen.'], [8, 'always', null, 'Wenn ich frei hatte, habe ich lange geschlafen.'], [8, 'rain', null, 'Wenn es geregnet hat, haben wir Karten gespielt.'], [8, 'always', null, 'Wenn ich Zeit hatte, bin ich immer ins Schwimmbad gegangen.'], [8, 'nachdem', null, 'Nachdem ich gegessen hatte, habe ich abgewaschen.'], [8, 'nachdem', null, 'Ich habe geschlafen, nachdem ich angekommen war.'], [8, 'lassen', null, 'Nein, ich habe es reparieren lassen.'], [8, 'hobby', null, 'Ich lese viel.'], [8, 'day', null, 'Meistens stehe ich gegen sieben auf.'], [8, 'indirect', null, 'Ja, das war 2019.'], [8, 'yesterday', null, 'Ich war im Kino.'], [8, 'first', null, 'Mit achtzehn Jahren.'],
  ], true));

  it('9–12 区', () => check([
    [9, 'why', null, 'Weil ich gern mit Menschen arbeite.'], [9, 'why', null, 'Ihre Firma hat einen guten Ruf.'], [9, 'strength', null, 'Ich lerne schnell.'], [9, 'exp', null, 'Ja, ich war zwei Jahre Kellner.'], [9, 'weak', null, 'Ich vergesse manchmal Termine.'], [9, 'ask', null, 'Ja, wie viele Leute arbeiten im Team?'], [9, 'job', null, 'Ich suche eine Arbeit, bei der ich mit Menschen zu tun habe.'], [9, 'lang', null, 'Ganz gut, ich habe B1.'], [9, 'start', null, 'Ich wäre ab dem 1. Mai verfügbar.'],
    [11, 'frist', null, 'Innerhalb eines Monats.'], [11, 'frist', null, 'Ich habe einen Monat Zeit.'],
    [12, 'feel', null, 'Nicht so gut.'], [12, 'feel', null, 'Heute geht es mir gut.'], [12, 'joy', null, 'Auf das Wochenende.'], [12, 'joy', null, 'Ich freue mich schon sehr auf die Ferien.'], [12, 'fear', null, 'Ich habe vor Hunden Angst.'], [12, 'fear', null, 'Der Krieg macht mir Angst.'], [12, 'miss', null, 'Meine Eltern.'], [12, 'anger', null, 'Der Lärm nervt mich.'], [12, 'anger', null, 'Wenn jemand lügt.'], [12, 'important', null, 'Gesundheit.'], [12, 'friend', null, 'Ich höre ihm zu und nehme ihn in den Arm.'],
  ], true));

  it('13–20 区', () => check([
    [13, 'opinion', null, 'Ja, auf jeden Fall, weil das vielen Leuten hilft.'], [13, 'counter', null, 'Da bin ich anderer Meinung, denn es gibt auch andere Wege.'], [13, 'report', /kein Geld/, 'Er hat gesagt, dass die Stadt kein Geld habe.'], [13, 'fazit', null, 'Unterm Strich bin ich dafür.'], [13, 'fvg', /entscheiden/, 'Wir müssen eine Entscheidung fällen.'], [13, 'procon', null, 'Gut ist, dass es billig ist. Schlecht ist, dass es lange dauert.'],
    [14, 'wenn', null, 'Wenn du alles behältst, mag dich niemand.'], [14, 'wenn', null, 'Du wirst einsam, wenn du alles behältst.'], [14, 'need', null, 'Gesundheit und gute Freunde.'], [14, 'zwar', null, 'Das stimmt, aber Geld macht nicht glücklich.'],
    [16, 'liar', null, 'Aber du hast doch vorhin etwas anderes gesagt!'], [16, 'review', null, 'Es war sehr lustig, weil die Schauspieler toll waren.'], [16, 'face', null, 'Hinter deiner Maske bist du ganz allein.'],
    [16, 'part', /viel gelesen/, 'Das vielgelesene Buch.'], [16, 'part', /viel gelesen/, 'das viel gelesene Buch'], [16, 'part', /Krieg/, 'Die durch den Krieg zerstörte Stadt.'], [16, 'part', /ankommt/, 'der soeben ankommende Zug'],
    [17, 'kii', null, 'Dann hätte ich die Akten gerettet.'], [17, 'alsob', null, 'Er hat mich angeschaut, als wäre ich ein Dieb.'], [17, 'sofern', null, 'Nur wenn Sie eine Genehmigung haben.'], [17, 'indem', null, 'Wenn man sie jeden Tag spricht.'], [17, 'ilse', null, 'Ilse Lehmann hat im Archiv gearbeitet.'],
    [18, 'open', null, 'Hohes Gericht, meine Mandantin ist unschuldig.'], [18, 'evidence', null, 'Hier ist ein Brief, der ihre Unschuld beweist.'], [18, 'close', null, 'Deswegen beantrage ich einen Freispruch.'], [18, 'sides', null, 'Auf der einen Seite hat sie geschwiegen, auf der anderen hat sie Menschen gerettet.'],
    [19, 'syn0', /„Problem“/, 'Bei uns ist etwas schiefgegangen.'], [19, 'formal', /Keine Ahnung/, 'Das weiß ich im Moment leider nicht.'], [19, 'casual', /Termin entfällt/, 'Der Termin fällt morgen leider aus.'],
    [20, 'argument', null, 'Nein, eine Sprache lebt davon, dass man Fehler machen darf.'], [20, 'appeal', null, 'Sie sollen einfach miteinander reden.'], [20, 'rhetoric', null, 'Wer von uns hat noch nie einen Fehler gemacht?'],
  ], true));
});

describe('首领：错的不收', () => {
  it('考的那一点错了就是错', () => check([
    [1, 'age', null, 'Ich bin müde.'], [1, 'origin', null, 'Ich komme von China.'], [1, 'age', null, 'Ich habe zwanzig Jahre.'],
    [4, 'address', null, 'Ich weiß nicht.'], [4, 'room-wohin', /Schlafzimmer/, 'Im Schlafzimmer.'], [4, 'room-wo', /Küche/, 'In die Küche.'],
    [5, 'pain', /Bein/, 'Ich habe Schmerzen in Bein.'], [5, 'pain', /Kopf/, 'Ich habe Kopf weh.'], [5, 'fever', null, 'Ich habe nicht Fieber.'], [5, 'better', null, 'Es ist mehr gut.'], [5, 'smoke', null, 'Nein, danke.'],
    [6, 'weather', /下雨/, 'Es ist Regen.'], [6, 'weather', /晴天/, 'Es regnet.'], [6, 'where', null, 'Ich möchte zu Berlin fahren.'], [6, 'where', null, 'Ich fahre nach die Türkei.'], [6, 'how', null, 'Ich fahre mit Zug.'], [6, 'wish', null, 'Ich will Tee.'],
    [7, 'long', /24 Monate/, 'Ein Jahr.'], [7, 'sign', null, 'Ja, gern.'],
    [8, 'child', null, 'Als ich klein war, ich wohnte in Shanghai.'], [8, 'child', null, 'Wenn ich klein war, wohnte ich in Shanghai.'], [8, 'nachdem', null, 'Nachdem ich gegessen habe, ging ich spazieren.'], [8, 'indirect', null, 'Ich weiß nicht, wann war das.'], [8, 'lassen', null, 'Ja, selbst.'],
    [9, 'why', null, 'Weil ich möchte hier arbeiten.'], [9, 'job', null, 'Eine gute Stelle.'], [11, 'frist', null, 'Innerhalb einem Monat.'],
    [12, 'joy', null, 'Ich freue auf das Wochenende.'], [12, 'anger', null, 'Ich ärgere über den Lärm.'], [12, 'fear', null, 'Ich habe Angst auf Hunde.'], [12, 'feel', null, 'Egal.'],
    [13, 'report', /kein Geld/, 'Er sagte, die Stadt hat kein Geld.'], [13, 'report', /kein Geld/, 'Er sagte, dass die Stadt habe kein Geld.'], [13, 'counter', null, 'Ja, das stimmt.'], [14, 'wenn', null, 'Wenn du alles nimmst, du bist allein.'], [15, 'rewrite0', /regnet/, 'Wegen dem Regen fällt das Fest aus.'], [15, 'hinher', /hochkommen/, 'Komm hinauf!'],
    [16, 'ki', /Ärztin/, 'Sie sagt, sie ist Ärztin.'], [16, 'part', /viel gelesen/, 'das viel gelesen Buch'], [16, 'part', /Krieg/, 'die im Krieg zerstört Stadt'], [17, 'alsob', null, 'Er schaut mich an, als ob er alles weiß.'], [17, 'kii', null, 'Ich würde alles erzählen.'], [18, 'charge1', null, 'Zwar hat sie das getan.'], [19, 'syn0', /„wichtig“/, 'Das ist sehr wichtig.'],
  ], false));

  it('听得懂但动词错了：算对，把小错说出来', () => {
    const v = judgeBoss(find([8, 'day', null, '']), 'Ich stehst um sieben Uhr auf.');
    expect(v.ok).toBe(true);
    expect(v.note).toContain('stehe');
    expect(judgeBoss(find([8, 'day', null, '']), 'Ich stehe um sieben Uhr auf.').note).toBeNull();
  });
});
