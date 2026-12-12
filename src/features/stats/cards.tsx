import type { ReactNode } from "react";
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

const SPARK_W = 120;
const SPARK_H = 20;
const sparkSpacer = <div className="mt-1.5 h-[20px]" />;

function Sparkline({ values, color, markPeak, interpolateGaps }: { values: (number | null)[]; color: string; markPeak?: boolean; interpolateGaps?: boolean }) {
  const known = values.filter((v): v is number => v !== null);
  if (!known.length) return sparkSpacer;
  const max = Math.max(...known);
  const min = Math.min(...known);
  const range = max - min || 1;
  const x = (i: number) => values.length === 1 ? SPARK_W / 2 : (i / (values.length - 1)) * SPARK_W;
  // a lone reading sits mid-height, not on the floor
  const y = (v: number) => (known.length === 1 ? SPARK_H / 2 : SPARK_H - 1 - ((v - min) / range) * (SPARK_H - 2));
  // A null hour breaks the line, so an outage shows as a gap rather than a straight join.
  const runs: string[][] = [[]];
  values.forEach((v, i) => {
    if (v === null) runs.push([]);
    else runs[runs.length - 1]!.push(`${x(i)},${y(v)}`);
  });
  const samples = values.flatMap((v, i) => v == null ? [] : [{ v, i }]);
  const peak = values.indexOf(max);
  return (
    <svg width="100%" height={SPARK_H} viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} preserveAspectRatio="none" className="mt-1.5 overflow-visible" aria-hidden>
      {runs.filter((run) => run.length > 1).map((run) => (
        <polyline key={run[0]} fill="none" stroke={color} strokeWidth="1.5" points={run.join(" ")} />
      ))}
      {runs.filter(run => run.length === 1).map(run => { const [px, py] = run[0]!.split(","); return <line data-sample key={run[0]} x1={px} x2={px} y1={py} y2={py} stroke={color} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />; })}
      {interpolateGaps && samples.slice(1).map((point, i) => point.i > samples[i]!.i + 1 ? <line data-gap key={point.i} x1={x(samples[i]!.i)} y1={y(samples[i]!.v)} x2={x(point.i)} y2={y(point.v)} stroke={color} strokeWidth="1" strokeDasharray="3 3" opacity="0.45" /> : null)}
      {markPeak && (
        // zero-length round-capped stroke: stays a circle under preserveAspectRatio="none"
        <line data-peak x1={x(peak)} x2={x(peak)} y1={y(max)} y2={y(max)} stroke={color} strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}

// One bar per run of hours that reported, so gaps read at a glance.
function PresenceStrip({ hours, color }: { hours: boolean[]; color: string }) {
  if (hours.length === 0) return sparkSpacer;
  const slot = SPARK_W / hours.length;
  const bars: { start: number; length: number }[] = [];
  hours.forEach((on, i) => {
    const last = bars.at(-1);
    if (!on) return;
    if (last && last.start + last.length === i) last.length++;
    else bars.push({ start: i, length: 1 });
  });
  return (
    <svg width="100%" height={SPARK_H} viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} preserveAspectRatio="none" className="mt-1.5" aria-hidden>
      <line x1="0" x2={SPARK_W} y1={SPARK_H / 2} y2={SPARK_H / 2} stroke={color} strokeWidth="1" opacity="0.25" />
      {bars.map((bar) => (
        <rect key={bar.start} x={bar.start * slot} y={SPARK_H / 2 - 4} width={bar.length * slot} height="8" fill={color} />
      ))}
    </svg>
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
