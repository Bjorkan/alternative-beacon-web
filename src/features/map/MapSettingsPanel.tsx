import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { MapStyleSwitcher } from "./MapStyleSwitcher";
import { SegmentedControl } from "./SegmentedControl";
import { NODE_TYPE_FILTER_OPTIONS, type NeighborLinesMode } from "./types";
import { liveNeighborLines } from "./live-map";
import { CopyLinkButton } from "../../components/CopyLinkButton";

// Open/closed state persists across sessions; no click-outside dismiss, so it stays open while you pan.
const OPEN_STORAGE_KEY = "beacon-map-settings-open";

// Swatch matching the border layer paint (secondary line over a faint fill), so the legend tracks the theme.
function BorderLegend() {
  const { t } = useTranslation();
  return (
    <div className="pb-2 flex items-center gap-1.5 text-xs text-text-muted">
      <span
        className="inline-block h-2.5 w-4 rounded-sm border"
        style={{ borderColor: "var(--palette-secondary)", backgroundColor: "var(--palette-secondary)", opacity: 0.5 }}
      />
      {t("map.areaOutline")}
    </div>
  );
}

// Legend for a selected node's coloured edges. Gradient stops mirror the map paint's log anchors
// (red ~1, yellow ~20 at 60%, green ~150+); palette vars keep it in step with the active theme.
function NeighborLegend() {
  const { t } = useTranslation();
  return (
    <div className="mt-2">
      <div className="text-xs font-medium text-text-muted mb-1">{t("map.observations")}</div>
      <div
        className="h-2 rounded-sm border border-border-subtle"
        style={{ background: "linear-gradient(to right, var(--palette-danger) 0%, var(--palette-warn) 60%, var(--palette-green) 100%)" }}
      />
      <div className="relative h-4 mt-0.5 text-[11px] text-text-muted tabular-nums">
        <span className="absolute left-0">1</span>
        <span className="absolute -translate-x-1/2" style={{ left: "60%" }}>20</span>
        <span className="absolute right-0">150+</span>
      </div>
      <div className="text-[11px] text-text-muted mt-1">{t("map.fainter")}</div>
    </div>
  );
}

function SettingToggle({ label, ariaLabel, checked, onChange, disabled = false, note, children }: {
  label: string;
  ariaLabel?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  note?: string;
  children?: ReactNode;
}) {
  const noteId = useId();
  return (
    <div className="px-3 py-1 border-b border-border-subtle last:border-b-0">
      <label className="flex items-center justify-between gap-3 min-h-10 md:min-h-8 text-sm text-text-normal cursor-pointer has-disabled:cursor-not-allowed has-disabled:opacity-60">
        <span>{label}</span>
        <input type="checkbox" className="size-4 shrink-0 accent-primary cursor-inherit" aria-label={ariaLabel ?? label}
          checked={checked} disabled={disabled} aria-describedby={note ? noteId : undefined}
          onChange={(event) => { if (!disabled) onChange(event.currentTarget.checked); }} />
      </label>
      {note && <p id={noteId} className="pb-1 text-xs text-text-muted">{note}</p>}
      {children}
    </div>
  );
}

function SettingGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="px-3 py-2 border-b border-border-subtle">
      <div className="text-sm font-medium text-text-bright mb-1">{title}</div>
      {children}
    </div>
  );
}

interface MapSettingsPanelProps {
  styleId: string;
  onStyleChange: (id: string) => void;
  typeFilter: string;
  onTypeChange: (t: string) => void;
  clustered: boolean;
  onClusteredChange: (c: boolean) => void;
  neighborLines: NeighborLinesMode;
  onNeighborLinesChange: (mode: NeighborLinesMode) => void;
  borders: boolean;
  onBordersChange: (on: boolean) => void;
  terrain: boolean;
  onTerrainChange: (on: boolean) => void;
  // the row shows only when the server offers telemetry labels
  telemetry?: boolean;
  onTelemetryChange?: (on: boolean) => void;
  pollersOnly?: boolean;
  onPollersOnlyChange?: (on: boolean) => void;
  // builds deep-link params for the current view, evaluated at copy time (reads the live camera)
  buildShareParams: () => Record<string, string | null>;
  // Live Map forces clustering off while it runs; the saved choice comes back afterwards
  liveMap?: boolean;
  action?: ReactNode;
}

export function MapSettingsPanel({
  styleId,
  onStyleChange,
  typeFilter,
  onTypeChange,
  clustered,
  onClusteredChange,
  neighborLines,
  onNeighborLinesChange,
  borders,
  onBordersChange,
  terrain,
  onTerrainChange,
  telemetry = false,
  onTelemetryChange,
  pollersOnly = false,
  onPollersOnlyChange,
  buildShareParams,
  liveMap = false,
  action,
}: MapSettingsPanelProps) {
  const { t } = useTranslation();
  const panelId = useId();
  const on = { value: "on", label: t("map.on") };
  const off = { value: "off", label: t("map.off") };
  const typeOptions = [
    { value: "", label: t("map.all") },
    ...NODE_TYPE_FILTER_OPTIONS.map((o) => ({ value: o.value, label: t(`nodeTypes.${o.value}`, { defaultValue: o.label }) })),
  ];
  const neighborOptions = [on, { value: "selected", label: t("map.selected") }, off];
  // Map-first on every screen; honor an explicit saved preference.
  const [open, setOpen] = useState(() => {
    const stored = localStorage.getItem(OPEN_STORAGE_KEY);
    return stored === "true";
  });

  const toggle = () => {
    const next = !open;
    setOpen(next);
    try {
      localStorage.setItem(OPEN_STORAGE_KEY, String(next));
    } catch {
      // private mode / quota — the toggle still works, just not persisted
    }
  };

  return (
    <div className={`absolute top-3 left-3 z-10 flex flex-col max-w-[calc(100%-4rem)] max-h-[calc(100%-4rem)] bg-bg-surface border border-border rounded-sm font-sans ${open ? "w-72" : "w-fit"}`}>
      <div className="flex shrink-0 items-stretch">
        <button type="button" onClick={toggle} aria-expanded={open} aria-controls={panelId}
          className="flex flex-1 items-center gap-2 min-w-0 px-3 min-h-11 md:min-h-9 text-sm font-medium text-text-bright hover:bg-bg-raised cursor-pointer">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="shrink-0">
            <path d="M2 4.5h7M2 11.5h4M9 11.5h5M12 4.5h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="10.5" cy="4.5" r="1.7" fill="currentColor" />
            <circle cx="7.5" cy="11.5" r="1.7" fill="currentColor" />
          </svg>
          <span>{t("map.settings")}</span>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden className={`shrink-0 ml-auto ${open ? "rotate-180" : ""}`}>
            <path d="m3 4.5 3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {action && <div className="flex shrink-0 border-l border-border">{action}</div>}
      </div>
      <div id={panelId} hidden={!open} className="min-h-0 overflow-y-auto overscroll-contain border-t border-border">
        <SettingGroup title={t("map.tiles")}>
          <MapStyleSwitcher styleId={styleId} onChange={onStyleChange} className="w-full" />
        </SettingGroup>
        <SettingGroup title={t("map.nodeType")}>
          <select aria-label={t("map.nodeTypeLabel")} value={typeFilter} onChange={(event) => onTypeChange(event.currentTarget.value)}
            className="w-full min-h-10 md:min-h-8 rounded-sm border border-border bg-bg-base px-2 text-sm text-text-bright">
            {typeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </SettingGroup>
        {onPollersOnlyChange && <SettingToggle label={t("map.pollersOnly")} checked={pollersOnly} onChange={onPollersOnlyChange} />}
        <SettingToggle label={t("map.clustering")} checked={clustered && !liveMap} onChange={onClusteredChange}
          disabled={liveMap} note={liveMap ? t("map.clusteringLiveNote") : undefined} />
        <SettingGroup title={t("map.neighborLines")}>
          <SegmentedControl ariaLabel={t("map.neighborLinesLabel")} options={neighborOptions}
            value={liveNeighborLines(neighborLines, liveMap)} onChange={(v) => onNeighborLinesChange(v as NeighborLinesMode)}
            className="w-full" disabledValues={liveMap ? ["on"] : undefined} />
          {liveMap && <p className="mt-1 text-xs text-text-muted">{t("map.neighborLinesLiveNote")}</p>}
          {liveNeighborLines(neighborLines, liveMap) === "selected" && <NeighborLegend />}
        </SettingGroup>
        <SettingToggle label={t("map.areaBorders")} ariaLabel={t("map.areaBordersLabel")} checked={borders} onChange={onBordersChange}>
          {borders && <BorderLegend />}
        </SettingToggle>
        <SettingToggle label={t("map.terrain")} ariaLabel={t("map.terrainLabel")} checked={terrain} onChange={onTerrainChange} />
        {onTelemetryChange && <SettingToggle label={t("map.telemetry")} ariaLabel={t("map.telemetryLabel")} checked={telemetry} onChange={onTelemetryChange} />}
        <div className="px-3 py-2 border-t border-border-subtle flex justify-end">
          <CopyLinkButton params={buildShareParams} label={t("map.copyLink")} ariaLabel={t("map.copyLinkLabel")} />
        </div>
      </div>
    </div>
  );
}
