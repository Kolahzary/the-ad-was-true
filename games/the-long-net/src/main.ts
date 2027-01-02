// The long net: the finger, the cards, the list of days, and what is heard. The rules are in camp.ts and river.ts, the picture in scene.ts.
import {
  $,
  chaptersOf,
  figures,
  fingers,
  fonts,
  frames,
  leaving,
  levelList,
  settle,
  show,
  starRow,
  t,
} from "../../../shared/kit";
import { markWon, tellMore, tellUpdated } from "../../../shared/updated";
import { advice, begin, here, keepOf, starsOf, step, wayTo, type Camp, type Event, type Say } from "./camp";
import { AD, chapters, days, type Day, type Thing } from "./days";
import { LEFT, far, type Spot } from "./places";
import { load, store } from "./save";
import * as scene from "./scene";
import * as snd from "./sound";

/** over: the moment between the end and the card. */
type Mode = "menu" | "run" | "over" | "pause" | "ad";
let mode: Mode = "menu",
  day: Day = days[0],
  camp: Camp = begin(day),
  wait = 0,
  after: (() => void) | null = null,
  /** The letters are here and everything is made ready. */
  loaded = false,
  then: () => void = () => {},
  told = "",
  /** So long the day's tip stays, and so long a piece of news. */
  tip = 0,
  news = 0,
  kept = 0,
  /** On the first day: nobody has walked yet, and so long the word about dragging stays after a tap that did nothing. */
  unmoved = false,
  tapped = 0;
const save = load(),
  only = (...on: string[]) => {
    for (const el of ["menu", "hud", "left", "loop", "card", "ad", "hint", "note"]) show(el, on.includes(el));
    show("cv", !on.includes("menu"));
  },
  say = (text: string) => {
    if (text === told) return;
    told = text;
    if (text) $("hint").textContent = text;
    show("hint", !!text);
  },
  note = (text: string, long = 2.1) => {
    $("note").textContent = text;
    show("note", true);
    news = long;
  },
  put = (id: string, text: string) => {
    if ($(id).textContent !== text) $(id).textContent = text;
  };

/* ---------- a day ---------- */
const set = (d: Day, from?: typeof save.now) => {
  day = d;
  camp = begin(d, from);
  wait = news = kept = 0;
  after = null;
  told = "";
  hud = "";
  snd.air.light = d.light;
  scene.load(camp);
};
const start = (id: string, fresh = false) => {
  const d = days.find((q) => q.id === id) ?? days[0];
  if (!loaded) {
    then = () => start(id, fresh);
    only();
    show("wait", true);
    return;
  }
  const from = !fresh && save.now?.id === d.id ? save.now : null;
  letGo();
  only("hud", "left");
  set(d, from);
  mode = "run";
  snd.air.on = true;
  tip = d === days[0] || from ? 0 : 6;
  unmoved = d === days[0] && !from;
  tapped = 0;
  if (from) note(t("You go on where you stopped."));
  else note(`${t("Day {n}", { n: list.label(d.id) })}: ${t(d.name)}`, 3);
  between.played(`${figures(list.label(d.id))} ${t(d.name)}`, d.id);
  /* the first picture is already this day */
  guide();
  paintHud();
  draw(0.001);
};
/** What is won so far today stays, also when the phone puts the game away. */
const remember = () => {
  if ((mode !== "run" && mode !== "pause") || camp.won || camp.t < 4) return;
  save.now = keepOf(camp);
  store(save);
};
leaving(remember);
const clockText = (s: number) => figures(`${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`);
const over = () => {
  mode = "over";
  say("");
  show("loop", false);
  letGo();
  const n = starsOf(camp),
    to = days[days.indexOf(day) + 1],
    /* the gate that never opens in the ad, and the end of the second winter */
    feast = !to || day.signs.some(([w]) => w === "grill"),
    c = camp;
  save.done[day.id] = Math.max(save.done[day.id] ?? 0, n);
  save.now = null;
  markWon(save, day.id);
  store(save);
  snd.play("won");
  wait = 1.7;
  if (feast) {
    scene.feast();
    snd.air.light = "feast";
    note(t("Everybody comes to the fire."), 5);
    wait = 7;
  }
  after = () => {
    only("card");
    /* the list begins with the time for three stars: with two of them that one is next, with one the other */
    const want = day.stars[2 - n];
    card(
      `<div class="st big">${starRow(n)}</div><h2>${t(feast ? "Nobody is hungry any more" : "Nobody is hungry")}</h2><p>${t(
        !feast
          ? "<b>{people}</b> people have eaten, after {time}. Your best net held {n} fish."
          : !to
            ? "Two winters, and nobody went home hungry. They sit round the fire, and the old one gets a little bigger in every story. Your time today: {time}."
            : "The last gate is open, and the whole camp sits round one fire. In the ad nobody ever got to see that. Your time today: {time}.",
        { people: day.fish + day.soup, time: clockText(c.t), n: c.best },
      )}</p>${n < 3 ? `<p class="tip">${t(n === 2 ? "Three stars: be done after {time}." : "Two stars: be done after {time}.", { time: clockText(want ?? day.stars[1]) })}</p>` : ""}${to ? `<button class="go" id="nx">${t("Next day")}</button>` : `<button class="go" id="nx">${t("All days")}</button>`}<div class="two"><button id="ag">${t("Play again")}</button><button id="lv">${t("All days")}</button></div>`,
    );
    $("nx").onclick = () => (to ? start(to.id) : menu());
    $("ag").onclick = () => start(day.id, true);
    $("lv").onclick = menu;
    if (!to) $("lv").hidden = true;
    settle($("card"));
  };
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  c.querySelector<HTMLElement>(".go")?.focus({ preventScroll: true });
};
const pause = () => {
  if (mode !== "run") return;
  remember();
  mode = "pause";
  snd.air.on = false;
  letGo();
  say("");
  show("note", false);
  show("loop", false);
  card(
    `<h2>${t(day.name)}</h2><p>${t(day.tip)}</p><ul><li>${t("<b>Drag</b> anywhere to walk and swim.")}</li><li>${t("<b>The net:</b> from the left post, round the fish, to the right post.")}</li><li>${t("<b>Everything else</b> happens when you stand there: pick up, sell, pay.")}</li><li>${t("<b>Three stars:</b> everybody has eaten after {time}.", { time: clockText(day.stars[0]) })}</li></ul><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="ag">${t("Start again")}</button><button id="lv">${t("All days")}</button></div><button class="all" data-all><svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" /></svg>${t("All games")}</button>`,
  );
  if (drawing()) settle($("card"));
  $("on").onclick = resume;
  $("ag").onclick = () => start(day.id, true);
  $("lv").onclick = menu;
};
const resume = () => {
  snd.wake();
  show("card", false);
  mode = "run";
  snd.air.on = true;
};

/* ---------- the list ---------- */
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(days.map((d) => [d.id, { name: d.name }])),
  () => save.done,
  null,
  (id) => {
    snd.wake();
    start(id);
  },
  { word: "Day" },
);
const menu = () => {
  if (mode === "run") remember();
  mode = "menu";
  after = null;
  then = () => {};
  snd.air.on = false;
  show("wait", false);
  only("menu");
  list.paint(day.id);
  const now = save.now;
  if (now && days.some((d) => d.id === now.id)) {
    $("go").textContent = t("Go on with day {n}", { n: list.label(now.id) });
    $("go").onclick = () => {
      snd.wake();
      start(now.id);
    };
  }
  tellMore(save, (n) => t("{n} new days are waiting!", { n }));
  tellUpdated(save, $("chapters"));
};

/* ---------- the fake ad ---------- */
const startAd = () => {
  if (!loaded) {
    then = startAd;
    only();
    show("wait", true);
    return;
  }
  only("ad");
  set(AD);
  camp.ad = true;
  Object.assign(camp.you, { x: 4.6, z: 5.2, turn: 1.5 });
  mode = "ad";
  snd.air.on = true;
  put("cap", t(adSays()));
  draw(0.001);
};
/** The one in the ad knows where the fish are, and swims the other way. */
const adWay = (): [number, number] => {
  const c = camp,
    go = (x: number, z: number): [number, number] => {
      const a = x - c.you.x,
        b = z - c.you.z,
        d = Math.hypot(a, b) || 1;
      return [a / d, b / d];
    };
  if (c.fell || c.t < 1.3) return [0, 0];
  if (c.net.mode !== "out") return go(LEFT.x, LEFT.z);
  return c.net.long < 5 ? go(-3.4, -4.6) : go(-14, -4.4);
};
const adSays = () =>
  camp.fell
    ? "NOOOO!"
    : camp.t < 1.7
      ? "They are ALL hungry!"
      : camp.net.mode !== "out"
        ? "Only ONE net can save them!"
        : camp.net.long < 5
          ? "So many fish! Just swim round them!"
          : "Not THAT way!";
const yourTurn = () => {
  save.seen = true;
  store(save);
  mode = "over";
  after = null;
  then = () => {};
  show("wait", false);
  only();
  snd.air.on = false;
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. Swim round the fish with the net, sell them to the hungry people, and open the gates that stay shut in the ad. Nothing here costs real money.")}</p><button class="go" id="st">${t("Play")}</button><div class="two"><button id="lv">${t("All days")}</button></div>`,
  );
  $("st").onclick = () => {
    snd.wake();
    start(days[0].id);
  };
  $("lv").onclick = menu;
};

/* ---------- what to say ---------- */
const BUY: Record<Thing, string> = {
  net: "Stand on the sign. It buys a longer net.",
  mate: "Stand on the sign. It pays a helper who carries.",
  ice: "Stand on the sign. It opens the ice.",
  kitchen: "Stand on the sign. It opens the gate to the kitchen.",
  belt: "Stand on the sign. It builds a belt to the counter.",
  cook: "Stand on the sign. It pays a cook who carries the bowls.",
  fins: "Stand on the sign. It buys fins, and you swim faster.",
  fire: "Stand on the sign. It makes the fire bigger, and soup is ready sooner.",
  rope: "Stand on the sign. It buys the longest net of all.",
  grill: "Stand on the sign. It opens the last gate.",
};
const BOUGHT: Record<Thing, string> = {
  net: "Your net is longer now.",
  mate: "A helper carries the fish to the counter now.",
  ice: "The ice is open. The red ones are worth three!",
  kitchen: "The kitchen is open.",
  belt: "The belt brings the fish to the counter now.",
  cook: "The cook carries the bowls now.",
  fins: "You swim faster now.",
  fire: "The soup is ready twice as fast now.",
  rope: "The longest net on the whole river!",
  grill: "The last gate is open!",
};
const SAYS: Record<Exclude<Say, "buy">, string> = {
  swim: "Swim out and round the fish.",
  good: "Good loop. Bring the net to the other post.",
  tight: "The whole net is out. Bring it to the other post.",
  stone: "There is a stone in the loop. Half of the fish will get out.",
  seal: "The seal is in the loop. It will eat a third of them.",
  jelly: "A jellyfish is in the loop. It will spoil half of the catch.",
  little: "Too many little ones in the loop. They take the room of the others.",
  gulls: "The gulls see a shoal. Swim round the place under them.",
  old: "The old one is out there. Go far round it, and close the net behind it.",
  haul: "Watch your catch.",
  counter: "They are hungry. Bring the fish to the counter.",
  paid: "They pay for every piece.",
  money: "Your money lies beside the counter.",
  pick: "Pick up the fish.",
  pot: "Bring the fish to the pot.",
  bowls: "The soup is ready. Take the bowls.",
  soup: "Bring the bowls to the people behind the kitchen.",
  net: "Walk to the net on the left post.",
  wait: "Enough for everybody. Help to carry, or watch them eat.",
};
const tell = (e: Event) => {
  scene.tell(e);
  if (mode === "ad") {
    if (e.e === "fell") snd.play("fall");
    else if (e.e === "dive") snd.play("dive");
    return;
  }
  if (e.e === "dive") snd.play("dive");
  else if (e.e === "close") {
    snd.play(e.n ? "close" : "empty");
    if (e.hung) snd.play("torn");
    if (e.ate) snd.play("bite");
    if (e.stung) snd.play("torn");
    if (e.old) snd.play("bought");
    note(
      e.hung
        ? t("The net hung on a stone. {n} fish are left.", { n: e.n! })
        : e.ate
          ? t("The seal ate {ate}. {n} fish are left.", { ate: e.ate, n: e.n! })
          : e.stung
            ? t("A jellyfish was in the net. {n} fish are left.", { n: e.n! })
            : e.old
              ? t("You have the old one!")
              : (e.small ?? 0) > 3
                ? t("{small} little ones took the room. {n} fish are left.", { small: e.small!, n: e.n! })
                : e.n
                  ? t("{n} fish!", { n: e.n })
                  : t("Nothing in the net. Swim round the fish."),
    );
  } else if (e.e === "saw") note(t("The old one has seen you! Go far round it."));
  else if (e.e === "home") note(t("The net is back on the post."));
  else if (e.e === "full") note(t("The pile is full. {n} fish swam away.", { n: e.n! }));
  else if (e.e === "shoal") {
    note(camp.day.gulls ? t("There they are, under the gulls!") : t("A big shoal comes from the right!"));
    snd.play("shoal");
  } else if (e.e === "gulls") {
    /* on land one looks at the camp, not at the river */
    note(e.z! > -6 ? t("Gulls, close to the bank!") : t("Gulls, far out!"));
    snd.play("gulls");
  } else if (e.e === "bought") {
    snd.play("bought");
    if (e.what === "ice") snd.play("ice");
    note(t(BOUGHT[e.what!]), 2.8);
    remember();
  } else if (e.e === "plop" || e.e === "pick" || e.e === "coin" || e.e === "pay" || e.e === "bowl")
    snd.play(e.e, e.n ?? 0);
};
let goal: Spot | null = null;
const guide = () => {
  const a = advice(camp);
  goal = a.goal;
  if (unmoved || tapped > 0) return say(t("Hold down anywhere and drag to walk and swim."));
  if (tip > 0 && camp.net.mode === "idle") return say(t(day.tip));
  say(t(a.say === "buy" ? BUY[a.sign!.what] : SAYS[a.say]));
};
let hud = "";
const paintHud = () => {
  const c = camp,
    out = c.net.mode === "out",
    n = starsOf(c),
    now = `${here(c.cash)}|${Math.floor(c.t)}|${n}|${c.fish.left}|${c.soup.left}`;
  if (now !== hud) {
    hud = now;
    put("cash", figures(here(c.cash)));
    put("time", clockText(c.t));
    $("goal").innerHTML = starRow(n);
    put("nfish", figures(c.fish.left));
    put("nsoup", figures(c.soup.left));
    show("psoup", day.soup > 0);
  }
  if ($("loop").hidden === out) show("loop", out);
  if (!out) return;
  put("inside", t("{n} fish inside", { n: c.net.loop }));
  $("rest").style.transform = `scaleX(${Math.max(0, 1 - c.net.long / c.net.max)})`;
};

/* ---------- a picture ---------- */
/** A test steers with this. */
const robot: { way: ((c: Camp) => [number, number]) | null } = { way: null };
const tick = (dt: number) => {
  if (mode === "run" || mode === "ad" || (mode === "over" && after)) {
    camp.ev.length = 0;
    const live = mode === "run";
    step(camp, dt, mode === "ad" ? adWay() : live ? (robot.way?.(camp) ?? want()) : [0, 0]);
    for (const e of camp.ev) tell(e);
    if (live) {
      tip -= dt;
      tapped -= dt;
      if (Math.hypot(camp.you.vx, camp.you.vz) > 1) {
        unmoved = false;
        tapped = 0;
      }
      guide();
      paintHud();
      if ((kept += dt) > 6) {
        kept = 0;
        remember();
      }
      if (camp.won) over();
    }
  }
  if (news > 0 && mode !== "pause" && (news -= dt) <= 0) show("note", false);
  if (mode === "ad") {
    put("cap", t(adSays()));
    if (camp.fell > 2.6 || camp.t > 20) yourTurn();
  } else if (mode === "over" && after && (wait -= dt) <= 0) {
    const f = after;
    after = null;
    f();
  }
};
const draw = (dt: number, see = true) =>
  scene.draw(
    dt,
    mode === "run" ? { goal, next: goal && (camp.net.mode === "out" ? goal : wayTo(camp.you, goal)) } : {},
    see,
  );
/** Too slow for this phone: fewer dots, one step at a time, and at last no shadows. */
let count = 0,
  spent = 0;
const watch = (dt: number) => {
  if (mode !== "run") return;
  count++;
  if ((spent += dt) < 1.5) return;
  if (count / spent < 45 && scene.quality.less < 3) {
    scene.quality.less++;
    scene.fit();
  }
  count = spent = 0;
};
/** A test that brings its own time sets this. */
const clock = { own: false };
/** In a pause one picture is enough, until the screen changes. */
let still = false;
frames((dt) => {
  if (!loaded || mode === "menu" || clock.own || document.hidden) return;
  if (mode === "pause" && still) return;
  still = mode === "pause";
  tick(dt);
  draw(still ? 0 : dt);
  watch(dt);
});

/* ---------- the finger: drag anywhere, like a stick ---------- */
const cv = $("cv"),
  stickEl = $("stick"),
  knob = $("knob"),
  REACH = 56,
  drawing = fingers(cv),
  keys = new Set<string>();
let stick: { id: number; x: number; y: number; dx: number; dy: number; went?: boolean } | null = null;
const letGo = () => {
  stick = null;
  keys.clear();
  show("stick", false);
};
const want = (): [number, number] => {
  const on = (...k: string[]) => (k.some((q) => keys.has(q)) ? 1 : 0);
  return scene.toGround(
    (stick?.dx ?? 0) + on("arrowright", "d") - on("arrowleft", "a"),
    -(stick?.dy ?? 0) + on("arrowup", "w") - on("arrowdown", "s"),
  );
};
cv.addEventListener("pointerdown", (e) => {
  snd.wake();
  if (mode === "over" && after) wait = Math.min(wait, 0.4);
  if (mode !== "run" || stick) return;
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  stickEl.style.left = `${e.clientX}px`;
  stickEl.style.top = `${e.clientY}px`;
  knob.style.transform = "";
  show("stick", true);
});
addEventListener("pointermove", (e) => {
  if (!stick || stick.id !== e.pointerId) return;
  let dx = e.clientX - stick.x,
    dy = e.clientY - stick.y;
  const d = Math.hypot(dx, dy);
  /* the stick comes along, so that turning round is instant */
  if (d > REACH) {
    stick.x += dx * (1 - REACH / d);
    stick.y += dy * (1 - REACH / d);
    dx *= REACH / d;
    dy *= REACH / d;
    stickEl.style.left = `${stick.x}px`;
    stickEl.style.top = `${stick.y}px`;
  }
  stick.dx = dx / REACH;
  stick.dy = dy / REACH;
  if (d > REACH * 0.14) stick.went = true;
  knob.style.transform = `translate(${dx}px,${dy}px)`;
});
const up = (e: PointerEvent) => {
  if (stick?.id !== e.pointerId) return;
  if (e.type === "pointerup" && !stick.went && day === days[0]) tapped = 4;
  stick = null;
  show("stick", false);
};
addEventListener("pointerup", up);
addEventListener("pointercancel", up);
addEventListener("blur", letGo);
cv.addEventListener("contextmenu", (e) => e.preventDefault());

/* ---------- buttons and keys ---------- */
$("home").onclick = pause;
$("skip").onclick = () => {
  snd.wake();
  yourTurn();
};
$("watch").onclick = () => {
  snd.wake();
  startAd();
};
const back = () => {
  if (mode === "run") pause();
  else if (mode === "pause") resume();
  else if (mode === "over" || mode === "ad") menu();
  else return false;
  return true;
};
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") return void back();
  if (mode !== "run") return;
  const k = e.key.toLowerCase();
  if (k === "p") return pause();
  if (!/^(arrow(up|down|left|right)|[wasd])$/.test(k)) return;
  e.preventDefault();
  snd.wake();
  keys.add(k);
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
addEventListener("resize", () => {
  still = false;
  if (loaded) scene.fit();
});
document.addEventListener("visibilitychange", () => {
  still = false;
  if (document.hidden && mode === "run") pause();
});
Object.assign(window, {
  /* Back button of the Android app: true if the game used it */
  goBack: () => back(),
  longnet: {
    get mode() {
      return mode;
    },
    get camp() {
      return camp;
    },
    get loaded() {
      return loaded;
    },
    get goal() {
      return goal;
    },
    save,
    days,
    robot,
    clock,
    quality: scene.quality,
    begin: (id: string, now: typeof save.now) => {
      save.now = now;
      start(id);
    },
    start,
    startAd,
    menu,
    tick,
    draw,
    far,
    fit: scene.fit,
    info: scene.info,
    look: scene.lookAt,
  },
});
if (save.seen) menu();
else startAd();
/* the signs are painted with our letters, so these come first */
void fonts("52px 'Luckiest Guy'", "800 16px 'Baloo 2'").then(() => {
  scene.fit();
  scene.load(camp);
  scene.draw(0.001, {}, false);
  scene.warm();
  loaded = true;
  show("wait", false);
  then();
});
