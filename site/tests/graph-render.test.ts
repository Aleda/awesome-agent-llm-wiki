/**
 * Task 11 render-core tests: camera maths, semantic-zoom alphas, droplet
 * wobble/drift bounds, quadtree culling, the rAF loop's hidden-tab pause,
 * and smoke tests of `createRenderer` against a recording 2D context.
 * The brief's pinned tests come first, verbatim.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { prepare } from '../scripts/prepare';
import type { GraphData } from '../src/graph/build';
import { buildGraph } from '../src/graph/build';
import { synthIndex } from './helpers/synth';
import { REL } from '../src/lib/schema';
import { REL_LABEL } from '../src/lib/labels';
import { flyTo, fitNode, screenToWorld, worldToScreen, zoomAt, K_MIN, K_MAX } from '../src/graph/camera';
import { BAND, CARD_H, CARD_W, L1_AT, L2_AT, LEVEL_SCALE, levelOf, lodAlpha, screenRadius } from '../src/graph/lod';
import { breath, dropletPoints, drift, DROPLET_INSET } from '../src/graph/droplet';
import { buildQuadtree, createLoop, createRenderer, visibleIds, type ViewState } from '../src/graph/render';

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const MINI = path.join(REPO_ROOT, 'tests/fixtures/mini-repo');

let g: GraphData;
let tmp: string;

beforeAll(async () => {
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'graph-render-test-'));
  await prepare({ root: MINI, siteDir: tmp });
  g = JSON.parse(await fs.readFile(path.join(tmp, 'public/data/graph.json'), 'utf8'));
});

afterAll(async () => {
  await fs.rm(tmp, { recursive: true, force: true });
});

const qtOf = (data: GraphData) => buildQuadtree(data.nodes);

// --- rAF test harness: a manual frame queue plus a writable document.hidden.
let rafQueue: Map<number, FrameRequestCallback> = new Map();
let rafSeq = 0;
let frameTime = 0;
function installRaf(): void {
  rafQueue = new Map();
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    rafSeq += 1;
    rafQueue.set(rafSeq, cb);
    return rafSeq;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    rafQueue.delete(id);
  });
}
function runFrames(n: number): void {
  for (let i = 0; i < n; i++) {
    const due = [...rafQueue.values()];
    rafQueue.clear();
    frameTime += 16;
    for (const cb of due) cb(frameTime);
  }
}
function setHidden(hidden: boolean): void {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  document.dispatchEvent(new Event('visibilitychange'));
}

afterEach(() => {
  vi.unstubAllGlobals();
  setHidden(false);
});

describe('brief pinned tests', () => {
  test('zoomAt keeps the anchor point fixed', () => { const c = zoomAt({x:0,y:0,k:1}, [200,100], 2);
    expect(worldToScreen(c, screenToWorld({x:0,y:0,k:1}, [200,100]))).toEqual([200,100]); });
  test('L0 hides concept labels and sources', () => expect(lodAlpha(0.3)).toMatchObject({conceptLabel:0, sourceDot:0, conceptDot:1}));
  test('L1 shows concept labels and source dots, no cards', () => expect(lodAlpha(1)).toMatchObject({conceptLabel:1, sourceDot:1, sourceCard:0}));
  test('L2 shows cards instead of dots', () => expect(lodAlpha(3)).toMatchObject({sourceCard:1, sourceDot:0}));
  test('crossfade midpoint at threshold', () => expect(lodAlpha(L1_AT).conceptLabel).toBeCloseTo(0.5));
  test('alphas are monotonic in k', () => { let prev = 0; for (let k = 0.1; k < 3; k += 0.05) { const a = lodAlpha(k).sourceCard; expect(a).toBeGreaterThanOrEqual(prev); prev = a; } });
  test('droplet wobble within 10% of r', () => { for (const [x,y] of dropletPoints(20, 1.7, 3, false)) expect(Math.abs(Math.hypot(x,y) - 20)).toBeLessThanOrEqual(2); });
  test('reduced motion is a still circle', () => {
    expect(dropletPoints(20, 0, 3, true)).toEqual(dropletPoints(20, 9, 3, true)); expect(drift(5, 3, true)).toEqual([0,0]); });
  test('drift amplitude ≤ 3px per axis', () => { for (let t = 0; t < 10; t += 0.3) for (const d of drift(t, 7, false)) expect(Math.abs(d)).toBeLessThanOrEqual(3); });
  test('culling returns only nodes in rect', () => expect(visibleIds(qtOf(g), {x0:-100,y0:-100,x1:100,y1:100})).toEqual(new Set(['wiki/topics/agent'])));
  test('loop stops when tab hidden', () => { installRaf(); const step = vi.fn(); const loop = createLoop(step, document); loop.start();
    setHidden(true); runFrames(3); const n = step.mock.calls.length; runFrames(3); expect(step.mock.calls.length).toBe(n); loop.stop(); });
});

describe('camera', () => {
  test('zoomAt keeps an arbitrary anchor fixed from a panned camera', () => {
    const c0 = { x: 37, y: -12, k: 0.8 };
    const anchor: [number, number] = [313, 157];
    const w = screenToWorld(c0, anchor);
    const c1 = zoomAt(c0, anchor, 1.25);
    const s = worldToScreen(c1, w);
    expect(s[0]).toBeCloseTo(anchor[0], 9);
    expect(s[1]).toBeCloseTo(anchor[1], 9);
    expect(c1.k).toBeCloseTo(1, 12);
  });

  test('zoomAt clamps k to [K_MIN, K_MAX] and still keeps the anchor fixed', () => {
    const c = zoomAt({ x: 0, y: 0, k: 1 }, [50, 50], 1e6);
    expect(c.k).toBe(K_MAX);
    const s = worldToScreen(c, [50, 50]);
    expect(s[0]).toBeCloseTo(50, 9);
    expect(zoomAt({ x: 0, y: 0, k: 1 }, [0, 0], 1e-6).k).toBe(K_MIN);
  });

  test('fitNode centres the node at the requested level scale', () => {
    const n = g.nodes.find((x) => x.id === 'wiki/topics/context')!;
    for (const level of [0, 1, 2] as const) {
      const c = fitNode(n, { w: 800, h: 600 }, level);
      expect(c.k).toBe(LEVEL_SCALE[level]);
      const [sx, sy] = worldToScreen(c, [n.x, n.y]);
      expect(sx).toBeCloseTo(400, 9);
      expect(sy).toBeCloseTo(300, 9);
    }
  });

  test('flyTo hits both endpoints exactly and zooms monotonically', () => {
    const a = { x: -400, y: -300, k: 0.35 };
    const b = { x: 100, y: -900, k: 2.6 };
    expect(flyTo(a, b, 0)).toEqual(a);
    expect(flyTo(a, b, 1)).toEqual(b);
    expect(flyTo(a, b, -1)).toEqual(a);
    expect(flyTo(a, b, 2)).toEqual(b);
    let prevK = a.k;
    for (let t = 0.05; t < 1; t += 0.05) {
      const c = flyTo(a, b, t);
      expect(c.k).toBeGreaterThanOrEqual(prevK);
      expect(Number.isFinite(c.x) && Number.isFinite(c.y)).toBe(true);
      prevK = c.k;
    }
  });

  test('flyTo eases (slow start, symmetric midpoint) and pans when k is equal', () => {
    const a = { x: 0, y: 0, k: 1 };
    const b = { x: 100, y: 50, k: 1 };
    expect(flyTo(a, b, 0.5)).toEqual({ x: 50, y: 25, k: 1 });
    expect(flyTo(a, b, 0.1).x).toBeLessThan(10);
  });

  test('flyTo keeps the same screen fixed point across the whole flight', () => {
    // A pure zoom about one screen point must stay a pure zoom about it.
    const a = { x: 0, y: 0, k: 1 };
    const b = zoomAt(a, [300, 200], 2.6);
    const w = screenToWorld(a, [300, 200]);
    for (const t of [0.2, 0.5, 0.8]) {
      const s = worldToScreen(flyTo(a, b, t), w);
      expect(s[0]).toBeCloseTo(300, 6);
      expect(s[1]).toBeCloseTo(200, 6);
    }
  });
});

describe('lod', () => {
  test('constants are the brief values', () => {
    expect(LEVEL_SCALE).toEqual([0.35, 1.0, 2.6]);
    expect([L1_AT, L2_AT, BAND, CARD_W, CARD_H]).toEqual([0.6, 1.8, 0.15, 220, 64]);
  });

  test('each LEVEL_SCALE sits outside the crossfade bands', () => {
    expect(lodAlpha(LEVEL_SCALE[0])).toEqual({ topicLabel: 1, conceptDot: 1, conceptLabel: 0, sourceDot: 0, sourceCard: 0 });
    expect(lodAlpha(LEVEL_SCALE[1])).toEqual({ topicLabel: 1, conceptDot: 1, conceptLabel: 1, sourceDot: 1, sourceCard: 0 });
    expect(lodAlpha(LEVEL_SCALE[2])).toEqual({ topicLabel: 1, conceptDot: 1, conceptLabel: 1, sourceDot: 0, sourceCard: 1 });
  });

  test('crossfade is complete at the band edges and half-way at L2_AT', () => {
    expect(lodAlpha(L1_AT * (1 - BAND)).conceptLabel).toBe(0);
    expect(lodAlpha(L1_AT * (1 + BAND)).conceptLabel).toBe(1);
    expect(lodAlpha(L2_AT).sourceCard).toBeCloseTo(0.5);
  });

  test('levelOf maps k to the band it is in', () => {
    expect([levelOf(0.35), levelOf(L1_AT - 0.01), levelOf(L1_AT), levelOf(1), levelOf(L2_AT), levelOf(5)]).toEqual([0, 0, 1, 1, 2, 2]);
  });
});

describe('droplet', () => {
  test('8 control points, wobble bound holds over time and seeds', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (let t = 0; t < 20; t += 0.37) {
        const pts = dropletPoints(20, t, seed, false);
        expect(pts).toHaveLength(8);
        for (const [x, y] of pts) expect(Math.abs(Math.hypot(x, y) - 20)).toBeLessThanOrEqual(2);
      }
    }
  });

  test('wobble is visible: peak radial deformation reaches 0.07·r for most seeds', () => {
    let visible = 0;
    for (let seed = 0; seed < 50; seed++) {
      let peak = 0;
      for (let t = 0; t < 20; t += 0.13) for (const [x, y] of dropletPoints(20, t, seed, false)) peak = Math.max(peak, Math.abs(Math.hypot(x, y) - 20));
      if (peak >= 0.07 * 20) visible++;
    }
    expect(visible).toBeGreaterThanOrEqual(45);
  });

  test('wobble is calm: no control point moves faster than 0.2·r per second', () => {
    for (let seed = 0; seed < 20; seed++) {
      for (let t = 0; t < 12; t += 0.25) {
        const a = dropletPoints(20, t, seed, false);
        const b = dropletPoints(20, t + 0.05, seed, false);
        for (let i = 0; i < 8; i++) expect(Math.hypot(b[i][0] - a[i][0], b[i][1] - a[i][1]) / 0.05).toBeLessThanOrEqual(0.2 * 20);
      }
    }
  });

  test('breathing squash stays within 3%, moves, and is 1 under reduced motion', () => {
    const seen = new Set<number>();
    for (let seed = 0; seed < 30; seed++) {
      for (let t = 0; t < 20; t += 0.3) {
        const s = breath(t, seed, false);
        expect(Math.abs(s - 1)).toBeLessThanOrEqual(0.03);
        seen.add(Math.round(s * 1000));
      }
      expect(breath(seed * 1.3, seed, true)).toBe(1);
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  test('DROPLET_INSET covers the worst inward dent (wobble + squash), so trimmed edges never leave a gap', () => {
    let worst = 0;
    for (let seed = 0; seed < 50; seed++) {
      for (let t = 0; t < 20; t += 0.37) {
        const s = breath(t, seed, false);
        const sx = 2 - s;
        for (const [x, y] of dropletPoints(1, t, seed, false)) worst = Math.max(worst, 1 - Math.hypot(x * sx, y * s));
      }
    }
    expect(DROPLET_INSET).toBeGreaterThanOrEqual(worst);
    expect(DROPLET_INSET).toBeLessThan(0.2);
  });

  test('droplet actually wobbles over time when motion is allowed', () => {
    expect(dropletPoints(20, 0, 3, false)).not.toEqual(dropletPoints(20, 2, 3, false));
  });

  test('reduced droplet is a perfect circle', () => {
    for (const [x, y] of dropletPoints(20, 4, 9, true)) expect(Math.hypot(x, y)).toBeCloseTo(20, 9);
  });

  test('drift bound holds over long time and many seeds, and moves', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (let t = 0; t < 60; t += 0.7) expect(Math.hypot(...drift(t, seed, false))).toBeLessThanOrEqual(3 * Math.SQRT2);
    }
    let peak = 0;
    for (let t = 0; t < 60; t += 0.1) peak = Math.max(peak, Math.abs(drift(t, 7, false)[0]));
    expect(peak).toBeGreaterThan(2.5);
    expect(drift(0, 7, false)).not.toEqual(drift(3, 7, false));
  });

  test('drift is slow: moves less than 0.35 px per 100 ms', () => {
    for (let t = 0; t < 12; t += 0.5) {
      const [x0, y0] = drift(t, 11, false);
      const [x1, y1] = drift(t + 0.1, 11, false);
      expect(Math.hypot(x1 - x0, y1 - y0)).toBeLessThan(0.35);
    }
  });
});

describe('culling', () => {
  test('a rect covering the whole layout returns every node', () => {
    expect(visibleIds(qtOf(g), { x0: -5000, y0: -5000, x1: 5000, y1: 5000 })).toEqual(new Set(g.nodes.map((n) => n.id)));
  });

  test('an empty region returns nothing', () => {
    expect(visibleIds(qtOf(g), { x0: 3000, y0: 3000, x1: 3100, y1: 3100 }).size).toBe(0);
  });
});

describe('loop', () => {
  test('steps every frame while visible and passes the frame time', () => {
    installRaf();
    const step = vi.fn();
    const loop = createLoop(step, document);
    loop.start();
    runFrames(3);
    expect(step).toHaveBeenCalledTimes(3);
    expect(typeof step.mock.calls[0][0]).toBe('number');
    loop.stop();
  });

  test('resumes when the tab becomes visible again', () => {
    installRaf();
    const step = vi.fn();
    const loop = createLoop(step, document);
    loop.start();
    setHidden(true);
    runFrames(3);
    const n = step.mock.calls.length;
    setHidden(false);
    runFrames(2);
    expect(step.mock.calls.length).toBe(n + 2);
    loop.stop();
  });

  test('stop() halts stepping and start() twice does not double-schedule', () => {
    installRaf();
    const step = vi.fn();
    const loop = createLoop(step, document);
    loop.start();
    loop.start();
    runFrames(1);
    expect(step).toHaveBeenCalledTimes(1);
    loop.stop();
    runFrames(3);
    setHidden(false);
    runFrames(3);
    expect(step).toHaveBeenCalledTimes(1);
  });
});

// --- Renderer smoke tests against a recording 2D context. The recorder
// keeps every method call plus the fillStyle/globalAlpha in effect at
// each fill/fillText, which is enough to assert what got drawn.
interface Call { m: string; args: unknown[]; fillStyle: unknown; strokeStyle: unknown; alpha: number; ret?: unknown }
function recordingCanvas(): { canvas: HTMLCanvasElement; calls: Call[] } {
  const calls: Call[] = [];
  const state: Record<string | symbol, unknown> = { globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000' };
  const ctx = new Proxy(state, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return (...args: unknown[]) => {
        const call: Call = { m: String(prop), args, fillStyle: target.fillStyle, strokeStyle: target.strokeStyle, alpha: target.globalAlpha as number };
        calls.push(call);
        if (prop === 'createRadialGradient' || prop === 'createLinearGradient') {
          const stops: string[] = [];
          const offsets: number[] = [];
          call.ret = { stops, offsets, addColorStop: (o: number, c: string) => { offsets.push(o); stops.push(c); } };
          return call.ret;
        }
        if (prop === 'measureText') return { width: String(args[0]).length * 7 };
        return undefined;
      };
    },
    set(target, prop, value) {
      target[prop] = value;
      calls.push({ m: `set:${String(prop)}`, args: [value], fillStyle: target.fillStyle, strokeStyle: target.strokeStyle, alpha: target.globalAlpha as number });
      return true;
    },
  });
  const canvas = { width: 0, height: 0, style: {} as CSSStyleDeclaration, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls };
}

/** True if a fill/stroke style is (or is a gradient with a stop in) the colour whose `r,g,b` is given. */
const styleHas = (style: unknown, rgb: string): boolean =>
  typeof style === 'string' ? style.replace(/\s/g, '').includes(rgb) : ((style as { stops?: string[] })?.stops ?? []).some((c) => c.replace(/\s/g, '').includes(rgb));
const texts = (calls: Call[]) => calls.filter((c) => c.m === 'fillText').map((c) => String(c.args[0]));

function stateOf(over: Partial<ViewState> = {}): ViewState {
  return { visible: new Set(g.nodes.map((n) => n.id)), reducedMotion: false, time: 1234, ...over };
}

describe('renderer', () => {
  beforeAll(() => {
    document.documentElement.style.setProperty('--c-entity', '#123456');
  });

  test('REL_LABEL keys are in REL order (render maps edge r index -> label)', () => {
    expect(Object.keys(REL_LABEL)).toEqual([...REL]);
  });

  test('does not throw in happy-dom where getContext returns null', () => {
    const canvas = document.createElement('canvas');
    const r = createRenderer(canvas, g);
    r.resize(800, 600, 2);
    r.refreshTheme();
    expect(() => r.draw({ x: -400, y: -300, k: 1 }, stateOf())).not.toThrow();
  });

  test('resize sets the backing store from devicePixelRatio', () => {
    const { canvas } = recordingCanvas();
    createRenderer(canvas, g).resize(800, 600, 2);
    expect([canvas.width, canvas.height]).toEqual([1600, 1200]);
    expect(canvas.style.width).toBe('800px');
  });

  test('L0 draws root and topic labels but no concept labels or cards', () => {
    const { canvas, calls } = recordingCanvas();
    const r = createRenderer(canvas, g);
    r.resize(1000, 1000, 1);
    r.draw(fitNode(g.nodes[0], { w: 1000, h: 1000 }, 0), stateOf());
    const t = texts(calls);
    expect(t).toContain('Agent');
    expect(t.some((s) => s.includes('Context'))).toBe(true);
    expect(t.some((s) => s.includes('压缩'))).toBe(false);
    expect(t.some((s) => s.includes('Sample Paper'))).toBe(false);
  });

  test('root label sits below its droplet like a topic label, not centred on it (polish G3)', () => {
    const root = g.nodes.find((n) => n.root)!;
    const { canvas, calls } = recordingCanvas();
    const r = createRenderer(canvas, g);
    r.resize(1000, 1000, 1);
    const cam = fitNode(root, { w: 1000, h: 1000 }, 1);
    r.draw(cam, stateOf({ visible: new Set([root.id]) }));
    const [, centreY] = worldToScreen(cam, [root.x, root.y]);
    const R = screenRadius(root, cam.k);
    const nameCall = calls.find((c) => c.m === 'fillText' && c.args[0] === 'Agent')!;
    const subCall = calls.find((c) => c.m === 'fillText' && c.args[0] === String(root.n) + ' 份素材')!;
    // Topic-style placement: name baseline starts at centreY + R + 8 (top baseline, plus a few
    // px of drift/wobble), well below the droplet's centre, not straddling it like the old
    // `middle` baseline did.
    expect(Number(nameCall.args[2])).toBeGreaterThanOrEqual(centreY + R + 4);
    expect(Number(nameCall.args[2])).toBeLessThanOrEqual(centreY + R + 12);
    expect(Number(subCall.args[2])).toBeGreaterThan(Number(nameCall.args[2]));
    // The label box sits entirely below the droplet's bottom edge.
    const box = r.labelBoxes().find((b) => b.id === root.id)!;
    expect(box.y0).toBeGreaterThanOrEqual(centreY + R);
  });

  test('L1 near a concept draws its label; L2 draws source cards', () => {
    const concept = g.nodes.find((n) => n.id === 'wiki/concepts/context-compaction')!;
    const paper = g.nodes.find((n) => n.id === 'wiki/papers/202611-sample-paper')!;

    const l1 = recordingCanvas();
    const r1 = createRenderer(l1.canvas, g);
    r1.resize(800, 600, 1);
    r1.draw(fitNode(concept, { w: 800, h: 600 }, 1), stateOf());
    expect(texts(l1.calls)).toContain(concept.l);
    expect(texts(l1.calls).some((s) => s.startsWith(paper.l.slice(0, 6)))).toBe(false);

    const l2 = recordingCanvas();
    const r2 = createRenderer(l2.canvas, g);
    r2.resize(800, 600, 1);
    r2.draw(fitNode(paper, { w: 800, h: 600 }, 2), stateOf());
    expect(texts(l2.calls).some((s) => s.startsWith(paper.l.slice(0, 6)))).toBe(true);
    expect(texts(l2.calls).some((s) => s.includes('Demo Org') && s.includes('2026-11-03'))).toBe(true);
  });

  test('entities are hidden unless showEntities, and nodes outside `visible` are skipped', () => {
    const entity = g.nodes.find((n) => n.t === 'entity')!;
    const cam = fitNode(entity, { w: 800, h: 600 }, 1);
    const entityFill = (calls: Call[]) => calls.some((c) => c.m === 'fill' && styleHas(c.fillStyle, '18,52,86'));

    const off = recordingCanvas();
    const rOff = createRenderer(off.canvas, g);
    rOff.resize(800, 600, 1);
    rOff.draw(cam, stateOf());
    expect(entityFill(off.calls)).toBe(false);

    const on = recordingCanvas();
    const rOn = createRenderer(on.canvas, g);
    rOn.resize(800, 600, 1);
    rOn.draw(cam, stateOf({ showEntities: true }));
    expect(entityFill(on.calls)).toBe(true);

    const filtered = recordingCanvas();
    const rF = createRenderer(filtered.canvas, g);
    rF.resize(800, 600, 1);
    rF.draw(cam, stateOf({ showEntities: true, visible: new Set(g.nodes.filter((n) => n.t !== 'entity').map((n) => n.id)) }));
    expect(entityFill(filtered.calls)).toBe(false);
  });

  test('hover dims non-neighbours and labels the hovered edges with REL_LABEL', () => {
    const concept = g.nodes.find((n) => n.id === 'wiki/concepts/context-compaction')!;
    const { canvas, calls } = recordingCanvas();
    const r = createRenderer(canvas, g);
    r.resize(800, 600, 1);
    r.draw(fitNode(concept, { w: 800, h: 600 }, 1), stateOf({
      hover: concept.id,
      neighbors: new Set(['wiki/topics/context', 'wiki/papers/202611-sample-paper']),
    }));
    const labelCalls = calls.filter((c) => c.m === 'fillText');
    const isolated = labelCalls.find((c) => c.args[0] === g.nodes.find((n) => n.id === 'wiki/concepts/isolated-idea')!.l);
    const hovered = labelCalls.find((c) => c.args[0] === concept.l);
    expect(hovered!.alpha).toBeCloseTo(1);
    // Polish G5: labels of non-neighbours are suppressed while hovering, not just dimmed.
    expect(isolated).toBeUndefined();
    expect(r.labelBoxes().map((b) => b.id)).not.toContain('wiki/concepts/isolated-idea');
    expect(labelCalls.some((c) => Object.values(REL_LABEL).includes(String(c.args[0])))).toBe(true);
  });

  test('labelBoxes reports drawn labels and relation pills never cover one (Task 12)', () => {
    const topic = g.nodes.find((n) => n.id === 'wiki/topics/context')!;
    const { canvas, calls } = recordingCanvas();
    const r = createRenderer(canvas, g);
    r.resize(1280, 720, 1);
    const cam0 = { x: -1280 / 2 / 0.24, y: -720 / 2 / 0.24, k: 0.24 };
    r.draw(cam0, stateOf({ hover: topic.id, neighbors: new Set(['wiki/topics/agent', 'wiki/concepts/context-compaction', 'wiki/concepts/isolated-idea']) }));
    const boxes = r.labelBoxes();
    expect(boxes.map((b) => b.id)).toEqual(expect.arrayContaining(['wiki/topics/agent', 'wiki/topics/context']));
    // Polish G5: while hovering, a non-neighbour (memory) is not labelled.
    expect(boxes.map((b) => b.id)).not.toContain('wiki/topics/memory');
    for (const b of boxes) expect(b.x1 > b.x0 && b.y1 > b.y0).toBe(true);
    const rel = new Set(Object.values(REL_LABEL));
    const pills = calls.filter((c) => c.m === 'fillText' && rel.has(String(c.args[0])));
    expect(pills.length).toBeGreaterThan(0);
    for (const p of pills) {
      const w = String(p.args[0]).length * 7 + 12;
      const [x, y] = [Number(p.args[1]), Number(p.args[2]) - 0.5];
      for (const b of boxes) {
        const overlap = x - w / 2 < b.x1 && x + w / 2 > b.x0 && y - 9 < b.y1 && y + 9 > b.y0;
        expect(overlap, `${p.args[0]} pill over ${b.id} label`).toBe(false);
      }
    }
  });

  test('reduced motion draws droplets as arcs, not wobbling curves', () => {
    const { canvas, calls } = recordingCanvas();
    const r = createRenderer(canvas, g);
    r.resize(800, 600, 1);
    r.draw(fitNode(g.nodes[0], { w: 800, h: 600 }, 1), stateOf({ reducedMotion: true }));
    expect(calls.some((c) => c.m === 'bezierCurveTo')).toBe(false);
    expect(calls.some((c) => c.m === 'arc')).toBe(true);
  });

  test('focus ring is drawn for ViewState.focus', () => {
    const { canvas, calls } = recordingCanvas();
    const r = createRenderer(canvas, g);
    r.resize(800, 600, 1);
    r.draw(fitNode(g.nodes[1], { w: 800, h: 600 }, 1), stateOf({ focus: g.nodes[1].id }));
    expect(calls.some((c) => c.m === 'setLineDash')).toBe(true);
  });

  test('no per-draw shadowBlur on the main canvas; glows come from sprites and stay on while the camera moves (polish G2)', () => {
    // Give the renderer working offscreen canvases so it builds glow sprites.
    const realCreate = document.createElement.bind(document);
    const spy = vi.spyOn(document, 'createElement').mockImplementation(((tag: string) =>
      tag === 'canvas' ? recordingCanvas().canvas : realCreate(tag)) as typeof document.createElement);
    try {
      const { canvas, calls } = recordingCanvas();
      const r = createRenderer(canvas, g);
      r.resize(1000, 1000, 2);
      const cam = fitNode(g.nodes[0], { w: 1000, h: 1000 }, 1);
      r.draw(cam, stateOf());
      expect(calls.some((c) => c.m === 'set:shadowBlur' && Number(c.args[0]) > 0)).toBe(false);
      const still = calls.filter((c) => c.m === 'drawImage').map((c) => c.args[0]);
      expect(new Set(still).size).toBeGreaterThan(1); // per-tone glows plus the shared glass sprite
      calls.length = 0;
      // A caller that still passes the old `moving` flag gets the identical frame: no glow toggling, so no pop when a wheel stops.
      r.draw(cam, { ...stateOf(), moving: true } as ViewState);
      const moving = calls.filter((c) => c.m === 'drawImage').map((c) => c.args[0]);
      expect(calls.some((c) => c.m === 'set:shadowBlur' && Number(c.args[0]) > 0)).toBe(false);
      expect(moving).toEqual(still);
    } finally {
      spy.mockRestore();
    }
  });

  /** Run `fn` with offscreen canvases that record into `sprites` (one call list per canvas created), so sprites get built. */
  function withSprites<T>(fn: (sprites: { canvas: HTMLCanvasElement; calls: Call[] }[]) => T): T {
    const realCreate = document.createElement.bind(document);
    const sprites: { canvas: HTMLCanvasElement; calls: Call[] }[] = [];
    const spy = vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      if (tag !== 'canvas') return realCreate(tag);
      const rc = recordingCanvas();
      sprites.push(rc);
      return rc.canvas;
    }) as typeof document.createElement);
    try {
      return fn(sprites);
    } finally {
      spy.mockRestore();
    }
  }
  const gradientCalls = (calls: Call[]) => calls.filter((c) => c.m === 'createRadialGradient' || c.m === 'createLinearGradient').length;
  const alphaOf = (c: string): number => Number(/rgba\([^)]*,\s*([\d.]+)\)/.exec(c)?.[1] ?? NaN);

  test('a droplet costs at most 4 drawImage and 1 path fill; draw builds no droplet gradients', () => {
    withSprites(() => {
      const root = g.nodes.find((n) => n.root)!;
      const { canvas, calls } = recordingCanvas();
      const r = createRenderer(canvas, g);
      r.resize(1000, 1000, 2);
      const cam = fitNode(root, { w: 1000, h: 1000 }, 1);
      calls.length = 0;
      r.draw(cam, stateOf({ visible: new Set([root.id]) }));
      expect(calls.filter((c) => c.m === 'fill')).toHaveLength(1);
      const images = calls.filter((c) => c.m === 'drawImage').length;
      expect(images).toBeGreaterThanOrEqual(2); // contact glow + glass highlights
      expect(images).toBeLessThanOrEqual(4);
      // Every gradient, including the background pool, is built once per theme, never per frame (polish G2).
      expect(gradientCalls(calls)).toBe(0);
      calls.length = 0;
      r.draw(cam, stateOf());
      expect(gradientCalls(calls)).toBe(0);
    });
  });

  /**
   * Alpha of a recorded sprite at sprite px (u, v): replays its fillRect
   * calls (each under the last setTransform, filled with a concentric radial
   * gradient) with source-over compositing, interpolating the stops.
   */
  function spriteAlphaAt(calls: Call[], u: number, v: number): number {
    let T = [1, 0, 0, 1, 0, 0];
    let out = 0;
    for (const c of calls) {
      if (c.m === 'setTransform') T = (c.args as number[]).slice(0, 6);
      if (c.m !== 'fillRect') continue;
      const [a, b, cc, d, e, f] = T;
      const det = a * d - b * cc;
      const lx = (d * (u - e) - cc * (v - f)) / det;
      const ly = (-b * (u - e) + a * (v - f)) / det;
      const [rx, ry, rw, rh] = c.args as number[];
      if (lx < rx || lx > rx + rw || ly < ry || ly > ry + rh) continue;
      const grad = c.fillStyle as { stops: string[]; offsets: number[] };
      const gc = calls.find((x) => x.ret === grad)!;
      const [gx, gy, , , , r1] = gc.args as number[];
      const q = Math.hypot(lx - gx, ly - gy) / r1;
      const al = grad.stops.map(alphaOf);
      const os = grad.offsets;
      let s = al[al.length - 1];
      for (let j = 1; j < os.length; j++) {
        if (q <= os[j]) {
          s = al[j - 1] + ((al[j] - al[j - 1]) * (q - os[j - 1])) / (os[j] - os[j - 1] || 1);
          break;
        }
      }
      out = s + out * (1 - s);
    }
    return out;
  }

  test('contact glow is clear inside the body at every angle: root, topic and concept (final fix F3)', () => {
    withSprites((sprites) => {
      for (const n of [g.nodes.find((x) => x.root)!, g.nodes.find((x) => x.t === 'topic' && !x.root)!, g.nodes.find((x) => x.t === 'concept')!]) {
        const { canvas, calls } = recordingCanvas();
        const r = createRenderer(canvas, g);
        r.resize(1000, 1000, 1);
        r.draw(fitNode(n, { w: 1000, h: 1000 }, 1), stateOf({ visible: new Set([n.id]), reducedMotion: true }));
        const f = calls.findIndex((c) => c.m === 'fill');
        const glow = calls.slice(0, f).find((c) => c.m === 'drawImage')!;
        expect(glow, `${n.id} has a glow`).toBeDefined();
        const body = calls.slice(0, f).filter((c) => c.m === 'setTransform').at(-1)!.args as number[];
        const [R, , , , sx, sy] = body;
        expect(R).toBeGreaterThanOrEqual(12);
        const sprite = sprites.find((s) => s.canvas === glow.args[0])!;
        const [, dx, dy, dw, dh] = glow.args as number[];
        let worst = 0;
        for (let ri = 0; ri <= 20; ri++) {
          for (let ti = 0; ti < 72; ti++) {
            const rr = (R * ri) / 20;
            const th = (Math.PI * 2 * ti) / 72;
            const px = sx + rr * Math.cos(th);
            const py = sy + rr * Math.sin(th);
            const u = ((px - dx) / dw) * sprite.canvas.width;
            const v = ((py - dy) / dh) * sprite.canvas.height;
            worst = Math.max(worst, spriteAlphaAt(sprite.calls, u, v));
          }
        }
        expect(worst, `${n.id} R=${R.toFixed(1)}: max glow alpha inside the body`).toBeLessThanOrEqual(0.02);
        // The glow is still there just outside the rim, all the way round.
        for (let ti = 0; ti < 8; ti++) {
          const th = (Math.PI * 2 * ti) / 8;
          let peak = 0;
          for (let rr = R; rr <= 1.6 * R; rr += R / 40) {
            const u = ((sx + rr * Math.cos(th) - dx) / dw) * sprite.canvas.width;
            const v = ((sy + rr * Math.sin(th) - dy) / dh) * sprite.canvas.height;
            peak = Math.max(peak, spriteAlphaAt(sprite.calls, u, v));
          }
          expect(peak, `${n.id} glow outside the rim at ${ti * 45}°`).toBeGreaterThan(0.2);
        }
      }
    });
  });

  test('concept glow fades in from R = 8 px (off) to R = 12 px (full) (final fix F4)', () => {
    withSprites(() => {
      const n = g.nodes.find((x) => x.t === 'concept')!;
      const view = { w: 1000, h: 1000 };
      const ratio = (R: number): number => {
        const k = R / n.r;
        const { canvas, calls } = recordingCanvas();
        const r = createRenderer(canvas, g);
        r.resize(view.w, view.h, 1);
        r.draw({ x: n.x - view.w / (2 * k), y: n.y - view.h / (2 * k), k }, stateOf({ visible: new Set([n.id]), reducedMotion: true }));
        const f = calls.findIndex((c) => c.m === 'fill');
        expect(f).toBeGreaterThanOrEqual(0);
        const glow = calls.slice(0, f).filter((c) => c.m === 'drawImage');
        if (glow.length === 0) return 0;
        return glow[0].alpha / calls[f].alpha;
      };
      expect(ratio(8)).toBe(0);
      expect(ratio(10)).toBeCloseTo(0.5, 6);
      expect(ratio(12)).toBeCloseTo(1, 6);
      expect(ratio(16)).toBeCloseTo(1, 6);
      expect(ratio(9)).toBeCloseTo(0.25, 6);
    });
  });

  test('droplet body is clear glass: centre alpha 0.12–0.22, edge alpha 0.45–0.6', () => {
    const root = g.nodes.find((n) => n.root)!;
    const { canvas, calls } = recordingCanvas();
    const r = createRenderer(canvas, g);
    r.resize(1000, 1000, 1);
    r.draw(fitNode(root, { w: 1000, h: 1000 }, 1), stateOf({ visible: new Set([root.id]) }));
    const body = calls.find((c) => c.m === 'fill')!.fillStyle as { stops: string[] };
    const a = body.stops.map(alphaOf);
    expect(a[0]).toBeGreaterThanOrEqual(0.12);
    expect(a[0]).toBeLessThanOrEqual(0.22);
    expect(a[a.length - 1]).toBeGreaterThanOrEqual(0.45);
    expect(a[a.length - 1]).toBeLessThanOrEqual(0.6);
  });

  test('droplet rim is a thin 1–1.5 px screen ring drawn right after the body', () => {
    const root = g.nodes.find((n) => n.root)!;
    const { canvas, calls } = recordingCanvas();
    const r = createRenderer(canvas, g);
    r.resize(1000, 1000, 1);
    const cam = fitNode(root, { w: 1000, h: 1000 }, 1);
    r.draw(cam, stateOf({ visible: new Set([root.id]) }));
    const R = screenRadius(root, cam.k);
    const f = calls.findIndex((c) => c.m === 'fill');
    const width = calls.slice(f).find((c) => c.m === 'set:lineWidth')!;
    expect(Number(width.args[0]) * R).toBeGreaterThanOrEqual(1);
    expect(Number(width.args[0]) * R).toBeLessThanOrEqual(1.5);
    expect(calls.slice(f).some((c) => c.m === 'stroke')).toBe(true);
  });

  test('light and dark build the droplet layers with identical alpha rules', () => {
    const el = document.documentElement;
    const alphas = (): number[] =>
      withSprites((sprites) => {
        const { canvas, calls } = recordingCanvas();
        createRenderer(canvas, g);
        // Every gradient built for the theme (main canvas: body and rim; sprites: glow and glass), in creation order.
        const grads = [calls, ...sprites.map((s) => s.calls)].flat().filter((c) => c.m === 'createRadialGradient' || c.m === 'createLinearGradient');
        expect(grads.length).toBeGreaterThan(0);
        // Gradient stop colours reduced to their alpha.
        return grads.flatMap((c) => (c.ret as { stops: string[] }).stops).map(alphaOf);
      });
    el.dataset.theme = 'light';
    const light = alphas();
    el.dataset.theme = 'dark';
    el.style.setProperty('--c-topic', '#a5b4fc');
    try {
      const dark = alphas();
      expect(light.length).toBeGreaterThan(0);
      expect(dark).toEqual(light);
    } finally {
      delete el.dataset.theme;
      el.style.removeProperty('--c-topic');
    }
  });

  test('refreshTheme rebuilds every droplet sprite', () => {
    withSprites((sprites) => {
      const { canvas, calls } = recordingCanvas();
      const r = createRenderer(canvas, g);
      r.resize(1000, 1000, 2);
      const cam = fitNode(g.nodes[0], { w: 1000, h: 1000 }, 1);
      r.draw(cam, stateOf());
      const before = new Set(calls.filter((c) => c.m === 'drawImage').map((c) => c.args[0]));
      expect(before.size).toBeGreaterThan(0);
      const built = sprites.length;
      r.refreshTheme();
      expect(sprites.length).toBeGreaterThan(built);
      calls.length = 0;
      r.draw(cam, stateOf());
      const after = calls.filter((c) => c.m === 'drawImage').map((c) => c.args[0]);
      expect(after.length).toBeGreaterThan(0);
      for (const img of after) expect(before.has(img)).toBe(false);
    });
  });

  test('ctx.font is only assigned when it changes', () => {
    const { canvas, calls } = recordingCanvas();
    const r = createRenderer(canvas, g);
    r.resize(1000, 1000, 1);
    r.draw(fitNode(g.nodes[0], { w: 1000, h: 1000 }, 0), stateOf());
    const fonts = calls.filter((c) => c.m === 'set:font').map((c) => String(c.args[0]));
    for (let i = 1; i < fonts.length; i++) expect(fonts[i]).not.toBe(fonts[i - 1]);
  });

  test('ink and muted text colours come from --c-ink / --c-muted', () => {
    document.documentElement.style.setProperty('--c-ink', '#010203');
    try {
      const concept = g.nodes.find((n) => n.id === 'wiki/concepts/context-compaction')!;
      const { canvas, calls } = recordingCanvas();
      const r = createRenderer(canvas, g);
      r.resize(800, 600, 1);
      r.draw(fitNode(concept, { w: 800, h: 600 }, 1), stateOf());
      const label = calls.find((c) => c.m === 'fillText' && c.args[0] === concept.l)!;
      expect(label.fillStyle).toBe('#010203');
    } finally {
      document.documentElement.style.removeProperty('--c-ink');
    }
  });

  test('ViewState.rels (Task 13) hides edges whose rel is deselected, but never gates `by` edges', () => {
    const proposesIdx = REL.indexOf('proposes');
    const challengesIdx = REL.indexOf('challenges');
    const concept = g.nodes.find((n) => n.id === 'wiki/concepts/context-compaction')!;

    // Hovering context-compaction normally highlights the paper's "proposes" pill.
    const allRels = recordingCanvas();
    const r1 = createRenderer(allRels.canvas, g);
    r1.resize(800, 600, 1);
    r1.draw(fitNode(concept, { w: 800, h: 600 }, 1), stateOf({ hover: concept.id, neighbors: new Set(['wiki/topics/context', 'wiki/papers/202611-sample-paper']) }));
    expect(texts(allRels.calls)).toContain(REL_LABEL.proposes);

    // Deselecting `proposes` (keeping every other rel, including `challenges`) drops that pill.
    const noProposes = recordingCanvas();
    const r2 = createRenderer(noProposes.canvas, g);
    r2.resize(800, 600, 1);
    const rels = new Set(REL.map((_, i) => i).filter((i) => i !== proposesIdx));
    expect(rels.has(challengesIdx)).toBe(true);
    r2.draw(fitNode(concept, { w: 800, h: 600 }, 1), stateOf({ hover: concept.id, neighbors: new Set(['wiki/topics/context', 'wiki/papers/202611-sample-paper']), rels }));
    expect(texts(noProposes.calls)).not.toContain(REL_LABEL.proposes);

    // `by` edges (entity<->source) still draw with showEntities regardless of `rels`.
    const entity = g.nodes.find((n) => n.t === 'entity')!;
    const noRelsAtAll = recordingCanvas();
    const r3 = createRenderer(noRelsAtAll.canvas, g);
    r3.resize(800, 600, 1);
    const entityFill = (calls: Call[]) => calls.some((c) => c.m === 'fill' && styleHas(c.fillStyle, '18,52,86'));
    r3.draw(fitNode(entity, { w: 800, h: 600 }, 1), stateOf({ showEntities: true, rels: new Set() }));
    expect(entityFill(noRelsAtAll.calls)).toBe(true);
  });

  // --- polish G2: no re-render stutter on zoom.
  describe('2,000-node crossfade cost (polish G2)', () => {
    let big: GraphData;
    beforeAll(() => {
      big = buildGraph(synthIndex(2000), {});
    });
    const bigState = (over: Partial<ViewState> = {}): ViewState => ({ visible: new Set(big.nodes.map((n) => n.id)), reducedMotion: false, time: 1234, ...over });
    /** Camera at zoom `k` centred on the root, 1440 × 900 like the perf harness. */
    const camAt = (k: number) => {
      const root = big.nodes.find((n) => n.root)!;
      return { x: root.x - 720 / k, y: root.y - 450 / k, k };
    };

    test('small droplets are batched into one path per colour: fills stay far below the node count in the L0↔L1 crossfade', () => {
      const { canvas, calls } = recordingCanvas();
      const r = createRenderer(canvas, big);
      r.resize(1440, 900, 2);
      for (const k of [0.55, 0.6, 0.66, 1.0]) {
        calls.length = 0;
        r.draw(camAt(k), bigState());
        // Droplets drawn individually: only those at least SMALL_R (8 px) on screen. Everything smaller shares a few per-colour paths.
        const bigOnes = big.nodes.filter((n) => screenRadius(n, k) >= 8).length;
        const fills = calls.filter((c) => c.m === 'fill').length;
        expect(fills, `fills at k=${k}`).toBeLessThanOrEqual(bigOnes + 4 * 7 + 1);
        expect(calls.filter((c) => c.m === 'bezierCurveTo').length).toBeLessThanOrEqual(8 * bigOnes);
        // The sources are still drawn (as arcs inside the batched paths).
        expect(calls.filter((c) => c.m === 'arc').length, `arcs at k=${k}`).toBeGreaterThan(100);
      }
    });

    test('the hovered small node stays a full droplet; its unhovered neighbours are batched', () => {
      const papers = big.nodes.filter((n) => n.t === 'paper');
      const paper = papers[0];
      const near = papers.slice(1).sort((a, b) => Math.hypot(a.x - paper.x, a.y - paper.y) - Math.hypot(b.x - paper.x, b.y - paper.y))[0];
      const { canvas, calls } = recordingCanvas();
      const r = createRenderer(canvas, big);
      r.resize(1440, 900, 1);
      const cam = { x: paper.x - 720, y: paper.y - 450, k: 1 };
      r.draw(cam, bigState({ visible: new Set([paper.id, near.id]), hover: paper.id, neighbors: new Set([near.id]) }));
      // Exactly one wobbling outline (8 segments): the hovered 6 px paper. The other paper is an arc in a batched path.
      expect(calls.filter((c) => c.m === 'bezierCurveTo')).toHaveLength(8);
      expect(calls.filter((c) => c.m === 'arc').length).toBeGreaterThanOrEqual(1);
    });

    test('nodes under 0.6 screen px are not drawn, nor their edges', () => {
      const tiny: GraphData = {
        nodes: [
          { id: 'wiki/papers/a', t: 'paper', l: 'A', s: '', tp: [], x: 0, y: 0, r: 0.5 },
          { id: 'wiki/papers/b', t: 'paper', l: 'B', s: '', tp: [], x: 50, y: 0, r: 0.5 },
        ],
        edges: [{ a: 0, b: 1, r: 0 }],
        al: {},
      };
      const { canvas, calls } = recordingCanvas();
      const r = createRenderer(canvas, tiny);
      r.resize(200, 200, 1);
      r.draw({ x: -100, y: -100, k: 1 }, { visible: new Set(['wiki/papers/a', 'wiki/papers/b']), reducedMotion: true, time: 0 });
      expect(calls.filter((c) => c.m === 'arc')).toHaveLength(0);
      expect(calls.filter((c) => c.m === 'quadraticCurveTo')).toHaveLength(0);
    });

    test('label and pill widths are measured once per font and text, never again on later frames', () => {
      const topic = big.nodes.find((n) => n.t === 'topic' && !n.root)!;
      const { canvas, calls } = recordingCanvas();
      const r = createRenderer(canvas, big);
      r.resize(1440, 900, 1);
      const st = bigState({ hover: topic.id, neighbors: new Set(big.nodes.map((n) => n.id)) });
      r.draw(camAt(0.6), st);
      expect(calls.some((c) => c.m === 'measureText')).toBe(true);
      calls.length = 0;
      r.draw(camAt(0.6), { ...st, time: 2000 });
      r.draw(camAt(0.6), { ...st, time: 3000 });
      expect(calls.filter((c) => c.m === 'measureText')).toHaveLength(0);
    });

    test('haloed labels are cached sprites: no strokeText on the main canvas once built, and no rebuild on later frames', () => {
      withSprites((sprites) => {
        const { canvas, calls } = recordingCanvas();
        const r = createRenderer(canvas, big);
        r.resize(1440, 900, 2);
        const cam = camAt(0.66);
        // Sprites are built under a per-frame budget, so the first few frames may still stroke some labels directly.
        for (let f = 0; f < 40; f++) r.draw(cam, bigState({ time: 1000 + 16 * f }));
        const built = sprites.length;
        calls.length = 0;
        r.draw(cam, bigState({ time: 2000 }));
        expect(calls.filter((c) => c.m === 'strokeText')).toHaveLength(0);
        expect(calls.filter((c) => c.m === 'drawImage').length).toBeGreaterThan(100);
        expect(sprites.length).toBe(built);
        // Each sprite holds its text: halo stroke, then fill.
        const spriteTexts = sprites.flatMap((s) => s.calls.filter((c) => c.m === 'fillText').map((c) => String(c.args[0])));
        expect(spriteTexts).toContain(big.nodes.find((n) => n.root)!.l);
      });
    });

    test('label sprites map 1:1 to device pixels: drawn size × dpr equals the sprite canvas size (dpr 2 and 1.5)', () => {
      for (const dpr of [2, 1.5]) {
        withSprites((sprites) => {
          const { canvas, calls } = recordingCanvas();
          const r = createRenderer(canvas, big);
          r.resize(1440, 900, dpr);
          r.draw(camAt(0.66), bigState());
          const labelCanvases = new Set(sprites.filter((s) => s.calls.some((c) => c.m === 'fillText')).map((s) => s.canvas));
          const draws = calls.filter((c) => c.m === 'drawImage' && labelCanvases.has(c.args[0] as HTMLCanvasElement));
          expect(draws.length, `label sprite draws at dpr ${dpr}`).toBeGreaterThan(0);
          for (const d of draws) {
            const cv = d.args[0] as HTMLCanvasElement;
            expect(Number(d.args[3]) * dpr, `width at dpr ${dpr}`).toBeCloseTo(cv.width, 9);
            expect(Number(d.args[4]) * dpr, `height at dpr ${dpr}`).toBeCloseTo(cv.height, 9);
          }
        });
      }
    });

    test('label sprites are rebuilt after refreshTheme and after a DPR change, not otherwise (polish G5)', () => {
      withSprites((sprites) => {
        const labelSprites = () => sprites.filter((s) => s.calls.some((c) => c.m === 'fillText')).length;
        const { canvas } = recordingCanvas();
        const r = createRenderer(canvas, big);
        r.resize(1440, 900, 2);
        const root = big.nodes.find((n) => n.root)!;
        const st = bigState({ visible: new Set([root.id]) });
        const cam = camAt(1);
        r.draw(cam, st);
        const first = labelSprites();
        expect(first).toBe(2); // name line + "N 份素材"
        r.draw(cam, { ...st, time: 5000 });
        expect(labelSprites()).toBe(first);
        r.refreshTheme();
        r.draw(cam, st);
        expect(labelSprites()).toBe(2 * first);
        r.resize(1440, 900, 1.5);
        r.draw(cam, st);
        expect(labelSprites()).toBe(3 * first);
        r.resize(1440, 900, 1.5);
        r.draw(cam, st);
        expect(labelSprites()).toBe(3 * first);
      });
    });

    test('the direct-draw fallback puts the text on the same device pixel as its sprite (no half-pixel jump, polish G5)', () => {
      const root = big.nodes.find((n) => n.root)!;
      const cam = { x: root.x - 720 / 1 + 0.37, y: root.y - 450 + 0.29, k: 1 };
      const st = bigState({ visible: new Set([root.id]), reducedMotion: true });
      const dpr = 1.5;
      const direct = recordingCanvas();
      const rd = createRenderer(direct.canvas, big);
      rd.resize(1440, 900, dpr);
      rd.draw(cam, st);
      const text = direct.calls.find((c) => c.m === 'fillText' && c.args[0] === root.l)!;
      withSprites((sprites) => {
        const sp = recordingCanvas();
        const rs = createRenderer(sp.canvas, big);
        rs.resize(1440, 900, dpr);
        rs.draw(cam, st);
        const spriteCv = sprites.find((s) => s.calls.some((c) => c.m === 'fillText' && c.args[0] === root.l))!;
        const inner = spriteCv.calls.find((c) => c.m === 'fillText')!;
        const img = sp.calls.find((c) => c.m === 'drawImage' && c.args[0] === spriteCv.canvas)!;
        // Same text origin: sprite top-left + the text's offset inside the sprite.
        expect(Number(text.args[1])).toBeCloseTo(Number(img.args[1]) + Number(inner.args[1]), 9);
        expect(Number(text.args[2])).toBeCloseTo(Number(img.args[2]) + Number(inner.args[2]), 9);
        // And that origin sits on a device pixel.
        expect(Number(img.args[1]) * dpr).toBeCloseTo(Math.round(Number(img.args[1]) * dpr), 9);
      });
    });

    test('label sprites are built at most LABEL_SPRITES_PER_FRAME per frame', () => {
      withSprites((sprites) => {
        const { canvas } = recordingCanvas();
        const r = createRenderer(canvas, big);
        const before = sprites.length;
        r.resize(1440, 900, 2);
        r.draw(camAt(0.66), bigState());
        expect(sprites.length - before).toBeLessThanOrEqual(32 + 2);
      });
    });
  });
});

