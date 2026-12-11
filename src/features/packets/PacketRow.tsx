import { useTranslation } from "react-i18next";
import { formatHex } from "../../lib/formatters";
import { Timestamp } from "../../components/Timestamp";
import type { PacketSummary } from "../../types/api";
import { Badge } from "../../components/Badge";
import { Tooltip } from "../../components/Tooltip";
import { payloadTypeVariant } from "../../components/badge-utils";
import { ScopeTag } from "../../components/ScopeTag";
import { PAYLOAD_TYPE_NAMES, type PayloadTypeValue } from "../../types/enums";

interface PacketRowProps {
  packet: PacketSummary;
  expanded: boolean;
  isFresh?: boolean;
  onToggle: () => void;
}

// A compact disclosure row; observations expand directly below it.

export function PacketRow({ packet, expanded, isFresh, onToggle }: PacketRowProps) {
  const { t } = useTranslation();
  const heardBy = t("packetRow.heardBy", { count: packet.observationCount });
  return (
    <button
      type="button"
      className={`group block w-full min-w-0 border-b px-3 py-2 text-left cursor-pointer ${
        expanded ? "border-primary bg-primary/10" : "border-border-subtle hover:bg-bg-raised/50"
      } ${isFresh && !expanded ? "packet-fresh" : ""}`}
      onClick={onToggle}
      aria-expanded={expanded}
    >
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span aria-hidden className={`shrink-0 text-text-muted transition-transform ${expanded ? "rotate-90" : ""}`}>›</span>
        <span className="font-mono text-xs font-semibold text-primary">
          {formatHex(packet.packetHash)}
        </span>
        <Badge variant={payloadTypeVariant(packet.payloadType)}>
          {PAYLOAD_TYPE_NAMES[packet.payloadType as PayloadTypeValue] ?? packet.payloadTypeName}
        </Badge>
        <Tooltip label={heardBy}>
          <span
            className="font-mono text-xs tabular-nums text-text-normal whitespace-nowrap"
            aria-label={heardBy}
          >
            ×{packet.observationCount}
          </span>
        </Tooltip>
        <Timestamp value={packet.lastHeardAt} className="ml-auto shrink-0 text-xs tabular-nums text-text-muted" />
      </span>

      {packet.summary && <span className="mt-1 block break-words text-sm text-text-bright">{packet.summary}</span>}

      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-text-muted">
        <span className="text-xs text-text-normal">
          {packet.routeTypeName || t("packetRow.unknown")}
        </span>
        {packet.scope && (
          <>
            <span className="text-xs text-text-muted" aria-hidden>·</span>
            <span className="min-w-0 max-w-full" title={packet.scope}>
              <ScopeTag className="block truncate">{packet.scope}</ScopeTag>
            </span>
          </>
        )}
        {packet.latestObserver && (
          <>
            <span className="text-xs text-text-muted" aria-hidden>·</span>
            <span className="min-w-0 break-words text-text-normal">{packet.latestObserver.displayName ?? packet.latestObserver.id.slice(0, 8)}</span>
            <span className="text-xs text-text-muted" aria-hidden>·</span>
            <span className="font-mono font-medium text-text-muted text-xs">
              {packet.latestObserver.iata}
            </span>
          </>
        )}
      </span>
    </button>
  );
}
