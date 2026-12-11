import type { ReactNode } from "react";

// A compact region identifier, presented as data rather than a clickable-looking badge.
export function IataChip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={`font-mono text-text-normal font-medium text-[11px]${className ? ` ${className}` : ""}`}>
      {children}
    </span>
  );
}
