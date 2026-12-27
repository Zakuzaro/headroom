import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, lateBecauseOfOrder, schedule, todayView, type Settings } from "../lib/schedule";
import type { Action } from "../lib/types";

const today = "2026-12-27";
const task = (id: string, changes: Partial<Action> = {}): Action => ({
  id, title: id, project: "p", owner: "Me", due: null, minutes: 60, important: false, done: false, ...changes,
});
const settings = (changes: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...changes });
const order = (actions: Action[], s = settings(), hours = 8) =>
  schedule(actions, s, today, hours).days[0].blocks.map((b) => b.action.id);

describe("priority rules", () => {
  const a = task("soon", { due: "2026-12-28", project: "hobby" });
  const b = task("paid", { due: "2027-01-02", project: "client" });
  const money = { client: { money: true } };

  it("follows the order you choose", () => {
    expect(order([b, a], settings({ projects: money }))).toEqual(["soon", "paid"]);
    expect(order([a, b], settings({ projects: money, order: ["money", "deadline"] }))).toEqual(["paid", "soon"]);
  });
  it("puts a pinned task first", () => {
    expect(order([a, { ...b, pinned: true }])).toEqual(["paid", "soon"]);
  });
  it("gives a project its minimum, then goes back to the other rules", () => {
    const actions = [a, task("soon2", { due: "2026-12-28", project: "hobby" }), b, task("paid2", { project: "client" })];
    expect(order(actions, settings({ projects: { client: { minimum: 1 } } })))
      .toEqual(["paid", "soon", "soon2", "paid2"]);
  });
  it("favours the project left alone longest", () => {
    const finished = task("old", { project: "hobby", done: true, doneAt: "2026-12-26" });
    const actions = [finished, task("h", { project: "hobby" }), task("c", { project: "client" })];
    expect(order(actions)).toEqual(["c", "h"]);
  });
});

describe("schedule", () => {
  it("carries a long task into the next day", () => {
    const plan = schedule([task("big", { minutes: 240 })], settings(), today, 3);
    expect(plan.days[0].blocks[0].minutes).toBe(180);
    expect(plan.days[1].blocks[0].minutes).toBe(60);
  });
  it("respects the hours of a particular day", () => {
    const plan = schedule([task("x")], settings({ days: { [today]: 0 } }), today, 6);
    expect(plan.days[0].blocks).toEqual([]);
    expect(plan.days[1].blocks).toHaveLength(1);
  });
  it("leaves other people's and finished tasks out", () => {
    expect(order([task("sam", { owner: "Sam" }), task("open", { owner: null }), task("d", { done: true })])).toEqual([]);
  });
  it("lists what won't fit", () => {
    const plan = schedule([task("big", { minutes: 240 }), task("big2", { minutes: 240 })], settings(), today, 1);
    expect(plan.unplaced.reduce((sum, b) => sum + b.minutes, 0)).toBe(180);
  });
  it("warns about work that finishes after its date", () => {
    const plan = schedule([task("a", { due: today, minutes: 120 })], settings(), today, 1);
    expect(plan.late).toMatchObject([{ finish: "2026-12-28", overdue: false }]);
  });
  it("doesn't call far-off work late", () => {
    const plan = schedule([task("a", { due: "2027-02-01", minutes: 240 })], settings({ days: {} }), today, 0);
    expect(plan.late).toEqual([]);
  });
  it("says when your own order causes the lateness", () => {
    const actions = [task("due", { due: today }), task("fun", { pinned: true })];
    expect([...lateBecauseOfOrder(actions, settings(), today, 1)]).toEqual(["due"]);
  });
  it("splits today's overflow from work that can wait", () => {
    const actions = [task("now", { due: today, minutes: 120 }), task("later", { due: "2027-01-05" })];
    const view = todayView(schedule(actions, settings(), today, 1), today);
    expect(view.overflow.map((b) => [b.action.id, b.minutes])).toEqual([["now", 60]]);
    expect(view.waiting).toBe(1);
  });
});
