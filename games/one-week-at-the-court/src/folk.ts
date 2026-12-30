// The people across the river, drawn like those in people.ts: from the waist up, 0,0 is the middle of the lower edge.
import { C, box, curve, done, line, oval, poly, rod } from "./brush.ts";
import type { G } from "./brush.ts";
import { DRAW, HY, SKIN, arms, bust, ears, face, hand, head, neck } from "./people.ts";
import type { Pose } from "./people.ts";
/** The King. He is nine, and the crown was made for his father. */
const linus = (g: G, p: Pose) => {
  const skin = SKIN[1],
    hair = "#d9772b";
  g.save();
  g.scale(0.86, 0.86);
  /* the cloak, far too wide */
  curve(g, "M-78 6C-84 -52 -62 -84 -26 -96H26C62 -84 84 -52 78 6Z", 0, 0, "#2f7fb8", 3);
  bust(g, 46, "#fff3d6", 11, 96);
  for (let i = 0; i < 4; i++) (oval(g, 0, -62 + i * 19, 3.4), done(g, C.gold, 2));
  curve(
    g,
    "M-62 -66C-56 -92 -30 -102 -12 -100L-30 6H-76C-80 -20 -72 -46 -62 -66ZM62 -66C56 -92 30 -102 12 -100L30 6H76C80 -20 72 -46 62 -66Z",
    0,
    0,
    "#2f7fb8",
    3,
  );
  curve(g, "M-52 -78C-40 -104 40 -104 52 -78C34 -62 -34 -62 -52 -78Z", 0, 0, C.white, 3);
  for (const [x, y] of [
    [-34, -82],
    [-14, -74],
    [12, -73],
    [33, -82],
  ])
    line(g, [x, y, x, y + 5], C.ink, 3);
  neck(g, skin, 10);
  g.translate(0, HY + 8 + (p.mood === "laugh" ? Math.abs(Math.sin(p.t * 9)) * -3 : 0));
  curve(g, "M-38 10C-46 -30 -30 -46 0 -46C30 -46 46 -30 38 10Z", 0, 0, hair, 3);
  ears(g, skin, 36);
  head(g, skin, 36, 36);
  face(g, p.mood, p.t, p.talk, { brow: "#a8551c", cheeks: "#f59a80", gap: 14, shade: "#c98058" });
  for (const [x, y] of [
    [-20, 13],
    [-14, 16],
    [20, 13],
    [14, 16],
  ])
    (oval(g, x, y, 1.3), done(g, "#c8703a", 0));
  curve(
    g,
    "M-37 0C-44 -44 44 -46 37 0C33 -8 30 -14 24 -18C16 -10 10 -20 4 -12C-4 -22 -12 -10 -20 -18C-28 -14 -32 -8 -37 0Z",
    0,
    0,
    hair,
    3,
  );
  /* the crown rests on the ears, more or less */
  g.translate(p.mood === "sad" ? -3 : 2, p.mood === "sad" ? -21 : -27);
  g.rotate(p.mood === "sad" ? -0.16 : p.mood === "laugh" ? 0.15 : 0.08);
  curve(g, "M-37 6L-42 -30L-21 -14L0 -40L21 -14L42 -30L37 6Q0 15 -37 6Z", 0, 0, C.gold, 3);
  for (const [x, y, c] of [
    [-42, -31, "#4fae57"],
    [0, -41, "#e2483d"],
    [42, -31, "#4fae57"],
  ] as const)
    (oval(g, x, y, 5), done(g, c, 2.2));
  line(g, [-33, -1, 0, 5, 33, -1], C.goldD, 3.4);
  g.restore();
};
/** His aunt: straight, grey, with a pencil in the knot of her hair. */
const hedwig = (g: G, p: Pose) => {
  const skin = SKIN[0],
    hair = "#8f93a8";
  bust(g, 62, "#2f5d63", 11, 112);
  arms(g, 62, "#1f4247");
  line(g, [0, -96, 0, 6], "#1f4247", 2.6);
  for (let i = 0; i < 6; i++) (oval(g, 7, -84 + i * 17, 3), done(g, C.white, 1.8));
  curve(g, "M-18 -112C-28 -100 -20 -86 0 -84C20 -86 28 -100 18 -112Z", 0, 0, C.white, 2.8);
  oval(g, 0, -93, 6, 7);
  done(g, "#c2304e", 2.4);
  neck(g, skin, 10);
  g.save();
  g.translate(0, HY - 8);
  oval(g, 2, -50, 19, 16);
  done(g, hair, 3);
  curve(g, "M-14 -52Q2 -62 18 -50M-12 -44Q2 -54 16 -42", 0, 0, null, 2, "#6c7086");
  line(g, [-24, -64, 28, -40], C.ink, 8);
  line(g, [-23, -63.5, 27, -40.5], "#e8b04a", 4.4);
  ears(g, skin, 30);
  curve(
    g,
    "M-30 -10C-31 -34 -18 -42 0 -42C18 -42 31 -34 30 -10C29 18 16 38 0 40C-16 38 -29 18 -30 -10Z",
    0,
    0,
    skin,
    3,
  );
  curve(
    g,
    "M-32 -4C-36 -36 -18 -46 0 -46C18 -46 36 -36 32 -4C28 -20 16 -28 0 -30C-16 -28 -28 -20 -32 -4Z",
    0,
    0,
    hair,
    3,
  );
  face(g, p.mood, p.t, p.talk, { brow: "#6c7086", nose: "long", gap: 13, shade: "#c99578", low: 1 });
  /* the glasses sit low, so that she can look over them */
  for (const s of [-1, 1]) (oval(g, s * 13, 7, 10.5, 7), done(g, "rgba(220,240,255,.28)", 2.4));
  line(g, [-3, 6, 3, 6], C.ink, 2.4);
  curve(g, "M-23 6C-40 10 -42 34 -30 52M23 6C40 10 42 34 30 52", 0, 0, null, 1.8, C.goldD);
  g.restore();
};
/** Baron Pike: all the ferries are his. Something about him is always a little wet. */
const pike = (g: G, p: Pose) => {
  const skin = "#e8d6bd",
    green = "#3e7a5e";
  bust(g, 76, green, 15, 104);
  arms(g, 76, "#285742");
  curve(g, "M-20 -100C-12 -60 -10 -30 -14 6H14C10 -30 12 -60 20 -100Z", 0, 0, "#e8dfb8", 2.8);
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 2; i++)
      curve(g, "M-5 0Q0 6 5 0", -5 + i * 10 + (r % 2) * 3 - 1.5, -78 + r * 17, null, 1.8, "#b3a673");
  curve(
    g,
    "M-16 -102C-46 -100 -62 -86 -66 -66C-44 -66 -22 -76 -8 -90ZM16 -102C46 -100 62 -86 66 -66C44 -66 22 -76 8 -90Z",
    0,
    0,
    "#7fb89a",
    2.8,
  );
  neck(g, skin, 14);
  g.save();
  g.translate(0, HY - 2);
  g.rotate(p.mood === "sly" ? -0.06 : 0);
  /* wide at the mouth, narrow at the top, a bit like the fish */
  curve(
    g,
    "M-24 -34C-36 -20 -44 6 -42 20C-38 38 -16 42 0 42C16 42 38 38 42 20C44 6 36 -20 24 -34C12 -44 -12 -44 -24 -34Z",
    0,
    0,
    skin,
    3,
  );
  face(g, p.mood, p.t, p.talk, { brow: "#5b4a34", nose: "small", gap: 17, shade: "#a88f6c", low: 3, bw: 4 });
  curve(
    g,
    "M-20 25C-38 24 -48 30 -58 22M20 25C38 24 48 30 58 22M-19 31C-34 34 -42 42 -52 40M19 31C34 34 42 42 52 40",
    0,
    0,
    null,
    3,
    "#5b4a34",
  );
  /* the hat, with a fly hook */
  curve(g, "M-50 -24C-30 -38 30 -38 50 -24C38 -14 -38 -14 -50 -24Z", 0, -4, "#285742", 3);
  curve(g, "M-28 -30C-28 -62 28 -66 28 -30Q0 -22 -28 -30Z", 0, 0, green, 3);
  line(g, [-28, -33, 0, -28, 28, -33], C.gold, 5);
  curve(g, "M20 -36C34 -44 44 -62 34 -72C30 -60 20 -56 14 -40Z", 0, 0, "#e2483d", 2.6);
  g.restore();
  /* a drop falls off the hat now and then */
  const k = (p.t * 0.5) % 1;
  if (k < 0.7) curve(g, "M0 -6C4 -1 4 4 0 5C-4 4 -4 -1 0 -6Z", -50, HY - 18 + k * 120, "#8fd0f0", 1.8);
};
const olga = (g: G, p: Pose) => {
  const skin = SKIN[4];
  bust(g, 78, "#a9c7ea", 14, 102);
  arms(g, 78, "#7da2cf");
  curve(g, "M-40 6V-60Q0 -44 40 -60V6Z", 0, 0, C.white, 3);
  curve(g, "M-30 -94C-22 -76 22 -76 30 -94L20 -102H-20Z", 0, 0, C.white, 2.8);
  neck(g, skin, 14);
  g.save();
  g.translate(0, HY);
  curve(g, "M-46 16C-56 -30 -40 -56 0 -58C40 -56 56 -30 46 16C40 26 -40 26 -46 16Z", 0, 0, C.white, 3);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.98 + (i / 8) * 1.04);
    oval(g, Math.cos(a) * 47, Math.sin(a) * 54 + 2, 8.5);
    done(g, C.white, 2.4);
  }
  head(g, skin, 36, 38);
  curve(g, "M-35 -6C-34 -40 34 -40 35 -6C22 -22 8 -26 0 -26C-8 -26 -22 -22 -35 -6Z", 0, 0, "#cfc9dc", 2.8);
  face(g, p.mood, p.t, p.talk, { brow: "#cfc9dc", bw: 4, nose: "round", gap: 15, shade: "#40261a", cheeks: "#7d4a34" });
  g.restore();
  /* a very small sock */
  g.save();
  g.translate(56, -26);
  g.rotate(-0.2 + Math.sin(p.t * 2) * 0.05);
  curve(g, "M-9 -20H9V2C16 6 18 16 8 16H-4C-10 14 -10 6 -9 -20Z", 0, 0, "#ffcf3a", 2.6);
  line(g, [-8, -13, 8, -13], "#e2483d", 4);
  hand(g, -2, -20, skin, 10);
  g.restore();
};
const silas = (g: G, p: Pose) => {
  const skin = SKIN[2];
  bust(g, 80, "#7a3444", 15, 106);
  arms(g, 80, "#54212e");
  /* three capes, one over the other */
  for (const [w, y, c] of [
    [76, -46, "#8f4152"],
    [66, -62, "#7a3444"],
    [52, -78, "#8f4152"],
  ] as const)
    curve(
      g,
      `M${-w} ${y}C${-w * 0.7} ${y - 38} -24 -106 0 -106C24 -106 ${w * 0.7} ${y - 38} ${w} ${y}Q0 ${y + 24} ${-w} ${y}Z`,
      0,
      0,
      c,
      2.8,
    );
  neck(g, skin, 14);
  g.save();
  g.translate(0, HY);
  ears(g, skin, 36);
  head(g, skin, 36, 38);
  face(g, p.mood, p.t, p.talk, { brow: "#4a2c22", bw: 5, nose: "red", gap: 14, noMouth: true, shade: "#8f5a38" });
  const open = p.mood === "laugh" || p.mood === "shock" ? 8 : p.talk * 6;
  if (open > 2) (oval(g, 0, 27, 8, open), done(g, "#7c1f36", 2.4));
  curve(g, "M0 14C-10 10 -22 14 -32 26C-22 32 -8 28 0 20C8 28 22 32 32 26C22 14 10 10 0 14Z", 0, 0, "#4a2c22", 2.8);
  curve(g, "M-37 -8C-42 -4 -42 16 -36 22M37 -8C42 -4 42 16 36 22", 0, 0, null, 7, "#4a2c22");
  curve(g, "M-54 -20C-30 -30 30 -30 54 -20C44 -8 -44 -8 -54 -20Z", 0, 0, "#2e2a44", 3);
  curve(g, "M-32 -24L-28 -84Q0 -92 28 -84L32 -24Q0 -16 -32 -24Z", 0, 0, "#2e2a44", 3);
  curve(g, "M-32 -30L-31 -42Q0 -34 31 -42L32 -30Q0 -21 -32 -30Z", 0, 0, C.gold, 2.4);
  g.restore();
};
const wick = (g: G, p: Pose) => {
  const skin = SKIN[1];
  bust(g, 50, "#4b5a86", 10, 104);
  arms(g, 50, "#35416a");
  curve(g, "M-20 -100C-30 -84 -10 -76 0 -78C10 -76 30 -84 20 -100Z", 0, 0, "#e2483d", 2.8);
  neck(g, skin, 9);
  g.save();
  g.translate(0, HY - 14);
  ears(g, skin, 28);
  curve(g, "M-28 -14C-28 -38 28 -38 28 -14C28 16 18 44 0 46C-18 44 -28 16 -28 -14Z", 0, 0, skin, 3);
  face(g, p.mood, p.t, p.talk, { brow: "#23202e", nose: "long", gap: 12, shade: "#b07a50", low: 3 });
  /* soot */
  for (const [x, y, r] of [
    [-17, 15, 6],
    [14, 27, 5],
    [18, -18, 4],
  ])
    (oval(g, x, y, r, r * 0.7), done(g, "rgba(40,34,50,.5)", 0));
  curve(g, "M-32 -14C-40 -50 -10 -60 4 -54C30 -58 42 -34 32 -14C24 -26 -24 -26 -32 -14Z", 0, 0, "#23202e", 3);
  curve(g, "M-34 -16C-20 -28 20 -28 34 -16L48 -14C40 -26 34 -30 30 -32Q0 -42 -31 -30Z", 0, 0, "#4b5a86", 2.8);
  g.restore();
  /* the lamp on its pole */
  g.save();
  g.translate(-64, -30);
  g.rotate(Math.sin(p.t * 1.7) * 0.05);
  const q = g.createRadialGradient(0, -84, 4, 0, -84, 46);
  q.addColorStop(0, "rgba(255,220,120,.75)");
  q.addColorStop(1, "rgba(255,220,120,0)");
  g.fillStyle = q;
  g.fillRect(-46, -130, 92, 92);
  rod(g, [0, 36, 0, -66], C.woodD, 5);
  box(g, -13, -102, 26, 34, 4);
  done(g, "#ffe9a0", 3);
  curve(g, "M0 0C-6 -6 -1 -10 0 -17C2 -10 6 -6 0 0Z", 0, -74, "#ff9d2a", 1.8);
  poly(g, [-17, -102, 17, -102, 0, -118]);
  done(g, C.iron, 2.8);
  hand(g, 0, 4, skin, 10);
  g.restore();
};
const dot = (g: G, p: Pose) => {
  const skin = SKIN[0],
    hair = "#5a3320";
  g.save();
  g.scale(0.95, 0.95);
  bust(g, 72, "#e98aa5", 13, 98);
  arms(g, 72, "#c25f80");
  curve(g, "M-38 6V-58Q0 -46 38 -58V6Z", 0, 0, C.white, 3);
  line(g, [-38, -58, -22, -94], C.white, 7);
  line(g, [38, -58, 22, -94], C.white, 7);
  neck(g, skin, 12);
  g.save();
  g.translate(0, HY + 4);
  /* two buns, like at the baker's */
  for (const s of [-1, 1]) {
    oval(g, s * 38, -20, 17);
    done(g, hair, 3);
    curve(g, "M-9 3C-9 -9 9 -9 8 2C6 8 -3 6 -2 0", s * 38, -20, null, 2.4, "#8a5638");
  }
  head(g, skin, 38, 37);
  face(g, p.mood, p.t, p.talk, { brow: hair, cheeks: "#ff9f98", gap: 15, shade: "#d08a6a", lashes: true });
  curve(g, "M-39 -2C-44 -48 44 -48 39 -2C32 -18 18 -26 2 -28C-16 -26 -32 -18 -39 -2Z", 0, 0, hair, 3);
  /* flour */
  for (const [x, y, r] of [
    [1, 9, 5],
    [-24, 17, 4],
    [27, 6, 3],
  ])
    (oval(g, x, y, r, r * 0.8), done(g, "rgba(255,255,255,.92)", 0));
  curve(g, "M-20 -34C-34 -62 -6 -70 0 -60C8 -72 34 -60 20 -34Q0 -26 -20 -34Z", 0, -6, C.white, 2.8);
  g.restore();
  /* the rolling pin */
  g.save();
  g.translate(-62, -20);
  g.rotate(-0.35 + Math.sin(p.t * (p.talk > 0 ? 6 : 1.6)) * 0.08);
  line(g, [0, 22, 0, -62], C.ink, 10);
  line(g, [0, 22, 0, -62], C.woodD, 6);
  box(g, -9, -50, 18, 46, 6);
  done(g, C.woodL, 3);
  hand(g, 0, 6, skin, 11);
  g.restore();
  g.restore();
};
Object.assign(DRAW, { linus, hedwig, pike, olga, silas, wick, dot });
