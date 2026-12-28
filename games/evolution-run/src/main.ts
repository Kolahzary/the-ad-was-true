// Screens, one finger, and the loop that keeps Og running.
import { $, clamp, fonts, frames, show as visible, still } from "../../../shared/kit.ts";
import { NAMES, WORDS, WORLDS, coinUrl, iconUrl, tickUrl, worldOf } from "./art";
import { AD, course, levels } from "./levels";
import { greedy, thinker, type Player } from "./players";
import { load, store } from "./save";
import { EDGE, LAST, ageOf, move, newRun, type Age, type Course, type Event, type Run } from "./sim";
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
  robot: Player | null = null;
const save = load();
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
  again(e, "on");
  clearTimeout((e as any).t);
  (e as any).t = setTimeout(() => (e.textContent = ""), ms);
};
const flash = (color: string) => {
  const e = $("flash");
  e.style.background = color;
  again(e, "on");
};

const PICS = { "-1": coinUrl(false), "0": tickUrl(), "1": coinUrl(true) } as Record<string, string>;
$("line").replaceChildren(
  ...AGES.map((a) => {
    const d = document.createElement("div"),
      img = new Image();
    img.src = iconUrl(a);
    img.alt = NAMES[a];
    d.append(img, ...[0, 1, 2].map(() => document.createElement("i")));
    return d;
  }),
);
let drawn = "";
/** The time line, the goal and the hearts. Only touches the page when something changed. */
const hud = () => {
  const s = run.over ? undefined : run.course.stretches[run.next],
    key = [run.time, run.next, run.hearts, run.hits, level].join();
  if (key === drawn) return;
  drawn = key;
  const age = ageOf(run.time),
    want = s?.want ?? age,
    way = Math.sign(want - age);
  Array.from($("line").children).forEach((d, i) => {
    d.className = (i + 1 === want ? "want " : "") + (i + 1 === age ? "me" : "");
    Array.from(d.querySelectorAll("i")).forEach((p, k) => p.classList.toggle("on", i * 3 + k === run.time));
  });
  $("hud").dataset.way = String(way);
  $("needle").style.left = ((run.time + 0.5) / (LAST + 1)) * 100 + "%";
  $("hearts").textContent = "♥".repeat(run.hearts) + "♡".repeat(3 - run.hearts);
  ($("way") as HTMLImageElement).src = PICS[way];
  if (s)
    $("goal").innerHTML = way
      ? `Be a <b>${NAMES[want]}</b> to ${s.boss ? "hit the boss" : worldOf(level).beats[want]}`
      : `<b>${NAMES[want]}!</b> Stay like this`;
  else $("goal").innerHTML = run.over === "won" ? "<b>You did it!</b>" : "<b>Out of hearts</b>";
  const plain = run.course.stretches.filter((t) => !t.boss).length;
  $("pips").replaceChildren(
    ...Array.from({ length: plain + run.course.hits }, (_, i) => {
      const p = document.createElement("i");
      if (i < plain ? i < run.next : i - plain < run.course.hits - run.hits) p.className = "on";
      if (i >= plain) p.classList.add("boss");
      return p;
    }),
  );
  $("hint").textContent = hint();
  visible("hint", !!hint());
};
const hint = () => {
  if (run.over) return "";
  const s = run.course.stretches[run.next],
    ready = s && ageOf(run.time) === s.want;
  if (level === 0 && ready && run.next < 2)
    return run.next ? "CAVEMAN again. Smash through!" : "Right age! Now run into that lion.";
  if (level === 0)
    return (
      [
        "Grab the BLUE ones. They move you FORWARD in time.",
        "Too far now! ORANGE ones take you BACK.",
        "Look at the arrow over your head: blue or orange?",
        "You've got it. One more!",
      ][run.next] ?? ""
    );
  if (s?.boss) return run.hits === 3 && level === 2 ? "3 hits! It fears a new age each time." : "";
  return level % 3 === 0 && run.next < 2 ? worldOf(level).hint : "";
};

/* ---------- from screen to screen ---------- */
const start = (c: Course, i: number) => {
  run = newRun(c);
  to = 0;
  over = slow = 0;
  missed = false;
  drawn = "";
  world.load(c, worldOf(i));
};
const play = (i: number) => {
  ad = false;
  robot = null;
  level = i;
  save.seen = true;
  store(save);
  start(course(i), i);
  snd.music(worldOf(i).name);
  between.played("Level " + (i + 1));
  $("readyT").textContent = "Level " + (i + 1);
  $("readyP").textContent = levels[i].boss ? worldOf(i).name + ": boss!" : worldOf(i).name;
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
  $("playNext").textContent = "Play level " + (level + 1);
  $("total").textContent = `${levels.reduce((n, _, i) => n + (save.done[i] ?? 0), 0)} of ${levels.length * 3} stars`;
  show("menu");
};
const list = () => {
  $("worlds").replaceChildren(
    ...WORLDS.map((w, n) => {
      const s = document.createElement("section"),
        h = document.createElement("h3"),
        row = document.createElement("div");
      s.style.background = `linear-gradient(${w.sky[0]},${w.sky[1]} 62%,${w.ground[0]} 63%)`;
      h.textContent = w.name;
      row.append(
        ...[0, 1, 2].map((k) => {
          const i = n * 3 + k,
            b = document.createElement("button"),
            t = document.createElement("small");
          b.textContent = String(i + 1);
          t.textContent = save.done[i] ? stars(save.done[i]) : levels[i].boss ? "boss" : "";
          b.append(t);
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
};
const finish = () => {
  if (ad)
    return card("Don't trust that ad!", "Always forward? Straight into a wall. Be the right age instead.", false, [
      ["Let me try", () => play(0)],
    ]);
  if (run.over === "lost")
    return card("Lost in time", why, false, [
      ["Try again", () => play(level)],
      ["Menu", menu],
    ]);
  const last = level + 1 === levels.length;
  card(
    run.course.hits ? "Boss beaten!" : ["", "Phew!", "Well run!", "Perfect run!"][run.hearts],
    stars(run.hearts),
    true,
    [
      last ? ["Menu", menu] : ["Next level", () => play(level + 1)],
      ["Again", () => play(level)],
      ...(last ? [] : [["Menu", menu] as [string, () => void]]),
    ],
  );
};

/* ---------- what happens on the road ---------- */
let why = "";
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
    say("♥ +1", "#ff8fa0");
  } else if (e.type === "hurt") {
    snd.ouch();
    world.hurt(run);
    flash("#ff2a3c");
    say("Ouch!", "#ff8fa0");
    why = `Watch out for the ${worldOf(level).name === "Snow" ? "snowballs" : "falling rocks"}!`;
  } else if (e.type === "age") {
    snd.evolve();
    world.evolve(run);
    flash("#fff");
    say(NAMES[e.to] + "!", "#ffe57a", 700);
  } else if (e.type === "beat") {
    snd.smash();
    world.met(run, e.i, true, e.was);
    say(WORDS[e.want], "#8dff8a", 1000);
    slow = still ? 0 : 0.07;
  } else if (e.type === "fail") {
    missed = true;
    snd.ouch();
    world.met(run, e.i, false, e.was);
    flash("#ff2a3c");
    why = `${e.was > e.want ? "Too far forward" : "Too far back"}: that needed a ${NAMES[e.want]}.`;
    say(ad ? "FAIL!" : `Needed a ${NAMES[e.want]}!`, "#ff8fa0", 1300);
  } else {
    over = 0;
    if (e.type === "won" && !ad) {
      /* now, not with the card: whoever leaves before that has won too */
      save.done[level] = Math.max(save.done[level] ?? 0, run.hearts);
      store(save);
      snd.win();
      world.cheer(run);
    } else if (!ad) snd.lose();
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
    snd.music(worldOf(level).name);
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
    $("readyT").textContent = "Welcome back";
    $("readyP").textContent = "Level " + (level + 1);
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
    /** Plays on for so many seconds at once. */ step: (secs: number, dt = 1 / 60) => {
      for (let i = 0; i < secs * 60; i++) {
        tick(dt);
        world.draw(run, dt, mood(), facing());
      }
    },
    /** Lets the thinking player from the test steer. */ help: () => {
      robot = thinker();
      go();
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
