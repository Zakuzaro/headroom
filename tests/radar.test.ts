import { describe, expect, it } from "vitest";
import { radar } from "../lib/radar";
import { DEFAULT_SETTINGS, schedule, type Settings } from "../lib/schedule";
import type { Action } from "../lib/types";

const today = "2026-12-27";
const task = (id: string, project: string, changes: Partial<Action> = {}): Action => ({
  id, title: id, project, owner: "Me", due: null, minutes: 60, important: false, done: false, ...changes,
});
const look = (actions: Action[], settings: Settings = DEFAULT_SETTINGS, hours = 6) =>
  radar(actions, schedule(actions, settings, today, hours), settings, today);

describe("radar", () => {
  it("flags a project with nothing finished for a week", () => {
    const [first] = look([
      task("old", "Game", { done: true, doneAt: "2026-12-17" }),
      task("next", "Game"),
      task("web", "Web"),
    ]);
    expect(first).toMatchObject({ name: "Game", idle: 10, quiet: true });
  });
  it("flags a project the plan has no room for", () => {
    const actions = [task("big", "Web", { minutes: 240, due: today }), task("later", "Game")];
    const game = look(actions, DEFAULT_SETTINGS, 0).find((p) => p.name === "Game");
    expect(game).toMatchObject({ planned: 0, quiet: true });
  });
  it("leaves a moving project alone, and ignores other people's", () => {
    const list = look([task("a", "Web"), task("b", "Sam's", { owner: "Sam" })]);
    expect(list).toMatchObject([{ name: "Web", quiet: false }]);
  });
  it("doesn't demand more time than there is work", () => {
    const settings = { ...DEFAULT_SETTINGS, projects: { Web: { minimum: 10 } } };
    expect(look([task("a", "Web")], settings)[0].quiet).toBe(false);
  });
});
