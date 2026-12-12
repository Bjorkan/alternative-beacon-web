import { useState, useCallback, useEffect, useMemo } from "react";
import { useBeaconSearchParams as useSearchParams } from "../../lib/useBeaconLocation";
import { useTranslation } from "react-i18next";
import { usePackets } from "./usePackets";
import { usePacketDetail } from "./usePacketDetail";
import { usePacketDetailRefresh } from "./usePacketDetailRefresh";
import { usePacketFilters, matchesFilters, toServerFilter } from "./usePacketFilters";
import { parsePathSearch } from "./path-search";
import { useScopes } from "../../hooks/useScopes";
import { useRegion } from "../../hooks/useRegion";
import { useWsPacketHandler, useWsLaggedHandler } from "../../hooks/useWsHandlers";
import { PacketVirtualList } from "./PacketVirtualList";
import { FilterBar } from "../../components/FilterBar";
import { SkeletonRows } from "../../components/SkeletonRows";
import { CloseButton } from "../../components/CloseButton";
import { PAYLOAD_TYPE_NAMES, ROUTE_TYPE_NAMES } from "../../types/enums";
import type { WsManager } from "../../api/ws-manager";
import type { PacketDetail } from "../../types/api";
import type { WsPacketObservation } from "../../types/ws";

// filter options and storage keys

const TYPE_OPTIONS = Object.entries(PAYLOAD_TYPE_NAMES).map(([value, label]) => ({
  value: String(value),
  label,
}));

const ROUTE_OPTIONS = Object.entries(ROUTE_TYPE_NAMES).map(([value, label]) => ({
  value: String(value),
  label,
}));

interface PacketListProps {
  wsManager: WsManager;
  onAnalyze: (hash: string | null, observationId?: number) => void;
  onViewPath: (detail: PacketDetail) => void;
  selectedObservationId: number | null;
  onSelectObservation: (id: number) => void;
}

// main packet view: filters, banner, virtual list

export function PacketList({ wsManager, onAnalyze, onViewPath, selectedObservationId, onSelectObservation }: PacketListProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation();
  const { filters, setFilter, setSearch, setSearchField, clearFilters } = usePacketFilters();
  // single-value selections go to the server so scrolling pages through matching history
  const serverFilter = useMemo(() => toServerFilter(filters), [filters]);
  const pathSearch = useMemo(() => parsePathSearch(filters.search), [filters.search]);
  const scopeNames = useScopes(filters.scopes);
  const scopeOptions = useMemo(() => scopeNames.map((s) => ({ value: s, label: s })), [scopeNames]);
  const { regionKey } = useRegion();

  // Scrolling into history or manually pausing holds the list still while packets arrive.
  const [isAtTop, setIsAtTop] = useState(true);
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const frozen = manuallyPaused || !isAtTop;
  const [listResetKey, setListResetKey] = useState(0);

  const {
    allPackets,
    observerOptions,
    newPacketCount,
    acknowledgeNewPackets,
    fetchNextPage,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    isLoading,
    isError,
    refetch,
    observersByHash,
    handlePacketObservation,
    handleLagged,
    laggedCount,
    dismissLagged,
  } = usePackets(frozen, serverFilter);

  const packets = useMemo(
    () => allPackets.filter((p) => matchesFilters(p, filters, observersByHash, pathSearch)),
    [allPackets, filters, observersByHash, pathSearch],
  );

  // ?hash is the selected packet — it expands the row inline. The analyzer is a separate state (?analyze=1).
  // Lowercased because packet hashes are lowercase hex and a shared link may not be.
  const expandedHash = searchParams.get("hash")?.toLowerCase() ?? null;

  const handleToggleExpand = useCallback((hash: string) => {
    const next = expandedHash === hash ? null : hash;
    setSearchParams((p) => {
      const n = new URLSearchParams(p);
      n.delete("observation");
      if (next) n.set("hash", next); else n.delete("hash");
      return n;
    }, { replace: true });
  }, [expandedHash, setSearchParams]);

  // Shared with the expanded row's own usePacketDetail, so reading it here costs no extra request.
  const { data: expandedDetail, isError: selectedError, error: detailError, refetch: retryDetail } = usePacketDetail(expandedHash);
  const detailStatus = detailError && "status" in detailError ? detailError.status : undefined;

  const handleOpenAnalyzer = useCallback((observationId?: number) => {
    if (!expandedHash) return;
    if (observationId == null) onAnalyze(expandedHash);
    else onAnalyze(expandedHash, observationId);
  }, [expandedHash, onAnalyze]);

  const handleViewPath = useCallback(() => {
    if (expandedDetail) onViewPath(expandedDetail);
  }, [expandedDetail, onViewPath]);

  // Every observation lands in the list; the open row's detail also refetches, throttled, so its
  // observation table catches up with the count ticking beside it.
  const refreshDetail = usePacketDetailRefresh(expandedHash);
  const handleObservation = useCallback((data: WsPacketObservation["data"]) => {
    handlePacketObservation(data);
    refreshDetail(data.packetHash);
  }, [handlePacketObservation, refreshDetail]);

  useWsPacketHandler(wsManager, handleObservation);
  useWsLaggedHandler(wsManager, handleLagged);

  // Remount the list (fresh at the top, no stale scroll anchor for the virtualizer to preserve)
  // when returning to the top with packets held while away — a big prepend into the live list
  // would otherwise keep the old row anchored instead of landing on the newest.
  const [prevFrozen, setPrevFrozen] = useState(frozen);
  if (prevFrozen !== frozen) {
    setPrevFrozen(frozen);
    if (!frozen && newPacketCount > 0) setListResetKey((k) => k + 1);
  }

  // A new filter should start at its newest matching row, not inherit an old scroll anchor.
  const filterKey = JSON.stringify(filters);
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setListResetKey((k) => k + 1);
    setIsAtTop(true);
  }

  // A region switch starts fresh at the top so the new region's list isn't held frozen.
  const [prevRegionKey, setPrevRegionKey] = useState(regionKey);
  if (prevRegionKey !== regionKey) {
    setPrevRegionKey(regionKey);
    setListResetKey((k) => k + 1);
    setIsAtTop(true);
    setManuallyPaused(false);
  }

  // At the top the held packets are revealed, so acknowledge continuously there — the banner then
  // counts only what arrived while the user was away (and never flashes a count at the top).
  useEffect(() => {
    if (!frozen && newPacketCount > 0) acknowledgeNewPackets();
  }, [frozen, newPacketCount, acknowledgeNewPackets]);

  // Returning to the top (revealing held packets) is a remount; releasing the freeze first lets
  // the fresh list mount with the newest packet already in place.
  const toggleUpdates = () => {
    if (!frozen) {
      setManuallyPaused(true);
      return;
    }
    if (!isAtTop && newPacketCount === 0) setListResetKey((k) => k + 1);
    setManuallyPaused(false);
    setIsAtTop(true);
  };

  return (
    <div className="flex flex-1 min-h-0">
      <div className="relative flex flex-col flex-1 min-h-0 min-w-0">
        <FilterBar
          typeOptions={TYPE_OPTIONS}
          routeOptions={ROUTE_OPTIONS}
          observerOptions={[...observerOptions, ...filters.observers.filter(id => !observerOptions.some(option => option.value === id)).map(id => ({ value: id, label: id }))]}
          scopeOptions={scopeOptions}
          activeTypes={filters.payloadTypes.map(String)}
          activeRoutes={filters.routeTypes.map(String)}
          activeObservers={filters.observers}
          activeScopes={filters.scopes}
          onTypesChange={(v) => setFilter("payloadTypes", v.map(Number))}
          onRoutesChange={(v) => setFilter("routeTypes", v.map(Number))}
          onObserversChange={(v) => setFilter("observers", v)}
          onScopesChange={(v) => setFilter("scopes", v)}
          search={filters.search}
          onSearchChange={setSearch}
          searchField={filters.searchField}
          onSearchFieldChange={setSearchField}
          onClear={clearFilters}
        />

        {filters.searchField === "path" && (
          <p role={pathSearch === null ? "alert" : undefined} className={`px-4 py-1.5 text-xs ${pathSearch === null ? "text-danger" : "text-text-muted"}`}>
            {pathSearch === null
              ? t("packetList.pathSearchInvalid")
              : t("packetList.pathSearchHint")}
          </p>
        )}

        {filters.observers.length > 0 && <p className="px-4 py-1 text-xs text-text-muted">{t("packetList.observerCoverage")}</p>}
        {filters.searchField === "hash" && filters.search.trim() && <p className="px-4 py-1 text-xs text-text-muted">{t(serverFilter?.hashPrefix ? "packetList.hashPrefixHint" : "packetList.hashLocalHint")}</p>}

        {/* A hash-only link still selects a row; offer the existing analyzer when there is no row. */}
        {expandedHash && !isLoading && searchParams.get("analyze") !== "1" && !packets.some(p => p.packetHash === expandedHash) && (
          <section aria-label={t("packetList.selectedPacket")} className="px-3 py-2 border-b border-border flex items-start justify-between gap-3 text-xs text-text-muted">
            <div>
              {selectedError ? (
                <>
                  <p role="alert">{detailStatus === 400 ? t("packetList.invalidHash") : detailStatus === 404 ? t("packetList.notFound") : t("packetList.loadFailed")}</p>
                  <button type="button" className="mt-1 px-2 py-1 border border-border rounded-sm hover:bg-bg-raised cursor-pointer" onClick={() => retryDetail()} aria-label={t("packetList.retryLabel")}>{t("packetList.retry")}</button>
                </>
              ) : expandedDetail ? (
                <>
                  <p>{t("packetList.outsideResults")}</p>
                  <button type="button" className="mt-1 px-2 py-1 border border-border rounded-sm hover:bg-bg-raised cursor-pointer" onClick={() => handleOpenAnalyzer()}>{t("packetList.openAnalyzer")}</button>
                </>
              ) : <p role="status">{t("packetList.loadingSelected")}</p>}
            </div>
            <CloseButton label={t("packetList.dismissSelected")} onClose={() => handleToggleExpand(expandedHash)} />
          </section>
        )}

        {laggedCount > 0 && (
          <div className="px-3 py-2 border-b border-border text-warn text-xs font-medium flex items-center justify-between">
            <span>{t("packetList.dropped", { count: laggedCount })}</span>
            <button type="button" className="underline cursor-pointer" onClick={dismissLagged}>{t("packetList.dismiss")}</button>
          </div>
        )}

        {/* Connection status is already in AppShell. This strip describes this list, not the socket. */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-1 border-b border-border-subtle text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            {isLoading || isFetchingNextPage ? (
              <span role="status" className="text-text-muted">{t("loadingPill.packets.loading", { count: packets.length })}</span>
            ) : isError && allPackets.length > 0 ? (
              <span className="flex flex-wrap items-center gap-2 text-danger">
                <span role="status">{t("loadingPill.packets.partial", { count: packets.length })}</span>
                <button type="button" disabled={isFetching} onClick={() => void (isFetchNextPageError ? fetchNextPage() : refetch())} className="min-h-8 underline cursor-pointer disabled:opacity-40">{t("packetList.retry")}</button>
              </span>
            ) : (
              <span className="text-text-muted tabular-nums">{t("packetList.shown", { count: packets.length })}</span>
            )}
            {frozen && <span className="text-text-normal">
              {t("packetList.paused")}{newPacketCount > 0 && ` · ${t("packetList.arrivals", { count: newPacketCount })}`}
            </span>}
          </div>
          <button type="button" onClick={toggleUpdates} className="min-h-10 md:min-h-7 shrink-0 px-2 text-text-normal font-medium underline-offset-2 hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-primary">
            {t(frozen ? "packetList.resume" : "packetList.pause")}
          </button>
        </div>

        {isLoading && packets.length === 0 ? (
          <SkeletonRows />
        ) : isError && allPackets.length === 0 ? (
          // a failed history load is not an empty region: say so and offer a retry
          <p role="alert" className="py-4 text-center text-xs text-danger">
            {t("loadingPill.packets.failed")}{" · "}
            <button type="button" disabled={isFetching} className="underline cursor-pointer disabled:opacity-40" onClick={() => void refetch()}>{t("packetList.retry")}</button>
          </p>
        ) : (
          <PacketVirtualList
            key={listResetKey}
            packets={packets}
            hasNextPage={hasNextPage}
            isFetching={isFetching}
            fetchNextPage={fetchNextPage}
            autoPage={!isFetchNextPageError}
            onAtTopChange={setIsAtTop}
            expandedHash={expandedHash}
            onToggleExpand={handleToggleExpand}
            onOpenAnalyzer={handleOpenAnalyzer}
            onViewPath={handleViewPath}
            selectedObservationId={selectedObservationId}
            onSelectObservation={onSelectObservation}
          />
        )}
      </div>
    </div>
  );
}
