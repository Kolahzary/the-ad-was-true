// All sound is made here, nothing is loaded.
let AC: any,
  out: any,
  mus: any,
  noise: AudioBuffer,
  beat = 0,
  bar = 0;
const last: Record<string, number> = {};
export const snd = { muted: between.muted(), tense: 0, playing: false };
export const wake = () => {
  if (!AC) {
    try {
      AC = new ((window as any).AudioContext || (window as any).webkitAudioContext)();
      out = AC.createGain();
      out.gain.value = snd.muted ? 0 : 0.5;
      const k = AC.createDynamicsCompressor();
      out.connect(k);
      k.connect(AC.destination);
      mus = AC.createGain();
      mus.gain.value = 0.5;
      mus.connect(out);
      beat = AC.currentTime + 0.1;
    } catch {
      AC = null;
    }
  } else if (AC.state === "suspended") AC.resume().catch(() => {});
};
export const rest = (off: boolean) => {
  if (AC) (off ? AC.suspend() : AC.resume()).catch(() => {});
};
export const mute = (m: boolean) => {
  snd.muted = m;
  if (out) out.gain.value = m ? 0 : 0.5;
  between.mute(m);
};
export const tone = (f: number, d: number, type: OscillatorType = "sine", v = 0.2, to = f, w = 0, dst = out) => {
  if (!AC || snd.muted) return;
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
export const hiss = (d: number, v: number, f: number, q = 1, to = f, w = 0, dst = out) => {
  if (!AC || snd.muted) return;
  if (!noise) {
    noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const a = noise.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  const s = AC.createBufferSource(),
    b = AC.createBiquadFilter(),
    g = AC.createGain(),
    t = AC.currentTime + Math.max(0, w);
  s.buffer = noise;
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
export const once = (k: string, ms: number) => {
  const n = performance.now();
  if (n - (last[k] || 0) < ms) return false;
  last[k] = n;
  return true;
};
export const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
export const tune = (notes: number[], step = 0.09, type: OscillatorType = "triangle", v = 0.24) =>
  notes.forEach((n, i) => tone(midi(n), step * 2.2, type, v, midi(n), i * step));
/* a small marching band: drums always, the melody when things are calm, a low growl when the castle is in trouble */
const BASS = [38, 38, 41, 36, 38, 38, 43, 45],
  TUNE = [62, 0, 65, 69, 0, 69, 67, 65, 64, 0, 67, 71, 0, 72, 71, 67];
setInterval(() => {
  if (!AC || AC.state !== "running" || document.hidden || !snd.playing) return;
  if (beat < AC.currentTime - 0.3) beat = AC.currentTime + 0.05;
  while (beat < AC.currentTime + 0.25) {
    const w = beat - AC.currentTime,
      i = bar % 16,
      b = BASS[(bar >> 4) % 8];
    if (i % 8 === 0) tone(110, 0.18, "sine", 0.5, 42, w, mus);
    if (i % 8 === 4 || i === 14) hiss(0.08, 0.22, 1500, 0.8, 900, w, mus);
    if (i % 4 === 2) hiss(0.03, 0.09, 6500, 2, 6500, w, mus);
    if (i % 4 === 0 || i === 6) tone(midi(b), 0.2, "sawtooth", 0.09, midi(b), w, mus);
    if (snd.tense) {
      if (i % 2 === 0) tone(midi(b + 12), 0.09, "square", 0.04, midi(b + 12), w, mus);
    } else if (bar & 64 && TUNE[i])
      tone(midi(TUNE[i] + (bar & 16 ? 0 : 0) + b - 38), 0.17, "square", 0.045, midi(TUNE[i] + b - 38), w, mus);
    beat += snd.tense ? 0.118 : 0.132;
    bar++;
  }
}, 90);
