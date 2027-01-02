// What is seen and heard when something happens in the rules.
import { $, figures, once, still, t } from "../../../shared/kit";
import { TAU } from "../../../shared/maths.ts";
import { keep, kept } from "../../../shared/saved.ts";
import { endModal, perkModal } from "./main.js";
import { CAKE, G, LAST, T, TOWERS, W, WAVES, first, setFx, top, upCost, worth } from "./rules.js";
import { hiss, tone } from "./sound.js";

/* ---------- view state ---------- */
const cv = $("c"),
  c = cv.getContext("2d");
const ui = {
  drag: null,
  pick: null,
  modal: null,
  shake: 0,
  slowmo: 0,
  combo: 0,
  comboT: 0,
  banner: null,
  t: 0,
  blastV: null,
  shown: {},
  firstSquash: 0,
};
let parts = [],
  decals = [],
  flies = [];
const rnd = (a, b) => a + Math.random() * (b - a);
const puff = (x, y, n, col, o = {}) => {
  if (still) n = Math.ceil(n / 3);
  while (n-- && parts.length < 420) {
    const a = rnd(0, TAU),
      v = rnd(0.3, 1) * (o.v || 110);
    parts.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - (o.up || 0),
      g: o.g ?? 260,
      r: rnd(0.5, 1) * (o.r || 4),
      col: Array.isArray(col) ? col[(Math.random() * col.length) | 0] : col,
      t: 0,
      T: rnd(0.6, 1) * (o.T || 0.5),
    });
  }
};
const ring = (x, y, r, col, T = 0.3, w = 5) => parts.push({ ring: 1, x, y, r, col, t: 0, T, w });
const word = (x, y, s, col = "#fff", size = 20, T = 0.8) =>
  parts.push({ word: s, x, y, vx: 0, vy: -46, g: 0, col, size, t: 0, T });
/** +8: the sign stands on the left, also where one reads from the right. */
const plus = (n) => `\u200e${figures(`+${n}`)}`;
const stain = (x, y, col, r) => {
  decals.push({ x, y, col, r, t: 0, a: rnd(0, TAU) });
  if (decals.length > 90) decals.shift();
};
const fly = (kind, x, y, tx, ty, done, delay = 0) =>
  flies.push({ kind, x, y, tx, ty, t: -delay, T: 0.55, done, k: rnd(-60, 60) });
const shake = (v) => {
  if (!still) ui.shake = Math.max(ui.shake, v);
};
const bump = (id) => {
  const e = $(id);
  e.classList.remove("bump");
  void e.offsetWidth;
  e.classList.add("bump");
};
const say = (s, T = 2.6) => {
  ui.tip = { s, T };
};
/* everything in the air and on the cloth gets older */
const age = (dt) => {
  for (const p of parts) {
    p.t += dt;
    if (p.vx !== undefined) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.g * dt;
    }
  }
  parts = parts.filter((p) => p.t < p.T);
  for (const d of decals) d.t += dt;
  decals = decals.filter((d) => d.t < 9);
  for (const f of flies) {
    f.t += dt;
    if (f.t >= f.T) f.done?.();
  }
  flies = flies.filter((f) => f.t < f.T);
};
const GUTS = {
  ant: "#5a3018",
  runner: "#c8371f",
  beetle: "#7a4fc0",
  wasp: "#f2b91d",
  brolly: "#6aa84c",
  stag: "#8e2440",
  raccoon: "#8b8f9a",
};
let coinShow = 0;
/* the number at the top runs after the real one */
const countCoins = () => {
  coinShow += (G.coins - coinShow) * 0.25;
  if (Math.abs(G.coins - coinShow) < 1) coinShow = G.coins;
  return Math.round(coinShow);
};
const FX = {
  reset() {
    parts = [];
    decals = [];
    flies = [];
    ui.banner = null;
    ui.pick = null;
    ui.drag = null;
    ui.blastV = null;
    ui.slowmo = 0;
    ui.tip = null;
    ui.combo = 0;
    coinShow = G.coins;
  },
  build(b) {
    puff(b.x, b.y, 12, "#fff", { v: 130, r: 5, g: 0, T: 0.35 });
    tone(260, 0.14, "triangle", 0.35, 520);
    hiss(0.08, 0.2, 900);
    if (G.wave == 1 && !G.active && first()) say(t("Here they come!"), 1.6);
  },
  level(b) {
    ring(b.x, b.y - 14, 46, "#ffe27a", 0.4, 8);
    puff(b.x, b.y - 20, 18, ["#ffe27a", "#fff", TOWERS[b.type].col], { v: 170, up: 60 });
    word(b.x, b.y - 62, b.lv == top(b.i) ? t("Max!") : t("Level {n}", { n: b.lv }), "#ffe27a", 22);
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, "triangle", 0.24, f, i * 0.055));
  },
  poor(b) {
    b.no = 0.3;
    word(b.x, b.y - 60, t("Need {n}", { n: upCost(b) }), "#ffb3a8", 18, 0.7);
    tone(160, 0.14, "square", 0.1, 120);
  },
  move() {
    tone(330, 0.09, "triangle", 0.25, 440);
  },
  /* too big for the cake stand */
  wobble(b) {
    b.no = 0.3;
    const [x, y] = T.plates[T.stand];
    word(x, y + 62, t("Only small bottles up there"), "#ffb3a8", 22, 1.4);
    tone(160, 0.14, "square", 0.1, 120);
  },
  /* it runs off the umbrella */
  dry(b) {
    if (!once("dry", 160)) return;
    puff(b.x, b.y - 30, 4, ["#bfe2ff", "#fff"], { v: 90, r: 3, T: 0.35 });
    tone(900, 0.04, "sine", 0.07, 700);
  },
  shut(b) {
    ui.shown.brolly = 1;
    word(b.x, b.y - 46, t("Shut!"), "#bfe2ff", 24, 0.8);
    puff(b.x, b.y - 22, 14, ["#3f8fe0", "#fff"], { v: 160, r: 5 });
    tone(700, 0.08, "triangle", 0.3, 240);
    hiss(0.07, 0.25, 1400);
  },
  sell(t) {
    word(t.x, t.y - 40, plus(worth(t)), "#ffd84a", 22);
    coinRain(t.x, t.y, 5);
    tone(700, 0.1, "square", 0.08, 1000);
  },
  early(b) {
    word(330, 600, plus(b), "#ffd84a", 24);
  },
  wave(n) {
    between.played(first() ? "" : t(T.name), n === 1 && !G.endless ? T.id : undefined);
    const rocco = n == LAST && WAVES[n - 1].some(([who]) => who == "raccoon");
    ui.banner = { s: rocco ? t("Rocco is coming!") : t("Wave {n}", { n }), t: 0, T: 1.6 };
    tone(392, 0.16, "square", 0.12);
    tone(523, 0.16, "square", 0.12, 523, 0.14);
    tone(659, 0.3, "square", 0.12, 659, 0.28);
  },
  clear(b) {
    word(W / 2, 330, t("Wave cleared  +{n}", { n: b }), "#fff", 28, 1.5);
    coinRain(W / 2, 330, 8);
    [523, 659, 784].forEach((f, i) => tone(f, 0.2, "triangle", 0.25, f, i * 0.09));
  },
  unlock(k) {
    setTimeout(() => {
      const e = document.querySelector("[data-k=" + k + "]");
      e.classList.add("new");
      setTimeout(() => e.classList.remove("new"), 4000);
    }, 50);
    say(
      {
        popcorn: t("New: popcorn bursts on crowds"),
        slushie: t("New: slushie slows them down"),
        mustard: t("New: mustard pierces armour"),
      }[k],
      4,
    );
  },
  boss(b) {
    shake(8);
    tone(90, 0.7, "sawtooth", 0.25, 55);
    tone(70, 0.9, "sawtooth", 0.2, 45, 0.3);
  },
  hit(b, d) {
    if (d >= 60 && once("num", 90)) word(b.x + rnd(-10, 10), b.y - b.k.r - 8, figures(Math.round(d)), "#fff", 16, 0.5);
  },
  die(b, pay) {
    const g = GUTS[b.type];
    puff(b.x, b.y, b.k.boss ? 50 : 8, [g, g, "#fff3d0"], { v: b.k.boss ? 260 : 130, r: b.k.boss ? 8 : 4 });
    stain(b.x, b.y, g, b.k.r * rnd(0.8, 1.1));
    if (pay) coinRain(b.x, b.y, b.k.boss ? 16 : b.type == "beetle" ? 3 : 1);
    ui.combo++;
    ui.comboT = 1.1;
    if (ui.combo % 15 == 0) {
      const w = [t("Saucy!"), t("Crunchy!"), t("Delicious!"), t("Tasty!"), t("Mega munch!")][(ui.combo / 15 - 1) % 5];
      word(W / 2, 300, t("{word} x{n}", { word: w, n: ui.combo }), "#ffe27a", 34, 1.1);
      tone(880, 0.2, "triangle", 0.25, 1320);
    }
    if (once("die", 38)) {
      tone(rnd(300, 380) + Math.min(ui.combo, 40) * 9, 0.09, "triangle", 0.22, 130);
      hiss(0.05, 0.16, 1800);
    }
    if (b.carry) {
      for (let i = 0; i < b.carry; i++)
        fly(
          "slice",
          b.x,
          b.y - 14,
          CAKE.x,
          CAKE.y - 20,
          () => {
            bump("cake");
            puff(CAKE.x, CAKE.y - 26, 8, "#fff");
            tone(660 + i * 110, 0.16, "triangle", 0.3, 990);
          },
          i * 0.12,
        );
      word(b.x, b.y - 30, t("Saved!"), "#b9f59a", 24, 1);
    }
    if (b.k.boss) {
      shake(16);
      ui.slowmo = 0.7;
      ring(b.x, b.y, 120, "#fff", 0.5, 14);
      hiss(0.5, 0.5, 300, 0.7, 80);
      tone(200, 0.5, "sawtooth", 0.25, 40);
    }
  },
  splat(x, y) {
    puff(x, y, 3, "#e23a2e", { v: 80, r: 3.5, T: 0.3 });
    if (Math.random() < 0.25) stain(x + rnd(-6, 6), y + rnd(-6, 6), "#d42d22", rnd(4, 7));
    if (once("spl", 60)) tone(220, 0.05, "sine", 0.16, 110);
  },
  squirt() {
    if (once("sq", 70)) hiss(0.05, 0.1, 2600, 2, 1200);
  },
  lob() {
    if (once("lob", 80)) tone(240, 0.1, "sine", 0.24, 560);
  },
  burst(x, y, r) {
    ring(x, y, r, "#fff6d8", 0.25, 6);
    puff(x, y, 9, ["#fff8e4", "#ffe9ad", "#fff"], { v: r * 3.4, r: 5, g: 200 });
    if (once("bur", 50)) {
      hiss(0.1, 0.35, 700, 0.8, 240);
      tone(150, 0.12, "sine", 0.35, 60);
    }
  },
  chill(t, r) {
    parts.push({ ring: 1, fill: 1, x: t.x, y: t.y, r, col: "#8fe0ff", t: 0, T: 0.45, w: 4 });
    if (once("ch", 120)) tone(1300, 0.14, "sine", 0.07, 1900);
  },
  jet(t, L) {
    parts.push({
      jet: 1,
      x: t.x,
      y: t.y - 34,
      a: t.look,
      L,
      x0: t.x,
      y0: t.y,
      t: 0,
      T: 0.2,
      w: 7 + t.lv * 1.5,
    });
    if (once("jet", 70)) {
      hiss(0.13, 0.24, 1500, 1.5, 500);
      tone(520, 0.12, "sawtooth", 0.08, 170);
    }
  },
  squash(x, y, r, n) {
    ring(x, y, r, n ? "#fff" : "rgba(255,255,255,.6)", 0.2, 5);
    if (n) {
      shake(2.5);
      ui.firstSquash++;
      tone(140, 0.1, "sine", 0.4, 60);
    } else tone(200, 0.04, "sine", 0.12, 140);
  },
  steal(b) {
    word(b.x, b.y - 40, t("Stop, thief!"), "#ffb3a8", 24, 1.2);
    bump("cake");
    shake(5);
    tone(520, 0.13, "square", 0.14, 390);
    tone(390, 0.22, "square", 0.14, 240, 0.12);
    if (!ui.shown.steal) {
      ui.shown.steal = 1;
      say(t("Stop it to win the slice back!"), 3);
    }
  },
  lost(b) {
    word(50, 150, t("Slice lost"), "#ffb3a8", 24, 1.3);
    shake(7);
    tone(300, 0.4, "sawtooth", 0.16, 90);
  },
  soda() {
    ui.blastV = { f: 1 };
    shake(12);
    hiss(1, 0.6, 500, 0.6, 3200);
    tone(110, 0.7, "sawtooth", 0.2, 420);
    ui.shown.soda = 1;
  },
  perks(list) {
    setTimeout(() => perkModal(list), 650);
  },
  win() {
    between.feel?.("win");
    if (first()) keep("picnicBest", Math.max(kept("picnicBest") || 0, G.slices) + "");
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.24, "triangle", 0.28, f, i * 0.12));
    for (let i = 0; i < 8; i++)
      setTimeout(
        () =>
          puff(rnd(60, 360), rnd(150, 450), 26, ["#ffc935", "#e23a2e", "#54c8f0", "#fff", "#3fa535"], {
            v: 240,
            r: 6,
            T: 1.2,
          }),
        i * 160,
      );
    setTimeout(() => endModal(true), 1500);
  },
  lose() {
    if (!G.endless) between.lost();
    [440, 392, 349, 262].forEach((f, i) => tone(f, 0.3, "triangle", 0.28, f * 0.97, i * 0.2));
    setTimeout(() => endModal(false), 1100);
  },
};
const coinRain = (x, y, n) => {
  for (let i = 0; i < n; i++)
    fly(
      "coin",
      x + rnd(-12, 12) * (n > 1),
      y + rnd(-12, 12) * (n > 1),
      30,
      30,
      () => {
        if (once("coin", 45)) {
          tone(1180, 0.06, "square", 0.05);
          tone(1570, 0.1, "square", 0.05, 1570, 0.05);
        }
        bump("coins");
      },
      i * 0.035,
    );
};
setFx((k, ...a) => FX[k]?.(...a));

export { FX, age, c, countCoins, cv, decals, flies, parts, rnd, say, ui, word };
