// Runs every note in notes.json through the running app and marks the answers.
// Usage: keep `pnpm dev` running, then `pnpm score` in a second window.

import { readFile, writeFile } from "node:fs/promises";
import { scoreNote, totals } from "./match.mjs";

const APP = process.env.APP_URL || "http://localhost:3000";
const PAUSE = Number(process.env.SCORE_PAUSE_MS ?? 5000); // the free tier limits requests per minute
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const notes = JSON.parse(await readFile(new URL("./notes.json", import.meta.url), "utf8"));

async function ask(item) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(`${APP}/api/dump`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: item.note, today: item.today, projects: [] }),
    });
    const data = await response.json();
    if (response.ok) return data.drafts;
    if (attempt === 3) throw new Error(data.error);
    console.log(`  ${data.error} Trying again in a minute.`);
    await wait(PAUSE && 60_000);
  }
}

const results = [];
const lines = [];
const failed = [];

for (const [i, item] of notes.entries()) {
  process.stdout.write(`${i + 1}/${notes.length} ${item.name}... `);
  let drafts;
  try {
    drafts = await ask(item);
  } catch (problem) {
    console.log("no answer");
    failed.push(`${item.name}: ${problem.message}`);
    continue;
  }
  const result = scoreNote(item.tasks, drafts);
  results.push(result);

  const problems = [
    ...result.missed.map((t) => `missed the task about "${t.words[0]}"`),
    ...result.invented.map((d) => `invented "${d.title}"`),
    ...result.found.filter((f) => !f.ownerRight)
      .map((f) => `"${f.draft.title}": owner ${f.draft.owner ?? "unknown"}, expected ${f.task.owner ?? "unknown"}`),
    ...result.found.filter((f) => !f.dueRight)
      .map((f) => `"${f.draft.title}": date ${f.draft.due ?? "none"}, expected ${f.task.due ?? "none"}`),
  ];
  console.log(problems.length ? `${problems.length} problem(s)` : "all right");
  lines.push(`| ${i + 1} | ${item.name} | ${item.tests} | ${problems.join("; ") || "all right"} |`);
  if (i < notes.length - 1) await wait(PAUSE);
}

if (results.length === 0) {
  console.error(`\nNo notes were answered. Is "pnpm dev" running? ${failed[0] ?? ""}`);
  process.exit(1);
}

const t = totals(results);
const share = (n, of) => (of ? `${n} of ${of} (${Math.round((n / of) * 100)}%)` : "none");
const summary = [
  `- Notes answered: ${share(results.length, notes.length)}`,
  `- Tasks found: ${share(t.found, t.expected)}`,
  `- Tasks invented: ${t.invented}`,
  `- Right owner: ${share(t.ownerRight, t.found)}`,
  `- Right date: ${share(t.dueRight, t.found)}`,
];

const report = `# Accuracy scorecard

Run on ${new Date().toISOString().slice(0, 10)}. All notes are made up; the answer key in \`notes.json\` was written before the first run.

${summary.join("\n")}

| # | Note | What it tests | Result |
|---|------|---------------|--------|
${lines.join("\n")}
${failed.length ? `\nNot answered:\n${failed.map((f) => `- ${f}`).join("\n")}\n` : ""}`;

await writeFile(new URL("./results.md", import.meta.url), report);
console.log(`\n${summary.join("\n")}\n\nSaved to eval/results.md`);
