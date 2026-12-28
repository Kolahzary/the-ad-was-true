/* Simulated players. node test.mjs uses them; in the open page SWEEP() in the console does.
   idle     builds one ketchup and watches
   random   taps anywhere on the screen, twice a second, without looking
   notap    builds sensibly but never squashes a bug
   casual   builds in any order, squashes a bug now and then
   good     builds along the path, squashes fast, uses the soda when it helps */
window.BOT = (kind, seed, endless) => {
  const p = picnic;
  p.setFx(() => {});
  p.ui.modal = "bot";
  p.newGame(null, seed);
  let log = [],
    lw = 1,
    tapA = 0,
    picked = null;
  const K = { idle: [0, 0], random: [0, 0], notap: [0, 60], casual: [0.9, 75], good: [2.5, 20] }[kind],
    rate = K[0];
  let rs = seed * 77 + 1;
  const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const prefer =
    kind == "good"
      ? [1, 4, 0, 3, 5, 8, 7, 2, 10, 6, 9]
      : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
          .map((i) => [rr(), i])
          .sort((a, b) => a[0] - b[0])
          .map((a) => a[1]);
  for (let i = 0; i < 60 * 60 * 12; i++) {
    const G = p.G;
    if (G.over == "win" && endless) p.goOn();
    if (G.over) break;
    if (G.hold) {
      const o = p.offer();
      p.take(o[0].id);
    }
    if (kind == "idle" && !G.started) p.build("ketchup", 0);
    if (kind == "random" && i % 30 == 0) {
      /* the same as in the game: the tray is at the bottom, a card and then a plate builds, a tap on what stands there upgrades it */
      const x = rr() * 420,
        y = rr() * 780,
        k = p.PLATES.findIndex(([a, b]) => Math.hypot(a - x, b - 12 - y) < 34);
      if (y > 645) {
        const type = Object.keys(p.TOWERS)[Math.floor(x / 84)];
        if (!type) p.soda();
        else if (G.wave >= p.TOWERS[type].from) picked = picked == type ? null : type;
      } else if (picked && k >= 0) {
        const t = G.tw[k];
        if (!t) picked = p.build(picked, k) ? null : picked;
        else {
          if (t.type == picked) p.upgrade(k);
          picked = null;
        }
      } else {
        picked = null;
        if (k >= 0 && G.tw[k]) p.upgrade(k);
        else p.squash(x, y);
      }
    }
    if (K[1] && i % K[1] == 0) {
      const types = Object.keys(p.TOWERS).filter((k) => G.wave >= p.TOWERS[k].from);
      const n = G.tw.filter(Boolean).length;
      const cnt = (k) => G.tw.filter((t) => t && t.type == k).length;
      const w = { ketchup: 3, popcorn: 3, slushie: kind == "good" ? 1.2 : 3, mustard: 3 };
      const want = types.sort((a, b) => cnt(a) / w[a] - cnt(b) / w[b])[0];
      const free = prefer.find((i) => !G.tw[i]);
      const cand = G.tw
        .map((t, i) => (t && t.lv < 5 ? [p.upCost(t), i] : null))
        .filter(Boolean)
        .sort((a, b) => a[0] - b[0]);
      if (free !== undefined && (n < 4 || !cand.length || p.TOWERS[want].cost <= cand[0][0] * 1.2)) {
        p.build(want, free);
      } else if (cand.length && G.coins >= cand[0][0]) p.upgrade(cand[0][1]);
    }
    tapA += rate / 60;
    if (tapA >= 1 && G.bugs.length) {
      tapA = 0;
      const b = G.bugs.find((b) => b.carry) || G.bugs[(rr() * G.bugs.length) | 0];
      p.squash(b.x, b.y);
    }
    if (G.soda >= 100 && rate && (kind == "good" ? G.bugs.length > 12 || G.bugs.some((b) => b.carry) : rr() < 0.01))
      p.soda();
    p.step(1 / 60);
    if (p.G.wave != lw || p.G.over) {
      log.push(p.G.slices);
      lw = p.G.wave;
    }
  }
  return { over: p.G.over, w: p.G.wave, lost: p.G.lost, saved: p.G.saved, T: Math.round(p.G.t), log: log.join(",") };
};
window.SWEEP = (n = 8) =>
  ["idle", "random", "notap", "casual", "good"]
    .map((k) => {
      const r = [];
      for (let s = 1; s <= n; s++) r.push(BOT(k, s));
      return `${k}: win ${r.filter((x) => x.over == "win").length}/${n} end[${r.map((x) => (x.over == "win" ? 10 - x.lost : "w" + x.w))}] saved[${r.map((x) => x.saved)}] T~${r[0].T} ex ${r[0].log} / ${r[1].log}`;
    })
    .join("\n");
