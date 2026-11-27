/**
 * Polish G4 tests: any number of topics on the ring. The ring radius grows
 * with the topic count (`ringRadius`), ships in graph.json as `ring`, and
 * `initialCamera` fits it. Coordinator ruling (option A): topic droplets +
 * labels never overlap at the L0 reference zoom k = 0.35 (camera centred
 * on the ring, panning allowed); droplets never overlap at the initial
 * camera; label-vs-label at the zoomed-out initial camera is G5's job.
 */
import { describe, expect, test } from 'vitest';
import { buildGraph, ringRadius, topicLabelGapWorld, type GraphData } from '../src/graph/build';
import type { Edge, GeneratedIndex, PageInfo } from '../src/lib/content-index';
import { initialCamera, K_MIN, TOPIC_RING, worldToScreen, zoomAt, zoomFloor, type Camera } from '../src/graph/camera';
import { FULL_FLOOR_K, LEVEL_SCALE, isRootNode, screenRadius } from '../src/graph/lod';
import { createRenderer } from '../src/graph/render';

const TOP = 52;
const VIEWS = [
  { w: 1440, h: 900 },
  { w: 375, h: 667 },
] as const;
const COUNTS = [4, 8, 16] as const;
/** A 12-character CJK topic title: the widest "~12-char" label (18 px per glyph at 600 18px). */
const TITLE12 = '上下文工程与长期记忆管理';

/** Root + `n` topics (12-char CJK titles), one concept per topic; `withConcept(i)` = false skips topic i's concept. */
function topicsIndex(n: number, withConcept: (i: number) => boolean = () => true): GeneratedIndex {
  const pages: Record<string, PageInfo> = {};
  const edges: Edge[] = [];
  const page = (id: string, over: Partial<PageInfo>): PageInfo => ({ id, type: 'topic', title: id, summary: '概要', topics: [], by: [], insights: [], ...over });
  pages['wiki/topics/root'] = page('wiki/topics/root', { title: 'Agent', root: true, order: 0 });
  for (let i = 0; i < n; i++) {
    const slug = `t${String(i).padStart(2, '0')}`;
    pages[`wiki/topics/${slug}`] = page(`wiki/topics/${slug}`, { title: TITLE12, order: i + 1 });
    if (!withConcept(i)) continue;
    const cid = `wiki/concepts/c${slug}`;
    pages[cid] = page(cid, { type: 'concept', title: `概念${slug}`, topics: [slug], status: 'emerging' });
    edges.push({ from: cid, to: `wiki/topics/${slug}`, rel: 'part-of' });
  }
  const backlinks: Record<string, Edge[]> = {};
  for (const e of edges) (backlinks[e.to] ??= []).push(e);
  return { pages, edges, backlinks, redirects: {} };
}

/** `topicsIndex(n)` built, with every topic carrying a 3-digit "N 份素材" line so label boxes have both lines. */
function ringGraph(n: number): GraphData {
  const g = buildGraph(topicsIndex(n), {});
  for (const node of g.nodes) if (node.t === 'topic') node.n = 123;
  return g;
}

/** Glyph width as a fraction of the font px: 1 for every glyph (CJK-width worst case), or `em` for ASCII (Chromium system-ui 600 18px "Continual Learning" measures 158 px = 0.49 em per glyph). */
const CJK_WIDTH = (): number => 1;
const latinWidth = (em: number) => (ch: string): number => (ch.charCodeAt(0) < 128 ? em : 1);

/** A 2D context stand-in: no-op drawing, `measureText` = Σ glyph width × the current font's px size (CJK-width worst case by default). */
function fakeCanvas(glyph: (ch: string) => number = CJK_WIDTH): HTMLCanvasElement {
  const state: Record<string | symbol, unknown> = { globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000', font: '10px sans-serif' };
  const ctx = new Proxy(state, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return (...args: unknown[]) => {
        if (prop === 'measureText') {
          const px = Number(/(\d+(?:\.\d+)?)px/.exec(String(target.font))?.[1] ?? 10);
          return { width: [...String(args[0])].reduce((s, ch) => s + glyph(ch), 0) * px };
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

interface Box { id: string; x0: number; y0: number; x1: number; y1: number }
const overlap = (a: Box, b: Box): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Topic (non-root) droplet bounding boxes on screen, drawn radius plus the outline wobble (≤ 0.12·R) and ±3 px drift. */
function dropletBoxes(g: GraphData, cam: Camera): Box[] {
  return g.nodes
    .filter((n) => n.t === 'topic' && !isRootNode(n))
    .map((n) => {
      const [x, y] = worldToScreen(cam, [n.x, n.y]);
      const r = screenRadius(n, cam.k) * 1.12 + 3;
      return { id: n.id, x0: x - r, y0: y - r, x1: x + r, y1: y + r };
    });
}

/** Draw `g` at `cam` and return the topic droplet + label boxes (labels from the renderer's own `labelBoxes()`). */
function topicBoxes(g: GraphData, cam: Camera, view: { w: number; h: number }, time: number, reducedMotion: boolean): Box[] {
  const r = createRenderer(fakeCanvas(), g);
  r.resize(view.w, view.h, 1);
  r.draw(cam, { visible: new Set(g.nodes.map((n) => n.id)), reducedMotion, time });
  const topicIds = new Set(g.nodes.filter((n) => n.t === 'topic' && !isRootNode(n)).map((n) => n.id));
  return [...dropletBoxes(g, cam), ...r.labelBoxes().filter((b) => topicIds.has(b.id))];
}

const maxTopicR = (g: GraphData): number => g.nodes.reduce((m, n) => (n.t === 'topic' && !isRootNode(n) ? Math.max(m, n.r) : m), 0);
const topics = (g: GraphData) => g.nodes.filter((n) => n.t === 'topic' && !isRootNode(n));

describe('ring radius from the topic count (polish G4)', () => {
  test('brief formula: max(1000, n · (2·maxTopicR + labelGapWorld) / 2π), rounded up', () => {
    const gap = topicLabelGapWorld(44);
    for (const n of [0, 1, 4, 8, 9, 16, 40]) {
      expect(ringRadius(n, 44)).toBe(Math.max(1000, Math.ceil((n * (2 * 44 + gap)) / (2 * Math.PI))));
    }
    expect(ringRadius(4, 44)).toBe(1000);
    expect(ringRadius(16, 44)).toBeGreaterThan(1000);
  });

  test('labelGapWorld covers a 12-glyph 18 px label at the L0 zoom', () => {
    expect(topicLabelGapWorld(44) * LEVEL_SCALE[0]).toBeGreaterThan(12 * 18);
  });

  test.each(COUNTS)('%i topics: graph.json carries ring, topics sit evenly on it', (n) => {
    const g = buildGraph(topicsIndex(n), {});
    expect(g.ring).toBe(ringRadius(n, 44));
    const ts = topics(g);
    expect(ts).toHaveLength(n);
    ts.forEach((t, i) => {
      expect(Math.abs(Math.hypot(t.x, t.y) - g.ring)).toBeLessThanOrEqual(1);
      const a = Math.atan2(t.y, t.x);
      const want = -Math.PI / 2 + (2 * Math.PI * i) / n;
      expect(Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want)))).toBeLessThan(0.002);
    });
  });
});

describe('no overlap of topic droplets + labels at L0 k = 0.35 (polish G4, ruling item 1)', () => {
  for (const view of VIEWS) {
    test.each(COUNTS)(`%i topics on ${view.w}×${view.h}, centred on each adjacent pair`, (n) => {
      const g = ringGraph(n);
      const ts = topics(g);
      const k = LEVEL_SCALE[0];
      for (let i = 0; i < n; i++) {
        const a = ts[i];
        const b = ts[(i + 1) % n];
        const mid: [number, number] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
        const cam: Camera = { x: mid[0] - view.w / (2 * k), y: mid[1] - view.h / (2 * k), k };
        for (const [time, reduced] of [[0, true], [1234, false], [5678, false]] as const) {
          const boxes = topicBoxes(g, cam, view, time, reduced);
          // The centred pair is drawn with both lines of its label.
          expect(boxes.filter((x) => x.id === a.id)).toHaveLength(2);
          expect(boxes.filter((x) => x.id === b.id)).toHaveLength(2);
          for (const p of boxes) for (const q of boxes) if (p.id < q.id) expect(overlap(p, q), `${p.id} vs ${q.id}`).toBe(false);
        }
      }
    });
  }
});

describe('initialCamera reads the ring (polish G4, ruling items 2 and 3)', () => {
  for (const view of VIEWS) {
    test.each(COUNTS)(`%i topics on ${view.w}×${view.h}: droplets never overlap and the whole ring fits`, (n) => {
      const g = ringGraph(n);
      const cam = initialCamera({ ...view, top: TOP }, maxTopicR(g), [0, 0], g.ring);
      const drops = dropletBoxes(g, cam);
      for (const p of drops) for (const q of drops) if (p.id < q.id) expect(overlap(p, q), `${p.id} vs ${q.id}`).toBe(false);
      for (const t of topics(g)) {
        const [x, y] = worldToScreen(cam, [t.x, t.y]);
        const r = screenRadius(t, cam.k);
        expect(x - r).toBeGreaterThanOrEqual(0);
        expect(x + r).toBeLessThanOrEqual(view.w);
        expect(y - r).toBeGreaterThanOrEqual(TOP);
        expect(y + r).toBeLessThanOrEqual(view.h);
      }
    });
  }

  test('16 topics on 375×667: the fit k may go below K_MIN so the ring still fits', () => {
    const g = ringGraph(16);
    const cam = initialCamera({ w: 375, h: 667, top: TOP }, 44, [0, 0], g.ring);
    expect(cam.k).toBeCloseTo((375 / 2 - 80) / (g.ring + 44));
    expect(cam.k).toBeLessThan(K_MIN);
  });

  test('ring defaults to TOPIC_RING (1000), so older graph.json without ring keeps R16', () => {
    expect(TOPIC_RING).toBe(1000);
    expect(initialCamera({ w: 1280, h: 720, top: 52 }, 44)).toEqual(initialCamera({ w: 1280, h: 720, top: 52 }, 44, [0, 0], 1000));
  });

  test('zoomAt honours a lower floor, so zooming never jumps up from a below-K_MIN initial view', () => {
    const floor = 0.05;
    const c = { x: 0, y: 0, k: 0.06 };
    expect(zoomAt(c, [0, 0], 0.5, floor).k).toBe(floor);
    expect(zoomAt(c, [0, 0], 1.1, floor).k).toBeCloseTo(0.066);
    expect(zoomAt(c, [0, 0], 0.5).k).toBe(K_MIN);
  });
});

describe('label density at the initial camera (polish G5, carried ruling R44)', () => {
  /**
   * Minimum topic labels drawn (final fix F2). With 12-glyph CJK-width
   * labels (222 px with halo) on a 375 px phone, the left and right topic
   * labels can't share a row with each other or with the root label, so at
   * most the root plus 3 topics fit; the alternative spots and the repair
   * reach that for every ring size (before F2: 2).
   */
  const MIN_TOPIC_LABELS = 3;
  test.each([4, 8, 16])(`%i topics on 375×667: no two drawn label boxes overlap, the root keeps its label, ≥ ${MIN_TOPIC_LABELS} topic labels drawn`, (n) => {
    const g = ringGraph(n);
    const view = { w: 375, h: 667 };
    const cam = initialCamera({ ...view, top: TOP }, maxTopicR(g), [0, 0], g.ring);
    const r = createRenderer(fakeCanvas(), g);
    r.resize(view.w, view.h, 1);
    for (const [time, reducedMotion] of [[0, true], [1234, false], [5678, false]] as const) {
      r.draw(cam, { visible: new Set(g.nodes.map((x) => x.id)), reducedMotion, time, reserved: [{ x0: 0, y0: 0, x1: view.w, y1: TOP }] });
      const boxes = r.labelBoxes();
      expect(boxes.map((b) => b.id)).toContain(g.nodes.find(isRootNode)!.id);
      expect(boxes.filter((b) => b.id.startsWith('wiki/topics/t')).length).toBeGreaterThanOrEqual(MIN_TOPIC_LABELS);
      for (let p = 0; p < boxes.length; p++)
        for (let q = p + 1; q < boxes.length; q++) expect(overlap(boxes[p], boxes[q]), `${boxes[p].id} vs ${boxes[q].id}`).toBe(false);
    }
  });
});

describe('every topic label drawn at the initial view on phones (final fix F2, ruling R48)', () => {
  /** Real content's shape: root + 4 topics on ring 1000, real titles and source counts, w as build.ts gives it. */
  const realShaped = (): GraphData => {
    const node = (id: string, l: string, x: number, y: number, r: number, n: number, w: number, root = false) =>
      ({ id, t: 'topic' as const, l, s: '概要', tp: [], x, y, r, n, w, ...(root ? { root: true as const } : {}) });
    return {
      nodes: [
        node('wiki/topics/agent', 'Agent', 0, 0, 60, 21, 9999, true),
        node('wiki/topics/context', 'Context', 0, -1000, 44, 8, 9008),
        node('wiki/topics/memory', 'Memory', 1000, 0, 44, 7, 9007),
        node('wiki/topics/rsi', 'RSI', 0, 1000, 44, 7, 9007),
        node('wiki/topics/continual-learning', 'Continual Learning', -1000, 0, 44, 4, 9004),
      ],
      edges: [],
      al: {},
      ring: 1000,
    };
  };

  // Latin glyph widths around Chromium's 0.49 em, and bar heights 52 and 54 (the real bar measures 54 px), so a label that lands a fraction of a px over the edge is covered.
  const CASES = [375, 390, 844].flatMap((w) => [0.45, 0.49, 0.5, 0.55].flatMap((em) => [52, 54].map((top) => [w, w === 375 ? 667 : w === 390 ? 844 : 390, em, top] as const)));
  test.each(CASES)('%i×%i, ASCII %f em, bar %i px: all five root/topic labels are drawn, none overlap, all inside the viewport below the bar', (w, h, em, top) => {
    const g = realShaped();
    const cam = initialCamera({ w, h, top }, 44, [0, 0], g.ring);
    const r = createRenderer(fakeCanvas(latinWidth(em)), g);
    r.resize(w, h, 1);
    for (const [time, reducedMotion] of [[0, true], [1234, false], [5678, false]] as const) {
      r.draw(cam, { visible: new Set(g.nodes.map((x) => x.id)), reducedMotion, time, reserved: [{ x0: 0, y0: 0, x1: w, y1: top }] });
      const boxes = r.labelBoxes();
      expect(boxes.map((b) => b.id).sort()).toEqual(g.nodes.map((x) => x.id).sort());
      for (let p = 0; p < boxes.length; p++) {
        const b = boxes[p];
        expect(b.x0, b.id).toBeGreaterThanOrEqual(0);
        expect(b.x1, b.id).toBeLessThanOrEqual(w);
        expect(b.y0, b.id).toBeGreaterThanOrEqual(top);
        expect(b.y1, b.id).toBeLessThanOrEqual(h);
        for (let q = p + 1; q < boxes.length; q++) expect(overlap(b, boxes[q]), `${b.id} vs ${boxes[q].id}`).toBe(false);
      }
    }
  });
});

describe('adding a topic re-places the ring and releases moved topics\' concepts (polish G4)', () => {
  test('4 → 5 topics: topics re-spaced evenly; concepts of moved topics get the low-alpha pass, others stay pinned', () => {
    const before = buildGraph(topicsIndex(4), {});
    const prev: Record<string, [number, number]> = {};
    for (const n of before.nodes) prev[n.id] = [n.x, n.y];
    // The 5th topic has no concept, so moved topics are the only trigger.
    const after = buildGraph(topicsIndex(5, (i) => i < 4), prev);
    const at = (g: GraphData, id: string) => g.nodes.find((n) => n.id === id)!;
    topics(after).forEach((t, i) => {
      const want = -Math.PI / 2 + (2 * Math.PI * i) / 5;
      expect([t.x, t.y]).toEqual([Math.round(1000 * Math.cos(want)), Math.round(1000 * Math.sin(want))]);
    });
    // t00 stays at the top, so its concept is untouched.
    expect([at(after, 'wiki/concepts/ct00').x, at(after, 'wiki/concepts/ct00').y]).toEqual(prev['wiki/concepts/ct00']);
    for (const slug of ['t01', 't02', 't03']) {
      const cid = `wiki/concepts/c${slug}`;
      const c = at(after, cid);
      const t = at(after, `wiki/topics/${slug}`);
      expect([c.x, c.y]).not.toEqual(prev[cid]);
      expect(Math.hypot(c.x - t.x, c.y - t.y)).toBeLessThan(Math.hypot(prev[cid][0] - t.x, prev[cid][1] - t.y));
    }
  });

  test('rebuilding with the new positions is byte-identical (no drift)', () => {
    const g = buildGraph(topicsIndex(16), {});
    const prev: Record<string, [number, number]> = {};
    for (const n of g.nodes) prev[n.id] = [n.x, n.y];
    expect(JSON.stringify(buildGraph(topicsIndex(16), prev))).toBe(JSON.stringify(g));
  });
});

/**
 * Root + `n` topics; each topic `i` with `withContent(i)` gets 3 concepts,
 * each concept 3 papers that `supports` only that concept.
 */
function contentIndex(n: number, withContent: (i: number) => boolean = () => true): GeneratedIndex {
  const pages: Record<string, PageInfo> = {};
  const edges: Edge[] = [];
  const page = (id: string, over: Partial<PageInfo>): PageInfo => ({ id, type: 'topic', title: id, summary: '概要', topics: [], by: [], insights: [], ...over });
  pages['wiki/topics/root'] = page('wiki/topics/root', { title: 'Agent', root: true, order: 0 });
  for (let i = 0; i < n; i++) {
    const slug = `t${String(i).padStart(2, '0')}`;
    pages[`wiki/topics/${slug}`] = page(`wiki/topics/${slug}`, { title: TITLE12, order: i + 1 });
    if (!withContent(i)) continue;
    for (let c = 0; c < 3; c++) {
      const cid = `wiki/concepts/c${slug}-${c}`;
      pages[cid] = page(cid, { type: 'concept', title: `概念${slug}${c}`, topics: [slug], status: 'established' });
      edges.push({ from: cid, to: `wiki/topics/${slug}`, rel: 'part-of' });
      for (let s = 0; s < 3; s++) {
        const sid = `wiki/papers/p${slug}-${c}-${s}`;
        pages[sid] = page(sid, { type: 'paper', title: `论文${slug}${c}${s}`, topics: [slug], date: '2026-11-01' });
        edges.push({ from: sid, to: cid, rel: 'supports' });
      }
    }
  }
  const backlinks: Record<string, Edge[]> = {};
  for (const e of edges) (backlinks[e.to] ??= []).push(e);
  return { pages, edges, backlinks, redirects: {} };
}

describe('concepts and their sources follow re-spaced topics (final fix F1, ruling R47)', () => {
  const at = (g: GraphData, id: string) => g.nodes.find((x) => x.id === id)!;
  const dist = (g: GraphData, a: string, b: string) => Math.hypot(at(g, a).x - at(g, b).x, at(g, a).y - at(g, b).y);
  const positions = (g: GraphData) => Object.fromEntries(g.nodes.map((x) => [x.id, [x.x, x.y] as [number, number]]));

  /** Every concept stays within ±15% of its pre-change distance to its topic; every source likewise to its concept. */
  function expectCarried(before: GraphData, after: GraphData): void {
    for (const c of before.nodes.filter((x) => x.t === 'concept')) {
      const t = `wiki/topics/${c.tp[0]}`;
      const d0 = dist(before, c.id, t);
      expect(dist(after, c.id, t) / d0, `${c.id} → ${t}: ${d0.toFixed(0)} → ${dist(after, c.id, t).toFixed(0)}`).toBeGreaterThanOrEqual(0.85);
      expect(dist(after, c.id, t) / d0, `${c.id} → ${t}: ${d0.toFixed(0)} → ${dist(after, c.id, t).toFixed(0)}`).toBeLessThanOrEqual(1.15);
    }
    for (const s of before.nodes.filter((x) => x.t === 'paper')) {
      const c = s.id.replace('wiki/papers/p', 'wiki/concepts/c').replace(/-\d$/, '');
      const d0 = dist(before, s.id, c);
      expect(dist(after, s.id, c) / d0, `${s.id} → ${c}: ${d0.toFixed(0)} → ${dist(after, s.id, c).toFixed(0)}`).toBeGreaterThanOrEqual(0.85);
      expect(dist(after, s.id, c) / d0, `${s.id} → ${c}: ${d0.toFixed(0)} → ${dist(after, s.id, c).toFixed(0)}`).toBeLessThanOrEqual(1.15);
    }
  }

  test.each([
    ['4 → 5, new topic empty', 4, 5, (i: number) => i < 4],
    ['4 → 5, new topic with content', 4, 5, () => true],
    ['15 → 16, ring grows', 15, 16, (i: number) => i < 15],
  ] as const)('%s: concept–topic and source–concept distances stay within ±15%%', (_name, from, to, withContent) => {
    const before = buildGraph(contentIndex(from), {});
    const after = buildGraph(contentIndex(to, withContent), positions(before));
    if (to === 16) expect(after.ring).toBeGreaterThan(before.ring);
    expectCarried(before, after);
  });

  test('unchanged content with sources: rebuild is byte-identical', () => {
    const g = buildGraph(contentIndex(5), {});
    expect(JSON.stringify(buildGraph(contentIndex(5), positions(g)))).toBe(JSON.stringify(g));
    const moved = buildGraph(contentIndex(16, (i) => i < 15), positions(buildGraph(contentIndex(15), {})));
    expect(JSON.stringify(buildGraph(contentIndex(16, (i) => i < 15), positions(moved)))).toBe(JSON.stringify(moved));
  });
});

describe('topic droplet floor below K_MIN (polish G4)', () => {
  test('FULL_FLOOR_K equals K_MIN; at and above it the floors are unchanged', () => {
    expect(FULL_FLOOR_K).toBe(K_MIN);
    const topic = { t: 'topic' as const, r: 44 };
    expect(screenRadius(topic, K_MIN)).toBe(24);
    expect(screenRadius({ ...topic, r: 60, root: true as const }, K_MIN)).toBe(34);
  });
  test('below K_MIN the floor shrinks with k (world-scale droplets)', () => {
    expect(screenRadius({ t: 'topic', r: 44 }, 0.05)).toBeCloseTo(12);
    expect(screenRadius({ t: 'topic', r: 60, root: true }, 0.05)).toBeCloseTo(17);
  });
});

describe('zoom floor on real content, ring 1000 (polish G4, ruling R45)', () => {
  // Real content: 4 topics, so ring = 1000 and the floor drops below K_MIN
  // only when min(w, h − top) < ~369 px (fit = (min/2 − 80) / 1044 < 0.1).
  const g = ringGraph(4);
  const floorCase = (w: number, h: number) => {
    const cam = initialCamera({ w, h, top: TOP }, maxTopicR(g), [0, 0], g.ring);
    const fit = (Math.min(w, h - TOP) / 2 - 80) / (1000 + 44);
    return { cam, fit, floor: zoomFloor(cam) };
  };

  test('landscape phone 844×390: the whole ring fits, the floor is that fit k (< K_MIN), zoomAt stops there', () => {
    expect(g.ring).toBe(1000);
    const { cam, fit, floor } = floorCase(844, 390);
    expect(fit).toBeLessThan(K_MIN);
    expect(cam.k).toBeCloseTo(fit, 10);
    expect(floor).toBe(cam.k);
    for (const t of topics(g)) {
      const [x, y] = worldToScreen(cam, [t.x, t.y]);
      const r = screenRadius(t, cam.k);
      expect(x - r).toBeGreaterThanOrEqual(0);
      expect(x + r).toBeLessThanOrEqual(844);
      expect(y - r).toBeGreaterThanOrEqual(TOP);
      expect(y + r).toBeLessThanOrEqual(390);
    }
    expect(zoomAt(cam, [422, 221], 0.5, floor).k).toBe(floor);
    expect(zoomAt(cam, [422, 221], 0.01, floor).k).toBe(floor);
  });

  test.each([
    [1440, 900],
    [375, 667],
  ])('%i×%i: the floor is exactly K_MIN, as before G4', (w, h) => {
    const { cam, floor } = floorCase(w, h);
    expect(cam.k).toBeGreaterThanOrEqual(K_MIN);
    expect(floor).toBe(K_MIN);
    expect(zoomAt(cam, [w / 2, h / 2], 0.01, floor).k).toBe(K_MIN);
  });
});
