// What happens on screen and in the loudspeaker when something happens in the rules.
import { $, figures, once, still, t } from "../../../shared/kit";
import { TAU, clamp, hyp, midi } from "../../../shared/maths.ts";
import { crossed } from "./crossing.js";
import { gunIcon, keepWin, loseModal, store, winModal, yourTurn } from "./main.js";
import { G, GUNS, RW, SHOWN, gunNow, save } from "./rules.js";
import { HOW, LOOK, T, TIER, TOLD, V, bossG, cam, drop, hotC, make, teles, told, weather } from "./scene.js";
import { hiss, tone } from "./sound.js";

/* ================= effects ================= */
const proj = (x, y, h = 0) => {
  const v = new T.Vector3(x, h, -y).project(cam);
  return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
};
let pops = 0,
  popT = 0,
  popN = 0;
const pop = (s, x, y, h, k = "", size = 30) => {
  if (pops > 10) return;
  pops++;
  const now = performance.now();
  popN = now - popT < 420 ? (popN + 1) % 4 : 0;
  popT = now;
  const e = document.createElement("div");
  e.className = "pop edge " + k;
  e.textContent = s;
  e.style.fontSize = size + "px";
  const [a, b] = proj(x, y, h);
  e.style.left = clamp(a, 70, innerWidth - 70) + "px";
  e.style.top = b - popN * 38 + "px";
  document.body.append(e);
  setTimeout(() => {
    e.remove();
    pops--;
  }, 950);
};
const few = (n) => {
  n *= TIER[V.q.tier].fx * (still ? 0.5 : 1);
  return (n | 0) + (Math.random() < n % 1 ? 1 : 0);
};
/* tumbling chips and confetti */
const bits = (x, y, h, n, cols, v = 4, r = 0.11, up = 2) => {
  n = few(n);
  while (n-- > 0 && V.bits.length < 250) {
    const a = Math.random() * TAU,
      s = Math.random() * v;
    V.bits.push({
      x,
      y,
      h,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      vh: up + Math.random() * v,
      r: r * (0.6 + Math.random() * 0.8),
      c: cols[(Math.random() * cols.length) | 0],
      t: 0.7 + Math.random() * 0.4,
      a: Math.random() * TAU,
      w: (Math.random() - 0.5) * 20,
    });
  }
};
/* flat pictures: k picture, t life, a0 a1 size from and to, flat lies on the road, add glows */
const fly = (k, x, y, h, c, t, a0, a1, o) => {
  if (V.fly.length < 440)
    V.fly.push({
      k,
      x,
      y,
      h,
      c,
      t,
      T: t,
      a0,
      a1,
      vx: 0,
      vy: 0,
      vh: 0,
      g: 0,
      r: Math.random() * TAU,
      vr: 0,
      flat: 0,
      add: 0,
      al: 1,
      ...o,
    });
};
const puff = (x, y, h, n, c, s = 0.5, v = 2) => {
  n = few(n);
  while (n-- > 0)
    fly(
      4,
      x + (Math.random() - 0.5) * s,
      y + (Math.random() - 0.5) * s,
      h,
      c,
      0.35 + Math.random() * 0.35,
      s * 0.5,
      s * (1.1 + Math.random() * 0.6),
      {
        vx: (Math.random() - 0.5) * v,
        vy: (Math.random() - 0.5) * v,
        vh: 0.6 + Math.random() * v * 0.5,
        al: 0.75,
      },
    );
};
const sparks = (x, y, h, n, c, v = 5, s = 0.26) => {
  n = few(n);
  while (n-- > 0) {
    const a = Math.random() * TAU,
      q = v * (0.4 + Math.random() * 0.6);
    fly(6, x, y, h, c, 0.22 + Math.random() * 0.22, s, 0.04, {
      vx: Math.cos(a) * q,
      vy: Math.sin(a) * q * 0.6,
      vh: 1 + Math.random() * v * 0.8,
      g: 12,
      add: 0.3,
      vr: 6,
    });
  }
};
const ring = (x, y, c, to, t = 0.4, h = 0.06, o) => fly(2, x, y, h, c, t, 0.3, to, { flat: 1, ...o });
const blast = (x, y, h, s, c = "#ff8a1f") => {
  fly(1, x, y, h, "#ffd23a", 0.16, s * 0.8, s * 1.7, { add: 0.4 });
  fly(0, x, y, h, c, 0.3, s, s * 2.2, { add: 0.5 });
  puff(x, y, h, 6, "#ffb067", s * 0.75, 3);
  puff(x, y, h + 0.2, 4, "#8a7a8c", s * 0.7, 2);
  ring(x, y, c, s * 3.2, 0.38);
  sparks(x, y, h, 8, "#ffb01f", 8, 0.34);
};
const fling = (kind, x, y, n, s = 1) => {
  while (n-- > 0 && V.dead.length < 120)
    V.dead.push({
      kind,
      x: x + (Math.random() - 0.5) * 0.6,
      y,
      h: 0.2,
      vx: (Math.random() - 0.5) * 7,
      vy: kind ? 3 + Math.random() * 7 : -1 - Math.random() * 4,
      vh: 4 + Math.random() * 4.5,
      a: Math.random() * TAU,
      w: (Math.random() - 0.5) * 18,
      t: 0.9,
      s,
    });
};
const shake = (v) => {
  if (!still) V.shake = Math.max(V.shake, v);
};
const bump = (k) => {
  const e = $("count");
  e.classList.remove("up", "down");
  void e.offsetWidth;
  e.classList.add(k);
  clearTimeout(bump.t);
  bump.t = setTimeout(() => e.classList.remove(k), 260);
};
const gun = gunNow,
  gunName = () => t(GUNS[gun()]) + (G.w > 3 ? " ★" : "");
/* each gun has its own voice. [least time between two shots, sound] */
const VOICE = [
  [
    80,
    () => {
      hiss(0.04, 0.085, 2100, 1.2, 700);
      tone(300, 0.04, "square", 0.035, 130);
    },
  ],
  [
    58,
    () => {
      hiss(0.025, 0.08, 4600, 2, 2300);
      tone(720, 0.025, "square", 0.022, 380);
    },
  ],
  [
    105,
    () => {
      for (const w of [0, 0.042]) {
        hiss(0.045, 0.09, 1700, 1.1, 600, w);
        tone(230, 0.05, "square", 0.04, 100, w);
      }
    },
  ],
  [
    46,
    () => {
      const h = G ? G.heat : 0;
      hiss(0.035, 0.075 + h * 0.04, 900 + h * 700 + Math.random() * 350, 0.9, 420);
      tone(105 + h * 60, 0.045, "sawtooth", 0.05 + h * 0.02, 58 + h * 20);
    },
  ],
  [
    92,
    () => {
      tone(2300, 0.13, "sawtooth", 0.03, 320);
      tone(1500, 0.16, "sine", 0.075, 210);
    },
  ],
];
const CONF = ["#ffc41c", "#ff5a45", "#3d9bff", "#7ed321", "#ffffff"];
const FX = {
  reset() {
    for (const [id, o] of [...V.obj]) drop(id, o);
    V.dead = [];
    V.bits = [];
    V.fly = [];
    V.born = [];
    V.kick = [];
    V.vis = 1e3;
    V.win = 0;
    V.gunT = 0;
    V.glow = 0;
    V.cx = 0;
    bossG.visible = false;
    V.bossOut = null;
    teles.forEach((t) => (t.visible = false));
    V.slow = 0;
    V.tip = null;
    $("gunup").hidden = true;
    weather(G.lv);
    const w = gun();
    if (HOW[w] && !told[w] && !G.ad) {
      told[w] = 1;
      V.tip = { s: t(TOLD[w]), t: 4 };
    }
  },
  spawn(e) {
    make(e);
  },
  /* the newest bullet tells which soldier fired: its distance from the middle is his number */
  shot() {
    const b = G.bul[G.bul.length - 1],
      w = gun(),
      L = w == 3 ? { ...LOOK[3], c: hotC(), f: 0.8 + G.heat * 0.7 } : LOOK[w];
    if (b) {
      const i = Math.round(hyp(b.x - G.x, b.y - 0.4) ** 2 / (G.c * G.c));
      if (i < SHOWN) V.kick[i] = 1;
      const x = b.x + 0.16,
        y = b.y + 0.45;
      if (L.two) for (const s of [-0.09, 0.09]) fly(1, x + s, y + 0.1, 0.7, L.c, 0.07, L.f * 0.75, L.f, { add: 0.3 });
      else
        fly(L.ring ? 2 : 1, x, y + 0.1, 0.7, L.c, L.ring ? 0.12 : 0.07, L.ring ? 0.2 : L.f * 0.75, L.f, {
          add: 0.3,
        });
      if (L.ring) fly(0, x, y, 0.64, L.c, 0.1, 0.7, 0.4, { add: 0.5 });
      if (L.smoke && Math.random() < 0.3) puff(x, y, 0.7, 1, "#c9c2cf", 0.32, 1);
      if (w < 4 && w > 1 && Math.random() < 0.35)
        V.bits.length < 200 &&
          V.bits.push({
            x,
            y: y - 0.4,
            h: 0.7,
            vx: 2 + Math.random() * 2,
            vy: -1,
            vh: 2.5,
            r: 0.055,
            c: "#ffc41c",
            t: 0.5,
            a: 0,
            w: 20,
          });
    }
    const v = VOICE[w];
    if (once("shot", w == 3 ? 72 - 30 * G.heat : v[0])) v[1]();
  },
  /* the laser goes on through: every body it passes lights up */
  through(e, n) {
    if (n > 1) {
      fly(2, e.x, e.y, 0.6, "#5fe6ff", 0.2, 0.25, e.kind ? 2.2 : 1.1, { add: 0.4 });
      if (Math.random() < 0.4) sparks(e.x, e.y + 0.2, 0.6, 1, "#5fe6ff", 4, 0.22);
    }
  },
  hot() {
    pop(t("Hot!"), G.x, 1, 5, "gold", 34);
    ring(G.x, 0, "#ffcf1f", G.r * 2 + 3, 0.4);
    sparks(G.x, 0.6, 0.8, 10, "#ffd95c", 7, 0.4);
    if (once("hot", 900)) {
      tone(300, 0.3, "sawtooth", 0.09, 900);
      hiss(0.3, 0.14, 1800, 1.2, 6000);
    }
  },
  kill(e) {
    const k = e.kind,
      c = k ? "#a855ff" : "#ff5a35";
    fling(1, e.x, e.y, 1, k ? 2.1 : 1);
    fly(5, e.x, e.y, 0.6, c, 0.2, k ? 1 : 0.45, k ? 2.6 : 1.15, { vr: 3 });
    if (Math.random() < 0.5) puff(e.x, e.y, 0.4, k ? 6 : 1, k ? "#d9b8ff" : "#ffc3a8", k ? 0.9 : 0.45);
    if (k) {
      bits(e.x, e.y, 0.6, 12, ["#8d3df0", "#5d6a7e", "#ffc41c"], 6, 0.13);
      ring(e.x, e.y, c, 4, 0.4);
      shake(0.12);
    }
    if (once("kill", 45)) {
      tone(210 + Math.random() * 90, 0.08, "triangle", 0.18, 80);
    }
  },
  clash(e) {
    fling(1, e.x, e.y, 1, e.kind ? 2.1 : 1);
    fly(5, e.x, e.y, 0.6, "#ffc41c", 0.18, 0.5, e.kind ? 2.4 : 1.3);
    puff(e.x, e.y, 0.3, 1, "#ffffff", 0.5);
  },
  lose(k, why, x) {
    fling(0, x, 0.2, Math.min(k, 8));
    puff(x, 0.2, 0.4, Math.min(5, k), "#cfe0ff", 0.5);
    bump("down");
    shake(Math.min(0.35, 0.06 + (k / Math.max(20, G.n)) * 0.3));
    if (once("ow", 80)) tone(190, 0.13, "sawtooth", 0.13, 80);
    if (why == "saw") {
      V.saw = (V.saw || 0) + k;
      sparks(x, 0.4, 0.4, 4, "#ffc41c", 7);
      if (once("sawpop", 450)) {
        pop(figures("-" + V.saw), G.x, 1, 4, "bad");
        V.saw = 0;
      }
    } else if (why != "horde" && why != "gate" && k > 1) pop(figures("-" + k), G.x, 1, 4, "bad");
  },
  gain(k) {
    bump("up");
    V.glow = 1;
    ring(G.x, 0, "#3d9bff", G.r * 2 + 3, 0.45);
    pop(figures("+" + k), G.x, 1, 4.2, "good", 38);
  },
  gate(g, d) {
    const ok = d >= 0,
      c = ok ? "#3d9bff" : "#ff4a35",
      x = (g.s * RW) / 2;
    bump(ok ? "up" : "down");
    pop(figures((ok ? "+" : "") + d), G.x, 1.2, 4.2, ok ? "good" : "bad", 42);
    /* the glass breaks */
    for (let i = few(26); i-- > 0;)
      fly(
        6,
        x + (Math.random() - 0.5) * 3,
        0.3,
        0.3 + Math.random() * 1.9,
        i % 3 ? c : "#e4f4ff",
        0.35 + Math.random() * 0.35,
        0.2 + Math.random() * 0.35,
        0.05,
        {
          vx: (Math.random() - 0.5) * 5,
          vy: 2 + Math.random() * 7,
          vh: Math.random() * 4,
          g: 11,
          vr: (Math.random() - 0.5) * 16,
        },
      );
    fly(0, x, 0.2, 1.1, c, 0.3, 2.2, 5, { add: 0.4, al: 0.8 });
    ring(G.x, 0, c, G.r * 2 + 3.4, 0.5);
    if (ok) {
      if (!G.ad) between.feel?.("light");
      V.glow = 1;
      bits(G.x, 0.3, 1, 14, CONF, 6, 0.1, 3);
    }
    if (ok) [0, 4, 7, 12].forEach((n, i) => tone(midi(67 + n), 0.16, "triangle", 0.26, midi(67 + n), i * 0.05));
    else {
      tone(220, 0.3, "sawtooth", 0.18, 90);
      shake(0.2);
    }
    hiss(0.22, 0.16, 5200, 1.4, 2600);
    const o = V.obj.get(g.id);
    if (o) o.visible = false;
  },
  gateHit(g, up, x) {
    const o = V.obj.get(g.id);
    if (!o) return;
    o.k = 1;
    hit(x, g.y - 0.12, 1.05, 0.3);
    if (up && once("tick", 55)) tone(520 + clamp(g.v, -20, 60) * 9, 0.05, "square", 0.05);
  },
  crateHit(g) {
    const o = V.obj.get(g.id);
    if (o) o.k = 1;
    hit(g.x + (Math.random() - 0.5) * 1.5, g.y - 0.75, 0.4 + Math.random() * 1.1, 0.35);
    if (Math.random() < 0.2) bits(g.x, g.y - 0.7, 0.9, 1, o && o.gun ? ["#2f6f8f"] : ["#d3924a"], 3, 0.12);
    if (once("wood", 60)) tone(170, 0.05, "square", 0.07, 110);
  },
  crate(g) {
    FX.smash(g);
  },
  /* a new gun: the squad hops, the guns swell, a ring in the colour of the gun */
  open(g) {
    FX.smash(g);
    pop(t("Pick one!"), G.x, 1.4, 4.6, "gold", 38);
    V.tip = { s: t("Steer into the gun you want"), t: 2.4 };
    [0, 7, 12].forEach((n, i) => tone(midi(69 + n), 0.16, "square", 0.08, midi(69 + n), i * 0.07));
  },
  gun(g, picked) {
    if (picked) {
      save.kind = G.kind;
      store();
      V.tip = null;
    } else FX.smash(g);
    const w = gun(),
      star = G.w > 3,
      c = LOOK[w].c;
    V.gunT = 1;
    V.glow = 1;
    fly(0, G.x, 0, 0.8, c, 0.55, 2, 7, { add: 0.5, al: 0.8 });
    for (let i = 0; i < 3; i++)
      ring(G.x, 0, i % 2 ? "#ffffff" : c, G.r * 2 + 1.6 + i * 1.1, 0.4 + i * 0.14, 0.06, { al: 0.8 });
    bits(G.x, 0.4, 1, 26, [c, "#ffffff", "#ffc41c"], 7, 0.11, 5);
    sparks(G.x, 0.3, 1, 12, c, 8, 0.45);
    const b = $("gunup");
    b.hidden = false;
    b.style.setProperty("--c", c);
    b.innerHTML = `${gunIcon(w)}<span>${t(star ? "Better gun" : "New gun")}</span><b>${gunName()}</b>${HOW[w] ? `<small>${t(star ? "Same gun, a lot stronger" : HOW[w])}</small>` : ""}`;
    const ms = HOW[w] ? 2600 : 1700;
    told[w] = 1;
    if (HOW[w]) V.tip = null;
    b.style.animation = "none";
    void b.offsetWidth;
    b.style.animation = "";
    b.style.animationDuration = ms + "ms";
    clearTimeout(FX.gt);
    FX.gt = setTimeout(() => (b.hidden = true), ms);
    hiss(0.35, 0.2, 900, 1, 5200);
    [0, 5, 9, 12, 17].forEach((n, i) => tone(midi(62 + n), 0.2, "square", 0.09, midi(62 + n), i * 0.065));
    [0, 1, 2, 3].forEach((i) =>
      setTimeout(
        () => {
          if (V.mode == "play") VOICE[w][1]();
        },
        480 + i * Math.max(70, VOICE[w][0]),
      ),
    );
  },
  smash(g) {
    const o = V.obj.get(g.id),
      m = o && o.gun;
    bits(g.x, g.y, 0.8, 30, m ? ["#2f6f8f", "#1d4660", "#ffc41c"] : ["#d3924a", "#9a5f28", "#ffe9b8"], 7, 0.2, 3);
    puff(g.x, g.y, 0.6, 7, "#f3e2c4", 1, 3);
    fly(5, g.x, g.y, 0.9, "#ffc41c", 0.18, 1.2, 3.4);
    ring(g.x, g.y, "#ffc41c", 4.5, 0.4);
    shake(0.16);
    hiss(0.2, 0.4, 700, 0.7, 200);
    if (o) drop(g.id, o);
  },
  crash(g) {
    FX.smash(g);
    pop(t("Crate!"), g.x, 1, 2.4, "bad");
  },
  boom(x, y, r) {
    blast(x, y, 0.6, 1.5);
    bits(x, y, 0.4, 10, ["#ffc41c", "#ff8a1f", "#4a4458"], 7, 0.12);
    shake(0.14);
    hiss(0.25, 0.4, 320, 0.6, 70);
    tone(120, 0.25, "sine", 0.3, 40);
  },
  boss() {
    V.tip = { s: t(G.lv == 1 ? "Boss! Dodge the red circles" : "Boss!"), t: 3 };
    shake(0.3);
    tone(82, 0.9, "sawtooth", 0.25, 50);
    tone(62, 1.1, "sawtooth", 0.22, 41, 0.35);
  },
  bossHit(x) {
    if (Math.random() < 0.4) hit(x, G.boss.y - 1.05, 0.7 + Math.random() * 2.2, 0.45);
  },
  tele() {
    tone(660, 0.09, "square", 0.09);
    tone(660, 0.09, "square", 0.09, 660, 0.16);
  },
  slam(x) {
    shake(0.42);
    fly(1, x, 0, 0.3, "#ffd23a", 0.16, 1.6, 3.4, { add: 0.3 });
    ring(x, 0, "#ff5a35", 5.5, 0.45);
    ring(x, 0, "#fff4dc", 3.6, 0.3);
    puff(x, 0, 0.2, 12, "#f0dcb4", 1.1, 6);
    bits(x, 0, 0.1, 18, ["#e8ca93", "#b98a4c", "#8d5a2c"], 7, 0.17, 3);
    hiss(0.3, 0.5, 200, 0.6, 60);
    tone(90, 0.35, "sine", 0.5, 35);
  },
  /* the railing begins: from here on it is this side */
  rail() {
    tone(420, 0.07, "square", 0.08, 300);
    hiss(0.05, 0.16, 2600, 2, 1400);
  },
  door(g, ok) {
    const o = V.obj.get(g.id);
    if (o) o.k = 1;
    shake(ok ? 0.3 : 0.18);
    tone(ok ? 90 : 130, 0.35, "sine", 0.5, 40);
    hiss(0.25, 0.4, 260, 0.6, 80);
    if (ok) bits(0, g.y, 1.6, 40, CONF, 7, 0.14, 4);
    else pop(t("{n} wanted", { n: g.need }), 0, g.y, 4.6, "bad", 34);
  },
  bossDie(o) {
    for (let i = 0; i < 6; i++)
      setTimeout(() => {
        const x = o.x + Math.random() * 2.4 - 1.2,
          h = 0.8 + Math.random() * 2.6;
        blast(x, o.y - 0.8, h, 1.7, i % 2 ? "#ff5a35" : "#ffa81f");
        bits(o.x, o.y, h, 20, CONF, 9, 0.16, 4);
        hiss(0.3, 0.4, 300, 0.6, 80);
        shake(0.35);
      }, i * 140);
    V.slow = 0.8;
    V.bossOut = { x: o.x, y: o.y, t: 0 };
  },
  over() {
    if (G.ad) {
      setTimeout(yourTurn, 900);
      return;
    }
    if (!G.br) between.feel?.(G.over == "win" ? "win" : "loss");
    if (G.over == "win") {
      between.won?.();
      if (!G.br) keepWin();
      [0, 4, 7, 12, 7, 12, 16].forEach((n, i) =>
        tone(midi(64 + n), 0.22, "triangle", 0.26, midi(64 + n), 0.5 + i * 0.11),
      );
      setTimeout(G.br ? crossed : winModal, 1900);
    } else {
      [0, -2, -5, -9].forEach((n, i) => tone(midi(60 + n), 0.3, "triangle", 0.26, midi(59 + n), i * 0.18));
      setTimeout(G.br ? crossed : loseModal, 1100);
    }
  },
};
/* what a shot does where it lands, by gun */
const hit = (x, y, h, s) => {
  const w = gun(),
    L = LOOK[w];
  if (w == 4) {
    fly(7, x, y, h, L.c, 0.14, s * 1.6, s * 3, { add: 0.4 });
    fly(2, x, y, h, L.c, 0.18, s * 0.5, s * 2.6, { add: 0.3 });
  } else {
    fly(1, x, y, h, L.c, 0.09, s, s * (w == 3 ? 2.7 : 1.9), { add: 0.3 });
    if (Math.random() < 0.5) sparks(x, y, h, w == 3 ? 2 : 1, L.spark, w == 3 ? 7 : 5, 0.2 + w * 0.03);
  }
};

export { CONF, FX, gun, gunName, hit, proj, puff, ring, sparks };
