// The last train: drawing, dragging and menus. The rules are in rules.ts, the journeys in journeys.ts.
import {
  $,
  chaptersOf,
  clamp,
  fonts,
  frames,
  keep,
  leaving,
  levelList,
  makeBits,
  once,
  saved,
  settle,
  show,
  starRow,
  still,
} from "../../../shared/kit";
import { figures, t } from "../../../shared/texts";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import * as A from "./art";
import { chapters, levels } from "./journeys";
import * as R from "./rules";
import type { Gift, Happening, Journey, Kind, Person, State, Thing } from "./rules";
import { mood, play, wake } from "./sound";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "info" | "pause" | "station";
interface Save {
  done: Record<string, number>;
  known: string[];
  seen: boolean;
}
let save: Save = { done: {}, known: [], seen: false };
let level: Journey = levels[0],
  s: State = R.start(level),
  mode: Mode = "menu",
  /** The train as it stood at the last station, to go back to. */
  mark: { s: State; name: string; told: string[] } | null = null,
  /** What went wrong on the way, for the card at the end. */
  told: string[] = [],
  /** Who is in the hand. While somebody is, time waits. */
  held: string | null = null,
  drag: { x: number; y: number } | null = null,
  fast = false,
  time = 0,
  tipT = 0,
  /** Seconds for which the sentence on the screen is still new to whoever reads it. */
  unread = 0,
  /** Nothing is left to eat, and that is not said yet. */
  empty = false,
  overAt = -1,
  shake = 0,
  rest = 0,
  adT = 0,
  adStep = 0,
  finger: [number, number, number] | null = null;
const store = () => keep("train", JSON.stringify(save));
const bits = makeBits();
const { C, H, W, FLOOR, mix, spot } = A;
const label = (id: string) => (chapters.some((c) => c.levels.some((l) => l.id === id)) ? list.label(id) : "");
const chapter = () =>
  Math.max(
    0,
    chapters.findIndex((c) => c.levels.includes(level)),
  );
const name = (id: string) => t(R.who(id).name);
/** Ida, Bo and Mika. */
const and = (ids: string[]) => {
  const all = ids.map(name);
  return all.length < 2
    ? all.join("")
    : t("{list} and {last}", { list: all.slice(0, -1).join(t(", ")), last: all[all.length - 1] });
};

/* ---------- where things are: the cab of the engine starts at 0, the wagons follow to the left ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!;
const STEP = W + 12,
  NOSE = 142,
  /** How far one second at normal speed is. */
  FAST = 165;
let dpr = 1,
  S = 0,
  OX = 0,
  GY = 0,
  tilt = 0,
  strip = 0;
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0;
  strip = px("--sat") + 56;
  const top = strip + 100,
    bottom = innerHeight - px("--sab") - (mode === "ad" ? 60 : cells() > 4 ? 142 : 78);
  GY = top + (bottom - top) * 0.74;
  room = bottom - top;
};
let room = 300;
/** Cards below: the people, and the button that leaves a wagon. */
const cells = () => s.people.length + (save.known.includes("cut") && s.wagons.length > 1 ? 1 : 0);
const wagonX = (n: number) => -n * STEP;
/** Rolls the picture so that the whole train fits, with some air where they come from. */
const look = (dt: number) => {
  const n = s.wagons.length - 1,
    q = level.line[s.next],
    back = s.on || s.gap < 9 ? 66 : 20,
    front =
      s.tree > 0 ||
      (q?.what === "horde" && q.at - s.x < R.SEES - 3) ||
      s.waits.length ||
      ((q?.what === "waits" || q?.what === "above") && q.at - s.x < 6)
        ? 96
        : 4,
    wide = Math.min(innerWidth, 900),
    to = Math.min(wide / (n * STEP + NOSE + back + front), (room * 0.74) / 215, 1.5),
    ox = (innerWidth - to * (n * STEP + NOSE + back + front)) / 2 + to * (n * STEP + back),
    k = S && dt ? 1 - Math.exp(-dt * 2.2) : 1;
  S += (to - S) * k;
  OX += (ox - OX) * k;
};
const onScreen = (x: number, y: number): [number, number] => {
  const c = Math.cos(tilt),
    d = Math.sin(tilt);
  return [OX + (x * c - y * d) * S, GY + (x * d + y * c) * S];
};
const inScene = (x: number, y: number): [number, number] => {
  const a = (x - OX) / S,
    b = (y - GY) / S,
    c = Math.cos(tilt),
    d = Math.sin(tilt);
  return [a * c + b * d, b * c - a * d];
};
const roomX = (n: number) => (n ? wagonX(n) : 0);
/** Rooms are counted from the top, the engine has only the lower one. */
const floorOf = (n: number, deck: number) => FLOOR - (n ? (s.wagons[n].rooms.length - 1 - deck) * H : 0);
const placeOf = (p: Person): [number, number] => {
  const k = R.kind(s, p),
    all = R.inside(s, p.wagon, p.deck),
    i = clamp(all.indexOf(p), 0, 2),
    [x, y] = A.PLACES[k][i],
    up = k === "gun" && i === 0 && !p.out && p.walk <= 0 ? -20 : 0;
  if (R.doing(s, p) === "fight") return [roomX(p.wagon) + 16 + i * 26, floorOf(p.wagon, p.deck)];
  if (k === "beds" && p.out) return [roomX(p.wagon) + 34 + i * 18, floorOf(p.wagon, p.deck)];
  return [roomX(p.wagon) + x, floorOf(p.wagon, p.deck) + y + up];
};
/** Where everybody is drawn: they walk there after they were sent. */
let seen: Record<string, { x: number; y: number }> = {};
/** Zombies that fly off, and wagons that stay behind. */
let flying: { x: number; y: number; vx: number; vy: number; t: number; seed: number }[] = [],
  behind: { x: number; v: number; wagon: R.Wagon; people: string[]; on: number; t: number }[] = [],
  /** When the last crowd came down from above. */
  landed = -9,
  flash = 0,
  aim = 0;

/* ---------- what happens, with sound ---------- */
const lastX = () => roomX(s.wagons.length - 1),
  hang = (i: number): [number, number] => [
    lastX() - 9 - (i % 3) * 13 - (i > 8 ? 7 : 0),
    -8 - Math.floor((i % 9) / 3) * 50 - (i % 3) * 9,
  ];
/** Where they are on the engine: in front, on the boiler, on the cab, and the rest on top of those. */
const SEATS: [number, number, "run" | "hang"][] = [
  [136, -14, "hang"],
  [88, -71, "run"],
  [58, -104, "run"],
  [22, -104, "run"],
  [126, -68, "run"],
  [40, -104, "run"],
  [4, -104, "run"],
  [140, -48, "hang"],
];
const perch = (i: number): [number, number] => [SEATS[i % 8][0] + (i > 7 ? 7 : 0), SEATS[i % 8][1] - (i > 7 ? 24 : 0)];
const drop = (x: number, y: number, back = -1) =>
  flying.push({ x, y, vx: back * (120 + spot(flying.length, time) * 80), vy: -150, t: 0, seed: (time * 97) | 0 });
const tips: Record<string, string> = {
  tunnel: "A tunnel! Nobody may be on the roof at the gun.",
  bridge: "The bridge is too weak for this train. Nobody at the fire until you are over.",
  tree: "A tree! Everybody at the engine helps to clear it.",
  above: "They stand on the footbridge! Faster: two or three at the fire, then most of them miss.",
};
let warned = new Set<string>(),
  /** Has anybody pushed one of those off who sit on the engine now? */
  heaved = false;
const tell = (log: Happening[]) => {
  for (const e of log) {
    if (e.what === "shot") {
      play("shot");
      flash = 1;
      const ahead = !s.on && s.wagons.some((w) => w.rooms.includes("gun")) && level.line[s.next]?.what === "horde";
      if (ahead) drop(NOSE + 40 + spot(s.horde, 3) * 50, -10, 1);
      else drop(...hang(s.on));
    } else if (e.what === "pushed") {
      play("push");
      drop(...hang(s.on));
    } else if (e.what === "climbs") play("climb");
    else if (e.what === "grab") {
      play("climb");
      tip(
        t(
          e.n > 1
            ? "{n} were left. Now they hang on the last wagon!"
            : "{n} was left. Now they hang on the last wagon!",
          { n: e.n },
        ),
        4,
      );
    } else if (e.what === "lands") {
      if (s.top <= e.n) heaved = false;
      play("lands");
      landed = time;
      shake = 7;
      const q = level.line[s.next - 1],
        past = q?.what === "above" ? q.n - e.n : 0;
      for (let i = 0; i < Math.min(8, past); i++) drop(-40 - spot(i, 61) * 160, -236, -0.6);
      tip(
        s.people.some((p) => !p.wagon)
          ? t("{n} landed on the engine! Nobody can stoke until they are pushed off.", { n: e.n })
          : t("{n} landed on the engine, and nobody is there to push them off!", { n: e.n }),
        4.5,
      );
    } else if (e.what === "heaved") {
      heaved = true;
      play("push");
      drop(...perch(s.top), 1);
      if (!s.top) tip(t("The engine is free. Back to the fire!"), 2.5);
    } else if (e.what === "swept") {
      play("scrape");
      for (let i = 0; i < Math.min(9, e.n); i++) drop(...perch(i));
      tip(t("The tunnel swept the engine clean."), 3.5);
    } else if (e.what === "engine") {
      play("lost");
      shake = 14;
      const where = nextStation(),
        crowd = level.line[s.next - 1];
      const pushed = heaved || s.people.some((p) => !p.wagon);
      told.push(
        `${t(
          where
            ? pushed
              ? "Before {where}: too many sat on the engine, and it broke."
              : "Before {where}: too many sat on the engine, nobody pushed them off, and it broke."
            : pushed
              ? "On the last stretch: too many sat on the engine, and it broke."
              : "On the last stretch: too many sat on the engine, nobody pushed them off, and it broke.",
          { where },
        )} ${t(
          crowd && slow(crowd)
            ? "On a weak bridge you can't be fast, so have two or three people at the engine to push them off."
            : s.coal < 1
              ? "There was no coal left, so the train crept, and nearly all of them landed. Keep some for the next footbridge."
              : "The faster you go under a footbridge, the fewer hit it.",
        )}`,
      );
    } else if (e.what === "scraped") {
      play("scrape");
      for (let i = 0; i < Math.min(9, e.n); i++) drop(...hang(i));
      tip(t("The tunnel swept them all off."), 3.5);
    } else if (e.what === "bump") {
      play("bump");
      shake = 6;
      tip(t("Bang! {name} was still on the roof, and is out for a while.", { name: name(e.id) }), 4);
    } else if (e.what === "asleep") {
      play("yawn");
      if (!R.under(level, s, "tunnel"))
        tip(t("{name} fell asleep on the floor. No bed was free, or none was quiet.", { name: name(e.id) }), 4);
    } else if (e.what === "hungry") {
      empty = true;
    } else if (e.what === "nocoal") {
      play("hungry");
      tip(t("The coal is gone. The train only creeps now."), 4.5);
    } else if (e.what === "tree") {
      play("tree");
      play("brake");
      shake = 10;
      bits.burst(NOSE + 6, -20, 16, ["#5da24f", C.wood], 160, 300, 4, 0.8, 2);
      tip(t(tips.tree), 5);
    } else if (e.what === "clear") {
      play("clear");
      bits.burst(NOSE + 10, -12, 14, [C.wood, C.woodL, "#5da24f"], 170, 300, 4, 0.7, 2);
    } else if (e.what === "crack") {
      play("crack");
      shake = 7;
      if (once("crack-tip", 4000)) tip(t("The bridge breaks! Too fast. Get everybody away from the fire."), 3.5);
    } else if (e.what === "lost") {
      play(e.cut ? "cut" : "lost");
      shake = e.cut ? 4 : 14;
      const n = s.wagons.length;
      behind.push({ x: roomX(n), v: 0, wagon: e.wagon, people: e.people, on: e.cut ? 6 : 9, t: 0 });
      const where = nextStation(),
        who = and(e.people);
      if (e.cut)
        told.push(
          t(where ? "Before {where}: you left a wagon behind." : "On the last stretch: you left a wagon behind.", {
            where,
          }),
        );
      else {
        told.push(
          who
            ? t(
                where
                  ? "Before {where}: the last wagon broke, and {who} had to jump off."
                  : "On the last stretch: the last wagon broke, and {who} had to jump off.",
                { where, who },
              )
            : t(where ? "Before {where}: the last wagon broke." : "On the last stretch: the last wagon broke.", {
                where,
              }),
        );
        if (!s.over)
          tip(
            who
              ? t("The wagon is gone, and {who} with it.", { who })
              : t("The last wagon is gone. Nobody was in there."),
            5,
          );
      }
    } else if (e.what === "aboard") {
      play("gift");
      const q = level.line.find((q) => q.what === "waits" && q.ids.includes(e.id));
      seen[e.id] = { x: q ? spotOf(q.at, 0) : 0, y: 0 };
      const weak = R.under(level, s, "bridge");
      tip(
        `${t("{name} is on board, and tired.", { name: name(e.id) })} ${
          s.waits.length
            ? t(
                s.waits.length > 1 ? "Not yet! {who} still want to jump on." : "Not yet! {who} still wants to jump on.",
                { who: and(s.waits) },
              )
            : t(
                weak && s.wagons.length - 1 > weak.holds
                  ? "But slowly, you are still on the bridge!"
                  : "Back to the fire!",
              )
        }`,
        3.5,
      );
      cards();
    } else if (e.what === "missed") {
      play("hungry");
      const where = nextStation();
      told.push(
        t(
          where
            ? "Before {where}: the train was too fast for {name}."
            : "On the last stretch: the train was too fast for {name}.",
          { where, name: name(e.id) },
        ),
      );
      tip(t("Too fast! {name} could not jump on, and has to walk.", { name: name(e.id) }), 5);
    } else if (e.what === "station") {
      play("brake");
      play("whistle");
    } else if (e.what === "sea") play("sea");
  }
};
const nextStation = () => {
  const q = level.line.slice(s.next).find((q) => q.what === "station");
  return q?.what === "station" ? t(q.name) : "";
};

/* ---------- sending people ---------- */
const send = (id: string, wagon: number, deck: number): boolean => {
  const p = s.people.find((q) => q.id === id);
  if (!p || (p.wagon === wagon && p.deck === deck)) return false;
  if (!R.send(s, id, wagon, deck)) {
    play("no");
    tip(t("Three people fit in a room, no more."), 2.5);
    return false;
  }
  play("walk");
  return true;
};
/** The hand has somebody: what this one is good at. */
const WHERE: Record<R.Job, string> = {
  engine: "Time waits. Where should {name} go? Best at the fire.",
  kitchen: "Time waits. Where should {name} go? Best at the stove.",
  workshop: "Time waits. Where should {name} go? Best at the workbench.",
  gun: "Time waits. Where should {name} go? Best at the gun.",
  door: "Time waits. Where should {name} go? Good at pushing them off, and slow to get tired.",
  none: "",
};
const choose = (id: string | null) => {
  held = id;
  drag = null;
  if (id) {
    play("pick");
    tip(t(WHERE[R.who(id).good], { name: name(id) }), 99);
  } else if (tipT > 50) tip("");
  cards();
};
const cut = () => {
  const last = s.wagons.length - 1,
    who = s.people.filter((p) => p.wagon === last).map((p) => p.id);
  if (last < 1) return;
  if (who.length) {
    play("no");
    tip(
      t(who.length > 1 ? "{who} are still in the last wagon." : "{who} is still in the last wagon.", { who: and(who) }),
      3,
    );
    return;
  }
  /* it can't be taken back, so it takes two taps */
  if (armed < time) {
    armed = time + 3;
    play("pick");
    cards();
    return;
  }
  armed = 0;
  const log: Happening[] = [];
  if (R.uncouple(s, log)) tell(log);
  cards();
};

/* ---------- the cards of the people ---------- */
let row = "",
  /** Until when a second tap leaves the wagon. */
  armed = 0;
const portraits: Record<string, CanvasRenderingContext2D> = {};
const cards = () => {
  const can = save.known.includes("cut") && s.wagons.length > 1 && mode !== "ad",
    key = s.people.map((p) => p.id).join() + can;
  if (key !== row) {
    row = key;
    $("bar").innerHTML =
      s.people
        .map((p) => `<button data-id="${p.id}"><canvas width="80" height="92"></canvas>${name(p.id)}<i></i></button>`)
        .join("") + (can ? `<button id="cut">${t("Leave last wagon")}</button>` : "");
    for (const c of $("bar").querySelectorAll("canvas"))
      portraits[(c.parentElement as HTMLElement).dataset.id!] = c.getContext("2d")!;
    size();
  }
  for (const b of $("bar").querySelectorAll<HTMLElement>("[data-id]")) {
    const p = s.people.find((q) => q.id === b.dataset.id)!,
      d = R.doing(s, p),
      e = Math.round(p.energy * 20) / 20;
    b.classList.toggle("on", held === p.id);
    b.classList.toggle("out", p.out);
    b.style.setProperty("--e", `${e}`);
    b.style.setProperty("--c", e > 0.5 ? "#46a35a" : e > 0.22 ? "#e0912a" : "#d8483c");
    b.setAttribute(
      "aria-label",
      t("{name}, {what}, {n} percent awake", {
        name: name(p.id),
        what: t(
          d === "fight"
            ? "fights"
            : d === "out"
              ? "asleep on the floor"
              : d === "walk"
                ? "on the way"
                : d === "beds"
                  ? "in bed"
                  : A.NAMES[d as Kind],
        ),
        n: Math.round(p.energy * 100),
      }),
    );
    const q = portraits[p.id];
    q.setTransform(2, 0, 0, 2, 0, 0);
    q.clearRect(0, 0, 40, 46);
    A.portrait(q, p.id, 20, 19, 1.2, p.out || (d === "beds" && p.walk <= 0) ? "sleep" : "stand", 1 - p.energy, time);
    const good = R.who(p.id).good;
    if (good !== "none") A.sign(q, good, 31, 37, 0.56);
  }
  const c = document.getElementById("cut");
  if (c) {
    if (armed && time > armed) armed = 0;
    c.classList.toggle(
      "no",
      s.people.some((p) => p.wagon === s.wagons.length - 1),
    );
    c.classList.toggle("calm", !s.on && !armed);
    const say = t(armed > time ? "Really? Tap again" : "Leave last wagon");
    if (c.textContent !== say) c.textContent = say;
  }
};

/* ---------- drawing: the land ---------- */
interface Land {
  kind: "city" | "hills" | "snow" | "sea";
  sky: [number[], number[], number[]];
  far: string;
  near: string;
  ground: string;
  edge: string;
  spots: string;
  /** No stars. */
  day?: boolean;
}
const LANDS: Land[] = [
  {
    kind: "city",
    sky: [
      [30, 24, 78],
      [92, 60, 130],
      [214, 110, 120],
    ],
    far: "#3a2c6e",
    near: "#4a3a7e",
    ground: "#5a4a86",
    edge: "#7a66a6",
    spots: "#6a5896",
  },
  {
    kind: "hills",
    sky: [
      [24, 34, 88],
      [66, 80, 150],
      [240, 160, 130],
    ],
    far: "#3c4a86",
    near: "#3f6a6e",
    ground: "#4d7a5a",
    edge: "#7fae6a",
    spots: "#43704f",
  },
  {
    kind: "snow",
    sky: [
      [34, 48, 104],
      [96, 124, 190],
      [206, 214, 240],
    ],
    far: "#7f94c8",
    near: "#a4b6e0",
    ground: "#dfe8fa",
    edge: "#ffffff",
    spots: "#c3d1ef",
  },
  {
    kind: "sea",
    sky: [
      [44, 40, 104],
      [150, 90, 150],
      [255, 190, 130],
    ],
    far: "#3f8ec4",
    near: "#7a8f5e",
    ground: "#c9b27a",
    edge: "#ead9a0",
    spots: "#b59d66",
  },
  /* back along the line: the coast in the morning, the low land, the mountain, and the city on the last evening */
  {
    kind: "sea",
    sky: [
      [70, 130, 200],
      [140, 190, 230],
      [255, 226, 186],
    ],
    far: "#4a9fd0",
    near: "#8aa86a",
    ground: "#dcc48a",
    edge: "#f6e8b6",
    spots: "#c8ad74",
    day: true,
  },
  {
    kind: "hills",
    sky: [
      [44, 66, 110],
      [110, 140, 160],
      [230, 200, 150],
    ],
    far: "#5a7f8c",
    near: "#4f8078",
    ground: "#5e8a5e",
    edge: "#a6c47a",
    spots: "#507a56",
    day: true,
  },
  {
    kind: "snow",
    sky: [
      [18, 24, 66],
      [46, 62, 120],
      [130, 150, 200],
    ],
    far: "#55689e",
    near: "#7f92c4",
    ground: "#c9d6f0",
    edge: "#ffffff",
    spots: "#aebfe2",
  },
  {
    kind: "city",
    sky: [
      [40, 18, 60],
      [130, 44, 90],
      [244, 120, 80],
    ],
    far: "#4a2050",
    near: "#5c2f5c",
    ground: "#6a4468",
    edge: "#946a8a",
    spots: "#7a5276",
  },
  /* the next town: along the coast in the evening, and its streets at night */
  {
    kind: "sea",
    sky: [
      [58, 40, 110],
      [200, 96, 130],
      [255, 190, 150],
    ],
    far: "#5f78b8",
    near: "#7d6f8e",
    ground: "#a8908a",
    edge: "#dcc4ae",
    spots: "#937c7c",
  },
  {
    kind: "city",
    sky: [
      [14, 30, 60],
      [34, 78, 110],
      [120, 170, 170],
    ],
    far: "#1f3f62",
    near: "#2c5470",
    ground: "#3c5f74",
    edge: "#6f9aa4",
    spots: "#335366",
  },
];
/** The very last journey goes down to the sea again. */
const landOf = () => LANDS[({ all: 3, street: 8 } as Record<string, number>)[level.id] ?? chapter()];
const MORNING = [
  [104, 170, 232],
  [176, 212, 240],
  [255, 222, 170],
];
const rgb = (a: number[]) => `rgb(${a.join()})`;
const hills = (x: number, a: number, b: number, off: number) =>
  Math.sin((x + off) * a + 1) * b + Math.sin((x + off) * a * 2.7) * b * 0.35;
const land = () => {
  const w = innerWidth,
    h = innerHeight,
    l = landOf(),
    way = s.x * FAST,
    sky = g.createLinearGradient(0, 0, 0, GY);
  /* the last journey ends in the morning */
  const dawn = toSea() ? clamp((s.x / level.long - 0.6) / 0.38, 0, 1) : 0;
  l.sky.forEach((c, i) =>
    sky.addColorStop([0, 0.6, 1][i], rgb(c.map((v, k) => Math.round(mix(v, MORNING[i][k], dawn))))),
  );
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.fillStyle = `rgba(255,255,255,${l.day ? 0 : 0.75 * (1 - dawn)})`;
  for (let i = 0; i < 46; i++) {
    const r = 0.7 + spot(i, 3);
    g.fillRect(spot(i, 1) * w, spot(i, 2) * GY * 0.6, r * 1.4, r * 1.4);
  }
  /* the moon goes down as the train goes on */
  const m = clamp(s.x / level.long, 0, 1),
    mx = w * mix(0.82, 0.62, m),
    my = mix(strip + 128, strip + 175, m);
  g.fillStyle = l.kind === "sea" && m > 0.75 ? "#ffd98a" : "#fff3cf";
  g.beginPath();
  g.arc(mx, my, 23 + dawn * 7, 0, 7);
  g.fill();
  /* far away */
  g.fillStyle = l.far;
  g.beginPath();
  g.moveTo(0, GY);
  if (l.kind === "sea") {
    g.rect(0, GY - 62, w, 80);
    g.fill();
    g.fillStyle = "rgba(255,240,200,.5)";
    for (let i = 0; i < 16; i++)
      g.fillRect(mx - 34 + spot(i, 7) * 60 + Math.sin(time + i) * 5, GY - 58 + i * 3.6, 16, 1.8);
  } else if (l.kind === "city") {
    for (let i = Math.floor((way * 0.05) / 46) - 1; i < (way * 0.05 + w) / 46 + 1; i++) {
      const bh = 40 + spot(i, 9) * 95;
      g.rect(i * 46 - way * 0.05, GY - 40 - bh, 38 + spot(i, 8) * 12, bh + 60);
    }
    g.fill();
    g.fillStyle = "#ffd98a";
    for (let i = Math.floor((way * 0.05) / 46) - 1; i < (way * 0.05 + w) / 46 + 1; i++)
      for (let k = 0; k < 4; k++)
        if (spot(i * 7 + k, 12) > 0.66)
          g.fillRect(i * 46 - way * 0.05 + 7 + (k % 2) * 15, GY - 56 - k * 17 - spot(i, 13) * 10, 5, 7);
  } else {
    for (let x = 0; x <= w + 16; x += 16) g.lineTo(x, GY - 92 - hills(x, 0.012, 32, way * 0.05));
    g.lineTo(w, GY);
    g.fill();
  }
  g.fillStyle = l.near;
  g.beginPath();
  g.moveTo(0, GY + 4);
  for (let x = 0; x <= w + 12; x += 12) g.lineTo(x, GY - 34 - hills(x, 0.017, 15, way * 0.16));
  g.lineTo(w, GY + 4);
  g.fill();
  return l;
};
/** The journeys that end at the sea, in the morning. */
const toSea = () => ["sea", "all", "street"].includes(level.id);
/** Where something on the line is now, seen from the train. */
const onLine = (at: number) => NOSE + (at - s.x) * FAST;
const ground = (l: Land) => {
  const left = -OX / S - 80,
    right = (innerWidth - OX) / S + 80,
    way = s.x * FAST,
    deep = (innerHeight - GY) / S + 120,
    gap = level.line.find(
      (q): q is Extract<Thing, { what: "bridge" }> =>
        q.what === "bridge" && onLine(q.at + q.long) > left && onLine(q.at) < right,
    ),
    a = gap ? clamp(onLine(gap.at), left, right) : right,
    b = gap ? clamp(onLine(gap.at + gap.long), left, right) : right;
  const plot = (x: number, w: number) => {
    if (w <= 0) return;
    g.fillStyle = l.ground;
    g.fillRect(x, 4, w, deep);
    g.fillStyle = l.edge;
    g.fillRect(x, 3, w, 5);
  };
  plot(left, a - left);
  plot(b, right - b);
  if (gap) {
    /* the gorge, and legs that look as weak as they are */
    const deepC = g.createLinearGradient(0, 0, 0, deep);
    deepC.addColorStop(0, l.near);
    deepC.addColorStop(1, "#241a44");
    g.fillStyle = deepC;
    g.fillRect(a, 4, b - a, deep);
    const from = onLine(gap.at);
    for (let x = from + 40; x < b; x += 92) {
      if (x < left - 60 || x < a) continue;
      A.line(g, [x, 8, x - 13, deep], C.ink, 10);
      A.line(g, [x, 8, x - 13, deep], C.wood, 5);
      A.line(g, [x + 14, 8, x + 27, deep], C.ink, 10);
      A.line(g, [x + 14, 8, x + 27, deep], C.wood, 5);
      A.line(g, [x - 5, 50, x + 22, 90], C.woodD, 4);
    }
    A.line(g, [a, 8, b, 8], C.ink, 11);
    A.line(g, [a, 8, b, 8], C.woodL, 6);
  }
  /* spots on the ground, poles and bushes */
  g.fillStyle = l.spots;
  for (let i = Math.floor((way + left) / 90); i < (way + right) / 90; i++) {
    const x = i * 90 - way + spot(i, 21) * 50;
    if (gap && x > a - 40 && x < b + 40) continue;
    g.beginPath();
    g.ellipse(x, 30 + spot(i, 22) * (deep - 130), 20 + spot(i, 23) * 26, 3.4, 0, 0, 7);
    g.fill();
  }
  for (let i = Math.floor((way + left) / 330) - 1; i < (way + right) / 330 + 1; i++) {
    const x = i * 330 - way;
    if (gap && x > a - 40 && x < b + 40) continue;
    A.line(g, [x, 4, x, -196], C.ink, 6);
    A.line(g, [x, 4, x, -196], "#7a5a4e", 2.6);
    A.line(g, [x - 13, -182, x + 13, -182], C.ink, 5);
    g.strokeStyle = "rgba(35,18,59,.6)";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x, -182);
    g.quadraticCurveTo(x + 165, -158, x + 330, -182);
    g.stroke();
  }
  /* sleepers and rails */
  for (let i = Math.floor((way + left) / 26); i < (way + right) / 26; i++) {
    g.fillStyle = C.ink;
    g.fillRect(i * 26 - way, 1, 15, 7);
    g.fillStyle = C.woodD;
    g.fillRect(i * 26 - way + 1.6, 2.4, 11.8, 4);
  }
  A.line(g, [left, 0.6, right, 0.6], C.ink, 5);
  A.line(g, [left, 0, right, 0], "#c6ccdf", 2);
};
/** Houses at the stations, behind the train. */
const places = () => {
  for (const q of level.line) {
    if (q.what !== "station") continue;
    const x = onLine(q.at) - 150;
    if (x < -OX / S - 330 || x > (innerWidth - OX) / S + 330) continue;
    g.fillStyle = C.ink;
    g.fillRect(x - 263, -204, 306, 210);
    g.fillStyle = "#c98a5c";
    g.fillRect(x - 260, -201, 300, 206);
    g.fillStyle = "#a8564e";
    g.beginPath();
    g.moveTo(x - 285, -198);
    g.lineTo(x - 235, -244);
    g.lineTo(x + 15, -244);
    g.lineTo(x + 65, -198);
    g.closePath();
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.stroke();
    g.font = "800 26px 'Baloo 2'";
    const here = t(q.name),
      wide = g.measureText(here).width + 34;
    g.fillStyle = C.ink;
    g.beginPath();
    g.roundRect(x - 110 - wide / 2 - 3, -243, wide + 6, 42, 9);
    g.fill();
    g.fillStyle = "#fff6df";
    g.beginPath();
    g.roundRect(x - 110 - wide / 2, -240, wide, 36, 7);
    g.fill();
    A.words(g, here, x - 110, -213, 26, C.ink, 0);
  }
};
/** Where somebody who waits stands: a little apart, so that one sees how many there are. */
const spotOf = (at: number, i: number) => onLine(at) + 70 + i * 34;
const waiting = () => {
  for (const [n, q] of level.line.entries()) {
    if (q.what !== "waits") continue;
    const there = n < s.next ? q.ids.filter((id) => s.waits.includes(id) || missed(id, n)) : q.ids;
    if (there.length)
      A.words(g, and(there), spotOf(q.at, (there.length - 1) / 2), -66, Math.max(15, 13 / S), "#fff", 4);
    there.forEach((id, i) => {
      const x = spotOf(q.at, i);
      if (x < -OX / S - 60 || x > (innerWidth - OX) / S + 60) return;
      /* a lamp on the ground, so that they are seen in the dark */
      g.fillStyle = "rgba(255,201,40,.2)";
      g.beginPath();
      g.arc(x, -18, 40, 0, 7);
      g.fill();
      A.person(
        g,
        id,
        x,
        0,
        n < s.next && !s.waits.length ? "stand" : "cheer",
        held ? 0.4 : time + i,
        x > 0 ? -1 : 1,
        0.4,
      );
    });
  }
};
/** Too fast for this one, just now. */
const missed = (id: string, n: number) => s.left.includes(id) && level.line[n].at > s.x - 14;
/** Rock above and behind, while the line is in the hill. */
const rock = (front: boolean) => {
  for (const q of level.line) {
    if (q.what !== "tunnel") continue;
    const left = -OX / S - 60,
      right = (innerWidth - OX) / S + 60,
      a = clamp(onLine(q.at), left, right),
      b = clamp(onLine(q.at + q.long) + 60, left, right);
    if (b - a <= 1) continue;
    const up = -GY / S - 60;
    if (!front) {
      g.fillStyle = "#2a2148";
      g.fillRect(a, -230, b - a, 236);
      const way = s.x * FAST;
      g.fillStyle = "#3a2f60";
      for (let i = Math.floor((way + a) / 70); i < (way + b) / 70; i++) {
        const x = i * 70 - way + spot(i, 31) * 30;
        if (x > a + 4 && x < b - 34) g.fillRect(x, -210 + spot(i, 32) * 170, 26, 9);
      }
      for (let i = Math.floor((way + a) / 420); i < (way + b) / 420; i++) {
        const x = i * 420 - way + 60;
        if (x < a + 10 || x > b - 10) continue;
        g.fillStyle = "rgba(255,201,40,.16)";
        g.beginPath();
        g.arc(x, -196, 40, 0, 7);
        g.fill();
        g.fillStyle = C.gold;
        g.beginPath();
        g.arc(x, -196, 6, 0, 7);
        g.fill();
      }
      continue;
    }
    g.fillStyle = "#5d5288";
    g.fillRect(a, up, b - a, -206 - up);
    g.fillStyle = C.ink;
    g.fillRect(a, -210, b - a, 5);
    for (const x of [onLine(q.at), onLine(q.at + q.long) + 60]) {
      if (x < left || x > right) continue;
      A.line(g, [x, up, x, 2], C.ink, 20);
      A.line(g, [x, up, x, 2], "#9a8fb4", 13);
    }
  }
};
const snowfall = (dt: number) => {
  const on = R.under(level, s, "snow") || (landOf().kind === "snow" && !R.under(level, s, "tunnel"));
  if (!on) return;
  drift += dt * (0.12 + s.speed * 0.3) * (held ? 0 : 1);
  const hard = !!R.under(level, s, "snow");
  g.fillStyle = "rgba(255,255,255,.9)";
  for (let i = 0; i < (still ? 14 : hard ? 90 : 24); i++) {
    const v = 0.6 + spot(i, 43) * 0.8,
      x = (((spot(i, 41) - drift * v * 2) % 1) + 1) % 1,
      y = (spot(i, 42) + drift * v) % 1;
    g.beginPath();
    g.arc(x * innerWidth, y * innerHeight, hard ? 3 : 2, 0, 7);
    g.fill();
  }
};
let drift = 0;

/* ---------- drawing: the line ahead ---------- */
const AHEAD = 60,
  LINE = () => {
    const wide = Math.min(innerWidth - 16, 624),
      x = (innerWidth - wide) / 2;
    return { x, wide, me: x + wide * 0.27, k: (wide * 0.73 - 14) / AHEAD };
  };
const signOf = (q: Thing): A.Sign => q.what;
/** A small number beside a sign: how many zombies, or how many people if there are more than one. */
const count = (q: Thing) =>
  q.what === "horde" || q.what === "above" ? q.n : q.what === "waits" && q.ids.length > 1 ? q.ids.length : 0;
/** The next footbridge with a crowd, once it is near enough to get ready for it. */
const ahead = () => {
  const q = level.line.slice(s.next).find((q) => q.what === "above");
  return q?.what === "above" && q.at - s.x < 22 ? q : null;
};
const drawLine = () => {
  const { x, wide, me, k } = LINE(),
    y = strip + 42;
  g.fillStyle = "rgba(35,18,59,.8)";
  g.beginPath();
  g.roundRect(x, strip, wide, 56, 14);
  g.fill();
  g.save();
  g.clip();
  A.line(g, [x + 8, y, x + wide - 8, y], "#7d6fb0", 4);
  /* how far the coal lasts like this */
  const work = Math.min(R.crew(s, "engine"), 3.5),
    burns = (work / R.BURNS) * (R.under(level, s, "snow") ? 2 : 1),
    far = burns > 0 ? (s.coal / burns) * Math.max(0.3, R.speedOf(work, s.wagons.length)) : 999;
  A.line(g, [me, y, Math.min(x + wide - 8, me + far * k), y], "#ff9d4a", 4);
  if (far < AHEAD && s.coal > 0) A.sign(g, "coal", me + far * k, y, 0.5);
  /* what is on the line */
  for (const q of [...level.line].reverse()) {
    const at = me + (q.at - s.x) * k,
      end = "long" in q ? at + q.long * k : at;
    if (end < me - 14 || at > x + wide + 20) continue;
    if (level.line.indexOf(q) < s.next && !("long" in q) && !(q.what === "horde" && s.horde)) continue;
    if (q.what === "waits" && level.line.indexOf(q) < s.next && !s.waits.length) continue;
    const soon = q.at - s.x < 7 && q.at > s.x && !held;
    if ("long" in q)
      A.line(
        g,
        [Math.max(at, x), y, end, y],
        q.what === "waits"
          ? "#7fd36a"
          : q.what === "bridge"
            ? C.woodL
            : q.what === "snow"
              ? "#fff"
              : q.what === "hill"
                ? "#c9a06a"
                : "#9a8fb4",
        7,
      );
    const sx = "long" in q && at < me ? me + 26 : at;
    A.sign(g, signOf(q), sx, y - 20, soon && !still ? 1 + 0.16 * Math.sin(time * 11) : 1);
    if (count(q))
      A.words(
        g,
        figures(level.line.indexOf(q) === s.next && s.horde ? s.horde : count(q)),
        sx + 13,
        y - 6,
        15,
        "#fff",
        4,
      );
    A.line(g, [at, y - 5, at, y + 4], "#fff", 2.4);
  }
  const end = me + (level.long - s.x) * k;
  if (end < x + wide + 20) A.sign(g, toSea() ? "sea" : "goal", end, y - 18, 1);
  /* the horde behind, and us */
  const hx = Math.max(x + 14, me - 17 - s.gap * ((me - x - 34) / R.FAR));
  for (let i = 0; i < 3; i++)
    A.sign(g, "horde", hx - 9 + i * 7, y - 9 - (i % 2) * 6 + (held ? 0 : Math.sin(time * 9 + i * 2)), 0.72);
  A.sign(g, "engine", me, y - 8, 1.15);
  g.restore();
  /* coal and food */
  const chip = (cx: number, what: A.Sign, n: number, low: boolean, of = 0) => {
    g.fillStyle = low ? (Math.sin(time * 7) > 0 ? "#d8483c" : "#a8342f") : "rgba(35,18,59,.8)";
    g.beginPath();
    g.roundRect(cx, strip + 62, of ? 100 : 76, 32, 11);
    g.fill();
    A.sign(g, what, cx + 19, strip + 79, 0.92);
    A.words(
      g,
      of ? t("{n} / {all}", { n: Math.ceil(n), all: of }) : figures(Math.ceil(n)),
      cx + (of ? 64 : 52),
      strip + 85,
      20,
      "#fff",
      0,
    );
  };
  /* how many of the next crowd above would land, as fast as the train is now */
  const q = ahead();
  if (q) {
    const n = R.lands(q.n, s.speed);
    chip(x + 164, "above", n, n > q.n * 0.45 && q.at - s.x < 9, q.n);
  }
  chip(x, "coal", s.coal, s.coal < 6);
  chip(x + 82, "food", s.food, s.food < 2);
};

/* ---------- drawing: the train ---------- */
const poseOf = (p: Person): A.Pose => {
  const d = R.doing(s, p);
  if (s.over === "sea") return "cheer";
  if (d === "out") return "out";
  if (d === "walk") return "walk";
  if (d === "fight") return "fight";
  if (d === "beds") return "sleep";
  if (d === "engine") return s.tree > 0 ? "hammer" : "shovel";
  if (d === "kitchen") return "stir";
  if (d === "workshop") return "hammer";
  if (d === "gun") return R.inside(s, p.wagon, p.deck).indexOf(p) === 0 ? "aim" : "stand";
  return "stand";
};
const zzz = (x: number, y: number) => {
  for (let i = 0; i < 2; i++) {
    const q = (time * 0.45 + i / 2) % 1;
    g.globalAlpha = 1 - q;
    A.words(g, "z", x + 12 + q * 10, y - 8 - q * 18, 11 + q * 5, "#fff", 3);
    g.globalAlpha = 1;
  }
};
const smoke: { x: number; y: number; t: number }[] = [];
const train = (dt: number) => {
  const turn = (s.x * FAST) / 10,
    n = s.wagons.length - 1,
    dark = !!R.under(level, s, "tunnel");
  for (let i = n; i > 0; i--) {
    const w = s.wagons[i],
      x = roomX(i);
    A.coupling(g, x + STEP);
    w.rooms.forEach((k, d) =>
      A.room(g, k, x, floorOf(i, d), R.inside(s, i, d).some((p) => R.doing(s, p) === k) ? 1 : 0, time),
    );
    const guns = w.rooms.includes("gun"),
      mans = guns && s.people.some((p) => p.wagon === i && R.doing(s, p) === "gun");
    A.wagon(g, x, w.rooms.length, turn, w.hp / 100, i, guns && !(dark && !mans), mans ? aim : -0.5, mans ? flash : 0);
  }
  A.engine(g, 0, turn, s.coal > 0 ? R.crew(s, "engine") : 0, time, s.coal);
  /* where the one in the hand could go */
  if (held) {
    const p = s.people.find((q) => q.id === held);
    s.wagons.forEach((w, i) =>
      w.rooms.forEach((k, d) => {
        const full = R.inside(s, i, d).length >= R.FULL,
          mine = p?.wagon === i && p.deck === d,
          x = roomX(i),
          y = floorOf(i, d),
          wide = i ? W : A.CAB,
          on = over && over[0] === i && over[1] === d;
        if (mine) return;
        g.fillStyle = full ? "rgba(35,18,59,.55)" : on ? "rgba(255,201,40,.55)" : "rgba(35,18,59,.28)";
        g.fillRect(x, y - H, wide, H);
        if (!full) {
          g.strokeStyle = C.gold;
          g.lineWidth = on ? 6 : 3.5;
          g.strokeRect(x + 2, y - H + 2, wide - 4, H - 4);
        }
      }),
    );
  }
  /* people */
  for (const p of s.people) {
    const [tx, ty] = placeOf(p),
      v = (seen[p.id] ??= { x: tx, y: ty }),
      far = Math.hypot(tx - v.x, ty - v.y),
      go = Math.min(1, (dt * Math.max(260, far * 5)) / (far || 1));
    v.x += (tx - v.x) * go;
    v.y += (ty - v.y) * go;
    const pose = far > 9 ? "walk" : poseOf(p);
    if (pose === "sleep" || pose === "out") zzz(v.x, v.y - (pose === "out" ? 22 : 4));
    if (held === p.id) {
      g.strokeStyle = C.gold;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(v.x, v.y - 20, 25, 0, 7);
      g.stroke();
    }
    A.person(
      g,
      p.id,
      v.x,
      v.y,
      pose,
      held ? 0.4 : time + p.id.charCodeAt(0),
      pose === "fight" || tx < v.x - 4 ? -1 : 1,
      1 - p.energy,
    );
    if (pose === "sleep")
      A.covers(g, roomX(p.wagon), floorOf(p.wagon, p.deck), R.inside(s, p.wagon, p.deck).indexOf(p));
    if (p.energy < 0.2 && pose !== "sleep" && pose !== "out") A.sign(g, "beds", v.x + 15, v.y - 44, 0.6);
  }
  if (held)
    s.wagons.forEach((w, i) =>
      w.rooms.forEach((k, d) => {
        const full = R.inside(s, i, d).length >= R.FULL;
        A.words(
          g,
          t(full ? "Full" : A.NAMES[k]),
          roomX(i) + (i ? W : A.CAB) / 2,
          floorOf(i, d) - H + 22,
          Math.max(18, 15 / S),
          full ? "#d9ccf5" : "#fff",
          5,
        );
      }),
    );
  /* what a wagon can still bear */
  s.wagons.forEach((w, i) => {
    if (w.hp > 99) return;
    const x = roomX(i) + 14,
      wide = (i ? W : A.CAB) - 28,
      low = w.hp < 35 && Math.sin(time * 12) > 0;
    g.fillStyle = C.ink;
    g.beginPath();
    g.roundRect(x - 2.5, 7.5, wide + 5, 13, 6);
    g.fill();
    g.fillStyle = low ? "#fff" : w.hp < 35 ? C.red : w.hp < 70 ? C.gold : "#6fc06a";
    g.beginPath();
    g.roundRect(x, 10, Math.max(6, (wide * w.hp) / 100), 8, 4);
    g.fill();
  });
  /* smoke */
  if (!held && s.speed > 0.08 && once("smoke", 150 / Math.max(0.4, s.speed)) && !still)
    smoke.push({ x: 106, y: -106, t: 0 });
  for (const q of smoke) {
    if (!held) {
      q.t += dt;
      q.x -= dt * (40 + s.speed * 130);
      q.y -= dt * (dark ? 4 : 32);
    }
    g.fillStyle = `rgba(240,232,255,${0.5 * (1 - q.t / 1.6)})`;
    g.beginPath();
    g.arc(q.x, q.y, 7 + q.t * 15, 0, 7);
    g.fill();
  }
  while (smoke.length && smoke[0].t > 1.5) smoke.shift();
};
/** A footbridge over the line. The posts stand behind the train, the crowd leans over the rail. */
const DECK = -214;
const above = (front: boolean) => {
  for (const [n, q] of level.line.entries()) {
    if (q.what !== "above") continue;
    const x = onLine(q.at) + 26;
    if (x < -OX / S - 160 || x > (innerWidth - OX) / S + 160) continue;
    if (!front) {
      for (const d of [-84, 84]) {
        A.line(g, [x + d, DECK, x + d, 4], C.ink, 17);
        A.line(g, [x + d, DECK, x + d, 4], "#8f5f8c", 11);
      }
      continue;
    }
    /* whoever has not jumped */
    if (n >= s.next)
      for (let i = Math.min(q.n, 12) - 1; i >= 0; i--)
        A.zombie(
          g,
          x - 82 + i * (164 / Math.max(1, Math.min(q.n, 12) - 1)),
          DECK + 3,
          0.84,
          i,
          time,
          i % 3 ? "run" : "hang",
        );
    A.line(g, [x - 104, DECK, x + 104, DECK], C.ink, 17);
    A.line(g, [x - 104, DECK, x + 104, DECK], "#c77fb0", 11);
    for (let d = -100; d <= 100; d += 25) A.line(g, [x + d, DECK - 4, x + d, DECK - 20], C.ink, 3);
    A.line(g, [x - 104, DECK - 20, x + 104, DECK - 20], C.ink, 5);
  }
};
const dead = (dt: number) => {
  /* those on the engine: they fall for a moment first */
  const fall = clamp((time - landed) / 0.45, 0, 1);
  for (let i = Math.min(s.top, 16) - 1; i >= 0; i--) {
    const [x, y] = perch(i);
    A.zombie(g, x, mix(DECK, y, fall * fall), 0.86, i, time, fall < 1 ? "fall" : SEATS[i % 8][2]);
  }
  if (s.top) {
    g.fillStyle = C.red;
    g.beginPath();
    g.roundRect(39, -186, 46, 30, 12);
    g.fill();
    A.words(g, figures(s.top), 62, -163, 22, "#fff", 0);
  }
  /* those that hang on the last wagon */
  for (let i = Math.min(s.on, 14) - 1; i >= 0; i--) {
    const [x, y] = hang(i);
    if (i % 9 < 3) A.zombie(g, x, 0, 1.05, i, time, "run");
    else A.zombie(g, x + 6, y, 1.05, i, time, "hang");
  }
  if (s.on) {
    const x = lastX() - 26,
      y = -198;
    g.fillStyle = C.red;
    g.beginPath();
    g.roundRect(x - 23, y - 15, 46, 30, 12);
    g.fill();
    A.words(g, figures(s.on), x, y + 8, 22, "#fff", 0);
  }
  /* the horde behind */
  const near = lastX() - 40 - s.gap * 21;
  if (s.gap < 14)
    for (let i = 0; i < 16; i++)
      A.zombie(g, near - i * 17 - spot(i, 51) * 12, (i % 3) * 5, 1.02 + (i % 3) * 0.05, i, time, "run");
  /* those who wait ahead */
  const q = level.line[s.next];
  if (q?.what === "horde" && s.horde) {
    const d = (q.at - s.x) * 14;
    for (let i = Math.min(s.horde, 20) - 1; i >= 0; i--) {
      g.save();
      g.translate(NOSE + 22 + d + i * 19 + spot(i, 52) * 9, (i % 3) * 5);
      g.scale(-1, 1);
      A.zombie(g, 0, 0, 1.05, i, time, "run");
      g.restore();
    }
  }
  if (s.tree > 0) {
    const all = level.line[s.next - 1],
      k = all?.what === "tree" ? s.tree / all.work : 1;
    A.sign(g, "tree", NOSE + 34, -20, 3.1);
    g.fillStyle = C.ink;
    g.beginPath();
    g.roundRect(NOSE + 1, -84, 66, 16, 7);
    g.fill();
    g.fillStyle = C.gold;
    g.beginPath();
    g.roundRect(NOSE + 4, -81, Math.max(6, 60 * (1 - k)), 10, 5);
    g.fill();
  }
  /* those who fly off */
  for (const f of flying) {
    f.t += dt;
    f.vy += 520 * dt;
    f.x += (f.vx - s.speed * 60) * dt;
    f.y += f.vy * dt;
    A.zombie(g, f.x, f.y, 1, f.seed, f.t, "fall");
  }
  flying = flying.filter((f) => f.t < 1.1);
  /* a wagon that stays behind */
  for (const b of behind) {
    b.t += dt;
    b.v = Math.min(260, b.v + 190 * dt);
    b.x -= b.v * dt;
    b.wagon.rooms.forEach((k, d) => A.room(g, k, b.x, FLOOR - (b.wagon.rooms.length - 1 - d) * H, 0, 0));
    A.wagon(g, b.x, b.wagon.rooms.length, 0, 0.1, 5, b.wagon.rooms.includes("gun"), -0.5, 0);
    for (let i = 0; i < b.on; i++) A.zombie(g, b.x + 8 + i * 13, -6 - (i % 3) * 34, 1, i, time, i % 3 ? "hang" : "run");
    b.people.forEach((id, i) => {
      const up = Math.sin(Math.min(1, b.t / 0.9) * Math.PI) * 70;
      A.person(
        g,
        id,
        b.x + 40 + i * 26 + Math.min(1, b.t / 0.9) * 90,
        4 - up,
        b.t < 0.9 ? "cheer" : "walk",
        time,
        1,
        0,
      );
    });
  }
  behind = behind.filter((b) => b.t < 5);
};
const draw = (dt: number) => {
  const moving = held || mode === "pause" || mode === "info" ? 0 : dt;
  if (!held) time += dt;
  shake = Math.max(0, shake - dt * 30);
  flash = Math.max(0, flash - dt * 9);
  const q = level.line[s.next],
    to = !s.on && q?.what === "horde" && s.horde ? Math.PI : s.on || s.gap < 6 ? -0.62 : -0.1;
  aim += (to - aim) * Math.min(1, dt * 6);
  if (!drag) look(moving);
  const up = R.under(level, s, "hill") ? -0.062 : 0;
  if (!drag) tilt += (up - tilt) * Math.min(1, moving * 1.6);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const l = land(),
    jx = still ? 0 : (Math.random() - 0.5) * shake,
    jy = still ? 0 : (Math.random() - 0.5) * shake + (held ? 0 : Math.sin(time * 17) * s.speed * 0.35);
  g.translate(OX + jx, GY + jy);
  g.rotate(tilt);
  g.scale(S, S);
  rock(false);
  ground(l);
  places();
  above(false);
  train(moving);
  waiting();
  dead(moving);
  above(true);
  bits.draw(g, moving);
  rock(true);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  snowfall(dt);
  if (s.on > 3 || (s.gap <= 0 && s.on)) {
    /* the edge of the picture goes red where they are */
    const r = g.createLinearGradient(0, 0, innerWidth * 0.3, 0);
    r.addColorStop(0, `rgba(255,60,50,${0.2 + 0.1 * Math.sin(time * 6)})`);
    r.addColorStop(1, "rgba(255,60,50,0)");
    g.fillStyle = r;
    g.fillRect(0, strip + 60, innerWidth * 0.3, innerHeight);
  }
  if (mode !== "ad") drawLine();
  if (drag && held) {
    g.save();
    g.translate(drag.x, drag.y - 34);
    A.person(g, held, 0, 34, "walk", time * 0.001, 1, 0);
    g.restore();
  }
  if (finger) A.hand(g, finger[0], finger[1], finger[2]);
};

/* ---------- tips and things that are explained once ---------- */
const tip = (t: string, sec = 3.5) => {
  if (mode === "ad") return;
  $("tip").textContent = t;
  tipT = t ? sec : 0;
  unread = t ? 3 : 0;
};
type Brush = CanvasRenderingContext2D;
const big =
  (k: A.Sign, s = 2) =>
  (q: Brush) =>
    A.sign(q, k, 32, 34, s);
const NEW: Record<string, [(q: Brush) => void, string]> = {
  fire: [
    big("engine"),
    "Drag somebody to the engine: without a stoker the train only creeps, and the horde behind it is fast. Two are faster than one, but they burn more coal.",
  ],
  kitchen: [
    big("kitchen"),
    "Everybody eats. Somebody has to cook, or tired people get tired even faster. Whoever is worn out goes to bed alone, and comes back to work.",
  ],
  hill: [big("hill"), "The line above shows what is coming. A hill: with only one at the fire the train nearly stops."],
  gun: [
    big("horde"),
    "Some wait on the line. Whoever is at the gun shoots them from far away. Those that are left jump on the last wagon and break it.",
  ],
  door: [
    big("beds"),
    "People in the last wagon can push them off, but slowly, and it makes them very tired. Nobody sleeps there while they are at it.",
  ],
  station: [
    big("station"),
    "At a station you are safe for a moment, and you may take one thing along. Look at what comes after it before you choose.",
  ],
  workshop: [big("workshop"), "Somebody in the workshop mends the wagon that needs it most."],
  tunnel: [
    big("tunnel"),
    "A tunnel sweeps everything off the train that hangs on it. Whoever is at the gun on the roof gets it too, so call them down in time.",
  ],
  tree: [big("tree"), "A tree on the line: the train stands still until it is gone. Everybody at the engine helps."],
  garden: [big("garden"), "A garden wagon grows food, and nobody has to work in it."],
  bridge: [
    big("bridge"),
    "An old bridge holds the engine and two wagons. A longer train has to go very slowly: nobody at the fire until it is over.",
  ],
  cut: [
    (q) => {
      A.sign(q, "horde", 20, 24, 1.3);
      A.line(q, [8, 48, 28, 48], C.ink, 7);
      A.line(q, [38, 48, 58, 48], C.ink, 7);
      A.line(q, [30, 40, 36, 56], C.red, 4);
    },
    "You can leave the last wagon behind, with everything that hangs on it. The rooms are gone then. Get your people out first.",
  ],
  waits: [
    big("waits", 1.9),
    "Somebody waits by the line. They can only jump on while the train is slow: nobody at the fire until they are on board. Then quickly back to it, because the horde behind doesn't wait.",
  ],
  above: [
    big("above", 1.9),
    "A footbridge with a crowd on it. They jump down on the engine, and the faster you are, the fewer hit it. Beside your meals you see how many. Whoever is at the fire pushes them off, and only then stokes on. The gun is no help.",
  ],
  snow: [big("snow"), "In deep snow the fire eats twice as much coal. The orange line shows how far your coal lasts."],
};

/* ---------- journeys and cards ---------- */
const clear = () => {
  held = drag = finger = over = null;
  overAt = -1;
  shake = armed = tipT = unread = rest = flash = tilt = 0;
  empty = false;
  flying = [];
  behind = [];
  smoke.length = 0;
  seen = {};
  row = "";
  S = 0;
  bits.clear();
  $("tip").textContent = "";
  size();
  look(0);
};
const reset = (l: Journey) => {
  level = l;
  s = R.start(l);
  mark = null;
  told = [];
  warned = new Set();
  clear();
};
const speedy = (on: boolean) => {
  fast = on;
  $("fast").classList.toggle("fast", on);
  $("fast").setAttribute("aria-pressed", `${on}`);
};
const go = (id: string) => {
  const l = levels.find((q) => q.id === id)!;
  wake();
  mode = "play";
  reset(l);
  speedy(false);
  for (const el of ["menu", "card", "ad"]) show(el, false);
  for (const el of ["hud", "bar"]) show(el, true);
  $("name").textContent = `${figures(label(id))} ${t(l.name)}`;
  between.played(`${figures(label(id))} ${t(l.name)}`, id);
  cards();
  const fresh = (l.fresh ?? []).filter((k) => !save.known.includes(k));
  if (!fresh.length) {
    if (l.tip) tip(t(l.tip), 7);
    return;
  }
  mode = "info";
  const c = $("card");
  c.innerHTML = `<h2>${t("Something new")}</h2>${fresh.map((k) => `<div class="new"><canvas></canvas><p>${t(NEW[k][1])}</p></div>`).join("")}<button class="go" id="ok">${t("Got it")}</button>`;
  c.querySelectorAll("canvas").forEach((q, i) => icon(q, 64, 64, NEW[fresh[i]][0]));
  $("ok").onclick = () => {
    save.known.push(...fresh);
    store();
    show("card", false);
    mode = "play";
    if (l === levels[0]) tip(t("Drag Ida to the engine."), 8);
    else if (l.tip) tip(t(l.tip), 7);
    cards();
  };
  show("card", true);
  $("ok").focus({ preventScroll: true });
};
const icon = (c: HTMLCanvasElement, w: number, h: number, f: (q: Brush) => void) => {
  c.width = w * 2.5;
  c.height = h * 2.5;
  const q = c.getContext("2d")!;
  q.scale(2.5, 2.5);
  f(q);
};
const again = () => go(level.id);
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => go(id),
  { word: "Journey" },
);
/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && s.over === "sea") finish();
};
leaving(keepWin);
const menu = () => {
  keepWin();
  mode = "menu";
  for (const el of ["hud", "bar", "card", "ad"]) show(el, false);
  $("tip").textContent = "";
  mood.danger = 0;
  mood.speed = 0.5;
  show("menu", true);
  list.paint();
  tellUpdated(save, $("chapters"));
  tellMore(save, (n) => t("{n} new journeys are waiting!", { n }));
};
const GIFT = (q: Gift): [string, string, (b: Brush) => void] => {
  if (q.give === "coal") return [t("{n} coal", { n: q.n }), t("For the fire."), (b) => A.sign(b, "coal", 29, 28, 2)];
  if (q.give === "food")
    return [
      t("{n} meals", { n: q.n }),
      t("Then nobody has to cook for a while."),
      (b) => A.sign(b, "food", 29, 32, 1.9),
    ];
  if (q.give === "repair")
    return [t("Mend the train"), t("Every wagon is as good as new."), (b) => A.sign(b, "repair", 29, 29, 1.9)];
  if (q.give === "wagon") {
    const says: Record<Kind, string> = {
      gun: "a gun",
      beds: "beds",
      garden: "a garden that grows food",
      kitchen: "a kitchen",
      workshop: "a workshop",
      engine: "",
    };
    return [
      t("Another wagon"),
      `${
        q.rooms[0] !== q.rooms[1]
          ? t("With {one} and {other}.", { one: t(says[q.rooms[1]]), other: t(says[q.rooms[0]]) })
          : t(q.rooms[0] === "beds" ? "With twice as many beds." : "With two gardens that grow food.")
      } ${t(s.wagons.length > 2 ? "So long a train is slower." : "It goes to the end of the train.")}`,
      (b) => {
        A.sign(b, q.rooms[0], 17, 28, 1.25);
        A.sign(b, q.rooms[1], 43, 30, 1.2);
      },
    ];
  }
  const w = R.who(q.id),
    good: Record<R.Job, string> = {
      engine: "Half again as fast at the fire.",
      kitchen: "Cooks half again as fast.",
      workshop: "Mends half again as fast.",
      gun: "Shoots half again as fast.",
      door: "Good at pushing them off, and gets tired half as fast.",
      none: "",
    };
  return [
    t(w.name),
    `${t(good[w.good])}${w.tires > 1 ? ` ${t("Gets tired sooner.")}` : ""} ${t("One more to feed.")}`,
    (b) => A.portrait(b, q.id, 29, 27, 1.55, "stand", 0, 1),
  ];
};
/** What is on the line until the next station, as pictures. */
const follows = (after: number) => {
  const rest = level.line.slice(after),
    i = rest.findIndex((q) => q.what === "station"),
    way = i < 0 ? rest : rest.slice(0, i),
    where = rest[i];
  return {
    way,
    until:
      where?.what === "station"
        ? t("Until {place}:", { place: t(where.name) })
        : t(toSea() ? "Until the sea:" : "Until the end:"),
    far: Math.round((where?.at ?? level.long) - s.x),
  };
};
const arrive = () => {
  const q = s.station!;
  mode = "station";
  choose(null);
  $("tip").textContent = "";
  mark = { s: R.copy(s), name: t(q.name), told: [...told] };
  const c = $("card"),
    { way, until } = follows(s.next);
  c.innerHTML = `<h2>${t(q.name)}</h2><p>${t("Take one thing along.")}</p>${q.gifts
    .map((f, i) => {
      const [a, b] = GIFT(f);
      return `<button class="gift" data-i="${i}"><canvas></canvas><span><b>${a}</b>${b}</span></button>`;
    })
    .join("")}<div class="way">${until} ${way.map(() => "<canvas></canvas>").join("") || t("nothing but rails")}</div>`;
  c.querySelectorAll<HTMLElement>(".gift").forEach((b, i) => {
    icon(b.querySelector("canvas")!, 58, 54, GIFT(q.gifts[i])[2]);
    b.onclick = () => {
      wake();
      if (!R.choose(s, i)) {
        play("no");
        return;
      }
      play("gift");
      show("card", false);
      mode = "play";
      cards();
    };
  });
  c.querySelectorAll<HTMLCanvasElement>(".way canvas").forEach((b, i) =>
    icon(b, 30, 28, (p) => {
      const k = way[i];
      A.sign(p, signOf(k), count(k) ? 12 : 15, 14, 0.98);
      if (count(k)) A.words(p, figures(count(k)), 21, 25, 14, "#fff", 4);
    }),
  );
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".gift") as HTMLElement).focus({ preventScroll: true });
};
const back = () => {
  if (!mark) return;
  const m = mark;
  /* in the middle of the journey again */
  if (between.level) between.level.won = false;
  s = R.copy(m.s);
  told = [...m.told];
  clear();
  show("card", false);
  arrive();
};
/** What comes after the sea, and what the button says then. */
const THEN: Record<string, [string, string] | undefined> = {
  sea: ["But not everybody got a seat. Some still stand along the line, and the engine is warm.", "Go back for them"],
  all: ["Then a letter comes from the next town along the coast: do you have a train?", "Go and help"],
};
const finish = () => {
  const c = $("card"),
    log = told.length ? `<ul>${told.map((what) => `<li>${what}</li>`).join("")}</ul>` : "";
  mode = "over";
  held = drag = null;
  $("tip").textContent = "";
  const following = levels[levels.indexOf(level) + 1],
    then = THEN[level.id];
  if (s.over === "sea") {
    const n = R.stars(s),
      how =
        n === 3
          ? [
              t("Everybody is here, and the whole train."),
              ...(level.id === "all" ? [t("Nobody is left out there.")] : []),
              ...(level.id === "street" ? [t("Now the next town has one too.")] : []),
              ...(toSea() ? [t("Take your shoes off.")] : []),
            ].join(" ")
          : s.left.length
            ? t(s.left.length > 1 ? "{who} have to walk the rest." : "{who} has to walk the rest.", {
                who: and(s.left),
              })
            : t("Everybody is here, but the train is shorter now.");
    save.done[level.id] = Math.max(save.done[level.id] ?? 0, n);
    markWon(save, level.id);
    store();
    c.innerHTML = `<div class="st big">${starRow(n)}</div><h2>${t(toSea() ? "The sea!" : "You made it")}</h2><p>${how}</p>${following && then ? `<p>${t(then[0])}</p>` : ""}${log}${following ? `<button class="go" id="nx">${t(then?.[1] ?? "Next journey")}</button>` : ""}<div class="two"><button id="ag">${t("Again")}</button>${mark && R.canReach(mark.s) > n ? `<button id="bk">${t("Back to {place}", { place: mark.name })}</button>` : ""}<button id="lv">${t("Journeys")}</button></div>`;
    if (following) $("nx").onclick = () => go(following.id);
  } else {
    between.lost();
    c.innerHTML = `<h2>${t("They got the train")}</h2><p>${t("Everybody had to run for it, {n} percent of the way.", { n: Math.max(1, Math.round((s.x / level.long) * 100)) })}</p>${log}${mark ? `<button class="go" id="bk">${t("Back to {place}", { place: mark.name })}</button>` : `<button class="go" id="ag">${t("Try again")}</button>`}<div class="two">${mark ? `<button id="ag">${t("Start over")}</button>` : ""}<button id="lv">${t("Journeys")}</button></div>`;
  }
  const b = document.getElementById("bk");
  if (b) b.onclick = back;
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  c.scrollTop = 0;
  settle(c);
};
const pause = () => {
  if (mode !== "play" || s.over) return;
  mode = "pause";
  choose(null);
  const c = $("card");
  c.innerHTML = `<h2>${t("Paused")}</h2><p>${t("The train waits. It also waits while you hold somebody, so you can always think.")}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start over")}</button><button id="lv">${t("Journeys")}</button></div><div class="two"><button data-all>${t("All games")}</button></div>`;
  $("on").onclick = () => {
    wake();
    show("card", false);
    mode = "play";
  };
  $("ag").onclick = again;
  $("lv").onclick = menu;
  show("card", true);
  $("on").focus({ preventScroll: true });
};

/* The fake ad: the hand sends everybody to the wrong place. The same rules as in the game. */
const AD: Journey = {
  id: "ad",
  name: "",
  long: 400,
  wagons: [
    ["gun", "beds"],
    ["beds", "kitchen"],
  ],
  crew: [
    ["ida", 0, 0],
    ["mika", 1, 0],
    ["bo", 2, 1],
  ],
  coal: 30,
  food: 10,
  gap: 4.5,
  chase: 1.7,
  line: [],
};
const AD_WAY: { who: string; to: [number, number]; says: string }[] = [
  { who: "mika", to: [1, 1], says: "NOT NOW, Mika!" },
  { who: "ida", to: [2, 0], says: "Who feeds the FIRE??" },
  { who: "bo", to: [2, 0], says: "They are at the DOOR!!" },
];
const startAd = () => {
  mode = "ad";
  reset(AD);
  adT = 0;
  adStep = -1;
  for (const el of ["menu", "hud", "bar", "card"]) show(el, false);
  show("ad", true);
  $("cap").textContent = t("Only 1% bring this train home");
};
const adTick = (dt: number) => {
  adT += dt;
  const first = 1.7,
    each = 2.2,
    i = Math.floor((adT - first) / each),
    k = (((adT - first) % each) + each) % each,
    a = AD_WAY[i],
    idle: [number, number] = [innerWidth * 0.5, innerHeight - 40];
  finger = [idle[0] + Math.sin(adT * 3) * 8, idle[1], 0];
  drag = null;
  held = null;
  if (a && i >= 0) {
    $("cap").textContent = t(a.says);
    const p = s.people.find((q) => q.id === a.who);
    if (p && adStep < i) {
      const v = seen[p.id] ?? { x: 0, y: 0 },
        from = onScreen(v.x, v.y - 18),
        to = onScreen(roomX(a.to[0]) + W / 2, floorOf(...a.to) - 26),
        q = (n: number) => n * n * (3 - 2 * n);
      if (k < 0.55) {
        const e = q(k / 0.55);
        finger = [mix(idle[0], from[0], e), mix(idle[1], from[1], e), 0];
      } else {
        const e = q(clamp((k - 0.6) / 0.6, 0, 1));
        finger = [mix(from[0], to[0], e), mix(from[1], to[1], e), 1];
        if (k > 1.3) {
          adStep = i;
          R.send(s, a.who, ...a.to);
          play("walk");
        }
      }
    }
  }
  if (adT > first + each * 3 - 0.4 && adT < 40)
    $("cap").textContent = t(s.wagons.length > 2 ? "They are at the DOOR!!" : "WHO is driving this train?");
  if (adT > 7) for (const w of s.wagons.slice(1)) w.hp -= dt * 26;
  if (s.over || adT > 14) {
    $("cap").textContent = t("Was ANYBODY awake?");
    if ((overAt += dt) > 2) yourTurn();
  }
};
const yourTurn = () => {
  overAt = -1;
  save.seen = true;
  store();
  show("ad", false);
  finger = null;
  held = drag = null;
  mode = "over";
  const c = $("card");
  c.innerHTML = `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Drag people to the rooms where you need them. Time waits while you hold somebody.")}</p><button class="go" id="st">${t("Play it for real")}</button><div class="two"><button id="lv">${t("Journeys")}</button></div>`;
  $("st").onclick = () => go(levels[0].id);
  $("lv").onclick = menu;
  show("card", true);
};

/* ---------- input ---------- */
/** The room under the finger, or close to it. */
const roomAt = (px: number, py: number, far = 16): [number, number] | null => {
  const [x, y] = inScene(px, py);
  let best: [number, number] | null = null,
    d = far / S;
  s.wagons.forEach((w, i) =>
    w.rooms.forEach((_, k) => {
      const a = roomX(i),
        b = floorOf(i, k),
        q = Math.hypot(Math.max(a - x, 0, x - a - (i ? W : NOSE - 12)), Math.max(b - H - y, 0, y - b));
      if (q < d) {
        d = q;
        best = [i, k];
      }
    }),
  );
  return best;
};
const headOf = (p: Person) => onScreen(seen[p.id].x, seen[p.id].y - (R.doing(s, p) === "beds" ? 2 : 20));
const personAt = (px: number, py: number): string | null => {
  let best: string | null = null,
    d = 27;
  for (const p of s.people) {
    if (!seen[p.id]) continue;
    const [x, y] = headOf(p),
      q = Math.hypot(px - x, (py - y) * 0.85);
    if (q < d) {
      d = q;
      best = p.id;
    }
  }
  return best;
};
let over: [number, number] | null = null,
  down: { id: number; x: number; y: number; who: string | null; far: boolean; was: boolean } | null = null;
const playing = () => mode === "play" && !s.over && !s.station;
const press = (e: PointerEvent, id: string | null) => {
  wake();
  if (!playing()) return;
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, who: id, far: false, was: !!id && held === id };
};
$("bar").addEventListener("pointerdown", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-id]");
  if (b) press(e, b.dataset.id!);
});
cv.addEventListener("pointerdown", (e) => press(e, held ? null : personAt(e.clientX, e.clientY)));
addEventListener("pointermove", (e) => {
  if (!down || e.pointerId !== down.id || !down.who || !playing()) return;
  if (!down.far) {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 11) return;
    down.far = true;
    choose(down.who);
  }
  drag = { x: e.clientX, y: e.clientY };
  over = roomAt(e.clientX, e.clientY - 14, 26);
});
const put = (at: [number, number] | null) => {
  const id = held;
  choose(null);
  if (id && at) send(id, ...at);
  cards();
};
addEventListener("pointerup", (e) => {
  if (!down || e.pointerId !== down.id) return;
  const d = down;
  down = null;
  over = null;
  if (!playing()) return;
  if (d.far) {
    put(roomAt(e.clientX, e.clientY - 14, 26));
    return;
  }
  if (held && e.target === cv) {
    put(roomAt(e.clientX, e.clientY));
    return;
  }
  if (d.who) {
    choose(d.was ? null : d.who);
    return;
  }
  if (e.target === cv) poke(e.clientX, e.clientY);
});
addEventListener("pointercancel", () => {
  if (down?.far) choose(null);
  down = drag = over = null;
});
const ABOUT: Record<Kind, string> = {
  engine: "The fire. The more stokers, the faster, and the more coal it takes.",
  beds: "Beds. Rested people go back to their work alone.",
  kitchen: "The kitchen. One cook feeds about six people.",
  workshop: "The workshop. Mends the wagon that needs it most.",
  gun: "The gun on the roof. Shoots those behind and those ahead.",
  garden: "The garden. It grows food without any help.",
};
const SAYS: Record<Thing["what"], string> = {
  horde: "They wait on the line. Somebody should be at the gun by then.",
  tunnel: "A tunnel. Nobody at the gun on the roof, and everything that hangs on the train is swept off.",
  hill: "A hill. Two at the fire, or the train nearly stops.",
  snow: "Deep snow. The fire takes twice as much coal.",
  bridge: "An old bridge. It holds two wagons. A longer train must go slowly: nobody at the fire.",
  waits: "Somebody waits there. Nobody at the fire until they have jumped on.",
  tree: "A tree on the line. Everybody at the engine helps to clear it.",
  station: "A station. You are safe there, and may take one thing along.",
  above: "A footbridge, and a crowd on it. The faster you go through, the fewer land on the engine.",
};
/** A tap with empty hands tells what is there. */
const poke = (x: number, y: number) => {
  const l = LINE();
  if (y > strip - 4 && y < strip + 60) {
    const at = s.x + (x - l.me) / l.k,
      q = level.line
        .filter((q) => q.at + ("long" in q ? q.long : 0) > s.x)
        .map((q) => ({ q, d: "long" in q && at > q.at && at < q.at + q.long ? 0 : Math.abs(q.at - at) }))
        .sort((a, b) => a.d - b.d)[0];
    if (at < s.x - 2) tip(t("The horde behind you. Faster than one tired stoker."), 4);
    else if (q && q.d < 6) tip(t(SAYS[q.q.what]), 5);
    else tip(t("The line ahead. The orange part is how far the coal lasts."), 4);
    return;
  }
  if (y > strip + 60 && y < strip + 97 && x < l.x + 162) {
    tip(t(x < l.x + 79 ? "Coal for the fire. There is more at the stations." : "Meals. A cook makes more."), 4);
    return;
  }
  if (y > strip + 60 && y < strip + 97 && x > l.x + 164 && x < l.x + 268 && ahead()) {
    tip(t("How many of the crowd on the next footbridge would land on the engine, as fast as you are now."), 4);
    return;
  }
  const at = roomAt(x, y, 4);
  if (at) tip(t(ABOUT[s.wagons[at[0]].rooms[at[1]]]), 4);
};
$("bar").addEventListener("click", (e) => {
  const on = e.target as HTMLElement;
  if (on.closest("#cut")) {
    wake();
    if (playing()) cut();
    return;
  }
  /* with the keyboard: Enter takes them, 1, 2, 3 … are the rooms from the front to the back */
  if (e.detail || !playing()) return;
  const b = on.closest<HTMLElement>("[data-id]");
  if (b) {
    choose(held === b.dataset.id ? null : b.dataset.id!);
    if (held)
      tip(
        t("Press {keys}", {
          keys: s.wagons
            .flatMap((w) => w.rooms)
            .map((k, i) => `${i + 1} ${t(A.NAMES[k])}`)
            .join(t(", ")),
        }),
        99,
      );
  }
});
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (playing() && held && /^[1-9]$/.test(k)) {
    const at = s.wagons.flatMap((w, n) => w.rooms.map((_, d) => [n, d] as [number, number]))[+k - 1];
    if (at) put(at);
  }
  if (k === "f" && playing()) speedy(!fast);
  if (k === "p") pause();
  if (k === "escape") {
    if (held) choose(null);
    else if (mode === "play") pause();
    else if (mode !== "ad" && mode !== "station") menu();
  }
});
const button = (id: string, f: () => void) => {
  $(id).onclick = () => {
    wake();
    f();
  };
};
button("home", menu);
button("stop", pause);
button("fast", () => speedy(!fast));
button("skip", yourTurn);
button("watch", startAd);
addEventListener("resize", () => {
  size();
  look(0);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});

/* ---------- loop ---------- */
/** The rules go in steps of a tenth of a second, as for the simulated players. */
const roll = (dt: number) => {
  rest += dt;
  while (rest >= 0.1 && !s.over && !s.station) {
    rest -= 0.1;
    const log: Happening[] = [];
    R.step(level, s, 0.1, log);
    tell(log);
  }
};
/** Whether this stands where the train has to creep anyway, on a weak bridge. */
const slow = (q: Thing) =>
  level.line.some(
    (b) => b.what === "bridge" && b.holds < s.wagons.length - 1 && q.at > b.at - 6 && q.at < b.at + b.long,
  );
const warn = () => {
  for (const [i, q] of level.line.entries()) {
    const sec = (q.at - s.x) / Math.max(0.3, s.speed),
      key = `${i}`;
    /* for somebody who waits a slow train is needed only there, so that one comes late */
    if (sec < 0 || sec > (q.what === "waits" ? 2 : 6) || warned.has(key)) continue;
    if (q.what === "tunnel" && s.people.some((p) => R.kind(s, p) === "gun")) tip(t(tips.tunnel), 5);
    else if (q.what === "bridge" && s.wagons.length - 1 > q.holds) tip(t(tips.bridge), 6);
    else if (q.what === "above" && slow(q))
      tip(
        t("You can't be fast on this bridge, so all of them will land. Then two or three, quickly, to the engine!"),
        6,
      );
    else if (q.what === "above" && s.people.filter((p) => R.kind(s, p) === "engine").length < 2) tip(t(tips.above), 5);
    else if (
      q.what === "waits" &&
      s.speed > R.SLOW &&
      s.people.some((p) => R.kind(s, p) === "engine") &&
      /* a tree stops the train there anyway */
      !level.line.some((o) => o.what === "tree" && o.at > q.at && o.at < q.at + q.long)
    )
      tip(
        t(
          q.ids.length > 1
            ? "{who} are waiting there! Nobody at the fire now, or the train is too fast."
            : "{who} is waiting there! Nobody at the fire now, or the train is too fast.",
          { who: and(q.ids) },
        ),
        6,
      );
    else continue;
    warned.add(key);
    play("bell");
  }
  if (s.top && s.wagons[0].hp < 40 && !warned.has("engine")) {
    warned.add("engine");
    play("bell");
    tip(t("The engine is about to break! Everybody who can push them off, to the engine."), 5);
  }
  const last = s.wagons[s.wagons.length - 1];
  if (s.on && last.hp < 32 && s.wagons.length > 1 && !warned.has(`hp${s.wagons.length}`)) {
    warned.add(`hp${s.wagons.length}`);
    play("bell");
    const who = s.people.filter((p) => p.wagon === s.wagons.length - 1).map((p) => p.id);
    tip(
      who.length
        ? t(
            who.length > 1
              ? "The last wagon is about to break! {who} are in there."
              : "The last wagon is about to break! {who} is in there.",
            { who: and(who) },
          )
        : t("The last wagon is about to break!"),
      5,
    );
  }
};
/** That the food is gone stays true for a while, so it waits until what came before it can be read. */
const sayEmpty = () => {
  if (!empty || unread > 0) return;
  empty = false;
  if (!s.starved) return;
  play("hungry");
  tip(t("Nothing left to eat. Hungry people get tired twice as fast."), 4.5);
};
let paint = 0;
const tick = (dt: number) => {
  if (mode === "ad") {
    adTick(dt);
    if (mode === "ad") roll(dt);
  }
  if (mode === "play" && !s.over) {
    if (!held) {
      roll(dt * (fast ? 2 : 1));
      warn();
      if (tipT > 0 && (tipT -= dt) <= 0) tip("");
      if (unread > 0) unread -= dt;
      if (!s.over) sayEmpty();
    }
    if (s.station && !behind.length) arrive();
  }
  if (mode === "play" && s.over) {
    if (overAt < 0) {
      overAt = 0;
      choose(null);
      if (s.over === "caught") play("caught");
      else
        for (let i = 0; i < 4; i++)
          bits.burst(-60 + i * 50, -170, 12, [C.gold, C.red, "#fff", "#7fd0ff"], 190, 260, 4, 1.4, 2);
    }
    overAt += dt;
    if (overAt > 1.9) finish();
  }
  mood.speed = mode === "pause" ? 0 : s.speed;
  mood.danger = clamp((s.on + s.top) / 8 + (s.gap < 5 ? 0.35 : 0), 0, 1);
  if (mode === "play" && (paint += dt) > 0.12) {
    paint = 0;
    cards();
  }
  cv.style.visibility = mode === "menu" ? "hidden" : "";
  if (mode !== "menu") draw(dt);
};
const begin = async () => {
  save = saved("train", save);
  await fonts();
  reset(levels[0]);
  if (save.seen) menu();
  else startAd();
  frames(tick);
};
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => {
    if (mode === "menu" || mode === "ad") return false;
    if (mode === "play" && !s.over) pause();
    /* at a station one thing is to be chosen: going to the list would throw the journey away */
    else if (mode !== "station") menu();
    return true;
  },
  train: {
    get state() {
      return s;
    },
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
    get held() {
      return held;
    },
    get level() {
      return level;
    },
    go,
    menu,
    back,
    cut,
    tick,
    levels,
    /** Where a room and somebody are on the screen. */
    at: (n: number, deck: number) => onScreen(roomX(n) + (n ? W : A.CAB) / 2, floorOf(n, deck) - H / 2),
    who: (id: string) => headOf(s.people.find((p) => p.id === id)!),
  },
});
begin();
