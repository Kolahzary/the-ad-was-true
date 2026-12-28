// The website without internet. With internet everything comes from the website as always, so a new version arrives by itself and
// nobody can get stuck on an old one. The copy kept here is only for when the website does not answer.
// tools/offline.mjs fills in the files. The app never uses this: it has its own copy of everything.
const FILES = {/*FILES*/}, // address: SHA-256
  STORE = "the-ad-was-true",
  PATIENCE = 4000;
const root = new URL("./", location.href).href,
  key = (file) => `${root}${file}?${FILES[file]}`;

/* a new version only counts once every file is here and is the right one. Files that did not change are not loaded again */
const collect = async () => {
  const store = await caches.open(STORE),
    left = Object.keys(FILES),
    one = async () => {
      for (let file; (file = left.shift());) {
        if (await store.match(key(file))) continue;
        const answer = await fetch(root + file, { cache: "no-cache" });
        if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
        const body = await answer.arrayBuffer(),
          sum = [...new Uint8Array(await crypto.subtle.digest("SHA-256", body))]
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("");
        if (sum !== FILES[file]) throw new Error(`${file} is from another version`);
        await store.put(
          key(file),
          new Response(body, { headers: { "content-type": answer.headers.get("content-type") } }),
        );
      }
    };
  await Promise.all([one(), one(), one(), one()]);
};
const tidy = async () => {
  const store = await caches.open(STORE),
    keep = new Set(Object.keys(FILES).map(key));
  for (const r of await store.keys()) if (!keep.has(r.url)) await store.delete(r);
};
addEventListener("install", (e) => e.waitUntil(collect().then(() => skipWaiting())));
addEventListener("activate", (e) => e.waitUntil(tidy().then(() => clients.claim())));

/* pages that were opened from the copy get the rest from it too, or they would mix two versions */
const copied = new Set();
const answer = async (request, file, id) => {
  const mine = async () => (await caches.open(STORE)).match(key(file));
  if (request.mode !== "navigate" && copied.has(id)) return (await mine()) ?? fetch(request);
  const live = fetch(request),
    quick = await Promise.race([
      live.then(
        (r) => (r.status < 500 ? r : null),
        () => null,
      ),
      new Promise((done) => setTimeout(done, PATIENCE)),
    ]);
  if (quick) return quick;
  const copy = await mine();
  if (copy && request.mode === "navigate") copied.add(id);
  return copy ?? live;
};
addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || !request.url.startsWith(root)) return;
  const path = new URL(request.url).pathname.slice(new URL(root).pathname.length),
    file = path === "" || path.endsWith("/") ? `${path}index.html` : path;
  if (Object.hasOwn(FILES, file)) e.respondWith(answer(request, file, e.resultingClientId || e.clientId));
});
