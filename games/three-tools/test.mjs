// Saves every house, tries what happens without each of the tools, and lets somebody play who just does something. And the houses of a year of mornings.
import { FACES } from "../../tools/faces.mjs";
import { mirror, pack, unpack } from "./src/code.ts";
import { CODES, DAYS } from "./src/codes.ts";
import { chapters, houses } from "./src/houses.ts";
import { luck, random } from "./src/make.ts";
import { act, begin, copy, future, hands, solve, step, trapped, use } from "./src/rules.ts";
import { DAILY } from "./src/street.ts";
import { todayOf } from "./src/today.ts";
import { CAN, LOST, would } from "./src/words.ts";

let bad = 0;
const ok = (yes, ...what) => {
    if (yes) return;
    bad++;
    console.error("BAD", ...what);
  },
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const look = (h, id = h.id) => {
  const p = h.plan,
    n = p.w * p.h,
    s = begin(p),
    f = future(p, s);
  ok(
    [p.hole, p.leak, p.pipe, p.live, p.drain, p.fire, p.water, p.smoke, p.window].every((l) => l.length === n),
    id,
    "rooms are missing",
  );
  ok(p.tools.length === 3 && new Set(p.tools.map((t) => t.kind)).size === 3, id, "not three tools");
  /* it has to begin badly, and not be lost before anybody could think */
  ok(f.lost && f.all.length >= 3, id, "no trouble, or too much at once", f.all.length);
  const a = solve(p, undefined, 10, 200000);
  ok(a, id, "it can't be saved");
  if (!a) return;
  ok(a.way.length === h.least, id, "the fewest hands are wrong", a.way.length, h.least);
  let q = s;
  for (const x of a.way) {
    ok(!q.lost, id, "lost on the way");
    if (x.tool >= 0) {
      const line = would(p, q, x.tool, x.room);
      ok(line.length > 8, id, "nothing to say");
      ok(!/Rather not/.test(line), id, "the bulb shows the right hand and says", line);
    }
    q = act(p, q, x);
  }
  ok(future(p, q).saved, id, "not saved in the end");
  return a;
};

ok(
  houses.length === 45 &&
    new Set(houses.map((h) => h.id)).size === 45 &&
    new Set(houses.map((h) => h.name)).size === 45,
  "forty-five houses, all different",
);
ok(
  chapters.every((c) => c.houses.length === 5),
  "five in every street",
);
const chance = [];
for (const h of houses) {
  const a = look(h),
    p = h.plan;
  /* from the second house on nobody gets through without all three tools, and hardly anybody by chance */
  if (h.id === "a1") continue;
  p.tools.forEach((t, i) =>
    ok(
      !solve({ ...p, tools: p.tools.map((x, k) => (k === i ? { ...x, uses: 0 } : x)) }, undefined, h.least + 1, 200000),
      h.id,
      "the",
      t.kind,
      "is not needed",
    ),
  );
  const l = luck(p, 400, h.least + 3);
  chance.push(l);
  ok(l < 0.06, h.id, "too easy to save by chance", l);
  ok(a.ways <= 8, h.id, "too many ways", a.ways);
}
for (const h of houses)
  ok(
    h.name.length <= 20 && h.before.length <= 84 && h.after.length <= 110,
    h.id,
    "too much text",
    h.name.length,
    h.before.length,
    h.after.length,
  );
for (const h of DAILY)
  ok(h.name.length <= 24 && h.before.length <= 84 && h.after.length <= 110, h.name, "too much text");
for (const t of [...Object.values(CAN), ...Object.values(LOST).map((l) => l.text)])
  ok(t.length <= 110, "too much text", t);

/* whoever saved the first thirty houses is not told that they have changed */
{
  const { now, changed } = JSON.parse(await FACES("three-tools"));
  ok(!changed.length, "houses that say Updated", changed);
  ok(Object.keys(now).length === 45 && new Set(Object.values(now)).size === 45, "every house has a word of its own");
}

/* the short lines say everything about a house, also in a mirror */
for (const [c] of [...CODES.flat(), ...DAYS]) {
  const p = unpack(c, "x", "");
  ok(pack(p) === c, c, "the short line is not the same house");
  ok(same(mirror(mirror(p)), p), c, "a mirror in a mirror");
}

/* the rules, one by one, in a house of two floors */
{
  const p = unpack("2Bwl.5c05x05c1000.---.", "t", ""),
    s = begin(p);
  let q = step(p, begin(p));
  ok(q.water[1] === 1 && q.fire[2] === 2, "the first step");
  q = step(p, q);
  ok(q.water[1] === 1 && q.water[3] === 1, "water falls through the hole", q.water);
  use(p, s, 0, 2);
  ok(s.fire[2] === 0 && s.smoke[2] && !s.full[0], "water makes smoke out of fire");
  const t = begin(p);
  use(p, t, 2, 2);
  ok(t.fire[2] === 0 && !t.smoke[2] && !t.uses[2], "a blanket makes no smoke");
}
/* the piano: it falls floor by floor, puts out what it lands on, and frightens whoever sleeps there */
{
  const p = unpack("2wlh.0000005f10e000c200.---0.", "t", "");
  let s = begin(p);
  ok(p.piano === 0 && s.piano === 0 && step(p, begin(p)).piano === 0, "the piano stays where there is no hole");
  s = act(p, s, { tool: 2, room: 0, way: "hole" });
  ok(s.piano === 2 && !s.fire[2] && !s.smoke[2], "it puts the fire out, without smoke", s.piano, s.fire);
  ok(act(p, s, { tool: 1, room: 2, way: "cover" }).piano === 2, "a blanket over the hole holds it");
  s = step(p, s);
  ok(s.piano === 4, "and on through the next hole");
  ok(step(p, s).piano === 4, "and there it stays");
  const at = (who) =>
    step({ ...p, ...who }, begin({ ...p, ...who, hole: [true, ...p.hole.slice(1)], fire: p.fire.map(() => 0) }));
  ok(at({ baby: 2 }).lost?.why === "pianobaby", "the baby wakes up");
  ok(at({ cat: 2 }).cat === 0, "the cat jumps");
  const d = at({ dog: 2, live: ["", "", "", "on", "", ""] });
  ok(d.dog === 3 && !d.live[3], "the dog runs next door and pulls out the plug");
  ok(!at({ live: ["", "", "on", "", "", ""] }).live[2], "what is plugged in there is flat");
}
/* the snow: smoke that leaves through the roof, or a fire below it, brings in one lot of water, once */
{
  const p = { ...unpack("2wlh.0000000000000000c0.---.", "t", ""), snow: [true, true, false, false, false, false] },
    from = (o) => ({ ...begin(p), ...o });
  let s = step(p, from({ smoke: [true, false, false, false, false, false] }));
  ok(s.water[0] === 1 && !s.snow[0] && s.snow[1] && !s.smoke[0], "smoke melts it", s.water, s.snow);
  s = step(p, { ...s, smoke: [true, false, false, false, false, false] });
  ok(s.water[0] === 1, "only once");
  ok(step(p, from({ smoke: [false, false, true, false, false, false] })).snow[0], "smoke further down does nothing");
  s = step(p, from({ fire: [1, 0, 0, 0, 0, 0] }));
  ok(!s.fire[0] && s.smoke[0] && !s.snow[0], "a small fire under the roof puts itself out");
  ok(
    unpack(pack({ ...p, piano: 3 }), "t", "").snow[1] && unpack(pack({ ...p, piano: 3 }), "t", "").piano === 3,
    "both are in the short line",
  );
}
/* in the new streets the piano and the snow are not only there to be looked at */
for (const h of houses.slice(30)) {
  const p = h.plan,
    without = (o) => solve({ ...p, ...o }, undefined, h.least, 200000);
  for (const [on, o, what] of [
    [p.piano >= 0, { piano: -1 }, "piano"],
    [p.snow.includes(true), { snow: p.snow.map(() => false) }, "snow"],
  ]) {
    if (!on) continue;
    const a = without(o);
    ok(
      !a || a.way.length !== h.least || a.ways !== solve(p, undefined, h.least, 200000).ways,
      h.id,
      "the",
      what,
      "makes no difference",
    );
  }
}
/* whatever somebody does: the numbers stay sensible, and the same hand always does the same */
const r = random(5),
  pours = { zap: 0, cable: 0, plain: 0 };
for (const h of houses)
  for (let g = 0; g < 60; g++) {
    let s = begin(h.plan);
    for (let k = 0; k < 14 && !s.lost; k++) {
      const l = hands(h.plan, s),
        x = l[Math.floor(r() * l.length)],
        before = JSON.stringify(s),
        q = act(h.plan, s, x);
      /* what the line says about water is what the water does */
      if (x.way === "pour") {
        const line = would(h.plan, s, x.tool, x.room),
          wet = copy(s);
        use(h.plan, wet, x.tool, x.room);
        pours[wet.lost?.why === "zap" ? "zap" : s.live[x.room] ? "cable" : "plain"]++;
        ok(/Rather not/.test(line) === (wet.lost?.why === "zap"), h.id, "says", line, "and then", wet.lost?.why);
        ok(/Put the fire out/.test(line) === (s.fire[x.room] > 0 && !wet.fire[x.room]), h.id, "says", line);
        ok(/cable/.test(line) || !wet.live[x.room] || wet.fire[x.room], h.id, "forgets the cable:", line);
      }
      ok(before === JSON.stringify(s), h.id, "a hand changes the past");
      ok(same(q, act(h.plan, s, x)), h.id, "not always the same");
      ok(
        q.fire.every((f) => f >= 0) && q.water.every((w) => w >= 0) && q.uses.every((u) => u >= 0),
        h.id,
        "less than nothing",
      );
      s = q;
    }
  }
ok(Math.min(...Object.values(pours)) > 20, "too few pours to know", pours);
/* the old dog who is said to wake up for smoke and wet paws: for the piano he never does, whatever somebody tries */
{
  const { plan, before } = houses.find((h) => h.name === "The deaf old dog"),
    why = { smoke: 0, wet: 0, music: 0 };
  let stuck = 0;
  for (let g = 0; g < 1500; g++) {
    let s = begin(plan);
    for (let k = 0; k < 14 && !s.lost; k++) {
      const l = hands(plan, s),
        x = l[Math.floor(r() * l.length)],
        q = act(plan, s, x);
      if (q.awake && !s.awake && !q.lost && x.way !== "bone") {
        const quiet = act({ ...plan, piano: -1 }, { ...s, piano: -1 }, x);
        why[!quiet.awake ? "music" : quiet.water[s.dog] ? "wet" : "smoke"]++;
      }
      if (trapped(plan, q)) stuck++;
      s = q;
    }
  }
  ok(!/music/i.test(before) === !why.music, "house 42 says", before, "and he wakes up for", why);
  ok(stuck > 100, "nobody ever sees him awake with the fire next door", stuck);
}
/* the mornings */
const first = Math.floor(Date.UTC(2026, 11, 28) / 864e5);
for (let d = first; d < first + 365; d++) look(todayOf(d), `day ${d}`);
console.log(
  `45 houses with ${houses.map((h) => h.least).join(" ")} hands, by chance at most ${Math.max(...chance)}; ${DAYS.length} houses for the mornings, and each in a mirror`,
);
{
  /* the hammer speaks of a window only where there is one */
  let said = 0;
  for (const { plan: p } of houses) {
    const tool = p.tools.findIndex((q) => q.kind === "hammer");
    if (tool < 0) continue;
    for (let r = 0; r < p.fire.length; r++) {
      const s = begin(p);
      s.hole[r] = true;
      s.smoke[r] = false;
      const text = would(p, s, tool, r);
      said += /no window/.test(text);
      ok(
        /at the window/.test(text) === p.window[r] && /no window/.test(text) === !p.window[r],
        "the hammer says",
        text,
        "and window is",
        p.window[r],
      );
    }
  }
  ok(said > 5, "hardly any room without a window", said);
}
if (bad) {
  console.error(`${bad} problems`);
  process.exit(1);
}
