import { useState, useRef, useCallback, useEffect, useLayoutEffect, type ReactNode } from "react";
import { useClickOutside } from "../hooks/useClickOutside";

const ALIGN_CLASS = { left: "left-0", right: "right-0" } as const;

export function Dropdown({ renderTrigger, align = "right", width = "w-48", fullWidth = false, up = false, children }: {
  renderTrigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  align?: "left" | "right";
  width?: string;
  // stretch + render the panel inline (accordion) for the mobile filter sheet
  fullWidth?: boolean;
  // open above the trigger, for one near the bottom of its container
  up?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [state, setState] = useState<"closed" | "open" | "restore-focus">("closed");
  const open = state === "open";
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setState("closed"), []);
  const closeFromInside = useCallback(() => setState("restore-focus"), []);
  const toggle = useCallback(() => setState((v) => v === "open" ? "closed" : "open"), []);

  // Restore focus after the panel closes, without exposing a ref to render props.
  useLayoutEffect(() => {
    if (state === "restore-focus") ref.current?.querySelector<HTMLElement>("button")?.focus();
  }, [state]);
  useClickOutside(ref, open, close);

  // in the sheet, keep the opened field in view as the viewport changes
  useEffect(() => {
    if (open && fullWidth) ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [open, fullWidth]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // innermost layer wins — don't let an enclosing sheet/modal close too
      e.preventDefault();
      closeFromInside();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, closeFromInside]);

  return (
    <div ref={ref} className={`relative ${fullWidth ? "w-full" : ""}`}>
      {renderTrigger({ open, toggle })}
      {open && (
        <div className={
          fullWidth
            ? "w-full"
            : `absolute ${up ? "bottom-full mb-1" : "top-full mt-1"} ${ALIGN_CLASS[align]} ${width} max-w-[calc(100vw-1.5rem)] bg-bg-raised border border-border rounded-sm shadow-md z-50 py-1 max-h-[min(20rem,60dvh)] overflow-y-auto`
        }>
          {children(closeFromInside)}
        </div>
      )}
    </div>
  );
}
