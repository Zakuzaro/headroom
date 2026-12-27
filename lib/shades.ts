// One colour per project, the same on every screen.

import type { Action } from "./types";

const SHADES = ["layer-a", "layer-b", "layer-c", "layer-d", "layer-e"];

export function projectShades(actions: Action[]): Map<string, string> {
  const projects = [...new Set(actions.map((a) => a.project))].sort();
  return new Map(projects.map((name, i) => [name, SHADES[i % SHADES.length]]));
}
