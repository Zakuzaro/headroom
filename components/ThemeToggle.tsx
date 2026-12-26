"use client";

export const THEME_KEY = "headroom.theme";

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const current = root.dataset.theme
      ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Not remembered, but still applied.
    }
  }

  return <button className="link text-sm whitespace-nowrap" onClick={toggle}>Light / dark</button>;
}
