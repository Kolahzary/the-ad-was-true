// One plan for each mine from the thirteenth on, as a person would make it, and somebody who drives after it. For the test.
// "bang18,60" = to this barrel, touch it and away,
// "8,24" = drive to this cell by the best way, "hold-1,1,4" = push that way for 4 seconds, "+motor" = buy, "home" = up to the crusher, "door" = through it.
import { beside, flee, reach } from "./src/bot.ts";
import * as R from "./src/rules.ts";
export const MINE = {
  e1: "8,24 home 27,40 home +motor 18,55 8,66 home +bed 8,66 18,56 28,84 home 28,84 14,104 9,104 28,120 home +motor 28,120 28,150 door",
  e2: "6,22 11,23 home +motor 28,40 29,60 home +bed 8,60 8,80 home 27,116 home 29,63 14,24 home +motor 8,132 7,140 home +bed 27,146 31,142 14,180 home door",
  e3: "8,22 home 28,26 30,40 home +motor 18,40 home +bed 28,54 10,74 8,88 home 28,96 28,110 home +motor 8,118 8,134 28,142 home +bed 27,120 31,126 home door",
  f1: "18,24 24,24 12,24 home +blade 12,38 hold-0.3,1,6 hold-0.3,-1,6 home +blade 12,38 hold-0.3,1,6 hold-0.3,-1,5 home +motor 12,86 hold-0.3,1,6 hold-0.3,-1,4 home +motor +blade 23,98 hold0.3,1,6 home 18,140 door",
  f2: "8,24 home 28,30 home +bed 8,34 18,34 18,80 18,107 8,114 home +motor 28,34 28,120 18,136 30,140 home +motor +bed door",
  f3: "8,22 home 28,26 home 5,34 11,40 home 18,36 26,38 home +motor 28,52 home 8,62 home 28,88 home +motor 8,120 30,132 home door",
  g1: "8,22 home 28,24 home +motor 28,28 10,46 27,58 29,68 home +bed 8,100 home 18,34 29,132 24,150 home +bed door",
  g2: "7,22 home 28,26 home +motor 18,46 10,50 4,65 home +bed 18,64 10,60 5,95 home 34,80 28,55 home 18,64 18,56 home +motor 18,80 18,92 home +motor +bed door",
  g3: "7,22 10,24 home +motor 28,20 31,36 31,47 home +bed 22,47 5,47 5,58 5,80 5,102 home +motor 31,91 22,80 31,58 22,58 13,58 home +motor door",
  h1: "8,24 home 28,32 home +motor 9,46 9,62 home +bed 15,44 27,76 home 25,44 11,92 home 5,20 5,46 20,46 27,76 28,122 home +motor 33,20 33,46 31,96 8,134 home door",
  h2: "8,24 home 28,28 home +motor 5,54 home +bed 32,55 33,84 32,112 18,112 18,99 18,90 home 18,92 18,78 18,86 home +motor door",
  h3: "8,22 home 28,26 home +motor 8,44 home +blade 18,66 18,90 22,100 hold0.3,1,4 hold0.3,-1,3 home +bed 18,46 18,90 22,100 hold0.3,1,4 hold0.3,-1,4 home +motor 8,48 18,90 22,100 hold0.3,1,4 18,132 18,165 18,186 home +motor +bed door",
  i1: "8,24 home 28,30 home +motor 30,50 home +bed bang16,57 8,80 28,99 home +motor door",
  i2: "8,22 home 28,26 home +motor 18,57 11,60 11,68 25,60 25,68 home +motor +bed bang18,66 18,85 door",
  i3: "8,22 home 28,26 home +motor 8,50 home +bed bang29,61 30,82 home 8,99 bang7,107 28,128 home bang29,149 door",
  j1: "8,22 home 28,26 home +motor bang12,62 12,80 5,90 19,90 12,105 home +motor +bed 12,110 28,130 door",
  j2: "8,20 home 28,24 home +motor 28,34 home +bed 33,46 8,119 bang5,106 home 18,128 8,140 home 28,114 30,138 home +motor door",
  j3: "8,22 home 28,26 home +motor 12,45 11,51 25,51 home +bed bang18,53 7,84 home 30,100 home bang8,123 28,146 14,140 6,154 home bang25,168 25,180 31,180 25,206 door",
};
/** Drives after a plan. `off`: how far beside the way somebody steers, in radians, to and fro. */
export const follow = (m, plan, off = 0, saw = () => {}) => {
  const s = R.begin(m);
  let dark = 0;
  const go = (dx, dy) => {
      const l = Math.hypot(dx, dy) || 1,
        a = Math.atan2(dy, dx) + off * Math.sin(s.steps / 9),
        k = Math.min(1, l);
      const out = [];
      R.step(m, s, Math.cos(a) * k, Math.sin(a) * k, out);
      out.forEach(saw);
    },
    rest = () => {
      for (let i = 0; i < 500 && (s.mode === "dark" || (s.mode === "home" && R.loaded(s))); i++)
        go(R.HOME[0] - s.x, R.HOME[1] - s.y);
    },
    to = (x, y) => {
      let way = [],
        t = 0;
      for (let n = 0; n < 3000; n++) {
        if (s.mode === "done") return;
        if (s.mode === "dark") {
          dark++;
          return rest();
        }
        if (Math.hypot(x - s.x, y - s.y) < 0.9) return;
        if (t-- <= 0) {
          t = 30;
          const a = reach(m, s, [s.x, s.y]);
          let end = Math.floor(y) * R.W + Math.floor(x);
          const from = (i) => Math.hypot((i % R.W) + 0.5 - x, Math.floor(i / R.W) + 0.5 - y);
          if (!(a.d[end] < 1e9)) {
            /* as near as it gets */
            end = -1;
            a.d.forEach((d, i) => {
              if (d < 1e9 && (end < 0 || from(i) < from(end))) end = i;
            });
            if (end < 0 || Math.hypot((end % R.W) + 0.5 - s.x, Math.floor(end / R.W) + 0.5 - s.y) < 1.3) return;
          }
          way = [];
          for (let i = end; i >= 0; i = a.prev[i]) way.push([(i % R.W) + 0.5, Math.floor(i / R.W) + 0.5]);
          way.reverse();
        }
        let near = 0;
        const far = ([a, b]) => Math.hypot(a - s.x, b - s.y);
        for (let i = 0; i < Math.min(40, way.length); i++) if (far(way[i]) < far(way[near])) near = i;
        const [a, b] = way.length - near > 3 ? way[near + 2] : [x, y];
        go((a - s.x) * 9, (b - s.y) * 9);
      }
    };
  const missing = [];
  for (const w of plan.split(" ")) {
    if (w[0] === "+") {
      rest();
      if (!R.buy(m, s, w.slice(1))) missing.push(`${w} at ${Math.round(s.time)} s`);
    } else if (w === "home") {
      to(...R.HOME);
      rest();
    } else if (w === "door") {
      const x = (m.cells.indexOf(R.DOOR) % R.W) + 4.5;
      to(x, m.h - 5.5);
      for (let i = 0; i < 300 && s.mode === "down"; i++) go((x - s.x) * 9, 9);
    } else if (w.startsWith("bang")) {
      /* to the barrel, touch it, and away */
      const [x, y] = w.slice(4).split(",").map(Number),
        near = beside(reach(m, s, [s.x, s.y]).d, y * R.W + x);
      if (near < 0) {
        missing.push(`${w} at ${Math.round(s.time)} s`);
        continue;
      }
      to((near % R.W) + 0.5, Math.floor(near / R.W) + 0.5);
      for (let i = 0; i < 240 && !s.fuses.length && s.mode === "down"; i++)
        go((x + 0.5 - s.x) * 9, (y + 0.5 - s.y) * 9);
      for (let i = 0; i < 900 && s.fuses.length; i++) {
        const [a, b] = s.mode === "down" ? flee(m, s) : [0, 0];
        go(a * 9, b * 9);
      }
    } else if (w.startsWith("hold")) {
      const [x, y, t] = w.slice(4).split(",").map(Number);
      for (let i = 0; i < t * 60 && s.mode === "down"; i++) go(x * 9, y * 9);
    } else {
      const [x, y] = w.split(",").map(Number);
      to(x + 0.5, y + 0.5);
    }
    if (s.mode === "done") break;
  }
  return { s, dark, done: s.mode === "done", missing };
};
