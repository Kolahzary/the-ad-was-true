// What was said about the lines of a pull request and is still open. Every comment gets an answer, see AGENTS.md.
//   node tools/comments.mjs 371                             shows them, each with its number, and what was said in general
//   node tools/comments.mjs 371 5115126169 "Fixed in ..."   answers one in public and closes it. What a person wrote stays open for them
// Needs the GitHub CLI, logged in.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const gh = (...a) =>
  JSON.parse(execFileSync("gh", ["api", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));

/** [{ thread, id, who, person, where, text, later }], the oldest first. */
export const openComments = (number) => {
  const all = [];
  for (let after = ""; after !== null;) {
    const { viewer, repository } = gh(
        "graphql",
        ...[
          "-F",
          "owner={owner}",
          "-F",
          "name={repo}",
          "-F",
          `number=${number}`,
          ...(after ? ["-f", `after=${after}`] : []),
        ],
        "-f",
        `query=query($owner: String!, $name: String!, $number: Int!, $after: String) {
        viewer { login }
        repository(owner: $owner, name: $name) { pullRequest(number: $number) { reviewThreads(first: 100, after: $after) {
          pageInfo { hasNextPage endCursor }
          nodes { id isResolved path line originalLine comments(first: 100) { nodes { databaseId body author { login __typename } } } }
        } } }
      }`,
      ).data,
      { nodes, pageInfo } = repository.pullRequest.reviewThreads;
    for (const { id, isResolved, path, line, originalLine, comments } of nodes) {
      const [first, ...later] = comments.nodes,
        person = (c) => c.author?.__typename !== "Bot";
      if (!isResolved && first)
        all.push({
          thread: id,
          id: String(first.databaseId),
          who: first.author?.login ?? "somebody",
          /* answers from here come from the account that is logged in. Somebody else who joined in has to be heard first */
          person: person(first) || later.some((c) => person(c) && c.author?.login !== viewer.login),
          where: `${path}:${line ?? originalLine ?? ""}`,
          text: first.body,
          later: later.map((c) => `${c.author?.login ?? "somebody"}: ${c.body}`),
        });
    }
    after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
  }
  return all;
};

/** What was said below the description, [{ id, who, at, text }], the oldest first. GitHub doesn't know which of it is
    answered, and neither do we: everybody here writes with the same account. So somebody has to read it. */
export const said = (number) => {
  const all = [];
  /* page by page by hand: older versions of the GitHub CLI can't put the pages together */
  for (let page = 1, got; page === 1 || got.length === 100; page++)
    all.push(...(got = gh(`repos/{owner}/{repo}/issues/${number}/comments?per_page=100&page=${page}`)));
  return all.map((c) => ({ id: String(c.id), who: c.user?.login ?? "somebody", at: c.created_at, text: c.body }));
};
/** One line about it, or nothing. */
export const general = (all) => {
  const last = all.at(-1);
  if (!last) return "";
  const first = last.text.split("\n")[0].slice(0, 90);
  return `said in general: ${all.length}, which can't be closed, so please read it. The last one, ${last.at.slice(0, 16).replace("T", " ")} UTC, begins: ${first}`;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [number, id, ...words] = process.argv.slice(2),
    answer = words.join(" ").trim();
  if (!/^\d+$/.test(number ?? "") || (id && !answer)) {
    console.log(
      'like this: node tools/comments.mjs 371, or: node tools/comments.mjs 371 5115126169 "Fixed in 1a2b3c4: ..."',
    );
    process.exit(1);
  }
  const open = openComments(number);
  if (!id) {
    for (const c of open) console.log(`${c.id}  ${c.who}  ${[c.where, c.text, ...c.later].join("\n")}\n`);
    const all = said(number);
    for (const c of all) console.log(`${c.at.slice(0, 16).replace("T", " ")} UTC  ${c.who}\n${c.text}\n`);
    console.log(open.length ? `open: ${open.length}` : "on the lines nothing is open");
    if (all.length) console.log(general(all));
  } else {
    const c = open.find((q) => q.id === id);
    if (!c) {
      console.log(
        `no open comment ${id} on the lines of pull request ${number}. What was said in general is answered with: gh pr comment ${number}`,
      );
      process.exit(1);
    }
    gh("-X", "POST", `repos/{owner}/{repo}/pulls/${number}/comments/${id}/replies`, "-f", `body=${answer}`);
    if (c.person) {
      console.log(`answered. A person wrote there, so it stays open for them: ${c.where}`);
      process.exit();
    }
    gh(
      "graphql",
      ...["-f", `thread=${c.thread}`, "-f"],
      "query=mutation($thread: ID!) { resolveReviewThread(input: { threadId: $thread }) { thread { isResolved } } }",
    );
    console.log(`answered and closed: ${c.where}`);
  }
}
