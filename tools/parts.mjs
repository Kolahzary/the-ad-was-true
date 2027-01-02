// A slow test shares its work out over several processes. A busy computer makes them slow, and that is no fault: a part is only
// stopped when it hasn't finished anything for minutes, and then the test says which part it was and what is missing.
import { spawn } from "node:child_process";
/** For the part itself: what it is going to do, and what it is through with. Says nothing when the file runs alone. */
export const begin = (names) => process.send?.({ todo: names });
export const through = (name) => process.send?.({ through: name });
/** Runs `file` once for each part, as `file PART PARTS ...args`. rows: every line they wrote. faults: a line for each part that didn't end by itself */
export const parts = async (n, args = [], { file = "test.mjs", quiet = 360 } = {}) => {
  const all = await Promise.all(
    Array.from(
      { length: n },
      (_, i) =>
        new Promise((done) => {
          const p = spawn(process.execPath, [file, String(i), String(n), ...args], {
            stdio: ["ignore", "pipe", "inherit", "ipc"],
          });
          let text = "",
            todo = [],
            stopped = false,
            timer = 0;
          const alive = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
              /* whoever waits here may have been busy for so long, and not the part: first hear what it has said meanwhile */
              const mine = timer;
              setImmediate(() => {
                if (timer !== mine) return;
                stopped = true;
                p.kill("SIGKILL");
              });
            }, quiet * 1000);
          };
          alive();
          p.stdout.on("data", (b) => {
            text += b;
            alive();
          });
          p.on("message", (m) => {
            todo = m.todo ?? todo.filter((q) => q !== m.through);
            alive();
          });
          p.on("close", (code, signal) => {
            clearTimeout(timer);
            timer = 0;
            const why = stopped ? `was stopped, it finished nothing for ${quiet} seconds` : `was ended by ${signal}`;
            done({
              code,
              rows: text.split("\n").filter(Boolean),
              fault: signal && `BAD part ${i + 1} of ${n} ${why}. Missing: ${todo.join(", ") || "unknown"}`,
            });
          });
        }),
    ),
  );
  return {
    rows: all.flatMap((q) => q.rows),
    faults: all.map((q) => q.fault).filter(Boolean),
    failed: all.some((q) => q.code !== 0),
  };
};
