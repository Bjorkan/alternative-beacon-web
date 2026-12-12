import { useTranslation } from "react-i18next";
import { formatHex } from "../../lib/formatters";
import { Timestamp } from "../../components/Timestamp";
import { Badge } from "../../components/Badge";
import { ScopeTag } from "../../components/ScopeTag";
import { payloadTypeVariant } from "../../components/badge-utils";
import { PAYLOAD_TYPE_NAMES, type PayloadTypeValue } from "../../types/enums";
import type { PacketSummary } from "../../types/api";
import { GRID_TEMPLATE } from "./packet-grid";
import { PacketEndpoints } from "./PacketEndpoints";

interface PacketTableRowProps {
  packet: PacketSummary;
  expanded: boolean;
  isFresh?: boolean;
  onToggle: () => void;
}

// The observer lives in the expansion, which frees the wide column for the packet's endpoints.
export function PacketTableRow({ packet, expanded, isFresh, onToggle }: PacketTableRowProps) {
  const { t } = useTranslation();
  // ?? not ||, so a legitimate 0-hop direct packet still shows its count
  const pathLength = packet.latestObserver?.pathLength;
  const routeName = packet.routeTypeName || t("packetTable.unknown");
  const na = <span className="text-text-dim">{t("packetEndpoints.na")}</span>;

  return (
    <div
      className={`border-b ${
        expanded
          ? "border-primary bg-primary/10"
          : isFresh
            ? "packet-fresh border-border-subtle"
            : "border-border-subtle hover:bg-bg-raised/50"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="grid min-h-10 w-full items-center gap-x-2 px-3 py-1 text-left text-xs cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        style={{ gridTemplateColumns: GRID_TEMPLATE }}
      >
        <span className={`text-text-dim transition-transform ${expanded ? "rotate-90" : ""}`} aria-hidden>
          ›
        </span>
        <span className="font-mono text-xs font-medium text-text-bright">
          {formatHex(packet.packetHash)}
        </span>
        <span className="min-w-0 overflow-hidden" title={PAYLOAD_TYPE_NAMES[packet.payloadType as PayloadTypeValue] ?? packet.payloadTypeName}>
          <Badge variant={payloadTypeVariant(packet.payloadType)}>
            {PAYLOAD_TYPE_NAMES[packet.payloadType as PayloadTypeValue] ?? packet.payloadTypeName}
          </Badge>
        </span>
        <span className="flex min-w-0 flex-col items-start gap-0.5" title={packet.scope ? `${routeName} · ${packet.scope}` : routeName}>
          <span className="max-w-full truncate text-[11px] leading-3 text-text-muted">{routeName}</span>
          {packet.scope && <ScopeTag className="max-w-full truncate leading-3">{packet.scope}</ScopeTag>}
        </span>
        <span className="font-mono tabular-nums text-right text-text-normal" aria-label={t("packetRow.heardBy", { count: packet.observationCount })}>{packet.observationCount}</span>
        <span className="font-mono tabular-nums text-right text-text-normal" aria-label={`${t("packetTable.hops")}: ${pathLength?.hopCount ?? t("packetEndpoints.na")}`}>{pathLength?.hopCount ?? na}</span>
        <span className="font-mono tabular-nums text-right text-text-normal" aria-label={`${t("packetTable.hashBytes")}: ${pathLength?.hashSize ?? t("packetEndpoints.na")}`}>{pathLength?.hashSize ?? na}</span>
        <span className="min-w-0 overflow-hidden">
          <PacketEndpoints packet={packet} />
        </span>
        <span className="font-mono font-medium text-text-normal">
          {packet.latestObserver?.iata ?? <span className="font-normal">{na}</span>}
        </span>
        <span className="text-right text-text-muted">
          <Timestamp value={packet.lastHeardAt} interactive={false} />
        </span>
      </button>
    </div>
  );
}
