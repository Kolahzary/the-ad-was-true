// Starts a fresh dist/: shared files, licences, start page and its pictures. The games add themselves after this.
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withAddress } from "./devices.mjs";
import { DIST, ROOT, lib, put, tiles } from "./lib.mjs";
import { allLevels } from "./results.mjs";
import { LANGUAGES, has, onlyIn, translated } from "./texts.mjs";
lib();
/* for how levels went, see results/README.md: asked for by the pages, and by the Worker that takes them */
writeFileSync(join(DIST, "lib/levels.json"), JSON.stringify(await allLevels()));
for (const d of ["pictures", "previews"]) cpSync(join(ROOT, "site", d), join(DIST, d), { recursive: true });
/* the list for the bot, see telegram/. In this folder because neither the app nor the copy for offline takes it along */
const only = onlyIn(),
  named = tiles().map((tile) => {
    if (only[tile.game]) return { ...tile, only: only[tile.game] };
    /* a game that speaks another language has its name and sentence in it. Without one it is still in English, whatever its tile says */
    for (const l of Object.keys(LANGUAGES)) {
      const said = has(tile.game, l) ? translated("site", l) : {};
      if (said[tile.title] && said[tile.text]) tile[l] = { title: said[tile.title], text: said[tile.text] };
    }
    return tile;
  });
writeFileSync(join(DIST, "previews/games.json"), JSON.stringify(named));
/* the app shows its own copy of the settings next to any version of the games, so what they need is in the page */
writeFileSync(
  join(DIST, "settings.html"),
  readFileSync(join(ROOT, "site/settings.html"), "utf8").replace("/*PROGRESS*/", () =>
    ["progress.js", "step.js", "devices.js", "qr.js"]
      .map((f) =>
        withAddress(f)
          .replace(/^(import|export) .*from ".*";$/gm, "")
          .replace(/^export /gm, ""),
      )
      .join("\n"),
  ),
);
put("", readFileSync(join(ROOT, "site/index.html"), "utf8"));
