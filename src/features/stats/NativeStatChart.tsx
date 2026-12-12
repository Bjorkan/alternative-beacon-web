import { useEffect, useMemo, useRef, useState } from "react";
import { defineChart, lineY, areaY, barX, barY, colorLegend, group, stack } from "@tanstack/charts";
import { pie, polar, radialArc } from "@tanstack/charts/polar";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { Chart } from "@tanstack/charts/react";
import type { EChartsOption } from "./echarts-setup";
import { useChartColors } from "./chartTheme";

import { optionsOf, seriesOf, number, item, type Axis, type Datum, type Series } from "./native-chart-options";

interface Props { option: EChartsOption; className?: string; style?: React.CSSProperties; onClick?: (params: unknown) => void }

export function NativeStatChart({ option, className, style, onClick }: Props) {
  const colors = useChartColors();
  const host = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(200);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const resize = () => { if (node.clientHeight > 0) setHeight(node.clientHeight); };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const definition = useMemo(() => {
    const o = optionsOf(option), series = seriesOf(o), xAxis = o.xAxis as Axis | undefined, yAxis = o.yAxis as Axis | undefined;
    const theme = { foreground: colors.textNormal, muted: colors.textMuted, grid: colors.borderSubtle, background: "transparent", palette: colors.series };
    const label = (s: Series, i: number) => s.name || String(i + 1);
    const color = (s: Series, i: number) => s.lineStyle?.color || s.itemStyle?.color || colors.series[i % colors.series.length] || colors.primary;
    const selectColor = (d: Datum) => d.color;
    const categories = (xAxis?.type === "category" ? xAxis.data : yAxis?.data) ?? [];
    const rows = series.flatMap((s, i): Datum[] => (s.data ?? []).map((raw, index) => {
      const entry = item(raw);
      const tuple = Array.isArray(entry.value) ? entry.value : null;
      return { id: i + ":" + index, dataIndex: index, raw, category: String(categories[index] ?? entry.name ?? index), x: number(tuple?.[0]) ?? index, value: number(tuple ? tuple[1] : entry.value), name: label(s, i), color: entry.itemStyle?.color || color(s, i) };
    }).filter((d) => !s.connectNulls || d.value !== null));
    const palette = { domain: series.map(label), range: series.map(color), ...(o.legend ? { legend: colorLegend() } : {}) };
    if (series[0]?.type === "pie") {
      const data = rows.filter((d) => d.value !== null && d.value >= 0);
      return { kind: "pie" as const, chart: defineChart({
        marks: [polar({ radiusRatio: 0.86, marks: [radialArc(pie(data, { value: (d) => d.value ?? 0 }), { innerRadius: ({ radius }) => radius * (Array.isArray(series[0]?.radius) ? 0.58 : 0), color: "category", key: "id" })], scales: { angle: null, radius: null } })],
        scales: { x: null, y: null }, color: { domain: data.map((d) => d.category), range: data.map(selectColor), ...(o.legend ? { legend: colorLegend() } : {}) }, theme, tooltip,
      }) };
    }
    if (series[0]?.type === "bar") {
      const horizontal = yAxis?.type === "category";
      const names = categories.map(String);
      const bands = () => scaleBand<string>().domain(horizontal && yAxis?.inverse ? [...names].reverse() : names).padding(0.25);
      const layout = series.some((s) => s.stack) ? stack() : group();
      return horizontal ? { kind: "horizontal" as const, chart: defineChart({
        marks: [barX(rows, { x: "value", y: "category", z: "name", color: "name", fill: selectColor, key: "id", layout, maxThickness: 26 })],
        scales: { x: { scale: scaleLinear, nice: true, axis: xAxis?.axisLabel?.show === false ? false : {} }, y: { scale: bands } }, color: palette, theme, tooltip,
      }) } : { kind: "vertical" as const, chart: defineChart({
        marks: [barY(rows, { x: "category", y: "value", z: "name", color: "name", fill: selectColor, key: "id", layout, maxThickness: 28 })],
        scales: { x: { scale: bands }, y: { scale: scaleLinear, grid: true, nice: true } }, color: palette, theme, tooltip,
      }) };
    }
    const marks = series[0]?.stack ? [areaY(rows, { x: "x", y: "value", color: "name", z: "name", key: "id", layout: stack({ order: series.map(label) }), fillOpacity: 0.45 })] :
      series.flatMap((s, i) => {
        const data = rows.filter((d) => d.name === label(s, i));
        const paint = color(s, i);
        const line = lineY(data, { x: "x", y: "value", color: "name", key: "id", stroke: paint, strokeWidth: s.lineStyle?.width ?? 1.8, strokeDasharray: s.lineStyle?.type === "dashed" ? "5 3" : undefined, points: s.showSymbol === true || data.filter((d) => d.value !== null).length <= 2 });
        return s.areaStyle ? [areaY(data, { x: "x", y1: 0, y2: "value", color: "name", key: "id", fill: typeof s.areaStyle.color === "string" ? s.areaStyle.color : paint, fillOpacity: s.areaStyle.opacity ?? 0.22 }), line] : [line];
      });
    const time = xAxis?.type === "time";
    return { kind: "line" as const, chart: defineChart({
      marks,
      scales: {
        x: { scale: typeof xAxis?.min === "number" && typeof xAxis.max === "number" ? scaleLinear().domain([xAxis.min, xAxis.max]) : scaleLinear, axis: { ticks: { count: 6, format: (v) => time ? new Date(v).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", timeZone: "UTC" }) : String(v) } } },
        y: { scale: scaleLinear, nice: true, grid: true, axis: { ticks: { format: (v) => { const formatter = yAxis?.axisLabel?.formatter; return typeof formatter === "function" ? formatter(v) : formatter?.replace("{value}", String(v)) ?? String(v); } } } },
      },
      color: palette, theme, tooltip,
    }) };
  }, [option, colors]);
  const ariaLabel = optionsOf(option).aria?.label?.description ?? seriesOf(optionsOf(option)).map((s) => s.name).filter(Boolean).join(", ");
  const select = (point: { datum: { dataIndex: number; raw: unknown } } | null) => {
    if (point) onClick?.({ dataIndex: point.datum.dataIndex, data: point.datum.raw });
  };
  return <div ref={host} className={className} style={{ width: "100%", height: "100%", ...style }}>
    {definition.kind === "pie" && <Chart definition={definition.chart} height={height} ariaLabel={ariaLabel} onSelect={select} />}
    {definition.kind === "horizontal" && <Chart definition={definition.chart} height={height} ariaLabel={ariaLabel} onSelect={select} />}
    {definition.kind === "vertical" && <Chart definition={definition.chart} height={height} ariaLabel={ariaLabel} onSelect={select} />}
    {definition.kind === "line" && <Chart definition={definition.chart} height={height} ariaLabel={ariaLabel} onSelect={select} />}
  </div>;
}
