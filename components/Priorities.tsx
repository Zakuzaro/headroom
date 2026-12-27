"use client";

import { RULES, type ProjectSettings, type Settings } from "@/lib/schedule";
import { setSettings } from "@/lib/store";

export function Priorities({ settings, projects }: { settings: Settings; projects: string[] }) {
  function move(index: number, by: -1 | 1) {
    const order = [...settings.order];
    [order[index], order[index + by]] = [order[index + by], order[index]];
    setSettings({ ...settings, order });
  }

  function change(name: string, changes: ProjectSettings) {
    setSettings({
      ...settings,
      projects: { ...settings.projects, [name]: { ...settings.projects[name], ...changes } },
    });
  }

  return (
    <details className="card p-4">
      <summary className="cursor-pointer text-lg font-semibold">What comes first</summary>
      <p className="mt-1 text-sm text-(--muted)">
        The top rule wins. The next one only decides when the ones above it tie. A pinned task beats them all.
      </p>
      <ol className="mt-3 space-y-2">
        {settings.order.map((rule, i) => (
          <li key={rule} className="flex items-center justify-between gap-3">
            <span>{i + 1}. {RULES[rule]}</span>
            <span className="flex gap-1">
              <button className="size-9 rounded-full border border-(--line) disabled:opacity-30"
                aria-label={`Move ${RULES[rule]} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button className="size-9 rounded-full border border-(--line) disabled:opacity-30"
                aria-label={`Move ${RULES[rule]} down`} disabled={i === settings.order.length - 1}
                onClick={() => move(i, 1)}>↓</button>
            </span>
          </li>
        ))}
      </ol>

      <h3 className="mt-5 font-semibold">Projects</h3>
      <ul className="mt-2 space-y-3">
        {projects.map((name) => (
          <li key={name} className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-base">{name}</span>
            <span className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={settings.projects[name]?.money ?? false}
                  onChange={(e) => change(name, { money: e.target.checked })} />
                Makes money
              </label>
              <label className="flex items-center gap-2">
                At least
                <input className="field w-16" type="number" min={0} max={60}
                  aria-label={`Minimum hours for ${name}`}
                  value={settings.projects[name]?.minimum ?? ""}
                  onChange={(e) => change(name, { minimum: Math.max(0, Number(e.target.value)) || undefined })} />
                h
              </label>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
