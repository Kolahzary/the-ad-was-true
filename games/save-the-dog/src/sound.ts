// All sound is made here, no files: short effects, the running sounds (buzz, saw, fire, pen) and the music.
let AC: AudioContext | null = null,
  out: GainNode,
  mus: GainNode,
  nb: AudioBuffer,
  beat = 0,
  bar = 0;
export const sound = { muted: between.muted(), /** The bees are out: the music hurries. */ hurry: false };

const HUM: Record<string, GainNode> = {},
  LOUD: Record<string, number> = { buzz: 0.13, saw: 0.05, fire: 0.16, scratch: 0.3, wind: 0.07 },
  level: Record<string, number> = {};
const hums = (ac: AudioContext) => {
  const start = (
    name: string,
    f: number,
    q: number,
    sources: AudioScheduledSourceNode[],
    type: BiquadFilterType = "bandpass",
  ) => {
    const b = ac.createBiquadFilter(),
      v = (HUM[name] = ac.createGain());
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    v.gain.value = 0;
    for (const s of sources) {
      s.connect(b);
      s.start();
    }
    b.connect(v);
    v.connect(out);
  };
  const osc = (f: number, type: OscillatorType) => {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.value = f;
      return o;
    },
    noise = () => {
      const s = ac.createBufferSource();
      s.buffer = nb;
      s.loop = true;
      return s;
    };
  const a = osc(172, "sawtooth"),
    b = osc(181, "sawtooth"),
    wob = osc(6.5, "sine"),
    deep = ac.createGain();
  deep.gain.value = 9;
  wob.connect(deep);
  deep.connect(a.frequency);
  deep.connect(b.frequency);
  wob.start();
  start("buzz", 620, 0.9, [a, b]);
  start("saw", 2600, 3, [osc(140, "square"), noise()]);
  start("fire", 520, 0.4, [noise()], "lowpass");
  start("scratch", 3100, 1.4, [noise()]);
  start("wind", 480, 0.6, [noise()]);
};
/** Browsers only allow sound after a touch or a key, so every one of those calls this. */
export const wake = () => {
  if (AC) {
    if (AC.state === "suspended") AC.resume().catch(() => {});
    return;
  }
  try {
    AC = new AudioContext();
    out = AC.createGain();
    out.gain.value = sound.muted ? 0 : 0.5;
    const k = AC.createDynamicsCompressor();
    out.connect(k);
    k.connect(AC.destination);
    mus = AC.createGain();
    mus.gain.value = 0.3;
    mus.connect(out);
    nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const a = nb.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    hums(AC);
    beat = AC.currentTime + 0.1;
  } catch {
    AC = null;
  }
};
/** Set how loud a running sound is, 0 to 1. */
export const hum = (name: string, v: number) => {
  if (!AC || !HUM[name] || level[name] === v) return;
  level[name] = v;
  HUM[name].gain.setTargetAtTime(v * LOUD[name], AC.currentTime, 0.05);
};
export const quiet = () => {
  for (const n in HUM) hum(n, 0);
};
export const mute = (m: boolean) => {
  sound.muted = m;
  if (AC) out.gain.value = m ? 0 : 0.5;
  between.mute(m);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) AC?.suspend().catch(() => {});
  else AC?.resume().catch(() => {});
});

const tone = (f: number, d: number, type: OscillatorType = "sine", v = 0.2, to = f, w = 0, dst?: AudioNode) => {
  if (!AC || sound.muted) return;
  const o = AC.createOscillator(),
    a = AC.createGain(),
    t = AC.currentTime + Math.max(0, w);
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  a.gain.setValueAtTime(v, t);
  a.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(a);
  a.connect(dst ?? out);
  o.start(t);
  o.stop(t + d + 0.02);
};
const hiss = (d: number, v: number, f: number, q = 1, to = f, w = 0) => {
  if (!AC || sound.muted) return;
  const s = AC.createBufferSource(),
    b = AC.createBiquadFilter(),
    a = AC.createGain(),
    t = AC.currentTime + w;
  s.buffer = nb;
  s.loop = true;
  b.type = "bandpass";
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  b.frequency.exponentialRampToValueAtTime(to, t + d);
  a.gain.setValueAtTime(v, t);
  a.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(b);
  b.connect(a);
  a.connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + d);
};
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12),
  run = (ns: number[], gap: number, d: number, v: number, type: OscillatorType = "triangle") =>
    ns.forEach((n, i) => tone(midi(n), d, type, v, midi(n), i * gap));
const SOUND: Record<string, () => void> = {
  strokeLand: () => {
    tone(190, 0.12, "sine", 0.45, 85);
    hiss(0.05, 0.3, 1500, 1);
  },
  strokeRejected: () => tone(190, 0.14, "square", 0.08, 130),
  strokeCut: () => {
    hiss(0.22, 0.5, 3400, 2, 1400);
    tone(700, 0.16, "sawtooth", 0.08, 180);
  },
  heave: () => hiss(0.28, 0.22, 420, 0.8, 900),
  splash: () => {
    hiss(0.3, 0.4, 900, 0.8, 380);
    tone(420, 0.16, "sine", 0.14, 150);
  },
  caught: () => {
    tone(740, 0.16, "sawtooth", 0.12, 1180);
    tone(560, 0.34, "triangle", 0.22, 190, 0.14);
  },
  boulderLand: () => {
    tone(85, 0.22, "sine", 0.55, 38);
    hiss(0.1, 0.25, 250);
  },
  rockLoose: () => {
    hiss(0.12, 0.35, 700, 1.5, 300);
    tone(240, 0.12, "square", 0.06, 120);
  },
  fuse: () => hiss(0.7, 0.2, 6200, 2, 7600),
  blast: () => {
    hiss(0.55, 0.75, 260, 0.6, 60);
    tone(80, 0.45, "sine", 0.6, 28);
  },
  sizzle: () => hiss(0.4, 0.3, 5200, 0.8, 2600),
  burn: () => {
    hiss(0.35, 0.35, 1400, 0.7, 3200);
  },
  empty: () => {
    tone(330, 0.09, "triangle", 0.2, 250);
    tone(250, 0.14, "triangle", 0.2, 180, 0.09);
  },
  count: () => tone(midi(81), 0.1, "triangle", 0.2),
  woof: () => {
    for (const w of [0, 0.17]) {
      tone(330, 0.1, "sawtooth", 0.16, 150, w);
      hiss(0.07, 0.2, 800, 1, 500, w);
    }
  },
  win: () => run([67, 72, 76, 79, 76, 79, 84], 0.09, 0.26, 0.26),
  lose: () => run([62, 60, 57, 53], 0.16, 0.28, 0.24),
  stick: () => {
    tone(260, 0.16, "sine", 0.3, 520);
    hiss(0.08, 0.12, 700);
  },
  home: () => run([72, 79, 84], 0.08, 0.22, 0.24),
  gate: () => {
    hiss(0.3, 0.4, 500, 0.8, 200);
    tone(130, 0.25, "square", 0.1, 60);
  },
  refill: () => run([60, 67, 72], 0.06, 0.16, 0.2),
  star0: () => tone(midi(76), 0.3, "triangle", 0.25),
  star1: () => tone(midi(79), 0.3, "triangle", 0.25),
  star2: () => run([84, 88], 0.08, 0.35, 0.25),
};
const last: Record<string, number> = {};
export const play = (name: string) => {
  const n = performance.now();
  if (n - (last[name] ?? 0) < 70) return;
  last[name] = n;
  SOUND[name]?.();
};

setInterval(() => {
  if (!AC || AC.state !== "running" || document.hidden) return;
  if (beat < AC.currentTime - 0.3) beat = AC.currentTime + 0.05;
  while (beat < AC.currentTime + 0.3) {
    const w = beat - AC.currentTime,
      i = bar % 16,
      c = (bar >> 4) % 4,
      fast = sound.hurry;
    if (fast) {
      /* a low pulse and a bee that runs up and down */
      const root = [45, 45, 48, 44][c],
        n = root + 24 + [0, 1, 2, 3, 2, 1, 0, -1, 0, 3, 7, 6, 5, 4, 3, 1][i];
      tone(midi(n), 0.1, "triangle", 0.13, midi(n), w, mus);
      if (i % 4 === 0) tone(midi(root - 12), 0.2, "triangle", 0.36, midi(root - 12), w, mus);
    } else {
      /* a lazy walk on a sunny day */
      const root = [55, 52, 57, 50][c],
        third = c === 0 || c === 3 ? 4 : 3;
      if (i % 8 === 0) tone(midi(root - 12), 0.4, "triangle", 0.32, midi(root - 12), w, mus);
      if (i % 8 === 4) for (const n of [third, 7]) tone(midi(root + n), 0.12, "triangle", 0.12, midi(root + n), w, mus);
      const tune = [
        [0, 12],
        [3, 12 + third],
        [6, 19],
        [8, 16 + (third - 4)],
        [11, 14],
        [14, 12],
      ].find(([k]) => k === i);
      if (tune && bar & 16) tone(midi(root + tune[1] + 12), 0.22, "sine", 0.16, midi(root + tune[1] + 12), w, mus);
    }
    beat += fast ? 0.115 : 0.15;
    bar++;
  }
}, 100);
