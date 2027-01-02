// What pnpm browser looks at in the Turkish game: every word of every scene is answered, each way out goes by finger, İ and ı are two letters
// on the keyboard, everything stays Turkish when somebody has chosen English, and its stars lie beside those of the English game.
// tools/spoken.mjs calls it. see(step, picture) looks for words nobody can read, check(ok, ...) complains.
export const visit = async (page, see, check) => {
  const client = await page.context().newCDPSession(page),
    touch = (type, at) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] }),
    /* to the end of a film at once */
    idle = () =>
      page.evaluate(() => {
        for (let n = 0; spell.busy && !spell.stage.out && n < 900; n++) spell.tick(0.04);
      }),
    typed = (keys) =>
      page.evaluate((keys) => {
        for (const key of [...keys, "Enter"]) dispatchEvent(new KeyboardEvent("keydown", { key }));
        return spell.stage.text;
      }, keys),
    swipe = async (word) => {
      const at = await page.evaluate((word) => {
        const used = [];
        for (const c of word) used.push([...spell.scene.letters].findIndex((q, i) => q === c && !used.includes(i)));
        return used.map(spell.at);
      }, word);
      await touch("touchStart", at[0]);
      for (let k = 1; k < at.length; k++)
        for (let i = 1; i <= 5; i++)
          await touch(
            "touchMove",
            [0, 1].map((n) => at[k - 1][n] + ((at[k][n] - at[k - 1][n]) * i) / 5),
          );
      await touch("touchEnd");
    },
    known = () => page.evaluate(() => spell.save.known.filter((k) => k.startsWith(`${spell.scene.id}.`)).length);
  await page.evaluate(() => {
    localStorage.language = '"en"';
    localStorage.spell = JSON.stringify({ done: { cell: 2 }, known: ["cell.KEY"], seen: true });
  });
  await page.reload();
  await page.waitForFunction(() => window.spell?.levels);
  check((await page.evaluate(() => document.documentElement.lang)) === "tr", "with English chosen it isn't Turkish");
  const scenes = await page.evaluate(() =>
    spell.levels.map(({ id, letters, ways, intro }) => ({ id, ways, intro, words: spell.makes(letters) })),
  );
  check(scenes.length === 20, "there are", scenes.length, "scenes");
  /* whoever has done the first ten sees in the list that there are more, and keeps every star */
  {
    const was = await page.evaluate(() => localStorage.spelltr ?? null),
      old = Object.fromEntries(scenes.slice(0, 10).map((s, i) => [s.id, 1 + (i % 3)]));
    await page.evaluate((done) => (localStorage.spelltr = JSON.stringify({ done, known: [], seen: true })), old);
    await page.reload();
    await page.waitForFunction(() => window.spell?.levels);
    const list = await page.evaluate(() => document.body.innerText);
    check(list.includes("10 yeni sahne seni bekliyor!"), "nobody says that there are ten more");
    check(list.includes("19") && list.includes("60"), "the list doesn't show 19 of 60 stars");
    await see("ten more", "ten more");
    const now = await page.evaluate(() => JSON.parse(localStorage.spelltr).done);
    check(JSON.stringify(now) === JSON.stringify(old), "the stars have changed", JSON.stringify(now));
    await page.evaluate((was) => (was ? (localStorage.spelltr = was) : localStorage.removeItem("spelltr")), was);
    await page.reload();
    await page.waitForFunction(() => window.spell?.levels);
  }
  for (const { id, ways, words } of scenes) {
    await page.evaluate((id) => spell.go(id), id);
    const cut = await page.evaluate(() => {
      const e = document.getElementById("name");
      return e.scrollWidth - e.clientWidth;
    });
    check(cut <= 1, id, "has a name that is", cut, "px too long");
    await see(id, id);
    /* the light bulb, in a scene that needs two words */
    if (id === "tr-minibus")
      for (let i = 1; i < 6; i++) {
        await page.click("#hint");
        await see(`hint ${i}`, `hint ${i}`);
      }
    /* first what doesn't lead out, on the keyboard, in small letters */
    const last = ways.map((w) => w.at(-1)),
      rest = words.filter((w) => !ways.flat().includes(w));
    for (const w of rest) {
      await typed(w.toLocaleLowerCase("tr"));
      await page.evaluate(() => spell.tick(0.04));
      check(await page.evaluate(() => spell.busy), id, w, "does nothing");
      await idle();
      check(!(await page.evaluate(() => spell.stage.out)), id, w, "is a way out");
    }
    check((await known()) === rest.length, id, "counted", await known(), "things and not", rest.length);
    /* a word he doesn't know */
    await typed([...words[0]].reverse().join("").toLocaleLowerCase("tr"));
    await idle();
    for (const w of ways[0]) {
      await idle();
      await swipe(w);
      check(await page.evaluate((w) => spell.save.known.includes(`${spell.scene.id}.${w}`), w), id, w, "was not taken");
    }
    await idle();
    check(await page.evaluate(() => spell.stage.out), id, "is not left by", ways[0].join(", "));
    check(last.includes(ways[0].at(-1)), id);
    await page.evaluate(() => {
      for (let n = 0; spell.mode !== "list" && n < 400; n++) spell.tick(0.04);
    });
    await page.waitForSelector("#card #lv");
    await see(`${id}, the card`, `${id} out`);
  }
  /* an English keyboard has no ı, ş and ç: the near letter is taken, but not where both lie on the wheel */
  for (const [id, keys, want] of [
    ["tr-vapur", "sim", "SİM"],
    ["tr-vapur", "sım", "SİM"],
    ["tr-vapur", "SIM", "SİM"],
    ["tr-cay", "kis", "KIŞ"],
    ["tr-cay", "asik", "AŞIK"],
    ["tr-minibus", "musait", "MÜSAİT"],
    ["tr-kapi", "kac", "KAC"],
    ["tr-kapi", "kacc", "KAÇ"],
    ["tr-kapi", "kaç", "KAÇ"],
    ["tr-ev", "ccay", "ÇAY"],
  ]) {
    await page.evaluate((id) => spell.go(id), id);
    await page.evaluate((keys) => {
      for (const key of keys) dispatchEvent(new KeyboardEvent("keydown", { key }));
    }, keys);
    const word = (await page.textContent("#word")).trim();
    check(word === want, keys, "is taken as", word);
  }
  /* with Enter a word that nobody knows is tried with the near letters, so these two scenes are finished too. CAY is a word and stays one */
  for (const [id, words] of [
    [
      "tr-kapi",
      [
        ["ocak", "OCAK"],
        ["kac", "KAÇ"],
      ],
    ],
    [
      "tr-ev",
      [
        ["cay", "CAY"],
        ["cayci", "ÇAYCI"],
      ],
    ],
    ["tr-ev", [["ccay", "ÇAY"]]],
    /* who types it once more after its joke means the tea */
    [
      "tr-ev",
      [
        ["cay", "CAY"],
        ["cay", "ÇAY"],
      ],
    ],
  ]) {
    await page.evaluate((id) => spell.go(id), id);
    for (const [keys, want] of words) {
      await typed(keys);
      const word = (await page.textContent("#word")).trim();
      check(word === want, id, keys, "and Enter is taken as", word);
      await idle();
    }
    check(await page.evaluate(() => !!spell.stage.out), id, "is not left by", words.join(" "));
  }
  /* a finger says which letter it means: nothing is changed for it */
  await page.evaluate(() => spell.go("tr-kapi"));
  await swipe("KAC");
  check(
    (await page.evaluate(() => spell.stage.text)).includes("KAC"),
    "the finger spelled KAC, and he heard another word",
  );
  /* every small picture is whole: nothing of it lies on the edge of its canvas */
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.spelltr);
    save.known = spell.levels.flatMap((s) => spell.makes(s.letters).map((w) => `${s.id}.${w}`));
    localStorage.spelltr = JSON.stringify(save);
  });
  await page.reload();
  await page.waitForFunction(() => window.spell?.mode === "menu");
  for (const { id, words } of scenes) {
    await page.evaluate((id) => spell.go(id), id);
    await page.click("#count");
    const [all, cut] = await page.evaluate(() => {
      const all = [...document.querySelectorAll("#card canvas[data-w]")];
      return [
        all.length,
        all
          .filter((c) => {
            const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
            return data.some((v, i) => {
              const x = (i >> 2) % c.width,
                y = Math.floor((i >> 2) / c.width);
              return i % 4 === 3 && v > 40 && (!x || !y || x === c.width - 1 || y === c.height - 1);
            });
          })
          .map((c) => c.dataset.w),
      ];
    });
    check(all === words.length, id, "shows", all, "pictures of", words.length);
    check(!cut.length, id, "has pictures that are cut off:", cut.join(", "));
  }
  await page.evaluate(() => spell.go("tr-vapur"));
  await page.click("#count");
  await page.waitForTimeout(400);
  await see("the words found", "the words found");
  await page.evaluate(() => spell.menu());
  await see("the scenes, all done", "the scenes");
  await page.reload();
  await page.waitForFunction(() => window.spell?.mode === "menu");
  const kept = await page.evaluate(() => [
    Object.keys(JSON.parse(localStorage.spelltr).done).length,
    localStorage.spell,
  ]);
  check(kept[0] === 20, "only", kept[0], "scenes are kept");
  check(kept[1].includes('"cell":2') && !kept[1].includes("tr-"), "it writes into the English save:", kept[1]);
};
