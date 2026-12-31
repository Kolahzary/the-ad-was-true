// The card that shows all of a try before anything is sent, and then sends it to the Worker of tries/. Pull the pin and Save the dog use it.
import { $, t } from "./kit.ts";

export interface Parcel {
  /** Where the Worker is. */
  to: string;
  /** All that would be sent, for people. */
  words: () => { title: string; text: string };
  /** The same as it is sent. */
  packed: () => string;
  /** Something to tick, which changes the two above. */
  tick?: { label: string; on: boolean; set: (on: boolean) => void };
  sent: () => void;
  back: () => void;
}
/** Nothing leaves before the player taps Send. */
export const sendCard = (p: Parcel) => {
  /* the app's pages can't go online: there the browser opens a page that sends it */
  const app = location.host === "appassets.androidplatform.net",
    copied = () => ($("cp").textContent = t("Copied"));
  $("card").innerHTML =
    `<h2>${t("Send this try")}</h2><p>${t("We can then watch how you did it, and make the level better. This is all of it:")}</p><pre id="what" tabindex="0"></pre>${p.tick ? `<label class="tick"><input type="checkbox" id="tk"><span></span></label>` : ""}${app ? `<a class="go" id="ok" target="_blank" rel="noopener">${t("Open the page to send it")}</a>` : `<button class="go" id="ok">${t("Send")}</button>`}<p class="small" id="say" role="status">${t("No name and no account. We only note the day.")}</p><div class="two"><button id="cp">${t("Copy it")}</button><button id="bk">${t("Back")}</button></div>`;
  const ok = $("ok") as HTMLButtonElement & HTMLAnchorElement,
    say = $("say"),
    fill = () => {
      const { title, text } = p.words();
      $("what").textContent = `${title}\n\n${text}`;
      if (app) ok.href = `${p.to}/#${p.packed()}`;
    };
  fill();
  const tk = p.tick && ($("tk") as HTMLInputElement);
  if (tk) {
    tk.nextElementSibling!.textContent = p.tick!.label;
    tk.checked = p.tick!.on;
    tk.onchange = () => {
      p.tick!.set(tk.checked);
      fill();
    };
  }
  if (!app)
    ok.onclick = async () => {
      const stop = new AbortController(),
        late = setTimeout(() => stop.abort(), 15000),
        busy = (on: boolean) => {
          ok.disabled = on;
          if (tk) tk.disabled = on;
        };
      busy(true);
      ok.textContent = t("Sending");
      try {
        const r = await fetch(`${p.to}/`, { method: "POST", body: p.packed(), signal: stop.signal });
        say.textContent = await r.text();
        if (r.ok) p.sent();
        ok.textContent = t(r.ok ? "Sent" : "Send again");
        busy(r.ok);
      } catch {
        say.textContent = t("It did not get through. Is there internet?");
        ok.textContent = t("Send again");
        busy(false);
      }
      clearTimeout(late);
    };
  $("cp").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("what").textContent!);
      copied();
    } catch {
      getSelection()?.selectAllChildren($("what"));
      if (document.execCommand("copy")) copied();
      else say.textContent = t("Copy the text above.");
    }
  };
  $("bk").onclick = p.back;
  ok.focus({ preventScroll: true });
};
