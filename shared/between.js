// What the games share with each other and with the start page. Every page loads it first, from lib/between.js.
// Plain script, no build step: the hand-written pages use it as it is.
window.between = {
  /** The start page. The app knows it by exactly this address: there it may switch to a new version. */
  home: () => { location.href = "../index.html"; },
};
/* any button with data-all, also on cards that are written later */
addEventListener("click", (e) => { if (e.target.closest?.("[data-all]")) between.home(); });
