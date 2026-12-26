import type { Action } from "@/lib/types";
import { ActionRow } from "./ActionRow";

type Props = { title: string; hint: string; actions: Action[]; today: string };

export function ActionList({ title, hint, actions, today }: Props) {
  if (actions.length === 0) return null; // don't show empty sections

  return (
    <section>
      <h2 className="text-lg font-semibold">
        {title} <span className="text-(--muted)">{actions.length}</span>
      </h2>
      <p className="mb-2 text-sm text-(--muted)">{hint}</p>
      <ul className="card divide-y divide-(--line)">
        {actions.map((action) => (
          <ActionRow key={action.id} action={action} today={today} />
        ))}
      </ul>
    </section>
  );
}
