// Puts everything in its place, every frame.
import { figures } from "../../../shared/kit";
import { still } from "../../../shared/kit";
import { TAU, clamp, lerp } from "../../../shared/maths.ts";
import { CONF, gun, hit, puff, ring, sparks } from "./effects.js";
import { FORM, G, RW, SHOWN } from "./rules.js";
import {
  I,
  LOOK,
  M,
  TIER,
  U,
  V,
  bossG,
  cam,
  drop,
  gateText,
  good,
  hotC,
  isles,
  ren,
  retext,
  rgb,
  road,
  scene,
  teles,
} from "./scene.js";
import { tone } from "./sound.js";

/* ================= drawing ================= */
const m4 = {};
const place = (im, i, x, h, y, ry, rx, rz, s, sz = s) => {
  m4.e.set(rx, ry, rz);
  m4.q.setFromEuler(m4.e);
  m4.p.set(x, h, -y);
  m4.s.set(s, s, sz);
  m4.m.compose(m4.p, m4.q, m4.s);
  im.setMatrixAt(i, m4.m);
};
/* step of the run, how far the limbs swing, white flash, gun kick */
const act = (im, i, a, b, c = 0, d = 0) => {
  const q = im.a.array;
  i *= 4;
  q[i] = a;
  q[i + 1] = b;
  q[i + 2] = c;
  q[i + 3] = d;
};
const flat = (k, x, h, y, r, w, l, c, al, fl, add) => {
  const m = I.sp,
    i = m.n * 4;
  if (m.n >= m.max) return;
  m.n++;
  const a = m.geometry.attributes,
    p = a.iP.array,
    s = a.iS.array,
    q = a.iC.array,
    z = rgb(c);
  p[i] = x;
  p[i + 1] = h;
  p[i + 2] = -y;
  p[i + 3] = r;
  s[i] = w;
  s[i + 1] = l;
  s[i + 2] = k + 0.1;
  s[i + 3] = fl + Math.min(0.49, add * 0.5);
  q[i] = z[0];
  q[i + 1] = z[1];
  q[i + 2] = z[2];
  q[i + 3] = al;
};
const back = (t) => (t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2);
const render = (dt) => {
  V.t += dt;
  const t = V.t,
    w = gun(),
    L = LOOK[w],
    far = TIER[V.q.tier].far;
  let me = 0,
    en = 0,
    br = 0,
    shE = 0;
  const S = 0.62,
    win = G.over == "win";
  U.uT.value = t;
  U.uGo.value = G.d;
  I.sp.n = 0;
  V.glow = Math.max(0, V.glow - dt * 3.5);
  V.gunT = Math.max(0, V.gunT - dt * 0.9);
  V.run += ((G.run || V.mode == "title" ? 1 : 0) - V.run) * Math.min(1, dt * 8);
  V.spin = w == 3 && !G.over ? V.spin + dt * (10 + 24 * G.heat) : V.spin;
  if (w == 3 && !G.over && G.heat > 0.15 && G.hot < 0 && Math.random() < dt * 14 * G.heat)
    puff(G.x, 0.6, 1, 1, "#ffffff", 0.5 + G.r * 0.5, 1);
  U.uSpin.value = V.spin % TAU;
  U.uPop.value = (win ? 1.05 : 1.38) + (still ? 0 : Math.sin(Math.min(1, V.gunT) * Math.PI) * 0.75);
  if (I.gun.geometry !== M.guns[w]) I.gun.geometry = M.guns[w];
  /* squad eases into formation; new soldiers pop up from the middle */
  for (let i = V.vis; i < G.vis; i++) V.born[i] = t + Math.min(0.35, (i - V.vis) * 0.006);
  V.vis = G.vis;
  if (G.over != "lose" || (G.br && G.n))
    for (let i = 0; i < G.vis; i++) {
      const f = FORM[i],
        x = G.x + f[0] * G.c * (G.sq || 1) + (G.tx - G.x) * 0.05,
        y = f[1] * G.c,
        p = t * 13 + i * 1.7,
        b = clamp((t - (V.born[i] ?? -9)) * 4, still ? 1 : 0.01, 1);
      let h = Math.abs(Math.sin(p)) * 0.08 * V.run;
      if (!still) h += Math.max(0, Math.sin(V.gunT * 9 - Math.sqrt(i) * 0.35)) * 0.4 * V.gunT;
      const k = (V.kick[i] = Math.max(0, (V.kick[i] || 0) - dt * 11));
      place(
        I.me,
        me,
        x,
        win ? Math.abs(Math.sin(t * 7 + i)) * 0.45 : h,
        y - k * 0.03,
        win ? Math.sin(t * 3 + i) * 0.6 + Math.PI : -(G.tx - G.x) * 0.14,
        win ? -0.38 : -0.1 * V.run,
        Math.sin(p) * 0.07 * V.run,
        S * back(b),
      );
      act(I.me, me++, p, win ? 0.5 : 0.85 * V.run, V.glow * 0.35 * (1 - Math.min(1, i / 140)), k);
    }
  I.gun.count = me;
  for (const e of G.en) {
    if (e.y > 70) continue;
    const p = t * 12 + e.ph,
      k = e.kind,
      s = (k ? 1.6 : 0.68 * (1 + Math.min(0.3, Math.log(e.max + 1) / 16))) * (e.hit > 0 ? 1.12 : 1),
      im = k ? I.br : I.en,
      i = k ? br : en;
    if (i >= (k ? 30 : 330)) continue;
    k ? br++ : en++;
    if (e.y < far && !k) shE = en;
    place(
      im,
      i,
      e.x,
      Math.abs(Math.sin(p)) * 0.1 * (k ? 1.4 : 1),
      e.y,
      Math.sin(p * 0.5) * 0.12,
      0.14,
      Math.sin(p) * 0.1,
      s,
    );
    act(im, i, p, k ? 0.6 : 0.9, e.hit > 0 ? 0.22 : 0);
    if (e.hit > 0.05 && Math.random() < 0.4)
      hit(e.x + (Math.random() - 0.5) * e.r, e.y - e.r, (k ? 1.1 : 0.5) * (0.6 + Math.random() * 0.8), k ? 0.55 : 0.34);
  }
  /* the boss calls imps in small numbers, so the list is not sorted: count shadows only up to the last near one */
  for (const d of V.dead) {
    d.t -= dt;
    d.vh -= 16 * dt;
    d.x += d.vx * dt;
    d.y += (d.vy - (G.run || 0) * 0.4) * dt;
    d.h += d.vh * dt;
    d.a += d.w * dt;
    const s = S * d.s * clamp(d.t * 4, 0, 1),
      b = d.s > 2;
    const im = d.kind ? (b ? I.br : I.en) : I.me,
      i = d.kind ? (b ? br : en) : me;
    if (i < (d.kind ? (b ? 40 : 420) : SHOWN + 70)) {
      d.kind ? (b ? br++ : en++) : me++;
      place(im, i, d.x, d.h, d.y, d.a, d.a * 1.3, 0, b ? s * 0.8 : s);
      act(im, i, d.a * 2, 1.2, d.t > 0.82 ? 0.6 : 0);
    }
  }
  V.dead = V.dead.filter((d) => d.t > 0);
  /* shots */
  const lc = w == 3 ? hotC() : L.c,
    lw = w == 3 ? L.w * (0.8 + 0.45 * G.heat) : L.w;
  for (const q of G.bul) {
    const x = q.x + 0.15 * clamp(1 - q.y / 12, 0, 1),
      l = w == 4 ? clamp((q.y - G.r * 0.4) * 2, 1.2, L.l) : L.l;
    if (L.two) for (const s of [-0.1, 0.1]) flat(3, x + s, 0.6, q.y + 0.3, 0, L.w, l, L.c, 1, 1, 0);
    else {
      if (w == 4) flat(3, x, 0.58, q.y, 0, L.w * 2.1, l * 1.1, L.c, 0.45, 1, 0.5);
      flat(3, x, 0.6, q.y + 0.3, 0, lw, l, lc, 1, 1, w == 3 ? G.heat * 0.3 : 0);
    }
  }
  for (const p of V.fly) {
    p.t -= dt;
    if (p.t <= 0) continue;
    p.vh -= p.g * dt;
    p.x += p.vx * dt;
    p.y += (p.vy - (G.run || 0) * (p.flat && p.y < 1.5 ? 0 : 0.75)) * dt;
    p.h = Math.max(0.05, p.h + p.vh * dt);
    p.r += p.vr * dt;
    const u = 1 - p.t / p.T,
      z = lerp(p.a0, p.a1, 1 - (1 - u) * (1 - u));
    flat(p.k, p.x, p.h, p.y, p.r, z, z, p.c, p.al * Math.min(1, (1 - u) * 2.2), p.flat, p.add);
  }
  V.fly = V.fly.filter((p) => p.t > 0);
  let k = 0;
  const col = m4.c;
  for (const p of V.bits) {
    p.t -= dt;
    p.vh -= 13 * dt;
    p.x += p.vx * dt;
    p.y += (p.vy - (G.run || 0) * 0.5) * dt;
    p.h += p.vh * dt;
    p.a += p.w * dt;
    if (p.h < 0.05 && Math.abs(p.x) < RW) {
      p.h = 0.05;
      p.vh *= -0.4;
    }
    if (k < 260) {
      place(
        I.bit,
        k,
        p.x,
        p.h,
        p.y,
        p.a,
        p.a * 0.7,
        0,
        p.r * Math.min(1, p.t * 3) * 1.5,
        p.r * Math.min(1, p.t * 3) * 0.8,
      );
      I.bit.setColorAt(k++, col.set(p.c));
    }
  }
  V.bits = V.bits.filter((p) => p.t > 0);
  /* things on the road */
  const seen = new Set();
  for (const e of G.ents) {
    const o = V.obj.get(e.id);
    if (!o) continue;
    seen.add(e.id);
    o.position.z = -e.y;
    o.k = Math.max(0, (o.k || 0) - dt * 7);
    if (e.k == "gate") {
      const ok = good(e),
        c = ok ? "#1583ff" : "#f5301c",
        u = o.pane.material.uniforms;
      retext(o.lab, gateText(e));
      if (o.ok !== ok) {
        if (o.ok === false) {
          ring((e.s * RW) / 2, e.y, "#3d9bff", 6, 0.5, 1.1, { flat: 0, r: 0 });
          sparks((e.s * RW) / 2, e.y - 0.2, 1.4, 14, "#5fc8ff", 7, 0.4);
          tone(880, 0.2, "triangle", 0.2, 1320);
        }
        o.ok = ok;
        u.uC.value.set(...rgb(c));
        u.uS.value = ok ? 1 : -1;
        o.frame.geometry = M.frames[ok ? 1 : 0];
      }
      u.uK.value = o.k;
      o.lab.scale.setScalar(1 + o.k * 0.12);
      o.pane.scale.setScalar(1 + o.k * 0.015);
      if (o.visible) flat(0, (e.s * RW) / 2, 0.05, e.y - 0.35, 0, 4.4, 2.6, ok ? "#4aa8ff" : "#ff5a45", 0.6, 1, 0.25);
      if (o.sub) {
        o.sub.visible = G.lv < 3 && !e.used;
        o.sub.position.y = 3.25 + Math.sin(t * 6) * 0.08;
      }
      if (e.y < -1) o.visible = false;
    }
    if (e.k == "pick") {
      o.visible = !e.used;
      o.top.position.y = 1.72 + Math.sin(t * 4 + e.s) * 0.08;
      o.top.rotation.y = Math.sin(t * 2 + e.s) * 0.45;
      const on = (G.x >= 0 ? 1 : -1) == e.s;
      o.scale.setScalar((o.sz = (o.sz || 1) + ((on ? 1.07 : 0.95) - (o.sz || 1)) * Math.min(1, dt * 10)));
      o.pane.material.uniforms.uK.value = on ? 0.35 : 0;
    }
    if (e.k == "crate") {
      retext(o.lab, figures(Math.max(0, Math.ceil(e.hp / (e.unit || 1)))));
      o.scale.set(1 + o.k * 0.06, 1 - o.k * 0.05, 1);
      o.crack.material.opacity = clamp((1 - e.hp / e.max) * 1.3 - 0.1, 0, 0.85);
      o.top.position.y = 2.4 + Math.sin(t * 4) * 0.1;
      o.top.rotation.y = o.gun ? Math.sin(t * 2) * 0.5 : Math.sin(t * 2) * 0.25;
      if (o.gun) {
        const n = G.w < 2 ? G.w + 1 : G.w > 2 ? G.kind : t % 1.6 < 0.8 ? 3 : 4;
        if (o.top.geometry !== M.gunsBig[n]) o.top.geometry = M.gunsBig[n];
        flat(1, e.x, 2.4 + Math.sin(t * 4) * 0.1, e.y + 0.8, t * 0.6, 3, 3, LOOK[n].c, 0.5, 0, 0.3);
        flat(0, e.x, 2.4, e.y + 0.7, 0, 2.6, 2.6, "#ffffff", 0.55, 0, 0.2);
      }
    }
    if (e.k == "crowd") {
      o.visible = e.v > 0 && !G.over;
      retext(o.lab, figures(e.v));
    }
    if (e.k == "door") {
      /* it swings open for enough people, and only shivers for too few */
      const u = G.over == "win" ? Math.min(1, (o.open = (o.open || 0) + dt * 1.6)) : 0;
      o.leaves.forEach(
        (l, i) => (l.rotation.y = (i ? -1 : 1) * back(u) * 1.75 + (still ? 0 : Math.sin(t * 60) * 0.012 * o.k)),
      );
      o.lab.visible = !u;
    }
    if (e.k == "saw") {
      o.position.x = e.x;
      const dir = Math.cos(G.t * e.sp + e.ph);
      o.b.rotation.z = -t * 15 * Math.sign(dir);
      o.s.position.z = -e.y;
      if (e.y < 26 && Math.random() < 0.5 && V.mode != "paused")
        sparks(e.x - Math.sign(dir) * 0.6, e.y, 0.1, 1, "#ffb01f", 5, 0.2);
    }
  }
  for (const [id, o] of [...V.obj]) if (!seen.has(id)) drop(id, o);
  const B = G.boss;
  if (B || V.bossOut) {
    bossG.visible = true;
    const A = bossG.arms,
      hd = bossG.head;
    if (B) {
      V.bossOut = null;
      const tl = B.tele.length ? 1 : 0,
        walk = B.y > 11.1 || B.near > 17,
        f = clamp((B.hit || 0) * 12, 0, 1);
      M.boss.uniforms.uFlash.value = f * (0.03 + 0.03 * Math.sin(t * 38));
      bossG.position.set(B.x, Math.abs(Math.sin(t * 4)) * (walk ? 0.12 : 0.05), -B.y);
      bossG.rotation.set(tl ? -0.08 : B.swing > 0 ? 0.16 : 0, -B.x * 0.06, Math.sin(t * 4) * 0.045);
      bossG.scale.setScalar(1.12 * (B.hit > 0 ? 1.025 : 1));
      A[1].rotation.x = lerp(A[1].rotation.x, tl ? -2.75 : B.swing > 0 ? -0.25 : -0.5, tl ? 0.12 : 0.5);
      A[1].rotation.z = 0.12;
      A[0].rotation.set(tl ? -0.9 : Math.sin(t * 4) * 0.3 - 0.2, 0, -0.18);
      hd.rotation.set(tl ? -0.16 : B.swing > 0 ? 0.25 : Math.sin(t * 4) * 0.05, Math.sin(t * 1.3) * 0.12, 0);
      hd.position.y = 2.35 + Math.sin(t * 4 + 1) * 0.04;
      if (tl)
        for (const s of [-1, 1])
          flat(0, B.x + s * 0.32, 3.15, B.y - 1.25, 0, 0.9 + Math.sin(t * 30) * 0.1, 0.9, "#ff3010", 0.85, 0, 0.4);
    } else {
      const o = V.bossOut;
      o.t += dt;
      M.boss.uniforms.uFlash.value = o.t < 1 && !still ? Math.max(0, Math.sin(o.t * 30)) * 0.6 : 0;
      bossG.rotation.x = -Math.min(1.5, Math.max(0, o.t - 0.5) ** 2 * 3);
      bossG.rotation.z = Math.sin(o.t * 40) * 0.05;
      bossG.scale.setScalar(1.12 * clamp((1.9 - o.t) * 2, 0, 1));
      if (o.t > 1.9) {
        V.bossOut = null;
        bossG.visible = false;
        bossG.rotation.x = 0;
      }
    }
  } else bossG.visible = false;
  teles.forEach((m, i) => {
    const s = B && B.tele[i];
    m.visible = !!s;
    if (s) {
      m.position.set(s.x, 0.045 + i * 0.004, 0);
      m.ring.rotation.y = t * 1.5;
      m.ring.scale.setScalar(1 + Math.sin(t * 16) * 0.03);
      m.fill.scale.setScalar(clamp(1 - s.t / 1.05, 0.05, 1));
    }
  });
  if (win) {
    V.win += dt;
    if (!still && V.win < 6 && Math.random() < dt * 22 * TIER[V.q.tier].fx)
      V.bits.push({
        x: (Math.random() - 0.5) * 7,
        y: Math.random() * 9 - 1,
        h: 7,
        vx: Math.random() - 0.5,
        vy: 0,
        vh: 0,
        r: 0.1,
        c: CONF[(Math.random() * 5) | 0],
        t: 1.4,
        a: 0,
        w: 9,
      });
  }
  me = Math.min(me, SHOWN + 70);
  for (const [im, n, s] of [
    [I.me, me, me],
    [I.en, en, Math.max(shE, 0)],
    [I.br, br, br],
    [I.bit, k],
  ]) {
    im.count = n;
    im.instanceMatrix.needsUpdate = true;
    if (im.a) im.a.needsUpdate = true;
    if (im.sh) im.sh.count = s;
  }
  I.bit.instanceColor.needsUpdate = true;
  {
    const g = I.sp.geometry;
    g.instanceCount = I.sp.n;
    for (const k of ["iP", "iS", "iC"]) g.attributes[k].needsUpdate = true;
  }
  road.material.map.offset.y = (G.d / 8) % 1;
  let r = 0;
  for (let z = -2; z < 33; z++)
    for (const s of [-1, 1]) if (r < 72) place(I.rail, r++, s * (RW + 0.2), 0, z * 3.5 - (G.d % 3.5), 0, 0, 0, 1);
  /* the railing in the middle */
  let mid = 0;
  for (const [a, b] of (G.br && G.L.rails) || [])
    for (let y = a; y <= b && mid < 40; y += 1.75)
      if (y - G.d > -8 && y - G.d < 75) place(I.mid, mid++, 0, 0, y - G.d, 0, 0, 0, 1);
  I.mid.count = I.midS.count = mid;
  if (mid) I.mid.instanceMatrix.needsUpdate = true;
  I.rail.count = I.railS.count = r;
  I.rail.instanceMatrix.needsUpdate = true;
  for (const m of isles) {
    const u = m.userData;
    m.position.z = 14 - ((u.z - G.d * 1 + 1e5 * 128) % 128);
    m.position.y = -4.45 + (u.boat ? Math.sin(t * 1.4 + u.z) * 0.1 : 0);
    if (u.boat) m.rotation.z = Math.sin(t * 1.1 + u.z) * 0.06;
  }
  /* the camera leans into a turn, steps back for the boss and closer for the party */
  V.shake = Math.max(0, V.shake - dt * 1.1);
  const q = V.shake,
    e = still ? 1 : Math.min(1, dt * 7);
  V.cx += (G.x - V.cx) * e;
  V.pull =
    (V.pull || 0) + ((win ? -1.6 : B && B.y < 30 ? 0.7 : 0) - (V.pull || 0)) * (still ? 1 : Math.min(1, dt * 2.2));
  cam.position.set(
    V.cx * 0.2 + (Math.random() - 0.5) * q,
    9.6 + V.pull * 0.75 + (Math.random() - 0.5) * q,
    8.9 + V.pull,
  );
  cam.lookAt(V.cx * 0.13, 0, -7.9);
  if (!still) cam.rotateZ((V.cx - G.x) * 0.012);
  ren.render(scene, cam);
};

export { m4, render };
