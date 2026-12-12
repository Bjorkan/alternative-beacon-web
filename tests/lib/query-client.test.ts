import { describe, expect, it } from "vitest";
import { createQueryClient } from "../../src/lib/query-client";
import { queryKeys } from "../../src/lib/query-keys";

describe("shared TanStack policy", () => {
  it("keeps live writers compatible with existing cache keys", () => {
    const client = createQueryClient();
    client.setQueryData(queryKeys.mapNodes("YOW"), ["node"]);
    expect(client.getQueryData(["map-nodes", "YOW"])).toEqual(["node"]);
    expect(queryKeys.packets("YOW", null)).toEqual(["packets", "YOW"]);
    expect(queryKeys.packetDetail("AA")).toEqual(["packet-detail", "AA"]);
    client.clear();
  });

  it("bounds recovery and packet detail retention without changing normal cache lifetime", () => {
    const client = createQueryClient();
    expect(client.getQueryDefaults(queryKeys.packetDetail("AA")).gcTime).toBe(60_000);
    expect(client.getQueryDefaults(queryKeys.packetRecovery("YOW", null)).gcTime).toBe(0);
    expect(client.getDefaultOptions().queries?.gcTime).toBe(300_000);
    expect(client.getDefaultOptions().mutations?.retry).toBe(false);
    client.clear();
  });
});
