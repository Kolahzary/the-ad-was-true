// node count.mjs NIGHT [ROUNDS] ['{"men":900}'] : many plans on one night, from "only shoots" to every place taken. Prints who wins and what the first helper is worth.
import { fork } from "node:child_process";
import { levels } from "./src/levels.ts";
import { HANDS, play } from "./src/players.ts";
import { stars } from "./src/rules.ts";
const [which = "0", rounds = "2", change = "{}", only = ""] = process.argv.slice(2),
  at = Number.isNaN(+which) ? levels.findIndex((l) => l.id === which) : +which,
  l = { ...levels[at], ...JSON.parse(change) },
  N = l.where === "bridge" ? "ABCD" : l.where === "snail" ? "EFGHI" : "KLMNO";
const text = (p) =>
  (p.list.map(([q, k]) => N[q] + { bow: "b", cat: "c", net: "n", drum: "d" }[k]).join(" ") || "-") +
  (p.more ? ` +${p.more[0]}` : "") +
  (p.fetch === false ? " nofetch" : "");
const run = (plan) => {
  let won = 0,
    st = 0,
    chest = 0,
    home = 0,
    sec = 0;
  const why = {};
  for (const h of ["usual", "clumsy"])
    for (let s = 0; s < +rounds; s++) {
      const g = play(l, plan, HANDS[h], s * 11 + 2);
      sec += g.t;
      if (g.over === "won") {
        won++;
        st += stars(g);
        chest += g.chest;
        home += g.purse;
      } else why[g.why || "long"] = (why[g.why || "long"] ?? 0) + 1;
    }
  const n = 2 * +rounds;
  return { won, n, st: st / (won || 1), chest: chest / (won || 1), home: home / (won || 1), sec: sec / n, why };
};
if (process.send) process.on("message", (plan) => process.send({ plan, r: run(plan) }));
else {
  const plans = [],
    K = l.kinds,
    P = l.places.map((_, i) => i);
  plans.push({ list: [], fetch: true }, { list: P.map((q) => [q, K[0]]), more: "last", fetch: false });
  /* the same everywhere, every place as the first one */
  for (const k of K)
    if (k !== "drum")
      for (const q of P) plans.push({ list: [q, ...P.filter((o) => o !== q)].map((o) => [o, k]), more: "last" });
  for (const q of P) plans.push({ list: [[q, K[0]]], more: "last" });
  /* mixed: drawn by lot, always the same ones */
  let r = 7;
  const rnd = (n) => ((r = (r * 9301 + 49297) % 233280), Math.floor((r / 233280) * n));
  for (let i = 0; i < 40; i++) {
    const o = [...P].sort(() => rnd(2) - 0.5),
      list = o.map((q) => [q, K[rnd(K.length)]]);
    plans.push({ list, more: i % 3 ? "last" : "first" });
  }
  const todo = [...new Map(plans.map((p) => [text(p), p])).values()].filter((p) => !only || text(p).includes(only)),
    out = [];
  let open = todo.length;
  const done = () => {
    out.sort((a, b) => b.r.won - a.r.won || b.r.st - a.r.st);
    const line = ({ plan, r }) =>
      `${text(plan).padEnd(24)} ${r.won}/${r.n} *${r.st.toFixed(1)} chest ${Math.round(r.chest)} home ${Math.round(r.home)} ${Math.round(r.sec)}s ${JSON.stringify(r.why)}`;
    console.log(
      `${at + 1} ${l.name}: ${out.filter((o) => o.r.won >= o.r.n * 0.8).length} of ${out.length} plans win nearly always, ${out.filter((o) => o.r.won <= o.r.n * 0.2).length} nearly never`,
    );
    for (const o of out.slice(0, 12)) console.log("  ", line(o));
    console.log("   ... lazy ones:");
    for (const o of out.filter((o) => new Set(o.plan.list.map((q) => q[1])).size < 2)) console.log("  ", line(o));
    const first = {};
    for (const o of out)
      if (new Set(o.plan.list.map((q) => q[1])).size > 1) {
        const k = text({ list: o.plan.list.slice(0, 1) });
        (first[k] ??= []).push(o.r.won / o.r.n);
      }
    console.log(
      "   first helper, share won:",
      Object.entries(first)
        .map(([k, v]) => [k, v.reduce((a, b) => a + b) / v.length])
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${k} ${Math.round(v * 100)}%`)
        .join(", "),
    );
  };
  for (let i = 0; i < 4; i++) {
    const c = fork(import.meta.filename, process.argv.slice(2));
    const give = () => {
      const p = todo.shift();
      p ? c.send(p) : c.kill();
    };
    c.on("message", (m) => {
      out.push(m);
      if (!--open) done();
      give();
    });
    give();
  }
}
