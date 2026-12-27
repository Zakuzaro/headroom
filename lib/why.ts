// Says in words why the scheduler picked one task ahead of the next.

import { formatDue } from "./dates";
import type { Rule, Settings } from "./schedule";
import type { Action } from "./types";

type Compare = Record<Rule, (a: Action, b: Action) => number>;

export function explainPick(
  picked: Action, runnerUp: Action | undefined, byRule: Compare, settings: Settings, date: string,
): string {
  if (picked.pinned) return "You pinned it, so it goes first.";
  if (!runnerUp) return "Nothing else was waiting for this time.";

  const next = `“${runnerUp.title}”`;
  const rule = settings.order.find((r) => byRule[r](picked, runnerUp) !== 0);

  switch (rule) {
    case "deadline": {
      const when = picked.due! < date ? `It was due ${formatDue(picked.due!)}` : `It's due ${formatDue(picked.due!)}`;
      return runnerUp.due
        ? `${when}, sooner than ${next}.`
        : `${when}, and ${next} has no date.`;
    }
    case "important":
      return `You marked it important, and ${next} isn't.`;
    case "money":
      return `${picked.project} makes money, so it comes before ${next}.`;
    case "minimum":
      return `${picked.project} is still short of the minimum hours you set.`;
    case "neglected":
      return `${picked.project} has been left longer than ${runnerUp.project}.`;
    default:
      return `Your rules rank it level with ${next}; it was added first.`;
  }
}
