import type { PacketServerFilter } from "../features/packets/types";

// Preserve existing cache identities so readers, realtime writers and tests share the same entries.
export const queryKeys = {
  serverInfo: () => ["server-info"] as const,
  packetRegion: (region: string) => ["packets", region] as const,
  packets: (region: string, filter: PacketServerFilter | null) =>
    filter ? ["packets", region, filter] as const : ["packets", region] as const,
  packetRecovery: (region: string, filter: PacketServerFilter | null) => ["packet-recovery", region, filter] as const,
  packetDetail: (hash: string | null) => ["packet-detail", hash] as const,
  node: (id: string) => ["node", id] as const,
  nodeNeighbors: (id: string | null) => ["node-neighbors", id] as const,
  nodeObservations: (id: string) => ["node-observations", id] as const,
  mapNodes: (region: string) => ["map-nodes", region] as const,
  mapTelemetry: (region: string) => ["map-telemetry", region] as const,
  scopes: (region: string) => ["scopes", region] as const,
};
