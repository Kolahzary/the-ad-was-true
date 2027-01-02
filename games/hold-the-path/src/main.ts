// The game on screen: controls, sound, messages, the fake ad and the menus.
import { DRY, DT, INFO, MAPS, Sim, type Event, type Site, type Unit } from "./sim";
import * as W from "./world";
import { hiss, mute, muted, once, snd, tone, tune, wake } from "./sound";
import { $, clamp, figures, fonts, keep, leaving, percent, saved, t, settle } from "../../../shared/kit";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
let g: Sim,
  mode: "load" | "ad" | "menu" | "play" | "pause" | "end" = "load",
  acc = 0,
  prev = 0,
  adT = 0,
  intro = 0,
  slow = 0,
  endT = 0,
  news = { s: "", t: 0, bad: false },
  heldCoins = 0,
  learnt = 0,
  /** Somebody has found out how to run. */
  ran = false;
const save: { stars: Record<string, number>; tries: Record<string, number>; map: number } = saved("holdpath", {
  stars: {},
  tries: {},
  map: 0,
});
const store = () => keep("holdpath", JSON.stringify(save));
const open = (m: number) => m === 0 || (save.stars[MAPS[m - 1].id] ?? 0) > 0,
  total = () => MAPS.reduce((a, m) => a + (save.stars[m.id] ?? 0), 0);

/* ---------- messages ---------- */
const say = (s: string, time = 2.6, bad = false) => {
  news = { s, t: time, bad };
};
let pops = 0;
const pop = (s: string, x: number, y: number, h = 1.4, size = 22) => {
  if (pops > 9 || mode === "ad") return;
  pops++;
  const e = document.createElement("div");
  e.className = "pop edge";
  e.textContent = s;
  const [a, b] = W.screen(x, y, h);
  e.style.cssText = `left:${clamp(a, 40, innerWidth - 40)}px;top:${b}px;font-size:${size}px`;
  document.body.append(e);
  setTimeout(() => {
    e.remove();
    pops--;
  }, 900);
};
const FX: Record<string, (...a: any[]) => void> = {
  coin(v) {
    heldCoins += v;
    if (once("coin", 45))
      tone(1180 + Math.min(500, heldCoins * 14), 0.07, "square", 0.05, 1500 + Math.min(600, heldCoins * 14));
    const c = $("coins");
    if (once("cb", 160)) {
      c.classList.remove("up");
      void c.offsetWidth;
      c.classList.add("up");
    }
  },
  pay(x, y) {
    if (once("toss", 55)) W.toss(g.hero.x, g.hero.y, x, y);
    if (once("pay", 60))
      tone(620 + (g.paying?.full ? (1 - g.paying.left / g.paying.full) * 700 : 0), 0.05, "square", 0.045);
  },
  build(s: Site) {
    W.building(g, s);
    W.spray(s.bx, s.by, 0.5, 26, ["#fff", "#ffc928", "#2b7bff"], 6, 0.14);
    W.shake(0.12);
    tune([62, 67, 71, 74], 0.07);
    hiss(0.18, 0.3, 500, 0.7, 180);
    if (s.type === "cart") W.spray(s.x, s.y, 0.4, 14, ["#fff", "#c4392d"], 4, 0.12);
    if (s.type === "bridge") say(t("The bridge is done. Here they come!"), 3.4, true);
    pop(s.level > 1 ? `${t(INFO[s.type].name)} ${figures(s.level)}` : t(INFO[s.type].name), s.x, s.y, 2.4, 24);
    learnt++;
  },
  iron(x, y) {
    W.spray(x + (Math.random() - 0.5) * 1.6, y - 1.9, 1, 2, ["#fff", "#ffe08a"], 2.5, 0.06);
    if (once("iron", 170)) tone(1500 + Math.random() * 300, 0.09, "triangle", 0.07, 900);
    if (!g.cart && once("ironSay", 30000)) say(t("Swords do nothing here. The gate needs powder"), 3.4, true);
  },
  cartBang(x, y, gate) {
    W.spray(x, y, 1, 60, ["#ffc928", "#ff8a1f", "#fff", "#555"], 10, 0.2);
    W.shake(0.55);
    hiss(0.6, 0.55, 220, 0.6, 50);
    if (!gate) say(t("The cart blew up too early!"), 3, true);
  },
  broke() {
    say(t("All the gold is used up"), 3.4, true);
  },
  seen() {
    say(t("They see that you have no gold left!"), 3.4, true);
  },
  swing() {
    if (once("sw", 120)) hiss(0.07, 0.13, 2600, 1.2, 1100);
  },
  clash(x, y) {
    if (Math.random() < 0.25) W.spray(x, y, 0.6, 1, ["#fff", "#ffe08a"], 2, 0.06);
    if (once("cl", 90)) tone(900 + Math.random() * 500, 0.04, "triangle", 0.05, 500);
  },
  kill(u: Unit) {
    W.fall(u);
    W.spray(
      u.x,
      u.y,
      0.5,
      u.kind === "brute" ? 14 : u.kind === "boss" ? 50 : 4,
      ["#6fb03c", "#c4392d", "#ffc928"],
      u.kind === "boss" ? 9 : 3.5,
    );
    if (once("kill", 55)) tone(230 + Math.random() * 90, 0.09, "triangle", 0.15, 80);
    if (u.kind === "brute") W.shake(0.12);
    if (u.kind === "boss") {
      slow = 1.4;
      W.shake(0.6);
      hiss(0.6, 0.5, 260, 0.6, 60);
    }
  },
  fall(u: Unit) {
    W.fall(u);
    if (once("fall", 110)) tone(190, 0.1, "sawtooth", 0.05, 90);
  },
  shot(k: string, x: number, y: number, tx: number, ty: number) {
    if (k === "ball") {
      W.aim({ x, y }, tx, ty, g);
      W.spray(x, y, 1.6, 5, ["#fff", "#ccc"], 1.5, 0.16);
      if (once("boom", 90)) hiss(0.16, 0.3, 240, 0.7, 70);
    } else if (once("arrow", 80)) hiss(0.04, 0.06, 3200, 1.4, 1500);
  },
  bang(x, y, r) {
    W.spray(x, y, 0.4, 16, ["#ffc928", "#ff8a1f", "#fff"], 5.5, 0.14);
    W.shake(0.08);
    if (once("bang", 90)) hiss(0.24, 0.34, 330, 0.6, 70);
  },
  fortHit() {
    if (once("fh", 130)) tone(150, 0.06, "square", 0.05, 90);
  },
  wallHit() {
    if (once("wh", 140)) tone(170, 0.05, "square", 0.05, 110);
  },
  wallDown(s: Site) {
    W.building(g, s);
    W.spray(s.bx, s.by, 0.6, 20, ["#8a5a2c", "#b9c5d6"], 5, 0.15);
    say(t("The wall is broken"), 2, true);
    hiss(0.3, 0.4, 500, 0.6, 120);
  },
  baseHit() {
    if (once("bh", 260)) {
      tone(110, 0.14, "sawtooth", 0.13, 60);
      W.shake(0.12);
    }
    if (once("bs", 9000)) say(t("They are at your castle!"), 2.4, true);
  },
  fortDown(f: any) {
    W.spray(f.x, f.y, 1.5, 70, ["#ffc928", "#8d5e34", "#d8332a", "#fff"], 9, 0.2);
    W.shake(0.5);
    hiss(0.5, 0.5, 260, 0.6, 60);
    tune([60, 64, 67, 72, 76], 0.09);
    if (g.front < g.forts.length - 1 || !g.forts[g.front].down) say(t("Fort destroyed! New pads ahead"), 3.4);
  },
  boss() {
    say(t("The orc king is coming!"), 3.4, true);
    tone(82, 0.9, "sawtooth", 0.22, 50);
    tone(62, 1.1, "sawtooth", 0.2, 41, 0.35);
    W.shake(0.4);
  },
  raid(x, y, side) {
    say(t(side > 0 ? "Raid! A boat on the right" : "Raid! A boat on the left"), 3.4, true);
    [0, 0.22, 0.44].forEach((w) => tone(311, 0.17, "sawtooth", 0.13, 300, w));
  },
  land(x, y) {
    W.spray(x, y, 0.2, 18, ["#fff", "#bfe3f5"], 4, 0.14);
    hiss(0.3, 0.25, 700, 0.6, 300);
  },
  bigWave(f) {
    say(t(g.ways.length > 1 ? FROM[side(f)].wave : "Big wave!"), 2, true);
    tone(98, 0.5, "sawtooth", 0.13, 92);
  },
  heroDown(x, y) {
    W.spray(x, y, 0.6, 24, ["#fff", "#e0332a", "#ffc928"], 5);
    say(t("You are down! Back in a moment"), 3, true);
    tune([64, 60, 55, 50], 0.12, "sawtooth", 0.12);
    W.shake(0.35);
  },
  heroUp() {
    tune([60, 67, 72], 0.06);
  },
  steal(x, y) {
    pop(t("Thief!"), x, y, 1.6);
    if (once("steal", 300)) tone(760, 0.12, "square", 0.06, 380);
  },
  gotAway(x, y, v) {
    if (v >= 1) say(t("A thief got away with {n} coins", { n: Math.round(v) }), 2.4, true);
  },
  over(r) {
    endT = 0;
    if (mode === "ad") return;
    if (r === "win") tune([60, 64, 67, 72, 67, 72, 76, 79], 0.12);
    else tune([60, 58, 55, 51, 48], 0.17, "sawtooth", 0.12);
  },
};
/** Whole sentences, because other languages put the side somewhere else. */
const FROM = {
  above: { wave: "Big wave from above!", most: "Most of them came from above." },
  below: { wave: "Big wave from below!", most: "Most of them came from below." },
  right: { wave: "Big wave on the right!", most: "Most of them came on the right." },
  left: { wave: "Big wave on the left!", most: "Most of them came on the left." },
};
/** Where a fort is, seen from the castle. */
const side = (f: { x: number; y: number; way: number }): keyof typeof FROM => {
  const o = g.forts.find((q) => q.way !== f.way)!;
  return (f.y - g.base.y) * (o.y - g.base.y) < 0 ? (f.y > g.base.y ? "above" : "below") : f.x > o.x ? "right" : "left";
};
const events = () => {
  for (const [k, ...a] of g.events) FX[k as Event[0]]?.(...a);
  g.events.length = 0;
};

/* ---------- the controls: put a thumb anywhere and pull ---------- */
let drag: { id: number; x: number; y: number } | null = null;
const keys: Record<string, number> = {},
  stick = $("stick"),
  knob = stick.firstElementChild as HTMLElement,
  R = 46;
const letGo = () => {
  drag = null;
  stick.hidden = true;
  if (g) g.move = { x: 0, y: 0 };
};
addEventListener("pointerdown", (e) => {
  wake();
  if (mode !== "play" || drag || (e.target as HTMLElement).closest("button")) return;
  intro = 0;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  stick.hidden = false;
  stick.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
  knob.style.transform = "";
});
addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  const d = Math.hypot(dx, dy);
  if (d > R * 1.5) {
    drag.x += (dx * (d - R * 1.5)) / d;
    drag.y += (dy * (d - R * 1.5)) / d;
    stick.style.transform = `translate(${drag.x}px,${drag.y}px)`;
    dx = e.clientX - drag.x;
    dy = e.clientY - drag.y;
  }
  const k = Math.max(1, d / R);
  g.move = d < 7 ? { x: 0, y: 0 } : { x: dx / k / R, y: -dy / k / R };
  if (d > 20) ran = true;
  knob.style.transform = `translate(${dx / k}px,${dy / k}px)`;
});
for (const n of ["pointerup", "pointercancel"])
  addEventListener(n, (e) => {
    if (drag && drag.id === (e as PointerEvent).pointerId) letGo();
  });
addEventListener("pointerup", () => wake());
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.repeat) return;
  if (k === "escape" || k === "p") {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    return;
  }
  if (k === "m") {
    setSound(!muted());
    return;
  }
  if (k.startsWith("arrow")) e.preventDefault();
  keys[k] = 1;
  intro = 0;
});
addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = 0;
  steer();
});
addEventListener("blur", () => {
  for (const k in keys) keys[k] = 0;
  letGo();
});
const steer = () => {
  if (drag || mode !== "play") return;
  const x = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0),
    y = (keys.arrowup || keys.w ? 1 : 0) - (keys.arrowdown || keys.s ? 1 : 0);
  g.move = { x, y };
  if (x || y) ran = true;
};
addEventListener("contextmenu", (e) => e.preventDefault());

/* ---------- what the bars and hints say ---------- */
const text = (id: string, s: string) => {
    const e = $(id) as any;
    if (e.t !== s) {
      e.t = s;
      e.textContent = s;
    }
  },
  width = (id: string, f: number) => {
    ($(id).firstElementChild as HTMLElement).style.width = `calc((100% - 4px)*${clamp(f, 0, 1).toFixed(3)})`;
  };
const hint = () => {
  const h = g.hero,
    near = g.sites.find((s) => s.open && Math.hypot(s.x - h.x, s.y - h.y) < 2.3);
  if (g.heroDown) return t("Back in {n}", { n: Math.ceil(g.heroDown) });
  if (near) {
    const n = near.left - g.purse;
    return `<b>${t(INFO[near.type].name)}${near.level ? ` ${figures(near.level + 1)}` : ""}</b> · ${t(INFO[near.type].does[near.level])}${n > 0 ? `<br>${t(n === 1 ? "1 more coin to go" : "{n} more coins to go", { n })}` : ""}`;
  }
  if (g.cart) {
    if (!g.cart.push) return t("Walk beside the powder cart to push it");
    if (g.cart.stop) return t("Orcs are in the way of the cart");
  }
  if (g.map === 0 && !save.stars.snow) {
    /* tapping a pad does nothing: it stays until somebody has pulled */
    if (!ran && !learnt) return t("Drag anywhere to run");
    if (!learnt) return t("Stand on a blue pad to pay for it");
    if (learnt === 1 && g.purse < 40) return t("Pick up the coins that orcs drop");
    if (learnt < 4)
      return g.purse >= Math.min(...g.sites.filter((s) => s.open).map((s) => s.left))
        ? t("You can pay for a pad with orange corners")
        : "";
    if (!g.front && !g.sites.some((s) => s.type === "cannon" && s.level))
      return t("Swords barely scratch a fort. Build a cannon close to it");
  } else if (g.t < 7) return t(MAPS[g.map].hint);
  return "";
};
const hud = (dt: number) => {
  const on = mode === "play" || mode === "pause";
  $("hud").hidden = !on;
  if (!on) return;
  text("purse", figures(g.purse));
  width("castle", g.base.hp / g.base.max);
  $("castle").classList.toggle("low", g.base.hp < g.base.max * 0.4);
  /* with two ways: the fort on the way the hero is on */
  const way =
      g.ways.length > 1 &&
      Math.hypot(g.head(1).x - g.hero.x, g.head(1).y - g.hero.y) <
        Math.hypot(g.head(0).x - g.hero.x, g.head(0).y - g.hero.y)
        ? 1
        : 0,
    f = g.ways.length < 2 ? g.forts[g.front] : g.head(way).down ? g.head(1 - way) : g.head(way),
    b = g.units.find((u) => u.kind === "boss");
  text("fortN", t(b ? "Orc king" : g.def.iron ? "Iron gate" : f?.roll ? "Rolling fort" : "Orc fort"));
  text("fortC", b ? "" : t("{n} of {all}", { n: Math.min(g.front + 1, g.forts.length), all: g.forts.length }));
  width("fort", b ? b.hp / b.max : f && !f.down ? f.hp / f.max : 0);
  news.t -= dt;
  text("news", news.t > 0 ? news.s : "");
  $("news").className = news.bad ? "edge bad" : "edge";
  /* without gold there is hardly anything left to do: nobody has to wait for the end */
  $("anew").hidden = g.dry < DRY || !!g.over;
  const tip = intro > 0 ? "" : hint(),
    e = $("tip") as any;
  if (e.t !== tip) {
    e.t = tip;
    e.innerHTML = tip;
  }
  /* the arrow points at a landing boat, or at the castle when it is under attack and out of sight */
  const A = $("arrow"),
    P =
      intro > 0
        ? null
        : g.raid.warn > 0
          ? g.raid
          : g.base.hit > -1.5
            ? g.base
            : f?.roll && !f.down && f.s < g.base.s + 24 /* a fort on wheels gets close */
              ? f
              : /* a cart left behind */ g.cart && !g.cart.push
                ? g.cart
                : null;
  let show = false;
  if (P) {
    const [x, y] = W.screen(P.x, P.y, 0.5);
    /* only the cart may stand behind the bars at the top: it is no danger */
    if (x < 20 || x > innerWidth - 20 || y < (P === g.cart ? 20 : 120) || y > innerHeight - 40) {
      show = true;
      const cx = clamp(x, 40, innerWidth - 40),
        cy = clamp(y, 150, innerHeight - 100);
      A.style.transform = `translate(${cx}px,${cy}px)`;
      $("arrowT").setAttribute("transform", `rotate(${(Math.atan2(y - cy, x - cx) * 180) / Math.PI} 26 26)`);
    }
  }
  if (A.hasAttribute("hidden") === show) A.toggleAttribute("hidden", !show);
};

/* ---------- cards ---------- */
const star = (on: boolean) =>
  `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="m24 4 6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z" fill="${on ? "#ffc928" : "#d3dff0"}" stroke="#14233f" stroke-width="3" stroke-linejoin="round"/></svg>`;
const card = (h: string, on: Record<string, () => void>) => {
    letGo();
    $("card").innerHTML = h;
    $("modal").hidden = false;
    $("modal").scrollTop = 0;
    for (const [id, f] of Object.entries(on)) {
      const b = document.getElementById(id);
      if (b)
        b.onclick = () => {
          wake();
          f();
        };
    }
  },
  close = () => {
    $("modal").hidden = true;
  };
const setSound = (m: boolean) => {
    mute(m);
    const b = document.getElementById("sound");
    if (b) b.textContent = t(m ? "Sound is off" : "Sound is on");
  },
  soundB = () => `<button class="go alt" id="sound">${t(muted() ? "Sound is off" : "Sound is on")}</button>`;
const picture = (i: number) => {
  const m = MAPS[i],
    theme = m.theme,
    top = Math.max(...[...m.line, ...(m.line2 ?? [])].map((q) => q[1])),
    p = [m.line, m.line2 ?? []]
      .map((L) => L.map(([x, y], k) => `${k ? "L" : "M"}${26 + x * 2.6} ${44 - (y / top) * 40}`).join(""))
      .join(""),
    way = (c: string, w: number) =>
      `<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`,
    river = m.river ? `<path d="M0 ${44 - m.river * 40}h52" stroke="${theme.sea}" stroke-width="6"/>` : "";
  return `<i style="background:${theme.ground}"><svg viewBox="0 0 52 44" aria-hidden="true">${way(theme.path2, 9)}${way(theme.path, 6)}${river}</svg></i>`;
};
/** The island somebody was on last. The save never says more than the tenth: versions with ten islands look it up in their own list. */
let at = save.map;
const stay = (m: number) => {
  at = m;
  save.map = Math.min(m, 9);
};
const menu = () => {
  mode = "menu";
  $("ad").hidden = true;
  snd.playing = false;
  const n = total(),
    next = MAPS.findIndex((m, i) => open(i) && !(save.stars[m.id] > 0)),
    go = next < 0 ? at : next;
  g = new Sim(go);
  W.load(g);
  card(
    `<h1>${t("Hold the path")}</h1><p id="total">${n ? `${t("{n} of {all} stars", { n, all: MAPS.length * 3 })}` : t("You know this ad. This time you can pick up the coins.")}</p><button class="go" id="go">${n ? t("Play {name}", { name: t(MAPS[go].name) }) : t("Play it for real")}</button><div class="maps">${MAPS.map((m, i) => `<button data-m="${i}" ${open(i) ? "" : "disabled"}>${picture(i)}<b>${t(m.name)}</b><em aria-label="${t("{n} of 3 stars", { n: save.stars[m.id] ?? 0 })}">${[0, 1, 2].map((k) => star(k < (save.stars[m.id] ?? 0))).join("")}</em></button>`).join("")}</div><div class="two">${soundB()}<button class="go alt" data-all>${t("All games")}</button></div><button id="watch">${t("Watch the fake ad again")}</button>`,
    { go: () => play(go), sound: () => setSound(!muted()), watch: ad },
  );
  tellMore(save, (n) => t("{n} new islands are waiting!", { n }));
  tellUpdated(save, document.querySelector(".maps")!, (_, i) => MAPS[i].id);
  document.querySelectorAll<HTMLElement>("[data-m]").forEach(
    (b) =>
      (b.onclick = () => {
        wake();
        play(+b.dataset.m!);
      }),
  );
};
const play = (m: number) => {
  close();
  $("ad").hidden = true;
  stay(m);
  store();
  between.played(t(MAPS[m].name), MAPS[m].id);
  g = new Sim(m, save.tries[MAPS[m].id] ?? 0, (Date.now() % 100000) | 1);
  W.load(g);
  mode = "play";
  snd.playing = true;
  learnt = 0;
  acc = 0;
  slow = 0;
  const f = g.forts[0];
  intro = W.still ? 0 : g.ways.length > 1 ? 3.8 : 2.6;
  if (intro) {
    W.view.x = 0;
    W.view.y = f.y - 1;
  }
  news = { s: t(MAPS[m].name), t: 2.4, bad: false };
};
const pause = () => {
  if (mode !== "play" || g.over) return;
  mode = "pause";
  snd.playing = false;
  card(
    `<h2>${t("Paused")}</h2><p>${t("{name}, fort {n} of {all}", { name: t(MAPS[g.map].name), n: Math.min(g.front + 1, g.forts.length), all: g.forts.length })}</p><button class="go" id="on">${t("Keep going")}</button><div class="two"><button class="go alt" id="re">${t("Start over")}</button><button class="go alt" id="maps">${t("All maps")}</button></div><div class="two">${soundB()}<button class="go alt" data-all>${t("All games")}</button></div>`,
    { on: resume, re: () => play(g.map), maps: menu, sound: () => setSound(!muted()) },
  );
};
const resume = () => {
  close();
  mode = "play";
  snd.playing = true;
  prev = performance.now();
};
const clock = (s: number) => figures(`${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`);
/** Why it was lost, and what helps, in one or two sentences. */
const advice = () => {
  if (!g.sites.some((s) => s.type === "barracks" && s.level))
    return t(
      "There was no barracks. Build one first, near home: it sends soldiers again and again, and they hold the orcs back.",
    );
  if (g.why === "fort")
    return t(
      "The fort rolled right into it. Soldiers in front of it hold it back, a wall stops it for a while, and only cannons break it.",
    );
  if (g.def.iron && !g.bossOut) {
    if (g.lost) return t("The powder cart blew up on the way. Let your soldiers go ahead, and push it behind them.");
    if (g.carts <= g.front)
      return t(
        g.def.poor
          ? "An iron gate needs the powder cart, and here gold runs out. Build a barracks, then save for the cart."
          : "An iron gate needs the powder cart. Pay for it, and push it behind your soldiers.",
      );
  }
  if (g.def.poor && g.broke)
    return t("The gold was used up. Barracks and cannons first, they bring down the fort. The rest can wait.");
  const near = (w: number) => g.units.filter((u) => !u.mine && u.way === w && u.s < g.base.s + 7).length;
  if (g.river && g.t - g.river.since < 60)
    return t(
      "Too many had gathered behind the river. Gold mines first, then soldiers, and towers where the bridge ends. Or finish the bridge before so many are there.",
    );
  if (g.ways.length > 1 && near(0) !== near(1))
    return `${t(FROM[side(g.head(near(0) > near(1) ? 0 : 1))].most)} ${t("Towers hold one side while you are on the other.")}`;
  if (!g.def.iron && !g.sites.some((s) => s.type === "cannon" && s.level) && !g.front)
    return t("Swords barely scratch a fort. A cannon close to it breaks it.");
  return t(
    g.raid.n > 1
      ? "Towers near home stop the boats while your soldiers are away."
      : "More soldiers early on help the most.",
  );
};
const finish = () => {
  mode = "end";
  snd.playing = false;
  const id = MAPS[g.map].id;
  if (g.over === "win") {
    const a = g.base.hp >= g.base.max * 0.7,
      b = g.t <= g.def.par,
      s = 1 + +a + +b,
      last = g.map === MAPS.length - 1,
      best = save.stars[id] ?? 0;
    save.stars[id] = Math.max(best, s);
    markWon(save, id);
    save.tries[id] = 0;
    if (!last) stay(g.map + 1);
    store();
    const tick = (on: boolean, what: string) => `<span>${star(on)}${what}</span>`;
    card(
      `<h2>${t(last ? "You beat the ad!" : "The path is yours")}</h2><div class="stars">${[0, 1, 2].map((k) => star(k < s)).join("")}</div><div class="why">${tick(true, t("Orc king beaten"))}${tick(a, t("Castle at {part} (needs {need})", { part: percent(Math.ceil((g.base.hp / g.base.max) * 100)), need: percent(70) }))}${tick(b, t("Time {time} (needs {need})", { time: clock(g.t), need: clock(g.def.par) }))}</div>${last ? "" : `<button class="go" id="next">${t("Next: {name}", { name: t(MAPS[g.map + 1].name) })}</button>`}<div class="two"><button class="go alt" id="re">${t("Play again")}</button><button class="go alt" id="maps">${t("All maps")}</button></div>`,
      { next: () => play(g.map + 1), re: () => play(g.map), maps: menu },
    );
  } else {
    between.lost();
    save.tries[id] = Math.min(6, (save.tries[id] ?? 0) + 1);
    store();
    card(
      `<h2>${t("Just like in the ad")}</h2><p>${t("The orcs took your castle after {time}.", { time: clock(g.t) })} ${advice()}<br>${t("You start with {n} extra coins next time.", { n: save.tries[id] * 35 })}</p><button class="go" id="re">${t("Try again")}</button><button class="go alt" id="maps">${t("All maps")}</button>`,
      { re: () => play(g.map), maps: menu },
    );
  }
  settle($("modal"));
};

/** Leaving before the card is up must not lose the win. */
const keepWin = () => {
  if (mode === "play" && g.over === "win") finish();
};
leaving(keepWin);

/* ---------- the opening: the fake ad, played as badly as they always are ---------- */
const ad = () => {
  close();
  g = new Sim(0, 0, 3, true);
  W.load(g);
  mode = "ad";
  adT = 0;
  endT = 0;
  acc = 0;
  intro = 0;
  slow = 0;
  W.view.y = g.hero.y + 3;
  $("ad").hidden = false;
  snd.playing = true;
};
const adStep = () => {
  adT += DT;
  const at = adT,
    s = g.sites[1],
    h = g.hero,
    go = (x: number, y: number) => {
      const dx = x - h.x,
        dy = y - h.y,
        d = Math.hypot(dx, dy);
      g.move = d < 0.25 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d };
    };
  if (at < 0.7) g.move = { x: 0, y: 0 };
  else if (at < 7) go(s.x, s.y);
  else if (at < 8.2) go(s.x + Math.sin(at * 9) * 1.4, s.y + 0.7);
  else if (at < 11) go(s.x, s.y);
  else go(g.base.x + 3.5, g.base.y + 1.5 + Math.sin(at * 5));
  text(
    "cap",
    t(
      g.over
        ? "99% fail here"
        : at < 2.6
          ? "Only 1% can hold the path"
          : at < 5.2
            ? "Just 150 more coins…"
            : at < 8.2
              ? "Pick up the coins!"
              : at < 11
                ? "No, the COINS!"
                : "Nooooo",
    ),
  );
};
$("skip").onclick = () => {
  wake();
  menu();
};
$("pause").onclick = pause;
$("anew").onclick = () => {
  if (mode === "play" && !g.over) play(g.map);
};

/* ---------- the loop ---------- */
let late = 0,
  frames = 0;
const frame = (now: number) => {
  requestAnimationFrame(frame);
  const raw = (now - prev) / 1000 || 0,
    dt = Math.max(0, Math.min(0.05, raw));
  prev = now;
  /* a phone that cannot keep up gets fewer pixels */
  if (mode === "play" && raw < 0.2) {
    frames++;
    if (raw > 0.024) late++;
    if (frames >= 150) {
      if (late > 60 && W.view.ratio > 0.55) W.quality(W.view.ratio * 0.8);
      frames = late = 0;
    }
  }
  let look: any;
  if (mode === "play" || mode === "ad") {
    if (intro > 0) {
      intro -= dt;
      if (intro > 2.5) look = { x: 0, y: g.forts[0].y - 1 };
      else if (intro > 1.3) look = { x: 0, y: g.forts[g.ways.length > 1 ? 1 : 0].y - 1 };
    } else {
      steer();
      slow -= dt;
      acc += dt * (slow > 0 ? 0.3 : mode === "ad" ? 1.15 : 1);
      while (acc >= DT) {
        if (mode === "ad") adStep();
        g.step();
        acc -= DT;
        if (!g.paying && g.hero.moving) heldCoins = Math.max(0, heldCoins - DT * 30);
        events();
      }
    }
    snd.tense = g.bossOut || g.raid.warn > 0 || g.base.hit > -2 ? 1 : 0;
    if (g.over) {
      endT += dt;
      if (endT > (g.over === "win" ? 2.6 : 1.6)) {
        if (mode === "ad") menu();
        else finish();
      }
      if (g.over === "lose") look = { x: g.base.x, y: g.base.y + 3 };
    }
    if (mode === "ad" && !g.over) look = { x: g.sites[1].x * 0.4, y: Math.min(g.sites[1].y + 1.5, 12) };
  } else if (mode === "menu") look = { x: 0, y: 11 + Math.sin(W.view.t * 0.12) * 6 };
  if (mode !== "pause" && mode !== "load") W.draw(g, dt, clamp(acc / DT, 0, 1), look);
  hud(dt);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
(window as any).goBack = () => {
  if (mode === "play" && !g.over) {
    pause();
    return true;
  }
  if (mode === "play") {
    keepWin();
    return false;
  }
  if (mode === "pause" || mode === "end") {
    menu();
    return true;
  }
  return false;
};
(window as any).hold = {
  get g() {
    return g;
  },
  get mode() {
    return mode;
  },
  get save() {
    return save;
  },
  W,
  play,
  menu,
  ad,
  pause,
  finish,
  DT,
  INFO,
  hud,
  skipIntro: () => (intro = 0),
  events,
};
const start = async () => {
  const sorry = (s: string) => {
    card(`<h2>${t("Sorry")}</h2><p>${s}</p>`, {});
  };
  if (!(window as any).THREE) return sorry(t("The 3D library could not be loaded. Check your connection and reload."));
  await fonts('40px "Lilita One"', "800 16px Nunito");
  try {
    W.init($("gl") as HTMLCanvasElement);
  } catch (e) {
    console.error(e);
    return sorry(t("This game needs WebGL, which this browser has turned off."));
  }
  if (total() || Object.keys(save.tries).length) menu();
  else ad();
  requestAnimationFrame(frame);
};
start();
