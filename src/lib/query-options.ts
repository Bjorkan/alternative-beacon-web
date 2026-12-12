import { queryOptions } from "@tanstack/react-query";
import { getServerInfo, getPacketDetail, getNode, getNodeNeighbors, getNodeObservations, getLatestNodeTelemetry, getScopes } from "../api/client";
import { queryKeys } from "./query-keys";

export const serverInfoQuery = () => queryOptions({
  queryKey: queryKeys.serverInfo(),
  queryFn: () => getServerInfo(),
  staleTime: 60_000,
  retry: false,
  refetchOnWindowFocus: false,
});

export const packetDetailQuery = (hash: string | null) => queryOptions({
  queryKey: queryKeys.packetDetail(hash),
  queryFn: ({ signal }) => getPacketDetail(hash!, signal),
  enabled: !!hash,
  staleTime: 30_000,
});

export const nodeQueryOptions = (id: string) => queryOptions({
  queryKey: queryKeys.node(id),
  queryFn: ({ signal }) => getNode(id, signal),
  staleTime: 30_000,
});

export const nodeNeighborsQuery = (id: string | null) => queryOptions({
  queryKey: queryKeys.nodeNeighbors(id),
  queryFn: ({ signal }) => getNodeNeighbors(id!, signal),
  enabled: !!id,
  staleTime: 30_000,
});

export const nodeObservationsQuery = (id: string) => queryOptions({
  queryKey: queryKeys.nodeObservations(id),
  queryFn: ({ signal }) => getNodeObservations(id, { limit: 50 }, signal),
  staleTime: 30_000,
});

export const mapTelemetryQuery = (region: string, iatas: string[] | undefined) => queryOptions({
  queryKey: queryKeys.mapTelemetry(region),
  queryFn: ({ signal }) => getLatestNodeTelemetry(iatas, signal),
  staleTime: 60_000,
  refetchInterval: 300_000,
});

export const scopesQuery = (region: string, iatas: string[] | undefined) => queryOptions({
  queryKey: queryKeys.scopes(region),
  queryFn: ({ signal }) => getScopes(iatas, signal),
  staleTime: 5 * 60_000,
});
