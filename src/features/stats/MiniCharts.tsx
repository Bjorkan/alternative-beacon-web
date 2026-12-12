import { useId, useMemo } from "react";
import { defineChart, lineY, dot, rect } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { createChartScene } from "@tanstack/charts/scene";
import { renderChartSvg } from "@tanstack/charts/svg";

const WIDTH = 120;
const HEIGHT = 20;
const spacer = <div className="mt-1.5 h-[20px]" />;
type Sample = { x: number; y: number; group: number; id: string };

// The library owns projection and SVG output. Application policy only groups contiguous
// readings, identifies isolated samples and makes optional gap bridges explicitly distinct.
export function Sparkline({ values, color, markPeak, interpolateGaps }: { values: (number | null)[]; color: string; markPeak?: boolean; interpolateGaps?: boolean }) {
  const id = useId();
  const markup = useMemo(() => {
    const samples: Sample[] = [];
    let group = 0;
    values.forEach((value, x) => {
      if (value === null || !Number.isFinite(value)) group++;
      else samples.push({ x, y: value, group, id: String(x) });
    });
    if (!samples.length) return null;
    const counts = new Map<number, number>();
    for (const sample of samples) counts.set(sample.group, (counts.get(sample.group) ?? 0) + 1);
    const lines = samples.filter((s) => counts.get(s.group)! > 1);
    const isolated = samples.filter((s) => counts.get(s.group) === 1);
    const bridges = interpolateGaps ? samples.slice(1).flatMap((point, i) => point.x > samples[i]!.x + 1 ? [
      { ...samples[i]!, group: i, id: `gap:${i}:start` },
      { ...point, group: i, id: `gap:${i}:end` },
    ] : []) : [];
    const peak = samples.reduce((best, row) => row.y > best.y ? row : best);
    const min = Math.min(...samples.map((row) => row.y)), max = peak.y;
    const pad = (max - min || Math.max(1, Math.abs(max) * 0.1)) / 18;
    const definition = defineChart({
      marks: [
        lineY(lines, { id: "spark-lines", x: "x", y: "y", z: "group", key: "id", stroke: color, strokeWidth: 1.5 }),
        dot(isolated, { id: "spark-samples", x: "x", y: "y", key: "id", fill: color, r: 1.5 }),
        lineY(bridges, { id: "spark-gaps", x: "x", y: "y", z: "group", key: "id", stroke: color, strokeWidth: 1, strokeDasharray: "3 3", strokeOpacity: 0.45 }),
        dot(markPeak ? [peak] : [], { id: "spark-peak", x: "x", y: "y", key: "id", fill: color, r: 2.5 }),
      ],
      scales: {
        x: { scale: scaleLinear().domain(values.length === 1 ? [-1, 1] : [0, values.length - 1]) },
        y: { scale: scaleLinear().domain([min - pad, max + pad]) },
      },
      margin: 0, guides: false,
    });
    return renderChartSvg(createChartScene(definition, { width: WIDTH, height: HEIGHT }), { ariaLabel: "", tabIndex: -1, idPrefix: id }).replace("<svg ", '<svg preserveAspectRatio="none" ');
  }, [values, color, markPeak, interpolateGaps, id]);
  return markup === null ? spacer : <div data-sparkline className="mt-1.5 h-[20px]" aria-hidden dangerouslySetInnerHTML={{ __html: markup }} />;
}

export function PresenceStrip({ hours, color }: { hours: boolean[]; color: string }) {
  const id = useId();
  const markup = useMemo(() => {
    if (!hours.length) return null;
    const runs: { start: number; end: number }[] = [];
    hours.forEach((on, i) => {
      if (!on) return;
      const last = runs.at(-1);
      if (last?.end === i) last.end++;
      else runs.push({ start: i, end: i + 1 });
    });
    const definition = defineChart({
      marks: [
        rect([{ start: 0, end: hours.length }], { id: "presence-baseline", x1: "start", x2: "end", y1: () => 0.475, y2: () => 0.525, fill: color, fillOpacity: 0.25, inset: 0 }),
        rect(runs, { id: "presence", x1: "start", x2: "end", y1: () => 0.3, y2: () => 0.7, fill: color, key: "start", inset: 0 }),
      ],
      scales: { x: { scale: scaleLinear().domain([0, hours.length]) }, y: { scale: scaleLinear().domain([0, 1]) } },
      margin: 0, guides: false,
    });
    return renderChartSvg(createChartScene(definition, { width: WIDTH, height: HEIGHT }), { ariaLabel: "", tabIndex: -1, idPrefix: id }).replace("<svg ", '<svg preserveAspectRatio="none" ');
  }, [hours, color, id]);
  return markup === null ? spacer : <div data-presence-strip className="mt-1.5 h-[20px]" aria-hidden dangerouslySetInnerHTML={{ __html: markup }} />;
}
