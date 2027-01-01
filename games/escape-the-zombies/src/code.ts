// A floor as one short line, for the list of days.
/** What can stand on an edge. Two of them, right and below, are one sign in base 36. */
const EDGES = " |AB=1";
/** "5 6 17 squares edges": how wide, how high, how many steps, then a sign for every square and one for its two edges. */
export const unpack = (code: string): { map: string[]; way: number } => {
  const [w, h, way, on, edge] = code.split(" "),
    W = +w,
    H = +h,
    map = ["+" + "-+".repeat(W)];
  for (let y = 0; y < H; y++) {
    let a = "|",
      b = "+";
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        n = parseInt(edge[i], 36),
        under = EDGES[n % 6];
      a += on[i].replace(".", " ") + (x === W - 1 ? "|" : EDGES[Math.floor(n / 6)]);
      b += (y === H - 1 ? "-" : under === "|" ? "-" : under) + "+";
    }
    map.push(a, b);
  }
  return { map, way: +way };
};
/** The same, the other way round. */
export const pack = (map: string[], way: number) => {
  const w = (map[0].length - 1) / 2,
    h = (map.length - 1) / 2;
  let on = "",
    edge = "";
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sign = (q: string) => EDGES.indexOf(q.replace("-", "|"));
      on += map[y * 2 + 1][x * 2 + 1].replace(" ", ".");
      edge += (
        (x === w - 1 ? 0 : sign(map[y * 2 + 1][x * 2 + 2])) * 6 +
        (y === h - 1 ? 0 : sign(map[y * 2 + 2][x * 2 + 1]))
      ).toString(36);
    }
  return [w, h, way, on, edge].join(" ");
};
