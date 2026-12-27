// What the games share with each other and with the start page. Every page loads it first, from lib/between.js.
// Plain script, no build step: the hand-written pages use it as it is.
window.between = {
  /** The start page. The app knows it by exactly this address: there it may switch to a new version. */
  home: () => { location.href = "../index.html"; },
  /** A level starts, the fake ad doesn't count: the start page offers this game first. at: the level's name, if the save doesn't say enough. */
  played: (at = "") => { try { localStorage.lastGame = JSON.stringify({ game: location.pathname.split("/").at(-2), at }); } catch { /* private mode */ } },
  /** The game played last, { game, at }, or null. */
  last: () => { try { const { game, at } = JSON.parse(localStorage.lastGame); return typeof game === "string" ? { game, at: typeof at === "string" ? at : "" } : null; } catch { return null; } },
};
/* any button with data-all, also on cards that are written later */
addEventListener("click", (e) => { if (e.target.closest?.("[data-all]")) between.home(); });
