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
  return (
    <table className="w-full text-xs border-collapse">
      <thead className="sticky top-0 z-10 bg-bg-surface">
        <tr className="text-text-muted text-xs">
          <th scope="col" className="text-left font-medium py-1.5 px-1.5">{t("observation.observer")}</th>
          <th scope="col" className="text-left font-medium py-1.5 px-1.5">{t("observation.area")}</th>
          <th scope="col" className="text-left font-medium py-1.5 px-1.5">{t("observation.heard")}</th>
          <th scope="col" className="text-right font-medium py-1.5 px-1.5 whitespace-nowrap">SNR</th>
          <th scope="col" className="text-right font-medium py-1.5 px-1.5 whitespace-nowrap">RSSI</th>
          <th scope="col" className="text-right font-medium py-1.5 px-1.5 whitespace-nowrap">{t("observation.prop")}</th>
          <th scope="col" className="text-right font-medium py-1.5 px-1.5 whitespace-nowrap">{t("observation.hops")}</th>
          <th scope="col" className="text-left font-medium py-1.5 px-1.5">{t("observation.path")}</th>
        </tr>
      </thead>
      <tbody>
        {observations.map((o) => {
          const level = snrLevel(o.snr);
          return (
            <tr
              key={o.id}
              aria-selected={o.id === selectedId}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  if (!e.repeat) onSelect(o.id);
                }
              }}
              onClick={() => onSelect(o.id)}
              className={`cursor-pointer border-t border-border-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${o.id === selectedId ? "bg-primary/8" : "hover:bg-bg-raised/40"}`}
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
