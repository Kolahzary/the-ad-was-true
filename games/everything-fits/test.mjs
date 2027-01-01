// Fills every home: all ways to do it, with doors to every room and all wishes granted. And the homes of two years of mornings.
import { faceAt, isRoom } from "./src/art.ts";
import { homes } from "./src/homes.ts";
import { houses } from "./src/plans.ts";
import {
  WALK,
  above,
  beside,
  cellsOf,
  cover,
  deep,
  granted,
  isLoud,
  isUp,
  lost,
  packed,
  solve,
  solved,
  turned,
  unpacked,
} from "./src/rules.ts";
import { doorsOf, wayTo } from "./src/scene.ts";
import { seeds } from "./src/seeds.ts";
import { todayOf } from "./src/today.ts";
import { lostText, sayWish } from "./src/words.ts";

let bad = 0;
const ok = (yes, ...what) => {
    if (yes) return;
    bad++;
    console.error("BAD", ...what);
  },
  open = (f, c) => c >= 0 && f.rows[Math.floor(c / f.w)][c % f.w] !== "#",
  look = (f) => {
    const floor = f.rows.join("").replaceAll("#", "").length,
      area = f.pieces.reduce((a, p) => a + p.shape.length, 0);
    ok(floor === area, f.id, "the pieces don't fill the floor", area, floor);
    ok(f.rows.length === f.h && f.rows.every((r) => r.length === f.w), f.id, "the rows are not even");
    /* the door and the windows are in the outer wall, and never two at one place */
    const holes = [f.door, ...f.windows];
    ok(new Set(holes).size === holes.length, f.id, "a window in the door");
    for (const q of holes)
      ok(open(f, q >> 2) && !open(f, beside(f, q >> 2, q & 3)), f.id, "a hole in the wrong wall", q);
    /* somebody who lives here has a face on the room, and nobody lives in two */
    const folk = f.pieces.filter((p) => p.who);
    ok(new Set(folk.map((p) => p.who)).size === folk.length, f.id, "somebody has two rooms");
    for (const p of folk) {
      const [x, y] = faceAt(p);
      ok(isRoom(p.kind) && p.shape.some((q) => q[0] === x && q[1] === y), f.id, "a face beside the room of", p.who);
    }
    for (const w of f.wishes) {
      ok(f.pieces[w.a] && (!("b" in w) || (f.pieces[w.b] && w.a !== w.b)), f.id, "a wish for nothing");
      ok(sayWish(f, w)?.length > 10 && !/undefined/.test(sayWish(f, w)), f.id, "nothing to say", sayWish(f, w));
    }
    ok(new Set(f.wishes.map((w) => JSON.stringify(w))).size === f.wishes.length, f.id, "the same wish twice");
    ok(f.keys.length >= 1, f.id, "no way to do it");
    for (const k of f.keys) {
      ok(solved(f, k), f.id, "a way that is none");
      const on = cover(f, k);
      ok(!lost(f, on).length && f.wishes.every((w) => granted(f, on, w)), f.id, "not everybody is happy");
      ok(WALK.includes(f.pieces[on[f.door >> 2]].kind), f.id, "the door opens into a cupboard");
    }
  };

/* "right beside the street" is the first row of squares and nothing else. A house with a step has walls on the left that are quiet, and a game
   that spoke of walls led nowhere there */
{
  let steps = 0;
  for (const f of homes)
    for (const w of f.wishes.filter((q) => q.is === "quiet")) {
      ok(!/wall/.test(sayWish(f, w)), f.id, "speaks of walls", sayWish(f, w));
      for (const k of f.keys) {
        const mine = [...cover(f, k).entries()].filter(([, i]) => i === w.a).map(([c]) => c);
        ok(!mine.some((c) => isLoud(f, c)), f.id, "a loud square in the way that is right");
        steps += mine.some((c) => !open(f, beside(f, c, 3)));
      }
    }
  ok(steps, "no home left with a quiet wall on the left: this test tests nothing");
}

/* turning four times changes nothing */
for (const f of homes)
  for (const p of f.pieces) {
    ok(JSON.stringify(turned(p.shape, 4)) === JSON.stringify(turned(p.shape, 0)), f.id, "a turn that isn't");
    ok(
      JSON.stringify(turned(turned(p.shape, 1), 1)) === JSON.stringify(turned(p.shape, 2)),
      f.id,
      "two turns are not two",
    );
  }

/* nine houses with five homes each. The ones of the first six have a plan */
ok(homes.length === houses.length * 5 && homes.length === 45, "homes are missing", homes.length);
homes.forEach((f, i) =>
  ok(f.id === `${houses[Math.floor(i / 5)].id}${(i % 5) + 1}`, f.id, "stands in the wrong place"),
);
for (const h of houses) ok(h.homes.length === (h.id < "g" ? 5 : 0), h.id, "has other plans");
const seen = new Set(),
  ways = [];
let stuck = 0;
for (const f of homes) {
  look(f);
  const all = solve(f, 9);
  ways.push(all.length);
  ok(JSON.stringify(all) === JSON.stringify(f.keys), f.id, "there are other ways", all.length, f.keys.length);
  ok(f.id[0] < "b" || all.length === 1 || f.id === "b1", f.id, "too many ways", all.length);
  /* a wish that somebody has must matter, from the third house on */
  if (f.id[0] > "b" && f.id !== "g1")
    ok(solve({ ...f, wishes: f.wishes.filter((w) => w.is === "pipe") }, 2).length > 1, f.id, "nobody's wish matters");
  const k = f.rows.join() + JSON.stringify(f.pieces.map((p) => p.shape));
  ok(!seen.has(k), f.id, "came before");
  seen.add(k);
}
/* two floors: a free row between them, stairs at the same place in both, and everybody finds the way to their room */
const tall = homes.filter((f) => f.stairs);
ok(tall.length === 15 && tall.every((f) => f.id[0] > "f"), "other homes have stairs", tall.length);
for (const f of tall) {
  const [a, b] = f.stairs,
    d = deep(f),
    row = d / f.w - 1;
  ok(open(f, a) && open(f, b) && isUp(f, a) && !isUp(f, b), f.id, "stairs that lead nowhere");
  ok(Number.isInteger(row) && f.rows[row] === "#".repeat(f.w), f.id, "the floors touch each other");
  ok(!isUp(f, f.door >> 2), f.id, "the front door is upstairs");
  const on = cover(f, f.keys[0]),
    doors = doorsOf(f, on);
  f.pieces.forEach((p, i) => {
    /* over somebody's head, looked at square by square */
    f.pieces.forEach((_, k) => {
      let hit = false;
      for (let c = 0; c + d < on.length; c++) hit ||= on[c] === i && on[c + d] === k;
      ok(hit === above(f, on, i, k), f.id, "who lives over whom", i, k);
    });
    if (isRoom(p.kind)) ok(wayTo(f, on, doors, i).length, f.id, "nobody finds the way to", p.kind);
  });
  /* stairs that end in a bathroom are no way up, and the game says so */
  const way = solve(f, 4000, true, { n: 0, most: 400000 }).find((k) => {
    const o = cover(f, k);
    return WALK.includes(f.pieces[o[f.door >> 2]].kind) && f.stairs.some((c) => !WALK.includes(f.pieces[o[c]].kind));
  });
  if (way) {
    const o = cover(f, way),
      l = lost(f, o);
    ok(l.length && !solved(f, way), f.id, "one can walk through a wall");
    ok(/stairs end/.test(lostText(f, o, l)), f.id, "no words for the stairs", lostText(f, o, l));
    stuck++;
  }
}
ok(stuck > 5, "too few stairs that end in a wrong room", stuck);
/* a room that is cut off is found, and there are words for it */
{
  const f = homes[3],
    way = solve(f, 60, true).find((k) => lost(f, cover(f, k)).length);
  ok(way, "every way is fine without doors");
  if (way) {
    const on = cover(f, way),
      l = lost(f, on);
    ok(!solved(f, way), "a room without a door counts");
    ok(lostText(f, on, l).length > 20, "no words for a lost room");
  }
  ok(!cellsOf(f, f.pieces[0], { turn: 0, x: 9, y: 9 }), "a room outside of the house");
}
/* a home that was left half-furnished comes back as it was. Anything that doesn't fit is no home */
for (const f of homes) {
  const key = f.keys[0];
  for (let n = 1; n <= key.length; n++) {
    const spots = key.map((s, i) => (i < n ? { ...s, turn: (s.turn % 4) + 4 } : null)),
      turns = key.map((s, i) => (i < n ? s.turn + 4 : i + 5)),
      text = packed(spots, turns),
      back = unpacked(f, text);
    ok(text.length < 100 && back, f.id, "is not remembered with", n, "pieces:", text);
    ok(`${cover(f, back?.spots ?? [])}` === `${cover(f, spots)}`, f.id, "comes back in another way", text);
    ok(
      back?.turns.every((t, i) => t === turns[i] % 4),
      f.id,
      "a piece is turned another way",
      text,
    );
  }
  const text = packed(key, []);
  for (const wrong of [
    undefined,
    7,
    "",
    "x",
    text.slice(4),
    `${text} 000`,
    text.replace(/^./, "4"),
    "099".concat(text.slice(3)),
  ])
    ok(!unpacked(f, wrong), f.id, "takes", wrong);
  if (f.pieces.length > 1)
    ok(!unpacked(f, `${text.slice(0, 3)} ${text.slice(0, 3)}${text.slice(7)}`), f.id, "two in one place");
}
/* a new home every morning, the same one the whole day, and one way to do it.
   The time is what the processor worked, so a pause of a busy computer doesn't count */
const days = new Set(),
  worked = (since) => {
    const { user, system } = process.cpuUsage(since);
    return (user + system) / 1000;
  };
let slow = 0;
for (let d = 20815; d < 20815 + seeds.length; d++) {
  const a = process.cpuUsage(),
    f = todayOf(d);
  slow = Math.max(slow, worked(a));
  look(f);
  ok(solve(f, 2).length === 1, "day", d, "has more than one way");
  days.add(JSON.stringify([f.rows, f.pieces, f.wishes]));
}
ok(days.size === seeds.length && seeds.length === 728, "a day that came before", days.size);
ok(JSON.stringify(todayOf(20820)) === JSON.stringify(todayOf(20820)), "a day that changes");
ok(slow < 600, "a day takes long to make", slow);
if (bad) process.exit(1);
console.log(
  `all good: ${homes.length} homes with ${ways.join(" ")} ways, and ${seeds.length} days, the slowest made in ${slow.toFixed(0)} ms`,
);
