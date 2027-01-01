// The brush. Everything is drawn in code, on a canvas.
export type G = CanvasRenderingContext2D;
export const C = {
  ink: "#23123b",
  gold: "#ffc928",
  goldD: "#d9930f",
  cream: "#fff6df",
  wood: "#c47a3a",
  woodD: "#94541f",
  woodL: "#e0a05c",
  brass: "#f0c04a",
  brassL: "#ffe79a",
  brassD: "#b57d1c",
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
export const done = (g: G, fill: string | CanvasGradient, w = 2.4) => {
  g.fillStyle = fill;
  g.fill();
  if (!w) return;
  g.strokeStyle = C.ink;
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
/** wide: how much room there is. A longer word is written smaller. */
export const words = (g: G, t: string, x: number, y: number, size: number, fill = "#fff", edge = 4, wide = 0) => {
  if (wide) {
    /* measured large: small letters are rounded to whole pixels */
    g.font = "800 100px 'Baloo 2'";
    size = Math.min(size, (wide / g.measureText(t).width) * 100);
  }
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
