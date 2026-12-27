"use client";

import { isOverdue } from "@/lib/actions";
import { formatDue } from "@/lib/dates";
import { formatMinutes, minutesOf } from "@/lib/plan";
import { deleteAction, updateAction } from "@/lib/store";
import { ME, type Action } from "@/lib/types";

export function ActionRow({ action, today }: { action: Action; today: string }) {
  const overdue = isOverdue(action, today);

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <input type="checkbox" className="mt-1 size-4 accent-(--accent)" checked={action.done}
        aria-label={`Done: ${action.title}`}
        onChange={() => updateAction(action.id, { done: !action.done })} />

      <div className="min-w-0 flex-1">
        <p className={action.done ? "line-through opacity-50" : ""}>{action.title}</p>
        <p className="mt-0.5 text-sm text-(--muted)">
          {action.project}
          {` · ${formatMinutes(minutesOf(action))}`}
          {action.owner && action.owner !== ME && ` · ${action.owner}`}
          {action.due && (
            <span className={overdue ? "font-semibold text-(--danger)" : ""}>
              {` · ${overdue ? "Overdue, " : ""}${formatDue(action.due)}`}
            </span>
          )}
        </p>
        {action.source && (
          <p className="mt-0.5 text-sm text-(--muted) italic">&ldquo;{action.source}&rdquo;</p>
        )}
        {action.owner === null && !action.done && (
          <button className="link mt-1 text-sm" onClick={() => updateAction(action.id, { owner: ME })}>
            That&apos;s mine
          </button>
        )}
      </div>

      {action.owner === ME && !action.done && (
        <button className={`text-sm ${action.pinned ? "font-semibold text-(--accent)" : "text-(--muted)"}`}
          aria-pressed={action.pinned ?? false} title="A pinned task goes first"
          aria-label={`${action.pinned ? "Unpin" : "Pin first"}: ${action.title}`}
          onClick={() => updateAction(action.id, { pinned: !action.pinned })}>
          {action.pinned ? "Pinned" : "Pin"}
        </button>
      )}
      <button className="text-lg leading-none" aria-pressed={action.important}
        aria-label={action.important ? "Unmark important" : "Mark important"}
        onClick={() => updateAction(action.id, { important: !action.important })}>
        <span className={action.important ? "text-(--accent)" : "text-(--muted)"}>
          {action.important ? "★" : "☆"}
        </span>
      </button>
      <button className="text-(--muted)" aria-label={`Delete: ${action.title}`}
        onClick={() => deleteAction(action.id)}>
        ✕
      </button>
    </li>
  );
}
