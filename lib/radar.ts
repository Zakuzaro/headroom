// Which projects are being left behind. Plain sums over your tasks and the plan.

import { minutesOf } from "./plan";
import type { Plan, Settings } from "./schedule";
import { ME, type Action } from "./types";

/** A project with open work and nothing finished for this long is going quiet. */
export const QUIET_DAYS = 7;

export type ProjectStatus = {
  name: string;
  /** Minutes of your open work in this project. */
  open: number;
  /** Minutes of it that the five-day plan makes room for. */
  planned: number;
  /** Your minimum for the five days, in minutes. 0 means none. */
  minimum: number;
  /** Days since you last finished something here, or null if you never have. */
  idle: number | null;
  overdue: number;
  quiet: boolean;
};

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export function radar(actions: Action[], plan: Plan, settings: Settings, today: string): ProjectStatus[] {
  const mine = actions.filter((a) => a.owner === ME);
  const blocks = plan.days.flatMap((d) => d.blocks);

  return [...new Set(mine.map((a) => a.project))]
    .map((name) => {
      const tasks = mine.filter((a) => a.project === name);
      const waiting = tasks.filter((a) => !a.done);
      const open = waiting.reduce((sum, a) => sum + minutesOf(a), 0);
      const planned = blocks.filter((b) => b.action.project === name).reduce((sum, b) => sum + b.minutes, 0);
      const minimum = (settings.projects[name]?.minimum ?? 0) * 60;
      const last = tasks.map((a) => (a.done ? a.doneAt ?? "" : "")).sort().at(-1);
      const idle = last ? daysBetween(last, today) : null;
      const overdue = waiting.filter((a) => a.due !== null && a.due < today).length;
      // A project can't be owed more time than it has work.
      const short = planned < Math.min(minimum, open);
      const quiet = open > 0 && (planned === 0 || short || (idle !== null && idle >= QUIET_DAYS));
      return { name, open, planned, minimum, idle, overdue, quiet };
    })
    .filter((p) => p.open > 0 || p.idle !== null)
    .sort((a, b) => Number(b.quiet) - Number(a.quiet) || a.name.localeCompare(b.name));
}
