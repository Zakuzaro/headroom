"use client";

// Saving. Actions live in your browser's localStorage, so there is no database.

import { useSyncExternalStore } from "react";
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

function write(next: Action[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: the list still works until the page is closed.
  }
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep two open tabs in step with each other.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) {
      cache = null;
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

export function addActions(items: NewAction[]) {
  const created = items.map((item) => ({ ...item, id: crypto.randomUUID(), done: false }));
  write([...read(), ...created]);
}

export function updateAction(id: string, changes: Partial<Action>) {
  write(read().map((a) => (a.id === id ? { ...a, ...changes } : a)));
}

export function deleteAction(id: string) {
  write(read().filter((a) => a.id !== id));
}
