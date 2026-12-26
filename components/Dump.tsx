"use client";

import { useState } from "react";
import { MAX_NOTE_LENGTH, type Draft, type DumpResult } from "@/lib/dump";
import { formatDue } from "@/lib/dates";
import { formatMinutes } from "@/lib/plan";
import { findSimilar } from "@/lib/similar";
import { addActions } from "@/lib/store";
import { ME, type Action } from "@/lib/types";

export function Dump({ actions, projects, today }: { actions: Action[]; projects: string[]; today: string }) {
  const [note, setNote] = useState("");
  const [result, setResult] = useState<DumpResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function sort() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/dump", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note, today, projects }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setResult(data);
    } catch (problem) {
      // Your note stays in the box, so nothing is lost.
      setError(problem instanceof Error && problem.message ? problem.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function change(index: number, changes: Partial<Draft>) {
    setResult((current) => current && {
      ...current,
      drafts: current.drafts.map((d, i) => (i === index ? { ...d, ...changes } : d)),
    });
  }

  function remove(index: number) {
    setResult((current) => current && { ...current, drafts: current.drafts.filter((_, i) => i !== index) });
  }

  function accept() {
    if (!result) return;
    addActions(result.drafts.map((d) => ({
      title: d.title, project: d.project, owner: d.owner?.trim() || null, due: d.due,
      minutes: d.minutes, important: d.important,
      source: d.sourceFound ? d.source : undefined,
    })));
    setResult(null);
    setNote("");
  }

  return (
    <section className="space-y-3" aria-label="Dump a note">
      <h2 className="text-2xl font-light">Tell me everything</h2>
      <textarea className="field h-28 w-full" aria-label="Your note" maxLength={MAX_NOTE_LENGTH}
        placeholder="Paste it messy. I'll sort it." value={note}
        onChange={(e) => setNote(e.target.value)} />
      <button className="button w-full disabled:opacity-40" disabled={busy || !note.trim()} onClick={sort}>
        {busy ? "Reading…" : "Sort it"}
      </button>
      <p className="text-xs text-(--muted)">
        Your note is sent to Google&apos;s free AI, which may use it to improve its products. Leave out private details.
      </p>
      {error && <p role="alert" className="text-(--danger)">{error}</p>}

      {result && (
        <div className="space-y-3">
          <p>{result.summary}</p>
          {result.drafts.length === 0 && <p className="text-(--muted)">I found nothing that needs doing.</p>}
          {result.drafts.map((draft, i) => {
            const twin = findSimilar(draft.title, actions);
            return (
            <article key={i} className="card space-y-2 p-4">
              <div className="flex justify-between gap-3">
                <p className="text-lg">{draft.title}</p>
                <button className="text-(--muted)" aria-label={`Leave out: ${draft.title}`} onClick={() => remove(i)}>✕</button>
              </div>
              <p className="text-sm text-(--muted)">
                {draft.project} · {formatMinutes(draft.minutes ?? 60)}
                {draft.due && ` · ${formatDue(draft.due)}`}
              </p>
              {twin && (
                <p className="text-sm font-semibold">
                  Looks like one you already have: &ldquo;{twin.title}&rdquo;. ✕ leaves this one out.
                </p>
              )}
              {draft.sourceFound ? (
                <blockquote className="text-sm text-(--muted)">&ldquo;{draft.source}&rdquo;</blockquote>
              ) : (
                <p className="text-sm text-(--danger)">I couldn&apos;t find this in your note. Check it.</p>
              )}
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <input className="field w-36" aria-label={`Who: ${draft.title}`} placeholder="Who does this?"
                  value={draft.owner ?? ""} onChange={(e) => change(i, { owner: e.target.value || null })} />
                {!draft.owner && (
                  <button className="link" onClick={() => change(i, { owner: ME })}>That&apos;s mine</button>
                )}
                <input className="field" type="date" aria-label={`Due: ${draft.title}`}
                  value={draft.due ?? ""} onChange={(e) => change(i, { due: e.target.value || null })} />
              </div>
            </article>
            );
          })}
          {result.drafts.length > 0 && (
            <button className="button w-full" onClick={accept}>Pour into my week</button>
          )}
        </div>
      )}
    </section>
  );
}
