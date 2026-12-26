"use client";

import { formatMinutes, minutesOf, planToday } from "@/lib/plan";
import { setHours } from "@/lib/store";
import type { Action } from "@/lib/types";

const SHADES = ["layer-a", "layer-b", "layer-c"];

export function TodayGlass({ actions, hours, today }: { actions: Action[]; hours: number; today: string }) {
  const capacity = hours * 60;
  const { mine, fitting, overflow, early, waiting, free } = planToday(actions, capacity, today);
  const projects = [...new Set(actions.map((a) => a.project))].sort();
  const shade = (a: Action) => SHADES[projects.indexOf(a.project) % SHADES.length];
  const height = Math.max(360, hours * 40); // pixels

  return (
    <section aria-label="Today" className="text-center">
      <p className="text-5xl font-light tracking-tight">
        {overflow.length > 0
          ? `${overflow.length} too many`
          : free === 0 ? "Full glass" : formatMinutes(free)}
      </p>
      <p className="text-(--muted)">
        {overflow.length > 0 ? "for today" : free === 0 ? "nothing more today" : "of room left today"}
      </p>

      {overflow.length > 0 && (
        <ul className="mx-auto mt-5 w-60 space-y-2">
          {overflow.map((a) => (
            <li key={a.id} className="spill">{a.title} · {formatMinutes(minutesOf(a))}</li>
          ))}
        </ul>
      )}

      {/* Done tasks stay here at zero height, so ticking one off drains it. */}
      <ul className="glass" style={{ height }}>
        {mine.filter((a) => a.done || fitting.has(a.id)).map((a) => (
          <li key={a.id} className={`layer ${shade(a)}`} aria-hidden={a.done}
            title={`${a.title} · ${formatMinutes(minutesOf(a))}`}
            style={{ height: a.done ? 0 : `${(minutesOf(a) / capacity) * 100}%` }}>
            <span className="truncate px-4">{a.title}</span>
          </li>
        ))}
      </ul>

      {overflow.length > 0 && (
        <p className="mt-4">
          <strong>{overflow[0].title}</strong>
          {overflow.length > 1 ? ` and ${overflow.length - 1} more won't` : " won't"} fit today.
        </p>
      )}

      {(early > 0 || waiting > 0) && (
        <p className="mt-3 text-sm text-(--muted)">
          {early > 0 && `${early} in the glass ${early === 1 ? "isn't" : "aren't"} due today. `}
          {waiting > 0 && `${waiting} more for later.`}
        </p>
      )}

      <div className="mt-5 flex items-center justify-center gap-4">
        <button className="step" aria-label="One hour less today" disabled={hours <= 1}
          onClick={() => setHours(hours - 1)}>−</button>
        <span className="w-32">{formatMinutes(capacity)} today</span>
        <button className="step" aria-label="One hour more today" disabled={hours >= 12}
          onClick={() => setHours(hours + 1)}>+</button>
      </div>
    </section>
  );
}
