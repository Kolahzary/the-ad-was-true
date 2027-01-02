// Screens, one finger, and the loop that keeps Og running.
import { $, clamp, figures, fonts, frames, settle, show as visible, still, t } from "../../../shared/kit.ts";
import { NAMES, WORDS, coinUrl, iconUrl, inPlace, sideUrl, tickUrl } from "./art";
import { markWon, tellUpdated } from "../../../shared/updated";
import { AD, course, levels } from "./levels";
import { CHAPTERS, MORE } from "./more";
import { greedy, planner, thinker, type Player } from "./players";
import { load, store } from "./save";
import {
  EDGE,
  LAST,
  ageOf,
  aim,
  move,
  newRun,
  split,
  wantAt,
  type Age,
  type Course,
  type Event,
  type Run,
} from "./sim";
import * as snd from "./sound";
import * as world from "./world";

/** ready: Og waits for the first touch. over: the moment between the last obstacle and the card. */
type Mode = "ad" | "menu" | "levels" | "ready" | "run" | "over" | "end";
const AGES: Age[] = [1, 2, 3, 4, 5],
  IDLE: Course = { start: 1, speed: 7, hits: 0, stretches: [] };
let mode: Mode = "menu",
  ad = false,
  level = 0,
  run: Run = newRun(IDLE),
  to = 0,
  over = 0,
  slow = 0,
  parade = 0,
  missed = false,
  /** Which obstacles of this run were met in the wrong age: their dots get a cross. */
  wrong: number[] = [],
  robot: Player | null = null;
const save = load(),
  /** How many levels there were before the road began to fork. */
  OLD = levels.length - MORE.length,
  more = (i: number) => MORE[i - OLD];
const stars = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);

/* ---------- what is on the screen ---------- */
const show = (next: Mode) => {
  mode = next;
  const playing = next === "ready" || next === "run" || next === "over";
  visible("menu", next === "menu");
  visible("levels", next === "levels");
  visible("card", next === "end");
  visible("hud", playing && !ad);
  visible("ad", ad && next !== "end");
  visible("ready", next === "ready");
  visible("sound", !ad && (next === "menu" || next === "ready"));
  $("sound").classList.toggle("low", next !== "menu");
  if (!playing) $("say").textContent = "";
};
const again = (e: HTMLElement, name: string) => {
  e.classList.remove(name);
  void e.offsetWidth;
  e.classList.add(name);
};
const say = (text: string, color = "#fff", ms = 900) => {
  const e = $("say");
  e.textContent = text;
  e.style.color = color;
  e.classList.toggle("low", !ad && !!more(level));
  again(e, "on");
  clearTimeout((e as any).t);
  (e as any).t = setTimeout(() => (e.textContent = ""), ms);
};
const flash = (color: string) => {
  const e = $("flash");
  e.style.background = color;
  again(e, "on");
};

const PICS = {
  "-1": coinUrl(false),
  "0": tickUrl(),
  "1": coinUrl(true),
  left: sideUrl(-1),
  right: sideUrl(1),
} as Record<string, string>;
/** The world the runner is in: a level can lead through several. */
const here = () => inPlace(run.course.stretches[run.next]?.world ?? levels[level].world);
const ICONS = ["", ...AGES.map(iconUrl)];
$("line").replaceChildren(
  ...AGES.map((a) => {
    const d = document.createElement("div"),
      img = new Image();
    img.src = ICONS[a];
    img.alt = t(NAMES[a]);
    d.append(img, ...[0, 1, 2].map(() => document.createElement("i")));
    return d;
  }),
);
let drawn = "";
/** The time line, the goal and the hearts. Only touches the page when something changed. */
const hud = () => {
  const s = run.over ? undefined : run.course.stretches[run.next],
    right = run.x >= 0,
    key = [
      run.time,
      run.next,
      run.hearts,
      run.hits,
      level,
      !!s?.or && right,
      !!s && run.item >= s.items.length,
      mode,
    ].join();
  if (key === drawn) return;
  drawn = key;
  const age = ageOf(run.time),
    want = s ? wantAt(s, run.x) : age,
    /* right for the other side of the fork */
    over = !!s?.or && want !== age && (right ? s.want : s.or) === age,
    way = over ? 0 : Math.sign(want - age),
    /* nothing more on the way to the obstacle: now only the side counts */
    clear = !!s && run.item >= s.items.length;
  Array.from($("line").children).forEach((d, i) => {
    d.className = (i + 1 === want || i + 1 === s?.want || i + 1 === s?.or ? "want " : "") + (i + 1 === age ? "me" : "");
    Array.from(d.querySelectorAll("i")).forEach((p, k) => p.classList.toggle("on", i * 3 + k === run.time));
  });
  $("hud").dataset.way = String(way);
  $("needle").style.left = ((run.time + 0.5) / (LAST + 1)) * 100 + "%";
  $("hearts").textContent = "♥".repeat(run.hearts) + "♡".repeat(3 - run.hearts);
  ($("way") as HTMLImageElement).src = PICS[over && clear ? (right ? "left" : "right") : way];
  if (s?.or) {
    const b = (a: Age) => `<b class="${a > age ? "up" : a < age ? "down" : ""}">${t(NAMES[a])}</b>`,
      left = right === over,
      now = { age: `<b>${t("{age}!", { age: t(NAMES[age]) })}</b>` };
    $("goal").innerHTML =
      !way && !clear
        ? t(left ? "{age} Fits the left side" : "{age} Fits the right side", now)
        : over
          ? t(left ? "{age} Go to the left side" : "{age} Go to the right side", now)
          : way
            ? t("Left {a}, right {b}", { a: b(s.want), b: b(s.or) })
            : t(left ? "{age} Stay on the left" : "{age} Stay on the right", now);
  } else if (s)
    $("goal").innerHTML = way
      ? t("Be a {age} to {do}", {
          age: `<b>${t(NAMES[want])}</b>`,
          do: s.boss ? t("hit the boss") : t(here().beats[want]),
        })
      : t("{age} Stay like this", { age: `<b>${t("{age}!", { age: t(NAMES[want]) })}</b>` });
  else $("goal").innerHTML = `<b>${t(run.over === "won" ? "You did it!" : "Out of hearts")}</b>`;
  const then = more(level) && s ? run.course.stretches[run.next + 1] : undefined,
    last = !!s?.boss && run.hits === 1;
  visible("then", !!then && !last);
  if (then)
    $("then").replaceChildren(
      t("then"),
      ...[then.want, then.or].flatMap((a) => {
        if (!a) return [];
        const img = new Image();
        img.src = ICONS[a];
        img.alt = t(NAMES[a]);
        return [img];
      }),
    );
  const plain = run.course.stretches.filter((q) => !q.boss).length;
  $("pips").replaceChildren(
    ...Array.from({ length: plain + run.course.hits }, (_, i) => {
      const p = document.createElement("i");
      if (i < plain ? i < run.next : i - plain < run.course.hits - run.hits) p.className = "on";
      if (i >= plain) p.classList.add("boss");
      else if (wrong.includes(i)) p.className = "wrong";
      return p;
    }),
  );
  $("pips").classList.toggle("many", plain + run.course.hits > 7);
  $("hint").textContent = hint();
  $("hint").classList.toggle("low", !!more(level));
  visible("hint", !!hint());
};
/** What the first level says before each of its obstacles. */
const FIRST = [
  "Grab the BLUE ones. They move you FORWARD in time.",
  "Too far now! ORANGE ones take you BACK.",
  "Look at the arrow behind you: blue or orange?",
  "You've got it. One more!",
];
const hint = () => {
  if (run.over) return "";
  const s = run.course.stretches[run.next],
    ready = s && ageOf(run.time) === s.want;
  if (level === 0 && ready && run.next < 2)
    return t(run.next ? "CAVEMAN again. Smash through!" : "Right age! Now run into that lion.");
  if (level === 0) return FIRST[run.next] ? t(FIRST[run.next]) : "";
  if (more(level)) return mode === "run" && run.next < 2 ? t(more(level).hint) : "";
  if (s?.boss) return run.hits === 3 && level === 2 ? t("3 hits! It fears a new age each time.") : "";
  const tip = level % 3 === 0 && run.next < 2 ? inPlace(levels[level].world).hint : "";
  return tip && t(tip);
};

/* ---------- from screen to screen ---------- */
const start = (c: Course, i: number) => {
  run = newRun(c);
  to = 0;
  over = slow = chosen = 0;
  missed = false;
  wrong = [];
  drawn = "";
  world.load(c, inPlace(levels[i].world));
};
const play = (i: number) => {
  ad = false;
  robot = null;
  level = i;
  save.seen = true;
  store(save);
  start(course(i), i);
  snd.music(levels[i].world);
  const called = t("Level {n}", { n: i + 1 }),
    place = t(levels[i].world);
  between.played(called, i);
  $("readyT").textContent = called;
  $("readyP").textContent = more(i) ? t(more(i).name) : levels[i].boss ? t("{place}: boss!", { place }) : place;
  $("readyH").textContent = more(i) ? t(more(i).hint) : "";
  show("ready");
  hud();
};
const next = () => {
  const i = levels.findIndex((_, k) => !save.done[k]);
  return i < 0 ? 0 : i;
};
const menu = () => {
  ad = false;
  robot = null;
  level = next();
  start(IDLE, level);
  run.time = parade = 0;
  snd.music(null);
  $("playNext").textContent = t("Play level {n}", { n: level + 1 });
  /* whoever had finished finds more */
  const fresh = level === OLD && !levels.some((_, i) => i >= OLD && save.done[i]);
  $("total").textContent =
    (fresh ? `${t("{n} new levels are waiting!", { n: MORE.length })}\n` : "") +
    t("{n} of {all} stars", { n: levels.reduce((n, _, i) => n + (save.done[i] ?? 0), 0), all: levels.length * 3 });
  show("menu");
};
const list = () => {
  $("worlds").replaceChildren(
    ...[...new Set(levels.slice(0, OLD).map((l) => l.world)), ...CHAPTERS].map((name, n) => {
      const s = document.createElement("section"),
        h = document.createElement("h3"),
        row = document.createElement("div");
      const run = [0, 1, 2].flatMap((k) => {
          const l = levels[n * 3 + k];
          return [l.world, ...(more(n * 3 + k) ? course(n * 3 + k).stretches.flatMap((q) => q.world ?? []) : [])];
        }),
        seen = [...new Set(run)].map(inPlace),
        across = (f: (w: (typeof seen)[0]) => string) =>
          `linear-gradient(90deg,${[...seen, seen[0]].slice(0, Math.max(2, seen.length)).map(f).join()})`;
      s.style.background = more(n * 3)
        ? `${across((w) => w.ground[0])} 0 100%/100% 37% no-repeat,${across((w) => w.sky[0])}`
        : `linear-gradient(${seen[0].sky[0]},${seen[0].sky[1]} 62%,${seen[0].ground[0]} 63%)`;
      h.textContent = t(name);
      row.append(
        ...[0, 1, 2].map((k) => {
          const i = n * 3 + k,
            b = document.createElement("button"),
            under = document.createElement("small");
          b.textContent = figures(i + 1);
          under.textContent = save.done[i] ? stars(save.done[i]) : levels[i].boss ? t("boss") : "";
          b.append(under);
          if (save.done[i]) b.className = "done";
          b.onclick = () => {
            snd.wake();
            play(i);
          };
          return b;
        }),
      );
      s.append(h, row);
      return s;
    }),
  );
  tellUpdated(save, $("worlds"), (_, i) => i);
  show("levels");
};
const startAd = () => {
  ad = true;
  robot = greedy();
  level = 0;
  start(AD, 0);
  show("run");
};
const card = (title: string, text: string, big: boolean, buttons: [string, () => void][]) => {
  $("cardT").textContent = title;
  $("cardP").textContent = text;
  $("cardP").className = big ? "stars" : "";
  $("cardB").replaceChildren(
    ...buttons.map(([label, f], i) => {
      const b = document.createElement("button");
      b.textContent = label;
      if (!i) b.className = "go";
      b.onclick = () => {
        snd.wake();
        f();
      };
      return b;
    }),
  );
  show("end");
  /* the card itself lets taps through, only the box on it takes them */
  if (!ad) settle($("box"));
};
/** By the hearts that are left. */
const ENDS = ["", "Phew!", "Well run!", "Perfect run!"];
const finish = () => {
  if (ad)
    return card(
      t("Don't trust that ad!"),
      t("Always forward? Straight into a wall. Be the right age instead."),
      false,
      [[t("Let me try"), () => play(0)]],
    );
  if (run.over === "lost")
    return card(t("Lost in time"), why, false, [
      [t("Try again"), () => play(level)],
      [t("Menu"), menu],
    ]);
  const last = level + 1 === levels.length;
  card(t(last ? "You did it all!" : run.course.hits ? "Boss beaten!" : ENDS[run.hearts]), stars(run.hearts), true, [
    last ? [t("Menu"), menu] : [t("Next level"), () => play(level + 1)],
    [t("Again"), () => play(level)],
    ...(last ? [] : [[t("Menu"), menu] as [string, () => void]]),
  ]);
};

/* ---------- what happens on the road ---------- */
let why = "",
  /** The side taken at the last fork: -1, 1, or 0 if the road did not fork. */
  chosen = 0;
const happened = (e: Event) => {
  if (e.type === "time" || e.type === "gate" || e.type === "heart" || e.type === "hurt") world.took(run, e.item);
  if (e.type === "time") {
    if (!ad) snd.coin(e.d > 0);
    world.sparkle(run, e.d > 0);
  } else if (e.type === "gate") {
    snd.gate(e.d > 0);
    world.sparkle(run, e.d > 0, 18);
  } else if (e.type === "heart") {
    snd.heart();
    say(`♥ ${figures("+1")}`, "#ff8fa0");
  } else if (e.type === "hurt") {
    snd.ouch();
    world.hurt(run);
    flash("#ff2a3c");
    say(t("Ouch!"), "#ff8fa0");
    why = t(e.item.kind === "ball" ? "Watch out for the snowballs!" : "Watch out for the falling rocks!");
  } else if (e.type === "age") {
    snd.evolve();
    world.evolve(run);
    flash("#fff");
    say(t("{age}!", { age: t(NAMES[e.to]) }), "#ffe57a", 700);
  } else if (e.type === "beat") {
    chosen = run.course.stretches[e.i].or ? (run.x < 0 ? -1 : 1) : 0;
    snd.smash();
    world.met(run, e.i, true, e.was);
    say(t(WORDS[e.want]), "#8dff8a", 1000);
    slow = still ? 0 : 0.07;
  } else if (e.type === "fail") {
    missed = true;
    wrong.push(e.i);
    snd.ouch();
    world.met(run, e.i, false, e.was);
    flash("#ff2a3c");
    const s = run.course.stretches[e.i];
    /* a fork before this one: was the other side of it the better way here? */
    const fork = run.course.stretches[e.i - 1],
      [took, other] = chosen < 0 ? [fork?.want, fork?.or] : [fork?.or, fork?.want],
      quick = !!more(level) && !!fork && s.z - fork.z < 18,
      better = chosen && !s.or && took && other && Math.abs(other - e.want) < Math.abs(took - e.want);
    const age = t(NAMES[e.want]),
      far = e.was > e.want;
    if (s.or && (e.was === s.want || e.was === s.or))
      why = t(
        e.was === s.want ? "You were a {age}: the left side was yours." : "You were a {age}: the right side was yours.",
        { age: t(NAMES[e.was]) },
      );
    else {
      why = s.or
        ? t(
            far
              ? "Too far forward: that needed a {age}, the other side a {other}."
              : "Too far back: that needed a {age}, the other side a {other}.",
            { age, other: t(NAMES[e.want === s.want ? s.or : s.want]) },
          )
        : t(far ? "Too far forward: that needed a {age}." : "Too far back: that needed a {age}.", { age });
      if (better)
        why += ` ${t(chosen < 0 ? "The right side of the fork before was nearer to it." : "The left side of the fork before was nearer to it.")}`;
      else if (quick) why += ` ${t("It came at once: be close to it before.")}`;
    }
    chosen = s.or ? (run.x < 0 ? -1 : 1) : 0;
    say(ad ? t("FAIL!") : t("Needed a {age}!", { age }), "#ff8fa0", 1300);
  } else {
    over = 0;
    if (e.type === "won" && !ad) {
      /* now, not with the card: whoever leaves before that has won too */
      save.done[level] = Math.max(save.done[level] ?? 0, run.hearts);
      markWon(save, level);
      store(save);
      /* what was missed just before is over */
      $("say").textContent = "";
      snd.win();
      world.cheer(run);
    } else if (!ad) {
      snd.lose();
      between.lost();
    }
    show("over");
    return;
  }
  if (e.type === "beat" || e.type === "age" || e.type === "time") missed = false;
};
const mood = (): world.Mood =>
  mode === "menu" || mode === "levels"
    ? "menu"
    : mode === "ready"
      ? "ready"
      : mode === "run"
        ? "run"
        : missed && over < 0.85
          ? "ready"
          : ad || run.over === "lost"
            ? "lost"
            : "won";
const facing = () => mode === "menu" || mode === "levels" || mode === "end";
const tick = (dt: number) => {
  if (mode === "menu" || mode === "levels") {
    run.z += IDLE.speed * dt;
    parade += dt;
    if (parade > 2.2) {
      parade = 0;
      run.time = (run.time + 3) % 15;
      world.evolve(run);
    }
  }
  if (mode === "run") {
    if (keys) to = clamp(to + keys * dt * 9, -EDGE, EDGE);
    for (const e of move(run, dt, robot ? robot(run) : to)) happened(e);
    /* the finger can't pull through a hedge, not even later */
    if (split(run.course.stretches[run.next], run.z)) to = aim(run.course.stretches[run.next], run.z, run.x, to);
    const there = world.enter(run);
    if (there) {
      flash(there.sky[1]);
      snd.ring();
      snd.music(there.name);
    }
    if (ad) $("hand").style.left = 50 + run.x * 12 + "%";
  }
  if (mode === "over") {
    over += dt;
    if (over > (run.over === "won" ? 1.7 : 1.5)) finish();
  }
  if (!$("hud").hidden) hud();
};

const frame = (dt: number) => {
  dt = Math.min(0.05, dt);
  if (slow > 0) {
    slow -= dt;
    dt *= 0.15;
  }
  tick(dt);
  world.draw(run, dt, mood(), facing());
};

/* ---------- one finger, or the arrow keys ---------- */
const cv = $("cv") as HTMLCanvasElement;
let finger: number | null = null,
  from = 0,
  keys = 0;
const go = () => {
  if (mode === "ready") {
    show("run");
    snd.wake();
    snd.music(here().name);
  }
};
cv.onpointerdown = (e) => {
  snd.wake();
  if (finger !== null || robot) return;
  finger = e.pointerId;
  from = e.clientX;
  to = run.x;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* already gone */
  }
  go();
};
cv.onpointermove = (e) => {
  if (e.pointerId !== finger) return;
  to = clamp(to + ((e.clientX - from) / Math.min(innerWidth, 520)) * 9, -EDGE, EDGE);
  from = e.clientX;
};
cv.onpointerup = cv.onpointercancel = (e) => {
  if (e.pointerId === finger) finger = null;
};
const KEYS: Record<string, number> = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 };
addEventListener("keydown", (e) => {
  if (e.key === "Escape") (window as any).goBack();
  else if (KEYS[e.key]) {
    if (!e.repeat) to = run.x;
    keys = KEYS[e.key];
    go();
  } else if (e.key === " " && mode === "ready") {
    e.preventDefault();
    go();
  }
});
addEventListener("keyup", (e) => {
  if (KEYS[e.key] === keys) keys = 0;
});
const press = (id: string, f: () => void) =>
  ($(id).onclick = () => {
    snd.wake();
    f();
  });
press("skip", () => play(0));
press("home", menu);
press("playNext", () => play(next()));
press("list", list);
press("back", menu);
press("watch", startAd);
// whoever leaves in the middle of a run finds Og waiting for a finger
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  finger = null;
  keys = 0;
  if (mode === "run" && !ad) {
    $("readyT").textContent = t("Welcome back");
    $("readyP").textContent = t("Level {n}", { n: level + 1 });
    show("ready");
  }
});
addEventListener("resize", () => world.size());
/* Back button of the Android app: true if the game used it */
Object.assign(window, {
  goBack: () => {
    if (mode === "menu" || ad) return false;
    menu();
    return true;
  },
});
Object.assign(window, {
  evo: {
    get mode() {
      return mode;
    },
    get run() {
      return run;
    },
    get save() {
      return save;
    },
    play,
    menu,
    list,
    startAd,
    levels,
    stats: world.stats,
    shown: world.shown,
    get high() {
      return world.high();
    },
    /** Draws once without moving on. */ look: (dt = 0) => world.draw(run, dt, mood(), facing()),
    /** Plays on for so many seconds at once. */ step: (secs: number, dt = 1 / 60) => {
      for (let i = 0; i < secs * 60; i++) {
        tick(dt);
        world.draw(run, dt, mood(), facing());
      }
    },
    /** Lets the thinking player from the test steer. */ help: () => {
      robot = more(level) ? planner() : thinker();
      go();
    },
    /* for tools/spoken.mjs: what is said, without a road that has to be drawn for it */
    happened,
    get why() {
      return why;
    },
    words: (dt: number) => {
      if (mode === "run") hud();
      else tick(dt);
    },
    end: (how: "won" | "lost") => {
      run.over = how;
      finish();
    },
    still: () => {
      robot = () => 0;
      go();
    },
    jump: (z: number) => {
      while (run.z < z && !run.over) move(run, 1 / 60, robot ? robot(run) : to);
    },
  },
});

world.init(cv);
if (save.seen) menu();
else startAd();
// the gates are painted with our font, so paint them again once it has arrived
void fonts().then(() => world.words());
frames(frame);
