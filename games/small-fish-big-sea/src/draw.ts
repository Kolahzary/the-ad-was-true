// Fish, rocks, and light from above.
import { C, box, curve, done, line, oval, poly, spot, type G } from "./brush.ts";
import { cell, cloud, type Fish, type Sea } from "./sea.ts";
/** Everything is drawn 100 long and looks to the right; r is half of the height, as a share of that. */
type Look = { t: number; mouth: number; mood: "calm" | "angry" | "scared" | "sleep" | "yuck" | "glad"; swim: number };
interface Kind {
  body: string;
  belly: string;
  fin: string;
  mark?: string;
}
const COLOURS: Record<number, Kind> = {
  1: { body: "#ffd23f", belly: "#fff0a8", fin: "#ff9a3d" },
  2: { body: "#ff8f6b", belly: "#ffd9c4", fin: "#e5484d", mark: "#fff" },
  3: { body: "#6fc98a", belly: "#d9f2c4", fin: "#2f8f6a", mark: "#4aa86f" },
  4: { body: "#7f8fe0", belly: "#d6dcff", fin: "#4a55b5", mark: "#5f6fd0" },
  5: { body: "#b06fc9", belly: "#ecd0f2", fin: "#7a3f9a", mark: "#9550b0" },
  6: { body: "#7d8fa8", belly: "#e8eef6", fin: "#56677f" },
};
const eye = (g: G, x: number, y: number, r: number, o: Look) => {
  if (o.mood === "sleep") return curve(g, `M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}`, 0, 0, null, 4);
  if (o.mood === "glad") return curve(g, `M${x - r} ${y + 2}Q${x} ${y - r} ${x + r} ${y + 2}`, 0, 0, null, 4);
  const k = o.mood === "scared" ? 1.25 : 1;
  oval(g, x, y, r * k);
  done(g, "#fff", 3.4);
  oval(g, x + r * 0.32, y + (o.mood === "yuck" ? r * 0.3 : 0), r * (o.mood === "scared" ? 0.38 : 0.52));
  done(g, C.ink, 0);
  oval(g, x + r * 0.5, y - r * 0.25, r * 0.16);
  done(g, "#fff", 0);
};
/** A fish: high or long, with teeth if it hunts. */
const body = (g: G, c: Kind, o: Look, high: number, teeth: boolean) => {
  const wag = Math.sin(o.t * 9) * 10 * o.swim,
    m = o.mouth;
  /* the tail */
  g.save();
  g.translate(-34, 0);
  g.scale(1 - Math.abs(wag) * 0.012, 1);
  curve(g, `M6 -6Q-10 -8 -22 ${-high * 0.9}Q-16 0 -22 ${high * 0.9}Q-10 8 6 6Z`, 0, wag * 0.35, c.fin, 5);
  g.restore();
  /* fins above and below */
  curve(g, `M-16 ${-high * 0.75}Q-6 ${-high * 1.55} 16 ${-high * 1.3}Q10 ${-high} 14 ${-high * 0.7}Z`, 0, 0, c.fin, 5);
  curve(g, `M-6 ${high * 0.75}Q-6 ${high * 1.45} -18 ${high * 1.4}Q-16 ${high} -18 ${high * 0.6}Z`, 0, 0, c.fin, 5);
  /* the body, with a mouth that opens */
  const jaw = m * high * 0.55,
    d = `M-38 0Q-30 ${-high} 6 ${-high}Q34 ${-high} 48 ${-6 - jaw}L${32 - m * 4} ${2}L46 ${6 + jaw}Q32 ${high} 4 ${high}Q-30 ${high} -38 0Z`;
  curve(g, d, 0, 0, c.body, 0);
  g.save();
  g.clip(new Path2D(d));
  curve(g, `M-40 ${high * 0.35}Q0 ${high * 0.75} 50 ${high * 0.2}L50 60L-40 60Z`, 0, 0, c.belly, 0);
  if (c.mark)
    for (const x of [-22, -6])
      curve(
        g,
        `M${x} ${-high}Q${x + 9} 0 ${x} ${high}L${x + 7} ${high}Q${x + 16} 0 ${x + 7} ${-high}Z`,
        0,
        0,
        c.mark,
        0,
      );
  curve(g, `M-20 ${-high * 0.72}Q4 ${-high * 0.95} 24 ${-high * 0.66}`, 0, 0, null, 5, "rgba(255,255,255,.45)");
  if (m > 0.05) curve(g, `M52 ${-6 - jaw}L${32 - m * 4} 2L50 ${6 + jaw}Z`, 0, 0, "#7a2338", 0);
  g.restore();
  curve(g, d, 0, 0, null, 5);
  if (teeth) {
    g.fillStyle = "#fff";
    for (let i = 0; i < 4; i++) {
      const k = i / 4,
        x = 46 - k * (13 + m * 3),
        up = -6 - jaw + k * (8 + jaw);
      poly(g, [x, up, x - 5, up + 2, x - 3.5, up + 8 - i]);
      g.fill();
      const lo = 6 + jaw - k * (4 + jaw);
      if (m > 0.2) (poly(g, [x - 1, lo, x - 6, lo - 1, x - 4, lo - 7 + i]), g.fill());
    }
  }
  curve(g, "M-4 2Q-16 2 -20 12Q-8 14 -2 8Z", 0, wag * 0.2, c.fin, 4);
};
const zzz = (g: G, t: number) => {
  g.fillStyle = "#fff";
  g.font = "400 22px 'Luckiest Guy'";
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.4 + i / 3) % 1;
    g.globalAlpha = 1 - k;
    g.fillText("z", 34 + k * 26, -34 - k * 40);
  }
  g.globalAlpha = 1;
};
/** Somebody to be eaten, or to be afraid of. */
export const other = (g: G, f: { kind: Fish["kind"]; size: number; boss: boolean }, o: Look, foe = false) => {
  if (f.kind === "spike") {
    /* thorns in front, on the whole head and back */
    g.fillStyle = C.ink;
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.27;
      poly(g, [
        8 + Math.cos(a) * 58,
        Math.sin(a) * 50,
        8 + Math.cos(a - 0.1) * 34,
        Math.sin(a - 0.1) * 30,
        8 + Math.cos(a + 0.1) * 34,
        Math.sin(a + 0.1) * 30,
      ]);
      done(g, "#ff5a5f", 4);
    }
    body(g, { body: "#8a6fd0", belly: "#ffb3c4", fin: "#ffb3c4" }, { ...o, mouth: 0 }, 27, false);
    eye(g, 20, -8, 10, o);
    line(g, [10, -22, 28, -18], C.ink, 5);
    return;
  }
  if (f.kind === "shark") {
    const c = COLOURS[6];
    body(g, c, o, 23, true);
    curve(g, "M-8 -20Q-6 -44 12 -44Q8 -30 14 -20Z", 0, 0, c.body, 5);
    for (const x of [-2, 4, 10]) curve(g, `M${x} -7Q${x - 5} 0 ${x} 8`, 0, 0, null, 3);
    eye(g, 26, -8, 6.5, o);
    if (o.mood === "sleep") zzz(g, o.t);
    return;
  }
  const c = COLOURS[f.size],
    hunt = f.kind === "hunter";
  body(
    g,
    hunt ? { ...c, mark: undefined } : c,
    o,
    hunt ? [0, 22, 25, 25, 27, 29][f.size] : [0, 24, 26, 26, 24, 24][f.size],
    hunt,
  );
  if (hunt && f.boss) {
    /* the one with the name has a scar and a tuft */
    curve(g, "M-14 -14L-4 -4M-14 -5L-6 -13", 0, 0, null, 3.4);
    curve(g, "M4 -26Q2 -40 12 -42Q10 -34 18 -38Q14 -30 20 -26Z", 0, 0, c.fin, 4);
  }
  eye(g, 19, -9, hunt ? 9.5 : 10.5, o);
  /* whoever can eat you has brows like that */
  if (foe && o.mood !== "sleep") line(g, [7, -23, 29, -15], C.ink, 6.5);
};
/** You: orange-pink, with a fin like a quiff. */
export const you = (g: G, o: Look, size: number) => {
  const c = { body: "#ff6fa3", belly: "#ffd6e4", fin: "#ffc928" };
  body(g, c, o, 27, false);
  curve(g, "M2 -26Q-2 -46 16 -50Q12 -40 24 -42Q18 -34 22 -24Z", 0, 0, "#ffc928", 5);
  eye(g, 18, -8, 12, o);
  if (o.mood !== "scared") {
    oval(g, 10, 8, 5.5, 3.4);
    g.fillStyle = "#ff4d86";
    g.fill();
  }
  if (size >= 5) curve(g, "M6 -47L8 -60L15 -52L21 -62L26 -51L34 -57L32 -42Z", -4, 2, "#ffd94d", 4);
};
export const bug = (g: G, t: number) => {
  /* a shrimp */
  g.save();
  g.rotate(Math.sin(t * 3) * 0.2);
  curve(g, "M10 -5Q0 -12 -8 -5Q-13 2 -7 8L-3 5Q-6 1 -3 -1Q3 -4 9 1Z", 0, 0, "#ff9e8a", 2.4);
  for (const x of [-4, 0, 4]) line(g, [x, -1, x - 1 + Math.sin(t * 8 + x) * 1.5, 5], C.ink, 1.5);
  curve(g, "M9 -4Q15 -10 17 -6M9 -3Q15 -4 18 0", 0, 0, null, 1.4);
  oval(g, 7, -4, 1.4);
  done(g, C.ink, 0);
  g.restore();
};
export const jelly = (g: G, t: number, r: number) => {
  const k = 1 + Math.sin(t * 3) * 0.08;
  for (let i = -2; i <= 2; i++)
    curve(
      g,
      `M${i * r * 0.32} 0Q${i * r * 0.32 + Math.sin(t * 4 + i) * r * 0.3} ${r * 0.7} ${i * r * 0.36} ${r * 1.35}`,
      0,
      0,
      null,
      r * 0.16,
      i % 2 ? "#ff9ed8" : "#d86fd0",
    );
  curve(
    g,
    `M${-r * k} ${r * 0.2}Q${-r * k} ${-r / k} 0 ${-r / k}Q${r * k} ${-r / k} ${r * k} ${r * 0.2}Q${r * 0.5} ${r * 0.42} 0 ${r * 0.2}Q${-r * 0.5} ${r * 0.42} ${-r * k} ${r * 0.2}Z`,
    0,
    0,
    "rgba(255,130,215,.88)",
    r * 0.12,
  );
  for (const x of [-0.32, 0.32]) {
    oval(g, x * r, -r * 0.2, r * 0.13, r * 0.17);
    done(g, C.ink, 0);
  }
  curve(
    g,
    `M${-r * 0.6} ${-r * 0.35}Q${-r * 0.4} ${-r * 0.75} 0 ${-r * 0.75}`,
    0,
    0,
    null,
    r * 0.12,
    "rgba(255,255,255,.7)",
  );
};
export const urchin = (g: G, r: number) => {
  for (let i = 0; i < 16; i++) {
    const a = i * 0.3927;
    line(
      g,
      [Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15],
      C.ink,
      r * 0.2,
    );
    line(
      g,
      [Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05],
      "#ff5a5f",
      r * 0.08,
    );
  }
  oval(g, 0, 0, r * 0.62);
  done(g, "#5a2f6a", r * 0.12);
  for (const x of [-0.2, 0.2]) {
    oval(g, x * r, -r * 0.05, r * 0.15);
    done(g, "#fff", 1);
    oval(g, x * r, 0, r * 0.07);
    done(g, C.ink, 0);
  }
};
export const pearl = (g: G, r: number, t: number) => {
  curve(g, "M-20 4Q-24 -16 0 -18Q24 -16 20 4Z", 0, -r * 0.2, "#c98ad0", 3);
  for (const x of [-10, 0, 10]) line(g, [x * 0.4, 0, x * 1.4, -14], "#8a4f9a", 2);
  oval(g, 0, 1, r);
  done(g, "#fffaf0", 2.6);
  oval(g, -r * 0.3, 1 - r * 0.35, r * 0.28);
  done(g, "#fff", 0);
  curve(g, "M-20 4Q0 12 20 4Q18 16 0 17Q-18 16 -20 4Z", 0, 0, "#e0a8e6", 3);
  const k = (t * 0.8) % 1;
  g.globalAlpha = Math.sin(k * 3.14);
  curve(g, "M0 -8Q1 -1 8 0Q1 1 0 8Q-1 1 -8 0Q-1 -1 0 -8Z", 9, -8, "#fff", 0);
  g.globalAlpha = 1;
};
/** An octopus on the ground. awake: he still has his ink. */
export const octopus = (g: G, t: number, awake: boolean) => {
  const skin = awake ? "#ff9a4d" : "#d9b39a";
  for (const q of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const w = Math.sin(t * 2 + i * 1.3) * (awake ? 3 : 1),
        x = 5 + i * 5.5;
      curve(g, `M${q * (3 + i * 3.4)} 6Q${q * (x + 4)} ${16 + w} ${q * (x + 7)} ${23 - i * 3.4 + w}`, 0, 0, null, 8.5);
      curve(
        g,
        `M${q * (3 + i * 3.4)} 6Q${q * (x + 4)} ${16 + w} ${q * (x + 7)} ${23 - i * 3.4 + w}`,
        0,
        0,
        null,
        4.6,
        skin,
      );
    }
  curve(g, "M-17 8Q-25 -28 0 -30Q25 -28 17 8Q9 14 0 13Q-9 14 -17 8Z", 0, 0, skin, 3);
  for (const x of [-7, 7]) {
    if (awake) {
      oval(g, x, -5, 5.6, 6.4);
      done(g, "#fff", 2);
      oval(g, x + Math.sin(t * 0.9) * 1.6, -4, 2.5);
      done(g, C.ink, 0);
    } else curve(g, `M${x - 5} -5Q${x} 0 ${x + 5} -5`, 0, 0, null, 2.4);
  }
  if (awake) {
    oval(g, 0, 5.5, 2.6, 3);
    done(g, C.ink, 0);
  } else curve(g, "M-4 6Q0 3.5 4 6", 0, 0, null, 2);
};
/** The black cloud, r wide, 1 for a tile. */
const inky = (g: G, x: number, y: number, r: number, t: number, u: number) => {
  g.fillStyle = "rgba(16,12,44,.38)";
  for (let k = 0; k < 2; k++) {
    g.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + k * 0.35 + t * 0.12 * (k ? -1 : 1),
        l = r * (0.62 - k * 0.1),
        b = r * (0.38 + Math.sin(t * 1.4 + i * 2.1) * 0.04);
      g.moveTo((x + Math.cos(a) * l + b) * u, (y + Math.sin(a) * l) * u);
      g.arc((x + Math.cos(a) * l) * u, (y + Math.sin(a) * l) * u, b * u, 0, 6.3);
    }
    g.moveTo((x + r * 0.7) * u, y * u);
    g.arc(x * u, y * u, r * 0.7 * u, 0, 6.3);
    g.fill();
  }
};
/** An old turtle from above, looking to the right, 50 for a tile. */
export const turtle = (g: G, t: number, swim: number) => {
  const skin = "#a9cf6a",
    k = Math.sin(t * 2.6) * 0.42 * swim;
  for (const q of [-1, 1]) {
    g.save();
    g.scale(1, q);
    g.save();
    g.translate(30, 34);
    g.rotate(0.5 + k);
    curve(g, "M-14 -8Q2 28 -20 52Q-34 56 -36 44Q-40 16 -34 -4Z", 0, 0, skin, 4);
    g.restore();
    g.save();
    g.translate(-46, 28);
    g.rotate(0.35 - k * 0.7);
    curve(g, "M12 -8Q8 16 -14 24Q-26 22 -22 12Q-16 -4 -4 -12Z", 0, 0, skin, 4);
    g.restore();
    g.restore();
  }
  curve(g, "M-58 -7Q-74 -3 -80 0Q-74 3 -58 7Z", 0, 0, skin, 4);
  curve(g, "M50 -15Q74 -24 90 -14Q100 0 90 14Q74 24 50 15Z", 0, 0, skin, 4);
  /* her glasses */
  line(g, [82, -8, 82, 8], C.ink, 3);
  for (const y of [-11, 11]) {
    oval(g, 82, y, 8.5);
    done(g, "#fff", 3.4);
    oval(g, 85, y, 4);
    done(g, C.ink, 0);
  }
  oval(g, 0, 0, 64, 51);
  done(g, "#c98a4a", 4.5);
  oval(g, 0, 0, 53, 41);
  done(g, "#8f5f3a", 0);
  /* the plates of the shell */
  for (const [x, y, w, h] of [
    [0, 0, 17, 14],
    [33, 0, 12, 12],
    [-33, 0, 12, 12],
    [17, -25, 14, 9],
    [-17, -25, 14, 9],
    [17, 25, 14, 9],
    [-17, 25, 14, 9],
  ]) {
    poly(g, [x - w, y, x - w * 0.5, y - h, x + w * 0.5, y - h, x + w, y, x + w * 0.5, y + h, x - w * 0.5, y + h]);
    done(g, "#e0b06a", 0);
  }
  curve(g, "M-40 -30Q-10 -46 26 -40", 0, 0, null, 5, "rgba(255,255,255,.45)");
};

/* ---------- the place ---------- */
/** What doesn't move, drawn once: u pixels for every tile. */
const ROCK: [number, string][] = [
  [0, "#b8769a"],
  [0.5, "#7d5f9f"],
  [1, "#4d4583"],
];
export const ground = (g: G, s: Sea, u: number) => {
  const W = s.w,
    H = s.h,
    rock = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || s.cells[y][x] === "#",
    all: [number, number, number][] = [];
  for (let y = -2; y < H + 2; y++)
    for (let x = -2; x < W + 2; x++) {
      if (!rock(x, y)) continue;
      const n = (x + 7) * 31 + (y + 5) * 57,
        edge = !rock(x + 1, y) || !rock(x - 1, y) || !rock(x, y + 1) || !rock(x, y - 1);
      all.push([x + 0.5, y + 0.5, 0.56]);
      if (edge) all.push([x + 0.3 + spot(n, 1) * 0.4, y + 0.3 + spot(n, 2) * 0.4, 0.46]);
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ])
        if (rock(x + a * 2 - 1, y) && rock(x, y + b * 2 - 1)) all.push([x + a * 0.6 + 0.2, y + b * 0.6 + 0.2, 0.34]);
    }
  /* the water, darker the deeper */
  const deep = g.createLinearGradient(0, 0, 0, H * u);
  deep.addColorStop(0, "#5ccde0");
  deep.addColorStop(1, "#1c4080");
  g.fillStyle = deep;
  g.fillRect(-2 * u, -2 * u, (W + 4) * u, (H + 4) * u);
  /* light that falls in from above */
  const ray = g.createLinearGradient(0, 0, 0, H * 0.8 * u);
  ray.addColorStop(0, "#fff");
  ray.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = ray;
  for (let i = 0; i < 5; i++) {
    const x = (i * 4.1 + spot(i, 6) * 1.2) * u;
    g.globalAlpha = 0.11 + spot(i, 7) * 0.05;
    poly(g, [x, -2 * u, x + 1.3 * u, -2 * u, x - 2.4 * u, H * 0.8 * u, x - 5.4 * u, H * 0.8 * u]);
    g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = C.ink;
  for (const [x, y, r] of all) (oval(g, x * u, y * u, r * u + 3), g.fill());
  const c = g.createLinearGradient(0, 0, 0, H * u);
  for (const [at, q] of ROCK) c.addColorStop(at, q);
  g.fillStyle = c;
  for (const [x, y, r] of all) (oval(g, x * u, y * u, r * u), g.fill());
  /* light on top, corals and weed */
  for (let y = -1; y <= H; y++)
    for (let x = 0; x < W; x++) {
      if (!rock(x, y) || rock(x, y - 1)) continue;
      const n = x * 17 + y * 91;
      oval(g, (x + 0.5) * u, (y + 0.14) * u, u * 0.36, u * 0.1);
      g.fillStyle = "rgba(255,225,220,.4)";
      g.fill();
      const k = spot(n, 1);
      g.save();
      g.translate((x + 0.3 + spot(n, 2) * 0.4) * u, (y + 0.1) * u);
      g.scale(u / 40, u / 40);
      if (k < 0.2) {
        for (const [a, h, q] of [
          [-0.5, 17, "#ff7f96"],
          [0, 23, "#ff9ab0"],
          [0.5, 16, "#ff7f96"],
        ] as const) {
          line(g, [0, 0, Math.sin(a) * h, -Math.cos(a) * h], C.ink, 9);
          line(g, [0, 0, Math.sin(a) * h, -Math.cos(a) * h], q, 5);
        }
      } else if (k < 0.36) {
        for (let i = 0; i < 5; i++) {
          oval(g, (i - 2) * 6, -4 - (i % 2) * 5, 5.5);
          done(g, i % 2 ? "#ffc06a" : "#ff9a4d", 2);
        }
      } else if (k < 0.52)
        for (const a of [-5, 2, 8])
          curve(g, `M${a} 2Q${a - 5} -8 ${a + 1} -14Q${a + 5} -20 ${a} -27`, 0, 0, null, 4, "#3f9c7a");
      g.restore();
    }
};
const GREENS = ["#3b9468", "#4fae7a", "#2f7f5c"];
const kelp = (g: G, s: Sea, u: number, t: number, near: (f: { x: number; y: number }) => boolean) => {
  /* all the blades of one colour are one path */
  const stem = GREENS.map(() => new Path2D()),
    leaf = GREENS.map(() => new Path2D()),
    rim = new Path2D();
  let some = false;
  for (let x = 0; x < s.w; x++)
    for (let y = 0; y < s.h; y++) {
      if (s.cells[y][x] !== "k" || s.cells[y - 1]?.[x] === "k") continue;
      let foot = y;
      while (s.cells[foot + 1]?.[x] === "k") foot++;
      if (!near({ x, y }) && !near({ x, y: foot + 1 })) continue;
      some = true;
      /* three long blades for every column, none like the other */
      for (let i = 0; i < 3; i++) {
        const n = x * 13 + y * 7 + i * 5,
          a = (x + 0.17 + i * 0.33) * u,
          b0 = (foot + 0.95 + spot(n, 1) * 0.35) * u,
          b1 = (y + 0.25 - spot(n, 2) * 0.6) * u,
          at = (b: number) => a + Math.sin(t * 1.3 + x * 0.8 + b / u) * u * 0.1 * Math.min(1, (b0 - b) / u),
          l = Math.ceil((b0 - b1) / (u * 0.5)),
          c = (x + i) % 3;
        stem[c].moveTo(a, b0);
        for (let k = 1; k <= l; k++) {
          const b = b0 + ((b1 - b0) * k) / l,
            q = (k + i) % 2 ? 1 : -1,
            last = k === l,
            big = last ? 1.15 : 1,
            cx = at(b) + (last ? 0 : q * u * 0.15),
            tilt = last ? -1.4 : q * -0.6;
          stem[c].lineTo(at(b), b);
          for (const [p, r] of [
            [leaf[c], 0],
            [rim, 2],
          ] as [Path2D, number][]) {
            p.moveTo(cx + Math.cos(tilt) * (u * 0.18 + r) * big, b + Math.sin(tilt) * (u * 0.18 + r) * big);
            p.ellipse(cx, b, (u * 0.18 + r) * big, u * 0.085 + r, tilt, 0, 7);
          }
        }
      }
    }
  if (!some) return;
  g.lineJoin = g.lineCap = "round";
  g.strokeStyle = g.fillStyle = "#17403f";
  g.lineWidth = u * 0.13 + 4;
  for (const p of stem) g.stroke(p);
  g.fill(rim);
  g.lineWidth = u * 0.13;
  GREENS.forEach((c, i) => {
    g.strokeStyle = g.fillStyle = c;
    g.stroke(stem[i]);
    g.fill(leaf[i]);
  });
};
const stream = (g: G, s: Sea, u: number, t: number) => {
  const D: Record<string, [number, number]> = { "<": [-1, 0], ">": [1, 0], "^": [0, -1], v: [0, 1] };
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const d = D[s.cells[y][x]];
      if (!d) continue;
      g.fillStyle = "rgba(190,240,255,.16)";
      g.fillRect(x * u, y * u, u, u);
      for (let i = 0; i < 2; i++) {
        const k = (t * 1.5 + spot(x * 9 + y * 5, i)) % 1,
          q = 0.2 + spot(x * 3 + y * 11, i + 4) * 0.6,
          a = (x + (d[0] ? (d[0] > 0 ? k : 1 - k) : q)) * u,
          b = (y + (d[1] ? (d[1] > 0 ? k : 1 - k) : q)) * u;
        g.globalAlpha = Math.sin(k * 3.14) * 0.85;
        line(g, [a - d[0] * u * 0.22, b - d[1] * u * 0.22, a, b], "#fff", u * 0.06);
        line(
          g,
          [
            a - d[0] * u * 0.12 - d[1] * u * 0.1,
            b - d[1] * u * 0.12 - d[0] * u * 0.1,
            a,
            b,
            a - d[0] * u * 0.12 + d[1] * u * 0.1,
            b - d[1] * u * 0.12 + d[0] * u * 0.1,
          ],
          "#fff",
          u * 0.06,
        );
        g.globalAlpha = 1;
      }
    }
};
export const net = (g: G, x: number, top: number, foot: number, u: number, t: number, caught: boolean) => {
  g.save();
  g.translate(x * u, 0);
  line(g, [0, -3 * u, 0, top * u], C.ink, 4);
  line(g, [0, -3 * u, 0, top * u], "#e8d3a0", 2);
  const w = u * 0.55,
    sway = Math.sin(t * 2) * u * 0.12;
  g.beginPath();
  g.moveTo(-w * 0.5, top * u);
  g.quadraticCurveTo(-w + sway, ((top + foot) / 2) * u, -w * 0.5, foot * u);
  g.lineTo(w * 0.5, foot * u);
  g.quadraticCurveTo(w + sway, ((top + foot) / 2) * u, w * 0.5, top * u);
  g.closePath();
  g.fillStyle = caught ? "rgba(255,120,110,.35)" : "rgba(255,240,200,.16)";
  g.fill();
  g.strokeStyle = "#f3e2b4";
  g.lineWidth = u * 0.05;
  g.save();
  g.clip();
  for (let y = top - 1; y < foot + 1; y += 0.42) {
    g.beginPath();
    g.moveTo(-w * 1.2, y * u);
    g.lineTo(w * 1.2, (y + 0.9) * u);
    g.moveTo(w * 1.2, y * u);
    g.lineTo(-w * 1.2, (y + 0.9) * u);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = C.ink;
  g.lineWidth = u * 0.07;
  g.stroke();
  for (const y of [top, foot]) {
    box(g, -w * 0.75, y * u - u * 0.1, w * 1.5, u * 0.2, 3);
    done(g, "#d98a4a", 2.4);
  }
  g.restore();
};
export interface Shot {
  s: Sea;
  /** Pixels for every tile, and the tile in the upper left corner. */
  u: number;
  x: number;
  y: number;
  w: number;
  h: number;
  time: number;
  /** The picture of water and rocks, two tiles bigger on every side, and how many pixels it has for a tile. */
  rocks: HTMLCanvasElement;
  scale: number;
  mouth: number;
  grown: number;
  nets: { x: number; top: number; foot: number }[];
  /** Who can eat you, and whom you can eat. */
  foe: (f: Fish) => boolean;
  food: (f: Fish) => boolean;
  wide: number[];
  /** Eaten, in the ad. */
  gone: boolean;
}
const flip = (g: G, a: number, l: number, draw: () => void) => {
  /* never upside down, and only a little steep */
  const left = Math.cos(a) < 0,
    tilt = Math.max(-0.7, Math.min(0.7, Math.asin(Math.sin(a))));
  g.scale(left ? -l : l, l);
  g.rotate(tilt);
  draw();
};
export const sea = (g: G, o: Shot) => {
  const { s, u, time: t } = o,
    q = o.scale,
    /* only the part of the big picture that can be seen */
    x0 = Math.max(o.x, -2),
    y0 = Math.max(o.y, -2),
    x1 = Math.min(o.x + o.w / u, s.w + 2),
    y1 = Math.min(o.y + o.h / u, s.h + 2);
  if (x0 > o.x || y0 > o.y || x1 < o.x + o.w / u || y1 < o.y + o.h / u) {
    /* and further out there is only rock */
    const e = g.createLinearGradient(0, -o.y * u, 0, (s.h - o.y) * u);
    for (const [at, c] of ROCK) e.addColorStop(at, c);
    g.fillStyle = e;
    g.fillRect(0, 0, o.w, o.h);
  }
  g.drawImage(
    o.rocks,
    (x0 + 2) * q,
    (y0 + 2) * q,
    (x1 - x0) * q,
    (y1 - y0) * q,
    (x0 - o.x) * u,
    (y0 - o.y) * u,
    (x1 - x0) * u,
    (y1 - y0) * u,
  );
  g.save();
  g.translate(-o.x * u, -o.y * u);
  for (let i = 0; i < 26; i++) {
    const k = (t * 0.03 * (1 + spot(i, 2)) + spot(i, 1)) % 1,
      x = spot(i, 3) * s.w + Math.sin(t + i) * 0.2,
      y = (1 - k) * s.h;
    if (cell(s, x, y) === "#") continue;
    oval(g, x * u, y * u, u * (0.04 + spot(i, 4) * 0.07));
    g.strokeStyle = "rgba(255,255,255,.4)";
    g.lineWidth = 1.5;
    g.stroke();
  }
  stream(g, s, u, t);
  const near = (f: { x: number; y: number }) =>
    f.x > o.x - 2 && f.y > o.y - 2 && f.x < o.x + o.w / u + 2 && f.y < o.y + o.h / u + 2;
  if (s.pearl && !s.pearl.got) {
    g.save();
    g.translate(s.pearl.x * u, s.pearl.y * u);
    g.scale(u / 50, u / 50);
    pearl(g, 9, t);
    g.restore();
  }
  const l = s.fish.filter((f) => f.mood !== "gone" && f.kind !== "turtle" && near(f)).sort((a, b) => b.size - a.size);
  for (const f of l) {
    g.save();
    g.translate(f.x * u, f.y * u);
    if (f.kind === "bug") {
      oval(g, 0, 0, u * 0.42);
      g.fillStyle = "rgba(255,255,255,.17)";
      g.fill();
      g.scale(u / 44, u / 44);
      bug(g, t + f.n);
    } else if (f.kind === "jelly") jelly(g, t + f.n, 0.5 * u);
    else if (f.kind === "urchin") urchin(g, 0.5 * u);
    else if (f.kind === "octopus") {
      g.scale(u / 44, u / 44);
      octopus(g, t + f.n, f.t <= 0);
    } else {
      const r = o.wide[f.size],
        foe = o.foe(f),
        v = Math.hypot(f.vx, f.vy);
      if (foe && f.kind === "hunter" && f.mood !== "bleh") {
        /* as far as it looks */
        g.save();
        g.rotate(f.a);
        const q = g.createRadialGradient(0, 0, r * u, 0, 0, 5.6 * u);
        q.addColorStop(0, f.mood === "hunt" ? "rgba(255,80,80,.34)" : "rgba(255,240,160,.26)");
        q.addColorStop(1, "rgba(255,240,160,0)");
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(0, 0);
        /* a rock is in the way of it, and ink, and kelp is not */
        for (let i = 0; i <= 28; i++) {
          const a = -1.45 + (i * 2.9) / 28;
          let l = 0.4;
          while (l < 5.6) {
            const x = f.x + Math.cos(f.a + a) * l,
              y = f.y + Math.sin(f.a + a) * l;
            if (cell(s, x, y) === "#" || s.ink.some((c) => Math.hypot(x - c.x, y - c.y) < cloud(c.t) * 0.85)) break;
            l += 0.2;
          }
          g.lineTo(Math.cos(a) * l * u, Math.sin(a) * l * u);
        }
        g.closePath();
        g.fill();
        g.restore();
      }
      const d = Math.hypot(f.x - s.x, f.y - s.y);
      if (o.food(f) && !f.boss) {
        /* small enough for you */
        oval(g, 0, 0, r * u * 2.5, r * u * 1.7);
        g.fillStyle = "rgba(255,255,255,.17)";
        g.fill();
      }
      g.save();
      flip(g, f.a, (r * u) / 25, () =>
        other(
          g,
          f,
          {
            t: t * (v > 2.5 ? 1.8 : 1) + f.n,
            swim: Math.min(1, 0.3 + v * 0.3),
            mouth: foe && f.mood === "hunt" ? 0.35 + Math.max(0, 1.6 - d) * 0.5 : 0,
            mood:
              f.mood === "sleep"
                ? "sleep"
                : f.mood === "bleh"
                  ? "yuck"
                  : f.mood === "flee"
                    ? "scared"
                    : foe
                      ? "angry"
                      : "calm",
          },
          foe,
        ),
      );
      g.restore();
      const sign = f.mood === "hunt" ? "!" : f.mood === "lost" ? "?" : "";
      if (sign && f.kind !== "fish") {
        g.font = `400 ${u * 0.95}px 'Luckiest Guy'`;
        g.textAlign = "center";
        g.lineWidth = u * 0.2;
        g.strokeStyle = C.ink;
        g.lineJoin = "round";
        g.strokeText(sign, 0, -r * u * 1.25);
        g.fillStyle = sign === "!" ? "#ff5a5f" : "#ffd94d";
        g.fillText(sign, 0, -r * u * 1.25);
      }
      if (f.boss && !foe && s.size > f.size) {
        /* lunch */
        g.globalAlpha = 0.6 + Math.sin(t * 5) * 0.3;
        oval(g, 0, 0, r * u * 2.3, r * u * 1.7);
        g.strokeStyle = "#ffd94d";
        g.lineWidth = 4;
        g.setLineDash([9, 8]);
        g.lineDashOffset = -t * 30;
        g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
      }
    }
    g.restore();
  }
  for (const c of s.ink) inky(g, c.x, c.y, cloud(c.t), t, u);
  /* you */
  if (!(s.over === "lost") && !o.gone) {
    const r = o.wide[s.size] * (1 - o.grown * 0.25);
    if (!(s.safe > 0 && s.time > 2.1 && Math.sin(t * 22) > 0.2)) {
      g.save();
      g.translate(s.x * u, s.y * u);
      if (o.grown > 0) {
        oval(g, 0, 0, r * u * (1.6 + (1 - o.grown) * 1.6));
        g.strokeStyle = `rgba(255,240,160,${o.grown})`;
        g.lineWidth = 5;
        g.stroke();
      }
      if (s.hidden) g.globalAlpha = 0.72;
      flip(g, s.a, (r * u) / 25, () =>
        you(
          g,
          {
            t: t * (0.7 + s.noise),
            swim: 0.35 + s.noise * 0.75,
            mouth: o.mouth,
            mood: s.over === "won" ? "glad" : s.fish.some((f) => f.mood === "hunt") ? "scared" : "calm",
          },
          s.size,
        ),
      );
      g.restore();
      g.globalAlpha = 1;
    }
  }
  for (const f of s.fish)
    if (f.kind === "turtle" && near(f)) {
      g.save();
      g.translate(f.x * u, f.y * u);
      if (s.size <= 3) {
        /* room for you under there */
        oval(g, 0, 0, u * 1.75);
        g.fillStyle = "rgba(190,255,170,.2)";
        g.fill();
      }
      g.rotate(f.a);
      g.scale(u / 50, u / 50);
      if (s.under === f) g.globalAlpha = 0.5;
      turtle(g, t, Math.min(1, 0.25 + Math.hypot(f.vx, f.vy)));
      g.restore();
      g.globalAlpha = 1;
    }
  kelp(g, s, u, t, near);
  for (const n of o.nets) net(g, n.x, n.top, n.foot, u, t, s.size > 2);
  g.restore();
};
