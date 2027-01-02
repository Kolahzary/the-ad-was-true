// Something is wrong here: the rooms on the screen, the finger, and the menus. What is wrong and why is in rooms.ts.
import { dayNow, wonDay } from "../../../shared/day";
import {
  $,
  chaptersOf,
  clamp,
  fonts,
  frames,
  keep,
  leaving,
  levelList,
  makeBits,
  saved,
  settle,
  show,
  starRow,
  still,
} from "../../../shared/kit";
import { markWon, tellUpdated } from "../../../shared/updated";
import { C, line } from "./brush";
import { OUTSIDE, paint, shell } from "./draw";
import { chapters, levels, nightOf, pictureOf, starsFor, todayOf, wrongTaps, type Level } from "./levels";
import { areaOf, fineOf } from "./later";
import { FLOOR, H, W, boxOf, corner, make, type Found, type Picture } from "./rooms";
import { play, wake } from "./sound";
import { KINDS, type Box } from "./things";
import { big, figures, t } from "./words";

/* ---------- state ---------- */
type Mode = "menu" | "play" | "ad" | "over" | "pause" | "shown";
interface Save {
  done: Record<string, number>;
  seen: boolean;
  /** The day of the calendar that was finished last, with how many stars, and how many in a row. */
  today: { day: number; stars: number; row: number };
  /** The most rooms in one long night. */
  night: number;
}
let save: Save = { done: {}, seen: false, today: { day: 0, stars: 0, row: 0 }, night: 0 };
const TODAY: Level = {
    id: "today",
    name: "Today's rooms",
    rooms: [],
    wrongs: ["", "", "", ""],
    text: "Two rooms of one house, and four things are wrong.",
  },
  NIGHT: Level = {
    id: "night",
    name: "The long night",
    rooms: [],
    wrongs: [],
    open: true,
    text: "Room after room. Three wrong taps, and the night is over.",
  };
let level: Level = levels[0],
  pic: Picture = pictureOf(level),
  /** How often this room was lost: every time something else is wrong. */
  again = 0,
  at = 0,
  /** The day whose place is open. It stays that day, also when it is won after midnight or tried again. */
  day = 0,
  found: { f: Found; t: number }[] = [],
  slips = 0,
  hints = 0,
  hinted: Found | null = null,
  night = { seed: 0, n: 0 },
  mode: Mode = "menu",
  time = 0,
  endAt = -1,
  /** Fades from one room to the next. */
  dark = 0,
  crosses: { x: number; y: number; t: number; room: number }[] = [],
  cursor: [number, number] | null = null,
  finger: [number, number, number] | null = null,
  adT = 0;
const store = () => keep("wrong", JSON.stringify(save));
const bits = makeBits();
const left = () => pic.wrong.filter((f) => !found.some((q) => q.f === f));

/* ---------- the screen ---------- */
const cv = $("cv") as HTMLCanvasElement,
  g = cv.getContext("2d")!,
  back = document.createElement("canvas");
let dpr = 1,
  K = 1,
  OX = 0,
  OY = 0,
  backOf = "";
const size = () => {
  dpr = Math.min(between.dots(), 2.5);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  const css = getComputedStyle(document.documentElement),
    px = (n: string) => parseFloat(css.getPropertyValue(n)) || 0,
    flat = innerHeight < 520 && innerWidth > innerHeight;
  document.body.classList.toggle("flat", flat);
  if (flat) {
    K = Math.min((innerHeight - 8 - px("--sat") - px("--sab")) / H, (innerWidth - 250) / W);
    OX = 6;
    OY = px("--sat") + (innerHeight - px("--sat") - px("--sab") - H * K) / 2;
    document.body.style.setProperty("--left", `${Math.round(OX + W * K + 10)}px`);
  } else {
    const top = 56 + px("--sat"),
      room = innerHeight - top - px("--sab") - (innerWidth < 350 ? 122 : 104);
    K = Math.min(innerWidth / W, room / H);
    OX = (innerWidth - W * K) / 2;
    /* on a tall screen the rest is shared out */
    const rest = room - H * K;
    OY = top + rest * 0.3;
    document.body.style.setProperty("--under", `${Math.round(OY + H * K)}px`);
  }
  backOf = "";
};
const mark = (b: Box, u: number, c: string) => {
  const [x, y] = [clamp(b[0] + b[2] / 2, 30, W - 30), clamp(b[1] + b[3] / 2, 30, H - 30)],
    rx = Math.min(b[2] / 2 + 7, x + 26, W - x + 26),
    ry = Math.min(b[3] / 2 + 7, y + 26, H - y + 26);
  for (const [w, q] of [
    [9, C.ink],
    [5, c],
  ] as const) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, -0.06, -2.2, -2.2 + Math.PI * 2.06 * clamp(u, 0, 1));
    g.strokeStyle = q;
    g.lineWidth = w;
    g.lineCap = "round";
    g.stroke();
  }
};
const cross = (x: number, y: number, a: number) => {
  g.globalAlpha = a;
  for (const [w, c] of [
    [11, C.ink],
    [6, "#ff6a5a"],
  ] as const) {
    line(g, [x - 11, y - 11, x + 11, y + 11], c, w);
    line(g, [x + 11, y - 11, x - 11, y + 11], c, w);
  }
  g.globalAlpha = 1;
};
const draw = (dt: number) => {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#1c1430";
  g.fillRect(0, 0, cv.width, cv.height);
  const room = pic.rooms[at],
    key = `${level.id}.${again}.${night.n}.${at}`;
  if (key !== backOf) {
    backOf = key;
    back.width = Math.ceil(W * K * dpr);
    back.height = Math.ceil(H * K * dpr);
    const q = back.getContext("2d")!;
    q.setTransform(K * dpr, 0, 0, K * dpr, 0, 0);
    shell(q, room);
  }
  g.save();
  g.beginPath();
  g.roundRect(OX * dpr, OY * dpr, W * K * dpr, H * K * dpr, (innerWidth > W * K + 12 ? 16 : 0) * dpr);
  g.clip();
  g.drawImage(back, Math.round(OX * dpr), Math.round(OY * dpr));
  g.setTransform(K * dpr, 0, 0, K * dpr, OX * dpr, OY * dpr);
  paint(g, room, still ? 1.2 : time);
  /* in the last chapter the light goes out for a moment, now and then */
  if (level.open && mode === "play" && !still && !OUTSIDE.includes(room.kind)) {
    const u = (time * 0.05) % 1;
    if (u > 0.985) {
      g.fillStyle = `rgba(16,8,34,${0.32 * Math.abs(Math.sin(u * 900))})`;
      g.fillRect(0, 0, W, H);
    }
  }
  for (const { f, t } of found) for (const q of f.at) if (q.room === at) mark(q.box, (time - t) * 2.6, C.gold);
  if (mode === "shown")
    for (const f of left()) for (const q of f.at) if (q.room === at) mark(q.box, (time - endAt) * 1.6, "#ff6a5a");
  for (const c of crosses) {
    c.t += dt;
    if (c.room === at) cross(c.x, c.y, clamp(2 - c.t * 1.4, 0, 1));
  }
  crosses = crosses.filter((c) => c.t < 1.45);
  bits.draw(g, dt);
  if (cursor && mode === "play") {
    const [x, y] = cursor;
    for (const [w, c] of [
      [7, C.ink],
      [3, "#fff"],
    ] as const) {
      line(g, [x - 16, y, x + 16, y], c, w);
      line(g, [x, y - 16, x, y + 16], c, w);
    }
  }
  if (dark > 0) {
    dark = Math.max(0, dark - dt * 3.4);
    g.fillStyle = `rgba(16,8,34,${dark})`;
    g.fillRect(0, 0, W, H);
  }
  if (finger) {
    const [x, y, d] = finger;
    g.save();
    g.translate(x, y + (1 - d) * 10);
    g.rotate(-0.35);
    g.scale(1.25, 1.25);
    const p = new Path2D(
      "M-5 4C-6 -4 5 -4 5 4V20C9 17 13 18 13 22C17 20 21 22 21 26C25 25 28 28 27 33L24 50H0L-13 32C-17 26 -10 22 -5 27Z",
    );
    g.fillStyle = "#fff";
    g.fill(p);
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.lineJoin = "round";
    g.stroke(p);
    g.restore();
  }
  g.restore();
};

/* ---------- the rows around the picture ---------- */
const say = (s: string) => {
  $("say").textContent = s;
};
const count = () => {
  const lives = wrongTaps - slips,
    values = { found: found.length, all: pic.wrong.length, n: lives };
  $("name").textContent = level === NIGHT ? t("The long night, room {n}", { n: night.n + 1 }) : t(level.name);
  $("sub").textContent = level.open
    ? t(lives === 1 ? "{found} found. {n} wrong tap left" : "{found} found. {n} wrong taps left", values)
    : t(
        lives === 1 ? "{found} of {all} found. {n} wrong tap left" : "{found} of {all} found. {n} wrong taps left",
        values,
      );
  const many = pic.rooms.length > 1;
  $("rooms").innerHTML = many
    ? pic.rooms
        .map(
          (r, i) =>
            `<button data-r="${i}" class="${i === at ? "on" : ""}" aria-label="${pic.tabs ? t("{room}, {time}", { room: r.name, time: pic.tabs[i] }) : r.name}"${i === at ? ' aria-current="true"' : ""}>${pic.tabs ? `${level.rooms.length > 1 ? ICON[r.kind] : ""}<span>${pic.tabs[i]}</span>` : ICON[r.kind]}</button>`,
        )
        .join("")
    : "";
  show("rooms", many);
  $("bar").classList.toggle("times", !!pic.tabs);
  show("done", !!level.open);
  $("bar").classList.toggle("tight", many && !!level.open);
  $("done").textContent = t(found.length ? "That is all" : "All is well");
};
/** A small sign for every room. */
const icon = (d: string) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`,
  ICON: Record<string, string> = {
    living: icon("M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 12h3v4h12v-4h3v7H3zM6 19v2M18 19v2"),
    kitchen: icon("M4 10h13v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM17 11h2a2 2 0 0 1 0 5h-2M8 7q-2-2 0-4M13 7q-2-2 0-4"),
    bedroom: icon("M3 6v13M3 16h18v3M21 16v-3a3 3 0 0 0-3-3h-7v6M5 11h4"),
    hall: icon("M6 21V3h12v18M3 21h18M14 12h1"),
    bathroom: icon("M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V6a2 2 0 0 1 4 0M7 19v2M17 19v2"),
    dining: icon("M6 3v7M4 3v4a2 2 0 0 0 4 0V3M6 10v11M17 21V3c-3 1-4 5-4 9h4"),
    study: icon("M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"),
    party: icon("M6 3v7M4 3v4a2 2 0 0 0 4 0V3M6 10v11M17 21V3c-3 1-4 5-4 9h4"),
    evening: icon("M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"),
    garden: icon("M7 14h10l-1 7H8zM12 14V5M12 9C8 9 6 7 6 4c4 0 6 2 6 5zM12 11c4 0 6-2 6-5-4 0-6 2-6 5z"),
  };

/* ---------- what happens ---------- */
const only = (...on: string[]) => {
  for (const el of ["menu", "hud", "card", "ad", "panel"]) show(el, on.includes(el));
  show("cv", !on.includes("menu"));
};
const goRoom = (i: number) => {
  if (i === at || i < 0 || i >= pic.rooms.length) return;
  /* the same place at another time: no dark in between, or nobody could see what has changed */
  const same = pic.rooms[at].kind === pic.rooms[i].kind;
  at = i;
  dark = still || same ? 0 : 1;
  play(same ? "turn" : "walk");
  count();
};
const fresh = (p: Picture) => {
  pic = p;
  at = 0;
  found = [];
  crosses = [];
  hinted = cursor = finger = null;
  hints = 0;
  endAt = -1;
  dark = still ? 0 : 1;
  bits.clear();
  backOf = "";
  show("next", false);
  show("bar", true);
};
const tell = () => {
  const first = !again && !night.n,
    n = pic.wrong.length;
  say(
    level.text && first
      ? t(level.text)
      : level.open
        ? t("How many are wrong? Perhaps none.")
        : again
          ? t(
              level.time
                ? "Other pictures. Something else is wrong now."
                : "The room has changed. Something else is wrong now.",
            )
          : t(
              n === 1
                ? "One thing is wrong."
                : n === 2
                  ? "Two things are wrong."
                  : n === 3
                    ? "Three things are wrong."
                    : "Four things are wrong.",
            ),
  );
};
const begin = () => {
  mode = "play";
  slips = 0;
  fresh(level === TODAY ? todayOf(day * 10 + again).pic : pictureOf(level, again));
  only("hud", "panel");
  size();
  count();
  tell();
};
const start = (id: string) => {
  wake();
  if (mode === "menu" || !day) day = dayNow();
  again = 0;
  night = { seed: 1 + Math.floor(Math.random() * 1e6), n: 0 };
  level = id === "today" ? TODAY : id === "night" ? NIGHT : levels.find((l) => l.id === id)!;
  if (level === NIGHT) {
    mode = "play";
    slips = 0;
    fresh(nightOf(night.seed, 0));
    only("hud", "panel");
    size();
    count();
    tell();
  } else begin();
  between.played(
    level === TODAY || level === NIGHT ? t(level.name) : `${figures(list.label(id))} ${t(level.name)}`,
    level.id,
  );
};
const list = levelList(
  chaptersOf(chapters),
  Object.fromEntries(levels.map((l) => [l.id, l])),
  () => save.done,
  null,
  (id) => start(id),
  { word: "Room" },
);
const menu = () => {
  mode = "menu";
  only("menu");
  list.paint(level === TODAY || level === NIGHT ? null : level.id);
  tellUpdated(save, $("chapters"));
  /* somebody who had finished it all */
  if (chapters.slice(0, 4).every((c) => c.levels.every((l) => save.done[l.id])) && !save.done.e1)
    $("total").insertAdjacentHTML("beforeend", `<br />${t("Twelve new rooms: the same place, some time later!")}`);
  const { day: last, stars: n, row } = save.today,
    d = dayNow();
  $("today").querySelector("b")!.textContent =
    last === d
      ? row > 1
        ? t(n === 1 ? "Done with {n} star, {row} days in a row" : "Done with {n} stars, {row} days in a row", {
            n,
            row,
          })
        : t(n === 1 ? "Done with {n} star" : "Done with {n} stars", { n })
      : last === d - 1 && row
        ? t(row === 1 ? "Yesterday is done. And today?" : "{row} days in a row. And today?", { row })
        : t("New every morning, the same for everyone");
  $("night").querySelector("b")!.textContent = save.night
    ? t(save.night === 1 ? "Your best night: {n} room" : "Your best night: {n} rooms", { n: save.night })
    : t("Room after room, until three wrong taps");
};
const card = (html: string) => {
  const c = $("card");
  c.innerHTML = html;
  show("card", true);
  c.scrollTop = 0;
  (c.querySelector(".go") as HTMLElement | null)?.focus({ preventScroll: true });
};
const CHEVRON = `<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" /></svg>`;
const whys = () => (pic.wrong.length ? `<ul>${pic.wrong.map((f) => `<li>${f.why}</li>`).join("")}</ul>` : "");
const QUIET = [t("Nothing here?"), t("Look around."), t("And here?"), t("Quiet, isn't it?")];
/** The room is finished. */
const won = () => {
  if (level === NIGHT) {
    save.night = Math.max(save.night, night.n + 1);
    store();
    night.n++;
    const s = slips;
    fresh(nightOf(night.seed, night.n));
    slips = s;
    mode = "play";
    play("walk");
    count();
    say(`${t("Room {n}.", { n: night.n + 1 })} ${QUIET[night.n % 4]}`);
    return;
  }
  mode = "over";
  const got = starsFor(slips, hints),
    next = levels[levels.indexOf(level) + 1];
  let more = "";
  if (level === TODAY) {
    const now = save.today,
      is = wonDay(now, day);
    if (is !== "late") now.stars = is === "again" ? Math.max(now.stars, got) : got;
    if (now.row > 1) more = `<p>${t("{n} days in a row.", { n: now.row })}</p>`;
  } else {
    save.done[level.id] = Math.max(save.done[level.id] ?? 0, got);
    markWon(save, level.id);
  }
  store();
  play("won");
  const empty = !pic.wrong.length,
    end = !next && level !== TODAY,
    house = level.id === "d8";
  card(
    `<div class="st big">${starRow(got)}</div><h2>${t(house ? "Good night" : end ? "Time is in order again" : empty ? "All is well" : "That was it")}</h2>${empty ? `<p>${t(house ? "Nothing is wrong in the whole house. You looked into every room, and you dared to say it." : "Nothing was wrong here. You looked, and you dared to say it.")}</p>` : ""}${whys()}${more}${got < 3 ? `<p>${t("Every wrong tap and every hint costs a star.")}</p>` : ""}${next && level !== TODAY ? `<button class="go" id="nx">${t("Next room")}</button>` : ""}<div class="two"><button id="ag">${t(got < 3 ? "Another try" : "Look again")}</button><button id="lv">${t("Rooms")}</button></div>`,
  );
  if (next && level !== TODAY) $("nx").onclick = () => start(next.id);
  $("ag").onclick = () => start(level.id);
  $("lv").onclick = menu;
  settle($("card"));
};
/** Leaving before the card is up must not lose the win. In the long night only the number is kept: whoever comes back reads on. */
leaving(() => {
  if (mode !== "play" || endAt < 0 || slips >= wrongTaps) return;
  if (level === NIGHT) {
    save.night = Math.max(save.night, night.n + 1);
    return store();
  }
  endAt = -1;
  won();
});
/** Three wrong taps: what was missed is shown, then the room is another one. */
const lost = () => {
  mode = "shown";
  endAt = time;
  hinted = null;
  play("lost");
  between.lost();
  const miss = left();
  if (miss.length && !miss.some((f) => f.at.some((q) => q.room === at))) {
    at = miss[0].at[0].room;
    dark = still ? 0 : 1;
  }
  const here = miss.filter((f) => f.at.some((q) => q.room === at));
  say(
    here.length
      ? here[0].why
      : t(
          pic.wrong.length
            ? "You had found it all. Nothing else was wrong."
            : "Nothing was wrong here. Nothing at all.",
        ),
  );
  count();
  show("bar", false);
  show("next", true);
  $("next").textContent = t(level === NIGHT ? "See the morning" : "Try the changed room");
  $("next").focus({ preventScroll: true });
};
const goOn = () => {
  wake();
  if (level === NIGHT) {
    mode = "over";
    card(
      `<h2>${t("Morning comes")}</h2><p>${t(night.n === 1 ? "You went through {n} room tonight." : "You went through {n} rooms tonight.", { n: night.n })}${save.night > night.n ? ` ${t("Your best night: {n}.", { n: save.night })}` : night.n ? ` ${t("That is your best night.")}` : ""}</p>${whys()}<button class="go" id="ag">${t("Another night")}</button><div class="two"><button id="lv">${t("Rooms")}</button></div>`,
    );
    $("ag").onclick = () => start("night");
    $("lv").onclick = menu;
    return;
  }
  again++;
  between.tried(level.id);
  begin();
};
const slip = (s: string) => {
  slips++;
  play("slip");
  say(s);
  count();
  if (slips >= wrongTaps) endAt = time + 1.1;
};
const inside = (b: Box, x: number, y: number, m = 0) =>
  x > b[0] - m && y > b[1] - m && x < b[0] + b[2] + m && y < b[1] + b[3] + m;
/** A tap in the picture. */
const tap = (x: number, y: number) => {
  if (mode !== "play" || endAt >= 0 || dark > 0.6) return;
  const hits = (all: Found[], m: number) =>
    all
      .flatMap((f) => f.at.filter((q) => q.room === at && inside(q.box, x, y, m)).map((q) => ({ f, b: q.box })))
      .sort((a, b) => a.b[2] * a.b[3] - b.b[2] * b.b[3]);
  const hit = hits(left(), 0)[0] ?? hits(left(), 9)[0];
  if (hit) {
    found.push({ f: hit.f, t: time });
    if (hinted === hit.f) hinted = null;
    play("found");
    bits.burst(x, y, 14, ["#fff2b8", C.gold, "#c9a4ff"], 120, 60, 4, 0.8, 1);
    say(hit.f.why);
    count();
    /* time to read why */
    if (!level.open && !left().length) endAt = time + 2.2;
    return;
  }
  if (
    hits(
      found.map((q) => q.f),
      0,
    ).length
  )
    return say(t("You have found that one already."));
  crosses.push({ x, y, t: 0, room: at });
  /* what is on top there */
  const out = OUTSIDE.includes(pic.rooms[at].kind),
    thing = [...pic.rooms[at].things]
      .reverse()
      .find(
        (q) =>
          KINDS[q.k].name && q.k !== "ghost" && q.k !== "prints" && inside(level.time ? areaOf(q) : boxOf(q), x, y),
      ),
    place = thing
      ? KINDS[thing.k].name
      : y > FLOOR
        ? out
          ? t("the ground")
          : t("the floor")
        : out
          ? t("the sky")
          : t("the wall"),
    fine = thing && level.time ? fineOf(pic, at, pic.rooms[at].things.indexOf(thing)) : null;
  if (fine) return slip(fine);
  const many = ["candles", "scales", "slippers"].includes(thing?.k ?? "");
  slip(t(many ? "{Things} are fine." : "{Thing} is fine.", { Thing: big(place), Things: big(place) }));
};
/** "That is all" */
const all = () => {
  if (mode !== "play" || endAt >= 0 || !level.open) return;
  if (!left().length) {
    endAt = time;
    return;
  }
  slip(t(found.length ? "No. Something is still wrong." : "No. Something is wrong here."));
};
const hint = () => {
  if (mode !== "play" || endAt >= 0) return;
  wake();
  const f = hinted ?? left()[0];
  if (hinted !== f || !f) hints++;
  play("hint");
  hinted = f ?? null;
  if (!f) return say(t(found.length ? "There is nothing more to find." : "There is nothing to find here."));
  /* the place in the room one stands in, if there is one */
  const q = f.at.find((p) => p.room === at) ?? f.at[0];
  say((q.room === at ? "" : `${pic.rooms[q.room].inside} `) + corner(q.box));
};
const pause = () => {
  if (mode !== "play" || endAt >= 0) return;
  mode = "pause";
  const n = pic.wrong.length,
    agree = level.time
      ? t(
          level.time.span === "years"
            ? "In ten years a lot is bought, built and painted. But nobody gets younger."
            : "Nobody has bought, built or mended anything in between, and things wear out, they don't get new again.",
        )
      : pic.rooms.length > 1
        ? t("The rooms belong to one house: the clocks, the sky, the date, the people and the cats have to agree.")
        : "";
  card(
    `<h2>${t(level.name)}</h2><p>${level.open ? t("Nobody tells you how many things are wrong. Tap what can't be, and when you are sure that this is all, press the button.") : t(n === 1 ? "Tap what can't be. One thing is wrong." : "Tap what can't be. {n} things are wrong.", { n })}</p><p>${t("It is never about taste. It breaks a rule that everybody knows, and you can see it in the picture.")}${agree && ` ${agree}`}</p><p>${t(level === NIGHT ? "Three wrong taps, and the night is over." : "Three wrong taps, and something else is wrong.")}</p><button class="go" id="on">${t("Go on")}</button><div class="two"><button id="lv">${t("Rooms")}</button><button class="all" data-all>${CHEVRON}${t("All games")}</button></div>`,
  );
  $("on").onclick = resume;
  $("lv").onclick = menu;
};
const resume = () => {
  wake();
  show("card", false);
  mode = "play";
};

/* ---------- the fake ad ---------- */
const adRoom = () => {
  for (let s = 3; ; s++) {
    const p = make(["dining"], ["hanging.lean", "table.leg", "ghost.on"], s);
    if (p) return p;
  }
};
/** Where the finger goes, and what the ad shouts. */
const AD: [number, number, string][] = [
  [180, 290, t("Is it THE CANDLES??")],
  [186, 446, t("It must be THE CAT!!")],
  [60, 110, t("THE WINDOW?!?")],
];
const startAd = () => {
  mode = "ad";
  level = levels[0];
  again = -1;
  slips = 0;
  fresh(adRoom());
  only("ad");
  size();
  adT = 0;
  $("cap").textContent = t("Only 1% see what is wrong!");
};
const adTick = (dt: number) => {
  const was = adT;
  adT += dt;
  const u = adT - 1.5,
    i = Math.floor(u / 2.1);
  if (u < 0) finger = [300, 400, 0];
  else if (i < AD.length) {
    const [x, y, w] = AD[i],
      [px, py] = i ? AD[i - 1] : [300, 400],
      e = clamp((u - i * 2.1) / 0.8, 0, 1),
      k = e * e * (3 - 2 * e);
    finger = [px + (x - px) * k, py + (y - py) * k, e >= 1 ? 1 : 0];
    if (was - 1.5 < i * 2.1 + 0.9 && u >= i * 2.1 + 0.9) {
      crosses.push({ x, y, t: 0, room: 0 });
      $("cap").textContent = w;
      play("slip");
    }
  } else {
    $("cap").textContent = t("IMPOSSIBLE!!!");
    if (u > AD.length * 2.1 + 1.9) yourTurn();
  }
};
const yourTurn = () => {
  save.seen = true;
  store();
  mode = "over";
  finger = null;
  only();
  card(
    `<h2>${t("Your turn")}</h2><p>${t("This is the real game, not a video of one. There is no clock. Look at the room until you see what can't be, and tap it.")}</p><button class="go" id="st">${t("Play")}</button><div class="two"><button id="lv">${t("Rooms")}</button></div>`,
  );
  $("st").onclick = () => start(levels[0].id);
  $("lv").onclick = menu;
};

/* ---------- input ---------- */
cv.addEventListener("pointerdown", (e) => {
  wake();
  const x = (e.clientX - OX) / K,
    y = (e.clientY - OY) / K;
  if (x < 0 || y < 0 || x > W || y > H) return;
  cursor = null;
  tap(x, y);
});
$("rooms").onclick = (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b && mode === "play") goRoom(+b.dataset.r!);
};
$("hint").onclick = hint;
$("done").onclick = all;
$("next").onclick = goOn;
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") {
    if (mode === "play") pause();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    return;
  }
  if (mode !== "play") return;
  if ("1234".includes(e.key)) goRoom(+e.key - 1);
  else if (e.key === "h") hint();
  else if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]!,
      [x, y] = cursor ?? [W / 2, H / 2];
    cursor = cursor ? [clamp(x + dx * 12, 4, W - 4), clamp(y + dy * 12, 4, H - 4)] : [x, y];
  } else if ((e.key === "Enter" || e.key === " ") && cursor && !(e.target as HTMLElement).closest?.("button")) {
    e.preventDefault();
    wake();
    tap(...cursor);
  }
});
$("home").onclick = pause;
$("skip").onclick = () => {
  wake();
  yourTurn();
};
$("today").onclick = () => start("today");
$("night").onclick = () => start("night");
$("watch").onclick = () => {
  wake();
  startAd();
};
addEventListener("resize", size);

const tick = (dt: number) => {
  time += dt;
  if (mode === "menu") return;
  if (mode === "ad") adTick(dt);
  if (mode === "play" && endAt >= 0 && time >= endAt) {
    endAt = -1;
    if (slips >= wrongTaps) lost();
    else won();
  }
  draw(dt);
};
Object.assign(window, {
  goBack: () => {
    if (mode === "play" || mode === "shown") (mode === "play" ? pause : menu)();
    else if (mode === "pause") resume();
    else if (mode === "over") menu();
    else return false;
    return true;
  },
  wrong: {
    get save() {
      return save;
    },
    get mode() {
      return mode;
    },
    get pic() {
      return pic;
    },
    get at() {
      return at;
    },
    get busy() {
      return endAt >= 0 || dark > 0.6;
    },
    get left() {
      return left();
    },
    levels,
    start,
    menu,
    tick,
    /** A place in the picture, on the screen. */
    xy: (x: number, y: number) => [OX + x * K, OY + y * K],
  },
});
save = saved("wrong", save);
/* a save that somebody else wrote into */
if (!save.done || typeof save.done !== "object") save.done = {};
if (!save.today || typeof save.today !== "object") save.today = { day: 0, stars: 0, row: 0 };
save.night = Number(save.night) || 0;
size();
fonts().then(() => {
  if (save.seen) menu();
  else startAd();
  size();
  frames(tick);
});
