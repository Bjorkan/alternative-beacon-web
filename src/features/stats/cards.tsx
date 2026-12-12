import type { ReactNode } from "react";
import { Sparkline, PresenceStrip } from "./MiniCharts";
import { useTranslation } from "react-i18next";
import { EChart } from "./EChart";
import type { EChartsOption } from "./echarts-setup";

// Analytics sections share the page surface. Independent movable Atlas modules opt into a box.
export function Card({
  title,
  right,
  children,
  className,
  wrap,
  below,
  boxed = false,
}: {
  title: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  wrap?: boolean; // let `right` drop under the title when the card is too narrow for both
  below?: ReactNode; // a full-width row under the title and `right`
  boxed?: boolean;
}) {
  return (
    <div className={`min-w-0 ${boxed ? "rounded-lg border border-border bg-bg-surface p-3.5" : "border-t border-border pt-3 pb-2"} ${className ?? ""}`}>
      <div className={`${below ? "mb-1.5" : "mb-2.5"} flex items-center justify-between gap-2 ${wrap ? "flex-wrap" : ""}`}>
        <div className="min-w-0 break-words text-sm font-semibold text-text-bright">{title}</div>
        {right}
      </div>
      {below && <div className="mb-2.5">{below}</div>}
      {children}
    </div>
  );
}

// KPI tile: label, big mono value, optional sparkline (or hourly presence strip) + sub-label.
export function StatCard({
  label,
  value,
  accent,
  spark,
  markPeak,
  presence,
  sublabel,
  compact,
  interpolateGaps,
  wrapSublabel,
  visual,
  onSparkClick,
  sparkLabel,
}: {
  label: ReactNode;
  value: ReactNode;
  accent: string; // CSS color for the sparkline, e.g. "var(--color-primary)"
  spark?: (number | null)[];
  markPeak?: boolean;
  presence?: boolean[];
  sublabel?: ReactNode;
  interpolateGaps?: boolean;
  wrapSublabel?: boolean; // let a long sub-label run to a second line instead of cutting it
  compact?: boolean; // narrow tiles: value stays text-xl so "-77.2 dBm" never wraps
  visual?: ReactNode; // replaces the sparkline; keep it near the sparkline's height
  onSparkClick?: () => void; // makes a sparkline that has data a button
  sparkLabel?: string; // that button's accessible name
}) {
  const sparkline = spark?.some((v) => v !== null) ? <Sparkline values={spark} color={accent} markPeak={markPeak} interpolateGaps={interpolateGaps} /> : null;
  const clickable = !!onSparkClick && !visual && !presence && !!spark?.some((v) => v !== null);
  return (
    <div className="flex min-w-0 flex-col border-t border-border px-1.5 py-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <span className="min-w-0 break-words text-xs font-medium text-text-normal">{label}</span>
        {sublabel && <span className={`min-w-0 max-w-full text-[11px] text-text-muted ${wrapSublabel ? "break-words" : "truncate"}`}>{sublabel}</span>}
      </div>
      <div className={`mt-0.5 break-words font-mono text-xl font-semibold tabular-nums text-text-bright ${compact ? "" : "sm:text-2xl"}`}>{value}</div>
      <div className="mt-auto">
        {visual ?? (presence ? <PresenceStrip hours={presence} color={accent} /> : clickable ? (
          <button type="button" aria-label={sparkLabel} onClick={onSparkClick} className="group -mt-1.5 flex w-full cursor-pointer items-end gap-1.5 min-h-8 rounded-sm pt-1.5 hover:bg-text-normal/5">
            <span className="min-w-0 flex-1">{sparkline}</span>
            {/* says the sparkline opens larger */}
            <svg data-expand width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-text-muted group-hover:text-text-bright" aria-hidden>
              <path d="M5.4 0H9v3.6M9 0 5.2 3.8M3.6 9H0V5.4M0 9l3.8-3.8" />
            </svg>
          </button>
        ) : sparkline)}
      </div>
    </div>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full items-center justify-center text-xs text-text-muted">{children}</div>
  );
}

// Shared loading/empty/error shell. Native TanStack charts own rendering and interactions.
export function ChartCard({
  title,
  right,
  height = 200,
  option,
  chart,
  isLoading,
  isEmpty,
  isError,
  onEvents,
  className,
}: {
  title: ReactNode;
  right?: ReactNode;
  height?: number;
  option?: EChartsOption;
  chart?: ReactNode;
  isLoading?: boolean;
  isEmpty?: boolean;
  isError?: boolean;
  onEvents?: Record<string, (params: unknown) => void>;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <Card title={title} right={right} className={className}>
      <div style={{ height }}>
        {isError ? (
          <Centered>{t("common.loadFailed")}</Centered>
        ) : isLoading ? (
          <Centered>{t("common.loading")}</Centered>
        ) : isEmpty ? (
          <Centered>{t("common.noData")}</Centered>
        ) : (
          chart ?? (option ? <EChart option={option} onEvents={onEvents} /> : null)
        )}
      </div>
    </Card>
  );
}
