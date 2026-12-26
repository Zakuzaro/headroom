// Made-up example data, so the app is never an empty screen.
// Dates are counted from today, so the sample never goes stale.

import { addDays, toISODate } from "./dates";
import { ME, type NewAction } from "./types";

export function sampleActions(today = new Date()): NewAction[] {
  const day = (offset: number) => toISODate(addDays(today, offset));
  return [
    { title: "Send quote to the plumbing client", project: "Web work", owner: ME, due: day(1), important: true },
    { title: "Fix the revive button", project: "Game", owner: ME, due: day(4), important: false },
    { title: "Renew the domain", project: "Web work", owner: ME, due: day(-1), important: true },
    { title: "Sketch the menu art", project: "Game", owner: "Sam", due: day(6), important: false },
    { title: "Send logo files", project: "Web work", owner: "Thandi", due: null, important: false },
    { title: "Book the car service", project: "Personal", owner: null, due: null, important: false },
  ];
}
