// The brush. Everything is drawn in code, on a canvas.
export type G = CanvasRenderingContext2D;
export const C = {
  ink: "#2b1a3f",
  gold: "#ffc928",
  goldD: "#d98a0b",
  cream: "#fff6df",
  snow: "#f3f6ff",
  snowD: "#cfd9f3",
  snowL: "#ffffff",
  ice: "#a9e1f7",
  iceD: "#6fbde0",
  water: "#3f86c4",
  wood: "#b8743c",
  woodD: "#8a4f24",
  woodL: "#e3aa68",
  plank: "#f0c583",
  pine: "#1f6b5c",
  pineD: "#154c48",
  pineL: "#2f8a70",
  /* forest that nobody can chop yet */
  farD: "#86a3c4",
  far: "#9ab5d2",
  farW: "#9a93b5",
  farI: "#6b72a3",
  fire: "#ff8a2a",
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const spot = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const oval = (g: G, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, 7);
};
export const box = (g: G, x: number, y: number, w: number, h: number, r: number | number[] = 3) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
export const done = (g: G, fill: string | CanvasGradient, w = 2.4, ink: string = C.ink) => {
  g.fillStyle = fill;
  g.fill();
  if (!w) return;
  g.strokeStyle = ink;
  g.lineWidth = w;
  g.lineJoin = "round";
  g.stroke();
};
export const line = (g: G, p: number[], c: string = C.ink, w = 2.4) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = "round";
  g.stroke();
};
/** A line with an edge. */
export const rod = (g: G, p: number[], c: string, w = 4) => {
  line(g, p, C.ink, w + 3.4);
  line(g, p, c, w);
};
export const poly = (g: G, p: number[]) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
};
export const curve = (g: G, d: string, x = 0, y = 0, fill: string | null = null, w = 2.4, c = C.ink) => {
  const p = new Path2D(d);
  g.save();
  g.translate(x, y);
  if (fill) {
    g.fillStyle = fill;
    g.fill(p);
  }
  if (w) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = "round";
    g.stroke(p);
  }
  g.restore();
};
export const words = (g: G, t: string, x: number, y: number, size: number, fill = "#fff", edge = 4) => {
  g.font = `800 ${size}px 'Baloo 2'`;
  g.textAlign = "center";
  g.lineJoin = "round";
  if (edge) {
    g.strokeStyle = C.ink;
    g.lineWidth = edge;
    g.strokeText(t, x, y);
  }
  g.fillStyle = fill;
  g.fillText(t, x, y);
};
