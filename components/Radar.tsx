"use client";

import { formatMinutes } from "@/lib/plan";
import { radar, type ProjectStatus } from "@/lib/radar";
import { schedule, type Settings } from "@/lib/schedule";
import { projectShades } from "@/lib/shades";
import { setSettings } from "@/lib/store";
import type { Action } from "@/lib/types";

type Props = { actions: Action[]; settings: Settings; hours: number; today: string };

const OFFER_HOURS = 3;

export function Radar({ actions, settings, hours, today }: Props) {
  const projects = radar(actions, schedule(actions, settings, today, hours), settings, today);
  const shades = projectShades(actions);
  const quiet = projects.filter((p) => p.quiet).length;

  /** Sets a minimum (or keeps yours) and lets minimums come first. */
  function giveTime(p: ProjectStatus, give: number) {
    setSettings({
      ...settings,
      order: ["minimum", ...settings.order.filter((rule) => rule !== "minimum")],
      projects: { ...settings.projects, [p.name]: { ...settings.projects[p.name], minimum: give } },
    });
  }

  function lastTouched({ idle }: ProjectStatus) {
    if (idle === null) return "Nothing finished yet";
    if (idle <= 0) return "Finished something today";
    return idle === 1 ? "Finished something yesterday" : `Nothing finished for ${idle} days`;
  }

  return (
    <section aria-label="Radar" className="space-y-4">
      <div className="text-center">
        <p className="text-5xl font-light tracking-tight">
          {quiet === 0 ? "All moving" : quiet === 1 ? "One is going quiet" : `${quiet} are going quiet`}
        </p>
        <p className="text-(--muted)">your projects, over the next five days</p>
      </div>

      <ul className="space-y-3">
        {projects.map((p) => {
          const target = p.minimum ? Math.min(p.minimum, p.open) : p.open;
          const full = target ? Math.min(100, (p.planned / target) * 100) : 100;
          const give = p.minimum / 60 || Math.min(OFFER_HOURS, Math.ceil(p.open / 60));
          const owed = p.planned < Math.min(give * 60, p.open);
          const asked = p.minimum > 0 && settings.order[0] === "minimum";
          return (
            <li key={p.name} className={`card flex items-center gap-4 p-4 ${p.quiet ? "border-dashed !border-(--muted)" : ""}`}>
              <span className="small-glass !h-20 !w-10 shrink-0" aria-hidden>
                <span className={`layer ${shades.get(p.name)}`} style={{ height: `${full}%` }} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-3 text-lg">
                  <span>{p.name}</span>
                  <span className="shrink-0 text-base text-(--muted)">
                    {p.planned ? `${formatMinutes(p.planned)} planned` : "none planned"}
                  </span>
                </p>
                <p className="text-sm text-(--muted)">{lastTouched(p)}</p>
                <p className="text-sm">
                  {p.overdue > 0 ? `${p.overdue} overdue`
                    : p.minimum ? `Your minimum is ${p.minimum / 60}h`
                    : p.open ? `${formatMinutes(p.open)} to do` : "Nothing left to do"}
                </p>
                {p.quiet && !owed && (
                  <p className="text-sm text-(--accent)">The plan has time for it. Start there.</p>
                )}
                {p.quiet && owed && !asked && (
                  <button className="link text-sm" onClick={() => giveTime(p, give)}>
                    Give it at least {give}h
                  </button>
                )}
                {p.quiet && owed && asked && (
                  <p className="text-sm text-(--danger)">No room. Add hours or take something out.</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
