import type { ReactNode } from "react";
import { VARIANT_CLASSES } from "./badge-utils";

// Small secondary chip marking a transport scope, shared across packet rows, the analyzer, and the
// trace/observer panels so scope labels read identically everywhere.
// The explicit boxed variant retains a boundary where adjacent identifiers need separation.
export function ScopeTag({ children, className, boxed }: { children: ReactNode; className?: string; boxed?: boolean }) {
  const base = boxed
    ? `inline-flex items-center font-mono text-[11px] font-medium px-1.5 py-px rounded-sm border border-border ${VARIANT_CLASSES.group}`
    : "font-mono text-[11px] text-secondary";
  return (
    <span className={`${base}${className ? ` ${className}` : ""}`}>
      {children}
    </span>
  );
}
