// Runs on the server, so the API key never reaches the browser.

import { buildPrompt, MAX_NOTE_LENGTH, parseReply, REPLY_SCHEMA } from "@/lib/dump";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const note = typeof body?.note === "string" ? body.note.trim() : "";
  const today = typeof body?.today === "string" ? body.today : "";
  const projects = Array.isArray(body?.projects)
    ? body.projects.filter((p: unknown) => typeof p === "string").slice(0, 30)
    : [];

  if (!note) return fail("Paste a note first.", 400);
  if (note.length > MAX_NOTE_LENGTH) return fail(`Keep it under ${MAX_NOTE_LENGTH} characters.`, 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) return fail("Missing today's date.", 400);

  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail("The AI isn't set up yet: GEMINI_API_KEY is missing.", 503);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildPrompt(note, today, projects) }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseJsonSchema: REPLY_SCHEMA,
          },
        }),
        signal: AbortSignal.timeout(30_000),
      },
    );

    if (response.status === 429) return fail("The free AI limit is used up for now. Try again later.", 429);
    if (!response.ok) {
      console.error("AI error", response.status, await response.text());
      return fail("The AI couldn't answer. Please try again.", 502);
    }

    const data = await response.json();
    const answer = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return Response.json(parseReply(JSON.parse(answer), note));
  } catch (error) {
    console.error("Dump failed", error);
    return fail("The AI couldn't answer. Please try again.", 502);
  }
}
