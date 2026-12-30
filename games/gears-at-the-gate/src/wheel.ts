// How a gear looks. One unit is the radius of a small gear.
const TAU = Math.PI * 2;
export interface Look {
  rim: string;
  face: string;
  dark: string;
  light: string;
}
export const LOOKS: Record<string, Look> = {
  small: { rim: "#e8a33a", face: "#ffc861", dark: "#8a5212", light: "#fff0bd" },
  big: { rim: "#5f9bb5", face: "#8cc6d9", dark: "#26566e", light: "#def6ff" },
  crank: { rim: "#d6574a", face: "#f58a72", dark: "#7d2420", light: "#ffdccf" },
  rust: { rim: "#a0603c", face: "#bf7f55", dark: "#5c3018", light: "#e9b48e" },
  end: { rim: "#7d6bb0", face: "#a897d8", dark: "#41336f", light: "#e6dcff" },
};
const teeth = (g: CanvasRenderingContext2D, r: number, n: number) => {
  /* teeth reach a little over the radius, the gaps a little under it, so that two gears really bite */
  const o = r + 0.13,
    i = r - 0.17,
    p = TAU / n;
  g.beginPath();
  for (let k = 0; k < n; k++) {
    const a = k * p;
    g.lineTo(Math.cos(a - p * 0.29) * i, Math.sin(a - p * 0.29) * i);
    g.lineTo(Math.cos(a - p * 0.15) * o, Math.sin(a - p * 0.15) * o);
    g.lineTo(Math.cos(a + p * 0.15) * o, Math.sin(a + p * 0.15) * o);
    g.lineTo(Math.cos(a + p * 0.29) * i, Math.sin(a + p * 0.29) * i);
  }
  g.closePath();
};
/** A wheel of radius 1 or 3, at 0,0. turn is in radians. */
export const wheel = (g: CanvasRenderingContext2D, r: number, turn: number, c: Look) => {
  g.save();
  g.rotate(turn);
  g.lineJoin = "round";
  teeth(g, r, r * 12);
  if (r > 1.5) {
    /* four windows, so that one sees that it turns, and what is behind it */
    for (let k = 0; k < 6; k++) {
      const a = (k * TAU) / 6 + 0.2,
        b = ((k + 1) * TAU) / 6 - 0.2;
      g.moveTo(Math.cos(a) * 2.2, Math.sin(a) * 2.2);
      g.arc(0, 0, 2.2, a, b);
      g.arc(0, 0, 1.15, b - 0.16, a + 0.16, true);
      g.closePath();
    }
  }
  g.fillStyle = c.rim;
  g.fill("evenodd");
  g.lineWidth = 0.1;
  g.strokeStyle = c.dark;
  g.stroke();
  g.beginPath();
  if (r > 1.5) {
    g.arc(0, 0, 2.62, 0, TAU);
    g.lineWidth = 0.32;
    g.strokeStyle = c.face;
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 0.92, 0, TAU);
    g.fillStyle = c.face;
    g.fill();
  } else {
    g.arc(0, 0, 0.68, 0, TAU);
    g.fillStyle = c.face;
    g.fill();
    g.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k * TAU) / 3;
      g.moveTo(Math.cos(a) * 0.5 + 0.1, Math.sin(a) * 0.5);
      g.arc(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.1, 0, TAU);
    }
    g.fillStyle = c.dark;
    g.fill();
  }
  g.restore();
  /* the light stays where it is, only the wheel turns */
  g.beginPath();
  g.arc(0, 0, r > 1.5 ? 2.62 : 0.72, -2.7, -1.2);
  g.lineWidth = 0.1;
  g.lineCap = "round";
  g.strokeStyle = c.light;
  g.stroke();
};
export const axle = (g: CanvasRenderingContext2D) => {
  g.beginPath();
  g.arc(0, 0, 0.24, 0, TAU);
  g.fillStyle = "#3b2a22";
  g.fill();
  g.beginPath();
  g.arc(-0.05, -0.06, 0.09, 0, TAU);
  g.fillStyle = "#c9b49a";
  g.fill();
};
/** A round arrow that says which way: 1 like the hands of a clock. */
export const arrow = (g: CanvasRenderingContext2D, r: number, way: number, colour: string, wide = 0.2) => {
  g.save();
  if (way < 0) g.scale(-1, 1);
  g.beginPath();
  g.arc(0, 0, r, -2.5, -0.75);
  g.lineWidth = wide;
  g.lineCap = "round";
  g.strokeStyle = colour;
  g.stroke();
  g.translate(Math.cos(-0.62) * r, Math.sin(-0.62) * r);
  g.rotate(-0.62 + Math.PI / 2);
  g.beginPath();
  g.moveTo(wide * 1.9, 0);
  g.lineTo(-wide * 1.1, -wide * 1.7);
  g.lineTo(-wide * 1.1, wide * 1.7);
  g.closePath();
  g.fillStyle = colour;
  g.fill();
  g.restore();
};
/** A belt from 0,0 to the right, around a drum on each axle. run is how far its drums have turned, in radians. */
export const belt = (g: CanvasRenderingContext2D, long: number, run: number, bad: boolean) => {
  const r = 0.5;
  for (const x of [0, long]) {
    g.beginPath();
    g.arc(x, 0, r, 0, TAU);
    g.fillStyle = "#6e4326";
    g.fill();
  }
  g.beginPath();
  g.arc(0, 0, r, TAU / 4, (TAU * 3) / 4);
  g.arc(long, 0, r, -TAU / 4, TAU / 4);
  g.closePath();
  g.lineWidth = 0.34;
  g.strokeStyle = "#2b1a12";
  g.stroke();
  g.lineWidth = 0.2;
  g.strokeStyle = bad ? "#ff8d7a" : "#f0c27a";
  g.stroke();
  /* the seams run along, so that one sees which way it goes */
  g.setLineDash([0.16, 0.62]);
  g.lineDashOffset = -run * r;
  g.strokeStyle = "#8a5212";
  g.stroke();
  g.setLineDash([]);
  for (const x of [0, long]) {
    g.save();
    g.translate(x, 0);
    axle(g);
    g.restore();
  }
};
