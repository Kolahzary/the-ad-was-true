// The ship, cut open, as one sees it from the quay: cabins, beds, who lies in them, the weather. What happens is in main.ts.
// Everything is measured in the ship's own points: it is 360 wide, whatever the screen.
import { clamp, figures, still, t, TAU } from "../../../shared/kit";
import { HOT, NOISE, WET, away, exam, gone } from "./rules";
import type { Week } from "./rules";

/* ---------- who is aboard ---------- */
export const CREW: Record<string, { name: string; is: string }> = {
  alfons: { name: "Alfons", is: "Alfons, the cook. He snores like a foghorn, and hardly anybody can sleep beside it." },
  gregor: { name: "Gregor", is: "Gregor, the stoker. Heat is nothing to him." },
  nila: { name: "Nila", is: "Nila oils the engine. She sleeps through any heat and any noise." },
  henrik: { name: "Henrik", is: "Henrik, the fisherman. He doesn't mind getting wet." },
  amara: { name: "Amara", is: "Amara, at the helm in any weather. She doesn't mind getting wet." },
};
/** No noise wakes them, so there is no picture of it. */
const QUIET = ["alfons", "nila"];
const pictures: Record<string, HTMLImageElement> = {};
const load = (name: string, src: string) =>
  new Promise<void>((done) => {
    const i = (pictures[name] = new Image());
    i.onload = i.onerror = () => done();
    i.src = src;
  });
/** 0 asleep, 1 too hot, 2 wet, 3 awake because of the noise, 4 at work. */
export const loadPictures = () =>
  Promise.all([
    ...[
      "ship",
      ...["fan", "port"].flatMap((k) => [0, 1, 2].map((n) => `${k}-${n}`)),
      "blades-1",
      "blades-2",
      ...Object.keys(CREW).flatMap((k) =>
        [0, 1, 2, 3, 4].filter((n) => n !== 3 || !QUIET.includes(k)).map((n) => `${k}-${n}`),
      ),
    ].map((n) => load(n, `${n}.webp`)),
    ...Object.entries(ICON).map(([k, svg]) => load(k, `data:image/svg+xml,${encodeURIComponent(svg)}`)),
  ]);

/* ---------- small signs: the same in the calendar and on the beds ---------- */
const svg = (inside: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24">${inside}</svg>`;
export const ICON = {
  sun: svg(
    '<g stroke="#ff8a1f" stroke-width="2.400" stroke-linecap="round"><path d="M12 1.800v2.600M12 19.600v2.600M1.800 12h2.600M19.600 12h2.600M4.800 4.800l1.800 1.800M17.400 17.400l1.800 1.800M19.200 4.800l-1.800 1.800M6.600 17.400l-1.800 1.800"/></g><circle cx="12" cy="12" r="5.400" fill="#ffc02e" stroke="#ff8a1f" stroke-width="1.500"/>',
  ),
  rain: svg(
    '<path d="M6.500 14a4 4 0 0 1 .4-8 5.400 5.400 0 0 1 10.300.9A3.600 3.600 0 0 1 17 14z" fill="#b9cde2" stroke="#55708c" stroke-width="1.400"/><path d="M8 16.500l-1.300 4M12.500 16.500l-1.300 4M17 16.500l-1.300 4" stroke="#3aa0ff" stroke-width="2.300" stroke-linecap="round"/>',
  ),
  calm: svg(
    '<path d="M19 14.500A8 8 0 1 1 10 4.500a6.500 6.500 0 0 0 9 10z" fill="#dfe8ff" stroke="#7d93c4" stroke-width="1.400"/>',
  ),
  anchor: svg(
    '<g fill="none" stroke="#ffd667" stroke-width="2.300" stroke-linecap="round"><path d="M12 6.500V20M7.500 10.500h9M4 14c1 4 4 6 8 6s7-2 8-6"/><circle cx="12" cy="4.200" r="2.200"/></g>',
  ),
  coin: svg(
    '<circle cx="12" cy="12" r="9.500" fill="#ffcf3f" stroke="#a8690a" stroke-width="1.800"/><circle cx="12" cy="12" r="5.800" fill="none" stroke="#d9921c" stroke-width="1.800"/>',
  ),
  snore: svg(
    '<path d="M3 9.500h4l5-4.500v14l-5-4.500H3z" fill="#fff" stroke="#5c2a0c" stroke-width="1.400" stroke-linejoin="round"/><path d="M15 9q2.400 3 0 6M18 6.500q4.500 5.500 0 11" fill="none" stroke="#5c2a0c" stroke-width="2.200" stroke-linecap="round"/>',
  ),
  /* somebody comes aboard, goes ashore, and something breaks */
  come: svg(
    '<circle cx="12" cy="12" r="10.500" fill="#2f9e3a" stroke="#fff" stroke-width="2"/><path d="M12 6v12M6 12h12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  ),
  go: svg(
    '<circle cx="12" cy="12" r="10.500" fill="#1c73b8" stroke="#fff" stroke-width="2"/><path d="M6 12h11M12.500 7l5 5-5 5" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  crack: svg(
    '<circle cx="12" cy="12" r="10.500" fill="#d8402c" stroke="#fff" stroke-width="2"/><path d="M13.500 4.500L9 11.500h5.500L10.500 19.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  wrench: svg(
    '<path d="M15.500 3.200a5.600 5.600 0 0 0-5.300 7.400L3.400 17.400a2.300 2.300 0 0 0 3.200 3.200l6.800-6.800a5.600 5.600 0 0 0 7.200-7l-3.300 3.300-2.800-.700-.700-2.800 3.300-3.300a5.600 5.600 0 0 0-1.600-.100z" fill="#8fa3b5" stroke="#3b4a59" stroke-width="1.500" stroke-linejoin="round"/>',
  ),
  book: svg(
    '<circle cx="12" cy="12" r="10.500" fill="#6a50c0" stroke="#fff" stroke-width="2"/><path d="M12 9C10.500 7.800 8.300 7.400 6.300 7.800v8c2-.4 4.200 0 5.700 1.200 1.500-1.200 3.700-1.600 5.700-1.200v-8c-2-.4-4.200 0-5.700 1.200z" fill="#fff"/><path d="M12 9v8" stroke="#6a50c0" stroke-width="1.400"/>',
  ),
  heart: svg(
    '<path d="M12 20.500C4 14.500 2.500 11 2.500 8.300A5 5 0 0 1 12 6.300a5 5 0 0 1 9.500 2c0 2.700-1.500 6.200-9.500 12.200z" fill="#ff5a4d" stroke="#5c120c" stroke-width="1.600"/>',
  ),
};
const SIGNS: [number, keyof typeof ICON][] = [
  [HOT, "sun"],
  [WET, "rain"],
  [NOISE, "snore"],
];
/** What a night brings, as pictures. */
export const nightIcons = (night: number) =>
  night ? SIGNS.flatMap(([bit, k]) => (night & bit ? [ICON[k]] : [])).join("") : ICON.calm;
/** What else a day brings: who comes, who goes, what breaks. */
export const dayIcons = (w: Week, d: number) =>
  [
    d && w.people.some((p) => p.comes === d) ? ICON.come : "",
    w.people.some((p) => p.leaves === d) ? ICON.go : "",
    w.people.some((p, i) => p.need && exam(w, i) === d) ? ICON.book : "",
    d && w.faults.some((f) => f.from === d) ? ICON.crack : "",
  ].join("");
export const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** What matters in this week at all: whoever stands something that never comes has no sign for it. */
const matters = (w: Week) =>
  w.faults.reduce(
    (x, f) => (w.nights.some((n) => n & f.kind) ? x | f.kind : x),
    w.people.some((p) => p.snores) ? NOISE : 0,
  );

/* ---------- where things are ---------- */
const TOP = 172,
  CABIN = 136.4,
  /** The picture: 2.5 dots for each point. It has two cabins, for a third the upper one is drawn twice. */
  DOTS = 2.5;
export const bedAt = (bed: number): [number, number] => [bed % 2 ? 289 : 73, 276 + CABIN * (bed >> 1)];
/** Fan and porthole hang between the beds. */
export const faultAt = (w: Week, i: number): [number, number] => [
  w.faults[i].kind === HOT ? 153 : 208,
  207 + CABIN * w.faults[i].cabin,
];
export interface View {
  /** Points of the screen for one of the ship, and where its corner is: in the evening, and in the morning, when the deck has to be seen. */
  k: number;
  x: number;
  y: number;
  yDay: number;
  w: number;
  h: number;
  dots: number;
}
/** high, low: what the calendar above and the words below take. In the evening every cabin is in between, as large as it can be. */
export const fit = (cabins: number, w: number, h: number, high: number, low: number, dots: number): View => {
  const room = h - high - low,
    inside = cabins * CABIN,
    k = Math.min(w / 360, 1.9, room / (inside + 14), Math.max(1, room / (TOP - 62 + inside + 16))),
    all = (TOP - 62 + inside + 110) * k,
    floor = h - low - (TOP + inside + 8) * k,
    yDay = high - 62 * k,
    /* a tall screen: the whole ship, a little below the middle */
    y = room > all ? yDay + (room - all) * 0.62 : Math.min(floor, yDay);
  return { k, x: (w - 360 * k) / 2, y, yDay: Math.max(y, yDay), w, h, dots };
};

/* ---------- drawing ---------- */
export interface Scene {
  w: Week;
  d: number;
  mode: "plan" | "night" | "day";
  /** Seconds in this night or morning. */
  T: number;
  /** Who sleeps badly, and from what. */
  why: number[];
  /** The good nights that each still needs before the exam. */
  left: number[];
  /** What is mended for tonight, and for good, as bits. */
  cheap: number;
  whole: number;
  /** In the morning: what everybody who worked brings home, or 0. */
  /** In the morning: what everybody brings home. -1 is a day of learning, -2 one of mending. */
  gets: number[] | null;
  /** Where everybody lies, on the way to their bed. */
  lie: [number, number][];
  held: { p: number; x: number; y: number } | null;
  /** The bed under the finger, or -1. */
  aim: number;
  /** Tapped: the page says who it is. */
  picked: number;
}
const sprite = (
  g: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 1,
  turn = 0,
) => {
  const i = pictures[name];
  if (!i?.width) return;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  if (turn) g.rotate(turn);
  g.drawImage(i, -w / 2, -h / 2, w, h);
  g.restore();
};
const pill = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  g.fill();
};
const font = (px: number) => `${px}px "Luckiest Guy", "Arial Black", sans-serif`;
const words = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, c: string) => {
  g.fillStyle = c;
  g.font = font(px);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y);
};
const sky = (g: CanvasRenderingContext2D, v: View, s: Scene, now: number) => {
  const night = s.w.nights[s.d],
    dark = s.mode === "night" ? Math.min(1, s.T * 1.6) : s.mode === "day" ? Math.max(0, 1 - s.T * 2) : 0,
    [a, b] =
      s.mode === "day"
        ? ["#5aa6d8", "#cfe6ee"]
        : night & WET
          ? ["#2b3a4d", "#6f8394"]
          : night & HOT
            ? ["#a8452c", "#ffc06a"]
            : ["#33517d", "#e0a878"],
    c = g.createLinearGradient(0, 0, 0, v.h * 0.8);
  c.addColorStop(0, a);
  c.addColorStop(1, b);
  g.fillStyle = c;
  g.fillRect(0, 0, v.w, v.h);
  if (night & HOT && s.mode !== "day") {
    const x = v.w * 0.82,
      y = v.y + 100 * v.k,
      r = g.createRadialGradient(x, y, 4, x, y, 90 * v.k);
    r.addColorStop(0, "#fff0c0");
    r.addColorStop(0.24, "#ffc35acc");
    r.addColorStop(1, "#ffb04000");
    g.fillStyle = r;
    g.fillRect(0, 0, v.w, v.h);
  }
  if (dark) {
    g.fillStyle = `rgba(7,15,34,${0.72 * dark})`;
    g.fillRect(0, 0, v.w, v.h);
  }
  /* the sea */
  const y0 = v.y + (TOP + s.w.beds.length * CABIN - 33) * v.k,
    rough = night & WET && s.mode !== "day" ? 1.9 : 1;
  for (const [i, c] of (s.mode === "night" ? ["#10293a", "#0b1d2b"] : ["#1d4a5e", "#153848"]).entries()) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, v.h);
    for (let x = 0; x <= v.w + 12; x += 12)
      g.lineTo(
        x,
        y0 +
          i * 22 * v.k +
          (Math.sin((x * 0.03) / v.k + now * (1.3 + i * 0.5) + i * 2) * 4 +
            Math.sin((x * 0.011) / v.k - now * 0.8) * 3) *
            v.k *
            rough,
      );
    g.lineTo(v.w, v.h);
    g.fill();
  }
};
const hull = (g: CanvasRenderingContext2D, cabins: number) => {
  const i = pictures.ship;
  if (!i?.width) return;
  const part = (from: number, high: number, y: number) =>
    /* half a point more, or a line shines through between two parts */
    g.drawImage(i, 0, from * DOTS, 900, (high + 0.4) * DOTS, 0, y, 360, high + 0.4);
  part(0, TOP, 0);
  for (let c = 0; c < cabins - 1; c++) part(TOP, CABIN, TOP + c * CABIN);
  part(TOP + CABIN, 559.6 - TOP - CABIN, TOP + (cabins - 1) * CABIN);
};
/** -1 and +2: the sign stands on the left, also where one reads from the right. */
const signed = (s: string) => `\u200e${figures(s)}`;
/** A sign and a day: that is when it happens. */
const tag = (g: CanvasRenderingContext2D, icon: keyof typeof ICON, day: number, x: number, y: number) => {
  const name = t(SHORT[day]);
  g.font = font(14);
  /* in some languages a day is longer, and the board grows to both sides */
  const half = g.measureText(name).width / 2,
    at = Math.min(-18, -2 - half),
    end = Math.max(31, 15 + half);
  pill(g, x + (at - 13 + end) / 2, y, end - at + 13, 24, "#0f1b29f2");
  sprite(g, icon, x + at, y, 19, 19);
  words(g, name, x + 10, y + 1, 14, "#fff");
};
const faults = (g: CanvasRenderingContext2D, s: Scene, now: number) => {
  for (const [i, f] of s.w.faults.entries()) {
    const [x, y] = faultAt(s.w, i),
      later = s.d < (f.from ?? 0),
      state = later || (s.whole >> i) & 1 ? 2 : (s.cheap >> i) & 1 ? 1 : 0,
      comes = s.mode !== "day" && !later && !!(s.w.nights[s.d] & f.kind),
      tonight = comes && !state,
      shade = g.createRadialGradient(x, y, 12, x, y, 38);
    shade.addColorStop(0, "rgba(20,14,8,.62)");
    shade.addColorStop(0.7, "rgba(20,14,8,.34)");
    shade.addColorStop(1, "rgba(20,14,8,0)");
    g.fillStyle = shade;
    g.fillRect(x - 38, y - 38, 76, 76);
    if (f.kind === WET) sprite(g, `port-${state}`, x, y, 86, 86);
    else if (!state) sprite(g, "fan-0", x, y, 88, 88, 1, still ? 0 : Math.sin(now * 1.6) * 0.1);
    else {
      /* held by a string it turns slower, and rattles */
      const turn = comes && !still ? now * (state === 2 ? 21 : 13) : 0.3;
      sprite(g, `blades-${state}`, x, y - 1, 86, 84, 1, turn);
      if (comes && !still) sprite(g, `blades-${state}`, x, y - 1, 86, 84, 0.4, turn - 0.4);
      sprite(g, `fan-${state}`, x + (state === 1 && comes && !still ? Math.sin(now * 40) * 0.7 : 0), y, 86, 86);
    }
    if (later) tag(g, "crack", f.from!, x, y + 34);
    if (!tonight) continue;
    if (f.kind === WET) {
      g.fillStyle = "#8fd2f0cc";
      for (let k = 0; k < 14; k++) {
        const q = (now * 1.5 + k / 14) % 1,
          side = k % 2 ? 1 : -1;
        g.beginPath();
        g.arc(x + 3 + side * q * (10 + ((k * 7) % 46)), y - 2 - Math.sin(q * 3.1) * 15 + q * q * 74, 2.4 - q, 0, TAU);
        g.fill();
      }
    } else {
      g.fillStyle = `rgba(255,70,10,${0.15 + 0.04 * Math.sin(now * 2)})`;
      g.fillRect(20, TOP + CABIN * f.cabin, 321, CABIN - 12);
    }
    if (s.mode === "plan") {
      const u = 0.5 + 0.5 * Math.sin(now * 5);
      g.strokeStyle = `rgba(255,96,60,${0.45 + 0.5 * u})`;
      g.lineWidth = 2.6;
      g.beginPath();
      g.arc(x, y + 1, 27 + u * 1.5, 0, TAU);
      g.stroke();
    }
  }
};
/** Somebody in bed. state: 0 asleep, or what keeps them awake. */
const sleeper = (g: CanvasRenderingContext2D, s: Scene, p: number, x: number, y: number, now: number, big = 1) => {
  const why = s.why[p],
    state = why === HOT ? 1 : why === WET ? 2 : why === NOISE ? 3 : 0,
    toss = why && !still ? Math.sin(now * (why === WET ? 26 : 3) + p) * (why === WET ? 0.7 : 1.2) : 0,
    size = big * (why || still ? 1 : 1 + Math.sin(now * 1.7 + p * 2) * 0.006),
    h = 133 * size;
  sprite(g, `${s.w.people[p].who}-${state}`, x + toss, y - h * 0.846 + h / 2, 111 * size, h);
  if (!state) {
    /* whoever snores does it so that one sees it */
    const loud = s.w.people[p].snores ? 2 : 1;
    for (let k = 0; k < 3; k++) {
      const q = (now * 0.45 + k / 3 + p * 0.2) % 1;
      words(g, "Z", x + 20 + q * 13 * loud, y - 72 - q * 16, (8 + q * 6) * loud, `rgba(255,255,255,${(1 - q) * 0.9})`);
    }
  } else if (why === HOT) {
    g.fillStyle = "#9fdcff";
    for (let k = 0; k < 3; k++) {
      const q = (now * 0.9 + k / 3) % 1;
      g.beginPath();
      g.arc(x - 14 + k * 13, y - 84 + q * 20, 1.9, 0, TAU);
      g.fill();
    }
  }
};
/** The board at the foot of the bed: the name, and what they sleep through. */
const board = (g: CanvasRenderingContext2D, s: Scene, p: number, x: number, y: number) => {
  const one = s.w.people[p],
    /* whoever snores has the loud sign already */
    signs = SIGNS.filter(([bit]) => one.minds & matters(s.w) & bit && !(bit === NOISE && one.snores)),
    name = t(CREW[one.who].name);
  g.font = font(15);
  const wide = g.measureText(name).width,
    all = wide + (signs.length + (one.snores ? 1 : 0)) * 24 + (one.need ? 34 : 0);
  pill(g, x, y + 14, all + 20, 26, s.why[p] ? "#7a1f14f2" : "#0f1b29f2");
  words(g, name, x - all / 2 + wide / 2, y + 15, 15, "#fff");
  for (const [i, [, icon]] of signs.entries()) {
    const sx = x - all / 2 + wide + 14 + i * 24;
    g.fillStyle = "#e9ffe0";
    g.strokeStyle = "#58b947";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(sx, y + 14, 10.5, 0, TAU);
    g.fill();
    g.stroke();
    sprite(g, icon, sx, y + 14, 16, 16);
    /* a tick: this is what they sleep through, not what is wrong with them */
    g.fillStyle = "#2f9e3a";
    g.strokeStyle = "#fff";
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(sx + 8, y + 22, 6, 0, TAU);
    g.fill();
    g.stroke();
    g.lineWidth = 2;
    g.lineCap = g.lineJoin = "round";
    g.beginPath();
    g.moveTo(sx + 5.2, y + 22.2);
    g.lineTo(sx + 7.4, y + 24.4);
    g.lineTo(sx + 11, y + 19.8);
    g.stroke();
  }
  if (one.snores) {
    const sx = x - all / 2 + wide + 14 + signs.length * 24;
    g.fillStyle = "#ffb52e";
    g.strokeStyle = "#8a4a08";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(sx, y + 14, 10.5, 0, TAU);
    g.fill();
    g.stroke();
    sprite(g, "snore", sx, y + 14, 16, 16);
  }
  if (one.need) {
    /* so many good nights before the exam */
    const sx = x + all / 2 - 15;
    pill(g, sx, y + 14, 34, 21, s.left[p] ? "#5b46a8" : "#2f9e3a");
    sprite(g, "book", sx - 7, y + 14, 18, 18);
    words(g, s.left[p] ? figures(s.left[p]) : "✓", sx + 8, y + 15, 14, "#fff");
  }
};
/** What the morning brings: coins, or a book for whoever learns. Nothing for whoever sleeps in. */
const coin = (g: CanvasRenderingContext2D, x: number, y: number, n: number, alpha: number) => {
  g.save();
  g.globalAlpha *= alpha;
  pill(g, x, y, 44, 24, "#2a1a0cf0");
  if (n < 0) sprite(g, n === -1 ? "book" : "wrench", x, y, 20, 20);
  else {
    words(g, signed(`+${n}`), x - 9, y + 1, 15, "#ffe08a");
    sprite(g, "coin", x + 11, y, 18, 18);
  }
  g.restore();
};
export const heart = (g: CanvasRenderingContext2D, x: number, y: number, size: number, alpha = 1) =>
  sprite(g, "heart", x, y, size, size, alpha);

/** How far the view has gone up to the deck: 0 in the evening, 1 in the middle of the morning. */
const up = (s: Scene) => {
  const q = s.mode === "day" ? clamp(Math.min(s.T / 0.45, (MORNING - s.T) / 0.4), 0, 1) : 0;
  return q * q * (3 - 2 * q);
};
/** Seconds that a night and a morning take. */
export const NIGHT = 2.6,
  MORNING = 2.3;
export const draw = (g: CanvasRenderingContext2D, v: View, s: Scene, now: number) => {
  const cabins = s.w.beds.length,
    night = s.w.nights[s.d],
    oy = v.y + (v.yDay - v.y) * up(s),
    keel = oy + (TOP + cabins * CABIN) * v.k;
  g.setTransform(v.dots, 0, 0, v.dots, 0, 0);
  sky(g, { ...v, y: oy }, s, now);
  g.save();
  if (!still) {
    g.translate(v.w / 2, keel);
    g.rotate(Math.sin(now * 0.9) * (night & WET && s.mode !== "day" ? 0.009 : 0.004));
    g.translate(-v.w / 2, -keel);
  }
  g.translate(v.x, oy);
  g.scale(v.k, v.k);
  hull(g, cabins);
  faults(g, s, now);
  const aboard = s.w.people.map((_, p) => p).filter((p) => !gone(s.w, p, s.d)),
    /* the bed is kept for them */
    awaited = s.w.people.map((_, p) => p).filter((p) => gone(s.w, p, s.d) && !away(s.w, p, s.d)),
    awake = (p: number) => s.mode === "day" && !s.why[p];
  for (const p of awaited) {
    const [x, y] = s.lie[p];
    sprite(g, `${s.w.people[p].who}-0`, x, y - 133 * 0.846 + 66.5, 111, 133, 0.34);
  }
  for (const p of aboard) if (!awake(p) && s.held?.p !== p) sleeper(g, s, p, ...s.lie[p], now);
  if (s.mode === "night") {
    g.fillStyle = `rgba(6,12,34,${0.38 * Math.min(1, s.T * 2, (NIGHT - s.T) * 3)})`;
    g.fillRect(14, TOP - 4, 334, cabins * CABIN + 2);
  }
  for (const p of aboard) if (!awake(p) && s.held?.p !== p) board(g, s, p, ...s.lie[p]);
  for (const p of awaited) {
    const [x, y] = s.lie[p];
    board(g, s, p, x, y);
    tag(g, "come", s.w.people[p].comes!, x, y - 92);
  }
  for (const p of aboard)
    if (!awake(p) && s.held?.p !== p && s.w.people[p].leaves !== undefined)
      tag(g, "go", s.w.people[p].leaves!, s.lie[p][0] + (s.lie[p][0] < 180 ? 68 : -68), s.lie[p][1] - 6);
  if (s.mode === "plan") {
    /* what it costs, before it is night */
    for (const p of aboard)
      if (s.why[p] && s.held?.p !== p) {
        const [x, y] = s.lie[p],
          beat = still ? 1 : 1 + 0.08 * Math.sin(now * 6);
        pill(g, x - 35, y - 88, 42, 25, "#2a0f0cf0");
        words(g, signed("−1"), x - 45, y - 87, 15, "#ffd9d2");
        heart(g, x - 25, y - 88, 18 * beat);
      }
    for (const b of new Set([s.aim, s.picked >= 0 && !s.held ? s.picked : -1])) {
      if (b < 0) continue;
      const [x, y] = b === s.aim ? bedAt(b) : s.lie[b];
      g.strokeStyle = "#ffe08a";
      g.lineWidth = 3.5;
      g.beginPath();
      g.roundRect(x - 53, y - 104, 106, 134, 14);
      g.stroke();
    }
    if (s.held) {
      sleeper(g, s, s.held.p, s.held.x, s.held.y, now, 1.1);
      board(g, s, s.held.p, s.held.x, s.held.y + 4);
    }
  }
  if (s.mode === "day") {
    const at = aboard.filter(awake),
      a = Math.min(1, s.T * 2.4, (MORNING - s.T) * 3);
    for (const [i, p] of at.entries()) {
      const x = (at.length < 5 ? [62, 128, 232, 298] : [26, 78, 130, 232, 284, 336])[at.length < 3 ? i + 1 : i],
        step = still ? 0 : Math.abs(Math.sin(now * 5 + i)) * 2.4;
      sprite(g, `${s.w.people[p].who}-4`, x, 103 - step + (1 - a) * 20, 72, 105.6, a);
      if (s.gets) coin(g, x, 158, s.gets[p], clamp(s.T * 3 - 1 - i * 0.3, 0, a));
    }
  }
  g.restore();
  if (night & WET && s.mode !== "day" && !still) {
    g.strokeStyle = "rgba(190,215,240,.38)";
    g.lineWidth = 1.3;
    g.beginPath();
    for (let k = 0; k < 46; k++) {
      const x = ((k * 83.7 + now * 60) % (v.w + 40)) - 20,
        y = (k * 151.3 + now * 620) % Math.max(60, v.y + 165 * v.k);
      g.moveTo(x, y);
      g.lineTo(x - 3, y + 13);
    }
    g.stroke();
  }
};

/* ---------- the fake ad ---------- */
/** What goes over the ship in the ad: two offers below, a finger, and gum that grows. All in points of the screen. */
export interface Offer {
  /** Where the finger is, 0 in the middle of the screen, 1 on the gum, and whether it presses. */
  go: number;
  press: boolean;
  /** How large the bubble is: 0 none, 1 about to burst. */
  gum: number;
  /** Seconds since it burst, or -1. */
  burst: number;
}
export const offers = (v: View): [number, number, number, number][] =>
  [-1, 1].map((side) => {
    const w = Math.min(150, v.w * 0.41);
    return [v.w / 2 + side * (w / 2 + 7), v.h - 82, w, 128];
  });
const pointing = (g: CanvasRenderingContext2D, x: number, y: number, press: boolean) => {
  g.save();
  g.translate(x, y);
  g.rotate(-0.3);
  g.scale(press ? 0.92 : 1, press ? 0.92 : 1);
  g.fillStyle = "#fff";
  g.strokeStyle = "#33210f";
  g.lineWidth = 3;
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(-6, 6);
  g.quadraticCurveTo(-6, -1, 0, -1);
  g.quadraticCurveTo(6, -1, 6, 6);
  g.lineTo(6, 26);
  g.quadraticCurveTo(14, 21, 17, 27);
  g.quadraticCurveTo(25, 23, 27, 31);
  g.quadraticCurveTo(34, 30, 34, 38);
  g.quadraticCurveTo(35, 58, 24, 66);
  g.lineTo(3, 66);
  g.quadraticCurveTo(-6, 58, -15, 44);
  g.quadraticCurveTo(-17, 36, -6, 40);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
};
export const drawAd = (g: CanvasRenderingContext2D, v: View, s: Scene, now: number, o: Offer) => {
  draw(g, v, s, now);
  g.setTransform(v.dots, 0, 0, v.dots, 0, 0);
  const [fx, fy] = faultAt(s.w, 0),
    x = v.x + fx * v.k,
    y = v.y + fy * v.k;
  if (o.gum > 0) {
    const r = (10 + 54 * o.gum) * v.k,
      shake = o.gum > 0.7 && !still ? Math.sin(now * 46) * 1.8 : 0,
      c = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    c.addColorStop(0, "#fff");
    c.addColorStop(0.25, "#ffc4e0");
    c.addColorStop(1, "#ff6fb0");
    g.fillStyle = c;
    g.strokeStyle = "#b8336f";
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(x + shake, y, r, 0, TAU);
    g.fill();
    g.stroke();
  }
  if (o.burst >= 0 && o.burst < 1.1) {
    const q = o.burst / 1.1;
    for (let k = 0; k < 18; k++) {
      const a = k * 2.4,
        far = (30 + ((k * 37) % 90)) * v.k * Math.sqrt(q);
      g.fillStyle = k % 2 ? "#ff8fc2" : "#8fd2f0";
      g.beginPath();
      g.arc(x + Math.cos(a) * far, y + Math.sin(a) * far + q * q * 90, (9 - 7 * q) * (k % 3 ? 0.7 : 1), 0, TAU);
      g.fill();
    }
    if (q < 0.7) {
      const px = (40 + 30 * Math.min(1, q * 5)) * v.k;
      g.font = `${px}px "Luckiest Guy", "Arial Black", sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.strokeStyle = "#b8336f";
      g.lineWidth = 10;
      g.lineJoin = "round";
      g.strokeText(t("POP!"), x, y);
      words(g, t("POP!"), x, y, px, "#fff");
    }
  }
  const mended = !!s.cheap;
  for (const [i, [cx, cy, w, h]] of offers(v).entries()) {
    const on = i === 0 && (mended || o.press);
    g.fillStyle = on ? "#b9f2a1" : "#fff3df";
    g.strokeStyle = on ? "#3f9a34" : "#33210f";
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(cx - w / 2, cy - h / 2, w, h, 18);
    g.fill();
    g.stroke();
    sprite(g, i ? "port-2" : "port-1", cx, cy - 20, 128, 128);
    words(g, t(i ? "NEW" : "GUM"), cx - 18, cy + 43, 23, "#33210f");
    words(g, figures(i ? 4 : 2), cx + 26, cy + 43, 23, "#33210f");
    sprite(g, "coin", cx + 48, cy + 41, 23, 23);
  }
  if (o.go >= 0) {
    const [cx, cy] = offers(v)[0],
      q = o.go * o.go * (3 - 2 * o.go);
    pointing(g, v.w * 0.62 + (cx + 12 - v.w * 0.62) * q, v.h * 0.6 + (cy + 4 - v.h * 0.6) * q, o.press);
  }
};
