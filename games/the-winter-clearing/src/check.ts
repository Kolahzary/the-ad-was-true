// Is a map drawn right? Nothing on top of something else, and every sign can be reached.
import * as R from "./rules.ts";
export const faults = (c: R.Chart): string[] => {
  const out: string[] = [],
    w = R.begin(c, 1),
    used = new Map<string, string>(),
    put = (x: number, y: number, what: string, land?: string) => {
      const k = x + "," + y,
        l = w.land[y]?.[x];
      if (used.has(k)) out.push(`${what} is on ${used.get(k)} at ${k}`);
      used.set(k, what);
      if (!l || "#~".includes(l) || l === "=") out.push(`${what} is not on land at ${k}`);
      else if (land && l !== land) out.push(`${what} reaches into ${l} at ${k}`);
    };
  c.rows.forEach((r, y) => {
    const [a, b] = r.split(" ");
    if (a.length !== w.w || b?.length !== w.w) out.push(`row ${y} has ${a.length} and ${b?.length} cells, not ${w.w}`);
  });
  for (const t of w.s.trees) put(t.x, t.y, "tree");
  for (const t of w.s.holes) put(t.x, t.y, "hole");
  for (const d of w.s.dens) put(d.x, d.y, "den");
  const house = (q: R.House, land: string) => {
    for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) put(x, y, q.kind + q.id, land);
  };
  for (const q of w.s.houses) house(q, q.kind === "fire" ? w.land[Math.floor(q.my)][Math.floor(q.mx)] : "a");
  for (const [x, y] of w.s.homes) {
    const h = R.houseAt("", "home", x, y);
    for (let j = h.y; j < h.y + 2; j++)
      for (let i = x; i < x + 2; i++)
        if (used.get(i + "," + j) && used.get(i + "," + j) !== "tree")
          out.push(`a home on ${used.get(i + "," + j)} at ${i},${j}`);
        else if (!R.finished(c).land[j]?.[i] || "#~=".includes(w.land[j][i]))
          out.push(`a home is not on land at ${i},${j}`);
  }
  for (const q of c.signs) {
    const at = w.spots[q.id];
    if (!at) {
      out.push(`sign ${q.id} is not on the map`);
      continue;
    }
    put(at[0], at[1], "sign " + q.id);
    const land = w.land[at[1]][at[0]];
    if (q.land === land) out.push(`sign ${q.id} stands on the land it opens`);
    if (q.build) house(R.houseAt(q.id, q.build, at[0], at[1]), land);
    if (q.after && [...q.after].some((a) => !c.signs.some((o) => o.id === a)))
      out.push(`sign ${q.id} waits for nothing`);
  }
  c.signs.forEach((a, i) =>
    c.signs.slice(i + 1).forEach((b) => {
      const [x, y] = w.spots[a.id] ?? [0, 0],
        [X, Y] = w.spots[b.id] ?? [9, 9];
      if (Math.abs(x - X) < 2 && Math.abs(y - Y) < 2) out.push(`signs ${a.id} and ${b.id} are too close`);
    }),
  );
  /* nothing grows where one has to stand */
  const stand = [
    ...w.s.houses,
    ...c.signs.filter((q) => q.build).map((q) => R.houseAt(q.id, q.build!, ...w.spots[q.id])),
  ];
  for (const q of stand) {
    if (q.kind === "hut" || q.kind === "carrier" || q.kind === "seller") continue;
    for (const t of w.s.trees)
      if (R.near(q, t.x + 0.5, t.y + 0.5)) out.push(`a tree in front of ${q.kind} ${q.id} at ${t.x},${t.y}`);
    for (const o of c.signs)
      if (o.id !== q.id && R.near(q, w.spots[o.id][0] + 0.5, w.spots[o.id][1] + 0.5))
        out.push(`sign ${o.id} in front of ${q.kind} ${q.id}`);
  }
  for (const k of Object.keys(w.spots)) if (!c.signs.some((q) => q.id === k)) out.push(`nobody knows sign ${k}`);
  if (out.length) return out;
  /* whichever of a pair one takes: with everything built and all trees standing, one can still get everywhere */
  const pairs = c.signs.filter((q) => q.or && q.id < q.or);
  for (const q of c.signs)
    if (q.or && c.signs.find((o) => o.id === q.or)?.or !== q.id) out.push(`sign ${q.id} is half a pair`);
  for (let n = 0; n < 1 << pairs.length; n++) {
    const not = pairs.map((q, i) => ((n >> i) & 1 ? q.id : q.or!));
    out.push(...reached(c, not).map((f) => (not.length ? `${f}, without ${not.join("")}` : f)));
  }
  return out;
};
const reached = (c: R.Chart, not: string[]): string[] => {
  const out: string[] = [],
    w = R.begin(c, 1),
    all = c.signs.filter((q) => !not.includes(q.id));
  for (const q of all) w.s.done.push(q.id);
  for (const q of all) if (q.build) w.s.houses.push(R.houseAt(q.id, q.build, ...w.spots[q.id]));
  const open = (x: number, y: number) => R.openAt(w, x, y);
  w.solid.fill(1);
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) if (R.openAt(w, x, y)) w.solid[y * w.w + x] = 0;
  for (const q of w.s.houses)
    for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) w.solid[y * w.w + x] = 1;
  for (const q of [...w.s.holes, ...w.s.trees]) w.solid[q.y * w.w + q.x] = 1;
  const reach = (x: number, y: number) =>
    R.cellOf(w, x, y) === R.cellOf(w, w.s.hero.x, w.s.hero.y) ||
    R.way(w, w.s.hero.x, w.s.hero.y, (c) => c === R.cellOf(w, x, y)).length > 0;
  for (const q of all)
    if (open(...w.spots[q.id]) && !reach(w.spots[q.id][0], w.spots[q.id][1])) out.push(`no way to sign ${q.id}`);
  for (const q of w.s.houses)
    if (open(Math.floor(q.mx), Math.floor(q.my)) && !reach(q.mx - 0.01, q.my)) out.push(`no way to ${q.kind} ${q.id}`);
  for (const q of w.s.dens) if (open(q.x, q.y) && !reach(q.x, q.y)) out.push(`no way from the den at ${q.x},${q.y}`);
  /* on the later maps no tree hides what a sign costs */
  if (c.tip)
    for (const q of c.signs) {
      const [x, y] = w.spots[q.id],
        under = w.land[y + 1][x];
      if (
        w.s.trees.some((t) => t.x === x && t.y === y + 1) ||
        under === "#" ||
        !(
          under === "~" ||
          under === w.land[y][x] ||
          /bridge|ice/i.test(c.signs.find((o) => o.land === under)?.name ?? "")
        )
      )
        out.push(`something hides sign ${q.id}`);
    }
  const last = all.find((q) => q.last)!;
  for (const q of all)
    if ((q === last || last.after?.includes(q.id)) && !open(...w.spots[q.id])) out.push(`nobody ever gets to ${q.id}`);
  /* behind other trees is fine */
  for (const q of w.s.trees) w.solid[q.y * w.w + q.x] = 0;
  for (const q of w.s.trees)
    if (
      open(q.x, q.y) &&
      ![
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([x, y]) => reach(q.x + x, q.y + y))
    )
      out.push(`no way to the tree at ${q.x},${q.y}`);
  return out;
};
