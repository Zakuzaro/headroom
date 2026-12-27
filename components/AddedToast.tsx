"use client";

import { useEffect } from "react";
import { toISODate } from "@/lib/dates";
import { schedule } from "@/lib/schedule";
import { useActions, useHours, useSettings } from "@/lib/store";
import { ME } from "@/lib/types";

/** "Task added", with the task dropping into a little glass if it made today's plan. */
export function AddedToast({ id, onDone }: { id: string; onDone: () => void }) {
  const actions = useActions() ?? [];
  const settings = useSettings();
  const hours = useHours();

  useEffect(() => {
    const timer = setTimeout(onDone, 2800);
    return () => clearTimeout(timer);
  }, [onDone]);

  const action = actions.find((a) => a.id === id);
  if (!action) return null; // undone already

  const [today] = schedule(actions, settings, toISODate(new Date()), hours).days;
  const poured = today.blocks.some((b) => b.action.id === id);
  const where = poured ? "Poured into today"
    : action.owner !== ME ? "It's in your list below"
    : "Not in today's glass";

  return (
    <div role="status" className="toast card">
      <span className="toast-glass" aria-hidden>
        {poured && <span className="toast-drop" />}
        {poured && <span className="toast-fill" />}
      </span>
      <span>
        <strong className="block">Task added</strong>
        <span className="text-sm text-(--muted)">{where}</span>
      </span>
    </div>
  );
}
