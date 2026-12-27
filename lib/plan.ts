// How long tasks take, and how to say it. The planning itself is in schedule.ts.

import { DEFAULT_MINUTES, type Action } from "./types";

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
