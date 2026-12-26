// What fits today. A first, simple version: your own rules come with the Week view.

import { compareActions } from "./actions";
import { DEFAULT_MINUTES, ME, type Action } from "./types";

export function minutesOf(action: Action): number {
  return action.minutes ?? DEFAULT_MINUTES;
}

/** 90 becomes "1½ hours", 30 becomes "30 min". */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const whole = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const half = rest === 30 ? "½" : "";
  const extra = rest && rest !== 30 ? ` ${rest} min` : "";
  return `${whole}${half} ${minutes === 60 ? "hour" : "hours"}${extra}`;
}

/**
 * Goes through your open tasks, soonest first, and pours each one in if it
 * still fits. Only work due today (or late) can overflow. Later work fills
 * spare room, and simply waits when there is none.
 */
export function planToday(actions: Action[], capacity: number, today: string) {
  const dueNow = (a: Action) => a.due !== null && a.due <= today;
  const mine = actions.filter((a) => a.owner === ME).sort(compareActions);
  const fitting = new Set<string>();
  const overflow: Action[] = [];
  let used = 0;

  for (const action of mine) {
    if (action.done) continue;
    if (used + minutesOf(action) <= capacity) {
      fitting.add(action.id);
      used += minutesOf(action);
    } else if (dueNow(action)) {
      overflow.push(action);
    }
  }

  const early = mine.filter((a) => !a.done && fitting.has(a.id) && !dueNow(a)).length;
  const waiting = mine.filter((a) => !a.done && !fitting.has(a.id) && !dueNow(a)).length;

  return { mine, fitting, overflow, early, waiting, free: capacity - used };
}
