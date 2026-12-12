import { useQuery } from "@tanstack/react-query";
import { serverInfoQuery } from "../lib/query-options";
import type { ServerInfo } from "../api/client";
import { ATLAS_LIMIT_FALLBACK, ATLAS_LIMIT_MAX } from "../features/atlas/atlas";
import type { DistanceUnit, TemperatureUnit } from "../lib/units";

export interface Features {
  polling: boolean;
  accounts: "off" | "local" | "portal";
  registration: boolean;
  telemetryRequests: boolean;
  alerts: boolean;
  atlasTelemetry: boolean;
  atlas7d: boolean;
  atlasPoller: boolean;
  sensors: boolean;
  mapTelemetry: boolean;
  alertChannels: { email: boolean; push: boolean };
  // Servers from before the channel switches send no alertChannels and no overview channels.
  alertChannelsSent: boolean;
  portalUrl?: string;
}

const OFF: Features = { polling: false, accounts: "off", registration: false, telemetryRequests: false, alerts: false, atlasTelemetry: false, atlas7d: false, atlasPoller: false, sensors: false, mapTelemetry: false, alertChannels: { email: false, push: false }, alertChannelsSent: false };

// All /info consumers share the same query. Selectors subscribe only to their own slice.
function useInfo() {
  return useQuery(serverInfoQuery());
}

// True only until /info first settles, so a view can tell "not loaded yet" from "accounts off".
export function useFeaturesLoading(): boolean {
  return useInfo().isPending;
}

function selectFeatures(info: ServerInfo): Features {
  const f = info.features;
  if (!f) return OFF;
  return {
    polling: f.polling === true,
    accounts: f.accounts === "local" || f.accounts === "portal" ? f.accounts : "off",
    registration: f.registration === true,
    telemetryRequests: f.telemetryRequests === true,
    alerts: f.alerts === true,
    atlasTelemetry: f.atlasTelemetry === true,
    atlas7d: f.atlas7d === true,
    atlasPoller: f.atlasPoller === true,
    sensors: f.sensors === true,
    mapTelemetry: f.mapTelemetry === true,
    alertChannels: { email: f.alertChannels?.email === true, push: f.alertChannels?.push === true },
    alertChannelsSent: typeof f.alertChannels === "object" && f.alertChannels !== null,
    portalUrl: typeof f.portalUrl === "string" && f.portalUrl !== "" ? f.portalUrl : undefined,
  };
}

export function useFeatures(): Features {
  return useQuery({ ...serverInfoQuery(), select: selectFeatures }).data ?? OFF;
}

function selectAtlasLimit(info: ServerInfo): number {
  const n = info.limits?.atlas;
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= ATLAS_LIMIT_MAX ? n : ATLAS_LIMIT_FALLBACK;
}

// The Atlas card cap from /info, or 12 when an older server does not send one.
export function useAtlasLimit(): number {
  return useQuery({ ...serverInfoQuery(), select: selectAtlasLimit }).data ?? ATLAS_LIMIT_FALLBACK;
}

// The instance's display units from /info; Celsius and metric when absent or unrecognised.
function selectDisplayUnits(info: ServerInfo): { temperature: TemperatureUnit; distance: DistanceUnit } {
  const d = info.display;
  return {
    temperature: d?.temperatureUnit === "f" ? "f" : "c",
    distance: d?.distanceUnit === "imperial" ? "imperial" : "metric",
  };
}

const DEFAULT_UNITS = { temperature: "c", distance: "metric" } as const;
export function useDisplayUnits(): { temperature: TemperatureUnit; distance: DistanceUnit } {
  return useQuery({ ...serverInfoQuery(), select: selectDisplayUnits }).data ?? DEFAULT_UNITS;
}
