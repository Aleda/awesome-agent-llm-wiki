import { describe, expect, test } from 'vitest';
import { layout3d } from '../src/graph/layout3d';
import { buildGraph } from '../src/graph/build';
import { topicDirections } from '../src/graph/forces3d';
import { synthIndex } from './helpers/synth';

// SPIKE (graph-3d v2): stability rules of the build-time 3D layout.
describe('layout3d', () => {
  const g = buildGraph(synthIndex(240), {});

  test('deterministic, root at origin, topics on a sphere', () => {
    const a = layout3d(g, {});
    expect(JSON.stringify(layout3d(g, {}))).toBe(JSON.stringify(a));
    const root = g.nodes.find((n) => n.root);
    expect(root ? a[root.id] : [0, 0, 0]).toEqual([0, 0, 0]);
    const radii = g.nodes.filter((n) => n.t === 'topic' && !n.root).map((n) => Math.hypot(...a[n.id]));
    expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(2);
    // a real volume, not a pancake: every axis has a comparable spread
    const spread = [0, 1, 2].map((k) => {
      const v = Object.values(a).map((p) => p[k]);
      return Math.max(...v) - Math.min(...v);
    });
    expect(Math.min(...spread) / Math.max(...spread)).toBeGreaterThan(0.5);
  });

  test('identical content => identical output; prev is returned unchanged', () => {
    const a = layout3d(g, {});
    expect(JSON.stringify(layout3d(g, a))).toBe(JSON.stringify(a));
  });

  test('new nodes are placed without moving existing ones much', () => {
    // the same graph minus its last 12 sources (and their edges), then add them back
    const drop = new Set(g.nodes.map((n, i) => [n, i] as const).filter(([n]) => n.t === 'paper' || n.t === 'blog').slice(-12).map(([, i]) => i));
    const keep = g.nodes.map((_, i) => i).filter((i) => !drop.has(i));
    const re = new Map(keep.map((i, j) => [i, j]));
    const small = {
      ...g,
      nodes: keep.map((i) => g.nodes[i]),
      edges: g.edges.filter((e) => re.has(e.a) && re.has(e.b)).map((e) => ({ ...e, a: re.get(e.a)!, b: re.get(e.b)! })),
    };
    const before = layout3d(small, {});
    const after = layout3d(g, before);
    const moves = small.nodes.map((n) => Math.hypot(...[0, 1, 2].map((k) => after[n.id][k] - before[n.id][k])));
    const unmoved = moves.filter((d) => d === 0).length;
    expect(unmoved / moves.length).toBeGreaterThan(0.5);
    expect(Math.max(...moves)).toBeLessThan(200);
  });

  test('topic directions are spread out', () => {
    const d = topicDirections(4);
    for (let i = 0; i < 4; i++)
      for (let j = i + 1; j < 4; j++) {
        const dot = d[i][0] * d[j][0] + d[i][1] * d[j][1] + d[i][2] * d[j][2];
        expect(dot).toBeCloseTo(-1 / 3, 2); // tetrahedron
      }
  });
});
