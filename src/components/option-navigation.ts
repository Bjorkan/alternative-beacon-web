import type { KeyboardEvent } from "react";

// Move focus among the visible options without changing the user's selection.
// Enter and Space retain native button activation; Tab still leaves the list.
export function navigateOptions(event: KeyboardEvent<HTMLElement>) {
  const { key, currentTarget, target } = event;
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) return;
  const options = Array.from(currentTarget.querySelectorAll<HTMLElement>('[role="option"]:not([disabled])'));
  if (!options.length || !(target instanceof HTMLElement)) return;
  const index = options.findIndex(option => option === target || option.contains(target));
  if (index < 0 && target !== currentTarget) return;
  const next = key === "Home" ? 0 : key === "End" ? options.length - 1
    : key === "ArrowDown" ? Math.min(options.length - 1, index + 1)
    : Math.max(0, index < 0 ? options.length - 1 : index - 1);
  event.preventDefault();
  options[next]?.focus();
}
