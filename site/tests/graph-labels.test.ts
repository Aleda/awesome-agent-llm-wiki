/**
 * Polish G5 tests: Obsidian-style label density control. Build-time
 * importance `w`, per-node label fade-in scaled by importance, greedy
 * collision-free placement in importance order with reserved screen rects
 * and a per-area cap, and the placement cache (pans translate, zoom > 2 %
 * or a state change re-places).
 */
import { beforeAll, describe, expect, test } from 'vitest';
import { buildGraph, type GraphData, type GNode } from '../src/graph/build';
import { BAND, L1_AT, LABEL_FADE_SPAN, LEVEL_SCALE, labelFadeAt, nodeLabelAlpha } from '../src/graph/lod';
import { createRenderer, labelCap, LABEL_AREA_PX, type LabelBox, type Renderer, type ViewState } from '../src/graph/render';
import { synthIndex } from './helpers/synth';

/** A 2D context stand-in: no-op drawing, `measureText` = glyph count × the current font's px size (CJK-width worst case). */
function fakeCanvas(): HTMLCanvasElement {
  const state: Record<string | symbol, unknown> = { globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000', font: '10px sans-serif' };
  const ctx = new Proxy(state, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return (...args: unknown[]) => {
        if (prop === 'measureText') {
          const px = Number(/(\d+(?:\.\d+)?)px/.exec(String(target.font))?.[1] ?? 10);
          return { width: [...String(args[0])].length * px };
        }
        if (prop === 'createRadialGradient' || prop === 'createLinearGradient') return { addColorStop: () => undefined };
        return undefined;
      };
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  });
  return { width: 0, height: 0, style: {} as CSSStyleDeclaration, getContext: () => ctx } as unknown as HTMLCanvasElement;
}

interface Rect { x0: number; y0: number; x1: number; y1: number }
const overlap = (a: Rect, b: Rect): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const noOverlaps = (boxes: LabelBox[]): void => {
  for (let p = 0; p < boxes.length; p++)
    for (let q = p + 1; q < boxes.length; q++) expect(overlap(boxes[p], boxes[q]), `${boxes[p].id} vs ${boxes[q].id}`).toBe(false);
};

const W = 1440;
const H = 900;

let big: GraphData;
let degree: Map<string, number>;
beforeAll(() => {
  big = buildGraph(synthIndex(2000), {});
  degree = new Map();
  for (const e of big.edges) {
    for (const i of [e.a, e.b]) degree.set(big.nodes[i].id, (degree.get(big.nodes[i].id) ?? 0) + 1);
  }
});

const all = (over: Partial<ViewState> = {}): ViewState => ({ visible: new Set(big.nodes.map((n) => n.id)), reducedMotion: true, time: 1000, ...over });
const root = (): GNode => big.nodes.find((n) => n.root)!;
/** Camera at zoom `k` centred on world point (cx, cy) of a W × H view. */
const camOn = (cx: number, cy: number, k: number) => ({ x: cx - W / 2 / k, y: cy - H / 2 / k, k });
function renderer(g: GraphData = big, w = W, h = H): Renderer {
  const r = createRenderer(fakeCanvas(), g);
  r.resize(w, h, 1);
  return r;
}

describe('importance `w` (build time)', () => {
  test('root above every topic, topics above every concept', () => {
    const w = (n: GNode) => n.w ?? 0;
    const topics = big.nodes.filter((n) => n.t === 'topic' && !n.root);
    const concepts = big.nodes.filter((n) => n.t === 'concept');
    expect(Math.min(...topics.map(w))).toBeLessThan(w(root()));
    expect(Math.min(...topics.map(w))).toBeGreaterThan(Math.max(...concepts.map(w)));
  });

  test('concepts rank by degree + source count; sources by degree', () => {
    for (const n of big.nodes) {
      if (n.t === 'concept') {
        // synthIndex: every non part-of edge into a concept comes from a distinct source.
        const sources = big.edges.filter((e) => big.nodes[e.b].id === n.id && ['paper', 'blog', 'video', 'podcast'].includes(big.nodes[e.a].t)).length;
        expect(n.w, n.id).toBe(degree.get(n.id)! + sources);
      } else if (['paper', 'blog', 'video', 'podcast'].includes(n.t)) {
        expect(n.w, n.id).toBe(degree.get(n.id));
      }
    }
  });

  test('`w` is an integer, omitted when 0', () => {
    const g = buildGraph(
      { pages: { 'wiki/concepts/lonely': { id: 'wiki/concepts/lonely', type: 'concept', title: '孤立', summary: '', topics: [], by: [], insights: [], status: 'emerging' } }, edges: [], backlinks: {}, redirects: {} },
      {},
    );
    expect('w' in g.nodes[0]).toBe(false);
    for (const n of big.nodes) if (n.w !== undefined) expect(Number.isInteger(n.w) && n.w > 0).toBe(true);
  });
});

describe('per-node label fade-in (lod)', () => {
  test('more important nodes fade in at lower zoom; q = 0 keeps the L1 threshold', () => {
    expect(labelFadeAt(0)).toBe(L1_AT);
    expect(labelFadeAt(1)).toBeCloseTo(L1_AT * (1 - LABEL_FADE_SPAN));
    let prev = Infinity;
    for (let q = 0; q <= 1; q += 0.1) {
      expect(labelFadeAt(q)).toBeLessThan(prev);
      prev = labelFadeAt(q);
    }
    expect(nodeLabelAlpha(1, 0.5)).toBeGreaterThan(nodeLabelAlpha(0, 0.5));
  });

  test('no concept label at the L0 zoom, every label fully in at the L1 zoom', () => {
    for (let q = 0; q <= 1; q += 0.05) {
      expect(nodeLabelAlpha(q, LEVEL_SCALE[0])).toBe(0);
      expect(nodeLabelAlpha(q, LEVEL_SCALE[1])).toBe(1);
      expect(labelFadeAt(q) * (1 - BAND)).toBeGreaterThan(LEVEL_SCALE[0]);
    }
  });

  test('in the L0→L1 crossfade the most important concepts are labelled before the least important', () => {
    const r = renderer();
    const g = root();
    r.draw(camOn(g.x, g.y, 0.47), all());
    const labelled = new Set(r.labelBoxes().map((b) => b.id));
    const concepts = big.nodes.filter((n) => n.t === 'concept');
    const wMin = Math.min(...concepts.map((n) => n.w!));
    const wMax = Math.max(...concepts.map((n) => n.w!));
    expect(wMax).toBeGreaterThan(wMin);
    expect(concepts.filter((n) => n.w === wMin).some((n) => labelled.has(n.id))).toBe(false);
    expect(concepts.filter((n) => n.w === wMax).some((n) => labelled.has(n.id))).toBe(true);
  });
});

describe('greedy placement at L1 on 1440×900, synthIndex(2000)', () => {
  test('cap is one label per 9,000 px²', () => {
    expect(LABEL_AREA_PX).toBe(9000);
    expect(labelCap(W, H)).toBe(Math.floor((W * H) / 9000));
    expect(labelCap(375, 667)).toBe(Math.floor((375 * 667) / 9000));
  });

  test('no two drawn label boxes overlap, and their count is within the cap (several views, with drift)', () => {
    const g = root();
    const topics = big.nodes.filter((n) => n.t === 'topic' && !n.root);
    for (const [cx, cy] of [[g.x, g.y], [topics[0].x, topics[0].y], [topics[4].x, topics[4].y]]) {
      for (const k of [LEVEL_SCALE[1], 0.75, 1.4]) {
        const r = renderer();
        for (const time of [1000, 4321, 9876]) {
          r.draw(camOn(cx, cy, k), all({ reducedMotion: false, time }));
          const boxes = r.labelBoxes();
          // Root view at k = 1.4 has only 8 topic/concept nodes on screen; the others 20–68.
          expect(boxes.length, `labels at k=${k}`).toBeGreaterThanOrEqual(5);
          expect(boxes.length).toBeLessThanOrEqual(labelCap(W, H));
          noOverlaps(boxes);
        }
      }
    }
  });

  test('a colliding pair keeps the more important label', () => {
    const r = renderer();
    const t = big.nodes.find((n) => n.t === 'topic' && !n.root)!;
    r.draw(camOn(t.x, t.y, 1), all());
    const shown = new Set(r.labelBoxes().map((b) => b.id));
    expect(shown.has(t.id)).toBe(true);
    // The topic outranks every concept, so the topic label is never the one dropped.
    for (const n of big.nodes.filter((x) => x.t === 'topic')) {
      const [sx, sy] = [(n.x - (t.x - W / 2)), (n.y - (t.y - H / 2))];
      if (sx > 200 && sx < W - 200 && sy > 100 && sy < H - 120) expect(shown.has(n.id), n.id).toBe(true);
    }
  });

  test('labels never intersect a reserved rect (side panel, top bar)', () => {
    const g = root();
    const cam = camOn(g.x, g.y, 1);
    const panel = { x0: W - 16 - 340, y0: 68, x1: W - 16, y1: H - 16 };
    const bar = { x0: 0, y0: 0, x1: W, y1: 52 };
    const free = renderer();
    free.draw(cam, all());
    // Without the reservation some labels do fall there, so the test bites.
    expect(free.labelBoxes().some((b) => overlap(b, panel))).toBe(true);
    const r = renderer();
    for (const time of [1000, 2000]) {
      r.draw(cam, all({ reserved: [bar, panel], reducedMotion: false, time }));
      const boxes = r.labelBoxes();
      expect(boxes.length).toBeGreaterThan(10);
      for (const b of boxes) {
        expect(overlap(b, panel), `${b.id} under panel`).toBe(false);
        expect(overlap(b, bar), `${b.id} under bar`).toBe(false);
      }
      noOverlaps(boxes);
    }
  });

  test('a pan that slides labels under the panel hides them without a re-place', () => {
    const g = root();
    const panel = { x0: W - 356, y0: 68, x1: W - 16, y1: H - 16 };
    const r = renderer();
    const cam = camOn(g.x, g.y, 1);
    r.draw(cam, all({ reserved: [panel] }));
    const before = r.labelStats().placements;
    r.draw({ ...cam, x: cam.x - 60 }, all({ reserved: [panel] }));
    expect(r.labelStats().placements).toBe(before);
    for (const b of r.labelBoxes()) expect(overlap(b, panel), b.id).toBe(false);
  });
});

describe('placement cache', () => {
  test('a pure pan translates the cached placement (no re-place); boxes move by the pan', () => {
    const g = root();
    const r = renderer();
    const cam = camOn(g.x, g.y, 1);
    r.draw(cam, all());
    const n0 = r.labelStats().placements;
    const before = new Map(r.labelBoxes().map((b) => [b.id, b]));
    r.draw({ ...cam, x: cam.x + 30, y: cam.y - 20 }, all());
    expect(r.labelStats().placements).toBe(n0);
    const after = r.labelBoxes();
    expect(after.length).toBeGreaterThan(10);
    for (const b of after) {
      const p = before.get(b.id);
      if (!p) continue; // a label that only came into view after the pan
      expect(b.x0).toBeCloseTo(p.x0 - 30);
      expect(b.y0).toBeCloseTo(p.y0 + 20);
    }
  });

  test('zoom within 2 % keeps the placement; beyond 2 % re-places', () => {
    const g = root();
    const r = renderer();
    r.draw(camOn(g.x, g.y, 1), all());
    const n0 = r.labelStats().placements;
    r.draw(camOn(g.x, g.y, 1.015), all());
    r.draw(camOn(g.x, g.y, 0.985), all());
    expect(r.labelStats().placements).toBe(n0);
    r.draw(camOn(g.x, g.y, 1.03), all());
    expect(r.labelStats().placements).toBe(n0 + 1);
  });

  test('hover, focus, visible set, reserved rects and resize each re-place once', () => {
    const g = root();
    const r = renderer();
    const cam = camOn(g.x, g.y, 1);
    const concept = big.nodes.find((n) => n.t === 'concept')!;
    const base = all();
    r.draw(cam, base);
    let n = r.labelStats().placements;
    const step = (st: ViewState, label: string) => {
      r.draw(cam, st);
      expect(r.labelStats().placements, label).toBe(++n);
      r.draw(cam, { ...st, time: (st.time ?? 0) + 16 });
      expect(r.labelStats().placements, `${label}, next frame`).toBe(n);
    };
    step(all({ hover: concept.id, neighbors: new Set() }), 'hover');
    step(all({ focus: concept.id }), 'focus');
    step(all({ visible: new Set(big.nodes.filter((x) => x.t !== 'paper').map((x) => x.id)) }), 'visible');
    step(all({ reserved: [{ x0: 0, y0: 0, x1: W, y1: 52 }] }), 'reserved');
    r.resize(1200, 800, 1);
    step(all({ reserved: [{ x0: 0, y0: 0, x1: W, y1: 52 }] }), 'resize');
  });
});

describe('hover and focus', () => {
  test('while hovering, only the hovered node and its neighbours are labelled', () => {
    const t = big.nodes.find((n) => n.t === 'topic' && !n.root)!;
    const ti = big.nodes.indexOf(t);
    const nb = new Set(big.edges.filter((e) => e.a === ti || e.b === ti).map((e) => big.nodes[e.a === ti ? e.b : e.a].id));
    const r = renderer();
    r.draw(camOn(t.x, t.y, 1), all({ hover: t.id, neighbors: nb }));
    const ids = r.labelBoxes().map((b) => b.id);
    expect(ids).toContain(t.id);
    expect(ids.filter((id) => id !== t.id).length).toBeGreaterThan(3);
    for (const id of ids) expect(id === t.id || nb.has(id), id).toBe(true);
  });

  test('the hovered node is labelled first: it wins a collision with a more important label', () => {
    const t = big.nodes.find((n) => n.t === 'topic' && !n.root)!;
    const cam = camOn(t.x, t.y, 1);
    const victim = big.nodes.find((n) => n.t === 'concept')!;
    // Move a concept onto the topic so their labels (both just below the centre) must collide.
    const g: GraphData = { ...big, nodes: big.nodes.map((n) => (n.id === victim.id ? { ...n, x: t.x + 4, y: t.y } : n)) };
    const r = renderer(g);
    const vis = new Set([t.id, victim.id]);
    r.draw(cam, { visible: vis, reducedMotion: true, time: 0 });
    expect(r.labelBoxes().map((b) => b.id)).toEqual([t.id]);
    r.draw(cam, { visible: vis, reducedMotion: true, time: 0, hover: victim.id, neighbors: new Set([t.id]) });
    expect(r.labelBoxes().map((b) => b.id)).toContain(victim.id);
    r.draw(cam, { visible: vis, reducedMotion: true, time: 0, focus: victim.id });
    expect(r.labelBoxes().map((b) => b.id)).toContain(victim.id);
  });
});
