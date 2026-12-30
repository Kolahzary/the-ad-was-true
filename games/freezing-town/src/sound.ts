// All sound is made here, nothing is loaded.
import { makeSound, midi } from "../../../shared/kit";
let ac: AudioContext | null = null,
  wind: GainNode,
  howl: BiquadFilterNode;
/** storm and fire (0 to 1) set the wind, the crackle and the pace of the music. */
export const snd = { storm: 0, fire: 0, playing: false };
/* a slow music box over a soft bass; in a storm the box stops and the bass beats */
const ROOT = [45, 41, 48, 43],
  TUNE = [0, 7, 12, 15, 12, 7, 14, 12, 0, 7, 12, 19, 15, 12, 7, 3],
  hot = () => snd.storm > 0.35;
const { wake, tone, hiss, run, muted } = makeSound({
  volume: 0.3,
  on: () => snd.playing,
  step: () => (hot() ? 0.17 : 0.21),
  /* the wind blows all the time, weather() says how hard */
  ready: (context, out) => {
    ac = context;
    const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
      a = noise.getChannelData(0),
      s = ac.createBufferSource();
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    s.buffer = noise;
    s.loop = true;
    howl = ac.createBiquadFilter();
    howl.type = "bandpass";
    howl.Q.value = 2.2;
    howl.frequency.value = 400;
    wind = ac.createGain();
    wind.gain.value = 0;
    s.connect(howl);
    howl.connect(wind);
    wind.connect(out);
    s.start();
  },
  note: (bar, tone) => {
    const i = bar % 16,
      r = ROOT[(bar >> 4) % 4];
    if (i % 8 === 0) tone(midi(r), 1.1, "triangle", 0.3);
    if (hot() && i % 4 === 0) tone(80, 0.18, "sine", 0.55, 42);
    if (hot() ? i % 8 === 6 : i % 2 === 0 || (bar & 32 && i % 4 === 3)) {
      let n = TUNE[i];
      if (r !== 45 && n % 12 === 3) n++;
      tone(midi(r + 24 + n), 0.5, "sine", 0.17);
      tone(midi(r + 36 + n), 0.22, "sine", 0.05);
    }
  },
});
export { wake };
const bell = (w: number, v = 0.22) => {
  for (const [k, a, d] of [
    [1, 1, 1.1],
    [2.76, 0.5, 0.6],
    [5.4, 0.25, 0.3],
  ])
    tone(620 * k, d, "sine", v * a, 616 * k, w);
};
const SOUND: Record<string, () => void> = {
  fed: () => {
    hiss(0.1, 0.4, 260, 1, 140);
    hiss(0.45, 0.32, 380, 0.6, 1300, 0.06);
    tone(90, 0.3, "triangle", 0.3, 170, 0.04);
  },
  full: () => tone(190, 0.12, "square", 0.06, 150),
  no: () => tone(210, 0.12, "square", 0.07, 150),
  tap: () => tone(500, 0.06, "sine", 0.14, 720),
  less: () => tone(620, 0.06, "sine", 0.12, 420),
  wood: () => {
    hiss(0.05, 0.22, 1300, 3, 700);
    tone(210, 0.06, "triangle", 0.12, 120);
  },
  coal: () => {
    tone(1500, 0.05, "square", 0.025, 1200);
    hiss(0.05, 0.16, 3200, 4, 2200);
  },
  got: () => {
    tone(150, 0.08, "triangle", 0.24, 100);
    tone(130, 0.09, "triangle", 0.22, 85, 0.08);
    run([79], 0, 0.14, 0.08, "sine");
  },
  bellin: () => {
    bell(0);
    bell(0.24);
    bell(0.48);
  },
  bellout: () => {
    bell(0, 0.16);
    run([72, 79], 0.1, 0.16, 0.12);
  },
  warn: () => {
    tone(196, 0.5, "sawtooth", 0.07, 185);
    tone(147, 0.7, "sawtooth", 0.08, 139, 0.45);
  },
  storm: () => hiss(1.8, 0.4, 300, 0.8, 900),
  cold: () => run([88, 86], 0.07, 0.08, 0.07, "square"),
  froze: () => {
    for (let i = 0; i < 5; i++) tone(2400 + i * 420, 0.09, "sine", 0.1, 3000 + i * 300, i * 0.035);
    hiss(0.25, 0.3, 4200, 3, 6500);
  },
  thawed: () => run([76, 80, 83, 88], 0.06, 0.16, 0.14, "sine"),
  help: () => run([67, 74], 0.08, 0.12, 0.16),
  lost: () => run([64, 60, 55], 0.2, 0.36, 0.16),
  stray: () => run([79, 76, 79, 76], 0.13, 0.12, 0.14, "sine"),
  knock: () => {
    for (const w of [0, 0.17, 0.34]) {
      tone(170, 0.07, "triangle", 0.4, 90, w);
      hiss(0.04, 0.35, 500, 2, 300, w);
    }
  },
  came: () => run([67, 71, 74, 79], 0.08, 0.16, 0.18),
  went: () => run([67, 62], 0.14, 0.2, 0.12),
  built: () => {
    for (const w of [0, 0.12, 0.24]) {
      hiss(0.04, 0.4, 1700, 4, 900, w);
      tone(330, 0.05, "triangle", 0.2, 220, w);
    }
    run([72, 76, 79], 0.07, 0.18, 0.18);
  },
  dead: () => {
    hiss(0.9, 0.4, 2600, 0.7, 400);
    tone(150, 0.7, "sine", 0.24, 50);
  },
  win: () => run([60, 64, 67, 72, 76, 79, 84], 0.11, 0.34, 0.24),
  lose: () => run([60, 57, 53, 48], 0.24, 0.5, 0.22),
};
export const play = (n: string) => SOUND[n]?.();
/** Called every frame: the wind follows the storm. */
export const weather = () => {
  if (!ac || muted()) return;
  const t = ac.currentTime,
    s = snd.playing ? snd.storm : 0;
  wind.gain.setTargetAtTime(snd.playing ? 0.025 + s * 0.3 : 0, t, 0.4);
  howl.frequency.setTargetAtTime(330 + s * 380 + Math.sin(t * 0.9) * 90 + Math.sin(t * 2.3) * 60 * s, t, 0.3);
  if (snd.playing && Math.random() < 0.02 + snd.fire * 0.09)
    hiss(0.02 + Math.random() * 0.03, 0.05 + Math.random() * 0.1, 1500 + Math.random() * 2600, 4);
};
