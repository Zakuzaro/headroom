// Spots a new task that looks like one you already have. It only warns.

import type { Action } from "./types";

const FILLER = new Set(["the", "an", "to", "of", "on", "for", "in", "my", "new", "and"]);

function words(title: string): Set<string> {
  const parts = title.toLowerCase().replace(/['’]s\b/g, "").split(/[^\p{L}\p{N}]+/u);
  return new Set(parts.filter((w) => w.length > 1 && !FILLER.has(w)));
}

/** The first open task sharing most of its words with this title, if any. */
export function findSimilar(title: string, actions: Action[]): Action | undefined {
  const wanted = words(title);
  return actions.find((action) => {
    if (action.done) return false;
    const other = words(action.title);
    const shared = [...wanted].filter((w) => other.has(w)).length;
    const smaller = Math.min(wanted.size, other.size);
    if (shared === 0) return false;
    const identical = shared === wanted.size && shared === other.size;
    return identical || (shared >= 2 && shared / smaller >= 0.6);
  });
}
