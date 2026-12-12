import { useQuery } from "@tanstack/react-query";
import { packetDetailQuery } from "../../lib/query-options";

// Expanded rows, analyzer and overlay use the same cancellable query configuration.
export function usePacketDetail(hash: string | null) {
  return useQuery(packetDetailQuery(hash));
}
