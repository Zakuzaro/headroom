"use client";

import { useState } from "react";
import { formatMinutes } from "@/lib/plan";
import { schedule, todayView, type Settings } from "@/lib/schedule";
import { projectShades } from "@/lib/shades";
import { setDayHours } from "@/lib/store";
import { ME, type Action } from "@/lib/types";
import { WhatNow } from "./WhatNow";

type Props = { actions: Action[]; settings: Settings; hours: number; today: string };

export function TodayGlass({ actions, settings, hours, today }: Props) {
  const plan = schedule(actions, settings, today, hours);
  const { day, overflow, early, waiting } = todayView(plan, today);
  const [asked, setAsked] = useState<string | null>(null);
  const chosen = day.blocks.find((b) => b.action.id === asked);
  const shades = projectShades(actions);
  const todayHours = day.capacity / 60;
  const height = Math.max(360, todayHours * 40); // pixels
  const poured = new Map(day.blocks.map((b) => [b.action.id, b.minutes]));
  // Done tasks stay in the list at zero height, so ticking one off drains it.
  const layers = [
    ...actions.filter((a) => a.done && a.owner === ME),
    ...day.blocks.map((b) => b.action),
  ];

  return (
    <section aria-label="Today" className="text-center">
      <p className="text-5xl font-light tracking-tight">
        {overflow.length > 0
          ? `${overflow.length} too many`
          : day.capacity === 0 ? "Day off"
          : day.free === 0 ? "Full glass" : formatMinutes(day.free)}
      </p>
      <p className="text-(--muted)">
        {overflow.length > 0 ? "for today"
          : day.capacity === 0 ? "nothing is planned today"
          : day.free === 0 ? "nothing more today" : "of room left today"}
      </p>

      {overflow.length > 0 && (
        <ul className="mx-auto mt-5 w-60 space-y-2">
          {overflow.map(({ action, minutes }) => (
            <li key={action.id} className="spill">{action.title} · {formatMinutes(minutes)}{poured.has(action.id) ? " left over" : ""}</li>
          ))}
        </ul>
      )}

      <ul className="glass" style={{ height }}>
        {layers.map((a) => {
          const minutes = a.done ? 0 : poured.get(a.id)!;
          return (
            <li key={a.id} className={`layer ${shades.get(a.project)}`} aria-hidden={a.done}
              title={`${a.title} · ${formatMinutes(minutes)}`}
              style={{ height: a.done ? 0 : `${(minutes / day.capacity) * 100}%` }}>
              {!a.done && (
                <button className="h-full w-full" aria-pressed={asked === a.id}
                  aria-label={`Why is this here? ${a.title}`}
                  onClick={() => setAsked(asked === a.id ? null : a.id)}>
                  <span className="block truncate px-4">{a.title}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {day.blocks.length > 0 && (
        <p className="mx-auto mt-3 max-w-sm text-sm" aria-live="polite">
          {chosen
            ? <><strong>{chosen.action.title}:</strong> {chosen.why}</>
            : <span className="text-(--muted)">Tap a task to see why it&apos;s there.</span>}
        </p>
      )}

      {overflow.length > 0 && (
        <p className="mt-4">
          <strong>{overflow[0].action.title}</strong>
          {overflow.length > 1 ? ` and ${overflow.length - 1} more won't all` : " won't all"} fit today.
        </p>
      )}

      {(early > 0 || waiting > 0) && (
        <p className="mt-3 text-sm text-(--muted)">
          {early > 0 && `${early} in the glass ${early === 1 ? "isn't" : "aren't"} due today. `}
          {waiting > 0 && `${waiting} more for later.`}
        </p>
      )}

      <div className="mt-5 flex items-center justify-center gap-4">
        <button className="step" aria-label="One hour less today" disabled={todayHours <= 0}
          onClick={() => setDayHours(today, todayHours - 1)}>−</button>
        <span className="w-32">{todayHours === 0 ? "No hours" : formatMinutes(day.capacity)} today</span>
        <button className="step" aria-label="One hour more today" disabled={todayHours >= 12}
          onClick={() => setDayHours(today, todayHours + 1)}>+</button>
      </div>

      <WhatNow plan={plan} today={today} />
    </section>
  );
}
