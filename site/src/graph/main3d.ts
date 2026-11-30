/**
 * SPIKE (branch spike/graph-3d, v2): the homepage graph in 3D.
 *
 * Kept from main.ts (copied verbatim, not shared, so the 2D code stays
 * untouched): theme toggle, side preview panel, search (instant + Pagefind
 * fallback) and the filter popover.
 *
 * v2:
 * - Positions come from the build-time 3D force layout (`layout3d.ts`,
 *   shipped in `graph-3d.json`): a real volumetric cloud, same every load.
 * - Drawing is ours, not 3d-force-graph's: three InstancedMesh sphere tiers
 *   (3 draw calls for any node count) and one merged LineSegments for all
 *   links, plus a small highlight layer (bright links).
 *   3d-force-graph still runs the camera (trackball), drag, hover picking
 *   and the d3-force-3d engine; its node objects are invisible proxies.
 * - Drag: the engine runs the same forces as the build (`forces3d.ts`) with
 *   our own `heat` instead of d3's alpha, so the committed layout is near
 *   equilibrium and only the dragged node's neighbourhood moves. After
 *   release, heat decays to 0 over COOL_MS and the engine stops.
 * - Labels only on root and topics (CSS2D), faded by depth; everything
 *   else via a hover tooltip.
 * - Idle pause (hard requirement): the rAF loop pauses once there is no
 *   input, camera tween, drag cool-down, intro or drift for IDLE_MS, and
 *   on hidden tabs.
 */
import ForceGraph3D from '3d-force-graph';
import { forceManyBody } from 'd3-force-3d';
import {
  AdditiveBlending,
  AmbientLight,
  NormalBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  Fog,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Quaternion,
  Raycaster,
  SphereGeometry,
  Vector2,
  Vector3,
  type Object3D,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { TrackballControls } from 'three/examples/jsm/controls/TrackballControls.js';
import type { GNode } from './build';
import type { GNode3, GraphData3 } from './layout3d';
import type { PageId } from '../lib/content-index';
import { BASE, toRoute } from '../lib/routes';
import { TYPE_LABEL } from '../lib/labels';
import { relatedSources } from './interaction';
import { searchNodes } from './search';
import { applyFilters, DEFAULT_FILTERS, normalizeDateRange, type Filters, type SourceType } from './filters';
import { REL_LABEL } from '../lib/labels';
import type { Rel } from '../lib/schema';
import { CHARGE_DISTANCE_MAX, CHARGE_THETA, chargeStrength, linkDistance, makeLinkStrength } from './forces3d';
import { applyRippleOverrides, patchRippleMaterial, RIPPLE, RippleTier, RippleWaves, rippleUniforms, syncRippleUniforms } from './ripple3d';
import { L1_AT, L2_AT, levelOf } from './lod';
import { type GraphView, decodeView, encodeView } from './hash';

type ScreenRect = { x0: number; y0: number; x1: number; y1: number };
type Level = 0 | 1 | 2;

const ALL_RELS = Object.keys(REL_LABEL) as Rel[];
const NARROW = 640;
const THEME_KEY = 'starlight-theme';
const SEARCH_LIMIT = 8;
const PAGEFIND_LIMIT = 5;

/** Camera flight length (ms); 0 under prefers-reduced-motion. */
const FLY_MS = 900;
/** No input, tween, cool-down, intro or drift for this long → pauseAnimation(). */
const IDLE_MS = 1500;
/** Intro: positions ease from INTRO_FROM × final to final over INTRO_MS. */
const INTRO_MS = 1300;
const INTRO_FROM = 0.05;
/** After the intro, the camera drifts round the graph this long (unless touched), then the loop pauses. */
const DRIFT_MS = 9000;
const DRIFT_RAD_PER_MS = 0.00011;
/** Drag physics: heat while a node is held, and how long it cools after release. */
const DRAG_HEAT = 0.3;
const COOL_MS = 2500;
/** Spring constant (× heat) pulling every node back toward its build-time position while the engine runs. */
const ANCHOR = 0.06;
/** Drag simulates the dragged node's neighbourhood only: this many link hops, at most this many nodes. */
const ACTIVE_HOPS = 3;
const ACTIVE_MAX = 400;

/** Keyboard zoom (`+`/`-`): one step and the short flight that shows it. */
const KEY_ZOOM = 1.25;
const KEY_FLY_MS = 160;
/** The settled view is written to the hash this long after the last camera change, and at the latest this long after the first. */
const HASH_DELAY_MS = 300;
const HASH_MAX_WAIT_MS = 900;
/**
 * v6 level↔distance mapping. The 2D graph picks its level from the camera
 * zoom `k` (`lod.ts`); a 3D camera has no `k`, so we read one off the
 * distance to the view target: the home view counts as `K_HOME` (the 2D
 * overview zoom at a desktop viewport) and halving the distance doubles it.
 * `levelOf3d` then reuses the 2D thresholds, so `data-level` means the same
 * thing in both versions and three `+` steps (1.25³ ≈ 1.95) cross into L1
 * exactly as they do in 2D.
 */
const K_HOME = 0.33;
/** Fraction of a level's distance band kept clear of its edges when a flight claims that level. */
const BAND_MARGIN = 0.05;

const BAR_PIECES = '.graph-brand, .graph-search, .graph-bar__actions';

/** Screen rects of the top bar's visible pieces, in `root`'s CSS px (copied from main.ts, final fix F5). */
function barRects(bar: HTMLElement, root: HTMLElement): ScreenRect[] {
  const o = root.getBoundingClientRect();
  const out: ScreenRect[] = [];
  const pieces = bar.querySelectorAll<HTMLElement>(BAR_PIECES);
  for (const el of pieces.length > 0 ? Array.from(pieces) : [bar]) {
    const b = el.getBoundingClientRect();
    if (b.width <= 0 || b.height <= 0) continue;
    out.push({ x0: b.left - o.left, y0: b.top - o.top, x1: b.right - o.left, y1: b.bottom - o.top });
  }
  return out;
}

const overlaps = (a: ScreenRect, b: ScreenRect): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Sphere radius in world units, from importance `w` (concepts, topics) or degree (sources, entities). */
function radius3(n: GNode, deg: number): number {
  if (n.root) return 34;
  if (n.t === 'topic') return 20 + Math.min(8, Math.sqrt(n.n ?? 0) * 1.2);
  if (n.t === 'concept') return Math.min(14, 5 + Math.sqrt(n.w ?? deg) * 1.3);
  if (n.t === 'entity') return Math.min(7, 2.6 + Math.sqrt(deg) * 0.7);
  return Math.min(8, 3.4 + Math.sqrt(deg) * 0.8);
}

const easeOutCubic = (k: number): number => 1 - (1 - k) ** 3;
const easeInOutCubic = (k: number): number => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Principal axes of the node cloud (longest first), by Jacobi eigen-decomposition of the 3×3 covariance. */
function principalAxes(ns: { x: number; y: number; z: number }[]): Vector3[] {
  const m = [0, 0, 0];
  for (const n of ns) {
    m[0] += n.x / ns.length;
    m[1] += n.y / ns.length;
    m[2] += n.z / ns.length;
  }
  const a = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const n of ns) {
    const d = [n.x - m[0], n.y - m[1], n.z - m[2]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) a[i][j] += d[i] * d[j];
  }
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 30; sweep++) {
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(a[p][q]) < 1e-9) continue;
      const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]);
      const c = Math.cos(th);
      const s = Math.sin(th);
      for (let k = 0; k < 3; k++) {
        const akp = a[k][p];
        const akq = a[k][q];
        a[k][p] = c * akp - s * akq;
        a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < 3; k++) {
        const apk = a[p][k];
        const aqk = a[q][k];
        a[p][k] = c * apk - s * aqk;
        a[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < 3; k++) {
        const vkp = v[k][p];
        const vkq = v[k][q];
        v[k][p] = c * vkp - s * vkq;
        v[k][q] = s * vkp + c * vkq;
      }
    }
  }
  return [0, 1, 2]
    .map((i) => ({ e: a[i][i], v: new Vector3(v[0][i], v[1][i], v[2][i]).normalize() }))
    .sort((p, q) => q.e - p.e)
    .map((x) => x.v);
}

/** A soft round dot for the directional particles. */
function dotTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return new CanvasTexture(c);
}

function media(q: string): MediaQueryList | null {
  try {
    return typeof matchMedia === 'function' ? matchMedia(q) : null;
  } catch {
    return null;
  }
}

function storedTheme(): string | null {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

/** Theme toggle and auto-theme tracking. Works even when the graph data fails to load. */
function setupTheme(root: HTMLElement, onChange: () => void): void {
  const html = document.documentElement;
  const btn = root.querySelector<HTMLButtonElement>('#graph-theme-btn');
  const dark = media('(prefers-color-scheme: dark)');
  const sync = (): void => {
    const isDark = html.dataset.theme === 'dark';
    if (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? '切换到浅色模式' : '切换到深色模式');
      btn.title = isDark ? '浅色模式' : '深色模式';
    }
  };
  const apply = (t: 'light' | 'dark'): void => {
    if (html.dataset.theme === t) return sync();
    html.dataset.theme = t;
    sync();
    onChange();
  };
  const fromStore = (): void => {
    const s = storedTheme();
    apply(s === 'light' || s === 'dark' ? s : dark?.matches ? 'dark' : 'light');
  };
  btn?.addEventListener('click', () => {
    const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* storage blocked: the toggle still works for this page view */
    }
    apply(next);
  });
  dark?.addEventListener('change', () => {
    const s = storedTheme();
    if (s !== 'light' && s !== 'dark') fromStore();
  });
  // Back from a content page (bfcache): the theme may have been changed there.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) fromStore();
  });
  sync();
}

/** `graph-3d.json` (build-time 3D layout); `?synth=2000` loads the synthetic 2,000-node scale demo instead. */
async function loadGraph(): Promise<GraphData3 | null> {
  const synth = new URLSearchParams(location.search).get('synth') === '2000';
  try {
    const res = await fetch(`${BASE}/data/${synth ? 'graph-synth-2000.json' : 'graph-3d.json'}`);
    if (!res.ok) return null;
    const data = (await res.json()) as GraphData3;
    return Array.isArray(data?.nodes) && Array.isArray(data.edges) ? data : null;
  } catch {
    return null;
  }
}

/** Preview JSON `insight` per source, fetched once; null when missing or the request fails. */
const insights = new Map<PageId, Promise<string | null>>();
function loadInsight(id: PageId): Promise<string | null> {
  let p = insights.get(id);
  if (!p) {
    // A failed request (network error, non-2xx, bad JSON) is dropped from the cache so a later open retries.
    p = fetch(encodeURI(`${BASE}/data/previews/${id}.json`))
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((j: { insight?: unknown } | null) => (j && typeof j.insight === 'string' && j.insight ? j.insight : null))
      .catch(() => {
        insights.delete(id);
        return null;
      });
    insights.set(id, p);
  }
  return p;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Side preview panel (bottom sheet on narrow screens). All data goes in via textContent. */
function createPanel(root: HTMLElement, data: GraphData3, onClose: () => void, onToggle: () => void) {
  const panel = root.querySelector<HTMLElement>('.graph-panel')!;
  const type = panel.querySelector<HTMLElement>('.graph-panel__type')!;
  const title = panel.querySelector<HTMLElement>('.graph-panel__title')!;
  const summary = panel.querySelector<HTMLElement>('.graph-panel__summary')!;
  const open = panel.querySelector<HTMLAnchorElement>('.graph-panel__open')!;
  const related = panel.querySelector<HTMLElement>('.graph-panel__related')!;
  const list = panel.querySelector<HTMLElement>('.graph-panel__list')!;
  panel.querySelector('.graph-panel__close')?.addEventListener('click', onClose);
  let token = 0;

  const relatedItem = (n: GNode, t: number): HTMLElement => {
    const li = el('li', 'graph-panel__item');
    const a = el('a', 'graph-panel__item-link');
    a.href = toRoute(n.id);
    a.dataset.type = n.t;
    a.append(el('span', 'graph-panel__item-title', n.l));
    const meta = [TYPE_LABEL[n.t], n.o, n.d].filter(Boolean).join(' · ');
    a.append(el('span', 'graph-panel__item-meta', meta));
    li.append(a);
    const text = el('p', 'graph-panel__item-insight is-pending', n.s);
    li.append(text);
    void loadInsight(n.id).then((s) => {
      if (t !== token) return;
      if (s) text.textContent = s;
      text.classList.remove('is-pending');
    });
    return li;
  };

  return {
    show(n: GNode): void {
      const t = ++token;
      type.textContent = TYPE_LABEL[n.t] || '';
      type.dataset.type = n.t;
      title.textContent = n.l;
      summary.textContent = n.s || '暂无摘要。';
      open.href = toRoute(n.id);
      list.replaceChildren();
      if (n.t === 'topic' || n.t === 'concept') {
        const items = relatedSources(n.id, data, 3);
        if (items.length === 0) list.append(el('li', 'graph-panel__empty', '还没有相关素材。'));
        for (const s of items) list.append(relatedItem(s, t));
        related.hidden = false;
      } else {
        related.hidden = true;
      }
      panel.scrollTop = 0;
      panel.dataset.open = '';
      panel.setAttribute('aria-hidden', 'false');
      onToggle();
    },
    hide(): void {
      token++;
      delete panel.dataset.open;
      panel.setAttribute('aria-hidden', 'true');
      onToggle();
    },
    get isOpen(): boolean {
      return panel.dataset.open !== undefined;
    },
    /** The open panel's box in canvas CSS px (its resting place, ignoring the slide-in transform), or null when closed. */
    rect(): ScreenRect | null {
      if (panel.dataset.open === undefined) return null;
      return { x0: panel.offsetLeft, y0: panel.offsetTop, x1: panel.offsetLeft + panel.offsetWidth, y1: panel.offsetTop + panel.offsetHeight };
    },
    element: panel,
    /** Viewport area left uncovered by the open panel, for centring a focused node. */
    freeArea(w: number, h: number): { w: number; h: number } {
      if (panel.dataset.open === undefined) return { w, h };
      return w >= NARROW ? { w: Math.max(240, w - panel.offsetWidth - 16), h } : { w, h: Math.max(160, h - panel.offsetHeight) };
    },
  };
}

export async function initGraph3d(root: HTMLElement): Promise<void> {
  const host = root.querySelector<HTMLElement>('.graph-canvas');
  const status = root.querySelector<HTMLElement>('.graph-status');
  if (!host) return;
  let onTheme: () => void = () => {};
  setupTheme(root, () => onTheme());

  const data = await loadGraph();
  if (!data || data.nodes.length === 0) {
    if (status) {
      status.textContent = data ? '图谱里还没有内容。' : '图谱数据加载失败，请刷新重试，或从“目录”浏览全部页面。';
      status.dataset.state = 'error';
    }
    return;
  }
  status?.remove();

  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  /** Filter result, one stable Set (filters copy into it). */
  const visible: Set<PageId> = new Set(byId.keys());
  let showEntities = DEFAULT_FILTERS.entities;
  let rels = new Set<number>(ALL_RELS.map((_, i) => i));
  const reducedMq = media('(prefers-reduced-motion: reduce)');
  const reduced = (): boolean => reducedMq?.matches === true;
  let filters: Filters = { types: new Set(DEFAULT_FILTERS.types), rels: new Set(DEFAULT_FILTERS.rels), entities: DEFAULT_FILTERS.entities };
  const ids = new Set<PageId>(byId.keys());
  const bar = root.querySelector<HTMLElement>('.graph-bar');
  /**
   * Layout measurements the camera and the label placer need every frame
   * (top-bar height, the rects labels must keep clear of). Reading them from
   * the DOM per frame would thrash layout, so they are cached and dropped
   * whenever the bar, the panel or the window changes size.
   */
  let barHv = -1;
  let resCache: ScreenRect[] | null = null;
  let homeD = 0;
  const barH = (): number => (barHv >= 0 ? barHv : (barHv = bar ? bar.offsetTop + bar.offsetHeight : 0));
  const panel = createPanel(
    root,
    data,
    () => clearFocus(),
    () => {
      resCache = null;
    },
  );
  /** Screen areas no node label may cover: the top bar's visible pieces and the open preview panel. */
  const reserved = (): ScreenRect[] => {
    if (resCache) return resCache;
    const res = bar ? barRects(bar, root) : [];
    const p = panel.rect();
    if (p) res.push(p);
    return (resCache = res);
  };
  const invalidateLayout = (): void => {
    barHv = -1;
    resCache = null;
    homeD = 0;
  };

  // ------------------------------------------------------------ 3D data

  type N3 = GNode3 & { rad: number; vx?: number; vy?: number; vz?: number; fx?: number; fy?: number; fz?: number; __proxy?: Mesh };
  type L3 = { source: N3; target: N3; r: number; i: number };
  const deg = new Array<number>(data.nodes.length).fill(0);
  for (const e of data.edges) {
    deg[e.a]++;
    deg[e.b]++;
  }
  const nodes3: N3[] = data.nodes.map((n, i) => {
    const o: N3 = { ...n, rad: radius3(n, deg[i]) };
    // Root and topics are fixed in the build layout; pin them here too so the browser forces have the same equilibrium.
    if (n.root || n.t === 'topic') {
      o.fx = n.x;
      o.fy = n.y;
      o.fz = n.z;
    }
    return o;
  });
  const n3ById = new Map(nodes3.map((n) => [n.id, n]));
  const links3: L3[] = data.edges.map((e, i) => ({ source: nodes3[e.a], target: nodes3[e.b], r: e.r, i }));
  const linksOf = new Map<N3, L3[]>(nodes3.map((n) => [n, []]));
  for (const l of links3) {
    linksOf.get(l.source)!.push(l);
    linksOf.get(l.target)!.push(l);
  }
  const maxDeg = Math.max(1, ...deg);
  const nodeVisible = (n: N3): boolean => visible.has(n.id) && (n.t !== 'entity' || showEntities);
  const linkVisible = (l: L3): boolean =>
    nodeVisible(l.source) && nodeVisible(l.target) && (l.r >= ALL_RELS.length ? showEntities : rels.has(l.r));

  let hover: N3 | null = null;
  let dragging: N3 | null = null;
  let focus: PageId | undefined;
  const hiNodes = new Set<N3>();
  let hiList: L3[] = [];
  const centre = (): N3 | null => hover ?? (focus !== undefined ? n3ById.get(focus) ?? null : null);

  // ------------------------------------------------------------- colours

  const css = (name: string, from: Element = document.documentElement): string =>
    getComputedStyle(from).getPropertyValue(name).trim() || '#64748b';
  const isDark = (): boolean => document.documentElement.dataset.theme === 'dark';
  /** v5: the photo backdrop is dark in both themes, so with it on the graph is painted as a dark scene. */
  const sceneDark = (): boolean => isDark() || root.dataset.photo !== undefined;
  /** Light-theme tokens. Dark mode: the site's dark tokens are pastel text colours that read as washed-out white on a lit sphere, so spheres use a mid tone. */
  const LIGHT_TOKEN: Record<string, string> = {
    topic: '#3730a3', concept: '#0f766e', paper: '#1d4ed8', blog: '#b45309', video: '#be123c', podcast: '#6d28d9', entity: '#475569',
  };
  const typeColor = new Map<string, Color>();
  const bg = new Color();
  const accent = new Color();
  const neutral = new Color();
  let linkOpacity = 0.2;
  // Scene colours are read from the canvas host: with the photo on, GraphApp.astro gives it the dark tokens.
  const paintColors = (): void => {
    const dark = sceneDark();
    for (const t of Object.keys(LIGHT_TOKEN)) {
      const c = new Color(css(`--c-${t}`, host));
      if (dark) c.lerp(new Color(LIGHT_TOKEN[t]), t === 'topic' ? 0.5 : 0.55);
      else if (t === 'topic') c.lerp(new Color('#6366f1'), 0.35);
      typeColor.set(t, c);
    }
    bg.set(css('--g-bg', host));
    accent.set(dark ? '#a5b4fc' : '#4f46e5');
    neutral.set(dark ? '#cbd5e1' : '#334155');
    // v5: on the photo (blue-grey, brighter toward the bottom) the dark-theme 0.2 links read too faint.
    linkOpacity = root.dataset.photo !== undefined ? 0.34 : dark ? 0.2 : 0.26;
  };
  const nodeColor = (n: N3): Color => typeColor.get(n.t) ?? typeColor.get('entity')!;
  paintColors();

  // --------------------------------------------------------------- scene
  // Instanced spheres, three resolution tiers; a hidden node gets scale 0.

  // v3: finer big/mid tiers so the vertex ripples stay smooth (≥ 6 segments per wavelength on root/topics).
  const GEO = { big: new SphereGeometry(1, 128, 84), mid: new SphereGeometry(1, 64, 42), small: new SphereGeometry(1, 16, 12) };
  type Tier = keyof typeof GEO;
  const tierOf = (n: N3): Tier => (n.root || n.t === 'topic' ? 'big' : n.t === 'concept' ? 'mid' : 'small');
  const slot = new Map<N3, [InstancedMesh, number]>();
  applyRippleOverrides(location.search);
  const ripU = rippleUniforms();
  const rippleOf = new Map<InstancedMesh, RippleTier>();
  const tiers = (Object.keys(GEO) as Tier[]).map((t) => {
    const members = nodes3.filter((n) => tierOf(n) === t);
    const mat = new MeshPhysicalMaterial({ roughness: t === 'small' ? 0.34 : 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.85 });
    patchRippleMaterial(mat, ripU, t !== 'small', t === 'small' ? RIPPLE.kSmall : t === 'mid' ? RIPPLE.kMid : 1);
    const m = new InstancedMesh(GEO[t], mat, Math.max(1, members.length));
    rippleOf.set(m, new RippleTier(GEO[t], members.length));
    m.count = members.length;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.frustumCulled = false;
    members.forEach((n, j) => slot.set(n, [m, j]));
    return m;
  });

  let introK = reduced() ? 1 : INTRO_FROM;
  const m4 = new Matrix4();
  const q0 = new Quaternion();
  const sv = new Vector3();
  const pv = new Vector3();
  /** Second scratch vector: `project()` runs inside loops that already hold `pv`. */
  const pv2 = new Vector3();
  const tmpC = new Color();
  const syncNodes = (list: N3[] = nodes3): void => {
    for (const n of list) {
      const [m, j] = slot.get(n)!;
      const s = nodeVisible(n) ? n.rad * (n === hover ? 1.22 : 1) : 0;
      m4.compose(pv.set(n.x * introK, n.y * introK, n.z * introK), q0, sv.setScalar(s));
      m.setMatrixAt(j, m4);
    }
    for (const m of tiers) m.instanceMatrix.needsUpdate = true;
  };
  /** Instance colours: type colour; while something is hovered/focused, the rest fade toward the background (no transparency sorting needed). */
  const paintNodes = (): void => {
    const c = centre();
    for (const n of nodes3) {
      const [m, j] = slot.get(n)!;
      tmpC.copy(nodeColor(n));
      if (c && !hiNodes.has(n)) tmpC.lerp(bg, 0.72);
      m.setColorAt(j, tmpC);
    }
    for (const m of tiers) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };

  // All links in one LineSegments; colour per end (endpoint type colour mixed with a neutral), one opacity.
  const linkPos = new Float32Array(links3.length * 6);
  const linkCol = new Float32Array(links3.length * 6);
  const linkGeo = new BufferGeometry();
  linkGeo.setAttribute('position', new BufferAttribute(linkPos, 3).setUsage(DynamicDrawUsage));
  linkGeo.setAttribute('color', new BufferAttribute(linkCol, 3));
  const linkMat = new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: linkOpacity, depthWrite: false });
  const linkLines = new LineSegments(linkGeo, linkMat);
  linkLines.frustumCulled = false;
  linkLines.renderOrder = 1;
  const putEnds = (arr: Float32Array, k: number, a: N3, b: N3): void => {
    arr[k] = a.x * introK;
    arr[k + 1] = a.y * introK;
    arr[k + 2] = a.z * introK;
    arr[k + 3] = b.x * introK;
    arr[k + 4] = b.y * introK;
    arr[k + 5] = b.z * introK;
  };
  const syncLinks = (list: L3[] = links3): void => {
    for (const l of list) {
      // a hidden link collapses to a point
      putEnds(linkPos, l.i * 6, l.source, linkVisible(l) ? l.target : l.source);
    }
    linkGeo.attributes.position.needsUpdate = true;
  };
  const paintLinks = (): void => {
    let k = 0;
    for (const l of links3) {
      tmpC.copy(nodeColor(l.source)).lerp(neutral, 0.45).toArray(linkCol, k);
      tmpC.copy(nodeColor(l.target)).lerp(neutral, 0.45).toArray(linkCol, k + 3);
      k += 6;
    }
    linkGeo.attributes.color.needsUpdate = true;
  };

  // Highlight layer: the hovered/focused node's links, bright.
  const hiPos = new Float32Array(maxDeg * 6);
  const hiGeo = new BufferGeometry();
  hiGeo.setAttribute('position', new BufferAttribute(hiPos, 3).setUsage(DynamicDrawUsage));
  const hiMat = new LineBasicMaterial({ color: accent, transparent: true, opacity: 0.85, depthWrite: false });
  const hiLines = new LineSegments(hiGeo, hiMat);
  hiLines.frustumCulled = false;
  hiLines.renderOrder = 2;
  // v3: the v2 flowing dots are gone; the ripple pulses (below) carry motion along the links now.
  const syncHi = (): void => {
    let k = 0;
    for (const l of hiList) {
      putEnds(hiPos, k, l.source, l.target);
      k += 6;
    }
    hiGeo.setDrawRange(0, hiList.length * 2);
    hiGeo.attributes.position.needsUpdate = true;
  };

  // v3 ripple waves: pulses ride links (a bright head, the link lit behind it), the far sphere ripples on arrival.
  const rv = new Vector3();
  let rippleCount = 0;
  const startRipple = (n: N3, dir: Vector3, amp: number, now: number): void => {
    rippleCount++;
    const [m, j] = slot.get(n)!;
    rippleOf.get(m)!.start(j, dir, now, amp);
  };
  const waves = new RippleWaves<N3, L3>(
    {
      linksOf: (n) => linksOf.get(n) ?? [],
      other: (l, n) => (l.source === n ? l.target : l.source),
      pos: (n) => n,
      rad: (n) => n.rad,
      nodeOk: nodeVisible,
      linkOk: linkVisible,
      ripple: startRipple,
    },
    Vector3,
  );
  let pulseCap = 64;
  const pulseGeo = new BufferGeometry();
  const headGeo = new BufferGeometry();
  const pulseMat = new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const headMat = new PointsMaterial({ vertexColors: true, size: 11, sizeAttenuation: false, map: dotTexture(), transparent: true, depthWrite: false });
  const pulseLines = new LineSegments(pulseGeo, pulseMat);
  const heads = new Points(headGeo, headMat);
  // comet tail: TRAIL smaller dots behind each head, fading out
  const TRAIL = 5;
  const trailGeo = new BufferGeometry();
  const trailMat = new PointsMaterial({ vertexColors: true, size: 6, sizeAttenuation: false, map: dotTexture(), transparent: true, depthWrite: false });
  const trail = new Points(trailGeo, trailMat);
  trail.frustumCulled = false;
  trail.renderOrder = 5;
  pulseLines.frustumCulled = heads.frustumCulled = false;
  pulseLines.renderOrder = 4;
  heads.renderOrder = 5;
  const allocPulses = (cap: number): void => {
    pulseCap = cap;
    pulseGeo.setAttribute('position', new BufferAttribute(new Float32Array(cap * 6), 3).setUsage(DynamicDrawUsage));
    pulseGeo.setAttribute('color', new BufferAttribute(new Float32Array(cap * 8), 4).setUsage(DynamicDrawUsage));
    headGeo.setAttribute('position', new BufferAttribute(new Float32Array(cap * 3), 3).setUsage(DynamicDrawUsage));
    headGeo.setAttribute('color', new BufferAttribute(new Float32Array(cap * 4), 4).setUsage(DynamicDrawUsage));
    trailGeo.setAttribute('position', new BufferAttribute(new Float32Array(cap * TRAIL * 3), 3).setUsage(DynamicDrawUsage));
    trailGeo.setAttribute('color', new BufferAttribute(new Float32Array(cap * TRAIL * 4), 4).setUsage(DynamicDrawUsage));
  };
  allocPulses(pulseCap);
  /** Surface-to-surface end points of a link from `a` to `b`, into pa / pb. */
  const pa = new Vector3();
  const pb = new Vector3();
  const surfaceEnds = (a: N3, b: N3): void => {
    rv.set(b.x - a.x, b.y - a.y, b.z - a.z);
    const len = rv.length() || 1;
    rv.divideScalar(len);
    const ra = Math.min(a.rad, len * 0.45);
    const rb = Math.min(b.rad, len * 0.45);
    pa.set(a.x + rv.x * ra, a.y + rv.y * ra, a.z + rv.z * ra);
    pb.set(b.x - rv.x * rb, b.y - rv.y * rb, b.z - rv.z * rb);
  };
  const syncPulses = (now: number): void => {
    const live = waves.pulses.filter((p) => now >= p.t0);
    const need = live.length + waves.glows.length;
    if (need > pulseCap) allocPulses(Math.max(need, pulseCap * 2));
    const P = pulseGeo.attributes.position.array as Float32Array;
    const C = pulseGeo.attributes.color.array as Float32Array;
    const HP = headGeo.attributes.position.array as Float32Array;
    const HC = headGeo.attributes.color.array as Float32Array;
    const TP = trailGeo.attributes.position.array as Float32Array;
    const TC = trailGeo.attributes.color.array as Float32Array;
    let tr = 0;
    const c = accent;
    let k = 0;
    const seg = (alphaA: number, alphaB: number): void => {
      P.set([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z], k * 6);
      C.set([c.r, c.g, c.b, alphaA, c.r, c.g, c.b, alphaB], k * 8);
      k++;
    };
    for (const g of waves.glows) {
      // the whole link stays lit for a moment after the pulse lands, brightest at the far end, then fades
      const f = 1 - clamp01((now - g.t) / RIPPLE.glow);
      const a = Math.min(1, 0.45 + g.amp) * f * f;
      surfaceEnds(g.from, g.to);
      seg(a * 0.35, a);
    }
    let h = 0;
    for (const p of live) {
      const f = easeInOutCubic(clamp01((now - p.t0) / p.dur));
      surfaceEnds(p.from, p.to);
      // the head grows out of the source's surface and melts into the target over the last fifth of the hop
      const a0 = Math.min(1, 0.45 + p.amp) * clamp01(f / 0.15) * (1 - clamp01((f - 0.8) / 0.2));
      for (let q = 1; q <= TRAIL; q++) {
        const fq = f - q * 0.045;
        if (fq <= 0) break;
        TP.set([pa.x + (pb.x - pa.x) * fq, pa.y + (pb.y - pa.y) * fq, pa.z + (pb.z - pa.z) * fq], tr * 3);
        TC.set([c.r, c.g, c.b, a0 * (1 - q / (TRAIL + 1)) * 0.8], tr * 4);
        tr++;
      }
      pb.lerpVectors(pa, pb, f);
      const a = a0;
      HP.set([pb.x, pb.y, pb.z], h * 3);
      HC.set([c.r, c.g, c.b, a], h * 4);
      h++;
      // trail: dim at the source, bright at the head
      seg(a * 0.12, a * 0.9);
    }
    pulseGeo.setDrawRange(0, k * 2);
    headGeo.setDrawRange(0, h);
    trailGeo.setDrawRange(0, tr);
    trailGeo.attributes.position.needsUpdate = trailGeo.attributes.color.needsUpdate = true;
    trail.visible = tr > 0;
    pulseGeo.attributes.position.needsUpdate = pulseGeo.attributes.color.needsUpdate = true;
    headGeo.attributes.position.needsUpdate = headGeo.attributes.color.needsUpdate = true;
    pulseLines.visible = k > 0;
    heads.visible = h > 0;
  };
  /** Ripple clock, seconds (RIPPLE.slow > 1 is a slow-motion aid for looking at frames). */
  // A monotonic virtual clock, so changing RIPPLE.slow mid-run never makes old ripples replay.
  let vClock = performance.now() / 1000;
  let vReal = vClock;
  /** Dark mode: pulses add light (they read as glowing on the dark background); light mode: normal blending. */
  const pulseBlending = (): void => {
    const b = sceneDark() ? AdditiveBlending : NormalBlending;
    for (const m of [pulseMat, headMat, trailMat]) {
      m.blending = b;
      m.needsUpdate = true;
    }
  };
  pulseBlending();
  const nowSec = (): number => {
    const r = performance.now() / 1000;
    vClock += (r - vReal) / Math.max(1, RIPPLE.slow);
    vReal = r;
    return vClock;
  };

  // ------------------------------------------------- graph engine + camera

  // preserveDrawingBuffer: the rain pane (v4) copies the last graph frame whenever it refreshes its background.
  const fg = new ForceGraph3D(host, {
    controlType: 'trackball',
    extraRenderers: [new CSS2DRenderer() as never],
    rendererConfig: { antialias: true, alpha: true, preserveDrawingBuffer: true },
  });
  /** Browser physics: the build layout's forces (forces3d.ts), scaled by our `heat` instead of d3's alpha. */
  let heat = 0;
  // Per-link spring constants, the same formulas as d3's forceLink (distance, strength, bias by endpoint degree).
  const strengthOf = makeLinkStrength(links3);
  const lk = links3.map((l) => {
    const ds = linksOf.get(l.source)!.length;
    const dt = linksOf.get(l.target)!.length;
    return { l, dist: linkDistance(l), k: strengthOf(l), bias: ds / (ds + dt) };
  });
  const fCharge = forceManyBody<N3>().strength(chargeStrength).distanceMax(CHARGE_DISTANCE_MAX).theta(CHARGE_THETA);
  let simRandom: () => number = Math.random;
  /**
   * Only the dragged node's neighbourhood is simulated: everything within ACTIVE_HOPS links of it (not walking through
   * the pinned root/topics), capped at ACTIVE_MAX nodes. The rest has zero velocity and stays exactly where it is,
   * which is what "the rest of the graph barely moves" asks for, and keeps a drag on 2,000 nodes cheap.
   */
  let active: N3[] = [];
  let activeLinks: typeof lk = [];
  /** Links with at least one simulated end: the ones whose drawn segment can move. */
  let activeLinkList: L3[] = [];
  const activeSet = new Set<N3>();
  const activate = (from: N3): void => {
    activeSet.clear();
    activeSet.add(from);
    let frontier = [from];
    for (let hop = 0; hop < ACTIVE_HOPS && activeSet.size < ACTIVE_MAX; hop++) {
      const next: N3[] = [];
      for (const n of frontier) {
        if (n !== from && (n.root || n.t === 'topic')) continue;
        for (const l of linksOf.get(n)!) {
          const m = l.source === n ? l.target : l.source;
          if (activeSet.has(m) || activeSet.size >= ACTIVE_MAX) continue;
          activeSet.add(m);
          next.push(m);
        }
      }
      frontier = next;
    }
    active = [...activeSet];
    activeLinks = lk.filter((e) => activeSet.has(e.l.source) && activeSet.has(e.l.target));
    activeLinkList = links3.filter((l) => activeSet.has(l.source) || activeSet.has(l.target));
    // d3's many-body keeps strengths by node.index, so a subset of the nodes works as is.
    fCharge.initialize?.(active, simRandom, 3);
  };
  // Rest positions: a weak spring back to the build layout soaks up what the subset forces don't balance (the
  // repulsion from inactive nodes is missing), so neighbours follow the drag elastically and settle back.
  const home = new Map(nodes3.map((n) => [n, [n.x, n.y, n.z] as const]));
  const drive = Object.assign(
    () => {
      if (heat <= 0 || active.length === 0) return;
      for (const { l, dist, k, bias } of activeLinks) {
        const s = l.source;
        const t = l.target;
        let x = t.x + (t.vx ?? 0) - s.x - (s.vx ?? 0) || 1e-6;
        let y = t.y + (t.vy ?? 0) - s.y - (s.vy ?? 0) || 1e-6;
        let z = t.z + (t.vz ?? 0) - s.z - (s.vz ?? 0) || 1e-6;
        const len = Math.sqrt(x * x + y * y + z * z);
        const f = ((len - dist) / len) * heat * k;
        x *= f;
        y *= f;
        z *= f;
        t.vx = (t.vx ?? 0) - x * bias;
        t.vy = (t.vy ?? 0) - y * bias;
        t.vz = (t.vz ?? 0) - z * bias;
        s.vx = (s.vx ?? 0) + x * (1 - bias);
        s.vy = (s.vy ?? 0) + y * (1 - bias);
        s.vz = (s.vz ?? 0) + z * (1 - bias);
      }
      fCharge(heat);
      const k = ANCHOR * heat;
      for (const n of active) {
        if (n === dragging) continue;
        const h = home.get(n)!;
        n.vx = (n.vx ?? 0) + (h[0] - n.x) * k;
        n.vy = (n.vy ?? 0) + (h[1] - n.y) * k;
        n.vz = (n.vz ?? 0) + (h[2] - n.z) * k;
      }
    },
    {
      initialize(_ns: N3[], random: () => number): void {
        simRandom = random;
        active = [];
        activeLinks = [];
      },
    },
  );
  const proxyGeo = new IcosahedronGeometry(1, 1);
  const proxyMat = new MeshBasicMaterial({ visible: false });
  const labelOf = new Map<N3, CSS2DObject>();
  const makeLabel = (n: N3): CSS2DObject => {
    const div = el('div', `g3-label g3-label--${n.root ? 'root' : 'topic'}`);
    div.append(el('span', 'g3-label__name', n.l));
    if (n.n) div.append(el('span', 'g3-label__sub', `${n.n} 份素材`));
    const o = new CSS2DObject(div);
    o.position.set(0, -1.12, 0); // local units: the proxy is a unit sphere scaled by its radius
    o.center.set(0.5, 0);
    div.style.opacity = '0';
    return o;
  };
  fg.showNavInfo(false)
    .backgroundColor('rgba(0,0,0,0)')
    .width(window.innerWidth)
    .height(window.innerHeight)
    .numDimensions(3)
    .enableNodeDrag(true)
    .nodeLabel(() => '')
    .cooldownTicks(0)
    .warmupTicks(0)
    .nodeId('id')
    .d3Force('link', null)
    .d3Force('charge', null)
    .d3Force('center', null)
    .d3Force('drive', drive as never)
    .nodeThreeObject((obj: object) => {
      const n = obj as N3;
      const m = new Mesh(proxyGeo, proxyMat);
      m.scale.setScalar(n.rad * 1.15);
      // Pick-only proxy: the renderer skips it (layer test against the camera's layers fails; raycasters use their own
      // Layers object and still hit it), and its matrix is only recomputed when the engine moves it (beforeRender).
      m.layers.test = (l) => l !== fg.camera().layers;
      m.matrixAutoUpdate = false;
      // Filtered-out nodes can't be hovered, clicked or dragged (DragControls raycasts every node object, visible or not).
      m.raycast = (rc, hits) => {
        if (nodeVisible(n)) Mesh.prototype.raycast.call(m, rc, hits);
      };
      n.__proxy = m;
      if (n.root || n.t === 'topic') {
        // three-forcegraph rebuilds a node's object when a filter shows it again; drop the old label's element by hand.
        labelOf.get(n)?.element.remove();
        const lab = makeLabel(n);
        m.add(lab);
        labelOf.set(n, lab);
      }
      return m as Object3D;
    })
    .nodeVisibility((n: object) => nodeVisible(n as N3))
    .graphData({ nodes: nodes3, links: [] });

  const key = new DirectionalLight(0xffffff, 1.8);
  key.position.set(0.6, 1.4, 1);
  const rim = new DirectionalLight(0xffffff, 0.5);
  rim.position.set(-1, -0.6, -0.8);
  fg.lights([new AmbientLight(0xffffff, 0.7), key, rim]);
  const renderer = fg.renderer() as WebGLRenderer;
  // The WebGL canvas carries the host's class too: `canvas.graph-canvas` is the 2D graph's element and what e2e looks for.
  renderer.domElement.classList.add('graph-canvas');
  let rain: import('./rain3d').Rain | null = null;
  let rainKnobs: Record<string, number> | null = null;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = fg.scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.add(linkLines, ...tiers, hiLines, pulseLines, trail, heads);
  const ctrl = fg.controls() as unknown as TrackballControls;
  ctrl.rotateSpeed = 2.4;
  ctrl.zoomSpeed = 1.1;
  ctrl.panSpeed = 0.5;
  ctrl.dynamicDampingFactor = 0.1;
  // The controls measured the canvas before it was in the page (0×0), which makes every rotation NaN → no-op.
  ctrl.handleResize();
  const camera = fg.camera() as PerspectiveCamera;

  const graphR = Math.max(...nodes3.map((n) => Math.hypot(n.x, n.y, n.z))) + 20;
  ctrl.minDistance = 30;
  ctrl.maxDistance = graphR * 9;
  /**
   * Home view: look along the cloud's thinnest principal axis (so the projection is as spread out as possible), with
   * the longest axis across the screen's long side. Deterministic for a given layout.
   */
  const axes = principalAxes(nodes3);
  const landscape = (): boolean => window.innerWidth >= window.innerHeight;
  const HOME_DIR = axes[2].clone();
  // tilt a little so the first view already reads as 3D rather than a flat projection
  HOME_DIR.addScaledVector(axes[1], 0.32).addScaledVector(axes[0], 0.18).normalize();
  if (HOME_DIR.z < 0) HOME_DIR.negate();
  const homeUp = (): Vector3 => {
    const u = (landscape() ? axes[1] : axes[0]).clone();
    u.addScaledVector(HOME_DIR, -u.dot(HOME_DIR)).normalize();
    return u.y < 0 ? u.negate() : u;
  };
  /**
   * Camera distance along HOME_DIR that fits every node's projection inside the viewport (with a margin, and below the
   * top bar): for a node at camera-space (x, y, z), it fits when d ≥ z + |x| / tan(hFov/2) (same for y). The vertical
   * share shrinks by the top bar's height, and `homeView` shifts the whole view down by half of it, so the cloud and
   * its topic labels sit in the strip the bar leaves free (e2e: every topic label below `barBottom()`).
   */
  const homeDistance = (): number => {
    if (homeD) return homeD;
    const tv = Math.tan((camera.fov * Math.PI) / 360);
    const vh = Math.max(1, window.innerHeight);
    const th = tv * (window.innerWidth / vh);
    const vfit = 0.8 * Math.max(0.5, 1 - barH() / vh);
    const fwd = HOME_DIR.clone();
    const up = homeUp();
    const right = up.clone().cross(fwd).normalize();
    let d = 0;
    for (const n of nodes3) {
      pv.set(n.x, n.y, n.z);
      const z = pv.dot(fwd);
      const pad = n.rad + 10;
      // Root/topic labels stick out sideways past their spheres; portrait screens have the least room for them.
      const sideFit = n.root || n.t === 'topic' ? (landscape() ? 0.82 : 0.6) : 0.9;
      d = Math.max(d, z + (Math.abs(pv.dot(right)) + pad) / (th * sideFit), z + (Math.abs(pv.dot(up)) + pad) / (tv * vfit));
    }
    return (homeD = Math.max(d, 200));
  };
  /** World units per CSS px at distance `d` from the camera. */
  const perPx = (d: number): number => (2 * d * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, window.innerHeight);
  const homeView = (): { pos: Vector3; look: Vector3 } => {
    const d = homeDistance();
    // Shift camera and target along `up` by half the bar: the scene slides down into the free strip.
    const look = homeUp().multiplyScalar((barH() / 2) * perPx(d));
    return { pos: look.clone().addScaledVector(HOME_DIR, d), look };
  };
  camera.up.copy(homeUp());
  {
    const hv = homeView();
    fg.cameraPosition(hv.pos, hv.look, 0);
  }
  // Depth cue: fog toward the background colour, from the near side of the cloud to well past its far side.
  const fog = new Fog(bg.getHex(), 1, 2);
  scene.fog = fog;
  const updateFog = (): void => {
    const dc = camera.position.distanceTo(ctrl.target);
    fog.color.copy(bg);
    fog.near = Math.max(1, dc - graphR * 0.4);
    fog.far = dc + graphR * (sceneDark() ? 2.2 : 2.6);
  };

  /** Screen position of a node in canvas CSS px, plus its NDC depth (`z > 1`: behind the camera). */
  const project = (n: { x: number; y: number; z: number }): [number, number, number] => {
    const v = pv2.set(n.x, n.y, n.z).project(camera);
    return [((v.x + 1) / 2) * window.innerWidth, ((1 - v.y) / 2) * window.innerHeight, v.z];
  };

  // ------------------------------------------------------------ tooltip

  const tip = el('div', 'g3-tip');
  tip.hidden = true;
  tip.setAttribute('role', 'tooltip');
  const tipType = el('span', 'g3-tip__type');
  const tipTitle = el('span', 'g3-tip__title');
  const tipMeta = el('span', 'g3-tip__meta');
  const tipSum = el('span', 'g3-tip__summary');
  tip.append(tipType, tipTitle, tipMeta, tipSum);
  root.append(tip);
  let ptrX = 0;
  let ptrY = 0;
  let ptrType = 'mouse';
  const placeTip = (): void => {
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    let x = ptrX + 16;
    let y = ptrY + 18;
    const pr = panel.isOpen && window.innerWidth >= NARROW ? panel.element.offsetLeft - 8 : window.innerWidth - 8;
    if (x + w > pr) x = ptrX - w - 16;
    if (y + h > window.innerHeight - 8) y = ptrY - h - 14;
    tip.style.transform = `translate(${Math.round(Math.max(8, x))}px, ${Math.round(Math.max(8, y))}px)`;
  };
  const showTip = (n: N3): void => {
    tipType.textContent = n.root ? '根' : TYPE_LABEL[n.t] || '';
    tipType.dataset.type = n.t;
    tipTitle.textContent = n.l;
    const meta = n.t === 'topic' ? (n.n ? `${n.n} 份素材` : '') : [n.o, n.d].filter(Boolean).join(' · ');
    tipMeta.textContent = meta;
    tipMeta.hidden = !meta;
    tipSum.textContent = n.s || '';
    tipSum.hidden = !n.s;
    tip.hidden = false;
    placeTip();
  };
  const hideTip = (): void => {
    tip.hidden = true;
  };
  host.addEventListener(
    'pointermove',
    (e) => {
      ptrX = e.clientX;
      ptrY = e.clientY;
      ptrType = e.pointerType;
      if (!tip.hidden) placeTip();
    },
    { passive: true },
  );
  host.addEventListener('pointerleave', hideTip, { passive: true });

  // ---------------------------------------------------- focus + highlight

  const refreshHighlight = (): void => {
    hiNodes.clear();
    hiList = [];
    const c = centre();
    if (c) {
      hiNodes.add(c);
      for (const l of linksOf.get(c) ?? []) {
        if (!linkVisible(l)) continue;
        hiList.push(l);
        hiNodes.add(l.source === c ? l.target : l.source);
      }
    }
    linkMat.opacity = c ? linkOpacity * 0.35 : linkOpacity;
    hiMat.color.copy(accent);
    for (const [n, lab] of labelOf) lab.element.classList.toggle('is-dim', !!c && !hiNodes.has(n));
    paintNodes();
    syncNodes();
    syncHi();
    wake();
  };

  /**
   * Root and topic labels: full in front of the graph centre, fading out over one graph radius behind it. A label that
   * would land on the top bar or the open panel is dropped instead of drawn (polish G5, same rule as the 2D renderer),
   * and `boxes` keeps what is actually on screen for `graphDebug.labelBoxes()`.
   */
  const labelBox = new Map<N3, ScreenRect>();
  const fadeLabels = (): void => {
    const dc = camera.position.distanceTo(ctrl.target);
    const res = reserved();
    const o0 = root.getBoundingClientRect();
    labelBox.clear();
    for (const [n, lab] of labelOf) {
      const d = camera.position.distanceTo(pv.set(n.x, n.y, n.z));
      let o = introK < 1 || !nodeVisible(n) ? 0 : clamp01(1 - (d - dc) / (graphR * 0.85));
      if (o > 0) {
        const b = lab.element.getBoundingClientRect();
        if (b.width > 0 && b.height > 0) {
          const r: ScreenRect = { x0: b.left - o0.left, y0: b.top - o0.top, x1: b.right - o0.left, y1: b.bottom - o0.top };
          if (res.some((q) => overlaps(r, q))) o = 0;
          else if (overlaps(r, { x0: 0, y0: 0, x1: o0.width, y1: o0.height })) labelBox.set(n, r);
        }
      }
      const s = (Math.round(o * 20) / 20).toString();
      if (lab.element.style.opacity !== s) lab.element.style.opacity = s;
    }
  };

  // --------------------------------- v6: level, focus, keyboard and the hash

  const levelFor = (n: GNode): Level => (n.root ? 0 : n.t === 'topic' ? 1 : 2);

  const camDist = (): number => camera.position.distanceTo(ctrl.target);
  /** Virtual 2D zoom of a camera distance, and its inverse (see K_HOME). */
  const kOf = (d: number): number => (K_HOME * homeDistance()) / Math.max(1, d);
  const distOf = (k: number): number => (K_HOME * homeDistance()) / k;
  const levelOf3d = (d: number): Level => levelOf(kOf(d));
  /** Pull a flight's distance inside the band that reads as level `z`, so the view and `data-level` always agree. */
  const bandClamp = (d: number, z: Level): number => {
    const lo = z === 2 ? ctrl.minDistance : distOf(z === 1 ? L2_AT : L1_AT) * (1 + BAND_MARGIN);
    const hi = z === 0 ? ctrl.maxDistance : distOf(z === 1 ? L1_AT : L2_AT) * (1 - BAND_MARGIN);
    return Math.min(Math.max(d, lo), Math.max(lo, hi));
  };

  /** Node the view was last centred on; names the hash while it stays on screen after the panel closes. */
  let anchor: PageId | undefined;
  let hashTimer: ReturnType<typeof setTimeout> | undefined;
  let navHash = location.hash;
  /** Distance a flight in progress is heading for: `data-level` reports the destination, not the tween. */
  let flyDist = 0;
  let flyUntil = 0;
  let hashBurst = 0;
  const targetDist = (): number => (flyDist > 0 && performance.now() < flyUntil ? flyDist : camDist());

  const setFocus = (id: PageId | undefined): void => {
    focus = id;
    if (id !== undefined) anchor = id;
    if (root.dataset.focus !== (id ?? '')) root.dataset.focus = id ?? '';
  };
  const setLevel = (): void => {
    const lv = String(levelOf3d(targetDist()));
    if (root.dataset.level === lv) return;
    root.dataset.level = lv;
    scheduleHash();
  };

  const base = (): string => location.pathname + location.search;
  const isInitial = (): boolean => {
    const hv = homeView();
    return camera.position.distanceTo(hv.pos) < graphR * 0.01 && ctrl.target.distanceTo(hv.look) < graphR * 0.01;
  };
  const onScreen3 = (n: N3): boolean => {
    const [x, y, z] = project(n);
    return z < 1 && x >= 0 && x <= window.innerWidth && y >= barH() && y <= window.innerHeight;
  };
  /** The node a settled view is "about": the focus/anchor while on screen, else the node of this level nearest the free area's middle. */
  const viewNode = (z: Level): N3 | undefined => {
    for (const id of [focus, anchor]) {
      const n = id !== undefined ? n3ById.get(id) : undefined;
      if (n && nodeVisible(n) && onScreen3(n)) return n;
    }
    const top = barH();
    const free = panel.freeArea(window.innerWidth, window.innerHeight - top);
    const cx = free.w / 2;
    const cy = top + free.h / 2;
    let best: N3 | undefined;
    let bestD = Infinity;
    let near: N3 | undefined;
    let nearD = Infinity;
    for (const n of nodes3) {
      if (!nodeVisible(n) || n.t === 'entity') continue;
      if (z === 0 && n.t !== 'topic') continue;
      if (z === 1 && n.t !== 'topic' && n.t !== 'concept') continue;
      const d3 = (n.x - ctrl.target.x) ** 2 + (n.y - ctrl.target.y) ** 2 + (n.z - ctrl.target.z) ** 2;
      if (d3 < nearD) {
        nearD = d3;
        near = n;
      }
      const [x, y, pz] = project(n);
      if (pz > 1) continue;
      const d = (x - cx) ** 2 + (y - cy) ** 2;
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best ?? near;
  };
  /** `&f=0` (Ruling R17) whenever the hash node is not an open focus, so reload/share/Back never opens a panel the user did not have. */
  const currentHash = (): string => {
    if (focus === undefined && isInitial()) return '';
    const z = levelOf3d(camDist());
    const n = viewNode(z);
    if (!n) return '';
    return encodeView(n.id === focus && panel.isOpen ? { node: n.id, z } : { node: n.id, z, f: 0 });
  };
  const writeHash = (): void => {
    clearTimeout(hashTimer);
    hashTimer = undefined;
    const h = currentHash();
    if (h === location.hash || (h === '' && location.hash === '')) return;
    history.replaceState(history.state, '', base() + h);
    navHash = location.hash;
  };
  function scheduleHash(): void {
    const now = performance.now();
    if (hashTimer === undefined) hashBurst = now;
    // Trailing debounce with a ceiling: trackball damping keeps nudging the camera for seconds after a throw, and a
    // plain debounce would never fire. By HASH_MAX_WAIT_MS the view is settled enough to name, so write it then.
    const wait = Math.max(0, Math.min(HASH_DELAY_MS, hashBurst + HASH_MAX_WAIT_MS - now));
    clearTimeout(hashTimer);
    hashTimer = setTimeout(writeHash, wait);
  }

  /** Start a camera tween and make `data-level` report where it lands. */
  const flyCam = (pos: Vector3 | { x: number; y: number; z: number }, look: Vector3 | { x: number; y: number; z: number }, dist: number, ms: number): void => {
    flyDist = dist;
    flyUntil = performance.now() + ms + 120;
    stopDrift();
    fg.cameraPosition(pos, look, ms);
    setLevel();
    busy(ms + 400);
  };
  const flyHome = (ms: number): void => {
    const hv = homeView();
    camera.up.copy(homeUp());
    flyCam(hv.pos, hv.look, homeDistance(), ms);
  };
  /**
   * Fly to `g` at level `z` from the current side (so it feels like moving through the cloud). `open` focuses it and
   * opens the panel; otherwise the view is centred on it unfocused (`&f=0`).
   */
  const flyTo = (g: GNode, z: Level, open: boolean, ms: number): void => {
    const n = n3ById.get(g.id);
    if (!n) return;
    hover = null;
    hideTip();
    if (open) {
      setFocus(n.id);
      panel.show(g);
    } else {
      setFocus(undefined);
      anchor = n.id;
      panel.hide();
    }
    refreshHighlight();
    const home = homeDistance();
    const want = n.root ? home * 0.8 : n.t === 'topic' ? Math.max(n.rad * 18, home * 0.55) : n.t === 'concept' ? Math.max(300, n.rad * 26) : 220;
    const dist = bandClamp(want, z);
    const cp = camera.position;
    let dx = cp.x - n.x;
    let dy = cp.y - n.y;
    let dz = cp.z - n.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    dx /= len;
    dy /= len;
    dz /= len;
    // Keep the node clear of the open panel: shift the view centre by half the panel, in world units at `dist`.
    const w = window.innerWidth;
    const h = window.innerHeight;
    const px = perPx(dist);
    const pe = panel.element;
    camera.updateMatrixWorld();
    const e = camera.matrixWorld.elements;
    const sx = open && w >= NARROW ? ((pe.offsetWidth || 360) / 2 + 8) * px : 0;
    // Narrow: centre the node in the strip between the top bar and the bottom sheet.
    const sheet = open ? pe.offsetHeight || h * 0.45 : 0;
    const top = barH();
    const sy = w >= NARROW ? -(top / 2) * px : -(h / 2 - (top + Math.max(0, h - sheet - top) / 2)) * px;
    const off = { x: e[0] * sx + e[4] * sy, y: e[1] * sx + e[5] * sy, z: e[2] * sx + e[6] * sy };
    const look = { x: n.x + off.x, y: n.y + off.y, z: n.z + off.z };
    flyCam({ x: n.x + dx * dist + off.x, y: n.y + dy * dist + off.y, z: n.z + dz * dist + off.z }, look, dist, ms);
  };
  /** Fly to `g`, focus it and open the panel, pushing history so Back returns to the previous view (click and search-select). */
  const flyToNode = (g: GNode, z: Level = levelFor(g)): void => {
    writeHash(); // settle the current view first so Back lands on it
    flyTo(g, z, true, reduced() ? 0 : FLY_MS);
    const h = encodeView({ node: g.id, z });
    if (h !== location.hash) history.pushState(null, '', base() + h);
    navHash = location.hash;
    clearTimeout(hashTimer);
    hashTimer = undefined;
  };
  /** Apply a decoded view: focus + panel + camera (no history entry). */
  const goTo = (v: GraphView, ms: number): void => {
    const n = v.node !== undefined ? byId.get(v.node) : undefined;
    if (n) {
      flyTo(n, v.z, v.f !== 0, ms);
      return;
    }
    setFocus(undefined);
    anchor = undefined;
    panel.hide();
    refreshHighlight();
    flyHome(ms);
  };
  function clearFocus(): void {
    if (focus === undefined && !panel.isOpen) return;
    setFocus(undefined);
    panel.hide();
    refreshHighlight();
    scheduleHash();
  }
  const resetView = (): void => {
    setFocus(undefined);
    anchor = undefined;
    panel.hide();
    refreshHighlight();
    flyHome(reduced() ? 0 : FLY_MS);
    scheduleHash();
  };
  /** `+` / `-`: one zoom step about the view centre, as a short flight. */
  const keyZoom = (f: number): void => {
    const t = ctrl.target;
    const dir = pv2.copy(camera.position).sub(t);
    if (dir.lengthSq() === 0) return;
    dir.normalize();
    const d = Math.min(ctrl.maxDistance, Math.max(ctrl.minDistance, targetDist() * f));
    flyCam({ x: t.x + dir.x * d, y: t.y + dir.y * d, z: t.z + dir.z * d }, { x: t.x, y: t.y, z: t.z }, d, reduced() ? 0 : KEY_FLY_MS);
  };
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === '+' || e.key === '=') keyZoom(1 / KEY_ZOOM);
    else if (e.key === '-' || e.key === '_') keyZoom(KEY_ZOOM);
    else if (e.key === '0') resetView();
    else if (e.key === 'Escape') {
      if (filterPanel?.hidden === false) closeFilterPanel();
      else clearFocus();
    } else return;
    e.preventDefault();
  });
  // Back/forward and hand-edited fragments. Chrome fires both popstate and hashchange for one traversal; `navHash` makes the second a no-op.
  const onNav = (): void => {
    if (location.hash === navHash) return;
    navHash = location.hash;
    goTo(decodeView(location.hash, ids), reduced() ? 0 : FLY_MS);
  };
  window.addEventListener('popstate', onNav);
  window.addEventListener('hashchange', onNav);

  const applyFiltersNow = (): void => {
    const next = applyFilters(data, filters);
    visible.clear();
    for (const id of next) visible.add(id);
    showEntities = filters.entities;
    rels = new Set(ALL_RELS.map((_, i) => i).filter((i) => filters.rels.has(ALL_RELS[i])));
    if (focus !== undefined && !visible.has(focus)) clearFocus();
    fg.nodeVisibility((n: object) => nodeVisible(n as N3));
    syncLinks();
    refreshHighlight();
  };

  // --------------------------------------------------------- search (Task 13)

  const searchRoot = root.querySelector<HTMLElement>('#graph-search');
  const searchInput = root.querySelector<HTMLInputElement>('#graph-search-input');
  const listbox = root.querySelector<HTMLUListElement>('#graph-search-listbox');
  const fulltext = root.querySelector<HTMLElement>('#graph-search-fulltext');
  const fulltextList = fulltext?.querySelector<HTMLUListElement>('.graph-search__fulltext-list') ?? null;

  // Narrow screens: the long placeholder would be clipped to nothing (V1), use the short one.
  if (searchInput?.dataset.placeholderShort) {
    const longPh = searchInput.placeholder;
    const shortPh = searchInput.dataset.placeholderShort;
    const narrowMq = media('(max-width: 639.98px)');
    const applyPh = (): void => {
      searchInput.placeholder = narrowMq?.matches ? shortPh : longPh;
    };
    applyPh();
    narrowMq?.addEventListener('change', applyPh);
  }

  /** Candidate node list for search: only nodes the current filters make visible (brief: "Entities are searchable only when filters.entities is on" — generalised to every filter, so a hidden source/entity never shows up as a search result either). */
  const searchableNodes = (): GNode[] => data.nodes.filter((n) => visible.has(n.id));

  let searchResults: GNode[] = [];
  let searchActive = -1;

  const closeListbox = (): void => {
    if (listbox) {
      listbox.replaceChildren();
      listbox.hidden = true;
    }
    searchResults = [];
    searchActive = -1;
    searchInput?.setAttribute('aria-expanded', 'false');
    searchInput?.removeAttribute('aria-activedescendant');
  };
  const hideFulltext = (): void => {
    if (fulltext) fulltext.hidden = true;
    if (fulltextList) fulltextList.replaceChildren();
  };
  const selectResult = (n: GNode): void => {
    closeListbox();
    hideFulltext();
    if (searchInput) searchInput.value = '';
    flyToNode(n, levelFor(n));
  };
  const renderListbox = (results: GNode[]): void => {
    searchResults = results;
    searchActive = -1;
    if (!listbox) return;
    listbox.replaceChildren();
    if (results.length === 0) {
      listbox.hidden = true;
      searchInput?.setAttribute('aria-expanded', 'false');
      return;
    }
    results.forEach((n, i) => {
      const li = el('li', 'graph-search__option');
      li.id = `graph-search-opt-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.append(el('span', 'graph-search__option-type', TYPE_LABEL[n.t]));
      li.append(el('span', 'graph-search__option-title', n.l));
      li.addEventListener('mousedown', (e) => {
        e.preventDefault(); // keep focus in the input so a later keystroke still works
        selectResult(n);
      });
      listbox.append(li);
    });
    listbox.hidden = false;
    searchInput?.setAttribute('aria-expanded', 'true');
  };
  const highlight = (i: number): void => {
    if (!listbox) return;
    const options = listbox.querySelectorAll<HTMLElement>('.graph-search__option');
    options.forEach((o, idx) => {
      const on = idx === i;
      o.setAttribute('aria-selected', String(on));
      if (on) searchInput?.setAttribute('aria-activedescendant', o.id);
    });
    searchActive = i;
  };
  const renderFulltext = (items: { title: string; url: string }[] | null): void => {
    if (!fulltext || !fulltextList) return;
    fulltextList.replaceChildren();
    fulltext.hidden = false;
    if (items === null) {
      fulltextList.append(el('li', 'graph-search__fulltext-empty', '全文搜索不可用'));
    } else if (items.length === 0) {
      fulltextList.append(el('li', 'graph-search__fulltext-empty', '无结果'));
    } else {
      for (const item of items) {
        const li = el('li', '');
        const a = el('a', '', item.title || item.url);
        a.href = item.url;
        li.append(a);
        fulltextList.append(li);
      }
    }
  };

  /** Pagefind full-text fallback (brief, binding): dynamic import so Pagefind's runtime stays out of the graph bundle/budget. */
  const pagefindFallback = async (q: string): Promise<void> => {
    try {
      type PagefindResult = { data(): Promise<{ meta: { title: string }; url: string }> };
      type Pagefind = { search(q: string): Promise<{ results: PagefindResult[] }> };
      const pf = (await import(/* @vite-ignore */ `${BASE}/pagefind/pagefind.js`)) as Pagefind;
      const res = await pf.search(q);
      const top = res.results.slice(0, PAGEFIND_LIMIT);
      const items = await Promise.all(
        top.map(async (r) => {
          const d = await r.data();
          return { title: d.meta.title, url: d.url };
        }),
      );
      renderFulltext(items);
    } catch {
      renderFulltext(null);
    }
  };

  const runSearch = (q: string): void => {
    hideFulltext();
    if (q.trim() === '') {
      closeListbox();
      return;
    }
    renderListbox(searchNodes(q, searchableNodes(), data.al, SEARCH_LIMIT));
  };

  searchInput?.addEventListener('input', () => runSearch(searchInput.value));
  searchInput?.addEventListener('keydown', (e) => {
    // IME composition (e.g. Chinese/Japanese/Korean input methods): the key that
    // commits a candidate fires as a normal 'keydown' with key 'Enter' (and legacy
    // keyCode 229 on some browsers), which must never select a result, trigger the
    // Pagefind fallback, or move the listbox highlight/close anything.
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') {
      if (searchResults.length === 0) return;
      e.preventDefault();
      highlight((searchActive + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      if (searchResults.length === 0) return;
      e.preventDefault();
      highlight((searchActive - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (searchResults.length > 0) {
        selectResult(searchResults[searchActive >= 0 ? searchActive : 0]);
      } else if (searchInput.value.trim() !== '') {
        void pagefindFallback(searchInput.value.trim());
      }
    } else if (e.key === 'Escape') {
      if (listbox && !listbox.hidden) {
        closeListbox();
      } else if (fulltext && !fulltext.hidden) {
        hideFulltext();
      } else {
        // Nothing left for the search widget to close: let Escape close the panel too (the global handler ignores INPUT targets).
        clearFocus();
      }
    }
  });
  searchRoot?.addEventListener('focusout', (e) => {
    // Close only once focus has actually left the whole search widget (listbox clicks blur first via mousedown preventDefault above).
    if (searchRoot.contains(e.relatedTarget as Node | null)) return;
    closeListbox();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault();
    searchInput?.focus();
  });

  // --------------------------------------------------------- filter panel

  const filterBtn = root.querySelector<HTMLButtonElement>('#graph-filter-btn');
  const filterPanel = root.querySelector<HTMLElement>('#graph-filter-panel');
  const filterRoot = root.querySelector<HTMLElement>('.graph-filter');
  const typeInputs = [...root.querySelectorAll<HTMLInputElement>('.graph-filter__type')];
  const relInputs = [...root.querySelectorAll<HTMLInputElement>('.graph-filter__rel')];
  const fromInput = root.querySelector<HTMLInputElement>('.graph-filter__from');
  const toInput = root.querySelector<HTMLInputElement>('.graph-filter__to');
  const entitiesInput = root.querySelector<HTMLInputElement>('#graph-filter-entities');

  // Pagefind can index the graph page; the button is always shown once data loads (brief: "unhide #graph-filter-btn").
  filterBtn?.removeAttribute('hidden');

  const closeFilterPanel = (): void => {
    if (!filterPanel || filterPanel.hidden) return;
    filterPanel.hidden = true;
    filterBtn?.setAttribute('aria-expanded', 'false');
  };
  const openFilterPanel = (): void => {
    if (!filterPanel) return;
    filterPanel.hidden = false;
    filterBtn?.setAttribute('aria-expanded', 'true');
  };
  filterBtn?.addEventListener('click', () => {
    if (filterPanel?.hidden === false) closeFilterPanel();
    else openFilterPanel();
  });
  document.addEventListener('click', (e) => {
    if (filterPanel?.hidden === false && filterRoot && !filterRoot.contains(e.target as Node)) closeFilterPanel();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && filterPanel?.hidden === false) closeFilterPanel();
  });

  const readFiltersFromUI = (): void => {
    const { from, to } = normalizeDateRange(fromInput?.value || undefined, toInput?.value || undefined);
    // Reflect a swap back into the inputs themselves, so "从"/"到" always display what was actually applied.
    if (fromInput && from !== undefined && fromInput.value !== from) fromInput.value = from;
    if (toInput && to !== undefined && toInput.value !== to) toInput.value = to;
    // Each bound narrows the other: "到" can't go earlier than "从" and vice versa.
    if (toInput) toInput.min = from ?? '';
    if (fromInput) fromInput.max = to ?? '';
    filters = {
      types: new Set(typeInputs.filter((i) => i.checked).map((i) => i.value as SourceType)),
      rels: new Set(relInputs.filter((i) => i.checked).map((i) => i.value as Rel)),
      entities: entitiesInput?.checked === true,
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    };
    applyFiltersNow();
  };
  for (const input of [...typeInputs, ...relInputs, entitiesInput, fromInput, toInput]) {
    input?.addEventListener('change', readFiltersFromUI);
  }

  // --------------------------------------------------- pointer + clicks + drag

  let engineOn = false;
  let released: N3 | null = null;
  let dropAt: [number, number, number] = [0, 0, 0];
  let coolFrom = 0;
  let positionsDirty = true;
  fg.onNodeHover((obj: object | null) => {
    let n = (obj as N3 | null) ?? null;
    if (n && !nodeVisible(n)) n = null;
    if (n === hover || dragging) return;
    hover = n;
    if (n) stopDrift();
    host.style.cursor = n ? 'pointer' : '';
    if (n && ptrType !== 'touch') showTip(n);
    else hideTip();
    refreshHighlight();
    if (n) hoverRipple(n);
  });
  // Clicks pick at the pointer position themselves: 3d-force-graph reports the node its last (throttled, per-frame)
  // hover raycast found, which is stale for a tap, or for the first click after the loop was paused for idle.
  const raycaster = new Raycaster();
  let lastHit: Vector3 | null = null;
  const pickAt = (ev: MouseEvent): N3 | null => {
    const b = host.getBoundingClientRect();
    const ndc = new Vector2(((ev.clientX - b.left) / b.width) * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const meshes: Object3D[] = [];
    const owner = new Map<Object3D, N3>();
    for (const n of nodes3) {
      if (!n.__proxy || !nodeVisible(n)) continue;
      meshes.push(n.__proxy);
      owner.set(n.__proxy, n);
    }
    const hit = raycaster.intersectObjects(meshes, false)[0];
    lastHit = hit ? hit.point.clone() : null;
    return hit ? owner.get(hit.object) ?? null : null;
  };
  // ---- v3 ripple triggers
  /** Touch direction on n's surface: toward `hit` if given, else the side facing the camera (tilted by `bias`). */
  const touchDir = (n: N3, hit: Vector3 | null, bias?: Vector3): Vector3 => {
    const d = hit ? hit.clone().sub(pv.set(n.x, n.y, n.z)) : camera.position.clone().sub(pv.set(n.x, n.y, n.z)).normalize();
    if (bias) d.normalize().add(bias);
    return d.lengthSq() > 0 ? d.normalize() : new Vector3(0, 0, 1);
  };
  const lastHoverRipple = new Map<N3, number>();
  const touch = (n: N3, dir: Vector3, amp: number, propagate: boolean): void => {
    if (reduced() || amp <= 0) return;
    waves.touch(n, dir, amp, nowSec(), propagate);
    wake();
  };
  const hoverRipple = (n: N3): void => {
    const t = nowSec();
    if (t - (lastHoverRipple.get(n) ?? -1e9) < RIPPLE.hoverDebounce) return;
    lastHoverRipple.set(n, t);
    const b = host.getBoundingClientRect();
    const hitN = pickAt({ clientX: ptrX || b.left + b.width / 2, clientY: ptrY || b.top + b.height / 2 } as MouseEvent);
    touch(n, touchDir(n, hitN === n ? lastHit : null), RIPPLE.hover, true);
  };
  let dragLast: { x: number; y: number; z: number; t: number; rip: number; wave: number } | null = null;
  const dragRipple = (n: N3): void => {
    const t = nowSec();
    if (!dragLast) {
      dragLast = { x: n.x, y: n.y, z: n.z, t, rip: t, wave: t };
      touch(n, touchDir(n, null), RIPPLE.drag, true);
      return;
    }
    if (t - dragLast.rip < RIPPLE.dragEvery) return;
    const mv = new Vector3(n.x - dragLast.x, n.y - dragLast.y, n.z - dragLast.z);
    const speed = mv.length() / Math.max(1e-3, t - dragLast.t);
    const amp = RIPPLE.drag * Math.min(1, speed / RIPPLE.dragRefSpeed);
    const wave = t - dragLast.wave >= RIPPLE.dragWave;
    dragLast = { x: n.x, y: n.y, z: n.z, t, rip: t, wave: wave ? t : dragLast.wave };
    // the leading face meets the "water": rings start on the side the sphere moves toward
    if (amp > 0.06) touch(n, touchDir(n, null, mv.normalize().multiplyScalar(1.4)), amp, wave && amp >= RIPPLE.minAmp * 1.5);
  };
  const onPick = (ev: MouseEvent | undefined, fallback: N3 | null): void => {
    const n = ev ? pickAt(ev) : fallback;
    if (n) touch(n, touchDir(n, ev ? lastHit : null), RIPPLE.click, true);
    if (n) flyToNode(n);
    else clearFocus();
  };
  fg.onNodeClick((obj: object, ev: MouseEvent) => onPick(ev, obj as N3));
  fg.onBackgroundClick((ev: MouseEvent) => onPick(ev, null));

  // Drag: hold `heat` while dragging, then let it decay over COOL_MS and stop the engine (cooldownTime).
  fg.onNodeDrag((obj: object) => {
    if (!dragging) {
      dragging = obj as N3;
      if (!engineOn || !activeSet.has(dragging)) activate(dragging);
      hideTip();
      stopDrift();
    }
    heat = DRAG_HEAT;
    engineOn = true;
    dragRipple(dragging);
    fg.cooldownTicks(Infinity).cooldownTime(1e9);
    wake();
  })
    .onNodeDragEnd(() => {
      released = dragging;
      if (released) dropAt = [released.x, released.y, released.z];
      // release: a bigger splash that runs through the neighbourhood
      if (released) touch(released, touchDir(released, null), RIPPLE.release, true);
      dragLast = null;
      dragging = null;
      coolFrom = performance.now();
      fg.cooldownTime(COOL_MS);
      wake();
    })
    .onEngineTick(() => {
      if (!dragging && coolFrom) {
        const k = clamp01((performance.now() - coolFrom) / COOL_MS);
        heat = DRAG_HEAT * (1 - k) ** 2;
        // The released node glides back to its build-time place; its neighbours follow through the springs.
        if (released) {
          const h = home.get(released)!;
          const e = easeInOutCubic(k);
          released.fx = released.x = dropAt[0] + (h[0] - dropAt[0]) * e;
          released.fy = released.y = dropAt[1] + (h[1] - dropAt[1]) * e;
          released.fz = released.z = dropAt[2] + (h[2] - dropAt[2]) * e;
        }
      }
      positionsDirty = true;
    })
    .onEngineStop(() => {
      if (dragging) return;
      engineOn = false;
      heat = 0;
      coolFrom = 0;
      // Land exactly on the build layout (everything is within a few units of it by now): a drag never leaves a trace.
      for (const n of active) {
        const h = home.get(n)!;
        [n.x, n.y, n.z] = h;
        n.vx = n.vy = n.vz = 0;
        if (n.root || n.t === 'topic') [n.fx, n.fy, n.fz] = h; // pinned in the layout: pin again at home
        else n.fx = n.fy = n.fz = undefined;
        n.__proxy?.position.set(h[0], h[1], h[2]);
      }
      released = null;
      fg.cooldownTicks(0);
      positionsDirty = true;
      wake();
    });

  // ------------------------------------------- idle pause (hard requirement)

  let running = true;
  let busyUntil = 0;
  let idleTimer = 0;
  let frames = 0;
  let firstFrameAt = 0;
  let introStart = 0;
  let drifting = false;
  /** Set by the first input of any kind: the intro drift never starts (or restarts) after it. */
  let touched = false;
  let driftUntil = 0;
  let lastT = 0;
  /** Ripples or pulses still on screen (they end exactly: a slot contributes 0 after RIPPLE.life). */
  const rippling = (): boolean => nowSec() < waves.until;
  const animating = (): boolean => engineOn || !!dragging || introStart > 0 || drifting || rippling();

  /** Per-frame work, run just before each render: intro tween, drift, instance/link sync, ripples and pulses, label fade. */
  const beforeRender = (): void => {
    const now = performance.now();
    const dt = lastT ? Math.min(64, now - lastT) : 16;
    lastT = now;
    if (introStart > 0) {
      const k = clamp01((now - introStart) / INTRO_MS);
      introK = INTRO_FROM + (1 - INTRO_FROM) * easeOutCubic(k);
      positionsDirty = true;
      if (k >= 1) {
        introStart = 0;
        introK = 1;
        startDrift();
      }
    }
    if (drifting) {
      if (now > driftUntil) stopDrift();
      else {
        const t = ctrl.target;
        camera.position.sub(t).applyAxisAngle(camera.up, DRIFT_RAD_PER_MS * dt).add(t);
        camera.lookAt(t);
      }
    }
    const positionsDirty0 = positionsDirty;
    if (positionsDirty) {
      positionsDirty = false;
      if (engineOn && introK === 1 && active.length < nodes3.length) {
        // only the simulated neighbourhood moves
        for (const n of active) n.__proxy?.updateMatrix();
        syncNodes(active);
        syncLinks(activeLinkList);
      } else {
        for (const n of nodes3) n.__proxy?.updateMatrix();
        syncNodes();
        syncLinks();
      }
    }
    if (hiList.length > 0 && positionsDirty0) syncHi();
    const ts = nowSec();
    waves.update(ts);
    syncRippleUniforms(ripU, ts);
    if (waves.pulses.length || waves.glows.length || pulseLines.visible || heads.visible) syncPulses(ts);
    fadeLabels();
    updateFog();
    setLevel();
  };
  const rr = renderer.render.bind(renderer);
  renderer.render = (s, c) => {
    frames++;
    if (!firstFrameAt) firstFrameAt = performance.now();
    beforeRender();
    rr(s, c);
    rain?.dirty();
  };

  const pause = (): void => {
    if (!running) return;
    fg.pauseAnimation();
    running = false;
    lastT = 0;
    root.dataset.paused = '';
  };
  const resume = (): void => {
    if (running || document.hidden) return;
    fg.resumeAnimation();
    running = true;
    delete root.dataset.paused;
  };
  /** Pause once idle: no input for IDLE_MS, no tween in flight, nothing animating. */
  function scheduleIdle(): void {
    clearTimeout(idleTimer);
    const wait = Math.max(IDLE_MS, busyUntil - performance.now());
    idleTimer = window.setTimeout(() => {
      if (animating() || performance.now() < busyUntil) return scheduleIdle();
      pause();
    }, wait);
  }
  function busy(ms: number): void {
    busyUntil = Math.max(busyUntil, performance.now() + ms);
    resume();
    scheduleIdle();
  }
  function startDrift(): void {
    // Only the pristine, untouched overview drifts: a hash view, a focus, a hover or any input is a framing the user chose.
    if (reduced() || document.hidden || touched || focus !== undefined || anchor !== undefined || hover) return;
    drifting = true;
    driftUntil = performance.now() + DRIFT_MS;
  }
  function stopDrift(): void {
    if (drifting) scheduleHash(); // the drifted view is a view like any other; write it once it holds still
    drifting = false;
  }
  /** Any input: stop the drift for good, run the loop, and re-arm the idle pause. */
  function wake(): void {
    resume();
    scheduleIdle();
  }
  const onInput = (): void => {
    touched = true;
    stopDrift();
    wake();
  };
  /** Pointer/wheel on the canvas: a hand on the controls also overrides any flight still in the air. */
  const onCtrlInput = (): void => {
    flyDist = 0;
    onInput();
  };

  for (const type of ['pointerdown', 'wheel', 'touchstart'] as const) {
    host.addEventListener(type, onCtrlInput, { passive: true, capture: true });
  }
  host.addEventListener('pointermove', wake, { passive: true, capture: true });
  // Trackball damping decays geometrically and keeps firing 'change' for a long time with sub-pixel motion; only a
  // visible camera move (≥ ~0.03°, or a zoom step) counts as activity for the idle pause.
  const lastCam = { p: camera.position.clone(), q: camera.quaternion.clone() };
  ctrl.addEventListener('change', () => {
    const moved = camera.position.distanceTo(lastCam.p) > graphR * 2e-4 || camera.quaternion.angleTo(lastCam.q) > 5e-4;
    lastCam.p.copy(camera.position);
    lastCam.q.copy(camera.quaternion);
    if (!moved) return;
    setLevel();
    // A drifting camera reschedules every frame and would never settle; `stopDrift` writes that view instead.
    if (!drifting) scheduleHash(); // the settled view goes into the URL (R17: unfocused views get `&f=0`)
    if (running) scheduleIdle();
  });
  window.addEventListener('keydown', onInput);
  window.addEventListener('resize', () => {
    invalidateLayout();
    fg.width(window.innerWidth).height(window.innerHeight);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    ctrl.handleResize();
    rain?.resize();
    wake();
  });
  // The panel grows as its related list loads and the bar can wrap: keep the cached bar height and label-free rects current.
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => {
      invalidateLayout();
      wake();
    });
    ro.observe(panel.element);
    if (bar) {
      ro.observe(bar);
      for (const piece of bar.querySelectorAll<HTMLElement>(BAR_PIECES)) ro.observe(piece);
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(idleTimer);
      pause();
    } else {
      wake();
    }
  });
  onTheme = (): void => {
    paintColors();
    pulseBlending();
    paintLinks();
    refreshHighlight();
    rain?.restyle();
  };
  reducedMq?.addEventListener('change', () => {
    if (reduced()) {
      waves.clear();
      stopDrift();
      introStart = 0;
      introK = 1;
      positionsDirty = true;
    }
    refreshHighlight();
  });

  // Start: paint, then the intro (compact cluster → final positions), then a short drift, then the loop pauses itself.
  paintLinks();
  refreshHighlight();
  if (reduced()) scheduleIdle();
  else introStart = performance.now();

  // ------------------------------------------- rain pane (v4) + layer mode, photo, tuning panel (v5)
  // Continuous by the user's choice: no idle stop. Default on, off under prefers-reduced-motion; `?rain=0|1` overrides.
  // `data-layer` (front|back) and `data-photo` are set before first paint by the inline script in GraphApp.astro.
  const rainBtn = root.querySelector<HTMLButtonElement>('#graph-rain-btn');
  const tuneBtn = root.querySelector<HTMLButtonElement>('#graph-tune-btn');
  const qs = new URLSearchParams(location.search);
  const rainQ = qs.get('rain');
  const rainWanted = rainQ === '0' ? false : rainQ === '1' ? true : !reduced();
  const syncRainBtn = (on: boolean): void => {
    if (!rainBtn) return;
    rainBtn.hidden = false;
    rainBtn.textContent = on ? '雨：开' : '雨：关';
    rainBtn.setAttribute('aria-pressed', String(on));
  };
  type RainMod = typeof import('./rain3d');
  type Layer = import('./rain3d').Layer;
  let mod: RainMod | null = null;
  let modLoading: Promise<RainMod> | null = null;
  const syncPhotoB = (): void => {
    if (mod) root.style.setProperty('--g-photo-b', String(mod.RAIN.photoB));
  };
  const loadMod = (): Promise<RainMod> =>
    (modLoading ??= import('./rain3d').then((m) => {
      m.loadPrefs(qs.get('rainopt'));
      mod = m;
      rainKnobs = m.RAIN;
      syncPhotoB();
      return m;
    }));
  const layerOf = (): Layer => (root.dataset.layer === 'back' ? 'back' : 'front');
  const photoOn = (): boolean => root.dataset.photo !== undefined;
  let photoLoading: Promise<HTMLImageElement | null> | null = null;
  const loadPhoto = (): Promise<HTMLImageElement | null> =>
    (photoLoading ??= new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = root.dataset.photoSrc ?? '';
    }));
  let rainLoading: Promise<void> | null = null;
  const loadRain = (on: boolean): Promise<void> =>
    (rainLoading ??= loadMod()
      .then(async (m) => {
        const photo = photoOn() ? await loadPhoto() : null;
        const r = await m.createRain({ source: renderer.domElement, styleRoot: root, on, layer: layerOf(), photo, dark: sceneDark });
        rain = r;
        if (r.layer !== layerOf()) r.setLayer(layerOf()); // switched while loading
        if ((photo !== null) !== photoOn()) r.setPhoto(photoOn() ? await loadPhoto() : null);
        syncRainBtn(r.on);
      })
      .catch((e: unknown) => {
        console.warn('rain pane unavailable', e);
        if (rainBtn) rainBtn.hidden = true;
      }));
  rainBtn?.addEventListener('click', () => {
    const next = !(rain?.on ?? false);
    syncRainBtn(next);
    if (rain) rain.setOn(next);
    else void loadRain(next);
  });
  if (rainWanted) void loadRain(true);
  else syncRainBtn(false);

  /** 层次: `front` = graph in front of the rain (default), `back` = rain in front (v4). Saved in the URL and localStorage. */
  const setLayer = (l: Layer): void => {
    root.dataset.layer = l;
    mod?.writeStore('g3.layer', l);
    mod?.setUrlParam('layer', l);
    rain?.setLayer(l);
    wake();
  };
  /** 背景: the Pale Blue Dot photo (星空) or the theme gradient (纯色). */
  const setPhoto = async (on: boolean): Promise<void> => {
    if (on) root.dataset.photo = '';
    else delete root.dataset.photo;
    mod?.writeStore('g3.bg', on ? 'photo' : 'plain');
    mod?.setUrlParam('bg', on ? 'photo' : 'plain');
    onTheme(); // scene colours: dark scene with the photo in either theme
    wake();
    const img = on ? await loadPhoto() : null;
    if (photoOn() === on) rain?.setPhoto(img);
  };
  let tuner: import('./tune3d').Tuner | null = null;
  tuneBtn?.addEventListener('click', () => {
    void Promise.all([loadMod(), import('./tune3d')]).then(([m, t]) => {
      tuner ??= t.createTuner({
        root,
        button: tuneBtn,
        mod: m,
        rain: () => rain,
        layer: layerOf,
        setLayer,
        photo: photoOn,
        setPhoto: (on) => void setPhoto(on),
        sceneDark,
        knobsChanged: () => {
          syncPhotoB();
          rain?.knobsChanged();
        },
      });
      tuner.toggle();
    });
  });

  // Debug hook for the spike's measurements (Playwright reads it).
  (root as HTMLElement & { graphDebug?: unknown }).graphDebug = {
    frames: () => frames,
    firstFrameAt: () => firstFrameAt,
    running: () => running,
    animating: () => animating(),
    engineOn: () => engineOn,
    active: () => [active.length, activeLinks.length, heat, dragging?.id, active.slice(0, 6).map((n) => [n.id, n.fx !== undefined, n.vx])],
    count: () => nodes3.length,
    knobs: RIPPLE,
    rain: () => rain,
    rainKnobs: () => rainKnobs,
    layer: () => layerOf(),
    tuner: () => tuner,
    rippling: () => rippling(),
    waves: () => ({ pulses: waves.pulses.length, glows: waves.glows.length, until: waves.until, now: nowSec(), ripples: rippleCount }),
    /** Node ids by degree, highest first (perf scripts ripple the hubs). */
    hubs: (k = 10) => [...nodes3].sort((a, b) => linksOf.get(b)!.length - linksOf.get(a)!.length).filter((n) => nodeVisible(n)).slice(0, k).map((n) => n.id),
    /** Ripple node `id` as a click would (no camera flight). */
    ripple: (id: PageId, amp = RIPPLE.click) => {
      const n = n3ById.get(id);
      if (n) touch(n, touchDir(n, null), amp, true);
    },
    positions: () => nodes3.map((n) => [n.x, n.y, n.z]),
    /** The visible on-screen node of type `t` nearest the middle of the area the panel leaves free, in front of the centre. */
    nodeNear: (t: string) => {
      const w = panel.isOpen && window.innerWidth >= NARROW ? window.innerWidth - panel.element.offsetWidth - 16 : window.innerWidth;
      const h = panel.isOpen && window.innerWidth < NARROW ? window.innerHeight - panel.element.offsetHeight : window.innerHeight;
      let best: [number, PageId] | null = null;
      for (const n of nodes3) {
        if (n.t !== t || n.root || n.id === focus || !nodeVisible(n)) continue;
        const [x, y, z] = project(n);
        if (z > 1 || x < 30 || x > w - 30 || y < 90 || y > h - 30) continue;
        const d = Math.hypot(x - w / 2, y - h / 2);
        if (best && d >= best[0]) continue;
        const b = host.getBoundingClientRect();
        if (pickAt({ clientX: b.left + x, clientY: b.top + y } as MouseEvent) !== n) continue; // occluded by another node
        best = [d, n.id];
      }
      return best ? best[1] : null;
    },
    screenOf: (id: PageId) => {
      const n = n3ById.get(id);
      return n ? project(n).slice(0, 2) : null;
    },
    /** e2e (Task 12): the boxes of the labels drawn on screen last frame, in canvas CSS px. */
    labelBoxes: () => [...labelBox].map(([n, b]) => ({ id: n.id, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 })),
    /** e2e: the bottom edge of the top bar, in CSS px (the 2D `barH`). */
    barBottom: () => barH(),
    /** Navigation state behind `data-level` / `data-focus` and the hash. */
    nav: () => ({ dist: camDist(), home: homeDistance(), k: kOf(camDist()), level: levelOf3d(camDist()), initial: isInitial(), focus, anchor, drift: drifting, hash: currentHash() }),
  };
  // The shared view in the URL fragment: open it, and keep the hash in step from here on.
  const firstView = decodeView(location.hash, ids);
  goTo(firstView, 0);
  if (firstView.node === undefined && location.hash !== '') history.replaceState(history.state, '', base());
  navHash = location.hash;
  setLevel();
  root.dataset.ready = '';
}

const app = typeof document !== 'undefined' ? document.getElementById('graph-app') : null;
if (app) void initGraph3d(app);
