import type { ReactNode } from "react";

export interface SegmentedOption {
  value: string;
  label: string;
  icon?: ReactNode;
}

interface SegmentedProps {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  size?: "xs" | "sm" | "md";
  stretch?: boolean; // fill the container, every option the same width
  className?: string;
}

// Compact text tabs: a single underline locates the active option without nested pills.
export function Segmented({ options, value, onChange, ariaLabel, size = "sm", stretch = false, className }: SegmentedProps) {
  // xs matches the 28px filter-bar controls it sits beside
  const pad = size === "md" ? "min-h-9 px-3 py-1.5 text-sm" : size === "xs" ? "min-h-8 px-2 py-1 text-xs" : "min-h-9 px-2.5 py-1 text-xs";
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`${stretch ? "flex w-full" : "inline-flex"} items-stretch gap-0 border-b border-border ${className ?? ""}`}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 font-medium transition-colors cursor-pointer ${pad} ${stretch ? "min-w-0 flex-1 justify-center" : ""} ${
              active
                ? "border-primary text-text-bright"
                : "border-transparent text-text-muted hover:text-text-normal hover:bg-bg-raised/50"
            }`}
          >
            {o.icon}
            {stretch ? <span className="min-w-0 truncate">{o.label}</span> : o.label}
          </button>
        );
      })}
    </div>
  );
}
