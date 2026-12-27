# Headroom

**Tell me everything. I'll tell you what fits.**

Headroom is an AI organiser for someone with more projects than week. Paste a messy note, get tasks with owners and due dates, and see whether they fit into your day.

Live: https://headroom-tau.vercel.app

## What works today

- **Dump:** paste a note and get a summary and action items, each with the words it came from. A missing owner is left unknown for you to settle.
- **Today's glass:** today's part of the plan. Work due today that doesn't fit spills over the rim.
- **Week:** five days as five glasses. Long tasks carry over to the next day, and you set the hours per day.
- **Your priorities:** order the rules (project minimums, deadlines, marked important, makes money, longest neglected) or pin a task.
- **Late warnings:** what will be late, and whether your own order caused it.
- **Radar:** each project's share of the plan, flagging ones going quiet (nothing finished in a week, or no room).
- **Why is this here?** Tap a planned task to see which rule put it there.
- **What now?** Say how many minutes you have and get one thing to do.
- **Undo** for recent changes.
- **All actions:** yours, loose ends, waiting on others, and done.
- Light and dark mode. Tasks are saved in your browser, with no login.

## Not built yet

- Dragging rules to reorder them (there are up and down buttons).
- The plan only looks five days ahead, so a big task due later gets no early warning.

## How to run it

You need Node.js 20.9 or newer and pnpm.

```
pnpm install
```

Create a file called `.env.local` with a free Gemini key from https://aistudio.google.com/apikey:

```
GEMINI_API_KEY=your-key-here
```

Then:

```
pnpm dev     # http://localhost:3000
pnpm test    # runs the tests
```

The free AI tier may use what you send to improve Google's products, so leave private details out of notes.

## Accuracy scorecard

`eval/notes.json` holds 20 made-up notes (no owner, moved deadlines, Afrikaans, a voice transcript, a note that tries to give the AI orders) with the answer for each, written before the first run. With `pnpm dev` running, run `pnpm score` in a second window. It writes the results to `eval/results.md`.

**First run, 27 December:** 38 of 38 tasks found, 0 invented, right owner 37 of 38, right date 37 of 38 (`eval/results-first-run.md`).

The two misses:
- "Ayesha wants the spreadsheet soon" was given to Ayesha. She is asking for it, not doing it. I added a rule to the prompt. Because that change came after seeing the result, later scores are not a blind test.
- "Finish the invoice by Wednesday, and also fix the contact form" (in mixed English and Afrikaans) put Wednesday on both. The answer key gives the form no date, but the sentence can be read either way, so I left the prompt and the key alone.

**Second run, with that rule:** 37 of 38 found, right owner 36 of 37, right date 37 of 37. The rule did not fix the Ayesha miss, and "Kyle said he'll pay Friday" was no longer picked up. The mixed-language date came out right with no change aimed at it, so results move between runs. I then reworded the rule with an example of each case.

**Third run:** 38 of 38 found, 0 invented, every owner and date right (`eval/results.md`). The prompt was changed twice after seeing results on these same notes, so this shows the fixes worked here, not how it will do on new notes.

The limits: the notes are short, made up, and written with the same AI that wrote the prompt, and each run is a single sample. Real notes will be harder.

## Decisions, and why

- **The AI reads, code decides.** The model only turns text into tasks. What fits in a day is plain TypeScript (`lib/schedule.ts`), so it is predictable and testable.
- **The reply is not trusted.** `lib/dump.ts` drops dates that don't exist, never fills in a missing owner, and flags a quote that isn't in the note.
- **You approve everything** before it is added.
- **No database or logins.** It keeps the project small. The catch is that tasks stay on one device.
- **The key stays on the server**, so it never reaches the browser or this repository.

- **Rules are ranked, not scored.** The top rule wins and the next only breaks ties, so you can always say why a task came first. The catch is that a lower rule rarely counts.

## How I used AI to build it

Claude (by Anthropic) wrote most of the code. I chose the product, its name and its design direction from options we worked through, set it up, ran it and tested it on my own machine.

## Where the AI got it wrong

**The request to Google was rejected.** The AI-written code asked for JSON using `responseFormat.text.mimeType: "application/json"`, taken from a documentation example. The real API returned a 400 error for that value.

- **How it was found:** the server log named the exact field.
- **Fix:** switched to `responseMimeType` and `responseJsonSchema`.
- **What I learned:** the tests had passed, because they use a fake AI that accepts any request. Passing tests did not prove the real service worked.

**The free tier was assumed.** The AI planned the app around Gemini's free tier, but Google answered with a 403: the free tier is not available for the project my key belongs to.

- **How it was found:** the server log, after the request format was fixed.
- **Fix:** made a new key in a new project under a personal Google account. The 403 stopped.

**The model was too slow.** With the default the AI chose, `gemini-3.8-flash`, a request ran past the app's 30 second limit.

- **How it was found:** a timeout error in the server log.
- **Fix:** switched to the lighter `gemini-3.5-flash-lite`, since reading a note is a simple job. The same test note then came back as tasks.

**The answers vary between runs.** The same test note gave a different date for "next friday" (1 January, then 8 January), different time estimates, and one title in English, then in Afrikaans. A client proposal was filed under "Personal".

- **How it was found:** pasting one note locally and again on the live site, and comparing.
- **Fix tried:** the prompt now lists the coming dates and has fixed rules for weekdays, projects, time estimates and language. Not yet confirmed. Every task is still shown for review.

**The glass cried wolf.** The AI-written planner counted every task as today's, so a proposal due next week showed as not fitting today.

- **How it was found:** reading the headline on the live site.
- **Fix:** only work due today or late can overflow. Later work fills spare room.

## What I would improve with more time

_To be written when the project is finished._
