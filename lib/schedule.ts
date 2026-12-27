// The scheduler. No AI and no screen code: it only does sums, so it can be tested.

import { addDays, toISODate } from "./dates";
import { minutesOf } from "./plan";
import { ME, type Action } from "./types";
import { explainPick } from "./why";

export const RULES = {
  minimum: "Project minimums",
  deadline: "Deadlines",
  important: "Marked important",
  money: "Makes money",
  neglected: "Longest neglected",
} as const;

export type Rule = keyof typeof RULES;

export type ProjectSettings = { money?: boolean; minimum?: number /* hours in the five days */ };

export type Settings = {
  /** Highest first. A lower rule only decides when the ones above it tie. */
  order: Rule[];
  projects: Record<string, ProjectSettings>;
  /** Hours for particular dates. Other days use your usual hours. */
  days: Record<string, number>;
};

export const DEFAULT_SETTINGS: Settings = {
  order: ["minimum", "deadline", "important", "money", "neglected"],
  projects: {},
  days: {},
};

export const DAY_COUNT = 5;
const SMALLEST_SLOT = 30;
const NEVER = "9999-12-31";

export type Block = { action: Action; minutes: number; why?: string };
export type Day = { date: string; capacity: number; blocks: Block[]; free: number };
export type Late = { action: Action; finish: string | null; overdue: boolean };
export type Plan = { days: Day[]; unplaced: Block[]; late: Late[] };

export function upcomingDates(today: string, count = DAY_COUNT): string[] {
  const start = new Date(`${today}T12:00:00`);
  return Array.from({ length: count }, (_, i) => toISODate(addDays(start, i)));
}

/** When each project last had something finished. */
function lastFinished(actions: Action[]): Map<string, string> {
  const last = new Map<string, string>();
  for (const a of actions) {
    if (a.done && a.doneAt && a.doneAt > (last.get(a.project) ?? "")) last.set(a.project, a.doneAt);
  }
  return last;
}

/**
 * Fills each day in turn. At every step it picks the task that your rules put
 * first, and pours in as much of it as the day still holds. A long task carries
 * on into the next day.
 */
export function schedule(actions: Action[], settings: Settings, today: string, usualHours: number): Plan {
  const open = actions.filter((a) => a.owner === ME && !a.done);
  const left = new Map(open.map((a) => [a.id, minutesOf(a)]));
  const planned = new Map<string, number>(); // minutes per project so far
  const touched = new Map(lastFinished(actions));
  const finish = new Map<string, string>();

  const shortOfMinimum = (a: Action) =>
    (planned.get(a.project) ?? 0) < (settings.projects[a.project]?.minimum ?? 0) * 60;

  // Negative means a goes first.
  const byRule: Record<Rule, (a: Action, b: Action) => number> = {
    minimum: (a, b) => Number(shortOfMinimum(b)) - Number(shortOfMinimum(a)),
    deadline: (a, b) => (a.due ?? NEVER).localeCompare(b.due ?? NEVER),
    important: (a, b) => Number(b.important) - Number(a.important),
    money: (a, b) =>
      Number(settings.projects[b.project]?.money ?? false) - Number(settings.projects[a.project]?.money ?? false),
    neglected: (a, b) => (touched.get(a.project) ?? "").localeCompare(touched.get(b.project) ?? ""),
  };

  function compare(a: Action, b: Action): number {
    let result = Number(b.pinned ?? false) - Number(a.pinned ?? false);
    for (const rule of settings.order) result ||= byRule[rule](a, b);
    return result || byRule.deadline(a, b) || byRule.important(a, b);
  }

  const days = upcomingDates(today).map((date): Day => {
    const capacity = (settings.days[date] ?? usualHours) * 60;
    const blocks: Block[] = [];
    let free = capacity;
    while (free >= SMALLEST_SLOT) {
      const [next, runnerUp] = open.filter((a) => left.get(a.id)! > 0).sort(compare);
      if (!next) break;
      const minutes = Math.min(free, left.get(next.id)!);
      const why = explainPick(next, runnerUp, byRule, settings, date);
      blocks.push({ action: next, minutes, why });
      free -= minutes;
      left.set(next.id, left.get(next.id)! - minutes);
      planned.set(next.project, (planned.get(next.project) ?? 0) + minutes);
      touched.set(next.project, date);
      if (left.get(next.id) === 0) finish.set(next.id, date);
    }
    return { date, capacity, blocks, free };
  });

  const lastDate = days[days.length - 1].date;
  const unplaced = open
    .filter((a) => left.get(a.id)! > 0)
    .sort(compare)
    .map((action) => ({ action, minutes: left.get(action.id)! }));

  const late: Late[] = [];
  for (const action of open) {
    if (!action.due) continue;
    const done = finish.get(action.id) ?? null;
    const overdue = action.due < today;
    // Not finished, and due after the days we can see: too early to call it late.
    const missed = done ? done > action.due : action.due <= lastDate;
    if (overdue || missed) late.push({ action, finish: done, overdue });
  }
  late.sort((a, b) => a.action.due!.localeCompare(b.action.due!));

  return { days, unplaced, late };
}

/** Tasks that are late because of your order or pins, and wouldn't be going by deadlines alone. */
export function lateBecauseOfOrder(
  actions: Action[], settings: Settings, today: string, usualHours: number,
): Set<string> {
  const unpinned = actions.map((a) => ({ ...a, pinned: false }));
  const byDate = schedule(unpinned, { ...settings, order: ["deadline"] }, today, usualHours);
  const lateAnyway = new Set(byDate.late.map((l) => l.action.id));
  const yours = schedule(actions, settings, today, usualHours);
  return new Set(yours.late.map((l) => l.action.id).filter((id) => !lateAnyway.has(id)));
}

/** What the Today screen needs from the plan. */
export function todayView(plan: Plan, today: string) {
  const [day] = plan.days;
  const dueNow = (a: Action) => a.due !== null && a.due <= today;
  const poured = new Map(day.blocks.map((b) => [b.action.id, b.minutes]));
  const all = [
    ...new Map(
      [...plan.days.flatMap((d) => d.blocks), ...plan.unplaced].map((b) => [b.action.id, b.action]),
    ).values(),
  ];
  const overflow: Block[] = all
    .filter(dueNow)
    .map((action) => ({ action, minutes: minutesOf(action) - (poured.get(action.id) ?? 0) }))
    .filter((b) => b.minutes > 0);
  const early = day.blocks.filter((b) => !dueNow(b.action)).length;
  const waiting = all.filter((a) => !poured.has(a.id) && !dueNow(a)).length;
  return { day, overflow, early, waiting };
}
