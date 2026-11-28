/**
 * SPIKE (spike/graph-3d v2): build-time 3D layout for the homepage graph.
 *
 * Runs d3-force-3d (3 dimensions) over the graph's own edges with the forces
 * in `forces3d.ts` (shared with the browser's drag physics). Root at the
 * origin; non-root topics fixed on a sphere (`topicDirections`, radius by
 * topic count only); everything else free: concepts settle around their
 * topics, sources around their concepts, entities near their sources.
 *
 * Deterministic: seeded LCG for start jitter and d3's jiggle, fixed tick
 * counts, no timers. Stable across builds, same rule as the 2D layout in
 * `build.ts`: a node with a valid previous position is pinned there; only
 * new nodes settle, then the new nodes' (and moved topics') direct
 * neighbours get a short low-alpha pass. No new node and no moved topic ⇒
 * the output equals `prev` exactly, so an unchanged wiki writes a
 * byte-identical positions file. When the topic count changes and topics
 * are re-spread, the existing nodes are first carried along by their
 * topics' displacement (concepts: mean of their topics'; sources: of their
 * concepts'; entities: of their sources').
 *
 * Build-time only (Node). The browser imports `forces3d.ts`, never this.
 */
import { forceSimulation, forceLink, forceManyBody } from 'd3-force-3d';
import { randomLcg } from 'd3-random';
import type { GNode, GraphData } from './build';
import type { PageId } from '../lib/content-index';
import {
  CHARGE_DISTANCE_MAX,
  CHARGE_THETA,
  VELOCITY_DECAY,
  chargeStrength,
  linkDistance,
  makeLinkStrength,
  topicDirections,
  topicSphereRadius,
  type FNode,
} from './forces3d';

export type Pos3 = [number, number, number];
/** A graph node with its 3D position (`x`, `y`, `z` all 3D world coordinates). */
export type GNode3 = GNode & { z: number };
/** What `public/data/graph-3d.json` holds: `GraphData` whose nodes carry 3D positions. */
export type GraphData3 = Omit<GraphData, 'nodes'> & { nodes: GNode3[] };

const SEED = 42;
/** Phase 1: the usual d3 cool-down from alpha 1. */
const SETTLE_TICKS = 300;
/**
 * Phase 2: keep the simulation hot until the layout is at rest under exactly the browser's forces (the rest state
 * does not depend on alpha, only how fast it is reached; weakly linked chains need ~2,000 ticks at the browser's
 * drag heat of 0.3, ~600 at 1). Then a short pass at the drag heat itself.
 */
const HOLD_ALPHA = 1;
const HOLD_TICKS = 700;
const DRAG_ALPHA = 0.3;
const DRAG_TICKS = 200;
/** Neighbours of new nodes / moved topics: a short gentle pass. */
const LOW_ALPHA = 0.1;
const LOW_ALPHA_TICKS = 120;
/** Start-position jitter for new nodes, world units. */
const JITTER = 36;

interface LNode extends FNode {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  fx?: number | null;
  fy?: number | null;
  fz?: number | null;
}
interface LLink {
  source: LNode;
  target: LNode;
}

/** `prev[id]` if it is a 3-array of finite numbers, else undefined (a corrupt entry counts as absent). */
function finite3(prev: Record<PageId, Pos3>, id: PageId): Pos3 | undefined {
  const p: unknown = prev[id];
  if (!Array.isArray(p) || p.length !== 3) return undefined;
  return p.every((v) => Number.isFinite(v)) ? (p as Pos3) : undefined;
}

const SOURCE_T = new Set(['paper', 'blog', 'video', 'podcast']);

/** Positions keyed by node id (keys sorted), integers, for every node of `g`. */
export function layout3d(g: GraphData, prev: Record<PageId, Pos3>): Record<PageId, Pos3> {
  const nodes: LNode[] = g.nodes.map((n) => ({ id: n.id, t: n.t, ...(n.root ? { root: true as const } : {}), x: 0, y: 0, z: 0 }));
  const links: LLink[] = g.edges.map((e) => ({ source: nodes[e.a], target: nodes[e.b] }));
  const nbrs = new Map<LNode, LNode[]>(nodes.map((n) => [n, []]));
  for (const l of links) {
    nbrs.get(l.source)!.push(l.target);
    nbrs.get(l.target)!.push(l.source);
  }
  const rnd = randomLcg(SEED);
  const jitter = (s: number): Pos3 => {
    // Uniform direction, radius s * (0.5..1).
    const u = rnd() * 2 - 1;
    const th = rnd() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    const k = s * (0.5 + rnd() * 0.5);
    return [r * Math.cos(th) * k, u * k, r * Math.sin(th) * k];
  };

  // Fixed: root at the origin, topics on the sphere.
  const fixed = new Set<LNode>();
  const movedDelta = new Map<LNode, Pos3>();
  const moved = new Set<LNode>();
  const topics = nodes.filter((n) => n.t === 'topic' && !n.root);
  const R = topicSphereRadius(topics.length);
  const dirs = topicDirections(topics.length);
  const pin = (n: LNode, p: Pos3): void => {
    [n.x, n.y, n.z] = p;
    n.fx = p[0];
    n.fy = p[1];
    n.fz = p[2];
    fixed.add(n);
  };
  for (const n of nodes) if (n.root) pin(n, [0, 0, 0]);
  topics.forEach((n, i) => {
    const p: Pos3 = [Math.round(dirs[i][0] * R), Math.round(dirs[i][1] * R), Math.round(dirs[i][2] * R)];
    const old = finite3(prev, n.id);
    if (!old || old[0] !== p[0] || old[1] !== p[1] || old[2] !== p[2]) moved.add(n);
    if (old && moved.has(n)) movedDelta.set(n, [p[0] - old[0], p[1] - old[1], p[2] - old[2]]);
    pin(n, p);
  });

  // Existing nodes start where they were.
  const isNew = new Set<LNode>();
  for (const n of nodes) {
    if (fixed.has(n)) continue;
    const p = finite3(prev, n.id);
    if (p) [n.x, n.y, n.z] = p;
    else isNew.add(n);
  }

  // Carry existing nodes along with re-spread topics (read all deltas first, then move).
  if (movedDelta.size > 0) {
    const carried = new Map<LNode, Pos3>(movedDelta);
    const meanOf = (n: LNode, pick: (m: LNode) => boolean): Pos3 | undefined => {
      const ms = nbrs.get(n)!.filter(pick);
      if (!ms.some((m) => carried.has(m))) return undefined;
      const d: Pos3 = [0, 0, 0];
      for (const m of ms) {
        const v = carried.get(m) ?? [0, 0, 0];
        d[0] += v[0] / ms.length;
        d[1] += v[1] / ms.length;
        d[2] += v[2] / ms.length;
      }
      return d;
    };
    const stage = (want: (n: LNode) => boolean, pick: (m: LNode) => boolean): void => {
      const out: [LNode, Pos3][] = [];
      for (const n of nodes) {
        if (fixed.has(n) || isNew.has(n) || !want(n)) continue;
        const d = meanOf(n, pick);
        if (d) out.push([n, d]);
      }
      for (const [n, d] of out) carried.set(n, d);
    };
    stage((n) => n.t === 'concept', (m) => m.t === 'topic' && !m.root);
    stage((n) => SOURCE_T.has(n.t), (m) => m.t === 'concept');
    stage((n) => n.t === 'entity', (m) => SOURCE_T.has(m.t));
    for (const [n, d] of carried) {
      if (fixed.has(n)) continue;
      n.x += d[0];
      n.y += d[1];
      n.z += d[2];
    }
  }

  // New nodes start near their placed neighbours (topics/concepts first), plus jitter.
  const placed = (m: LNode): boolean => fixed.has(m) || !isNew.has(m) || done.has(m);
  const done = new Set<LNode>();
  const place = (n: LNode): void => {
    const ns = nbrs.get(n)!.filter((m) => placed(m) && !m.root);
    const pref = ns.filter((m) => m.t === 'topic' || m.t === 'concept');
    const use = pref.length > 0 ? pref : ns;
    const c: Pos3 = [0, 0, 0];
    for (const m of use) {
      c[0] += m.x / use.length;
      c[1] += m.y / use.length;
      c[2] += m.z / use.length;
    }
    const j = jitter(use.length > 0 ? JITTER : R * 0.5);
    n.x = c[0] + j[0];
    n.y = c[1] + j[1];
    n.z = c[2] + j[2];
    done.add(n);
  };
  const order = (pred: (n: LNode) => boolean): void => {
    for (const n of nodes) if (isNew.has(n) && !done.has(n) && pred(n)) place(n);
  };
  order((n) => n.t === 'concept');
  order((n) => SOURCE_T.has(n.t) && nbrs.get(n)!.some((m) => placed(m) && m.t !== 'entity'));
  order((n) => SOURCE_T.has(n.t));
  order(() => true);

  if (isNew.size > 0 || moved.size > 0) {
    const pinned: LNode[] = [];
    for (const n of nodes) {
      if (fixed.has(n) || isNew.has(n)) continue;
      n.fx = n.x;
      n.fy = n.y;
      n.fz = n.z;
      pinned.push(n);
    }
    const sim = forceSimulation<LNode>(nodes, 3)
      .randomSource(randomLcg(SEED))
      .velocityDecay(VELOCITY_DECAY)
      .force(
        'link',
        forceLink<LNode, LLink>(links)
          .distance((l) => linkDistance(l))
          .strength(makeLinkStrength(links)),
      )
      .force('charge', forceManyBody<LNode>().strength(chargeStrength).distanceMax(CHARGE_DISTANCE_MAX).theta(CHARGE_THETA))
      .stop();
    if (isNew.size > 0) {
      sim.alpha(1).tick(SETTLE_TICKS);
      sim.alpha(HOLD_ALPHA).alphaTarget(HOLD_ALPHA).tick(HOLD_TICKS);
      sim.alpha(DRAG_ALPHA).alphaTarget(DRAG_ALPHA).tick(DRAG_TICKS);
    }
    const changed = new Set<LNode>([...isNew, ...moved]);
    const released = pinned.filter((n) => nbrs.get(n)!.some((m) => changed.has(m)));
    if (released.length > 0) {
      for (const n of released) {
        n.fx = n.fy = n.fz = null;
        n.vx = n.vy = n.vz = 0;
      }
      sim.alphaTarget(0).alpha(LOW_ALPHA).tick(LOW_ALPHA_TICKS);
    }
  }

  const out: Record<PageId, Pos3> = {};
  for (const n of [...nodes].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    out[n.id] = [Math.round(n.x), Math.round(n.y), Math.round(n.z)];
  }
  return out;
}

/** `g` with every node's x/y/z replaced by its 3D position (the browser's `graph-3d.json`). */
export function withPositions3d(g: GraphData, pos: Record<PageId, Pos3>): GraphData3 {
  return {
    ...g,
    nodes: g.nodes.map((n) => {
      const p = pos[n.id];
      return { ...n, x: p[0], y: p[1], z: p[2] };
    }),
  };
}
