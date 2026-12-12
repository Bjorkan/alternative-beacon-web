import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { mapTelemetryQuery } from "../../lib/query-options";
import type { NodeLatestReading } from "../nodes/types";

const EMPTY = new Map<string, NodeLatestReading>();

// Latest readings use a single region-scoped cache and abort on a change of region.
export function useMapTelemetry(selectedIatas: string[] | undefined, regionKey: string, enabled: boolean): Map<string, NodeLatestReading> {
  const { data } = useQuery({ ...mapTelemetryQuery(regionKey, selectedIatas), enabled });
  return useMemo(() => (enabled && data ? new Map(data.items.map((r) => [r.nodeId, r])) : EMPTY), [enabled, data]);
}
