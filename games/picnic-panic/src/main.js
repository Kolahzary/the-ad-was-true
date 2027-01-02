// The game on screen: the bar at the top, cards, controls and the loop.
import { $, figures, percent, settle, t } from "../../../shared/kit";
import { hyp } from "../../../shared/maths.ts";
import { keep, kept } from "../../../shared/saved.ts";
import { Clock, showSpeed } from "../../../shared/speed.ts";
import { OX, OY, S, draw, dropAt, el, fit, hand, map, nearPlate, onTower, slice, sodaCan, tower } from "./draw.js";
import { FX, age, countCoins, cv, say, ui, word, parts } from "./effects.js";
import {
  BUGS,
  G,
  KEYS,
  LAST,
  PLATES,
  T,
  TABLES,
  TOWERS,
  TUNE,
  WAVES,
  build,
  enough,
  first,
  from,
  fx,
  goOn,
  moveTo,
  newGame,
  offer,
  open,
  price,
  sell,
  setFx,
  setTable,
  soda,
  onBug,
  PERKS,
  there,
  soaked,
  squash,
  starsFor,
  startWave,
  step,
  tablesKept,
  take,
  tune,
  upCost,
  upgrade,
  waveOf,
  worth,
} from "./rules.js";
import { tone, wake } from "./sound.js";
import { tellUpdated } from "../../../shared/updated.ts";

/* ---------- HUD ---------- */
const COIN =
  '<svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="10" fill="#d98a0b"/><circle cx="11" cy="10" r="8.500" fill="#ffc935"/></svg>';
$("cards").innerHTML = KEYS.map(
  (k) =>
    `<button class="card" data-k="${k}" aria-label="${t(TOWERS[k].name)}"><canvas width="140" height="140"></canvas><span>${t(TOWERS[k].name)}</span><b></b></button>`,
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
  set($("coinN"), "text", figures(countCoins()));
  set($("cakeN"), "text", figures(G.slices));
  const B = G.bugs.find((b) => b.k.boss);
  set(
    $("waveN"),
    "text",
    B
      ? B.type == "stag"
        ? t("Big Stag")
        : t("Rocco")
      : G.endless
        ? t("Wave {n}", { n: G.wave })
        : t("Wave {n}/{all}", { n: G.wave, all: LAST }),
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
    cls(e, "lock", !o || there(k));
    cls(e, "poor", o && !there(k) && G.coins < price(k));
    cls(e, "on", ui.pick == k);
    set(
      e.lastChild,
      "html",
      there(k)
        ? t("{n} of {all}", { n: 1, all: 1 })
        : o
          ? COIN + figures(price(k))
          : from(k) > LAST
            ? t("None")
            : t("Wave {n}", { n: from(k) }),
    );
  });
  const s = $("soda");
  cls(s, "full", G.soda >= 100);
  set(s.firstElementChild, "height", G.soda + "%");
  set($("sodaN"), "text", G.soda >= 100 ? t("Blast!") : percent(Math.floor(G.soda)));
  const nx = !G.active && (G.started || !!T.set) && !G.over && !G.hold && (G.wave > 1 || !first());
  set($("next"), "hidden", !nx);
  if (nx)
    set(
      $("next"),
      "text",
      G.wave > 1 ? t("Next wave +{n}", { n: Math.max(0, Math.ceil(G.cd)) * 2 }) : t("Let them come"),
    );
  const d = ui.drag;
  cls($("tray"), "sell", !!(d && d.moved && d.from != null));
  if (d && d.from != null && G.tw[d.from])
    set($("sell"), "text", t("Drop here to sell for {n}", { n: worth(G.tw[d.from]) }));
  let tip = "";
  if (!G.started)
    tip = ui.pick
      ? t("Now tap a plate")
      : first()
        ? t("Drag the ketchup onto a plate")
        : ui.drag
          ? ""
          : (ui.tip?.s ?? "");
  else if (ui.pick) tip = t("Now tap a plate");
  else if (!ui.shown.brolly && G.bugs.some((b) => b.cover && b.d > 60)) tip = t("Tap the umbrella, and it shuts");
  else if (ui.tip) tip = ui.tip.s;
  else if (G.wave == 1 && G.active && !ui.firstSquash && G.wt > 4) tip = t("Tap the ants to squash them");
  else if (first() && G.wave > 1 && !G.upgraded && G.tw.some((b) => b && G.coins >= upCost(b)))
    tip = t("Tap a bottle to level it up");
  set($("tip"), "text", ui.banner || ui.modal ? "" : tip);
};
const modal = (html, name) => {
  ui.modal = name;
  ui.drag = ui.pick = null;
  $("modal").firstElementChild.innerHTML = html;
  $("modal").hidden = false;
  $("modal").querySelector("button")?.focus({ preventScroll: true });
  /* these come by themselves, while one is still squashing */
  if (name == "perk" || name == "end") settle($("modal"));
};
const close = () => {
  ui.modal = null;
  $("modal").hidden = true;
  wake();
};
const perkModal = (list) => {
  if (!G.hold) return;
  modal(
    `<h2>${t("Pick a treat")}</h2><p>${t("It lasts for the rest of the picnic.")}</p>` +
      list
        .map(
          (p) =>
            `<button class="perk" id="perk-${p.id}"><canvas width="128" height="128"></canvas><span><b>${t(p.name)}</b><span>${p.id == "thumb" && tune("heavy") < 2 ? t("Squashing is half as strong again, and wider.") : t(p.text)}</span></span></button>`,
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
/** What each of them is stopped by. First for one slice, then for more. */
const TOOK = {
  ant: ["The ants took a slice: popcorn bursts on crowds.", "The ants took {n} slices: popcorn bursts on crowds."],
  runner: [
    "The red runners took a slice: a slushie slows them down.",
    "The red runners took {n} slices: a slushie slows them down.",
  ],
  beetle: [
    "The beetles took a slice: mustard goes through a shell, and so does a slushie.",
    "The beetles took {n} slices: mustard goes through a shell, and so does a slushie.",
  ],
  brolly: [
    "The ones with umbrellas took a slice: tap the umbrella, and it shuts.",
    "The ones with umbrellas took {n} slices: tap the umbrella, and it shuts.",
  ],
  wasp: [
    "The wasps took a slice: only ketchup and mustard reach them.",
    "The wasps took {n} slices: only ketchup and mustard reach them.",
  ],
  stag: [
    "Big Stag took a slice: mustard goes through his shell.",
    "Big Stag took {n} slices: mustard goes through his shell.",
  ],
  raccoon: [
    "Rocco took a slice: he has no shell, so ketchup hurts him, and a full soda.",
    "Rocco took {n} slices: he has no shell, so ketchup hurts him, and a full soda.",
  ],
  /* up there it reaches them long before they are at the cake */
  stand: [
    "The wasps took a slice: a ketchup on the cake stand reaches them.",
    "The wasps took {n} slices: a ketchup on the cake stand reaches them.",
  ],
};
/** Why it was lost: who took the most, and what stops them. */
const why = () => {
  const [who, n] = Object.entries(G.by).sort((a, b) => b[1] - a[1])[0] ?? [];
  if (!who || first()) return "";
  if (soaked()) return ` ${t("Much of your sauce ran off the umbrellas: tap them shut first.")}`;
  const high = who == "wasp" && T.stand !== undefined && G.tw[T.stand]?.type != "ketchup";
  return ` ${t(TOOK[high ? "stand" : who][n == 1 ? 0 : 1], { n })}`;
};
const endModal = (win) => {
  if (!G.over) return;
  const s = G.slices,
    n = win ? starsFor(s) : 0,
    /* the next table that is not won yet */
    next = win && TABLES[TABLES.indexOf(T) + 1],
    rich = !win && enough(),
    empty = rich && G.check.tw.filter((t) => !t).length,
    main = !win
      ? rich
        ? t("Retry wave {n}", { n: G.wave })
        : t("Retry wave {n} with +{coins} coins", { n: G.wave, coins: 40 * G.wave })
      : next
        ? t("Next table: {name}", { name: t(next.name) })
        : t("All tables");
  modal(
    `<h2>${win ? (s == 10 ? t("Not a crumb lost!") : t("The cake is safe!")) : t("They ate the cake!")}</h2>${win ? `<div class="stars">${[0, 1, 2].map((i) => star(i < n)).join("")}</div>` : `<p>${t("You reached wave {n}.", { n: G.wave })}${why()}${rich ? ` ${t("Your coins are enough for the biggest bottle on every plate, and more wouldn't help.")} ${empty ? (empty > 1 ? t("{n} plates are still empty.", { n: empty }) : t("One plate is still empty.")) : t("Drag a bottle down to sell it, and put another kind there.")}` : ""}</p>`}
  <div class="nums"><div><b>${figures(G.kills)}</b>${t("bugs beaten")}</div><div><b>${figures(G.saved)}</b>${t("slices saved")}</div><div><b>${figures(win ? s : G.wave - 1)}</b>${win ? t("slices left") : t("waves cleared")}</div></div>
  <button class="go" id="eMain">${main}</button>${win && first() ? `<button class="go alt" id="eOn">${t("Keep going, endless")}</button>` : ""}<button class="go alt" id="eNew">${t("Play again")}</button>${next || !win ? `<button class="go alt" id="eAll">${t("All tables")}</button>` : ""}`,
    "end",
  );
  $("eMain").onclick = () => {
    if (win && !next) return tablesModal();
    if (win) sit(next.id);
    else {
      /* the first wave says it by itself */
      if (G.check.wave > 1) between.tried(T.id);
      fresh({ ...G.check, coins: G.check.coins + 40 * G.wave });
      close();
    }
  };
  if ($("eOn"))
    $("eOn").onclick = () => {
      goOn();
      clock.set(1);
      fx("reset");
      close();
    };
  if ($("eAll")) $("eAll").onclick = () => tablesModal();
  $("eNew").onclick = () => {
    fresh();
    close();
  };
};
/** A full stop behind it, unless it asks something. English always had one. */
const stop = (s) => (document.documentElement.lang !== "en" && /[?؟]$/.test(s) ? s : `${s}.`);
const pause = (h = t("Paused"), p = T.say ? `${stop(t(T.name))} ${stop(t(T.say))}` : t("The ants will wait.")) => {
  if (ui.modal || G.over || G.hold) return;
  modal(
    `<h2>${h}</h2><p>${p}</p><button class="go" id="pGo">${t("Resume")}</button><button class="go alt" id="pNew">${t("Start over")}</button><button class="go alt" id="pTables">${t("Other tables")}</button><button class="go alt" data-all>${t("All games")}</button>`,
    "pause",
  );
  $("pGo").onclick = () => {
    between.played(first() ? "" : t(T.name));
    close();
  };
  $("pTables").onclick = () => tablesModal();
  $("pNew").onclick = () => {
    fresh();
    close();
  };
};
/* ---------- the tables ---------- */
const slicesOn = (t) => (t == TABLES[0] ? +kept("picnicBest") || 0 : tablesKept().best[t.id] || 0);
const waits = (id) => {
  let r = null;
  try {
    r = id == TABLES[0].id ? JSON.parse(kept("picnicRun") || "null") : tablesKept().runs[id];
  } catch {}
  const t = TABLES.find((t) => t.id == id);
  return r?.wave > 1 && r.tw?.length == t.plates.length ? r : null;
};
/** Sit down at a table, and go on with the picnic that waits there. */
const sit = (id) => {
  setTable(id);
  fit();
  const r = waits(id);
  fresh(r);
  close();
  if (G.hold) perkModal(G.treats);
  keep("picnicTables", JSON.stringify({ ...tablesKept(), at: id }));
  between.played(first() ? "" : t(T.name));
  say(r ? t("Wave {n} is next", { n: r.wave }) : T.say ? t(T.say) : "", r ? 3 : 7);
};
const tablesModal = (h = t("Which table?"), p = "") => {
  /* a table is open when the one before it was won */
  const on = TABLES.map((t, i) => !i || slicesOn(TABLES[i - 1]) > 0 || slicesOn(t) > 0 || !!waits(t.id));
  modal(
    `<h2>${h}</h2>${p && `<p>${p}</p>`}<div class="tables">${TABLES.map((q, i) => {
      const n = slicesOn(q),
        r = waits(q.id);
      return `<button class="table" id="t-${q.id}"${on[i] ? "" : " disabled"}><canvas width="260" height="200"></canvas><b>${t(q.name)}</b><span>${
        r
          ? t("Wave {n} is waiting", { n: r.wave })
          : n
            ? `<i aria-label="${t("{n} of 3 stars", { n: starsFor(n) })}">${[0, 1, 2].map((k) => star(k < starsFor(n))).join("")}</i>`
            : on[i]
              ? t("New")
              : t("Locked")
      }</span></button>`;
    }).join(
      "",
    )}</div>${G.over ? "" : `<button class="go" id="tBack">${t("Back to the picnic")}</button>`}<button class="go alt" data-all>${t("All games")}</button>`,
    "tables",
  );
  $("modal").firstElementChild.scrollTop = $("modal").scrollTop = 0;
  tellUpdated(tablesKept(), $("modal").querySelector(".tables"), (b) => b.id.slice(2));
  TABLES.forEach((t) => {
    const e = $("t-" + t.id),
      c = e.querySelector("canvas");
    map(c.getContext("2d"), t, c.width, c.height);
    e.onclick = () => sit(t.id);
  });
  if ($("tBack")) $("tBack").onclick = close;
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
    const t = G.tw[i],
      /* the bug before the bottle. The bottle can still be dragged */
      bug = onBug(x, y, PLATES[i][0], PLATES[i][1] - 5);
    if (bug) squash(x, y);
    ui.drag = {
      bug,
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
  const bottle = G.tw[k];
  let ok = false;
  if (!bottle) {
    ok = build(type, k);
    if (!ok) {
      word(
        PLATES[k][0],
        PLATES[k][1] - 30,
        there(type) ? t("Only one of each") : t("Need {n}", { n: price(type) }),
        "#ffb3a8",
        18,
        0.7,
      );
      tone(160, 0.14, "square", 0.1, 120);
    }
  } else if (bottle.type == type) ok = upgrade(k);
  if (ok || bottle) ui.pick = null;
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
    if (!d.moved) d.bug || upgrade(d.from);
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
  say(G.soda < 100 ? t("Beat bugs to fill the soda") : t("Save it for the next wave"), 1.6);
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
  if (slow) say(t("Back to normal speed"), 2.6);
});
const fresh = (kept) => {
  newGame(kept);
  clock.set(1);
};
const frame = (now) => {
  const took = (now - prev) / 1000 || 0,
    dt = Math.max(0, Math.min(0.05, took));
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
  /* the table that was played last, if a picnic waits there */
  const at = [tablesKept().at, TABLES[0].id].find((id) => TABLES.some((t) => t.id == id) && waits(id));
  setTable(at ?? TABLES[0].id);
  const r = at && waits(at);
  fresh(r);
  fit();
  if (G.hold) perkModal(G.treats);
  else if (r)
    pause(t("Welcome back"), `${first() ? "" : `${stop(t(T.name))} `}${stop(t("Wave {n} is next", { n: r.wave }))}`);
  else if (slicesOn(TABLES[0])) {
    /* somebody who had won all there were, before there were more */
    const old = OLD.find((n) => TABLES.every((t, i) => i < n === !!slicesOn(t)));
    tablesModal(
      old ? t(NEW[TABLES.length - old] ?? "{n} new tables!", { n: TABLES.length - old }) : t("Which table?"),
      old === 1
        ? t("Every one has a trail of its own.")
        : old
          ? t("Umbrellas, one bottle of each, and a cake stand.")
          : "",
    );
  }
  requestAnimationFrame(frame);
};
/* so many tables there were at first, and later */
const OLD = [1, 8];
const NEW = { 3: "Three new tables!", 10: "Ten new tables!" };
/* Back button of the Android app: true if the game used it */
window.goBack = () => {
  if (ui.modal) return false;
  pause();
  return !!ui.modal;
};
window.picnic = {
  /** Where on the screen a place of the table is. */
  at: (x, y) => [x * S + OX, y * S + OY],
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
  waveOf,
  TOWERS,
  TABLES,
  BUGS,
  setTable,
  sit,
  get T() {
    return T;
  },
  get WAVES() {
    return WAVES;
  },
  get PLATES() {
    return PLATES;
  },
  ui,
  clock,
  FX,
  draw,
  hud,
  setFx,
  PERKS,
  tune,
  endModal,
  perkModal,
  tablesModal,
  drop,
  parts: () => parts,
};
start();

export { endModal, perkModal };
