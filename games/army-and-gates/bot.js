/* Simulated players for balancing. Load in the page, then: BOTS() */
window.BOT = (kind, lv, perks = {}, rs = 1, tries = 0) => {
  const a = army,
    K = {
      idle: {},
      poor: { miss: 0.35, slow: 0.5 },
      casual: { miss: 0.15, slow: 0.22 },
      good: { miss: 0, slow: 0.05 },
    }[kind];
  const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) rr();
  a.newRun(lv, perks, null, tries);
  const G = a.G,
    pick = new Map();
  let next = 0;
  const val = (g, n) => (g.op == "+" ? g.v : g.op == "-" ? -g.v : g.op == "x" ? n * (g.v - 1) : -n / 2);
  for (let i = 0; i < 60 * 200 && !G.over; i++) {
    if (kind != "idle" && G.t >= next) {
      next = G.t + K.slow + 0.05;
      let tx = 0;
      const near = G.ents.filter((e) => !e.used && e.y > 0).sort((p, q) => p.y - q.y),
        g = near[0],
        en = G.en.filter((e) => e.y < 26 && e.y > 0);
      const ex = en.length ? en.reduce((s, e) => s + e.x, 0) / en.length : 0;
      if (G.boss) {
        tx = G.boss.x;
        if (!G.boss.tele.length && en.length) tx = ex;
        for (const s of G.boss.tele)
          if (Math.abs(s.x - G.x) < 1.25 + G.r * 0.6) {
            if (!pick.has(s)) pick.set(s, rr() < K.miss);
            if (!pick.get(s)) tx = s.x > 0 ? s.x - 2.9 : s.x + 2.9;
          }
        if (G.boss.tele.length > 1 && kind == "good") {
          let b = -9,
            bx = 0;
          for (let x = -2.7; x <= 2.7; x += 0.3) {
            const m = Math.min(...G.boss.tele.map((s) => Math.abs(s.x - x))) - Math.abs(x - G.x) * 0.1;
            if (m > b) {
              b = m;
              bx = x;
            }
          }
          tx = bx;
        }
      } else if (g && g.k == "gate") {
        const pair = near.filter((e) => e.k == "gate" && Math.abs(e.y - g.y) < 1);
        if (pair.length > 1) {
          let w = pair.reduce((p, q) => (val(p, G.n) >= val(q, G.n) ? p : q));
          if (!pick.has(g.id)) pick.set(g.id, rr() < K.miss);
          if (pick.get(g.id)) w = pair.find((q) => q != w);
          tx = w.s * 1.6;
          if (en.length && g.y > 10) tx = ex;
        } else {
          const threat = en.some((e) => e.y < (kind == "good" ? 15 : 10));
          tx = threat ? ex : g.s * 1.7;
          if (g.y < 5) tx = (g.v > 0 ? 1 : -1) * g.s * 1.7;
        }
      } else if (g && g.k == "crate") {
        const threat = en.some((e) => e.y < (kind == "good" ? 13 : 8));
        tx = threat ? ex : g.x;
        if (g.y < 4) tx = -g.x;
      } else if (g && g.k == "pick") {
        if (!pick.has("gun")) pick.set("gun", rr() < 0.5 ? 3 : 4);
        const p = near.find((e) => e.k == "pick" && e.kind == pick.get("gun"));
        tx = en.some((e) => e.y < 6) ? ex : p.s * 1.6;
        if (g.y < 6) tx = p.s * 1.6;
      } else if (g && g.k == "saw") {
        tx = g.y < 9 ? (Math.sin((G.t + g.y / 6.5) * g.sp + g.ph) > 0 ? -1.9 : 1.9) : ex;
      } else if (en.length) tx = ex;
      G.tx = tx + (rr() - 0.5) * (kind == "poor" ? 1.2 : kind == "casual" ? 0.6 : 0.1);
    }
    a.step(1 / 60);
  }
  return {
    over: G.over || "time",
    n: G.n,
    par: Math.round(G.L.par),
    t: Math.round(G.t),
    at: G.boss ? "boss" + Math.round((G.boss.hp / G.boss.max) * 100) : Math.round((G.d / G.L.len) * 100) + "%",
    w: G.w,
    kind: G.w > 2 ? G.kind : 0,
  };
};
/* A campaign: retry a level until won, take a random perk after it. */
window.RUN = (kind, rs = 1, top = 10) => {
  let perks = {},
    out = [],
    tot = 0;
  const rr = () => (rs = (rs * 48271) % 2147483647) / 2147483647;
  for (let lv = 1; lv <= top; lv++) {
    let k = 0,
      r;
    do {
      r = BOT(kind, lv, { ...perks }, ((rr() * 1e9) | 0) + 1, k);
      k++;
      tot += r.t;
    } while (r.over != "win" && k < 8);
    out.push((r.over == "win" ? "" : "FAIL") + k + ":" + r.n + "/" + r.par + (r.over == "win" ? "" : r.at));
    if (r.over != "win") break;
    const p = army.PERKS.filter((p) => (perks[p.id] || 0) < p.max);
    const c = p[(rr() * p.length) | 0];
    perks[c.id] = (perks[c.id] || 0) + 1;
  }
  return kind + " " + out.join("  ") + "  " + Math.round(tot / 60) + "min";
};
window.BOTS = (top = 10, n = 2) => {
  const f = army.setFx(() => {});
  army.V.mode = "paused";
  const o = [];
  for (const k of ["poor", "casual", "good"]) for (let i = 1; i <= n; i++) o.push(RUN(k, i * 911, top));
  army.setFx(f);
  return o.join("\n");
};
/* One level, many players, with an average set of perks: win rate and survivors against par. */
window.TABLE = (n = 8, top = 12) => {
  const f = army.setFx(() => {});
  army.V.mode = "paused";
  let q = 7;
  const rr = () => (q = (q * 48271) % 2147483647) / 2147483647,
    o = [];
  for (let lv = 1; lv <= top; lv++) {
    let line = lv + ":";
    for (const k of ["poor", "casual", "good"]) {
      let w = 0,
        s = 0,
        t = 0,
        at = {};
      for (let i = 0; i < n; i++) {
        const perks = {};
        for (let j = 1; j < lv; j++) {
          const p = army.PERKS.filter((p) => (perks[p.id] || 0) < p.max),
            c = p[(rr() * p.length) | 0];
          perks[c.id] = (perks[c.id] || 0) + 1;
        }
        const r = BOT(k, lv, perks, ((rr() * 1e9) | 0) + 1);
        t = Math.max(t, r.t);
        if (r.over == "win") {
          w++;
          s += r.n / r.par;
        } else {
          const a = r.at.startsWith("boss") ? "boss" : Math.round(parseInt(r.at) / 10) * 10 + "%";
          at[a] = (at[a] || 0) + 1;
        }
      }
      line += `  ${k} ${w}/${n} x${(s / (w || 1)).toFixed(1)} ${Object.entries(at)
        .map((e) => e.join("*"))
        .join(" ")}`;
    }
    o.push(line);
  }
  army.setFx(f);
  return o.join("\n");
};

window.THINK = () => {
  const a = army;
  {
    const G = a.G;
    if (!G || G.over) return;
    const near = G.ents.filter((e) => !e.used && e.y > 0).sort((p, q) => p.y - q.y),
      g = near[0],
      en = G.en.filter((e) => e.y < 18 && e.y > 0),
      ex = en.length ? en.reduce((s, e) => s + e.x, 0) / en.length : 0,
      val = (g) => (g.op == "+" ? g.v : g.op == "-" ? -g.v : g.op == "x" ? G.n * (g.v - 1) : -G.n / 2);
    let tx = ex;
    if (G.boss) {
      tx = G.boss.x;
      for (const s of G.boss.tele) if (Math.abs(s.x - G.x) < 1.3 + G.r * 0.6) tx = s.x > 0 ? s.x - 2.9 : s.x + 2.9;
    } else if (g && g.k == "gate") {
      const pr = near.filter((e) => e.k == "gate" && Math.abs(e.y - g.y) < 1);
      tx =
        pr.length > 1
          ? pr.reduce((p, q) => (val(p) >= val(q) ? p : q)).s * 1.6
          : en.length && en.some((e) => e.y < 12)
            ? ex
            : g.s * 1.7;
      if (pr.length < 2 && g.y < 5) tx = (g.v > 0 ? 1 : -1) * g.s * 1.7;
    } else if (g && g.k == "crate") {
      tx = en.some((e) => e.y < 11) ? ex : g.x;
      if (g.y < 4) tx = -g.x;
    } else if (g && g.k == "pick") tx = near.find((e) => e.k == "pick" && e.kind == (window.PICK || 4)).s * 1.6;
    else if (g && g.k == "saw") tx = Math.sin((G.t + g.y / 6.5) * g.sp + g.ph) > 0 ? -1.9 : 1.9;
    G.tx = tx;
  }
};

/* advance the visible game by s seconds, or until cond(G) */
window.ADV = (s, cond) => {
  const a = army;
  for (let i = 0; i < s * 60; i++) {
    if (!a.G.over) {
      if (i % 4 == 0) THINK();
      a.step(1 / 60);
    }
    a.render(1 / 60);
    if (cond && cond(a.G)) break;
  }
  a.hud();
  const G = a.G;
  return [
    G.lv,
    "n" + G.n,
    "d" + Math.round(G.d) + "/" + G.L.len,
    G.over,
    "en" + G.en.length,
    G.boss && Math.round(G.boss.hp),
  ].join(" ");
};
window.LV = (lv, perks = {}, n) => {
  army.save = { lv, perks, best: 0, tries: 0 };
  army.play();
  if (n) army.G.n = n;
  army.V.mode = "hold";
};

/* what kills the good player */
window.WHY = (lvs, n = 24) => {
  army.V.mode = "paused";
  let q = 99;
  const rr = () => (q = (q * 48271) % 2147483647) / 2147483647;
  return lvs
    .map((lv) => {
      const c = {};
      let w = 0,
        cur;
      const f = army.setFx((k, a, b) => {
        if (k == "lose") {
          cur =
            b + "@" + (army.G.boss ? "boss" : (army.G.L.rows.filter((r) => r.y < army.G.d + 3).pop() || { c: "-" }).c);
        }
      });
      for (let i = 0; i < n; i++) {
        const perks = {};
        for (let j = 1; j < lv; j++) {
          const p = army.PERKS.filter((p) => (perks[p.id] || 0) < p.max),
            x = p[(rr() * p.length) | 0];
          perks[x.id] = (perks[x.id] || 0) + 1;
        }
        const r = BOT("good", lv, perks, ((rr() * 1e9) | 0) + 1);
        if (r.over == "win") w++;
        else {
          const k = cur + (r.at.startsWith("boss") ? "" : " " + r.at);
          c[k] = (c[k] || 0) + 1;
        }
      }
      army.setFx(f);
      return lv + " won " + w + "/" + n + " " + JSON.stringify(c);
    })
    .join("\n");
};
