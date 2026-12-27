import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, schedule, todayView } from "../lib/schedule";
import { isSample, sampleActions } from "../lib/sample";
import { findSimilar } from "../lib/similar";
import type { Action } from "../lib/types";

const today = "2026-12-27";
const task = (id: string, due: string | null, minutes = 60, title = id): Action => ({
  id, title, project: "p", owner: "Me", due, minutes, important: false, done: false,
});

describe("the sample week", () => {
  const sample = sampleActions(new Date(2026, 11, 27)).map((a, i) => ({ done: false, ...a, id: String(i) }));
  it("overflows by one task on a six hour day", () => {
    expect(todayView(schedule(sample, DEFAULT_SETTINGS, today, 6), today).overflow.map((b) => b.action.title)).toEqual(["Fix the sound bug"]);
  });
  it("can be told apart from your own tasks", () => {
    expect(sample.every(isSample)).toBe(true);
    expect(isSample({ ...task("x", null), title: "Renew the domain", source: "renew it" })).toBe(false);
  });
});

describe("findSimilar", () => {
  const have = [task("1", null, 60, "Fix the sound bug"), task("2", null, 30, "Renew the domain")];
  it("spots the same job in other words", () => {
    expect(findSimilar("Fix game's sound glitching on death", have)?.id).toBe("1");
    expect(findSimilar("Renew domain", have)?.id).toBe("2");
  });
  it("leaves different jobs alone", () => {
    expect(findSimilar("Fix the revive button", have)).toBeUndefined();
  });
});
