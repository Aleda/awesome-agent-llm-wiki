/**
 * SPIKE (spike/graph-3d v2): the one set of 3D force parameters shared by the
 * build-time layout (`layout3d.ts`, Node, d3-force-3d) and the browser's
 * drag physics (`main3d.ts`, the d3-force-3d bundled in 3d-force-graph).
 * Because both sides use exactly these forces on exactly the same edge list,
 * the committed layout is (close to) an equilibrium of the browser simulation:
 * reheating it on drag moves the dragged node's neighbourhood and leaves the
 * rest of the graph where it was.
 *
 * Plain data and arithmetic only, no imports with runtime cost: the browser
 * chunk pulls this in.
 */
import type { PageType } from '../lib/schema';

/** The node fields the forces read. */
export interface FNode {
  id: string;
  t: PageType;
  root?: true;
}
/** A link after d3's forceLink has resolved its endpoints to node objects. */
export interface FLink {
  source: FNode | string;
  target: FNode | string;
}

/** d3 `velocityDecay` (the API value: fraction of velocity lost per tick). */
export const VELOCITY_DECAY = 0.4;
/** Many-body force cut-off, world units. */
export const CHARGE_DISTANCE_MAX = 520;
/** Barnes–Hut accuracy (d3's default, named so both sides agree). */
export const CHARGE_THETA = 0.9;

const SOURCE = new Set<PageType>(['paper', 'blog', 'video', 'podcast']);

type Cls = 'root' | 'topic' | 'concept' | 'source' | 'entity';
function cls(n: FNode): Cls {
  if (n.root) return 'root';
  if (n.t === 'topic') return 'topic';
  if (n.t === 'concept') return 'concept';
  if (n.t === 'entity') return 'entity';
  return SOURCE.has(n.t) ? 'source' : 'entity';
}

const asNode = (x: FNode | string): FNode => x as FNode;

/** Rest length of a link, by the classes of its two ends (order-insensitive). */
export function linkDistance(l: FLink): number {
  const a = cls(asNode(l.source));
  const b = cls(asNode(l.target));
  const has = (c: Cls): boolean => a === c || b === c;
  if (has('root')) return 300;
  if (has('topic')) return has('concept') ? 118 : 150;
  if (has('entity')) return 46;
  if (a === 'concept' && b === 'concept') return 92;
  if (has('concept')) return 62;
  return 70; // source <-> source (explains / responds)
}

/**
 * Link stiffness. d3's default (1 / smaller endpoint degree) except that a
 * link to an entity is scaled down by the entity's degree, so an
 * organisation with hundreds of sources doesn't drag them all into one ball.
 */
export function makeLinkStrength(links: FLink[]): (l: FLink) => number {
  const deg = new Map<string, number>();
  const id = (x: FNode | string): string => (typeof x === 'string' ? x : x.id);
  for (const l of links) {
    deg.set(id(l.source), (deg.get(id(l.source)) ?? 0) + 1);
    deg.set(id(l.target), (deg.get(id(l.target)) ?? 0) + 1);
  }
  return (l) => {
    const s = asNode(l.source);
    const t = asNode(l.target);
    const ds = deg.get(s.id) ?? 1;
    const dt = deg.get(t.id) ?? 1;
    const base = 1 / Math.min(ds, dt);
    const ent = cls(s) === 'entity' ? ds : cls(t) === 'entity' ? dt : 0;
    return ent > 0 ? base * Math.min(1, 1.5 / Math.sqrt(ent)) : base;
  };
}

/** Many-body strength (negative = repulsion), by class. */
export function chargeStrength(n: FNode): number {
  switch (cls(n)) {
    case 'root':
      return -220;
    case 'topic':
      return -160;
    case 'concept':
      return -70;
    case 'source':
      return -30;
    default:
      return -22;
  }
}

/** Radius of the sphere the non-root topics sit on; depends only on the topic count, so adding sources never moves topics. */
export function topicSphereRadius(topicCount: number): number {
  return Math.round(300 * Math.max(1, Math.sqrt(topicCount / 4)));
}

/**
 * `count` well-spread unit directions: a Fibonacci sphere relaxed by a fixed
 * number of repulsion steps (a deterministic Thomson-problem approximation),
 * so 4 topics come out as a tetrahedron, 6 as an octahedron and so on.
 */
export function topicDirections(count: number): [number, number, number][] {
  const pts: [number, number, number][] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = count === 1 ? 0 : 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = i * golden;
    pts.push([r * Math.cos(th), y, r * Math.sin(th)]);
  }
  for (let it = 0; it < 400 && count > 1; it++) {
    const f = pts.map(() => [0, 0, 0]);
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const dx = pts[i][0] - pts[j][0];
        const dy = pts[i][1] - pts[j][1];
        const dz = pts[i][2] - pts[j][2];
        const d2 = dx * dx + dy * dy + dz * dz + 1e-9;
        const s = 1 / (d2 * Math.sqrt(d2));
        f[i][0] += dx * s;
        f[i][1] += dy * s;
        f[i][2] += dz * s;
        f[j][0] -= dx * s;
        f[j][1] -= dy * s;
        f[j][2] -= dz * s;
      }
    }
    for (let i = 0; i < count; i++) {
      const p = pts[i];
      const x = p[0] + f[i][0] * 0.02;
      const y = p[1] + f[i][1] * 0.02;
      const z = p[2] + f[i][2] * 0.02;
      const l = Math.hypot(x, y, z) || 1;
      pts[i] = [x / l, y / l, z / l];
    }
  }
  return pts;
}
