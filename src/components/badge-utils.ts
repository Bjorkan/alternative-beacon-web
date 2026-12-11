import type { CopyState } from "../hooks/useCopyToClipboard";

// Semantic text colors. Labels are not interactive controls and do not need a button-shaped fill.

export type BadgeVariant = "advert" | "text" | "trace" | "ack" | "group" | "request" | "default" | "live" | "stale" | "offline";

export const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  advert: "text-green",
  text: "text-primary",
  trace: "text-warn",
  ack: "text-text-muted",
  group: "text-secondary",
  request: "text-warn",
  default: "text-text-muted",
  live: "text-green",
  stale: "text-warn",
  offline: "text-danger",
};

// Copy-button text color reflects the actual operation result.
export const COPY_STATE_VARIANT: Record<CopyState, BadgeVariant> = { idle: "text", copied: "live", failed: "offline" };

// maps MeshCore payload type codes to badge variants

const PAYLOAD_TYPE_TO_VARIANT: Record<number, BadgeVariant> = {
  0x00: "request",
  0x01: "request",
  0x02: "text",
  0x03: "ack",
  0x04: "advert",
  0x05: "group",
  0x06: "group",
  0x07: "request",
  0x08: "default",
  0x09: "trace",
  0x0a: "default",
  0x0f: "default",
};

export function payloadTypeVariant(payloadType: number): BadgeVariant {
  return PAYLOAD_TYPE_TO_VARIANT[payloadType] ?? "default";
}
