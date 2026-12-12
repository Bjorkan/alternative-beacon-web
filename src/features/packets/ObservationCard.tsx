import type { ReactNode } from "react";
import type { Observation } from "../../types/api";
import { formatSnr, snrLevel, formatPropagation, SIGNAL_LEVEL_CLASSES } from "../../lib/formatters";
import { Timestamp } from "../../components/Timestamp";
import { PathData } from "./PathData";
import { IataChip } from "../../components/IataChip";
import { useTranslation } from "react-i18next";
import { EmojiText } from "../../components/EmojiText";

// single observation with signal stats and resolved path

export function ObservationCard({ observation: obs, selected, onClick, onViewNode, isTrace, snrValues, selectLabel, actions }: {
  observation: Observation; selected?: boolean; onClick?: () => void; onViewNode?: (nodeId: string) => void; isTrace?: boolean;
  // TRACE only: SNR per hop from the packet's parsed payload
  snrValues?: number[];
  // when set, the summary becomes a keyboard-selectable button with this name
  selectLabel?: string;
  actions?: ReactNode;
}) {
  const { t } = useTranslation();
  const level = snrLevel(obs.snr);

  return (
    <div
      className={`border-b border-border-subtle px-2 py-2.5 transition-colors ${
        selected ? "bg-primary/10 outline outline-1 -outline-offset-1 outline-primary" : ""
      } ${onClick ? "cursor-pointer hover:bg-text-normal/3" : ""}`}
    >
      <div
        onClick={onClick}
        className="focus-visible:outline-2 focus-visible:outline-primary"
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        aria-label={selectLabel}
        aria-pressed={onClick && (selectLabel || selected !== undefined) ? !!selected : undefined}
        onKeyDown={onClick ? (e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); if (!e.repeat) onClick(); } } : undefined}
      >
        <div className="flex items-center gap-2 text-xs mb-1">
          <span className="flex-1 min-w-0 truncate text-text-bright font-semibold"><EmojiText text={obs.observerName ?? obs.observerId.slice(0, 8)} /></span>
          <IataChip>{obs.iata}</IataChip>
          <Timestamp value={obs.heardAt} interactive={false} className="text-text-dim shrink-0 font-mono text-[11px]" />
        </div>

        {/* equal columns keep stats aligned across stacked cards and fitting any card width */}
        <div className="grid grid-cols-4 gap-2 font-mono text-xs">
          <div className="flex flex-col min-w-0">
            <span className="text-text-muted text-[11px] font-medium">SNR</span>
            <span className={`font-medium ${level ? SIGNAL_LEVEL_CLASSES[level] : "text-text-normal"}`}>
              {formatSnr(obs.snr)}
            </span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-text-muted text-[11px] font-medium">RSSI</span>
            <span className="font-medium text-text-normal">
              {obs.rssi ?? "—"}
            </span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-text-muted text-[11px] font-medium">{t("observation.prop")}</span>
            <span className="font-medium text-text-normal">{formatPropagation(obs.propagationTimeMs)}</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-text-muted text-[11px] font-medium">{t("observerPage.hops")}</span>
            <span className="font-medium text-text-normal">{obs.pathLength.hopCount}</span>
          </div>
        </div>

        {obs.radio && (obs.radio.freqMhz != null || obs.radio.spreadFactor != null || obs.radio.bandwidthKhz != null || obs.radio.codingRate != null) && (
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5 font-mono text-[11px] text-text-muted">
            <span className="text-text-muted text-[11px] font-medium mr-0.5">{t("observerPage.radio")}</span>
            {obs.radio.freqMhz != null && <span>{obs.radio.freqMhz} MHz</span>}
            {obs.radio.spreadFactor != null && <><span className="text-[11px] text-text-muted" aria-hidden>·</span><span>SF{obs.radio.spreadFactor}</span></>}
            {obs.radio.bandwidthKhz != null && <><span className="text-[11px] text-text-muted" aria-hidden>·</span><span>{obs.radio.bandwidthKhz} kHz</span></>}
            {obs.radio.codingRate != null && <><span className="text-[11px] text-text-muted" aria-hidden>·</span><span>CR 4/{obs.radio.codingRate}</span></>}
          </div>
        )}
      </div>

      {obs.pathBytes && (
        <div className="flex items-start gap-1 mt-1.5 font-mono text-[11px]">
          <span className="text-text-muted text-[11px] font-medium mr-1">{t("observation.path")}</span>
          <PathData pathBytes={obs.pathBytes} hashSize={obs.pathLength.hashSize} resolvedPath={obs.resolvedPath} size="sm" onViewNode={onViewNode} snrValues={isTrace ? snrValues ?? [] : undefined} />
        </div>
      )}
      {actions && <div className="mt-1.5 flex flex-wrap items-center justify-end gap-1.5">{actions}</div>}
    </div>
  );
}
