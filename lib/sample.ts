// Made-up example data, so the app is never an empty screen.
// Dates are counted from today, so the sample never goes stale.

import { addDays, toISODate } from "./dates";
import { ME, type Action, type NewAction } from "./types";

export function sampleActions(today = new Date()): NewAction[] {
  return examples(today).map((a) => ({ ...a, sample: true }));
}

const TITLES = new Set(examples(new Date()).map((a) => a.title));

/** Also catches samples saved before they were marked as samples. */
export function isSample(action: Action): boolean {
  return action.sample === true || (!action.source && TITLES.has(action.title));
}

function examples(today: Date): NewAction[] {
  const day = (offset: number) => toISODate(addDays(today, offset));
  return [
    { title: "Send quote to the plumbing client", minutes: 60, project: "Web work", owner: ME, due: day(0), important: true },
    { title: "Fix the revive button", minutes: 120, project: "Game", owner: ME, due: day(0), important: false },
    { title: "Renew the domain", minutes: 30, project: "Web work", owner: ME, due: day(-1), important: true },
    { title: "Write the client proposal", minutes: 120, project: "Web work", owner: ME, due: day(0), important: false },
    { title: "Fix the sound bug", minutes: 120, project: "Game", owner: ME, due: day(0), important: false },
    { title: "Tune the jump sound", minutes: 60, project: "Game", owner: ME, due: null, important: false, done: true, doneAt: day(-10) },
    { title: "Sketch the menu art", minutes: 120, project: "Game", owner: "Sam", due: day(6), important: false },
    { title: "Send logo files", minutes: 30, project: "Web work", owner: "Thandi", due: null, important: false },
    { title: "Book the car service", minutes: 30, project: "Personal", owner: null, due: null, important: false },
  ];
}
