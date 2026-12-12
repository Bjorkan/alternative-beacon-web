import { QueryClient } from "@tanstack/react-query";
import { queryRetryDefaults } from "../api/rate-limit";

// One policy for the browser client. Live/paged datasets still own their explicit freshness rules.
export function createQueryClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { ...queryRetryDefaults, staleTime: 15_000, gcTime: 5 * 60_000, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
  // Large packet details are cheap to reload when revisited and expensive to retain indefinitely.
  client.setQueryDefaults(["packet-detail"], { gcTime: 60_000 });
  client.setQueryDefaults(["packet-recovery"], { gcTime: 0, retry: false });
  // Account state must never be persisted or retained longer than its owning session.
  // Existing session transition cleanup remains authoritative.
  return client;
}

export const queryClient = createQueryClient();
