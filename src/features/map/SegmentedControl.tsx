interface SegmentedOption {
  value: string;
  label: string;
}

interface SegmentedControlProps {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  // Wrap options on narrow panels; otherwise distribute them evenly.
  wrap?: boolean;
  className?: string;
  // locks the control (e.g. a setting another mode overrides); the value still shows
  disabled?: boolean;
  // locks just these options, e.g. one another mode overrides
  disabledValues?: string[];
}

// Single-select segmented control; active state uses aria-pressed, not color alone.

export function SegmentedControl({ options, value, onChange, ariaLabel, wrap = false, className, disabled = false, disabledValues }: SegmentedControlProps) {
  const containerCls = wrap
    ? `flex flex-wrap gap-1 ${className ?? ""}`
    : `flex border-b border-border ${className ?? ""}`;
  const stateCls = disabled ? "opacity-50" : "";

  const buttonCls = (active: boolean) =>
    wrap
      ? `min-h-10 md:min-h-8 px-2 py-1 text-sm border-b-2 transition-colors cursor-pointer ${
          active
            ? "border-primary text-text-bright font-medium"
            : "border-transparent text-text-muted hover:text-text-normal hover:bg-bg-surface"
        }`
      : `flex-1 min-h-10 md:min-h-8 px-2 py-1 text-sm border-b-2 transition-colors cursor-pointer ${
          active ? "border-primary text-text-bright font-medium" : "border-transparent text-text-muted hover:text-text-normal hover:bg-text-normal/3"
        }`;

  return (
    <div role="group" aria-label={ariaLabel} className={`${containerCls} ${stateCls}`}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            disabled={disabled || disabledValues?.includes(o.value)}
            onClick={() => onChange(o.value)}
            className={`${buttonCls(active)} disabled:cursor-not-allowed ${disabledValues?.includes(o.value) ? "opacity-40" : ""}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
