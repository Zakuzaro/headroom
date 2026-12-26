# Headroom

**Tell me everything. I'll tell you what fits.**

Headroom is an AI organiser for someone with more projects than week. Paste a messy note, get tasks with owners and due dates, and see whether they fit into your day.

Live: https://headroom-tau.vercel.app

## What works today

- **Dump:** paste a note and get a summary and action items, each with the words it came from. A missing owner is left unknown for you to settle.
- **Today's glass:** your tasks fill the hours you have. What doesn't fit spills over the rim.
- **All actions:** yours, loose ends, waiting on others, and done.
- Light and dark mode. Tasks are saved in your browser, with no login.

## Not built yet

- A week view, your own priority rules, and a view of neglected projects.
- The glass only warns about work due today or late. It does not yet warn that a later deadline is becoming too tight.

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

## Decisions, and why

- **The AI reads, code decides.** The model only turns text into tasks. What fits in a day is plain TypeScript (`lib/plan.ts`), so it is predictable and testable.
- **The reply is not trusted.** `lib/dump.ts` drops dates that don't exist, never fills in a missing owner, and flags a quote that isn't in the note.
- **You approve everything** before it is added.
- **No database or logins.** It keeps the project small. The catch is that tasks stay on one device.
- **The key stays on the server**, so it never reaches the browser or this repository.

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
