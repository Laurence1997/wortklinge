// 用德语解决问题 (游戏设计 十一, 2026-12-04): the modal pages of a 麻烦事 (写 / 读) and an 办事 (读 → 填表 → 窗口).
// Panels hosts them (panel name 'solve'); the controller pays out (Controller.solveFinish).

import { h, umlautButtons, autoGrow } from "./dom";
import { pxIcon } from "./pixelIcons";
import { lineKeys, saidLine, talkLog, type TalkRow } from "./saidLine";
import {
  answerTalk,
  checkField,
  startTalk,
  talkLine,
  talkOver,
  talkPlus,
  talkTier,
  TIER_ZH,
  type TalkAnswer,
  type Tier,
  type TalkRun,
} from "../core/solve";
import type { Settings } from "../core/state";
import type { Errand, SolveDoc, Trouble } from "../data/solve";

export type SolveView =
  | { kind: "talk"; t: Trouble; run: TalkRun; hold: boolean }
  | { kind: "read"; t: Trouble; zh: boolean }
  | {
      kind: "errand";
      e: Errand;
      step: "read" | "form" | "talk";
      zh: boolean;
      qi: number;
      qWrong: string | null;
      values: string[];
      errs: Array<string | null>;
      run?: TalkRun;
      hold: boolean;
    };

export interface SolveCtx {
  render: () => void;
  close: () => void;
  level: number;
  settings: Settings;
  speak: (de: string, onEnd?: () => void) => void;
  /** A trouble's talk or an errand ended: the tier, and how many lines used the region's grammar. */
  finish: (id: string, tier: Tier, plus: number) => void;
  /** 读: start walking (zh = the Chinese was looked at). */
  go: (id: string, zh: boolean) => void;
}

export function solveTitle(v: SolveView): string {
  if (v.kind === "errand") return `办事 · ${v.e.title}`;
  return `${v.kind === "talk" ? "写" : "读"} · ${v.t.title}`;
}

function docBox(
  d: SolveDoc,
  zh: boolean,
  toggle: (() => void) | null,
  speak?: (de: string) => void,
): HTMLElement {
  return h(
    "div.solve-doc",
    h("div.small.muted", d.kind),
    h("div.solve-doc-title", d.title),
    ...d.de.map((line, i) =>
      h(
        "div.solve-doc-line",
        line,
        zh ? h("div.small.muted", d.zh[i] ?? "") : "",
      ),
    ),
    h(
      "div.row",
      { style: "gap:6px;margin-top:6px" },
      speak
        ? h(
            "button.btn.ghost.tiny",
            { onclick: () => speak(d.de.join(" ")) },
            pxIcon("sound"),
            "听一遍",
          )
        : "",
      toggle && !zh
        ? h(
            "button.btn.ghost.tiny",
            { onclick: toggle, title: "看中文结果降一档（上 → 中）" },
            "看中文（结果降一档）",
          )
        : "",
    ),
  );
}

function enterButton(label: string, act: () => void): HTMLButtonElement {
  const b = h(
    "button.btn.primary.duel-next",
    { onclick: act },
    label,
  ) as HTMLButtonElement;
  b.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      b.click();
    }
  });
  return b;
}

/** What there is to say about an answer, under it. */
function answerNotes(a: TalkAnswer): string[] {
  if (!a.ok) return [`没说到点上（${a.line.ask}）`, `可以这么说：${a.line.model}`];
  const out: string[] = [];
  if (a.note) out.push(`听懂了。小错：${a.note}`);
  else if (!a.best) out.push(`听懂了。平常会说：${a.line.model}`);
  if (a.plus) out.push("用上了本区语法");
  return out;
}

/** The talk page (trouble 写 and errand 窗口): a chat, one line at a time; a miss shows a right answer and comes again. */
function talkBody(
  run: TalkRun,
  who: string,
  hold: boolean,
  setHold: (v: boolean) => void,
  ctx: SolveCtx,
  done: (tier: Tier, plus: number) => void,
  thanks?: [string, string],
): HTMLElement {
  const name = who.split("（")[0];
  const wrap = h("div");
  if (!run.log.length)
    wrap.append(
      h(
        "p.small.muted",
        `${run.lines.length} 句 · 按意思判，写错不罚。写得像平时说话就是最好的结果。`,
      ),
    );
  wrap.append(
    talkLog(
      run.log.flatMap((a): TalkRow[] => [
        { who: name, de: a.line.de, zh: a.line.zh },
        {
          who: "你",
          de: a.input || "……",
          me: true,
          mark: a.ok,
          notes: answerNotes(a),
        },
      ]),
    ),
  );
  if (talkOver(run)) {
    const tier = talkTier(run);
    const plus = talkPlus(run);
    // The region's grammar, for the lines that could have had it.
    const more = run.lines.filter((l, i) => l.plusModel && !run.said[i]?.plus);
    wrap.append(
      h(
        "h3",
        `结果：${TIER_ZH[tier]}档${plus ? ` · 本区语法 ${plus} 句` : ""}`,
      ),
    );
    if (thanks)
      wrap.append(
        h("div.ml-talk-npc", `${name}：「${thanks[0]}」`),
        h("div.small.muted", thanks[1]),
      );
    if (more.length)
      wrap.append(
        h("div.small", "用本区的语法还可以这么说："),
        ...more.map((x) => h("div.small.muted", `· ${x.plusModel}`)),
      );
    wrap.append(
      h(
        "div.row.talk-go",
        enterButton("收下 ↵", () => done(tier, plus)),
      ),
    );
    return wrap;
  }
  if (hold) {
    wrap.append(
      h(
        "div.row.talk-go",
        enterButton("下一句 ↵", () => setHold(false)),
      ),
    );
    return wrap;
  }
  const line = talkLine(run)!;
  // What you want to say stands there once their line can be read: first listen, then answer.
  const ask = h("div.prompt", { hidden: true }, h("span", line.ask));
  const said = saidLine(line.de, line.zh, {
    level: ctx.level,
    settings: ctx.settings,
    speak: ctx.speak,
    onShown: () => (ask.hidden = false),
  });
  wrap.append(h("div.prompt", h("span", `${name}：`)), said.el, ask);
  const input = h("textarea.duel", {
    rows: 2,
    autocomplete: "off",
    spellcheck: "false",
    placeholder: "用德语回答（Enter 交，Shift + Enter 换行）",
    style:
      "width:100%;box-sizing:border-box;font-size:18px;line-height:1.5;resize:vertical",
  }) as HTMLTextAreaElement;
  autoGrow(input);
  lineKeys(input, said);
  const send = (v: string) => {
    answerTalk(run, v);
    setHold(!run.log[run.log.length - 1].ok && !talkOver(run));
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      e.stopPropagation();
      if (input.value.trim()) send(input.value.replace(/\s*\n\s*/g, " "));
    }
  });
  wrap.append(
    input,
    h(
      "div.typing",
      umlautButtons(input),
      h(
        "button.btn.primary",
        {
          onclick: () =>
            input.value.trim() && send(input.value.replace(/\s*\n\s*/g, " ")),
        },
        "交 ↵",
      ),
      h("button.btn", { onclick: () => send("") }, "不会"),
    ),
  );
  return wrap;
}

export function solveBody(v: SolveView, ctx: SolveCtx): HTMLElement {
  if (v.kind === "talk") {
    return h(
      "div",
      h("p", v.t.intro),
      talkBody(
        v.run,
        v.t.who,
        v.hold,
        (x) => ((v.hold = x), ctx.render()),
        ctx,
        (tier, plus) => ctx.finish(v.t.id, tier, plus),
        v.t.thanks,
      ),
    );
  }
  if (v.kind === "read") {
    return h(
      "div",
      h("p", v.t.intro),
      docBox(v.t.doc, v.zh, () => ((v.zh = true), ctx.render()), ctx.speak),
      h(
        "p.small.muted",
        "读懂了就关掉这页，在地图上自己走到你觉得对的格子，点「就是这儿」。第一次就走对、没看中文是上档；走错只会听到「不是这儿」，不扣东西，结果降一档。",
      ),
      h(
        "div.row",
        enterButton("我去找 ↵", () => ctx.go(v.t.id, v.zh)),
      ),
    );
  }
  // 办事
  const e = v.e;
  const wrap = h(
    "div",
    h("p", e.intro),
    h(
      "div.small.muted",
      `第 ${v.step === "read" ? 1 : v.step === "form" ? 2 : 3} 步 / 3：${v.step === "read" ? "看告示" : v.step === "form" ? `填表「${e.form.title}」` : `窗口：${e.who}`}`,
    ),
  );
  if (v.step === "read") {
    wrap.append(
      docBox(e.doc, v.zh, () => ((v.zh = true), ctx.render()), ctx.speak),
    );
    const q = e.qs[v.qi];
    if (v.qWrong)
      wrap.append(
        h(
          "div.feedback.no",
          h("b", `不对：告示上不是「${v.qWrong}」`),
          h("span.note", "再看一遍告示。"),
        ),
      );
    wrap.append(
      h("div.prompt", h("span", q.q)),
      h(
        "div.row",
        { style: "flex-wrap:wrap;gap:6px" },
        ...stableShuffle(q.options, q.q).map((o, i) =>
          h(
            "button.btn.ml-opt",
            {
              onclick: () => {
                if (o !== q.answer) v.qWrong = o;
                else {
                  v.qWrong = null;
                  v.qi += 1;
                  if (v.qi >= e.qs.length) v.step = "form";
                }
                ctx.render();
              },
            },
            `${i + 1}. ${o}`,
          ),
        ),
      ),
    );
    return wrap;
  }
  if (v.step === "form") {
    wrap.append(
      h(
        "p.small.muted",
        "照真实表格填。可以填你自己的信息，也可以编一个；只查格式，和告示有关的格子要和告示对得上。填错的格子会出中文提示。",
      ),
    );
    const form = h("div.solve-form");
    const inputs: HTMLInputElement[] = [];
    e.form.fields.forEach((f, i) => {
      const inp = h("input.solve-field", {
        type: "text",
        autocomplete: "off",
        spellcheck: "false",
        value: v.values[i] ?? "",
        placeholder: f.ph ?? "",
      }) as HTMLInputElement;
      inp.addEventListener("input", () => (v.values[i] = inp.value));
      inp.addEventListener("keydown", (ev) => {
        ev.stopPropagation();
        if (ev.key === "Enter" && !ev.isComposing) {
          ev.preventDefault();
          if (i + 1 < inputs.length) inputs[i + 1].focus();
          else submit();
        }
      });
      inputs.push(inp);
      const err = v.errs[i];
      form.append(
        h(
          `label.solve-row${err ? ".bad" : ""}`,
          h("span.solve-label", f.de),
          inp,
          err ? h("span.solve-err", `${f.zh}：${err}`) : "",
        ),
      );
    });
    const submit = () => {
      inputs.forEach((inp, i) => (v.values[i] = inp.value));
      v.errs = e.form.fields.map((f, i) => checkField(f, v.values[i] ?? ""));
      if (v.errs.every((x) => !x)) {
        v.step = "talk";
        v.run = startTalk(e);
        v.hold = false;
      }
      ctx.render();
    };
    wrap.append(
      h("div.solve-doc-title", e.form.title),
      form,
      h("div.row", h("button.btn.primary", { onclick: submit }, "交表 ↵")),
    );
    window.setTimeout(
      () =>
        (inputs.find((x, i) => v.errs[i] || !x.value) ?? inputs[0])?.focus(),
      0,
    );
    return wrap;
  }
  const run = v.run!;
  wrap.append(
    talkBody(
      run,
      e.who,
      v.hold,
      (x) => ((v.hold = x), ctx.render()),
      ctx,
      (tier, plus) => ctx.finish(e.id, v.zh ? "good" : tier, plus),
    ),
  );
  return wrap;
}

/** The data lists the right answer first; show the options in an order fixed per question (a hash, so a redraw or
 *  a wrong click never reshuffles them). */
function stableShuffle(options: string[], seed: string): string[] {
  const hash = (t: string) => {
    let x = 2166136261;
    for (let i = 0; i < t.length; i++) x = Math.imul(x ^ t.charCodeAt(i), 16777619);
    return x >>> 0;
  };
  return [...options].sort((a, b) => hash(seed + a) - hash(seed + b));
}
