import { describe, expect, it } from "vitest";
import { beaconLocation, readBeaconParams } from "../../src/lib/beacon-location";

describe("packet analyzer routes", () => {
  it("writes packet identity to the path and preserves filters and observation", () => {
    const params = new URLSearchParams("tab=Packets&hash=715046206bc4a5cb&analyze=1&iata=YOW&observation=2");
    const location = beaconLocation(params);
    expect(location).toEqual({ pathname: "/packets/715046206bc4a5cb/analyze", search: "?iata=YOW&observation=2" });
    expect(Object.fromEntries(readBeaconParams(location))).toEqual(Object.fromEntries(params));
  });
  it("closing the drawer returns to the expanded packet without reopening it on reload", () => {
    const params = readBeaconParams({ pathname: "/packets/aa11/analyze", search: "?q=roof" });
    params.delete("analyze");
    const location = beaconLocation(params, "/packets/aa11/analyze");
    expect(location.pathname).toBe("/");
    expect(readBeaconParams(location).get("hash")).toBe("aa11");
    expect(readBeaconParams(location).has("analyze")).toBe(false);
  });
  it("keeps the active tab when the analyzer is docked beside another view", () => {
    const params = new URLSearchParams("tab=Observers&hash=aa11&analyze=1&observer=abc");
    expect(beaconLocation(params, "/packets/aa11/analyze")).toEqual({ pathname: "/", search: "?tab=Observers&hash=aa11&analyze=1&observer=abc" });
  });
  it("still reads legacy deep links and does not treat arbitrary paths as packet identifiers", () => {
    expect(readBeaconParams({ pathname: "/", search: "?tab=Packets&hash=aa11&analyze=1" }).get("hash")).toBe("aa11");
    expect(readBeaconParams({ pathname: "/packets/invalid/analyze", search: "" }).has("hash")).toBe(false);
  });
});
