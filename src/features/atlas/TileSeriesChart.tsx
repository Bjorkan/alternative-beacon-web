import { useMemo, useState, useEffect, useRef } from "react";
import { defineChart, lineY, dot } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { zoomX, type ZoomXWindow, type ZoomXChange } from "@tanstack/charts/interaction/zoom";
import { controlledSignal } from "@tanstack/charts/interaction/signal";
import { tooltip } from "@tanstack/charts/tooltip";
import { Chart } from "@tanstack/charts/react";
import { useTranslation } from "react-i18next";
import { useChartColors } from "../stats/chartTheme";
import { gapBridges, type GraphPoint, type TileMetric } from "./tile-graph";

type Window = ZoomXWindow<number>;

export function TileSeriesChart({ points, metric, color, spec, missing }: { points: GraphPoint[]; metric: string; color: string; spec: TileMetric; missing: string }) {
  const { t, i18n } = useTranslation();
  const colors = useChartColors();
  const [selection, setSelection] = useState<Window | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(280);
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
    const utc = new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });
    const times = points.map(([time]) => time);
    const start = Math.min(...times), end = Math.max(...times);
    const extent: Window = start === end ? { start: start - 1800000, end: end + 1800000 } : { start, end };
    const span = Math.min(extent.end - extent.start, Math.max((extent.end - extent.start) / 32, selection ? selection.end - selection.start : Infinity));
    const left = Math.max(extent.start, Math.min(selection?.start ?? extent.start, extent.end - span));
    const window = { start: left, end: left + span };
    const rows = points.map(([time, value], i) => ({ time, value, id: "reading:" + i }));
    const bridges = gapBridges(points).map(([time, value], i) => ({ time, value, id: "gap:" + i }));
    const known = rows.filter((row) => row.value !== null);
    const min = Math.min(...known.map((row) => row.value!)), max = Math.max(...known.map((row) => row.value!));
    const padding = (max - min || Math.max(1, Math.abs(max) * 0.1)) * 0.06;
    return defineChart({
      marks: [
        lineY(bridges, { id: "gaps", x: "time", y: "value", key: "id", stroke: color, strokeWidth: 1, strokeDasharray: "3 3", strokeOpacity: 0.6 }),
        lineY(rows, { id: "readings", x: "time", y: "value", key: "id", stroke: color, strokeWidth: 1.8 }),
        dot(known, { id: "samples", x: "time", y: "value", key: "id", fill: color, r: 2 }),
      ],
      scales: {
        x: { scale: scaleLinear().domain([extent.start, extent.end]), viewport: { domain: [window.start, window.end] }, axis: { ticks: { count: 6, format: (value) => utc.format(value) } } },
        y: { scale: scaleLinear().domain([spec.zero ? Math.min(0, min) : min - padding, Math.max(spec.zero ? 0 : min, max + padding)]), grid: true, axis: { label: spec.unit, ticks: { format: (value) => spec.axis?.(value) ?? String(Number(value.toPrecision(4))) } } },
      },
      theme: { foreground: colors.textNormal, muted: colors.textMuted, grid: colors.borderSubtle, background: "transparent" },
      controls: [zoomX({
        window: controlledSignal<Window, ZoomXChange<number>>(window, setSelection),
        extent: [extent.start, extent.end], scaleExtent: [1, 32], ariaLabel: metric, format: (value) => utc.format(value),
      })],
      tooltip: { use: tooltip, format: (point) => utc.format(point.datum.time) + " · " + (point.datum.value === null ? missing : spec.format(point.datum.value)) },
    });
  }, [points, metric, color, spec, selection, missing, colors, i18n.resolvedLanguage]);
  return <div className="flex h-full flex-col gap-1">
    <div ref={host} className="min-h-0 flex-1"><Chart definition={definition} height={height} ariaLabel={metric} /></div>
    <button type="button" className="self-end text-xs text-primary hover:underline" onClick={() => setSelection(null)} disabled={!selection}>{t("atlas.graph.resetZoom")}</button>
  </div>;
}
