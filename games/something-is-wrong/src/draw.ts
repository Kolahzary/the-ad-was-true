// A whole room on the canvas: wall, floor, light, and everything in it.
import { C, box, curve, done, line, oval, spot, type G } from "./brush.ts";
import { FLOOR, H, W } from "./rooms.ts";
import { KINDS, type Room } from "./things.ts";

const WALLS: Record<string, [string, string][]> = {
  living: [
    ["#7f9a8c", "#768f82"],
    ["#a98a94", "#a0818b"],
    ["#8f93b4", "#868aab"],
  ],
  kitchen: [
    ["#e0c48c", "#d8bb80"],
    ["#a9c4b8", "#a0bbaf"],
    ["#d8a998", "#cf9f8e"],
  ],
  bedroom: [
    ["#8c8fc0", "#8386b6"],
    ["#b09ac0", "#a790b7"],
    ["#8fb0bc", "#86a6b2"],
  ],
  hall: [
    ["#b8a07c", "#ae9672"],
    ["#94a884", "#8b9f7b"],
    ["#a88f9c", "#9f8693"],
  ],
  bathroom: [
    ["#a8d0cc", "#98c2be"],
    ["#c4cfe4", "#b4c0d8"],
    ["#e0c4cc", "#d4b6bf"],
  ],
  dining: [
    ["#a8645c", "#9e5b53"],
    ["#6f8f94", "#66858a"],
    ["#8c7a9c", "#837193"],
  ],
  study: [
    ["#74886c", "#6b7f63"],
    ["#94785c", "#8a6f54"],
    ["#6c7f9c", "#637693"],
  ],
  garden: [
    ["#a4c494", "#99ba89"],
    ["#d4c890", "#cabe85"],
    ["#94bcb4", "#8ab2aa"],
  ],
};
/** What never moves: drawn once. */
export const shell = (g: G, room: Room) => {
  const [a, b] = WALLS[room.kind][room.paint % 3];
  g.fillStyle = a;
  g.fillRect(0, 0, W, FLOOR);
  g.fillStyle = b;
  if (room.kind === "bathroom") {
    for (let x = 0; x < W; x += 30) g.fillRect(x, 0, 2.4, FLOOR);
    for (let y = 18; y < FLOOR; y += 30) g.fillRect(0, y, W, 2.4);
  } else if (room.paint % 2) for (let x = 6; x < W; x += 36) g.fillRect(x, 0, 18, FLOOR);
  else
    for (let i = 0; i < 90; i++) {
      const x = 18 + (i % 9) * 41 + (Math.floor(i / 9) % 2) * 20,
        y = 14 + Math.floor(i / 9) * 33;
      oval(g, x, y, 3.6);
      g.fill();
    }
  /* the floor */
  if (room.kind === "kitchen" || room.kind === "bathroom") {
    g.fillStyle = "#e8e0d4";
    g.fillRect(0, FLOOR, W, H - FLOOR);
    g.fillStyle = room.kind === "kitchen" ? "#cdb9a4" : "#b4c4cc";
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 10; x++) if ((x + y) % 2) g.fillRect(x * 40 - 10, FLOOR + y * 30, 40, 30);
  } else {
    g.fillStyle = "#b98a5e";
    g.fillRect(0, FLOOR, W, H - FLOOR);
    for (let y = 0; y < 6; y++) {
      line(g, [0, FLOOR + y * 28, W, FLOOR + y * 28], "rgba(90,50,30,.4)", 2);
      for (let x = 0; x < 3; x++) {
        const q = spot(y, x) * 120 + x * 125;
        line(g, [q, FLOOR + y * 28, q, FLOOR + y * 28 + 28], "rgba(90,50,30,.4)", 2);
      }
    }
  }
  if (["living", "study", "garden", "dining"].includes(room.kind)) {
    oval(g, 190, 420, 168, 50);
    g.fillStyle = ["#7a5a8c", "#8c4f52", "#4f6f8c"][room.paint % 3];
    g.fill();
    oval(g, 190, 420, 152, 42);
    g.strokeStyle = "rgba(255,240,210,.55)";
    g.lineWidth = 4;
    g.stroke();
  }
  box(g, -5, FLOOR - 15, W + 10, 15, 0);
  done(g, "#f4ead8", 2.6);
  /* the light at the ceiling, where no lamp can be seen */
  if (!room.things.some((t) => t.k === "hanging" || t.k === "lamp")) {
    const x = room.light,
      l = g.createRadialGradient(x, 0, 4, x, 0, 150);
    l.addColorStop(0, "rgba(255,232,150,.75)");
    l.addColorStop(1, "rgba(255,232,150,0)");
    g.fillStyle = l;
    g.fillRect(0, 0, W, 150);
    curve(g, "M-27 0C-24 20 24 20 27 0Z", x, 0, "#fff6c8", 2.8);
    box(g, x - 31, -4, 62, 7, 2);
    done(g, C.gold, 2.4);
  }
};
/** Everything that can move a little. glow: 0 dark to 1. */
export const paint = (g: G, room: Room, t: number) => {
  for (const q of room.things) {
    g.save();
    g.translate(q.x, q.y);
    g.scale(q.s, q.s);
    KINDS[q.k].draw(g, q.st, room, t, q);
    g.restore();
  }
  /* the corners are darker, for the mood, but never so that something is lost */
  const v = g.createRadialGradient(W / 2, H * 0.45, 170, W / 2, H * 0.45, 340);
  v.addColorStop(0, "rgba(24,10,44,0)");
  v.addColorStop(1, `rgba(24,10,44,${room.house.night ? 0.42 : 0.2})`);
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
};
