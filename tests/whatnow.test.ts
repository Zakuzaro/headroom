import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, schedule, type Settings } from "../lib/schedule";
import type { Action } from "../lib/types";
import { whatNow } from "../lib/whatnow";

const today = "2026-12-27";
const task = (id: string, changes: Partial<Action> = {}): Action => ({
  id, title: id, project: "p", owner: "Me", due: null, minutes: 60, important: false, done: false, ...changes,
});
const plan = (actions: Action[], settings: Settings = DEFAULT_SETTINGS) => schedule(actions, settings, today, 6);
const reasons = (actions: Action[], settings?: Settings) =>
  plan(actions, settings).days[0].blocks.map((b) => b.why);

describe("why a task is where it is", () => {
  it("names the rule that decided", () => {
    expect(reasons([task("a", { due: today }), task("b")])[0]).toContain("has no date");
    expect(reasons([task("a", { important: true }), task("b")])[0]).toContain("marked it important");
    expect(reasons([task("a", { pinned: true }), task("b", { due: today })])[0]).toContain("pinned");
    const money = { ...DEFAULT_SETTINGS, projects: { shop: { money: true } } };
    expect(reasons([task("b"), task("a", { project: "shop" })], money)[0]).toContain("shop makes money");
  });
  it("is honest about ties and about being alone", () => {
    expect(reasons([task("a"), task("b")])).toEqual([
      expect.stringContaining("added first"), "Nothing else was waiting for this time.",
    ]);
  });
});

describe("whatNow", () => {
  it("picks the next task when there is time for it", () => {
    expect(whatNow(plan([task("a", { minutes: 30 })]), 45, today)).toMatchObject({ action: { id: "a" }, fits: true });
  });
  it("picks something shorter when the next task isn't urgent", () => {
    const list = [task("long", { minutes: 120, due: "2027-01-04" }), task("short", { minutes: 30 })];
    expect(whatNow(plan(list), 30, today)).toMatchObject({ action: { id: "short" }, fits: true });
  });
  it("says to start urgent work anyway", () => {
    const list = [task("urgent", { minutes: 120, due: today }), task("short", { minutes: 30 })];
    expect(whatNow(plan(list), 30, today)).toMatchObject({ action: { id: "urgent" }, fits: false });
  });
  it("copes with an empty list", () => {
    expect(whatNow(plan([]), 30, today)).toBeNull();
  });
});
