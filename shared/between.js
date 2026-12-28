// What the games share with each other and with the start page. Every page loads it first, from lib/between.js.
// Plain script, no build step: the start page uses it as it is.
{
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
    /** A level starts, the fake ad doesn't count: the start page offers this game first. at: the level's name, if the save doesn't say enough. */
    played: (at = "") => {
      const game = location.pathname.split("/").at(-2);
      opened(game);
      try {
        localStorage.lastGame = JSON.stringify({ game, at });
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
    /** This game is no longer new. */
    opened,
    /** The note was read. */
    noted: (note) => {
      const n = news();
      if (n) store({ ...n, note: Math.max(note, n.note || 0) });
    },
    /** The game played last, { game, at }, or null. */
    last: () => {
      try {
        const { game, at } = JSON.parse(localStorage.lastGame);
        return typeof game === "string" ? { game, at: typeof at === "string" ? at : "" } : null;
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
    if (e.persisted && window.goBack && saved() !== left) location.reload();
  });
}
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
