"use client";

import { ActionList } from "@/components/ActionList";
import { AddAction } from "@/components/AddAction";
import { groupActions, isOverdue } from "@/lib/actions";
import { toISODate } from "@/lib/dates";
import { sampleActions } from "@/lib/sample";
import { addActions, useActions } from "@/lib/store";

export default function Home() {
  const actions = useActions();
  const today = toISODate(new Date());

  return (
    <main className="mx-auto w-full max-w-2xl space-y-8 px-4 py-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">
          Head<span className="text-(--accent)">room</span>
        </h1>
        <p className="text-(--muted)">Tell me everything. I&apos;ll tell you what fits.</p>
      </header>

      {actions === null ? (
        <p className="text-(--muted)">Loading…</p>
      ) : (
        <Board actions={actions} today={today} />
      )}
    </main>
  );
}

function Board({ actions, today }: { actions: NonNullable<ReturnType<typeof useActions>>; today: string }) {
  const groups = groupActions(actions);
  const projects = [...new Set(actions.map((a) => a.project))].sort();
  const overdue = actions.filter((a) => isOverdue(a, today)).length;

  return (
    <>
      <AddAction projects={projects} />

      {actions.length === 0 ? (
        <div className="card p-6 text-center">
          <p className="mb-3">Nothing here yet. Add a task, or see how it looks with examples.</p>
          <button className="button" onClick={() => addActions(sampleActions())}>
            Load sample week
          </button>
        </div>
      ) : (
        <>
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
