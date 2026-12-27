"use client";

import { useState } from "react";
import { formatDue } from "@/lib/dates";
import { formatMinutes } from "@/lib/plan";
import { lateBecauseOfOrder, schedule, type Late, type Settings } from "@/lib/schedule";
import { projectShades } from "@/lib/shades";
import { setDayHours, setHours, updateAction } from "@/lib/store";
import { ME, type Action } from "@/lib/types";
import { Priorities } from "./Priorities";

type Props = { actions: Action[]; settings: Settings; hours: number; today: string };

const dayName = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-ZA", { weekday: "short" });

export function Week({ actions, settings, hours, today }: Props) {
  const plan = schedule(actions, settings, today, hours);
  const causedByOrder = lateBecauseOfOrder(actions, settings, today, hours);
  const shades = projectShades(actions);
  const [picked, setPicked] = useState(today);
  const [asked, setAsked] = useState<string | null>(null);
  const day = plan.days.find((d) => d.date === picked) ?? plan.days[0];
  const free = plan.days.reduce((sum, d) => sum + d.free, 0);
  const inPlan = [...shades.keys()].filter((name) =>
    actions.some((a) => a.project === name && a.owner === ME && !a.done));

  function explain({ finish, overdue, action }: Late) {
    if (overdue) return `Was due ${formatDue(action.due!)}.`;
    if (!finish) return `Due ${formatDue(action.due!)}, and doesn't fit in these five days.`;
    return `Due ${formatDue(action.due!)}, finishes ${formatDue(finish)}.`;
  }

  return (
    <section aria-label="Week" className="space-y-6">
      <div className="text-center">
        <p className="text-5xl font-light tracking-tight">
          {plan.late.length > 0 ? `${plan.late.length} running late`
            : free > 0 ? formatMinutes(free) : "Full week"}
        </p>
        <p className="text-(--muted)">
          {plan.late.length > 0 ? "something has to give" : free > 0 ? "of room in the next five days" : "nothing more fits"}
        </p>
      </div>

      <ol className="grid grid-cols-5 gap-2 sm:gap-3">
        {plan.days.map((d) => (
          <li key={d.date} className="flex flex-col items-center gap-1">
            <button className="w-full" aria-pressed={d.date === day.date}
              aria-label={`Show ${formatDue(d.date)}`} onClick={() => setPicked(d.date)}>
              <span className="small-glass">
                {d.blocks.map((b) => (
                  <span key={b.action.id} className={`layer ${shades.get(b.action.project)}`}
                    title={`${b.action.title} · ${formatMinutes(b.minutes)}`}
                    style={{ height: `${(b.minutes / d.capacity) * 100}%` }} />
                ))}
              </span>
            </button>
            <span className={d.date === day.date ? "font-semibold underline underline-offset-4" : ""}>
              {d.date === today ? "Today" : dayName(d.date)}
            </span>
            <span className="text-xs text-(--muted)">
              {d.capacity === 0 ? "off" : d.free > 0 ? `${d.free / 60}h free` : "full"}
            </span>
            <span className="flex gap-1">
              <button className="size-7 rounded-full border border-(--line) disabled:opacity-30"
                aria-label={`One hour less on ${formatDue(d.date)}`} disabled={d.capacity <= 0}
                onClick={() => setDayHours(d.date, d.capacity / 60 - 1)}>−</button>
              <button className="size-7 rounded-full border border-(--line) disabled:opacity-30"
                aria-label={`One hour more on ${formatDue(d.date)}`} disabled={d.capacity >= 720}
                onClick={() => setDayHours(d.date, d.capacity / 60 + 1)}>+</button>
            </span>
          </li>
        ))}
      </ol>

      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-(--muted)">
        {inPlan.map((name) => (
          <li key={name} className="flex items-center gap-1.5">
            <span className={`inline-block size-2.5 rounded-full ${shades.get(name)}`} />{name}
          </li>
        ))}
      </ul>

      <div className="card p-4">
        <h2 className="font-semibold">{day.date === today ? "Today" : formatDue(day.date)}</h2>
        {day.blocks.length > 0 && <p className="text-sm text-(--muted)">Tap a task to see why it&apos;s there.</p>}
        {day.blocks.length === 0 && <p className="text-sm text-(--muted)">Nothing planned.</p>}
        <ol>
          {day.blocks.map((b) => (
            <li key={b.action.id} className="mt-2">
              <button className="flex w-full justify-between gap-3 text-left" aria-expanded={asked === b.action.id}
                onClick={() => setAsked(asked === b.action.id ? null : b.action.id)}>
                <span>{b.action.pinned && <strong>Pinned · </strong>}{b.action.title}</span>
                <span className="shrink-0 text-(--muted)">{formatMinutes(b.minutes)}</span>
              </button>
              {asked === b.action.id && <p className="text-sm text-(--accent)">{b.why}</p>}
            </li>
          ))}
        </ol>
      </div>

      {plan.late.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold">Running late</h2>
          <ul className="card mt-2 divide-y divide-(--line)">
            {plan.late.map((item) => (
              <li key={item.action.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div>
                  <p>{item.action.title}</p>
                  <p className="text-sm text-(--danger)">{explain(item)}</p>
                  {causedByOrder.has(item.action.id) && (
                    <p className="text-sm text-(--muted)">Going by deadlines alone, this would be on time.</p>
                  )}
                </div>
                <button className="link shrink-0 text-sm"
                  onClick={() => updateAction(item.action.id, { pinned: !item.action.pinned })}>
                  {item.action.pinned ? "Unpin" : "Do it first"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {plan.unplaced.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold">Won&apos;t fit these five days</h2>
          <ul className="mt-2 space-y-2">
            {plan.unplaced.map((b) => (
              <li key={b.action.id} className="spill flex justify-between gap-3">
                <span>{b.action.title}</span><span className="shrink-0">{formatMinutes(b.minutes)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-center gap-4">
        <button className="step" aria-label="Shorter usual day" disabled={hours <= 1}
          onClick={() => setHours(hours - 1)}>−</button>
        <span className="w-40 text-center">Usual day: {hours}h</span>
        <button className="step" aria-label="Longer usual day" disabled={hours >= 12}
          onClick={() => setHours(hours + 1)}>+</button>
      </div>

      <Priorities settings={settings} projects={inPlan} />
    </section>
  );
}
