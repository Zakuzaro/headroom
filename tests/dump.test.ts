import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPrompt, parseReply } from "../lib/dump";

const note = "Plumber needs his quote by tomorrow.\nSomeone must book the car.";
const task = (changes: object = {}) => ({
  title: "Send quote", project: "Web work", owner: "me", due: "2026-12-28",
  minutes: 70, important: true, quote: "needs his quote by tomorrow", ...changes,
});
const read = (changes: object = {}) => parseReply({ summary: "x", tasks: [task(changes)] }, note).drafts[0];

describe("parseReply", () => {
  it("tidies a good reply", () => {
    expect(read()).toMatchObject({ owner: "Me", due: "2026-12-28", minutes: 60, sourceFound: true });
  });
  it("keeps a missing owner as unknown", () => {
    expect(read({ owner: null }).owner).toBeNull();
    expect(read({ owner: "null" }).owner).toBeNull();
  });
  it("drops dates that don't exist", () => {
    expect(read({ due: "2027-02-30" }).due).toBeNull();
    expect(read({ due: "Friday" }).due).toBeNull();
  });
  it("flags a quote that isn't in the note", () => {
    expect(read({ quote: "call the bank" }).sourceFound).toBe(false);
  });
  it("skips tasks without a title and rejects nonsense", () => {
    expect(parseReply({ summary: "", tasks: [task({ title: " " })] }, note).drafts).toEqual([]);
    expect(() => parseReply({ nope: true }, note)).toThrow();
  });
});

describe("buildPrompt", () => {
  it("tells the AI what day it is", () => {
    expect(buildPrompt(note, "2026-12-27", [])).toContain("Sunday 2026-12-27");
  });
});

describe("the /api/dump route", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  const call = async (body: object) => {
    const { POST } = await import("../app/api/dump/route");
    return POST(new Request("http://test/api/dump", { method: "POST", body: JSON.stringify(body) }));
  };
  const good = { note, today: "2026-12-27" };

  it("refuses an empty note", async () => {
    expect((await call({ ...good, note: "  " })).status).toBe(400);
  });
  it("says so when there is no key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    expect((await call(good)).status).toBe(503);
  });
  it("returns tasks from the AI's reply", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    const text = JSON.stringify({ summary: "One thing.", tasks: [task()] });
    vi.stubGlobal("fetch", async () => Response.json({ candidates: [{ content: { parts: [{ text }] } }] }));
    const response = await call(good);
    expect((await response.json()).drafts).toHaveLength(1);
  });
  it("explains a used-up free limit", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    vi.stubGlobal("fetch", async () => new Response("", { status: 429 }));
    expect((await call(good)).status).toBe(429);
  });
});
