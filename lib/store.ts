"use client";

// Saving. Actions live in your browser's localStorage, so there is no database.

import { useSyncExternalStore } from "react";
import { toISODate } from "./dates";
import { DEFAULT_SETTINGS, RULES, type Settings } from "./schedule";
import type { Action, NewAction } from "./types";

const KEY = "headroom.actions.v1";
const EMPTY: Action[] = [];

let cache: Action[] | null = null;
const listeners = new Set<() => void>();

function read(): Action[] {
  if (cache) return cache;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(saved) ? (saved as Action[]) : EMPTY;
  } catch {
    cache = EMPTY; // unreadable or blocked storage: start empty, don't crash
  }
  return cache;
}

// Enough to take back your last few changes. Forgotten when the page closes.
type Snapshot = { actions: Action[]; settings: Settings };
let history: Snapshot[] = [];

function remember() {
  history = [...history.slice(-19), { actions: read(), settings: readSettings() }];
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: it still works until the page is closed.
  }
}

const notifyAll = () => listeners.forEach((notify) => notify());

function write(next: Action[]) {
  remember();
  cache = next;
  save(KEY, next);
  notifyAll();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep two open tabs in step with each other.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === SETTINGS_KEY) {
      cache = null;
      settingsCache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The saved actions, or null while the page is still loading. */
export function useActions(): Action[] | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

const HOURS_KEY = "headroom.hours.v1";
const DEFAULT_HOURS = 6;
let hoursCache: number | null = null;

function readHours(): number {
  if (hoursCache !== null) return hoursCache;
  let saved = DEFAULT_HOURS;
  try {
    saved = Number(localStorage.getItem(HOURS_KEY)) || DEFAULT_HOURS;
  } catch {
    // Storage blocked: use the default.
  }
  return (hoursCache = saved);
}

/** How many hours you have today. */
export function useHours(): number {
  return useSyncExternalStore(subscribe, readHours, () => DEFAULT_HOURS);
}

export function setHours(hours: number) {
  hoursCache = Math.min(12, Math.max(1, hours));
  try {
    localStorage.setItem(HOURS_KEY, String(hoursCache));
  } catch {
    // Not saved, but still used until the page is closed.
  }
  listeners.forEach((notify) => notify());
}

export function addActions(items: NewAction[]) {
  const created = items.map((item) => ({ done: false, ...item, id: crypto.randomUUID() }));
  write([...read(), ...created]);
  return created;
}

export function updateAction(id: string, changes: Partial<Action>) {
  const stamp = changes.done === undefined ? {} : { doneAt: changes.done ? toISODate(new Date()) : undefined };
  write(read().map((a) => (a.id === id ? { ...a, ...changes, ...stamp } : a)));
}

export function deleteAction(id: string) {
  write(read().filter((a) => a.id !== id));
}

export function removeWhere(test: (action: Action) => boolean) {
  write(read().filter((a) => !test(a)));
}

const SETTINGS_KEY = "headroom.settings.v1";
let settingsCache: Settings | null = null;

function readSettings(): Settings {
  if (settingsCache) return settingsCache;
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") as Partial<Settings>;
    const kept = (saved.order ?? []).filter((rule) => rule in RULES);
    const missing = DEFAULT_SETTINGS.order.filter((rule) => !kept.includes(rule));
    settingsCache = { order: [...kept, ...missing], projects: saved.projects ?? {}, days: saved.days ?? {} };
  } catch {
    settingsCache = DEFAULT_SETTINGS;
  }
  return settingsCache;
}

/** Your priority order, project settings and hours for particular days. */
export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, readSettings, () => DEFAULT_SETTINGS);
}

export function setSettings(next: Settings) {
  remember();
  settingsCache = next;
  save(SETTINGS_KEY, next);
  notifyAll();
}

export function setDayHours(date: string, hours: number) {
  const settings = readSettings();
  setSettings({ ...settings, days: { ...settings.days, [date]: Math.min(12, Math.max(0, hours)) } });
}

export function useCanUndo(): boolean {
  return useSyncExternalStore(subscribe, () => history.length > 0, () => false);
}

export function undo() {
  const last = history.at(-1);
  if (!last) return;
  history = history.slice(0, -1);
  cache = last.actions;
  settingsCache = last.settings;
  save(KEY, last.actions);
  save(SETTINGS_KEY, last.settings);
  notifyAll();
}
