import {
  NODE_ICON_UNKNOWN,
  nodeIconId,
  NODE_TYPE_NAMES,
  CLUSTER_ICON_ID,
  CLUSTER_ICON_IDS,
  CLUSTER_BUCKETS,
  PACKET_FLOW_COLOR,
  LIT_RING_RADIUS,
  LIT_RING_WIDTH,
  litIconId,
} from "./types";

// Marker icons: per-type SVG + cluster hexagon, recolored and rasterized to maplibre images (unknown
// type = canvas ring). Async, so provided lazily via the missing-image resolver in useMapNodes; re-colors on theme.

// One consistent, functional glyph set on both basemaps.
const WIREFRAME = import.meta.glob("./markers/wireframe/*.svg", {
  query: "?raw", import: "default", eager: true,
}) as Record<string, string>;

function svgText(type: string, variant: "" | "observer" | "poller"): string | undefined {
  return WIREFRAME[`./markers/wireframe/${type}${variant ? `-${variant}` : ""}.svg`];
}

// Per-type node color (theme palette var + hard fallback). Drives the glyph via the SVG's currentColor.
// The nodes list and panel chips (components/NodeChips.tsx TYPE_CLASSES) use these colours; keep them in step.
const NODE_TYPE_COLOR: Record<string, { colorVar: string; fallback: string }> = {
  companion: { colorVar: "--palette-primary", fallback: "#4B9D73" },
  repeater: { colorVar: "--palette-secondary", fallback: "#A78BFA" },
  room_server: { colorVar: "--palette-green", fallback: "#22C55E" },
  sensor: { colorVar: "--palette-warn", fallback: "#EAB308" },
};

export function nodeTypeColor(typeName: string): string {
  const c = NODE_TYPE_COLOR[typeName];
  if (!c) return "#73737B";
  return getComputedStyle(document.documentElement).getPropertyValue(c.colorVar).trim() || c.fallback;
}

// Observer is a ROLE pip layered on any type; keep a fixed accent so it reads consistently and
// contrasts the (theme-tinted) node color.
const OBSERVER_COLOR = "#c79bff";
// Poller pip (pulse) replaces the observer eye on observers with a stored polling claim.
const POLLER_COLOR = "#ffb454";

// Opaque neutral backing makes glyphs legible over busy map tiles.
const markerBacking = (isDark: boolean) => isDark ? "#17191C" : "#FFFFFF";
const RING_R = 29; // outer ring radius in the (padded) 88-unit viewBox

// The application theme and basemap can be independently selected. Adjust glyph lightness
// only if necessary for a readable 4.5:1 contrast against the marker backing.
export function readableMarkerColor(color: string, isDark: boolean): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  const rgb = color.slice(1).match(/../g)!.map((part) => parseInt(part, 16));
  const luminance = (channels: number[]) => channels.reduce((sum, channel, i) => {
    const v = channel / 255;
    return sum + (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]!;
  }, 0);
  const bg = luminance(isDark ? [23, 25, 28] : [255, 255, 255]);
  for (let step = 0; step <= 20; step++) {
    const mixed = rgb.map((v) => Math.round(v + ((isDark ? 255 : 0) - v) * step / 20));
    const fg = luminance(mixed);
    if ((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05) >= 4.5) {
      return "#" + mixed.map((v) => v.toString(16).padStart(2, "0")).join("");
    }
  }
  return isDark ? "#ffffff" : "#000000";
}

export const nodeObserverIconId = (type: string): string => `${nodeIconId(type)}-observer`;
export const nodePollerIconId = (type: string): string => `${nodeIconId(type)}-poller`;

// Selection ring as a SYMBOL (not a circle) so it can ride onto a spiderfied leaf — see
// syncLeafSelectionRing in useMapNodes.
export const SELECTION_RING_ICON_ID = "node-selection-ring";

// Every image id the map layers reference, so they can be provided up front (one per cluster density).
export const MAP_ICON_IDS: string[] = [
  ...NODE_TYPE_NAMES.flatMap((t) => [nodeIconId(t), nodeObserverIconId(t), nodePollerIconId(t), litIconId(t)]),
  NODE_ICON_UNKNOWN,
  ...CLUSTER_ICON_IDS,
  SELECTION_RING_ICON_ID,
];

const ICON_SIZE = 24; // logical px for the canvas-drawn ring
const MARKER_SIZE = 36; // logical px for SVG glyphs incl. glow padding (64 glyph in an 88 padded box)
const CLUSTER_SIZE = 48; // logical px for circular cluster markers


// Render at ~2x device pixel ratio (capped): resolution headroom so icons stay crisp at icon-size 1,
// under the cluster layer's up-to-1.5x scaling, under sub-pixel placement, and across DPR changes.
function currentScale(): number {
  return Math.min(6, 2 * Math.ceil(window.devicePixelRatio || 1));
}

// Recolor and pad glyphs for the role pip; strip decorative shadow filters.
function styleSvg(
  svg: string,
  nodeColor: string,
  box: { base: number; padded: number } = { base: 64, padded: 88 },
): string {
  const pad = (box.padded - box.base) / 2;
  return svg
    .replace(/var\(--node-color,\s*#[0-9a-fA-F]{3,8}\)/g, nodeColor)
    .replace(/var\(--observer-color,\s*#[0-9a-fA-F]{3,8}\)/g, OBSERVER_COLOR)
    .replace(/var\(--poller-color,\s*#[0-9a-fA-F]{3,8}\)/g, POLLER_COLOR)
    .replace(`viewBox="0 0 ${box.base} ${box.base}"`, `viewBox="${-pad} ${-pad} ${box.padded} ${box.padded}"`)
    .replace(`width="${box.base}" height="${box.base}"`, `width="${box.padded}" height="${box.padded}"`)
    .replace(/filter:drop-shadow\([^;]+\);?/g, "");
}

// Live Map: solid type glyph and a functional orange ring, without a glow.
export function litIconSvg(glyphSvg: string, color: string): string {
  const unit = (px: number) => (px * 88) / MARKER_SIZE;
  const glyph = (glyphSvg.match(/<g [^>]*stroke="currentColor"[^>]*>[\s\S]*?<\/g>/)?.[0] ?? "").replaceAll(
    "currentColor",
    color,
  );
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 88 88" width="88" height="88">` +
    `<circle cx="32" cy="32" r="${unit(LIT_RING_RADIUS)}" fill="none" stroke="${PACKET_FLOW_COLOR}" stroke-width="${unit(LIT_RING_WIDTH)}"/>` +
    `<circle cx="32" cy="32" r="29" fill="#17191C" stroke="${color}" stroke-width="2"/>` +
    glyph +
    `</svg>`
  );
}

async function rasterizeSvg(
  svg: string,
  scale: number,
  logicalSize: number = MARKER_SIZE,
  backing?: string,
): Promise<ImageData> {
  const px = Math.round(logicalSize * scale);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("svg image load failed"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext("2d")!;
    if (backing) {
      // solid disc behind the glyph, sized to the outer ring (88-unit padded viewBox is centered)
      ctx.beginPath();
      ctx.arc(px / 2, px / 2, (RING_R / 88) * px, 0, Math.PI * 2);
      ctx.fillStyle = backing;
      ctx.fill();
    }
    ctx.drawImage(img, 0, 0, px, px);
    return ctx.getImageData(0, 0, px, px);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Canvas-drawn ring for unknown device types (no glyph in the set).
function drawRing(color: string, scale: number): ImageData {
  const size = ICON_SIZE * scale;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(1, size * 0.08) * 1.5;
  ctx.strokeStyle = color;
  ctx.stroke();
  return ctx.getImageData(0, 0, size, size);
}

// Selection ring icon — matches the unclustered ring (r=13, 2.5px stroke, 0.95 opacity) but as an
// image so it can ride the symbol pipeline onto a spiderfied leaf. Centered in a 32-unit box.
const SELECTION_RING_SIZE = 32; // logical px box
function drawSelectionRing(color: string, scale: number): ImageData {
  const size = SELECTION_RING_SIZE * scale;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 13 * scale, 0, Math.PI * 2);
  ctx.lineWidth = 2.5 * scale;
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.95;
  ctx.stroke();
  return ctx.getImageData(0, 0, size, size);
}

// Count and size encode density; a flat circle is easier to scan than a glowing gauge.
export function clusterSvg(radius: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" width="72" height="72" role="img" aria-label="cluster"><circle cx="36" cy="36" r="${radius}" fill="#24372D" stroke="#4B9D73" stroke-width="2.5"/></svg>`;
}

export interface RasterIcon {
  data: ImageData;
  pixelRatio: number;
}

// Produce the maplibre image for one icon id, themed for the current palette + basemap. Returns
// null for unrecognized ids.
export async function rasterizeNodeIcon(id: string, isDark: boolean): Promise<RasterIcon | null> {
  const scale = currentScale();
  const styles = getComputedStyle(document.documentElement);

  // Cluster circle: look up its density radius. Checked before
  // the generic node- arm so cluster ids never fall into the per-type glyph path.
  if (id.startsWith(CLUSTER_ICON_ID)) {
    const bucket = CLUSTER_BUCKETS.find((b) => b.id === id);
    if (!bucket) return null;
    const svg = clusterSvg(bucket.radius);
    const data = await rasterizeSvg(svg, scale, CLUSTER_SIZE);
    return { data, pixelRatio: scale };
  }
  if (id === NODE_ICON_UNKNOWN) {
    const muted = styles.getPropertyValue("--palette-text-muted").trim() || "#73737B";
    return { data: drawRing(muted, scale), pixelRatio: scale };
  }
  if (id === SELECTION_RING_ICON_ID) {
    const primary = readableMarkerColor(styles.getPropertyValue("--palette-primary").trim() || "#4B9D73", isDark);
    return { data: drawSelectionRing(primary, scale), pixelRatio: scale };
  }

  // Lit icons look the same on every basemap.
  const LIT_PREFIX = litIconId("");
  if (id.startsWith(LIT_PREFIX)) {
    const type = id.slice(LIT_PREFIX.length);
    const glyph = svgText(type, "");
    if (!NODE_TYPE_COLOR[type] || !glyph) return null;
    const data = await rasterizeSvg(litIconSvg(glyph, readableMarkerColor(nodeTypeColor(type), true)), scale, MARKER_SIZE);
    return { data, pixelRatio: scale };
  }

  const svg = nodeIconSvg(id, isDark);
  if (!svg) return null;
  // Use the same flat glyph on both basemaps, with a neutral opaque backing.
  const backing = markerBacking(isDark);
  const data = await rasterizeSvg(svg, scale, MARKER_SIZE, backing);
  return { data, pixelRatio: scale };
}

// The themed glyph SVG for a plain, -observer or -poller node icon id; null for any other id.
export function nodeIconSvg(id: string, isDark: boolean): string | null {
  const PREFIX = "node-";
  if (!id.startsWith(PREFIX)) return null;
  const variant = id.endsWith("-poller") ? "poller" : id.endsWith("-observer") ? "observer" : "";
  const type = id.slice(PREFIX.length).replace(/-(observer|poller)$/, "");
  const color = NODE_TYPE_COLOR[type];
  const svg = svgText(type, variant);
  if (!color || !svg) return null;
  const nodeColor = getComputedStyle(document.documentElement).getPropertyValue(color.colorVar).trim() || color.fallback;
  return styleSvg(svg, readableMarkerColor(nodeColor, isDark));
}
