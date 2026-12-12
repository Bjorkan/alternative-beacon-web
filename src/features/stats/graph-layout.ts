import { forceLayout as settleNetwork } from "@tanstack/charts/network/force";

export interface ForceLayoutInput {
  count: number; // nodes
  source: Int32Array; // edge i joins nodes source[i] and target[i]
  target: Int32Array;
  repulsion: number;
  edgeLength: number;
  gravity: number;
  friction: number; // starting value; cools by 0.992 a step and stops below 0.01, as in ECharts
  rect: { x: number; y: number; width: number; height: number }; // random start box; gravity pulls to its centre
  seed: number;
}

// mulberry32: small, fast and good enough to scatter the start positions
export function seededRandom(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Retain the cancellable worker transport and seeded starting positions. Charts owns physics.
export function forceLayout({ count, source, target, repulsion, edgeLength, gravity, rect, seed }: ForceLayoutInput): Float64Array {
  if (!count) return new Float64Array();
  const random = seededRandom(seed);
  const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2;
  const nodes = Array.from({ length: count }, (_, id) => ({ id, x: cx + (random() - 0.5) * rect.width, y: cy + (random() - 0.5) * rect.height }));
  const links = Array.from(source, (from, i) => ({ from, to: target[i]! }));
  const graph = settleNetwork(nodes, links, {
    nodeKey: "id", source: "from", target: "to", iterations: 300,
    forces: [
      { type: "link", distance: edgeLength, strength: 0.8 },
      { type: "manyBody", strength: -repulsion },
      { type: "center", x: cx, y: cy },
      { type: "collide", radius: 8 },
      { type: "x", x: cx, strength: gravity * 0.2 },
      { type: "y", y: cy, strength: gravity * 0.2 },
    ],
  });
  return Float64Array.from(graph.nodes.flatMap((node) => [node.x, node.y]));
}
