import type { EChartsOption } from "./echarts-setup";

// Read the existing statistics builders as data only. No ECharts instance is created here.
export type Axis = { type?: string; data?: (string | number)[]; inverse?: boolean; min?: number; max?: number; scale?: boolean; axisLabel?: { show?: boolean; formatter?: string | ((value: number) => string) } };
export type Series = { type?: string; name?: string; data?: unknown[]; stack?: string; connectNulls?: boolean; symbol?: string; showSymbol?: boolean; areaStyle?: { color?: unknown; opacity?: number }; lineStyle?: { color?: string; width?: number; type?: string }; itemStyle?: { color?: string }; radius?: string | number | (string | number)[]; label?: { show?: boolean }; markLine?: unknown; markArea?: unknown; yAxisIndex?: number; xAxisIndex?: number };
type Options = { xAxis?: Axis | Axis[]; yAxis?: Axis | Axis[]; series?: Series | Series[]; legend?: unknown; dataZoom?: unknown; visualMap?: unknown; aria?: { label?: { description?: string } } };
export type Datum = { id: string; category: string; x: number; value: number | null; name: string; color: string; dataIndex: number; raw: unknown };
export const optionsOf = (option: EChartsOption) => option as unknown as Options;
export const seriesOf = (o: Options) => Array.isArray(o.series) ? o.series : o.series ? [o.series] : [];
export const number = (v: unknown): number | null => typeof v === "number" && Number.isFinite(v) ? v : null;
export const item = (v: unknown) => v !== null && typeof v === "object" && !Array.isArray(v) ? v as { value?: unknown; name?: string; itemStyle?: { color?: string } } : { value: v };

export function canRenderNative(option: EChartsOption): boolean {
  const o = optionsOf(option), s = seriesOf(o);
  if (!s.length || o.dataZoom || o.visualMap || Array.isArray(o.xAxis) || Array.isArray(o.yAxis) || s.some((series) => series.markLine || series.markArea || series.yAxisIndex || series.xAxisIndex)) return false;
  if (s.length === 1 && s[0]?.type === "pie") return true;
  if (s.every((series) => series.type === "bar")) return !!(o.xAxis?.type === "category" || o.yAxis?.type === "category");
  if (s.every((series) => series.type === "line")) {
    if (!["time", "value"].includes(o.xAxis?.type ?? "")) return false;
    return !s.some((series) => series.stack) || (s.every((series) => series.stack === s[0]?.stack && series.areaStyle) && !!s[0]?.stack);
  }
  return false;
}

