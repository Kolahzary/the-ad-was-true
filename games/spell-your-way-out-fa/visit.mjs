// What pnpm browser looks at in the Persian game: every scene is won with a finger, and what only Persian needs. tools/spoken.mjs calls it.
// see(step, picture) looks for words nobody can read, check(ok, ...) complains.
export const visit = async (page, see, check) => {
  const ids = await page.evaluate(() => spell.levels.map((l) => l.id)),
    /* the films run faster than in the game */
    over = (sec = 14) =>
      page.evaluate((sec) => {
        for (let i = 0; i < sec * 20 && spell.busy; i++) spell.tick(0.05);
      }, sec),
    swipe = async (word) => {
      const way = await page.evaluate((word) => {
        const used = [];
        for (const c of word) used.push([...spell.scene.letters].findIndex((q, i) => q === c && !used.includes(i)));
        return used.map((i) => spell.at(i));
      }, word);
      await page.mouse.move(...way[0]);
      await page.mouse.down();
      for (const at of way.slice(1)) await page.mouse.move(...at, { steps: 5 });
      /* the letters are joined, and the word has room */
      const shown = await page.evaluate(() => {
        const b = document.querySelector("#word b");
        return [b?.textContent, b && b.scrollWidth <= b.clientWidth + 1, document.querySelectorAll("#word b").length];
      });
      await page.mouse.up();
      check(shown.join() === `${word},true,1`, "swiped", word, "and above the wheel stands", shown.join());
    };
  for (const id of ids) {
    await page.evaluate((id) => spell.go(id), id);
    await see(id, id);
    for (const word of await page.evaluate(() => spell.scene.ways[0])) {
      await swipe(word);
      check(await page.evaluate(() => spell.busy), id, word, "does nothing");
      await over();
    }
    check(await page.evaluate(() => spell.stage.out), id, "is not won by its own way out");
    await page.waitForFunction(() => spell.mode === "over");
    await see(`${id}, the card`);
  }
  /* the last card: the end of the story */
  await see("the end", "the end");
  /* somebody writes with an Arabic keyboard, and somebody leaves the hat off the alef */
  const type = (word) =>
    page.evaluate((word) => {
      for (const key of [...word, "Enter"]) dispatchEvent(new KeyboardEvent("keydown", { key }));
      return spell.stage.text;
    }, word);
  await page.evaluate(() => spell.go("fa-fees"));
  await type("شيريني");
  await over();
  check(await page.evaluate(() => spell.stage.out), "the yeh of an Arabic keyboard is not understood");
  await page.evaluate(() => spell.go("fa-gate"));
  const hat = await type("اب");
  check(hat.includes("«آب»"), "nobody asks for the hat of the alef:", hat);
  await over();
  /* every hint, up to the whole word */
  await page.evaluate(() => spell.go("fa-bakery"));
  for (let i = 0; i < 6; i++) {
    await page.click("#hint");
    await see(`hint ${i + 1}`, i === 3 && "a hint");
  }
  await page.click("#count");
  await see("the list", "the list");
  await page.evaluate(() => spell.menu());
  await see("the scenes", "the scenes");
};
