// Compares what the AI returned with the answer key. No network, so it can be tested.

const plain = (text) => (text ?? "").toLowerCase();

/** Pairs each expected task with at most one returned task. */
export function scoreNote(expected, drafts) {
  const unused = new Set(drafts.map((_, i) => i));
  const found = [];
  const missed = [];

  const hits = (task, draft, field) => task.words.filter((w) => plain(draft[field]).includes(plain(w))).length;

  for (const task of expected) {
    let best = null;
    let bestScore = 0;
    for (const i of unused) {
      // The title counts for more than the quoted words.
      const score = hits(task, drafts[i], "title") * 10 + hits(task, drafts[i], "source");
      if (score > bestScore) [best, bestScore] = [i, score];
    }
    if (best === null) {
      missed.push(task);
      continue;
    }
    unused.delete(best);
    const draft = drafts[best];
    found.push({
      task,
      draft,
      ownerRight: plain(draft.owner) === plain(task.owner),
      dueRight: (draft.due ?? null) === task.due,
    });
  }

  return { found, missed, invented: [...unused].map((i) => drafts[i]) };
}

export function totals(results) {
  const sum = (count) => results.reduce((n, r) => n + count(r), 0);
  return {
    expected: sum((r) => r.found.length + r.missed.length),
    found: sum((r) => r.found.length),
    invented: sum((r) => r.invented.length),
    ownerRight: sum((r) => r.found.filter((f) => f.ownerRight).length),
    dueRight: sum((r) => r.found.filter((f) => f.dueRight).length),
  };
}
