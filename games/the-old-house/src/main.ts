// The secret of the old house: look around, listen, put the one next to the other, and say what happened.
import { dayNow, wonDay } from "../../../shared/day";
import { $, clamp, fonts, frames, keep, makeBits, saved, settle, show, still } from "../../../shared/kit";
import { markWon, tellMore, tellUpdated, updated } from "../../../shared/updated";
import { CASES, LETTER, LETTERS } from "./cases.ts";
import { daily } from "./daily.ts";
import * as L from "./logic.ts";
import { ending2 } from "./more-rooms.ts";
import { ABOUT, faces, NAME, NOTHING } from "./names.ts";
import { figure, TALL, type Figure, type Mood } from "./people.ts";
import { ending, place, RH, RW } from "./rooms.ts";
import { LETTER2 } from "./second.ts";
import { LETTER3 } from "./third.ts";
import { ending3 } from "./third-rooms.ts";
import { mumble, play, wake } from "./sound.ts";
import { art, cobweb, icon } from "./things.ts";

type Mode = "menu" | "ad" | "turn" | "play" | "pause" | "notes" | "answer" | "end";
interface Save {
  /** 1: solved, 2: with the first answer. */
  done: Record<string, number>;
  seen: boolean;
  today: { day: number; row: number };
}
interface Run {
  known: Set<string>;
  wrong: number;
  picked: L.Answer;
}
let save: Save = { done: {}, seen: false, today: { day: 0, row: 0 } },
  c: L.Case = CASES[0],
  run: Run = { known: new Set(), wrong: 0, picked: {} },
  mode: Mode = "menu",
  time = 0,
  /** The thing that is to be asked about. */
  held = "",
  /** What is dragged from the bag, and where the finger is. */
  drag: { id: string; pid: number; x0: number; y0: number; x: number; y: number; on: boolean } | null = null,
  speaks: { who: string; till: number } = { who: "", till: 0 },
  mood: Partial<Record<Figure, { mood: Mood; till: number }>> = {},
  point: { x: number; y: number; till: number } | null = null,
  flies: { id: string; x: number; y: number; t: number }[] = [],
  tips = 0,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  asked = 0,
  gap = "",
  page = 0,
  adT = 0,
  adStep = -1,
  /** Which of the letters the house shows. */
  shown = 0,
  v = { x: 0, y: 0, k: 1, w: 1, h: 1, dpr: 1 };
const runs = new Map<string, Run>(),
  cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  bits = makeBits(),
  store = () => keep("attic", JSON.stringify(save)),
  ids = CASES.map((q) => q.id),
  /** The rooms of a letter, and the letter that a room belongs to. */
  rooms = (n: number) => LETTERS[n].map((q) => q.id),
  letterOf = (id: string) => (id[0] === "c" ? 2 : id[0] === "b" ? 1 : 0),
  lastOf = (n: number) => LETTERS[n][LETTERS[n].length - 1].id,
  solved = (n: number) => rooms(n).filter((id) => save.done[id]).length,
  over = (n: number) => !!save.done[lastOf(n)],
  isLast = (id: string) => LETTERS.some((_, n) => id === lastOf(n)),
  /** A letter comes when the one before it is over. */
  came = (n: number) => !n || over(n - 1),
  isToday = () => c.id === "today",
  PLACE: Record<string, string> = {
    kitchen: "The kitchen",
    hall: "The hall",
    music: "The music room",
    garden: "The garden",
    nursery: "The nursery",
    library: "The library",
    dining: "The dining room",
    attic: "The attic door",
    store: "The store room",
    bath: "The bathroom",
    workshop: "Linus's workshop",
    winter: "The garden",
    dressing: "The dressing room",
    glass: "The glass house",
    cellar: "The cellar",
    round: "The attic",
    veranda: "The veranda",
    cloak: "The cloakroom",
    orchard: "The garden",
    gate: "The gate",
  },
  thing = (id: string) => c.things.find((t) => t.id === id)!,
  artOf = (id: string) => thing(id).art ?? id,
  esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/* ---------- small pictures ---------- */
const pics = new Map<string, string>();
/** A thing, or "@who" for a face, as a picture. */
const pic = (id: string) => {
  let p = pics.get(id);
  if (!p) {
    const e = document.createElement("canvas");
    e.width = e.height = 120;
    const q = e.getContext("2d")!;
    if (id[0] === "@") {
      const w = id.slice(1) as Figure;
      q.scale(2.5, 2.5);
      q.translate(w === "cora" ? 22 : 24, w === "cat" ? 58 : TALL[w] + (w === "cora" ? 13 : w === "mina" ? 7 : 4));
      figure(q, w, { mood: "calm", talk: false, time: 1.1 });
    } else icon(q, id, 120);
    pics.set(id, (p = e.toDataURL()));
  }
  return p;
};
const img = (id: string) => `<img src="${pic(id)}" alt="">`;

/* ---------- the screen ---------- */
const size = () => {
  const w = innerWidth,
    h = innerHeight,
    css = getComputedStyle(document.documentElement),
    sat = parseFloat(css.getPropertyValue("--sat")) || 0,
    sab = parseFloat(css.getPropertyValue("--sab")) || 0,
    flat = h < 540 && w > h,
    dpr = between.dots();
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  document.body.classList.toggle("flat", flat);
  let k: number, x: number, y: number;
  if (mode === "ad") {
    k = Math.min(w / RW, (h - 130) / 400);
    x = (w - RW * k) / 2;
    y = 118 + sat;
  } else if (flat) {
    k = Math.min((h - 12) / RH, (w * (w < 640 ? 0.48 : 0.56)) / RW);
    x = 6;
    y = (h - RH * k) / 2;
  } else {
    k = Math.min(w / RW, 640 / RW, (h - 58 - 246 - sat - sab) / RH);
    x = (w - RW * k) / 2;
    y = 57 + sat;
  }
  v = { x, y, k, w, h, dpr };
  const s = document.documentElement.style;
  s.setProperty("--left", flat ? `${Math.round(RW * k + 12)}px` : "0px");
  s.setProperty("--under", flat ? `${58 + sat}px` : `${Math.round(y + RH * k + 7)}px`);
};
const only = (...on: string[]) => {
  for (const id of ["hud", "panel", "ad", "card", "menu"]) show(id, on.includes(id));
  $("card").className = "";
  cv.style.visibility = on.includes("menu") ? "hidden" : "";
};
const card = (html: string, how = "") => {
  const e = $("card");
  e.innerHTML = html;
  e.className = how;
  show("card", true);
  e.scrollTop = 0;
  (e.querySelector(".go:not(:disabled)") as HTMLElement | null)?.focus({ preventScroll: true });
};
/** The box below the room: who or what, and the words. */
const tell = (id: string, name: string, words: string, more = "") => {
  $("face").innerHTML = id ? img(id) : "";
  $("who").textContent = name;
  $("words").innerHTML = words;
  $("more").textContent = more;
  const e = $("talk");
  e.scrollTop = 0;
  /* long words in a small box: smaller, but never too small to read */
  e.className = "";
  for (const how of ["less", "least", "least bare"]) if (e.scrollHeight > e.clientHeight + 1) e.className = how;
};
const bag = () => {
  const l = c.things.filter((t) => run.known.has(t.id));
  $("bag").innerHTML = l.length
    ? l
        .map(
          (t) =>
            `<button data-id="${t.id}" aria-label="${esc(t.name)}"${t.id === held ? ' class="on"' : ""}>${img(t.art ?? t.id)}</button>`,
        )
        .join("")
    : "<p>What you find goes in here.</p>";
};

/* ---------- a case ---------- */
const start = (id: string, fresh = false) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  c = id === "today" ? daily(day) : CASES[ids.indexOf(id)];
  const key = id === "today" ? id + day : id,
    old = runs.get(key),
    goesOn = old && !fresh && !old.known.has("over");
  run = goesOn
    ? old
    : {
        known: new Set(isLast(c.id) ? LETTERS[letterOf(c.id)].flatMap((q) => (q.keep ? [q.keep.id] : [])) : []),
        wrong: 0,
        picked: {},
      };
  runs.set(key, run);
  mode = "play";
  held = "";
  drag = point = null;
  flies = [];
  mood = {};
  speaks = { who: "", till: 0 };
  tips = asked = 0;
  gap = "";
  bits.clear();
  only("hud", "panel");
  $("card").innerHTML = "";
  $("name").textContent = c.title;
  const l = rooms(letterOf(c.id)),
    n = l.indexOf(c.id) + 1;
  $("sub").textContent = isToday() ? "One of them is wrong" : `Room ${n} of ${l.length}`;
  /* first the room for the words, then the words */
  size();
  bag();
  tell(
    "",
    PLACE[c.room],
    esc(c.intro),
    id === "a1"
      ? "Tap things, and tap people."
      : id === "b1"
        ? "New: drag a thing onto whoever isn't honest, and they say what they really know."
        : "",
  );
  between.played(
    isToday()
      ? "The case of the day"
      : `${["Room", "Second letter, room", "Third letter, room"][letterOf(c.id)]} ${n}, ${c.title}`,
    goesOn ? undefined : c.id,
  );
};
const learn = (k: string) => {
  const is = !run.known.has(k);
  run.known.add(k);
  return is;
};
const look = (id: string) => {
  const t = thing(id);
  held = "";
  if (learn(id)) {
    play("look");
    if (!still) flies.push({ id, x: t.x, y: t.y, t: 0 });
    bits.burst(v.x + t.x * v.k, v.y + t.y * v.k, 10, ["#ffd94d", "#fff"], 90, 120, 3.4 * v.k, 0.6, 1);
  } else play("pick");
  tell(artOf(id), t.name, esc(t.look));
  bag();
};
const lieOf = (p: L.Person, i: number) =>
  p.says[i].lie && run.known.has(`${p.says[i].lie}>${p.who}`) ? p.says[i] : null;
const talk = (who: string) => {
  const p = c.people.find((q) => q.who === who)!;
  let i = p.says.findIndex((_, n) => !run.known.has(`${who}:${n}`));
  if (i < 0) i = asked++ % p.says.length;
  else asked = i + 1;
  learn(`${who}:${i}`);
  const s = p.says[i],
    lie = lieOf(p, i);
  say(
    p.who,
    lie ? `<s>“${esc(s.text)}”</s> “${esc(s.then!)}”` : `“${esc(s.text)}”`,
    s.text.length,
    p.says.length > 1
      ? `${i + 1} of ${p.says.length}` +
          (p.says.some((_, n) => !run.known.has(`${who}:${n}`)) ? ". Tap again for more." : "")
      : "",
  );
};
const say = (who: L.Who, words: string, long: number, more = "") => {
  speaks = { who, till: time + Math.min(2.6, 0.7 + long / 45) };
  mumble(who, long);
  tell("@" + who, NAME[who], words, more);
};
const ask = (id: string, who: string) => {
  const p = c.people.find((q) => q.who === who)!,
    s = p.says.find((q) => q.lie === id),
    key = `${id}>${who}`;
  held = "";
  bag();
  if (s) {
    const i = p.says.indexOf(s);
    learn(`${who}:${i}`);
    if (learn(key)) {
      play("caught");
      mood[p.who] = { mood: "caught", till: time + 5 };
      bits.burst(v.x + p.x * v.k, v.y + (286 - TALL[p.who]) * v.k, 12, ["#fff", "#ff9e6b"], 110, 200, 3 * v.k, 0.6);
    }
    return say(p.who, `<s>“${esc(s.text)}”</s> “${esc(s.then!)}”`, s.then!.length, "Caught! That wasn't quite true.");
  }
  const t = c.asks[key] ?? NOTHING[p.who][(id.length + c.id.charCodeAt(1)) % NOTHING[p.who].length];
  say(p.who, `“${esc(t)}”`, t.length, `About: ${thing(id).name}`);
};
const hint = () => {
  if (mode !== "play") return;
  const l = L.todo(c, run.known);
  if (l.length) {
    const t = l[0];
    if (t.includes(">")) {
      const [id, who] = t.split(">");
      held = id;
      bag();
      const p = c.people.find((q) => q.who === who)!;
      point = { x: p.x, y: 286 - TALL[p.who] - 14, till: time + 5 };
      return tell(
        artOf(id),
        "A hint",
        `Show it to ${NAME[p.who]}: ${esc(thing(id).name.toLowerCase())}. It doesn't go with what was said.`,
        "Drag it over, or tap it and then the person.",
      );
    }
    if (t.includes(":")) {
      const p = c.people.find((q) => q.who === t.split(":")[0])!;
      point = { x: p.x, y: 286 - TALL[p.who] - 14, till: time + 5 };
      return tell("@" + p.who, "A hint", `${NAME[p.who]} has something to say.`);
    }
    const q = thing(t);
    point = { x: q.x, y: q.y - 26, till: time + 5 };
    return tell(artOf(t), "A hint", "Have a closer look at this.");
  }
  /* everything is found: now one thought after the other */
  const why = [
    ...new Map(
      L.answers(c).flatMap((a) => {
        const w = L.against(c, run.known, a);
        return w ? [[w.why, w.from] as const] : [];
      }),
    ),
  ];
  if (c.one && tips === 0) {
    tips++;
    return tell(
      "",
      "A hint",
      "Exactly one is wrong: the one who did it. Pretend it was somebody, and see whether all the others can be right.",
    );
  }
  const [w, from] = why[(tips++ - (c.one ? 1 : 0)) % why.length];
  tell(from.includes(":") ? "@" + from.split(":")[0] : artOf(from), "A hint", esc(w));
};

/* ---------- notes and the answer ---------- */
const notes = () => {
  const l: string[] = [];
  for (const t of c.things)
    if (run.known.has(t.id)) l.push(`<li>${img(t.art ?? t.id)}<span>${esc(t.look)}</span></li>`);
  for (const p of c.people)
    for (const [i, s] of p.says.entries())
      if (run.known.has(`${p.who}:${i}`)) {
        const lie = lieOf(p, i);
        l.push(
          `<li>${img("@" + p.who)}<span>${lie ? `<s>“${esc(s.text)}”</s> “${esc(s.then!)}”` : `“${esc(s.text)}”`}</span></li>`,
        );
      }
  return l.length ? `<ul class="notes">${l.join("")}</ul>` : `<p>Nothing yet. Look around, and talk to people.</p>`;
};
const openNotes = () => {
  if (mode !== "play") return;
  mode = "notes";
  play("page");
  card(`<h2>What you know</h2>${notes()}<button class="go" id="on">Back to the room</button>`, "tall");
  $("on").onclick = resume;
};
const resume = () => {
  mode = "play";
  show("card", false);
  $("card").innerHTML = "";
};
const nameOf = (id: string) => c.gaps.find((q) => q.id === id)!.options.find((o) => o.id === run.picked[id])?.name;
const answer = (told = "", from = "") => {
  if (mode !== "play" && mode !== "answer") return;
  if (mode === "play") play("page");
  mode = "answer";
  const now = c.gaps.find((q) => q.id === gap) ?? c.gaps.find((q) => !run.picked[q.id]) ?? c.gaps[0];
  gap = now.id;
  const line = esc(c.line).replace(
      /\{(\w+)\}([,.]?)/g,
      (_, id: string, dot: string) =>
        `<span><button class="gap${id === gap ? " on" : ""}${run.picked[id] ? "" : " open"}" data-gap="${id}">${nameOf(id) ? esc(nameOf(id)!) : "…"}</button>${dot}</span>`,
    ),
    drawn = faces(now.options),
    face = (id: string) => (drawn.has(id) ? img("@" + id) : ""),
    full = c.gaps.every((q) => run.picked[q.id]);
  card(
    `<h2>What happened?</h2><p class="line">${line}</p>${told ? `<p class="told">${from ? img(from) : ""}<span>${esc(told)}</span></p>` : ""}<div class="picks${now.options.some((o) => o.note) ? " long" : ""}">${now.options
      .map(
        (o) =>
          `<button data-pick="${o.id}"${run.picked[gap] === o.id ? ' class="on"' : ""}>${face(o.id)}<span><b>${esc(o.name)}</b>${o.note ? `<i>${esc(o.note)}</i>` : ""}</span></button>`,
      )
      .join(
        "",
      )}</div><div class="stick"><button class="go" id="ok"${full ? "" : " disabled"}>That's how it was!</button><div class="two"><button id="on">Back to the room</button></div></div><h3>What you know</h3>${notes()}`,
    "tall",
  );
  $("on").onclick = resume;
  $("ok").onclick = check;
};
const check = () => {
  const a = run.picked;
  if (L.twice(c, a)) return answer("The same thing can't be there twice.");
  const w = L.against(c, run.known, a);
  if (w) {
    run.wrong++;
    play("no");
    return answer("That can't be. " + w.why, w.from.includes(":") ? "@" + w.from.split(":")[0] : artOf(w.from));
  }
  const n = L.left(c, run.known).length,
    to = L.todo(c, run.known);
  if (n > 1) {
    play("hm");
    return answer(
      `It could be. But ${n - 1} other ${n === 2 ? "answer fits" : "answers fit"} as well with what you know. ${!to.length ? "" : to[0].includes(">") ? "Somebody here isn't quite honest. Show them the thing that doesn't go with it." : "There is still something to find out."}`,
    );
  }
  won();
};
const won = () => {
  const first = !run.wrong;
  run.known.add("over");
  play("won");
  if (isToday()) {
    wonDay(save.today, day);
  } else {
    save.done[c.id] = Math.max(save.done[c.id] || 0, first ? 2 : 1);
    markWon(save, c.id);
  }
  store();
  mode = "end";
  page = 0;
  held = "";
  for (const p of c.people)
    mood[p.who] = { mood: Object.values(c.answer).includes(p.who) ? "caught" : "glad", till: time + 1e9 };
  if (c.id === "a7" || c.id === "b9") for (const p of c.people) mood[p.who] = { mood: "caught", till: time + 1e9 };
  only("hud");
  size();
  if (isLast(c.id)) play("creak");
  for (let i = 0; i < 3; i++)
    bits.burst(
      v.x + (0.2 + i * 0.3) * RW * v.k,
      v.y + 60 * v.k,
      16,
      ["#ffd94d", "#ff9ecb", "#8ff0e0", "#fff"],
      180,
      260,
      4 * v.k,
      1.1,
      2,
    );
  leaf();
};
/** What happened, page by page. */
const leaf = () => {
  const text = c.end[page],
    end = isLast(c.id),
    last = page >= c.end.length - (end ? 1 : 0),
    n = save.done[c.id],
    mine = rooms(letterOf(c.id)),
    free = (id: string) => !save.done[id] && isOpen(id),
    to = isToday() ? null : (mine.slice(mine.indexOf(c.id) + 1).find(free) ?? mine.find(free) ?? null),
    /* the story is over: is there another letter? */
    next = letterOf(c.id) + 1,
    more = last && end && next < LETTERS.length && !over(next),
    head =
      last && end
        ? "The end"
        : !text
          ? c.keep
            ? "One thing for later"
            : "Done for today"
          : page
            ? "And then"
            : end
              ? ["The attic door", "It was Mina!", "It was Tilda!"][letterOf(c.id)]
              : "Solved!";
  if (end && page === 1) play("waltz");
  card(
    `<h2>${head}</h2>${text ? `<p>${esc(text)}</p>` : ""}${last && isToday() ? `<p>${save.today.row > 1 ? `<b>${save.today.row} days in a row.</b> ` : ""}There's a new case tomorrow.</p>` : ""}${last && c.keep ? `<p class="told good">${img(c.keep.id)}<span><b>${esc(c.keep.name)}.</b> ${esc(c.keep.look)}</span></p>` : ""}${last && !isToday() ? `<p class="n">${n === 2 ? '<s class="star on"></s> Solved with the first answer.' : '<s class="star"></s> The star is for the first answer.'}</p>` : ""}<div class="ends"><button class="go" id="nx">${last ? (to ? "The next room" : more ? NEW[next] : "The house") : "Go on"}</button>${last ? `<div class="two"><button id="ag">Again</button>${to || more ? '<button id="mn">The house</button>' : ""}</div>` : ""}</div>`,
    "low",
  );
  /* whoever is still tapping leaves the first page there, and doesn't begin the next room with the last one */
  if (!page || last) settle($("card"));
  $("nx").onclick = () => {
    if (!last) {
      page++;
      play("page");
      leaf();
    } else if (to) start(to);
    else if (more) arrives(next);
    else menu(isToday() ? undefined : letterOf(c.id));
  };
  if (last) $("ag").onclick = () => start(c.id, true);
  if (last && (to || more)) $("mn").onclick = () => menu(letterOf(c.id));
};
const pause = () => {
  if (mode !== "play") return;
  mode = "pause";
  card(
    `<h2>Pause</h2><ul><li>Tap what looks odd. It goes into your bag.</li><li>Tap people to hear them, and tap again for more.</li><li>Drag a thing from the bag onto somebody to ask about it. ${c.one ? "" : letterOf(c.id) ? "Whoever isn't quite honest then says what they really know." : "One of them isn't quite honest."}</li><li>When only one answer is left, say what happened.</li></ul><button class="go" id="on">Go on</button><div class="two"><button id="ag">Start again</button><button id="mn">The house</button><button data-all>All games</button></div>`,
  );
  $("on").onclick = resume;
  $("ag").onclick = () => start(c.id, true);
  $("mn").onclick = () => menu(isToday() ? undefined : letterOf(c.id));
};

/* ---------- the house ---------- */
/** One room ahead of the finished ones is open, and the last one at the very end. A letter comes after the one before it. */
const isOpen = (id: string) => {
  const l = letterOf(id),
    n = solved(l);
  if (!came(l)) return false;
  return isLast(id) ? n >= rooms(l).length - 1 : rooms(l).indexOf(id) <= n + 1;
};
const HOURS = [
  ["ten", "eleven", "twelve", "one", "two", "three", "four"],
  ["nine", "ten", "eleven", "twelve", "one", "two", "three", "four", "five"],
  ["ten", "eleven", "twelve", "two", "three", "four"],
];
/** Until when it has to be solved, and what it says when it is. */
const SIX = ["The taxi comes at six.", "The bus goes at six.", "The buyer comes at six."],
  GONE = [
    "The taxi has left, and nobody was in it.",
    "The bus has left, and nobody was in it.",
    "The little house is sold, and everybody has stayed.",
  ],
  MAIL = [LETTER, LETTER2, LETTER3],
  NTH = ["First letter", "Second letter", "Third letter"],
  NEW = ["", "A second letter!", "A third letter!"];
const hour = (l: number) => {
  const n = solved(l);
  if (over(l)) return GONE[l];
  return `It's ${HOURS[l][n] ? HOURS[l][n] + " o'clock" : "half past five"}. ${SIX[l]}`;
};
/** The house from the roof down to the garden, and which rooms are as wide as the house. */
const FLOORS = [
    ["a8", "a6", "a7", "a5", "a3", "a2", "a1", "a4"],
    ["b10", "b6", "b1", "b5", "b2", "b9", "b3", "b7", "b4", "b8"],
    /* the last room of the third one is not under the roof, but out at the gate */
    ["", "c5", "c6", "c3", "c1", "c2", "c4", "c7"],
  ],
  WIDE = ["a8", "a4", "b10", "b8", "c2", "c4", "c7"];
const shots = new Map<string, string>();
const shot = (x: L.Case) => {
  let p = shots.get(x.id);
  if (!p) {
    const e = document.createElement("canvas"),
      wide = WIDE.includes(x.id);
    e.width = wide ? 540 : 300;
    e.height = wide ? 190 : 176;
    const q = e.getContext("2d")!,
      k = wide ? 1.5 : 0.84;
    q.scale(k, k);
    q.translate(0, wide ? -58 : -8);
    place(x.room)(q, 1);
    for (const t of x.things)
      if (!t.in && t.x > 0) {
        q.save();
        q.translate(t.x, t.y);
        art(t.art ?? t.id)[2](q, 1);
        q.restore();
      }
    shots.set(x.id, (p = e.toDataURL("image/jpeg", 0.8)));
  }
  return p;
};
const menu = (letter = came(2) ? 2 : came(1) ? 1 : 0) => {
  mode = "menu";
  drag = null;
  shown = letter;
  only("menu");
  $("card").innerHTML = "";
  const l = rooms(letter),
    n = solved(letter),
    all = n === l.length,
    to = l.find((id) => !save.done[id] && isOpen(id)) ?? l.find((id) => save.done[id] !== 2) ?? l[0],
    q = dayNow();
  $("total").innerHTML = `<b>${ids.filter((id) => save.done[id]).length}</b> of ${ids.length} rooms`;
  $("hour").textContent = hour(letter);
  $("go").textContent = all
    ? "Once more"
    : n
      ? `Room ${l.indexOf(to) + 1}`
      : letter
        ? `The ${NTH[letter].toLowerCase()}`
        : "Play";
  $("go").onclick = () => (letter && !n ? arrives(letter) : start(to));
  $("letters").innerHTML = LETTERS.map(
    (x, i) =>
      `<button data-letter="${i}"${i === letter ? ' class="on" aria-current="true"' : ""}${came(i) ? "" : " disabled"}><b>${NTH[i]}</b><i>${came(i) ? `${solved(i)} of ${x.length}` : i > 1 ? "When the bus has left" : "When the taxi has left"}</i></button>`,
  ).join("");
  $("day").textContent =
    save.today.day === q
      ? `Solved. ${save.today.row > 1 ? `${save.today.row} days in a row` : "A new one tomorrow"}`
      : save.today.day === q - 1 && save.today.row
        ? `${save.today.row} ${save.today.row > 1 ? "days" : "day"} in a row. Go on?`
        : "Somebody took something. Who?";
  $("house").innerHTML = FLOORS[letter]
    .map((id) => {
      if (!id) return '<i class="attic roof"></i>';
      const i = l.indexOf(id),
        d = save.done[id] || 0,
        x = CASES[ids.indexOf(id)],
        ok = isOpen(id),
        how = isLast(id) && FLOORS[letter][0] === id ? "attic" : WIDE.includes(id) ? "garden" : "";
      return `<button data-id="${id}" class="${how}${id === to ? " next" : ""}${d ? " full" : ""}"${ok ? "" : " disabled"} style="background-image:url(${shot(x)})" aria-label="Room ${i + 1}, ${PLACE[x.room]}: ${esc(x.title)}${d ? ", solved" : ""}${d === 2 ? ", with the first answer" : ""}"><b>${i + 1}</b><span>${ok ? esc(x.title) : isLast(id) ? "Last of all" : "Later"}</span>${d ? `<s class="star${d === 2 ? " on" : ""}"></s>` : ""}</button>`;
    })
    .join("");
  tellMore(save, (n) => `${n} new rooms are waiting!`);
  tellUpdated(save, $("house"));
  /* the letter that is not open says it, too */
  tellUpdated(save, $("letters"), (_, i) => (i !== letter && LETTERS[i].find((c) => updated(save, c.id))?.id) || "");
};
const letter = () => {
  /* who Anton is, only the second letter may say */
  const l = (Object.keys(ABOUT) as L.Who[]).filter((w) => shown || w !== "anton");
  card(
    `<h2>The ${shown ? NTH[shown].toLowerCase() : "letter"}</h2><p class="letter">${MAIL[shown]}</p><ul class="notes">${l.map((w) => `<li>${img("@" + w)}<span><b>${NAME[w]}.</b> ${ABOUT[w]}</span></li>`).join("")}</ul><button class="go" id="on">Good</button>`,
    "tall",
  );
  $("on").onclick = () => show("card", false);
};
/** A new letter has come. */
const arrives = (n: number) => {
  menu(n);
  play("page");
  card(
    `<h2>${NEW[n]}</h2><p class="letter">${MAIL[n]}</p><button class="go" id="st">Play</button><div class="two"><button id="lv">The house</button></div>`,
  );
  $("st").onclick = () => start(rooms(n)[0]);
  $("lv").onclick = () => show("card", false);
};

/* ---------- the fake ad ---------- */
const CAPS = [
  "What is Grandma hiding?!",
  "Put two spoons together to find out!",
  "A bigger spoon! Go on!",
  "Only 4,096 spoons to go!",
];
const startAd = () => {
  mode = "ad";
  adT = 0;
  adStep = -1;
  bits.clear();
  only("ad");
  size();
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "turn";
  only();
  card(
    `<h2>Your turn</h2><p>No spoons here. Look around, listen, and find out what is really going on in this house.</p><p class="letter">${LETTER}</p><button class="go" id="st">Play</button><div class="two"><button id="lv">The house</button></div>`,
  );
  $("st").onclick = () => start(ids[0]);
  $("lv").onclick = () => menu();
};

/* ---------- input ---------- */
const inRoom = (x: number, y: number): [number, number] => [(x - v.x) / v.k, (y - v.y) / v.k];
const whoAt = (x: number, y: number) => {
  const [a, b] = inRoom(x, y);
  let best = "",
    d = 30;
  for (const p of c.people)
    if (b > 286 - TALL[p.who] - 14 && b < 300 && Math.abs(a - p.x) < d) ((d = Math.abs(a - p.x)), (best = p.who));
  return best;
};
const thingAt = (x: number, y: number) => {
  const [a, b] = inRoom(x, y);
  let best = "",
    d = 1.25;
  for (const t of L.visible(c, run.known)) {
    if (t.x < 0) continue;
    const [w, h] = art(t.art ?? t.id),
      e = Math.max(Math.abs(a - t.x) / Math.max(24, w / 2 + 3), Math.abs(b - t.y) / Math.max(24, h / 2 + 3));
    /* small things lie on top of big ones */
    if (e < 1 && e * 0.5 + (w * h) / 40000 < d) ((d = e * 0.5 + (w * h) / 40000), (best = t.id));
  }
  return best;
};
cv.addEventListener("click", (e) => {
  wake();
  if (mode !== "play") return;
  const who = whoAt(e.clientX, e.clientY),
    t = thingAt(e.clientX, e.clientY),
    low = t && thing(t).y > 235;
  if (held && who) return ask(held, who);
  if (t && (!who || low)) return look(t);
  if (who) return talk(who);
  if (held) {
    held = "";
    bag();
  }
});
$("bag").addEventListener("pointerdown", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (!b?.dataset.id || mode !== "play") return;
  drag = { id: b.dataset.id, pid: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false };
});
addEventListener("pointermove", (e) => {
  if (!drag || drag.pid !== e.pointerId) return;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (!drag.on && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 9) {
    drag.on = true;
    play("pick");
  }
});
addEventListener("pointerup", (e) => {
  if (!drag || drag.pid !== e.pointerId) return;
  const q = drag;
  drag = null;
  if (!q.on || mode !== "play") return;
  const who = whoAt(e.clientX, e.clientY);
  if (who) ask(q.id, who);
});
addEventListener("pointercancel", () => (drag = null));
$("bag").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (!b?.dataset.id || mode !== "play") return;
  const id = b.dataset.id;
  held = held === id ? "" : id;
  play("pick");
  tell(artOf(id), thing(id).name, esc(thing(id).look), held ? "Now tap somebody to ask about it." : "");
  bag();
});
$("card").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (mode !== "answer" || !b) return;
  if (b.dataset.gap) gap = b.dataset.gap;
  else if (b.dataset.pick) {
    run.picked[gap] = b.dataset.pick;
    gap = c.gaps.find((q) => !run.picked[q.id])?.id ?? gap;
  } else return;
  play("pick");
  answer();
});
$("home").onclick = pause;
$("hint").onclick = hint;
$("notes").onclick = openNotes;
$("say").onclick = () => answer();
$("house").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b?.dataset.id) start(b.dataset.id);
};
$("letters").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b?.dataset.letter) {
    play("page");
    menu(+b.dataset.letter);
  }
};
$("today").onclick = () => start("today");
$("watch").onclick = startAd;
$("read").onclick = letter;
$("skip").onclick = yourTurn;
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (mode === "play") pause();
    else if (mode === "pause" || mode === "notes" || mode === "answer") resume();
    else return;
  } else if (mode !== "play") return;
  else if (e.key === "h") hint();
  else if (e.key === "n") openNotes();
  else if (e.key === "a") answer();
  else if (/^[1-7]$/.test(e.key) && c.people[+e.key - 1]) {
    const w = c.people[+e.key - 1].who;
    if (held) ask(held, w);
    else talk(w);
  } else if (e.key === "l") {
    /* the next thing that nobody has looked at */
    const l = L.visible(c, run.known),
      t = l.find((q) => !run.known.has(q.id));
    if (t) look(t.id);
  } else return;
  e.preventDefault();
});
addEventListener("resize", () => {
  if (mode !== "menu") size();
});

/* ---------- a picture ---------- */
const person = (who: Figure, x: number, y: number) => {
  const m = mood[who];
  g.save();
  g.translate(x, y);
  figure(g, who, {
    mood: m && m.till > time ? m.mood : "calm",
    talk: speaks.who === who && speaks.till > time,
    time: still ? 1 : time + x,
  });
  g.restore();
};
const bubble = (x: number, y: number, t: string, on = false) => {
  const b = still ? 0 : Math.sin(time * 3 + x) * 1.5;
  g.beginPath();
  g.roundRect(x - 13, y - 19 + b, 26, 18, 8);
  g.moveTo(x - 4, y - 2 + b);
  g.lineTo(x, y + 5 + b);
  g.lineTo(x + 4, y - 2 + b);
  g.fillStyle = on ? "#ffc928" : "#fff";
  g.fill();
  g.strokeStyle = "#1f1630";
  g.lineWidth = 2;
  g.stroke();
  g.font = "800 15px 'Baloo 2'";
  g.textAlign = "center";
  g.fillStyle = "#1f1630";
  g.fillText(t, x, y - 5 + b);
};
const room = () => {
  if (mode === "end" && isLast(c.id)) return [ending, ending2, ending3][letterOf(c.id)](g, page, still ? 1 : time);
  place(c.room)(g, still ? 1 : time);
  const l = L.visible(c, run.known).filter((t) => t.x > 0),
    put = (t: L.Thing) => {
      g.save();
      g.translate(t.x, t.y);
      art(t.art ?? t.id)[2](g, still ? 1 : time);
      if (c.one && t.no && t.id !== "sign") cobweb(g, 20);
      g.restore();
      /* what nobody has looked at yet glitters a little */
      if (run.known.has(t.id) || mode === "end") return;
      const k = still ? 0.7 : Math.max(0, Math.sin(time * 1.6 + t.x)),
        [w, h] = art(t.art ?? t.id),
        a = t.x + Math.min(w / 2 - 4, 26),
        b = t.y - Math.min(h / 2 - 4, 22),
        r = 7 * k;
      g.beginPath();
      g.moveTo(a, b - r);
      g.quadraticCurveTo(a, b, a + r, b);
      g.quadraticCurveTo(a, b, a, b + r);
      g.quadraticCurveTo(a, b, a - r, b);
      g.quadraticCurveTo(a, b, a, b - r);
      g.fillStyle = "#fff";
      g.strokeStyle = "rgba(31,22,48,.75)";
      g.lineWidth = 1.4;
      g.fill();
      if (r > 2) g.stroke();
    };
  l.filter((t) => t.y < 235).forEach(put);
  for (const p of c.people) person(p.who, p.x, 286);
  l.filter((t) => t.y >= 235).forEach(put);
  if (mode === "play" || mode === "notes" || mode === "pause")
    for (const p of c.people) {
      const y = 286 - TALL[p.who] - 6;
      if (held || drag?.on) bubble(p.x, y, "?", true);
      else if (p.says.some((_, i) => !run.known.has(`${p.who}:${i}`))) bubble(p.x, y, "…");
    }
  if (point && point.till > time) {
    const b = still ? 0 : Math.sin(time * 7) * 4;
    g.beginPath();
    for (const [x, y] of [
      [0, 0],
      [-10, -13],
      [-4, -13],
      [-4, -28],
      [4, -28],
      [4, -13],
      [10, -13],
    ])
      g.lineTo(point.x + x, point.y + y + b);
    g.closePath();
    g.fillStyle = "#ff5a5f";
    g.strokeStyle = "#1f1630";
    g.lineWidth = 2.6;
    g.lineJoin = "round";
    g.fill();
    g.stroke();
  }
};
const adPicture = () => {
  place("attic")(g, time);
  g.save();
  const jolt = adT % 3 < 0.4 && !still ? Math.sin(time * 60) * 2 : 0;
  g.translate(190 + jolt, 92);
  art("keyhole")[2](g, time);
  g.restore();
  mood.mina = { mood: adT > 8 ? "sad" : "caught", till: time + 1 };
  person("mina", 80, 286);
  person("pip", 296, 286);
  /* the spoons: two become a bigger one, and that's all there is */
  const y = 356;
  g.beginPath();
  g.roundRect(30, 312, 300, 88, 16);
  g.fillStyle = "#fff3d6";
  g.fill();
  g.strokeStyle = "#1f1630";
  g.lineWidth = 3;
  g.stroke();
  const spoon = (x: number, k: number) => {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    art("spoon")[2](g, time);
    g.restore();
  };
  const round = (from: number, k: number) => {
    const t = clamp((adT - from) / 1.4, 0, 1),
      e = t * t * (3 - 2 * t);
    if (t < 1) {
      spoon(110 + 70 * e, k);
      spoon(250 - 70 * e, k);
    } else spoon(180, k * 1.4 + Math.max(0, 0.3 - (adT - from - 1.4)) * 1.2);
  };
  if (adT < 3) {
    spoon(110, 0.8);
    spoon(250, 0.8);
  } else if (adT < 6.2) round(3.4, 0.8);
  else round(6.6, 1.05);
};
const tick = (dt: number, seen = true) => {
  time += dt;
  if (mode === "menu") return;
  if (mode === "ad") {
    adT += dt;
    const n = adT < 2.6 ? 0 : adT < 4.8 ? 1 : adT < 8.2 ? 2 : 3;
    if (n !== adStep) {
      adStep = n;
      $("cap").textContent = CAPS[n];
      if (n === 0) play("creak");
      if (n >= 2) {
        play("merge");
        bits.burst(v.x + 180 * v.k, v.y + 356 * v.k, 22, ["#ffd94d", "#fff", "#ff9ecb"], 170, 200, 4, 0.8, 1);
      }
    }
    if (adT > 11.5) return yourTurn();
  }
  for (const f of flies) f.t += dt * 2.2;
  flies = flies.filter((f) => f.t < 1);
  if (!seen) return;
  g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  g.clearRect(0, 0, v.w, v.h);
  if (mode === "turn") return;
  g.save();
  g.translate(v.x, v.y);
  g.scale(v.k, v.k);
  g.save();
  g.beginPath();
  g.roundRect(1.5, 1.5, RW - 3, (mode === "ad" ? 300 : RH) - 3, v.k * RW < v.w - 4 ? 16 : 6);
  g.save();
  g.clip();
  if (mode === "ad") adPicture();
  else room();
  g.restore();
  g.strokeStyle = "#1f1630";
  g.lineWidth = 3;
  g.stroke();
  g.restore();
  if (mode === "ad") {
    g.save();
    g.beginPath();
    g.rect(0, 302, RW, 110);
    g.clip();
    adPicture();
    g.restore();
  }
  g.restore();
  const b = $("bag").getBoundingClientRect();
  for (const f of flies) {
    const e = f.t * f.t * (3 - 2 * f.t),
      x = v.x + f.x * v.k,
      y = v.y + f.y * v.k,
      s = 54;
    g.save();
    g.translate(x + (b.left + 40 - x) * e - s / 2, y + (b.top + 26 - y) * e - s / 2 - Math.sin(e * 3.14) * 40);
    icon(g, artOf(f.id), s, time);
    g.restore();
  }
  bits.draw(g, dt);
  if (drag?.on) {
    g.save();
    g.translate(drag.x - 32, drag.y - 52);
    icon(g, artOf(drag.id), 64, time);
    g.restore();
  }
};
Object.assign(window, {
  goBack: () => {
    if (mode === "play") pause();
    else if (mode === "pause" || mode === "notes" || mode === "answer") resume();
    else if (mode === "end" || mode === "turn") menu(isToday() ? undefined : letterOf(c.id));
    else if (mode === "menu" && !$("card").hidden) show("card", false);
    else return false;
    return true;
  },
  attic: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get c() {
      return c;
    },
    get known() {
      return [...run.known];
    },
    get left() {
      return L.left(c, run.known).length;
    },
    get todo() {
      return L.todo(c, run.known);
    },
    get view() {
      return v;
    },
    ids,
    start,
    menu,
    tick,
    daily,
    at: (id: string) => {
      const p = c.people.find((q) => q.who === id),
        t = c.things.find((q) => q.id === id);
      return p ? [v.x + p.x * v.k, v.y + (286 - TALL[p.who] * 0.45) * v.k] : [v.x + t!.x * v.k, v.y + t!.y * v.k];
    },
    hit: (x: number, y: number) => [whoAt(x, y), thingAt(x, y)],
  },
});
save = saved("attic", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object" || Array.isArray(save.done)) save.done = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, row: 0 };
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  frames((dt) => tick(dt));
});
