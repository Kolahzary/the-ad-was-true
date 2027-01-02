// The gears at the gate: the board, the hand of the player, the lever, the cards and the list of levels.
import {
  $,
  figures,
  fonts,
  frames,
  keep,
  levelList,
  makeBits,
  saved,
  settle,
  show,
  starRow,
  t,
  type Chapter,
} from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";
import { advice, notYet } from "./bulb";
import { begin, FOES, HEARTS, STEP, step, type Device, type Fight } from "./fight";
import { boardOf, chapters, gearsOf, keyOf, levels, sitting, type Level } from "./levels";
import { allOf, fits, obstacle, RADIUS, run, type Board, type Gear, type Kind, type Run } from "./rules";
import { groups, place, scene, sign, type Box } from "./scene";
import { air, play, wake } from "./sound";
import { arrow, axle, belt, LOOKS, wheel, type Look } from "./wheel";
import { farmersIn, NAME, idle, running, trouble, waiting, whyLost } from "./words";

/* ---------- state ---------- */
type Mode = "menu" | "build" | "fight" | "over" | "pause" | "ad";
interface Save {
  /** Stars, 1 to 3. */
  done: Record<string, number>;
  seen: boolean;
  as?: Record<string, string>;
  /** The machine that was left on the board of a level, as in levels.ts. */
  left?: Record<string, string>;
}
interface Held {
  /** The finger, -1 for the keys. */
  id: number;
  kind: Kind;
  x: number;
  y: number;
  /** The peg it would sit on, -1 for none. */
  at: number;
  /** How far above the finger it hangs. */
  lift: number;
  /** From the finger to the middle of it, if it was taken off the board: it goes as far as the finger goes. */
  off: [number, number];
}
const KINDS: Kind[] = ["small", "big", "double"],
  WORD: Record<Kind, string> = { small: "small gear", big: "big gear", double: "double gear" },
  WHY = {
    edge: "It doesn't fit there: too close to the edge.",
    stone: "It doesn't fit there: the stone is in the way.",
    gear: "It doesn't fit there: another gear is in the way.",
  };
let save: Save = { done: {}, seen: false },
  level: Level = levels[0],
  b: Board = boardOf(level),
  mine: Gear[] = [],
  r: Run = run(b, mine),
  f: Fight = begin(level.foes, []),
  devices: Device[] = [],
  /** The machine as it was when the lever was pulled. */
  first: Gear[] = [],
  mode: Mode = "menu",
  was: Mode = "build",
  held: Held | null = null,
  /** The most gears that were on the board in this fight. */
  most = 0,
  time = 0,
  late = 0,
  /** How far the crank has turned. */
  theta = 0,
  tooth = 0,
  bang = 9,
  /** Since the machine got stuck, for the shaking. */
  crunch = 9,
  fast = false,
  mood: "calm" | "glad" | "sad" = "calm",
  tip: Gear | null = null,
  /** Gears that are in the way of the tip. */
  away: number[] = [],
  after: (() => void) | null = null,
  wait = 0,
  adT = 0,
  adStep = 0,
  finger: [number, number] | null = null;
const store = () => keep("gears", JSON.stringify(save)),
  /** Remembers what stands on the board. In a fight that is the machine from before the lever. */
  remember = () => {
    if (mode !== "build") return;
    const key = keyOf(b, mine);
    if (key === (save.left?.[level.id] ?? "")) return;
    save.left = { ...save.left, [level.id]: key };
    if (!key) delete save.left[level.id];
    store();
  },
  bits = makeBits();

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  size_ = { w: 1, h: 1, dpr: 1 },
  PLATE = 27;
let u = 20,
  ox = 0,
  oy = 0,
  view: Box = { x: 0, y: 0, w: 1, h: 1 };
const size = () => {
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    { w, h } = { w: innerWidth, h: innerHeight },
    flat = h < 540 && w > h,
    left = flat ? Math.round(w * 0.56) : 0;
  size_.dpr = between.dots();
  size_.w = w;
  size_.h = h;
  cv.width = Math.round(w * size_.dpr);
  cv.height = Math.round(h * size_.dpr);
  document.body.classList.toggle("flat", flat);
  document.body.style.setProperty("--left", `${left}px`);
  if (mode === "menu") return;
  const top = px("--sat") + 6 + (mode === "ad" ? 112 : $("hud").offsetHeight + 6),
    low = h - px("--sab") - (mode === "ad" ? 12 : $("panel").offsetHeight + 14);
  if (flat) {
    u = Math.min((left - 18) / (b.w + 0.4), (h - PLATE - 14) / (b.h + 0.4));
    ox = (left - b.w * u) / 2;
    oy = PLATE + (h - PLATE - b.h * u) / 2 + 2;
    view = { x: left + 6, y: top, w: w - left - 14, h: Math.max(70, low - top) };
  } else {
    const wide = Math.min(w - 12, 560);
    u = Math.min((wide - 8) / (b.w + 0.2), (low - top - PLATE - 112) / (b.h + 0.4));
    const bh = b.h * u + 12 + PLATE,
      sh = Math.min(210, low - top - bh - 6),
      gap = Math.max(0, (low - top - bh - 6 - sh) / 2);
    view = { x: (w - wide) / 2, y: top + gap, w: wide, h: sh };
    ox = (w - b.w * u) / 2;
    oy = top + gap + sh + 6 + PLATE + 6;
  }
  const e = $("fast").style;
  e.left = `${view.x + view.w - 54}px`;
  e.top = `${view.y + 6}px`;
};
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
  show("fast", mode === "fight");
};
const say = (w: string) => {
  if ($("say").textContent !== w) $("say").textContent = w;
};
const X = (at: number) => ox + b.pegs[at].x * u,
  Y = (at: number) => oy + b.pegs[at].y * u;

/* ---------- the machine ---------- */
const left = (k: Kind) => b.box[k] - mine.filter((q) => q.kind === k).length - (held?.kind === k ? 1 : 0);
/** What sits on the board, with the gear in the hand where it would go. */
const here = (): Gear[] => (held && held.at >= 0 ? [...mine, { kind: held.kind, at: held.at }] : mine);
const count = () => {
  r = run(b, here());
};
const icons = new Map<Kind, string>();
const icon = (k: Kind) => {
  if (!icons.has(k)) {
    const c = document.createElement("canvas");
    c.width = c.height = 140;
    const e = c.getContext("2d")!;
    e.translate(70, 70);
    e.scale(k === "small" ? 34 : 21, k === "small" ? 34 : 21);
    gear(e, k, 0, 1, k === "small" ? LOOKS.small : LOOKS.big);
    icons.set(k, c.toDataURL());
  }
  return icons.get(k)!;
};
const tray = () => {
  const l = KINDS.filter((k) => b.box[k]);
  if ($("slots").dataset.for !== level.id) {
    $("slots").dataset.for = level.id;
    $("slots").innerHTML = l
      .map((k) => `<button data-kind="${k}"><img alt="" src="${icon(k)}"><b></b></button>`)
      .join("");
  }
  [...$("slots").children].forEach((e, i) => {
    const n = left(l[i]);
    e.querySelector("b")!.textContent = figures(n);
    e.classList.toggle("none", !n && held?.kind !== l[i]);
    e.classList.toggle("held", held?.kind === l[i]);
    e.setAttribute("aria-label", t("{gear}, {n} left", { gear: t(WORD[l[i]]), n }));
  });
  const stop = mode === "fight" || (mode === "pause" && was === "fight");
  $("lever").textContent = t(stop ? "Stop" : "Pull");
  $("lever").classList.toggle("stop", stop);
};
/** How far from the finger a peg may be, in steps of the board. */
const REACH = 1.75;
/** The nearest peg on which the gear in the hand can sit. */
const snap = (h: Held) => {
  const x = (h.x - ox) / u,
    y = (h.y - h.lift - oy) / u,
    all = allOf(b, mine);
  let at = -1,
    best = REACH;
  b.pegs.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < best && fits(b, all, { kind: h.kind, at: i })) {
      best = d;
      at = i;
    }
  });
  return at;
};

/* ---------- the fight ---------- */
const start = (id: string, empty = false) => {
  level = levels.find((l) => l.id === id) ?? levels[0];
  b = boardOf(level);
  devices = b.ends.map((e) => e.name);
  mine = empty ? [] : sitting(b, save.left?.[level.id] ?? "");
  first = [];
  theta = 0;
  $("name").textContent = `${figures(list.label(level.id))} ${t(level.name)}`;
  between.played(t(level.name), level.id);
  build();
  remember();
};
/** The lever was pulled and this machine didn't run: from then on it is said what is still wrong with it. */
let pulled = false;
/** Why the lever does nothing. Nothing, if it does. */
const jammed = () => {
  const no = trouble(b, r);
  if (no || r.drive.some((v) => v)) return no;
  const wrong = r.ends.indexOf("wrong");
  return wrong >= 0
    ? t("The {thing} only winds the other way round. One gear more or less turns it.", {
        thing: t(NAME[b.ends[wrong].name]),
      })
    : idle(b, r, false);
};
/** Before the lever: the horde waits, and everything can be moved. */
const build = (keepSaying = false) => {
  mode = "build";
  pulled = false;
  f = begin(level.foes, devices);
  held = tip = null;
  away = [];
  after = null;
  mood = "calm";
  bang = crunch = 9;
  air.fight = false;
  count();
  only("hud", "panel");
  if (!keepSaying) say(t(level.say));
  $("sub").textContent = t("Third star: up to {n} gears", { n: level.few });
  tray();
  size();
};
const pull = () => {
  if (mode === "fight") {
    play("lever");
    mine = first.slice();
    between.tried(level.id);
    build(true);
    say(t("Everybody back to where they were. Change what you like."));
    return;
  }
  if (mode !== "build") return;
  drop();
  play("lever");
  const no = jammed();
  if (no) {
    crunch = 0;
    if (r.stuck.length || r.heavy.length) play("crunch");
    pulled = true;
    say(no);
    return;
  }
  first = mine.slice();
  most = mine.length;
  mode = "fight";
  late = 0;
  air.fight = true;
  tip = null;
  away = [];
  show("fast", true);
  say(running(level, b, r));
  tray();
};
const over = () => {
  drop();
  mode = "over";
  show("fast", false);
  air.fight = false;
  const won = f.over === "won";
  mood = won ? "glad" : "sad";
  play(won ? "won" : "lost");
  wait = won ? 1 : 0.9;
  if (!won) {
    between.lost();
    after = () => {
      card(
        `<h2>${t(f.why === "gate" ? "They broke the gate" : f.why === "in" ? "They are inside" : "The poor farmers")}</h2><p>${whyLost(b, r, f)}</p><button class="go" id="ag">${t("Change the machine")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`,
        true,
      );
      $("ag").onclick = () => {
        mine = first.slice();
        between.tried(level.id);
        build();
      };
      $("lv").onclick = () => menu();
      settle($("card"));
    };
    return;
  }
  const whole = f.hearts === HEARTS,
    few = most <= level.few,
    inside = farmersIn(level),
    n = 1 + +whole + +few,
    { gate, ground } = place(view);
  for (let i = 0; i < 4; i++)
    bits.burst(
      gate + (i * view.w) / 6,
      ground - 40,
      14,
      ["#ffd23f", "#fff", "#7fc48a", "#59b7ee"],
      170,
      260,
      4,
      0.9,
      1,
    );
  save.done[level.id] = Math.max(save.done[level.id] || 0, n);
  markWon(save, level.id);
  store();
  const i = levels.indexOf(level),
    to = levels[i + 1],
    hits = HEARTS - f.hearts,
    says = [
      inside,
      whole
        ? t("Nobody touched the gate.")
        : t(
            hits === 1
              ? "The gate was hit {n} time. The second star is for none."
              : "The gate was hit {n} times. The second star is for none.",
            { n: hits },
          ),
      t(
        few
          ? "{n} gears, and {few} were allowed for the third star."
          : "{n} gears. The third star is for {few} or fewer.",
        { n: most, few: level.few },
      ),
    ];
  after = () => {
    card(
      `<div class="st big">${starRow(n)}</div><h2>${t("The gate holds!")}</h2><ul>${says.map((s) => (s ? `<li>${s}</li>` : "")).join("")}</ul>${to ? "" : `<p>${t("That was the last one. They went home, and they have started to build a machine of their own.")}</p>`}<button class="go" id="nx">${t(to ? "Next" : "Levels")}</button><div class="two"><button id="ag">${t("Again")}</button>${to ? `<button id="lv">${t("Levels")}</button>` : ""}</div>`,
      true,
    );
    $("nx").onclick = () => (to ? start(to.id) : menu());
    $("ag").onclick = () => {
      mine = first.slice();
      build();
    };
    if (to) $("lv").onclick = () => menu();
    settle($("card"));
  };
};
const card = (html: string, low = false) => {
  const c = $("card");
  c.innerHTML = html;
  c.classList.toggle("low", low);
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const fightOn = (dt: number) => {
  /* whoever turns the crank waits while a gear is in the hand */
  const runs = !held && !r.stuck.length && !r.heavy.length,
    drive = runs ? r.drive : r.drive.map(() => 0);
  if (runs) {
    theta += dt * Math.PI;
    if (theta - tooth > 0.52) {
      tooth = theta;
      play("click");
    }
  }
  late += dt;
  while (late >= STEP && !f.over) {
    late -= STEP;
    for (const e of step(f, devices, drive)) {
      const { gate, ground, step: pace, k } = place(view),
        w = "who" in e && e.who >= 0 ? f.all[e.who] : null,
        x = gate + 13 * k + (w ? w.x : 0) * pace,
        y = ground - 14 * k;
      if (e.what === "arrow") play("arrow");
      else if (e.what === "hit") {
        play("hit");
        bits.burst(x, y, 6, ["#fff", "#ffd23f"], 90, 200, 2.5, 0.35);
      } else if (e.what === "ping") {
        play("ping");
        bits.burst(x - 8, y, 5, ["#dfe8f2", "#aeb9c6"], 110, 300, 2, 0.3);
      } else if (e.what === "blow") {
        play(e.down ? "blow" : "clonk");
        if (e.down) bits.burst(x, ground, 12, ["#d8b884", "#fff3d6", "#ffd23f"], 130, 300, 3.5, 0.45);
        else if (w) {
          bits.burst(x, y - 8, 4, ["#dfe8f2"], 80, 300, 2, 0.3);
          if (w.kind !== "runner")
            say(
              t("The blow was too weak: {force}. It takes {need}.", {
                force: `×${short(e.force)}`,
                need: `×${FOES[w.kind].force}`,
              }),
            );
        }
      } else if (e.what === "bang") {
        play("bang");
        bang = 0;
        bits.burst(gate, ground - 20, 6, ["#c8b9a2", "#8b5a34"], 90, 300, 3, 0.4);
      } else play("in");
    }
  }
  if (f.over) over();
  else if (!held) {
    const w = waiting(b, r, f);
    if (w) say(w);
  }
};
/** 0.2 in the language of the page. */
const comma = (n: number) => `${n}`.replace(".", t("."));
const short = (n: number) => (n < 0.2 ? "⅑" : n < 0.9 ? "⅓" : `${Math.round(n)}`);

/* ---------- the hand ---------- */
/** Why the gear in the hand can't sit on the peg under it. Nothing, if there is no peg, or the finger is beside the board. */
const refused = (h: Held) => {
  const x = (h.x - ox) / u,
    y = (h.y - h.lift - oy) / u,
    far = (p: { x: number; y: number }) => Math.hypot(p.x - x, p.y - y),
    at = b.pegs.reduce((best, p, i) => (far(p) < far(b.pegs[best]) ? i : best), 0);
  /* on the board a gear goes to any peg in reach, so it also says why there is none. Over its edge somebody is on the way to the box */
  if (far(b.pegs[at]) > (x < 0 || y < 0 || x > b.w || y > b.h ? 1 : REACH)) return "";
  return t(WHY[obstacle(b, allOf(b, mine), { kind: h.kind, at }) || "gear"]);
};
const lay = () => {
  if (!held) return;
  const no = held.at < 0 && refused(held);
  if (held.at >= 0) {
    mine.push({ kind: held.kind, at: held.at });
    play("put");
    most = Math.max(most, mine.length);
    if (tip && tip.at === held.at) tip = null;
  } else play(no ? "no" : "tap");
  held = null;
  away = [];
  count();
  tray();
  remember();
  changed();
  if (no) say(no);
};
/** After a change the sentence has to fit what is there now. */
const changed = () => {
  /* the bulb still waits for its gear: then its sentence stays, but only its own */
  if (mode === "build" && !(tip && $("say").textContent === advised)) say((pulled && jammed()) || t(level.say));
  if (mode !== "fight") return;
  if (trouble(b, r)) {
    crunch = 0;
    play("crunch");
  }
  say(running(level, b, r));
};
/** Lets go without putting it down. */
const drop = () => {
  if (!held) return;
  held = null;
  count();
  tray();
  remember();
};
const canMove = () => mode === "build" || mode === "fight";
const take = (kind: Kind, id: number, x: number, y: number, lift: number): Held => {
  const h: Held = { id, kind, x, y, at: -1, lift, off: [0, 0] };
  h.at = snap(h);
  held = h;
  play("take");
  count();
  tray();
  return h;
};
/** Above a finger, right under a mouse. */
const liftOf = (e: PointerEvent) => (e.pointerType === "touch" ? 46 : 0);
$("slots").addEventListener("pointerdown", (e) => {
  wake();
  const k = (e.target as HTMLElement).closest("button")?.dataset.kind as Kind | undefined;
  if (!k || !canMove() || held) return;
  if (left(k) < 1) {
    play("no");
    say(t("No {gear} left. You can take one off the board.", { gear: t(WORD[k]) }));
    return;
  }
  take(k, e.pointerId, e.clientX, e.clientY, liftOf(e));
});
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode === "over" && after) {
    wait = 0;
    return;
  }
  if (!canMove() || held) return;
  const x = (e.clientX - ox) / u,
    y = (e.clientY - oy) / u;
  let i = -1,
    best = 99;
  mine.forEach((q, k) => {
    const d = Math.hypot(b.pegs[q.at].x - x, b.pegs[q.at].y - y);
    if (d < (q.kind === "small" ? 1.3 : 3) && d < best) {
      best = d;
      i = k;
    }
  });
  if (i < 0) {
    const fixed = [...b.cranks, ...b.rusty].some(
      (q) => Math.hypot(b.pegs[q.at].x - x, b.pegs[q.at].y - y) < RADIUS[q.kind],
    );
    if (fixed) {
      play("no");
      say(t("That one sits fast."));
    }
    return;
  }
  const [q] = mine.splice(i, 1);
  /* it stays where it is until the finger really moves */
  const h = take(q.kind, e.pointerId, X(q.at), Y(q.at), 0);
  h.off = [h.x - e.clientX, h.y - e.clientY];
  h.at = q.at;
  grip = [e.clientX, e.clientY];
  count();
});
let grip: [number, number] | null = null;
addEventListener("pointermove", (e) => {
  if (!held || e.pointerId !== held.id) return;
  if (grip && Math.hypot(e.clientX - grip[0], e.clientY - grip[1]) < 8) return;
  grip = null;
  held.x = e.clientX + held.off[0];
  held.y = e.clientY + held.off[1];
  const at = snap(held);
  if (at === held.at) return;
  held.at = at;
  count();
});
const letGo = (e: PointerEvent) => {
  if (!held || e.pointerId !== held.id) return;
  grip = null;
  lay();
};
addEventListener("pointerup", letGo);
addEventListener("pointercancel", letGo);

/** What the bulb said last. */
let advised = "";
/** The bulb: the next gear of a machine that wins, or the one that is in its way. */
const hint = () => {
  if (!canMove()) return;
  drop();
  play("hint");
  const q = advice(level, b, mine, mode === "fight" ? f : null);
  tip = q.next;
  away = q.away.map((g) => g.at);
  if (q.next) say(t("A {gear} would do well here.", { gear: t(WORD[q.next.kind]) }));
  else if (away.length) say(t(q.first ? "Take the marked one away first." : "Take the marked one away, then it runs."));
  else if (mode === "build")
    say(
      t(
        level.then
          ? "Good to begin with. Pull, and ask me again in the middle of the fight."
          : "This one is ready. Pull the lever!",
      ),
    );
  else say(notYet(level, q.nth, f) || t("Leave it as it is now."));
  advised = $("say").textContent;
};

/* ---------- the list ---------- */
/** So many levels there were in the beginning. */
const OLD = 15;
const table = Object.fromEntries(levels.map((l) => [l.id, { name: l.name }])),
  list = levelList(
    chapters.map((c, i): Chapter => ({
      id: `${i + 1}`,
      title: c.title,
      blurb: c.blurb,
      levels: c.levels.map((l) => l.id),
    })),
    table,
    () => save.done,
    null,
    (id) => {
      wake();
      start(id);
    },
  );
const menu = () => {
  held = null;
  after = null;
  mode = "menu";
  air.fight = false;
  only("menu");
  list.paint();
  /* somebody who had done them all before there were more */
  if (levels.slice(0, OLD).every((l) => save.done[l.id]) && !levels.slice(OLD).some((l) => save.done[l.id]))
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new levels are waiting!", { n: levels.length - OLD })}<br>`);
  const next = levels.find((l) => !save.done[l.id]);
  if (next) document.querySelector(`#chapters [data-id="${next.id}"]`)?.classList.add("next");
  tellUpdated(save, $("chapters"));
};
const pause = () => {
  if (!canMove()) return;
  drop();
  was = mode;
  mode = "pause";
  show("fast", false);
  const has = (d: Device) => devices.includes(d),
    about = [
      t("What touches, turns, and always the other way round."),
      t("A small gear on an axle is quick, a big one is three times slower and three times as strong."),
      b.belts.length && t("A belt: both of its wheels turn the same way, and equally fast."),
      has("bow") && t("The bow: one arrow for every turn. A raider takes two, a shield none, a giant twelve."),
      has("hammer") &&
        t("The hammer: {one} for a raider, {three} for a shield, {nine} for a giant.", {
          one: "×1",
          three: "×3",
          nine: "×9",
        }),
      has("door") && t("The door: up to the right, down to the left. Who stands before an open one gets in."),
    ];
  card(
    `<h2>${t(level.name)}</h2><ul>${about.map((s) => (s ? `<li>${s}</li>` : "")).join("")}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Empty the board")}</button><button id="lv">${t("Levels")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(level.id, true);
  $("lv").onclick = () => menu();
};
const resume = () => {
  wake();
  show("card", false);
  mode = was;
  show("fast", mode === "fight");
  tray();
};

/* ---------- the fake ad ---------- */
const AD: Level = {
    ...levels[0],
    id: "ad",
    rows: [".........", "........", ".........", ".c....1.", ".........", "........", "........."],
    foes: [
      ["raider", 9],
      ["raider", 10],
      ["shield", 8],
      ["giant", 8],
    ],
    key: "s5,3 s4,2 s6,2 s8,2 s7,3",
  },
  AD_SAYS = ["Only 1% can build it!", "More gears = MORE POWER!", "So smart!!!", "IQ 200!", "PULL IT!"];
const startAd = () => {
  level = AD;
  b = boardOf(AD);
  devices = ["bow"];
  mine = [];
  f = begin(AD.foes, devices);
  mode = "ad";
  mood = "calm";
  held = tip = null;
  away = [];
  bang = crunch = 9;
  adT = adStep = 0;
  finger = null;
  count();
  only("ad");
  size();
  $("cap").textContent = t(AD_SAYS[0]);
};
const adTick = (dt: number) => {
  adT += dt;
  const all = gearsOf(b, AD.key),
    each = 1.05,
    n = Math.floor((adT - 1) / each),
    q = (adT - 1) / each - n;
  if (adT < 1) return;
  if (n < all.length) {
    const from = [size_.w / 2, size_.h - 30],
      e = Math.min(1, q / 0.7),
      k = e * e * (3 - 2 * e);
    finger = [from[0] + (X(all[n].at) - from[0]) * k, from[1] + (Y(all[n].at) - from[1]) * k];
    held = q < 0.72 ? { id: -2, kind: "small", x: finger[0], y: finger[1], at: -1, lift: 0, off: [0, 0] } : null;
    if (q > 0.72 && adStep === n) {
      adStep++;
      mine.push(all[n]);
      play("put");
      $("cap").textContent = t(AD_SAYS[Math.min(adStep, AD_SAYS.length - 1)]);
    }
    return;
  }
  held = finger = null;
  const late_ = adT - 1 - all.length * each;
  if (late_ > 0.6 && adStep === all.length) {
    adStep++;
    count();
    crunch = 0;
    mood = "sad";
    play("crunch");
    $("cap").textContent = t("STUCK?! Three in a ring!");
  }
  if (late_ > 1) {
    late += dt * 1.6;
    while (late >= STEP) {
      late -= STEP;
      if (step(f, devices, [0]).some((e) => e.what === "bang")) {
        bang = 0;
        play("bang");
      }
    }
  }
  if (late_ > 3.4) $("cap").textContent = t("NOOOOO!");
  if (late_ > 7) yourTurn();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  after = null;
  held = finger = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. The gears really turn, or they don't. The same gears and the same horde at every try, nothing to buy, and no luck.")}</p><button class="go" id="st">${t("Build it better")}</button><div class="two"><button id="lv">${t("Levels")}</button></div>`,
  );
  $("st").onclick = () => {
    wake();
    start(levels[0].id);
  };
  $("lv").onclick = () => menu();
};

/* ---------- a picture ---------- */
const gear = (e: CanvasRenderingContext2D, k: Kind, turn: number, way: number, look: Look) => {
  /* a gear that turns to the left has its gaps where its neighbours have their teeth */
  const half = (n: number) => (way < 0 ? Math.PI / (12 * n) : 0);
  if (k === "double") {
    wheel(e, 3, turn + half(3), LOOKS.big);
    wheel(e, 1, turn + half(1), LOOKS.small);
  } else wheel(e, RADIUS[k], turn + half(RADIUS[k]), look);
  axle(e);
};
const ringOf = (e: Device) => ({ bow: "#d9a8ff", hammer: "#ffd08a", door: "#a9e6b4" })[e];
const board_ = () => {
  const all = allOf(b, here()),
    fixed = b.cranks.length + b.rusty.length,
    ghost = held && held.at >= 0 ? all.length - 1 : -1,
    x0 = ox - 6,
    y0 = oy - 6 - PLATE;
  g.beginPath();
  g.roundRect(x0, y0, b.w * u + 12, b.h * u + 12 + PLATE, 14);
  g.fillStyle = "#6b4a35";
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = "#241a2e";
  g.stroke();
  g.beginPath();
  g.roundRect(ox, oy, b.w * u, b.h * u, 9);
  g.fillStyle = "#84603f";
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = "rgba(60,35,20,.16)";
  for (let y = 0; y < b.h; y += 3.46) g.fillRect(ox, oy + y * u, b.w * u, 1.5);
  /* the crack: where a row has a hole */
  for (const p of b.gaps) {
    g.beginPath();
    g.ellipse(ox + p.x * u, oy + p.y * u, u * 1.05, u * 1.2, 0, 0, 7);
    g.fillStyle = "#3a261b";
    g.fill();
  }
  g.restore();
  /* a rope from every plate down to its axle, a slanting one if the plate had to make room */
  const hang = plateX();
  b.ends.forEach((e, k) => {
    g.beginPath();
    g.moveTo(Math.max(hang[k] - plateW() / 2 + 8, Math.min(hang[k] + plateW() / 2 - 8, X(e.at))), oy - 4);
    g.lineTo(X(e.at), Y(e.at));
    g.lineWidth = 3;
    g.setLineDash([5, 4]);
    g.strokeStyle = ringOf(e.name);
    g.globalAlpha = 0.65;
    g.stroke();
    g.globalAlpha = 1;
    g.setLineDash([]);
  });
  b.pegs.forEach((_, i) => {
    const ok = held && fits(b, allOf(b, mine), { kind: held.kind, at: i });
    g.beginPath();
    g.arc(X(i), Y(i), ok ? u * 0.24 : u * 0.16, 0, 7);
    g.fillStyle = ok ? "#ffe7a8" : "#4a3122";
    g.fill();
  });
  for (const s of b.stones) {
    const x = ox + s.x * u,
      y = oy + s.y * u;
    g.beginPath();
    g.moveTo(x - u * 0.78, y + u * 0.1);
    g.lineTo(x - u * 0.4, y - u * 0.66);
    g.lineTo(x + u * 0.35, y - u * 0.7);
    g.lineTo(x + u * 0.8, y - u * 0.05);
    g.lineTo(x + u * 0.5, y + u * 0.68);
    g.lineTo(x - u * 0.45, y + u * 0.7);
    g.closePath();
    g.fillStyle = "#a9a299";
    g.fill();
    g.lineWidth = 2;
    g.lineJoin = "round";
    g.strokeStyle = "#4d463f";
    g.stroke();
  }
  /* the axles that wait for a gear */
  b.ends.forEach((e) => {
    if (all.some((q) => q.at === e.at)) return;
    g.beginPath();
    g.arc(X(e.at), Y(e.at), u * 0.62, 0, 7);
    g.lineWidth = u * 0.2;
    g.strokeStyle = ringOf(e.name);
    g.stroke();
  });
  const order = all.map((_, i) => i).sort((p, q) => +(all[q].kind === "double") - +(all[p].kind === "double")),
    ends = fixed + b.ends.filter((e) => e.kind).length,
    shake = crunch < 0.6 ? Math.sin(crunch * 70) * 2.4 * (1 - crunch / 0.6) : 0;
  for (const i of order) {
    const q = all[i],
      v = r.speed[i] ?? 0,
      bad = r.stuck.includes(i),
      look =
        i < b.cranks.length
          ? LOOKS.crank
          : i < fixed
            ? LOOKS.rust
            : i < ends
              ? LOOKS.end
              : q.kind === "small"
                ? LOOKS.small
                : LOOKS.big;
    g.save();
    g.translate(X(q.at) + (bad ? shake : 0), Y(q.at));
    g.scale(u, u);
    g.save();
    if (i === ghost) g.globalAlpha = 0.85;
    gear(g, q.kind, theta * v, v < 0 ? -1 : 1, look);
    g.restore();
    const R = RADIUS[q.kind];
    if (i < b.cranks.length) {
      /* the handle, and a hand on it */
      g.save();
      g.rotate(theta * v - 0.7);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(1.05, 0);
      g.lineWidth = 0.34;
      g.lineCap = "round";
      g.strokeStyle = "#3b2a22";
      g.stroke();
      g.beginPath();
      g.arc(1.05, 0, 0.36, 0, 7);
      g.fillStyle = i ? "#f7d9b8" : "#e9b48a";
      g.fill();
      g.lineWidth = 0.09;
      g.stroke();
      g.restore();
    }
    if (bad) {
      g.beginPath();
      g.arc(0, 0, R, 0, 7);
      g.fillStyle = `rgba(228,30,40,${crunch < 1.4 ? 0.5 : 0.28})`;
      g.fill();
    } else if (v && !r.stuck.length && mode !== "fight")
      arrow(g, R > 1.5 ? 1.72 : 0.74, Math.sign(v), "rgba(36,20,40,.8)", R > 1.5 ? 0.24 : 0.17);
    if (away.includes(q.at)) {
      g.beginPath();
      g.arc(0, 0, R + 0.1, 0, 7);
      g.lineWidth = 0.28;
      g.strokeStyle = "#fff";
      g.stroke();
    }
    g.restore();
  }
  b.belts.forEach(([p, q]) => {
    const k = all.findIndex((o) => o.at === p);
    g.save();
    g.translate(X(p), Y(p));
    g.rotate(Math.atan2(Y(q) - Y(p), X(q) - X(p)));
    g.scale(u, u);
    belt(g, Math.hypot(X(q) - X(p), Y(q) - Y(p)) / u, theta * (r.speed[k] ?? 0), r.stuck.includes(k));
    g.restore();
  });
  if (tip) {
    g.save();
    g.translate(X(tip.at), Y(tip.at));
    g.globalAlpha = 0.45 + 0.25 * Math.sin(time * 5);
    g.scale(u, u);
    gear(g, tip.kind, 0, 1, tip.kind === "small" ? LOOKS.small : LOOKS.big);
    g.restore();
  }
  plates();
};
const plateW = () => Math.min(110, (b.w * u) / b.ends.length - 4);
/** The middle of every plate: above its axle, or as near to it as the edge and the other plates let it. */
const plateX = () => {
  const wide = plateW(),
    x = b.ends.map((e) => Math.max(ox + wide / 2, Math.min(ox + b.w * u - wide / 2, X(e.at)))),
    order = x.map((_, i) => i).sort((p, q) => X(b.ends[p].at) - X(b.ends[q].at));
  for (let i = order.length - 2; i >= 0; i--) x[order[i]] = Math.min(x[order[i]], x[order[i + 1]] - wide - 3);
  /* and back again, if that went over the left edge */
  for (let i = 0; i < order.length; i++)
    x[order[i]] = Math.max(x[order[i]], i ? x[order[i - 1]] + wide + 3 : ox + wide / 2);
  return x;
};
const plates = () => {
  const wide = plateW(),
    at = plateX();
  b.ends.forEach((e, k) => {
    const x = at[k],
      y = oy - PLATE / 2 - 2,
      s = r.ends[k],
      i = allOf(b, here()).findIndex((q) => q.at === e.at),
      v = Math.abs(i < 0 ? 0 : r.speed[i]),
      down = e.name === "door" && s !== "still" && s !== "heavy" && r.speed[i] < 0,
      stuck = r.stuck.length > 0,
      text = stuck
        ? t("stuck")
        : s === "still"
          ? e.heavy
            ? t("needs {n}", { n: `×${e.heavy}` })
            : t("still")
          : s === "heavy"
            ? t("too heavy")
            : e.name === "door"
              ? t(down ? "goes down" : "goes up")
              : s === "wrong"
                ? t("wrong way")
                : e.name === "bow"
                  ? t("every {n} s", { n: comma(v > 5 ? 0.2 : v > 2 ? 0.7 : Math.round(2 / v)) })
                  : t("{force}, {n} s", {
                      force: `×${short(1 / v)}`,
                      n: comma(v > 5 ? 0.1 : v > 2 ? 0.3 : Math.round(1 / v)),
                    }),
      good = !stuck && s !== "still" && s !== "heavy" && (s === "good" || down);
    g.beginPath();
    g.roundRect(x - wide / 2, y - 12, wide, 24, 8);
    g.fillStyle = stuck || s === "heavy" || (s === "wrong" && !down) ? "#ffc4ae" : good ? "#c9f2b4" : "#fff3d6";
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = ringOf(e.name);
    g.stroke();
    let tx = x - wide / 2 + 13;
    sign(g, e.name, tx, y, 0.98);
    tx += 12;
    if (e.way) {
      g.save();
      g.translate(tx + 7, y + 3);
      g.scale(9, 9);
      arrow(g, 0.72, e.way, "#241a2e", 0.26);
      g.restore();
      tx += 16;
    }
    g.fillStyle = "#241a2e";
    g.font = "800 14px 'Baloo 2',system-ui,sans-serif";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(text, tx + 1, y + 1, x + wide / 2 - tx - 3);
  });
};
const hand = () => {
  if (!finger) return;
  g.save();
  g.translate(finger[0] + 4, finger[1] + 8);
  g.rotate(-0.35);
  g.scale(1.2, 1.2);
  const p = new Path2D(
    "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
  );
  g.fillStyle = "#fff";
  g.fill(p);
  g.lineWidth = 3;
  g.lineJoin = "round";
  g.strokeStyle = "#241a2e";
  g.stroke(p);
  g.restore();
};
const tick = (dt: number) => {
  time += dt;
  if (mode === "menu") return;
  bang += dt;
  crunch += dt;
  if (mode === "fight") fightOn(dt * (fast ? 2 : 1));
  else if (mode === "ad") adTick(dt);
  else if (mode === "over" && after) {
    if (f.over === "won") theta += dt * Math.PI;
    /* whoever fell last still tumbles */
    f.t += dt;
    wait -= dt;
    if (wait <= 0) {
      const go = after;
      after = null;
      go();
    }
  }
  g.setTransform(size_.dpr, 0, 0, size_.dpr, 0, 0);
  g.clearRect(0, 0, size_.w, size_.h);
  scene(g, view, {
    f,
    devices,
    queue: mode === "build" || (mode === "pause" && was === "build") ? groups(level.foes) : null,
    time: mode === "pause" ? 0 : time,
    bang,
    mood,
  });
  board_();
  bits.draw(g, dt);
  if (held && held.at < 0 && held.id !== -1) {
    g.save();
    g.translate(held.x, held.y - held.lift);
    g.scale(u, u);
    g.globalAlpha = 0.75;
    gear(g, held.kind, 0, 1, held.kind === "small" ? LOOKS.small : LOOKS.big);
    g.restore();
  }
  hand();
};

/* ---------- buttons and keys ---------- */
$("lever").onclick = () => {
  wake();
  pull();
};
$("hint").onclick = () => {
  wake();
  hint();
};
$("home").onclick = pause;
$("fast").onclick = () => {
  fast = !fast;
  $("fast").setAttribute("aria-pressed", `${fast}`);
};
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("watch").onclick = () => {
  wake();
  startAd();
};
/** With keys: from peg to peg, over those on which the gear fits. */
const wander = (dx: number, dy: number) => {
  if (!held) return;
  const all = allOf(b, mine),
    from = b.pegs[held.at];
  let at = -1,
    best = 99;
  b.pegs.forEach((p, i) => {
    const x = p.x - from.x,
      y = p.y - from.y,
      on = x * dx + y * dy,
      off = Math.abs(x * dy) + Math.abs(y * dx);
    if (on < 0.5 || on + off * 1.6 >= best || !fits(b, all, { kind: held!.kind, at: i })) return;
    best = on + off * 1.6;
    at = i;
  });
  if (at < 0) return;
  held.at = at;
  play("tap");
  count();
};
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (held) {
      drop();
      changed();
    } else if (canMove()) pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    return;
  }
  if (!canMove()) return;
  const kind = KINDS.filter((k) => b.box[k])[+e.key - 1];
  if (kind) {
    drop();
    if (left(kind) < 1) return play("no");
    const c = b.pegs[b.cranks[0].at],
      l = b.pegs
        .map((p, at) => ({ at, d: Math.hypot(p.x - c.x, p.y - c.y) }))
        .filter((q) => fits(b, allOf(b, mine), { kind, at: q.at }))
        .sort((p, q) => p.d - q.d);
    if (!l.length) return play("no");
    take(kind, -1, 0, 0, 0).at = l[0].at;
    count();
  } else if (e.key.startsWith("Arrow"))
    wander(+(e.key === "ArrowRight") - +(e.key === "ArrowLeft"), +(e.key === "ArrowDown") - +(e.key === "ArrowUp"));
  else if (e.key === "Enter" && held) lay();
  else if (e.key === "Backspace") {
    drop();
    mine.pop();
    count();
    tray();
    remember();
    changed();
  } else if (e.key === "p") pull();
  else if (e.key === "h") hint();
  else return;
  e.preventDefault();
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});
Object.assign(window, {
  goBack: () => {
    if (canMove()) pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    else return false;
    return true;
  },
  gears: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get level() {
      return level;
    },
    get mine() {
      return mine;
    },
    get run() {
      return r;
    },
    get fight() {
      return f;
    },
    get busy() {
      return !!held;
    },
    /* for tools/spoken.mjs: a machine, the lever, the bulb and a gear that sits fast */
    set mine(gears: Gear[]) {
      mine = gears;
      count();
      tray();
    },
    get rusty() {
      return b.rusty[0]?.at;
    },
    pull,
    hint,
    levels,
    start,
    menu,
    tick,
    at: (peg: number) => [X(peg), Y(peg)],
    spots: (key: string) => gearsOf(b, key).map((q) => ({ ...q, x: X(q.at), y: Y(q.at) })),
  },
});
$("fast").textContent = figures("×2");
save = saved("gears", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.left || typeof save.left !== "object") delete save.left;
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames(tick);
});
