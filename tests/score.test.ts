import { describe, expect, it } from "vitest";
import notes from "../eval/notes.json";
import { scoreNote, totals } from "../eval/match.mjs";

const task = { words: ["cake"], owner: null, due: null };

describe("the scorecard", () => {
  it("counts found, missed and invented tasks", () => {
    const result = scoreNote(
      [task, { words: ["venue"], owner: "Me", due: "2026-12-28" }],
      [{ title: "Order cake", owner: "Me", due: null }, { title: "Buy balloons", owner: null, due: null }],
    );
    expect(totals([result])).toEqual({ expected: 2, found: 1, invented: 1, ownerRight: 0, dueRight: 1 });
  });
  it("uses the quoted words when the title is in another language", () => {
    const result = scoreNote([task], [{ title: "Bestel koek", source: "ordering the cake", owner: null, due: null }]);
    expect(result.found).toHaveLength(1);
  });
  it("has twenty notes whose dates are real", () => {
    expect(notes).toHaveLength(20);
    for (const date of notes.flatMap((n) => n.tasks.map((t) => t.due)).filter(Boolean)) {
      expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(date);
    }
  });
});
