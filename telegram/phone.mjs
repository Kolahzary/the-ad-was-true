// The flows of flows.mjs on the real engine of a phone: Android's WebView, which is what Telegram opens the games in. In an emulator that
// this starts and stops. Not at GitHub, but before every `deploy`, see online.mjs. After a build:
//   node telegram/phone.mjs                    the flows for new players, progress and linking
//   node telegram/phone.mjs links "a wish"     others
// Wants ANDROID_HOME with emulator, platform-tools and a system image without Google's apps, which has a plain window for pages:
//   sdkmanager "emulator" "platform-tools" "system-images;android-34;default;x86_64"
import "../tools/no-window.mjs";
import { execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { _android, chromium } from "playwright-core";
import { flow } from "./flows.mjs";

const run = promisify(execFile),
  WINDOW = "org.chromium.webview_shell",
  /* not those of an emulator that is open already */
  PORT = 5590,
  ADB = 5047,
  MOST = ["a new player", "progress from the website", "linking"],
  wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Starts a phone that has never been used. Gives back what flows.mjs takes as a browser, and off(). */
export const phone = async (sdk = process.env.ANDROID_HOME) => {
  const images = sdk && join(sdk, "system-images"),
    image =
      images &&
      existsSync(images) &&
      readdirSync(images, { recursive: true }).find((f) => /^android-\d+\/default\/(x86_64|arm64-v8a)$/.test(f));
  if (!image)
    throw new Error("ANDROID_HOME has no system image without Google's apps. The top of telegram/phone.mjs says which");
  const at = mkdtempSync(join(tmpdir(), "phone-")),
    env = {
      ...process.env,
      ANDROID_SDK_ROOT: sdk,
      ANDROID_HOME: sdk,
      ANDROID_AVD_HOME: at,
      ANDROID_EMULATOR_HOME: at,
      ANDROID_ADB_SERVER_PORT: `${ADB}`,
      /* it has no window, but it would wait for a screen that doesn't answer, for ever */
      DISPLAY: undefined,
      WAYLAND_DISPLAY: undefined,
    },
    adb = async (...a) =>
      (await run(join(sdk, "platform-tools/adb"), ["-s", `emulator-${PORT}`, ...a], { env })).stdout.trim();
  mkdirSync(join(at, "phone.avd"));
  writeFileSync(join(at, "phone.ini"), `path=${join(at, "phone.avd")}\n`);
  writeFileSync(
    join(at, "phone.avd/config.ini"),
    Object.entries({
      "abi.type": image.split("/").at(-1),
      "hw.cpu.arch": image.endsWith("x86_64") ? "x86_64" : "arm64",
      "hw.cpu.ncore": 4,
      "hw.ramSize": 3072,
      "hw.lcd.width": 1080,
      "hw.lcd.height": 1920,
      "hw.lcd.density": 480,
      "hw.gpu.enabled": "yes",
      "hw.keyboard": "yes",
      "disk.dataPartition.size": 2147483648,
      "image.sysdir.1": `system-images/${image}/`,
      "tag.id": "default",
    })
      .map(([k, v]) => `${k}=${v}\n`)
      .join(""),
  );
  const emulator = spawn(
      join(sdk, "emulator/emulator"),
      [
        "-avd",
        "phone",
        "-port",
        `${PORT}`,
        "-no-window",
        "-no-audio",
        "-no-boot-anim",
        "-no-snapshot",
        "-gpu",
        "swiftshader_indirect",
      ],
      { env, stdio: ["ignore", process.env.LONG ? "inherit" : "ignore", "ignore"] },
    ),
    ended = new Promise((ok) => emulator.once("exit", ok)),
    off = async () => {
      if (emulator.exitCode === null) {
        await adb("emu", "kill").catch(() => {});
        if (!(await Promise.race([ended.then(() => true), wait(10000)]))) emulator.kill("SIGKILL");
        await ended;
      }
      await run(join(sdk, "platform-tools/adb"), ["kill-server"], { env }).catch(() => {});
      rmSync(at, { recursive: true, force: true });
    };
  /* stopped halfway: the emulator would go on by itself */
  const stop = () => void off().then(() => process.exit(130));
  process.once("SIGINT", stop).once("SIGTERM", stop);
  try {
    for (let i = 0; (await adb("shell", "getprop", "sys.boot_completed").catch(() => "")) !== "1"; i++) {
      if (i > 180 || emulator.exitCode !== null) throw new Error("The emulator doesn't start");
      await wait(1000);
    }
    const [device] = await _android.devices({ port: ADB, omitDriverInstall: true }),
      contexts = new Set();
    if (!device) throw new Error("Playwright doesn't find the emulator");
    return {
      off,
      /** The engine, for whoever reads the result. */
      engine: async () => /\(com.*\)/.exec(await adb("shell", "dumpsys", "webviewupdate"))?.[0] ?? "",
      contexts: () => [...contexts],
      /** A phone on which nothing was ever opened. There is only one at a time: a new one takes the place of the last. */
      newContext: async () => {
        await adb("shell", "pm", "clear", WINDOW);
        let page = null,
          closed = true;
        const routes = [],
          context = {
            route: async (...r) => {
              routes.push(r);
              await page?.context().route(...r);
            },
            close: async () => {
              contexts.delete(context);
              await adb("shell", "am", "force-stop", WINDOW);
            },
            /* one page for every window: this little app never gives back the memory of an old one. In between it is really empty */
            newPage: async () => {
              if (!page) {
                await adb("shell", "am", "start", "-W", "-n", `${WINDOW}/.WebViewBrowserActivity`, "-d", "about:blank");
                page = await (await device.webView({ pkg: WINDOW })).page();
                await page.addInitScript(() => {
                  /* the website's copy for offline would be asked for outside of the routes */
                  Object.defineProperty(Navigator.prototype, "serviceWorker", { value: undefined });
                  /* as every other browser of ours says it: no person, so no results are sent */
                  Object.defineProperty(Navigator.prototype, "webdriver", { value: true });
                });
                for (const r of routes) await page.context().route(...r);
                const expose = page.exposeFunction.bind(page),
                  told = new Map();
                /* what a page may call belongs to the window that is open now */
                page.exposeFunction = async (name, f) => {
                  if (!told.has(name)) await expose(name, (...a) => told.get(name)(...a));
                  told.set(name, f);
                };
                page.isClosed = () => closed;
                page.close = async () => {
                  /* what a window remembers goes with it. What was saved stays, as in Telegram */
                  await page.evaluate(() => sessionStorage.clear());
                  await page.goto("about:blank");
                  page.removeAllListeners("pageerror");
                  closed = true;
                };
              }
              closed = false;
              return page;
            },
          };
        contexts.add(context);
        return context;
      },
    };
  } catch (e) {
    await off();
    throw e;
  }
};

/** Runs the flows there and gives back what is wrong. */
export const onPhone = async (names = MOST, say = console.log) => {
  const began = Date.now(),
    secs = () => `${Math.round((Date.now() - began) / 1000)} s`,
    there = await phone(),
    wrong = [];
  try {
    say(`The phone is on, WebView ${await there.engine()}, ${secs()}`);
    const browser = await chromium.launch();
    for (const name of names) {
      const found = await flow(browser, name, [360, 640], process.env.PICTURES, there);
      wrong.push(...found.map((w) => `${name}: ${w}`));
      say(`${found.length ? "BAD " : "fine"} ${name}, ${secs()}`);
      for (const w of found) say(`  ${w}`);
    }
    await browser.close();
  } finally {
    await there.off();
  }
  return wrong;
};
if (process.argv[1] === import.meta.filename) {
  const names = process.argv.slice(2),
    wrong = await onPhone(names.length ? names : undefined);
  process.exit(wrong.length ? 1 : 0);
}
