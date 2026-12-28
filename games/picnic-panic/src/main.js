// The game on screen: the bar at the top, cards, controls and the loop.
import { $ } from "../../../shared/kit";
import { hyp } from "../../../shared/maths.ts";
import { kept } from "../../../shared/saved.ts";
import { Clock, showSpeed } from "../../../shared/speed.ts";
import { OX, OY, S, draw, dropAt, el, fit, hand, nearPlate, onTower, slice, sodaCan, tower } from "./draw.js";
import { FX, age, countCoins, cv, say, ui, word } from "./effects.js";
import {
  BUGS,
  G,
  KEYS,
  LAST,
  PLATES,
  TOWERS,
  TUNE,
  WAVES,
  build,
  fx,
  goOn,
  moveTo,
  newGame,
  offer,
  open,
  sell,
  setFx,
  soda,
  squash,
  startWave,
  step,
  take,
  upCost,
  upgrade,
  worth,
} from "./rules.js";
import { tone, wake } from "./sound.js";

/* ---------- HUD ---------- */
const COIN =
  '<svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="10" fill="#d98a0b"/><circle cx="11" cy="10" r="8.500" fill="#ffc935"/></svg>';
$("cards").innerHTML = KEYS.map(
  (k) =>
    `<button class="card" data-k="${k}" aria-label="${TOWERS[k].name}, ${TOWERS[k].cost} coins"><canvas width="140" height="140"></canvas><span>${TOWERS[k].name}</span><b></b></button>`,
).join("");
const cards = [...document.querySelectorAll(".card")];
const icon = (el2, kind) => {
  const g = el2.getContext("2d"),
    w = el2.width;
  g.clearRect(0, 0, w, el2.height);
  g.save();
  g.scale(w / 70, w / 70);
  if (TOWERS[kind]) {
    g.translate(35, 62);
    tower(g, kind, 1);
  } else if (kind == "soda") {
    g.translate(35, 66);
    sodaCan(g);
  } else if (kind == "cake") slice(g, 35, 40, 2);
  else if (kind == "coin") {
    el(g, 35, 37, 24, 24, "#9c5a06");
    el(g, 35, 35, 24, 24, "#ffc935");
    el(g, 35, 35, 15, 15, "#f0a81c");
  } else if (kind == "thumb") {
    g.scale(1.05, 1.05);
    hand(g, 22, 14, 0);
  }
  g.restore();
};
cards.forEach((e, i) => icon(e.querySelector("canvas"), KEYS[i]));
icon(document.querySelector("#soda canvas"), "soda");
const set = (e, k, v) => {
  if (e["_" + k] !== v) {
    e["_" + k] = v;
    k == "text"
      ? (e.textContent = v)
      : k == "html"
        ? (e.innerHTML = v)
        : k == "hidden"
          ? (e.hidden = v)
          : (e.style[k] = v);
  }
};
const cls = (e, n, v) => {
  if (e["_c" + n] !== v) {
    e["_c" + n] = v;
    e.classList.toggle(n, v);
  }
};
const hud = () => {
  set($("coinN"), "text", countCoins() + "");
  set($("cakeN"), "text", G.slices + "");
  const B = G.bugs.find((b) => b.k.boss);
  set(
    $("waveN"),
    "text",
    B ? { stag: "Big Stag", raccoon: "Rocco" }[B.type] : G.endless ? "Wave " + G.wave : `Wave ${G.wave}/${LAST}`,
  );
  set(
    $("waveB"),
    "width",
    (B ? (B.hp / B.max) * 100 : G.active ? 100 - ((G.q.length + G.bugs.length) / G.total) * 100 : 0).toFixed(0) + "%",
  );
  set($("waveB"), "background", B ? "#ff5a4a" : "#ffc935");
  cards.forEach((e, i) => {
    const k = KEYS[i],
      o = open(k);
    cls(e, "lock", !o);
    cls(e, "poor", o && G.coins < TOWERS[k].cost);
    cls(e, "on", ui.pick == k);
    set(e.lastChild, "html", o ? COIN + TOWERS[k].cost : "Wave " + TOWERS[k].from);
  });
  const s = $("soda");
  cls(s, "full", G.soda >= 100);
  set(s.firstElementChild, "height", G.soda + "%");
  set($("sodaN"), "text", G.soda >= 100 ? "Blast!" : Math.floor(G.soda) + "%");
  const nx = !G.active && G.started && !G.over && !G.hold && G.wave > 1;
  set($("next"), "hidden", !nx);
  if (nx) set($("next"), "text", `Next wave +${Math.max(0, Math.ceil(G.cd)) * 2}`);
  const d = ui.drag;
  cls($("tray"), "sell", !!(d && d.moved && d.from != null));
  if (d && d.from != null && G.tw[d.from]) set($("sell"), "text", `Drop here to sell for ${worth(G.tw[d.from])}`);
  let tip = "";
  if (!G.started) tip = ui.pick ? "Now tap a plate" : "Drag the ketchup onto a plate";
  else if (ui.pick) tip = "Now tap a plate";
  else if (ui.tip) tip = ui.tip.s;
  else if (G.wave == 1 && G.active && !ui.firstSquash && G.wt > 4) tip = "Tap the ants to squash them";
  else if (G.wave > 1 && !G.upgraded && G.tw.some((t) => t && G.coins >= upCost(t)))
    tip = "Tap a bottle to level it up";
  set($("tip"), "text", ui.banner || ui.modal ? "" : tip);
};
const modal = (html, name) => {
  ui.modal = name;
  ui.drag = ui.pick = null;
  $("modal").firstElementChild.innerHTML = html;
  $("modal").hidden = false;
  $("modal").querySelector("button")?.focus({ preventScroll: true });
};
const close = () => {
  ui.modal = null;
  $("modal").hidden = true;
  wake();
};
const perkModal = (list) => {
  if (!G.hold) return;
  modal(
    `<h2>Pick a treat</h2><p>It lasts for the rest of the picnic.</p>` +
      list
        .map(
          (p) =>
            `<button class="perk" id="perk-${p.id}"><canvas width="128" height="128"></canvas><span><b>${p.name}</b><span>${p.text}</span></span></button>`,
        )
        .join(""),
    "perk",
  );
  $("modal")
    .querySelectorAll(".perk")
    .forEach((e, i) => {
      icon(e.querySelector("canvas"), list[i].icon);
      e.onclick = () => {
        take(list[i].id);
        close();
        [659, 880, 1175].forEach((f, k) => tone(f, 0.15, "triangle", 0.25, f, k * 0.06));
      };
    });
};
const star = (on) =>
  `<svg viewBox="0 0 48 48"><path d="m24 4 6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z" fill="${on ? "#ffc935" : "#e8d7b6"}" stroke="#3b1d0f" stroke-width="3" stroke-linejoin="round"/></svg>`;
const endModal = (win) => {
  if (!G.over) return;
  const s = G.slices,
    n = win ? (s >= 9 ? 3 : s >= 5 ? 2 : 1) : 0;
  modal(
    `<h2>${win ? (s == 10 ? "Not a crumb lost!" : "The cake is safe!") : "They ate the cake!"}</h2>${win ? `<div class="stars">${[0, 1, 2].map((i) => star(i < n)).join("")}</div>` : `<p>You reached wave ${G.wave}.</p>`}
  <div class="nums"><div><b>${G.kills}</b>bugs beaten</div><div><b>${G.saved}</b>slices saved</div><div><b>${win ? s : G.wave - 1}</b>${win ? "slices left" : "waves cleared"}</div></div>
  <button class="go" id="eMain">${win ? "Keep going, endless" : `Retry wave ${G.wave} with +${40 * G.wave} coins`}</button><button class="go alt" id="eNew">Play again</button>`,
    "end",
  );
  $("eMain").onclick = () => {
    if (win) {
      goOn();
      clock.set(1);
      fx("reset");
    } else fresh({ ...G.check, coins: G.check.coins + 40 * G.wave });
    close();
  };
  $("eNew").onclick = () => {
    fresh();
    close();
  };
};
const pause = (h = "Paused", p = "The ants will wait.") => {
  if (ui.modal || G.over || G.hold) return;
  modal(
    `<h2>${h}</h2><p>${p}</p><button class="go" id="pGo">Resume</button><button class="go alt" id="pNew">Start over</button><button class="go alt" data-all>All games</button>`,
    "pause",
  );
  $("pGo").onclick = () => {
    between.played();
    close();
  };
  $("pNew").onclick = () => {
    fresh();
    close();
  };
};

/* ---------- input ---------- */
const pos = (e) => [(e.clientX - OX) / S, (e.clientY - OY) / S];
cards.forEach((e, i) => {
  const k = KEYS[i];
  e.addEventListener("pointerdown", (ev) => {
    wake();
    if (ui.modal || !open(k)) return;
    ev.preventDefault();
    const [x, y] = pos(ev);
    if (e.hasPointerCapture?.(ev.pointerId)) e.releasePointerCapture(ev.pointerId);
    ui.drag = { type: k, from: null, x, y, sx: x, sy: y, touch: ev.pointerType != "mouse", id: ev.pointerId };
  });
  e.addEventListener("click", (ev) => {
    if (ev.detail == 0 && open(k) && !ui.modal) ui.pick = ui.pick == k ? null : k;
  });
});
cv.addEventListener("pointerdown", (e) => {
  wake();
  if (ui.modal || G.over || G.hold || ui.drag) return;
  const [x, y] = pos(e),
    i = onTower(x, y);
  if (ui.pick) {
    const k = nearPlate(x, y);
    if (k >= 0) {
      drop(ui.pick, k);
      return;
    }
    ui.pick = null;
  }
  if (i >= 0 && G.tw[i]) {
    const t = G.tw[i];
    ui.drag = {
      type: t.type,
      lv: t.lv,
      from: i,
      x,
      y,
      sx: x,
      sy: y,
      touch: e.pointerType != "mouse",
      id: e.pointerId,
    };
    return;
  }
  squash(x, y);
});
const drop = (type, k) => {
  const t = G.tw[k];
  let ok = false;
  if (!t) {
    ok = build(type, k);
    if (!ok) {
      word(PLATES[k][0], PLATES[k][1] - 30, "Need " + TOWERS[type].cost, "#ffb3a8", 18, 0.7);
      tone(160, 0.14, "square", 0.1, 120);
    }
  } else if (t.type == type) ok = upgrade(k);
  if (ok || t) ui.pick = null;
  return ok;
};
addEventListener("pointermove", (e) => {
  const [x, y] = pos(e),
    d = ui.drag;
  if (d && d.id == e.pointerId) {
    d.x = x;
    d.y = y;
    if (hyp(x - d.sx, y - d.sy) > 9) d.moved = true;
  } else if (e.pointerType == "mouse") ui.hover = onTower(x, y);
});
addEventListener("pointerup", (e) => {
  wake();
  const d = ui.drag;
  if (!d || d.id != e.pointerId) return;
  const k = dropAt();
  ui.drag = null;
  if (ui.modal || G.over) return;
  if (d.from != null) {
    if (!G.tw[d.from]) return;
    if (!d.moved) upgrade(d.from);
    else if (d.y > 638) sell(d.from);
    else if (k >= 0) moveTo(d.from, k);
  } else if (!d.moved) ui.pick = ui.pick == d.type ? null : d.type;
  else if (k >= 0) drop(d.type, k);
});
addEventListener("pointercancel", () => (ui.drag = null));
$("soda").onclick = () => {
  wake();
  if (ui.modal || soda()) return;
  tone(160, 0.12, "square", 0.08, 120);
  say(G.soda < 100 ? "Beat bugs to fill the soda" : "Save it for the next wave", 1.6);
};
$("next").onclick = () => {
  wake();
  startWave();
};
$("bPause").onclick = () => {
  wake();
  pause();
};
$("bSpeed").onclick = () => {
  wake();
  if (!ui.modal && !G.over) clock.next();
};
addEventListener("keydown", (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey) return;
  const k = e.key.toLowerCase();
  if (k == "p" || k == "escape") {
    ui.modal == "pause" ? close() : pause();
    return;
  }
  if (ui.modal) return;
  if (k >= "1" && k <= "4" && open(KEYS[k - 1])) ui.pick = ui.pick == KEYS[k - 1] ? null : KEYS[k - 1];
  else if (k == "q") soda();
  else if (k == "n" && G.started) startWave();
  else if (k == "f") $("bSpeed").click();
  else if (k == "m") $("bSound").click();
});
addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (G.started) pause();
  }
});

/* ---------- loop ---------- */

addEventListener("resize", fit);
let prev = 0;
const DT = 1 / 60;
/* the speed button: every picnic starts at normal speed */
const clock = new Clock(DT, [1, 2, 3], (n, slow) => {
  showSpeed($("bSpeed"), n);
  if (slow) say("Back to normal speed", 2.6);
});
const fresh = (kept) => {
  newGame(kept);
  clock.set(1);
};
const frame = (now) => {
  const took = (now - prev) / 1000 || 0,
    dt = Math.min(0.05, took);
  prev = now;
  if (!ui.modal) {
    ui.t += dt;
    const k = ui.slowmo > 0 ? 0.3 : 1;
    ui.slowmo -= dt;
    for (let n = clock.take(took, k); n > 0; n--) step(DT);
    ui.shake = Math.max(0, ui.shake - dt * 30);
    ui.comboT -= dt;
    if (ui.comboT <= 0) ui.combo = 0;
    if (ui.tip && (ui.tip.T -= dt) <= 0) ui.tip = null;
    if (ui.banner && (ui.banner.t += dt) > ui.banner.T) ui.banner = null;
    if (ui.blastV) {
      ui.blastV.f -= dt * 0.95 * clock.speed;
      if (ui.blastV.f < -0.2) ui.blastV = null;
    }
    for (const t of G.tw) if (t && t.no > 0) t.no -= dt;
    age(dt);
  }
  draw(dt);
  hud();
  requestAnimationFrame(frame);
};
const start = () => {
  let r = null;
  try {
    r = JSON.parse(kept("picnicRun") || "null");
  } catch {}
  if (!(r?.wave > 1 && r.tw?.length == PLATES.length)) r = null;
  fresh(r);
  fit();
  if (r) pause("Welcome back", `Wave ${r.wave} is next.`);
  requestAnimationFrame(frame);
};
/* Back button of the Android app: true if the game used it */
window.goBack = () => {
  if (ui.modal) return false;
  pause();
  return !!ui.modal;
};
window.picnic = {
  TUNE,
  get G() {
    return G;
  },
  step,
  build,
  upgrade,
  moveTo,
  startWave,
  take,
  offer,
  squash,
  soda,
  newGame,
  goOn,
  upCost,
  TOWERS,
  BUGS,
  WAVES,
  PLATES,
  ui,
  clock,
  FX,
  draw,
  hud,
  setFx,
};
start();

export { endModal, perkModal };
