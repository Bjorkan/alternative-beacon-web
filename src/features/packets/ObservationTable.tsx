import { useMemo } from "react";
import { useReactTable, getCoreRowModel, type ColumnDef } from "@tanstack/react-table";
import { useTranslation } from "react-i18next";
import type { Observation } from "../../types/api";
import { formatSnr, formatPropagation, snrLevel, SIGNAL_LEVEL_CLASSES } from "../../lib/formatters";
import { Timestamp } from "../../components/Timestamp";
import { PathData } from "./PathData";
import { EmojiText } from "../../components/EmojiText";

interface Props {
  observations: Observation[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

// Per-observer readings vary by distance; presentational component owned by caller.
export function ObservationTable({ observations, selectedId, onSelect }: Props) {
  const { t } = useTranslation();
  const columns = useMemo<ColumnDef<Observation>[]>(() => [
    { id: "observer", header: t("observation.observer") }, { id: "area", header: t("observation.area") },
    { id: "heard", header: t("observation.heard") }, { id: "snr", header: "SNR" }, { id: "rssi", header: "RSSI" },
    { id: "prop", header: t("observation.prop") }, { id: "hops", header: t("observation.hops") }, { id: "path", header: t("observation.path") },
  ], [t]);
  const table = useReactTable({ data: observations, columns, getRowId: (o) => String(o.id), getCoreRowModel: getCoreRowModel(), state: { rowSelection: selectedId == null ? {} : { [String(selectedId)]: true } }, enableMultiRowSelection: false, onRowSelectionChange: () => {} });
  return (
    <table className="w-full text-xs border-collapse">
      <thead className="sticky top-0 z-10 bg-bg-surface">
        <tr className="text-text-muted text-xs">
          {table.getFlatHeaders().map((header) => <th key={header.id} scope="col" className={`${["snr", "rssi", "prop", "hops"].includes(header.column.id) ? "text-right whitespace-nowrap" : "text-left"} font-medium py-1.5 px-1.5`}>{String(header.column.columnDef.header)}</th>)}
        </tr>
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row) => {
          const o = row.original;
          const level = snrLevel(o.snr);
          return (
            <tr
              key={row.id}
              aria-selected={row.getIsSelected()}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  if (!e.repeat) onSelect(o.id);
                }
              }}
              onClick={() => onSelect(o.id)}
              className={`cursor-pointer border-t border-border-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${row.getIsSelected() ? "bg-primary/8" : "hover:bg-bg-raised/40"}`}
            >
              <td className="py-1 px-1.5 text-text-normal"><EmojiText text={o.observerName ?? o.observerId.slice(0, 8)} /></td>
              <td className="py-1 px-1.5 font-mono font-medium text-text-normal">{o.iata}</td>
              <td className="py-1 px-1.5 text-text-muted"><Timestamp value={o.heardAt} interactive={false} /></td>
              <td className={`py-1 px-1.5 font-mono tabular-nums text-right ${level ? SIGNAL_LEVEL_CLASSES[level] : "text-text-dim"}`}>
                {formatSnr(o.snr)}
              </td>
              <td className="py-1 px-1.5 font-mono tabular-nums text-right text-text-normal">{o.rssi ?? "—"}</td>
              <td className="py-1 px-1.5 font-mono tabular-nums text-right text-text-normal">{formatPropagation(o.propagationTimeMs)}</td>
              <td className="py-1 px-1.5 font-mono tabular-nums text-right text-text-normal">{o.pathLength.hopCount}</td>
              <td className="py-1 px-1.5">
                {o.pathBytes ? (
                  <PathData pathBytes={o.pathBytes} hashSize={o.pathLength.hashSize} resolvedPath={o.resolvedPath} size="sm" />
                ) : (
                  <span className="text-text-dim">—</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
