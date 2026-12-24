import { describe, expect, it } from "vitest";
import { newGame } from "../src/core/state";
import { normalize } from "../src/core/grading";
import {
  ERRANDS,
  PERSUADE_SPOTS,
  TROUBLES,
  type SolveLine,
} from "../src/data/solve";
import { NOTICES } from "../src/data/grammar/notices";
import { SCENE_BY_ID } from "../src/data/world";
import { REGION_PERSUADE } from "../src/data/persuadeRegions";
import { ACHIEVEMENTS } from "../src/data/achievements";
import { regionLevels } from "../src/data/zones";
import { noticeFor } from "../src/core/gram/notice";
import { price } from "../src/core/shop";
import { makeItem } from "../src/core/loot";
import {
  activateClue,
  activeGoes,
  answerTalk,
  checkField,
  CLUE_PREFIX,
  finishSolve,
  grantFavor,
  judgeLine,
  noteWins,
  servicesIn,
  serviceReadyIn,
  takeService,
  shopFactor,
  shortcutsFrom,
  startFight,
  startGo,
  startTalk,
  takeSoup,
  talkOver,
  talkPlus,
  talkTier,
  troublesIn,
  tryGoal,
} from "../src/core/solve";

const allLines: Array<[string, SolveLine]> = [
  ...TROUBLES.flatMap((t) =>
    t.talk.map((l) => [t.id, l] as [string, SolveLine]),
  ),
  ...ERRANDS.flatMap((e) =>
    e.talk.map((l) => [e.id, l] as [string, SolveLine]),
  ),
];

// 用德语解决问题 (游戏设计 十一, Lucas 2026-12-04).
describe("用德语解决问题 · 数据", () => {
  it("has 15 + 39 troubles (one per field of each map region), 16 errands, 45 persuasion spots, 6 + 39 clue letters", () => {
    expect(TROUBLES).toHaveLength(15 + 39);
    // one trouble per field
    expect(new Set(TROUBLES.map((t) => SCENE_BY_ID[t.scene].zone)).size).toBe(
      15 + 39,
    );
    expect(ERRANDS).toHaveLength(16);
    expect(new Set(ERRANDS.map((e) => e.region)).size).toBe(16);
    expect(PERSUADE_SPOTS).toHaveLength(6 + 39);
    // every local persuasion person of every map region stands on the map
    expect(new Set(PERSUADE_SPOTS.map((p) => p.id))).toEqual(
      new Set(Object.values(REGION_PERSUADE).flat().map((p) => p.id)),
    );
    expect(NOTICES.filter((n) => n.goal)).toHaveLength(6 + 39);
    expect(new Set(NOTICES.map((n) => n.id)).size).toBe(NOTICES.length);
    for (const e of ERRANDS)
      expect(ACHIEVEMENTS.some((a) => a.id === e.achieve), e.id).toBe(true);
  });

  it("regions 4–20: per region 3 troubles, 1 errand, 3 spots (a discount, a shortcut, a service), 3 clues", () => {
    for (const r of [4, 5, 6, 7, 9, 10, 12, 13, 14, 16, 17, 18, 20]) {
      expect(TROUBLES.filter((t) => t.region === r), `r${r}`).toHaveLength(3);
      expect(ERRANDS.filter((e) => e.region === r), `r${r}`).toHaveLength(1);
      const spots = PERSUADE_SPOTS.filter(
        (p) => SCENE_BY_ID[p.scene].region === r,
      );
      expect(spots.map((p) => p.effect.kind).sort(), `r${r}`).toEqual([
        "discount",
        "service",
        "short",
      ]);
      expect(
        NOTICES.filter((n) => n.goal && SCENE_BY_ID[n.goal].region === r),
        `r${r}`,
      ).toHaveLength(3);
      for (const t of TROUBLES.filter((x) => x.region === r)) {
        const [lo, hi] = regionLevels(r as never) as [number, number];
        expect(t.from, t.id).toBeGreaterThanOrEqual(lo);
        expect(t.from, t.id).toBeLessThanOrEqual(hi);
      }
    }
    for (const p of PERSUADE_SPOTS)
      if (p.effect.kind === "discount")
        expect(p.effect.region, p.id).toBe(SCENE_BY_ID[p.scene].region);
  });

  it("clues of regions 4–20 come by the map region (also in C1 fields), never elsewhere", () => {
    const rng = () => 0;
    // C1 regions also have plain notices by the map region (2026-12-09): set them aside here.
    const plain = Object.fromEntries(NOTICES.filter((n) => n.region === 17 && !n.goal).map((n) => [n.id, 1]));
    for (let i = 0; i < 3; i++) {
      const n = noticeFor("", () => i / 3 + 0.01, 17, plain, 17, true);
      expect(n?.goal && SCENE_BY_ID[n.goal].region).toBe(17);
    }
    // a C1 归名 monster draws only this map's clues and C1 notices; none left → nothing
    const done = Object.fromEntries(
      NOTICES.filter((n) => n.region === 17).map((n) => [n.id, 1]),
    );
    expect(noticeFor("", rng, 3, done, 17, true)).toBeNull();
    // a region-4 word standing in region 5 never brings a region-4 clue
    for (let k = 0; k < 20; k++) {
      const n = noticeFor("", () => k / 20, 4, {}, 5);
      expect(n?.goal ? SCENE_BY_ID[n.goal].region : 5).toBe(5);
    }
  });

  it("service: once an hour where the person stands, half when paid", () => {
    const s = newGame("T", "student");
    s.level = 31;
    s.hp = 1;
    expect(servicesIn(s, "r4-b5")).toEqual([]);
    expect(takeService(s, "r4-wg")).toBe(0);
    grantFavor(s, "r4-wg", "half");
    expect(servicesIn(s, "r4-b5").map((x) => x.how)).toEqual(["half"]);
    const h = takeService(s, "r4-wg");
    expect(h).toBeGreaterThan(0);
    expect(takeService(s, "r4-wg")).toBe(0);
    expect(serviceReadyIn(s, "r4-wg")).toBeGreaterThan(0);
  });

  it("troubles and errands stand in field scenes of their region; goals are other field scenes of it", () => {
    for (const t of TROUBLES) {
      expect(SCENE_BY_ID[t.scene]?.type, t.id).toBe("field");
      expect(SCENE_BY_ID[t.scene].region, t.id).toBe(t.region);
      expect(SCENE_BY_ID[t.goal]?.type, t.id).toBe("field");
      expect(SCENE_BY_ID[t.goal].region, t.id).toBe(t.region);
      expect(t.goal, t.id).not.toBe(t.scene);
      expect(t.doc.de.length, t.id).toBe(t.doc.zh.length);
    }
    for (const e of ERRANDS) {
      expect(SCENE_BY_ID[e.scene]?.region, e.id).toBe(e.region);
      expect(e.doc.de.length, e.id).toBe(e.doc.zh.length);
      for (const q of e.qs) expect(q.options, e.id).toContain(q.answer);
    }
    for (const n of NOTICES.filter((x) => x.goal)) {
      expect(SCENE_BY_ID[n.goal!]?.type, n.id).toBe("field");
      for (const q of n.qs) expect(q.options, n.id).toContain(q.answer);
    }
  });

  it("persuasion spots are the local people of each region, in scenes of their region", () => {
    for (const sp of PERSUADE_SPOTS) {
      const region = Number(
        Object.keys(REGION_PERSUADE).find((r) =>
          REGION_PERSUADE[+r].some((p) => p.id === sp.id),
        ),
      );
      expect(region, sp.id).toBeGreaterThan(0);
      expect(SCENE_BY_ID[sp.scene].region, sp.id).toBe(region);
      if (sp.effect.kind === "short") {
        expect(SCENE_BY_ID[sp.effect.a].region).toBe(region);
        expect(SCENE_BY_ID[sp.effect.b].region).toBe(region);
      }
    }
  });

  it("every model answer is one people would give (best); the one with the region's grammar is best and plus", () => {
    for (const t of [...TROUBLES, ...ERRANDS]) {
      const run = startTalk(t);
      for (const l of t.talk) {
        const m = judgeLine(run, l, l.model);
        expect(m, `${t.id}: ${l.model} (${m.note})`).toMatchObject({
          ok: true,
          best: true,
        });
        expect(!!l.plus, `${t.id}: ${l.model}`).toBe(!!l.plusModel);
        if (!l.plusModel) continue;
        const p = judgeLine(run, l, l.plusModel);
        expect(p, `${t.id}: ${l.plusModel} (${p.note})`).toMatchObject({
          ok: true,
          best: true,
          plus: true,
        });
      }
    }
  });

  it("a wrong-topic answer fails", () => {
    for (const [id, l] of allLines)
      expect(
        l.ok.some((re) => re.test(normalize("Ich mag Katzen"))),
        id,
      ).toBe(false);
  });
});

describe("用德语解决问题 · 规则", () => {
  it("talk: a miss comes again and does not lower the tier; one-word answers give 中档", () => {
    const t = TROUBLES.find((x) => x.id === "t3-zug")!;
    const run = startTalk(t);
    answerTalk(run, "Ich weiß es"); // miss
    expect(run.queue).toEqual([1, 2, 0]);
    answerTalk(run, "Nehmen Sie den Bus.");
    answerTalk(run, "Um Viertel nach zehn.");
    answerTalk(run, "Der Zug fällt heute aus.");
    expect(talkOver(run)).toBe(true);
    expect(run.log).toHaveLength(4);
    expect(talkTier(run)).toBe("best");
    const run2 = startTalk(t);
    answerTalk(run2, "Nein, er fährt nicht.");
    answerTalk(run2, "Bus.");
    answerTalk(run2, "10:15");
    expect(talkTier(run2)).toBe("good");
  });

  it("the grammar of the region is extra XP, never a condition", () => {
    const s = newGame("T", "student");
    s.level = 45;
    const t = TROUBLES.find((x) => x.id === "t5-apotheke")!;
    const plain = startTalk(t);
    answerTalk(plain, "Ja, die Apotheke am Kurpark hat Notdienst.");
    answerTalk(plain, "Nein, gar nicht weit.");
    answerTalk(plain, "Trinken Sie viel Tee.");
    expect([talkTier(plain), talkPlus(plain)]).toEqual(["best", 0]);
    const rich = startTalk(t);
    answerTalk(rich, "Ja, die Apotheke am Kurpark hat Notdienst.");
    answerTalk(rich, "Nein, sie ist näher als der Bahnhof.");
    answerTalk(rich, "Deshalb sollten Sie viel trinken.");
    expect([talkTier(rich), talkPlus(rich)]).toEqual(["best", 2]);
    const a = finishSolve({ ...s }, t.id, "best", 0).xp;
    s.solve = undefined;
    expect(finishSolve(s, t.id, "best", 2).xp).toBeGreaterThan(a);
  });

  it("understood with a slip: it counts, the slip is named, and it is not the best tier", () => {
    const say = (id: string, i: number, text: string) => {
      const t = [...TROUBLES, ...ERRANDS].find((x) => x.id === id)!;
      return judgeLine(startTalk(t), t.talk[i], text);
    };
    expect(say("t1-paket", 0, "Nein, ich wohnt nicht hier.")).toMatchObject({ ok: true, best: false });
    expect(say("t1-paket", 0, "Nein, ich wohnt nicht hier.").note).toContain("wohne");
    // du to a stranger, Sie to a child
    expect(say("t3-tasche", 1, "Geh zum Fundbüro.").note).toContain("Sie");
    expect(say("t3-tasche", 1, "Du musst zum Fundbüro gehen.").best).toBe(false);
    expect(say("t3-fieber", 2, "Sie sollten ins Krankenhaus gehen.").note).toContain("du");
    expect(say("t3-fieber", 2, "Geh ins Krankenhaus.")).toMatchObject({ best: true, note: null });
    expect(say("t20-feuer", 0, "Natürlich kenne ich dich noch!")).toMatchObject({ best: true });
  });

  it("read: walking to the goal first time is best, after a wrong scene good", () => {
    const s = newGame("T", "student");
    s.level = 21;
    startGo(s, "t3-zug", false);
    expect(activeGoes(s, 3)).toEqual(["t3-zug"]);
    expect(tryGoal(s, "t3-zug", "r3-a1")).toEqual({
      right: true,
      tier: "best",
    });
    startGo(s, "t3-tasche", false);
    expect(tryGoal(s, "t3-tasche", "r3-b1").right).toBe(false);
    expect(tryGoal(s, "t3-tasche", "r3-b5")).toEqual({
      right: true,
      tier: "good",
    });
    startGo(s, "t3-fieber", true); // looked at the Chinese
    expect(tryGoal(s, "t3-fieber", "r3-d6").tier).toBe("good");
  });

  it("fight: 3 wins in the scene finish it at 下档; finished troubles leave the scene", () => {
    const s = newGame("T", "student");
    s.level = 5;
    expect(troublesIn(s, "r1-c2").map((t) => t.id)).toEqual(["t1-emma"]);
    startFight(s, "t1-emma");
    expect(noteWins(s, "r1-c3", 3)).toEqual([]);
    expect(noteWins(s, "r1-c2", 2)).toEqual([]);
    expect(noteWins(s, "r1-c2", 1).map((t) => t.id)).toEqual(["t1-emma"]);
    const gold = s.gold;
    const r = finishSolve(s, "t1-emma", "low");
    expect(r.gold).toBeGreaterThan(0);
    expect(s.gold).toBe(gold + r.gold);
    expect(troublesIn(s, "r1-c2")).toEqual([]);
  });

  it("a trouble waits for its level", () => {
    const s = newGame("T", "student");
    s.level = 1;
    expect(troublesIn(s, "r1-a6")).toEqual([]);
    s.level = 2;
    expect(troublesIn(s, "r1-a6")).toHaveLength(1);
  });

  it("rewards: best = iron chest + consumable, errand best = purple gear, clue best = chest, later = gold", () => {
    const s = newGame("T", "student");
    s.level = 12;
    expect(finishSolve(s, "t2-kaese", "best")).toMatchObject({ chest: "iron" });
    expect(finishSolve(s, "e2-konto", "best")).toMatchObject({
      gear: "purple",
    });
    expect(finishSolve(s, "e1-vhs", "good")).toMatchObject({ gear: "green" });
    expect(activateClue(s, "clue-r2-oma")).toBe(true);
    expect(activateClue(s, "clue-r2-oma")).toBe(false);
    expect(activateClue(s, "aschehof-feuer")).toBe(false); // no goal
    expect(tryGoal(s, CLUE_PREFIX + "clue-r2-oma", "r2-c6").tier).toBe("best");
    expect(finishSolve(s, CLUE_PREFIX + "clue-r2-oma", "best")).toMatchObject({
      chest: "iron",
      gold: 0,
    });
  });

  it("favours: discount where you stand (buying only), soup each hour, shortcuts one way when paid", () => {
    const s = newGame("T", "student");
    s.level = 15;
    s.region = 2;
    const it = makeItem(() => 0.5, 15, "green");
    const full = price(s, it);
    grantFavor(s, "r2-pulli", "half");
    expect(shopFactor(s)).toBeCloseTo(0.95);
    grantFavor(s, "r2-pulli", "full");
    expect(shopFactor(s)).toBeCloseTo(0.9);
    expect(price(s, it)).toBeLessThan(full);
    grantFavor(s, "r2-pulli", "half"); // never downgraded
    expect(shopFactor(s)).toBeCloseTo(0.9);
    s.region = 3;
    expect(shopFactor(s)).toBe(1);
    grantFavor(s, "r2-fahrrad", "half");
    expect(shortcutsFrom(s, "r2-feuer").map((x) => x.to)).toEqual(["r2-d1"]);
    expect(shortcutsFrom(s, "r2-d1")).toEqual([]);
    grantFavor(s, "r2-fahrrad", "full");
    expect(shortcutsFrom(s, "r2-d1").map((x) => x.to)).toEqual(["r2-feuer"]);
    s.hp = 1;
    expect(takeSoup(s)).toBe(0); // not won over yet
    grantFavor(s, "r1-suppe", "full");
    expect(takeSoup(s)).toBeGreaterThan(0);
    expect(takeSoup(s)).toBe(0); // once an hour
  });

  it("form fields: real formats pass, wrong ones get a Chinese hint, notice content is checked", () => {
    const vhs = ERRANDS[0].form.fields;
    const good = [
      "241-03",
      "Wang",
      "Lin",
      "05.03.2001",
      "Lindenstraße 5",
      "60311",
      "Frankfurt",
      "0151 2345678",
    ];
    vhs.forEach((f, i) => expect(checkField(f, good[i]), f.de).toBeNull());
    expect(checkField(vhs[0], "241-04")).toContain("241-03");
    expect(checkField(vhs[3], "2001-03-05")).toContain("日.月.年");
    expect(checkField(vhs[3], "31.02.2001")).not.toBeNull();
    expect(checkField(vhs[1], "wang")).toContain("大写");
    expect(checkField(vhs[5], "6031")).not.toBeNull();
    const konto = ERRANDS[1].form.fields;
    const good2 = [
      "Wang",
      "Lin",
      "5.3.2001",
      "chinesisch",
      "Am Markt 3",
      "60311 Frankfurt",
      "Studentin",
      "lin@mail.de",
    ];
    konto.forEach((f, i) => expect(checkField(f, good2[i]), f.de).toBeNull());
    expect(checkField(konto[6], "Lehrer")).toContain("Student");
    expect(checkField(konto[3], "China")).not.toBeNull();
    const fg = ERRANDS[2].form.fields;
    const good3 = [
      "Wang",
      "Lin",
      "01.12.2026",
      "Hamburg Hbf",
      "ICE 578",
      "70",
      "89,90",
      "DE89 3704 0044 0532 0130 00",
    ];
    fg.forEach((f, i) => expect(checkField(f, good3[i]), f.de).toBeNull());
    expect(checkField(fg[5], "60")).toContain("70");
  });
});
