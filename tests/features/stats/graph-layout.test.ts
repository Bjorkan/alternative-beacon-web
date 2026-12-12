import { describe, expect, it } from "vitest";
import { forceLayout, type ForceLayoutInput } from "../../../src/features/stats/graph-layout";


type Edge = [number, number];

function input(count: number, edges: Edge[], over: Partial<ForceLayoutInput> = {}): ForceLayoutInput {
  return {
    count,
    source: Int32Array.from(edges, (e) => e[0]),
    target: Int32Array.from(edges, (e) => e[1]),
    repulsion: 60,
    edgeLength: 40,
    gravity: 0.08,
    friction: 0.2,
    rect: { x: 0, y: 0, width: 1200, height: 600 },
    seed: 1,
    ...over,
  };
}

// two 6-node rings joined by one bridge
const ring = (start: number, n: number): Edge[] => Array.from({ length: n }, (_, i) => [start + i, start + ((i + 1) % n)]);
const EDGES: Edge[] = [...ring(0, 6), ...ring(6, 6), [0, 6]];

const dist = (xy: Float64Array, a: number, b: number) => Math.hypot(xy[2 * a]! - xy[2 * b]!, xy[2 * a + 1]! - xy[2 * b + 1]!);


describe("forceLayout", () => {
  it("places every node at a finite point", () => {
    const xy = forceLayout(input(12, EDGES));
    expect(xy).toHaveLength(24);
    expect([...xy].every(Number.isFinite)).toBe(true);
  });

  it("handles an empty graph and a lone node", () => {
    expect(forceLayout(input(0, []))).toHaveLength(0);
    const one = forceLayout(input(1, []));
    expect([...one].every(Number.isFinite)).toBe(true);
  });

  it("is deterministic for a seed", () => {
    const a = forceLayout(input(12, EDGES, { seed: 7 }));
    expect(forceLayout(input(12, EDGES, { seed: 7 }))).toEqual(a);
    expect(forceLayout(input(12, EDGES, { seed: 8 }))).not.toEqual(a);
  });

  it("keeps connected nodes closer than unconnected ones", () => {
    const xy = forceLayout(input(12, EDGES));
    const linked = new Set(EDGES.map(([a, b]) => `${Math.min(a, b)}|${Math.max(a, b)}`));
    let near = 0, nearN = 0, far = 0, farN = 0;
    for (let a = 0; a < 12; a++)
      for (let b = a + 1; b < 12; b++) {
        if (linked.has(`${a}|${b}`)) { near += dist(xy, a, b); nearN++; }
        else { far += dist(xy, a, b); farN++; }
      }
    expect(near / nearN).toBeLessThan((far / farN) * 0.6);
  });

  it("settles a larger connected mesh without mutating the worker's input arrays", () => {
    const graph = input(600, ring(0, 600));
    const source = [...graph.source], target = [...graph.target];
    const xy = forceLayout(graph);
    expect(xy).toHaveLength(1200);
    expect([...xy].every(Number.isFinite)).toBe(true);
    expect([...graph.source]).toEqual(source);
    expect([...graph.target]).toEqual(target);
  });
});
