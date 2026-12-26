"use client";

import { ActionList } from "@/components/ActionList";
import { AddAction } from "@/components/AddAction";
import { Dump } from "@/components/Dump";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TodayGlass } from "@/components/TodayGlass";
import { groupActions, isOverdue } from "@/lib/actions";
import { toISODate } from "@/lib/dates";
import { isSample, sampleActions } from "@/lib/sample";
import { addActions, removeWhere, useActions, useHours } from "@/lib/store";

export default function Home() {
  const actions = useActions();
  const hours = useHours();
  const today = toISODate(new Date());

  return (
    <main className="mx-auto w-full max-w-2xl space-y-8 px-4 py-10">
      <header className="flex items-start justify-between gap-4">
        <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Head<span className="text-(--accent)">room</span>
        </h1>
        <p className="text-(--muted)">Tell me everything. I&apos;ll tell you what fits.</p>
        </div>
        <ThemeToggle />
      </header>

      {actions === null ? (
        <p className="text-(--muted)">Loading…</p>
      ) : (
        <Board actions={actions} today={today} hours={hours} />
      )}
    </main>
  );
}

function Board({ actions, today, hours }: { actions: NonNullable<ReturnType<typeof useActions>>; today: string; hours: number }) {
  const groups = groupActions(actions);
  const projects = [...new Set(actions.map((a) => a.project))].sort();
  const overdue = actions.filter((a) => isOverdue(a, today)).length;

  return (
    <>
      {actions.length > 0 && <TodayGlass actions={actions} hours={hours} today={today} />}
      <Dump actions={actions} projects={projects} today={today} />
      <details>
        <summary className="link cursor-pointer">Add one by hand</summary>
        <div className="mt-3"><AddAction projects={projects} /></div>
      </details>

      {actions.length === 0 ? (
        <div className="card p-6 text-center">
          <p className="mb-3">Nothing here yet. Paste a note, or see how it looks with examples.</p>
          <button className="button" onClick={() => addActions(sampleActions())}>
            Load sample week
          </button>
        </div>
      ) : (
        <>
          {actions.some(isSample) && (
            <button className="link" onClick={() => removeWhere(isSample)}>Clear the sample tasks</button>
          )}
          {overdue > 0 && (
            <p className="font-semibold text-(--danger)">{overdue} overdue</p>
          )}
          <ActionList title="Yours" hint="Soonest first." actions={groups.mine} today={today} />
          <ActionList title="Loose ends" hint="Nobody was named. Whose is it?" actions={groups.looseEnds} today={today} />
          <ActionList title="Waiting on" hint="Other people's tasks. They don't use your hours." actions={groups.waiting} today={today} />
          <ActionList title="Done" hint="Finished." actions={groups.done} today={today} />
        </>
      )}
    </>
  );
}
