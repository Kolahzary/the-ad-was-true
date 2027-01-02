// What the games have in common: saving, sound, particles, the level list and the frame loop.
import { TAU, clamp, midi } from "./maths.ts";
import { figures, percent, t } from "./texts.ts";
export { TAU, clamp, midi };
export { figures, percent, t };
export const $ = (id: string) => document.getElementById(id)!;
export const show = (id: string, on: boolean) => {
  $(id).hidden = !on;
};
export const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

export * from "./saved.ts";

/* ---------- sound ---------- */
type Tone = (f: number, d: number, type?: OscillatorType, v?: number, to?: number, w?: number) => void;
type Hiss = (d: number, v: number, f: number, q?: number, to?: number, w?: number) => void;
interface Music {
  /** Everything together, 0.5 if left out. */
  loud?: number;
  volume: number;
  /** Seconds per step, or how to know them: the music may hurry. */
  step: number | (() => number);
  /** Plays step i. */
  note: (i: number, tone: Tone, hiss: Hiss) => void;
  /** Whether there is music now. Left out: always. */
  on?: () => boolean;
  /** Called once, when the browser first allows sound: for sounds that run all the time. */
  ready?: (ac: AudioContext, out: AudioNode, noise: AudioBuffer) => void;
}
export const makeSound = (music: Music) => {
  const loud = music.loud ?? 0.5;
  let AC: AudioContext | null = null,
    out: GainNode,
    mus: GainNode,
    nb: AudioBuffer,
    beat = 0,
    bar = 0,
    muted = between.muted();
  const wake = () => {
    if (AC) {
      if (AC.state === "suspended") AC.resume().catch(() => {});
      return;
    }
    try {
      /* the second name is for iPhones before 2021 */
      AC = new (window.AudioContext ?? (window as any).webkitAudioContext)() as AudioContext;
      out = AC.createGain();
      out.gain.value = muted ? 0 : loud;
      const k = AC.createDynamicsCompressor();
      out.connect(k);
      k.connect(AC.destination);
      mus = AC.createGain();
      mus.gain.value = music.volume;
      mus.connect(out);
      nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
      const a = nb.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      music.ready?.(AC, out, nb);
      beat = AC.currentTime + 0.1;
    } catch {
      AC = null;
    }
  };
  const note = (f: number, d: number, type: OscillatorType, v: number, to: number, w: number, dst?: AudioNode) => {
    if (!AC || muted) return;
    const o = AC.createOscillator(),
      g = AC.createGain(),
      t = AC.currentTime + Math.max(0, w);
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g);
    g.connect(dst ?? out);
    o.start(t);
    o.stop(t + d + 0.02);
  };
  /** f Hz sliding to `to` over d seconds, starting in w seconds */
  const tone: Tone = (f, d, type = "sine", v = 0.2, to = f, w = 0) => note(f, d, type, v, to, w);
  const rush = (d: number, v: number, f: number, q: number, to: number, w: number, dst?: AudioNode) => {
    if (!AC || muted) return;
    const s = AC.createBufferSource(),
      b = AC.createBiquadFilter(),
      g = AC.createGain(),
      t = AC.currentTime + Math.max(0, w);
    s.buffer = nb;
    s.loop = true;
    b.type = "bandpass";
    b.Q.value = q;
    b.frequency.setValueAtTime(f, t);
    b.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(b);
    b.connect(g);
    g.connect(dst ?? out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + d);
  };
  /** the same with filtered noise */
  const hiss: Hiss = (d, v, f, q = 1, to = f, w = 0) => rush(d, v, f, q, to, w);
  /** a row of notes, `gap` seconds apart */
  const run = (notes: number[], gap: number, d: number, v: number, type: OscillatorType = "triangle") =>
    notes.forEach((n, i) => tone(midi(n), d, type, v, midi(n), i * gap));
  setInterval(() => {
    if (!AC || AC.state !== "running" || document.hidden || music.on?.() === false) return;
    if (beat < AC.currentTime - 0.3) beat = AC.currentTime + 0.05;
    while (beat < AC.currentTime + 0.3) {
      const at = beat - AC.currentTime;
      music.note(
        bar,
        (f, d, type = "sine", v = 0.2, to = f, w = 0) => note(f, d, type, v, to, at + w, mus),
        (d, v, f, q = 1, to = f, w = 0) => rush(d, v, f, q, to, at + w, mus),
      );
      beat += typeof music.step === "number" ? music.step : music.step();
      bar++;
    }
  }, 100);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) AC?.suspend().catch(() => {});
    else AC?.resume().catch(() => {});
  });
  const paint = () => {
    for (const b of document.querySelectorAll(".snd")) {
      b.classList.toggle("off", muted);
      b.setAttribute("aria-label", t(muted ? "Turn sound on" : "Turn sound off"));
    }
    if (AC) out.gain.value = muted ? 0 : loud;
  };
  const mute = (on: boolean) => {
    muted = on;
    wake();
    paint();
    between.mute(on);
  };
  for (const b of document.querySelectorAll<HTMLElement>(".snd")) b.onclick = () => mute(!muted);
  paint();
  return { wake, tone, hiss, run, mute, muted: () => muted };
};

const last: Record<string, number> = {};
/** False if this was asked for less than ms ago: twenty hits at once need one sound. */
export const once = (what: string, ms: number) => {
  const n = performance.now();
  if (n - (last[what] || 0) < ms) return false;
  last[what] = n;
  return true;
};

/* ---------- particles: 0 dot, 1 star, 2 paper, 3 heart ---------- */
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  r: number;
  c: string;
  t: number;
  life: number;
  shape: number;
}
const STAR = [
  [0, -1],
  [0.28, -0.28],
  [1, 0],
  [0.28, 0.28],
  [0, 1],
  [-0.28, 0.28],
  [-1, 0],
  [-0.28, -0.28],
];
export const makeBits = () => {
  let bits: Bit[] = [];
  return {
    clear: () => {
      bits = [];
    },
    burst: (x: number, y: number, n: number, c: string[], v: number, grav = 380, r = 3, life = 0.5, shape = 0) => {
      if (still) n = Math.ceil(n / 3);
      while (n-- && bits.length < 320) {
        const a = Math.random() * TAU,
          s = v * (0.3 + Math.random() * 0.7);
        bits.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - v * 0.35,
          g: grav,
          r: r * (0.6 + Math.random() * 0.7),
          c: c[(Math.random() * c.length) | 0],
          t: 0,
          life: life * (0.7 + Math.random() * 0.6),
          shape,
        });
      }
    },
    draw: (g: CanvasRenderingContext2D, dt: number) => {
      for (const b of bits) {
        b.t += dt;
        b.vy += b.g * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const k = clamp(((b.life - b.t) / b.life) * 1.6, 0, 1),
          r = b.r;
        g.fillStyle = b.c;
        g.save();
        g.translate(b.x, b.y);
        g.scale(k, k);
        g.beginPath();
        if (b.shape === 0) g.arc(0, 0, r, 0, TAU);
        else if (b.shape === 2) {
          g.rotate(b.t * 9);
          g.rect(-r, -r * 0.6, r * 2, r * 1.2);
        } else if (b.shape === 3) {
          g.moveTo(0, r);
          g.bezierCurveTo(-r * 2, -r * 0.4, -r * 0.7, -r * 1.7, 0, -r * 0.5);
          g.bezierCurveTo(r * 0.7, -r * 1.7, r * 2, -r * 0.4, 0, r);
        } else {
          const q = r * 1.5;
          for (const [px, py] of STAR) g.lineTo(q * px, q * py);
          g.closePath();
        }
        g.fill();
        g.restore();
      }
      bits = bits.filter((b) => b.t < b.life);
    },
  };
};

/* ---------- the level list ---------- */
export interface Chapter {
  id: string;
  title: string;
  blurb: string;
  levels: string[];
}
export const starRow = (n: number) =>
  [0, 1, 2]
    .map(
      (i) =>
        `<svg viewBox="0 0 24 24" class="${i < n ? "on" : ""}"><path d="m12 2 3 6.500 7 .9-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.9z"/></svg>`,
    )
    .join("");
/** done: stars per finished level. `ahead` levels past the finished ones are open. chance: what guessing wins, as text, null if the game doesn't say.
    With many chapters only the one that is next is unfolded, and the one a player comes back from. */
export const levelList = (
  chapters: Chapter[],
  levels: Record<string, { name?: string }>,
  done: () => Record<string, number>,
  chance: ((id: string) => string) | null,
  go: (id: string) => void,
  { word = "Level", ahead = 2, fold = chapters.length > 12 } = {},
) => {
  const order = chapters.flatMap((c) => c.levels),
    open = (id: string) => order.indexOf(id) <= order.filter((q) => done()[q]).length + ahead;
  const label = (id: string) => {
    const c = chapters.findIndex((q) => q.levels.includes(id));
    return `${c + 1}-${chapters[c].levels.indexOf(id) + 1}`;
  };
  $("chapters").onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (b && !b.disabled) go(b.dataset.id!);
  };
  const said = (id: string) => {
    const values = { level: label(id), name: t(levels[id].name ?? ""), n: done()[id] ?? 0 };
    return word === "Level"
      ? t("Level {level}, {name}, {n} stars", values)
      : t(`${word} {level}, {name}, {n} stars`, values);
  };
  const paint = (from?: string | null) => {
    const got = Object.values(done()).reduce((a, b) => a + b, 0),
      next = order.find((q) => !done()[q] && open(q)) ?? order[0];
    $("total").innerHTML = t("<b>{n}</b> of {all} stars", { n: got, all: order.length * 3 });
    $("go").textContent = got ? t("Play {level}", { level: label(next) }) : t("Play");
    $("go").onclick = () => go(next);
    $("chapters").innerHTML = chapters
      .map((c, i) => {
        const head = `<h2>${figures(i + 1)}. ${t(c.title)}</h2>`,
          mine = c.levels.reduce((a, id) => a + (done()[id] ?? 0), 0),
          shut = !c.levels.some(open),
          now = c.levels.some((id) => id === next || id === from);
        return `<section${shut ? ' class="shut"' : ""}>${fold ? `<details${now ? " open" : ""}><summary>${head}<span>${shut ? t("Later") : t("{n} of {all}", { n: mine, all: c.levels.length * 3 })}</span></summary>` : head}<p>${t(c.blurb)}</p><div class="tiles">${c.levels.map((id) => `<button data-id="${id}" ${open(id) ? "" : "disabled"} aria-label="${said(id)}"><b>${figures(label(id))}</b><span class="st">${starRow(done()[id] ?? 0)}</span>${chance ? `<i>${chance(id)}</i>` : ""}</button>`).join("")}</div>${fold ? "</details>" : ""}</section>`;
      })
      .join("");
  };
  return { label, paint };
};
/** The same for games that keep their levels inside the chapters. */
export const chaptersOf = <L extends { id: string }>(
  chapters: { id?: string; title: string; blurb: string; levels: L[] }[],
): Chapter[] =>
  chapters.map((c, i) => ({
    id: c.id ?? `${i + 1}`,
    title: c.title,
    blurb: c.blurb,
    levels: c.levels.map((l) => l.id),
  }));

/* ---------- start: fonts first (at most 1.5 s), then a tick per frame ---------- */
export const fonts = (...faces: string[]) =>
  Promise.race([
    Promise.all(
      (faces.length ? faces : ["20px 'Luckiest Guy'", "800 16px 'Baloo 2'"]).map((f) =>
        /* the letters of other languages are in files of their own, which only come when somebody asks for such a letter */
        document.fonts.load(f, { tr: "aış", fa: "aآ۱" }[between.language ?? ""]),
      ),
    ).catch(() => {}),
    new Promise((r) => setTimeout(r, 1500)),
  ]);
/** Somebody leaves, or puts the game away: the last moment to keep what is won and not saved yet. Some browsers say only one of the two.
    It comes before everybody else who listens, so what is saved here still goes out to the linked devices. */
export const leaving = (f: () => void) => {
  addEventListener("pagehide", f, true);
  document.addEventListener("visibilitychange", () => document.hidden && f(), true);
};
/** For a card that comes by itself, as after a loss: whoever was tapping goes on for a moment, and would press a button before a word is read.
    It takes no tap and no key until there was none for 0.8 s, or it has been there for 2.5 s, and is pale until then. After a loss, what lies
    under it can still be tapped: a tap on "One step back" counts also when the card comes just then. After a win nothing is to be taken back. */
let settling = 0;
export const settle = (c: HTMLElement) => {
  const mine = ++settling,
    kinds = ["pointerdown", "pointermove", "pointerup", "keydown", "keyup"],
    /* who has pressed since the card is there */
    pressed = new Set<number>(),
    touched = (e: Event) => {
      const { pointerId: id, buttons } = e as PointerEvent;
      if (e.type === "pointerdown") pressed.add(id);
      if (e.type === "pointermove") {
        /* a mouse that only passes by */
        if (!buttons) return;
        /* a finger that was there before the card and still draws: the time begins when it is gone */
        if (!pressed.has(id)) began = performance.now();
      }
      last = performance.now();
    },
    pale = (on: boolean) => {
      c.style.pointerEvents = on ? "none" : "";
      for (const b of c.querySelectorAll<HTMLElement>("button, a")) b.style.opacity = on ? "0.45" : "";
    };
  const caught = (e: MouseEvent) => {
    const r = c.getBoundingClientRect();
    if (
      c.hidden ||
      between.level?.lost ||
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      return;
    e.stopPropagation();
    e.preventDefault();
  };
  let began = performance.now(),
    last = began;
  for (const k of kinds) addEventListener(k, touched, true);
  /* not when a finger goes up, or a game that steers with it would think it is still there */
  for (const k of ["pointerdown", "click"] as const) addEventListener(k, caught, true);
  /* a key that was held all the time presses nothing either */
  c.addEventListener("keydown", held);
  (document.activeElement as HTMLElement | null)?.blur();
  const look = () => {
    if (mine === settling && !c.hidden && performance.now() < Math.min(last + 800, began + 2500)) {
      /* "More levels, please!" comes onto the card a moment later */
      pale(true);
      return setTimeout(look, 40);
    }
    for (const k of kinds) removeEventListener(k, touched, true);
    for (const k of ["pointerdown", "click"] as const) removeEventListener(k, caught, true);
    if (mine !== settling) return;
    pale(false);
    if (!c.hidden) (c.querySelector<HTMLElement>(".go") ?? c.querySelector("button"))?.focus({ preventScroll: true });
  };
  look();
};
const held = (e: KeyboardEvent) => e.repeat && e.preventDefault();
/** Is a finger at work on this picture, or was it until a moment ago? Then a card that Back or the window brings lies under it and has to
    settle first. Whoever pressed a button since has looked up, and asked for the card. */
export const fingers = (on: HTMLElement) => {
  const down = new Set<number>();
  let last = -Infinity;
  addEventListener(
    "pointerdown",
    (e) => {
      if (e.target === on) down.add(e.pointerId);
      else last = -Infinity;
    },
    true,
  );
  for (const k of ["pointerup", "pointercancel"] as const)
    addEventListener(k, (e) => down.delete(e.pointerId) && (last = performance.now()), true);
  return () => down.size > 0 || performance.now() - last < 800;
};
export const frames = (tick: (dt: number) => void) => {
  let prev = 0;
  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - prev) / 1000 || 0);
    prev = now;
    tick(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};
