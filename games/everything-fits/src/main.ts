// Everything fits in this flat: the pieces under the finger, the wishes, and the street. The rules are in rules.ts.
import { dayNow, wonDay } from "../../../shared/day";
import { $, clamp, fonts, frames, keep, makeBits, saved, settle, show, still } from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellUpdated } from "../../../shared/updated";
import { U, head, isRoom, piece, sign } from "./art";
import { C, box, curve, done, line, oval, type G } from "./brush";
import { homes } from "./homes";
import { houses } from "./plans";
import {
  cellsOf,
  cover,
  granted,
  lost,
  packed,
  solved,
  turned,
  unpacked,
  type Flat,
  type Shape,
  type Spot,
  type Wish,
} from "./rules";
import { IMG, doorsOf, draw, drop, faceOn, picture, sidesOf, sizeOf, wayTo, type Scene, type Shown } from "./scene";
import { play, wake } from "./sound";
import { todayOf } from "./today";
import { WHO, and, first, inside, lostText, sayWish, titleOf, wishOf } from "./words";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "party" | "over" | "pause";
type Home = Flat & { keys: Spot[][] };
interface Save {
  done: Record<string, number>;
  seen: boolean;
  /** The day of the calendar that was finished last, and how many in a row. */
  today: { day: number; row: number };
  /** The homes that were left half-furnished, as in rules.ts. The home of a day has the day in its name: today-20815. */
  left?: Record<string, string>;
}
let save: Save = { done: {}, seen: false, today: { day: 0, row: 0 } },
  f: Home = homes[0],
  spots: (Spot | null)[] = [],
  /** Quarter turns to the right. They only go up, so that a piece never spins back. */
  turns: number[] = [],
  shown: Shown[] = [],
  slots: { x: number; y: number; s: number }[] = [],
  tray: [number, number, number, number] = [0, 0, 0, 0],
  held = -1,
  grab = { x: 0, y: 0, dx: 0, dy: 0, moved: false, from: null as Spot | null, up: 0, id: -1 },
  ghost: Spot | null = null,
  bad: number[] = [],
  doors: Scene["doors"] = [],
  walkers: Scene["walkers"] = [],
  party = -1,
  night = 0,
  time = 0,
  mode: Mode = "menu",
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  adT = 0,
  adFinger: [number, number, number] | null = null,
  /** The piece that the keys move. */
  key = -1;
const store = () => keep("flat", JSON.stringify(save)),
  leftAs = () => (f.id === "today" ? `today-${day}` : f.id),
  /** Remembers where everything lies. An empty home is nothing to remember, and the homes of other days are over. */
  remember = () => {
    if (mode !== "play") return;
    const id = leftAs(),
      now = spots.some((s) => s) ? packed(spots, turns) : undefined,
      old = Object.keys(save.left ?? {}).filter((k) => /^today-/.test(k) && k !== `today-${day}`);
    if (now === save.left?.[id] && !old.length) return;
    save.left = { ...save.left };
    for (const k of [id, ...old]) delete save.left[k];
    if (now) save.left[id] = now;
    store();
  };
const bits = makeBits();
const houseOf = (h: Flat) => houses.find((q) => q.id === h.id[0])!,
  nameOf = (h: Flat) => (h.id === "today" ? t("Today's home") : t(houseOf(h).name)),
  /** The five homes in a house. */
  homesIn = (id: string) => homes.filter((h) => h.id[0] === id);
/** So many homes there were before the ones on two floors. */
const OLD = 30;

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  view = { w: 1, h: 1, dpr: 1, k: 40, x: 0, y: 0 };
let flatWay = false;
const boxOf = (i: number, t = turns[i]): [number, number] => sizeOf(turned(f.pieces[i].shape, t));
const size = () => {
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    side = sidesOf(f);
  view.dpr = Math.min(between.dots(), 2.5);
  view.w = innerWidth;
  view.h = innerHeight;
  cv.width = view.w * view.dpr;
  cv.height = view.h * view.dpr;
  flatWay = innerHeight < 540 && innerWidth > innerHeight;
  document.body.classList.toggle("flat", flatWay);
  const left = side.street ? 48 / U : 0.26,
    under = side.sun ? 0.78 : 0.26,
    W = f.w + left + 0.26,
    H = f.h + under + 0.3,
    ad = mode === "ad";
  if (flatWay) {
    const top = 6 + px("--sat"),
      room = view.h - top - 6 - px("--sab");
    view.k = Math.min(room / H, (view.w * 0.5) / W, 74);
    view.x = 6 + view.k * left;
    view.y = top + (room - view.k * H) / 2 + view.k * 0.3;
    const x = view.x + view.k * (f.w + 0.26) + 8;
    document.body.style.setProperty("--left", `${Math.round(x)}px`);
    const y = ad ? 150 : $("panel").getBoundingClientRect().bottom + 6;
    tray = [x, y, view.w - x - 8, view.h - y - 8 - px("--sab")];
  } else {
    const top = ad ? 150 + px("--sat") : $("panel").getBoundingClientRect().bottom + 4,
      wide = Math.min(view.w, 720),
      rest = view.h - top - px("--sab") - 8;
    /* the pieces need about as much room as the floor they fill, a bit smaller */
    view.k = Math.min((wide - 12) / W, (rest * 0.62) / H, 78);
    view.x = (view.w - view.k * W) / 2 + view.k * left;
    view.y = top + view.k * 0.3;
    const y = top + view.k * H + 4;
    tray = [(view.w - wide) / 2 + 8, y, wide - 16, view.h - y - 8 - px("--sab")];
  }
  IMG.k = Math.max(1.6, Math.min(4, (view.k / U) * view.dpr * 1.1));
  shown.forEach((q, i) => (q.img = picture(f, i, IMG.k)));
  lay(true);
};
const span = (i: number) => Math.max(...sizeOf(f.pieces[i].shape));
/** Where the pieces wait. Every one gets room for all its turns, so nothing jumps when one is turned. */
const lay = (now = false) => {
  const list = f.pieces
      .map((_, i) => i)
      .filter((i) => !spots[i])
      .sort((a, b) => span(b) - span(a)),
    [x, y, w, h] = tray,
    gap = 10;
  let s = 0.8,
    rows: number[][] = [];
  for (; s > 0.2; s -= 0.02) {
    const k = view.k * s;
    rows = [[]];
    let used = 0;
    for (const i of list) {
      const q = span(i) * k + gap;
      if (used + q > w - gap && rows[rows.length - 1].length) {
        rows.push([]);
        used = 0;
      }
      used += q;
      rows[rows.length - 1].push(i);
    }
    const tall = rows.reduce((a, r) => a + Math.max(0, ...r.map(span)) * k + gap, gap),
      widest = Math.max(...rows.map((r) => r.reduce((a, i) => a + span(i) * k + gap, gap)));
    if (tall <= h && widest <= w) break;
  }
  const k = view.k * s,
    tall = rows.reduce((a, r) => a + Math.max(0, ...r.map(span)) * k + gap, -gap);
  let Y = y + (h - tall) / 2;
  slots = f.pieces.map(() => ({ x: 0, y: 0, s }));
  for (const r of rows) {
    const high = Math.max(0, ...r.map(span)) * k,
      wide = r.reduce((a, i) => a + span(i) * k, 0),
      free = Math.min(34, (w - wide) / (r.length + 1));
    let X = x + (w - wide - free * (r.length - 1)) / 2;
    for (const i of r) {
      slots[i] = { x: X + (span(i) * k) / 2, y: Y + high / 2, s };
      X += span(i) * k + free;
    }
    Y += high + gap;
  }
  if (now)
    f.pieces.forEach((_, i) => {
      if (i !== held) Object.assign(shown[i], goal(i));
    });
};
/** Where a piece belongs on the screen. */
const goal = (i: number) => {
  const s = spots[i],
    r = (turns[i] * Math.PI) / 2;
  if (!s) return { ...slots[i], r };
  const [w, h] = boxOf(i);
  return { x: view.x + (s.x + w / 2) * view.k, y: view.y + (s.y + h / 2) * view.k, s: 1, r };
};
const scene = (): Scene => ({
  f,
  spots: held >= 0 ? spots.map((s, i) => (i === held ? null : s)) : spots,
  shown,
  held,
  ghost:
    ghost && held >= 0
      ? cellsOf(f, f.pieces[held], ghost)!.map((c): [number, number] => [c % f.w, Math.floor(c / f.w)])
      : null,
  night,
  party,
  bad,
  loud: f.wishes[told]?.is === "quiet",
  time: still ? 1 : time,
  doors,
  walkers,
  tray: mode === "party" ? null : tray,
});

/* ---------- the wishes ---------- */
const icon: Record<string, (g: G) => void> = {
  pipe: (g) => drop(g, 0, 1, 1.05),
  window(g) {
    box(g, -9, -10, 18, 20, 3);
    done(g, "#a9e2f7", 2.4);
    line(g, [0, -9, 0, 9], C.ink, 2.2);
    line(g, [-8, 0, 8, 0], C.ink, 2.2);
  },
  sun(g) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(g, [Math.cos(a) * 9.5, Math.sin(a) * 9.5, Math.cos(a) * 12, Math.sin(a) * 12], "#d98a0b", 2.6);
    }
    oval(g, 0, 0, 6.6);
    done(g, "#ffd23f", 2.2);
  },
  street(g) {
    curve(g, "M-11 5V-1L-8 -2L-5 -8H5L8 -2L11 -1V5Z", 0, 0, "#ff6a5a", 2.4);
    for (const x of [-6, 6]) {
      oval(g, x, 5.5, 3);
      done(g, "#4a4060", 1.8);
    }
  },
  /* a house with two floors, and an arrow to one of them */
  up: (g) => storey(g, -1),
  down: (g) => storey(g, 1),
  no(g) {
    line(g, [-11, 11, 11, -11], "#fff6df", 7);
    line(g, [-11, 11, 11, -11], "#e5484d", 3.6);
  },
};
const storey = (g: G, s: number) => {
  curve(g, "M-9 11V-3L1 -11L11 -3V11Z", 0, 0, "#fff6df", 2.4);
  box(g, -7.5, s < 0 ? -3 : 4.6, 17, 6, 1);
  done(g, "#ffc928", 0);
  line(g, [-9, 4, 11, 4], C.ink, 2.2);
  curve(g, s < 0 ? "M-13 6V-6M-17 -1L-13 -7L-9 -1" : "M-13 -7V5M-17 0L-13 6L-9 0", 0, 0, null, 2.8, "#e5484d");
};
/** Somebody, or a thing, small. */
const small = (g: G, i: number) => {
  const p = f.pieces[i];
  if (p.who) return head(g, p.who);
  if (isRoom(p.kind)) return sign(g, p.kind);
  const [w, h] = sizeOf(p.shape),
    k = Math.min(25 / (w * U), 27 / (h * U));
  g.save();
  g.scale(k, k);
  g.translate((-w * U) / 2, (-h * U) / 2);
  piece(g, p);
  g.restore();
};
const chip = (w: Wish) => {
  const c = document.createElement("canvas");
  c.width = 156;
  c.height = 108;
  const q = c.getContext("2d")!;
  q.scale(3, 3);
  if (w.is === "over" || w.is === "clear") {
    /* two floors: who is meant to be above is drawn above */
    const put = (i: number, x: number, up: boolean) => {
      q.save();
      q.translate(x, up ? 11.5 : 25.5);
      q.scale(0.72, 0.72);
      if (f.pieces[i].who) q.translate(0, 2);
      small(q, i);
      q.restore();
    };
    line(q, [2, 18.5, 26, 18.5], C.ink, 2.2);
    line(q, [26, 18.5, 50, 18.5], C.ink, 2.2);
    put(w.a, 14, w.is === "over");
    put(w.b, 38, w.is === "clear");
    if (w.is === "clear") {
      q.translate(38, 11.5);
      q.scale(0.8, 0.8);
      icon.no(q);
    }
    return c.toDataURL();
  }
  q.save();
  q.translate(14.5, f.pieces[w.a].who ? 20 : 18);
  small(q, w.a);
  q.restore();
  q.translate(39, 18);
  if (w.is === "near" || w.is === "far") {
    q.save();
    q.scale(0.86, 0.86);
    if (f.pieces[w.b].who) q.translate(0, 2);
    small(q, w.b);
    q.restore();
    if (w.is === "far") icon.no(q);
  } else if (w.is === "quiet") {
    icon.street(q);
    icon.no(q);
  } else {
    q.scale(0.95, 0.95);
    icon[w.is](q);
  }
  return c.toDataURL();
};
/** null: nobody can say yet. */
const stateOf = (w: Wish, on: Int8Array) =>
  !spots[w.a] || w.a === held || ("b" in w && (!spots[w.b] || w.b === held)) ? null : granted(f, on, w);
let told = -1;
const say = (s: string, who = -1) => {
  $("say").textContent = s;
  told = who;
};
const chips = () => {
  $("wishes").innerHTML = f.wishes
    .map((w, i) => `<button data-w="${i}" aria-label="${sayWish(f, w)}"><img alt="" src="${chip(w)}"></button>`)
    .join("");
  $("wishes").classList.toggle("many", f.wishes.length > 5);
  show("wishes", !!f.wishes.length);
};
const look = () => {
  const on = cover(f, scene().spots);
  $("wishes")
    .querySelectorAll("button")
    .forEach((b, i) => {
      const s = stateOf(f.wishes[i], on);
      b.className = `${s === null ? "" : s ? "yes" : "nope"}${told === i ? " told" : ""}`;
    });
  doors = doorsOf(f, on);
};

/* ---------- what happens ---------- */
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const intro = () => {
  const h = houses.find((o) => o.id === f.id[0]);
  if (f.id === "today")
    return f.pieces[0].kind === "rug" ? t(houses[4].text) : t("A new home every morning. There is one way to do it.");
  if (f.id === "a1") return t("Drag every room into the house. Tap a room to turn it.");
  if (h && f.id[1] === "1") return t(h.text);
  return f.id === "a2"
    ? t(houses[0].text)
    : f.wishes.length
      ? t("Tap a wish to hear it.")
      : t("Fill the floor. No square may stay free.");
};
const setup = (h: Home) => {
  f = h;
  spots = f.pieces.map(() => null);
  turns = f.pieces.map((_, i) => (f.id === "a1" ? 0 : (i * 3 + f.w) % 4));
  shown = f.pieces.map(() => ({ x: 0, y: 0, s: 1, r: 0, img: null }));
  held = key = -1;
  ghost = null;
  bad = [];
  walkers = [];
  doors = [];
  party = -1;
  night = 0;
  bits.clear();
};
const start = (id: string, empty = false) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  setup(id === "today" ? todayOf(day) : homes.find((h) => h.id === id)!);
  const was = empty ? null : unpacked(f, save.left?.[leftAs()]);
  if (was) ({ spots, turns } = was);
  mode = "play";
  only("hud", "panel");
  $("name").textContent = nameOf(f);
  $("sub").textContent = "";
  chips();
  say(intro());
  look();
  size();
  count();
  /* everything is in already, so something is wrong: it says so again */
  if (spots.every((s) => s)) after();
  remember();
  between.played(f.id === "today" ? nameOf(f) : t("{house}, home {n}", { house: nameOf(f), n: f.id[1] }), f.id);
};
const count = () => {
  const n = spots.filter((s) => !s).length,
    left = !n
      ? t("All in")
      : isRoom(f.pieces[0].kind)
        ? n > 1
          ? t("{n} rooms to go", { n })
          : t("{n} room to go", { n })
        : n > 1
          ? t("{n} things to go", { n })
          : t("{n} thing to go", { n });
  $("sub").textContent = f.id === "today" ? left : `${t("Home {n}.", { n: f.id[1] })} ${left}`;
};
const fits = (i: number, s: Spot) => {
  const l = cellsOf(f, f.pieces[i], s);
  if (!l) return false;
  const on = cover(
    f,
    spots.map((q, k) => (k === i ? null : q)),
  );
  return l.every((c) => on[c] < 0);
};
/** The nearest place where it fits. The middle is given in squares. */
const near = (i: number, turn: number, cx: number, cy: number, far: number): Spot | null => {
  const [w, h] = boxOf(i, turn);
  let best: Spot | null = null,
    d = far;
  for (let y = 0; y <= f.h - h; y++)
    for (let x = 0; x <= f.w - w; x++) {
      const e = Math.hypot(x + w / 2 - cx, y + h / 2 - cy);
      if (e < d && fits(i, { turn, x, y })) {
        d = e;
        best = { turn, x, y };
      }
    }
  return best;
};
const after = () => {
  remember();
  bad = [];
  lay();
  look();
  count();
  if (spots.some((s) => !s)) return;
  if (solved(f, spots)) return won();
  /* everything is in, and something is wrong */
  const on = cover(f, spots),
    l = lost(f, on);
  play("no");
  if (l.length) {
    bad = l.length === f.pieces.length ? [on[f.door >> 2]] : l;
    return say(lostText(f, on, l));
  }
  const i = f.wishes.findIndex((w) => !granted(f, on, w)),
    w = f.wishes[i];
  bad = [w.a];
  say(wishOf(f, w), i);
  look();
};
const put = (i: number, s: Spot | null) => {
  spots[i] = s;
  if (s) turns[i] = s.turn;
  play(s ? "lay" : "back");
  after();
};
const turn = (i: number) => {
  const s = spots[i],
    next = turns[i] + 1;
  if (!s) {
    turns[i] = next;
    play("turn");
    remember();
    return;
  }
  const [w, h] = boxOf(i),
    to = near(i, next, s.x + w / 2, s.y + h / 2, 1.6);
  if (to) {
    spots[i] = to;
    turns[i] = next;
    play("turn");
    after();
  } else {
    turns[i] = next;
    put(i, null);
    say(t("No space to turn {thing} there.", { thing: inside(f.pieces[i].kind) }));
  }
};
/** One piece to where it belongs, free of charge. */
const hint = () => {
  if (mode !== "play" || held >= 0) return;
  wake();
  const same = (a: Spot | null, b: Spot, i: number) => {
    const p = a && cellsOf(f, f.pieces[i], a);
    return !!p && `${p.sort()}` === `${cellsOf(f, f.pieces[i], b)!.sort()}`;
  };
  /* the way that has most in common with what lies there */
  const way = [...f.keys].sort((a, b) =>
      a.reduce((n, _, i) => n + (same(spots[i], b[i], i) ? 1 : 0) - (same(spots[i], a[i], i) ? 1 : 0), 0),
    )[0],
    wrong = f.pieces.findIndex((_, i) => spots[i] && !same(spots[i], way[i], i));
  play("hint");
  if (wrong >= 0) {
    put(wrong, null);
    return say(t("{thing} can't stay there.", { thing: titleOf(f, wrong) }));
  }
  /* the big ones first */
  const next = f.pieces
    .map((p, i) => [p.shape.length, i])
    .filter(([, i]) => !spots[i])
    .sort((a, b) => b[0] - a[0])[0]?.[1];
  if (next === undefined) return;
  let to = turns[next];
  while ((((to - way[next].turn) % 4) + 4) % 4) to++;
  say(t("{thing} belongs here.", { thing: titleOf(f, next) }));
  put(next, { ...way[next], turn: to });
};
const people = () => {
  const l = f.pieces.flatMap((p, i) => (p.who ? [{ who: p.who, i }] : []));
  if (l.length) return l;
  /* somebody lives everywhere */
  const n = f.id.charCodeAt(0) + f.id.charCodeAt(1);
  if (isRoom(f.pieces[0].kind))
    return f.pieces.flatMap((p, i) =>
      p.kind === "bed"
        ? [{ who: ["Rosa", "Iris", "Emil", "Bo"][(n + i) % 4], i }]
        : p.kind === "kid"
          ? [{ who: "Milo", i }]
          : [],
    );
  return [{ who: ["Iris", "Emil", "Bo", "Rosa"][n % 4], i: f.pieces.findIndex((p) => p.kind === "rug") }];
};
const won = () => {
  mode = "party";
  party = 0;
  const on = cover(f, spots);
  walkers = people().map(({ who, i }, n) => {
    const way = wayTo(f, on, doors, i);
    /* to the middle of the room */
    if (way.length) {
      const l: number[] = [];
      on.forEach((q, c) => q === i && l.push(c));
      const last = way[way.length - 1],
        more = l.filter(
          (c) =>
            c !== last &&
            !f.stairs?.includes(c) &&
            (Math.abs(c - last) === f.w ||
              (Math.abs(c - last) === 1 && Math.floor(c / f.w) === Math.floor(last / f.w))),
        );
      if (more.length) way.push(more[0]);
    }
    return { who, way, wait: 0.9 + n * 0.45 };
  });
  play("won");
  say(isRoom(f.pieces[0].kind) ? t("It fits. The lights go on.") : t("It fits, and one can walk in."));
  delete save.left?.[leftAs()];
  if (f.id === "today") wonDay(save.today, day);
  else {
    save.done[f.id] = 1;
    markWon(save, f.id);
  }
  store();
};
const total = () => homes.filter((h) => save.done[h.id]).length;
const card = (html: string, low = false) => {
  const c = $("card");
  /* at the bottom, so that one still sees the home */
  c.classList.toggle("low", low);
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const ended = () => {
  mode = "over";
  const h = homes.indexOf(f),
    next = h >= 0 ? (homes.slice(h + 1).find((q) => !save.done[q.id]) ?? homes.find((q) => !save.done[q.id])) : null,
    n = total(),
    house = houses.find((q) => q.id === f.id[0]),
    full = f.id !== "today" && house && homesIn(house.id).every((q) => save.done[q.id]),
    who = and([...new Set(walkers.map((w) => w.who))].map((w) => t(WHO[w].short)));
  card(
    `<h2>${n === homes.length && f.id !== "today" ? t("The whole street is lit") : full ? t("The house is full") : t("Welcome home")}</h2><p>${walkers.length > 1 ? t("{who} live here now.", { who }) : t("{who} lives here now.", { who })}</p>${f.id === "today" ? `<p>${save.today.row > 1 ? t("{n} days in a row.", { n: save.today.row }) : t("A new home is waiting tomorrow.")}</p>` : full && next ? `<p>${t("All five windows of {house} are lit.", { house: t(house.name) })}</p>` : ""}${next ? `<button class="go" id="nx">${next.id[0] === f.id[0] ? t("Next floor") : t("Next building")}</button>` : `<button class="go" id="lv">${t("The street")}</button>`}<div class="two"><button id="ag">${t("Again")}</button>${next ? `<button id="lv">${t("The street")}</button>` : ""}</div>`,
    true,
  );
  if (next) $("nx").onclick = () => start(next.id);
  $("ag").onclick = () => start(f.id);
  $("lv").onclick = menu;
  settle($("card"));
};
/** A house opens when three homes of the one before are lit. */
const isOpen = (k: number) =>
  k === 0 ||
  homesIn(houses[k].id).some((h) => save.done[h.id]) ||
  homesIn(houses[k - 1].id).filter((h) => save.done[h.id]).length >= 3;
const ROOF = [
  `<path d="M2 40 50 6l98 0 50 34z"/>`,
  `<path d="M2 40 28 8h144l26 32z"/>`,
  `<path d="M2 40 V20h32v-12h34v12h64V8h34v12h32v20z"/>`,
  `<path d="M2 40Q14 6 100 6t98 34z"/>`,
  `<path d="M2 40 100 4l98 36z"/>`,
  `<path d="M2 40V26h60L86 6h28l24 20h60v14z"/>`,
  `<path d="M2 40V28h36V18h36V6h52v12h36v10h36v12z"/>`,
  `<path d="M2 40 18 14h164l16 26z"/>`,
  `<path d="M2 40 48 10v18L94 10v18l46-18v18l22-10V2h20v24l16 14z"/>`,
];
const menu = () => {
  mode = "menu";
  only("menu");
  const n = total(),
    next = homes.find((h, i) => !save.done[h.id] && isOpen(Math.floor(i / 5))),
    d = dayNow(),
    { day: last, row } = save.today;
  $("total").innerHTML = t("<b>{n}</b> of {all} homes", { n, all: homes.length });
  if (homes.every((h, i) => !!save.done[h.id] === i < OLD))
    $("total").insertAdjacentHTML("afterbegin", `${t("{n} new homes are waiting!", { n: homes.length - OLD })}<br>`);
  $("go").textContent = n ? (next ? t("Go on") : t("Play again")) : t("Play");
  $("go").onclick = () => start((next ?? homes[0]).id);
  $("today").querySelector("b")!.textContent =
    last === d
      ? row > 1
        ? t("Lit, {n} days in a row", { n: row })
        : t("Lit. Another one tomorrow")
      : last === d - 1 && row
        ? row === 1
          ? t("Yesterday is lit. And today?")
          : t("{n} days in a row. And today?", { n: row })
        : t("New every morning, the same for everyone");
  $("street").innerHTML = houses
    .map((h, k) => {
      const o = isOpen(k);
      return `<section class="h${k}${o ? "" : " shut"}"><svg class="roof" viewBox="0 0 200 42" preserveAspectRatio="none">${ROOF[k]}</svg><div><h2>${t(h.name)}</h2><p>${o ? t(h.text) : t("Opens when three homes next door are lit.")}</p><div class="win">${homesIn(
        h.id,
      )
        .map(({ id }, i) => {
          const lit = save.done[id],
            v = { house: t(h.name), n: i + 1 };
          return `<button data-h="${id}" class="${lit ? "lit" : ""}${next?.id === id ? " next" : ""}"${o ? "" : " disabled"} aria-label="${lit ? t("{house}, home {n}, lit", v) : t("{house}, home {n}", v)}">${figures(i + 1)}</button>`;
        })
        .join("")}</div></div></section>`;
    })
    .join("");
  tellUpdated(save, $("street"), (b) => b.dataset.h ?? "");
};
const wishList = () => {
  const wet = f.wishes.filter((w) => w.is === "pipe").map((w) => f.pieces[w.a].kind),
    l = f.wishes
      .filter((w) => w.is !== "pipe")
      .map((w) => `${f.pieces[w.a].who ? `<b>${t(WHO[f.pieces[w.a].who!].full)}:</b> ` : ""}${sayWish(f, w)}`);
  if (wet.length > 1)
    l.unshift(t("{things} need a tap in the floor.", { things: and(wet.map((k, i) => (i ? inside(k) : first(k)))) }));
  else if (wet.length) l.unshift(t("{thing} needs a tap in the floor.", { thing: first(wet[0]) }));
  return l.length ? `<ul>${l.map((q) => `<li>${q}</li>`).join("")}</ul>` : "";
};
const pause = () => {
  if (mode !== "play") return;
  drop1();
  mode = "pause";
  const rules = isRoom(f.pieces[0].kind)
    ? [
        t(
          "Every square has to be filled, the front door opens into a hall or a living room, and from there one can walk to every room.",
        ),
        f.stairs ? t("The stairs need one of them at each end.") : "",
      ]
    : [
        t("Every square has to be filled. The carpet is the way: it begins at the door, and everything touches it."),
        f.stairs ? t("Upstairs it begins at the stairs.") : "",
      ];
  card(
    `<h2>${nameOf(f)}</h2><p>${rules.filter(Boolean).join(" ")}</p>${wishList()}<button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Empty it")}</button><button id="lv">${t("The street")}</button><button data-all>${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(f.id, true);
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const AD = [
  { i: 3, x: 0.7, y: 1.2, cap: "Put the BATH in the HALL!!" },
  { i: 2, x: 3.4, y: 2.4, cap: "The bed goes... OUTSIDE?!" },
  { i: 1, x: 1.4, y: 2.6, cap: "Just PUSH harder!!!" },
];
const startAd = () => {
  setup(homes[2]);
  mode = "ad";
  turns = turns.map(() => 0);
  only("ad");
  size();
  adT = 0;
  $("cap").textContent = t("Only 1% can fill this flat!");
};
const adTick = (dt: number) => {
  adT += dt;
  const u = adT - 1.4,
    n = Math.floor(u / 2.7),
    v = u - n * 2.7;
  if (u < 0) return;
  if (n >= AD.length) {
    held = -1;
    adFinger = null;
    $("cap").textContent = t("IMPOSSIBLE!!!");
    if (u > AD.length * 2.7 + 1.9) yourTurn();
    return;
  }
  const { i, x, y, cap } = AD[n],
    a = slots[i],
    b = { x: view.x + x * view.k, y: view.y + y * view.k },
    e = clamp((v - 0.5) / 1, 0, 1),
    q = e * e * (3 - 2 * e);
  if (v < 0.5) adFinger = [a.x, a.y, v / 0.5];
  else if (v < 2) {
    if (held !== i) play("lift");
    held = i;
    const shake = v > 1.5 ? Math.sin(v * 70) * 4 : 0;
    shown[i].x = a.x + (b.x - a.x) * q + shake;
    shown[i].y = a.y + (b.y - a.y) * q;
    shown[i].s = Math.min(1, shown[i].s + dt * 4);
    adFinger = [shown[i].x, shown[i].y, 1];
    if (v > 1.5 && $("cap").textContent !== t(cap)) {
      $("cap").textContent = t(cap);
      play("no");
    }
  } else {
    if (held === i) play("back");
    held = -1;
    adFinger = [b.x, b.y, 0.4];
  }
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  held = -1;
  adFinger = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Drag the rooms into the house and tap them to turn. There is no clock, and a hint costs nothing.")}</p><button class="go" id="st">${t("Play")}</button><div class="two"><button id="lv">${t("The street")}</button></div>`,
  );
  $("st").onclick = () => start(homes[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
const cell = (x: number, y: number): [number, number] => [(x - view.x) / view.k, (y - view.y) / view.k];
/** What lies under the finger. In the tray a bit beside is good enough. */
const under = (x: number, y: number) => {
  const [cx, cy] = cell(x, y);
  if (cx >= 0 && cy >= 0 && cx < f.w && cy < f.h) {
    const i = cover(f, spots)[Math.floor(cy) * f.w + Math.floor(cx)];
    if (i >= 0) return i;
  }
  let best = -1,
    d = 24;
  f.pieces.forEach((p, i) => {
    if (spots[i]) return;
    const q = shown[i],
      [w, h] = boxOf(i),
      k = view.k * q.s;
    for (const [u, v] of turned(p.shape, turns[i]) as Shape) {
      const X = q.x + (u - w / 2) * k,
        Y = q.y + (v - h / 2) * k,
        e = Math.hypot(Math.max(X - x, 0, x - X - k), Math.max(Y - y, 0, y - Y - k));
      if (e < d) {
        d = e;
        best = i;
      }
    }
  });
  return best;
};
const aim = () => {
  const q = shown[held],
    [cx, cy] = cell(q.x, q.y);
  ghost = near(held, turns[held], cx, cy, 0.95);
};
const lift = (i: number) => {
  held = i;
  grab.from = spots[i];
  spots[i] = null;
  bad = [];
  play("lift");
  look();
};
/** Back to where it was. */
const drop1 = () => {
  if (held < 0) return;
  const i = held;
  held = -1;
  ghost = null;
  spots[i] = grab.from;
  lay();
  look();
  count();
};
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || grab.id >= 0) return;
  const i = under(e.clientX, e.clientY);
  if (i < 0) return;
  key = -1;
  grab = {
    x: e.clientX,
    y: e.clientY,
    dx: shown[i].x - e.clientX,
    dy: shown[i].y - e.clientY,
    moved: false,
    from: null,
    /* above the finger, but only out of the tray: in the house it goes as far as the finger goes */
    up: e.pointerType === "touch" && !spots[i] ? 34 : 0,
    id: e.pointerId,
  };
  grabbed = i;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* a finger that is gone already */
  }
});
let grabbed = -1;
/* only when the finger is up again, or it would press what appears under it */
cv.addEventListener("click", () => {
  if (mode === "party" && party > 1) ended();
});
cv.addEventListener("pointermove", (e) => {
  if (e.pointerId !== grab.id || grabbed < 0 || mode !== "play") return;
  if (!grab.moved && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 9) return;
  if (!grab.moved) {
    grab.moved = true;
    /* it grows under the finger, so the place under the finger grows too */
    const k = 1 / shown[grabbed].s;
    grab.dx *= k;
    grab.dy *= k;
    lift(grabbed);
  }
  grab.x = e.clientX;
  grab.y = e.clientY;
});
const letGo = (e: PointerEvent, lose = false) => {
  if (e.pointerId !== grab.id) return;
  grab.id = -1;
  const i = grabbed;
  grabbed = -1;
  if (i < 0 || mode !== "play") return drop1();
  if (!grab.moved) return lose ? undefined : turn(i);
  if (lose || held < 0) return drop1();
  shown[i].x = grab.x + grab.dx;
  shown[i].y = grab.y + grab.dy - grab.up;
  aim();
  const to = ghost,
    q = shown[i],
    [cx, cy] = cell(q.x, q.y),
    over = cx > 0 && cy > 0 && cx < f.w && cy < f.h;
  held = -1;
  ghost = null;
  if (to) put(i, to);
  else if (over && grab.from) {
    spots[i] = grab.from;
    play("back");
    after();
  } else put(i, null);
};
cv.addEventListener("pointerup", (e) => letGo(e));
cv.addEventListener("pointercancel", (e) => letGo(e, true));
$("wishes").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (!b || mode !== "play") return;
  wake();
  const i = +b.dataset.w!,
    w = f.wishes[i];
  play("wish");
  say(wishOf(f, w), i);
  bad = spots[w.a] && stateOf(w, cover(f, spots)) === false ? [w.a] : [];
  look();
};
$("hint").onclick = hint;
$("home").onclick = pause;
$("street").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b?.dataset.h) start(b.dataset.h);
};
$("today").onclick = () => start("today");
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("watch").onclick = () => {
  wake();
  startAd();
};
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    return;
  }
  if (mode === "party" && e.key === "Enter" && party > 1) return ended();
  if (mode !== "play" || grab.id >= 0) return;
  if (/^[1-9]$/.test(e.key) && +e.key <= f.pieces.length) {
    /* a piece in the hand, over the middle of the floor */
    drop1();
    key = +e.key - 1;
    const s = spots[key],
      [w, h] = boxOf(key);
    lift(key);
    shown[key].x = view.x + (s ? s.x + w / 2 : Math.floor((f.w - w) / 2) + w / 2) * view.k;
    shown[key].y = view.y + (s ? s.y + h / 2 : Math.floor((f.h - h) / 2) + h / 2) * view.k;
    aim();
  } else if (e.key === "h") hint();
  else if (key >= 0 && held === key) {
    if (e.key.startsWith("Arrow")) {
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]!;
      shown[key].x = clamp(shown[key].x + dx * view.k, view.x, view.x + f.w * view.k);
      shown[key].y = clamp(shown[key].y + dy * view.k, view.y, view.y + f.h * view.k);
    } else if (e.key === " ") {
      turns[key]++;
      play("turn");
    } else if (e.key === "Enter" || e.key === "Backspace") {
      const i = key,
        to = e.key === "Enter" ? ghost : null;
      key = held = -1;
      ghost = null;
      put(i, to);
    } else return;
    e.preventDefault();
    if (held >= 0) aim();
  }
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});

const tick = (dt: number) => {
  time += dt;
  if (mode === "menu") return;
  if (mode === "ad") adTick(dt);
  if (mode === "party") {
    party += dt;
    night = clamp(party / 0.9, 0, 1);
    const long = Math.max(...walkers.map((w) => w.wait + w.way.length / 3.2), 0);
    if (party > long + 1.3) ended();
  } else if (mode === "over" && party >= 0) party += dt;
  const e = still ? 1 : 1 - Math.exp(-dt * 16);
  f.pieces.forEach((_, i) => {
    const q = shown[i],
      to = goal(i);
    if (i === held) {
      if (mode === "play" && key < 0) {
        q.x += (grab.x + grab.dx - q.x) * Math.min(1, e * 2.4);
        q.y += (grab.y + grab.dy - grab.up - q.y) * Math.min(1, e * 2.4);
      }
      if (mode === "play") {
        q.s += (1.03 - q.s) * e;
        q.r += (to.r - q.r) * e;
        aim();
      }
      return;
    }
    q.x += (to.x - q.x) * e;
    q.y += (to.y - q.y) * e;
    q.s += (to.s - q.s) * e;
    q.r += (to.r - q.r) * e;
  });
  draw(g, view, scene());
  g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  bits.draw(g, dt);
  if (adFinger) {
    const [x, y, d] = adFinger;
    g.save();
    g.translate(x, y + (1 - d) * 12);
    g.rotate(-0.35);
    g.scale(1.2, 1.2);
    curve(
      g,
      "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
      0,
      0,
      "#fff",
      3,
    );
    g.restore();
  }
};
Object.assign(window, {
  goBack: () => {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "party") ended();
    else if (mode === "over") menu();
    else return false;
    return true;
  },
  flat: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get f() {
      return f;
    },
    get spots() {
      return spots;
    },
    get turns() {
      return turns;
    },
    get said() {
      return $("say").textContent;
    },
    homes,
    start,
    menu,
    tick,
    hint,
    put,
    /** Laid there if it fits. */
    trial: (i: number, s: Spot) => {
      const old = spots[i];
      spots[i] = null;
      put(i, fits(i, s) ? s : old);
    },
    /** Where the face on a room is, and how big. */
    face: (i: number) => (f.pieces[i].who ? faceOn(f, i, shown[i], view.k) : null),
    /** Where a piece is on the screen, and where a spot would be. */
    at: (i: number, s?: Spot) => {
      if (!s) return [shown[i].x, shown[i].y, shown[i].s * view.k];
      const [w, h] = boxOf(i, s.turn);
      return [view.x + (s.x + w / 2) * view.k, view.y + (s.y + h / 2) * view.k, view.k];
    },
  },
});
save = saved("flat", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, row: 0 };
if (!save.left || typeof save.left !== "object") delete save.left;
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames(tick);
});
