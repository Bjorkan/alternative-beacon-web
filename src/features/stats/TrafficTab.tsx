import { useMemo } from "react";
import { useReactTable, getCoreRowModel, type ColumnDef } from "@tanstack/react-table";
import { useTranslation } from "react-i18next";
import { InfoTip } from "../../components/InfoTip";
import { SectionInfo } from "./SectionInfo";
import { formatCount } from "../../lib/formatters";
import { useStatsObservations } from "./useStats";
import { useChartColors } from "./chartTheme";
import { TrafficTrendChart, TrafficHeatmapChart, TrafficShareChart } from "./TrafficCharts";
import { Card, ChartCard, StatCard } from "./cards";
import { trafficAreaLabel, trafficModel } from "./traffic";
import type { StatsRange } from "./types";

export function TrafficTab({ range }: { range: StatsRange }) {
  const { t } = useTranslation();
  const query = useStatsObservations(range);
  const colors = useChartColors();
  const loading = query.isPending || query.isLoading || query.isPlaceholderData;
  const unavailable = loading || query.isError;
  const model = useMemo(() => trafficModel(unavailable ? [] : (query.data ?? []), range, query.dataUpdatedAt), [query.data, query.dataUpdatedAt, range, unavailable]);
  const columns = useMemo<ColumnDef<(typeof model.areas)[number]>[]>(() => [
    { accessorKey: "name", header: t("traffic.area") },
    { accessorKey: "total", header: t("traffic.receptionsColumn") },
    { id: "share", header: t("traffic.share"), accessorFn: (row) => model.total ? 100 * row.total / model.total : 0 },
  ], [t, model.total]);
  const table = useReactTable({ data: model.areas, columns, getRowId: (area) => area.name, getCoreRowModel: getCoreRowModel() });
  const value = (number: number) => unavailable ? "—" : formatCount(number);
  const sparks = useMemo(() => unavailable ? null : {
    totals: model.hours.map((h) => h.total),
    areas: model.hours.map((h) => h.areas),
    reported: model.hours.map((h) => h.total !== null),
  }, [model, unavailable]);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[1200px] flex-col gap-3.5 p-4">
      <SectionInfo text={[t("traffic.subtitle"), t("traffic.measurement")]} />
      {query.isError && <p role="alert" className="text-sm text-danger">{t("traffic.error")}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("traffic.receptions")} value={value(model.total)} accent={colors.series[0]!} sublabel={t(`stats.ranges.${range}`)} spark={sparks?.totals} />
        <StatCard label={t("traffic.reportingIatas")} value={value(model.areas.filter((area) => area.total > 0).length)} accent={colors.series[1]!} spark={sparks?.areas} />
        <StatCard label={t("traffic.busiestHour")} value={unavailable || !model.peak ? "—" : formatCount(model.peak.total)} accent={colors.series[2]!} spark={sparks?.totals} markPeak />
        <StatCard label={t("traffic.hoursWithRecords")} value={unavailable ? "—" : `${model.reportedHours}/${model.hours.length}`} accent={colors.series[3]!} presence={sparks?.reported} />
      </div>
      <ChartCard title={t("traffic.trendTitle")} right={<span className="text-[10px] text-text-muted">{t("traffic.hourlyRecords")}</span>} chart={<TrafficTrendChart model={model} colors={colors} height={260} />} height={260} isLoading={loading} isError={query.isError} isEmpty={!model.total} />
      <ChartCard title={t("traffic.hourlyTitle", { range: t(`stats.ranges.${range}`) })} chart={<TrafficHeatmapChart model={model} colors={colors} height={Math.max(150, model.days.length * 15 + 72)} />} height={Math.max(150, model.days.length * 15 + 72)} isLoading={loading} isError={query.isError} isEmpty={!model.total} />
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <ChartCard title={t("traffic.shareTitle")} chart={<TrafficShareChart model={model} colors={colors} height={260} />} height={260} isLoading={loading} isError={query.isError} isEmpty={!model.total} />
        <Card title={t("traffic.byIata")} right={<InfoTip text={t("traffic.groupingHelp")} />}>
          {unavailable ? <p className="py-6 text-sm text-text-muted">{query.isError ? t("common.dataUnavailable") : t("traffic.loading")}</p> : !model.areas.length ? <p className="py-6 text-sm text-text-muted">{t("traffic.empty")}</p> : (
            <div className="max-h-[300px] overflow-y-auto"><table aria-label={t("traffic.byIata")} className="w-full text-left font-mono text-xs">
              <thead className="text-text-muted"><tr>{table.getFlatHeaders().map((header) => <th key={header.id} scope="col" className={header.column.id === "name" ? "py-2" : "pl-2 text-right"}>{String(header.column.columnDef.header)}</th>)}</tr></thead>
              <tbody>{table.getRowModel().rows.map((row, i) => <tr key={row.id} className="border-t border-border-subtle">
                <th scope="row" className="py-2 font-normal text-text-normal"><span aria-hidden className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: colors.series[Math.min(i, 7)] }} />{trafficAreaLabel(row.original.name, t)}</th>
                <td className="pl-2 text-right tabular-nums text-text-bright">{row.getValue<number>("total").toLocaleString()}</td><td className="pl-2 text-right tabular-nums text-text-muted">{row.getValue<number>("share").toFixed(1)}%</td>
              </tr>)}</tbody>
            </table></div>
          )}
        </Card>
      </div>
    </div>
  );
}
