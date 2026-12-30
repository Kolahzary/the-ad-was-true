// The bridges with a railing on screen: the list, the map of a bridge, the sign before a railing and the card at the end.
import { $, keep, saved } from "../../../shared/kit";
import { cost, parts } from "./bridges.js";
import { BRIDGES, CHAPTERS } from "./levels.js";
import { close, gunIcon, modal, play, star } from "./main.js";
import { G, mark, newRun, save } from "./rules.js";
import { V } from "./scene.js";

/** { done: { id: stars } }, apart from the endless road: starting that over takes nothing away here. */
let won = saved("bridges", { done: {} });
won.done ??= {};
const sum = () => BRIDGES.reduce((s, b) => s + (won.done[b.id] ?? 0), 0),
  ALL = BRIDGES.length * 3;
/** From level 4 on: by then one knows gates, crates, crowds and saws. */
const open = () => save.lv > 3 || sum() > 0,
  /* two unsolved ones at a time, so nobody is stuck at one */
  may = (i) => BRIDGES.slice(0, i).filter((b) => !won.done[b.id]).length < 2;
Math.max(
  0,
  BRIDGES.findIndex((b) => !won.done[b.id]),
);

/* ---------- signs ---------- */
const imp =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3l4 4a9 9 0 0 1 8 0l4-4v8a8 8 0 1 1-16 0z" fill="currentColor"/><path d="M8 12h3M13 12h3" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
  aim =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>',
  men =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a5 5 0 1 0-.1 0M3 22q0-8 9-8t9 8z" fill="currentColor"/></svg>',
  blade =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1 2 4 4-2v4l5 1-3 4 3 4-5 1v4l-4-2-2 4-2-4-4 2v-4l-5-1 3-4-3-4 5-1V3l4 2z" fill="currentColor"/><circle cx="12" cy="12" r="3" fill="#fff"/></svg>';
const chip = (t) => {
  const c = (k, h, say) => `<i class="${k}" role="img" aria-label="${say}">${h}</i>`;
  if (t.k === "+") return c("good", `+${t.v}`, `plus ${t.v}`);
  if (t.k === "x") return c("good", `\u00d7${t.v}`, `times ${t.v}`);
  if (t.k === "-") return c("bad", `\u2212${t.v}`, `minus ${t.v}`);
  if (t.k === "/") return c("bad", `\u00f7${t.v}`, `divided by ${t.v}`);
  if (t.k === "s") return c("bad", `${aim}\u2212${t.v}`, `a gate at minus ${t.v} to shoot at`);
  if (t.k === "c") return c("foe", `${imp}${t.v}`, `a crowd of ${t.v}`);
  if (t.k === "g") return c("gun", `${t.v}${gunIcon(1)}`, `a crate for ${t.v} with a better gun`);
  if (t.k === "k") return c("box", `${t.v}<b>${men}+${t.men}</b>`, `a crate for ${t.v} with ${t.men} people`);
  return c("saw", `${blade}${blade}`, "two saws");
};
const row = (things) => things.map(chip).join("<s>\u203a</s>");
/** The whole bridge from above, the start at the bottom. trail: what was walked, with the number of people after every part. */
const map = (b, trail = [], bad = null) =>
  `<ol class="map"${trail.length ? "" : ' aria-label="The bridge, from the start to the door"'}>${parts(b)
    .map((p, i) => {
      const at = trail[i],
        lane = (k) => (p.pair ? chip(p.pair[k]) : row(p.sides[k])),
        /* where two things want the fire, side 1 is only the gate, and the gate stands on the left */
        on = (k) => (at && (p.pair ? !k || at.side === 0 : at.side === k) ? " on" : ""),
        body =
          p.sides.length > 1
            ? `<span class="a${on(0)}">${lane(0)}</span><span class="b${on(1)}">${lane(1)}</span>`
            : `<span class="all">${row(p.sides[0])}</span>`;
      return `<li class="${p.rail ? "rail" : ""}${bad === i ? " cost" : ""}">${body}${at ? `<em>${at.n}</em>` : ""}</li>`;
    })
    .reverse()
    .join("")}</ol>`;
/* ---------- cards ---------- */
const list = () => {
  let i = 0;
  modal(
    `<h2>Bridges with a railing</h2><p id="bridgeSum">${sum()} of ${ALL} stars</p>${CHAPTERS.map(
      ([name, many]) =>
        `<h3>${name}</h3><div class="grid">${BRIDGES.slice(i, i + many)
          .map((b) => {
            const k = i++,
              s = won.done[b.id] ?? 0;
            return `<button data-b="${k}"${may(k) ? "" : " disabled"} aria-label="Bridge ${k + 1}, ${b.name}, ${may(k) ? `${s} of 3 stars` : "not open yet"}"><b>${k + 1}</b><span>${[0, 1, 2].map((j) => star(j < s)).join("")}</span></button>`;
          })
          .join("")}</div>`,
    ).join(
      "",
    )}<button class="go alt" id="road">The endless road, level ${save.lv}</button><button class="go alt" data-all>All games</button>`,
  );
  $("road").onclick = play;
  for (const e of document.querySelectorAll("[data-b]")) e.onclick = () => brief(+e.dataset.b);
};
/** Before a bridge: what is new, the map, and how many the door wants. */
const brief = (i) => {
  const b = BRIDGES[i];
  modal(
    `<h2 class="low">${b.name}</h2><p>${b.say}</p><div class="need">The door opens for ${b.need[0]} people</div>${map(b)}<div class="from">${men}<b>${b.n}</b> of you start here</div><button class="go" id="walk">Go</button><button class="go alt" id="more">All bridges</button>`,
  );
  $("walk").onclick = () => cross(i);
  $("more").onclick = list;
};
const cross = (i) => {
  const b = BRIDGES[i];
  between.played("", b.id);
  close();
  $("ad").hidden = true;
  newRun(b.lv, {}, null, 0, b);
  V.count = G.n;
  V.mode = "play";
  V.tip = { s: `The door opens for ${b.need[0]}`, t: 3 };
};
/** At the door, or when nobody is left. */
const crossed = () => {
  if (!G.br || !G.over) return;
  const b = G.br,
    i = BRIDGES.indexOf(b),
    n = G.n,
    stars = G.over === "win" ? b.need.filter((k) => n >= k).length : 0,
    was = won.done[b.id] ?? 0,
    trail = G.walked.length < b.way.length ? [...G.walked, mark()] : G.walked,
    most = cost(b, G.walked, mark()),
    bad = most ? most.part : null,
    pair = bad !== null && parts(b)[bad].pair,
    fell = !n && trail.length - 1 !== bad;
  if (!stars) between.lost();
  if (stars > was) {
    won.done[b.id] = stars;
    keep("bridges", JSON.stringify(won));
  }
  const why =
      bad !== null
        ? most.red
          ? `The gate was still at \u2212${most.red}, and you walked into it. Walk past it: then it takes nobody.`
          : pair
            ? trail[bad].side
              ? "At the marked place it was worth doing both, the gate last."
              : "At the marked place the gate alone would have brought you more."
            : `The marked side cost you the most${fell ? ", though you only felt it later" : ""}.`
        : stars === 3
          ? "Nobody could have chosen better."
          : "You chose every side well. The rest is shooting: stand right in front of it, and early.",
    last = i === BRIDGES.length - 1,
    all = sum() === ALL,
    on = `<button class="go" id="on">${last ? "All bridges" : "Next bridge"}</button>`,
    again = `<button class="go${stars ? " alt" : ""}" id="again">${stars ? "Again" : "Try again"}</button>`;
  modal(
    stars
      ? `<h2 class="low">${last && all ? "Every door is open" : "The door is open"}</h2><div class="stars">${[0, 1, 2].map((k) => star(k < stars)).join("")}</div><p>${n} of you made it.${stars < 3 ? ` For ${stars + 1} stars it takes ${b.need[stars]}.` : ""} ${why}</p>${map(b, trail, bad)}${on}${again}`
      : `<h2 class="low">${n ? "Not enough to push" : "Nobody left"}</h2><p>${n ? `You are ${n}, and the door opens for ${b.need[0]}.` : `The door would have opened for ${b.need[0]}.`} ${why}</p>${map(b, trail, bad)}${again}<button class="go alt" id="more">All bridges</button>`,
    stars,
  );
  $("again").onclick = () => cross(i);
  if ($("on")) $("on").onclick = last ? list : () => brief(i + 1);
  if ($("more")) $("more").onclick = list;
};
/** While paused on such a bridge: the map again. */
const rest = () => {
  const i = BRIDGES.indexOf(G.br);
  modal(
    `<h2 class="low">Paused</h2>${map(G.br, G.walked)}<button class="go" id="go">Keep going</button><button class="go alt" id="re">Start this bridge again</button><button class="go alt" id="more">All bridges</button><button class="go alt" data-all>All games</button>`,
  );
  $("re").onclick = () => cross(i);
  $("more").onclick = list;
};
/** The button that leads to the list, for the other cards. */
const door = () =>
  open()
    ? `<button class="go alt" id="bridges">${sum() ? `Railing bridges<small>${sum()} of ${ALL} stars</small>` : "New: twelve bridges<small>with a railing down the middle</small>"}</button>`
    : "";
const hang = () => {
  if ($("bridges")) $("bridges").onclick = list;
};

/** Back from the card before or after a bridge leads to the list. */
const toList = () => {
  if ($("modal").hidden || !($("walk") || (G.br && G.over && $("again")))) return false;
  list();
  return true;
};

/* ---------- the sign before a railing ---------- */
let shown = "";
const sign = () => {
  let key = "";
  if (G.br && V.mode !== "title" && !G.over && !G.side) {
    const at = G.L.rails.findIndex(([a]) => a > G.d);
    if (at >= 0 && G.L.rails[at][0] - G.d < 44) key = `${G.br.id} ${at}`;
  }
  if (key === shown) return;
  shown = key;
  const e = $("sign");
  e.hidden = !key;
  if (!key) return;
  const p = parts(G.br).filter((q) => q.rail)[+key.split(" ")[1]];
  e.innerHTML = `<span>${row(p.sides[0])}</span><u></u><span>${row(p.sides[1])}</span>`;
};

export { cross, crossed, door, hang, rest, sign, toList };
