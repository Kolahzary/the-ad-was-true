// The game on screen: the bar at the top, cards, the fake ad, controls and the loop.
import { $, figures, fonts, keep, percent, saved, settle, t } from "../../../shared/kit";
import { clamp, lerp } from "../../../shared/maths.ts";
import { cross, door, hang, rest, sign, toList } from "./crossing.js";
import { m4, render } from "./draw.js";
import { FX, gun, gunName, proj } from "./effects.js";
import { G, PERKS, RW, TUNE, helpN, makeLevel, newRun, save, setFx, setSave, step } from "./rules.js";
import { T, V, init3, pace } from "./scene.js";
import { wake } from "./sound.js";

/* ================= interface ================= */
const set = (e, k, v) => {
  if (e["_" + k] !== v) {
    e["_" + k] = v;
    if (k == "text") e.textContent = v;
    else if (k == "hidden") e.hidden = v;
    else e.style[k] = v;
  }
};
const ICONS = [
    '<path d="M4 13h13l3 5H8l-4 5z" fill="#d98238"/><path d="M17 9h22v8H17zM39 11h21v3H39zM26 17h6l-2 8h-6z" fill="#c9d6e6"/>',
    '<path d="M3 11h13v8H6l-3 5zM38 12h16v3H38zM24 19h6l-2 7h-6zM20 3h16v4H20z" fill="#c9d6e6"/><path d="M15 8h25v11H15zM52 10h10v7H52z" fill="#8be02c"/>',
    '<path d="M3 12h13v8H6l-3 5zM36 7h24v5H36zM36 15h24v5H36zM22 20h7l-2 7h-7z" fill="#c9d6e6"/><path d="M14 6h25v15H14z" fill="#ff8a2a"/>',
    '<path d="M28 6h32v4H28zM28 12h32v4H28zM28 18h32v4H28zM12 19h8v8h-8zM42 4h4v20h-4z" fill="#c9d6e6"/><path d="M6 5h22v18H6z" fill="#ff4a35"/><path d="M24 4h5v20h-5z" fill="#ffcf1f"/>',
    '<path d="M4 8h28l26 2v3H32v3h26v3l-26 2H20l-3 6h-7l2-6H4z" fill="#fff"/><path d="M12 11h16v4H12zM32 13h30v3H32z" fill="#28c8ff"/>',
  ],
  gunIcon = (w) => `<svg viewBox="0 0 64 28" aria-hidden="true">${ICONS[w]}</svg>`;
const hud = () => {
  const c = $("count");
  set(c, "hidden", V.mode == "load" || V.mode == "title" || G.over == "lose");
  V.count += (G.n - V.count) * 0.35;
  if (Math.abs(G.n - V.count) < 1) V.count = G.n;
  set(c, "text", figures(Math.round(V.count)));
  const [a, b] = proj(G.x, G.r * 0.9, 1.75);
  c.style.translate = `calc(${a}px - 50%) calc(${b}px - 100%)`;
  set($("hud"), "hidden", V.mode == "ad" || V.mode == "title" || V.mode == "load");
  const B = G.boss,
    u = $("bar").querySelector("u");
  $("bar").classList.toggle("boss", !!B);
  set($("lvN"), "text", B ? t("Boss") : G.br ? t("Door: {n}", { n: G.br.need[0] }) : t("Level {n}", { n: G.lv }));
  sign();
  const gw = gun(),
    lr = $("lvR"),
    gk = gw + G.w * 9;
  if (lr.w !== gk) {
    lr.w = gk;
    lr.innerHTML = gunIcon(gw) + `<span>${gunName()}</span>`;
    lr.classList.toggle("heat", gw == 3);
  }
  if (gw == 3) {
    const h = G.heat.toFixed(2);
    if (lr.h !== h) lr.style.setProperty("--h", (lr.h = h));
    lr.classList.toggle("full", G.heat >= 1);
  } else lr.classList.remove("full");
  set(u, "width", (B ? clamp(B.hp / B.max, 0, 1) * 100 : clamp(G.d / G.L.len, 0, 1) * 100).toFixed(1) + "%");
  let tip = V.tip && V.tip.t > 0 && !G.over ? V.tip.s : "";
  if (!tip && !G.over && !G.br && G.lv == 1 && !G.boss && V.mode == "play") {
    if (G.d < 24) tip = t("Slide to move. They shoot by themselves");
    else {
      const e = G.ents.find((e) => !e.used && e.y > 4 && (e.shoot || e.k == "crate"));
      if (e)
        tip = t(
          e.shoot
            ? e.v < 0
              ? "Shoot the gate until it turns blue"
              : "Now run through it!"
            : "Break the crate for a better gun",
        );
    }
  }
  set($("tip"), "text", tip);
};
const modal = (h, won) => {
    $("modal").classList.toggle("won", !!won);
    $("modal").firstElementChild.innerHTML = h;
    $("modal").hidden = false;
    $("modal").querySelector("button")?.focus({ preventScroll: true });
  },
  /** The same for a card that comes by itself: whoever is still tapping presses nothing on it. */
  after = (h, won) => {
    modal(h, won);
    settle($("modal"));
  },
  close = () => {
    $("modal").hidden = true;
    wake();
  };
const store = () => {
  keep("army", JSON.stringify(save));
};
const play = () => {
  /* won, and left before a reward was taken: that comes first */
  if (save.gifts) return pick(`<h2>${t("Level {n} clear", { n: save.lv - 1 })}</h2>`, save.lv - 1);
  between.played();
  close();
  $("ad").hidden = true;
  newRun(save.lv, { ...save.perks }, null, save.tries || 0);
  V.count = G.n;
  V.mode = "play";
};
const star = (on) =>
  `<svg viewBox="0 0 48 48"><path d="m24 4 6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z" fill="${on ? "#ffcf1f" : "#dbe5f0"}" stroke="#10243f" stroke-width="3" stroke-linejoin="round"/></svg>`;
const ICON = {
  squad: "M16 22a6 6 0 1 1 .1 0M40 22a6 6 0 1 1 .1 0M6 44q0-17 10-17t10 17zM30 44q0-17 10-17t10 17z",
  sharp: "M20 46V22q0-12 8-16 8 4 8 16v24zM18 49h20v3H18z",
  medic: "M23 10h10v13h13v10H33v13H23V33H10V23h13z",
  paint: "M10 12h36v32H36V24H20v20H10z",
  nade: "M28 22a14 14 0 1 1-.1 0M23 10h10v8H23zM35 8l9 6-3 4-8-5z",
  crack: "M9 14h38v30H9zM13 18l12 11-10 11h26L29 29l12-11z",
  dodge: "M10 36l16-18v11h20v14H26v11z",
  recruit: "M20 24a7 7 0 1 1 .1 0M8 46q0-19 12-19t12 19zM39 18h5v7h7v5h-7v7h-5v-7h-7v-5h7z",
  gun: "M6 20h36v5h8v5H36l-3 5h-9l-3 12h-9l3-13H6z",
};
const offer = () => {
  const pool = PERKS.filter((p) => (save.perks[p.id] || 0) < p.max);
  for (let i = pool.length; i-- > 1;) {
    const j = (Math.random() * (i + 1)) | 0;
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
};
/** The level counts as soon as it is won, and what one may choose from is kept with it until somebody has chosen. */
const keepWin = () => {
  const gifts = offer().map((p) => p.id);
  save.best = Math.max(save.best, G.lv);
  save.lv = G.lv + 1;
  save.tries = 0;
  if (gifts.length) save.gifts = gifts;
  else delete save.gifts;
  store();
};
const winModal = () => {
  if (G.over != "win") return;
  if (save.lv != G.lv + 1) keepWin();
  const r = G.n / G.L.par,
    s = r >= 1.5 ? 3 : r >= 0.6 ? 2 : 1,
    end = G.lv == 10;
  pick(
    `<h2>${end ? t("You beat the ad!") : t("Level {n} clear", { n: G.lv })}</h2><div class="stars">${[0, 1, 2].map((i) => star(i < s)).join("")}</div><div class="big">${figures(G.n)}</div><p>${t(end ? "survivors. Nobody in the ads ever got this far. It goes on for ever from here." : "survivors")}</p>`,
    G.lv,
  );
  settle($("modal"));
};
/** The rewards after level lv, under what the card says above them. */
const pick = (head, lv) => {
  const gifts = Array.isArray(save.gifts) ? save.gifts : [],
    list = PERKS.filter((p) => gifts.includes(p.id) && (save.perks[p.id] || 0) < p.max).sort(
      (a, b) => gifts.indexOf(a.id) - gifts.indexOf(b.id),
    ),
    next = (id) => {
      if (id) save.perks[id] = (save.perks[id] || 0) + 1;
      delete save.gifts;
      store();
      play();
    };
  modal(
    head +
      (list.length
        ? list
            .map(
              (p) =>
                `<button class="perk" id="p-${p.id}"><svg viewBox="0 0 56 56"><path d="${ICON[p.id]}" fill="#fff" fill-rule="evenodd"/></svg><span><b>${t(p.name)}</b><span>${t(p.text)}</span></span></button>`,
            )
            .join("")
        : `<button class="go" id="nx">${t("Next level")}</button>`) +
      (lv == 3 ? `<p class="also">${t("New in the menu: bridges with a railing.")}</p>` : ""),
    1,
  );
  list.forEach((p) => ($("p-" + p.id).onclick = () => next(p.id)));
  if ($("nx")) $("nx").onclick = () => next();
};
const loseModal = () => {
  if (G.over != "lose") return;
  save.tries = (save.tries || 0) + 1;
  store();
  const more = helpN(G.lv, save.tries);
  const near = G.boss
    ? t("The boss had {part} health left.", { part: percent(Math.ceil((G.boss.hp / G.boss.max) * 100)) })
    : t("You got {part} of the way.", { part: percent(Math.round(clamp(G.d / G.L.len, 0, 1) * 100)) });
  after(
    `<h2>${t("Just like in the ad")}</h2><p>${near}<br>${t("Reinforcements: +{n} soldiers next try.", { n: more })}</p><button class="go" id="again">${t("Try level {n} again", { n: G.lv })}</button>${save.lv > 1 ? `<button class="go alt" id="zero">${t("Start over from level 1")}</button>` : ""}`,
  );
  $("again").onclick = play;
  if ($("zero")) $("zero").onclick = reset0;
};
/** Starting over asks once more, and hears the answer only after nobody has tapped there for so many milliseconds: no double tap and no
    thumb that goes on tapping can erase anything. The button is pale until then. */
const CALM = 1500;
const reset0 = (e) => {
  const b = e.currentTarget,
    early = !b.sure || e.timeStamp - b.sure < CALM;
  if (early) {
    b.sure = e.timeStamp;
    b.textContent = t("Tap again to erase progress");
    b.setAttribute("aria-disabled", "true");
    clearTimeout(b.calm);
    b.calm = setTimeout(() => b.removeAttribute("aria-disabled"), CALM);
    return;
  }
  setSave({ lv: 1, perks: {}, best: save.best, tries: 0 });
  store();
  play();
};
const pause = () => {
  if (V.mode != "play" || G.over) return;
  V.mode = "paused";
  const go = () => {
    V.mode = "play";
    close();
  };
  if (G.br) {
    rest();
    $("go").onclick = go;
    return;
  }
  modal(
    `<h2>${t("Paused")}</h2><button class="go" id="go">${t("Keep going")}</button><button class="go alt" id="re">${t("Restart level {n}", { n: G.lv })}</button>${door()}${save.lv > 1 ? `<button class="go alt" id="zero">${t("Start over from level 1")}</button>` : ""}<button class="go alt" id="wa">${t("Watch the fake ad")}</button><button class="go alt" data-all>${t("All games")}</button>`,
  );
  $("go").onclick = go;
  hang();
  $("re").onclick = play;
  if ($("zero")) $("zero").onclick = reset0;
  $("wa").onclick = () => {
    close();
    startAd();
  };
};

/* the opening: a fake ad, played as badly as they always are */
const startAd = () => {
  newRun(
    1,
    {},
    {
      len: 200,
      par: 10,
      boss: { hp: 1 },
      rows: [
        {
          y: 27,
          c: "c",
          items: [
            { k: "gate", s: -1, op: "x", v: 10 },
            { k: "gate", s: 1, op: "-", v: 8 },
          ],
        },
        { y: 46, c: "h", items: [{ k: "horde", m: 80, hp: 1, pow: 1, x0: -2.7, x1: 2.7, kind: 0 }] },
      ],
    },
  );
  V.count = 10;
  V.mode = "ad";
  V.adT = 0;
  $("ad").hidden = false;
  $("modal").hidden = true;
  $("skip").hidden = false;
  $("hand").style.display = "";
};
const adStep = (dt) => {
  V.adT += dt;
  const at = V.adT;
  G.tx =
    at < 0.7
      ? 0
      : at < 2
        ? -1.7 * clamp((at - 0.7) / 0.8, 0, 1)
        : at < 2.7
          ? -1.7
          : lerp(-1.7, 1.9, clamp((at - 2.7) / 0.7, 0, 1));
  set(
    $("adT"),
    "text",
    t(at < 2.6 ? "Only 1% can pass level 1" : at < 4.3 ? "Wait… no no no" : G.over ? "99% fail here" : "Nooooo"),
  );
  const [a, b] = proj(G.x, -1.3, 0);
  $("hand").style.transform = `translate(${a - 20}px,${b}px)`;
};
const yourTurn = () => {
  if (V.mode != "ad" && V.mode != "boot") return;
  V.mode = "title";
  $("ad").hidden = true;
  const c = save.lv > 1;
  modal(
    `<h2>${t(c ? "Welcome back" : "Your turn")}</h2><p>${c ? t("Your squad is waiting on level {n}.", { n: save.lv }) : t("You know this ad. This time it is the actual game: same bridge, same gates, and you are the one playing.")}</p><button class="go" id="pl">${t(c ? "Continue" : "Play it for real")}</button>${door()}${c ? `<button class="go alt" id="zero">${t("Start over from level 1")}</button>` : ""}<button class="go alt" data-all>${t("All games")}</button>`,
  );
  $("pl").onclick = play;
  hang();
  if ($("zero")) $("zero").onclick = reset0;
};
$("skip").onclick = () => {
  wake();
  yourTurn();
};

/* input: drag anywhere, or move the mouse, or use the arrow keys */
let drag = null;
const keys = {};
const wide = () =>
  (4.35 / (innerWidth / 2)) * Math.max(1, ((innerWidth / innerHeight) * (Math.tan(0.47) * 13.6)) / 4.35);
addEventListener("pointerdown", (e) => {
  wake();
  if (e.target.closest("button")) return;
  if (e.pointerType != "mouse") drag = { id: e.pointerId, x: e.clientX, g: G.tx };
});
addEventListener("pointermove", (e) => {
  if (V.mode != "play") return;
  if (e.pointerType == "mouse") G.tx = (e.clientX - innerWidth / 2) * wide();
  else if (drag && drag.id == e.pointerId) {
    G.tx = clamp(drag.g + (e.clientX - drag.x) * wide() * 1.35, -RW, RW);
    if (Math.abs(G.tx) >= RW - 0.01) {
      drag.x = e.clientX;
      drag.g = G.tx;
    }
  }
});
addEventListener("pointerup", (e) => {
  wake();
  if (drag && drag.id == e.pointerId) drag = null;
});
addEventListener("pointercancel", () => (drag = null));
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k == "p" || k == "escape") {
    if (V.mode == "paused") $("go").click();
    else pause();
    return;
  }
  if (k == "m") $("bSound").click();
  keys[k] = 1;
});
addEventListener("keyup", (e) => (keys[e.key.toLowerCase()] = 0));
addEventListener("contextmenu", (e) => e.preventDefault());
$("bPause").onclick = pause;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pause();
  }
});

/* ================= loop ================= */
let prev = 0,
  acc = 0;
const DT = 1 / 60;
const frame = (now) => {
  const raw = now - prev || 0,
    dt = Math.max(0, Math.min(0.05, raw / 1000));
  prev = now;
  if (V.mode == "play" || V.mode == "ad") {
    if (V.mode == "ad") adStep(dt);
    else {
      const k = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
      if (k) G.tx = clamp(G.tx + k * 9 * dt, -RW, RW);
    }
    V.slow -= dt;
    acc += dt * (V.slow > 0 ? 0.35 : 1);
    while (acc >= DT) {
      step(DT);
      acc -= DT;
    }
    if (V.tip) V.tip.t -= dt;
  }
  if (V.mode == "play" || V.mode == "ad") pace(raw);
  if (V.mode != "paused") {
    render(V.mode == "title" ? dt * 0.25 : dt);
    hud();
  }
  requestAnimationFrame(frame);
};
const start = async (d) => {
  if (!T) {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<p style="position:fixed;inset:40% 24px;text-align:center;color:#fff;font-size:20px">${t("The 3D library could not be loaded. Check your connection and reload.")}</p>`,
    );
    return;
  }
  setSave(saved("army", save));
  if (d?.lv) setSave({ ...save, ...d });
  await fonts('40px "Bowlby One"', "800 16px Nunito");
  try {
    init3();
  } catch (e) {
    console.error(e);
    document.body.insertAdjacentHTML(
      "beforeend",
      `<p style="position:fixed;inset:40% 24px;text-align:center;color:#fff;font-size:20px">${t("This game needs WebGL, which this browser has turned off.")}</p>`,
    );
    return;
  }
  Object.assign(m4, {
    e: new T.Euler(),
    q: new T.Quaternion(),
    p: new T.Vector3(),
    s: new T.Vector3(),
    m: new T.Matrix4(),
    c: new T.Color(),
  });
  setFx((k, ...a) => FX[k]?.(...a));
  if (save.lv > 1) {
    newRun(save.lv, { ...save.perks });
    V.mode = "boot";
    yourTurn();
  } else startAd();
  requestAnimationFrame(frame);
};
window.army = {
  get G() {
    return G;
  },
  get save() {
    return save;
  },
  set save(v) {
    setSave(v);
  },
  V,
  TUNE,
  PERKS,
  step,
  newRun,
  makeLevel,
  setFx,
  play,
  render,
  hud,
  startAd,
  RW,
  cross,
  winModal,
  loseModal,
  pause,
};
/* Back button of the Android app: true if the game used it */
window.goBack = () => {
  if (toList()) return true;
  if (V.mode != "play" || G.over) return false;
  pause();
  return true;
};
start({});

export { after, close, gunIcon, keepWin, loseModal, modal, play, star, store, winModal, yourTurn };
