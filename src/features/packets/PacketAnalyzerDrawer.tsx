import { useCallback, useMemo } from "react";
import { useBeaconSearchParams as useSearchParams } from "../../lib/useBeaconLocation";
import { useTranslation } from "react-i18next";
import { CloseButton } from "../../components/CloseButton";
import { CopyLinkButton } from "../../components/CopyLinkButton";
import { CopyButton } from "../../components/CopyButton";
import type { PacketDetail } from "../../types/api";
import { PayloadType, PAYLOAD_TYPE_NAMES, ROUTE_TYPE_NAMES, type PayloadTypeValue, type RouteTypeValue } from "../../types/enums";
import { Badge } from "../../components/Badge";
import { Tooltip } from "../../components/Tooltip";
import { payloadTypeVariant } from "../../components/badge-utils";
import { ScopeTag } from "../../components/ScopeTag";
import { formatHex, formatPropagation } from "../../lib/formatters";
import { Timestamp } from "../../components/Timestamp";
import { buildObservationFrame, computeFieldRanges, ColoredHexDump, HeaderBitBreakdown, PathLengthBitBreakdown, ColorAccentField, DrawerSection, transportCodeHex } from "./packet-structure";
import { PayloadBreakdown } from "./payload-renderers";
import { PathData } from "./PathData";
import { buildPacketPaths } from "../map/packet-path";
import { PacketInvestigation } from "./PacketInvestigation";
import { reportSelection } from "./packet-investigation";

function decodePayloadHex(encoded: string): string | null {
  try {
    const inner = JSON.parse(atob(encoded));
    if (typeof inner !== "string") return null;
    const raw = atob(inner);
    return Array.from(raw, (c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

interface PacketAnalyzerDrawerProps {
  detail: PacketDetail | undefined;
  selectedObservationId: number | null;
  onClose: () => void;
  onSelectObservation?: (id: number) => void;
  onViewNode?: (nodeId: string) => void;
  onViewPath?: (key?: string) => void;
  onViewObserver?: (id: string, observationId?: number) => void;
  loading?: boolean;
  error?: boolean;
  retrying?: boolean;
  onRetry?: () => void;
  requireSelectedObservation?: boolean;
  syncUrl?: boolean;
}

// side panel (full-screen on mobile) showing packet structure and payload breakdown

export function PacketAnalyzerDrawer({ detail, selectedObservationId, onClose, onSelectObservation, onViewNode, onViewPath, onViewObserver, loading, error, retrying, onRetry, requireSelectedObservation = false, syncUrl = true }: PacketAnalyzerDrawerProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation();

  const pathKeys = useMemo(() => new Set(detail ? buildPacketPaths(detail).map(p => p.key) : []), [detail]);
  const hasPath = pathKeys.size > 0;
  const observerCount = useMemo(() => new Set(detail?.observations.map(o => o.observerId)).size, [detail]);

  // drop ?analyze so a reload doesn't reopen the drawer; ?hash stays, leaving the row expanded
  const handleClose = useCallback(() => {
    if (syncUrl) setSearchParams((p) => {
      const n = new URLSearchParams(p);
      n.delete("analyze");
      return n;
    }, { replace: true });
    onClose();
  }, [setSearchParams, onClose, syncUrl]);

  const urlMatches = syncUrl && detail != null && searchParams.get("hash")?.toLowerCase() === detail.packetHash.toLowerCase();
  const selectionParams = requireSelectedObservation && selectedObservationId != null ? new URLSearchParams({ observation: String(selectedObservationId) }) : urlMatches ? searchParams : new URLSearchParams();
  const { selected: selectedObs, unavailable } = reportSelection(detail?.observations ?? [], selectionParams, selectedObservationId);
  const selectReport = (id: number) => {
    if (urlMatches) setSearchParams(prev => { const next = new URLSearchParams(prev); next.set("observation", String(id)); return next; }, { replace: true });
    onSelectObservation?.(id);
  };

  const rawHex = detail && !unavailable ? buildObservationFrame(detail, selectedObs) : "";
  const totalBytes = rawHex.length / 2;

  const fieldRanges = detail
    ? computeFieldRanges(detail, selectedObs, totalBytes)
    : {};

  const headerHex = rawHex.slice(0, 2);

  return (
    <div data-testid="packet-analyzer-drawer" className="absolute inset-0 z-30 w-full md:static md:inset-auto md:z-auto md:shrink-0 md:w-[min(400px,45vw)] md:border-l border-border bg-bg-surface flex flex-col min-h-0 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border-subtle shrink-0">
        <h2 className="text-sm font-semibold text-text-bright">{t("packetAnalyzer.title")}</h2>
        <div className="flex items-center gap-1.5">
          {detail && <CopyLinkButton params={() => ({ tab: "Packets", route: null, routeIata: null, hash: detail.packetHash, analyze: "1", path: null, node: null, observer: null, observerId: null, statsTab: null, compareWith: null, compareUntil: null, observation: selectedObs ? String(selectedObs.id) : null })} label={t("investigation.copy")} copiedLabel={t("observerPage.copied")} ariaLabel={t("investigation.copyPacket")} />}
          <CloseButton onClose={handleClose} label={t("packetAnalyzer.close")} className="-mr-1" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        {error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-3 text-sm text-danger">
            <span>{t("common.loadFailed")}</span>
            {onRetry && <button type="button" className="min-h-9 px-2 text-primary underline disabled:opacity-50" disabled={retrying} onClick={onRetry}>{t("observerPage.retry")}</button>}
          </div>
        )}
        {!detail ? (
          !error && <p role="status" className="px-3 py-5 text-sm text-text-muted">{loading ? t("common.loading") : t("packetAnalyzer.empty")}</p>
        ) : (
          <>
            <DrawerSection title={t("packetAnalyzer.summary")} first>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="font-mono text-sm font-medium text-text-bright">
                  {formatHex(detail.packetHash)}
                </span>
                <Badge variant={payloadTypeVariant(detail.header.payloadType)}>
                  {PAYLOAD_TYPE_NAMES[detail.header.payloadType as PayloadTypeValue] ?? t("observerPage.unknown")}
                </Badge>
                {detail.scope && <ScopeTag>{detail.scope}</ScopeTag>}
                <Tooltip
                  label={t("investigation.heardBy", { count: observerCount })}
                  className="ml-auto"
                >
                  <span
                    className="font-mono text-[13px] text-text-normal font-medium"
                    aria-label={t("investigation.heardBy", { count: observerCount })}
                  >
                    ×{observerCount}
                  </span>
                </Tooltip>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-mono">
                <span><span className="text-text-dim">{t("investigation.first")} </span><Timestamp value={detail.firstHeardAt} mode="absolute" ms className="text-text-normal" /></span>
                <span className="text-xs text-text-muted" aria-hidden>·</span>
                <span><span className="text-text-dim">{t("investigation.last")} </span><Timestamp value={detail.lastHeardAt} mode="absolute" ms className="text-text-normal" /></span>
                <span className="text-xs text-text-muted" aria-hidden>·</span>
                <span><span className="text-text-dim">{t("investigation.span")} </span><span className="text-text-normal">{formatPropagation(detail.firstToLastMs)}</span></span>
              </div>
            </DrawerSection>

            {unavailable && <p role="alert" className="px-3 py-2 text-sm text-warn">{t("investigation.unavailableReport")}</p>}

            <div className="px-3 py-2 border-b border-border-subtle">
              <button
                type="button"
                onClick={() => onViewPath?.()}
                disabled={!hasPath || !onViewPath}
                title={hasPath ? undefined : t("investigation.unmappable")}
                className="inline-flex min-h-11 md:min-h-9 items-center gap-1.5 rounded-sm border border-border px-3 py-1.5 text-sm text-text-normal hover:bg-text-normal/3 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path d="M9 5l-6 2v12l6-2 6 2 6-2V5l-6 2-6-2z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M9 5v12M15 7v12" stroke="currentColor" strokeWidth="1.4" />
                </svg>
                {t("investigation.viewAll")}
              </button>
              {!hasPath && <p className="mt-1 text-xs text-text-muted">{t("investigation.unmappable")}</p>}
            </div>

            <PacketInvestigation key={detail.packetHash} detail={detail} selectedId={selectedObs?.id ?? null} onSelect={selectReport} onViewObserver={onViewObserver} onViewPath={onViewPath} onViewNode={onViewNode} mappedKeys={pathKeys} observerCount={observerCount}
              defaultOpen={selectedObservationId != null || selectionParams.has("observation")} />

            {rawHex && (
              <DrawerSection title={t(selectedObs ? "packetAnalyzer.rawPacket" : "packetAnalyzer.partialPacket")}>
                <div className="flex items-center justify-between gap-2 mb-1 text-xs text-text-muted">
                  <span>{t("packetAnalyzer.bytes", { count: totalBytes })}</span>
                  <CopyButton value={rawHex.toUpperCase()} ariaLabel={t("packetAnalyzer.copyHex")} />
                </div>
                <div className="bg-bg-base px-2 py-2">
                  <ColoredHexDump data={rawHex} ranges={fieldRanges} />
                </div>
              </DrawerSection>
            )}

            <DrawerSection title={t("packetAnalyzer.structure")}>
              <div className="flex flex-col gap-2.5 font-mono text-[13px]">
                {/* Header byte */}
                <ColorAccentField field="header">
                  <div className="text-text-muted text-xs font-medium mb-1">{t("packetAnalyzer.headerByte")}</div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <span><span className="text-text-dim">{t("packetAnalyzer.ver")} </span><span className="text-text-normal">{detail.header.payloadVersion}</span></span>
                    <span><span className="text-text-dim">{t("packetAnalyzer.type")} </span><span className="text-text-normal">{PAYLOAD_TYPE_NAMES[detail.header.payloadType as PayloadTypeValue] ?? "?"} ({detail.header.payloadType})</span></span>
                    <span><span className="text-text-dim">{t("packetAnalyzer.route")} </span><span className="text-text-normal">{ROUTE_TYPE_NAMES[detail.header.routeType as RouteTypeValue] ?? "?"} ({detail.header.routeType})</span></span>
                  </div>
                  {headerHex && (
                    <HeaderBitBreakdown headerHex={headerHex} />
                  )}
                </ColorAccentField>

                {/* Transport codes */}
                {detail.transportCodes && (
                  <ColorAccentField field="transport">
                    <div className="text-text-muted text-xs font-medium mb-1">{t("packetAnalyzer.transportCodes")}</div>
                    <div>
                      <span className="text-text-dim">{t("packetAnalyzer.scopeCode")} </span>
                      <span className="text-text-normal">{transportCodeHex(detail.transportCodes.regionCode).toUpperCase()}</span>
                      <span className="text-text-dim"> (2B) = </span>
                      <span className="text-text-normal">{detail.transportCodes.regionCode}</span>
                      <span className="text-text-dim"> → </span>
                      {detail.scope ? <ScopeTag>{detail.scope}</ScopeTag> : <span className="text-text-dim">{t("packetAnalyzer.noKnownScope")}</span>}
                    </div>
                    <div>
                      <span className="text-text-dim">{t("packetAnalyzer.code2")} </span>
                      <span className="text-text-normal">{transportCodeHex(detail.transportCodes.subRegionCode).toUpperCase()}</span>
                      <span className="text-text-dim"> (2B) = </span>
                      <span className="text-text-normal">{detail.transportCodes.subRegionCode}</span>
                    </div>
                  </ColorAccentField>
                )}

                {/* Path length */}
                {selectedObs && (
                  <ColorAccentField field="pathLength">
                    <div className="text-text-muted text-xs font-medium mb-1">{t("packetAnalyzer.pathLength")}</div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      <span><span className="text-text-dim">{t("packetAnalyzer.hashSize")} </span><span className="text-text-normal">{selectedObs.pathLength.hashSize}B</span></span>
                      <span><span className="text-text-dim">{t("observerPage.hops")} </span><span className="text-text-normal">{selectedObs.pathLength.hopCount}</span></span>
                    </div>
                    <PathLengthBitBreakdown pathLengthByte={parseInt(selectedObs.pathLength.raw, 16)} />
                  </ColorAccentField>
                )}

                {/* Path data — TRACE's pathBytes are now its trace path hashes (matching hashSize/hopCount
                    and resolvedPath), so it resolves through PathData like every other type. */}
                {selectedObs?.pathBytes && (
                  <ColorAccentField field="pathData">
                    <div className="text-text-muted text-xs font-medium mb-1">{t("packetAnalyzer.pathData")}</div>
                    <PathData pathBytes={selectedObs.pathBytes} hashSize={selectedObs.pathLength.hashSize} resolvedPath={selectedObs.resolvedPath} onViewNode={onViewNode} />
                  </ColorAccentField>
                )}

                {detail.originPubkey && detail.header.payloadType !== PayloadType.ADVERT && (
                  <ColorAccentField field="payload">
                    <span className="text-text-muted text-xs font-medium">{t("packetAnalyzer.originPubkey")}</span>
                    <div className="text-text-normal break-all text-[13px]">{detail.originPubkey}</div>
                  </ColorAccentField>
                )}
              </div>
            </DrawerSection>

            {detail.parsedPayload && typeof detail.parsedPayload === "object" && Object.keys(detail.parsedPayload).length > 0 && (
              <DrawerSection title={t("packetAnalyzer.payloadBreakdown")}>
                <div className="font-mono text-[13px]">
                  <PayloadBreakdown payload={detail.parsedPayload} resolvedRoute={detail.resolvedRoute} resolvedSource={selectedObs?.resolvedSource} resolvedDestination={selectedObs?.resolvedDestination} onViewNode={onViewNode} />
                </div>
              </DrawerSection>
            )}

            {detail.parsedPayload && typeof detail.parsedPayload === "string" && (() => {
              const hex = decodePayloadHex(detail.parsedPayload);
              if (!hex) return null;
              return (
                <DrawerSection title={t("packetAnalyzer.payloadData")}>
                  <div className="bg-bg-base px-2 py-2">
                    <pre className="text-[13px] font-mono text-text-muted leading-relaxed whitespace-pre-wrap">
                      {(hex.match(/.{1,2}/g) ?? []).reduce((acc, b, i) => {
                        const sep = i > 0 ? " " : "";
                        return acc + sep + b.toUpperCase();
                      }, "")}
                    </pre>
                  </div>
                  <div className="text-[11px] text-text-dim mt-1">{t("packetAnalyzer.bytes", { count: hex.length / 2 })}</div>
                </DrawerSection>
              );
            })()}
          </>
        )}
      </div>
    </div>
  );
}
