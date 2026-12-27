"use client";

import { useState } from "react";
import { formatMinutes, minutesOf } from "@/lib/plan";
import type { Plan } from "@/lib/schedule";
import { updateAction } from "@/lib/store";
import { whatNow } from "@/lib/whatnow";

const CHOICES = [15, 30, 45, 60];

export function WhatNow({ plan, today }: { plan: Plan; today: string }) {
  const [minutes, setMinutes] = useState<number | null>(null);
  const suggestion = minutes === null ? null : whatNow(plan, minutes, today);

  return (
    <div className="card mx-auto mt-8 max-w-sm p-4">
      <h2 className="text-lg font-semibold">Got a moment? What now?</h2>
      <div className="mt-3 flex justify-center gap-2">
        {CHOICES.map((choice) => (
          <button key={choice} aria-pressed={minutes === choice}
            className={`rounded-full border border-(--line) px-3 py-1.5 text-sm ${minutes === choice ? "bg-(--foreground) text-(--background)" : ""}`}
            onClick={() => setMinutes(minutes === choice ? null : choice)}>
            {choice} min
          </button>
        ))}
      </div>

      {minutes !== null && (
        <div className="mt-3" aria-live="polite">
          {suggestion ? (
            <>
              <p className="text-xl">{suggestion.action.title}</p>
              <p className="text-sm text-(--muted)">
                {suggestion.fits
                  ? `About ${formatMinutes(minutesOf(suggestion.action))}. `
                  : `${formatMinutes(minutes)} of about ${formatMinutes(minutesOf(suggestion.action))}. `}
                {suggestion.reason}
              </p>
              {suggestion.fits && (
                <button className="link mt-2 text-sm"
                  onClick={() => updateAction(suggestion.action.id, { done: true })}>
                  Done it
                </button>
              )}
            </>
          ) : (
            <p className="text-(--muted)">Nothing is waiting for you.</p>
          )}
        </div>
      )}
    </div>
  );
}
