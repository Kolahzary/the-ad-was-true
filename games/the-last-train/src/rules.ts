// A train on its way to the sea. Nothing is left to chance: the line ahead and what waits at every station are fixed.
// The game calls step() ten times a second, the simulated players do the same.

export type Kind = "engine" | "beds" | "kitchen" | "workshop" | "gun" | "garden";
export type Job = "engine" | "kitchen" | "workshop" | "gun" | "door" | "none";
export interface Who {
  id: string;
  name: string;
  /** What this one does half again as fast. */
  good: Job;
  /** How fast this one gets tired, 1 is normal. */
  tires: number;
}
export type Gift =
  | { give: "coal"; n: number }
  | { give: "food"; n: number }
  | { give: "person"; id: string }
  | { give: "wagon"; rooms: [Kind, Kind] }
  | { give: "repair" };
/** Something on the line, `at` seconds of normal speed from the start. */
export type Thing =
  | { what: "horde"; at: number; n: number }
  | { what: "tunnel"; at: number; long: number }
  | { what: "hill"; at: number; long: number }
  | { what: "snow"; at: number; long: number }
  | { what: "bridge"; at: number; long: number; holds: number }
  | { what: "tree"; at: number; work: number }
  /** People who stand by the line. They jump on while the train is slow, one after the other. */
  | { what: "waits"; at: number; long: number; ids: string[] }
  /** A footbridge over the line, with a crowd on it that jumps down onto the engine. */
  | { what: "above"; at: number; n: number }
  | { what: "station"; at: number; name: string; gifts: Gift[] };
export interface Journey {
  id: string;
  name: string;
  long: number;
  /** Rooms of the wagons behind the engine, upper and lower. */
  wagons: [Kind, Kind][];
  /** Who is on board and where: wagon (0 is the engine) and deck. */
  crew: [string, number, number][];
  coal: number;
  food: number;
  gap: number;
  /** How fast the great horde behind is. */
  chase: number;
  line: Thing[];
  fresh?: string[];
  tip?: string;
}
export interface Person {
  id: string;
  wagon: number;
  deck: number;
  /** 1 is wide awake, 0 falls asleep where they stand. */
  energy: number;
  /** Seconds until they arrive in their room. */
  walk: number;
  out: boolean;
  /** The room they work in and come back to after a sleep. Null: wherever they are. */
  post: [number, number] | null;
}
export interface Wagon {
  hp: number;
  rooms: Kind[];
}
export interface State {
  t: number;
  x: number;
  speed: number;
  gap: number;
  coal: number;
  food: number;
  /** They were told that there is nothing left to eat, and there was no real meal since. */
  starved: boolean;
  /** wagons[0] is the engine. */
  wagons: Wagon[];
  people: Person[];
  /** Zombies that hang on the last wagon. */
  on: number;
  /** Zombies on the engine, and the part of a push there that is not whole yet. */
  top: number;
  heave: number;
  /** Fractions of shots, pushes and climbs that are not whole yet. */
  shot: number;
  push: number;
  climb: number;
  /** Work left on a tree that lies on the line. */
  tree: number;
  /** How many things of the line are behind us. */
  next: number;
  /** The station we stand at, or null. */
  station: Extract<Thing, { what: "station" }> | null;
  /** Zombies of the horde ahead that are left. */
  horde: number;
  /** Who stands by the line here and is not on board yet, and how long the train has been slow for the first of them. */
  waits: string[];
  jump: number;
  left: string[];
  cut: number;
  over: "" | "sea" | "caught";
}
export type Happening =
  | { what: "shot" | "pushed" | "climbs" | "scraped" | "grab" | "lands" | "heaved" | "swept"; n: number }
  | { what: "asleep" | "up" | "aboard" | "missed"; id: string }
  | { what: "lost"; wagon: Wagon; people: string[]; cut: boolean }
  | { what: "bump"; id: string }
  | { what: "station" | "tree" | "clear" | "hungry" | "nocoal" | "crack" | "engine" | "sea" };

export const WHO: Who[] = [
  { id: "ida", name: "Ida", good: "engine", tires: 1 },
  { id: "bo", name: "Bo", good: "kitchen", tires: 1 },
  { id: "mika", name: "Mika", good: "gun", tires: 1 },
  { id: "tor", name: "Tor", good: "workshop", tires: 1 },
  { id: "nell", name: "Nell", good: "door", tires: 0.5 },
  { id: "sam", name: "Sam", good: "engine", tires: 1.3 },
  { id: "pia", name: "Pia", good: "gun", tires: 1.3 },
];
export const who = (id: string) => WHO.find((w) => w.id === id)!;
export const FULL = 3,
  /** Seconds of work from fresh to asleep, and of sleep back to fresh. */
  TIRED = 58,
  RESTED = 22,
  /** Seconds one meal lasts one person, and one cook needs for one. */
  EATS = 28,
  COOKS = 5.5,
  /** Seconds one stoker burns one coal. */
  BURNS = 5,
  SHOOTS = 2.6,
  PUSHES = 5,
  BITES = 0.85,
  MENDS = 2.6,
  FAR = 45,
  /** How far ahead the gun reaches. */
  SEES = 14,
  /** How far before a tunnel or a weak bridge a place that was left stays empty. The warning comes a little later. */
  NEAR = 8,
  CLIMBS = 1.3,
  /** Faster than this a weak bridge breaks, and nobody can jump on. */
  SLOW = 0.55,
  /** Seconds of a slow train that one needs to jump on. */
  JUMPS = 2.4,
  WALK = 0.7;
const JOB: Record<Kind, Job> = {
  engine: "engine",
  kitchen: "kitchen",
  workshop: "workshop",
  gun: "gun",
  beds: "none",
  garden: "none",
};
export const start = (j: Journey): State => ({
  t: 0,
  x: 0,
  speed: 0.6,
  gap: j.gap,
  coal: j.coal,
  food: j.food,
  starved: false,
  wagons: [{ hp: 100, rooms: ["engine"] }, ...j.wagons.map((rooms) => ({ hp: 100, rooms: [...rooms] }))],
  people: j.crew.map(([id, wagon, deck]) => ({ id, wagon, deck, energy: 1, walk: 0, out: false, post: [wagon, deck] })),
  on: 0,
  top: 0,
  heave: 0,
  shot: 0,
  push: 0,
  climb: 0,
  tree: 0,
  next: 0,
  station: null,
  horde: 0,
  waits: [],
  jump: 0,
  left: [],
  cut: 0,
  over: "",
});
export const copy = (s: State): State => ({
  ...s,
  wagons: s.wagons.map((w) => ({ ...w, rooms: [...w.rooms] })),
  people: s.people.map((p) => ({ ...p })),
  waits: [...s.waits],
  left: [...s.left],
});
export const kind = (s: State, p: { wagon: number; deck: number }) => s.wagons[p.wagon].rooms[p.deck];
export const inside = (s: State, wagon: number, deck: number) =>
  s.people.filter((p) => p.wagon === wagon && p.deck === deck);
/** How much work this one gets done now, 1 is normal. */
export const power = (p: Person, job: Job) =>
  p.walk > 0 || p.out ? 0 : (who(p.id).good === job ? 1.5 : 1) * (p.energy > 0.25 ? 1 : 0.6);
/** Things of the line that are under us now. */
export const under = <W extends Thing["what"]>(j: Journey, s: State, what: W) =>
  j.line.find(
    (q): q is Extract<Thing, { what: W }> => q.what === what && "long" in q && s.x >= q.at && s.x < q.at + q.long,
  );
/** Where nobody goes back to alone: the gun in a tunnel, the fire on a bridge that is too weak for this train or while somebody waits by the line. Also just before it, once nobody is there. */
export const barred = (j: Journey, s: State, k: Kind): boolean => {
  const next = j.line[s.next],
    near = next && next.at - s.x < NEAR && !s.people.some((p) => kind(s, p) === k),
    weak = (q?: Thing) => q?.what === "bridge" && s.wagons.length - 1 > q.holds;
  if (k === "gun") return !!under(j, s, "tunnel") || (near && next.what === "tunnel");
  return (
    k === "engine" &&
    (weak(under(j, s, "bridge")) || s.waits.length > 0 || (near && (weak(next) || next.what === "waits")))
  );
};
/** How many of a crowd above hit the engine at this speed: half of them with one at the fire, a quarter with two, a few with three. */
export const lands = (n: number, speed: number) => Math.round(n * Math.min(1, Math.max(0.1, (1.2 - speed) / 0.6)));
/** People leave their work when somebody hangs on their wagon: on the last one, or on the engine. */
export const fights = (s: State, p: Person) =>
  ((s.on > 0 && p.wagon === s.wagons.length - 1) || (s.top > 0 && !p.wagon)) && p.walk <= 0 && !p.out;
export const doing = (s: State, p: Person): Kind | "fight" | "walk" | "out" =>
  p.out ? "out" : p.walk > 0 ? "walk" : fights(s, p) && kind(s, p) !== "gun" ? "fight" : kind(s, p);
export const crew = (s: State, k: Kind) => s.people.reduce((n, p) => (doing(s, p) === k ? n + power(p, JOB[k]) : n), 0);
/** The speed with this much work at the fire: a lot for the first stoker, less for each one after that. */
const PACE = [0.3, 0.76, 0.98, 1.12, 1.2];
export const speedOf = (work: number, wagons: number) => {
  const w = Math.min(work, PACE.length - 1.001),
    i = Math.floor(w);
  return PACE[i] + (PACE[i + 1] - PACE[i]) * (w - i) - 0.05 * Math.max(0, wagons - 3);
};

const go = (p: Person, wagon: number, deck: number) => {
  p.walk = WALK * Math.max(1, Math.abs(p.wagon - wagon));
  p.wagon = wagon;
  p.deck = deck;
  p.out = false;
};
/** The closest free bed that nobody is fighting next to. */
const bed = (s: State, p: Person): [number, number] | null => {
  let best: [number, number] | null = null;
  s.wagons.forEach((w, n) =>
    w.rooms.forEach((r, d) => {
      if (r !== "beds" || inside(s, n, d).length >= FULL || (s.on && n === s.wagons.length - 1)) return;
      if (!best || Math.abs(n - p.wagon) < Math.abs(best[0] - p.wagon)) best = [n, d];
    }),
  );
  return best;
};
/** Sends somebody to another room. False if it is full or gone. */
export const send = (s: State, id: string, wagon: number, deck: number): boolean => {
  const p = s.people.find((q) => q.id === id);
  if (!p || !s.wagons[wagon]?.rooms[deck] || s.over) return false;
  if (p.wagon === wagon && p.deck === deck) return false;
  if (inside(s, wagon, deck).length >= FULL) return false;
  go(p, wagon, deck);
  /* a bed is only for a while, unless they have nothing else to do */
  if (s.wagons[wagon].rooms[deck] !== "beds" || p.energy > 0.9) p.post = [wagon, deck];
  return true;
};
const lose = (s: State, cut: boolean, log?: Happening[]) => {
  const n = s.wagons.length - 1,
    wagon = s.wagons.pop()!,
    gone = s.people.filter((p) => p.wagon === n).map((p) => p.id);
  s.people = s.people.filter((p) => p.wagon !== n);
  for (const p of s.people) if (p.post && p.post[0] === n) p.post = null;
  s.left.push(...gone);
  s.on = 0;
  s.cut++;
  s.gap = Math.min(FAR, s.gap + 12);
  log?.push({ what: "lost", wagon, people: gone, cut });
  if (!s.people.length || !s.wagons.length) s.over = "caught";
};
/** Somebody jumps on: into the last wagon if there is room, a bed first. They have walked a long way. */
const aboard = (s: State, log?: Happening[]) => {
  const free = s.wagons
      .flatMap((w, n) => w.rooms.map((r, d) => ({ r, n, d })))
      .filter((q) => q.n && inside(s, q.n, q.d).length < FULL)
      .sort((a, b) => b.n - a.n || +(b.r === "beds") - +(a.r === "beds")),
    id = s.waits[0];
  if (!free.length) return;
  s.waits.shift();
  s.people.push({ id, wagon: free[0].n, deck: free[0].d, energy: 0.5, walk: WALK, out: false, post: null });
  log?.push({ what: "aboard", id });
};
/** Leaves the last wagon behind, with everything that hangs on it. Not while somebody is in there. */
export const uncouple = (s: State, log?: Happening[]): boolean => {
  const last = s.wagons.length - 1;
  if (last < 1 || s.over || s.station || s.people.some((p) => p.wagon === last)) return false;
  lose(s, true, log);
  return true;
};
/** Takes one thing at a station and goes on. */
export const choose = (s: State, i: number): boolean => {
  const g = s.station?.gifts[i];
  if (!g) return false;
  if (g.give === "coal") s.coal += g.n;
  if (g.give === "food") s.food += g.n;
  if (g.give === "repair") for (const w of s.wagons) w.hp = 100;
  if (g.give === "wagon") s.wagons.push({ hp: 100, rooms: [...g.rooms] });
  if (g.give === "person") {
    /* a bed first, or else any room */
    const free = s.wagons.flatMap((w, n) =>
        w.rooms.flatMap((r, d) => (inside(s, n, d).length < FULL ? [{ r, n, d }] : [])),
      ),
      bed = free.find((q) => q.r === "beds") ?? free[0];
    if (!bed) return false;
    const { n: w, d } = bed;
    s.people.push({ id: g.id, wagon: w, deck: d, energy: 1, walk: 0, out: false, post: null });
  }
  s.station = null;
  s.gap = Math.min(FAR, s.gap + 10);
  return true;
};
/** What comes next, however far away. */
export const ahead = (j: Journey, s: State) => j.line.slice(s.next);

export const step = (j: Journey, s: State, dt: number, log?: Happening[]) => {
  if (s.over || s.station) return;
  s.t += dt;
  const last = s.wagons.length - 1,
    snow = under(j, s, "snow"),
    tunnel = under(j, s, "tunnel"),
    hill = under(j, s, "hill"),
    bridge = under(j, s, "bridge");
  /* people */
  const hungry = s.food <= 0;
  s.food = Math.max(0, s.food - (s.people.length / EATS) * dt);
  /* once, not with every spoonful from the garden that is eaten at once: again only after half a meal for everybody */
  if (!hungry && s.food <= 0 && !s.starved) {
    s.starved = true;
    log?.push({ what: "hungry" });
  } else if (s.food >= s.people.length / 2) s.starved = false;
  for (const p of s.people) {
    if (p.walk > 0) {
      p.walk -= dt;
      continue;
    }
    const d = doing(s, p);
    if (d === "beds" || d === "out") {
      p.energy = Math.min(1, p.energy + dt / (RESTED * (d === "out" ? 2.2 : 1) * (hungry ? 1.6 : 1)));
      if (p.out && p.energy > 0.4) {
        p.out = false;
        log?.push({ what: "up", id: p.id });
      }
      /* well rested, and back to work */
      const [w, k] = p.post ?? [p.wagon, p.deck];
      if (
        d === "beds" &&
        p.energy >= 1 &&
        (w !== p.wagon || k !== p.deck) &&
        inside(s, w, k).length < FULL &&
        !barred(j, s, s.wagons[w].rooms[k])
      )
        go(p, w, k);
      continue;
    }
    const hard = d === "fight" ? 1.7 : d === "garden" ? 0.3 : 1;
    p.energy -= ((hard * who(p.id).tires * (hungry ? 1.8 : 1)) / TIRED) * dt;
    if (tunnel && d === "gun") {
      p.energy = 0;
      log?.push({ what: "bump", id: p.id });
    }
    if (p.energy < 0.12 && p.energy > 0 && d !== "fight") {
      const to = bed(s, p);
      if (to) {
        go(p, ...to);
        continue;
      }
    }
    if (p.energy <= 0) {
      p.energy = 0;
      p.out = true;
      log?.push({ what: "asleep", id: p.id });
    }
  }
  /* the engine */
  let work = crew(s, "engine");
  const before = s.coal;
  s.coal = Math.max(0, s.coal - (Math.min(work, 3.5) / BURNS) * (snow ? 2 : 1) * dt);
  if (before > 0 && s.coal <= 0) log?.push({ what: "nocoal" });
  if (s.coal <= 0) work = Math.min(work, 0.35);
  let want = speedOf(work, s.wagons.length);
  if (hill) want *= work >= 2 ? 0.85 : 0.55;
  if (s.tree > 0) {
    want = 0;
    s.tree -= crew(s, "engine") * dt;
    if (s.tree <= 0) log?.push({ what: "clear" });
  }
  s.speed += (want - s.speed) * Math.min(1, dt * (want < s.speed ? 1.6 : 0.7));
  if (s.tree > 0 && s.speed < 0.03) s.speed = 0;
  /* cooking, growing, mending */
  s.food = Math.min(
    30,
    s.food +
      (crew(s, "kitchen") / COOKS + s.wagons.flatMap((w) => w.rooms).filter((r) => r === "garden").length / 22) * dt,
  );
  const mend = crew(s, "workshop") * MENDS * dt;
  if (mend) {
    const w = s.wagons.reduce((a, b) => (b.hp < a.hp ? b : a));
    w.hp = Math.min(100, w.hp + mend);
  }
  /* a bridge that is too weak for this train: slowly, or it cracks */
  if (bridge && s.wagons.length - 1 > bridge.holds && s.speed > SLOW) {
    const was = s.wagons[last].hp;
    for (const w of s.wagons) w.hp -= 9 * dt;
    if (Math.floor(was / 20) !== Math.floor(s.wagons[last].hp / 20)) log?.push({ what: "crack" });
  }
  /* those who wait by the line */
  if (s.waits.length) {
    if (s.speed < SLOW) s.jump += dt;
    if (s.jump >= JUMPS) {
      s.jump = 0;
      aboard(s, log);
    }
    if (!under(j, s, "waits")) {
      for (const id of s.waits) log?.push({ what: "missed", id });
      s.left.push(...s.waits);
      s.waits = [];
    }
  }
  /* the great horde behind */
  s.gap = Math.min(FAR, s.gap + (s.speed - j.chase) * dt);
  if (s.gap <= 0) {
    s.gap = 0;
    /* the slower the train, the more of them reach it */
    s.climb += Math.max(0.12, (j.chase - s.speed) * CLIMBS) * dt;
    if (s.climb >= 1) {
      s.climb--;
      s.on++;
      log?.push({ what: "climbs", n: 1 });
    }
  }
  /* the horde that waits ahead, and the gun */
  const q = j.line[s.next];
  if (q?.what === "horde" && !s.horde && q.at - s.x < SEES) s.horde = q.n;
  const guns = tunnel ? 0 : crew(s, "gun");
  if (guns && (s.on || s.horde)) {
    s.shot += (guns / SHOOTS) * dt;
    if (s.shot >= 1) {
      s.shot--;
      if (s.on) s.on--;
      else s.horde--;
      if (!s.on && !s.horde && q?.what === "horde" && q.at - s.x < SEES) s.next++;
      log?.push({ what: "shot", n: 1 });
    }
  } else s.shot = Math.min(s.shot, 0.9);
  const pushing = (yes: (p: Person) => boolean) =>
      s.people.reduce((n, p) => (yes(p) && doing(s, p) === "fight" ? n + power(p, "door") : n), 0),
    /* those on the engine first, for whoever has only the engine left */
    hands = pushing((p) => p.wagon === last && !(s.top && !p.wagon)),
    above = s.top ? pushing((p) => !p.wagon) : 0;
  if (above) {
    s.heave += (above / PUSHES) * dt;
    if (s.heave >= 1) {
      s.heave--;
      s.top--;
      log?.push({ what: "heaved", n: 1 });
    }
  }
  if (hands && s.on) {
    s.push += (hands / PUSHES) * dt;
    if (s.push >= 1) {
      s.push--;
      s.on--;
      log?.push({ what: "pushed", n: 1 });
    }
  }
  if (tunnel && s.on) {
    log?.push({ what: "scraped", n: s.on });
    s.on = 0;
  }
  if (tunnel && s.top) {
    log?.push({ what: "swept", n: s.top });
    s.top = 0;
  }
  if (s.on) s.wagons[last].hp -= s.on * BITES * dt;
  if (s.top) {
    s.wagons[0].hp -= s.top * BITES * dt;
    if (s.wagons[0].hp <= 0) {
      s.wagons[0].hp = 0;
      s.over = "caught";
      log?.push({ what: "engine" });
      return;
    }
  }
  while (s.wagons.length && s.wagons[s.wagons.length - 1].hp <= 0 && !s.over) lose(s, false, log);
  if (s.over) return;
  /* on along the line */
  s.x += s.speed * dt;
  for (let t = j.line[s.next]; t && s.x >= t.at; t = j.line[s.next]) {
    s.next++;
    if (t.what === "horde") {
      s.on += s.horde;
      if (s.horde) log?.push({ what: "grab", n: s.horde });
      s.horde = 0;
    }
    if (t.what === "above") {
      const n = lands(t.n, s.speed);
      s.top += n;
      log?.push({ what: "lands", n });
    }
    if (t.what === "tree") {
      s.tree = t.work;
      log?.push({ what: "tree" });
    }
    if (t.what === "waits") {
      s.waits = [...t.ids];
      s.jump = 0;
    }
    if (t.what === "station") {
      s.station = t;
      s.on = s.top = 0;
      log?.push({ what: "station" });
      return;
    }
  }
  if (s.x >= j.long) {
    s.over = "sea";
    log?.push({ what: "sea" });
  }
};
/** The most stars that can still be had: whoever stayed behind and a wagon that was cut off never come back. */
export const canReach = (s: State) => stars({ ...s, over: "sea" });
/** 1 for the sea, one more if everybody got there, one more if the whole train did. */
export const stars = (s: State) => (s.over !== "sea" ? 0 : 1 + (s.left.length ? 0 : 1 + (s.cut ? 0 : 1)));
