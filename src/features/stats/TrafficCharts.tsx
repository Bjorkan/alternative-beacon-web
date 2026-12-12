import { useMemo } from "react";
import { defineChart, areaY, cell, colorLegend, stack } from "@tanstack/charts";
import { pie, polar, radialArc } from "@tanstack/charts/polar";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { Chart } from "@tanstack/charts/react";
import { useTranslation } from "react-i18next";
import { trafficAreaLabel, type TrafficModel } from "./traffic";
import type { ChartColors } from "./chartTheme";

interface Props { model: TrafficModel; colors: ChartColors; height: number }

export function TrafficTrendChart({ model, colors, height }: Props) {
  const { t } = useTranslation();
  const definition = useMemo(() => {
    const labels = model.series.map((s) => trafficAreaLabel(s.name, t));
    const data = model.hours.flatMap((hour, i) => model.series.map((s, j) => ({
      hour: hour.hour, area: labels[j]!, value: s.values[i] ?? null,
    })));
    return defineChart({
      marks: [areaY(data, { x: "hour", y: "value", color: "area", z: "area", layout: stack({ order: labels }) })],
      scales: {
        x: { scale: scaleLinear, axis: { ticks: { count: 6, format: (value) => new Date(value).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", timeZone: "UTC" }) } } },
        y: { scale: scaleLinear, nice: true, grid: true },
      },
      color: { domain: labels, range: colors.series, legend: colorLegend() },
      tooltip,
    });
  }, [model, colors, t]);
  return <Chart definition={definition} height={height} ariaLabel={t("traffic.trendDescription")} />;
}

export function TrafficHeatmapChart({ model, colors, height }: Props) {
  const { t } = useTranslation();
  const definition = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
    const max = Math.max(1, model.peak?.total ?? 0);
    const data = model.heatmap.map(([hour, day, value]) => ({
      hour: hours[hour!]!, day: model.days[day!]!, value: value!, id: `${day}:${hour}`, intensity: String(Math.round(10 * value! / max)),
    }));
    const levels = Array.from({ length: 11 }, (_, i) => String(i));
    // Keep an explicit intensity channel and stable cell keys. A missing hour has no cell.
    return defineChart({
      marks: [cell(data, {
        x: "hour", y: "day", key: "id",
        color: "intensity",
        inset: 1,
      })],
      scales: {
        x: { scale: () => scaleBand<string>().domain(hours), axis: { label: "UTC" } },
        y: { scale: () => scaleBand<string>().domain(model.days), axis: { ticks: { format: (value) => value.slice(5) } } },
      },
      color: { domain: levels, range: levels.map((level) => `color-mix(in srgb, ${colors.series[0]} ${15 + 8.5 * Number(level)}%, ${colors.bgSurface})`) },
      tooltip,
    });
  }, [model, colors]);
  return <Chart definition={definition} height={height} ariaLabel={t("traffic.heatmapDescription")} />;
}

export function TrafficShareChart({ model, colors, height }: Props) {
  const { t } = useTranslation();
  const definition = useMemo(() => {
    const rows = model.series.map((s) => ({ name: trafficAreaLabel(s.name, t), value: s.total }));
    return defineChart({
      marks: [polar({
        radiusRatio: 0.86,
        marks: [radialArc(pie(rows, { value: "value" }), { innerRadius: ({ radius }) => radius * 0.58, color: "name", key: "name" })],
        scales: { angle: null, radius: null },
      })],
      scales: { x: null, y: null },
      color: { domain: rows.map((r) => r.name), range: colors.series, legend: colorLegend() },
      tooltip,
    });
  }, [model, colors, t]);
  return <Chart definition={definition} height={height} ariaLabel={t("traffic.shareDescription")} />;
}
