// Rules about actions. No screen code here, so these are easy to test.

import { ME, type Action } from "./types";

export type Groups = {
  mine: Action[];
  looseEnds: Action[];
  waiting: Action[];
  done: Action[];
};

/**
 * Sort order: earliest due date first, no date last.
 * On the same date, important ones come first.
 */
export function compareActions(a: Action, b: Action): number {
  const aDue = a.due ?? "9999-12-31";
  const bDue = b.due ?? "9999-12-31";
  if (aDue !== bDue) return aDue < bDue ? -1 : 1;
  return Number(b.important) - Number(a.important);
}

/** Puts every action into exactly one of four piles. */
export function groupActions(actions: Action[]): Groups {
  const open = actions.filter((a) => !a.done).sort(compareActions);
  return {
    mine: open.filter((a) => a.owner === ME),
    looseEnds: open.filter((a) => a.owner === null),
    waiting: open.filter((a) => a.owner !== null && a.owner !== ME),
    done: actions.filter((a) => a.done),
  };
}

export function isOverdue(action: Action, today: string): boolean {
  return !action.done && action.due !== null && action.due < today;
}
