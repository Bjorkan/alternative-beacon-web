import type { ReactNode } from "react";
import { VARIANT_CLASSES, type BadgeVariant } from "./badge-utils";

export function Badge({ variant, children, normalCase = false }: { variant: BadgeVariant; children: ReactNode; normalCase?: boolean }) {
  return (
    <span
      className={`inline-flex items-center text-xs font-medium ${normalCase ? "" : "uppercase "}${VARIANT_CLASSES[variant]}`}
    >
      {children}
    </span>
  );
}
