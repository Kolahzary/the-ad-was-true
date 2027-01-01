// The sounds. Every one is worked out here as a row of numbers, nothing is loaded.
import { t } from "../../../shared/texts";
interface Voice {
  at?: number;
  len: number;
  f: number;
  g?: number;
  v?: number;
  up?: number;
  /** Overtones: how many times higher, how strong. */
  over?: [number, number][];
  /** Under 1 it slides faster at first. */
  bend?: number;
  wob?: number;
}
interface Air {
  at?: number;
  len: number;
  lo: number;
  hi: number;
  lo2?: number;
  hi2?: number;
  v?: number;
  up?: number;
  fall?: number;
}
export const RATE = 32000;
/** Needs nothing from outside itself: it also runs in a worker, beside the picture. */
export const makeAll = (RATE: number) => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    rr = (a: number, b: number) => a + rnd() * (b - a),
    TAU = Math.PI * 2,
    OUT: Record<string, Float32Array[]> = {};
  const blank = (sec: number) => new Float32Array(Math.round(sec * RATE));
  /* one turn of a sine as a table: many times faster than working it out; slides and fades are multiplied on from step to step */
  const SIN = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) SIN[i] = Math.sin((TAU * i) / 4096);
  /* a voice that slides from f to g, with overtones [times, strength]; bend under 1 slides faster at first */
  const voice = (
    a: Float32Array,
    { at = 0, len, f, g = f, v = 1, up = 0.002, over = [[1, 1]], bend = 1, wob = 0 }: Voice,
  ) => {
    const n0 = Math.round(at * RATE),
      n = Math.min(a.length - n0, Math.round(len * RATE)),
      all = len * RATE,
      rise = up * RATE,
      out = all / 12,
      fade = Math.exp(-5.5 / all),
      K = over.length,
      mul = over.map((o) => o[0]),
      amp = over.map((o) => o[1]),
      start = rnd() * 40;
    let ph = start,
      e = v,
      fr = f,
      by = 1;
    for (let i = 0; i < n; i++) {
      if (i % 32 === 0) {
        const q = i / all,
          q2 = Math.min(1, (i + 32) / all);
        fr = f * (g / f) ** (bend === 1 ? q : q ** bend);
        by = ((f * (g / f) ** (bend === 1 ? q2 : q2 ** bend)) / fr) ** (1 / 32);
        if (wob) fr *= 1 + wob * Math.sin((i / RATE) * 34);
      }
      fr *= by;
      ph += (fr * 4096) / RATE;
      let s = 0;
      for (let k = 0; k < K; k++) s += SIN[((ph - start) * mul[k] + start) & 4095] * amp[k];
      e *= fade;
      a[n0 + i] += s * e * (i < rise ? i / rise : 1) * (n - i < out ? (n - i) / out : 1);
    }
  };
  /* noise between two pitches, both may slide */
  const air = (a: Float32Array, { at = 0, len, lo, hi, lo2 = lo, hi2 = hi, v = 1, up = 0.002, fall = 5.5 }: Air) => {
    const n0 = Math.round(at * RATE),
      n = Math.min(a.length - n0, Math.round(len * RATE)),
      all = len * RATE,
      rise = up * RATE,
      out = all / 12,
      fade = Math.exp(-fall / all);
    let l1 = 0,
      l2 = 0,
      h1 = 0,
      h2 = 0,
      kh = 0,
      kl = 0,
      e = v * 2;
    for (let i = 0; i < n; i++) {
      if (i % 32 === 0) {
        const q = i / all;
        kh = 1 - Math.exp((-TAU * hi * (hi2 / hi) ** q) / RATE);
        kl = 1 - Math.exp((-TAU * lo * (lo2 / lo) ** q) / RATE);
      }
      l1 += (rnd() * 2 - 1 - l1) * kh;
      l2 += (l1 - l2) * kh;
      h1 += (l2 - h1) * kl;
      h2 += (l2 - h1 - h2) * kl;
      e *= fade;
      a[n0 + i] += (l2 - h1 - h2) * e * (i < rise ? i / rise : 1) * (n - i < out ? (n - i) / out : 1);
    }
  };
  /* loudest point to `top`, soft clipping first */
  const done = (name: string, a: Float32Array, top: number, push = 1) => {
    let m = 0;
    for (const x of a) m = Math.max(m, Math.abs(x));
    for (let i = 0; i < a.length; i++) a[i] = Math.tanh((a[i] / m) * push) * (top / Math.tanh(push));
    (OUT[name] ??= []).push(a);
  };
  const times = (n: number, f: (i: number) => void) => {
    for (let i = 0; i < n; i++) f(i);
  };
  /* shots: a short soft thump and a breath of noise, never twice the same */
  times(5, () => {
    const a = blank(0.13),
      p = rr(0.9, 1.12);
    voice(a, {
      len: 0.1,
      f: 640 * p,
      g: 190 * p,
      bend: 0.55,
      over: [
        [1, 1],
        [1.5, 0.3],
      ],
    });
    air(a, { len: rr(0.045, 0.07), lo: 600, hi: 2600 * p, hi2: 900, v: 2.2 });
    done("shot", a, 0.8, 1.6);
  });
  /* the better gun: shorter, brighter, with a ring in it */
  times(5, () => {
    const a = blank(0.16),
      p = rr(0.93, 1.08);
    voice(a, {
      len: 0.13,
      f: 1080 * p,
      g: 300 * p,
      bend: 0.5,
      over: [
        [1, 0.8],
        [2.02, 0.3],
      ],
    });
    voice(a, { len: 0.09, f: 380 * p, g: 130, v: 0.9 });
    air(a, { len: 0.035, lo: 900, hi: 3800, v: 0.7 });
    done("shot2", a, 0.8, 1.5);
  });
  /* one of the horde falls: a dull pat and a breath */
  times(5, () => {
    const a = blank(0.22),
      p = rr(0.8, 1.25);
    voice(a, { len: 0.1, f: 330 * p, g: 120 * p, v: 0.6 });
    air(a, { len: 0.2, lo: 300, hi: 1300 * p, hi2: 500, v: 1.8, up: 0.01 });
    done("fall", a, 0.7, 1.3);
  });
  /* a shot on the glass */
  times(5, () => {
    const a = blank(0.2),
      p = rr(0.88, 1.14);
    for (const [k, v, d] of [
      [1, 1, 0.16],
      [1.62, 0.55, 0.1],
      [2.41, 0.3, 0.07],
    ])
      voice(a, { len: d, f: 1450 * p * k, g: 1430 * p * k, v });
    air(a, { len: 0.02, lo: 1200, hi: 5000, v: 0.5 });
    done("glass", a, 0.6);
  });
  /* a screw gives way */
  {
    const a = blank(0.55);
    for (const [k, v, d] of [
      [1, 1, 0.5],
      [2.71, 0.5, 0.3],
      [5.15, 0.22, 0.16],
    ])
      voice(a, { len: d, f: 760 * k, g: 748 * k, v, wob: 0.004 });
    air(a, { len: 0.05, lo: 600, hi: 4200, v: 1 });
    voice(a, { len: 0.08, f: 300, g: 120, v: 0.8 });
    done("screw", a, 0.7);
  }
  /* the tank opens: glass, then the water, then bubbles */
  {
    const a = blank(1.7);
    air(a, { len: 0.12, lo: 700, hi: 6000, v: 1.3 });
    voice(a, { len: 0.16, f: 260, g: 80, v: 1.2 });
    times(34, (i) =>
      voice(a, {
        at: 0.01 + rnd() ** 1.8 * 0.5,
        len: rr(0.05, 0.2),
        f: rr(1700, 5200),
        v: rr(0.1, 0.32) * (1 - i / 60),
        up: 0.001,
      }),
    );
    air(a, { at: 0.05, len: 1.55, lo: 260, hi: 1900, hi2: 700, v: 1.25, up: 0.09, fall: 3.6 });
    times(30, () => {
      const f = rr(320, 900);
      voice(a, { at: rr(0.15, 1.35), len: rr(0.04, 0.09), f, g: f * rr(1.4, 2.1), v: rr(0.1, 0.24), up: 0.006 });
    });
    done("open", a, 0.9, 1.3);
  }
  /* a hero: three warm notes upwards */
  const horn = (a: Float32Array, at: number, midi: number, len: number, v: number) => {
    const f = 440 * 2 ** ((midi - 69) / 12);
    for (const d of [0.997, 1.003])
      voice(a, {
        at,
        len,
        f: f * d,
        v: v / 2,
        up: 0.02,
        over: [
          [1, 1],
          [2, 0.5],
          [3, 0.3],
          [4, 0.14],
          [5, 0.07],
        ],
      });
  };
  {
    const a = blank(1.1);
    [
      [0, 62],
      [0.1, 66],
      [0.2, 69],
      [0.2, 74],
    ].forEach(([t, m]) => horn(a, t, m, 0.85, 0.5));
    done("hero", a, 0.7, 1.2);
  }
  /* one more: a small wooden bell, its pitch climbs with the row */
  {
    const a = blank(0.34);
    voice(a, {
      len: 0.32,
      f: 587,
      v: 1,
      up: 0.003,
      over: [
        [1, 1],
        [2, 0.18],
      ],
    });
    voice(a, { len: 0.12, f: 587 * 3.93, v: 0.22 });
    voice(a, { len: 0.05, f: 300, g: 190, v: 0.5 });
    done("plus", a, 0.7);
  }
  /* steps of the big ones: heard as a knock on a small speaker, felt as a blow on a good one */
  times(3, () => {
    const a = blank(0.4),
      p = rr(0.92, 1.08);
    voice(a, { len: 0.36, f: 140 * p, g: 52, v: 0.9, bend: 0.5 });
    voice(a, {
      len: 0.13,
      f: 520 * p,
      g: 210,
      v: 0.8,
      over: [
        [1, 1],
        [1.6, 0.3],
      ],
    });
    air(a, { len: 0.22, lo: 200, hi: 1500, hi2: 400, v: 2 });
    done("step", a, 0.85, 1.7);
  });
  times(2, (i) => {
    const a = blank(0.4);
    for (const [k, v] of [
      [1, 1],
      [1.47, 0.7],
      [2.09, 0.5],
      [3.3, 0.25],
    ])
      voice(a, { len: 0.3, f: (520 + i * 60) * k, v, up: 0.001 });
    air(a, { len: 0.05, lo: 500, hi: 3000, v: 0.8 });
    done("iron", a, 0.6);
  });
  /* a big one bursts */
  const boom = (len: number, deep: number) => {
    const a = blank(len);
    air(a, { len, lo: 45, hi: 3200, hi2: 180, v: 1.5, fall: 5 });
    voice(a, { len: len * 0.8, f: deep * 2.6, g: deep * 0.6, v: 1.3, bend: 0.4 });
    voice(a, { len: 0.22, f: 420, g: 110, v: 0.9, bend: 0.5 });
    times(22, () =>
      air(a, {
        at: 0.05 + rnd() ** 1.5 * len * 0.6,
        len: rr(0.02, 0.06),
        lo: 400,
        hi: rr(1200, 3600),
        v: rr(0.3, 0.8),
      }),
    );
    return a;
  };
  done("burst", boom(1.1, 60), 0.95, 2);
  {
    const a = boom(2.2, 50),
      b = boom(1.4, 44),
      n = Math.round(0.42 * RATE);
    for (let i = 0; i < b.length && i + n < a.length; i++) a[i + n] += b[i] * 0.8;
    done("down", a, 0.95, 2);
  }
  /* the better gun is there: two clacks and a tone that rises */
  {
    const a = blank(0.9);
    for (const at of [0, 0.13]) {
      air(a, { at, len: 0.05, lo: 700, hi: 4200, v: 1.2 });
      voice(a, { at, len: 0.07, f: 520, g: 240, v: 0.8 });
    }
    voice(a, {
      at: 0.2,
      len: 0.65,
      f: 330,
      g: 1320,
      v: 0.7,
      up: 0.05,
      bend: 0.6,
      over: [
        [1, 1],
        [2, 0.35],
        [3, 0.12],
      ],
    });
    done("gun", a, 0.75, 1.2);
  }
  /* one of ours is caught */
  times(3, () => {
    const a = blank(0.24),
      p = rr(0.9, 1.15);
    voice(a, {
      len: 0.2,
      f: 330 * p,
      g: 130 * p,
      v: 0.9,
      over: [
        [1, 1],
        [2, 0.45],
        [3, 0.25],
      ],
      wob: 0.05,
    });
    air(a, { len: 0.09, lo: 250, hi: 1500, v: 0.9 });
    done("bite", a, 0.75, 1.3);
  });
  /* the one blow: air that is cut, then the road shakes */
  {
    const a = blank(1.9);
    air(a, { len: 0.24, lo: 240, hi: 700, lo2: 700, hi2: 2600, v: 0.7, up: 0.16, fall: 1 });
    const b = boom(1.6, 46),
      n = Math.round(0.16 * RATE);
    for (let i = 0; i < b.length && i + n < a.length; i++) a[i + n] += b[i];
    done("blow", a, 0.98, 2.2);
  }
  {
    const a = blank(2.3);
    [
      [0, 62],
      [0.13, 66],
      [0.26, 69],
      [0.42, 74],
      [0.42, 69],
      [0.42, 66],
      [0.8, 76],
      [0.8, 73],
      [1.02, 78],
      [1.02, 74],
      [1.02, 69],
      [1.02, 62],
    ].forEach(([t, m]) => horn(a, t, m, t < 1 ? 0.6 : 1.25, 0.45));
    done("won", a, 0.8, 1.3);
  }
  {
    const a = blank(1.7);
    [
      [0, 62],
      [0.3, 60],
      [0.6, 57],
      [0.6, 53],
    ].forEach(([t, m]) => horn(a, t, m, t < 0.6 ? 0.5 : 1.0, 0.5));
    done("lost", a, 0.65, 1.1);
  }
  /* a shot into the boards, and the boards when they give way */
  times(3, () => {
    const a = blank(0.12),
      p = rr(0.88, 1.15);
    voice(a, {
      len: 0.1,
      f: 410 * p,
      g: 250 * p,
      v: 1,
      over: [
        [1, 1],
        [2.7, 0.35],
      ],
    });
    air(a, { len: 0.03, lo: 500, hi: 2600, v: 0.9 });
    done("knock", a, 0.6, 1.2);
  });
  {
    const a = boom(1.5, 58);
    times(16, () => {
      const at = rnd() ** 1.6 * 0.7,
        p = rr(0.6, 1.5);
      voice(a, {
        at,
        len: rr(0.05, 0.14),
        f: 420 * p,
        g: 230 * p,
        v: rr(0.3, 0.9),
        over: [
          [1, 1],
          [2.7, 0.4],
        ],
      });
      air(a, { at, len: 0.04, lo: 700, hi: 4200, v: 0.8 });
    });
    done("crash", a, 0.95, 1.9);
  }
  /* the big drum */
  times(2, (i) => {
    const a = blank(0.5);
    voice(a, {
      len: 0.46,
      f: 175 - i * 12,
      g: 88,
      v: 1,
      bend: 0.4,
      over: [
        [1, 1],
        [1.59, 0.45],
        [2.3, 0.2],
      ],
    });
    air(a, { len: 0.05, lo: 300, hi: 2200, v: 1.2 });
    done("drum", a, 0.85, 1.6);
  });
  /* a red plate: two steps down */
  {
    const a = blank(0.5);
    [
      [0, 311],
      [0.12, 220],
    ].forEach(([at, f]) =>
      voice(a, {
        at,
        len: 0.3,
        f,
        g: f * 0.94,
        v: 0.8,
        up: 0.004,
        over: [
          [1, 1],
          [2, 0.4],
          [3, 0.25],
        ],
      }),
    );
    done("minus", a, 0.7, 1.2);
  }
  /* a bomb flies */
  {
    const a = blank(0.5);
    air(a, { len: 0.46, lo: 400, hi: 900, lo2: 900, hi2: 2600, v: 1, up: 0.2, fall: 2 });
    done("throw", a, 0.5);
  }
  /* the quick ones: a rough shout from many throats */
  {
    const a = blank(1);
    times(9, () =>
      voice(a, {
        at: rnd() * 0.25,
        len: rr(0.45, 0.7),
        f: rr(170, 300),
        g: rr(110, 170),
        v: 0.4,
        up: 0.05,
        wob: 0.09,
        over: [
          [1, 1],
          [2, 0.8],
          [3, 0.6],
          [4, 0.4],
          [5, 0.3],
        ],
      }),
    );
    air(a, { len: 0.8, lo: 400, hi: 1800, v: 0.7, up: 0.1, fall: 3 });
    done("shout", a, 0.75, 1.8);
  }
  /* the horde: many low throats, a loop without a seam (every pitch fits into it a whole number of times) */
  {
    const L = 4,
      n = L * RATE,
      a = new Float32Array(n),
      W = 512,
      tab = new Float32Array(W);
    for (let v = 0; v < 18; v++) {
      const base = Math.round(rr(78, 165) * L),
        mouth = rr(380, 820);
      tab.fill(0);
      for (let k = 1; k < 14; k++) {
        const f = (base / L) * k,
          s = Math.exp(-(((f - mouth) / 170) ** 2)) + 0.35 * Math.exp(-(((f - mouth * 2.3) / 260) ** 2)) + 0.12 / k;
        for (let i = 0; i < W; i++) tab[i] += Math.sin((TAU * k * i) / W + k * k) * s;
      }
      const slow = 1 + ((rnd() * 5) | 0),
        p = rr(0, TAU),
        bend = 0.7 + rnd() * 1.6,
        sl2 = 1 + ((rnd() * 3) | 0);
      for (let i = 0; i < n; i++) {
        const q = i / n,
          e = Math.max(0, Math.sin(TAU * slow * q + p)) ** 2,
          x = q * base * 1 + (bend / 1) * Math.sin(TAU * sl2 * q + p);
        a[i] += tab[((x - Math.floor(x)) * W) & (W - 1)] * e;
      }
    }
    let l = 0,
      h = 0;
    const w = new Float32Array(n + 3000);
    for (let i = -4000; i < w.length; i++) {
      l += (rnd() * 2 - 1 - l) * 0.13;
      h += (l - h) * 0.03;
      if (i >= 0) w[i] = l - h;
    }
    /* what comes after the end leads into the beginning */ for (let i = 0; i < 3000; i++)
      w[i] = w[i] * Math.sqrt(i / 3000) + w[n + i] * Math.sqrt(1 - i / 3000);
    for (let i = 0; i < n; i++) a[i] += w[i] * 1.1;
    done("horde", a, 0.7, 1.5);
  }
  /* the bow: the string snaps back, the arrow hisses away */
  times(5, () => {
    const a = blank(0.3),
      p = rr(0.9, 1.12);
    voice(a, {
      len: 0.16,
      f: 210 * p,
      g: 150 * p,
      v: 1,
      over: [
        [1, 1],
        [2.02, 0.6],
        [3.1, 0.35],
        [4.3, 0.15],
      ],
      wob: 0.02,
    });
    air(a, { len: 0.03, lo: 900, hi: 4200, v: 0.9 });
    air(a, { at: 0.03, len: 0.22, lo: 1500, hi: 5200, lo2: 900, hi2: 2600, v: 0.55, up: 0.02 });
    done("bow", a, 0.7, 1.3);
  });
  /* an arrow in cloth and leather, and somebody goes down */
  times(5, () => {
    const a = blank(0.34),
      p = rr(0.85, 1.15);
    voice(a, { len: 0.07, f: 260 * p, g: 90 * p, v: 1.1 });
    air(a, { len: 0.045, lo: 350, hi: 2300, v: 1.2 });
    voice(a, { at: 0.13, len: 0.12, f: 120 * p, g: 62, v: 0.8 });
    air(a, { at: 0.13, len: 0.16, lo: 160, hi: 900 * p, v: 0.9, up: 0.01 });
    done("hit", a, 0.7, 1.3);
  });
  /* a coin */
  times(4, (i) => {
    const a = blank(0.5),
      p = [1, 1.06, 0.95, 1.12][i];
    for (const [k, v, d] of [
      [1, 1, 0.42],
      [1.51, 0.55, 0.3],
      [2.76, 0.4, 0.18],
      [4.1, 0.16, 0.09],
    ])
      voice(a, { len: d, f: 2050 * p * k, v });
    for (const [k, v, d] of [
      [1, 0.7, 0.3],
      [2.76, 0.25, 0.14],
    ])
      voice(a, { at: 0.055, len: d, f: 2740 * p * k, v });
    air(a, { len: 0.012, lo: 2500, hi: 7000, v: 0.6 });
    done("coin", a, 0.5);
  });
  /* a stake shoots into the ground */
  times(5, () => {
    const a = blank(0.24),
      p = rr(0.86, 1.16);
    air(a, { len: 0.06, lo: 700, hi: 3200, v: 0.5, up: 0.02 });
    voice(a, {
      at: 0.04,
      len: 0.11,
      f: 330 * p,
      g: 205 * p,
      v: 1,
      over: [
        [1, 1],
        [2.4, 0.5],
        [4.2, 0.2],
      ],
    });
    voice(a, { at: 0.04, len: 0.15, f: 130 * p, g: 70, v: 0.9 });
    air(a, { at: 0.04, len: 0.05, lo: 300, hi: 1800, v: 1 });
    done("stake", a, 0.8, 1.4);
  });
  {
    const a = blank(0.5);
    times(4, (i) => {
      voice(a, {
        at: i * 0.055,
        len: 0.12,
        f: 300 - i * 25,
        g: 170,
        v: 0.7,
        over: [
          [1, 1],
          [2.4, 0.4],
        ],
      });
      air(a, { at: i * 0.055, len: 0.05, lo: 250, hi: 1500, v: 0.7 });
    });
    voice(a, { at: 0.18, len: 0.3, f: 105, g: 55, v: 1.2 });
    done("thud", a, 0.8, 1.4);
  }
  /* the dragon: breath in, then fire that rolls */
  {
    const a = blank(2.3);
    air(a, { len: 0.3, lo: 200, hi: 900, hi2: 2600, v: 0.5, up: 0.2, fall: 1 });
    voice(a, {
      at: 0.12,
      len: 1.1,
      f: 92,
      g: 58,
      v: 1,
      up: 0.1,
      over: [
        [1, 1],
        [1.51, 0.6],
        [2.03, 0.5],
        [3.1, 0.3],
      ],
      wob: 0.09,
    });
    air(a, { at: 0.2, len: 2, lo: 110, hi: 2600, hi2: 700, v: 2.2, up: 0.12, fall: 3 });
    times(40, () => air(a, { at: rr(0.25, 1.9), len: rr(0.02, 0.07), lo: 500, hi: 3600, v: rr(0.3, 1.1) }));
    done("fire", a, 0.95, 1.8);
  }
  {
    const a = blank(0.6);
    for (const [t, f] of [
      [0, 1480],
      [0.06, 1980],
      [0.12, 2640],
    ])
      for (const [k, v, d] of [
        [1, 1, 0.3],
        [2.76, 0.3, 0.12],
      ])
        voice(a, { at: t, len: d, f: f * k, v });
    voice(a, { len: 0.14, f: 180, g: 80, v: 1.4 });
    done("buy", a, 0.6);
  }
  /* two become one: a rising run of bells over a warm fifth */
  {
    const a = blank(1.5);
    for (const [t, m] of [
      [0, 67],
      [0.09, 71],
      [0.18, 74],
      [0.27, 79],
      [0.38, 83],
    ]) {
      const f = 440 * 2 ** ((m - 69) / 12);
      for (const [k, v, d] of [
        [1, 0.8, 0.9],
        [2.01, 0.35, 0.6],
        [2.76, 0.2, 0.3],
      ])
        voice(a, { at: t, len: d, f: f * k, v, up: 0.004 });
    }
    horn(a, 0.36, 67, 1.0, 0.7);
    horn(a, 0.36, 74, 1.0, 0.55);
    air(a, { len: 0.5, lo: 900, hi: 2200, lo2: 2600, hi2: 7000, v: 0.4, up: 0.35, fall: 2 });
    done("rise", a, 0.8, 1.2);
  }
  times(3, () => {
    const a = blank(0.5),
      p = rr(0.88, 1.12);
    voice(a, { len: 0.2, f: 150 * p, g: 48, v: 1.3 });
    air(a, { len: 0.4, lo: 140, hi: 2200 * p, hi2: 500, v: 1.6, up: 0.004 });
    done("pop", a, 0.8, 1.6);
  });
  {
    const a = blank(0.24);
    voice(a, {
      len: 0.09,
      f: 210,
      g: 150,
      v: 1,
      over: [
        [1, 1],
        [2.4, 0.4],
      ],
    });
    voice(a, {
      at: 0.1,
      len: 0.11,
      f: 170,
      g: 110,
      v: 1,
      over: [
        [1, 1],
        [2.4, 0.4],
      ],
    });
    done("no", a, 0.6);
  }
  /* water on a fire */
  {
    const a = blank(0.55);
    air(a, { len: 0.55, lo: 2400, hi: 9000, lo2: 1500, hi2: 5200, v: 1.6, up: 0.015, fall: 4.5 });
    done("hiss", a, 0.55);
  }
  return OUT;
};
/* ---------- in the page ---------- */
type How = { gap?: number; rate?: number; pan?: number; late?: number };
let ac: AudioContext | undefined,
  out: GainNode,
  murmur: GainNode,
  soft: BiquadFilterNode,
  raw: Record<string, Float32Array[]> | undefined,
  buf: Record<string, AudioBuffer[]> | undefined,
  making = false,
  quiet = between.muted();
const last: Record<string, number> = {},
  LOUD = 0.62;
/** Once both are there, the numbers and the thing that plays them. */
const fill = () => {
  if (!ac || !raw || buf) return;
  const c = ac;
  buf = {};
  for (const k in raw)
    buf[k] = raw[k].map((a) => {
      const b = c.createBuffer(1, a.length, RATE);
      b.getChannelData(0).set(a);
      return b;
    });
  const s = c.createBufferSource();
  s.buffer = buf.horde[0];
  s.loop = true;
  s.connect(soft);
  s.start();
};
/** Begins to work the sounds out, beside the picture where that is possible. Until they are there it is silent. */
export const prepare = () => {
  if (making) return;
  making = true;
  const here = () => {
    raw = makeAll(RATE);
    fill();
  };
  try {
    const url = URL.createObjectURL(new Blob([`postMessage((${makeAll})(${RATE}))`], { type: "text/javascript" })),
      w = new Worker(url);
    w.onmessage = (e) => {
      raw = e.data;
      w.terminate();
      URL.revokeObjectURL(url);
      fill();
    };
    w.onerror = () => setTimeout(here, 0);
  } catch {
    setTimeout(here, 0);
  }
};
/** With the first touch: before it no browser allows sound. */
export const wake = () => {
  if (ac) {
    if (ac.state !== "running") ac.resume().catch(() => {});
    return;
  }
  try {
    /* the second name is for iPhones before 2021 */
    ac = new (window.AudioContext ?? (window as any).webkitAudioContext)() as AudioContext;
  } catch {
    return;
  }
  prepare();
  out = ac.createGain();
  out.gain.value = quiet ? 0 : LOUD;
  const c = ac.createDynamicsCompressor(),
    cap = ac.createDynamicsCompressor();
  c.threshold.value = -20;
  c.ratio.value = 5;
  c.knee.value = 12;
  c.attack.value = 0.004;
  c.release.value = 0.16;
  cap.threshold.value = -3;
  cap.ratio.value = 20;
  cap.knee.value = 0;
  cap.attack.value = 0.001;
  cap.release.value = 0.06;
  out.connect(c).connect(cap).connect(ac.destination);
  soft = ac.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 500;
  murmur = ac.createGain();
  murmur.gain.value = 0;
  soft.connect(murmur).connect(out);
  fill();
};
/** Plays one of the kinds of `name`: v how loud, gap the shortest time between two (seconds), rate its pitch, pan left -1 to right 1. */
export const play = (name: string, v = 1, { gap = 0, rate = 1, pan = 0, late = 0 }: How = {}) => {
  if (!ac || !buf || quiet || ac.state !== "running") return;
  const t = ac.currentTime + late;
  if (t - (last[name] ?? -9) < gap) return;
  last[name] = t;
  const all = buf[name],
    s = ac.createBufferSource(),
    g = ac.createGain();
  s.buffer = all[(Math.random() * all.length) | 0];
  s.playbackRate.value = rate;
  g.gain.value = v;
  let end: AudioNode = s.connect(g);
  if (pan && ac.createStereoPanner) {
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-0.7, Math.min(0.7, pan));
    end = g.connect(p);
  }
  end.connect(out);
  s.start(t);
};
/** How near the horde is, 0 to 1. */
export const horde = (near: number) => {
  if (!ac) return;
  murmur.gain.setTargetAtTime(0.012 + 0.13 * near ** 2, ac.currentTime, 0.25);
  soft.frequency.setTargetAtTime(380 + 1300 * near, ac.currentTime, 0.25);
};
export const hush = (t = 0.3) => ac && murmur.gain.setTargetAtTime(0, ac.currentTime, t);
const paint = () => {
  for (const b of document.querySelectorAll(".snd")) {
    b.classList.toggle("off", quiet);
    b.setAttribute("aria-label", quiet ? t("Turn sound on") : t("Turn sound off"));
  }
};
/** The sound buttons, and quiet while the page is put away. */
export const buttons = () => {
  for (const b of document.querySelectorAll<HTMLElement>(".snd"))
    b.onclick = () => {
      quiet = !quiet;
      wake();
      paint();
      between.mute(quiet);
      if (ac) out.gain.setTargetAtTime(quiet ? 0 : LOUD, ac.currentTime, 0.02);
    };
  paint();
  document.addEventListener("visibilitychange", () => {
    if (!ac) return;
    (document.hidden ? ac.suspend() : ac.resume()).catch(() => {});
  });
};
/** Whether it can be heard, for the tests. */
export const state = () => ({ quiet, ready: !!buf, kinds: raw ? Object.keys(raw).length : 0, runs: ac?.state });
