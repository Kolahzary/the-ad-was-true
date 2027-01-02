// What is painted on the dishes. Every thing is about 2 wide and 2 high here, its middle is 0, 0.
import { figures } from "../../../shared/texts.ts";
import { C, curve, line, oval, poly, spot, type G } from "./brush.ts";
import { SHAPES, type P, type Shape } from "./shards.ts";

const TAU = Math.PI * 2,
  fill = (g: G, c: string) => {
    g.fillStyle = c;
    g.fill();
  },
  all = (g: G, c: string) => {
    g.fillStyle = c;
    g.fillRect(-1.3, -1.3, 2.6, 2.6);
  },
  /** An outlined thing. */
  ink = (g: G, c: string, w = 0.03) => {
    fill(g, c);
    g.strokeStyle = C.ink;
    g.lineWidth = w;
    g.lineJoin = "round";
    g.stroke();
  },
  wave = (g: G, y: number, high: number, long: number, c: string, w: number, off = 0) => {
    const l: number[] = [];
    for (let x = -1.2; x <= 1.21; x += 0.05) l.push(x, y + Math.sin((x / long) * TAU + off) * high);
    line(g, l, c, w);
  },
  leaf = (g: G, x: number, y: number, a: number, s: number, c: string) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(s, s);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(0.12, -0.16, 0.36, 0);
    g.quadraticCurveTo(0.12, 0.16, 0, 0);
    ink(g, c, 0.026);
    line(g, [0.04, 0, 0.26, 0], C.ink, 0.016);
    g.restore();
  },
  flower = (g: G, x: number, y: number, r: number, c: string, n = 6, heart = "#ffd23f") => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.3;
      oval(g, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * 0.34, a);
      ink(g, c, 0.024);
    }
    oval(g, x, y, r * 0.34);
    ink(g, heart, 0.024);
  },
  ring = (g: G, r: number, c: string, w: number) => {
    oval(g, 0, 0, r);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  };

const PAINT = {
  /** A blue fish on a white plate. */
  sea: (g: G) => {
    all(g, "#f6f8fb");
    ring(g, 0.93, "#2f63b8", 0.12);
    ring(g, 0.79, "#8fb8ea", 0.035);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      oval(g, Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0.03);
      fill(g, "#f6f8fb");
    }
    for (const [y, o] of [
      [-0.42, 0],
      [0.42, 1.4],
      [0.56, 3],
    ]) {
      g.save();
      oval(g, 0, 0, 0.74);
      g.clip();
      wave(g, y, 0.035, 0.36, "#5c93dc", 0.045, o);
      g.restore();
    }
    g.beginPath();
    g.moveTo(-0.5, 0);
    g.bezierCurveTo(-0.25, -0.36, 0.2, -0.3, 0.36, -0.02);
    g.lineTo(0.6, -0.22);
    g.quadraticCurveTo(0.52, 0, 0.6, 0.24);
    g.lineTo(0.36, 0.04);
    g.bezierCurveTo(0.2, 0.32, -0.25, 0.34, -0.5, 0);
    ink(g, "#3f7fd0", 0.035);
    for (const x of [-0.12, 0.04, 0.2]) {
      g.beginPath();
      g.arc(x - 0.08, 0, 0.17, -0.9, 0.9);
      g.strokeStyle = "#dcebff";
      g.lineWidth = 0.03;
      g.stroke();
    }
    oval(g, -0.3, -0.06, 0.05);
    ink(g, "#fff", 0.02);
    oval(g, -0.31, -0.06, 0.02);
    fill(g, C.ink);
  },
  /** Strawberries on cream. */
  berries: (g: G) => {
    all(g, "#fff3d6");
    g.fillStyle = "#e5484d";
    g.fillRect(-1.3, -0.9, 2.6, 0.2);
    for (let x = -1; x < 1.1; x += 0.2) {
      oval(g, x, -0.68, 0.1, 0.07);
      fill(g, "#e5484d");
    }
    const at: P[] = [
      [-0.45, -0.28],
      [0.12, -0.2],
      [0.62, -0.32],
      [-0.6, 0.3],
      [-0.12, 0.34],
      [0.42, 0.26],
      [0.1, 0.78],
    ];
    at.forEach(([x, y], i) => {
      g.save();
      g.translate(x, y);
      g.rotate((spot(i, 3) - 0.5) * 0.9);
      g.beginPath();
      g.moveTo(0, 0.2);
      g.bezierCurveTo(-0.24, 0.04, -0.18, -0.16, 0, -0.1);
      g.bezierCurveTo(0.18, -0.16, 0.24, 0.04, 0, 0.2);
      ink(g, "#e5484d", 0.028);
      for (const [u, v] of [
        [-0.07, 0],
        [0.06, -0.02],
        [0, 0.08],
      ]) {
        oval(g, u, v, 0.014, 0.02);
        fill(g, "#ffe28a");
      }
      poly(g, [-0.13, -0.15, -0.04, -0.06, 0, -0.14, 0.04, -0.06, 0.13, -0.15, 0, -0.2]);
      ink(g, "#4f9a57", 0.024);
      g.restore();
    });
  },
  /** A garland of leaves on green. */
  garland: (g: G) => {
    all(g, "#cfe6c4");
    g.fillStyle = "#4f8f5a";
    g.fillRect(-1.3, -0.72, 2.6, 0.2);
    wave(g, -0.08, 0.13, 1.2, "#3f6f3f", 0.035);
    for (let i = 0; i < 13; i++) {
      const x = -1.02 + i * 0.17,
        y = -0.08 + Math.sin((x / 1.2) * TAU) * 0.13;
      leaf(g, x, y, i % 2 ? -1.1 : 1.2, 0.72, ["#5fae62", "#8cc152", "#3f8a55"][i % 3]);
    }
    for (const x of [-0.6, 0, 0.6]) flower(g, x, -0.08 + Math.sin((x / 1.2) * TAU) * 0.13, 0.15, "#ff8fa3", 5);
    g.fillStyle = "#4f8f5a";
    g.fillRect(-1.3, 0.46, 2.6, 0.08);
  },
  /** The sun with a face. */
  sun: (g: G) => {
    all(g, "#3c78c0");
    for (const [x, y] of [
      [-0.78, -0.78],
      [0.78, -0.78],
      [-0.78, 0.78],
      [0.78, 0.78],
    ])
      flower(g, x, y, 0.16, "#fff3d6", 5, "#ffb020");
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        r = i % 2 ? 0.74 : 0.86;
      poly(g, [
        Math.cos(a - 0.17) * 0.46,
        Math.sin(a - 0.17) * 0.46,
        Math.cos(a) * r,
        Math.sin(a) * r,
        Math.cos(a + 0.17) * 0.46,
        Math.sin(a + 0.17) * 0.46,
      ]);
      ink(g, i % 2 ? "#ff9d2e" : "#ffd23f", 0.032);
    }
    oval(g, 0, 0, 0.48);
    ink(g, "#ffd23f", 0.036);
    for (const s of [-1, 1]) {
      curve(g, `M${s * 0.17 - 0.07} -0.06Q${s * 0.17} -0.15 ${s * 0.17 + 0.07} -0.06`, 0, 0, null, 0.034);
      oval(g, s * 0.29, 0.07, 0.07, 0.05);
      fill(g, "#ff9a6a");
    }
    curve(g, "M-0.15 0.12Q0 0.29 0.15 0.12", 0, 0, null, 0.034);
  },
  /** Poppies in a field. */
  poppies: (g: G) => {
    all(g, "#fdf0d8");
    g.fillStyle = "#e8c98a";
    g.fillRect(-1.3, -1.1, 2.6, 0.16);
    g.fillStyle = "#8cc152";
    g.beginPath();
    g.moveTo(-1.2, 0.7);
    g.quadraticCurveTo(0, 0.5, 1.2, 0.72);
    g.lineTo(1.2, 1.2);
    g.lineTo(-1.2, 1.2);
    g.fill();
    for (const [x, y, k] of [
      [-0.42, 0.1, 0.2],
      [0.04, -0.34, 0.22],
      [0.42, 0.22, 0.19],
      [-0.12, 0.42, 0.15],
    ]) {
      curve(g, `M${x} ${y}Q${x + 0.06} ${(y + 0.9) / 2} ${x - 0.02} 0.86`, 0, 0, null, 0.04, "#3f7f45");
      leaf(g, x, (y + 1) / 2 + 0.05, x > 0 ? -2.4 : -0.7, 0.6, "#5fae62");
      for (const [u, v] of [
        [-0.55, -0.1],
        [0.55, -0.1],
        [0, -0.5],
        [0, 0.35],
      ]) {
        oval(g, x + u * k, y + v * k, k * 0.62, k * 0.52);
        ink(g, "#e5484d", 0.028);
      }
      oval(g, x, y, k * 0.26);
      ink(g, "#2b2750", 0.02);
    }
  },
  /** Lemons. */
  lemons: (g: G) => {
    all(g, "#bfe3f2");
    for (let y = -1; y < 1.1; y += 0.28) wave(g, y, 0.02, 0.5, "#9fd0e6", 0.04, y * 9);
    (
      [
        [-0.34, -0.34, 0.4],
        [0.26, -0.02, -0.5],
        [-0.4, 0.28, -0.2],
        [0.28, 0.56, 0.5],
        [0.1, -0.76, 0.1],
      ] as const
    ).forEach(([x, y, a]) => {
      leaf(g, x + 0.12, y - 0.14, -0.7 + a, 0.7, "#4f9a57");
      leaf(g, x - 0.08, y - 0.16, -2.4 + a, 0.6, "#6fb85c");
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath();
      g.moveTo(-0.27, 0);
      g.bezierCurveTo(-0.2, -0.05, -0.18, -0.18, 0, -0.18);
      g.bezierCurveTo(0.18, -0.18, 0.2, -0.05, 0.27, 0);
      g.bezierCurveTo(0.2, 0.05, 0.18, 0.18, 0, 0.18);
      g.bezierCurveTo(-0.18, 0.18, -0.2, 0.05, -0.27, 0);
      ink(g, "#ffd93b", 0.03);
      curve(g, "M-0.12 -0.08Q-0.05 -0.13 0.04 -0.12", 0, 0, null, 0.03, "#fff6c8");
      g.restore();
    });
  },
  /** A heart with embroidery on it. */
  folk: (g: G) => {
    all(g, "#c8343f");
    curve(
      g,
      "M0 0.5C-0.7 0 -0.62 -0.55 -0.3 -0.56C-0.12 -0.56 0 -0.4 0 -0.3C0 -0.4 0.12 -0.56 0.3 -0.56C0.62 -0.55 0.7 0 0 0.5Z",
      0,
      0,
      null,
      0.05,
      "#fff3d6",
    );
    for (const s of [-1, 1]) {
      flower(g, s * 0.34, -0.22, 0.17, "#fff3d6", 6);
      for (const [x, y, a] of [
        [0.72, -0.4, -0.6],
        [0.74, -0.1, 0.4],
        [0.5, 0.28, 0.9],
      ])
        leaf(g, s * x - s * 0.1, y, s > 0 ? a : Math.PI - a, 0.6, "#8cc152");
      oval(g, s * 0.62, -0.62, 0.05);
      fill(g, "#ffd23f");
    }
    flower(g, 0, 0.12, 0.2, "#ffd23f", 8, "#e07a3c");
    for (const y of [0.62, 0.74]) {
      oval(g, 0, y, 0.035);
      fill(g, "#fff3d6");
    }
  },
  /** An egg with bands. */
  bands: (g: G) => {
    all(g, "#8e6fc8");
    g.fillStyle = "#fff3d6";
    g.fillRect(-1.2, -0.66, 2.4, 0.3);
    g.fillRect(-1.2, 0.36, 2.4, 0.3);
    g.fillStyle = "#58b7a8";
    g.fillRect(-1.2, -0.28, 2.4, 0.56);
    const zig = (y: number, c: string) => {
      const l: number[] = [];
      for (let i = 0; i <= 18; i++) l.push(-1.08 + i * 0.12, y + (i % 2 ? 0.07 : -0.07));
      line(g, l, c, 0.05);
    };
    zig(-0.51, "#e5484d");
    zig(0.51, "#e5484d");
    for (const x of [-0.6, -0.2, 0.2, 0.6]) flower(g, x, 0, 0.15, x * x > 0.1 ? "#ffd23f" : "#ff8fa3", 6, "#fff3d6");
    for (const y of [-0.86, 0.84]) for (const x of [-0.3, 0, 0.3]) (oval(g, x, y, 0.05), fill(g, "#ffd23f"));
    for (const y of [-0.68, -0.35, -0.29, 0.29, 0.35, 0.67]) line(g, [-1.2, y, 1.2, y], C.ink, 0.022);
  },
  /** A fish with scales. */
  scales: (g: G) => {
    all(g, "#ffb03b");
    for (let i = 0; i < 8; i++)
      for (let k = -5; k < 6; k++) {
        const x = -0.38 + i * 0.16,
          y = k * 0.17 + (i % 2 ? 0.085 : 0);
        g.beginPath();
        g.arc(x, y, 0.1, -1.5, 1.5);
        ink(g, ["#ff8a3a", "#ffc45a", "#f2703a"][(i + k + 30) % 3], 0.022);
      }
    g.beginPath();
    g.arc(-1.05, 0, 0.62, -1.4, 1.4);
    ink(g, "#ffe0a0", 0.03);
    oval(g, -0.7, -0.14, 0.09);
    ink(g, "#fff", 0.026);
    oval(g, -0.72, -0.14, 0.04);
    fill(g, C.ink);
    curve(g, "M-1 0.14Q-0.86 0.24 -0.72 0.18", 0, 0, null, 0.03);
    poly(g, [0.86, -0.7, 0.68, -0.2, 0.68, 0.2, 0.86, 0.7, 1.2, 0.7, 1.2, -0.7]);
    ink(g, "#e2583a", 0.03);
    for (const y of [-0.3, -0.1, 0.1, 0.3]) line(g, [0.78, y * 0.8, 1.1, y * 1.3], C.ink, 0.02);
  },
  /** The front of a little house. */
  front: (g: G) => {
    all(g, "#f6dfae");
    poly(g, [-1.2, -0.3, 0, -1.2, 1.2, -0.3]);
    ink(g, "#c8553d", 0.03);
    for (let r = 0; r < 4; r++)
      for (let i = -6; i < 7; i++) {
        oval(g, i * 0.18 + (r % 2) * 0.09, -0.36 - r * 0.16, 0.09, 0.07);
        if (Math.abs(i * 0.18) < 0.95 - r * 0.21) ink(g, r % 2 ? "#d8694c" : "#b8452f", 0.02);
      }
    const win = (x: number, y: number) => {
      g.beginPath();
      g.rect(x - 0.17, y - 0.17, 0.34, 0.34);
      ink(g, "#8fd0ea", 0.034);
      line(g, [x, y - 0.17, x, y + 0.17], C.ink, 0.024);
      line(g, [x - 0.17, y, x + 0.17, y], C.ink, 0.024);
      g.beginPath();
      g.rect(x - 0.21, y + 0.17, 0.42, 0.09);
      ink(g, "#8a5636", 0.026);
      for (const u of [-0.12, 0, 0.12]) (oval(g, x + u, y + 0.15, 0.05), ink(g, u ? "#ff8fa3" : "#ffd23f", 0.018));
    };
    win(-0.42, 0.06);
    win(0.42, 0.06);
    g.beginPath();
    g.roundRect(-0.19, 0.3, 0.38, 0.7, [0.19, 0.19, 0, 0]);
    ink(g, "#3f8a70", 0.034);
    oval(g, 0.1, 0.66, 0.03);
    ink(g, "#ffd23f", 0.018);
    for (const x of [-0.62, 0.62]) {
      oval(g, x, 0.86, 0.22, 0.18);
      ink(g, "#5fae62", 0.03);
    }
  },
  /** An island on an old map. */
  map: (g: G) => {
    all(g, "#e9d3a0");
    ring(g, 0.92, "#a8703a", 0.05);
    ring(g, 0.84, "#a8703a", 0.02);
    curve(
      g,
      "M-0.62 0.06C-0.7 -0.34 -0.36 -0.62 -0.06 -0.5C0.2 -0.72 0.66 -0.46 0.56 -0.12C0.74 0.16 0.46 0.5 0.16 0.42C-0.08 0.62 -0.56 0.46 -0.62 0.06Z",
      0,
      0,
      "#b9d48a",
      0.034,
    );
    poly(g, [-0.42, -0.12, -0.26, -0.42, -0.1, -0.12]);
    ink(g, "#c9a27a", 0.028);
    poly(g, [-0.24, -0.1, -0.08, -0.34, 0.06, -0.1]);
    ink(g, "#d9b48c", 0.028);
    for (const [x, y] of [
      [0.28, -0.32],
      [0.42, -0.22],
      [0.22, -0.18],
    ]) {
      line(g, [x, y, x, y + 0.12], "#7a4b2a", 0.03);
      oval(g, x, y - 0.04, 0.08, 0.1);
      ink(g, "#4f9a57", 0.024);
    }
    g.setLineDash([0.07, 0.07]);
    curve(g, "M-0.46 0.24C-0.2 0.02 0 0.36 0.3 0.16", 0, 0, null, 0.034, "#c8343f");
    g.setLineDash([]);
    for (const s of [-1, 1]) line(g, [0.33 - 0.07 * s, 0.07, 0.33 + 0.07 * s, 0.21], "#c8343f", 0.05);
    for (const [x, y] of [
      [-0.62, -0.5],
      [0.62, 0.52],
      [-0.3, 0.7],
    ])
      curve(g, "M-0.1 0Q-0.05 -0.05 0 0Q0.05 -0.05 0.1 0", x, y, null, 0.024, "#4a8fc4");
  },
  /** Moon and stars. */
  night: (g: G) => {
    all(g, "#2c3a78");
    ring(g, 0.94, "#ffd23f", 0.05);
    oval(g, -0.04, -0.02, 0.52);
    ink(g, "#ffe28a", 0.03);
    oval(g, 0.22, -0.12, 0.44);
    fill(g, "#2c3a78");
    g.save();
    oval(g, -0.04, -0.02, 0.52);
    g.clip();
    oval(g, 0.22, -0.12, 0.44);
    g.strokeStyle = C.ink;
    g.lineWidth = 0.03;
    g.stroke();
    g.restore();
    curve(g, "M-0.4 0.02Q-0.34 0.08 -0.28 0.03", 0, 0, null, 0.028);
    curve(g, "M-0.3 0.24Q-0.22 0.27 -0.17 0.2", 0, 0, null, 0.028);
    const star = (x: number, y: number, r: number) => {
      const p: number[] = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU - Math.PI / 2;
        p.push(x + Math.cos(a) * (i % 2 ? r * 0.45 : r), y + Math.sin(a) * (i % 2 ? r * 0.45 : r));
      }
      poly(g, p);
      ink(g, "#fff3d6", 0.022);
    };
    for (const [x, y, r] of [
      [0.24, -0.14, 0.13],
      [0.62, 0.12, 0.1],
      [0.44, -0.56, 0.1],
      [-0.36, -0.7, 0.09],
      [-0.7, -0.24, 0.07],
      [0.1, 0.72, 0.1],
      [-0.6, 0.48, 0.09],
      [0.52, 0.5, 0.07],
    ])
      star(x, y, r);
  },
  /** A cat, looking at you. */
  cat: (g: G) => {
    all(g, "#7fc7b8");
    for (let i = 0; i < 9; i++)
      for (let k = 0; k < 9; k++) (oval(g, -1 + i * 0.25 + (k % 2) * 0.12, -1 + k * 0.25, 0.022), fill(g, "#c8ece2"));
    curve(g, "M-0.5 0.98C-0.56 0.5 0.56 0.5 0.5 0.98Z", 0, 0, "#f08a3c", 0.034);
    for (const s of [-1, 1]) {
      poly(g, [s * 0.56, -0.12, s * 0.52, -0.72, s * 0.14, -0.46]);
      ink(g, "#f08a3c", 0.034);
      poly(g, [s * 0.46, -0.32, s * 0.45, -0.56, s * 0.28, -0.44]);
      fill(g, "#ffb8a8");
    }
    oval(g, 0, 0, 0.6, 0.52);
    ink(g, "#f08a3c", 0.036);
    for (const x of [-0.13, 0, 0.13]) line(g, [x, -0.5, x * 0.8, -0.3], "#b8551c", 0.05);
    for (const s of [-1, 1]) {
      oval(g, s * 0.24, -0.06, 0.12, 0.14);
      ink(g, "#d8f08a", 0.03);
      oval(g, s * 0.24, -0.06, 0.035, 0.11);
      fill(g, C.ink);
      for (const y of [0.14, 0.24]) line(g, [s * 0.3, y, s * 0.74, y + (y - 0.18) * 0.9], C.ink, 0.02);
      line(g, [s * 0.58, -0.02, s * 0.44, 0.02], "#b8551c", 0.05);
    }
    oval(g, 0, 0.2, 0.2, 0.13);
    fill(g, "#fff3d6");
    poly(g, [-0.06, 0.12, 0.06, 0.12, 0, 0.19]);
    ink(g, "#e5687a", 0.02);
    curve(g, "M-0.13 0.24Q-0.06 0.32 0 0.2Q0.06 0.32 0.13 0.24", 0, 0, null, 0.026);
  },
  /** Mountains and a lake. */
  lake: (g: G) => {
    all(g, "#ffd9a8");
    oval(g, 0.4, -0.5, 0.2);
    ink(g, "#ff9d5c", 0.028);
    poly(g, [-1.2, 0.2, -0.5, -0.66, 0, 0.02, 0.36, -0.36, 1.2, 0.3, 1.2, 1.2, -1.2, 1.2]);
    ink(g, "#7d8fc4", 0.034);
    poly(g, [-0.72, -0.4, -0.5, -0.66, -0.28, -0.37, -0.42, -0.44, -0.5, -0.34, -0.6, -0.45]);
    ink(g, "#fff", 0.024);
    g.fillStyle = "#5f9f58";
    g.beginPath();
    g.moveTo(-1.2, 0.18);
    g.quadraticCurveTo(-0.3, 0, 1.2, 0.26);
    g.lineTo(1.2, 1.2);
    g.lineTo(-1.2, 1.2);
    ink(g, "#74b566", 0.03);
    oval(g, 0.16, 0.56, 0.66, 0.24);
    ink(g, "#69b8dc", 0.03);
    for (const [x, y] of [
      [-0.1, 0.5],
      [0.34, 0.6],
      [0.06, 0.68],
    ])
      line(g, [x - 0.1, y, x + 0.1, y], "#e4f6ff", 0.024);
    poly(g, [0.2, 0.52, 0.46, 0.52, 0.4, 0.6, 0.26, 0.6]);
    ink(g, "#8a5636", 0.024);
    poly(g, [0.33, 0.5, 0.33, 0.24, 0.48, 0.47]);
    ink(g, "#fff3d6", 0.024);
    for (const [x, y] of [
      [-0.78, 0.34],
      [-0.58, 0.44],
      [-0.74, 0.7],
      [0.78, 0.86],
    ]) {
      line(g, [x, y, x, y + 0.12], "#7a4b2a", 0.04);
      poly(g, [x - 0.14, y + 0.03, x, y - 0.32, x + 0.14, y + 0.03]);
      ink(g, "#2f7a4f", 0.026);
    }
  },
  /** Two birds on a branch. */
  birds: (g: G) => {
    all(g, "#fff0e0");
    g.fillStyle = "#4a8fa8";
    g.fillRect(-1.3, -0.7, 2.6, 0.16);
    g.fillRect(-1.3, 0.56, 2.6, 0.24);
    curve(g, "M-1.1 0.28C-0.5 0.1 0.4 0.34 1.1 0.14", 0, 0, null, 0.07, "#7a4b2a");
    for (const [x, y, a] of [
      [-0.86, 0.22, -1],
      [-0.12, 0.22, 1],
      [0.12, 0.24, -1.2],
      [0.84, 0.18, 0.9],
      [0.7, 0.2, -0.9],
    ])
      leaf(g, x, y, a, 0.6, "#6fb85c");
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 0.4, 0);
      g.scale(-s, 1);
      poly(g, [-0.26, 0.02, -0.52, 0.12, -0.48, -0.02]);
      ink(g, "#2f63b8", 0.026);
      g.beginPath();
      g.moveTo(-0.3, 0.02);
      g.bezierCurveTo(-0.24, 0.3, 0.2, 0.26, 0.22, -0.06);
      g.bezierCurveTo(0.24, -0.32, -0.02, -0.34, -0.06, -0.14);
      g.bezierCurveTo(-0.12, -0.04, -0.2, 0, -0.3, 0.02);
      ink(g, s > 0 ? "#e5687a" : "#4a90d8", 0.032);
      oval(g, 0.06, 0.08, 0.13, 0.11);
      fill(g, "#ffe2b8");
      poly(g, [0.21, -0.16, 0.36, -0.11, 0.21, -0.07]);
      ink(g, "#ffb020", 0.022);
      oval(g, 0.1, -0.14, 0.03);
      fill(g, C.ink);
      g.restore();
    }
    curve(g, "M0 -0.24C-0.12 -0.34 -0.06 -0.46 0 -0.38C0.06 -0.46 0.12 -0.34 0 -0.24Z", 0, 0, "#e5484d", 0.024);
  },
  /** Red and white squares. */
  checks: (g: G) => {
    all(g, "#fff8ee");
    for (let i = 0; i < 9; i++) {
      g.fillStyle = "rgba(63,127,208,.55)";
      if (i % 2) g.fillRect(-1.26 + i * 0.28, -1.3, 0.28, 2.6);
      if (i % 2) g.fillRect(-1.3, -1.26 + i * 0.28, 2.6, 0.28);
    }
    oval(g, 0, 0, 0.46, 0.4);
    ink(g, "#fff8ee", 0.034);
    curve(g, "M0 0.28C-0.44 -0.04 -0.26 -0.32 0 -0.12C0.26 -0.32 0.44 -0.04 0 0.28Z", 0, 0, "#e5484d", 0.03);
  },
  /** Nothing at all: white glaze. */
  plain: (g: G) => {
    all(g, "#fbf4e6");
  },
  /** The dial of a large clock, with the day and the night on it. */
  dial: (g: G) => {
    all(g, "#fff3d6");
    g.save();
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 0.66, -Math.PI, 0);
    ink(g, "#8fd0ea", 0.026);
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 0.66, 0, Math.PI);
    ink(g, "#2c3a78", 0.026);
    g.restore();
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI + ((i + 0.5) / 9) * Math.PI;
      line(g, [Math.cos(a) * 0.32, Math.sin(a) * 0.32, Math.cos(a) * 0.5, Math.sin(a) * 0.5], "#ffb020", 0.05);
    }
    for (const [x, y] of [
      [-0.4, 0.2],
      [-0.12, 0.46],
      [0.24, 0.3],
      [0.44, 0.14],
      [0, 0.24],
    ]) {
      oval(g, x, y, 0.035);
      fill(g, "#fff3d6");
    }
    oval(g, 0, 0, 0.24);
    ink(g, "#ffd23f", 0.03);
    ring(g, 0.97, "#c8343f", 0.07);
    g.fillStyle = C.ink;
    g.textAlign = "center";
    g.textBaseline = "middle";
    /* tiny fonts are not drawn everywhere, so larger and scaled down */
    g.save();
    g.scale(0.01, 0.01);
    g.font = "800 21px 'Baloo 2', sans-serif";
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2;
      g.fillText(figures(i), Math.cos(a) * 80, Math.sin(a) * 80 + 1.5);
    }
    g.restore();
  },
};
export type Paint = keyof typeof PAINT;
export const paints = Object.keys(PAINT) as Paint[];
/** The whole thing, unbroken. `edge`: with its outline. */
export const dish = (g: G, shape: Shape, paint: Paint, edge = true) => {
  const l = SHAPES[shape],
    path = () => {
      g.beginPath();
      for (const [x, y] of l) g.lineTo(x, y);
      g.closePath();
    };
  g.save();
  path();
  g.save();
  g.clip();
  PAINT[paint](g);
  /* the light on the glaze, and a little shade below */
  g.globalAlpha = 0.16;
  oval(g, 0.34, 0.3, 1.5, 1.45);
  g.rect(1.6, -1.6, -3.2, 3.2);
  g.fillStyle = "#fff";
  g.fill("evenodd");
  g.globalAlpha = 0.14;
  oval(g, -0.16, -0.18, 1.1, 1.08);
  g.rect(1.6, -1.6, -3.2, 3.2);
  g.fillStyle = "#1f1630";
  g.fill("evenodd");
  g.globalAlpha = 1;
  g.restore();
  if (edge) {
    path();
    g.strokeStyle = C.ink;
    g.lineWidth = 0.05;
    g.lineJoin = "round";
    g.stroke();
  }
  g.restore();
};
