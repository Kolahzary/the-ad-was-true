// "More levels, please!" and "Something is broken?", in every game. between.js loads it, and a game needs nothing for it but what all have:
//   - its card is #card or #modal, and the pause card has a button with data-all: the way to tell us what is broken stands next to it
//   - its list of levels is #menu, or #levels: the wish stands at its end, above the button for the fake ad
//   - whoever has won the last level, or all of them, finds the wish on the card as well
// In Telegram, whoever has finished everything can say "Tell me when there are more" there instead: the wish and the news (letters.js) in one tap.
// Both lead to the bot in Telegram. Opened there, the wish needs one tap and no chat.
const BOT = "https://t.me/theadwastruebot",
  /** For how many levels of each game somebody has wished already. With a dash: it stays on this device, see collect() in progress.js. */
  KEPT = "more-levels",
  /** Kept by letters.js: the bot writes when there is something new. */
  ON = "news-letters";
const STYLE = `
.ask{display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:46px;padding:4px 8px;border:0;
  border-radius:14px;font:inherit;font-weight:800;font-size:15px;line-height:1.15;text-align:center;text-decoration:none;
  color:var(--ink,#22123a);background:#eeddb2;box-shadow:inset 0 -4px #d3bd86;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ask:focus-visible{outline:4px solid #ff7a3d;outline-offset:2px}
.ask:disabled{opacity:1;cursor:default}
.ask-in{flex:1}
.ask-row{width:100%;margin-top:10px}
.ask-as,.ask-as:visited{color:var(--ink,#22123a)}
.ask-as{display:grid;place-items:center;box-sizing:border-box;text-align:center;text-decoration:none}
.ask-big{margin-bottom:10px;font-size:20px}
.ask-big.ask-tell{padding:0 10px;font-size:17px;line-height:1.1}
.ask-as:disabled{opacity:1;filter:none;color:var(--ink,#22123a);cursor:default}
.ask-said{width:100%;margin:10px 0 0;font-weight:800;font-size:15px;line-height:1.3;text-align:center}
.ask-end .ask-said{flex:1;margin:0;align-self:center}
.ask-end{display:flex;gap:10px;max-width:420px;margin:22px auto 0}`;

/** store: localStorage. levels(): dist/lib/levels.json. built: the day of the build. */
export const asks = (between, game, store, levels, built) => {
  const t = between.text,
    kept = () => {
      try {
        const v = JSON.parse(store.getItem(KEPT));
        return v && typeof v === "object" ? v : {};
      } catch {
        return {};
      }
    },
    make = (tag, cls, words) => {
      const b = document.createElement(tag);
      b.className = cls;
      b.textContent = words;
      return b;
    },
    /* the phone asks which app should open it, or shows Telegram's page. In Telegram between.js opens the chat */
    link = (cls, words, start) => {
      const a = make("a", cls, words);
      a.href = `${BOT}?start=${start()}`;
      a.target = "_blank";
      a.rel = "noopener";
      /* as it is when somebody taps */
      a.addEventListener("click", () => (a.href = `${BOT}?start=${start()}`), true);
      return a;
    };
  let all = null;
  const mine = () => all?.[game],
    many = () => mine()?.levels.length ?? 0,
    wished = () => many() > 0 && kept()[game] === many(),
    done = () => {
      try {
        const s = JSON.parse(store.getItem(mine().save)) ?? {};
        return s.done ?? s.stars ?? {};
      } catch {
        return {};
      }
    };
  /** bug-<game>_<level>_<place><day of the build>: what a link to the bot may hold, 64 letters, figures, _ and -. */
  const where = () => {
    const level = `${between.level?.id ?? ""}`.replace(/[^\w-]/g, "").replaceAll("_", "-"),
      place = between.telegram ? "t" : location.host === "appassets.androidplatform.net" ? "a" : "w",
      end = `${place}${built.replace(/\D/g, "")}`;
    return `bug-${game}_${level.slice(0, 64 - 6 - game.length - end.length)}_${end}`;
  };
  /* cards with a look of their own: like the button next to it */
  const like = (b, cls) => (b?.classList.contains("alt") ? `ask-as ${b.className}` : `ask ${cls}`);
  const bug = (cls) => link(cls, t("Something is broken?"), where);
  const on = () => {
      try {
        return !!between.letters && !!store.getItem(ON);
      } catch {
        return false;
      }
    },
    /* every level there is, not only the last one */
    finished = () => {
      const won = done();
      return many() > 0 && mine().levels.every(([id]) => won[id]);
    },
    keep = () => {
      try {
        store.setItem(KEPT, JSON.stringify({ ...kept(), [game]: many() }));
      } catch {
        /* private mode */
      }
    };
  /** Is it still on? No answer, as on a slow connection, is not a yes: asked again, a little later each time. Opened too long ago: the bot won't say. */
  const still = async () => {
    for (let wait = 4; wait < 200; wait *= 2)
      try {
        return await (await between.letters()).look();
      } catch (e) {
        if (e.name === "Old") break;
        await new Promise((ok) => setTimeout(ok, wait * 1000));
      }
    return true;
  };
  let told = null;
  /** One tap for both: the wish, and a message when it is there. */
  const tell = (cls) => {
    const b = make("button", `${cls} ask-tell`, t("Tell me when there are more")),
      said = make("p", "ask-said", t("I'll tell you when there are more"));
    b.onclick = async () => {
      b.disabled = true;
      b.textContent = t("One moment");
      /* null: this Telegram or this bot can't. Then it is a wish as before */
      const writes = await between
          .letters()
          .then((l) => l.begin())
          .catch(() => null),
        is = await between.wish(game, writes !== null);
      if (is === "noted") keep();
      if (writes) return b.replaceWith(said);
      b.textContent =
        {
          noted: writes === null ? t("Noted! I'll write to you.") : t("Noted. I won't write to you."),
          enough: t("Three wishes today. More tomorrow!"),
        }[is] ?? t("That didn't work. Once more?");
      b.disabled = is === "noted" || is === "enough";
    };
    if (!on()) return b;
    /* so the bot hears at once that this one is finished. And it may have been told in the chat to stop */
    told ??= still();
    told.then((still) => still || said.replaceWith(b));
    return said;
  };
  const more = (cls) => {
    if (between.letters && between.wish && finished()) return tell(cls);
    const words = t("More levels, please!");
    if (!between.wish) return link(cls, words, () => `more-${game}`);
    const b = make("button", cls, wished() ? t("More levels: noted!") : words);
    b.disabled = wished();
    b.onclick = async () => {
      b.disabled = true;
      b.textContent = t("One moment");
      const is = await between.wish(game);
      b.textContent =
        {
          noted: t("Noted! I'll write to you."),
          enough: t("Three wishes today. More tomorrow!"),
        }[is] ?? t("That didn't work. Once more?");
      b.disabled = is === "noted" || is === "enough";
      if (is === "noted") keep();
    };
    return b;
  };

  /** What a card gets. It is written anew each time, so this looks each time. */
  const card = (c) => {
    if (c.querySelector(".ask, .ask-as, .ask-said") || !c.querySelector("button")) return;
    const to = c.querySelector("[data-all]"),
      row = to?.closest(".two, .two2");
    if (to) {
      /* a start card is no pause: some games have their list there */
      if (c.querySelector("h1")) {
        if (many()) (row ?? to).after(more(like(to, "ask-row")));
        return;
      }
      if (row?.children.length === 1) row.append(bug(like(to, "ask-in")));
      else (row ?? to).after(bug(like(to, "ask-row")));
      return;
    }
    const { id, lost } = between.level ?? {};
    if (id === undefined || lost || !mine() || (wished() && !(on() && finished()))) return;
    const won = done(),
      order = mine().levels.map(([k]) => k);
    if (!won[id] || !(id === order.at(-1) || order.every((k) => won[k]))) return;
    /* a card in the middle of the level: whoever plays one once more */
    if (!between.level.won) return;
    const rows = c.querySelectorAll(".two, .two2, .go"),
      big = c.querySelector(".go:not(.alt)");
    if (!rows.length) return;
    /* nothing comes next: then this is the big button */
    if (big) rows[rows.length - 1].after(more(like(c.querySelector(".alt"), "ask-row")));
    else rows[0].before(more("go ask-as ask-big"));
  };
  return {
    begin: async () => {
      const style = document.createElement("style");
      style.textContent = STYLE;
      document.head.append(style);
      const cards = ["card", "modal"].map((id) => document.getElementById(id)).filter(Boolean),
        look = () => cards.forEach(card);
      new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
      look();
      all = await levels();
      const list = document.getElementById("levels") ?? document.querySelector("#menu > div"),
        ad = list?.querySelector("#watch");
      if (list) {
        /* some games have no pause card: there this is the only place to say it */
        const end = make("div", "ask-end", "");
        end.append(...(many() ? [more("ask ask-in")] : []), bug("ask ask-in"));
        if (ad) ad.before(end);
        else list.append(end);
      }
      look();
    },
  };
};
