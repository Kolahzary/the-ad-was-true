// Bring the sheep home: open the gates one after the other, and everybody does what they always do.
import { dayNow, wonDay } from "../../../shared/day";
import {
  $,
  clamp,
  figures,
  fonts,
  frames,
  keep,
  leaving,
  makeBits,
  saved,
  settle,
  show,
  still,
  t,
} from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";
import { barnAt, calm, flockPoint, gatePoint, ground, heart, high, P, scene, view, wide } from "./draw.ts";
import { AD, CHAPTERS, DAYS, type Ground } from "./fields.ts";
import { unpack } from "./pack.ts";
import * as R from "./rules.ts";
import { play, wake } from "./sound.ts";

type Mode = "menu" | "ad" | "turn" | "play" | "pause" | "over";
interface Save {
  /** 1: everybody is home. 2: without taking back a gate and without help. */
  done: Record<string, number>;
  seen: boolean;
  today: { day: number; row: number };
}
const fields = CHAPTERS.flatMap((c) => c.fields),
  /** So many there were at first. */
  OLD = 30,
  adField: Ground = { id: "ad", name: "", code: AD };
let save: Save = { done: {}, seen: false, today: { day: 0, row: 0 } },
  now: Ground = fields[0],
  f = unpack(now.code),
  s = R.begin(f),
  past: R.State[] = [],
  mode: Mode = "menu",
  time = 0,
  running = false,
  owed = 0,
  /** Gates that were tapped while everybody was still running, in that order. They open one after the other. */
  queue: number[] = [],
  helped = false,
  /** All fields were won before this one began: then it isn't the last one any more. */
  wonAll = false,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  hint: { i: number; till: number } | null = null,
  swing: number[] = [],
  face = new Map<string, number>(),
  shut = 0,
  since = 0,
  wait = 0,
  pending: (() => void) | null = null,
  pops: { x: number; y: number; t: number; c: string }[] = [],
  picture: HTMLCanvasElement | null = null,
  adT = 0,
  adStep = -1,
  adHand: [number, number] = [0, 0],
  v = { x: 0, y: 0, k: 1, w: 1, h: 1, dpr: 1 };
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  bits = makeBits(),
  store = () => keep("sheep", JSON.stringify(save)),
  isToday = () => now.id === "today",
  dayField = (): Ground => ({
    id: "today",
    name: "Field of the day",
    code: DAYS[((day % DAYS.length) + DAYS.length) % DAYS.length],
  }),
  isOpen = (i: number) => i <= fields.filter((x) => save.done[x.id]).length + 2;

/* ---------- the screen ---------- */
const size = () => {
  const w = innerWidth,
    h = innerHeight,
    css = getComputedStyle(document.documentElement),
    sat = parseFloat(css.getPropertyValue("--sat")) || 0,
    sab = parseFloat(css.getPropertyValue("--sab")) || 0,
    dpr = between.dots();
  view.side = w > h * 1.05;
  document.body.classList.toggle("flat", view.side && h < 540);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const ad = mode === "ad",
    flat = view.side && h < 540,
    top = (ad ? 108 : flat ? 6 : 58) + sat,
    foot = (ad ? 14 : flat ? 6 : 84) + sab,
    side = flat && !ad ? 190 : 0,
    k = Math.min((w - side - 12) / (wide() + 10), (h - top - foot) / (high() + 10), 1.6);
  v = { x: (w - side - wide() * k) / 2, y: top + (h - top - foot - high() * k) / 2, k, w, h, dpr };
  document.documentElement.style.setProperty("--under", `${Math.round(v.y + high() * k + 8)}px`);
  /* what never moves is drawn once */
  picture = document.createElement("canvas");
  picture.width = Math.ceil((wide() + 24) * k * dpr);
  picture.height = Math.ceil((high() + 24) * k * dpr);
  const q = picture.getContext("2d")!;
  q.scale(k * dpr, k * dpr);
  q.translate(12, 12);
  q.beginPath();
  q.roundRect(-11, -11, wide() + 22, high() + 22, 20);
  q.clip();
  ground(q, f);
};
const only = (...on: string[]) => {
  for (const id of ["hud", "panel", "ad", "card", "menu"]) show(id, on.includes(id));
  $("card").className = "";
  cv.style.visibility = on.includes("menu") ? "hidden" : "";
};
const card = (html: string, low = false) => {
  const e = $("card");
  e.innerHTML = html;
  e.className = low ? "low" : "";
  show("card", true);
  e.scrollTop = 0;
  (e.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const say = (what: string) => {
  if ($("say").textContent !== what) $("say").textContent = what;
};
const buttons = () => {
  ($("back") as HTMLButtonElement).disabled = !past.length || s.home;
  $("back").classList.toggle("on", !!s.caught || (!running && !s.home && stuck()));
};
const roped = (i: number) => R.partner(f, i) >= 0;
/** A gate waits for its turn while everybody runs. A second tap takes it back. */
const later = (i: number) => {
  if (queue.includes(i)) queue = queue.filter((k) => k !== i);
  /* one on a rope that is open now can be tapped again when the other one has had its turn */
  else if (R.canTap(f, s, i) || (roped(i) && queue.includes(R.partner(f, i)))) queue.push(i);
  else return;
  play("tap");
  say(queue.length ? t("One after the other. Tap a waiting gate again to take it back.") : "");
};
/** Nothing left to open. Two gates on a rope can always be tapped: there it counts whether that still helps anybody. */
const stuck = () =>
  !f.gates.some((_, i) => !roped(i) && R.canTap(f, s, i)) &&
  (!f.gates.some((_, i) => roped(i)) || (!s.caught && !R.solve(f, 9000, false, R.copy(s)).best));

/* ---------- an evening ---------- */
const set = (x: Ground) => {
  now = x;
  f = unpack(x.code);
  s = R.begin(f);
  past = [];
  running = false;
  owed = 0;
  queue = [];
  helped = false;
  hint = null;
  swing = f.gates.map(() => 0);
  face = new Map();
  shut = 0;
  pending = null;
  pops = [];
  calm();
  bits.clear();
};
const start = (id: string) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  set(id === "today" ? dayField() : fields.find((x) => x.id === id)!);
  wonAll = fields.every((x) => save.done[x.id]);
  mode = "play";
  only("hud", "panel");
  $("card").innerHTML = "";
  const i = fields.indexOf(now),
    c = CHAPTERS.find((x) => x.fields.includes(now));
  $("name").textContent = t(now.name);
  $("sub").textContent = isToday()
    ? t("The same for everybody")
    : t("Field {n} of {all}", { n: i + 1, all: fields.length });
  /* where the black sheep has to slip through a grey gate, or may have to */
  const slip = id === "f4" || (isToday() && f.black !== undefined && f.gates.some((q) => q.kind === "f"));
  say(
    slip
      ? t("The grey gate stays up until the last of the herd is through. Somebody quick can slip in with them.")
      : c && c.fields[0] === now
        ? t(c.first)
        : t("Who runs where? Tap somebody to find out."),
  );
  size();
  buttons();
  between.played(isToday() ? t(now.name) : t("Field {n}, {name}", { n: i + 1, name: t(now.name) }), now.id);
};
const open = (i: number) => {
  if (!R.canTap(f, s, i)) return play("no");
  past.push(R.copy(s));
  const other = R.swing(f, s, i);
  running = true;
  hint = null;
  play("open");
  if (other >= 0) play("shut");
  say("");
  buttons();
};
const back = () => {
  if (mode !== "play" || !past.length || s.home) return;
  s = past.pop()!;
  running = false;
  queue = [];
  helped = true;
  hint = null;
  face.clear();
  calm();
  bits.clear();
  pops = [];
  play("back");
  say(t(past.length ? "One gate back." : "As it was in the beginning."));
  buttons();
};
const help = () => {
  if (mode !== "play" || running || s.home) return;
  helped = true;
  if (s.caught) return say(t("Take that gate back first."));
  const r = R.solve(f, 9000, false, R.copy(s));
  if (!r.best) {
    say(t("From here nobody gets home any more. Take a gate back."));
    $("back").classList.add("on");
    return;
  }
  hint = { i: r.best[0], till: time + 6 };
  say(
    r.best.length === 1
      ? t("This one, and everybody is home.")
      : t("Now this one. {n} more after that.", { n: r.best.length - 1 }),
  );
};
const TOLD: Record<string, string> = {
  sheep: "Sheep run to the barn. If they can't, then to the greenest clover: count the blossoms.",
  black: "The black sheep wants the driest clover, and goes home when all others are in.",
  fox: "The fox runs to whoever is nearest: a sheep or the hens.",
  dog: "The dog runs to the nearest fox or bone. A fox that he watches stays where it is.",
  dogOnly: "The dog runs to the nearest fox. A fox that he watches stays where it is.",
  foxOnly: "The fox runs to the nearest sheep that it can reach.",
  ram: "The ram wants to run through the old fence. It is rotten, and he knows.",
  hens: "Three hens. A fox that comes in here doesn't come out so soon.",
  bone: "A bone. For the dog it is as good as a fox, if it is nearer.",
  f: "The grey gate falls shut behind the first who goes through. The herd counts as one, and somebody quick can slip through among them.",
  p: "Two gates on one rope: when one opens, the other falls shut. As often as you like.",
  w: "An old rotten fence. You can't open it, but the ram can.",
  held: "The dog watches the fox, and the fox behaves.",
  coop: "The fox is in the hen house, and the hens are very angry.",
  slept: "The dog has a bone. Don't disturb him.",
  dizzy: "The ram has had his fun, and needs a rest.",
};
const note = (n: R.Note) => {
  const [x, y] = R.place(n.at, f.barn),
    [a, b] = P(x, y),
    pop = (c: string) => pops.push({ x: a, y: b, t: 0, c });
  if (n.t === "eat") (play("eat"), pop("heart"));
  if (n.t === "barn" || n.t === "black") (play("baa"), pop("heart"));
  if (n.t === "shut") play("shut");
  if (n.t === "crash") {
    play("crash");
    const [u, w] = gatePoint(f.gates[n.n!]);
    bits.burst(v.x + u * v.k, v.y + w * v.k, 20, ["#a58f78", "#84705c", "#d9c7a8"], 190, 420, 5 * v.k, 0.8, 0);
  }
  if (n.t === "hens") {
    play("hens");
    bits.burst(v.x + a * v.k, v.y + b * v.k, 24, ["#fff", "#fff3d6", "#d9834a"], 130, 60, 4 * v.k, 1.2, 0);
    if (mode === "play") say(t("The hens don't like that at all."));
  }
  if (n.t === "held") (play("held"), mode === "play" && say(t("Caught! The dog doesn't take his eyes off the fox.")));
  if (n.t === "bone") (play("bone"), pop("heart"));
  if (n.t === "caught") play("caught");
};
const rested = () => {
  R.settle(f, s);
  running = false;
  if (mode !== "play") return;
  if (s.caught) {
    queue = [];
    say(
      t(
        past.length % 2
          ? "Caught! Both look a bit embarrassed. Take the gate back?"
          : "Oh. The fox has a sheep, and neither knows what to do now. Take the gate back?",
      ),
    );
  } else if (s.home) won();
  else {
    /* whoever has tapped ahead gets just that, in that order */
    while (queue.length) {
      const i = queue.shift()!;
      if (R.canTap(f, s, i)) return open(i);
    }
    tired();
  }
  buttons();
};
/** Everybody stands still, and it may be that nothing helps any more. */
const tired = () => {
  if (stuck())
    say(
      t(
        f.gates.some((_, i) => roped(i))
          ? "Only the rope is left, and it doesn't help anybody any more. Take a few back?"
          : "All gates are open, and nobody runs any more. Take a few back?",
      ),
    );
};
/** What is said about them in the barn, another one after every field. */
const ASLEEP = [
  "Twelve sheep lie in the straw.",
  "The barn is full, and so are the sheep.",
  "Somebody snores already.",
  "The straw is warm, and the door is shut.",
];
const keepIt = () => {
  if (isToday()) wonDay(save.today, day);
  else {
    save.done[now.id] = Math.max(save.done[now.id] || 0, helped ? 1 : 2);
    markWon(save, now.id);
  }
  store();
};
/** The last gate is open, and they still run: leaving before everybody is home must not lose the win. */
const keepWin = () => {
  if ((mode !== "play" && mode !== "pause") || !running) return;
  let end = R.copy(s);
  for (let k = 0; k < 6000 && R.tick(f, end); k++);
  R.settle(f, end);
  /* and the gates that were tapped ahead */
  for (const i of queue) if (!end.caught && !end.home && R.canTap(f, end, i)) end = R.tap(f, end, i);
  if (end.home) keepIt();
};
leaving(keepWin);
const won = () => {
  mode = "over";
  play("home");
  const n = helped ? 1 : 2;
  let more = helped ? "" : t("Without taking back one gate!");
  keepIt();
  if (isToday())
    more += ` ${save.today.row > 1 ? t("{n} days in a row.", { n: save.today.row }) : t("Tomorrow there is another one.")}`;
  const [a, b] = barnAt(f);
  for (let i = 0; i < 3; i++)
    bits.burst(v.x + a * v.k, v.y + (b - 24) * v.k, 16, ["#ffc928", "#fff", "#ff9ecb"], 200, 240, 4 * v.k, 1.1, 1);
  const i = fields.indexOf(now),
    to = fields.slice(i + 1).find((x) => !save.done[x.id]) ?? fields[i + 1],
    last = isToday() || !to,
    ended = !isToday() && !wonAll && fields.every((x) => save.done[x.id]),
    asleep = t(ASLEEP[(i + 4) % 4]);
  say("");
  wait = 1.5;
  pending = () => {
    card(
      `<h2>${t("Everybody is home")}</h2><p>${asleep}</p><p class="n">${isToday() ? "" : `<s class="star${n === 2 ? " on" : ""}"></s> ${n === 2 ? "" : t("The star is for a field without taking back a gate and without a hint.")}`} ${more}</p>${ended ? `<p><b>${t("That was the last field. The fox has gone to bed as well. Hungry, but in good company.")}</b></p>` : ""}<button class="go" id="nx">${t(last ? "All fields" : "Next field")}</button><div class="two"><button id="ag">${t("Again")}</button>${last ? "" : `<button id="lv">${t("All fields")}</button>`}</div>`,
      true,
    );
    $("nx").onclick = () => (last ? menu() : start(to.id));
    $("ag").onclick = () => start(now.id);
    if (!last) $("lv").onclick = menu;
    settle($("card"));
  };
};
const resume = () => {
  mode = "play";
  show("card", false);
  $("card").innerHTML = "";
};
const pause = () => {
  if (mode !== "play") return;
  keepWin();
  mode = "pause";
  const l = [
    "sheep",
    ...(f.black === undefined ? [] : ["black"]),
    f.hens.length ? "fox" : "foxOnly",
    ...(f.dogs.length ? [f.bones.length ? "dog" : "dogOnly"] : []),
    ...(f.ram === undefined ? [] : ["ram"]),
    ...(f.gates.some((q) => q.kind === "f") ? ["f"] : []),
    ...(f.gates.some((_, i) => roped(i)) ? ["p"] : []),
  ];
  card(
    `<h2>${t(now.name)}</h2><ul>${l.map((k) => `<li>${t(TOLD[k])}</li>`).join("")}</ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start again")}</button><button id="lv">${t("All fields")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(now.id);
  $("lv").onclick = menu;
};
const menu = () => {
  pending = null;
  mode = "menu";
  only("menu");
  $("card").innerHTML = "";
  const n = fields.filter((x) => save.done[x.id]).length,
    to = fields.find((x, i) => !save.done[x.id] && isOpen(i)) ?? fields.find((x) => save.done[x.id] !== 2) ?? fields[0],
    q = dayNow();
  $("total").innerHTML = t("<b>{n}</b> of {all} fields", { n, all: fields.length });
  /* somebody who had finished the first thirty */
  if (fields.slice(0, OLD).every((x) => save.done[x.id]) && n === OLD)
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new fields are waiting!", { n: fields.length - OLD })}<br>`);
  $("go").textContent = !n
    ? t("Play")
    : n === fields.length
      ? t("Once more")
      : t("Field {n}", { n: fields.indexOf(to) + 1 });
  $("go").onclick = () => start(to.id);
  const row = save.today.row;
  $("day").textContent =
    save.today.day === q
      ? t(row > 1 ? "Everybody is home. {n} days in a row" : "Everybody is home. A new one tomorrow", { n: row })
      : save.today.day === q - 1 && row
        ? t(row > 1 ? "{n} days in a row so far" : "{n} day in a row so far", { n: row })
        : t("The same for everybody");
  $("weeks").innerHTML = CHAPTERS.map((c) => {
    const i = fields.indexOf(c.fields[0]),
      ok = isOpen(i);
    return `<section${ok ? "" : ' class="shut"'}><h2>${t(c.title)}</h2><p>${t(ok ? c.blurb : "Not yet.")}</p><div class="row">${c.fields
      .map((x, k) => {
        const on = save.done[x.id];
        return `<button data-id="${x.id}"${isOpen(i + k) ? "" : " disabled"} class="${on ? "full" : x === to && ok ? "next" : ""}${on === 2 ? " best" : ""}" aria-label="${t(on === 2 ? "{name}, everybody home at the first try" : on ? "{name}, everybody home" : isOpen(i + k) ? "{name}, open" : "{name}, not yet", { name: t(x.name) })}"><b>${on ? '<svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11"/></svg>' : figures(i + k + 1)}</b></button>`;
      })
      .join("")}</div></section>`;
  }).join("");
  tellUpdated(save, $("weeks"));
};

/* ---------- the fake ad ---------- */
const CAPS = ["Only 2% can bring them home!", "NOOO! Why this gate?!", "Can you do better?", "NOT THAT ONE!!"];
/** Gates that nobody should open first. */
const wrong = () => f.gates.map((_, i) => i).filter((i) => R.canTap(f, s, i) && R.tap(f, s, i).caught);
const startAd = () => {
  set(adField);
  mode = "ad";
  adT = 0;
  adStep = -1;
  only("ad");
  size();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "turn";
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("Tap a gate, and it opens. The sheep want to go to the barn, and the fox wants to go to the sheep. They always do the same, so you can think first.")}</p><button class="go" id="st">${t("Play")}</button><div class="two"><button id="lv">${t("All fields")}</button></div>`,
  );
  $("st").onclick = () => start(fields[0].id);
  $("lv").onclick = menu;
};
const adTick = (dt: number) => {
  adT += dt;
  const n = adT < 3.2 ? 0 : adT < 6 ? 1 : adT < 8.6 ? 2 : 3;
  if (n !== adStep) {
    adStep = n;
    $("cap").textContent = t(CAPS[n]);
    if (n === 2) (set(adField), (swing = f.gates.map(() => 0)));
  }
  const l = n < 2 ? wrongs : wrongs.slice().reverse(),
    i = l[0] ?? 0,
    [a, b] = gatePoint(f.gates[i]),
    way = clamp((adT - (n < 2 ? 0.6 : 6.4)) / 1.4, 0, 1),
    e = way * way * (3 - 2 * way);
  adHand = [wide() * 0.5 + (a - wide() * 0.5) * e, high() * 0.9 + (b - high() * 0.9) * e];
  if (way >= 1 && !running && !s.open[i] && !s.caught) {
    s.open[i] = 1;
    running = true;
    play("open");
  }
  if (adT > 11.5) yourTurn();
};
let wrongs: number[] = [];

/* ---------- input ---------- */
const field = (x: number, y: number): [number, number] => [(x - v.x) / v.k, (y - v.y) / v.k];
/** The gate under a finger, unless somebody stands nearer to it. */
const gateBy = (x: number, y: number, known = 0) => {
  const [a, b] = field(x, y);
  let best = -1,
    d = Math.max(27, 24 / v.k);
  if (known) d = Math.min(d, known);
  f.gates.forEach((q, i) => {
    const [c, e] = gatePoint(q),
      r = Math.hypot(a - c, b - e);
    if (r < d) ((d = r), (best = i));
  });
  return best;
};
const who = (x: number, y: number): [string, number] => {
  const [a, b] = field(x, y),
    l: [string, number, number][] = [];
  const add = (k: string, p: [number, number]) => l.push([k, ...P(...p)]);
  s.back.forEach((_, i) => add("sheep", flockPoint(f, s, i, 0)));
  for (const q of s.beasts)
    add(
      q.done === "held"
        ? "held"
        : q.done === "hens"
          ? "coop"
          : q.done === "bone"
            ? "slept"
            : q.done === "fence"
              ? "dizzy"
              : q.who === "fox" && !f.hens.length
                ? "foxOnly"
                : q.who === "dog" && !f.bones.length
                  ? "dogOnly"
                  : q.who,
      R.beastAt(f, q),
    );
  f.hens.forEach((t, i) => !s.hens[i] && add("hens", R.place(t, f.barn)));
  f.bones.forEach((t, i) => !s.bones[i] && add("bone", R.place(t, f.barn)));
  let best = "",
    d = 30;
  for (const [k, c, e] of l) {
    const r = Math.hypot(a - c, b - e + 4);
    if (r < d) ((d = r), (best = k));
  }
  return [best, d];
};
cv.addEventListener("click", (e) => {
  wake();
  if (mode !== "play" || s.home) return;
  const [k, near] = who(e.clientX, e.clientY),
    i = gateBy(e.clientX, e.clientY, k && near < 20 ? near : 0);
  if (i >= 0 && f.gates[i].kind === "w" && !s.open[i]) return say(t(TOLD.w));
  if (running) return i >= 0 && !s.caught ? later(i) : undefined;
  if (i >= 0 && R.canTap(f, s, i)) return open(i);
  if (s.caught) return say(t("Take that gate back first."));
  if (k) {
    say(t(TOLD[k]));
    if (k === "sheep" || k === "black") play("baa");
    return;
  }
  if (i >= 0 && s.open[i] === 1 && roped(i)) say(t("This one falls shut when you open the other one on its rope."));
  else if (i >= 0) say(t(s.open[i] === 2 ? "This one has fallen shut, and stays shut." : "This one is open already."));
});
$("home").onclick = pause;
$("hint").onclick = help;
$("back").onclick = back;
$("weeks").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b?.dataset.id && !b.disabled) start(b.dataset.id);
};
$("today").onclick = () => start("today");
$("watch").onclick = startAd;
$("skip").onclick = yourTurn;
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else return;
  } else if (mode !== "play") return;
  else if (e.key === "z" || e.key === "Backspace") back();
  else if (e.key === "h") help();
  else if (/^[1-9]$/.test(e.key)) {
    /* the gates from top to bottom, without the rotten fence */
    const i = f.gates.map((q, k) => [q, k] as const).filter(([q]) => q.kind !== "w")[+e.key - 1]?.[1];
    if (i === undefined) return;
    if (running) later(i);
    else open(i);
  } else return;
  e.preventDefault();
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});

/* ---------- a picture ---------- */
const hand = (x: number, y: number, k: number) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const p = new Path2D(
    "M0 0Q-1 -6 4 -6Q8 -6 8 0L8 12Q12 9 15 12Q19 10 22 14Q26 13 27 18L27 30Q26 42 14 42Q5 42 1 34L-8 21Q-10 16 -5 16Q-2 17 0 20Z",
  );
  g.fillStyle = "#fff";
  g.fill(p);
  g.strokeStyle = "#1f1630";
  g.lineWidth = 3;
  g.lineJoin = "round";
  g.stroke(p);
  g.restore();
};
const tick = (dt: number, seen = true) => {
  time += dt;
  if (mode === "menu") return;
  if (mode === "ad") adTick(dt);
  if (running && mode !== "pause") {
    owed += dt * 66;
    while (owed >= 1 && running) {
      owed--;
      if (!R.tick(f, s, note) || s.caught || s.home) {
        owed = 0;
        rested();
      }
    }
  }
  f.gates.forEach((_, i) => {
    const to = s.open[i] === 1 ? 1 : 0;
    swing[i] += clamp(to - swing[i], -dt * 6, dt * 5);
  });
  since = s.caught ? since + dt : 0;
  shut += clamp((s.home ? 1 : 0) - shut, -dt * 4, dt * 1.6);
  if (pending && (wait -= dt) < 0) {
    const p = pending;
    pending = null;
    p();
  }
  if (!seen) return;
  g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  g.clearRect(0, 0, v.w, v.h);
  if (mode === "turn") return;
  if (picture) g.drawImage(picture, v.x - 12 * v.k, v.y - 12 * v.k, picture.width / v.dpr, picture.height / v.dpr);
  g.save();
  g.translate(v.x, v.y);
  g.scale(v.k, v.k);
  scene(
    g,
    {
      f,
      s,
      time: still ? 1 : time,
      swing,
      face,
      can: (i) => mode === "play" && !s.caught && R.canTap(f, s, i),
      queue,
      shut,
      running,
      since,
    },
    dt,
  );
  for (const p of pops) {
    p.t += dt;
    g.globalAlpha = clamp(2 - p.t * 1.6, 0, 1);
    heart(g, p.x, p.y - 20 - p.t * 22, 1.5);
  }
  g.globalAlpha = 1;
  pops = pops.filter((p) => p.t < 1.25);
  if (hint && hint.till > time && mode === "play") {
    const [x, y] = gatePoint(f.gates[hint.i]);
    hand(x, y + 8 + (still ? 0 : Math.sin(time * 6) * 4), 1);
  }
  if (mode === "ad") hand(adHand[0], adHand[1] + 6, 1.5);
  g.restore();
  bits.draw(g, dt);
};
Object.assign(window, {
  goBack: () => {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over" || mode === "turn") menu();
    else return false;
    return true;
  },
  herd: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get f() {
      return f;
    },
    get s() {
      return s;
    },
    get running() {
      return running;
    },
    get queue() {
      return queue;
    },
    get view() {
      return v;
    },
    best: () => R.solve(f, 9000, false, R.copy(s)).best,
    ids: fields.map((x) => x.id),
    start,
    menu,
    tick,
    /** For looking at what is said. */
    TOLD,
    say,
    open,
    rested,
    help,
    startAd,
    gate: (i: number) => {
      const [x, y] = gatePoint(f.gates[i]);
      return [v.x + x * v.k, v.y + y * v.k];
    },
    at: (t: number) => {
      const [x, y] = P(...R.place(t, f.barn));
      return [v.x + x * v.k, v.y + y * v.k];
    },
  },
});
save = saved("sheep", save);
if (!save.done || typeof save.done !== "object" || Array.isArray(save.done)) save.done = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, row: 0 };
wrongs = (set(adField), wrong());
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames((dt) => tick(dt));
});
