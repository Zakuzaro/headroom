// "I have 45 minutes. What now?" Picks one thing from the plan.

import { minutesOf } from "./plan";
import type { Plan } from "./schedule";
import type { Action } from "./types";

export type Suggestion = { action: Action; fits: boolean; reason: string };

export function whatNow(plan: Plan, minutes: number, today: string): Suggestion | null {
  // Your open tasks, in the order the plan would get to them.
  const queue = [
    ...new Map(
      [...plan.days.flatMap((d) => d.blocks), ...plan.unplaced].map((b) => [b.action.id, b.action]),
    ).values(),
  ];
  const [top] = queue;
  if (!top) return null;

  const fits = (a: Action) => minutesOf(a) <= minutes;
  if (fits(top)) return { action: top, fits: true, reason: "It's next in your plan, and you can finish it." };

  // Urgent work is worth starting even if you can't finish it now.
  if (top.pinned || (top.due !== null && top.due <= today)) {
    return { action: top, fits: false, reason: `${top.pinned ? "You pinned it" : "It's due now"}, so make a start.` };
  }
  const quick = queue.find(fits);
  return quick
    ? { action: quick, fits: true, reason: "The first thing in your plan that you can finish in that time." }
    : { action: top, fits: false, reason: "Nothing is that short, so start on what's next." };
}
