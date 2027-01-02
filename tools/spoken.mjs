// Part of browser.mjs: the pages that speak another language, in that language, on the smallest phone. Nothing may be cut off, stand outside
// the screen, be too small to read or still be in English.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./lib.mjs";
import { visit as turkish } from "../games/spell-your-way-out-tr/visit.mjs";
import { visit as persian } from "../games/spell-your-way-out-fa/visit.mjs";
import { LANGUAGES, has, onlyIn } from "./texts.mjs";

/** What is wrong with the texts that can be seen now. */
const unreadable = () => {
  const wrong = [];
  for (const e of document.querySelectorAll("body *")) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const style = getComputedStyle(e),
      says = `"${e.textContent.trim().slice(0, 60)}"`,
      all = document.createRange();
    all.selectNodeContents(e);
    const { left, right } = all.getBoundingClientRect();
    if (e.scrollWidth > e.clientWidth + 1 && style.display !== "inline")
      wrong.push(`${says} is cut off, ${e.scrollWidth} px in ${e.clientWidth}`);
    if (left < -1 || right > innerWidth + 1) wrong.push(`${says} stands outside the screen`);
    if (parseFloat(style.fontSize) < 12) wrong.push(`${says} is only ${style.fontSize} high`);
    /* after Persian letters the browser would write level 1-4 as 4-1 */
    for (const n of e.childNodes)
      for (const m of n.nodeType === 3 ? n.data.matchAll(/[\d۰-۹]+-[\d۰-۹]+/g) : []) {
        const at = (i) => {
          const one = document.createRange();
          one.setStart(n, i);
          one.setEnd(n, i + 1);
          return one.getBoundingClientRect().left;
        };
        if (at(m.index) > at(m.index + m[0].length - 1)) wrong.push(`${says} has ${m[0]} the wrong way round`);
      }
  }
  for (const s of between.missed) wrong.push(`"${s}" is still in English`);
  between.missed.clear();
  return wrong;
};

/** Many games paint on a canvas that is not in the page and copy it from there. Persian has its own 4, 5 and 6, there too. */
const sameLoose = async () => {
  await document.fonts.load("800 40px 'Baloo 2'", "\u06f4\u0633");
  const paint = (c) => {
    Object.assign(c, { width: 240, height: 60 });
    const g = c.getContext("2d");
    g.font = "800 40px 'Baloo 2', system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("\u06f4\u06f5\u06f6 \u0633", 120, 45);
    return c.toDataURL();
  };
  const inside = document.body.appendChild(document.createElement("canvas")),
    same = paint(inside) === paint(document.createElement("canvas"));
  inside.remove();
  return same;
};

/** Words painted on the picture are in nobody's page. This looks at them while act() paints, and says when one is cut off by the screen.
    Numbers and signs may leave it together with what they stand on. */
const inside = (act) => {
  const brush = CanvasRenderingContext2D.prototype,
    { fillText } = brush,
    over = new Set();
  brush.fillText = function (said, x, y, ...more) {
    const { a, e } = this.getTransform(),
      dpr = this.canvas.width / innerWidth,
      half = (this.measureText(said).width / 2) * a,
      at = a * x + e;
    if (
      said.length > 3 &&
      this.canvas.isConnected &&
      this.textAlign === "center" &&
      (at - half < -dpr || at + half > this.canvas.width + dpr)
    )
      over.add(said);
    fillText.call(this, said, x, y, ...more);
  };
  try {
    act();
  } finally {
    brush.fillText = fillText;
  }
  if (over.size) throw new Error(`painted outside the screen: ${[...over].join(", ")}`);
};

/** A game that is made in one language ("only") has names that never were in English: what stands in its own folder. What the page it shares
    says still has to be translated. */
const ownWords = (game) => {
  if (!onlyIn()[game]) return () => false;
  const src = join(ROOT, "games", game, "src"),
    all = readdirSync(src)
      .map((f) => readFileSync(join(src, f), "utf8"))
      .join("\n");
  return (wrong) => {
    const said = /^"(.*)" is still in English$/s.exec(wrong)?.[1];
    return said !== undefined && all.includes(JSON.stringify(said));
  };
};

/** What to look at in each game, after its ad, menu and pause card. see(step) looks. */
const GAMES = {
  "the-plague-doctor": async (page, see, check) => {
    await page.evaluate(() => {
      const el = (id) => document.getElementById(id);
      /* a click by code is at 0, 0, and there lies a card that is hidden: the one before holds it. This one is beside everything */
      window.tap = (b) => b.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: -1, clientY: -1 }));
      window.ticks = (n, dt = 0.05) => {
        for (let i = 0; i < n; i++) doctor.tick(dt);
      };
      /* somebody in front of the doctor: an illness of the book, and where was looked */
      window.sick = (who, ill, more = {}) => ({
        who,
        ill,
        bad: 0,
        seen: [true, true, true, true, true, true],
        bed: false,
        well: false,
        wrong: [],
        cup: false,
        ...more,
      });
      /* a night with these people, the first one sits down */
      window.night = (id, patients, more = {}) => {
        doctor.start(id, true);
        Object.assign(doctor.state, more);
        if (patients) doctor.state.patients = patients;
        for (const p of doctor.state.patients) doctor.state.fate[p.who] = "ill";
        doctor.choose(doctor.state.patients[0]?.who ?? -1);
        ticks(1);
      };
      window.sleep = () => {
        for (let i = 0; i < 4 && doctor.mode === "night"; i++) tap(el("give").dataset.end ? el("give") : el("moon"));
        ticks(1);
      };
      window.herb = (...all) => all.forEach((h) => tap(document.querySelector(`#herbs [data-h="${h}"]`)));
      /* whole days in which nobody gets a cup */
      window.days = (id, n) => {
        doctor.start(id, true);
        for (let i = 0; i < n; i++) {
          sleep();
          tap(el("mp"));
          tap(el("evening"));
        }
      };
    });

    /* every caption of the ad */
    await page.evaluate(() => (doctor.menu(), tap(document.getElementById("watch")), ticks(2)));
    for (const n of [1, 2, 3, 4]) {
      await see(`the ad, ${n}`);
      await page.evaluate(() => {
        const cap = document.getElementById("cap"),
          was = cap.textContent;
        for (let i = 0; i < 200 && cap.textContent === was && doctor.mode === "ad"; i++) doctor.tick(0.05);
      });
    }

    /* every town: its first night, the book with all its pages, the morning, the day */
    const towns = await page.evaluate(() => [
      ...[...document.querySelectorAll("#towns [data-t]")].map((b) => b.dataset.t),
    ]);
    for (const id of towns) {
      await page.evaluate((id) => night(id), id);
      await see(`${id}, the first night`);
      await page.evaluate((id) => night(id, null, { night: doctor.town.nights - 1 }), id);
      await see(`${id}, all pages`);
      await page.evaluate((id) => (night(id), goBack()), id);
      await see(`${id}, pause`);
      await page.evaluate(() => (goBack(), sleep()));
      await see(`${id}, the morning`);
      await page.evaluate(() => (tap(document.getElementById("mp")), ticks(1)));
      await see(`${id}, the day`);
    }
    await page.evaluate(() => goBack());
    await see("pause by day");

    /* what they say at the door, and what the doctor sees */
    for (const [i, [part, ill]] of [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 7],
      [2, 4],
      [2, 1],
      [3, 3],
      [3, 6],
      [4, 0],
      [4, 4],
      [5, 5],
      [5, 2],
    ].entries()) {
      await page.evaluate(
        ([who, ill, part]) =>
          night("castle", [sick(who, ill, { seen: [0, 1, 2, 3, 4, 5].map((i) => i === part), bad: who % 2 })]),
        [i, ill, part],
      );
      await see(`says: ${part}, ${ill}`);
    }
    for (let ill = 0; ill < 13; ill++) {
      await page.evaluate((ill) => night("castle", [sick(ill + 12, ill, { bad: 1, bed: true })], { night: 5 }), ill);
      await see(`the signs of ${ill}`);
    }

    /* the hints */
    await page.evaluate(() => (night("mill", [sick(0, 3)]), ticks(1)));
    await see("only one page");
    await page.evaluate(() => herb(1, 5));
    await see("now give the cup");
    await page.evaluate(() => night("market", [sick(0, 3, { seen: [true, false, false, false, false, false] })]));
    await see("two pages left");
    for (const [id, ill, wrong] of [
      ["hill", 8, []],
      ["inn", 9, []],
      ["hill", 8, [[0, 5, 1]]],
      ["twins", 10, [[1, 3, 5]]],
    ]) {
      await page.evaluate(([id, ill, wrong]) => night(id, [sick(0, ill, { wrong })], { night: 1 }), [id, ill, wrong]);
      await see(`torn: ${id}, tried ${wrong.length}`);
    }
    await page.evaluate(() => night("hill", [sick(0, 8)]));
    await see("torn for the first time");

    /* the button: why not, and with a bed */
    await page.evaluate(() => (night("market", [sick(0, 3)]), herb(0)));
    await see("give the cup");
    await page.evaluate(() => {
      night("market", [sick(0, 3)], { herbs: [1, 1, 1, 1, 1, 1] });
      herb(0);
      doctor.state.herbs[0] = 0;
      herb(1);
    });
    await see("not enough herbs");
    await page.evaluate(() => (night("market", [sick(0, 3, { bad: 1 })]), herb(0)));
    await see("a cup and a bed");
    await page.evaluate(() => (night("market", [sick(0, 3, { bad: 1 })], { beds: 0 }), herb(0)));
    await see("no bed is free");
    await page.evaluate(() => night("market", [sick(0, 3, { cup: true }), sick(1, 3)]));
    await see("had a cup");
    await page.evaluate(() => night("market", [sick(0, 3, { well: true }), sick(1, 3)]));
    await see("is well");
    await page.evaluate(() => night("market", [sick(0, 3)], { candle: 0 }));
    await see("the candle is out");
    await page.evaluate(() => night("market", [sick(0, 3, { cup: true })]));
    await page.evaluate(() => (doctor.choose(-1), ticks(1)));
    await see("everybody had a cup");
    await page.evaluate(() => night("market", []));
    await see("nobody is ill");
    for (const n of [1, 3]) {
      await page.evaluate((n) => {
        night(
          "market",
          [0, 1, 2].slice(0, n).map((w) => sick(w, 3)),
        );
        tap(document.getElementById("moon"));
      }, n);
      await see(`the moon, ${n} without a cup`);
    }
    for (const [what, cup] of [
      ["right", [1, 5]],
      ["wrong", [0]],
    ]) {
      await page.evaluate((cup) => {
        night("market", [sick(0, 3)]);
        herb(...cup);
        tap(document.getElementById("give"));
        ticks(20);
      }, cup);
      await see(`the ${what} cup`);
    }

    /* the mornings */
    for (const [what, id, people, more] of [
      ["one well, one worse, one gone", "market", [[2, "well"], [3], [6, "gone"]]],
      ["many", "market", [[2, "well"], [3, "well"], [7, "well"], [6], [10], [11], [12, "gone"], [14, "gone"]]],
      [
        "candle and hands",
        "market",
        [
          [0, "well"],
          [1, "well"],
        ],
      ],
      [
        "herbs and a bed",
        "market",
        [
          [4, "well"],
          [5, "well"],
        ],
      ],
      ["the cat", "market", [[8, "well"]]],
      ["quiet", "market", []],
      ["new rats", "market", [], { night: 1 }],
      ["the torn page", "hill", [[2, "well"]]],
    ]) {
      await page.evaluate(
        ([id, people, more]) => {
          night(
            id,
            people.map(([who, how]) =>
              sick(who, id === "hill" ? 8 : 3, {
                cup: true,
                well: how === "well",
                bad: how === "gone" ? 1 : 0,
                ...(how === "well" ? { right: [2, 5] } : {}),
              }),
            ),
            more,
          );
          sleep();
        },
        [id, people, more ?? {}],
      );
      await see(`the morning: ${what}`);
    }

    /* the day: every house and who lives there, and what one can do */
    await page.evaluate(() => {
      window.day = (id, more = {}, n = 1) => {
        days(id, n - 1);
        sleep();
        tap(document.getElementById("mp"));
        Object.assign(doctor.state, more);
        tap(document.querySelector("#houses button"));
        ticks(1);
      };
    });
    const houses = await page.evaluate(() => {
      day("home");
      doctor.state.fate.fill("ok");
      return doctor.town.houses.length;
    });
    for (let i = 0; i < houses; i++) {
      await page.evaluate((i) => tap(document.querySelector(`#houses [data-n="${i}"]`)), i);
      await see(`house ${i}`);
    }
    for (const [what, more] of [
      ["one falls ill, one pair of hands", { rats: [0], shut: [], hands: 1 }],
      ["it is closed", { rats: [1, 2], shut: [0], hands: 2 }],
      ["no hands", { rats: [], shut: [], hands: 0 }],
      ["the rats go on", { rats: [0], shut: [] }],
    ]) {
      await page.evaluate(
        ([more, all]) => {
          day("market", more);
          const { fate } = doctor.state;
          fate.fill(all ? "ill" : "ok");
          fate[6] = "gone";
          fate[21] = "safe";
          tap(document.querySelector("#houses button"));
        },
        [more, what === "the rats go on"],
      );
      await see(`by day: ${what}`);
    }
    await page.evaluate(() => (day("market"), tap(document.querySelector('#houses [data-n="4"]'))));
    await see("by day: the cat lady's house");

    /* one roof, one illness: whoever comes second from a house, what the map knows by day, and more people than the row has room for */
    for (const [what, hard, looked] of [
      ["the page is known", false, 6],
      ["some signs are known", false, 0],
      ["the page is known, with a bed", true, 6],
    ]) {
      const found = await page.evaluate(
        ([hard, looked]) => {
          const HARD = [0, 2, 7],
            id = ["kin", ...[...document.querySelectorAll("#towns [data-t]")].map((b) => b.dataset.t)].find((id) => {
              doctor.start(id, true);
              return doctor.town.roof && doctor.town.ills.some(([ill]) => HARD.includes(ill) === hard);
            });
          if (!id) return false;
          doctor.start(id, true);
          /* the third place of Mill lung is the same as on another page */
          const ill = looked ? doctor.town.ills.find(([ill]) => HARD.includes(ill) === hard)[0] : 6,
            first = { 6: 2, 7: 1 }[ill] ?? 0,
            home = doctor.town.houses.find((h) => h.who.length > 1).who;
          window.roof = [id, home, ill];
          night(id, [
            sick(home[0], ill, { seen: [0, 1, 2, 3, 4, 5].map((i) => i < looked || i === first) }),
            /* everybody comes with one sign */
            sick(home[1], ill, { seen: [0, 1, 2, 3, 4, 5].map((i) => i === first) }),
          ]);
          doctor.choose(home[1]);
          ticks(1);
          return true;
        },
        [hard, looked],
      );
      check(found, `one roof: no town for "${what}"`);
      if (!found) continue;
      await see(`one roof: ${what}`);
      await page.evaluate(() => (sleep(), tap(document.getElementById("mp")), ticks(1)));
      await see(`one roof, by day: ${what}`);
      await page.evaluate(() => {
        const i = doctor.town.houses.findIndex((h) => h.who === roof[1] || h.who.includes(roof[1][0]));
        tap(document.querySelector(`#houses [data-n="${i}"]`));
        ticks(1);
      });
      await see(`one roof, the house by day: ${what}`);
    }
    await page.evaluate(() => {
      doctor.start("kin", true);
      const all = doctor.town.houses.flatMap((h) => h.who);
      night(
        "kin",
        all.slice(0, 14).map((w) => sick(w, doctor.town.ills[0][0])),
      );
    });
    check(await page.locator("#more").isVisible(), "a long row says how many more there are");
    await see("more people than the row shows");
    await page.evaluate(() => tap(document.getElementById("more")));
    await page.waitForFunction(() => document.getElementById("row").scrollLeft !== 0);
    await see("and the button brings them in");

    /* the ends */
    await page.evaluate(() => {
      /* the last night, after some days: these people are lost in it, each for a reason */
      window.last = (id, people, more = {}) => {
        days(id, 2);
        Object.assign(doctor.state, {
          night: doctor.town.nights - 1,
          patients: people.map((how, i) =>
            sick(i, 3, { bad: 1, cup: how === "cup", bed: how !== "bed" && how !== "candle", well: how === "well" }),
          ),
          ...more,
        });
        doctor.state.fate.fill("ok");
        sleep();
      };
    });
    for (const [what, id, people, more] of [
      ["nobody lost", "market", ["well"]],
      ["the last town", "home", ["well"]],
      ["one lost", "market", ["cup"]],
      ["no bed", "market", ["bed", "bed"], { beds: 0 }],
      ["three lost", "market", ["cup", "cup", "none"]],
      ["three lost in the dark", "market", ["candle", "candle", "candle"], { candle: 0, beds: 9 }],
      ["a strange town", "strange", ["well"]],
      ["a strange town, one lost", "strange", ["cup"]],
      ["too many lost", "mill", ["cup", "cup", "none", "none", "bed"], { beds: 4 }],
    ]) {
      await page.evaluate(([id, people, more]) => last(id, people, more), [id, people, more ?? {}]);
      await see(`the end: ${what}`);
    }
    await page.evaluate(() => {
      day("mill");
      Object.assign(doctor.state, { patients: [], rats: [], night: 1 });
      tap(document.getElementById("evening"));
      ticks(1);
    });
    await see("the end: over early");
    await page.evaluate(() => (days("castle", 3), goBack()));
    await see("pause, with two mornings to go back to");

    /* the menu: in the middle of a town, new towns, strange ones */
    for (const [what, more] of [
      ["in the middle of a town", { done: { mill: 3 }, game: { town: "market", n: 0, did: ["dawn", "evening"] } }],
      ["new towns", { done: { mill: 3, market: 3, harbour: 2, castle: 3 }, game: null }],
      [
        "a strange one begun",
        {
          done: { mill: 3, market: 2 },
          strange: { won: 0, n: 1 },
          game: { town: "strange", n: 1, did: ["dawn", "evening"] },
        },
      ],
      ["strange ones helped", { done: { mill: 3, market: 2 }, strange: { won: 4, n: 5 }, game: null }],
    ]) {
      await page.evaluate((more) => {
        for (const k of Object.keys(doctor.save)) if (k.startsWith("game-")) delete doctor.save[k];
        Object.assign(doctor.save, more);
        doctor.menu();
      }, more);
      await see(`the menu: ${what}`);
    }
  },
  "dig-to-the-fish": async (page, see, check) => {
    const shown = new Map();
    for (const { id, tip } of await page.evaluate(() => digfish.levels.map(({ id, tip }) => ({ id, tip })))) {
      await page.evaluate((id) => digfish.go(id), id);
      await see(`${id}, new`);
      /* only while the card is there: the button stays in the page after it, and would bring back the tip of that level */
      await page.evaluate(() => digfish.mode === "info" && document.getElementById("ok").click());
      await see(id);
      if (!tip) continue;
      const says = await page.evaluate(() => document.getElementById("tip").textContent);
      check(says && (shown.get(says) ?? tip) === tip, `${id} has no tip, or the one of another level:`, says);
      shown.set(says, tip);
    }
    await page.evaluate(() => digfish.hint());
    await see("a hint");
    /* somebody who has played: the button and the card on the start page say which level is next */
    await page.evaluate(() => {
      digfish.save.done["first-dig"] = 3;
      digfish.menu();
    });
    await see("the menu, one level solved");
    for (const outcome of [
      { won: true, stars: 3, fish: 0 },
      { won: false, stars: 0, cause: "lava", fish: 0 },
      { won: false, stars: 0, cause: "dry", fish: 0 },
    ]) {
      await page.evaluate((outcome) => {
        digfish.go("two-ponds");
        document.getElementById("ok")?.click();
        digfish.game.outcome = outcome;
        for (let i = 0; i < 60 && digfish.mode === "play"; i++) digfish.tick(0.1);
      }, outcome);
      await page.waitForSelector("#card #ag:visible");
      await see(outcome.won ? "won" : `lost, ${outcome.cause}`);
    }
  },
  "fins-or-shoes": async (page, see) => {
    await page.evaluate(`window.inside = ${inside}`);
    await page.evaluate(() => {
      /* nothing moves by itself while the sentences go by */
      window.requestAnimationFrame = () => 1;
      const all = () => [...document.querySelectorAll("#shelf button")],
        on = (b) => b.classList.contains("on");
      window.pack = (id, bag) => {
        fins.start(id);
        if (bag) for (const b of all()) if (on(b) && !bag.includes(b.dataset.t)) b.click();
        for (const b of all())
          if (!on(b) && (bag ? bag.includes(b.dataset.t) : document.getElementById("off").disabled)) b.click();
      };
      window.go = (id, bag) => {
        pack(id, bag);
        document.getElementById("off").click();
        for (let i = 0; i < 40 && fins.mode === "ready"; i++) fins.tick(0.1);
      };
      window.touch = (thing) =>
        document
          .querySelector(`#things [data-t=${thing}]`)
          .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      /* over the next edge with this in the hand */
      window.edge = (how) => {
        const { me, segs } = fins.race;
        Object.assign(me, { at: segs[me.seg].n - 0.01, change: 0, stun: 0 }, how);
        fins.tick(0.03);
      };
      /* the end of the race: first, second or third. The others are still on the way, or came in before */
      window.ends = (place, now = 2400) => {
        const { race } = fins,
          last = race.segs.findLastIndex((s) => s.next < 0);
        race.now = now;
        race.others.forEach((o, i) => (o.done = i < place - 1 ? now - 60 * (i + 1) : -1));
        Object.assign(race.me, { seg: last, at: race.segs[last].n - 0.01 });
        fins.tick(0.03);
      };
      window.card = () => {
        for (let i = 0; i < 40 && fins.mode !== "over"; i++) fins.tick(0.1);
      };
    });
    const now = await page.evaluate(() => {
      const d = new Date();
      return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    });
    const ids = await page.evaluate(() => fins.tracks.map((t) => t.id));
    for (const id of [...ids, "today"]) {
      await page.evaluate((id) => pack(id), id);
      await see(`${id}, the bag`);
      await page.evaluate(() => (document.getElementById("off").click(), fins.tick(0.1)));
      await see(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
    }
    for (const n of [0, 1, 2]) {
      await page.evaluate((n) => {
        fins.start("d1");
        for (const b of [...document.querySelectorAll("#shelf button")].slice(0, n)) b.click();
      }, n);
      await see(`${n} things in the bag`);
    }
    await page.evaluate(() => (pack("a2"), document.getElementById("off").click()));
    for (const n of [3, 2, 1, "go"]) {
      await page.evaluate(() => fins.tick(0.6));
      await see(`the start, ${n}`);
    }
    /* the very first track waits for a finger, twice */
    for (const [what, thing] of [
      ["the first edge", "fins"],
      ["the second edge", "shoes"],
    ]) {
      await page.evaluate((first) => {
        if (first) go("a1");
        for (let i = 0; i < 400 && !fins.wait; i++) fins.tick(0.05);
      }, thing === "fins");
      await see(what);
      await page.evaluate((thing) => touch(thing), thing);
    }
    for (const place of [1, 2, 3]) {
      await page.evaluate((place) => {
        go("a2");
        fins.race.others.forEach((o, i) => (o.done = i < place - 1 ? 1 : -1));
        fins.tick(0.03);
      }, place);
      await see(`place ${place} on the way`);
    }
    for (const now of [100, 101]) {
      await page.evaluate((now) => {
        go("a2");
        Object.assign(fins.race, { now, slapped: 0 });
        touch("fins");
        fins.tick(0.01);
        fins.tick(0.2);
      }, now);
      await see(`hit by a fin, ${now}`);
    }
    for (const row of [0, 2]) {
      await page.evaluate((row) => (go("a2"), edge({ tool: "shoes", next: "umbrella", row }), fins.tick(0.2)), row);
      await see(`a good change, ${row} before`);
    }
    await page.evaluate(
      () => (go("e1", ["shoes", "umbrella", "tray"]), edge({ next: "tray" }), edge({ next: "shoes" })),
    );
    await page.evaluate(() => (touch("tray"), touch("shoes"), fins.tick(0.01)));
    await see("before a stall");
    const things = ["shoes", "fins", "pick", "umbrella", "tray"];
    for (const got of things)
      for (const left of things.filter((thing) => thing !== got)) {
        await page.evaluate(
          ([got, left]) => {
            go("a2");
            const { race } = fins;
            race.segs[0].stall = got;
            edge({ bag: [left], tool: left, next: null });
            inside(() => fins.tick(0.2));
          },
          [got, left],
        );
        await see(`${got} for ${left}`);
      }
    /* first, second and third: in between, on the last track and on the track of the day. Never run before, slower and faster than before */
    for (const id of ["a2", ids.at(-1), "today"])
      for (const place of [1, 2, 3])
        for (const before of [0, 2000, 3000]) {
          await page.evaluate(
            ([id, place, before, now]) => {
              const key = id === "today" ? `t${now}` : id;
              delete fins.save.best[key];
              go(id);
              if (before) fins.save.best[key] = { n: before, run: [] };
              fins.race.me.good = place === 1 ? 1 : 7;
              ends(place);
            },
            [id, place, before, now],
          );
          if (!before) await see(`${id}, place ${place}`);
          await page.evaluate(() => card());
          await page.waitForSelector("#card #ag:visible");
          await see(`${id}, place ${place}, ${before ? `${before} before` : "never before"}, the card`);
        }
    /* every reason for a lost race: a run that leads to it, as race.ts writes it down */
    for (const [reason, id, run] of [
      ["very close", "a1", [2, 0, 1, 0, 1401, 2285, 3571, 4940]],
      ["the wrong thing in the hand", "d3", [3, 1, 2, 3, 3, 2152, 11016, 25822, 27983, 29426, 33183]],
      ["another bag", "d3", [3, 0, 3, 4, 4, 1218, 2750, 3509, 4490, 15498, 16659, 17393, 19680]],
      ["umbrella at the stall", "f3", [2, 0, 2, 2, 100, 672, 2365, 4463, 5154, 5588]],
      ["fins at the stall", "f6", [3, 1, 3, 4, 3, 881, 1908, 3266, 5522, 7949, 9782]],
      ["tray at the stall", "f6", [3, 0, 3, 4, 0, 633, 2025, 2568, 2710, 3179, 6660, 10129, 10802, 13200]],
      ["shoes at the stall", "e5", [3, 0, 2, 3, 3, 1292, 1753, 2720, 3288, 5257, 8139, 9155]],
      ["pick at the stall", "f3", [2, 0, 2, 2, 100, 3107, 4758]],
      ["tray at the sign", "c4", [3, 0, 2, 4, 0, 717, 1009, 2885, 4582, 6935]],
      ["umbrella at the sign", "c2", [3, 1, 3, 4, 3, 1121, 2143, 15799, 17018, 18076, 19878]],
      ["pick at the sign", "f2", [3, 2, 3, 4, 2, 1043, 2919, 4438]],
      ["fins at the sign", "d3", [3, 1, 3, 4, 4, 1216, 2303, 3216, 4103, 19501, 21098]],
      ["the slower way", "f2", [3, 0, 1, 2, 0, 717, 6050]],
    ]) {
      await page.evaluate(
        ([id, [n, ...run], things]) => {
          const bag = run.slice(0, n).map((i) => things[i]);
          go(id, bag);
          Object.assign(fins.race, {
            bag,
            first: things[run[n]],
            taps: run.slice(n + 1).map((q) => [Math.floor(q / things.length), things[q % things.length]]),
          });
          ends(3);
          card();
        },
        [id, run, things],
      );
      await page.waitForSelector("#card #ag:visible");
      await see(`lost: ${reason}`);
    }
    /* what the menu says about the track of the day */
    for (const [what, today, n] of [
      ["never run", { day: 0, stars: 0, row: 0 }],
      ["done yesterday", { day: now - 1, stars: 3, row: 1 }],
      ["a row until yesterday", { day: now - 1, stars: 3, row: 12 }],
      ...[1, 2, 3].flatMap((stars) => [
        [`${stars} stars`, { day: now, stars, row: 1 }, 2345],
        [`${stars} stars in a row`, { day: now, stars, row: 12 }, 2345],
        [`${stars} stars, no time`, { day: now, stars, row: 1 }],
      ]),
    ]) {
      await page.evaluate(
        ([today, n, now]) => {
          Object.assign(fins.save.today, today);
          delete fins.save.best[`t${now}`];
          if (n) fins.save.best[`t${now}`] = { n, run: [] };
          fins.menu();
        },
        [today, n, now],
      );
      await see(`the menu, today ${what}`);
    }
    /* somebody who had finished it before the stalls came */
    await page.evaluate(() => {
      fins.save.done = Object.fromEntries([..."abcd"].flatMap((c) => [1, 2, 3, 4, 5, 6].map((i) => [c + i, 2])));
      fins.menu();
    });
    await see("the menu, new tracks");
    /* the ad to its end */
    await page.evaluate(() => document.getElementById("watch").click());
    for (const [what, till] of [
      ["the fins", 1.7],
      ["the pick", 3.4],
      ["the fins again", 3.4],
      ["your turn", 3],
    ]) {
      await page.evaluate((till) => {
        for (let i = 0; i < till * 20; i++) fins.tick(0.05);
      }, till);
      await see(`the ad, ${what}`);
    }
  },
  "the-bus-that-grows": async (page, see) => {
    await page.evaluate(`window.inside = ${inside}`);
    await page.evaluate(() => {
      /* nothing moves by itself while the sentences go by */
      window.requestAnimationFrame = () => 1;
      /* which of four sentences comes is luck, except here */
      window.luck = 0;
      Math.random = () => luck;
      window.out = (id) => {
        bus.go(id);
        bus.drive();
        bus.tick(0.01);
      };
      /* as if this had just happened to these people */
      window.now = (what, who = {}, more = {}) => {
        const { state } = bus,
          p = Object.assign(state.people[0], { is: "wait", sad: false, by: 0, via: [] }, who);
        bus.tell([{ what, p, to: p.to, x: p.x, y: p.y, hard: 1, cake: false, bus: true, ...more }]);
        inside(() => bus.tick(0.05));
      };
    });
    const ids = await page.evaluate(() => bus.levels.map((l) => l.id));
    for (const id of ids) {
      await page.evaluate((id) => (bus.go(id), bus.tick(0.01)), id);
      await see(id);
      await page.evaluate(() => (bus.drive(), bus.tick(0.01), goBack()));
      await see(`${id}, pause`);
    }
    await page.evaluate(() => {
      out("first");
      document.getElementById("map").click();
      bus.tick(0.01);
    });
    await see("the map");
    await page.evaluate(() => {
      out("first");
      bus.state.people.slice(1).forEach((p) => (p.is = "there"));
      goBack();
    });
    await see("pause, one is left");
    /* what people say, and the words over the bus. Cats and dogs, brides, trains and the sea only come on some days */
    const on = (id, what, who, more) =>
      page.evaluate(([id, what, who, more]) => (out(id), now(what, who, more)), [id, what, who ?? {}, more ?? {}]);
    const dayWith = (test) => page.evaluate((test) => bus.levels.find(new Function("l", `return ${test}`)).id, test);
    for (const [step, who] of [
      ["cake fell", { who: "cake", sad: true, is: "there" }],
      ["came late", { by: 9, sad: true, is: "there" }],
      ["sad", { sad: true, is: "there" }],
      ["goes on later", { is: "later", at: 999 }],
      ["paid", { is: "there" }],
    ]) {
      await on("first", "off", who);
      await see(`somebody got off: ${step}`);
    }
    await on("first", "saw");
    await see("saw it all");
    await on("first", "tall");
    await see("the low gate");
    for (const wagons of [0, 1]) {
      await page.evaluate((wagons) => {
        out(bus.levels.find((l) => l.ferry).id);
        const { ferry } = bus.day,
          was = ferry.wagons;
        ferry.wagons = wagons;
        now("long");
        ferry.wagons = was;
      }, wagons);
      await see(`too long for the ferry, ${wagons} wagons`);
    }
    await on("first", "bump", {}, { cake: true });
    await see("the cake hit a wall");
    for (const i of [0, 1, 2, 3]) {
      await page.evaluate((i) => {
        out("first");
        bus.state.people[1].is = "on";
        luck = i / 4;
        now("bump");
      }, i);
      await see(`a bump, ${i}`);
    }
    for (const [step, who, riders] of [
      ["full", "one", ["class"]],
      ["needs 2 seats", "tuba", ["one", "one"]],
      ["needs 3 seats", "class", ["one"]],
      ["a dog in there", "cat", ["dog"]],
      ["a cat in there", "dog", ["cat"]],
    ]) {
      await page.evaluate(
        ([who, riders]) => {
          out("first");
          riders.forEach((who, i) => Object.assign(bus.state.people[i + 1], { who, is: "on" }));
          now("full", { who });
        },
        [who, riders],
      );
      await see(`nobody gets on: ${step}`);
    }
    for (const guests of [1, 2]) {
      await page.evaluate((guests) => {
        out("first");
        const [bride, ...others] = bus.state.people;
        others.forEach((p, i) => Object.assign(p, { to: i < guests ? bride.to : "B", is: "wait" }));
        now("full", { who: "bride" });
      }, guests);
      await see(`the bride waits for ${guests}`);
    }
    /* who only rides in the right place, and the seats of those who have it */
    for (const [step, who, has, riders] of [
      ["no upper deck any more", "view", [], []],
      ["upstairs is full", "view", ["roof", "wagon"], ["view", "view"]],
      ["no wagon for the piano", "piano", ["roof"], []],
      ["a piano, upstairs and below", "one", ["wagon", "roof"], ["piano", "view", "one", "one", "one", "view"]],
    ]) {
      await page.evaluate(
        ([who, has, riders]) => {
          out("giveback");
          bus.state.has = has;
          bus.state.back.length = 1 + has.filter((g) => g === "wagon").length;
          bus.state.people.slice(1).forEach((p, i) => Object.assign(p, riders[i] ? { who: riders[i], is: "on" } : {}));
          now("full", { who });
        },
        [who, has, riders],
      );
      await see(`nobody gets on: ${step}`);
    }
    await page.evaluate(() => {
      out("view");
      now("full", { who: "view" });
    });
    await see("nobody gets on: no upper deck yet");
    for (const what of ["tide", "parade", "works", "market"]) {
      const id = await dayWith(`l.shut?.some((h) => h.what === "${what}")`);
      await page.evaluate(
        ([id, what]) => {
          out(id);
          for (const h of bus.state.holes) h.is = h.shut.what === what ? "soon" : "open";
          now("bell");
          /* and how it looks when it is shut, from near */
          const hole = bus.state.holes.find((h) => h.shut.what === what),
            [x, y] = hole.shut.cells[0];
          Object.assign(hole, { is: "shut", next: 20 });
          Object.assign(bus.state, { x: (x + 0.5) * 60, y: (y - 1) * 60 });
          for (let i = 0; i < 20; i++) bus.tick(0.001);
        },
        [id, what],
      );
      await see(`the bell: ${what}`);
    }
    await page.evaluate(() => {
      out("midday");
      for (const h of bus.state.holes) h.is = "soon";
      now("bell");
    });
    await see("the bell: both bridges");
    await on("first", "arrive");
    await see("somebody got off the train");
    for (const [step, test] of [
      ["wants to go on", "l.fares[0].then && !l.fares[0].then.at"],
      ["the match is over", "l.fares[0].then?.at && l.fares[0].to !== 'G'"],
      ["the concert is over", "l.fares[0].then?.at && l.fares[0].to === 'G'"],
    ]) {
      const id = await page.evaluate((test) => {
        const first = new Function("f", `return ${test.replaceAll("l.fares[0]", "f")}`),
          day = bus.levels.find((l) => l.fares.some(first));
        out(day.id);
        const p = bus.state.people[day.fares.findIndex(first)];
        bus.tell([{ what: "arrive", p }]);
        bus.tick(0.05);
        return day.id;
      }, test);
      await see(`${id}, ${step}`);
    }
    /* the bus grows, and gives something back */
    for (const giving of [false, true])
      for (const up of ["wagon", "roof", "engine", "brakes"]) {
        await page.evaluate(
          ([giving, up]) => {
            out("first");
            Object.assign(bus.state, { choice: ["wagon", "roof", "engine", "brakes"], giving, coins: 8 });
            if (giving) {
              bus.state.has = ["wagon", "roof", "engine", "brakes"];
              bus.state.back.push({ ...bus.state.back[0], x: bus.state.back[0].x - 50 });
            }
            bus.tick(0.01);
          },
          [giving, up],
        );
        if (up === "wagon") await see(giving ? "gives something back" : "grows");
        await page.evaluate((up) => {
          document.querySelector(`[data-up=${up}]`).click();
          bus.tick(0.05);
        }, up);
        await see(`${giving ? "gave back" : "got"} the ${up}`);
      }
    /* who can only come along with an upper deck or a wagon */
    for (const giving of [false, true])
      for (const n of [1, 2]) {
        await page.evaluate(
          ([giving, n]) => {
            out("giveback");
            bus.state.people.forEach((p, i) => (p.who = i < n ? "view" : i < n * 2 ? "piano" : "one"));
            Object.assign(bus.state, { choice: ["wagon", "roof"], giving, coins: 8 });
            bus.tick(0.01);
          },
          [giving, n],
        );
        await see(`${giving ? "gives back" : "grows"}, ${n} of each wait for it`);
      }
    /* the end of a day: with three stars, two and one, in between and on the last day, and what the third star wants */
    const ends = (id, over, sec, sad) =>
      page.evaluate(
        ([id, over, sec, sad]) => {
          out(id);
          const { state, day } = bus;
          state.people.forEach((p) => (p.is = "there"));
          /* nobody is left because the right place for them was missing: that has a sentence of its own, see below */
          state.has.push("wagon", "roof");
          if (sad) Object.assign(state.people[0], { who: sad, sad: true });
          if (typeof over === "number") state.people.slice(0, over).forEach((p) => (p.is = "wait"));
          Object.assign(state, { over: typeof over === "number" ? "dark" : over, t: day[sec] - 1 });
          bus.tell([{ what: state.over, x: 0, y: 0 }]);
          for (let i = 0; i < 20 && bus.mode === "play"; i++) bus.tick(0.1);
        },
        [id, over, sec, sad],
      );
    for (const id of ["cake", ids.at(-1)])
      for (const [stars, sec, sad] of [
        ["three stars", "three"],
        ["two stars", "two"],
        ["one star", "dark"],
        ["a cake fell", "three", "cake"],
        ["somebody was late", "three", "hurry"],
      ]) {
        await ends(id, "done", sec, sad);
        await page.waitForSelector("#card #ag:visible");
        await see(`${id}, ${stars}`);
      }
    /* every piece of advice after a lost day */
    const advice = await page.evaluate(() => bus.levels.map((l) => [l.id, l.lost?.length ?? 0]));
    for (const [id, many] of [["first", 4], ...advice.filter(([, n]) => n)])
      for (let i = 0; i < many; i++) {
        await page.evaluate((l) => (luck = l), (i + 0.5) / many);
        await ends(id, i ? 3 : 1, "dark");
        await page.waitForSelector("#card #ag:visible");
        await see(`${id}, lost, advice ${i + 1}`);
      }
    const own = await page.evaluate(() =>
      bus.levels.flatMap((l) => Object.keys(l.without ?? {}).map((w) => [l.id, w])),
    );
    for (const [id, who] of [["first", "view"], ["first", "piano"], ...own]) {
      await page.evaluate(
        ([id, who]) => {
          out(id);
          bus.state.has = [];
          bus.state.people.forEach((p) => (p.is = "there"));
          Object.assign(bus.state.people[0], { who, is: "wait" });
          bus.state.over = "dark";
          bus.tell([{ what: "dark", x: 0, y: 0 }]);
          for (let i = 0; i < 20 && bus.mode === "play"; i++) bus.tick(0.1);
        },
        [id, who],
      );
      await page.waitForSelector("#card #ag:visible");
      await see(`${id}, lost, and there was no place for: ${who}`);
    }
    await page.evaluate(() => bus.menu());
    await see("the menu, some days won");
    /* the ad to its end */
    await page.evaluate(() => {
      luck = 0;
      document.getElementById("watch").click();
    });
    for (let i = 0, was = ""; i < 1200; i++) {
      const cap = await page.evaluate(() => {
        for (let i = 0; i < 4; i++) if (bus.mode === "ad") bus.tick(0.03);
        return bus.mode === "ad" ? document.getElementById("cap").textContent : "";
      });
      if (cap && cap !== was) await see(`the ad, ${i}`);
      was = cap;
      if (!cap) break;
    }
    await see("the ad, your turn");
  },
  "three-tools": async (page, show) => {
    /* what is said has a box of its own height */
    const see = async (step) => {
      await show(step);
      const over = await page.evaluate(() => {
        const e = document.querySelector("#say");
        return e.checkVisibility() && e.scrollHeight > e.clientHeight + 1 ? e.textContent : "";
      });
      if (over) throw new Error(`${step}: "${over}" is too high for its box`);
    };
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 1;
      /* any day of the calendar, without waiting for it */
      const Real = Date;
      window.later = 0;
      window.Date = class extends Real {
        constructor(...a) {
          super(...(a.length ? a : [Real.now() + later * 864e5]));
        }
      };
      window.key = (key) => dispatchEvent(new KeyboardEvent("keydown", { key, cancelable: true }));
      window.wait = (sec) => {
        for (let t = 0; t < sec; t += 0.1) house.tick(0.1);
      };
      window.step = () => {
        for (let n = 0; house.busy && n < 100; n++) house.tick(0.1);
      };
      window.save = () => {
        for (const h of house.solve().way) {
          house.doit(h);
          step();
        }
        for (let n = 0; n < 900 && !document.querySelector("#card #ag")?.checkVisibility(); n++) house.tick(0.1);
      };
      /* a house of four rooms where nothing is wrong, with one tool and what the sentence needs */
      const was = structuredClone(house.houses[0].plan);
      window.room = (kind, full, plan, state) => {
        const p = Object.assign(house.houses[0].plan, structuredClone(was), plan);
        p.tools[0] = { kind, uses: 1, full };
        house.start("a1");
        const none = (v) => [v, v, v, v];
        Object.assign(house.s, {
          fire: none(0),
          water: none(0),
          smoke: none(false),
          leak: none(false),
          pipe: none(false),
          live: none(""),
          hole: none(false),
          ...state,
        });
      };
      /* the tool over the room at the top, or below it */
      window.over = (down) => {
        key("1");
        key("ArrowUp");
        key("ArrowLeft");
        if (down) key("ArrowDown");
        house.tick(0.01);
      };
      window.normal = () => Object.assign(house.houses[0].plan, structuredClone(was));
    });
    for (const id of await page.evaluate(() => house.houses.map((h) => h.id))) {
      await page.evaluate((id) => (house.start(id), house.tick(0.01)), id);
      await see(id);
      if (await page.evaluate(() => ((window.before = house.said), wait(5), house.said !== before)))
        await see(`${id}, told`);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      await page.evaluate((id) => (house.start(id), save()), id);
      await see(`${id}, saved`);
    }
    /* the houses of the day, each one once */
    const days = await page.evaluate(() => {
      const l = new Map(),
        d = new Date(),
        now = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
      for (let i = 0; i < 60; i++) if (!l.has(house.todayOf(now + i).name)) l.set(house.todayOf(now + i).name, i);
      return [...l.values()];
    });
    for (const day of days) {
      await page.evaluate((day) => ((later = day), house.menu(), house.start("today"), house.tick(0.01)), day);
      await see(`the day, ${day}`);
      await page.evaluate((day) => {
        Object.assign(house.save.today, { day: 0, row: 0 });
        if (day % 2) Object.assign(house.save.today, { day: Math.floor(Date.now() / 864e5) + day - 1, row: 4 });
        save();
      }, day);
      await see(`the day, ${day}, saved`);
    }
    /* more hands than needed, and only one */
    await page.evaluate(() => {
      later = 0;
      house.menu();
      for (const h of house.houses) {
        house.start(h.id);
        house.doit({ tool: -1, room: -1 });
        step();
        if (house.mode === "play" && house.solve()) break;
      }
      save();
    });
    await see("saved with a hand too many");
    await page.evaluate(() => {
      room("blanket", false, {}, { fire: [1, 0, 0, 0] });
      house.doit({ tool: 0, room: 0, way: "smother" });
      step();
      house.tick(0.1);
    });
    await see("the rest happens by itself");
    await page.evaluate(() => wait(9));
    await see("saved with one hand");
    /* what a tool would do */
    const no = [0, 0, 0, 0],
      top = (v, other) => [v, other, other, other];
    for (const [name, kind, full, plan, state] of [
      ["scoop, some stays", "bucket", false, {}, { water: [2, 0, 0, 0] }],
      ["scoop", "bucket", false, {}, { water: [1, 0, 0, 0] }],
      ["no water", "bucket", false, {}, {}],
      ["pour on a big fire", "bucket", true, {}, { fire: [3, 0, 0, 0] }],
      ["pour on a hot cable", "bucket", true, {}, { fire: [1, 0, 0, 0], live: top("hot", "") }],
      ["pour on fire and a cable", "bucket", true, {}, { fire: [1, 0, 0, 0], live: top("on", "") }],
      ["pour on a fire", "bucket", true, {}, { fire: [1, 0, 0, 0] }],
      ["pour on a cable", "bucket", true, {}, { live: top("on", "") }],
      ["pour", "bucket", true, {}, {}],
      ["close", "wrench", false, {}, { leak: top(true, false) }],
      ["drain", "wrench", false, { drain: top(true, false) }, {}],
      ["nothing to turn", "wrench", false, {}, {}],
      ["smother", "blanket", false, {}, { fire: [1, 0, 0, 0] }],
      ["cover", "blanket", false, {}, { hole: top(true, false) }],
      ["cover under the piano", "blanket", false, {}, { hole: top(true, false), piano: 0 }],
      ["no fire, no hole", "blanket", false, {}, {}],
      ["window", "hammer", false, { window: top(true, false) }, { smoke: top(true, false) }],
      ["hole", "hammer", false, {}, {}],
      ["hole under the piano", "hammer", false, {}, { piano: 0 }],
      ["a hole already, no window", "hammer", false, { window: top(false, false) }, { hole: top(true, false) }],
      ["a hole already, a window", "hammer", false, { window: top(true, false) }, { hole: top(true, false) }],
      ["cable", "pliers", false, {}, { live: top("on", "") }],
      ["pipe", "pliers", false, {}, { pipe: top(true, false) }],
      ["nothing to cut", "pliers", false, {}, {}],
      ["bone, a plug", "bone", false, {}, { dog: 3, live: top("on", "") }],
      ["bone, the baby", "bone", false, { baby: 0 }, { dog: 3 }],
      ["bone", "bone", false, {}, { dog: 3 }],
      ["bone into a fire", "bone", false, {}, { dog: 3, fire: [1, 0, 0, 0] }],
      ["bone where he is", "bone", false, {}, { dog: 0 }],
    ]) {
      await page.evaluate((a) => (room(...a), over()), [kind, full, { baby: -1, ...plan }, { fire: no, ...state }]);
      await see(`would: ${name}`);
    }
    await page.evaluate(() => (room("hammer", false, {}, {}), over(true)));
    await see("would: nothing to hit");
    /* what the tools can do, when none is over a room */
    for (const kind of ["bucket", "wrench", "blanket", "hammer", "pliers", "bone"]) {
      await page.evaluate((kind) => {
        room(kind, false, {}, { dog: 3 });
        const b = document.querySelector("#tools button"),
          r = b.getBoundingClientRect(),
          at = { bubbles: true, pointerId: 7, clientX: r.x + 9, clientY: r.y + 9 };
        b.dispatchEvent(new PointerEvent("pointerdown", at));
        house.tick(0.01);
      }, kind);
      await see(`can: ${kind}`);
      await page.evaluate(() => dispatchEvent(new PointerEvent("pointercancel", { pointerId: 7 })));
    }
    /* what the house says in between */
    await page.evaluate(() => (house.start("a2"), house.doit({ tool: -1, room: -1 }), house.tick(0.01)));
    await see("waiting");
    await page.evaluate(() => {
      step();
      document.getElementById("back").click();
      house.tick(0.01);
    });
    await see("one hand back");
    for (const [name, state, hand] of [
      ["the smoke is left", { smoke: [false, false, true, true] }, { tool: 0, room: 0, way: "pour" }],
      ["a hot cable is left", { live: ["", "", "", "hot"] }, { tool: 0, room: 0, way: "pour" }],
    ]) {
      await page.evaluate(
        ([state, hand]) => {
          room("bucket", true, { baby: -1 }, state);
          house.doit(hand);
          step();
        },
        [state, hand],
      );
      await see(`nothing gets worse: ${name}`);
    }
    await page.evaluate(() => {
      /* the smoke comes up to the dog, and next door it burns */
      room(
        "bucket",
        true,
        { baby: -1 },
        { dog: 0, smoke: [false, false, true, false], hole: [true, false, false, false] },
      );
      Object.assign(house.s, { fire: [0, 1, 0, 0] });
      house.doit({ tool: 0, room: 3, way: "pour" });
      step();
    });
    await see("the dog is awake");
    await page.evaluate(() => {
      room("bucket", true, { baby: -1 }, { fire: [1, 1, 0, 0] });
      house.doit({ tool: 0, room: 3, way: "pour" });
      step();
    });
    await see("which tool");
    await page.evaluate(() => {
      const r = house.middle(0);
      document.getElementById("cv").dispatchEvent(new MouseEvent("click", { clientX: r[0], clientY: r[1] }));
      house.tick(0.01);
    });
    await see("first a tool");
    await page.evaluate(
      () => (normal(), house.start("a2"), document.getElementById("ahead").click(), house.tick(0.01)),
    );
    await see("what then");
    await page.evaluate(() => (document.getElementById("ahead").click(), house.tick(0.01)));
    await see("only a thought");
    await page.evaluate(() => (document.getElementById("hint").click(), house.tick(0.01)));
    await see("the hint");
    await page.evaluate(() => {
      /* the right hand is to wait: the water of the neighbour comes by itself */
      for (const h of house.houses) {
        house.start(h.id);
        for (const x of house.solve().way) {
          if (x.tool < 0) break;
          house.doit(x);
          step();
        }
        if (house.mode === "play" && house.solve()?.way[0]?.tool < 0) break;
      }
      document.getElementById("hint").click();
      house.tick(0.01);
    });
    await see("the hint: wait");
    await page.evaluate(() => {
      room("bone", false, { baby: -1 }, { fire: [4, 4, 4, 4], dog: -1 });
      house.s.uses = [0, 0, 0];
      document.getElementById("hint").click();
      house.tick(0.01);
    });
    await see("the hint: too late");
    for (const [i, kinds] of [
      ["bucket", "wrench", "blanket"],
      ["hammer", "pliers", "bone"],
    ].entries()) {
      await page.evaluate((kinds) => {
        normal();
        const p = house.houses[0].plan;
        p.tools = kinds.map((kind) => ({ kind, uses: 1, full: false }));
        house.start("a1");
        house.s.full[0] = kinds[0] === "bucket";
        house.s.uses[1] = 0;
        document.getElementById("wait").click();
        step();
      }, kinds);
      await see(`three tools, ${i}`);
    }
    await page.evaluate(() => normal());
    for (const why of "burnt flood zap smokebaby wetbaby firebaby dogbaby pianobaby catbaby".split(" ")) {
      await page.evaluate((why) => {
        house.start("a2");
        house.doit({ tool: -1, room: -1 });
        house.s.lost = { room: 0, why };
        step();
        wait(3);
      }, why);
      await see(`lost: ${why}`);
    }
    /* the menu */
    for (const [name, done, ago, row] of [
      ["nothing yet", 0, 9, 0],
      ["some, and one day", 7, 1, 1],
      ["some, and a row", 7, 1, 12],
      ["today is done", 7, 0, 1],
      ["today is done, a row", 7, 0, 12],
      ["all", 45, 9, 0],
    ]) {
      await page.evaluate(
        ([done, ago, row]) => {
          const d = new Date();
          house.save.done = Object.fromEntries(house.houses.slice(0, done).map((h, i) => [h.id, 1 + (i % 2)]));
          house.save.today = {
            day: Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) - ago,
            row,
          };
          house.menu();
        },
        [done, ago, row],
      );
      await see(`the menu, ${name}`);
    }
    await page.evaluate(() => (document.getElementById("watch").click(), house.tick(0.01)));
    await see("the ad");
    for (const n of [0, 1, 2]) {
      await page.evaluate((n) => wait(n ? 2.6 : 3.2), n);
      await see(`the ad, ${n + 1}`);
    }
  },
  "the-sushi-belt": async (page, show) => {
    /* what is said has a box of its own height */
    const see = async (step) => {
      await show(step);
      const over = await page.evaluate(() => {
        const e = document.querySelector("#say");
        return e.checkVisibility() && e.scrollHeight > e.clientHeight + 1 ? e.textContent : "";
      });
      if (over) throw new Error(`${step}: "${over}" is too high for its box`);
    };
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 1;
      /* any day of the calendar, without waiting for it */
      const Real = Date;
      window.later = 0;
      window.Date = class extends Real {
        constructor(...a) {
          super(...(a.length ? a : [Real.now() + later * 864e5]));
        }
      };
      window.click = (id) => (document.getElementById(id).click(), belt.tick(0.01));
      window.settle = () => {
        for (let n = 0; belt.busy && n < 900; n++) belt.tick(0.05, false);
        belt.tick(0.01);
      };
      window.eat = (...rows) => {
        for (const r of rows) {
          belt.tap(r);
          settle();
        }
      };
      window.card = () => {
        for (let n = 0; n < 40; n++) belt.tick(0.1, false);
        belt.tick(0.01);
      };
      /* an evening of our own, in the place of the first one */
      const e = belt.nights[0].e,
        was = structuredClone(e);
      window.evening = (trays, guests, rows) => {
        const seat = (i) => Math.round(((i + 1) * 60) / (guests.length + 1));
        Object.assign(e, {
          trays,
          rows,
          guests: guests.map(([kind, food], i) => ({
            kind,
            want: Array.isArray(food) ? food : [],
            many: Array.isArray(food) ? 0 : food,
            seat: seat(i),
          })),
        });
        belt.start("a1");
      };
      window.normal = () => Object.assign(e, structuredClone(was));
    });
    for (const id of await page.evaluate(() => belt.nights.map((n) => n.id))) {
      await page.evaluate((id) => (belt.start(id), belt.tick(0.01)), id);
      await see(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      await page.evaluate((id) => (belt.start(id), eat(...belt.way()), card()), id);
      await see(`${id}, all are full`);
    }
    const days = await page.evaluate(() => {
      const l = new Map(),
        d = new Date(),
        now = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
      for (let i = 0; i < 60; i++) if (!l.has(belt.todayOf(now + i).name)) l.set(belt.todayOf(now + i).name, i);
      return [...l.values()];
    });
    for (const day of days) {
      await page.evaluate((day) => ((later = day), belt.menu(), belt.start("today"), belt.tick(0.01)), day);
      await see(`the day, ${day}`);
      await page.evaluate((day) => {
        Object.assign(belt.save.today, { day: 0, row: 0 });
        if (day % 2) Object.assign(belt.save.today, { day: Math.floor(Date.now() / 864e5) + day - 1, row: 4 });
        eat(...belt.way());
        card();
      }, day);
      await see(`the day, ${day}, all are full`);
    }
    await page.evaluate(() => ((later = 0), belt.menu()));
    /* a tap on a guest says what they eat: the one in the middle sits at the top of the belt */
    for (const kind of ["plain", "polite", "child", "pair", "cat", "parrot"]) {
      await page.evaluate((kind) => {
        const food = ["plain", "polite"].includes(kind) ? ["egg"] : 2;
        evening(
          3,
          [
            ["plain", ["roe"]],
            [kind, food],
            ["plain", ["roe"]],
          ],
          [["egg"]],
        );
        const was = belt.said;
        for (let y = 60; y < innerHeight / 2 && belt.said === was; y += 8)
          document.getElementById("cv").dispatchEvent(new MouseEvent("click", { clientX: innerWidth / 2, clientY: y }));
        belt.tick(0.01);
      }, kind);
      await see(`who eats what: ${kind}`);
    }
    /* what is said after a plate */
    const DISHES = ["salmon", "tuna", "egg", "roll", "shrimp", "rice", "roe", "eel"];
    await page.evaluate(() => (evening(3, [["plain", ["egg", "roe", "eel"]]], [["egg", "eel", "roe"]]), eat(0)));
    await see("which row next");
    await page.evaluate(() => eat(0));
    await see("nobody wants that yet");
    await page.evaluate(() => click("back"));
    await see("one plate back");
    await page.evaluate(() => (evening(2, [["plain", ["egg", "roe"]]], [["roe", "egg"]]), eat(0)));
    await see("one tray is free");
    await page.evaluate(() => (eat(0), 0));
    await see("not one plate is left");
    for (const dish of DISHES) {
      await page.evaluate((dish) => (evening(3, [["plain", [dish]]], [[dish]]), click("hint")), dish);
      await see(`the hint: ${dish}`);
      await page.evaluate(
        (dish) => (evening(3, [["plain", [dish]]], [[dish === "egg" ? "roe" : "egg"]]), eat(0)),
        dish,
      );
      if (dish === "egg") await see("nobody wants any of these");
      await page.evaluate(() => card());
      await see(`the kitchen is empty: ${dish}`);
      await page.evaluate((dish) => (evening(3, [["pair", 2]], [[dish]]), eat(0), card()), dish);
      await see(`the kitchen is empty: twins and ${dish}`);
    }
    for (const [name, guests, rows, taps] of [
      ["the cat", [["cat", 2]], [["egg"]], [0]],
      ["the child", [["child", 2]], [["egg"]], [0]],
      ["the twins", [["pair", 4]], [["egg", "egg"]], [0, 0]],
      [
        "the parrot",
        [
          ["plain", ["tuna"]],
          ["parrot", 1],
        ],
        [["tuna", "egg"]],
        [0, 0],
      ],
    ]) {
      await page.evaluate(
        ([guests, rows, taps]) => (evening(3, guests, rows), eat(...taps), card()),
        [guests, rows, taps],
      );
      await see(`the kitchen is empty: ${name}`);
    }
    /* too many on the belt: one plate ago, and two */
    await page.evaluate(() => {
      evening(
        2,
        [["plain", ["egg", "salmon", "tuna", "roe"]]],
        [
          ["egg", "salmon"],
          ["tuna", "roe"],
        ],
      );
      eat(0, 1, 1);
      card();
    });
    await see("the belt is full, one plate ago");
    const BLOCKED = [
      2,
      [["plain", ["egg", "salmon", "eel", "tuna", "roe"]]],
      [["egg"], ["tuna", "roe"], ["eel", "salmon"]],
    ];
    await page.evaluate((b) => (evening(...b), eat(0, 1, 2), card()), BLOCKED);
    await see("the belt is full, two plates ago");
    await page.evaluate(() => click("bk"));
    await see("two plates back");
    await page.evaluate((b) => (evening(...b), eat(0, 1), click("hint")), BLOCKED);
    await see("the hint: one plate back");
    const DEEP = [
      3,
      [["plain", ["egg", "salmon", "eel", "rice", "tuna", "roe"]]],
      [["egg"], ["tuna"], ["roe"], ["eel", "rice", "salmon"]],
    ];
    await page.evaluate((b) => (evening(...b), eat(0, 1, 2), click("hint")), DEEP);
    await see("the hint: two plates back");
    await page.evaluate((b) => (evening(...b), eat(1, 2), click("hint")), DEEP);
    await see("the hint: all plates back");
    await page.evaluate(() => {
      normal();
      belt.start("a1");
      eat(belt.way()[0]);
      click("back");
      eat(...belt.way());
      card();
    });
    await see("full, with a plate taken back");
    /* the menu, and the last evening */
    for (const [name, done, ago, row] of [
      ["nothing yet", 0, 9, 0],
      ["some, and one day", 7, 1, 1],
      ["some, and a row", 7, 1, 12],
      ["today is done", 7, 0, 1],
      ["today is done, a row", 7, 0, 12],
      ["all", 45, 9, 0],
    ]) {
      await page.evaluate(
        ([done, ago, row]) => {
          const d = new Date();
          belt.save.done = Object.fromEntries(belt.nights.slice(0, done).map((n, i) => [n.id, 1 + (i % 2)]));
          belt.save.today = {
            day: Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) - ago,
            row,
          };
          belt.menu();
        },
        [done, ago, row],
      );
      await see(`the menu, ${name}`);
    }
    await page.evaluate(() => (belt.start(belt.nights.at(-1).id), eat(...belt.way()), card()));
    await see("the end");
    await page.evaluate(() => (document.getElementById("watch").click(), belt.tick(0.01)));
    await see("the ad");
    for (let i = 1; i < 4; i++) {
      await page.evaluate((i) => {
        for (let t = 0; t < (i > 1 ? 2.7 : 2.6); t += 0.05) belt.tick(0.05, false);
        belt.tick(0.01);
      }, i);
      await see(`the ad, ${i}`);
    }
  },
  "the-last-chest": async (page, see) => {
    await page.waitForFunction(() => window.chest?.loaded);
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 1;
      chest.clock.own = true;
      window.go = (sec) => {
        for (let n = 0; n < sec * 10; n++) chest.tick(0.1);
        chest.draw(0.3);
      };
      /* a night that has begun, and something that happens in it */
      window.night = (id) => (chest.start(id), go(2));
      window.happens = (id, k, set = {}) => {
        night(id);
        const m = chest.g.lane.flat()[0];
        Object.assign(chest.g, set);
        chest.g.ev.push({ k, m, q: 0, n: 3, x: m.x, z: m.z });
        chest.tick(0.05);
        chest.draw(0.1);
      };
      window.ends = (id, set) => {
        night(id);
        Object.assign(chest.g, set);
        go(3);
      };
    });
    for (const id of await page.evaluate(() => chest.levels.map((l) => l.id))) {
      await page.evaluate((id) => (chest.start(id), go(0.3)), id);
      await see(id);
      await page.evaluate(() => goBack());
      await see(`${id}, the pause`);
      /* all three stars, then the one for the chest is missing, then the one for the gold */
      await page.evaluate((id) => ends(id, { over: "won", purse: 9999 }), id);
      await see(`${id}, safe`);
      await page.evaluate((id) => ends(id, { over: "won", purse: 9999, chest: 10 }), id);
      await see(`${id}, safe, a nearly empty chest`);
      await page.evaluate((id) => ends(id, { over: "won", purse: 7 }), id);
      await see(`${id}, safe, little gold`);
    }
    await page.evaluate(() => (night("first"), goBack(), document.getElementById("lv").click()));
    await see("the list of nights");
    for (const why of ["purse", "fast", "ladder", "side", "shield", "coins", "chest"]) {
      await page.evaluate((why) => ends("ladder", { over: "lost", why }), why);
      await see(`lost: ${why}`);
    }
    /* its own tip, not the one from the beginning */
    await page.evaluate(() => ends("thin", { over: "lost", why: "chest" }));
    await see("lost, the night with few sacks");
    for (const [id, k, set] of [
      ["first", "hired"],
      ["first", "grab"],
      ["hurry", "runs"],
      ["ladder", "ladder"],
      ["shield", "clang"],
      ["first", "back"],
      ["hurry", "rush"],
      ["first", "flee"],
      ["first", "fetch"],
      ["first", "caught"],
    ]) {
      await page.evaluate(([id, k, set]) => happens(id, k, set), [id, k, set]);
      await see(`${id}: ${k}`);
    }
    await page.evaluate(() => {
      night("first");
      const m = chest.g.lane.flat()[0];
      chest.g.ev.push({ k: "caught", n: 0, x: m.x, z: m.z });
      chest.tick(0.05);
    });
    await see("first: caught with an empty purse");
    await page.evaluate(() => {
      night("stone");
      /* far from the crowd, all in one heap */
      for (let n = 0; n < 40; n++) chest.g.coins.push({ x: 2.2, z: 1.5, n: 1, t: 0 });
      chest.tick(0.05);
    });
    await see("stone: gold on the road");
    /* the fake ad says something else every few seconds */
    await page.evaluate(() => chest.startAd());
    for (const [name, sec, set] of [
      ["at first", 0.1, {}],
      ["so much gold", 2.5, {}],
      ["alone", 2.5, { chest: 90 }],
      ["his chest", 0.1, { chest: 50 }],
      ["NO", 0.1, { over: "lost" }],
    ]) {
      await page.evaluate(
        ([sec, set]) => {
          go(sec);
          Object.assign(chest.g, set);
          chest.tick(0.01);
          chest.draw(0.1);
        },
        [sec, set],
      );
      await see(`the ad, ${name}`);
    }
    await page.evaluate(() => go(3));
    await see("after the ad");
  },
  "the-short-runway": async (page, see) => {
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 1;
      window.key = (type, key) => dispatchEvent(new KeyboardEvent(type, { key, cancelable: true }));
      /* in the air, and nobody holds */
      window.fly = (id) => {
        runway.start(id);
        key("keydown", " ");
        key("keyup", " ");
      };
      window.card = () => {
        for (let n = 0; n < 20; n++) runway.tick(0.1);
      };
      window.flight = (test) => runway.levels.find(test).id;
      window.stop = (pump) => (f) => f.runways.some((r) => r.stop !== undefined && !!r.pump === pump);
      /* stands at a stop on the way */
      window.stand = (pump) => {
        fly(flight(stop(pump)));
        const i = runway.flight.runways.findIndex((r) => r.stop !== undefined && !!r.pump === pump),
          r = runway.flight.runways[i];
        Object.assign(runway.plane, { on: i, x: r.from + 30, h: r.h, v: 0.1, a: 0 });
        runway.tick(0.05);
      };
    });
    for (const id of await page.evaluate(() => runway.levels.map((l) => l.id))) {
      await page.evaluate((id) => (runway.start(id), runway.tick(0.01)), id);
      await see(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      await page.evaluate(() => (goBack(), document.getElementById("hint").click()));
      await see(`${id}, a tip`);
      await page.evaluate((id) => {
        fly(id);
        const { flight, plane } = runway,
          on = flight.runways.findIndex((r) => r.stop === undefined),
          r = flight.runways[on];
        Object.assign(plane, { on, x: r.line - 40, h: r.h, v: 0, over: "landed", got: plane.got.map(() => true) });
        runway.tick(0.01);
        card();
      }, id);
      await see(`${id}, landed`);
    }
    await page.evaluate(() => {
      fly("hill");
      const { flight, plane } = runway,
        r = flight.runways[0];
      Object.assign(plane, { on: 0, x: r.to - 15, h: r.h, v: 0, over: "landed" });
      runway.tick(0.01);
      card();
    });
    await see("landed, over the line and without a ring");
    /* what is said on the way */
    await page.evaluate(() => stand(false));
    await see("the post is in");
    await page.evaluate(() => stand(true));
    await see("the tank is full");
    await page.evaluate(() => {
      stand(false);
      goBack();
      goBack();
      runway.tick(0.01);
    });
    await see("after a pause at a stop");
    await page.evaluate(() => {
      fly("field");
      Object.assign(runway.plane, { petrol: 0.001, a: 0.3 });
      key("keydown", " ");
      runway.tick(0.05);
      key("keyup", " ");
    });
    await see("the petrol is gone");
    /* every reason for a loss. The plane stands where it happened */
    const fast = { v: 100, petrol: 5, x: 0 },
      dry = { ...fast, petrol: 0 };
    for (const [name, where, over, at] of [
      ["a stop, hopped over", "stop", "forgot", { ...fast, on: -1, past: 40, touched: 10 }],
      ["a stop, flown over", "stop", "forgot", { ...fast, on: -1, past: 40 }],
      ["the runway, hopped over", "field", "hit", { ...fast, past: 40, touched: 10 }],
      ["the runway, flown over", "field", "nose", { ...fast, past: 40 }],
      ["too late a start", "stop", "past", { ...fast, standing: true }],
      ["too steep after the start", "stop", "hit", { ...fast, left: true, stalled: true }],
      ["down after the start", "stop", "nose", { ...fast, left: true }],
      ["too fast for the runway", "field", "past", { ...fast, on: 0, touch: { v: 131, in: 20 } }],
      ["too late on the runway", "field", "past", { ...fast, on: 0, touch: { v: 98, in: 300 } }],
      ["a little too little runway", "field", "past", { ...fast, on: 0, touch: { v: 98, in: 20 } }],
      ["too hard", "field", "bump", fast],
      ["the storm", "field", "storm", fast],
      ["the geese", "field", "geese", fast],
      ["gone", "field", "gone", fast],
      ["water, too slow", "field", "water", { ...fast, stalled: true }],
      ["water, no petrol", "field", "water", dry],
      ["water, the ship was away", "field", "water", { ...fast, touch: { v: 90, in: 2, x: 0 } }],
      ["water, too low", "field", "water", fast],
      ["the bridge that opens", "sway", "hit", fast],
      ["too slow", "field", "hit", { ...fast, stalled: true }],
      ["the nose, no petrol", "field", "nose", dry],
      ["the nose", "field", "nose", fast],
      ["hit, no petrol", "field", "hit", dry],
      ["hit", "field", "hit", fast],
    ])
      for (const times of name === "hit" ? [1, 2] : [1]) {
        await page.evaluate(
          ([where, over, at, times]) => {
            const id =
              where === "stop"
                ? flight(stop(false))
                : where === "sway"
                  ? flight((f) => f.blocks?.some((b) => b.kind === "bridge" && b.sway))
                  : where;
            if (times < 2) runway.start(flight((f) => f.id !== id));
            fly(id);
            const { flight: f, plane } = runway,
              { past, touched, standing, left, ...rest } = at,
              i = where === "stop" ? f.runways.findIndex((r) => r.stop !== undefined && !r.pump) : 0,
              r = f.runways[i];
            Object.assign(plane, { h: f.start.h, ...rest });
            if (past) plane.x = r.to + past;
            if (touched) plane.touch = { v: 90, sink: 5, x: r.from + touched, in: touched };
            if (standing) Object.assign(plane, { on: i, x: r.to, h: r.h });
            if (left) Object.assign(plane, { x: r.to + 60, h: -50 });
            if (standing || left) plane.had[i] = true;
            if (where === "sway") {
              const b = f.blocks.find((b) => b.sway);
              plane.x = (b.from + b.to) / 2;
            }
            plane.over = over;
            runway.tick(0.01);
            card();
          },
          [where, over, at, times],
        );
        await see(`lost: ${name}, ${times}`);
      }
    await page.evaluate(() => {
      stand(false);
      runway.plane.over = "hit";
      runway.tick(0.01);
      card();
    });
    await see("lost after a stop");
    await page.evaluate(() => (document.getElementById("fs").click(), runway.tick(0.01)));
    await see("on from the last stop");
    for (const n of [0, 9, 32]) {
      await page.evaluate((n) => {
        runway.save.done = Object.fromEntries(runway.levels.slice(0, n).map((l, i) => [l.id, 1 + (i % 3)]));
        runway.menu();
        for (const d of document.querySelectorAll("details")) d.open = true;
      }, n);
      await see(`the menu, ${n} done`);
    }
    await page.evaluate(() => (document.getElementById("watch").click(), runway.tick(0.01)));
    await see("the ad");
    for (let i = 1; i < 6; i++) {
      await page.evaluate((i) => {
        const cap = document.getElementById("cap"),
          was = cap.textContent;
        for (let n = 0; n < 400 && cap.textContent === was && runway.mode === "ad"; n++) runway.tick(0.05);
      }, i);
      await see(`the ad, ${i}`);
    }
  },
  "bucket-brigade": async (page, see) => {
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 1;
      window.key = (key) => {
        dispatchEvent(new KeyboardEvent("keydown", { key, cancelable: true }));
        dispatchEvent(new KeyboardEvent("keyup", { key }));
      };
      /* an evening that has begun, with the squad at the place 1, 2 or 3 */
      window.run = (id, place = "2") => {
        brigade.start(id);
        key(place);
        brigade.tick(0.01);
      };
      window.end = (over, state) => {
        Object.assign(brigade.fire, { over, ...state });
        brigade.tick(0.01);
        brigade.tick(2);
        brigade.tick(0.01);
      };
    });
    const levels = await page.evaluate(() => brigade.levels.map((l) => l.id));
    for (const [i, id] of levels.entries()) {
      await page.evaluate((id) => (brigade.start(id), brigade.tick(0.01)), id);
      await see(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      await page.evaluate(() => (goBack(), document.getElementById("hint").click()));
      await see(`${id}, the tip`);
      await page.evaluate(([id, roof]) => (run(id), end("won", { roof })), [id, 10 - (i % 8)]);
      await see(`${id}, won`);
    }
    await page.evaluate(() => (run("final"), end("won", { helpers: { elephant: 1 } })));
    await see("the last one with the elephant");
    /* somebody comes out of the barrel */
    for (const id of ["smith", "elephant", "penguin", "cloud", "pump", "triple"]) {
      await page.evaluate((id) => {
        run(id, "1");
        const b = brigade.level.barrels[0];
        Object.assign(brigade.fire, { x: 1.3, squad: b.who === "pump" ? b.need + 9 : 5, fill: 0 });
        if (b.who !== "pump") brigade.fire.fill = b.need - 0.01;
        for (let n = 0; n < 200 && !brigade.fire.barrel; n++) brigade.tick(0.034);
        brigade.tick(0.01);
      }, id);
      await see(`out of the barrel: ${id}`);
    }
    await page.evaluate(() => {
      run("pump", "1");
      Object.assign(brigade.fire, { x: 1.3, squad: 4 });
      brigade.tick(0.05);
      brigade.tick(0.01);
    });
    await see("too few at the pump");
    await page.evaluate(() => {
      run("stove");
      Object.assign(brigade.fire.bigs[0], { z: 5, hp: 0.1 });
      brigade.fire.cols.forEach((c) => (c.length = 0));
      brigade.fire.cols[0].push({ z: 20, hp: 1, max: 1 });
      brigade.tick(0.05);
      brigade.tick(0.01);
    });
    await see("the stove leaves its pump");
    for (const sign of ["1", "3", "x", "2"]) {
      await page.evaluate((sign) => {
        run("last", "3");
        brigade.level.was ??= brigade.level.buckets;
        brigade.level.buckets = sign.repeat(40);
        Object.assign(brigade.fire, { x: 8.7, t: 1.99, squad: 7 });
        brigade.tick(0.05);
        brigade.tick(0.01);
        brigade.level.buckets = brigade.level.was;
      }, sign);
      await see(`a bucket: ${sign}`);
    }
    /* every reason for a loss */
    const been = (...l) => l.flatMap(([n, where]) => Array(n).fill(where)),
      street = been([5, "buckets"], [30, "street"]);
    for (const [name, id, state] of [
      ["at the pump with too few", "pump", { been: been([15, "barrel"]), squad: 4 }],
      ["at the barrel", "smith", { been: been([15, "barrel"]), fill: 30 }],
      ["at no barrel", "buckets", { been: been([9, "street"], [6, "barrel"]) }],
      ["at the buckets", "buckets", { been: been([15, "buckets"]) }],
      ["a slow alley", "alley", { alley: 5 }],
      ["a quick alley", "quick", { alley: 5 }],
      ["the penguin", "penguin", { why: "big", left: 90, barrel: 1, t: 60, helpers: { snow: 9 } }],
      ["the only cloud rained", "cloud", { barrel: 1, rained: [12] }],
      ["the first cloud rained", "clouds", { barrel: 1, rained: [12] }],
      ["the second cloud rained", "clouds", { barrel: 2, rained: [90, 12] }],
      ["the only cloud slept", "cloud", {}],
      ["the first cloud slept", "clouds", {}],
      ["the second cloud slept", "clouds", { barrel: 1, rained: [90] }],
      ["the pump, one is left", "pump", { barrel: 1, paid: [8, 1] }],
      ["the pump, few are left", "pump", { barrel: 1, paid: [9, 2] }],
      ["the big pump, one is left", "triple", { barrel: 1, paid: [13, 1] }],
      ["the big pump, few are left", "triple", { barrel: 1, paid: [15, 3] }],
      ["the pump, a few buckets later", "pump", { barrel: 1, paid: [13, 7] }],
      ["a pump that never pays, one is left", "toomany", { barrel: 1, paid: [19, 1] }],
      ["a pump that never pays, more are left", "toomany", { barrel: 1, paid: [24, 6] }],
      ["without the golden bucket", "twice", { gold: [9, false] }],
      ["too few at the golden bucket", "twice", { gold: [6, true] }],
      ["one villager, no bucket", "buckets", { been: been([30, "street"]), squad: 1 }],
      ["one villager, one second", "buckets", { been: been([1, "buckets"], [30, "street"]), squad: 1 }],
      ["one villager, few seconds", "buckets", { been: been([3, "buckets"], [30, "street"]), squad: 1 }],
      ["villagers, no bucket", "buckets", { been: been([30, "street"]), squad: 3 }],
      ["villagers, one second", "buckets", { been: been([1, "buckets"], [30, "street"]), squad: 3 }],
      ["villagers, few seconds", "buckets", { been: been([3, "buckets"], [30, "street"]), squad: 3 }],
      ["the smith, one villager", "smith", { squad: 1, most: 9 }],
      ["the smith", "smith", { squad: 3, most: 9 }],
      ["the elephant, one villager", "elephant", { squad: 1, most: 9 }],
      ["the elephant", "elephant", { squad: 3, most: 9 }],
      ["nobody at the pump", "pump", { squad: 30 }],
      ["the stove, more hands", "stove", { why: "big", left: 100, near: 100 }],
      ["the stove, other flames", "stove", { why: "big", left: 240, near: 240 }],
      ["no more buckets", "buckets", { taken: 40 }],
      ["the street is wide", "street", {}],
    ]) {
      await page.evaluate(
        ([id, been, { near, ...state }]) => {
          run(id);
          if (near) Object.assign(brigade.fire.bigs[0], { z: -0.1, hp: near });
          end("lost", { why: "roof", been, squad: 5, ...state });
        },
        [id, street, state],
      );
      await see(`lost: ${name}`);
    }
    /* the menu */
    for (const n of [0, 7, 15, 27]) {
      await page.evaluate((n) => {
        brigade.save.done = Object.fromEntries(brigade.levels.slice(0, n).map((l, i) => [l.id, 1 + (i % 3)]));
        brigade.menu();
      }, n);
      await see(`the menu, ${n} done`);
    }
    await page.evaluate(() => document.getElementById("watch").click());
    for (const [i, sec] of [0.1, 2.5, 2, 3.3, 1.8].entries()) {
      await page.evaluate((sec) => {
        for (let n = 0; n < sec * 20; n++) brigade.tick(0.05);
      }, sec);
      await see(`the ad, ${i}`);
    }
    await page.evaluate(() => {
      for (let n = 0; n < 900 && !brigade.fire.over; n++) brigade.tick(0.05);
      brigade.tick(0.05);
    });
    await see("the ad, the end");
  },
  "everything-fits": async (page, see) => {
    /* `true` is an empty home: otherwise the pieces lie where they were left */
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 1;
      /* any day of the calendar, without waiting for it */
      const Real = Date;
      window.later = 0;
      window.Date = class extends Real {
        constructor(...a) {
          super(...(a.length ? a : [Real.now() + later * 864e5]));
        }
      };
      window.click = (id) => (document.getElementById(id).click(), flat.tick(0.01));
      window.solve = () => {
        const way = flat.f.keys[0];
        way.forEach((s, i) => i && flat.put(i, s));
        flat.tick(0.01);
      };
      window.finish = () => {
        flat.put(0, flat.f.keys[0][0]);
        flat.tick(0.01);
      };
      window.card = () => {
        for (let n = 0; n < 900 && flat.mode === "party"; n++) flat.tick(0.1);
      };
      window.today = () => {
        const d = new Date();
        return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
      };
      /* a home with other wishes or other people in it, and afterwards as it was */
      window.change = (id, pieces, more) => {
        const h = flat.homes.find((q) => q.id === id);
        h.was ??= structuredClone({ pieces: h.pieces, wishes: h.wishes, stairs: h.stairs });
        Object.assign(h, structuredClone(h.was), more);
        pieces.forEach((p, i) => p && Object.assign(h.pieces[i], p));
        flat.start(id, true);
        flat.tick(0.01);
      };
      window.normal = (id) => {
        const h = flat.homes.find((q) => q.id === id);
        Object.assign(h, h.was);
      };
    });
    /* a wish that was heard in another home already is the same here */
    const heard = new Set();
    for (const id of await page.evaluate(() => flat.homes.map((h) => h.id))) {
      await page.evaluate((id) => (flat.start(id, true), flat.tick(0.01)), id);
      await see(id);
      const wishes = await page.evaluate(() =>
        flat.f.wishes.map((w) =>
          [w.is, ...[w.a, w.b].map((i) => flat.f.pieces[i]?.who ?? flat.f.pieces[i]?.kind)].join(),
        ),
      );
      for (const [i, w] of wishes.entries()) {
        if (heard.has(w)) continue;
        heard.add(w);
        await page.evaluate((i) => (document.querySelectorAll("#wishes button")[i].click(), flat.tick(0.01)), i);
        await see(`${id}, wish ${i}`);
      }
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      await page.evaluate(() => (goBack(), solve()));
      await see(`${id}, one is left`);
      await page.evaluate(() => finish());
      await see(`${id}, it fits`);
      await page.evaluate(() => card());
      await see(`${id}, welcome home`);
    }
    await page.evaluate(() => {
      flat.save.done = {};
      flat.start("a1", true);
      solve();
      finish();
      card();
    });
    await see("the first home, and no other");
    for (let day = 0; day < 7; day++) {
      await page.evaluate((day) => {
        later = day;
        Object.assign(flat.save.today, day % 2 ? { day: today() - 1, row: 4 } : { day: 0, row: 0 });
        flat.menu();
        flat.start("today", true);
        flat.tick(0.01);
      }, day);
      await see(`the day, ${day}`);
      await page.evaluate(() => goBack());
      await see(`the day, ${day}, pause`);
      await page.evaluate(() => (goBack(), solve(), finish(), card()));
      await see(`the day, ${day}, welcome home`);
    }
    await page.evaluate(() => ((later = 0), flat.menu()));
    /* every room and every thing, as the one that doesn't touch the way, and with a wish */
    const ROOMS = ["hall", "living", "kitchen", "bath", "bed", "kid", "work", "store", "music"],
      THINGS = ["rug", "cot", "sofa", "telly", "desk", "wardrobe", "piano", "plant", "table", "basket"],
      PEOPLE = { Rosa: "bed", Iris: "bed", Milo: "kid", Emil: "work", Bo: "music" };
    for (const kind of [...ROOMS, ...THINGS]) {
      await page.evaluate((kind) => (change("a1", [0, { kind }], { wishes: [] }), click("hint")), kind);
      await see(`the hint: ${kind}`);
      await page.evaluate((kind) => {
        change("a1", [{ kind }], { wishes: [] });
        solve();
        finish();
      }, kind);
      await see(`behind the front door: ${kind}`);
    }
    await page.evaluate(() => {
      normal("a1");
      const cv = document.getElementById("cv");
      cv.setPointerCapture = () => {};
      /* all but the last piece lie there. A tap turns one, and sooner or later there is no space for it */
      for (const { id, keys, w, h } of flat.homes)
        for (let c = 0; c < w * h; c++) {
          flat.start(id, true);
          const laid = keys[0].slice(0, -1),
            { shape } = flat.f.pieces[0],
            [x, y, k] = flat.at(0, { turn: 0, x: 0, y: 0 }),
            [wide, high] = [0, 1].map((n) => Math.max(...shape.map((q) => q[n])) + 1);
          laid.forEach((s, i) => flat.put(i, s));
          const at = {
            bubbles: true,
            pointerId: 5,
            clientX: x + ((c % w) + 0.5 - wide / 2) * k,
            clientY: y + (Math.floor(c / w) + 0.5 - high / 2) * k,
          };
          cv.dispatchEvent(new PointerEvent("pointerdown", at));
          cv.dispatchEvent(new PointerEvent("pointerup", at));
          if (laid.some((_, i) => !flat.spots[i])) return flat.tick(0.01);
        }
    });
    await see("no space to turn");
    for (const [who, kind] of Object.entries(PEOPLE)) {
      await page.evaluate(
        ([who, kind]) => {
          change("a1", [{ kind: "hall" }, { kind, who }, { kind, who }], { wishes: [] });
          click("hint");
        },
        [who, kind],
      );
      await see(`the hint: ${who}`);
      /* laid where it can't stay */
      await page.evaluate(() => {
        flat.start("a1", true);
        flat.trial(1, { turn: 0, x: 0, y: 1 });
        flat.trial(2, { turn: 1, x: 1, y: 0 });
        click("hint");
      });
      await see(`it can't stay: ${who}`);
    }
    for (const [is, a, b] of [
      ...["up", "down", "over", "clear", "window", "sun", "near", "far", "pipe"].map((is) => [
        is,
        { kind: "sofa" },
        { kind: "desk" },
      ]),
      ...["up", "down", "over", "clear", "window", "sun", "near", "far", "quiet", "street"].map((is) => [
        is,
        { kind: "bed", who: "Iris" },
        { kind: "music", who: "Bo" },
      ]),
      ["down", { kind: "bed", who: "Rosa" }, { kind: "kid", who: "Milo" }],
      ["near", { kind: "bed", who: "Rosa" }, { kind: "kid", who: "Milo" }],
    ]) {
      await page.evaluate(
        ([is, a, b]) => {
          change("a1", [0, a, b], { wishes: [{ is, a: 1, b: 2 }] });
          document.querySelector("#wishes button").click();
          flat.tick(0.01);
        },
        [is, a, b],
      );
      await see(`a wish: ${is}, ${a.who ?? a.kind}`);
    }
    await page.evaluate(() => {
      change("a1", [0, { kind: "bath" }, { kind: "kitchen" }], {
        wishes: [
          { is: "pipe", a: 1 },
          { is: "pipe", a: 2 },
        ],
      });
      goBack();
    });
    await see("two that need a tap");
    await page.evaluate(() => normal("a1"));
    /* everything is in, and nobody gets there */
    for (const [id, ...way] of [
      ["e1", [0, 0, 0], [0, 0, 1], [0, 1, 3], [0, 3, 2]],
      ["e1", [2, 0, 0], [0, 1, 2], [0, 1, 0], [0, 0, 2]],
      ["g1", [0, 0, 0], [2, 1, 3], [0, 1, 0], [0, 2, 3], [0, 0, 3]],
      ["g2", [0, 2, 0], [1, 1, 4], [0, 0, 0], [1, 3, 0], [2, 1, 5]],
      ["g2", [2, 2, 0], [2, 2, 4], [2, 1, 0], [1, 0, 0], [3, 1, 4]],
      ["g5", [0, 0, 0], [1, 1, 4], [1, 4, 0], [1, 2, 0], [3, 2, 5], [3, 0, 4], [0, 5, 5], [0, 0, 1]],
      ["i1", [0, 0, 0], [3, 1, 4], [1, 0, 4], [3, 2, 0], [0, 0, 2], [0, 1, 0], [0, 0, 6]],
      ["i1", [0, 1, 5], [3, 1, 0], [1, 0, 0], [1, 0, 4], [0, 2, 4], [0, 0, 2], [0, 2, 5]],
    ]) {
      await page.evaluate(
        ([id, way]) => {
          flat.start(id, true);
          way.forEach(([turn, x, y], i) => flat.put(i, { turn, x, y }));
          flat.tick(0.01);
        },
        [id, way],
      );
      await see(`nobody gets there: ${id}, ${way[0]}`);
    }
    await page.evaluate(() => {
      change("a4", [0, { kind: "bed" }, { kind: "hall" }], { wishes: [] });
      solve();
      finish();
    });
    await see("nobody gets there: a hall alone");
    await page.evaluate(() => normal("a4"));
    /* the menu */
    for (const [name, n, ago, row] of [
      ["nothing yet", 0, 9, 0],
      ["some, yesterday", 7, 1, 1],
      ["some, a row", 7, 1, 12],
      ["today is done", 30, 0, 1],
      ["today is done, a row", 30, 0, 12],
      ["all", 45, 9, 0],
    ]) {
      await page.evaluate(
        ([n, ago, row]) => {
          flat.save.done = Object.fromEntries(flat.homes.slice(0, n).map((h) => [h.id, 1]));
          flat.save.today = { day: today() - ago, row };
          flat.menu();
        },
        [n, ago, row],
      );
      await see(`the menu, ${name}`);
    }
    /* an empty home first: the ad still draws the doors of the last one */
    await page.evaluate(() => (flat.start("a1", true), flat.menu(), click("watch")));
    await see("the ad, 0");
    for (const [i, sec] of [3.2, 2.7, 2.7, 1.5].entries()) {
      await page.evaluate((sec) => {
        for (let t = 0; t < sec; t += 0.05) flat.tick(0.05);
      }, sec);
      await see(`the ad, ${i + 1}`);
    }
  },
  "mind-the-gap": async (page, see) => {
    await page.waitForFunction(() => gap.loaded);
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 1;
      gap.clock.own = true;
      window.tick = (sec) => {
        for (let t = 0; t < sec; t += 0.1) gap.tick(0.1);
      };
      window.fight = (id) => {
        gap.start(id);
        gap.lines.push([
          [-3, -4],
          [-1, -4],
        ]);
        gap.fight();
        gap.tick(0.01);
      };
      window.end = (state) => {
        Object.assign(gap.g, state);
        gap.tick(0.01);
        gap.tick(2);
      };
      window.card = (k) => document.querySelector(`.c[data-k=${k}]`);
      window.finger = (type, el, x, y) =>
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 4, clientX: x, clientY: y }));
      window.soldier = (kind, q, rank = 1) => ({ kind, q, rank, wait: 0, at: 0 });
      /* a card that is pulled onto a square */
      window.pull = (k, q) => {
        const { x, z } = gap.SQUARES[q],
          to = gap.seen(x, 0, z),
          r = card(k).getBoundingClientRect();
        finger("pointerdown", card(k), r.x + 9, r.y + 9);
        finger("pointermove", window, to.x, to.y + 26);
        finger("pointerup", window, to.x, to.y + 26);
      };
    });
    for (const id of await page.evaluate(() => gap.levels.map((l) => l.id))) {
      await page.evaluate((id) => gap.start(id), id);
      await see(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      await page.evaluate((id) => (goBack(), fight(id)), id);
      await see(`${id}, the fight`);
    }
    for (const gate of [0, 1, 4]) {
      await page.evaluate((gate) => (fight(gap.levels[1].id), end({ over: "won", gate: gap.g.gate - gate })), gate);
      await see(`won, ${gate} at the gate`);
    }
    await page.evaluate(() => (fight(gap.levels.at(-1).id), end({ over: "won" })));
    await see("the last one");
    for (const why of "shut broken purse shields hammer few wet cold out wide".split(" ")) {
      await page.evaluate((why) => (fight(gap.levels[2].id), end({ over: "lost", why })), why);
      await see(`lost: ${why}`);
    }
    /* what is said while the walls are drawn, and in the fight */
    await page.evaluate(() => {
      gap.start(gap.levels[0].id);
      const cv = document.getElementById("cv");
      cv.setPointerCapture = () => {};
      finger("pointerdown", cv, innerWidth * 0.3, innerHeight * 0.45);
      for (let n = 0; n < 400; n++)
        finger("pointermove", window, innerWidth * (n % 2 ? 0.48 : 0.52), innerHeight * 0.45);
      gap.tick(0.01);
    });
    await see("no wood left");
    await page.evaluate(() => {
      finger("pointerup", window, innerWidth * 0.5, innerHeight * 0.45);
      const cv = document.getElementById("cv"),
        say = document.getElementById("say");
      /* the rest of the wood, wall by wall, until not even a short one is possible */
      for (let n = 0; n < 40; n++) {
        const y = innerHeight * (0.4 + (n % 8) / 60);
        finger("pointerdown", cv, innerWidth * 0.3, y);
        if (say.checkVisibility()) break;
        for (let x = 0.3; x < 0.7; x += 0.02) finger("pointermove", window, innerWidth * x, y);
        finger("pointerup", window, innerWidth * 0.7, y);
      }
    });
    await see("no wood left, take a wall back");
    const wooden = await page.evaluate(() => gap.levels.find((l) => l.cards.includes("wood")).id);
    await page.evaluate((id) => {
      fight(id);
      const cv = document.getElementById("cv"),
        at = gap.seen(0, 0, -6);
      gap.g.wood = 0;
      finger("pointerdown", cv, at.x, at.y);
      finger("pointerup", cv, at.x, at.y);
    }, wooden);
    await see("buy wood first");
    await page.evaluate(() => {
      gap.g.coins = 999;
      card("wood").click();
      gap.tick(0.01);
    });
    await see("now draw a wall with it");
    await page.evaluate(() => {
      fight(gap.levels[0].id);
      gap.g.coins = 70;
      gap.tick(0.01);
    });
    await see("tap a card");
    await page.evaluate(() => {
      delete gap.save.done[gap.levels[1].id];
      fight(gap.levels[1].id);
      gap.g.on.forEach((_, q) => (gap.g.on[q] = soldier("archer", q)));
      gap.tick(0.01);
      gap.tick(0.01);
    });
    await see("no room left");
    await page.evaluate(() => {
      fight(gap.levels[0].id);
      gap.g.coins = 50;
      gap.tick(0.01);
      gap.g.ev.push({ k: "merged", q: 1, from: 0, kind: "archer", rank: 2 });
      gap.g.on[1] = soldier("archer", 1, 2);
      tick(0.3);
    });
    await see("two of a kind");
    await page.evaluate(() => {
      fight(gap.levels[3].id);
      gap.g.coins = 999;
      gap.g.on.forEach((_, q) => (gap.g.on[q] = soldier("archer", q, 3)));
      for (const c of document.querySelectorAll(".c")) if (c.checkVisibility()) c.click();
    });
    await see("every square is taken");
    const all = await page.evaluate(() => gap.levels.find((l) => l.cards.length === 4).id);
    for (const k of ["archer", "drummer", "dragon"]) {
      await page.evaluate(
        ([id, k]) => {
          fight(id);
          gap.g.coins = 9999;
          gap.g.on.forEach((_, q) => (gap.g.on[q] = soldier(k === "archer" ? "drummer" : "archer", q)));
          pull(k, 1);
        },
        [all, k],
      );
      await see(`nobody takes the ${k} in`);
    }
    for (const n of [0, 5, 14, 99]) {
      await page.evaluate((n) => {
        gap.save.done = Object.fromEntries(gap.levels.slice(0, n).map((l, i) => [l.id, 1 + (i % 3)]));
        fight(gap.levels[0].id);
        end({ over: "lost", why: "few" });
        goBack();
      }, n);
      await see(`the menu, ${n} done`);
    }
    await page.evaluate(() => (gap.startAd(), gap.tick(0.05)));
    await see("the ad, 0");
    for (const [i, sec] of [1.5, 2.2].entries()) {
      await page.evaluate((sec) => tick(sec), sec);
      await see(`the ad, ${i + 1}`);
    }
    await page.evaluate(() => {
      for (let n = 0; n < 600 && !gap.g.s.broken && !gap.g.over; n++) gap.tick(0.05);
      gap.tick(0.01);
    });
    await see("the ad, axes");
    await page.evaluate(() => {
      for (let n = 0; n < 900 && !gap.g.over; n++) gap.tick(0.05);
      gap.tick(0.01);
    });
    await see("the ad, the end");
  },
  "army-and-gates": async (page, see) => {
    const over = (how, n) =>
      page.evaluate(
        ([how, n]) => {
          army.play();
          Object.assign(army.G, { over: how, n });
          army[how === "win" ? "winModal" : "loseModal"]();
        },
        [how, n],
      );
    await page.evaluate(() => {
      localStorage.bridges = JSON.stringify({
        done: Object.fromEntries("behind order asmany crate feed minus".split(" ").map((id) => [id, 2])),
      });
      localStorage.army = JSON.stringify({ lv: 3, perks: {}, best: 3, tries: 0 });
    });
    await page.reload();
    /* only this card has it. Without progress the whole ad would come first */
    await page.waitForSelector("#zero");
    await see("welcome back");
    for (let i = 0; i < 3; i++) {
      /* three other things to choose each time */
      await page.evaluate(
        (i) =>
          (army.save.perks = Object.fromEntries(
            army.PERKS.filter((_, k) => (k / 3) | (0 !== i)).map((p) => [p.id, p.max]),
          )),
        i,
      );
      await over("win", 40);
      await see(`won ${i}`);
    }
    await page.evaluate(() => (army.save.lv = 10));
    await over("win", 40);
    await see("the ad is beaten");
    await over("lose", 0);
    await see("lost");
    await page.click("#zero");
    await see("start over, really?");
    await page.evaluate(() => {
      army.play();
      army.pause();
    });
    await see("a pause");
    await page.click("#bridges");
    await see("the bridges");
    for (let i = 0; i < 12; i++) {
      await page.evaluate((i) => {
        /* all of them are open for this look */
        document.querySelectorAll("[data-b]")[i].onclick();
      }, i);
      await see(`bridge ${i + 1}`);
      await page.click("#more");
    }
    await page.click('[data-b="0"]');
    await page.click("#walk");
    await page.evaluate(() => {
      for (let i = 0; i < 60 * 90 && !army.G.over; i++) army.step(1 / 60);
    });
    await page.waitForSelector("#again:visible");
    await see("after a bridge");
  },
  "hold-the-path": async (page, see) => {
    await page.evaluate(() => hold.menu());
    const maps = await page.locator("[data-m]").count();
    /* what every pad says, for all its levels */
    for (let m = 0; m < maps; m++) {
      const pads = await page.evaluate((m) => {
        hold.play(m);
        hold.skipIntro();
        return hold.g.sites.length;
      }, m);
      await see(`map ${m + 1}`);
      const seen = new Set();
      for (let i = 0; i < pads; i++)
        for (let level = 0; level < 3; level++) {
          const what = await page.evaluate(
            ([i, level]) => {
              const s = hold.g.sites[i];
              if (hold.INFO[s.type].cost[level] === undefined) return "";
              Object.assign(s, { open: true, level, left: 300 });
              /* only this one is near */
              hold.g.sites.forEach((q, k) => k !== i && (q.open = false));
              Object.assign(hold.g.hero, { x: s.x, y: s.y });
              hold.g.purse = 0;
              hold.hud(0);
              return `${s.type} ${level + 1}`;
            },
            [i, level],
          );
          if (!what || seen.has(what)) continue;
          seen.add(what);
          await see(what);
        }
    }
    /* everything that is called out, and why one lost */
    for (const [k, ...rest] of [
      ["baseHit"],
      ["wallDown"],
      ["fortDown"],
      ["boss"],
      ["raid", 0, 0, 1],
      ["raid", 0, 0, -1],
      ["bigWave"],
      ["heroDown", 0, 0],
      ["gotAway", 0, 0, 12],
      ["iron", 0, 0],
      ["cartBang", 0, 0, false],
      ["broke"],
      ["seen"],
    ]) {
      await page.evaluate(
        ([k, rest]) => {
          hold.play(0);
          hold.skipIntro();
          const f = hold.g.forts[0];
          const wall = hold.g.sites.find((s) => s.type === "wall") ?? hold.g.sites[0];
          hold.g.events.push([k, ...(k === "wallDown" ? [wall] : k === "fortDown" || k === "bigWave" ? [f] : rest)]);
          hold.events();
          if (k === "seen") hold.g.dry = 999;
          hold.hud(0);
        },
        [k, rest],
      );
      await see(k);
    }
    for (const [m, over, why] of [
      [0, "win"],
      [maps - 1, "win"],
      [0, "lose"],
      [1, "lose", "fort"],
      [5, "lose"],
      [6, "lose"],
    ]) {
      await page.evaluate(
        ([m, over, why]) => {
          hold.play(m);
          hold.g.over = over;
          if (why) hold.g.why = why;
          hold.finish();
        },
        [m, over, why],
      );
      await see(`${over} ${m + 1} ${why ?? ""}`);
    }
  },
  "number-tower": async (page, see) => {
    for (const id of await page.evaluate(() => tower.ORDER)) {
      await page.evaluate((id) => tower.go(id), id);
      await see(id);
    }
    /* every way to lose, and all three stars */
    const ends = [1, 2, 3].map((stars) => ({ won: true, stars, reason: "" }));
    for (const reason of await page.evaluate(() => tower.reasons)) ends.push({ won: false, stars: 0, reason });
    for (const outcome of ends) {
      await page.evaluate((outcome) => {
        tower.save.known = Object.keys(tower.NEW);
        tower.go(tower.ORDER[8]);
        tower.tap(tower.level.entries[0]);
        for (let i = 0; i < 200 && tower.sim.busy; i++) tower.tick(0.05);
        tower.sim.outcome = outcome;
        for (let i = 0; i < 40 && tower.mode === "play"; i++) tower.tick(0.05);
      }, outcome);
      await page.waitForSelector("#card #ag:visible");
      await see(outcome.reason || `${outcome.stars} stars`);
    }
    await page.evaluate(() => {
      tower.go(tower.ORDER[1]);
      tower.hint();
    });
    await see("a hint");
    /* what lay under a tower, and a room with no way in yet */
    for (const [id, rooms] of [
      ["under-the-rubble", [0, 2, 3, 5, 8]],
      ["not-yet", [0, 1, 3, 7, 11]],
      ["timber", [0, 3]],
    ]) {
      await page.evaluate(
        ([id, rooms]) => {
          tower.go(id);
          for (const i of rooms) {
            tower.tap(i);
            for (let n = 0; n < 300 && tower.sim.busy; n++) tower.tick(0.05);
          }
          for (let n = 0; n < 40 && tower.mode === "play" && tower.sim.outcome; n++) tower.tick(0.05);
        },
        [id, rooms],
      );
      await see(`${id} after ${rooms.join()}`);
    }
    await page.evaluate(() => tower.goDay());
    await see("the tower of the day");
  },
  "pull-the-pin": async (page, see) => {
    for (const id of await page.evaluate(() => pin.ORDER)) {
      await page.evaluate((id) => pin.go(id), id);
      await see(id);
    }
    /* every way to lose, and all three stars */
    const ends = [1, 2, 3].map((stars) => ({ won: true, stars, reason: "" }));
    for (const reason of await page.evaluate(() => pin.reasons)) ends.push({ won: false, stars: 0, reason });
    for (const outcome of ends) {
      await page.evaluate((outcome) => {
        pin.go(pin.ORDER[1]);
        pin.sim.outcome = outcome;
        for (let i = 0; i < 40 && pin.mode === "play"; i++) pin.tick(0.05);
      }, outcome);
      await page.waitForSelector("#card #ag:visible");
      await see(outcome.reason || `${outcome.stars} stars`);
    }
    await page.click("#hn");
    await see("a hint");
    /* a wrong pull, and then a hint */
    await page.evaluate(() => {
      pin.go(pin.ORDER[1]);
      pin.sim.pull(pin.sim.pins.find((p) => p.id !== pin.sim.level.solution[0]).id);
      pin.hint();
    });
    await see("a wrong turn");
  },
  "one-more-soldier": async (page, see) => {
    await page.waitForFunction(() => squad.loaded);
    for (const id of await page.evaluate(() => squad.levels.map((l) => l.id))) {
      await page.evaluate((id) => {
        squad.start(id);
        squad.tick(0.02);
      }, id);
      await see(id);
    }
    /* every reason to lose; from the second loss on the tip stands there too */
    for (const [id, more] of [
      ["red", { why: "red" }],
      ["red", { why: "red" }],
      ["ring", { why: "pitch" }],
      ["wood", { why: "barrel" }],
      ["quick", { why: "horde", most: 9, t: 20 }],
      ["road", { why: "big" }],
      ["road", { why: "boss", most: 1 }],
      ["road", { why: "horde", most: 5, t: 60 }],
      ["road", { why: "horde", most: 50, t: 60 }],
      ["last", { over: "won", n: 1, t: 88 }],
      ["road", { over: "won", n: 20, t: 88 }],
    ]) {
      await page.evaluate(
        ([id, more]) => {
          squad.start(id);
          Object.assign(squad.run, { over: "lost", ...more });
          squad.over();
          for (let i = 0; i < 40; i++) squad.tick(0.1);
        },
        [id, more],
      );
      await page.waitForSelector("#card #ag:visible");
      await see(`${id}, ${more.why ?? `${more.n} soldiers`}`);
    }
  },
  "king-on-the-wall": async (page, see) => {
    const levels = await page.evaluate(() => wall.levels.length);
    for (let i = 0; i < levels; i++) {
      await page.evaluate((i) => {
        wall.play(i);
        wall.tick(0.02);
      }, i);
      await see(`level ${i + 1}`);
    }
    /* what is called out, and what flies up from the field */
    for (const e of [
      { e: "crash", x: 0, y: 1 },
      { e: "pushed", x: 0, y: 3, pay: 20 },
      { e: "smash", x: 0, y: 3, pay: 30 },
      { e: "stone" },
      { e: "gone" },
      ...[0, 1].map((n) => ({ e: "wave", n })),
      ...["a0", "f1", "bow", "spoon", "mend"].map((pad) => ({ e: "buy", pad })),
    ]) {
      await page.evaluate((e) => {
        wall.play(9);
        wall.g.events.push(e);
        for (let i = 0; i < 3; i++) wall.tick(0.017);
      }, e);
      await see([e.e, e.n, e.pad].join(" "));
    }
    /* won, and lost in all the ways it knows some advice for */
    const end = async (what, i, more) => {
      await page.evaluate(
        ([i, more]) => {
          wall.play(i);
          Object.assign(wall.g, { outcome: { won: false, stars: 0 }, wave: 1, purse: 10, ...more });
          wall.finish();
        },
        [i, more],
      );
      await page.waitForSelector("#card #re:visible");
      await see(what);
    };
    for (const stars of [1, 2, 3]) await end(`${stars} stars`, 3, { outcome: { won: true, stars }, wall: 50 });
    await end("the last level", levels - 1, { outcome: { won: true, stars: 3 }, wall: 90 });
    await end("coins left", 3, { purse: 120 });
    await end("an empty lane", 3, { archers: [1, 1, 0] });
    await end("no forks", 3, { archers: [1, 1, 1] });
    await end("no bow", 5, { archers: [1, 1, 1], guards: [1, 0, 0] });
    await end("no spoon", 8, { archers: [1, 1, 1], guards: [1, 0, 0], bow: 1 });
    await end("everything bought", 8, { archers: [1, 1, 1], guards: [1, 0, 0], bow: 1, spoon: 1 });
    await end("the signpost", levels - 1, { turns: 0 });
    for (const by of ["bean", "stone", "cabbage", "potato"])
      await end(by, levels - 1, { turns: 1, harm: [{ lane: 1, by, dmg: 50 }] });
  },
  "escape-the-zombies": async (page, see) => {
    const ids = await page.evaluate(() => {
      zombies.save.known = [];
      return zombies.levels.map((l) => l.id);
    });
    for (const id of ids) {
      await page.evaluate((id) => zombies.go(id), id);
      if (await page.locator("#ok:visible").count()) {
        await see(`${id}, new`);
        await page.click("#ok");
      }
      await see(id);
      /* the first steps of the way out: what lies there is picked up, and what the hand says to it. And why a step can't be done */
      await page.evaluate((id) => {
        zombies.hint();
        for (let i = 0; i < 900 && !zombies.way.length; i++) zombies.tick(0.001);
        for (const m of [...zombies.way]) {
          for (let d = 0; d < 4; d++) if (zombies.blocked(d)) zombies.no(d);
          document.querySelector("#hand").disabled ||
            zombies.state.hand.includes("clock") ||
            document.querySelector("#hand").click();
          zombies.act(m);
          for (let i = 0; i < 3; i++) zombies.tick(0.3);
        }
        for (let i = 0; i < 6; i++) zombies.tick(0.3);
      }, id);
      await see(`${id}, the way out`);
    }
    /* what may be in the hands, and what the hint writes on the floor */
    for (const hand of [["a"], ["b"], ["c"], ["mop"], ["clock"], ["a", "clock"], ["b", "mop"], []])
      for (const joined of [false, true]) {
        await page.evaluate(
          ([hand, joined]) => {
            zombies.go("first");
            Object.assign(zombies.state, { hand, joined });
            zombies.act(4);
          },
          [hand, joined],
        );
        await see(`in the hand: ${hand}`);
      }
    /* the cards */
    for (const [id, over, steps] of [
      [ids[0], "out", 1],
      [ids[0], "out", 99],
      [ids[ids.length - 1], "out", 1],
      [ids[0], "bitten", 5],
      [ids[ids.length - 1], "friend", 5],
    ]) {
      await page.evaluate(
        ([id, over, steps]) => {
          zombies.go(id);
          document.getElementById("ok")?.click();
          Object.assign(zombies.state, { over, steps });
          zombies.over();
        },
        [id, over, steps],
      );
      await see(`${id}, ${over} after ${steps} steps`);
    }
    await page.evaluate(() => {
      zombies.save.done = Object.fromEntries(zombies.levels.slice(0, 30).map((l) => [l.id, 3]));
      zombies.menu();
    });
    await see("the menu, the old floors done");
  },
  "bring-the-sheep-home": async (page, see) => {
    /* what is said has a box of its own height */
    const looks = async (step) => {
      await see(step);
      const over = await page.evaluate(() => {
        const e = document.querySelector("#say");
        return e.checkVisibility() && e.scrollHeight > e.clientHeight + 1 ? e.textContent : "";
      });
      if (over) throw new Error(`${step}: "${over}" is too high for its box`);
    };
    for (const id of ["today", ...(await page.evaluate(() => herd.ids))]) {
      await page.evaluate((id) => herd.start(id), id);
      await looks(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
    }
    for (const about of await page.evaluate(() => Object.keys(herd.TOLD))) {
      await page.evaluate((k) => {
        herd.start("a1");
        const old = herd.TOLD[k];
        herd.say(between.text(old));
      }, about);
      await looks(`tapped: ${about}`);
    }
    /* a hint, the fox with a sheep, a gate too many, and nothing left to open */
    await page.evaluate(() => {
      window.catchOne = () => (herd.s.caught = { fox: herd.s.beasts.findIndex((b) => b.who === "fox"), sheep: 0 });
    });
    for (const [name, what] of Object.entries({
      "a hint": () => herd.help(),
      "the last hint": () => {
        while (herd.best().length > 1) {
          herd.open(herd.best()[0]);
          for (let i = 0; i < 900 && herd.running; i++) herd.tick(0.1);
        }
        herd.help();
      },
      caught: () => (catchOne(), herd.rested()),
      "caught, no hint": () => (catchOne(), herd.help()),
      "caught again": () => (herd.open(herd.best()[0]), catchOne(), herd.rested()),
      "all open": () => (herd.s.open.fill(1), herd.rested()),
      "no way home": () => (herd.s.open.fill(1), herd.help()),
      "a gate back": () => (herd.open(herd.best()[0]), document.querySelector("#back").click()),
      "two gates back": () => {
        for (let k = 0; k < 2; k++) {
          herd.open(herd.best()[0]);
          for (let i = 0; i < 900 && herd.running; i++) herd.tick(0.1);
        }
        document.querySelector("#back").click();
      },
    })) {
      await page.evaluate((id) => herd.start(id), "a3");
      await page.evaluate(what);
      await looks(name);
    }
    await page.evaluate(() => {
      const f = herd.ids.find((id) => (herd.start(id), herd.f.gates.some((g) => g.kind === "p")));
      herd.start(f);
      herd.s.open.fill(1);
      herd.rested();
    });
    await looks("only the rope is left");
    /* everybody home: every card there is */
    const won = (id, back, row) =>
      page.evaluate(
        ([id, back, row]) => {
          herd.start(id);
          if (back) {
            herd.open(herd.best()[0]);
            document.querySelector("#back").click();
          }
          if (row) Object.assign(herd.save.today, { day: Math.floor(Date.now() / 864e5) - 1, row });
          herd.s.home = true;
          herd.rested();
          for (let i = 0; i < 40; i++) herd.tick(0.1);
        },
        [id, back, row],
      );
    const ids = await page.evaluate(() => herd.ids);
    for (const [id, back, row] of [
      [ids[0], false],
      [ids[1], true],
      [ids[2], false],
      [ids[3], false],
      ["today", false, 0],
      ["today", true, 4],
      [ids[ids.length - 1], false],
    ]) {
      if (id === ids[ids.length - 1])
        await page.evaluate(() => (herd.save.done = Object.fromEntries(herd.ids.map((id) => [id, 2]))));
      await won(id, back, row);
      await page.waitForSelector("#card #ag:visible");
      await see(`${id}, everybody home`);
    }
    /* the menu, by how much is done and how the days went */
    for (const [n, days] of [
      [3, [0, 1]],
      [30, [0, 5]],
      [45, [1, 1]],
      [3, [1, 5]],
    ]) {
      await page.evaluate(
        ([n, [ago, row]]) => {
          herd.save.done = Object.fromEntries(herd.ids.slice(0, n).map((id) => [id, 2]));
          herd.start("today");
          herd.s.home = true;
          herd.rested();
          herd.save.today.day -= ago;
          herd.save.today.row = row;
          herd.menu();
        },
        [n, days],
      );
      await see(`the menu, ${n} done, ${days}`);
    }
  },
  "freezing-town": async (page, see) => {
    const ids = await page.evaluate(() => {
      town.save.known = [];
      return town.levels.map((l) => l.id);
    });
    for (const id of ids) {
      await page.evaluate((id) => town.go(town.levels.find((l) => l.id === id)), id);
      if (await page.locator("#ok:visible").count()) {
        await see(`${id}, new`);
        await page.click("#ok");
      }
      await see(id);
    }
    /* what is told when something happens, and what people call out: one thing after another */
    const at = { x: 200, y: 200 },
      east = { x: 390, y: 200 };
    for (const [id, happened] of [
      [ids[0], { e: "full" }],
      [ids[0], { e: "empty" }],
      ["coal", { e: "empty" }],
      [ids[0], { e: "firedead" }],
      [ids[0], { e: "got", what: "wood", n: 2 }],
      [ids[0], { e: "cold", id: 0 }],
      [ids[0], { e: "froze", id: 0 }],
      [ids[0], { e: "thawed", id: 0 }],
      [ids[0], { e: "help", id: 0 }],
      [ids[0], { e: "lost", id: 0 }],
      [ids[0], { e: "built", kind: "house", at }],
      [ids[0], { e: "built", kind: "furnace", at }],
      [ids[0], { e: "knock", n: 1 }],
      [ids[0], { e: "knock", n: 3 }],
      [ids[0], { e: "came", n: 1 }],
      [ids[0], { e: "came", n: 3 }],
      [ids[0], { e: "went", asked: true }],
      [ids[0], { e: "went", asked: false }],
      [ids[0], { e: "storm", on: false }],
      [ids[0], { e: "lit", at }],
      [ids[0], { e: "stray", at }],
      [ids[0], { e: "walk", n: 1, at }],
      [ids[0], { e: "walk", n: 3, at }],
      [ids[0], { e: "walk", n: 1, at: east }],
      [ids[0], { e: "walk", n: 3, at: east }],
      [ids[0], { e: "bare" }],
    ]) {
      await page.evaluate(
        ([id, happened]) => {
          town.save.known = [...town.NEW];
          town.go(town.levels.find((l) => l.id === id) ?? town.levels.find((l) => l.mine));
          const g = town.game;
          if (happened.e === "cold") g.people[0].state = "back";
          if (happened.e === "storm") g.home = true;
          g.events.push(happened);
          town.tick(0.001);
        },
        [id, happened],
      );
      await see(JSON.stringify(happened));
    }
    /* what a finger is told on a small fire and on a sign */
    await page.evaluate(() => {
      const say = (l, p, wood, left) => {
        town.go(l);
        const g = town.game;
        g.stock.wood = wood;
        if (left) g.fires[0].left = left;
        const { x, y } = town.onScreen(p(g));
        document
          .querySelector("#cv")
          .dispatchEvent(new PointerEvent("pointerdown", { clientX: x, clientY: y - 12, bubbles: true }));
        return document.querySelector("#tip").textContent;
      };
      const small = town.levels.find((l) => l.fires),
        sign = town.levels.find((l) => l.houses && !l.fires);
      window.fingers = [
        () => say(small, (g) => g.fires[0], 0, 0),
        () => say(small, (g) => g.fires[0], 9, 20),
        () => say(sign, (g) => g.pads[0], 0, 0),
      ];
    });
    for (const i of [0, 1, 2]) {
      if (!(await page.evaluate((i) => fingers[i](), i))) throw new Error(`finger ${i} is told nothing`);
      await see(`a finger, ${i}`);
    }
    /* the bell's button in every state, and the line above it */
    const bells = new Set(),
      far = { in: 40, left: 60 },
      soon = { in: 6, left: 26 },
      here = { in: -5, left: 15 },
      none = { out: 0, close: 0, lost: 0 },
      fine = { out: 11, close: 0, lost: 0 },
      close = { out: 11, close: 10, lost: 0 },
      lost = { out: 11, close: 2, lost: 10 };
    for (const nobell of [false, true])
      for (const home of [false, true])
        for (const next of [far, soon, here, null])
          for (const odds of [none, fine, close, lost])
            for (const ice of home ? [0, 1, 3] : [0]) {
              const says = await page.evaluate(
                ({ nobell, home, next, odds, ice }) => {
                  town.save.known = [...town.NEW];
                  town.go(town.levels.find((l) => !!l.nobell === nobell && l.people > 3));
                  const g = town.game;
                  g.home = home;
                  for (const p of g.people.slice(0, ice)) Object.assign(p, { state: "frozen", x: -500, y: 900 });
                  const is = (k, value) => Object.defineProperty(g, k, { value });
                  is("next", next);
                  is("odds", odds);
                  is("away", Array(odds.out).fill(0));
                  /* the line above is written once a second */
                  is("time", 3);
                  town.panel();
                  return document.querySelector("#bell").textContent + document.querySelector("#warn").textContent;
                },
                { nobell, home, next, odds, ice },
              );
              if (bells.has(says)) continue;
              bells.add(says);
              await see(`the bell: ${JSON.stringify({ nobell, home, next, odds, ice })}`);
            }
    if (bells.size < 20) throw new Error(`the bell has only said ${bells.size} different things`);
    await page.evaluate(() => {
      town.go(town.levels[0]);
      Object.defineProperty(town.game, "time", { value: town.levels[0].dawn - 5 });
      Object.defineProperty(town.game, "alive", { value: 1 });
      town.panel();
    });
    await see("nearly dawn, one left");
    await page.evaluate(() => {
      const l = town.levels[0],
        [storm] = l.storms;
      town.go(l);
      const g = town.game;
      Object.defineProperty(g, "time", { value: storm.at + storm.len / 2 });
      g.home = true;
      Object.assign(g.people[0], { state: "frozen", x: -500, y: 900 });
      for (let i = 0; i < 40; i++) town.tick(0.05);
    });
    await see("somebody frozen, in the storm");
    /* the cards: nights that were won, and every reason why one was lost */
    for (const [id, saved, ice, sent] of [
      [ids[0], 4, 0, 0],
      [ids[0], 3, 3, 1],
      [ids[0], 1, 0, 0],
      [ids[11], 9, 1, 3],
      [ids[ids.length - 1], 9, 4, 3],
    ]) {
      await page.evaluate(
        ([id, saved, ice, sent]) => {
          town.go(town.levels.find((l) => l.id === id));
          Object.defineProperty(town.game, "stars", { value: saved === 4 ? 3 : 1 });
          Object.assign(town.game, { sent, outcome: { won: true, saved, ice } });
          town.over();
        },
        [id, saved, ice, sent],
      );
      await see(`${id}, ${saved} saved, ${ice} of them ice`);
    }
    const plain = { heat: 9, level: { houses: 0, storms: [1] }, pads: [], stock: { wood: 0, coal: 0 } },
      reasons = [
        { heat: 0, stock: { wood: 12, coal: 0 } },
        { heat: 0, stock: { wood: 9, coal: 3 } },
        { heat: 0 },
        { lostFar: 2, level: { walkers: [1], storms: [1] } },
        { lostFar: 2, level: { fires: [1], guests: [1], storms: [1] } },
        { lostFar: 2, level: { fires: [1], strays: [1], storms: [1] } },
        { lostFar: 2 },
        { lostOut: 2, level: { fires: [1], storms: [] } },
        { lostOut: 2, level: { colder: -1, storms: [1] } },
        { lostOut: 2, level: { nobell: true, storms: [1] } },
        { lostOut: 2 },
        { dry: 20, level: { nobell: true, storms: [1] } },
        { dry: 20, pads: [{ kind: "house", level: 1 }] },
        { dry: 20 },
        { pads: [{ kind: "house", level: 0 }] },
        { level: { houses: 2, storms: [1] } },
        {},
      ];
    for (const reason of reasons) {
      await page.evaluate(
        (g) => {
          town.go(town.levels[0]);
          Object.assign(town.game, { outcome: { won: false, saved: 0, ice: 0 } });
          town.over();
          const p = document.querySelector("#card p"),
            was = town.why(town.game);
          if (!p.textContent.startsWith(was)) throw new Error("the card doesn't give the reason");
          p.textContent = p.textContent.replace(was, town.why(g));
        },
        { lostFar: 0, lostOut: 0, lostHome: 0, dry: 0, ...plain, ...reason },
      );
      await see(`lost: ${JSON.stringify(reason)}`);
    }
    /* the endless nights: the names of twelve in a row are all of them */
    for (let n = 1; n <= 12; n++) {
      await page.evaluate((n) => town.goNight(n), n);
      await see(`endless night ${n}`);
    }
    for (const [solved, nights] of [
      [12, 1],
      [ids.length, 2],
      [ids.length, 14],
    ]) {
      await page.evaluate(
        ([solved, nights]) => {
          town.save.done = Object.fromEntries(town.levels.slice(0, solved).map((l) => [l.id, 3]));
          town.save.night = nights;
          town.menu();
        },
        [solved, nights],
      );
      await see(`the menu, ${solved} nights done and ${nights} endless`);
    }
  },
  "keep-them-warm": async (page, see) => {
    const ids = await page.evaluate(() => {
      warm.save.known = [];
      return warm.levels.map((l) => l.id);
    });
    for (const id of ids) {
      await page.evaluate((id) => warm.go(id), id);
      if (await page.locator("#ok:visible").count()) {
        await see(`${id}, new`);
        await page.click("#ok");
      }
      await see(id);
      /* what every hour, every thing and every place says, and whoever knocks. Tapping can cost an hour, so the night begins anew each time */
      await page.evaluate((id) => {
        const at = (n, spot) => warm.at(n, spot);
        for (const hour of document.querySelectorAll("#hours div")) hour.click();
        for (const item in warm.state.items) warm.choose(item);
        warm.state.rooms.forEach((_, n) => {
          for (const spot of ["left", "right", "roof", "stove", "hatch", "axe", "people"]) {
            warm.go(id);
            warm.poke(...at(n, spot));
            warm.choose(null);
          }
        });
        warm.go(id);
        while (!warm.state.done) {
          warm.act({ do: "wait" });
          for (let i = 0; i < 4; i++) warm.tick(0.4);
        }
      }, id);
      await see(`${id}, everything tapped`);
    }
    /* the wind turns, and the game shows what to do */
    await page.evaluate(() => {
      warm.go("it-turns");
      warm.act({ do: "put", item: "plank", room: 0, at: "right" });
      for (let i = 0; i < 3; i++) warm.act({ do: "wait" });
    });
    await see("the wind has turned");
    await page.evaluate(() => warm.act({ do: "take", room: 0, at: "right" }));
    await see("the plank is down");
    /* the longest things that are said, each one looked at */
    for (const [id, hour] of [
      ["wind", 0],
      ["both-at-once", 0],
      ["whole-street", 1],
    ])
      if (ids.includes(id)) {
        await page.evaluate(
          ([id, hour]) => {
            warm.go(id);
            document.querySelectorAll("#hours div")[hour].click();
          },
          [id, hour],
        );
        await see(`${id}, hour ${hour}`);
      }
    /* the cards after every night, lost by waiting; each advice is looked at once */
    const seen = new Set();
    for (const id of ids) {
      const says = await page.evaluate((id) => {
        warm.go(id);
        while (!warm.state.done) warm.act({ do: "wait" });
        warm.over();
        return document.querySelector("#card").textContent.replace(/[\d۰-۹]+/g, "");
      }, id);
      if (seen.has(says)) continue;
      seen.add(says);
      await see(`${id}, after waiting`);
    }
    for (const [id, warmth] of [
      [ids[0], 1],
      [ids[0], 12],
      [ids[ids.length - 1], 1],
      [ids[ids.length - 1], 12],
    ]) {
      await page.evaluate(
        ([id, warmth]) => {
          warm.go(id);
          Object.assign(warm.state, { done: true, frozen: -1 });
          for (const r of warm.state.rooms) r.warm = warmth;
          warm.over();
        },
        [id, warmth],
      );
      await see(`${id}, won with ${warmth}`);
    }
    /* a hint, in a night that can be won and in one that can't any more */
    for (const lost of [false, true]) {
      await page.evaluate((lost) => {
        warm.go("wind");
        if (lost) for (const r of warm.state.rooms) r.warm = 1;
        warm.hint();
        for (let i = 0; i < 400 && document.querySelector("#tip").textContent.includes("…"); i++) warm.tick(0.01);
      }, lost);
      await see(lost ? "no hint any more" : "a hint");
    }
    await page.evaluate(() => {
      warm.save.done = Object.fromEntries(warm.levels.slice(0, 30).map((l) => [l.id, 3]));
      warm.menu();
    });
    await see("the menu, the old nights done");
  },
  "the-winter-clearing": async (page, see, check) => {
    const ids = await page.evaluate(() => {
      /* what is painted has to fit beside its edges, too */
      window.wide = new Set();
      const { fillText } = CanvasRenderingContext2D.prototype;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...at) {
        const m = this.getTransform(),
          w = this.measureText(text).width / 2;
        /* the flag of a sign at the edge goes out of the picture with its sign */
        if (this.canvas.id === "cv" && this.globalAlpha > 0.5 && /\p{L}/u.test(text) && text !== between.text("or"))
          if (m.transformPoint({ x: at[0] - w }).x < 0 || m.transformPoint({ x: at[0] + w }).x > this.canvas.width)
            wide.add(text);
        return fillText.call(this, text, ...at);
      };
      /* the hero stands there, and so many seconds go by */
      window.stand = (x, y, s = 0.1) => {
        Object.assign(glade.world.s.hero, { x, y, vx: 0, vy: 0 });
        for (let i = 0; i < s * 20; i++) glade.tick(0.05);
      };
      /* a new day, and he has walked already: until then nothing moves */
      window.fresh = (id, done = []) => {
        glade.start(id, true);
        document.getElementById("on")?.click();
        dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
        glade.tick(0.05);
        dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowDown" }));
        const { world: w, rules: R } = glade;
        for (const q of w.c.signs)
          if (done.includes(q.id)) {
            w.s.coins = 5000;
            w.s.hero.load = q.goods ? Array(12).fill(q.goods[0]) : [];
            stand(w.spots[q.id][0] + 0.5, w.spots[q.id][1] + 0.5, 6);
          }
        w.s.hero.load = [];
        w.s.coins = 0;
        w.s.t = 60;
        return R;
      };
      for (const m of glade.maps) glade.save.done[m.id] = 1;
      return glade.maps.map((m) => m.id);
    });
    const said = new Set(),
      says = async (step) => {
        const word = await page.textContent("#say");
        check(word, step, "nothing is said");
        said.add(word);
        await see(step);
      },
      at = (kind) =>
        page.evaluate((kind) => {
          const q = glade.world.s.houses.find((q) => q.kind === kind);
          return [q.mx, q.my];
        }, kind),
      stand = (x, y, s) => page.evaluate((a) => window.stand(...a), [x, y, s]);
    for (const id of ids) {
      await page.evaluate((id) => glade.start(id, true), id);
      if (await page.locator("#on:visible").count()) {
        await see(`${id}, before`);
        await page.click("#on");
      }
      /* every sign with its name, one after another, those of a pair one by one */
      const signs = await page.evaluate((id) => {
        fresh(id);
        return glade.world.c.signs.map((q) => q.id);
      }, id);
      for (const q of signs) {
        await page.evaluate(
          ([q, signs]) => {
            const { world: w } = glade,
              s = w.c.signs.find((s) => s.id === q);
            /* all but this one and the other one of its pair are paid */
            w.s.done = signs.filter(
              (o) => o !== q && o !== s.or && o !== "L" && w.c.signs.find((a) => a.id === o).or !== q,
            );
            w.s.coins = 0;
            stand(w.spots[q][0] + 0.5, w.spots[q][1] + 1.6, 0.1);
          },
          [q, signs],
        );
        await see(`${id}, sign ${q}`);
      }
      await page.evaluate((id) => glade.start(id, true), id);
      if (await page.locator("#on:visible").count()) await page.click("#on");
      await page.evaluate(() => goBack());
      await see(`${id}, the pause`);
      /* forest that isn't his: each of the three answers, wherever this map has them */
      await page.evaluate(() => goBack());
      const shut = await page.evaluate((id) => {
        const R = fresh(id),
          { world: w } = glade,
          found = {};
        for (let y = 0; y < w.h; y++)
          for (let x = 0; x < w.w; x++) {
            if (!R.openAt(w, x, y) || R.solidAt(w, x + 0.5, y + 0.5)) continue;
            Object.assign(w.s.hero, { x: x + 0.5, y: y + 0.5 });
            const land = R.shutAt(w);
            if (!land || w.s.houses.some((q) => R.near(q, x + 0.5, y + 0.5))) continue;
            if (R.signsNow(w).some((q) => R.onSign(w, q.id, x + 0.5, y + 0.5))) continue;
            found[R.whyShut(w, land).word] ??= [x + 0.5, y + 0.5];
          }
        return Object.values(found);
      }, id);
      for (const [x, y] of shut) {
        await page.evaluate((id) => fresh(id), id);
        await stand(x, y, 1);
        await see(`${id}, shut at ${x} ${y}`);
      }
      /* the card at the end, with one, two and three stars */
      for (const stars of [1, 2, 3]) {
        await page.evaluate(
          ([id, stars]) => {
            fresh(id);
            const { world: w } = glade,
              last = w.c.signs.find((q) => q.last);
            w.s.done = w.c.signs.filter((q) => !q.last).map((q) => q.id);
            w.s.t = stars === 3 ? 65 : stars === 2 ? w.c.par[0] + 5 : w.c.par[1] + 5;
            w.s.coins = 5000;
            for (let i = 0; i < 20 && glade.mode === "play"; i++)
              stand(w.spots[last.id][0] + 0.5, w.spots[last.id][1] + 0.5, 1);
            for (let i = 0; i < 200; i++) glade.tick(0.05);
          },
          [id, stars],
        );
        check(await page.locator("#end:visible").count(), id, "has no card at the end");
        await see(`${id}, won with ${stars}`);
      }
    }
    await page.click("#mo");
    await see("this morning");

    /* the words at the right moment: the first map */
    const first = (f, ...a) => page.evaluate(f, a);
    await page.evaluate((id) => (fresh(id), (glade.world.s.t = 1), stand(12, 8)), ids[0]);
    await says("drag to walk");
    await page.evaluate(() => ((glade.world.s.hero.load = ["log"]), stand(12, 8)));
    await says("fill your back");
    await page.evaluate(() => ((glade.world.s.hero.load = Array(8).fill("log")), stand(12, 8)));
    await says("a full back");
    await page.evaluate(() => ((glade.world.s.hero.load = []), (glade.world.s.coins = 20), stand(12, 8)));
    await says("money for the sign");
    await page.evaluate((id) => (fresh(id), (glade.world.s.hero.load = Array(8).fill("log"))), ids[0]);
    await page.evaluate(() => (glade.world.s.hero.load.length = 6));
    await stand(...(await at("shop")), 0.05);
    await says("people buy");
    /* the first night */
    const night = (f) => first(f, ids[0]);
    await night(([id]) => {
      fresh(id, ["1"]);
      glade.world.s.t = 62;
      for (const d of glade.world.s.dens) glade.world.land[Math.floor(d.y)] && (d.shut = false);
      glade.world.s.done = glade.world.c.signs.filter((q) => q.land && !q.last).map((q) => q.id);
      stand(12, 8);
    });
    await says("bears come");
    await page.evaluate(() => {
      glade.world.s.houses.find((q) => q.kind === "fire").has.log = 3;
      stand(12, 8);
    });
    await says("the fire will burn");
    for (const load of [["log"], []]) {
      await page.evaluate((load) => {
        const { s } = glade.world;
        s.t = 95;
        s.bears = [{ id: 1, x: 3, y: 4, vx: 0, vy: 0, mood: "prowl", t: 9, ate: 0, den: 0, path: [], goal: "" }];
        s.hero.load = load;
        stand(12, 8, 0.05);
      }, load);
      await says(load.length ? "a bear and wood" : "a bear and empty hands");
    }
    /* what somebody stands at, on the later maps */
    for (const [id, done, kind, step] of [
      ["hungry", ["1"], "cutter", "nobody works hungry"],
      ["float", ["2", "6", "8"], "float", "logs swim"],
      ["float", [], "mill", "the mill"],
      ["sledge", [], "shop", "only the sledge"],
      ["snowed", [], "shop", "snow on the road"],
    ]) {
      const there = await page.evaluate(
        ([id, done, kind]) => {
          fresh(id, done);
          const q = glade.world.s.houses.find((q) => q.kind === kind);
          if (!q) return glade.world.s.houses.map((q) => q.kind).join();
          for (const k in q.has) q.has[k] = 0;
          q.out = 0;
          stand(q.mx, q.my);
          return "";
        },
        [id, done, kind],
      );
      check(!there, id, "has no", kind, "but", there);
      await says(step);
    }
    /* signs that want planks or logs */
    for (const good of ["plank", "log"]) {
      const found = await page.evaluate((good) => {
        for (const m of glade.maps.slice(2)) {
          const R = fresh(m.id),
            { world: w } = glade;
          for (const q of w.c.signs)
            if (R.asks(q)?.[0] === good) {
              w.s.done = w.c.signs.filter((o) => o !== q && !o.last && o.or !== q.id && o.id !== q.or).map((o) => o.id);
              stand(w.spots[q.id][0] + 0.5, w.spots[q.id][1] + 0.5);
              return true;
            }
        }
      }, good);
      check(found, "no sign asks for", good);
      await says(`a sign that wants a ${good}`);
    }
    /* the shouts over his head */
    await page.evaluate((id) => {
      fresh(id);
      const { s } = glade.world;
      s.t = 100;
      stand(12, 8, 2);
      s.events.push(
        { is: "knock" },
        { is: "sold", seat: 0, coins: 7 },
        { is: "eat", house: s.houses.find((q) => q.kind === "fire").id },
        { is: "move", good: "log", from: [s.hero.x, s.hero.y], to: "hero" },
      );
      s.bears = [{ id: 1, x: 9, y: 9, vx: 0, vy: 0, mood: "home", t: 9, ate: 0, den: 0, path: [], goal: "" }];
      s.hero.load = Array(8).fill("log");
      s.events.push({ is: "boo", bear: 1, coins: 12 });
      glade.tick(0.05);
    }, ids[0]);
    await see("shouts");
    for (const text of await page.evaluate(() => [...wide])) check(false, `"${text}" is painted over the edge`);
    check(said.size >= 16, "only", said.size, "different words were said");
    await page.evaluate(() => {
      glade.save.done = Object.fromEntries(glade.maps.slice(0, 10).map((m) => [m.id, 1]));
      glade.save.best = { [glade.maps[0].id]: 83 };
      fresh(glade.maps[1].id, ["1"]);
      goBack();
      glade.menu();
    });
    await see("the menu, the old maps done", "old maps done");
    await page.evaluate(() => {
      glade.save.done = {};
      glade.menu();
    });
    await see("the menu, nothing done");
  },
  "save-the-king": async (page, see) => {
    const ids = await page.evaluate(() => {
      king.save.known = [];
      return king.levels.map((l) => l.id);
    });
    for (const id of ids) {
      await page.evaluate((id) => king.go(id), id);
      if (await page.locator("#ok:visible").count()) {
        await see(`${id}, new`);
        await page.click("#ok");
      }
      await see(id);
    }
    /* what is called out, and the tips that come with it */
    const at = 10,
      calls = [
        { e: "mix" },
        { e: "tight" },
        ...[0, 1, 2].map((look) => ({ e: "saved", at, look })),
        ...["wet", "boom"].map((how) => ({ e: "bomb", at, how })),
        ...[1, 2, 3].map((n) => ({ e: "stir", n })),
        ...["jester", "barrel"].map((kind) => ({ e: "made", at, kind })),
        ...["fire", "water", "frost", "roof"].map((d) => ({ e: "out", d })),
      ];
    for (const e of calls) {
      await page.evaluate((e) => {
        king.go("sleeping-dragon");
        king.game.events.push(e);
        for (let i = 0; i < 3; i++) king.tick(0.017);
      }, e);
      await see([e.e, e.n ?? e.look ?? e.how ?? e.kind ?? e.d].join(" "));
    }
    /* every step of every way out; and what one danger does to another, each way */
    await page.evaluate(() => {
      for (const l of king.levels) {
        l.goals.forEach((_, i) => {
          king.go(l.id);
          king.game.step = i + 1;
          king.game.events.push({ e: "goal", step: i + 1 });
          king.tick(0.017);
        });
        if (l.ties)
          for (const v of [0.9, 0.1, 0.9]) {
            for (const d in king.game.danger) king.game.danger[d] = v;
            king.game.events.push({ e: "near" });
            king.tick(0.017);
          }
      }
    });
    await see("every step of every way out");
    /* the cellars under the board: their cards, each way to lose, and won */
    for (const id of await page.evaluate(() => king.dug.map((l) => l.id))) {
      await page.evaluate((id) => king.go(id), id);
      if (await page.locator("#ok:visible").count()) {
        await see(`${id}, new`);
        await page.click("#ok");
      }
      await see(id);
    }
    for (const over of ["water", "lava", "late", "stuck", "won"]) {
      await page.evaluate((over) => {
        king.go("dig-last");
        king.pit.pit.over = over;
        king.over();
      }, over);
      await see(`under the board, ${over}`);
    }
    /* every way to lose in every level, each advice looked at once; then the stars */
    const seen = new Set();
    for (const id of ids)
      for (const cause of ["fire", "water", "frost", "roof", "dragon", "bomb", "pinned"])
        for (const step of [0, 1]) {
          const says = await page.evaluate(
            ([id, cause, step]) => {
              const l = king.levels.find((l) => l.id === id);
              if (step >= l.goals.length || (cause in { fire: 1, water: 1, frost: 1, roof: 1 } && !l.dangers[cause]))
                return "";
              king.go(id);
              Object.assign(king.game, { step, left: l.goals[step].n, outcome: { won: false, cause } });
              king.over();
              return document.querySelector("#card").textContent.replace(/[\d۰-۹]+/g, "");
            },
            [id, cause, step],
          );
          if (!says || seen.has(says)) continue;
          seen.add(says);
          await see(`${id}, lost: ${cause}`);
        }
    for (const [id, more] of [
      [ids[0], { ticks: 60 }],
      [ids[0], { ticks: 60000 }],
      ["hold-your-breath", { moves: 1 }],
      ["hold-your-breath", { moves: 90 }],
      [ids[ids.length - 1], { moves: 3 }],
    ]) {
      await page.evaluate(
        ([id, more]) => {
          king.go(id);
          Object.assign(king.game, more, { outcome: { won: true } });
          king.over();
        },
        [id, more],
      );
      await see(`${id}, won ${JSON.stringify(more)}`);
    }
    await page.evaluate(() => {
      king.go("small-fire");
      king.hint();
    });
    await see("a hint");
    /* the menu for whoever has solved the first cellars, and then the next ones */
    for (const things of [false, true]) {
      await page.evaluate((things) => {
        king.save.done = Object.fromEntries(
          king.levels.filter((l) => (things ? !l.things : !l.still)).map((l) => [l.id, 3]),
        );
        king.menu();
      }, things);
      await see(things ? "the menu, three cellars left" : "the menu, six cellars left");
    }
  },
  "save-the-dog": async (page, see, check) => {
    for (const id of await page.evaluate(() => dogs.ORDER)) {
      await page.evaluate((id) => dogs.go(id), id);
      await see(id);
    }
    await page.evaluate(() => dogs.goDay());
    await see("the page of the day");
    const card = async (outcome, where, what) => {
      await page.evaluate(
        ([outcome, where]) => {
          if (where) dogs.go(where);
          else dogs.goDay();
          dogs.sim.outcome = outcome;
          for (let i = 0; i < 80 && dogs.mode === "play"; i++) dogs.tick(0.05);
        },
        [outcome, where],
      );
      await page.waitForSelector("#card #ag:visible");
      await see(what);
    };
    for (const stars of [1, 2, 3]) await card({ won: true, stars, score: 300 }, "first-shield", `${stars} stars`);
    await card({ won: true, stars: 3, score: 100 }, "", "the page of the day is won");
    for (const reason of [
      "The bees got him.",
      "The bees got pup.",
      "Pup did not get home.",
      "Pup fell out of the world.",
      "Pup went into the lava.",
      "Pup went under.",
      "Pup met the saw.",
      "Pup landed on the spikes.",
      "Pup got burned.",
      "Flattened.",
      "Too close to the blast.",
    ])
      await card({ won: false, reason }, "both-feet", reason);
    /* where there are flowers a loss is about them: what went wrong is put there by hand, the card says it by itself */
    const said = new Set();
    for (const [id, what] of [
      ["back-door", "empty"],
      ["back-door", "in their way"],
      ["back-door", "not to be reached"],
      ["over-the-flowers", "walked up to"],
      ["buying-time", "no ink for the whole line"],
    ]) {
      await page.evaluate((id) => dogs.go(id), id);
      if (id === "buying-time") {
        const { width, height } = page.viewportSize();
        await page.mouse.move(width * 0.2, height * 0.3);
        await page.mouse.down();
        for (let i = 1; i < 12; i++)
          await page.mouse.move(width * (i % 2 ? 0.8 : 0.2), height * (0.3 + i * 0.01), { steps: 8 });
        await page.mouse.up();
      }
      await page.evaluate((what) => {
        const { sim } = dogs,
          [flower] = sim.flowers;
        if (!what.startsWith("no ink")) {
          /* a short line far from him, until the first bee is there */
          sim.begin({ x: 20, y: 500 });
          sim.extend({ x: 40, y: 500 });
          sim.end();
          for (let i = 0; i < 80 && !sim.bees.length; i++) dogs.tick(0.05);
        }
        if (what === "empty") flower.left = 0;
        if (what === "in their way") sim.garden.way = () => ({ x: 0, y: 1 });
        if (what === "not to be reached") sim.garden.way = () => null;
        if (what === "walked up to") Object.defineProperty(flower, "head", { get: () => sim.dogs[0].position });
        /* who was stung is known from the sting */
        sim.emit({ type: "fx", name: "sting", ...sim.dogs[0].position });
        sim.outcome = { won: false, reason: "The bees got him." };
        for (let i = 0; i < 80 && dogs.mode === "play"; i++) dogs.tick(0.05);
      }, what);
      await page.waitForSelector("#card #ag:visible");
      await see(`the flower: ${what}`);
      said.add(await page.textContent("#card"));
    }
    check(said.size === 5, `only ${said.size} of the 5 cards about flowers are different`);
    await page.click("#hn");
    await see("a hint");
    /* two lines at once, and one that has to wait for ink or for the fan */
    await page.evaluate(() => (dogs.go("two-homes"), dogs.hint()));
    await see("a hint with two lines");
    for (const id of ["second-door", "between-gusts"]) {
      await page.evaluate((id) => {
        dogs.go(id);
        dogs.hint();
        const [first, ...rest] = dogs.green()[0];
        dogs.sim.begin(first);
        for (const p of rest) dogs.sim.extend(p);
        dogs.sim.end();
        dogs.tick(0.05);
      }, id);
      await see(`${id}, the bulb waits`);
      await page.evaluate(() => {
        for (let i = 0; i < 200 && !dogs.green().length; i++) dogs.tick(0.05);
      });
      await see(`${id}, now`);
    }
    /* now there are stars to get, and a day in a row */
    await page.evaluate(() => {
      dogs.save.done["first-shield"] = 1;
      dogs.menu();
    });
    await see("the menu, one star");
    /* somebody else's try, with everything there is to say about it */
    for (const [stars, tries, hint, cheap] of [
      [2, 1, true, true],
      [0, 4, false, false],
    ])
      for (const won of [true, false]) {
        await page.evaluate(
          ([it, won]) => {
            dogs.watch({ level: "first-shield", lines: [], end: 0, rules: "old", ...it });
            dogs.sim.outcome = won ? { won, stars: 3, score: 100 } : { won, reason: "The bees got him." };
            for (let i = 0; i < 80 && dogs.mode === "show"; i++) dogs.tick(0.05);
          },
          [{ stars, tries, hint, cheap }, won],
        );
        await page.waitForSelector("#card #me:visible");
        await see(`somebody's try, ${tries} tries, ${won ? "won" : "lost"}`);
      }
  },
  "from-nobody-to-boss": async (page, see) => {
    /* what is said stands above the buttons: higher than this and it covers the lowest houses */
    const says = new Set(),
      looks = async (step) => {
        await see(step);
        const high = await page.evaluate(() => document.querySelector("#say").offsetHeight);
        if (high > 88) throw new Error(`${step}: ${high} px for "${await page.textContent("#say")}"`);
      };
    await page.evaluate(() => {
      /* a finger on the hill ends the walking at once, and the card at the end of a day comes at once too */
      window.now = (i) => {
        boss.act(i);
        if (boss.busy) tap();
        boss.tick(0.01);
        if (boss.mode === "over") boss.tick(9);
      };
      window.tap = (i) => {
        /* without a number: beside the hill */
        const [clientX, clientY] = i === undefined ? [-500, 300] : boss.middle(i);
        document.querySelector("#cv").dispatchEvent(new MouseEvent("click", { clientX, clientY, bubbles: true }));
        return boss.said;
      };
    });
    const ids = await page.evaluate(() => boss.days.map((d) => d.id));
    for (const id of ids) {
      await page.evaluate((id) => boss.start(id), id);
      await looks(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      /* the best way through the day, and on every step what each place says */
      const way = await page.evaluate(() => (goBack(), boss.solve().way));
      for (const to of way) {
        for (const [i, now] of await page.evaluate(() =>
          boss.day.town.deals.flatMap((d, i) => (d ? [[i, (tap(), tap(i))]] : [])),
        )) {
          /* the same with another number is not looked at again */
          const same = now.replace(/[\d۰-۹]+/g, "0");
          if (says.has(same)) continue;
          says.add(same);
          await page.evaluate((i) => (tap(), tap(i)), i);
          await looks(`${id}, place ${i}`);
        }
        if (to === 9) {
          await page.evaluate(() => document.querySelector("#do").click());
          await looks(`${id}, going to bed`);
        }
        if (await page.evaluate((to) => (now(to), boss.mode === "play"), to)) await looks(`${id}, after place ${to}`);
      }
      await page.waitForSelector("#card #ag:visible");
      await see(`${id}, the boss`);
    }
    /* what is told on the first day and on the next */
    for (const text of await page.evaluate(() => [
      ...Object.values(boss.PLACES).map((p) => p.told),
      ...Object.values(boss.AGAIN),
    ])) {
      if (!text) continue;
      await page.evaluate((text) => (boss.start("a1"), boss.say(text)), text);
      await looks(text);
    }
    /* a hint, one step back, and no way up from here */
    await page.evaluate(() => (boss.start("a1"), document.querySelector("#hint").click()));
    await looks("a hint");
    await page.evaluate(() => (now(1), document.querySelector("#back").click()));
    await looks("a step back");
    await page.evaluate(() => ((boss.s.t = 20), document.querySelector("#hint").click()));
    await looks("no way up");
    /* every reason why a day was lost: days played without a plan, until one ends with a sentence that is new */
    const lost = await page.evaluate(() => {
      const { R } = boss,
        real = between.text,
        seen = new Set(),
        found = [];
      let x = 7;
      for (const d of boss.days)
        for (let n = 0; n < 400; n++) {
          let s = R.begin(d.town);
          const way = [];
          for (let l; (l = R.moves(d.town, s)).length && !(s.gone & (1 << R.TOP));) {
            x = (x * 16807) % 2147483647;
            way.push(l[x % l.length]);
            s = R.step(d.town, s, way.at(-1));
          }
          if (R.isBoss(s)) continue;
          const now = [];
          between.text = (english, values) => (now.push(english), real(english, values));
          boss.lossOf(d.town, s, way);
          between.text = real;
          if (now.every((e) => seen.has(e))) continue;
          now.forEach((e) => seen.add(e));
          found.push([d.id, way]);
        }
      return found;
    });
    if (lost.length < 12) throw new Error(`only ${lost.length} ways to lose a day`);
    for (const [id, way] of lost) {
      await page.evaluate(([id, way]) => (boss.start(id), way.forEach((i) => now(i))), [id, way]);
      await page.waitForSelector("#card #bk:visible");
      await see(`${id}, lost by ${way}`);
    }
    /* the boss with and without a heart, early and late, on the last day too */
    for (const [id, heart, free, done] of [
      [ids[0], false, 3, 0],
      [ids[0], true, 0, 0],
      [ids[0], true, 1, 0],
      [ids[0], true, 5, 0],
      [ids[ids.length - 1], true, 2, 1],
      [ids[ids.length - 1], true, 2, 2],
    ]) {
      await page.evaluate(
        ([id, heart, free, done]) => {
          boss.save.done = done ? Object.fromEntries(boss.days.map((d) => [d.id, done])) : {};
          boss.start(id);
          Object.assign(boss.s, { level: 9, coat: "clean", at: 7, heart, t: boss.day.town.dusk - 1 - free });
          now(8);
        },
        [id, heart, free, done],
      );
      await page.waitForSelector("#card #nx:visible");
      await see(`${id}, the boss, heart ${heart}, ${free} hours left`);
    }
    for (const [n, kind] of [
      [0, 1],
      [3, 2],
      [15, 1],
      [ids.length, 2],
    ]) {
      await page.evaluate(
        ([n, kind]) => {
          boss.save.done = Object.fromEntries(boss.days.slice(0, n).map((d) => [d.id, kind]));
          boss.menu();
        },
        [n, kind],
      );
      await see(`the menu, ${n} days done`);
    }
  },
  "gears-at-the-gate": async (page, see) => {
    /* the plates above the board are painted: a text that is too wide for its plate is squeezed there */
    await page.evaluate(() => {
      window.squeezed = new Set();
      const { fillText } = CanvasRenderingContext2D.prototype;
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y, wide) {
        if (wide && this.measureText(text).width > wide * 1.12) squeezed.add(`${text} in ${Math.round(wide)} px`);
        return fillText.call(this, text, x, y, wide);
      };
      window.build = (id, key) => {
        gears.start(id, true);
        gears.mine = gears.spots(key).map(({ kind, at }) => ({ kind, at }));
        gears.tick(0.01);
      };
    });
    /* what is said has a box of its own height. It grows, and then the board has no room */
    const looks = async (step) => {
      await see(step);
      const { high, wide } = await page.evaluate(() => {
        const wide = [...squeezed];
        squeezed.clear();
        return { high: document.querySelector("#say").offsetHeight, wide };
      });
      if (high > 92) throw new Error(`${step}: ${high} px for "${await page.textContent("#say")}"`);
      if (wide.length) throw new Error(`${step}: squeezed on a plate: ${wide}`);
    };
    const levels = await page.evaluate(() =>
      gears.levels.map(({ id, key, then, later, foes }) => ({ id, key, then, later, foes: foes.map(([k]) => k) })),
    );
    for (const { id, key, then, later } of levels) {
      await page.evaluate((id) => gears.start(id, true), id);
      await looks(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      await page.evaluate(() => goBack());
      /* one gear after the other, as the bulb says: what the plates say then */
      const all = key.split(" ");
      for (let n = 1; n <= all.length; n++) {
        await page.evaluate(([id, key]) => build(id, key), [id, all.slice(0, n).join(" ")]);
        if (n % 3 === 1 || n === all.length) await looks(`${id}, ${n} gears`);
      }
      await page.evaluate(() => (gears.pull(), gears.tick(0.01)));
      await looks(`${id}, pulled`);
      for (const next of [then, later])
        if (next) {
          await page.evaluate((key) => {
            gears.mine = gears.spots(key).map(({ kind, at }) => ({ kind, at }));
            gears.tick(0.01);
          }, next[1]);
          await looks(`${id}, changed`);
        }
    }
    /* the lever with a machine that doesn't run, for each reason */
    for (const [id, key] of [
      ["wind", ""],
      ["wind", "s5,3"],
      ["left", "s5,3 s7,3 s9,3"],
      ["rust", "s5,3 s4,4"],
      ["wind", "s5,3 s4,4"],
      ["men", "s4,6 s6,6 s8,6 s10,6 s12,6"],
      ["farmers", "s7,5 s6,4 s5,3"],
    ]) {
      await page.evaluate(([id, key]) => (build(id, key), gears.pull(), gears.tick(0.01)), [id, key]);
      await looks(`${id}, pulled with ${key || "nothing"}`);
    }
    /* the bulb: a gear to put, one in the way, one too many, ready, and in the fight */
    for (const [id, key, pull] of [
      ["wind", ""],
      ["wind", "s5,3 s4,4"],
      ["wind", "s5,3 s7,3 s9,3 s3,5"],
      ["wind", "s5,3 s7,3 s9,3"],
      ["wind", "s5,3 s7,3 s9,3", true],
      ["quick", "s4,6"],
      ["quick", "s4,6 b6,4"],
      ["shut", "s6,6 s5,5 s4,4 b2,2 b8,2 b14,2"],
      ["again", "s4,4 s5,5 s6,6 b2,2 b8,2 b14,2", true],
    ]) {
      await page.evaluate(
        ([id, key, pull]) => {
          build(id, key);
          if (pull) gears.pull();
          gears.hint();
        },
        [id, key, pull],
      );
      await looks(`${id}, a hint with ${key || "nothing"}${pull ? " in the fight" : ""}`);
    }
    /* back to before the lever, and a tap where nothing can be taken */
    await page.evaluate(() => (gears.pull(), gears.pull()));
    await looks("stopped");
    const tap = (at) =>
      page.evaluate(([x, y]) => {
        const e = (type) => new PointerEvent(type, { clientX: x, clientY: y, pointerId: 5, bubbles: true });
        document.querySelector("#cv").dispatchEvent(e("pointerdown"));
        dispatchEvent(e("pointerup"));
      }, at);
    await page.evaluate(() => gears.start("rust", true));
    await tap(await page.evaluate(() => gears.at(gears.rusty)));
    await looks("a rusty gear");
    for (const id of ["wind", "large", "quick"]) {
      await page.evaluate(
        ([id, key]) => build(id, key),
        [id, { wind: "s5,3 s7,3 s9,3 s3,5", large: "b3,3 b7,3 b11,3 b13,5", quick: "d10,4" }[id]],
      );
      await page.evaluate(() => {
        for (const b of document.querySelectorAll("#slots .none"))
          b.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 5, bubbles: true }));
      });
      await looks(`${id}, an empty box`);
    }
    /* every reason for a lost fight, with a bow and without */
    for (const [id, why, kind] of [
      ["both", "farmer"],
      ["both", "in"],
      ["both", "gate", "runner"],
      ["both", "gate", "raider"],
      ["both", "gate", "shield"],
      ["both", "gate", "giant"],
      ["hard", "gate", "shield"],
      ["hard", "gate", "giant"],
      ["wind", "gate", "giant"],
    ]) {
      await page.evaluate(
        ([id, why, kind]) => {
          const l = gears.levels.find((l) => l.id === id);
          build(id, l.key);
          gears.pull();
          Object.assign(gears.fight, { over: "lost", why });
          if (kind) gears.fight.all = [{ kind, x: 0, hp: 1, gone: -1, in: false, wait: 0 }];
          gears.tick(0.01);
          gears.tick(5);
        },
        [id, why, kind],
      );
      await page.waitForSelector("#card #ag:visible");
      await see(`${id}, lost: ${why} ${kind ?? ""}`);
    }
    /* won: nobody at the gate or some blows, few gears or many, and how many farmers are inside */
    const farmers = (l) => l.foes.filter((k) => k === "farmer").length,
      last = levels[levels.length - 1].id;
    for (const [id, hearts, more] of [
      ["wind", 6, false],
      ["wind", 5, true],
      ["wind", 2, true],
      ...[1, 2, 3, 4].map((n) => [levels.find((l) => farmers(l) === n).id, 6, false]),
      [last, 6, false],
    ]) {
      await page.evaluate(
        ([id, hearts, more]) => {
          const l = gears.levels.find((l) => l.id === id);
          build(id, l.key + (more ? " s3,5" : ""));
          gears.pull();
          Object.assign(gears.fight, { over: "won", hearts });
          gears.tick(0.01);
          gears.tick(5);
        },
        [id, hearts, more],
      );
      await page.waitForSelector("#card #nx:visible");
      await see(`${id}, won with ${hearts} hearts${more ? " and a gear too many" : ""}`);
    }
    /* a blow that is too weak, and farmers that wait for the door */
    await page.evaluate(() => {
      build("giant", "s5,5 s6,4 s7,3 s9,3 s11,3");
      gears.pull();
      for (
        let i = 0;
        i < 400 && gears.mode === "fight" && !/[31۳۱]/.test(document.querySelector("#say").textContent);
        i++
      )
        gears.tick(0.1);
    });
    await looks("a weak blow");
    await page.evaluate(() => {
      build("farmers", gears.levels.find((l) => l.id === "farmers").key);
      gears.pull();
      gears.fight.all = gears.fight.all.slice(0, 1).map((w) => ({ ...w, x: 0 }));
      gears.mine = gears.mine.slice(1);
      gears.tick(0.02);
    });
    await looks("a farmer at the shut door");
    /* the ad to its end */
    await page.evaluate(() => (gears.menu(), document.querySelector("#watch").click()));
    let said = "";
    for (let i = 0; i < 400 && (await page.evaluate(() => gears.mode)) === "ad"; i++) {
      const now = await page.evaluate(() => (gears.tick(0.25), document.querySelector("#cap").textContent));
      if (now !== said) await see(`the ad: ${(said = now)}`);
    }
    await page.evaluate(() => {
      gears.save.done = Object.fromEntries(gears.levels.slice(0, 15).map((l) => [l.id, 3]));
      gears.menu();
    });
    await see("the menu, the old levels done");
  },
  "picnic-panic": async (page, see, check) => {
    await page.evaluate(() => {
      /* nothing moves by itself while the sentences go by */
      window.requestAnimationFrame = () => 1;
      /* what is painted has to stay on the screen */
      window.tight = new Set();
      const { fillText } = CanvasRenderingContext2D.prototype;
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...more) {
        const at = this.getTransform(),
          half = this.measureText(text).width / 2,
          [from, to] = [x - half, x + half].map((x) => ((at.a * x + at.c * y + at.e) / this.canvas.width) * innerWidth);
        if (this.canvas.id === "c" && (from < 0 || to > innerWidth))
          tight.add(`${text} from ${Math.round(from)} to ${Math.round(to)} on the screen`);
        return fillText.call(this, text, x, y, ...more);
      };
      /* as it is a moment later */
      window.now = () => {
        for (const p of picnic.parts()) if (p.word !== undefined) p.t = p.T * 0.2;
        if (picnic.ui.banner) picnic.ui.banner.t = 0.5;
        picnic.draw(0);
        picnic.hud();
      };
      /* a table as it begins, without what comes by itself */
      window.at = (id) => {
        document.querySelector("#modal").hidden = true;
        picnic.ui.modal = null;
        picnic.sit(id);
        picnic.FX.reset();
        return picnic.G;
      };
      window.over = (win, more) => {
        Object.assign(picnic.G, { over: win ? "win" : "lose", hold: false }, more);
        picnic.ui.modal = null;
        picnic.endModal(win);
        now();
      };
    });
    const looks = async (step) => {
      await page.evaluate(() => now());
      await see(step, step);
      const wrong = await page.evaluate(() => {
        const all = [...tight];
        tight.clear();
        return all;
      });
      check(!wrong.length, `${step}:`, wrong.join(", "));
    };
    const { ids, perks } = await page.evaluate(() => ({
      ids: picnic.TABLES.map((q) => q.id),
      perks: picnic.PERKS.length,
    }));
    /* what the line at the top says, from the first bottle on */
    await page.evaluate(() => (at("cake"), (picnic.ui.pick = "ketchup")));
    await looks("now a plate");
    for (const [name, go] of [
      ["the first bottle", () => picnic.build("ketchup", 0)],
      [
        "squash them",
        () => (picnic.build("ketchup", 0), Object.assign(picnic.G, { wt: 5, active: true }), (picnic.ui.tip = null)),
      ],
      ["too slow for it", () => (picnic.clock.set(2), picnic.clock.set(1, true))],
      [
        "level it up",
        () => (
          picnic.build("ketchup", 0),
          Object.assign(picnic.G, { wave: 2, coins: 999, active: false }),
          (picnic.ui.tip = null)
        ),
      ],
      ["a thief", () => picnic.FX.steal({ x: 210, y: 300 })],
      ["popcorn", () => picnic.FX.unlock("popcorn")],
      ["slushie", () => picnic.FX.unlock("slushie")],
      ["mustard", () => picnic.FX.unlock("mustard")],
      ["an empty soda", () => document.querySelector("#soda").click()],
      ["a full soda", () => ((picnic.G.soda = 100), document.querySelector("#soda").click())],
    ]) {
      await page.evaluate(`at("cake"); picnic.G.started = true; (${go})()`);
      await looks(name);
    }
    /* a bottle on its way to the tray */
    await page.evaluate(() => {
      at("cake");
      picnic.build("ketchup", 0);
      picnic.ui.drag = { from: 0, type: "ketchup", lv: 1, moved: true, x: 200, y: 600, sx: 0, sy: 0 };
    });
    await looks("sell it");
    /* what is painted over the table, where it can happen: also at the edges */
    for (const [name, go] of [
      ["level 2", () => picnic.FX.level({ ...picnic.G.tw[0], lv: 2 })],
      ["the last level", () => picnic.FX.level({ ...picnic.G.tw[0], lv: picnic.upCost ? 5 : 0 })],
      ["too dear", () => picnic.FX.poor(picnic.G.tw[0])],
      ["sold", () => picnic.FX.sell(picnic.G.tw[0])],
      ["early", () => picnic.FX.early(18)],
      ["wave 3", () => picnic.FX.wave(3)],
      ["Rocco comes", () => picnic.FX.wave(picnic.WAVES.length)],
      ["a wave is done", () => picnic.FX.clear(120)],
      ["a slice is gone", () => picnic.FX.lost({})],
      ["an umbrella", () => picnic.FX.shut({ x: 20, y: 300 })],
      ["a thief at the edge", () => picnic.FX.steal({ x: 400, y: 300 })],
      ...[15, 30, 45, 60, 75].map((n) => [
        `${n} at once`,
        `() => { picnic.ui.combo = ${n - 1}; picnic.FX.die({ type: "ant", k: picnic.BUGS.ant, x: 20, y: 400, carry: 1 }); }`,
      ]),
    ]) {
      await page.evaluate(`at("cake"); picnic.G.coins = 999; picnic.build("ketchup", 0); picnic.FX.reset(); (${go})()`);
      await looks(name);
    }
    await page.evaluate(() => (at("stand"), picnic.FX.wobble({})));
    await looks("too big for the stand");
    await page.evaluate(() => {
      at("four");
      picnic.G.coins = 0;
      picnic.drop("ketchup", 0);
    });
    await looks("no coins for it");
    await page.evaluate(() => {
      const G = at("four");
      G.coins = 999;
      picnic.build("ketchup", 0);
      picnic.FX.reset();
      picnic.drop("ketchup", 1);
    });
    await looks("only one of each");
    /* an umbrella for the first time, and who stands in the bar at the top */
    await page.evaluate(() => {
      const G = at("brolly");
      G.started = true;
      picnic.ui.shown.brolly = 0;
      G.bugs.push({ type: "ant", k: picnic.BUGS.ant, cover: true, d: 99, x: 200, y: 200, hp: 1, max: 1 });
      picnic.hud();
    });
    await see("tap the umbrella");
    for (const type of ["stag", "raccoon"]) {
      await page.evaluate((type) => {
        const G = at("cake");
        G.bugs.push({ type, k: picnic.BUGS[type], x: 200, y: 200, hp: 1, max: 1 });
        picnic.hud();
        G.bugs.length = 0;
      }, type);
      await see(`${type} in the bar`);
    }
    await page.evaluate(() =>
      Object.assign(at("cake"), { wave: 14, endless: true, active: false, started: true, cd: 9 }),
    );
    await looks("without an end");
    /* the treats, three at a time, where the thumb is strong and where it is not */
    for (const id of ["cake", "stand"])
      for (let i = 0; i < perks; i += 3) {
        await page.evaluate(
          ([id, i]) => {
            at(id).hold = true;
            picnic.perkModal([0, 1, 2].map((k) => picnic.PERKS[(i + k) % picnic.PERKS.length]));
          },
          [id, i],
        );
        await looks(`treats ${i + 1} at ${id}`);
      }
    /* each table: as it begins, in the pause and won */
    for (const [i, id] of ids.entries()) {
      await page.evaluate((id) => {
        picnic.ui.modal = null;
        document.querySelector("#modal").hidden = true;
        picnic.sit(id);
      }, id);
      await looks(id);
      await page.evaluate(() => goBack());
      await looks(`${id}, pause`);
      await page.evaluate(
        ([id, n]) => (at(id), over(true, { slices: n, kills: 412, saved: 17 })),
        [id, [10, 9, 5][i % 3]],
      );
      await looks(`${id}, won`);
    }
    /* each way to lose */
    for (const who of ["ant", "runner", "beetle", "brolly", "wasp", "stag", "raccoon"])
      for (const n of [1, 4]) {
        await page.evaluate(
          ([who, n]) => (at("birthday"), over(false, { slices: 0, wave: 7, by: { [who]: n } })),
          [who, n],
        );
        await looks(`lost to ${who}, ${n}`);
      }
    for (const n of [1, 4]) {
      await page.evaluate((n) => (at("stand"), over(false, { slices: 0, wave: 7, by: { wasp: n } })), n);
      await looks(`lost to wasps below the stand, ${n}`);
    }
    await page.evaluate(() => {
      const G = at("brolly");
      G.coins = 9999;
      picnic.build("ketchup", 0);
      picnic.build("popcorn", 1);
      over(false, { slices: 0, wave: 5, by: { ant: 3 }, ran: 9, wet: 1 });
    });
    await looks("lost in the rain");
    for (const empty of [0, 1, 2]) {
      await page.evaluate((empty) => {
        const G = at("pretzel");
        over(false, {
          slices: 0,
          wave: 9,
          by: { ant: 3 },
          check: { ...G.check, coins: 1e6, tw: G.tw.map((_, i) => (i < empty ? null : ["ketchup", 1])) },
        });
      }, empty);
      await looks(`lost with more coins than one needs, ${empty} plates empty`);
    }
    /* the tables to choose from, and somebody who comes back */
    for (const [name, best, runs] of [
      ["the first was won", {}, {}],
      ["eight were won", Object.fromEntries(ids.slice(1, 8).map((id, i) => [id, [10, 7, 3][i % 3]])), {}],
      ["nobody is behind", Object.fromEntries(ids.slice(1, 5).map((id) => [id, 10])), {}],
    ]) {
      await page.evaluate(
        ([best, runs]) => {
          localStorage.removeItem("picnicRun");
          localStorage.setItem("picnicBest", "9");
          localStorage.setItem("picnicTables", JSON.stringify({ best, runs }));
        },
        [best, runs],
      );
      await page.reload();
      await page.waitForSelector("#t-cake:visible");
      await see(`the tables: ${name}`, `tables, ${name}`);
    }
    /* a picnic that waits: at the first table, and at another one */
    for (const id of ["cake", "pretzel"]) {
      await page.evaluate((id) => {
        document.querySelector("#modal").hidden = true;
        picnic.ui.modal = null;
        picnic.sit(id);
        const { G } = picnic,
          run = { ...G.check, wave: 4, started: true, tw: G.tw.map(() => null) };
        localStorage.setItem(
          "picnicTables",
          JSON.stringify({ best: {}, runs: id === "cake" ? {} : { [id]: run }, at: id }),
        );
        if (id === "cake") localStorage.setItem("picnicRun", JSON.stringify(run));
      }, id);
      await page.reload();
      await page.waitForSelector("#pGo:visible");
      await see(`back at ${id}`, `back at ${id}`);
      await page.click("#pTables");
      await see(`the tables, ${id} waits`, `${id} waits`);
      await page.click(`#t-${id}`);
      await page.waitForTimeout(200);
      await see(`${id} goes on`);
    }
  },
  "two-down-the-slide": async (page, looks, check) => {
    /* what is called out comes in big for a quarter of a second. What counts is how it stands then */
    const see = async (...step) => {
      await page.evaluate(() =>
        document.querySelectorAll(".say").forEach((e) => e.getAnimations().forEach((a) => a.finish())),
      );
      await looks(...step);
    };
    await page.evaluate(() => {
      /* nothing moves by itself while the sentences go by */
      window.requestAnimationFrame = () => 1;
      /* a race that has just begun, alone or for two */
      window.race = (id, two) => {
        slide2.start(id);
        slide2.pick(two);
        slide2.ready();
        slide2.bots();
        slide2.run(0.5);
        for (const e of document.querySelectorAll(".say")) e.textContent = "";
        return slide2.g;
      };
      /* somebody is down: first this one, then that one */
      window.down = (i, end) => {
        Object.assign(slide2.g.riders[i], { mode: "done", end });
        slide2.happened({ who: i, what: "done", jumped: false });
      };
    });
    const ids = await page.evaluate(() => slide2.slides.map((q) => q.id));
    /* the ad, until Kevin turns out to be nobody */
    await page.evaluate(() => slide2.startAd());
    for (let i = 0, said = ""; i < 1000; i++) {
      const now = await page.evaluate(() => {
        for (let k = 0; k < 6; k++) slide2.tick(1 / 60, k < 5);
        return `${slide2.mode} ${document.querySelector("#cap").textContent} ${document.querySelector("#toast").textContent}`;
      });
      if (now !== said) await see(`the ad: ${now}`, `the ad ${i}`);
      said = now;
      if (now.startsWith("end")) break;
    }
    /* each slide before the race and in the pause, and for two */
    for (const id of ids) {
      await page.evaluate((id) => (slide2.start(id), slide2.tick(0.01)), id);
      await see(id, id);
      await page.keyboard.press("ArrowLeft");
      await page.evaluate(() => slide2.hud());
      await page.evaluate(() => document.querySelector("#pause").click());
      await see(`${id}, pause`, `${id}, pause`);
      await page.evaluate((id) => {
        slide2.pick(true);
        slide2.ready(slide2.slides.findIndex((q) => q.id === id));
        slide2.tick(0.01);
      }, id);
      await see(`${id} for two`, `${id} for two`);
    }
    /* one of two is ready, and nobody has to wait alone */
    await page.evaluate(() => (slide2.start(), slide2.tick(0.01)));
    await page.evaluate(() => dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" })));
    await see("ready", "ready");
    await page.evaluate(() => {
      slide2.pick(true);
      slide2.ready();
      dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
      slide2.tick(0.01);
    });
    await see("one of two is ready", "one of two is ready");
    const { width, height } = page.viewportSize();
    await page.setViewportSize({ width: 740, height: 360 });
    await page.evaluate(() => (slide2.pick(true), slide2.ready(), slide2.tick(0.01)));
    await see("side by side", "side by side");
    await page.setViewportSize({ width, height });
    /* what is called out on the way, alone and for two */
    for (const two of [false, true]) {
      const who = two ? "two" : "alone";
      for (const [name, e] of [
        ["pushed off", { what: "leave", pushed: true }],
        ["far ahead", { what: "land", gain: 138, hard: false }],
        ["back up", { what: "land", gain: -12, hard: true }],
        ["beside the slide", { what: "splash", burst: false }],
        ["a duck", { what: "duck" }],
        ["a jet", { what: "jet" }],
        ["a trampoline", { what: "pad" }],
        ["the fire", { what: "torch" }],
      ]) {
        await page.evaluate(
          ([two, e]) => {
            race("ducks", two);
            for (const i of two ? [0, 1] : [0]) slide2.happened({ who: i, ...e });
            if (two && e.pushed) slide2.happened({ who: 0, ...e });
          },
          [two, e],
        );
        await see(`${name}, ${who}`, `${name}, ${who}`);
      }
      /* what the flight will bring */
      for (const [on, gain, out = false] of [
        ["slide", 24],
        ["slide", -8],
        ["slide", 31, true],
        ["slide", -6, true],
        ["high", 0],
        ["water", 0],
        ["pad", 0],
        ["pool", 0],
      ]) {
        await page.evaluate(
          ([two, on, gain, out, first]) => {
            race(first, two);
            for (const i of two ? [0, 1] : [0]) {
              slide2.g.riders[i].mode = "air";
              slide2.ahead[i] = { on, gain, out };
            }
            slide2.hud();
          },
          [two, on, gain, out, ids[0]],
        );
        const over = `${on} ${gain}${out ? " and the fire" : ""}, ${who}`;
        await see(`in the air over ${over}`, `over ${over}`);
      }
      /* the golden rim, on both sides */
      for (const side of [-1, 1]) {
        const there = await page.evaluate(
          ([two, side]) => {
            for (const { id } of slide2.slides) {
              const g = race(id, two),
                c = g.slide.plan.gold && g.slide.plan.cuts.find((c) => Math.sign(c.side) === side);
              if (!c) continue;
              for (const r of g.riders) Object.assign(r, { mode: "slide", s: c.s - 5 });
              slide2.hud();
              return true;
            }
          },
          [two, side],
        );
        if (there) await see(`the rim ${side}, ${who}`, `the rim ${side}, ${who}`);
      }
      /* two ways. The hint comes only where the rim is golden, and there the short way is on the right each time */
      let forks = 0;
      for (const side of [-1, 1]) {
        const there = await page.evaluate(
          ([two, side]) => {
            for (const { id } of slide2.slides) {
              const g = race(id, two),
                f = g.slide.plan.gold && g.slide.forks.find((f) => Math.sign(f.side) === side);
              if (!f) continue;
              for (const r of g.riders) Object.assign(r, { mode: "slide", s: f.at - 5 });
              slide2.hud();
              return true;
            }
          },
          [two, side],
        );
        if (!there) continue;
        forks++;
        await see(`two ways ${side}, ${who}`, `two ways ${side}, ${who}`);
      }
      check(forks, "no slide parts where the hint comes");
      /* down: first this one, then the other */
      for (const first of [0, 1]) {
        await page.evaluate(
          ([two, first]) => {
            race("ducks", two);
            down(first, 31.4);
          },
          [two, first],
        );
        await see(`${first} is down, ${who}`, `${first} is down, ${who}`);
        await page.evaluate((first) => down(1 - first, 33.9), first);
        await see(`both are down, ${first} first, ${who}`, `both down, ${first} first, ${who}`);
        await page.evaluate(() => slide2.run(1.6));
        await see(`the end, ${first} first, ${who}`, `the end, ${first} first, ${who}`);
      }
    }
    /* somebody who doesn't arrive */
    await page.evaluate(() => {
      race("ducks", true);
      down(0, 20);
      Object.assign(slide2.g, { time: 60 });
      slide2.run(1.6);
    });
    await see("one is still on the way", "still on the way");
    /* one's own best, and a slower race after it */
    for (const end of [5, 31.4, 33.3]) {
      await page.evaluate((end) => {
        race("ducks", false);
        down(0, end);
        slide2.run(1.6);
      }, end);
      await see(`alone in ${end}`, `alone in ${end}`);
    }
    /* the slides to choose from, alone and for two */
    for (const [name, two, done, wins] of [
      ["nothing yet", false, {}, [0, 0]],
      ["some stars", false, Object.fromEntries(ids.slice(0, 7).map((id, i) => [id, (i % 3) + 1])), [0, 0]],
      ["for two", true, {}, [0, 0]],
      ["for two, some races", true, {}, [12, 9]],
    ]) {
      await page.evaluate(
        ([two, done, wins]) => {
          slide2.pick(two);
          Object.assign(slide2.save, { done, wins });
          slide2.menu();
          slide2.tick(0.01);
        },
        [two, done, wins],
      );
      await see(`the menu, ${name}`, `menu, ${name}`);
    }
    /* whoever had done the first ten is told that there are more */
    await page.evaluate(() => {
      slide2.pick(false);
      slide2.save.done = Object.fromEntries(slide2.slides.slice(0, 10).map((q) => [q.id, 2]));
      slide2.menu();
      slide2.tick(0.01);
    });
    await see("the menu, more slides", "menu, more slides");
    /* three, two, one */
    await page.evaluate(() => {
      slide2.start();
      dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
      for (let i = 0; i < 200 && slide2.mode !== "race"; i++) slide2.tick(1 / 60, true);
    });
    await see("go", "go");
    /* with a mouse and keys nobody puts a finger there */
    await page.addInitScript(() => {
      const { matchMedia } = window;
      window.matchMedia = (q) => (q.includes("pointer:fine") ? { matches: true } : matchMedia(q));
    });
    await page.reload();
    for (const two of [false, true]) {
      await page.evaluate((two) => (slide2.start(), slide2.pick(two), slide2.ready(), slide2.tick(0.01)), two);
      await see(`with keys, ${two ? "two" : "alone"}`, `with keys, ${two ? "two" : "alone"}`);
    }
  },
  "slide-the-glass": async (page, see, check) => {
    /* what is painted has to fit: the plates at the side are 22 wide, and a word that flies up stays on the screen */
    await page.evaluate(() => {
      window.tight = new Set();
      const { fillText } = CanvasRenderingContext2D.prototype;
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...more) {
        const { font } = this,
          size = parseFloat(font.match(/([\d.]+)px/)[1]),
          gap = this.measureText(" ").width;
        /* measured large: small letters are rounded to whole pixels */
        this.font = font.replace(/[\d.]+px/, "100px");
        const wide = (this.measureText(text).width * size) / 100,
          real = (this.measureText(" ").width * size) / 100,
          at = this.getTransform(),
          dots = this.canvas.width / innerWidth,
          [from, to] = [x - wide / 2, x + wide / 2].map((x) => (at.a * x + at.c * y + at.e) / dots),
          /* the same in the measure of the bar */
          [left] = bar.at(0, 0),
          one = bar.at(1, 0)[0] - left,
          high = (size * Math.hypot(at.a, at.b)) / dots / one;
        this.font = font;
        if (this.canvas.id === "cv" && text !== "z") {
          /* the two plates are on the right of the bar, and nothing else is written there */
          const end = Math.max(...bar.bar.shape.map((p) => p[0]));
          if ((from + to) / 2 > left + (end + 8) * one && high < 8 && ((to - from) / one > 19.8 || high < 4.5))
            tight.add(`${text} is ${((to - from) / one).toFixed(1)} wide and ${high.toFixed(1)} high on its plate`);
          if (/ /.test(text) && gap < real * 0.85)
            tight.add(`${text} has a gap of ${gap.toFixed(1)} instead of ${real.toFixed(1)}`);
          if (from < 0 || to > innerWidth)
            tight.add(`${text} from ${Math.round(from)} to ${Math.round(to)} on the screen`);
        }
        return fillText.call(this, text, x, y, ...more);
      };
      /* as if it had just happened */
      window.happens = (...events) => {
        bar.state.events.push(...events);
        bar.tick(1 / 60);
        bar.tick(0.3);
      };
      window.ends = (over, more = {}) => {
        Object.assign(bar.state, { over, moving: false }, more);
        for (let i = 0; i < 5; i++) bar.tick(0.5);
      };
    });
    const looks = async (step) => {
      await see(step);
      const wrong = await page.evaluate(() => {
        const all = [...tight];
        tight.clear();
        return all;
      });
      check(!wrong.length, `${step}:`, wrong.join(", "));
    };
    const ids = await page.evaluate(() => bar.levels.map((l) => l.id));
    for (const id of ids) {
      await page.evaluate((id) => (bar.start(id), bar.tick(0.1)), id);
      await looks(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      /* somebody still waits for each of the drinks, at each side */
      await page.evaluate((id) => (bar.start(id), ends("empty")), id);
      await see(`${id}, no glasses left`);
    }
    /* the words that fly up, at both edges */
    for (const x of [0, 100])
      for (const row of [2, 3, 4, 5, 6, 12]) {
        await page.evaluate(
          ([x, row]) => {
            bar.start("full");
            happens({ is: "merge", x, y: 100, k: 2, row, from: [x, 100], id: 1 });
          },
          [x, row],
        );
        await looks(`${row} in a row at ${x}`);
      }
    for (const x of [0, 100])
      for (const [k, free] of [
        [1, false],
        [1, true],
        [8, false],
      ]) {
        await page.evaluate(
          ([x, k, free]) => {
            bar.start("full");
            happens({ is: "break", x, y: 100, vx: 0, vy: 0, k, how: "edge", free });
            bar.tick(0.3);
            bar.tick(0.2);
          },
          [x, k, free],
        );
        await looks(`${k === 8 ? "a cherry" : free ? "a free glass" : "a glass"} falls at ${x}`);
      }
    await page.evaluate(() => {
      bar.start("evening");
      happens({ is: "leave", guest: 1 }, { is: "leave", guest: 2 });
    });
    await looks("the long evening, two went home");
    await page.evaluate(() => goBack());
    await see("the long evening, pause");
    /* every reason for a closed bar */
    for (const [why, how, row, left] of [
      ["the edge", "edge", 0, 0],
      ["the cat", "cat", 0, 0],
      ["the hatch", "hole", 0, 0],
      ["a long row", "edge", 3, 0],
      ["one went home", "edge", 0, 1],
      ["two went home", "edge", 0, 2],
      ["three went home", "edge", 0, 3],
    ]) {
      await page.evaluate(
        ([how, row, left]) => {
          bar.start("full");
          bar.state.row = row;
          const one = { is: "break", x: 50, y: 100, vx: 0, vy: 0, k: 1, how, free: false };
          happens(...Array(3 - left).fill(one));
          ends("broken", { broken: 3 - left, left });
        },
        [how, row, left],
      );
      await page.waitForSelector("#card #ag:visible");
      await see(`closed: ${why}`);
    }
    /* what lies on the bar when the glasses are used up */
    for (const [what, k] of [
      ["the right one", 0],
      ["a cherry", 8],
      ["one too big", 7],
    ]) {
      await page.evaluate((k) => {
        bar.start("two");
        const kind = k || bar.bar.guests[0].want[0];
        bar.state.glasses = [{ id: 99, k: kind, x: 50, y: 60, vx: 0, vy: 0 }];
        ends("empty");
      }, k);
      await see(`used up, and there stands ${what}`);
    }
    /* each drink a guest can wait for */
    for (let k = 1; k <= 7; k++) {
      await page.evaluate((k) => {
        bar.start("two");
        const { want } = bar.bar.guests[0],
          was = want[0];
        want[0] = k;
        ends("empty");
        want[0] = was;
      }, k);
      await see(`somebody waits for drink ${k}`);
    }
    /* won in every way */
    for (const [id, broken, left, rest] of [
      ["first", 0, 0, 9],
      ["first", 0, 0, 0],
      ["sides", 1, 0, 0],
      ["sides", 1, 1, 9],
      [ids[ids.length - 1], 1, 0, 0],
    ]) {
      await page.evaluate(
        ([id, broken, left, rest]) => {
          bar.start(id);
          ends("done", { broken, left, pushed: Math.max(0, bar.bar.glasses.length - rest) });
        },
        [id, broken, left, rest],
      );
      await page.waitForSelector("#card #ag:visible");
      await see(`${id}, won with ${broken} broken, ${left} gone and ${rest} over`);
    }
    /* the long evening: a first best, a better one, a worse one */
    for (const [was, now] of [
      [0, 3],
      [3, 12],
      [12, 4],
    ]) {
      await page.evaluate(
        ([was, now]) => {
          bar.save.best = was;
          bar.start("evening");
          ends("broken", { got: [now, 0, 0], bestRow: 4, broken: 3 });
        },
        [was, now],
      );
      await page.waitForSelector("#card #ag:visible");
      await see(`the long evening, ${now} after ${was}`);
    }
    for (const n of [30, 45]) {
      await page.evaluate((n) => {
        bar.save.done = Object.fromEntries(bar.levels.slice(0, n).map((l) => [l.id, 2]));
        bar.menu();
      }, n);
      await see(`the menu after the first ${n}`);
    }
    /* the ad to its end */
    await page.evaluate(() => document.querySelector("#watch").click());
    let said = "";
    for (let i = 0; i < 600 && (await page.evaluate(() => bar.mode)) === "ad"; i++) {
      const now = await page.evaluate(() => (bar.tick(0.1), document.querySelector("#cap").textContent));
      if (now !== said) await looks(`the ad: ${(said = now)}`);
    }
  },
  "whole-cakes-only": async (page, see, check) => {
    await page.evaluate(() => {
      /* nothing moves by itself while the sentences go by */
      window.requestAnimationFrame = () => 1;
      /* what is painted has to stay on the screen */
      window.tight = new Set();
      const { fillText } = CanvasRenderingContext2D.prototype;
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...more) {
        const at = this.getTransform(),
          half = this.measureText(text).width / 2,
          [from, to] = [x - half, x + half].map((x) => ((at.a * x + at.c * y + at.e) / this.canvas.width) * innerWidth);
        if (this.canvas.id === "cv" && (from < 0 || to > innerWidth))
          tight.add(`${text} from ${Math.round(from)} to ${Math.round(to)} on the screen`);
        return fillText.call(this, text, x, y, ...more);
      };
      window.press = (...keys) => {
        for (const key of keys) dispatchEvent(new KeyboardEvent("keydown", { key }));
        cakes.tick(0.01);
      };
      /* the day as it begins, without the plates, cats and mice that stand there. A plate in the hand has one slice of each cake */
      window.plain = (id) => {
        cakes.start(id);
        const { state } = cakes;
        Object.assign(state, { covers: [], under: {}, cats: {}, mice: {} });
        state.cells.fill(null);
        state.hand = state.hand.map(() => [1, 1, 1, 1, 1, 1]);
        cakes.sync();
        return state;
      };
      /* the same day, but nobody bakes this cake, and somebody wants it */
      window.without = (k) => {
        const state = plain("d3"),
          { day } = cakes;
        window.was ??= { kinds: day.kinds, orders: day.orders, there: day.there };
        day.kinds = [0, 1, 2, 3, 4, 5].filter((n) => n !== k);
        day.orders = day.orders.map(() => ({ is: "whole", k }));
        day.there = [[1, [0, 1, 2, 3, 4, 5].map((n) => +(n === k))]];
        return state;
      };
      window.ends = (over, used) => {
        Object.assign(cakes.state, { over, used: used ?? cakes.state.used });
        for (let i = 0; i < 9; i++) cakes.tick(0.3);
      };
    });
    const looks = async (step) => {
      await see(step);
      const wrong = await page.evaluate(() => {
        const all = [...tight];
        /* there is room for two lines under the counter, a third one lies on the lowest places */
        if (document.querySelector("#say").getBoundingClientRect().height > 64)
          all.push("the tip has more than two lines");
        tight.clear();
        return all;
      });
      check(!wrong.length, `${step}:`, wrong.join(", "));
    };
    const ids = await page.evaluate(() => cakes.days.map((d) => d.id));
    for (const id of [...ids, "today"]) {
      await page.evaluate((id) => (cakes.start(id), cakes.tick(0.5)), id);
      await looks(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
    }
    /* how many plates, for three stars, for two and for one. On the day that needs the most */
    for (const more of [0, 1, 2]) {
      await page.evaluate((more) => {
        const { used } = Object.assign(plain("d22"), { used: [27, 37, 99][more] });
        press("1", "Enter");
        for (let i = 0; i < 20; i++) cakes.tick(0.2);
        if (cakes.state.used !== used + 1) throw new Error("the plate was not put down");
      }, more);
      await looks(`${["three stars", "two stars", "one star"][more]} can still be had`);
    }
    /* what the preview warns of, on the left and on the right */
    for (const side of ["left", "right"]) {
      const go = side === "left" ? [] : ["ArrowDown", "ArrowRight", "ArrowRight"];
      for (let k = 0; k < 6; k++) {
        await page.evaluate(
          ([k, go]) => (without(k), press("1", ...(go.length ? go : ["ArrowDown", "ArrowLeft"]))),
          [k, go],
        );
        await looks(`too little of cake ${k}, ${side}`);
      }
      await page.evaluate((side) => {
        Object.assign(cakes.days[2], was);
        const { cells } = plain("d2"),
          free = side === "left" ? 3 : 5;
        cells.forEach((_, i) => (cells[i] = i === free ? null : [1, 1, 1, 1, 1, 1]));
        cakes.sync();
        press("1");
      }, side);
      await looks(`the counter would be full, ${side}`);
      for (const n of [2, 3, 4, 5]) {
        await page.evaluate(
          ([n, at]) => {
            plain("d2");
            cakes.tick(0.01);
            cakes.sold(n, at);
            for (let i = 0; i < 6; i++) cakes.tick(0.05);
          },
          [n, side === "left" ? 3 : 5],
        );
        await looks(`${n} at once, ${side}`);
      }
    }
    /* every reason for a loss */
    for (let k = 0; k < 6; k++) {
      await page.evaluate((k) => (without(k), ends("gone")), k);
      await page.waitForSelector("#card #un:visible");
      await see(`lost: too little of cake ${k}`);
    }
    await page.evaluate(() => {
      Object.assign(cakes.days[2], was);
      cakes.start("d2");
      ends("full");
    });
    await page.waitForSelector("#card #un:visible");
    await see("lost: the counter is full");
    /* won with three stars, two and one, on a day in between and on the last one */
    for (const id of ["d3", ids.at(-1)])
      for (const stars of [3, 2, 1]) {
        await page.evaluate(
          ([id, stars]) => {
            cakes.start(id);
            const [three, two] = cakes.day.par;
            ends("done", { 3: three, 2: two, 1: two + 1 }[stars]);
          },
          [id, stars],
        );
        await page.waitForSelector("#card #ag:visible");
        await see(`${id}, won with ${stars} stars`);
      }
    /* the counter of the day: how it ends, and what the menu says before and after */
    const now = await page.evaluate(() => {
      const d = new Date();
      return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    });
    for (const [what, today, used] of [
      ["never played", { day: 0, used: 0, row: 0 }, 14],
      ["won yesterday", { day: now - 1, used: 12, row: 1 }, 14],
      ["a row until yesterday", { day: now - 1, used: 12, row: 12 }, 14],
      ["won before, now with more", { day: now, used: 12, row: 1 }, 23],
      ["won before in a row, now with more", { day: now, used: 12, row: 12 }, 23],
    ]) {
      await page.evaluate((today) => (Object.assign(cakes.save.today, today), cakes.menu(), cakes.tick(0.01)), today);
      await see(`the menu, today ${what}`);
      await page.evaluate((used) => (cakes.start("today"), ends("done", used)), used);
      await page.waitForSelector("#card #ag:visible");
      await see(`today ${what}, won`);
    }
    await page.evaluate(() => {
      cakes.save.done = Object.fromEntries(cakes.days.slice(0, 36).map((d) => [d.id, 2]));
      cakes.menu();
      cakes.tick(0.01);
    });
    await see("the menu, the old days done");
    /* the ad to its end */
    await page.evaluate(() => document.querySelector("#watch").click());
    let said = "";
    for (let i = 0; i < 400 && (await page.evaluate(() => cakes.mode)) === "ad"; i++) {
      const cap = await page.evaluate(() => (cakes.tick(0.1), document.querySelector("#cap").textContent));
      if (cap !== said) await looks(`the ad: ${(said = cap)}`);
    }
  },
  "after-the-rain": async (page, see, check) => {
    const until = (ok) =>
      page.evaluate((ok) => {
        rain.clock.own = true;
        for (let i = 0; i < 4000 && !new Function(`return ${ok}`)(); i++) rain.tick(0.05);
        rain.draw(0.016);
      }, ok);
    for (const id of await page.evaluate(() => rain.levels.map((l) => l.id))) {
      await page.evaluate((id) => rain.start(id), id);
      await see(`${id}, new`);
      /* everybody they speak of is named */
      const lost = await page.evaluate(() => {
        const one = (c) => [c.of, c.to, c.as, c.a, c.b].filter(Boolean).length,
          rows = [...document.querySelectorAll("#list .what")];
        return rows
          .filter(
            (e, i) => [...e.querySelectorAll("b")].filter((b) => b.textContent).length !== one(rain.level.clues[i]),
          )
          .map((e) => e.textContent);
      });
      check(!lost.length, id, "a name is missing:", lost.join(" / "));
      await page.evaluate(() => (rain.hint(), rain.hint()));
      await see(`${id}, a hint`);
      await page.evaluate(() => goBack());
      await see(`${id}, its rules`);
      /* two parcels changed places: one wrong door, then another */
      for (const n of [1, 2]) {
        await page.evaluate(() => {
          const { R, r, level } = rain,
            right = R.truth(level),
            left = level.who.map((_, i) => i).filter((i) => !r.open[R.doorOf(r, i)]);
          if (rain.mode === "pause") document.querySelector("#card .go").click();
          left.forEach((i, k) => R.put(r, i, right[left[(k + 1) % left.length]]));
          document.getElementById("ring").click();
        });
        if (n === 1) {
          await until('!document.getElementById("bubble").hidden');
          await see(`${id}, who opens`);
          await until('rain.mode === "play"');
          await see(`${id}, a wrong door`);
        } else await until('rain.mode === "over" && !document.getElementById("card").hidden');
      }
      await see(`${id}, lost`);
      await page.evaluate((id) => {
        rain.start(id);
        rain.R.truth(rain.level).forEach((d, i) => rain.R.put(rain.r, i, d));
        document.getElementById("ring").click();
      }, id);
      await until('rain.mode === "over" && !document.getElementById("card").hidden');
      await see(`${id}, won`);
    }
    for (let i = 0; i < 7; i++) {
      await page.evaluate((i) => rain.onDay(20820 + i), i);
      await see(`day ${i}`);
    }
  },
  "evolution-run": async (page, see) => {
    /* nothing is drawn while the sentences go by */
    await page.evaluate(() => (window.requestAnimationFrame = () => 1));
    const tick = (secs) => page.evaluate((secs) => evo.words(secs), secs);
    /* the panel grows with what stands in it, and must leave the road free */
    const looks = async (step) => {
      await tick(0.001);
      await see(step);
      const low = await page.evaluate(() => {
        const e = document.querySelector("#hint"),
          top = e.classList.contains("low") || e.hidden;
        return document.querySelector(top ? "#panel" : "#hint").getBoundingClientRect().bottom;
      });
      if (low > innerHeight * 0.385) throw new Error(`${step}: the words at the top reach down to ${Math.round(low)}`);
    };
    const innerHeight = page.viewportSize().height;
    await page.evaluate(() => evo.startAd());
    await see("the ad");
    for (const [happens, step] of [
      [{ type: "age", to: 4 }, "a new age in the ad"],
      [{ type: "fail", i: 0, want: 1, was: 5 }, "the ad fails"],
    ]) {
      await page.evaluate((e) => evo.happened(e), happens);
      await see(step);
    }
    await page.evaluate(() => evo.end("lost"));
    await see("after the ad");
    await page.click("#cardB .go");
    /* every level: before it begins, and at every obstacle with every age on both sides, before and after the last coin */
    const levels = await page.evaluate(() => evo.levels.length);
    for (let i = 0; i < levels; i++) {
      await page.evaluate((i) => evo.play(i), i);
      await looks(`level ${i + 1}, before it begins`);
      /* each sentence once: found in the page, without a way back and forth for every try */
      const tries = await page.evaluate(() => {
        evo.still();
        const seen = (window.seen ??= new Set()),
          found = [];
        window.stand = ([k, age, x, clear]) => {
          const s = evo.run.course.stretches[k];
          Object.assign(evo.run, { next: k, time: age * 3 - 2, x, item: clear ? s.items.length : 0 });
          evo.words(0);
          return ["goal", "then", "hint"].map((q) => document.getElementById(q).innerHTML).join();
        };
        evo.run.course.stretches.forEach((s, k) => {
          for (let age = 1; age <= 5; age++)
            for (const x of s.or ? [-1, 1] : [-1])
              for (const clear of s.or ? [false, true] : [false]) {
                const said = stand([k, age, x, clear]);
                if (!seen.has(said)) found.push([k, age, x, clear]);
                seen.add(said);
              }
        });
        return found;
      });
      for (const at of tries) {
        await page.evaluate((at) => stand(at), at);
        await looks(`level ${i + 1}, obstacle, age, side, last coin gone: ${at}`);
      }
    }
    /* what is called out, and what stands on the card after it */
    const last = (e, i = 0) => page.evaluate(([e, i]) => (evo.play(i), evo.still(), evo.happened(e)), [e, i]);
    for (let a = 1; a <= 5; a++) {
      await last({ type: "age", to: a });
      await see(`now age ${a}`);
      await last({ type: "beat", i: 0, want: a, was: a });
      await see(`age ${a} did it`);
      for (const was of [1, 5]) {
        await last({ type: "fail", i: 0, want: a, was });
        await see(`age ${a} was needed, it was ${was}`);
        await page.evaluate(() => evo.end("lost"));
        await see(`lost: age ${a} was needed, it was ${was}`);
      }
    }
    for (const kind of ["ball", "meteor"]) {
      await last({ type: "hurt", item: { kind, z: 0, x: 0, d: 0, e: 0 } });
      await see(`hit by a ${kind}`);
      await page.evaluate(() => evo.end("lost"));
      await see(`lost by a ${kind}`);
    }
    await last({ type: "heart", item: { kind: "heart", z: 0, x: 0, d: 0, e: 0 } });
    await see("a heart");
    /* the forks: either side was right, both wrong, the side before was better, or it came at once */
    const forks = await page.evaluate(() => {
      const found = {};
      window.miss = ([k, was, x, before, want]) => {
        /* what was chosen at the obstacle before this one counts, too */
        evo.run.x = before;
        if (k) evo.happened({ type: "beat", i: k - 1, want: 1, was: 1 });
        evo.run.x = x;
        evo.happened({ type: "fail", i: k, want, was });
        return evo.why;
      };
      for (let i = 15; i < evo.levels.length; i++) {
        evo.play(i);
        evo.still();
        evo.run.course.stretches.forEach((s, k) => {
          for (let was = 1; was <= 5; was++)
            for (const x of [-1, 1])
              for (const before of [-1, 1]) {
                const want = s.or && x > 0 ? s.or : s.want;
                if (was === want) continue;
                const at = [k, was, x, before, want],
                  sentences = miss(at).split(". ").length;
                found[[!!s.or, was === s.want, was === s.or, was > want, sentences, before]] ??= [i, at];
              }
        });
      }
      return Object.values(found);
    });
    for (const [i, at] of forks) {
      await page.evaluate(([i, at]) => (evo.play(i), evo.still(), miss(at), evo.end("lost")), [i, at]);
      await see(`level ${i + 1}, lost at obstacle, age, side, side before, age wanted: ${at}`);
    }
    for (const [i, hearts] of [
      [0, 1],
      [0, 2],
      [0, 3],
      [2, 2],
      [levels - 1, 3],
    ]) {
      await page.evaluate(([i, hearts]) => (evo.play(i), (evo.run.hearts = hearts), evo.end("won")), [i, hearts]);
      await see(`level ${i + 1}, won with ${hearts} hearts`);
    }
    await page.evaluate(() => {
      evo.save.done = Object.fromEntries(evo.levels.slice(0, 15).map((_, i) => [i, 2]));
      evo.menu();
    });
    await see("the menu, the old levels done");
    await page.evaluate(() => evo.list());
    await see("the list of levels");
  },
  "the-long-net": async (page, see) => {
    await page.waitForFunction(() => longnet.loaded);
    await page.evaluate(() => {
      longnet.clock.own = true;
      const RIVER = ["net", "mate", "ice"];
      /* in the middle of a day, so that neither its tip nor the word about dragging is in the way */
      window.later = (id, { own = [], ...now } = {}) => {
        const day = longnet.days.find((d) => d.id === id);
        longnet.begin(id, { id, t: 30, cash: 0, fish: day.fish, soup: day.soup, own });
        for (let i = 0; i < 30; i++) longnet.tick(0.1);
        for (const [k, v] of Object.entries(now)) Object.assign(longnet.camp[k], v);
        longnet.tick(0.001);
        /* the price on the sign is painted */
        longnet.draw(0.001);
      };
      /* something happens, as if the camp had said it */
      window.happens = (e) => {
        later("seal", { own: RIVER });
        const ev = [];
        ev[Symbol.iterator] = function* () {
          yield { x: 0, z: 0, ...e };
        };
        longnet.camp.ev = ev;
        longnet.tick(0.001);
        longnet.camp.ev = [];
      };
      window.swims = (id, more = () => {}) => {
        later(id, { you: { x: -5, z: 0.35 } });
        longnet.tick(0.01);
        more(longnet.camp);
        longnet.tick(0.001);
      };
      window.won = (id, t) => {
        longnet.start(id, true);
        Object.assign(longnet.camp, { t, won: true, best: 84 });
        longnet.tick(0.01);
      };
      window.card = () => {
        for (let i = 0; i < 90; i++) longnet.tick(0.1);
      };
    });
    /* every caption of the ad, and what comes after it */
    for (const [what, change] of [
      ["the crowd", { t: 0.5 }],
      ["one net", { t: 2 }],
      ["the fish", { t: 2, long: 1 }],
      ["the wrong way", { t: 2, long: 6 }],
      ["the fall", { t: 2, fell: 0.1 }],
    ]) {
      await page.evaluate((change) => {
        longnet.startAd();
        const { long, ...rest } = change,
          { camp } = longnet;
        if (long) {
          /* at the left post the net comes along */
          Object.assign(camp.you, { x: -5, z: 0.35 });
          longnet.tick(0.01);
          Object.defineProperty(camp.net, "long", { get: () => long, set() {} });
        }
        Object.assign(camp, rest);
        longnet.tick(0.001);
      }, change);
      await see(`the ad, ${what}`);
    }
    await page.evaluate(() => ((longnet.camp.fell = 2.7), longnet.tick(0.01)));
    await see("the ad, the end");
    await page.evaluate(() => (document.getElementById("wait").hidden = false));
    await see("one moment");
    await page.evaluate(() => (document.getElementById("wait").hidden = true));

    /* every day: how it begins, its tip, the pause, and the card with three stars */
    for (const id of await page.evaluate(() => longnet.days.map((d) => d.id))) {
      await page.evaluate((id) => (longnet.start(id, true), longnet.draw(0.001)), id);
      await see(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      await page.evaluate((id) => won(id, 20), id);
      if (id === "last") await see("the feast");
      await page.evaluate(() => card());
      await see(`${id}, well done`);
    }
    for (const [stars, k] of [
      [2, 0],
      [1, 1],
    ])
      for (const id of ["first", "last"]) {
        await page.evaluate(
          ([id, k]) => (won(id, longnet.days.find((d) => d.id === id).stars[k] + 1), card()),
          [id, k],
        );
        await see(`${id}, ${stars} of three stars`);
      }

    await page.evaluate(() => longnet.begin("rope", { id: "rope", t: 30, cash: 5, fish: 60, soup: 0, own: [] }));
    await see("on with the same day");
    /* what there is to do, one after the other */
    for (const [what, id, state] of [
      ["the net", "rope", {}],
      ["the catch comes", "rope", { net: { mode: "haul" } }],
      ["pick up", "rope", { pile: { n: 12 } }],
      ["to the counter", "rope", { arms: { n: 12 } }],
      ["they pay", "rope", { cash: { n: 3, air: 3 } }],
      ["the money", "rope", { money: 90 }],
      ["to the pot", "seal", { arms: { n: 12 } }],
      ["take the bowls", "seal", { table: { n: 10 } }],
      ["the soup", "seal", { bowls: { n: 3 } }],
      ["enough", "seal", { mate: { on: true }, pile: { n: 999 }, pot: { n: 999 } }],
    ]) {
      await page.evaluate(
        ([id, { money, ...state }]) => {
          later(id);
          const c = longnet.camp;
          for (const [k, v] of Object.entries(state)) Object.assign(c[k], v);
          if (money) c.fish.money.n = money;
          longnet.tick(0.0001);
        },
        [id, state],
      );
      await see(`to do: ${what}`);
    }
    await page.evaluate(() => swims("rope"));
    await see("with the net: out");
    await page.evaluate(() => swims("rope", (c) => (c.net.leg = 2)));
    await see("with the net: a good loop");
    await page.evaluate(() => swims("rope", (c) => Object.defineProperty(c.net, "tight", { get: () => 1, set() {} })));
    await see("with the net: all of it is out");
    for (const [what, id, list] of [
      ["a stone", "stones", "stones"],
      ["the seal", "seal", "seals"],
    ]) {
      await page.evaluate(
        ([id, list]) => swims(id, (c) => Object.defineProperty(c[list][0], "hit", { get: () => true, set() {} })),
        [id, list],
      );
      await see(`with the net: ${what} in it`);
    }
    /* every sign, and what it brings */
    for (const [what, id] of await page.evaluate(() => longnet.days.flatMap((d) => d.signs.map(([w]) => [w, d.id])))) {
      await page.evaluate((id) => later(id, { cash: { n: 600 } }), id);
      await see(`the sign: ${what}`);
      await page.evaluate((what) => happens({ e: "bought", what }), what);
      await see(`bought: ${what}`);
    }
    for (const [what, e] of [
      ["a catch", { e: "close", n: 42 }],
      ["nothing in the net", { e: "close", n: 0 }],
      ["a stone", { e: "close", n: 21, hung: true }],
      ["the seal", { e: "close", n: 28, ate: 14 }],
      ["the net is back", { e: "home" }],
      ["a full pile", { e: "full", n: 9 }],
      ["a big shoal", { e: "shoal" }],
    ]) {
      await page.evaluate((e) => happens(e), e);
      await see(`it happens: ${what}`);
    }
    /* the list of days: nothing played, some of it, one in the middle, everything */
    for (const [what, done, now] of [
      ["a new one", {}, null],
      ["some days", { first: 3, rope: 2, hands: 1 }, null],
      ["a day in the middle", { first: 3, rope: 2, hands: 1 }, "ice"],
      ["everything", null, null],
    ]) {
      await page.evaluate(
        ([done, now]) => {
          longnet.save.done = done ?? Object.fromEntries(longnet.days.map((d) => [d.id, 3]));
          longnet.save.now = now && { id: now, t: 30, cash: 5, fish: 60, soup: 0, own: [] };
          longnet.start("first", true);
          longnet.save.now = now && { id: now, t: 30, cash: 5, fish: 60, soup: 0, own: [] };
          longnet.menu();
        },
        [done, now],
      );
      await see(`the menu: ${what}`);
    }
  },
  "small-fish-big-sea": async (page, see) => {
    await page.evaluate(() => {
      window.ticks = (n, dt = 0.05) => {
        for (let i = 0; i < n; i++) reef.tick(dt);
      };
      /* in the sea, moving, and nobody can hurt you unless a step says so */
      window.swim = (id, more = {}) => {
        reef.start(id);
        reef.pull = [0.1, 0];
        ticks(1, 0.02);
        reef.pull = [0, 0];
        return Object.assign(reef.s, { safe: 99 }, more);
      };
      window.foe = () => reef.s.plan.hunters.A;
      /* the card comes a moment after the end */
      window.end = () => {
        for (let i = 0; i < 90 && reef.mode === "play"; i++) reef.tick(0.05);
      };
      window.eat = (id, more = {}) => {
        const s = swim(id),
          f = s.fish.find((f) => f.boss);
        Object.assign(s, { size: foe() + 1, x: f.x, y: f.y }, more);
        ticks(1, 0.02);
        end();
      };
      window.pearl = () => {
        const { s } = reef;
        Object.assign(s, { x: s.pearl.x, y: s.pearl.y });
        ticks(1, 0.02);
      };
      /* the first sea with one of these in it */
      window.seaWith = (kind) =>
        reef.ids.find((id) => {
          const s = swim(id);
          return kind === "net" ? s.plan.nets : s.fish.some((f) => f.kind === kind);
        });
      /* right in front of it, or in the net */
      window.touch = (kind, more = {}, id = seaWith(kind)) => {
        const s = swim(id);
        Object.assign(s, { size: kind === "hunter" ? 1 : 3, safe: 0 }, more);
        const f = s.fish.find((f) => f.kind === kind),
          net = s.plan.nets?.[0];
        for (let n = 0; n < 400 && !s.over && !s.safe; n++) {
          if (kind === "net") Object.assign(s, { x: net[0] + (n % 40) / 4, y: (net[2] + net[3]) / 2 });
          else Object.assign(s, { x: f.x + Math.cos(f.a) * 0.3, y: f.y + Math.sin(f.a) * 0.3 });
          reef.tick(0.02);
        }
      };
    });

    /* every caption of the ad */
    await page.evaluate(() => (reef.menu(), document.getElementById("watch").click(), ticks(2)));
    await see("the ad, the first caption");
    for (const what of ["second", "third", "fourth"]) {
      await page.evaluate(() => {
        const cap = document.getElementById("cap"),
          was = cap.textContent;
        for (let i = 0; i < 200 && cap.textContent === was; i++) reef.tick(0.05);
      });
      await see(`the ad, the ${what} caption`);
    }
    await page.evaluate(() => {
      for (let i = 0; i < 200 && reef.mode === "ad"; i++) reef.tick(0.05);
    });
    await see("the ad, the end");

    /* every sea: what is said first, its pause, when you are the bigger one, and lunch */
    const ids = await page.evaluate(() => reef.ids);
    for (const id of ids) {
      await page.evaluate((id) => (reef.start(id), ticks(2)), id);
      await see(`${id}, the start`);
      await page.evaluate(() => goBack());
      await see(`${id}, the pause`);
      await page.evaluate((id) => {
        const s = swim(id);
        Object.assign(s, { size: foe(), food: 999 });
        /* where there is room to grow */
        const f = s.fish.find((f) => f.boss);
        for (const [x, y] of f.ends) {
          if (s.size > foe()) break;
          Object.assign(s, { x, y, safe: 99 });
          ticks(1, 0.02);
        }
      }, id);
      await see(`${id}, bigger than the big one`);
      await page.evaluate((id) => eat(id), id);
      await see(`${id}, lunch`);
    }

    /* what is said on the way */
    await page.evaluate(() => {
      const s = swim(reef.ids[2], { food: 6 });
      ticks(1, 0.02);
      s.food = 0;
      ticks(3);
    });
    await see("bigger");
    await page.evaluate(() => {
      const s = swim(reef.ids[2]);
      pearl();
      ticks(3);
      s.pearl.got = true;
    });
    await see("the pearl");
    await page.evaluate(() => {
      for (const id of reef.ids.slice(15)) {
        const s = swim(id);
        if (foe() < 4 || !/[kTU]/.test(s.plan.map.join(""))) continue;
        const f = s.fish.find((f) => f.boss);
        Object.assign(s, { size: 3, food: 22, x: f.x, y: f.y });
        ticks(1, 0.02);
        if (s.size === 4) break;
      }
    });
    await see("too big to hide");
    await page.evaluate(() => {
      const { map } = swim(reef.ids[1]).plan,
        s = reef.s;
      for (let y = 0; y < s.h && !s.tight; y++)
        for (let x = 0; x < s.w && !s.tight; x++) {
          if (map[y][x] === "#") continue;
          Object.assign(s, { size: 2, food: 12, x: x + 0.5, y: y + 0.5 });
          ticks(1, 0.02);
        }
    });
    await see("too narrow to grow");
    await page.evaluate(() => {
      const s = swim(seaWith("shark"), { size: 1 }),
        f = s.fish.find((f) => f.kind === "shark");
      for (let n = 0; n < 48 && f.mood === "sleep"; n++) {
        const a = (n * Math.PI) / 8,
          far = 2 + Math.floor(n / 16) / 2;
        Object.assign(s, { x: f.x + Math.cos(a) * far, y: f.y + Math.sin(a) * far, vx: 4.3 });
        f.leg = 0.34;
        reef.pull = [1, 0];
        ticks(1, 0.02);
      }
      reef.pull = [0, 0];
    });
    await see("somebody is awake");
    for (const bites of [0, 1, 2]) {
      await page.evaluate((bites) => touch("hunter", { bites, hearts: 3 }), bites);
      await see(`bitten ${bites + 1}`);
    }
    for (const kind of ["spike", "jelly", "net"]) {
      await page.evaluate((kind) => touch(kind), kind);
      await see(`hurt by the ${kind}`);
    }

    /* every card after the last heart: each way three times, smaller, or nearly as big as the big one */
    for (const kind of ["hunter", "jelly", "net"])
      for (const more of [0, 1, 2]) {
        await page.evaluate(
          ([kind, more]) => {
            /* going to another sea starts the counting again */
            if (!more) window.same = seaWith(kind);
            swim(same);
            touch(kind, { hearts: 1, size: kind === "hunter" ? 1 : foe() + 1 - (more % 2) }, same);
            end();
          },
          [kind, more],
        );
        await see(`lost by the ${kind}, ${more + 1}`);
      }

    /* the octopus and his ink: it gets dark, and somebody bumps into you there, or comes to look for you */
    await page.evaluate(() => {
      /* in a sea with an octopus, and no kelp */
      window.bare = reef.ids.find((id) => {
        const s = swim(id);
        return s.fish.some((f) => f.kind === "octopus") && !/k/.test(s.plan.map.join(""));
      });
      window.bitten = (mood, hearts) => {
        const { s } = reef,
          f = s.fish.find((f) => f.kind === "hunter");
        Object.assign(s, { size: 1, hearts, safe: 0, ink: [] });
        for (let n = 0; n < 200 && !s.over && !s.safe; n++) {
          if (mood) (Object.assign(f, { mood }), (s.ink = [{ x: f.x, y: f.y, t: 4 }]));
          else if (f.mood === "bleh") f.mood = "swim";
          Object.assign(s, { x: f.x + Math.cos(f.a) * 0.3, y: f.y + Math.sin(f.a) * 0.3 });
          reef.tick(0.02);
        }
      };
      const s = swim(bare),
        o = s.fish.find((f) => f.kind === "octopus");
      Object.assign(s, { x: o.x, y: o.y });
      ticks(6);
    });
    await see("dark");
    await page.evaluate(() => {
      swim(bare);
      bitten("", 3);
      reef.s.safe = 0;
      bitten("", 3);
    });
    await see("spat out again, where there is only ink");
    /* and where there is kelp: what is said changes from bite to bite in one try */
    await page.evaluate(() => {
      swim(reef.ids.find((id) => /k/.test(swim(id).plan.map.join("")) && reef.s.fish.some((f) => f.kind === "hunter")));
      bitten("", 3);
    });
    for (const n of [2, 3]) {
      await page.evaluate(() => bitten("", 3));
      await see(`spat out again, ${n}`);
    }
    for (const mood of ["hunt", "swim"]) {
      await page.evaluate((mood) => (swim(bare), bitten(mood, 3)), mood);
      await see(`bitten in the ink: ${mood}`);
      await page.evaluate((mood) => (swim(bare), bitten(mood, 1), end()), mood);
      await see(`lost in the ink: ${mood}`);
    }
    await page.evaluate(() => {
      const id = reef.ids[0];
      for (let n = 0; n < 3; n++) (swim(id), (reef.s.over = "lost"), end());
      reef.start(id);
      ticks(2);
    });
    await see("two hearts more");

    /* the stars: with the pearl and a bite, and what there was on another day */
    await page.evaluate(() => {
      for (const k of ["done", "whole", "pearl"]) for (const id in reef.save[k]) delete reef.save[k][id];
      const id = reef.ids[3],
        s = swim(id);
      pearl();
      const f = s.fish.find((f) => f.boss);
      Object.assign(s, { bites: 1, size: foe() + 1, x: f.x, y: f.y });
      ticks(1, 0.02);
      end();
    });
    await see("the pearl, and a bite");
    await page.evaluate(() => eat(reef.ids[3]));
    await see("no bite, and the pearl before");
    await page.evaluate(() => eat(reef.ids[3], { bites: 1 }));
    await see("both on another day");
    await page.evaluate(() => {
      for (const id of reef.ids) reef.save.done[id] = 1;
      eat(reef.ids.at(-1));
    });
    await see("the last sea");

    /* the sea of the day: everybody who can be lunch there */
    await page.evaluate(() => {
      const Real = Date;
      window.days = 0;
      window.Date = class extends Real {
        constructor(...a) {
          super(...(a.length ? a : [Real.UTC(2030, 0, 1 + days, 12)]));
        }
      };
      reef.save.today = { day: 0, row: 0 };
    });
    const met = new Set();
    for (let n = 0; n < 200 && met.size < 12; n++) {
      const who = await page.evaluate((n) => {
        days = n;
        reef.menu();
        reef.start("today");
        return reef.s.plan.foe;
      }, n);
      if (met.has(who)) continue;
      met.add(who);
      if (met.size === 1) {
        await see("the sea of the day, the start");
        await page.evaluate(() => goBack());
        await see("the sea of the day, the pause");
      }
      await page.evaluate(() => eat("today"));
      await see(`the sea of the day, ${who}`);
    }
    await page.evaluate(() => {
      for (let n = 0; n < 200; n++) {
        days = n;
        reef.menu();
        reef.start("today");
        if (reef.s.fish.some((f) => f.kind === "urchin")) break;
      }
      goBack();
    });
    await see("the sea of the day, the pause with urchins");
    await page.evaluate(() => touch("urchin", {}, "today"));
    await see("hurt by the urchin");
    for (const [what, back, row] of [
      ["won, the first day", 0, 1],
      ["won, the third day", 0, 3],
      ["to be won, after one day", 1, 1],
      ["to be won, after four days", 1, 4],
      ["the same for everybody", 9, 4],
    ]) {
      await page.evaluate(
        ([back, row]) => {
          eat("today");
          const { day } = reef.save.today;
          reef.save.today = { day: day - back, row };
          reef.menu();
        },
        [back, row],
      );
      await see(`the menu, today ${what}`);
    }
    await page.evaluate(() => {
      reef.save.today = { day: 0, row: 0 };
      reef.menu();
      reef.start("today");
      eat("today");
      days++;
      reef.menu();
      eat("today");
    });
    await see("the sea of the day, two days in a row");

    /* the menu: new, in the middle, before the seas that came later, and all done */
    for (const [what, n] of [
      ["nothing done", 0],
      ["four done", 4],
      ["new seas", 15],
      ["all done", 25],
    ]) {
      await page.evaluate((n) => {
        for (const id of reef.ids) delete reef.save.done[id];
        reef.ids.slice(0, n).forEach((id, i) => (reef.save.done[id] = 1 + (i % 3)));
        reef.menu();
      }, n);
      await see(`the menu, ${what}`);
    }
  },
  "something-is-wrong": async (page, show) => {
    /* the line under the picture has a box of its own height, and what is too much lies behind the buttons */
    const see = async (step, ...more) => {
      await show(step, ...more);
      const over = await page.evaluate(() => {
        const e = document.querySelector("#say");
        return e.checkVisibility() && e.scrollHeight > e.clientHeight + 4 ? e.textContent : "";
      });
      if (over) throw new Error(`${step}: "${over}" is too high for its box`);
    };
    await page.evaluate(() => {
      const $ = (id) => document.getElementById(id),
        said = new Set(),
        /* a sentence that was not said before, whatever the numbers in it */
        fresh = (text = $("say").textContent) => {
          const all = text
            .replace(/[\d۰-۹]+/g, "#")
            .split(/(?<=[.?!⟧])\s+/)
            .filter((q) => !said.has(q));
          all.forEach((q) => said.add(q));
          return all.length > 0;
        },
        tick = (s) => {
          for (let i = 0; i < s * 5; i++) wrong.tick(0.2);
        },
        room = (i) => {
          if (wrong.at !== i) document.querySelector(`#rooms [data-r="${i}"]`).click();
          tick(0.4);
        },
        tap = (x, y) => {
          const [clientX, clientY] = wrong.xy(x, y);
          $("cv").dispatchEvent(new PointerEvent("pointerdown", { clientX, clientY, bubbles: true }));
        },
        /* in the middle of that part of it that is in the picture */
        find = ({ at: [{ room: i, box }] }) => {
          room(i);
          const mid = (a, b, end) => (Math.max(0, a) + Math.min(end, a + b)) / 2;
          tap(mid(box[0], box[2], 360), mid(box[1], box[3], 480));
        },
        all = () => {
          for (const f of wrong.left) find(f);
        },
        done = () => {
          all();
          if (!$("done").hidden) $("done").click();
          tick(2.6);
        },
        /* three times beside it: the room is another one then */
        lose = () => {
          for (let i = 0; i < 3; i++) miss(0);
          tick(1.4);
        };
      /* the same every time. The sounds ask for a chance, too */
      let seed = 7;
      const chance = (n) => Math.floor(((seed = (seed * 48271) % 2147483647) / 2147483647) * n);
      Math.random = () => 0.3;
      const miss = (x0) => {
        for (let k = 0; k < 200; k++) {
          const x = x0 + chance(360 - x0),
            y = chance(480);
          if (
            !wrong.pic.wrong.some((f) =>
              f.at.some(
                ({ room: i, box: b }) =>
                  i === wrong.at && x > b[0] - 10 && y > b[1] - 10 && x < b[0] + b[2] + 10 && y < b[1] + b[3] + 10,
              ),
            )
          )
            return tap(x, y);
        }
      };
      Object.assign(window, { tickOn: tick, done, all, lose });
      window.talk = (function* () {
        for (const l of wrong.levels) {
          wrong.start(l.id);
          tick(0.6);
          if (fresh($("say").textContent + $("rooms").textContent)) yield `${l.id}, new`;
          $("home").click();
          if (fresh($("card").textContent)) yield `${l.id}, the pause`;
          $("on").click();
          done();
          yield `${l.id}, done`;
          wrong.start(l.id);
          tick(0.6);
          $("hint").click();
          done();
          if (fresh($("card").textContent)) yield `${l.id}, done with a hint`;
          wrong.start(l.id);
          for (let n = 0; n < 70; n++) {
            tick(0.6);
            if (fresh()) yield `${l.id}, ${n}, again`;
            const rooms = wrong.pic.rooms.length;
            /* a hint, also for what is in another room */
            room(chance(rooms));
            $("hint").click();
            if (fresh()) yield `${l.id}, ${n}, a hint`;
            if (!$("done").hidden && n % 4 === 0) {
              $("done").click();
              if (fresh()) yield `${l.id}, ${n}, that is all`;
              tick(0.4);
              if (wrong.mode !== "play" || wrong.busy) {
                tick(2);
                wrong.start(l.id);
                continue;
              }
            }
            /* what was not explained yet */
            for (const f of wrong.left) {
              if (said.has(f.why)) continue;
              said.add(f.why);
              find(f);
              fresh();
              yield `${l.id}, ${n}, found`;
              if (wrong.busy) break;
              if (wrong.left.length && !$("done").hidden) {
                $("done").click();
                if (fresh()) yield `${l.id}, ${n}, that is not all`;
                if (wrong.busy) break;
              }
              find(f);
              if (fresh()) yield `${l.id}, ${n}, found again`;
            }
            /* all of it is found, and it is not said yet that this is all */
            if (!wrong.left.length && !$("done").hidden) {
              $("hint").click();
              if (fresh()) yield `${l.id}, ${n}, nothing more`;
            }
            if (wrong.busy) {
              tick(2.6);
              wrong.start(l.id);
              continue;
            }
            for (let i = 0; i < 3 && !wrong.busy; i++) {
              room(chance(rooms));
              miss(0);
              if (fresh()) yield `${l.id}, ${n}, something else`;
            }
            tick(1.4);
            if (fresh()) yield `${l.id}, ${n}, lost`;
            $("next").click();
          }
        }
      })();
    });
    for (;;) {
      const step = await page.evaluate(() => talk.next().value);
      if (!step) break;
      await see(step);
    }
    /* the long night: nothing, one room, more, and a better night before */
    for (const [n, best] of [
      [0, 0],
      [1, 0],
      [6, 3],
      [2, 9],
    ]) {
      await page.evaluate((best) => {
        wrong.save.night = best;
        wrong.start("night");
        tickOn(0.6);
      }, best);
      await see(`the night, best ${best}`);
      for (let i = 0; i < n; i++) {
        await page.evaluate(() => done());
        await see(`the night, ${i + 1} of ${n}`);
      }
      if (!n) {
        await page.evaluate(() => document.getElementById("home").click());
        await see("the night, the pause");
        await page.evaluate(() => document.getElementById("on").click());
      }
      await page.evaluate(() => lose());
      await see(`the night, lost after ${n}`);
      await page.evaluate(() => document.getElementById("next").click());
      await see(`the morning after ${n}, best ${best}`);
    }
    /* today, for the first time and after some days in a row */
    const day = await page.evaluate(() => {
      wrong.start("today");
      tickOn(0.6);
      return wrong.save.today.day;
    });
    await see(`today, ${day}`);
    await page.evaluate(() => done());
    const now = await page.evaluate(() => wrong.save.today.day);
    await see("today, done");
    for (const [ago, stars, row] of [
      [1, 2, 4],
      [0, 1, 1],
      [0, 3, 1],
      [0, 1, 3],
      [0, 2, 3],
      [1, 1, 1],
      [9, 3, 2],
    ]) {
      await page.evaluate((t) => ((wrong.save.today = t), wrong.menu()), { day: now - ago, stars, row });
      await see(`the menu, ${ago} days ago, ${stars} stars, ${row} in a row`);
      if (row !== 4) continue;
      await page.evaluate(() => (wrong.start("today"), tickOn(0.6), done()));
      await see("today, the fifth in a row");
    }
    for (const [night, n] of [
      [0, 0],
      [1, 36],
      [7, 48],
    ]) {
      await page.evaluate(
        ([night, n]) => {
          wrong.save.night = night;
          wrong.save.done = Object.fromEntries(wrong.levels.slice(0, n).map((l) => [l.id, 3]));
          wrong.menu();
        },
        [night, n],
      );
      await see(`the menu, ${n} rooms done, best night ${night}`);
    }
    /* the fake ad */
    await page.evaluate(() => document.getElementById("watch").click());
    for (let i = 0; i < 11; i++) {
      await see(`the ad, ${i + 1}`);
      await page.evaluate(() => tickOn(1));
    }
  },
  "the-barber": async (page, see) => {
    await page.evaluate(() => {
      const $ = (id) => document.getElementById(id),
        said = new Set(),
        /* a sentence that was not said before, whatever the numbers in it */
        fresh = (text = $("say").textContent) => {
          const key = text.replace(/[\d۰-۹½]+/g, "#");
          return !said.has(key) && !!said.add(key);
        },
        tick = (s) => {
          for (let i = 0; i < s * 2; i++) barber.tick(0.5, false);
        },
        point = (kind, x, y) => {
          const [clientX, clientY] = barber.xy(x, y);
          $("cv").dispatchEvent(new PointerEvent(kind, { clientX, clientY, pointerId: 1, bubbles: true }));
        },
        drag = ([x1, y1, x2, y2]) => {
          point("pointerdown", x1, y1);
          point("pointermove", x2, y2);
          point("pointerup", x2, y2);
        },
        tap = (x, y) => drag([x, y, x, y]),
        /* the comb goes through this part of the hair, that way */
        PULL = {
          "fringe left": [200, 130, 150, 130],
          "fringe right": [150, 130, 200, 130],
          "fringe back": [180, 160, 180, 110],
          "fringe down": [180, 110, 180, 160],
          "left back": [110, 190, 70, 180],
          "left down": [110, 160, 110, 220],
          "right back": [250, 190, 290, 180],
          "right down": [250, 160, 250, 220],
          "beard down": [180, 270, 180, 310],
        },
        pull = (zone, way) => {
          $("comb").click();
          drag(PULL[`${zone} ${way}`]);
        },
        cut = (line) => {
          $("scissors").click();
          drag(line);
        },
        water = () => {
          $("water").click();
          tick(1);
        },
        ask = () => {
          $("ask").click();
          $("card").querySelector("[data-q]")?.click();
          $("on").click();
        },
        /* what the light bulb would do next. off: so many fingers beside it */
        step = (off = 0) => {
          const s = barber.step;
          if (s.do === "wet") water();
          else if (s.do === "ask") ask();
          else if (s.do === "comb") pull(s.zone, s.way);
          else if (s.do === "cut") cut(s.line.map((v, i) => (i % 2 ? v + off * 25 : v)));
          else return false;
          return true;
        },
        uncut = (zone) => barber.head.locks.forEach((k) => k.zone === zone && (k.long = k.was)),
        finish = () => {
          $("done").click();
        },
        LINE = { fringe: [-52, 52], left: [-104, -50], right: [50, 104], beard: [-42, 42] },
        across = (zone, v) => {
          const [a, b] = LINE[zone],
            y = (zone === "beard" ? 240 : 100) + v * 25;
          cut([180 + a, y, 180 + b, y]);
        };
      /* the same every time. The sounds ask for a chance, too */
      let seed = 7;
      const chance = (n) => Math.floor(((seed = (seed * 48271) % 2147483647) / 2147483647) * n);
      Math.random = () => 0.3;
      /* the days that it was for, one after the other, until something is wrong */
      const days = function* (name) {
        for (let i = 0; i < 4 && barber.mode === "film"; i++) {
          tick(1.5);
          if (fresh()) yield `${name}, day ${i + 1}`;
          if (barber.mode === "film") tap(180, 180);
        }
      };
      window.talk = (function* () {
        for (const l of barber.levels) {
          /* nobody does anything. First of all: what was asked once stays asked */
          barber.start(l.id);
          finish();
          yield* days(`${l.id}, nothing`);
          /* the best way, with everything that can be looked at and asked */
          barber.start(l.id);
          yield `${l.id}, new`;
          for (let n = 0; n < l.people.length; n++) {
            fresh();
            yield `${l.id}, ${n}, sits down`;
            for (let i = 0; i < barber.level.people[barber.at].things.length; i++) {
              tap(barber.spots[i], 400);
              tick(1);
              yield `${l.id}, ${n}, thing ${i}`;
              tap(180, 180);
            }
            $("hint").click();
            yield `${l.id}, ${n}, the light bulb`;
            for (let k = 0; k < 14; k++) {
              $("hint").click();
              if (fresh()) yield `${l.id}, ${n}, a hint`;
              if (!step()) break;
              if (fresh()) yield `${l.id}, ${n}, after the hint`;
            }
            finish();
            /* she comes twice: first the day that the first visit was for */
            if (l.back && !n) {
              yield* days(`${l.id}, first`);
              tap(180, 180);
              tick(5);
            }
          }
          yield* days(l.id);
          yield `${l.id}, the end`;
          /* again, without a hint, and with all questions */
          barber.start(l.id);
          for (let n = 0; n < l.people.length; n++) {
            const asks = barber.level.people[barber.at].asks.length;
            if (asks) {
              $("ask").click();
              yield `${l.id}, ${n}, the questions`;
              for (let i = 0; i < asks; i++) {
                $("card").querySelector("[data-q]").click();
                yield `${l.id}, ${n}, question ${i}`;
              }
              $("on").click();
            }
            tap(322, 400);
            if (fresh()) yield `${l.id}, ${n}, the tea`;
            if (l.bench) tap(...barber.bench);
            else if (n < l.people.length - 1) {
              if (l.back) while (step());
              finish();
              if (l.back) {
                yield* days(`${l.id}, between`);
                tap(180, 180);
                tick(5);
              }
            }
          }
          $("home").click();
          if (fresh($("card").textContent)) yield `${l.id}, the pause`;
          $("on").click();
          /* everything that can go wrong: the same way, but not quite, and then anything at all */
          barber.start(l.id, true);
          for (let k = 0; k < 2 * Math.ceil(l.tea / 2) + 4; k++) {
            water();
            if (fresh($("sub").textContent)) yield `${l.id}, water again`;
          }
          while (step());
          finish();
          yield* days(`${l.id}, late`);
          if (fresh($("after").textContent)) yield `${l.id}, late, the end`;
          const HARM = [
            ...["fringe", "left", "right", "beard"].flatMap((zone) => [
              () => across(zone, 0.4),
              () => across(zone, 1.3),
              () => across(zone, 2.6),
              () => (pull(zone, "down"), across(zone, 0.4)),
              /* as if nobody had cut there */
              () => uncut(zone),
            ]),
            () => (across("left", 2), across("right", 2)),
            () => (uncut("fringe"), pull("fringe", "right")),
            () => pull("fringe", "back"),
            () => pull("fringe", "down"),
            () => pull("left", "down"),
            () => pull("right", "down"),
            () => pull("left", "back"),
            () => pull("right", "back"),
            () => cut([180, 130, 232, 130]),
            () => cut([180, 130, 128, 130]),
          ];
          for (let n = 0; n < HARM.length * l.people.length; n++) {
            barber.start(l.id, true);
            for (let p = 0; p < l.people.length; p++) {
              for (let k = 0; k < 14 && step(); k++);
              if (n % l.people.length === p) {
                if (!barber.head.wet) water();
                HARM[Math.floor(n / l.people.length)]();
                if (fresh()) yield `${l.id}, harm ${n}`;
              }
              finish();
              if (l.back && !p) {
                yield* days(`${l.id}, harm ${n}, first`);
                if (barber.mode === "over") break;
                tap(180, 180);
                tick(5);
              }
            }
            yield* days(`${l.id}, harm ${n}`);
          }
          for (let n = 0; n < 200; n++) {
            barber.start(l.id, true);
            for (let p = 0; p < l.people.length; p++) {
              const wild = chance(4);
              for (let k = 0; k < 9 && wild < 3; k++) {
                if (!step(chance(3) ? 0 : chance(9) - 4)) break;
                if (fresh()) yield `${l.id}, ${n}, a step`;
              }
              for (let k = wild ? chance(3) : 0; k > 0; k--) {
                const zone = ["fringe", "left", "right", "beard"][chance(4)],
                  what = chance(7);
                if (what === 0) water();
                else if (what === 1 && l.comb)
                  pull(
                    zone,
                    zone === "fringe"
                      ? ["left", "right", "back", "down"][chance(4)]
                      : zone === "beard"
                        ? "down"
                        : ["back", "down"][chance(2)],
                  );
                else across(zone, 0.5 + chance(70) / 10);
                if (fresh()) yield `${l.id}, ${n}, anything`;
              }
              $("hint").click();
              $("hint").click();
              if (fresh()) yield `${l.id}, ${n}, another hint`;
              if (fresh($("sub").textContent)) yield `${l.id}, ${n}, the tea cools`;
              finish();
              if (l.back && !p) {
                yield* days(`${l.id}, ${n}, first`);
                if (barber.mode === "over") break;
                tap(180, 180);
                tick(5);
              }
            }
            yield* days(`${l.id}, ${n}`);
            if (fresh($("after").textContent)) yield `${l.id}, ${n}, the end`;
          }
        }
      })();
    });
    for (;;) {
      const step = await page.evaluate(() => {
        const { value } = talk.next();
        /* the rounds are only played for what is said in them. What is looked at is drawn */
        barber.tick(0);
        return value;
      });
      if (!step) break;
      await see(step);
    }
    /* only tools, and hair that is not there */
    for (const id of ["scissors", "comb"]) {
      await page.evaluate((id) => (barber.start("b1"), document.getElementById(id).click()), id);
      await see(`the ${id}`);
    }
    for (const n of [0, 16, 28]) {
      await page.evaluate((n) => {
        barber.save.done = Object.fromEntries(barber.levels.slice(0, n).map((l) => [l.id, 3]));
        barber.menu();
      }, n);
      await see(`the menu, ${n} done`);
    }
    await page.evaluate(() => document.getElementById("watch").click());
    /* each shout stands there for about a second, and the ad runs on while it is looked at */
    for (let i = 0; i < 20; i++) {
      await see(`the ad, ${i + 1}`);
      await page.evaluate(() => {
        for (let k = 0; k < 5; k++) barber.tick(0.1);
      });
    }
  },
  "magicians-rings": async (page, show) => {
    /* what is said has a box of its own height */
    const see = async (step) => {
      await show(step);
      const over = await page.evaluate(() => {
        const e = document.querySelector("#say");
        return e.checkVisibility() && e.scrollHeight > e.clientHeight + 1 ? e.textContent : "";
      });
      if (over) throw new Error(`${step}: "${over}" is too high for its box`);
    };
    await page.evaluate(() => {
      const Real = Date,
        R = rings.rules,
        said = new Set(),
        press = (key) => dispatchEvent(new KeyboardEvent("keydown", { key })),
        turn = (ring, steps) => {
          press(`${ring + 1}`);
          for (const by of steps) press(by > 0 ? "ArrowRight" : "ArrowLeft");
        },
        fresh = () => !said.has(rings.said) && !!said.add(rings.said),
        /* one notch after the other, until everything stands as in `to` */
        steps = (ring, to) => {
          const seen = new Set([`${rings.s}`]);
          let level = [[rings.s.slice(), []]];
          while (level.length) {
            const next = [];
            for (const [s, way] of level)
              for (const by of [1, -1]) {
                const q = s.slice();
                if (!R.nudge(rings.table, q, ring, by) || seen.has(`${q}`)) continue;
                if (`${q}` === `${to}`) return [...way, by];
                seen.add(`${q}`);
                next.push([q, [...way, by]]);
              }
            level = next;
          }
          return [];
        };
      /* any day of the calendar, without waiting for it */
      window.later = 0;
      window.Date = class extends Real {
        constructor(...a) {
          super(...(a.length ? a : [Real.now() + later * 864e5]));
        }
      };
      window.press = press;
      window.turn = turn;
      /** To the end on the shortest way, or up to a turn. */
      window.solve = (most = Infinity) => {
        const did = [];
        for (let w = rings.way(); w?.turns.length && did.length < most; w = rings.way()) {
          const { ring, to } = w.turns[0];
          did.push([ring, steps(ring, to)]);
          turn(...did.at(-1));
        }
        return did;
      };
      /** A turn there and back again and again, so that it takes longer than it has to. */
      window.waste = (n) => {
        for (let i = 0; rings.turns < n && i < 200; i++)
          for (const by of [1, -1])
            if (
              rings.s[i % rings.s.length] !== R.GONE &&
              !R.bumps(rings.table, rings.s, i % rings.s.length, by).length
            ) {
              turn(i % rings.s.length, [by]);
              break;
            }
      };
      /* Every tangle on its way to the end. Before each turn every ring is touched, and turned to the left and to the right until it knocks.
         Whatever is said then that was not said before is looked at */
      window.talk = (function* () {
        for (const x of rings.shows) {
          rings.start(x.id);
          if (fresh()) yield x.id;
          press("Escape");
          yield `${x.id}, the pause`;
          press("Escape");
          rings.save.done = {};
          const way = solve();
          rings.tick(0.1);
          rings.tick(2);
          yield `${x.id}, apart`;
          for (let n = 0; n < way.length; n++)
            for (let i = 0; i < x.t.rings.length; i++)
              for (const by of [1, -1]) {
                rings.start(x.id);
                for (const q of way.slice(0, n)) turn(...q);
                if (rings.s[i] === R.GONE) break;
                press(`${i + 1}`);
                if (fresh()) yield `${x.id}, ${n} turns, touch ${i + 1}`;
                for (let k = 0; k < 24 && rings.s[i] !== R.GONE; k++) {
                  const was = `${rings.s}`;
                  press(by > 0 ? "ArrowRight" : "ArrowLeft");
                  if (fresh()) yield `${x.id}, ${n} turns, ring ${i + 1}, ${k} to the ${by > 0 ? "right" : "left"}`;
                  if (`${rings.s}` === was || rings.mode !== "play") break;
                }
                if (rings.mode !== "play") break;
                press("h");
                if (fresh()) yield `${x.id}, ${n} turns, a hint`;
                press("z");
                if (fresh()) yield `${x.id}, ${n} turns, one back`;
              }
        }
      })();
    });
    for (;;) {
      const step = await page.evaluate(() => talk.next().value);
      if (!step) break;
      await see(step);
    }
    /* a ring that is not touched knocks, because it comes along on the ribbon */
    for (const [id, ...way] of [
      ["fro", [0, [-1]], [2, [1]], [0, [1]]],
      ["pairs", [0, [-1]], [2, [1]], [1, [1]]],
    ]) {
      await page.evaluate(
        ([id, way]) => {
          rings.start(id);
          for (const q of way) turn(...q);
        },
        [id, way],
      );
      await see(`${id}, the one that comes along knocks`);
    }
    /* how well it went: more turns than three stars, or two, allow, and with help */
    for (const [name, turns, help] of [
      ["as few as can be", 0],
      ["a few more", 7],
      ["far too many", 12],
      ["with help", 0, true],
    ]) {
      await page.evaluate(
        ([turns, help]) => {
          rings.start("back");
          if (help) press("h");
          waste(turns);
        },
        [turns, help],
      );
      await see(`${name}, on the way`);
      await page.evaluate(() => (solve(), rings.tick(0.1)));
      await see(`${name}, all free`);
      await page.evaluate(() => rings.tick(2));
      await see(`${name}, the card`);
    }
    /* the tangle of the day: every day of the week, the first day and a row of them */
    for (let d = 0; d < 8; d++) {
      await page.evaluate((d) => {
        later = d;
        rings.menu();
      }, d);
      await see(`the menu, day ${d}`);
      await page.evaluate(() => rings.start("today"));
      await see(`the day ${d}`);
      await page.evaluate(() => (solve(), rings.tick(0.1), rings.tick(2)));
      await see(`the day ${d}, apart`);
      await page.evaluate(() => rings.menu());
      await see(`the menu, day ${d} done`);
    }
    /* the programme: new, in the middle, everything done but the last, and the end */
    for (const n of [0, 1, 12, 32, 33]) {
      await page.evaluate((n) => {
        rings.save.today = { day: 0, row: 0 };
        rings.save.done = Object.fromEntries(rings.shows.slice(0, n).map((x, i) => [x.id, 1 + (i % 3)]));
        rings.menu();
      }, n);
      await see(`the menu, ${n} done`);
      if (n < 32) continue;
      await page.evaluate(() => {
        rings.start(rings.shows.at(-1).id);
        solve();
        rings.tick(0.1);
        rings.tick(2);
      });
      await see(`the last one, ${n} done before`);
    }
    /* the fake ad */
    await page.evaluate(() => {
      rings.menu();
      document.getElementById("watch").click();
    });
    for (let i = 0; i < 6; i++) {
      await see(`the ad, ${i + 1}`);
      await page.evaluate(() => {
        for (let k = 0; k < 50; k++) rings.tick(0.05, k === 49);
      });
    }
  },
  "the-mending-shop": async (page, see) => {
    await page.evaluate(() => {
      const Real = Date,
        said = new Set(),
        fresh = () => !said.has(mend.said) && !!said.add(mend.said);
      /* any day of the calendar, without waiting for it */
      window.later = 0;
      window.Date = class extends Real {
        constructor(...a) {
          super(...(a.length ? a : [Real.now() + later * 864e5]));
        }
      };
      /** One hand after the other, until everything is mended. Then the card. */
      window.solve = () => {
        for (let n = 0; n < 400 && mend.mode === "play"; n++) {
          const q = mend.bench.next();
          if (q)
            for (let k = 0; k < (q.taps || 1); k++) {
              mend.bench.down(...q.from, false);
              if (!q.taps) mend.bench.move(...q.to);
              mend.bench.up(false);
            }
          mend.tick(0.3);
        }
        for (let n = 0; n < 12 && mend.mode === "mended"; n++) mend.tick(0.3);
      };
      /* Every thing: what is said with it, what the shop explains, the pause, and the card. For windows and machines something is also laid
         down wrong, here and there, until there is nothing new to say about it */
      window.talk = (function* () {
        const ids = mend.things.map((x) => x.id);
        for (const id of ids) {
          mend.start(id);
          mend.tick(0.1);
          yield `${id}, new`;
          fresh();
          mend.tick(5.1);
          if (fresh()) yield `${id}, explained`;
          goBack();
          yield `${id}, the pause`;
          goBack();
          if (mend.thing.job.kind !== "dish") {
            let r = 7;
            const dice = () => (r = (r * 48271) % 2147483647) / 2147483647,
              /* where something has stayed: there are the pins and the panes */
              spots = [],
              tray = `${mend.bench.items()}`;
            /* two arrows are both wrong only with few wheels on the table, so there it often begins anew */
            const two = !!mend.thing.job.also;
            for (let n = 0; n < (two ? 1500 : 400) && mend.mode === "play"; n++) {
              if (two && n > 200 && n % 3 === 0) mend.start(id);
              const l = mend.bench.items(),
                from = l[Math.floor(dice() * l.length)];
              if (!from || !mend.bench.down(...from, false)) continue;
              const known = spots.length > 2 && dice() < 0.8 && spots[Math.floor(dice() * spots.length)];
              mend.bench.move(...(known || [dice() * innerWidth, 110 + dice() * (innerHeight - 110)]));
              mend.bench.up(false);
              /* it slides to its place only in a picture */
              mend.tick(0.6);
              for (const q of mend.bench.items())
                if (!tray.includes(`${q}`) && !spots.some((o) => `${o}` === `${q}`)) spots.push(q);
              if (mend.mode === "play" && fresh()) yield `${id}, wrong, ${n}`;
            }
            mend.start(id);
          }
          solve();
          if (mend.mode === "noon") {
            mend.tick(3);
            yield `${id}, the whole village`;
            goBack();
          }
          yield `${id}, mended`;
          /* and what happens in the evening, if it was the last one of a chapter */
          document.getElementById("nx")?.click();
          if (mend.mode === "over") yield `${id}, the evening`;
        }
      })();
    });
    for (;;) {
      const step = await page.evaluate(() => talk.next().value);
      if (!step) break;
      await see(step);
    }
    await page.evaluate(() => mend.menu());
    await see("the shelf, everything mended");
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
    await see("the shelf, every evening");
    /* the two large scenes, when something is still broken */
    for (const id of ["f6", "h6"]) {
      await page.evaluate((id) => {
        mend.save.done = { b1: 1 };
        mend.start(id);
        solve();
        mend.tick(3);
        goBack();
      }, id);
      await see(`${id}, and something is still broken`);
    }
    /* the thing of the day, until every name and everybody at the door was there */
    await page.evaluate(() => {
      const seen = new Set();
      window.days = (function* () {
        for (let d = 0; d < 400; d++) {
          const x = mend.todayOf(Math.floor(Date.now() / 864e5) + d),
            news = [x.name, x.before, x.after].filter((w) => !seen.has(w));
          if (d > 2 && !news.length) continue;
          for (const w of news) seen.add(w);
          later = d;
          /* a new day begins in the menu */
          mend.menu();
          mend.start("today");
          mend.tick(0.1);
          yield `the day ${d}, ${x.job.kind}`;
          solve();
          yield `the day ${d}, mended`;
          if (d > 2) continue;
          mend.menu();
          yield `the shelf, day ${d} done`;
          later++;
          mend.menu();
          yield `the shelf, the day after ${d}`;
        }
      })();
    });
    for (;;) {
      const step = await page.evaluate(() => days.next().value);
      if (!step) break;
      await see(step);
    }
    /* the shelf: new, in the middle, and when somebody from the other bank is at the door */
    for (const n of [0, 1, 12, 36]) {
      await page.evaluate((n) => {
        mend.save.today = { day: 0, row: 0 };
        mend.save.done = Object.fromEntries(mend.things.slice(0, n).map((x) => [x.id, 1]));
        mend.menu();
      }, n);
      await see(`the shelf, ${n} mended`);
    }
    /* the fake ad */
    await page.evaluate(() => {
      document.getElementById("watch").click();
    });
    for (let i = 0; i < 11; i++) {
      await see(`the ad, ${i + 1}`);
      await page.evaluate(() => {
        for (let k = 0; k < 25; k++) mend.tick(0.05);
      });
    }
  },
  "under-the-sand": async (page, see) => {
    await page.evaluate(() => {
      const r = sand.rules;
      /* a map in which everybody listed is out of the sand, next to you, with the job they are good at */
      window.begin = (id, { up = 99, jobs = true, clear = true } = {}) => {
        sand.start(id);
        const w = sand.world;
        if (clear) w.sand.fill(0);
        w.men.slice(0, up).forEach((m, i) => {
          Object.assign(m, { state: "up", x: w.you.x - 1 + (i % 3), y: w.you.y + 0.1 });
          if (jobs && m.folk.good !== "sniff") r.give(w, m.id, m.folk.good);
        });
        sand.tick(0.001);
        return w;
      };
      /* one step of the rules, with what happened in it */
      window.step = (...events) => {
        sand.world.events.push(...events);
        sand.walk(0, 0.4);
        sand.tick(0.05);
        sand.walk(0, 0);
        sand.tick(0.001);
      };
      window.gateOf = (w = sand.world) => w.places.find((p) => p.site.what === "gate");
      window.at = (x, y) => {
        Object.assign(sand.world.you, { x, y });
        for (let i = 0; i < 40; i++) sand.tick(0.001);
        /* the camera is there at once */
        dispatchEvent(new Event("resize"));
        sand.tick(0.001);
      };
      window.spot = (x, y) => {
        const v = sand.view;
        return [v.w / 2 + (x - v.x) * v.k, v.h / 2 + (y - v.y) * v.k];
      };
    });
    const tap = async (f) => page.touchscreen.tap(...(await page.evaluate(f))),
      pick = (id) => page.evaluate((id) => document.querySelector(`#crew [data-id="${id}"]`).click(), id);

    /* every caption of the ad */
    await page.evaluate(() => (sand.menu(), document.getElementById("watch").click()));
    for (const s of [1, 3, 5.4, 7.6]) {
      await page.evaluate((s) => {
        for (window.adAt = s === 1 ? 0 : adAt; adAt < s; adAt += 0.1) sand.tick(0.1);
      }, s);
      await see(`the ad, second ${s}`);
    }
    await page.evaluate(() => {
      for (let i = 0; i < 32; i++) sand.tick(0.1);
    });
    await see("the ad, the end");

    /* every map: how it begins, and its pause */
    for (const id of await page.evaluate(() => [...sand.maps.map((m) => m.id), "today"])) {
      await page.evaluate((id) => (sand.start(id), sand.tick(0.001), goBack()), id);
      await see(`${id}, pause`);
    }

    /* everybody: found, introduced, and asked again later */
    const folk = await page.evaluate(() => [
      ...new Map(sand.maps.flatMap((c) => c.people.map((p) => [p.name, [p.name, c.id, p.id]]))).values(),
    ]);
    for (const [name, map, id] of folk) {
      await page.evaluate(
        ([map, id]) => {
          const w = begin(map, { up: 0, clear: false }),
            m = w.men.find((m) => m.id === id);
          Object.assign(m, { state: "up", x: w.you.x + 1, y: w.you.y });
          step({ is: "found", who: id });
        },
        [map, id],
      );
      await see(`${name} is found`);
      await page.evaluate(() => {
        for (let i = 0; i < 9 && sand.mode !== "ask"; i++) sand.tick(0.1);
      });
      await see(`this is ${name}`);
      if (name === "Biscuit") continue;
      await page.evaluate(() => goBack());
      await see(`${name} has a job`);
      await pick(id);
      await see(`${name} is asked again`);
    }

    /* what there is to do, in every job */
    for (const [what, map, f] of [
      ["sand everywhere", "m2", "w.sand.fill(0); w.sand[w.men[0].c] = 2; w.saw = null"],
      ["a little sand", "m2", "w.sand[w.w * 2 + 8] = 0.3"],
      ["nothing", "m2", "w.places.forEach((p) => (p.done = true))"],
      ["one log", "m2", "w.saw.log = 1"],
      [
        "logs, and planks on the ground",
        "m2",
        "w.saw.log = 5; w.piles.set(w.men[0].c, { log: 2, plank: 3, stone: 0 })",
      ],
      ["planks to nail", "m2", "w.places[0].has.plank = 4"],
      ["a rock", "m11", ""],
      ["enough", "m2", "w.piles.set(w.men[0].c, { log: 99, plank: 0, stone: 0 })"],
    ]) {
      await page.evaluate(
        ([map, f]) => {
          new Function("w", f)(begin(map));
          sand.tick(0.001);
        },
        [map, f],
      );
      await pick(await page.evaluate(() => sand.world.men.find((m) => m.folk.good !== "sniff").id));
      await see(`to do: ${what}`);
    }
    await page.evaluate(() => {
      const w = begin("m2");
      w.men.forEach((m, i) => (i ? Object.assign(m, { goal: null, busy: false }) : Object.assign(m, { job: null })));
      sand.tick(0.001);
    });
    await see("one without a job, and the others wait");

    /* who stands on the plate */
    const plate = () => {
      const [x, y] = sand.rules.mid(sand.world, gateOf().spot);
      return spot(x, y);
    };
    for (const [what, map, f] of [
      ["the first gate", "m23", ""],
      ["with stones", "m25", ""],
      ["with one more stone", "m25", "gateOf(w).has.stone = gateOf(w).site.stone - 1"],
      ["with stones, and they come first", "m25", "w.first = gateOf(w).site.id"],
      ["nobody is there", "m23", "w.men.forEach((m) => (m.state = 'sand'))"],
      [
        "nobody gets there",
        "m25",
        "w.men.forEach((m, i) => { const c = w.men[i].c; w.sand.fill(9); w.sand[gateOf(w).spot] = 0; })",
      ],
      ["the dog gets there as little", "m24", "w.sand.fill(9); w.sand[gateOf(w).spot] = 0"],
      ["somebody is there", "m25", "r.post(w, w.men[1].id, gateOf(w).site.id)"],
      ["the dog is there", "m24", "r.post(w, w.men.find((m) => m.folk.good === 'sniff').id, gateOf(w).site.id)"],
    ]) {
      await page.evaluate(
        ([map, f]) => {
          const w = begin(map),
            [x, y] = sand.rules.mid(w, gateOf(w).spot);
          at(x + 1.3, y + 0.6);
          w.men.forEach((m, i) => Object.assign(m, { x: x + 1 + (i % 3) * 0.5, y: y + 1 }));
          new Function("w", "r", f)(w, sand.rules);
          sand.tick(0.001);
        },
        [map, f],
      );
      await tap(plate);
      await page.waitForFunction(() => sand.mode === "ask");
      await see(`the plate: ${what}`);
      if (!/is there$/.test(what) || what === "nobody is there") continue;
      await page.evaluate(() => goBack());
      await see(`${what}, the faces`);
      await page.evaluate(() => {
        const w = sand.world,
          m = w.men.find((m) => m.job === "stand");
        Object.assign(m, { x: w.you.x, y: w.you.y + 2 });
        sand.tick(0.001);
      });
      await tap(() => {
        const m = sand.world.men.find((m) => m.job === "stand");
        return spot(m.x, m.y - 0.6);
      });
      await page.waitForFunction(() => sand.asked);
      await see(`${what}, asked again`);
    }

    /* what is called out */
    for (const what of ["bridge", "ladder", "door", "tower", "well", "rock", "gate"]) {
      await page.evaluate((what) => {
        const c = sand.maps.find((c) => c.sites.some((s) => s.what === what)),
          p = begin(c.id).places.find((p) => p.site.what === what),
          [x, y] = sand.rules.mid(sand.world, p.cells[0]);
        at(x, y);
        p.done = true;
        step({ is: "built", site: p.site.id });
      }, what);
      await see(`built: ${what}`);
    }
    await page.evaluate(() => {
      const w = begin("m1", { up: 0 });
      step({ is: "show", what: "S", c: w.saw.c });
    });
    await see("the saw is found");
    await page.evaluate(() => {
      const { you } = begin("m1", { up: 0 });
      you.load.log = 8;
      step({ is: "move", good: "log", from: [you.x, you.y - 1], to: [you.x, you.y], you: true });
    });
    await see("no more fits");
    for (const [what, map] of [
      ["a bridge first", "m1"],
      ["a rock first", "m11"],
    ]) {
      await page.evaluate((map) => {
        const p = begin(map, { up: 9 }).places[0],
          [x, y] = sand.rules.mid(sand.world, p.cells[0]);
        sand.world.men.forEach((m) => Object.assign(m, { x: 1.5, y: sand.world.h - 1.5 }));
        at(x + 0.5, y + 3.5);
      }, map);
      await tap(() => {
        const l = sand.world.places[0].cells.map((c) => sand.rules.mid(sand.world, c)),
          mid = (i) => l.reduce((a, c) => a + c[i], 0) / l.length;
        return spot(mid(0), mid(1) - 0.6);
      });
      await page.waitForFunction(() => sand.world.first);
      await page.evaluate(() => sand.tick(0.001));
      await see(what);
    }
    await page.evaluate(() => {
      const w = begin("m17", { up: 0, clear: false });
      w.men.forEach((m, i) =>
        Object.assign(m, { state: "sand", c: sand.rules.cellAt(w, w.you.x - 1 + i, w.you.y - 2) }),
      );
      sand.tick(0.001);
    });
    await see("somebody calls from below");

    /* a word at the right moment */
    for (const [what, map, up, f] of [
      ["drag", "m1", 0, ""],
      ["logs and no saw", "m1", 1, "w.sand[w.saw.c] = 0.3; w.you.load.log = 2"],
      ["logs for the saw", "m1", 1, "w.you.load.log = 5"],
      ["planks", "m1", 1, "w.you.load.plank = 2"],
      ["nobody at the saw", "m1", 1, "w.men[0].job = 'dig'; w.saw.log = 3"],
      ["trunks", "m1", 1, "w.t = 13"],
      [
        "nothing to do",
        "m2",
        9,
        "w.t = 20; w.men.forEach((m) => Object.assign(m, { goal: null, busy: false, stood: 9 }))",
      ],
      [
        "a gate without a plate",
        "m23",
        0,
        "w.sand[gateOf(w).spot] = 0.3; at(...r.mid(w, gateOf(w).cells[0].valueOf() + w.w * 2))",
      ],
      ["a gate that is shut", "m23", 0, "at(...r.mid(w, gateOf(w).cells[0] + w.w * 2))"],
      ["you on the plate", "m23", 0, "gateOf(w).open = true; at(...r.mid(w, gateOf(w).spot))"],
      ["you on the plate, and somebody there", "m23", 2, "gateOf(w).open = true; at(...r.mid(w, gateOf(w).spot))"],
      [
        "behind the gate",
        "m23",
        2,
        "const g = gateOf(w); r.post(w, w.men[0].id, g.site.id); const [x, y] = r.mid(w, g.cells[0]); Object.assign(w.men[0], { x, y: y - 3 })",
      ],
      ["a rock, and too few", "m11", 1, "at(...r.mid(w, w.places.find((p) => p.site.folk).front[0]))"],
      [
        "a rock, and nobody builds",
        "m11",
        9,
        "w.men.forEach((m) => (m.job = 'dig')); at(...r.mid(w, w.places.find((p) => p.site.folk).front[0]))",
      ],
    ]) {
      await page.evaluate(
        ([map, up, f]) => {
          new Function("w", "r", f)(begin(map, { up }), sand.rules);
          sand.tick(0.001);
        },
        [map, up, f],
      );
      await see(`a word: ${what}`);
    }
    /* everything lies ready for a while, and nobody builds: alone, and with others */
    for (const what of ["bridge", "ladder", "door", "tower", "well"])
      for (const up of [0, 99]) {
        await page.evaluate(
          ([what, up]) => {
            const c = sand.maps.find(
                (c) => c.sites.some((s) => s.what === what) && !c.sites.some((s) => s.folk || s.what === "gate"),
              ),
              w = begin(c.id, { up }),
              { site, has } = w.places.find((p) => p.site.what === what);
            w.men.forEach((m) => (m.job = "dig"));
            Object.assign(has, { plank: site.plank ?? 0, stone: site.stone ?? 0 });
            sand.tick(0.001);
            w.t += 6;
            sand.tick(0.001);
          },
          [what, up],
        );
        await see(`a word: all is there for the ${what}, ${up ? "with others" : "alone"}`);
      }
    await page.evaluate(() => {
      const w = begin("m11"),
        p = w.places.find((p) => p.site.folk),
        [x, y] = sand.rules.mid(w, p.cells[0]);
      w.men.forEach((m) => Object.assign(m, { job: "build", x: 1.5, y: w.h - 1.5 }));
      at(x + 0.5, y + 4);
    });
    await tap(() => {
      const l = sand.world.places.find((p) => p.site.folk).cells.map((c) => sand.rules.mid(sand.world, c)),
        mid = (i) => l.reduce((a, c) => a + c[i], 0) / l.length;
      return spot(mid(0), mid(1) - 0.6);
    });
    await page.evaluate(() => sand.tick(0.001));
    await see("a word: push with them");

    /* the end: won with three, two and one star, and the storm */
    for (const [what, map, f] of [
      ["three stars", "m1", "w.t = 1"],
      ["two stars", "m1", "w.t = w.c.time - w.c.left[1]"],
      ["one star", "m1", "w.t = w.c.time - 2"],
      ["somebody stood around", "m2", "w.men.forEach((m, i) => Object.assign(m, { did: 30, stood: 20 + i }))"],
      ["hardly anybody stood around", "m2", "w.men.forEach((m) => Object.assign(m, { did: 30, stood: 2 }))"],
      ["the last map", "m32", ""],
      ["the place of the day", "today", ""],
      ["the storm, and one is missing", "m2", "w.over = 'storm'; w.men[0].state = 'sand'"],
      [
        "the storm, and some are missing",
        "m2",
        "w.over = 'storm'; w.men.forEach((m, i) => (m.state = i < 2 ? 'sand' : 'up'))",
      ],
    ]) {
      await page.evaluate(
        ([map, f]) => {
          const w = begin(map);
          w.over = "won";
          new Function("w", f)(w);
          w.events.push({ is: w.over });
          sand.walk(0, 1);
          for (let i = 0; i < 90; i++) sand.tick(0.05);
          sand.walk(0, 0);
        },
        [map, f],
      );
      await page.waitForSelector("#end:visible");
      await see(`the end: ${what}`);
    }

    /* the list of maps: nothing done, a few, all there were at first and later, everything */
    for (const [what, done, today] of [
      ["a new one", 0, [0, 0, 0]],
      ["a few, and today is done", 3, [0, 3, 1]],
      ["ten, and today is done again", 10, [0, 2, 4]],
      ["twenty-two, and yesterday is done", 22, [-1, 3, 1]],
      ["everything, and many days", 32, [-1, 3, 5]],
    ]) {
      await page.evaluate(
        ([done, [day, stars, row]]) => {
          const { save, maps } = sand;
          /* the place of the day was just won: that day is today */
          window.now ??= save.today.day;
          save.done = Object.fromEntries(maps.slice(0, done).map((m, i) => [m.id, 1 + (i % 3)]));
          save.best = Object.fromEntries(maps.slice(0, done).map((m, i) => [m.id, 40 + i]));
          Object.assign(save.today, { day: row ? now + day : 0, stars, row });
          sand.menu();
        },
        [done, today],
      );
      await see(`the menu: ${what}`);
    }
  },
  "judge-under-the-tree": async (page, see) => {
    await page.evaluate(() => {
      const $ = (id) => document.getElementById(id),
        R = judge.R,
        names = "Bruno Mira Otto Fina Zeno Tilda Pip Greta Hugo Lena".split(" ").map((n) => between.text(n)),
        said = new Set(),
        /* something that was not said before, whoever it is about and whatever a test showed */
        fresh = () => {
          const text = (judge.mode === "play" || $("card").hidden ? $("say") : $("card")).textContent,
            key = names
              .reduce((a, n) => a.replaceAll(n, "*"), text)
              .replace(/: [^.]*\./g, ":.")
              .replace(/\*(,? \S+ \*)+/g, "*")
              .replace(/\*, \*/g, "*")
              .replace(/\d+|[۰-۹]+/g, "0");
          return !said.has(key) && !!said.add(key);
        },
        press = (key) => dispatchEvent(new KeyboardEvent("keydown", { key: `${key}` })),
        wait = () => {
          for (let i = 0; i < 20 && judge.busy; i++) judge.tick(1);
          judge.tick(0);
        },
        look = (i) => document.querySelector(`#tests [data-t="${i}"]`).click(),
        start = (id) => {
          const turn = chance(60) / 60;
          Math.random = () => turn;
          judge.start(id);
        },
        begin = (id) => {
          start(id);
          $("on")?.click();
          $("card").innerHTML = "";
          judge.tick(0);
        },
        all = (c) => {
          const n = c.who.length,
            l = [];
          for (let i = 0; i < n; i++)
            if (!c.hand && !c.pair) l.push([i]);
            else for (let k = c.pair ? i + 1 : 0; k < n; k++) if (k !== i) l.push([i, k]);
          return l;
        },
        blame = (who) => {
          for (const i of who) press(i + 1);
          judge.tick(0);
        };
      /* the same every time. The game asks once in each case, and the sounds ask too */
      let seed = 7;
      const chance = (n) => Math.floor(((seed = (seed * 48271) % 2147483647) / 2147483647) * n);
      window.wait = wait;
      window.begin = begin;
      /** The next step that is known to be good, until only one is left, and then the verdict. */
      window.solve = (any = false) => {
        while (judge.open().length > 1) {
          const l = judge.ways(),
            [i, a, b] = l[any ? chance(l.length) : 0];
          look(i);
          judge.c.who.forEach((_, k) => {
            if ((a >> k) & 1) press(k + 1);
            if ((b >> k) & 1) (press(k + 1), press(k + 1));
          });
          $("do").click();
          wait();
        }
        const [did] = judge.open();
        blame(judge.c.hand ? [1, 2].map((on) => R.bits(R.part(did, on))[0]) : R.bits(did));
      };
      window.lose = () => {
        const [did] = judge.open();
        blame(all(judge.c).find((w) => R.bits(did)[0] !== w[0]));
        $("do").click();
        wait();
      };
      window.talk = (function* () {
        for (const c of judge.cases) {
          start(c.id);
          judge.tick(0);
          yield `${c.id}, new`;
          if ($("on")) {
            $("on").click();
            judge.tick(0);
            yield `${c.id}, listening`;
          }
          press("Escape");
          yield `${c.id}, the pause`;
          press("Escape");
          $("card").innerHTML = "";
          for (const b of [...document.querySelectorAll("#tests button")].map((b) => b.dataset.t)) {
            look(b);
            judge.tick(0);
            if (fresh()) yield `${c.id}, test ${b}`;
          }
          for (let i = 0; i < c.who.length; i++) {
            press(i + 1);
            judge.tick(0);
            if (fresh()) yield `${c.id}, about ${i + 1}`;
            if (i < 2) continue;
            press(i);
            press(i + 1);
          }
          /* everybody is accused at once, before anything is known */
          for (const who of all(c)) {
            begin(c.id);
            blame(who);
            $("do").click();
            judge.tick(0);
            const asked = fresh();
            if (asked && who === all(c)[0]) yield `${c.id}, is it ${who}?`;
            wait();
            if (fresh()) yield `${c.id}, it wasn't ${who}`;
          }
          /* and after one test or more, whatever comes out */
          for (let round = 0, idle = 0; c.tries && round < 200 && idle < 60; round++) {
            begin(c.id);
            idle++;
            for (let n = 1 + chance(c.tries); n; n--) {
              const can = c.tests.map((_, i) => i).filter((i) => !R.wont(c, judge.s, i));
              if (!can.length) break;
              const i = can[chance(can.length)],
                k = c.tests[i].k;
              look(i);
              if (k === "walk" || k === "saw") {
                const side = c.who.map(() => chance(3));
                side[0] = 1;
                side[1] = 2;
                side.forEach((x, i) => {
                  if (x) press(i + 1);
                  if (x === 2 && k === "saw") press(i + 1);
                });
              }
              $("do").click();
              if (fresh()) yield `${c.id}, trying ${i}`;
              wait();
              if (fresh()) yield ((idle = 0), `${c.id}, test ${i} shows ${judge.s.log.at(-1).out}`);
            }
            for (let i = 0; i < c.tests.length; i++) {
              look(i);
              judge.tick(0);
              if (fresh()) yield ((idle = 0), `${c.id}, looking at ${i} after ${judge.s.log.length}`);
            }
            look(0);
            look(0);
            judge.tick(0);
            if (fresh()) yield `${c.id}, what next?`;
            const l = all(c);
            blame(l[chance(l.length)]);
            if (judge.s.log.length < c.tries && chance(4) === 0) {
              $("sit").click();
              judge.tick(0);
              if (fresh()) yield `${c.id}, one sits down`;
              blame(l[chance(l.length)]);
            }
            $("do").click();
            wait();
            if (fresh()) yield ((idle = 0), `${c.id}, after ${judge.s.log.map((x) => x.out)}`);
          }
          begin(c.id);
          solve();
          yield `${c.id}, it must be this one`;
          $("do").click();
          wait();
          yield `${c.id}, proved`;
          /* it may have been you, in one way or the other */
          for (let n = 0; c.who.includes("you") && n < 80; n++) {
            begin(c.id);
            solve(true);
            $("do").click();
            wait();
            if (fresh()) yield `${c.id}, proved ${n + 2} times`;
          }
        }
      })();
    });
    for (;;) {
      const step = await page.evaluate(() => talk.next().value);
      if (!step) break;
      await see(step);
    }
    /* somebody on the bench may stand up again */
    await page.evaluate(() => {
      const one = () => dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
      begin("bell");
      one();
      document.getElementById("sit").click();
      one();
      judge.tick(0);
    });
    await see("somebody sits on the bench");
    /* a test shows that it wasn't you */
    await page.evaluate(() => {
      const click = (q) => document.querySelector(q).click();
      for (let n = 0; n < 300; n++) {
        begin("you");
        for (const i of [n % 5, (n + 1 + (Math.floor(n / 5) % 4)) % 5]) {
          click(`#tests [data-t="${i}"]`);
          click("#do");
          wait();
        }
        if (!judge.open().includes(1 << 6)) break;
      }
      dispatchEvent(new KeyboardEvent("keydown", { key: "7" }));
      click("#do");
      wait();
    });
    await see("it wasn't you");
    /* and that it wasn't you who hid it. That happens in one way only */
    await page.evaluate(() => {
      const click = (q) => document.querySelector(q).click();
      for (let n = 0; n < 300 && judge.s.log.map((x) => x.out).join() !== "small,nothing"; n++) {
        begin("pillow");
        for (const i of [0, 2]) {
          click(`#tests [data-t="${i}"]`);
          click("#do");
          wait();
        }
      }
      for (const key of ["1", "4"]) dispatchEvent(new KeyboardEvent("keydown", { key }));
      click("#do");
      wait();
    });
    await see("it wasn't you who hid it");
    /* how well it went */
    for (const [wrong, help] of [
      [1, false],
      [2, false],
      [0, true],
      [1, true],
      [3, true],
    ]) {
      await page.evaluate(
        ([wrong, help]) => {
          begin("bell");
          for (let i = 0; i < wrong; i++) {
            lose();
            document.getElementById("ag").click();
          }
          judge.hint();
          judge.tick(0);
        },
        [wrong, help],
      );
      await see(`the light bulb, ${wrong} wrong`);
      if (help) {
        await page.evaluate(() => (judge.hint(), judge.tick(0)));
        await see(`its hint, ${wrong} wrong`);
      }
      await page.evaluate(() => (solve(), judge.hint(), judge.tick(0)));
      await see(`enough is known, ${wrong} wrong`);
      await page.evaluate(() => (solve(), document.getElementById("do").click(), wait()));
      await see(`proved, ${wrong} wrong${help ? " and a hint" : ""}`);
    }
    /* a hint where two are to be found, and one where it is too late */
    await page.evaluate(() => (begin("hand"), solve(), judge.hint(), judge.tick(0)));
    await see("enough is known about the two");
    await page.evaluate(() => {
      for (let i = 0; i < 200; i++) {
        begin(judge.cases[3 + (i % 5)].id);
        document.querySelector(`#tests [data-t="${i % judge.c.tests.length}"]`).click();
        document.getElementById("do").click();
        wait();
        if (judge.open().length > 1 && !judge.ways().length) break;
      }
      judge.hint();
      judge.tick(0);
    });
    await see("too late for a hint");
    /* the list: new, in the middle, before the new cases, and the end */
    for (const n of [0, 5, 21, 35, 36]) {
      await page.evaluate((n) => {
        judge.save.done = Object.fromEntries(judge.cases.slice(0, n).map((c, i) => [c.id, 1 + (i % 3)]));
        judge.menu();
      }, n);
      await see(`the menu, ${n} done`);
      if (!n) continue;
      await page.evaluate(() => {
        begin(judge.cases.at(-1).id);
        solve();
        document.getElementById("do").click();
        wait();
      });
      await see(`the last case, ${n} done before`);
    }
    /* the fake ad */
    await page.evaluate(() => {
      judge.menu();
      document.getElementById("watch").click();
    });
    for (let i = 0; i < 7; i++) {
      await page.evaluate(() => {
        for (let k = 0; k < 20; k++) judge.tick(0.05);
      });
      await see(`the ad, ${i + 1}`);
    }
  },
  "in-the-tall-grass": async (page, see) => {
    await page.evaluate(() => {
      const $ = (id) => document.getElementById(id),
        names = ["Lumi", "Dob", "Skree", "Wim"].map((n) => between.text(n)),
        said = new Set(),
        /* something that was not said before, whoever it is about */
        fresh = () => {
          const text = grass.mode === "play" ? grass.said : $("card").textContent,
            key = names.reduce((a, n) => a.replaceAll(n, "*"), text);
          return !said.has(key) && !!said.add(key);
        },
        /* until everybody stands still and the card is there */
        wait = () => {
          for (let i = 0; i < 60; i++) grass.tick(0.2);
        },
        short = () => {
          for (let i = 0; i < 40 && grass.busy; i++) grass.tick(0.2);
        },
        play = (way) => {
          for (const v of way) grass.act(v);
          wait();
        };
      /* the same every time. The sounds ask for a chance, too */
      let seed = 7;
      const chance = (n) => Math.floor(((seed = (seed * 48271) % 2147483647) / 2147483647) * n);
      /* the box writes everything at once */
      grass.save.calm = true;
      window.wait = wait;
      window.play = play;
      window.talk = (function* () {
        for (const l of grass.levels) {
          grass.start(l.id);
          short();
          yield `${l.id}, new`;
          $("home").click();
          yield `${l.id}, the pause`;
          $("hp").click();
          if (fresh()) yield `${l.id}, a hint`;
          grass.start(l.id);
          const { any, all } = grass.solve();
          play(all);
          yield `${l.id}, everybody is home`;
          if (any.length < all.length) {
            /* somebody stays out there: for the first time, and after everybody was home */
            for (const before of [2, 0]) {
              grass.save.done[l.id] = before;
              grass.start(l.id);
              play(any);
              if (fresh()) yield `${l.id}, without somebody`;
            }
            delete grass.save.done[l.id];
            delete grass.save.left[l.id];
          }
          /* a tap on every square, and every creature taken into the hand, from the place where one begins */
          for (let c = 0; c < grass.m.cell.length; c++) {
            grass.start(l.id);
            grass.tap(c);
            if (fresh()) yield `${l.id}, a tap on ${c}`;
          }
          /* and then anything at all */
          grass.start(l.id);
          for (let n = 0, idle = 0; n < 1500 && idle < 400; n++) {
            const buttons = [...document.querySelectorAll("#with button")],
              what = chance(12);
            idle++;
            if (what < 6) grass.act({ do: "go", dir: chance(4) });
            else if (what === 6) grass.act({ do: "wait" });
            else if (what === 7) grass.tap(chance(grass.m.cell.length));
            else if (what < 10 && buttons.length) {
              buttons[chance(buttons.length)].click();
              if (fresh()) yield ((idle = 0), `${l.id}, ${n}, into the hand`);
              grass.act({ do: "put", who: chance(buttons.length), dir: chance(4) });
            } else if (what === 10 && chance(8) === 0 && grass.mode === "play" && !grass.s.end) {
              $("home").click();
              $("hp").click();
            }
            if (fresh()) yield ((idle = 0), `${l.id}, ${n}`);
            short();
            if (grass.s.end) wait();
            if (fresh()) yield ((idle = 0), `${l.id}, ${n}, then`);
            if (grass.mode === "caught") {
              grass.undo();
              if (fresh()) yield ((idle = 0), `${l.id}, ${n}, one back`);
              for (let k = chance(9); k; k--) grass.undo();
            } else if (grass.mode !== "play") grass.start(l.id);
          }
        }
      })();
    });
    for (;;) {
      const step = await page.evaluate(() => talk.next().value);
      if (!step) break;
      await see(step);
    }
    /* something walks over a creature that lies in its way */
    await page.evaluate(() => {
      grass.start("i3");
      for (const dir of [1, 2, 3, 2]) grass.act({ do: "go", dir });
      grass.act({ do: "put", who: 0, dir: 2 });
      grass.tick(0.2);
    });
    await see("walked over");
    /* and whoever asks for the way then is told that the last step was the wrong one */
    await page.evaluate(() => {
      document.getElementById("home").click();
      document.getElementById("hp").click();
      const before = grass.said;
      for (let i = 0; i < 5000 && grass.said === before; i++) grass.tick(0.01);
      if (grass.said === before) throw new Error("nobody says when there was still a way");
    });
    await see("one step ago");
    /* who was left behind comes back, and comes along */
    for (const who of ["lumi", "dob", "skree", "wim"]) {
      const at = await page.evaluate((who) => {
        const at = grass.levels.findIndex((l, i) => l.with.includes(who) && grass.levels[i + 2].ghost);
        grass.save.done = Object.fromEntries(grass.levels.slice(0, at + 1).map((l, i) => [l.id, i === at ? 1 : 2]));
        grass.save.left = { [grass.levels[at].id]: who };
        grass.menu();
        return at;
      }, who);
      await see(`the menu, ${who} is out there`);
      await page.evaluate((i) => (grass.start(grass.levels[i].id), grass.tick(0.2)), at + 2);
      await see(`${who} is back`);
      await page.evaluate(() => play(grass.solve().all));
      await see(`${who} is home again`);
    }
    /* the list: new, in the middle, the end of the first story and of the second, with and without everybody */
    for (const n of [0, 1, 5, 24, 36]) {
      for (const how of n ? [2, 1] : [2]) {
        await page.evaluate(
          ([n, how]) => {
            grass.save.left = {};
            grass.save.done = Object.fromEntries(grass.levels.slice(0, n).map((l) => [l.id, how]));
            grass.menu();
          },
          [n, how],
        );
        await see(`the menu, ${n} nights, ${how === 2 ? "everybody home" : "somebody left behind"}`);
      }
      if (n < 24) continue;
      await page.evaluate((n) => {
        for (const l of grass.levels.slice(0, n)) grass.save.done[l.id] = 2;
        grass.start(grass.levels[n - 1].id);
        play(grass.solve().all);
      }, n);
      await see(`the end of night ${n}`);
    }
    await page.evaluate(() => {
      grass.start(grass.levels[0].id);
      document.getElementById("home").click();
      document.getElementById("fl").click();
    });
    await see("with flicker");
    /* the fake ad */
    await page.evaluate(() => {
      grass.save.calm = true;
      grass.menu();
      document.getElementById("watch").click();
    });
    for (let i = 0; i < 12; i++) {
      await page.evaluate(() => {
        for (let k = 0; k < 9; k++) grass.tick(0.1);
      });
      await see(`the ad, ${i + 1}`);
    }
  },
  "quiet-nights": async (page, see, check) => {
    await page.evaluate(() => {
      /* nothing moves by itself while the sentences go by */
      window.requestAnimationFrame = () => 1;
      const cv = document.getElementById("cv");
      cv.setPointerCapture = () => {};
      window.tap = (x, y) => {
        for (const type of ["pointerdown", "pointerup"])
          cv.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
      };
      window.begin = (id) => (ship.start(id, true), ship.tick(0.05));
      window.goOn = (seconds) => {
        for (let i = 0; i < seconds * 10; i++) ship.tick(0.1);
      };
      /* until the next evening, or the card */
      window.overnight = () => {
        ship.sleep();
        for (let i = 0; i < 300 && ship.busy; i++) ship.tick(0.1);
      };
      /* mends this for a night and that for good, and these have other work. Whoever mends by hand may have begun with something already */
      window.does = (cheap, good, jobs) => {
        for (let i = 0; i < 9; i++) if (((ship.shop[0] & ~cheap) >> i) & 1) ship.buy(i, false);
        for (let i = 0; i < 9; i++) if ((good >> i) & 1) ship.buy(i, true);
        for (let p = 0; p < 9; p++) if ((jobs >> p) & 1) ship.work(p);
        for (let i = 0; i < 9; i++) if (((cheap & ~ship.shop[0]) >> i) & 1) ship.buy(i, false);
      };
      /* this evening like the best week that there is */
      window.well = () => {
        const { week, rules, state, beds } = ship,
          one = rules.solve(rules.remaining(week, state)).plan[0],
          from = week.faults.flatMap((_, i) => ((state.whole >> i) & 1 ? [] : [i])),
          [p, q] = one.at.flatMap((c, i) => (c !== beds[i] >> 1 ? [i] : []));
        if (p !== undefined) {
          const free = [0, 1]
            .map((n) => one.at[p] * 2 + n)
            .find((b) => !beds.some((x, i) => x === b && !rules.away(week, i, state.d)));
          ship.put(p, q === undefined ? free : beds[q]);
        }
        const bits = (b) => from.reduce((x, i, n) => x | (((b >> n) & 1) << i), 0);
        does(bits(one.cheap), bits(one.good), one.jobs);
        for (let i = 0; i < 12; i++) ship.tick(0.1);
      };
    });
    /* the words make room for the ship, or the ship for the words: the people on it still have to be large enough for a finger */
    const looks = async (step) => {
      await see(step);
      const wrong = await page.evaluate(() => {
        const box = (id) => document.getElementById(id).getBoundingClientRect(),
          k = (ship.at(1)[0] - ship.at(0)[0]) / 216,
          out = k < 0.9 ? [`the ship is only ${k.toFixed(2)} as large`] : [];
        ship.week.beds.forEach((_, c) => {
          const y = ship.at(c * 2)[1];
          if (y - 56 * k < box("days").bottom - 1 || y + 74 * k > box("panel").top + 1)
            out.push(`cabin ${c} is covered`);
        });
        const px = parseFloat(getComputedStyle(document.getElementById("say")).fontSize);
        if (px < 14) out.push(`the words are ${px} high`);
        return out;
      });
      check(!wrong.length, `${step}:`, wrong.join(", "));
    };
    const weeks = await page.evaluate(() => ship.weeks.map((w) => w.id)),
      plays = () => page.evaluate(() => ship.mode === "plan");
    /* every week to its end, as well as it can be done and by doing nothing at all */
    for (const id of weeks)
      for (const how of ["well", "lazy"]) {
        await page.evaluate((id) => begin(id), id);
        for (let d = 0; await plays(); d++) {
          const now = `${id}, ${how}, evening ${d + 1}`;
          await looks(now);
          if (how === "well") {
            await page.evaluate(() => well());
            await looks(`${now}, planned`);
          }
          await page.evaluate(() => (ship.sleep(), goOn(1)));
          await looks(`${now}, the night`);
          await page.evaluate(() => {
            for (let i = 0; i < 99 && ship.mode === "night"; i++) ship.tick(0.1);
            goOn(0.4);
          });
          await looks(`${now}, the morning`);
          await page.evaluate(() => overnight());
        }
        await page.waitForSelector("#card .go:visible");
        await see(`${id}, ${how}, the card`);
      }
    /* whatever can be tapped: people and empty beds, what is broken, the days and the purse. On every evening, because it says something else
       after the exam, and before a thing breaks */
    const taps = async (now) => {
      await looks(now);
      /* every place is tapped at once, and then only those that say something new are looked at. The same place twice would take the first tap back */
      const spots = await page.evaluate(() => {
        const all = ship.week.beds.flatMap((_, c) => [ship.at(c * 2), ship.at(c * 2 + 1)]),
          say = document.getElementById("say"),
          said = new Map([[say.textContent, null]]),
          { bottom } = document.getElementById("days").getBoundingClientRect(),
          { top } = document.getElementById("panel").getBoundingClientRect();
        for (let y = bottom + 10; y < top; y += 20)
          for (let x = 0.34; x < 0.68; x += 0.06) all.push([innerWidth * x, y]);
        for (const at of all) {
          tap(...at);
          if (!said.has(say.textContent)) said.set(say.textContent, at);
        }
        return [...said].slice(1);
      });
      for (const [n, [words, at]] of spots.entries()) {
        const says = await page.evaluate(
          ([words, at]) => {
            const say = document.getElementById("say");
            for (let i = 0; i < 3 && (i === 0 || say.textContent !== words); i++) tap(...at);
            return say.textContent;
          },
          [words, at],
        );
        check(says === words, `${now}, tap ${n}: says "${says}" and not "${words}"`);
        await looks(`${now}, tap ${n}`);
      }
      const buttons = await page.locator("#days button, #purse:visible").count();
      for (let n = 0; n < buttons; n++) {
        await page
          .locator("#days button, #purse:visible")
          .nth(n)
          .evaluate((e) => e.click());
        await looks(`${now}, button ${n}`);
      }
    };
    for (const id of weeks) {
      await page.evaluate((id) => begin(id), id);
      for (let d = 0; await plays(); d++) {
        await taps(`${id}, evening ${d + 1}`);
        await page.evaluate(() => (well(), overnight()));
      }
    }
    /* the pause of every week: with free beds, signs, an exam and money */
    for (const id of weeks) {
      await page.evaluate((id) => (begin(id), goBack()), id);
      await see(`${id}, the pause`);
      await page.evaluate(() => goBack());
    }
    /* a second change: one goes back, or two */
    for (const [id, ...changes] of [
      ["turns", [1, 2], [0, 3]],
      ["changes", [0, 2], [1, 3]],
      ["changes", [1, 0], [2, 1]],
      ["past", [0, 2], [1, 3]],
      ["comes", [1, 2], [3, 3]],
    ]) {
      await page.evaluate((id) => begin(id), id);
      for (const [i, [who, bed]] of changes.entries()) {
        await page.evaluate(([who, bed]) => ship.put(who, bed), [who, bed]);
        await looks(`${id}, change ${i + 1}`);
      }
    }
    /* a bed that is kept for somebody */
    for (const id of ["comes", "exam"]) {
      await page.evaluate((id) => {
        begin(id);
        const kept = ship.beds[ship.week.people.findIndex((p) => p.comes)];
        ship.put(
          ship.week.people.findIndex((p) => !p.comes),
          kept,
        );
      }, id);
      await looks(`${id}, a kept bed`);
    }
    /* money: not enough, not enough for both, and nothing left for the soup */
    for (const [step, purse, ...buys] of [
      ["too dear", 3, [1, true]],
      ["not for both", 3, [1, false], [2, false]],
      ["no soup", 2, [1, false], [2, true]],
      ["no soup tomorrow", 0],
    ]) {
      await page.evaluate(
        ([purse, buys]) => {
          begin("changes");
          overnight();
          ship.state.purse = purse;
          ship.put(3, 2);
          for (const b of buys) ship.buy(...b);
        },
        [purse, buys],
      );
      await looks(step);
    }
    /* whoever learns or mends by hand, on every evening: what it says then, and what the morning brings */
    for (const id of ["learn", "hands", "everything"]) {
      await page.evaluate((id) => begin(id), id);
      for (let d = 0; await plays(); d++) {
        for (const p of await page.evaluate(() => ship.week.people.flatMap((q, p) => (q.hand || q.need ? [p] : [])))) {
          const button = page.locator(`#shop [data-p="${p}"]`);
          if (!(await button.count())) continue;
          for (const now of ["other work", "and not"]) {
            await button.evaluate((e) => e.click());
            await looks(`${id}, evening ${d + 1}, ${p} ${now}`);
          }
        }
        await page.evaluate(() => (well(), ship.sleep(), goOn(1)));
        await page.evaluate(() => {
          for (let i = 0; i < 99 && ship.mode === "night"; i++) ship.tick(0.1);
        });
        await looks(`${id}, evening ${d + 1}, the morning after the best`);
        await page.evaluate(() => overnight());
      }
    }
    /* what is mended for a night, when it is tapped */
    for (const [id, nights] of [
      ["gum", 1],
      ["changes", 0],
    ]) {
      await page.evaluate(
        ([id, nights]) => {
          begin(id);
          for (let i = 0; i < nights; i++) overnight();
          ship.state.purse = 9;
          does(7, 0, 0);
        },
        [id, nights],
      );
      await taps(`${id}, mended`);
    }
    /* two evenings that seldom come: a new porthole and nothing to mend, and enough sleep before the exam */
    for (const [id, left] of [
      ["gum", "210304"],
      ["exam", "0125400.0125400.3125400"],
    ]) {
      await page.evaluate(
        ([id, left]) => {
          ship.save.left = { [id]: left };
          ship.menu();
          document.getElementById("go").click();
          goOn(0.5);
        },
        [id, left],
      );
      await taps(`${id}, after ${left}`);
    }
    /* weeks that somebody has played: every card, with and without a better evening to go back to. The last two: what is bought then */
    for (const [id, left, cheap, good] of [
      ["exam", "0425100.0421500", 0, 0],
      ["gum", "312000.321000.312020", 0, 2],
      ["gum", "021300.012304", 1, 0],
      ["gum", "012300", 0, 0],
      ["gum", "012340.012340.012320", 1, 0],
      ["gum", "021304.021300.012320.012320", 0, 0],
      ["gum", "012340.012340.012320.012320", 0, 0],
      ["snores", "250100.250100.205100", 0, 0],
      ["sweat", "012310.021300.321000", 0, 0],
      ["sweat", "312000.312040.321000", 0, 0],
      ["sweat", "021300.321040.321000", 0, 0],
      ["sweat", "102300", 0, 0],
      ["gum", "210340.210300", 0, 0],
      ["gum", "013204.103200.013210", 0, 0],
      ["gum", "210304.210300.230100", 2, 0],
    ]) {
      await page.evaluate(
        ([id, left]) => {
          ship.save.left = { [id]: left };
          ship.menu();
          goOn(0.1);
        },
        [id, left],
      );
      await see(`the menu, go on with ${id}`);
      await page.evaluate(() => (document.getElementById("go").click(), goOn(0.5)));
      check(await page.evaluate(() => ship.state.d > 0), `${id} ${left} doesn't go on`);
      await looks(`${id}, goes on`);
      await page.evaluate(
        ([cheap, good]) => {
          for (let i = 0; i < 3; i++) {
            if ((cheap >> i) & 1) ship.buy(i, false);
            if ((good >> i) & 1) ship.buy(i, true);
          }
          overnight();
        },
        [cheap, good],
      );
      await page.waitForSelector("#card .go:visible");
      await see(`${id} ${left}, the card`);
    }
    /* weeks that end because of the other work, each with its last evening, and three evenings that seldom come */
    for (const [id, left, last, end = true] of [
      ["hands", "20413000.24013000", "23014000"],
      ["learn", "2301000.2301010", "1302000"],
      ["learn", "1032000.1230000", "1230100"],
      ["learn", "2301000.1302140.1302000.1102000", "1132000"],
      ["learn", "0231100.3201000.1203000.1103000", "1130010"],
      ["learn", "1032000", "1302040", false],
      ["hands", "40123000.40125g40.43125000", "23145000", false],
      ["everything", "20354000.02354020", "20354000", false],
    ]) {
      await page.evaluate(
        ([id, left, last]) => {
          ship.save.left = { [id]: left };
          ship.menu();
          document.getElementById("go").click();
          goOn(0.5);
          const all = [...last].map((c) => parseInt(c, 36)),
            p = all.findIndex((b, i) => i < ship.beds.length && b !== ship.beds[i]);
          if (p >= 0) ship.put(p, all[p]);
          does(...all.slice(-2), all.at(-3));
        },
        [id, left, last],
      );
      check((await page.evaluate(() => ship.state.d)) === left.split(".").length, `${id} ${left} doesn't go on`);
      await looks(`${id} ${left}, its last evening`);
      if (!end) continue;
      await page.evaluate(() => overnight());
      await page.waitForSelector("#card .go:visible");
      await see(`${id} ${left}, the card`);
    }
    /* the ad to its end: two nights with gum */
    await page.evaluate(() => {
      ship.menu();
      document.getElementById("watch").click();
    });
    let cap = "";
    while (await page.evaluate(() => ship.mode === "ad")) {
      const now = await page.evaluate(() => (ship.tick(0.1), document.getElementById("cap").textContent));
      if (now === cap) continue;
      cap = now;
      await page.evaluate(() => goOn(0.5));
      await see(`the ad: ${cap}`);
    }
    await see("after the ad");
  },
  "drive-the-digger": async (page, see) => {
    await page.evaluate(() => {
      const KEY = { bubbles: true, key: "ArrowDown" };
      window.ticks = (n, dt = 0.05) => {
        for (let i = 0; i < n; i++) digger.tick(dt);
      };
      /* some steps with the arrow down */
      window.down = (n, dt) => {
        dispatchEvent(new KeyboardEvent("keydown", KEY));
        ticks(n, dt);
        dispatchEvent(new KeyboardEvent("keyup", KEY));
      };
      /* the camera is there at once */
      window.there = () => (dispatchEvent(new Event("resize")), digger.tick(0.001));
      /* under the ground in a hall of its own, and straight below the digger lies only this */
      window.hall = (id, what, { load = 0, ...more } = {}) => {
        digger.start(id);
        ticks(150);
        const { s, m } = digger,
          wide = s.cells.length / m.h;
        for (let i = 12 * wide; i < 40 * wide; i++) if (s.cells[i] !== 12 && s.cells[i] !== 11) s.cells[i] = 0;
        if (what) s.cells.fill(what, 26 * wide, 32 * wide);
        s.load[1] = load;
        Object.assign(s, { mode: "down", x: wide / 2, y: 23.5, a: Math.PI / 2, v: 0, trips: 1 }, more);
        return s;
      };
      /* comes home with the find. The ground stays as it is, or the game would say that not enough is left */
      window.bring = (id) => {
        digger.start(id);
        ticks(150);
        const { s } = digger;
        s.cells[s.cells.indexOf(12)] = 0;
        Object.assign(s, { mode: "down", find: 1 });
        ticks(6);
      };
      /* through the door, after so many seconds */
      window.arrive = (id, time = 1, find = 0) => {
        const s = hall(id, 0, { time, find }),
          wide = s.cells.length / digger.m.h,
          door = s.cells.indexOf(11);
        s.cells.fill(0, 0, door - (door % wide));
        Object.assign(s, { x: (door % wide) + 1, y: Math.floor(door / wide) - 4 });
        for (let i = 0; i < 60 && s.mode !== "done"; i++) down(1);
        for (let i = 0; i < 90 && digger.mode === "play"; i++) digger.tick(0.05);
      };
    });
    const ids = await page.evaluate(() => digger.plans.map((p) => p.id));

    /* every caption of the ad */
    await page.evaluate(() => (digger.menu(), document.getElementById("watch").click(), ticks(4)));
    await see("the ad, the door");
    await page.evaluate(() => ticks(80));
    await see("the ad, no motor");
    await page.evaluate(() => {
      digger.s.lamp = 0.01;
      ticks(10);
    });
    await see("the ad, the lamp");
    await page.evaluate(() => {
      for (let i = 0; i < 500 && digger.mode === "ad"; i++) digger.tick(0.05);
    });
    await see("the ad, the end");

    /* every mine: what is said before, what is found in it, and what is behind its door */
    for (const id of ids) {
      await page.evaluate((id) => (digger.start(id), ticks(1)), id);
      await see(`${id}, before`);
      await page.evaluate((id) => bring(id), id);
      await see(`${id}, found`);
      await page.evaluate((id) => arrive(id), id);
      await see(`${id}, behind the door`);
      await page.evaluate(() => Object.assign(digger.save, { done: {}, finds: {} }));
    }
    await page.evaluate(() => (digger.start("today"), ticks(1)));
    await see("today, before");
    await page.evaluate(() => goBack());
    await see("today, pause");
    await page.evaluate(() => bring("today"));
    await see("today, found");

    /* what is said on the way */
    for (const [what, id, kind, more] of [
      ["purple clay", "a2", 2, {}],
      ["blue rock", "b2", 3, {}],
      ["grey stone", "b1", 4, {}],
      ["water", "c1", 9, {}],
      ["blue rock, and there is powder", "i3", 3, {}],
      ["grey stone, and there is powder", "i1", 4, {}],
    ]) {
      await page.evaluate(([id, kind, more]) => (hall(id, kind, more), down(50)), [id, kind, more]);
      await see(`in the way: ${what}`);
    }
    await page.evaluate(() => {
      hall("a1", 0, { find: 1 });
      digger.s.cells[digger.s.cells.indexOf(12)] = 0;
      digger.s.find = 0;
      digger.s.cells[27 * 36 + 18] = 12;
      down(40, 0.02);
    });
    await see("a find, still down there");
    for (const [what, find] of [
      ["with the load", 0],
      ["with the find", 1],
    ]) {
      await page.evaluate((find) => (hall("b1", 0, { find, lamp: 0.01 }), ticks(2)), find);
      await see(`the lamp is out, ${what}`);
    }
    for (const [what, lamp] of [
      ["nearly full", 0.95],
      ["nearly out", 0.5],
    ]) {
      await page.evaluate((lamp) => {
        hall("e1", 0);
        digger.s.lamp = digger.m.lamp * lamp;
        digger.s.cells.fill(13, 26 * 36 + 17, 26 * 36 + 19);
        down(24, 0.02);
      }, lamp);
      await see(`a lantern, the lamp ${what}`);
    }
    for (const trips of [1, 9]) {
      await page.evaluate((trips) => (hall("a1", 0, { load: 80, trips }), ticks(2)), trips);
      await see(`a full bed, trip ${trips}`);
      await page.evaluate((trips) => (hall("a1", 0, { lamp: 9, trips }), ticks(2)), trips);
      await see(`a weak lamp, trip ${trips}`);
    }

    /* a barrel: it burns, and then the bang, far away from it or too near. 7 is a gem */
    for (const [what, gems, far, find] of [
      ["a way", 0, true, 0],
      ["gems are gone", 3, true, 0],
      ["too near, with the load", 0, false, 0],
      ["too near, with the find", 0, false, 1],
    ]) {
      await page.evaluate(
        ([gems, find]) => {
          const s = hall("i1", 0, { find, load: 12 });
          s.cells[30 * 36 + 18] = 14;
          s.cells.fill(7, 33 * 36 + 18, 33 * 36 + 18 + gems);
          for (let i = 0; i < 60 && !s.fuses.length; i++) down(1);
          there();
        },
        [gems, find],
      );
      await see(`a barrel burns: ${what}`);
      await page.evaluate((far) => {
        const { s } = digger;
        if (far) s.y = 14;
        for (let i = 0; i < 90 && s.fuses.length; i++) digger.tick(0.05);
        ticks(2);
      }, far);
      await see(`the bang: ${what}`);
    }
    await page.evaluate(() => (digger.start("i1"), ticks(1), goBack()));
    await see("a mine with powder, pause");

    /* the crusher pays, and the shop */
    await page.evaluate(() => {
      hall("a1", 0, { load: 12 });
      Object.assign(digger.s, { y: 6.5 });
      ticks(12);
    });
    await see("the crusher pays");
    for (const part of ["blade", "bed", "motor"]) {
      await page.evaluate((part) => {
        digger.start("a3");
        ticks(150);
        digger.s.money = 9999;
        ticks(1);
        document.getElementById(`b-${part}`).click();
        ticks(1);
      }, part);
      await see(`buys a ${part}`);
    }
    await page.evaluate(() => {
      digger.start("a3");
      digger.s.have.motor = 1;
      digger.s.money = 9999;
      ticks(1);
      document.getElementById("b-motor").click();
      ticks(1);
    });
    await see("buys the third motor");
    await page.evaluate(() => {
      Object.assign(digger.s.have, { blade: 3, bed: 3, motor: 3 });
      ticks(1);
    });
    await see("everything is bought");
    await page.evaluate(() => {
      digger.start("a2");
      const { s, m } = digger,
        wide = s.cells.length / m.h;
      for (let i = 12 * wide; i < 36 * wide; i++) if (s.cells[i] !== 4 && s.cells[i] !== 12) s.cells[i] = 0;
      s.money = 1173;
      ticks(1);
      for (let i = 0; i < 2; i++) document.getElementById("b-blade").click();
      ticks(30);
    });
    await see("not enough left");

    /* the card at the door */
    for (const [what, id, time, find] of [
      ["slow, the find on the bed", "a1", 999, 1],
      ["everything", "a1", 1, 2],
    ]) {
      await page.evaluate(([id, time, find]) => arrive(id, time, find), [id, time, find]);
      await see(`the door, ${what}`);
    }
    for (const [what, first, last] of [
      ["the first twelve", 0, 11],
      ["the first twenty-four", 0, 23],
      ["all of them", 0, 29],
    ]) {
      await page.evaluate(
        ([first, last]) => {
          digger.save.done = Object.fromEntries(digger.plans.slice(first, last).map((p) => [p.id, 2]));
          arrive(digger.plans[last].id, 1, 2);
        },
        [first, last],
      );
      await see(`the door, ${what}`);
    }
    /* today, for the first time and after some days */
    for (const row of [0, 4]) {
      await page.evaluate((row) => {
        const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
        digger.save.today = { day: today - 1, row };
        arrive("today", 1, row ? 2 : 0);
      }, row);
      await see(`the door of the day, ${row} days before`);
      await page.evaluate(() => digger.menu());
      await see(`the mines, today is done, ${row} days before`);
    }

    /* the mines: how far somebody is, and the day */
    for (const [what, done, finds, row] of [
      ["a new one", 0, 0, 0],
      ["a few, and yesterday", 3, 2, 1],
      ["the first twelve", 12, 12, 6],
      ["the first twenty-four", 24, 24, 0],
      ["everything", 30, 30, 0],
    ]) {
      await page.evaluate(
        ([done, finds, row]) => {
          const of = (n, v) => Object.fromEntries(digger.plans.slice(0, n).map((p) => [p.id, v]));
          Object.assign(digger.save, { done: of(done, 2), finds: of(finds, 1) });
          const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
          digger.save.today = { day: row ? today - 1 : 0, row };
          digger.menu();
        },
        [done, finds, row],
      );
      await see(`the mines: ${what}`);
    }
  },
  "the-last-train": async (page, see) => {
    await page.evaluate(() => {
      window.ticks = (n, dt = 0.05) => {
        for (let i = 0; i < n; i++) train.tick(dt);
      };
      /* on the way with everything explained */
      window.ride = (id, more = {}) => {
        train.go(id);
        if (train.mode === "info") document.getElementById("ok").click();
        Object.assign(train.state, { speed: 1, coal: 60, food: 20 }, more);
        ticks(1, 0.001);
        return train.state;
      };
      /* so many seconds before something on the line, or behind it */
      window.near = (id, what, before, more = {}) => {
        const { line } = train.levels.find((l) => l.id === id),
          i = line.findIndex((q) => q.what === what || q.name === what);
        return ride(id, { x: line[i].at - before, next: before > 0 ? i : i + 1, ...more });
      };
      window.station = (id, name) => {
        near(id, name, 0.05);
        for (let i = 0; i < 40 && train.mode === "play"; i++) train.tick(0.05);
      };
      window.put = (id, wagon, deck, more = {}) =>
        Object.assign(
          train.state.people.find((p) => p.id === id),
          { wagon, deck, walk: 0, energy: 0.9, post: [wagon, deck] },
          more,
        );
      /* one more wagon at the end, with these people in it */
      window.more = (who = [], hp = 100) => {
        const s = train.state;
        s.wagons.push({ hp, rooms: ["beds", "garden"] });
        for (const id of who) {
          if (!s.people.some((p) => p.id === id)) s.people.push({ id, out: false });
          put(id, s.wagons.length - 1, 1);
        }
      };
      window.end = () => {
        for (let i = 0; i < 90 && train.mode === "play"; i++) train.tick(0.05);
      };
      window.tap = (x, y) => {
        const on = { bubbles: true, pointerId: 1, clientX: x, clientY: y };
        document.getElementById("cv").dispatchEvent(new PointerEvent("pointerdown", on));
        document.getElementById("cv").dispatchEvent(new PointerEvent("pointerup", on));
      };
      window.pick = (id) => {
        const on = { bubbles: true, pointerId: 1, clientX: 9, clientY: 9 },
          b = document.querySelector(`#bar [data-id="${id}"]`);
        b.dispatchEvent(new PointerEvent("pointerdown", on));
        b.dispatchEvent(new PointerEvent("pointerup", on));
        ticks(1);
      };
      train.save.known.length = 0;
    });

    /* every caption of the ad */
    await page.evaluate(() => (train.menu(), document.getElementById("watch").click(), ticks(2)));
    await see("the ad, the train");
    for (const [what, n] of [
      ["Mika", 36],
      ["the fire", 44],
      ["the door", 44],
    ]) {
      await page.evaluate((n) => ticks(n), n);
      await see(`the ad, ${what}`);
    }
    for (const what of ["nobody drives", "nobody was awake"]) {
      await page.evaluate(() => {
        const cap = document.getElementById("cap"),
          was = cap.textContent;
        for (let i = 0; i < 200 && cap.textContent === was; i++) train.tick(0.05);
      });
      await see(`the ad, ${what}`);
    }
    await page.evaluate(() => {
      for (let i = 0; i < 300 && train.mode === "ad"; i++) train.tick(0.05);
    });
    await see("the ad, the end");

    /* every journey: what is new, and what is said before it */
    const journeys = await page.evaluate(() =>
      train.levels.map((l) => [l.id, l.line.filter((q) => q.what === "station").map((q) => q.name)]),
    );
    for (const [id] of journeys) {
      const fresh = await page.evaluate((id) => (train.go(id), train.mode === "info"), id);
      if (fresh) {
        await see(`${id}, something new`);
        await page.evaluate(() => document.getElementById("ok").click());
      }
      await page.evaluate(() => ticks(2));
      await see(`${id}, the start`);
    }
    /* every station, and what it has */
    for (const [id, names] of journeys)
      for (const name of names) {
        await page.evaluate(([id, name]) => station(id, name), [id, name]);
        await see(`${id}, the station ${name}`);
      }
    await page.evaluate(() => {
      const l = train.levels.find((l) => l.id === "stop"),
        { line } = l,
        q = line.find((q) => q.what === "station"),
        { gifts } = q;
      q.gifts = [
        { give: "person", id: "bo" },
        { give: "person", id: "mika" },
        { give: "wagon", rooms: ["kitchen", "workshop"] },
        { give: "wagon", rooms: ["beds", "beds"] },
      ];
      l.line = [q];
      station("stop", q.name);
      l.line = line;
      q.gifts = gifts;
    });
    await see("a station with everything else, and nothing behind it");

    /* somebody in the hand. Nell is in the beds from the start, so with two more that room is full */
    for (const id of ["ida", "bo", "mika", "tor", "nell"]) {
      await page.evaluate((id) => {
        ride("bridge");
        for (const q of ["ida", "bo"]) put(q, 1, 1);
        pick(id);
      }, id);
      await see(`${id} in the hand`);
    }
    await page.evaluate(() => {
      ride("bridge");
      for (const q of ["ida", "bo"]) put(q, 1, 1);
      document.querySelector('#bar [data-id="tor"]').click();
      ticks(1);
    });
    await see("with the keyboard");
    await page.evaluate(() => dispatchEvent(new KeyboardEvent("keydown", { key: "3" })));
    await see("a room that is full");

    /* what everybody does, for those who listen */
    await page.evaluate(() => {
      ride("bridge", { on: 3 });
      put("ida", 0, 0);
      put("bo", 3, 1);
      put("mika", 1, 1);
      put("tor", 2, 0, { energy: 0, out: true });
      put("nell", 2, 1, { walk: 9 });
      ticks(4);
    });
    await see("fights, sleeps, is on the way");
    await page.evaluate(() => {
      ride("bridge");
      put("bo", 2, 1);
      put("mika", 1, 0);
      put("tor", 2, 0);
      put("nell", 3, 0);
      ticks(4);
    });
    await see("everybody at work");

    /* a tap with empty hands: the line, the chips, the rooms */
    await page.evaluate(() => {
      window.line = (sec, y = 28) => {
        const wide = Math.min(innerWidth - 16, 624);
        tap((innerWidth - wide) / 2 + wide * 0.27 + (sec * (wide * 0.73 - 14)) / 60, 56 + y);
      };
    });
    for (const [what, id] of [
      ["horde", "roofs"],
      ["tunnel", "tunnel"],
      ["hill", "last"],
      ["snow", "snow"],
      ["bridge", "bridge"],
      ["waits", "wave"],
      ["tree", "tree"],
      ["above", "crowd"],
      ["station", "stop"],
    ]) {
      await page.evaluate(([id, what]) => (near(id, what, 12), line(12)), [id, what]);
      await see(`asks: ${what}`);
    }
    await page.evaluate(() => (ride("last", { x: 10 }), line(-9)));
    await see("asks: behind");
    await page.evaluate(() => (ride("last", { x: 10 }), line(10)));
    await see("asks: nothing there");
    for (const [what, x] of [
      ["coal", 30],
      ["meals", 112],
    ]) {
      await page.evaluate((x) => {
        ride("last");
        tap((innerWidth - Math.min(innerWidth - 16, 624)) / 2 + x, 56 + 78);
      }, x);
      await see(`asks: ${what}`);
    }
    await page.evaluate(() => {
      near("crowd", "above", 12);
      tap((innerWidth - Math.min(innerWidth - 16, 624)) / 2 + 172, 56 + 78);
    });
    await see("asks: how many would land");
    for (const [what, wagon, deck] of [
      ["engine", 0, 0],
      ["gun", 1, 0],
      ["beds", 1, 1],
      ["workshop", 2, 0],
      ["kitchen", 2, 1],
      ["garden", 3, 0],
    ]) {
      await page.evaluate(
        ([wagon, deck]) => {
          const s = ride("bridge");
          /* nobody in there, and at most three in a room */
          const free = [
            [0, 0],
            [3, 1],
            [2, 0],
          ].filter(([w, d]) => w !== wagon || d !== deck);
          s.people.forEach((p, i) => put(p.id, ...free[i % 2]));
          ticks(60, 0.02);
          tap(...train.at(wagon, deck));
        },
        [wagon, deck],
      );
      await see(`asks: ${what}`);
    }

    /* what happens on the way */
    for (const n of [1, 5]) {
      await page.evaluate((n) => {
        near("roofs", "horde", 0.02, { horde: n });
        put("mika", 2, 1);
        put("ida", 0, 0);
        ticks(4);
      }, n);
      await see(`jump on: ${n}`);
    }
    await page.evaluate(() => {
      near("tunnel", "tunnel", -2, { on: 5 });
      put("mika", 1, 1);
      ticks(3);
    });
    await see("the tunnel sweeps them off");
    await page.evaluate(() => (near("tunnel", "tunnel", -2), put("mika", 1, 0), ticks(3)));
    await see("bang");
    await page.evaluate(() => (ride("nobeds"), put("bo", 1, 1, { energy: 0.001 }), ticks(3)));
    await see("asleep on the floor");
    await page.evaluate(() => (ride("last", { food: 0.001 }), ticks(3)));
    await see("nothing to eat");
    await page.evaluate(() => (ride("last", { coal: 0.001 }), put("ida", 0, 0), ticks(3)));
    await see("no coal");
    await page.evaluate(() => (near("tree", "tree", 0.02), ticks(3)));
    await see("a tree");
    await page.evaluate(() => {
      /* this is said once in four seconds, and the page isn't that old yet */
      const now = performance.now.bind(performance);
      performance.now = () => now() + 5000;
      near("bridge", "bridge", -2);
      for (const w of train.state.wagons) w.hp = 80.1;
      ticks(3);
    });
    await see("the bridge breaks");
    await page.evaluate(() => (near("tunnel", "tunnel", 3), put("mika", 1, 0), ticks(1)));
    await see("before the tunnel");
    await page.evaluate(() => (near("bridge", "bridge", 3), ticks(1)));
    await see("before the bridge");
    for (const [what, id] of [
      ["one", "wave"],
      ["three", "family"],
    ]) {
      await page.evaluate((id) => (near(id, "waits", 1), put("ida", 0, 0), ticks(1)), id);
      await see(`before ${what} who waits`);
    }
    await page.evaluate(() => {
      near("family", "waits", -0.5, { waits: ["nell", "tor", "sam"] });
      window.jump = () => {
        Object.assign(train.state, { speed: 0.1, jump: 2.39 });
        ticks(2);
      };
      jump();
    });
    await see("on board, two are still there");
    await page.evaluate(() => jump());
    await see("on board, one is still there");
    await page.evaluate(() => jump());
    await see("on board, the last one");
    await page.evaluate(() => {
      const s = near("all", "bridge", -7.5, { waits: ["pia"] });
      s.next = train.level.line.findIndex((q) => q.ids?.[0] === "pia") + 1;
      more();
      jump();
    });
    await see("on board, on the bridge");
    for (const who of [[], ["bo"], ["bo", "nell", "tor"]]) {
      await page.evaluate((who) => (ride("stop"), more(who, 31), (train.state.on = 1), ticks(1)), who);
      await see(`the last wagon is about to break, ${who.length} in there`);
    }
    for (const who of [["bo"], ["bo", "nell"]]) {
      await page.evaluate((who) => (ride("bridge"), more(who), train.cut()), who);
      await see(`can't leave the wagon, ${who.length} in there`);
    }

    /* a footbridge: before it, and when they land on the engine */
    await page.evaluate(() => {
      window.alone = (id = "crowd", before = 0.02, more = {}) => {
        near(id, "above", before, more);
        train.state.people.forEach((p, i) => put(p.id, 1 + (i % 2), i >> 1));
      };
      alone("crowd", 3);
      ticks(1);
    });
    await see("before the footbridge");
    await page.evaluate(() => (alone("double", 2), ticks(1)));
    await see("before the footbridge over a weak bridge");
    await page.evaluate(() => (alone(), ticks(3)));
    await see("they land, and nobody is there");
    await page.evaluate(() => (alone(), put("ida", 0, 0), ticks(3)));
    await see("they land");
    await page.evaluate(() => (alone("crowd", -2, { top: 3 }), (train.state.wagons[0].hp = 31), ticks(1)));
    await see("the engine is about to break");
    await page.evaluate(() => (alone("crowd", -2, { top: 1, heave: 0.999 }), put("ida", 0, 0), ticks(3)));
    await see("the engine is free");
    await page.evaluate(() => (near("tunnel", "tunnel", -2, { top: 4 }), ticks(3)));
    await see("the tunnel sweeps the engine");
    for (const [what, id, last, pushed, coal] of [
      ["fast", "crowd", false, true, 60],
      ["no coal", "crowd", false, false, 0],
      ["the last stretch", "crowd", true, true, 60],
      ["the last stretch, nobody pushed", "crowd", true, false, 60],
      ["a weak bridge", "double", false, true, 60],
    ]) {
      await page.evaluate(
        ([id, last, pushed, coal]) => {
          alone(id, 0.02, { coal });
          if (last) {
            const i = train.level.line.findLastIndex((q) => q.what === "above");
            Object.assign(train.state, { x: train.level.line[i].at - 0.02, next: i });
          }
          if (pushed) put("ida", 0, 0);
          /* they land, and it breaks */
          ticks(2);
          train.state.wagons[0].hp = 0.001;
          end();
        },
        [id, last, pushed, coal],
      );
      await see(`the engine broke: ${what}`);
    }

    /* what went wrong, before a station and behind the last one, and the card that says so */
    for (const [where, next] of [
      ["before a station", 1],
      ["on the last stretch", 99],
    ]) {
      await page.evaluate((next) => {
        ride("stop", { x: next > 9 ? 110 : 40, next: Math.min(next, 4) });
        more();
        train.cut();
        ticks(1);
      }, next);
      await see(`leaves a wagon ${where}, asked once more`);
      await page.evaluate(() => (train.cut(), ticks(2)));
      await see(`a wagon is left ${where}`);
      await page.evaluate(() => (more([], 0.001), (train.state.on = 1), ticks(3)));
      await see(`a wagon breaks ${where}, nobody in it`);
      await page.evaluate(() => (more(["bo", "nell"], 0.001), (train.state.on = 1), ticks(3)));
      await see(`a wagon breaks ${where}, two in it`);
      await page.evaluate(() => ((train.state.waits = ["pia"]), ticks(3)));
      await see(`too fast ${where}`);
      await page.evaluate(() => ((train.state.over = "sea"), end()));
      await see(`the end, all that went wrong ${where}`);
    }

    /* the card at the end */
    for (const [what, id, change] of [
      ["everything", "last", {}],
      ["a shorter train", "last", { cut: 1 }],
      ["one has to walk", "last", { left: ["bo"] }],
      ["the sea", "sea", {}],
      ["the sea, two have to walk", "sea", { left: ["bo", "nell"] }],
      ["the very last journey", "all", {}],
      ["the harbour", "street", {}],
      ["caught", "last", { x: 40, over: "caught" }],
    ]) {
      await page.evaluate(([id, change]) => (ride(id, { over: "sea", ...change }), end()), [id, change]);
      await see(`the end: ${what}`);
    }
    for (const over of ["sea", "caught"]) {
      await page.evaluate((over) => {
        station("stop", "Mill Lane");
        document.querySelector(".gift").click();
        Object.assign(train.state, { over, cut: 1 });
        end();
      }, over);
      await see(`the end after a station: ${over}`);
    }
    await page.evaluate(() => (ride("stop"), goBack()));
    await see("the pause");

    /* the journeys: how far somebody is */
    for (const [what, n] of [
      ["a new one", 0],
      ["a few", 4],
      ["the first twelve", 12],
      ["everything", 24],
    ]) {
      await page.evaluate((n) => {
        train.save.done = Object.fromEntries(train.levels.slice(0, n).map((l) => [l.id, 2]));
        train.menu();
      }, n);
      await see(`the journeys: ${what}`);
    }
  },
  "the-little-hotel": async (page, see) => {
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 1;
      const WHOLE = ["desk", "bed", "towel", "tea", "milk", "case", "flood", "noise", "dark", "heart", "heart2"];
      /* a night that has begun, with everything explained already, or nothing */
      window.run = (id, know = [...WHOLE, "room", "room2"], t = 9) => {
        hotel.save.know = [...know];
        hotel.start(id);
        if (hotel.mode === "book") document.getElementById("on").click();
        hotel.state.t = t;
        hotel.tick(0.01);
      };
      window.end = (over, state) => {
        Object.assign(hotel.state, { over, ...state });
        hotel.tick(1.8);
        hotel.tick(0.01);
      };
      /* somebody has a room, or stands at the desk */
      window.lives = (i, n, wishes = []) => {
        const s = hotel.state,
          r = s.rooms[n];
        r.guest = i;
        Object.assign(s.guests[i], { is: "in", floor: r.floor, x: r.x - 8.5, room: n, t: 0, next: 9 });
        s.guests[i].wishes = wishes.map((need) => ({ need, left: 30, all: 40 }));
      };
      window.stands = (who) => {
        const s = hotel.state;
        Object.assign(s.guests[0], { who, is: "desk", x: 61, desk: { need: "noise", left: 30, all: 40 } });
        s.asks = 0;
      };
      window.says = (e) => {
        hotel.state.events.push(e);
        hotel.tick(0.05);
        hotel.tick(0.2);
      };
      window.press = (id) => {
        const [clientX, clientY] = hotel.at(id);
        document
          .getElementById("cv")
          .dispatchEvent(new PointerEvent("pointerdown", { isPrimary: true, bubbles: true, clientX, clientY }));
        hotel.tick(0.05);
      };
    });
    const WHO = ["tourist", "hurry", "quiet", "music", "family", "granny", "star", "couple"],
      nights = await page.evaluate(() => hotel.nights.map((n) => [n.id, !!n.book]));
    for (const [id, book] of nights) {
      if (book) {
        await page.evaluate((id) => hotel.start(id), id);
        await see(`${id}, the book`);
      }
      await page.evaluate((id) => run(id, undefined, 1), id);
      await see(id);
      await page.evaluate(() => goBack());
      await see(`${id}, pause`);
      await page.evaluate(() => (goBack(), end("done", { coins: 12 })));
      await see(`${id}, well done`);
      const hours = await page.evaluate(() => hotel.night.strike?.length ?? 0);
      for (let i = 0; i < hours; i++) {
        await page.evaluate(
          ([id, i]) => {
            run(id);
            Object.assign(hotel.state, { struck: i, t: hotel.night.strike[i].at - 9 });
            hotel.tick(0.05);
          },
          [id, i],
        );
        await see(`${id}, the clock ${i}`);
      }
    }
    /* the book of somebody who has been through such a night already */
    for (const id of ["low", "first"]) {
      await page.evaluate((id) => hotel.start(id), id);
      await see(`${id}, the book once more`);
    }
    /* who stands at the desk, with and without a right room, with and without the Swan. The sign needs a second to come up */
    for (const who of WHO)
      for (const id of ["book", "swan"])
        for (const room of [true, false]) {
          await page.evaluate(
            ([who, id, room]) => {
              run(id);
              stands(who);
              if (!room) for (const r of hotel.state.rooms) r.bed = "used";
              hotel.tick(0.6);
              hotel.tick(0.6);
            },
            [who, id, room],
          );
          await see(`at the desk: ${who}, ${id}${room ? "" : ", no room"}`);
        }
    await page.evaluate(() => {
      run("back");
      stands("granny");
      hotel.state.guests.forEach((q, i) => i && (q.is = "gone"));
      hotel.tick(0.6);
      hotel.tick(0.6);
    });
    await see("nobody else comes");
    for (const [what, change] of [
      ["wet paint", { shut: 999 }],
      ["taken", { guest: 1 }],
      ["not made yet", { bed: "used" }],
    ]) {
      await page.evaluate((change) => {
        run("book");
        stands("tourist");
        Object.assign(hotel.state.rooms[2], change);
        press("room2");
      }, change);
      await see(`the wrong key: ${what}`);
    }
    await page.evaluate(() => {
      run("paint");
      hotel.state.rooms[1].shut = 999;
      press("room1");
    });
    await see("a tap on wet paint");
    /* what is explained once */
    for (const need of ["towel", "tea", "milk", "case", "flood", "noise"]) {
      await page.evaluate((need) => (run("sat", []), lives(0, 2, [need]), hotel.tick(0.05)), need);
      await see(`the first time: ${need}`);
    }
    /* and with full hands */
    for (const item of ["sheets", "towel", "tea", "milk", "mop", "dirty", "case"]) {
      await page.evaluate((item) => {
        run("sat", []);
        lives(0, 2, [item === "towel" ? "tea" : "towel"]);
        hotel.state.porter.hold = [item, item];
        /* no room waits for white sheets */
        for (const r of hotel.state.rooms) r.bed = "clean";
        hotel.tick(0.05);
      }, item);
      await see(`full hands: ${item}`);
    }
    await page.evaluate(() => (run("tue", []), (hotel.state.porter.hold = ["sheets", "sheets"]), hotel.tick(0.05)));
    await see("full hands: the bed");
    await page.evaluate(() => (run("thu", []), (hotel.state.dark = true), hotel.tick(0.05)));
    await see("the first time: dark");
    await page.evaluate(() => {
      run("mon", []);
      Object.assign(hotel.state.guests[0], { is: "desk", x: 61 });
      hotel.tick(0.05);
    });
    await see("the first time: the desk");
    await page.evaluate(() => (run("tue", []), hotel.tick(0.05)));
    await see("the first time: the bed");
    await page.evaluate(() => {
      run("mon", ["desk", "bed", "towel", "tea", "case", "heart"]);
      /* whoever has read it once doesn't see it again */
      hotel.save.know = hotel.save.know.filter((k) => k !== "heart2");
      lives(0, 2);
      hotel.state.guests[0].hearts = 1;
      hotel.tick(0.05);
    });
    await see("the first time: forgotten");
    await page.evaluate(() => {
      run("book");
      hotel.save.know = hotel.save.know.filter((k) => k !== "room2");
      hotel.state.back = 1;
      hotel.tick(0.05);
    });
    await see("the first time: a wrong room");
    await page.evaluate(() => (run("swan"), (hotel.state.t = hotel.state.swan.until - 6), hotel.tick(0.05)));
    await see("the lamp goes out in a moment");
    /* what stands over their heads */
    for (const [name, e, who, sent] of [
      ["back from the Swan", { is: "bell", guest: 0 }, "granny", [0]],
      ["a sad one", { is: "in", guest: 0, room: 2, sad: true }, "granny"],
      ["the right room", { is: "in", guest: 0, room: 2, sad: false }, "granny"],
      ["any room", { is: "in", guest: 0, room: 2, sad: false }, "tourist"],
      ["to the Swan", { is: "sent", guest: 0 }, "granny"],
      ["the lamp", { is: "lamp" }, "granny"],
      ["hush", { is: "serve", guest: 0, need: "noise", coins: 7 }, "music"],
      ["an early one", { is: "early", guest: 0, coins: 16 }, "hurry"],
      ["forgotten", { is: "forgot", guest: 0 }, "granny"],
      ["somebody leaves", { is: "left", guest: 0 }, "granny"],
      ["no room is ready", { is: "full" }, "granny"],
      ["too loud", { is: "down", guest: 0, why: "too loud" }, "quiet"],
      ["no view", { is: "down", guest: 0, why: "no view" }, "star"],
      ["too many stairs", { is: "down", guest: 0, why: "too many stairs" }, "granny"],
      ["dry paint", { is: "open", room: 1 }, "granny"],
      ["hands full", { is: "hands" }, "granny"],
    ]) {
      await page.evaluate(
        ([e, who, sent]) => {
          run("swan");
          hotel.state.guests[0].who = who;
          lives(0, 2);
          hotel.state.sent = sent ?? [];
          says(e);
        },
        [e, who, sent],
      );
      await see(`it says: ${name}`);
    }
    /* the card in the morning */
    for (const [name, id, state] of [
      ["nobody forgotten, the book", "book", {}],
      ["one came back down", "book", { back: 1 }],
      ["one forgotten", "mon", { forgot: 1 }],
      ["one left", "tue", { left: 1, forgot: 2 }],
      ["two left", "tue", { left: 2, forgot: 4 }],
      ["lost", "tue", { lost: 1, left: 3, forgot: 6 }],
      ["lost, wrong rooms", "low", { lost: 1, left: 3, back: 4 }],
    ]) {
      await page.evaluate(
        ([id, { lost, ...state }]) => {
          run(id);
          end(lost ? "lost" : "done", { coins: 5, ...state });
        },
        [id, state],
      );
      await see(`the morning: ${name}`);
    }
    /* what went wrong with the Swan: nobody slept there, one came back, one or two slept there */
    for (const who of WHO)
      for (const [name, sent] of [
        ["nobody", []],
        ["came back", [0]],
        ["one slept", [1]],
        ["two slept", [1, 2]],
      ]) {
        if (!sent.length && who !== "star") continue;
        for (const over of who === "star" ? ["done", "lost"] : ["lost"]) {
          await page.evaluate(
            ([who, sent, over, i]) => {
              const all = ["tourist", "hurry", "quiet", "music", "family", "granny", "star", "couple"];
              run("back");
              const s = hotel.state;
              s.guests[0].who = who;
              s.guests[1].who = all[(i + 1) % 8];
              s.guests[2].who = all[(i + 3) % 8];
              s.sent = sent;
              for (const r of s.rooms) r.shut = 999;
              says({ is: "down", guest: 0, why: "no view" });
              end(over, { left: over === "lost" ? 3 : 1, back: 2 });
            },
            [who, sent, over, WHO.indexOf(who)],
          );
          await see(`the Swan, ${over}: ${who}, ${name}`);
        }
      }
    /* the long night */
    for (const [name, long, served] of [
      ["the first one", 0, 7],
      ["a new best", 7, 23],
      ["not the best", 23, 4],
    ]) {
      await page.evaluate(
        ([long, served]) => {
          hotel.save.long = long;
          run("long");
          hotel.state.served = served;
          hotel.tick(0.05);
        },
        [long, served],
      );
      await see(`the long night: ${name}`);
      await page.evaluate(() => goBack());
      await see(`the long night: ${name}, pause`);
      await page.evaluate(() => (goBack(), end("lost", { left: 3 })));
      await see(`the long night: ${name}, the end`);
    }
    /* the house, and the menu */
    for (const [name, n, builds, coins, long] of [
      ["a new one", 0, 0, 0, 0],
      ["in the week", 3, 1, 40, 0],
      ["after the week", 7, 4, 160, 0],
      ["at the Swan", 20, 7, 400, 12],
      ["everything", 24, 8, 999, 31],
    ]) {
      await page.evaluate(
        ([n, builds, coins, long]) => {
          Object.assign(hotel.save, {
            done: Object.fromEntries(hotel.nights.slice(0, n).map((q, i) => [q.id, 1 + (i % 3)])),
            best: n ? { mon: coins } : {},
            builds: ["sofa", "shoes", "wool", "kettle", "chute", "trolley", "lift", "attic"].slice(0, builds),
            long,
          });
          hotel.menu();
          hotel.tick(0.01);
        },
        [n, builds, coins, long],
      );
      await see(`the menu: ${name}`);
      await page.evaluate(() => (hotel.shop(), hotel.tick(0.01)));
      await see(`the house: ${name}`);
      await page.evaluate(() => {
        document.getElementById("card").scrollTop = 9999;
      });
      await see(`the house: ${name}, further down`);
    }
    await page.evaluate(() => {
      run("book");
      stands("star");
      hotel.tick(0.05);
    });
    await see("six rooms");
    await page.evaluate(() => (run("both"), end("done", { coins: 9 })));
    await see("the last night, nothing left to build");
    await page.evaluate(() => (hotel.menu(), document.getElementById("watch").click()));
    for (const [i, sec] of [0.1, 3.5, 3.5, 2, 1.7].entries()) {
      await page.evaluate((sec) => {
        for (let n = 0; n < sec * 20; n++) hotel.tick(0.05);
      }, sec);
      await see(`the ad, ${i}`);
    }
    await page.evaluate(() => {
      for (let n = 0; n < 40; n++) hotel.tick(0.05);
    });
    await see("the ad, the end");
  },
  "one-week-at-the-court": async (page, see) => {
    /* Two weeks, and everything in them is drawn anew each time. So the page plays many of them without showing them, and stops wherever
       somebody says something that was not on the screen before */
    await page.evaluate(() => {
      const W = court.week,
        said = new Set(),
        fresh = (lines) => lines.some((l) => !said.has(l.t)),
        click = (e) => {
          court.tick(1);
          e.click();
          court.tick(0.01);
        },
        /* whether a card or a panel has words in it that were not there before */
        news = (where) => {
          let yes = false;
          for (const e of document.querySelectorAll(`${where} *`)) {
            const t = [...e.childNodes]
              .filter((n) => n.nodeType === 3)
              .map((n) => n.data.trim())
              .join(" ");
            if (t && e.checkVisibility() && !said.has(t)) {
              said.add(t);
              yes = true;
            }
          }
          return yes;
        };
      /** One line after the other, until there are answers or the lines are over. */
      const listen = function* (lines, name) {
        for (const [i, l] of lines.entries()) {
          if (!said.has(l.t) || news("#panel")) {
            said.add(l.t);
            yield `${name}, ${i + 1}`;
          }
          if (i < lines.length - 1) click(document.getElementById("on"));
        }
      };
      const look = function* (far, n) {
        const go = far ? court.river : court.start,
          dice = W.dice(n * 31 + far),
          /* from somebody who chooses anyhow to somebody who knows everything */
          wise = n % 2 ? 1 : (n % 8) / 6,
          did = [];
        go(n, []);
        const beats = court.beats,
          asked = beats.filter((b) => b.kind === "choice"),
          /* every second time there is only one mistake in the week, so that the last card talks about that one */
          wrong = n % 2 ? asked[((n - 1) / 2) % asked.length] : null,
          /* some questions come only after another answer */
          first = { thanks: "lie", notes: "laugh", quiet: "accept", candle: "pretend" }[wrong?.id],
          /* and one can walk past every clue for it */
          blind = n % 4 === 1;
        let s = court.state;
        while (!s.end && s.at < beats.length) {
          const b = beats[s.at],
            name = `${far ? "river" : "court"} ${n}, ${b.id}`,
            here = () => go(n, [...did]);
          let m = "+";
          if (b.kind === "scene") {
            if (fresh(b.lines(s))) {
              here();
              yield* listen(b.lines(s), name);
            }
          } else if (b.kind === "rooms") {
            const open = b.rooms.filter((r) => !W.been(s, `${b.day}.${r}`));
            const past = open.filter((r) => !blind || !wrong?.clues.includes(`${b.day}.${r}`));
            m =
              (wrong ? null : open.find((r) => fresh(court.look(`${b.day}.${r}`).says(s)))) ??
              (past.length ? past : open)[Math.floor(dice() * (past.length || open.length))];
            const room = court.look(`${b.day}.${m}`);
            if (fresh([...b.lines, { t: court.look(`${b.day}.${open[0]}`).door }]) || fresh(room.says(s))) {
              here();
              if (news("#panel")) yield name;
              said.add(b.lines[0].t);
              click(document.querySelector(`[data-room="${m}"]`));
              yield* listen(room.says(s), `${name}, ${m}`);
            }
          } else {
            const all = b.options(s),
              top = Math.max(...all.map(W.worth)),
              good = all.filter((o) => W.worth(o) === top),
              some = b === wrong ? all.filter((o) => !good.includes(o)) : dice() < wise ? good : all,
              o =
                all.find((o) => o.id === first) ??
                some.find((o) => fresh(o.says)) ??
                some[Math.floor(dice() * some.length)] ??
                good[0];
            m = o.id;
            if (fresh(b.ask(s)) || fresh(all.map((o) => ({ t: o.text }))) || fresh(o.says)) {
              here();
              yield* listen(b.ask(s), name);
              for (const q of all) said.add(q.text);
              document.getElementById("chips").replaceChildren();
              click(document.querySelector(`[data-pick="${m}"]`));
              yield* listen(o.says, `${name}, ${m}`);
            }
          }
          s = W.move(beats, s, m);
          did.push(m);
          /* the notebook, when there is a new note in it or somebody thinks something else */
          const thinks = ["q", "g", "d"].map((k) => `${far} ${k} ${Math.max(-2, Math.min(5, s[k]))}`),
            note = b.kind === "rooms" ? [court.look(`${b.day}.${m}`).note(s)] : [];
          if (!s.end && s.at < beats.length && fresh([...note, ...thinks].map((t) => ({ t })))) {
            here();
            document.getElementById("book").click();
            if (news("#card")) yield `${name}, the notebook`;
            for (const t of [...note, ...thinks]) said.add(t);
            goBack();
          }
        }
        /* how it ended, and what would have been better */
        go(n, did);
        court.tick(1);
        if (news("#panel")) yield `${far ? "river" : "court"} ${n}, the end`;
      };
      window.weeks = (function* () {
        for (let n = 1; n <= 1200; n++) for (const far of [0, 1]) yield* look(far, n);
      })();
    });
    for (;;) {
      const step = await page.evaluate(() => weeks.next().value);
      if (!step) break;
      await see(step);
    }
    /* who you are: with hair, and with a scarf */
    await page.evaluate(() => court.mirror(court.menu));
    await see("who you are");
    await page.evaluate(() => {
      court.save.look.cut = 4;
      court.mirror(court.menu);
      document.querySelector('[data-turn="cut.1"]').click();
    });
    await see("who you are, with a scarf");
    /* the start page of the game: nothing yet, something new, and a week that is on, here and across the river */
    for (const [name, done, on, far] of [
      ["nothing yet", {}],
      ["the first week is on", {}, 1],
      ["the river is new", { spoons: 2 }],
      ["the river is new, a week is on", { spoons: 2 }, 1],
      ["both", { spoons: 2, frogs: 2 }],
      ["both, a week here", { spoons: 2, frogs: 2 }, 1],
      ["both, a week there", { spoons: 2, frogs: 2 }, 1, true],
    ]) {
      await page.evaluate(
        ([done, on, far]) => {
          court.save.done = done;
          if (on) (far ? court.river : court.start)(3, []);
          else court.save.week = null;
          court.menu();
        },
        [done, on, far],
      );
      await see(`the menu, ${name}`);
    }
    await page.evaluate(() => {
      for (const id of "scullery goats dungeon duke spoons captain reader inn seat crow lines barrel toll tuesday teacher frogs stay bridge".split(
        " ",
      ))
        court.save.done[id] = 1;
      court.menu();
    });
    await see("the menu, every end");
    /* a week that went wrong: the way back stands in the menu */
    await page.evaluate(() => {
      court.save.week = null;
      /* whatever comes first, every time: that never ends well */
      const did = [],
        W = court.week;
      court.start(5, []);
      for (let s = court.state; !s.end && s.at < court.beats.length; s = W.move(court.beats, s, did.at(-1))) {
        const b = court.beats[s.at];
        did.push(
          b.kind === "scene"
            ? "+"
            : b.kind === "rooms"
              ? b.rooms.find((r) => !W.been(s, `${b.day}.${r}`))
              : b.options(s).sort((x, y) => W.worth(x) - W.worth(y))[0].id,
        );
      }
      court.start(5, did);
      document.getElementById("lv").click();
    });
    await see("the menu, back to a day");
    /* the fake ad */
    await page.evaluate(() => {
      document.getElementById("watch").click();
      court.tick(0.1);
    });
    for (let i = 0; i < 3; i++) {
      await see(`the ad, ${i + 1}`);
      await page.evaluate(() => {
        court.tick(2.2);
        court.tick(0.1);
      });
      await see(`the ad, ${i + 1}, wrong`);
      await page.evaluate(() => {
        court.tick(2);
        court.tick(0.1);
      });
    }
    await see("the ad, the end");
  },
  "the-old-house": async (page, see, check) => {
    await page.evaluate(() => {
      const el = (id) => document.getElementById(id),
        is = (no, a) => !!no?.some((p) => Object.entries(p).every(([k, l]) => l.includes(a[k])));
      /* a click by code is at 0, 0, and there a card that is settling holds it: this one is beside everything */
      window.tap = (b) => b.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: -1, clientY: -1 }));
      window.press = (id) => {
        const [clientX, clientY] = attic.at(id);
        el("cv").dispatchEvent(new MouseEvent("click", { clientX, clientY }));
      };
      window.ask = (thing, who) => (tap(document.querySelector(`#bag [data-id="${thing}"]`)), press(who));
      /* everything there is to find, in the order of the hints. until(step) ends it earlier */
      window.find = (until = () => false) => {
        for (let n = 0; n < 60 && attic.todo.length && !until(attic.todo[0]); n++) {
          const [a, who] = attic.todo[0].split(">");
          if (who) ask(a, who);
          else press(a.split(":")[0]);
        }
      };
      window.say = (a) => {
        if (attic.mode === "play") tap(el("say"));
        for (const [gap, option] of Object.entries(a)) {
          tap(document.querySelector(`#card [data-gap="${gap}"]`));
          tap(document.querySelector(`#card [data-pick="${option}"]`));
        }
        tap(el("ok"));
      };
      /* an answer that this clue speaks against, and none of the others */
      window.against = (clue, others = []) => {
        const all = attic.c.gaps
          .reduce((l, g) => l.flatMap((a) => g.options.map((o) => ({ ...a, [g.id]: o.id }))), [{}])
          .filter((a) => !attic.c.apart || new Set(Object.values(a)).size === attic.c.gaps.length)
          .filter((a) => is(clue.no, a));
        return all.find((a) => !others.some((q) => is(q.no, a))) ?? all[0];
      };
      /* a day on the calendar, the same one in every year */
      const D = Date;
      window.onDay = (n) =>
        (window.Date = class extends D {
          constructor(...a) {
            if (a.length) super(...a);
            else super(2027, 0, 1 + n, 12);
          }
        });
    });
    /* the words of a room are in their box, without anything to scroll */
    const words = async (step) => {
      await see(step);
      const [high, room, says] = await page.evaluate(() => {
        const e = document.getElementById("talk");
        return [e.scrollHeight, e.clientHeight, e.textContent.trim().replace(/\s+/g, " ")];
      });
      check(high <= room + 1, `${step}: the box is ${room} high, and the words need ${high}:`, says);
    };

    /* every caption of the ad */
    await page.evaluate(() => (tap(document.getElementById("watch")), attic.tick(0.05)));
    for (const n of [1, 2, 3, 4]) {
      await see(`the ad, ${n}`);
      await page.evaluate(() => {
        const cap = document.getElementById("cap"),
          was = cap.textContent;
        for (let i = 0; i < 200 && cap.textContent === was && attic.mode === "ad"; i++) attic.tick(0.05);
      });
    }

    const ids = await page.evaluate(() => attic.ids),
      nothing = new Set();
    for (const id of ids) {
      await page.evaluate((id) => attic.start(id, true), id);
      await words(`${id}, new`);
      const { things, people } = await page.evaluate(() => attic.c);
      /* everything to see and to hear, and the things behind other things after those */
      for (let n = 0, left; (left = await page.evaluate(() => attic.todo[0])) && n < 60; n++) {
        const [a, who] = left.split(">");
        if (who) await page.evaluate(([a, who]) => ask(a, who), [a, who]);
        else await page.evaluate((a) => press(a), a.split(":")[0]);
        await words(`${id}, ${left}`);
      }
      /* what everybody says about everything. The words for a thing that means nothing to somebody come once */
      for (const q of things)
        for (const p of people) {
          const key = `${q.id}>${p.who}`,
            about = await page.evaluate((key) => attic.c.asks[key], key);
          if (p.says.some((s) => s.lie === q.id)) continue;
          await page.evaluate(([a, who]) => ask(a, who), [q.id, p.who]);
          const said = await page.evaluate(() => document.getElementById("words").textContent);
          if (about || !nothing.has(said)) await words(`${id}, ${key}`);
          nothing.add(said);
        }
      await page.evaluate(() => tap(document.getElementById("notes")));
      await see(`${id}, the notes`);
      await page.evaluate(() => goBack());
      /* and every gap with what fits into it */
      for (const { id: gap } of await page.evaluate(() => attic.c.gaps)) {
        await page.evaluate((gap) => {
          if (attic.mode === "play") tap(document.getElementById("say"));
          tap(document.querySelector(`#card [data-gap="${gap}"]`));
        }, gap);
        await see(`${id}, the gap ${gap}`);
      }

      /* every reason why an answer can't be, each with as little known as it needs */
      for (const [n, q] of things.entries()) {
        if (!q.why) continue;
        await page.evaluate(
          ([id, n]) => {
            attic.start(id, true);
            const { things } = attic.c,
              q = things[n];
            if (q.in || q.with) find();
            else press(q.id);
            say(against(q, things.filter((o) => o !== q))); // prettier-ignore
          },
          [id, n],
        );
        await see(`${id}, not with ${q.id}`);
      }
      for (const [i, p] of people.entries())
        for (const [n, s] of p.says.entries()) {
          if (!s.why && !s.now?.why) continue;
          await page.evaluate(
            ([id, i, n]) => {
              attic.start(id, true);
              const p = attic.c.people[i],
                s = p.says[n],
                clue = s.now ?? s,
                rest = [
                  ...attic.c.things,
                  ...attic.c.people.flatMap((p) => p.says.map((s) => (s.lie ? (s.now ?? {}) : s))),
                ].filter((o) => o !== clue);
              if (s.now || s.with) find();
              else for (let k = 0; k <= n; k++) press(p.who);
              say(against(clue, rest));
            },
            [id, i, n],
          );
          await see(`${id}, not with ${p.who}:${n}`);
        }

      /* and the end, page by page */
      await page.evaluate((id) => (attic.start(id, true), find(), say(attic.c.answer)), id);
      for (let n = 1, more = true; more && n < 6; n++) {
        await see(`${id}, the end, ${n}`);
        more = await page.evaluate(() => {
          if (document.getElementById("ag")) return false;
          tap(document.getElementById("nx"));
          return true;
        });
      }
    }

    /* the hints, and answers that come too early */
    await page.evaluate(() => (attic.start("a1", true), tap(document.getElementById("hint"))));
    await words("a hint: a thing");
    await page.evaluate(() => (find((q) => q.includes(":")), tap(document.getElementById("hint"))));
    await words("a hint: somebody");
    await page.evaluate(() => (attic.start("a1", true), tap(document.getElementById("notes"))));
    await see("no notes yet");
    await page.evaluate(() => (goBack(), tap(document.getElementById("say"))));
    await see("the answer, still empty");
    await page.evaluate(() => say(attic.c.answer));
    await see("too early, many answers");
    await page.evaluate(() => (attic.start("b2", true), find((q) => q.includes(">")), tap(document.getElementById("hint")))); // prettier-ignore
    await words("a hint: show it");
    await page.evaluate(() => say(attic.c.answer));
    await see("too early, somebody isn't honest");
    await page.evaluate(() => {
      attic.ids.find((id) => (attic.start(id, true), find(() => attic.left === 2), attic.left === 2));
      say(attic.c.answer);
    });
    await see("too early, two answers");
    await page.evaluate(() => (attic.start("a1", true), find(), tap(document.getElementById("hint"))));
    await words("a hint: a thought");
    await page.evaluate(() => tap(document.querySelector("#bag button")));
    await words("a thing in the hand");
    await page.evaluate(() => {
      attic.ids.find((id) => (attic.start(id, true), attic.c.apart));
      const shared = attic.c.gaps[0].options.find((o) => attic.c.gaps[1].options.some((q) => q.id === o.id)).id;
      say(Object.fromEntries(attic.c.gaps.map((g) => [g.id, (g.options.find((o) => o.id === shared) ?? g.options[0]).id]))); // prettier-ignore
    });
    await see("the same thing twice");
    await page.evaluate(() => (attic.start("b1", true), goBack()));
    await see("the pause in the second letter");
    /* solved, but not at once */
    await page.evaluate(() => {
      attic.save.done = {};
      attic.start("a1", true);
      find();
      say({ ...attic.c.answer, [attic.c.gaps[0].id]: attic.c.gaps[0].options.find((o) => o.id !== attic.c.answer[attic.c.gaps[0].id]).id }); // prettier-ignore
      say(attic.c.answer);
      for (let n = 0; n < 6 && !document.getElementById("ag"); n++) tap(document.getElementById("nx"));
    });
    await see("solved with the second answer");

    /* cases of the day until everything has been missing, said and seen there once */
    const days = await page.evaluate(() => {
      const had = new Set(),
        first = Math.floor(Date.UTC(2027, 0, 1) / 864e5);
      return [...Array(400).keys()].filter((n) => {
        const c = attic.daily(first + n),
          l = [
            c.intro,
            c.line,
            ...c.end,
            ...c.things.flatMap((q) => [q.name, q.look, q.why]),
            ...c.people.map((p) => p.says[0].text),
            ...c.gaps[1].options.map((o) => o.name),
          ].filter((s) => s && !had.has(s));
        l.forEach((s) => had.add(s));
        return l.length;
      });
    });
    const once = new Set();
    for (const n of days) {
      const c = await page.evaluate((n) => {
        onDay(n);
        attic.menu();
        attic.start("today", true);
        return attic.c;
      }, n);
      await words(`day ${n}`);
      for (const [key, s] of [
        ...c.things.map((q) => [q.id, q.look]),
        ...c.people.map((p) => [p.who, p.says[0].text]),
      ]) {
        await page.evaluate((key) => press(key), key);
        if (!once.has(s)) await words(`day ${n}, ${key}`);
        once.add(s);
      }
      if (c.things.some((q) => q.why && !once.has(q.why)))
        for (let k = 0; k < 14; k++) {
          await page.evaluate(() => tap(document.getElementById("hint")));
          await words(`day ${n}, hint ${k + 1}`);
        }
      for (const q of c.things) once.add(q.why);
      await page.evaluate(() => tap(document.getElementById("say")));
      await see(`day ${n}, the answer`);
      await page.evaluate(() => say(attic.c.answer));
      await see(`day ${n}, the end`);
      await page.evaluate(() => tap(document.getElementById("nx")));
      await see(`day ${n}, done`);
    }

    /* the menu at every hour, and with every row of days */
    for (const [letter, from, to] of [
      [0, 0, 8],
      [1, 8, 18],
      [2, 18, 25],
    ])
      for (let n = from; n <= to; n++) {
        await page.evaluate(
          ([letter, n]) => {
            attic.save.done = Object.fromEntries(attic.ids.slice(0, n).map((id, i) => [id, 1 + (i % 2)]));
            attic.menu(letter);
          },
          [letter, n],
        );
        await see(`the menu: letter ${letter + 1}, ${n} rooms done`);
      }
    for (const [what, day, row] of [
      ["done today", 0, 1],
      ["done today, some days in a row", 0, 5],
      ["done yesterday", -1, 1],
      ["done yesterday, some days in a row", -1, 5],
    ]) {
      await page.evaluate(
        ([day, row]) => {
          onDay(0);
          attic.save.today = { day: Math.floor(Date.UTC(2027, 0, 1) / 864e5) + day, row };
          attic.menu();
        },
        [day, row],
      );
      await see(`the menu: ${what}`);
    }

    /* the letters: each one again, and each one when it comes */
    for (const [n, done] of [
      [0, 0],
      [1, 8],
      [2, 18],
    ]) {
      await page.evaluate(
        ([n, done]) => {
          attic.save.done = Object.fromEntries(attic.ids.slice(0, done).map((id) => [id, 2]));
          attic.menu(n);
          tap(document.getElementById("read"));
        },
        [n, done],
      );
      await see(`letter ${n + 1}, and who is who`);
      if (!n) continue;
      await page.evaluate(() => (goBack(), tap(document.getElementById("go"))));
      await see(`letter ${n + 1} comes`);
    }
  },
  "spell-your-way-out-tr": turkish,
  "spell-your-way-out-fa": persian,
};

/** Nobody has chosen anything: the languages of the phone decide, in Telegram the one of Telegram. A choice goes before both. */
const whose = async (page, check, look, games, at) => {
  const phone = (...list) =>
      page.addInitScript(
        (l) => Object.defineProperty(navigator, "languages", { configurable: true, get: () => l }),
        list,
      ),
    is = async (want, when, where = "index.html") => {
      await page.goto("about:blank");
      await page.goto(`${at}${where}`);
      const now = await page.evaluate(() => document.documentElement.lang);
      check(now === want, when, "gets", now, "and not", want);
    };
  for (const [want, ...list] of [
    ["en", "en-US", "en"],
    ["tr", "tr-TR", "tr", "en-US", "en"],
    ["fa", "fa-IR"],
    ["en", "de-DE", "de"],
    ["en", "en-GB", "tr-TR"],
    ["fa", "de-DE", "fa"],
    ["en"],
  ]) {
    await phone(...list);
    await is(want, `a phone in ${list.join(", ") || "nothing"}`);
  }
  check(!(await page.evaluate(() => "language" in localStorage)), "looking at it already counts as a choice");
  await phone("tr-TR");
  /* a game that is made in one language ("only") speaks it on every phone */
  for (const [g, l] of Object.entries(onlyIn()))
    if (games.includes(g)) await is(l, `${g}, which is made in ${LANGUAGES[l]},`, `${g}/index.html`);
  const other = games.find((g) => !has(g, "tr") && !onlyIn()[g]);
  if (other) await is("en", `${other}, which has no Turkish,`, `${other}/index.html`);
  const user = encodeURIComponent(new URLSearchParams({ user: JSON.stringify({ id: 1, language_code: "fa" }) }));
  await is("fa", "Telegram in Persian on a Turkish phone", `index.html#tgWebAppData=${user}&tgWebAppVersion=9.6`);
  await page.evaluate(() => sessionStorage.clear());
  /* Turkish by itself, English chosen in Settings: it stays English, everywhere */
  await is("tr", "Settings on a Turkish phone", "settings.html");
  await look("offered");
  await page.click("#languages button >> nth=0");
  await page.waitForFunction(() => document.documentElement.lang === "en");
  await is("en", "after choosing English the start page");
  if (games.includes("dig-to-the-fish")) await is("en", "after choosing English a game", "dig-to-the-fish/index.html");
};

/** On a tall phone the letters of these games grow faster than the room for them, so they are looked at there, too. */
export const TALL = ["something-is-wrong"];

/** The visits: [name, go(page, check, look)] for each language. at: the address of the website. */
export const spoken = (games, at) => [
  ["whose language", (page, check, look) => whose(page, check, look, games, at)],
  ...Object.keys(LANGUAGES).flatMap((l) => {
    const open = async (page, check, where) => {
        await page.goto(`${at}${where}?language=${l}`);
        await page.evaluate(() => document.fonts.ready);
        const is = await page.evaluate(() => [
          document.documentElement.lang,
          document.documentElement.dir,
          location.search,
        ]);
        check(is.join() === `${l},${l === "fa" ? "rtl" : ""},`, where, "opens as", is.join());
        check(await page.evaluate(sameLoose), where, "writes in another way on a canvas that is not in the page");
      },
      seeing = (page, check, look, game) => {
        const own = ownWords(game);
        return async (step, picture) => {
          for (const w of await page.evaluate(unreadable)) check(own(w), `${step}:`, w);
          if (picture) await look(picture);
        };
      };
    return [
      ...games
        .filter((g) => has(g, l))
        .map((g) => [
          `${g} in ${l}`,
          async (page, check, look) => {
            const see = seeing(page, check, look, g);
            check(GAMES[g], "tools/spoken.mjs does not know what to look at");
            /* A click of a script lies at 0,0, where a card that has just gone still catches taps for a moment, and the visit would skip a
               step without a word. A finger is never there. */
            await page.addInitScript(() => {
              HTMLElement.prototype.click = function () {
                this.dispatchEvent(
                  new MouseEvent("click", { bubbles: true, cancelable: true, clientX: -1, clientY: -1 }),
                );
              };
            });
            await open(page, check, `${g}/index.html`);
            /* one game begins without an ad */
            if (await page.locator("#skip").count()) {
              await see("the ad", "ad");
              await page.click("#skip");
              /* after the ad there is a card with a button, or the first level at once */
              await page.waitForSelector(".go:visible, #ready:visible");
            }
            await see("your turn", "your turn");
            if (await page.locator(".go:visible").count()) await page.click(".go:visible");
            await page.waitForTimeout(300);
            await page.evaluate(() => document.getElementById("ok")?.click());
            await see("a level", "level");
            await page.evaluate(() => goBack());
            await see("the pause", "pause");
            await page.evaluate(() => goBack());
            await page.waitForTimeout(300);
            await see("the menu", "menu");
            await GAMES[g]?.(page, see, check);
          },
        ]),
      [
        `the start page in ${l}`,
        async (page, check, look) => {
          const see = seeing(page, check, look);
          await open(page, check, "index.html");
          await see("the start page", "start");
          const tiles = await page.evaluate(() =>
            [...document.querySelectorAll("a.game")].map((a) => [
              a.getAttribute("href").split("/")[0],
              !!a.querySelector(".english"),
            ]),
          );
          for (const [g, english] of tiles) check(english !== has(g, l), g, english ? "is marked EN" : "has no EN");
          /* the game played last stands above them, with its level */
          if (games.includes("dig-to-the-fish")) {
            await page.goto(`${at}dig-to-the-fish/index.html`);
            await page.evaluate(() => digfish.go("two-ponds"));
            await page.goto(`${at}index.html`);
            await page.waitForSelector("#last:visible");
            await see("the game played last", "last");
          }
          /* the ones that speak it come first */
          const rest = tiles.findIndex(([, english]) => english);
          check(
            rest < 0 || !tiles.slice(rest).some(([, english]) => !english),
            "a translated game stands below an English one",
          );
          await page.click("#settings");
          await page.waitForSelector("#languages:visible");
          await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
          await see("Settings", "settings");
          /* and back to English: nothing of the other language stays */
          await page.click("#languages button >> nth=0");
          await page.waitForFunction(() => document.documentElement.lang === "en");
          check(
            (await page.textContent("h1")) === "Settings",
            "after English the page says",
            await page.textContent("h1"),
          );
          await page.goto(`${at}index.html`);
          /* only the games that are made in one language ("only") have a sign there, and it says which */
          const signs = await page.evaluate(() =>
              [...document.querySelectorAll("a.game:has(.english)")].map((a) => [
                a.getAttribute("href").split("/")[0],
                a.querySelector(".english").textContent,
              ]),
            ),
            foreign = Object.entries(onlyIn()).map(([g, l]) => [g, l.toUpperCase()]);
          check(
            `${signs.sort()}` === `${foreign.sort()}`,
            "in English the tiles with a sign are",
            signs,
            "and not",
            foreign,
          );
          check(
            !(await page.evaluate(() =>
              performance.getEntriesByType("resource").some((r) => r.name.includes("/languages/")),
            )),
            "an English page loads another language",
          );
        },
      ],
    ];
  }),
];
