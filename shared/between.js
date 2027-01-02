// What the games share with each other and with the start page. Every page loads it first, from lib/between.js.
// Plain script, no build step: the start page uses it as it is.
{
  const lib = document.currentScript?.src;
  /* What is new, for the start page: { note, games }, the last note read and the games that are no longer new.
     Empty for someone who has never been here: to them nothing is new. No entry at all: they played before there was one. */
  const store = (news) => {
    try {
      localStorage.news = JSON.stringify(news);
    } catch {
      /* private mode */
    }
  };
  let first = false;
  try {
    first = !Object.keys(localStorage).length;
  } catch {
    /* private mode */
  }
  /* saved when they start playing or leave, not before */
  addEventListener("pagehide", () => {
    if (first && !news()) store({});
  });
  const news = () => {
    try {
      const n = JSON.parse(localStorage.news || "null");
      if (n && typeof n === "object") return n;
    } catch {
      /* private mode, or not ours */
    }
    return null;
  };
  const opened = (game) => {
    const n = news();
    if (first && !n) store({});
    if (Array.isArray(n?.games) && !n.games.includes(game)) store({ ...n, games: [...n.games, game] });
  };
  /* Sound is one switch for all games. Until 1.7 each game had its own, and those versions can still be played in the app: they
     read and write the old names, so every change goes there too, and a change made there counts here. */
  const OLD = ["army", "pin", "tower", "hold", "dog", "king", "freeze", "wall", "picnic"].map((k) => k + "Mute");
  let muted = false;
  const mute = (on) => {
    muted = on;
    try {
      for (const k of ["mute", ...OLD]) localStorage[k] = on ? "1" : "0";
    } catch {
      /* private mode */
    }
  };
  try {
    const now = localStorage.mute,
      old = OLD.map((k) => localStorage[k]).filter((v) => v === "0" || v === "1");
    /* the first time: muted in one game means quiet in all, a sound nobody expects is worse than a tap to get it back */
    if (now !== "0" && now !== "1") {
      if (old.length) mute(old.includes("1"));
    } else if (old.some((v) => v !== now)) mute(now === "0");
    else muted = now === "1";
  } catch {
    /* private mode */
  }
  /* A tablet is held as close as a phone but has far more room: there everything is drawn larger, text, buttons and game alike.
     Every page is laid out for a phone's width in points, so a larger scale is all it takes. Computers ignore this. */
  const view = document.querySelector('meta[name="viewport"]'),
    scale = () => window.visualViewport?.scale || 1;
  let grown = 1;
  const grow = () => {
    const short = Math.min(innerWidth, innerHeight) * scale(),
      k = Math.round(Math.min(1.4, Math.max(1, short / 600)) * 100) / 100;
    if (!view || Math.abs(k - grown) < 0.02) return;
    grown = k;
    view.content = `${k > 1 ? "" : "width=device-width,"}initial-scale=${k},viewport-fit=cover`;
  };
  grow();
  addEventListener("resize", grow);
  window.between = {
    /** Real pixels per point, for a canvas. */
    dots: () => (window.devicePixelRatio || 1) * Math.max(1, scale()),
    /** Sound is off, in every game. */
    muted: () => muted,
    mute,
    /** The start page. The app knows it by exactly this address: there it may switch to a new version. */
    home: () => {
      location.href = "../index.html";
    },
    /** A level starts, the fake ad doesn't count: the start page offers this game first. at: the level's name, if the save doesn't say enough.
        id: the level, when this is a new try at it, and not when somebody goes on where they were. See tried() below. */
    played: (at = "", id) => {
      between.tried(id);
      const game = location.pathname.split("/").at(-2);
      opened(game);
      try {
        localStorage.lastGame = JSON.stringify({ game, at, in: between.language });
      } catch {
        /* private mode */
      }
    },
    /** What this player has not seen yet. games: all there are now, note: the number of the newest note. Both only grow. */
    news: (games, note) => {
      /* the nine games of version 1.7, before anything was marked */
      const OLDER =
        "army-and-gates pull-the-pin number-tower hold-the-path save-the-dog save-the-king freezing-town king-on-the-wall picnic-panic";
      let n = news() ?? (first ? {} : null);
      if (!Array.isArray(n?.games)) store((n = n ? { note, games } : { note: 0, games: OLDER.split(" ") }));
      return { games: games.filter((g) => !n.games.includes(g)), note: !(n.note >= note) };
    },
    /** How many new levels wait in games that somebody had finished, { game: n }. The start page shows it after everything else, so nobody waits. */
    waiting: async () => {
      const [{ waiting, wonIn }, all] = await Promise.all([
          import(new URL("more.js", lib).href),
          fetch(new URL("levels.json", lib)).then((r) => r.json()),
        ]),
        out = {};
      for (const [game, entry] of Object.entries(all)) {
        /* an older list of levels has no sets */
        const { sets, levels } = entry,
          won = wonIn(localStorage, game, entry),
          n =
            won &&
            sets &&
            waiting(
              won,
              levels.map(([id]) => id),
              sets,
            );
        if (n) out[game] = n;
      }
      return out;
    },
    /** This game is no longer new. */
    opened,
    /** The note was read. */
    noted: (note) => {
      const n = news();
      if (n) store({ ...n, note: Math.max(note, n.note || 0) });
    },
    /** What is saved has changed behind this game's back: it starts again and saves nothing any more, see saved.ts. */
    afresh: () => {
      between.old = true;
      location.reload();
    },
    /** The names under which this game keeps its saves, see saved.ts. */
    reads: new Set(),
    /** The game played last, { game, at }, or null. at: the level's name, empty when it is in another language than this page. */
    last: () => {
      try {
        const { game, at, in: spoken } = JSON.parse(localStorage.lastGame);
        if (typeof game !== "string") return null;
        /* the name was kept as the game said it. In another language than the game would speak now it is left out. Older saves don't say which
           one it was: plain letters are English */
        const was = spoken ?? (/^[ -~]*$/.test(at) ? "en" : ""),
          fits = was === between.languages.of(game);
        return { game, at: typeof at === "string" && fits ? at : "" };
      } catch {
        return null;
      }
    },
  };
}
/* the browser's Back can bring a game back as it was left. If other pages have saved since, start it afresh, or it saves over them */
{
  const saved = () => {
    try {
      return JSON.stringify(localStorage);
    } catch {
      return "";
    }
  };
  let left = "";
  addEventListener("pagehide", () => {
    left = saved();
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted && window.goBack && saved() !== left) between.afresh();
  });
}
/* Other languages. The English sentences stand in the pages and in the code, and lib/languages/<language>/<page>.js says what they are in that
   language: tools/texts.mjs makes it from the texts/ folders, see shared/texts/README.md. In English nothing of it is even loaded, and what has no
   translation stays in English */
{
  const mine = document.currentScript?.src,
    root = mine && new URL("../", mine),
    here = root ? location.pathname.slice(root.pathname.length) : "",
    /* the start page and the settings have one file */
    name = here.includes("/") ? here.split("/")[0] : "site",
    NAMES = { en: "English", tr: "Türkçe", fa: "فارسی" },
    /** Shown by itself to whoever has a phone in this language. Settings always has all of them, and ?language=tr behind the address of any page
        chooses one too. A new language comes in here when somebody who speaks it says yes to it. */
    LIVE = ["en", "tr", "fa"],
    /* the pages in each language, from the build */
    HAVE = {/*LANGUAGES*/},
    /* games that are made in one language and always speak it, { game: language } */
    ONLY = {/*ONLY*/};
  /** What somebody has chosen. It goes along with the progress, to linked devices too. */
  const chosen = () => {
      try {
        const l = JSON.parse(localStorage.language ?? "null");
        return Object.hasOwn(NAMES, l) ? l : null;
      } catch {
        return null;
      }
    },
    choose = (l) => {
      try {
        localStorage.language = JSON.stringify(l);
      } catch {
        /* private mode */
      }
      dispatchEvent(new CustomEvent("language", { detail: l }));
    },
    /* Telegram has a language of its own, and says it with who opened the window */
    telegrams = () => {
      try {
        const data =
          new URLSearchParams(location.hash.slice(1)).get("tgWebAppData") ?? sessionStorage.telegramData ?? "";
        return JSON.parse(new URLSearchParams(data).get("user"))?.language_code;
      } catch {
        return null;
      }
    },
    spoken = () => {
      const theirs = telegrams();
      return (
        (theirs ? [theirs] : (globalThis.navigator?.languages ?? []))
          .map((l) => l.slice(0, 2))
          .find((l) => LIVE.includes(l)) ?? "en"
      );
    },
    asked = /[?&]language=(\w+)/.exec(location.search)?.[1];
  if (Object.keys(NAMES).includes(asked)) {
    choose(asked);
    /* or the switch in Settings would do nothing here */
    const rest = location.search.replace(/([?&])language=[^&]*(&|$)/, (_, before, after) => (after ? before : ""));
    history.replaceState(history.state, "", `${location.pathname}${rest}${location.hash}`);
  }
  const theirs = chosen() ?? spoken(),
    wanted = ONLY[name] ?? theirs;
  let texts = null;
  /** Sentences that this page has shown without a translation. For the tests. */
  const missed = new Set(),
    /* +5 is +5 in Persian too, and level 1-4 is 1-4 also after a Persian word. The invisible mark keeps them that way round */
    figures = (v) =>
      between.language === "fa"
        ? `${v}`.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]).replace(/^(?=[-+\u2212\u00d7\u00f7]|[۰-۹]+-[۰-۹])/, "\u200e")
        : `${v}`;
  Object.assign(between, {
    /** The language of this page. */
    language: "en",
    languages: {
      all: NAMES,
      /** Whether Settings lets people choose. */
      open: LIVE.length > 1 || chosen() !== null,
      now: wanted,
      choose,
      /** Whether this game is there in the language that is wanted. */
      speaks: (game) => between.languages.of(game) === wanted,
      /** The language that this game speaks here. */
      of: (game) => ONLY[game] ?? (HAVE[wanted]?.includes(game) ? wanted : "en"),
    },
    missed,
    /** Numbers that stand by themselves. */
    figures,
    /** A sentence in the language of this page, with the values in their places. The games use t() in texts.ts. */
    text: (english, values = {}) => {
      if (texts && !texts[english]) missed.add(english);
      return (texts?.[english] || english).replace(/\{(\w+)\}/g, (all, k) => (k in values ? figures(values[k]) : all));
    },
    /** The file with the sentences calls this, before the page's own script begins. */
    texts: (language, all) => {
      texts = all;
      between.language = language;
      document.documentElement.lang = language;
      if (language === "fa") {
        document.documentElement.dir = "rtl";
        /* a canvas that is not in the page has to be told, or it writes 4, 5 and 6 as in Arabic and turns "1 h" round */
        const make = document.createElement;
        document.createElement = function (tag, ...more) {
          const e = make.call(this, tag, ...more);
          return `${tag}`.toLowerCase() === "canvas" ? Object.assign(e, { lang: "fa", dir: "rtl" }) : e;
        };
      }
      turn();
    },
  });
  /* Everything that stands in the page itself. tools/texts.mjs has to find the same sentences */
  const words = (s) => /\p{L}/u.test(s),
    tidy = (s) => s.replace(/\s+/g, " ").trim(),
    INLINE = /^(a|b|strong|em|i)$/i;
  const turn = () => {
    const whole = new Set();
    for (const e of document.querySelectorAll("*")) {
      /* the tile of a game that is made in one language speaks it already */
      if (/^(script|style|pre)$/i.test(e.tagName) || whole.has(e) || e.closest("a[lang]")) continue;
      for (const a of ["aria-label", "alt", "placeholder", "title"]) {
        const v = e.getAttribute(a);
        if (v && words(v)) e.setAttribute(a, between.text(tidy(v)));
      }
      const own = [...e.childNodes].filter((n) => n.nodeType === 3 && words(n.data)),
        kids = [...e.children];
      if (!own.length) continue;
      if (!kids.length || !kids.every((k) => INLINE.test(k.tagName))) {
        for (const n of own)
          n.data = n.data.replace(/^(\s*)[\s\S]*?(\s*)$/, (_, a, b) => a + between.text(tidy(n.data)) + b);
        continue;
      }
      /* A sentence with a link or something bold in it stays one sentence: "No Telegram? <1>Write it here</1>." */
      let i = 0;
      const said = between.text(
        tidy([...e.childNodes].map((n) => (n.nodeType === 1 ? `<${++i}>${n.textContent}</${i}>` : n.data)).join("")),
      );
      for (const k of kids) whole.add(k);
      e.replaceChildren(
        ...said.split(/(<\d>.*?<\/\d>)/).map((part) => {
          const [, n, inside] = /^<(\d)>(.*)<\/\d>$/.exec(part) ?? [];
          if (!kids[n - 1]) return part;
          kids[n - 1].textContent = inside;
          return kids[n - 1];
        }),
      );
    }
  };
  if (mine && HAVE[wanted]?.includes(name)) {
    /* written into the page, so that it is there before the page's own script begins */
    const at = new URL(`languages/${wanted}/`, mine).href;
    document.write(`<link rel="stylesheet" href="${at}look.css"><script src="${at}${name}.js"></script>`);
    /* the copy for offline has a language only when somebody uses it, see site/sw.js */
    if (location.host !== "appassets.androidplatform.net")
      addEventListener("load", () =>
        globalThis.navigator?.serviceWorker?.ready.then((r) => r.active?.postMessage({ language: wanted })),
      );
  }
  /* the browser's Back brings a page back as it was left, also after a visit to the settings */
  addEventListener("pageshow", (e) => {
    if (e.persisted && (chosen() ?? spoken()) !== theirs) location.reload();
  });
}
/* a level's name that is too long for the top of the page is written a little smaller, before it loses its end */
addEventListener("DOMContentLoaded", () => {
  const name = globalThis.MutationObserver && document.getElementById("name");
  if (!name) return;
  let was = "";
  const fit = () => {
    was = name.textContent;
    name.style.fontSize = "";
    const room = name.clientWidth / name.scrollWidth;
    if (room < 1) name.style.fontSize = `${Math.max(0.7, room * 0.98) * parseFloat(getComputedStyle(name).fontSize)}px`;
  };
  /* some pages write the same words again in every picture: nothing to measure then */
  new MutationObserver(() => name.textContent !== was && fit()).observe(name, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  /* the phone is turned, or something beside the name grows */
  new ResizeObserver(fit).observe(name);
  document.fonts.ready.then(fit);
});
/* A card is called what its title says, for whoever hears the page instead of seeing it. Most are written anew each time, so this looks again */
addEventListener("DOMContentLoaded", () => {
  if (!globalThis.MutationObserver) return;
  document.querySelectorAll('[role="dialog"]:not([aria-label], [aria-labelledby])').forEach((card, i) => {
    const call = () => {
      const title = card.querySelector("h1, h2, h3");
      if (!title) return card.removeAttribute("aria-labelledby");
      title.id ||= `title-of-card-${i}`;
      if (card.getAttribute("aria-labelledby") !== title.id) card.setAttribute("aria-labelledby", title.id);
    };
    new MutationObserver(call).observe(card, { childList: true, subtree: true });
    call();
  });
});
/* any button with data-all, also on cards that are written later */
addEventListener("click", (e) => {
  if (e.target.closest?.("[data-all]")) between.home();
});
/* the website keeps a copy of itself for when there is no internet, see site/sw.js. The app has everything already */
{
  const mine = document.currentScript?.src,
    worker = window.navigator?.serviceWorker;
  if (worker && mine && /^https?:/.test(mine) && location.host !== "appassets.androidplatform.net")
    /* after the page itself, so it never waits for this. A browser that refuses just needs internet, as before */
    addEventListener("load", () => {
      worker.register(new URL("../sw.js", mine), { updateViaCache: "none" }).catch(() => {});
    });
}
{
  /* A game reads its save once, when it opens: once somebody plays, news from another device has to wait until the next page. Unless
     nothing is won here yet and there is something: to them the game looks as if everything was lost. See step.js */
  let touched = false;
  for (const how of ["pointerdown", "keydown"])
    addEventListener(how, () => (touched = true), { capture: true, once: true });
  /** Somebody is in the middle of something: they have touched the game, and its list isn't there. */
  between.playing = () => touched && !document.getElementById("menu")?.getClientRects().length;
  between.reader = (begun) => ({
    mayChange: (here, want) => !touched || (!begun(here, between.reads) && begun(want, between.reads)),
    afresh: between.afresh,
  });
}
/* Inside Telegram, opened by the bot in telegram/: the window there closes when a finger moves down, has its own Back button, and
   tells the page itself when nobody looks. Anywhere else this does nothing, also not in the browser inside Telegram.
   The messages are in https://core.telegram.org/api/web-events, so nothing has to be loaded from there */
{
  const mine = document.currentScript?.src,
    inside = () => {
      /* the apps have their own way to talk to the page, Telegram in a browser shows it in a frame. Neither: an address somebody copied */
      if (!window.TelegramWebviewProxy && window.parent === window) return false;
      const told = new URLSearchParams(location.hash.slice(1)),
        opened = told.has("tgWebAppVersion");
      try {
        /* only the first page is told, the others remember it until the window closes. The data says who opened it, signed by
           Telegram: the bot wants to see that before it makes a card to share */
        if (opened) {
          sessionStorage.telegram = told.get("tgWebAppVersion");
          sessionStorage.telegramData = told.get("tgWebAppData") ?? "";
        }
        return opened || !!sessionStorage.telegram;
      } catch {
        return opened;
      }
    };
  if (mine && inside()) {
    between.telegram = true;
    const send = (eventType, eventData = "") => {
        if (window.TelegramWebviewProxy) TelegramWebviewProxy.postEvent(eventType, JSON.stringify(eventData));
        else window.parent.postMessage(JSON.stringify({ eventType, eventData }), "*");
      },
      root = new URL("../", mine),
      here = location.pathname.slice(root.pathname.length),
      feels = {
        win: { type: "notification", notification_type: "success" },
        /* "error" is much harder, and one loses often */
        loss: { type: "notification", notification_type: "warning" },
        light: { type: "impact", impact_style: "light" },
      },
      start = here === "" || here === "index.html",
      /* t.me/<bot>?startapp=pull-the-pin opens the start page and says which game was meant */
      meant = start && new URLSearchParams(location.search).get("tgWebAppStartParam"),
      tiles = start ? [...document.querySelectorAll("a.game")] : [],
      tile =
        meant === "surprise"
          ? /* never a game that is made in a language they don't speak */
            ((all) => all[Math.floor(Math.random() * all.length)])(
              tiles.filter((a) => !a.lang || a.lang === between.languages.now),
            )
          : meant && tiles.find((a) => a.getAttribute("href") === `${meant}/index.html`),
      /* ?startapp=progress comes from the settings page of the website or the app, with a code to paste */
      to = meant === "progress" ? new URL("settings.html#code", root).href : tile?.href;
    const hello = () => {
      send("web_app_ready");
      send("web_app_expand");
      /* a game needs every finger, and a list may close the usual way */
      send("web_app_setup_swipe_behavior", { allow_vertical_swipe: !here.includes("/") });
      /* on the start page Back leaves, as everywhere in Telegram */
      send("web_app_setup_back_button", { is_visible: !start });
      send("web_app_request_safe_area");
      send("web_app_request_content_safe_area");
    };
    /* the phone trembles a little. A win can be told twice, or as a win that is none: what is said last counts */
    let end = null,
      can = false;
    try {
      can = parseFloat(sessionStorage.telegram) >= 6.1;
    } catch {
      /* private mode */
    }
    between.feel = (what) => {
      if (!can || between.muted() || document.hidden) return;
      if (what === "light") return send("web_app_trigger_haptic_feedback", feels.light);
      if (!end) setTimeout(() => (send("web_app_trigger_haptic_feedback", feels[end]), (end = null)));
      end = what;
    };
    /* what Telegram's own buttons cover on a full screen. The pages know these two from phones with a notch */
    const covered = { safe_area_changed: {}, content_safe_area_changed: {} },
      room = () => {
        for (const [name, side] of [
          ["--sat", "top"],
          ["--sab", "bottom"],
        ]) {
          const px = Object.values(covered).reduce((sum, c) => sum + (Number(c?.[side]) || 0), 0),
            { style } = document.documentElement;
          if (px > 0) style.setProperty(name, `${px}px`);
          else style.removeProperty(name);
        }
        dispatchEvent(new Event("resize"));
      };
    /* what is saved here is also kept in the player's Telegram account, see cloud.js */
    let saving = null,
      failed = 0;
    const game = here.includes("/"),
      keepUp = () =>
        saving
          ?.sync()
          .then((changed) => {
            failed = 0;
            if (changed && start) dispatchEvent(new Event("pageshow"));
            dispatchEvent(new Event("cloud"));
          })
          /* an old Telegram, no internet, or a save from a newer version: it stays on this device as before */
          .catch(() => failed++);
    /* a card with a picture and a Play button, for somebody the player chooses. The bot makes it, see share() in telegram/worker.ts.
       If that doesn't work, or Telegram is too old to know such cards: a plain link */
    let sharing = "";
    const link = () => {
      const { game, title } = sharing,
        to = `https://t.me/theadwastruebot?startapp=${game}`;
      send("web_app_open_tg_link", {
        path_full: `/share/url?url=${encodeURIComponent(to)}&text=${encodeURIComponent(title)}`,
      });
    };
    between.share = async (game, title) => {
      sharing = { game, title };
      try {
        if (!(parseFloat(sessionStorage.telegram) >= 8)) throw new Error("no cards yet");
        const made = await fetch("https://the-ad-was-true-bot.sasuke.workers.dev/share", {
          method: "POST",
          body: JSON.stringify({ data: sessionStorage.telegramData, game }),
          signal: AbortSignal.timeout(6000),
        });
        if (!made.ok) throw new Error("no card");
        send("web_app_send_prepared_message", { id: (await made.json()).id });
      } catch {
        link();
      }
    };
    /** More levels for a game, please. Says what came of it: noted, enough for today, or anything else when it didn't work.
        asked: Telegram has just asked them whether the bot may write. */
    between.wish = async (game, asked) => {
      const { telegramData: data, telegram: version } = sessionStorage;
      try {
        const got = await fetch("https://the-ad-was-true-bot.sasuke.workers.dev/wish", {
            method: "POST",
            body: JSON.stringify({ data, game }),
            signal: AbortSignal.timeout(8000),
          }),
          { is } = await got.json();
        /* whoever came by a link to a game has never written to the bot: then Telegram asks them whether it may write */
        if (
          is === "noted" &&
          !asked &&
          parseFloat(version) >= 6.9 &&
          !/"allows_write_to_pm":true/.test(new URLSearchParams(data).get("user"))
        )
          send("web_app_request_write_access");
        return is;
      } catch {
        return "down";
      }
    };
    /* the bot speaks the language that somebody chooses in Settings. The page loads again right after that. No answer: the next choice tells it */
    addEventListener("language", (e) =>
      fetch("https://the-ad-was-true-bot.sasuke.workers.dev/lang", {
        method: "POST",
        body: JSON.stringify({ data: sessionStorage.telegramData, lang: e.detail }),
        keepalive: true,
        signal: AbortSignal.timeout(8000),
      }).catch(() => {}),
    );
    /* the bot writes when there is something new, for whoever switches it on in Settings, see letters.js. Settings asks for this, and a page of
       somebody who has it on, once in a window: so the bot hears of a game they have begun since */
    let mayWrite = null;
    between.letters = () =>
      import(new URL("letters.js", mine).href).then(({ letters }) =>
        letters(
          localStorage,
          (what) =>
            fetch("https://the-ad-was-true-bot.sasuke.workers.dev/news", {
              method: "POST",
              body: JSON.stringify({ data: sessionStorage.telegramData, ...what }),
              signal: AbortSignal.timeout(8000),
            }),
          () => fetch(new URL("levels.json", mine)).then((r) => r.json()),
          () =>
            new Promise((yes, no) => {
              /* an older one would say nothing at all */
              if (!(parseFloat(sessionStorage.telegram) >= 6.9)) return no(new Error("Telegram is too old"));
              mayWrite = yes;
              send("web_app_request_write_access");
            }),
        ),
      );
    try {
      /* ?startapp=news comes from the chat, right after somebody switched it on there */
      if (
        meant === "news" ||
        (localStorage["news-letters"] && !sessionStorage.lettersLooked && here !== "settings.html")
      ) {
        sessionStorage.lettersLooked = "1";
        between
          .letters()
          .then((l) => l.look())
          .catch(() => {});
      }
    } catch {
      /* private mode */
    }
    /* an icon next to the other apps. Telegram says whether it can, and some can't say whether there is one already */
    const icon = (status) => {
      let asked = false;
      try {
        asked = !!localStorage["icon-asked"];
      } catch {
        /* private mode */
      }
      if (status === "missed" || (status === "unknown" && !asked))
        between.icon = () => {
          try {
            localStorage["icon-asked"] = "1";
          } catch {
            /* private mode */
          }
          send("web_app_add_to_home_screen");
          if (status === "unknown") icon("added");
        };
      else delete between.icon;
      dispatchEvent(new Event("icon"));
    };
    const receiveEvent = (type, data) => {
      if (type === "back_button_pressed") {
        /* as the app does it: the game first, then the start page */
        if (!window.goBack?.()) location.href = new URL("index.html", root).href;
      } else if (type === "visibility_changed") {
        /* a window made small is still there for the browser, so it says nothing. The games pause when the page is hidden */
        if (data?.is_visible) delete document.hidden;
        else Object.defineProperty(document, "hidden", { configurable: true, value: true });
        document.dispatchEvent(new Event("visibilitychange"));
        /* the window may be closed next. The linked devices hear about it by the event above */
        if (!data?.is_visible) keepUp();
      } else if (type === "custom_method_invoked") saving?.heard(data);
      else if (type === "prepared_message_failed") {
        if (data?.error !== "USER_DECLINED" && sharing) link();
      } else if (type === "write_access_requested") mayWrite?.(data?.status === "allowed");
      else if (type === "home_screen_checked") icon(data?.status);
      else if (type === "home_screen_added") icon("added");
      else if (type in covered && JSON.stringify(covered[type]) !== JSON.stringify(data)) {
        covered[type] = data;
        room();
      }
    };
    /* one name for Android, one for the others */
    window.Telegram = { WebView: { receiveEvent } };
    window.TelegramGameProxy = { receiveEvent };
    addEventListener("message", (e) => {
      if (window.parent === window || e.source !== window.parent) return;
      try {
        const { eventType, eventData } = JSON.parse(e.data);
        receiveEvent(eventType, eventData);
      } catch {
        /* not for us */
      }
    });
    /* another website would open in this window, with no way back */
    addEventListener("click", (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || a.origin === location.origin || !/^https?:$/.test(a.protocol)) return;
      e.preventDefault();
      /* a chat opens in Telegram itself */
      if (a.host === "t.me") send("web_app_open_tg_link", { path_full: a.pathname + a.search });
      else send("web_app_open_link", { url: a.href });
    });
    if (to) location.replace(to);
    else {
      hello();
      if (start) send("web_app_check_home_screen");
      import(new URL("cloud.js", mine).href)
        .then(({ cloud, begun }) => {
          saving = cloud(send, localStorage, game ? between.reader(begun) : null);
          /* the devices this player has linked, see below. Kept in the account, so it holds for Telegram on all their devices */
          between.account = saving;
          dispatchEvent(new Event("account"));
          keepUp();
          setInterval(() => {
            if (failed < 5 && saving.behind()) keepUp();
          }, 10000);
        })
        .catch(() => {});
    }
    addEventListener("pageshow", (e) => {
      if (e.persisted) hello();
    });
  }
}
/* Devices that somebody has linked in Settings have the same progress, see devices.js. Without a link nothing of it is even loaded.
   The settings do this themselves: in the app they may be newer than this file */
{
  const mine = document.currentScript?.src,
    root = mine && new URL("../", mine),
    here = root ? location.pathname.slice(root.pathname.length) : "",
    game = here.includes("/"),
    linked = () => {
      try {
        return !!localStorage["in-step"];
      } catch {
        return false;
      }
    };
  if (mine && here !== "settings.html") {
    let kept = null,
      /* merge() of progress.js, once it is loaded */
      merge = null,
      last = [0, 0],
      failed = 0;
    /* both: the clock may be set back, and the other one may stand still while the phone sleeps */
    const times = () => [Date.now(), performance.now()],
      since = () => Math.max(...times().map((t, i) => t - last[i])),
      PAUSE = 60000,
      /* leaving and coming back is often told twice */
      BLINK = 2000,
      keepUp = () => {
        last = times();
        kept
          ?.sync()
          .then((changed) => {
            failed = 0;
            if (changed && !game) dispatchEvent(new Event("pageshow"));
          })
          /* no internet, stopped on another device, or a save from a newer version: this device goes on with its own */
          .catch(() => failed++);
      },
      begin = (follow) =>
        import(new URL("devices.js", mine).href)
          .then(({ asks, begun, devices, merge: both }) => {
            merge = both;
            if (!asks || kept) return;
            const all = devices(localStorage, asks, game ? between.reader(begun) : null, (code) =>
              between.account?.forget(code).catch(() => {}),
            );
            if (follow !== undefined) all.follow(follow);
            if (!all.linked()) return;
            kept = all;
            keepUp();
            setInterval(() => {
              if (failed < 5 && since() > PAUSE && kept.behind()) keepUp();
            }, 10000);
          })
          .catch(() => {});
    if (between.telegram)
      /* there the account knows best whether this player has linked anything. No answer: as it was */
      addEventListener(
        "account",
        () =>
          between.account.link().then(
            (code) => (code || linked()) && begin(code),
            () => linked() && begin(),
          ),
        { once: true },
      );
    else if (linked()) begin();
    /* put away: the last thing that was won goes out. Taken out again: perhaps somebody played elsewhere */
    document.addEventListener?.("visibilitychange", () => {
      if (document.hidden ? kept?.behind() : since() > BLINK) keepUp();
    });
    addEventListener("pageshow", (e) => {
      if (e.persisted) keepUp();
    });
    /* A game that lies open in another tab still has the old save. It must not put it over what has just come in from elsewhere: it starts
       again. But not while somebody plays. Then it goes on until its list is there, and what it saves until then is joined with what came */
    const saves = new Map();
    /** This game has read this when it opened. */
    between.had = (key, mine) => saves.has(key) || saves.set(key, { mine, stored: mine });
    /** What has to be stored so that nothing of another window is lost, when this game saves `mine`. undefined: nothing. */
    between.joined = (key, mine) => {
      const s = saves.get(key) ?? {},
        there = localStorage[key];
      if (merge && linked() && saves.has(key) && there !== s.stored)
        Object.assign(s, { once: s.mine, other: there, two: true });
      const stored = s.two ? merge(key, s.once, mine, s.other) : mine;
      saves.set(key, { ...s, mine, stored });
      return stored;
    };
    let waits = 0;
    addEventListener("storage", (e) => {
      if (!game || !linked() || !between.reads.has(e.key)) return;
      if (!merge || !between.playing()) return between.afresh();
      waits ||= setInterval(() => {
        if (between.playing()) return;
        clearInterval(waits);
        waits = 0;
        if ([...saves].some(([k, s]) => localStorage[k] !== s.mine)) between.afresh();
      }, 200);
    });
  }
}
/* The games tell us how a level went, unless somebody switches that off in Settings, see results.js and results/README.md. While it is off
   nothing of it is even loaded, and nothing is remembered */
{
  /** For whoever has never touched the switch. What somebody chose stays as it is, whatever stands here. */
  const ON_BY_DEFAULT = true;
  const mine = document.currentScript?.src,
    AT = "/*RESULTS_AT*/",
    /* the day of the build */
    BUILT = "/*BUILT*/",
    inApp = location.host === "appassets.androidplatform.net",
    /* in the app no page can go online: the app does it for them, and says in the browser's name that it can, with its version. Older ones
       can't, also when they have newer games */
    app = (inApp && / the-ad-was-true\/([\d.]+)$/.exec(navigator.userAgent)?.[1]) || "",
    /* a copy of the website on somebody's own computer has nothing to tell the real address */
    can =
      !!mine &&
      (inApp
        ? !!app && !!AT
        : /^http:\/\/127\.0\.0\.1:/.test(AT) || (/^https:/.test(AT) && location.protocol === "https:")),
    game = location.pathname?.split("/").at(-2),
    on = () => {
      if (!can) return false;
      try {
        const v = localStorage["level-results"];
        return v === "yes" || (v !== "no" && ON_BY_DEFAULT);
      } catch {
        /* a browser that keeps nothing could not keep a no either */
        return false;
      }
    },
    /* a browser that a program drives says so. Those are our own tests, and they are no players. The switch shows what it would be */
    tells = () => !globalThis.navigator?.webdriver && on(),
    ask = async (q) => {
      if (!app)
        return fetch(`${AT}/`, {
          method: "POST",
          body: JSON.stringify(q),
          credentials: "omit",
          referrerPolicy: "no-referrer",
          /* also when the page is just being left */
          keepalive: true,
          signal: AbortSignal.timeout(15000),
        });
      const r = await fetch(`/app/results?v=${encodeURIComponent(JSON.stringify(q))}`),
        { error, status = 0 } = await r.json();
      return { ok: r.ok && !error, status };
    },
    /** Which games these are, and in which language. The app has a number for them, and it can have newer ones than its own. */
    version = async () => {
      const { now } = between.languages;
      if (!app) return [between.telegram ? "telegram" : "web", BUILT, "", now];
      const { playing } = await (await fetch("/app/state")).json();
      return ["app", playing, app, now];
    };
  let all = null,
    loading = null,
    early = [];
  const load = () =>
      (loading ??= Promise.all([
        import(new URL("results.js", mine).href),
        fetch(new URL("levels.json", mine)).then((r) => r.json()),
        version(),
      ])
        .then(([{ results }, levels, where]) => {
          all = results(localStorage, levels, ask, where, tells);
          for (const [what, ...rest] of early) all[what](...rest);
          early = [];
          return all;
        })
        .catch((e) => {
          loading = null;
          throw e;
        })),
    /* a game never waits for this, and never hears of a mistake in it */
    hear = (...what) => {
      if (!tells()) return;
      try {
        if (all) all[what[0]](...what.slice(1));
        else early.push(what);
      } catch {
        /* a full storage */
      }
    };
  /* What somebody thinks of the games: { game: 1 for a heart, -1 for "Not for me" }. It works also where nothing is told, and the dash keeps it
     on this device, see results.js, which looks here for what still has to go out */
  between.likes = () => {
    try {
      const all = JSON.parse(localStorage["liked-games"] ?? "null");
      return Object.fromEntries(Object.entries(all ?? {}).filter(([, n]) => n === 1 || n === -1));
    } catch {
      return {};
    }
  };
  /** n: 1, -1, or 0 to take it back. */
  between.like = (game, n) => {
    const all = between.likes();
    delete all[game];
    if (n) all[game] = n;
    try {
      localStorage["liked-games"] = JSON.stringify(all);
    } catch {
      /* a full storage, or none */
    }
  };
  /** Another try at a level begins. Only levels that everybody has: what is new every day, and endless ones, don't count. */
  between.tried = (id) => {
    if (id === undefined) return;
    between.level = { id, lost: false, won: false };
    hear("tried", game, id);
  };
  /** The try that began last is won. day.ts says it for most games, with every win that is kept. */
  between.won = () => {
    if (between.level) Object.assign(between.level, { won: true, lost: false });
  };
  /** The try that began last is lost. */
  between.lost = () => {
    if (between.level) Object.assign(between.level, { won: false, lost: true });
    between.feel?.("loss");
    hear("lost");
  };
  /** Pull the pin and Save the dog: how it was played, solved or lost. */
  between.way = (id, text) => hear("way", game, id, text);
  /** saved.ts, just before it saves: solved levels are in there. */
  between.saving = (key, will) => {
    if (tells()) hear("saving", key, localStorage[key], will);
  };
  between.results = {
    /** Whether this page can tell us anything at all. If not, Settings shows nothing of it. */
    can,
    on,
    /** Whether something may be online that can be deleted. */
    sent: () => {
      try {
        return !!JSON.parse(localStorage["level-results-kept"] ?? "null")?.who;
      } catch {
        return false;
      }
    },
    /** The switch. Off counts at once, on only when it could begin: it throws if it can't. */
    say: async (yes) => {
      if (yes) (await load()).begin();
      else localStorage["level-results"] = "no";
    },
    /** Switches it off and deletes what this device has sent. Throws if that can't be done now: then nothing more goes out, but it is still online. */
    forget: async () => {
      localStorage["level-results"] = "no";
      await (await load()).forget();
    },
  };
  if (can) {
    /* what the last page could not send any more, or sent without hearing the answer */
    if (tells())
      load()
        .then(() => all.flush())
        .catch(() => {});
    const away = () => all?.flush();
    /* put away, also in Telegram. Some browsers only say the second one */
    document.addEventListener?.("visibilitychange", () => document.hidden && away());
    addEventListener("pagehide", away);
  }
}
/* A wish for more levels, and the way to tell us that something is broken, see ask.js. Only in games */
{
  const mine = document.currentScript?.src,
    root = mine && new URL("../", mine);
  if (root && location.pathname.slice(root.pathname.length).includes("/")) {
    const begin = () =>
      import(new URL("ask.js", mine).href)
        .then(({ asks }) =>
          asks(
            between,
            location.pathname.split("/").at(-2),
            localStorage,
            () => fetch(new URL("levels.json", mine)).then((r) => r.json()),
            "/*BUILT*/",
          ).begin(),
        )
        /* without it a game is as before */
        .catch(() => {});
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", begin);
    else begin();
  }
}
