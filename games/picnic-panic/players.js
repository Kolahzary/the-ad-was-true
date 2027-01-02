// Simulated players for the tables after the first one. test.mjs uses them.
//   good     looks at the signs, puts bottles where the next wave walks longest, moves them, squashes thieves first
//   still    the same, but never moves a bottle
//   notap    the same as good, but never squashes a bug
//   calm     the same as good, with four taps in five seconds
//   anybody  the same as calm, but squashes whoever comes along and has no eye for umbrellas
//   casual   takes any plate and the bottle there is least of, squashes a bug now and then
//   eye      the same as casual, but shuts umbrellas first
//   thumb    one ketchup, nothing else ever, and two taps a second
//   idle     one ketchup and watching
//   low      the same as good, but leaves the high cake stand empty
//   single   one ketchup on one plate (o.plate), every coin makes it better, never a tap
//   random   taps anywhere on the screen
//   ketchup, popcorn, slushie, mustard    good, but with this one bottle only
const KINDS = {
  good: { taps: 1.5, plan: 1, moves: 1 },
  still: { taps: 1.5, plan: 1 },
  notap: { taps: 0, plan: 1, moves: 1 },
  calm: { taps: 0.8, plan: 1, moves: 1 },
  anybody: { taps: 0.8, plan: 1, moves: 1, blind: 1 },
  low: { taps: 1.5, plan: 1, moves: 1, low: 1 },
  casual: { taps: 0.9 },
  eye: { taps: 0.9, eye: 1 },
  thumb: { taps: 2, one: 1 },
  idle: { taps: 0, one: 1 },
  single: { taps: 0, single: "ketchup" },
  random: { taps: 0, any: 1 },
  ketchup: { taps: 1.5, plan: 1, moves: 1, only: "ketchup" },
  popcorn: { taps: 1.5, plan: 1, moves: 1, only: "popcorn" },
  slushie: { taps: 1.5, plan: 1, moves: 1, only: "slushie" },
  mustard: { taps: 1.5, plan: 1, moves: 1, only: "mustard" },
};
export const player = (rules, kind, table, seed, o = {}) => {
  const K = { ...KINDS[kind], ...o },
    p = rules;
  p.setFx(() => {});
  p.setTable(table);
  p.newGame(null, seed);
  let rs = seed * 77 + 1;
  const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647,
    types = Object.keys(p.TOWERS).filter((k) => !K.only || k == K.only),
    order = p.PLATES.map((_, i) => [rr(), i])
      .sort((a, b) => a[0] - b[0])
      .map((a) => a[1]);
  /* which of the paths' points a bottle on this plate reaches, one point every 20 units */
  const spots = new Map();
  const reach = (path, plate, r) => {
    const id = `${plate},${Math.round(r)}`;
    if (!spots.has(path)) spots.set(path, new Map());
    const m = spots.get(path);
    if (!m.has(id)) {
      const [x, y] = p.PLATES[plate],
        o = [];
      for (let i = 0; i < path.p.length; i += 10) o.push(Math.hypot(path.p[i][0] - x, path.p[i][1] - y) < r);
      m.set(id, o);
    }
    return m.get(id);
  };
  /* how well these bottles (a list of type, level, plate) do against the next wave: about how many bugs they stop */
  const worth = (set) => {
    const S = set.map(([type, lv, plate]) => ({ type, plate, ...p.stat({ type, lv, i: plate }) })),
      tough = p.hpOf(p.G.wave);
    let sum = 0;
    for (const [who, n, gap, , way] of p.waveOf(p.G.wave)) {
      const b = p.BUGS[who],
        lines = b.fly ? p.AIR : p.WAYS.map((w) => w.in),
        on = way == "turns" ? lines : [lines[way || 0]],
        crowd = Math.max(1, n / on.length),
        apart = b.sp * gap * on.length,
        shell = (b.armor || 0) * Math.pow(tough, p.tune("armor"));
      for (const l of on) {
        let dealt = 0;
        const out = b.fly ? null : p.WAYS[lines.indexOf(l)].out,
          parts = out
            ? [
                [l, 1],
                [out, 0.3],
              ]
            : [[l, 1]];
        for (const [path, k] of parts) {
          const slow = [];
          for (const s of S)
            if (s.type == "slushie" && !b.fly)
              reach(path, s.plate, s.range).forEach(
                (v, i) => v && (slow[i] = Math.min(slow[i] ?? 1, b.boss ? (1 + s.slow) / 2 : s.slow)),
              );
          for (const s of S) {
            if (b.fly && (s.type == "popcorn" || s.type == "slushie")) continue;
            let t = 0;
            reach(path, s.plate, s.range).forEach((v, i) => v && (t += 20 / b.sp / (slow[i] ?? 1)));
            if (!t) continue;
            const inside = Math.min(crowd, 1 + (t * b.sp) / apart),
              hit =
                s.type == "popcorn"
                  ? Math.min(crowd, 1 + (1.4 * s.r) / apart)
                  : s.type == "mustard"
                    ? Math.min(crowd, 1 + 50 / apart)
                    : s.type == "slushie"
                      ? inside
                      : 1,
              d = s.type == "ketchup" || s.type == "popcorn" ? Math.max(s.dmg * 0.3, s.dmg - shell) : s.dmg;
            dealt += k * d * s.rate * hit * (t + (crowd - 1) * gap * on.length);
          }
        }
        const need = crowd * b.hp * tough;
        sum += crowd * (b.grab || 1) * (b.boss ? 2 : 1) * (1 - Math.exp((-1.2 * dealt) / need));
      }
    }
    return sum;
  };
  const now = () => p.G.tw.map((t, i) => t && [t.type, t.lv, i]).filter(Boolean);
  let plan = null,
    seen = "";
  const buy = () => {
    const G = p.G,
      key = G.wave + JSON.stringify(now());
    if (key != seen) {
      seen = key;
      plan = null;
      const have = now(),
        base = worth(have);
      const add = (set, cost, act) => {
        const q = (worth(set) - base) / cost;
        if (!plan || q > plan.q) plan = { q, cost, act };
      };
      p.PLATES.forEach((_, i) => {
        if (K.low && i === p.T.stand) return;
        const t = G.tw[i];
        if (!t)
          for (const k of types.filter((k) => p.open(k) && !p.there(k)))
            add([...have, [k, 1, i]], p.price(k), () => p.build(k, i));
        else if (t.lv < p.top(i))
          add(
            have.map((h) => (h[2] == i ? [h[0], h[1] + 1, i] : h)),
            p.upCost(t),
            () => p.upgrade(i),
          );
      });
    }
    if (plan && G.coins >= plan.cost) plan.act();
  };
  const move = () => {
    for (let k = 0; k < 5; k++) {
      const have = now(),
        base = worth(have);
      let best = null;
      for (const h of have)
        p.PLATES.forEach((_, b) => {
          const u = p.G.tw[b],
            a = h[2];
          if (a == b || h[1] > p.top(b) || u?.lv > p.top(a) || (K.low && b === p.T.stand) || (u && u.type == h[0]))
            return;
          const v = worth(have.map((x) => (x[2] == a ? [x[0], x[1], b] : x[2] == b ? [x[0], x[1], a] : x)));
          if (v > (best?.v ?? base * 1.03 + 0.01)) best = { v, a, b };
        });
      if (!best) break;
      p.moveTo(best.a, best.b);
    }
  };
  const casual = () => {
    const G = p.G,
      open = types.filter((k) => p.open(k) && !p.there(k)),
      count = (k) => G.tw.filter((t) => t?.type == k).length,
      want = open.sort((a, b) => count(a) - count(b))[0],
      free = order.find((i) => !G.tw[i]),
      up = G.tw
        .map((t, i) => (t && t.lv < p.top(i) ? [p.upCost(t), i] : null))
        .filter(Boolean)
        .sort((a, b) => a[0] - b[0])[0];
    if (want && free !== undefined && (G.tw.filter(Boolean).length < 4 || !up || p.price(want) <= up[0] * 1.2))
      p.build(want, free);
    else if (up && G.coins >= up[0]) p.upgrade(up[1]);
  };
  let tap = 0,
    picked = null,
    wave = 0,
    sides = "",
    was = [];
  const log = [];
  for (let i = 0; i < 60 * 60 * 12 && !p.G.over; i++) {
    const G = p.G;
    if (G.hold) {
      const l = p.offer(),
        t = K.one && l.find((q) => q.id == "thumb");
      p.take((t || l[0]).id);
    }
    if (K.single) {
      if (i % 30 == 0) {
        if (G.tw[o.plate]) p.upgrade(o.plate);
        else if (!G.tw.some((t) => t && !p.T.set) && p.open(K.single)) p.build(K.single, o.plate);
      }
    } else if (K.one) {
      if (!G.started)
        p.build(
          "ketchup",
          p.PLATES.map((_, i) => [worth([["ketchup", 1, i]]), i])
            .sort((a, b) => b[0] - a[0])
            .find(([, i]) => !G.tw[i])[1],
        );
    } else if (o.plan) {
      /* a fixed plan: [type, plate] in this order, then the better ones first */
      if (i % 20 == 0) {
        const n = o.plan.find(([k, i]) => !G.tw[i] && p.open(k)),
          up = o.plan
            .filter(([, i]) => G.tw[i] && G.tw[i].lv < p.top(i))
            .sort((a, b) => G.tw[a[1]].lv - G.tw[b[1]].lv)[0],
          have = G.tw.filter(Boolean).length;
        if (n && have < (o.width ?? 4)) p.build(...n);
        else if (up && (!n || p.upCost(G.tw[up[1]]) <= p.price(n[0]) * 1.3)) p.upgrade(up[1]);
        else if (n) p.build(...n);
      }
    } else if (K.any) {
      if (i % 30 == 0) {
        const x = rr() * 420,
          y = rr() * 780,
          k = p.PLATES.findIndex(([a, b]) => Math.hypot(a - x, b - 12 - y) < 34);
        if (y > 645) {
          const type = types[Math.floor(x / 84)];
          if (!type) p.soda();
          else picked = picked == type ? null : type;
        } else if (picked && k >= 0) {
          if (!G.tw[k]) p.build(picked, k);
          else if (G.tw[k].type == picked) p.upgrade(k);
          picked = null;
        } else {
          picked = null;
          if (k >= 0 && G.tw[k]) p.upgrade(k);
          else p.squash(x, y);
        }
      }
    } else {
      if (K.moves && !G.active && wave != G.wave && !G.hold) {
        wave = G.wave;
        /* moving pays when somebody comes from another side */
        const from = [
          ...new Set(p.waveOf(wave).flatMap(([who, , , , way]) => (p.BUGS[who].fly ? [] : [way ?? 0]))),
        ].join();
        if (from != sides) move();
        sides = from;
      }
      if (i % (K.plan ? 20 : 75) == 0) K.plan ? buy() : casual();
    }
    /* a finger is a quarter of a second late and not exact */
    if (i % 5 == 0) was = G.bugs.map((b) => [b, b.x, b.y]).concat(was.slice(0, 0));
    if (i == 900 && !G.started) p.startWave();
    tap += K.taps / 60;
    if (tap >= 1 && G.bugs.length) {
      tap = 0;
      const b =
          (((K.plan && !K.blind) || K.eye) && G.bugs.find((b) => b.cover)) ||
          G.bugs.find((b) => b.carry) ||
          G.bugs[(rr() * G.bugs.length) | 0],
        a = rr() * 6.3,
        r = rr() * 12;
      p.squash(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
    }
    if (G.soda >= 100 && K.taps && G.active && (G.bugs.length > 12 || G.bugs.some((b) => b.carry))) p.soda();
    p.step(1 / 60);
    if (p.G.wave != log.length + 1 || p.G.over) log.push(p.G.slices);
  }
  const G = p.G;
  return {
    win: G.over == "win",
    wave: G.wave,
    slices: G.slices,
    lost: G.lost,
    soaked: p.soaked(),
    T: Math.round(G.t),
    log,
    coins: G.coins,
    tw: G.tw.map((t) => t && t.type[0] + t.lv).join(" "),
  };
};
export const kinds = Object.keys(KINDS);
