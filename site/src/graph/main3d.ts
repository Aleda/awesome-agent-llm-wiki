/**
 * SPIKE (branch spike/graph-3d): the homepage graph drawn with
 * 3d-force-graph instead of the hand-rolled 2D canvas renderer.
 *
 * Kept from main.ts (copied verbatim, not shared, so the 2D code stays
 * untouched): theme toggle, graph.json loader, side preview panel, search
 * (instant + Pagefind fallback) and the filter popover.
 *
 * New here:
 * - Positions are the build-time x/y plus a z spread by type, pinned with
 *   fx/fy/fz and `cooldownTicks(0)`: nothing re-layouts in the browser.
 * - Glassy spheres (MeshPhysicalMaterial + clearcoat under a PMREM room
 *   environment), thin translucent links, HTML labels via CSS2DRenderer.
 * - Idle pause (hard requirement): 3d-force-graph renders every frame by
 *   default; here the rAF loop is paused once there has been no input,
 *   no camera tween and no auto-rotate for IDLE_MS, and on hidden tabs.
 *   Auto-rotate runs at most AUTO_ROTATE_MS, then the loop pauses.
 */
import ForceGraph3D from '3d-force-graph';
import {
  AmbientLight,
  Color,
  DirectionalLight,
  Mesh,
  Raycaster,
  Vector2,
  Vector3,
  MeshPhysicalMaterial,
  PMREMGenerator,
  SphereGeometry,
  type Material,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { GNode, GraphData } from './build';
import type { PageId } from '../lib/content-index';
import { BASE, toRoute } from '../lib/routes';
import { TYPE_LABEL } from '../lib/labels';
import { isRootNode } from './lod';
import { relatedSources } from './interaction';
import { searchNodes } from './search';
import { applyFilters, DEFAULT_FILTERS, normalizeDateRange, type Filters, type SourceType } from './filters';
import { REL_LABEL } from '../lib/labels';
import type { Rel } from '../lib/schema';

type ScreenRect = { x0: number; y0: number; x1: number; y1: number };
type Level = 0 | 1 | 2;

const ALL_RELS = Object.keys(REL_LABEL) as Rel[];
const NARROW = 640;
const THEME_KEY = 'starlight-theme';
const SEARCH_LIMIT = 8;
const PAGEFIND_LIMIT = 5;

/** Camera flight length (ms); 0 under prefers-reduced-motion. */
const FLY_MS = 900;
/** No input, tween or auto-rotate for this long → pauseAnimation(). */
const IDLE_MS = 1500;
/** Auto-rotate never runs longer than this in one go; then the loop pauses. */
const AUTO_ROTATE_MS = 24000;
/** A concept/source label shows once its sphere is at least this many px across on screen (plus hovered/focused ones). */
const LABEL_MIN_PX = 12;
/** Camera elevation of the home view, in degrees above the ground plane. */
const HOME_ELEVATION = 38;

/** Sphere radius in world units, from the build-time radius. */
function sphereR(n: GNode): number {
  if (isRootNode(n)) return 44;
  if (n.t === 'topic') return 34;
  if (n.t === 'concept') return Math.max(10, n.r * 0.62);
  return n.t === 'entity' ? 5 : 6.5;
}

/** Deterministic hash of an id to [-1, 1), so z is the same on every load. */
function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) / 4294967296) * 2 - 1;
}

/** Height (three's y) spread by type: root and topics near the ground plane, concepts a layer above/below, sources and entities further. */
function zOf(n: GNode): number {
  const u = hash01(n.id);
  if (isRootNode(n)) return 0;
  if (n.t === 'topic') return u * 80;
  if (n.t === 'concept') return Math.sign(u || 1) * (140 + Math.abs(u) * 220);
  return Math.sign(u || 1) * (260 + Math.abs(u) * 380);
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

async function loadGraph(): Promise<GraphData | null> {
  try {
    const res = await fetch(`${BASE}/data/graph.json`);
    if (!res.ok) return null;
    const data = (await res.json()) as GraphData;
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
function createPanel(root: HTMLElement, data: GraphData, onClose: () => void, onToggle: () => void) {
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
  const panel = createPanel(
    root,
    data,
    () => clearFocus(),
    () => {},
  );

  // ------------------------------------------------------------ 3D data

  type N3 = GNode & { z: number; fx: number; fy: number; fz: number; __mesh?: Mesh; __label?: CSS2DObject };
  type L3 = { source: PageId | N3; target: PageId | N3; r: number; a: PageId; b: PageId };
  const nodes3: N3[] = data.nodes.map((n) => {
    const z = zOf(n);
    // The 2D layout lies on the ground plane (x, z); the spread goes up/down (y), so orbit's turntable rotation spins the ring.
    return { ...n, y: z, z: n.y, fx: n.x, fy: z, fz: n.y };
  });
  const n3ById = new Map(nodes3.map((n) => [n.id, n]));
  const links3: L3[] = data.edges.map((e) => ({ source: data.nodes[e.a].id, target: data.nodes[e.b].id, r: e.r, a: data.nodes[e.a].id, b: data.nodes[e.b].id }));
  const linksOf = new Map<PageId, L3[]>();
  for (const l of links3) {
    for (const id of [l.a, l.b]) {
      let arr = linksOf.get(id);
      if (!arr) linksOf.set(id, (arr = []));
      arr.push(l);
    }
  }
  const nodeVisible = (n: N3): boolean => visible.has(n.id) && (n.t !== 'entity' || showEntities);
  const linkVisible = (l: L3): boolean => {
    const a = n3ById.get(l.a)!;
    const b = n3ById.get(l.b)!;
    if (!nodeVisible(a) || !nodeVisible(b)) return false;
    return l.r >= ALL_RELS.length ? showEntities : rels.has(l.r);
  };

  // ------------------------------------------------------ look (materials)

  const css = (name: string): string => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#64748b';
  const isDark = (): boolean => document.documentElement.dataset.theme === 'dark';
  const KINDS = ['root', 'topic', 'concept', 'paper', 'blog', 'video', 'podcast', 'entity'] as const;
  type Kind = (typeof KINDS)[number];
  const kindOf = (n: GNode): Kind => (isRootNode(n) ? 'root' : (n.t as Kind));
  const big = (k: Kind): boolean => k === 'root' || k === 'topic';
  const geo = {
    big: new SphereGeometry(1, 64, 40),
    mid: new SphereGeometry(1, 40, 24),
    small: new SphereGeometry(1, 20, 14),
  };
  type MatSet = { normal: MeshPhysicalMaterial; dim: MeshPhysicalMaterial; hi: MeshPhysicalMaterial };
  const makeMat = (k: Kind): MeshPhysicalMaterial =>
    new MeshPhysicalMaterial({
      roughness: big(k) ? 0.18 : 0.3,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      sheen: big(k) ? 0.5 : 0.25,
      sheenRoughness: 0.35,
      envMapIntensity: 0.9,
    });
  const mats = {} as Record<Kind, MatSet>;
  for (const k of KINDS) {
    const dim = makeMat(k);
    dim.transparent = true;
    dim.opacity = 0.14;
    dim.depthWrite = false;
    const hi = makeMat(k);
    mats[k] = { normal: makeMat(k), dim, hi };
  }
  let linkRgb = '15,23,42';
  let accent = '#3730a3';
  /**
   * Dark mode: the site's dark tokens are pastel text colours and read as washed-out white on a lit sphere, so the
   * spheres use the mid tone halfway between the light and dark token instead.
   */
  const LIGHT_TOKEN: Record<Kind, string> = {
    root: '#3730a3', topic: '#3730a3', concept: '#0f766e', paper: '#1d4ed8', blog: '#b45309', video: '#be123c', podcast: '#6d28d9', entity: '#475569',
  };
  const paintMaterials = (): void => {
    const dark = isDark();
    for (const k of KINDS) {
      const c = new Color(css(`--c-${k === 'root' ? 'topic' : k}`));
      if (dark) c.lerp(new Color(LIGHT_TOKEN[k]), k === 'root' || k === 'topic' ? 0.55 : 0.6);
      else if (k === 'root' || k === 'topic') c.lerp(new Color('#6366f1'), 0.35);
      for (const m of [mats[k].normal, mats[k].dim, mats[k].hi]) {
        m.color.copy(c);
        m.sheenColor.set(dark ? '#c7d2fe' : '#e0e7ff');
      }
      mats[k].hi.emissive.copy(c);
      mats[k].hi.emissiveIntensity = dark ? 0.18 : 0.12;
    }
    linkRgb = dark ? '203,213,225' : '30,41,59';
    accent = css('--c-topic');
  };
  paintMaterials();

  let hover: N3 | null = null;
  let focus: PageId | undefined;
  const hiNodes = new Set<PageId>();
  const hiLinks = new Set<L3>();
  const centre = (): N3 | null => hover ?? (focus !== undefined ? n3ById.get(focus) ?? null : null);

  // --------------------------------------------------------------- labels

  const makeLabel = (n: N3): CSS2DObject => {
    const k = kindOf(n);
    const div = el('div', `g3-label g3-label--${k === 'root' ? 'root' : big(k) ? 'topic' : n.t === 'concept' ? 'concept' : 'source'}`);
    div.append(el('span', 'g3-label__name', n.l));
    if (big(k) && n.n) div.append(el('span', 'g3-label__sub', `${n.n} 份素材`));
    const o = new CSS2DObject(div);
    // Anchor the label's top edge just under the sphere (local units: the mesh is a unit sphere scaled by r).
    o.position.set(0, -1.18, 0);
    o.center.set(0.5, 0);
    // Root and topic labels are always shown; concepts fade in by distance; sources only on hover/focus.
    o.visible = big(k) || n.t === 'concept';
    if (n.t === 'concept') div.classList.add('is-hidden');
    return o;
  };

  // --------------------------------------------------------------- graph

  const ring = data.ring ?? 1000;
  const fg = new ForceGraph3D(host, { controlType: 'orbit', extraRenderers: [new CSS2DRenderer() as never] });
  fg.showNavInfo(false)
    .backgroundColor('rgba(0,0,0,0)')
    .width(window.innerWidth)
    .height(window.innerHeight)
    .enableNodeDrag(false)
    .nodeLabel(() => '')
    .linkLabel(() => '')
    .cooldownTicks(0)
    .warmupTicks(0)
    .nodeId('id')
    .nodeThreeObject((obj: object) => {
      const n = obj as N3;
      const k = kindOf(n);
      const m = new Mesh(big(k) ? geo.big : n.t === 'concept' ? geo.mid : geo.small, mats[k].normal);
      m.scale.setScalar(sphereR(n));
      // three-forcegraph rebuilds a node's object when a filter shows it again; CSS2DObject only removes its own element
      // when it is the object removed, not a child of it, so drop the previous label's element by hand.
      n.__label?.element.remove();
      const label = makeLabel(n);
      m.add(label);
      n.__mesh = m;
      n.__label = label;
      return m as Object3D;
    })
    .nodeVisibility((n: object) => nodeVisible(n as N3))
    .linkVisibility((l: object) => linkVisible(l as L3))
    .linkOpacity(1)
    .linkWidth(0)
    .linkColor((l: object) => {
      if (hiLinks.has(l as L3)) return accent + 'e6';
      return `rgba(${linkRgb},${centre() ? 0.05 : 0.2})`;
    })
    .linkDirectionalParticles((l: object) => (hiLinks.has(l as L3) && !reduced() ? 2 : 0))
    .linkDirectionalParticleWidth(1.8)
    .linkDirectionalParticleSpeed(0.005)
    .linkDirectionalParticleColor(() => accent)
    .graphData({ nodes: nodes3, links: links3 });

  const key = new DirectionalLight(0xffffff, 1.9);
  key.position.set(0.6, 1.4, 1);
  fg.lights([new AmbientLight(0xffffff, 0.75), key]);
  const renderer = fg.renderer() as WebGLRenderer;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = fg.scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const ctrl = fg.controls() as unknown as OrbitControls;
  ctrl.enableDamping = true;
  ctrl.dampingFactor = 0.12;
  ctrl.rotateSpeed = 0.6;
  ctrl.zoomSpeed = 0.9;
  ctrl.autoRotateSpeed = 0.35;
  ctrl.minDistance = 40;
  ctrl.maxDistance = ring * 7;
  const camera = fg.camera() as import('three').PerspectiveCamera;

  /** Camera distance that fits the topic ring (with margin) on this viewport. */
  const homeDistance = (): number => {
    const fov = (camera.fov * Math.PI) / 180;
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    // Portrait phones: the ring is width-bound and the side topics' labels stick out past it, so leave more margin.
    const half = ring * (aspect < 1 ? 1.42 : 1.18);
    return half / Math.tan(fov / 2) / Math.min(1, aspect);
  };
  const homeView = (): { x: number; y: number; z: number } => {
    const d = homeDistance();
    const e = (HOME_ELEVATION * Math.PI) / 180;
    return { x: 0, y: d * Math.sin(e), z: d * Math.cos(e) };
  };
  fg.cameraPosition(homeView(), { x: 0, y: 0, z: 0 }, 0);

  // ---------------------------------------------------- focus + highlight

  const refreshHighlight = (): void => {
    hiNodes.clear();
    hiLinks.clear();
    const c = centre();
    if (c) {
      hiNodes.add(c.id);
      for (const l of linksOf.get(c.id) ?? []) {
        if (!linkVisible(l)) continue;
        hiLinks.add(l);
        hiNodes.add(l.a === c.id ? l.b : l.a);
      }
    }
    for (const n of nodes3) {
      const m = n.__mesh;
      if (!m) continue;
      const set = mats[kindOf(n)];
      m.material = (!c ? set.normal : n.id === c.id ? set.hi : hiNodes.has(n.id) ? set.normal : set.dim) as Material;
      const lab = n.__label;
      if (!lab) continue;
      lab.element.classList.toggle('is-dim', !!c && !hiNodes.has(n.id));
      lab.element.classList.toggle('is-hi', !!c && n.id === c.id);
    }
    // Re-set the accessors so 3d-force-graph re-digests link colour, width and particles.
    fg.linkColor(fg.linkColor()).linkWidth(fg.linkWidth()).linkDirectionalParticles(fg.linkDirectionalParticles());
    updateConceptLabels(true);
    wake();
  };

  /**
   * Label placement, throttled to ~10/s while the camera moves: root and topics always; concepts once their sphere is
   * LABEL_MIN_PX across (i.e. near the camera); the hovered/focused node and its neighbours always. Greedy in priority
   * order, a label overlapping an already placed one is hidden, so dense clusters stay readable.
   */
  let lastLabelUpdate = 0;
  let labelTimer = 0;
  const textW = (t: string, px: number): number => {
    let w = 0;
    for (const ch of t) w += ch.charCodeAt(0) > 0x2e80 ? px : px * 0.56;
    return w;
  };
  const labelBox = new Map<PageId, { w: number; h: number }>();
  const boxOf = (n: N3): { w: number; h: number } => {
    let b = labelBox.get(n.id);
    if (!b) {
      const k = kindOf(n);
      const px = k === 'root' ? 17 : k === 'topic' ? 14 : n.t === 'concept' ? 12 : 11;
      b = { w: Math.min(236, textW(n.l, px)) + 18, h: big(k) && n.n ? px * 1.3 + 22 : px * 1.3 + 8 };
      labelBox.set(n.id, b);
    }
    return b;
  };
  const tmpV = new Vector3();
  const updateConceptLabels = (force = false): void => {
    const now = performance.now();
    if (!force && now - lastLabelUpdate < 100) {
      // Trailing call so the last camera position always gets a placement.
      clearTimeout(labelTimer);
      labelTimer = window.setTimeout(() => updateConceptLabels(true), 110);
      return;
    }
    lastLabelUpdate = now;
    camera.updateMatrixWorld();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pxPerUnitAt = (d: number): number => h / (2 * d * Math.tan((camera.fov * Math.PI) / 360));
    const c = centre();
    type Cand = { n: N3; pri: number; x: number; y: number; rpx: number; must: boolean };
    const cands: Cand[] = [];
    for (const n of nodes3) {
      const lab = n.__label;
      if (!lab) continue;
      lab.element.classList.toggle('is-filtered', !nodeVisible(n));
      if (!nodeVisible(n)) continue;
      const k = kindOf(n);
      const hi = !!c && hiNodes.has(n.id);
      tmpV.set(n.fx, n.fy, n.fz);
      const d = tmpV.distanceTo(camera.position);
      tmpV.project(camera);
      const rpx = sphereR(n) * pxPerUnitAt(Math.max(1, d));
      const onScreen = tmpV.z < 1 && Math.abs(tmpV.x) < 1.1 && Math.abs(tmpV.y) < 1.1;
      const want = big(k) || hi || (n.t === 'concept' && rpx * 2 >= LABEL_MIN_PX) || (n.t !== 'concept' && rpx * 2 >= LABEL_MIN_PX * 2.5);
      if (!want || !onScreen) {
        lab.element.classList.add('is-hidden');
        if (!big(k) && n.t !== 'concept') lab.visible = false;
        continue;
      }
      const pri = (c && n.id === c.id ? 1e6 : 0) + (k === 'root' ? 5e5 : big(k) ? 4e5 : 0) + (hi ? 2e5 : 0) + (n.w ?? 0) - d * 0.01;
      cands.push({ n, pri, x: ((tmpV.x + 1) / 2) * w, y: ((1 - tmpV.y) / 2) * h, rpx, must: big(k) || (!!c && n.id === c.id) });
    }
    cands.sort((p, q) => q.pri - p.pri);
    const placed: ScreenRect[] = [];
    for (const e of cands) {
      const b = boxOf(e.n);
      const top = e.y + e.rpx * 1.18 + 6;
      const r = { x0: e.x - b.w / 2, y0: top, x1: e.x + b.w / 2, y1: top + b.h };
      const hit = placed.some((p) => r.x0 < p.x1 && r.x1 > p.x0 && r.y0 < p.y1 && r.y1 > p.y0);
      const show = e.must || !hit;
      if (show) placed.push(r);
      const lab = e.n.__label!;
      if (show) lab.visible = true;
      lab.element.classList.toggle('is-hidden', !show);
    }
  };
  ctrl.addEventListener('change', () => updateConceptLabels());

  const levelFor = (n: GNode): Level => (isRootNode(n) ? 0 : n.t === 'topic' ? 1 : 2);

  /** Fly the camera to `n` (from the current side, so it feels like moving through the graph), focus it and open the panel. */
  const flyToNode = (g: GNode, _level?: Level): void => {
    const n = n3ById.get(g.id);
    if (!n) return;
    focus = n.id;
    panel.show(g);
    refreshHighlight();
    const r = sphereR(n);
    const home = homeDistance();
    const dist = isRootNode(n) ? home * 0.6 : n.t === 'topic' ? Math.max(r * 14, home * 0.36) : n.t === 'concept' ? Math.max(r * 18, home * 0.2) : Math.max(120, home * 0.12);
    const cp = camera.position;
    let dx = cp.x - n.fx;
    let dy = cp.y - n.fy;
    let dz = cp.z - n.fz;
    const len = Math.hypot(dx, dy, dz) || 1;
    dx /= len;
    dy /= len;
    dz /= len;
    // Keep the node clear of the open panel: shift the view centre by half the panel, in world units at `dist`.
    const w = window.innerWidth;
    const h = window.innerHeight;
    const perPx = (2 * dist * Math.tan((camera.fov * Math.PI) / 360)) / h;
    const pe = panel.element;
    const right = { x: camera.matrixWorld.elements[0], y: camera.matrixWorld.elements[1], z: camera.matrixWorld.elements[2] };
    const up = { x: camera.matrixWorld.elements[4], y: camera.matrixWorld.elements[5], z: camera.matrixWorld.elements[6] };
    const sx = w >= NARROW ? ((pe.offsetWidth || 360) / 2 + 8) * perPx : 0;
    const sy = w >= NARROW ? 0 : -((pe.offsetHeight || h * 0.45) / 2) * perPx;
    const off = { x: right.x * sx + up.x * sy, y: right.y * sx + up.y * sy, z: right.z * sx + up.z * sy };
    const look = { x: n.fx + off.x, y: n.fy + off.y, z: n.fz + off.z };
    const pos = { x: n.fx + dx * dist + off.x, y: n.fy + dy * dist + off.y, z: n.fz + dz * dist + off.z };
    const ms = reduced() ? 0 : FLY_MS;
    stopRotate();
    fg.cameraPosition(pos, look, ms);
    busy(ms + 200);
  };

  const clearFocus = (): void => {
    if (focus === undefined && !panel.isOpen) return;
    focus = undefined;
    if (panel.isOpen) panel.hide();
    refreshHighlight();
  };

  const applyFiltersNow = (): void => {
    const next = applyFilters(data, filters);
    visible.clear();
    for (const id of next) visible.add(id);
    showEntities = filters.entities;
    rels = new Set(ALL_RELS.map((_, i) => i).filter((i) => filters.rels.has(ALL_RELS[i])));
    if (focus !== undefined && !visible.has(focus)) clearFocus();
    fg.nodeVisibility((n: object) => nodeVisible(n as N3)).linkVisibility((l: object) => linkVisible(l as L3));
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

  // --------------------------------------------------- pointer + clicks

  fg.onNodeHover((obj: object | null) => {
    const n = (obj as N3 | null) ?? null;
    if (n === hover) return;
    hover = n;
    host.style.cursor = n ? 'pointer' : '';
    refreshHighlight();
  });
  // Clicks pick at the pointer position themselves: 3d-force-graph reports the node its last (throttled, per-frame)
  // hover raycast found, which is stale for a tap, or for the first click after the loop was paused for idle.
  const raycaster = new Raycaster();
  const pickAt = (ev: MouseEvent): N3 | null => {
    const b = host.getBoundingClientRect();
    const ndc = new Vector2(((ev.clientX - b.left) / b.width) * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const meshes: Object3D[] = [];
    for (const n of nodes3) if (n.__mesh && nodeVisible(n)) meshes.push(n.__mesh);
    const hit = raycaster.intersectObjects(meshes, false)[0];
    return hit ? nodes3.find((n) => n.__mesh === hit.object) ?? null : null;
  };
  const onPick = (ev: MouseEvent | undefined, fallback: N3 | null): void => {
    const n = ev ? pickAt(ev) : fallback;
    if (n) flyToNode(n);
    else clearFocus();
  };
  fg.onNodeClick((obj: object, ev: MouseEvent) => onPick(ev, obj as N3));
  fg.onBackgroundClick((ev: MouseEvent) => onPick(ev, null));

  // ------------------------------------------- idle pause (hard requirement)

  let running = true;
  let rotating = false;
  let busyUntil = 0;
  let idleTimer = 0;
  let rotateStopTimer = 0;
  let frames = 0;
  let firstFrameAt = 0;
  const rr = renderer.render.bind(renderer);
  renderer.render = (s, c) => {
    frames++;
    if (!firstFrameAt) firstFrameAt = performance.now();
    rr(s, c);
  };

  const pause = (): void => {
    if (!running) return;
    fg.pauseAnimation();
    running = false;
    root.dataset.paused = '';
  };
  const resume = (): void => {
    if (running || document.hidden) return;
    fg.resumeAnimation();
    running = true;
    delete root.dataset.paused;
  };
  const stopRotate = (): void => {
    clearTimeout(rotateStopTimer);
    if (!rotating) return;
    rotating = false;
    ctrl.autoRotate = false;
  };
  const startRotate = (): void => {
    if (reduced() || document.hidden || panel.isOpen || focus !== undefined || hover) return;
    rotating = true;
    ctrl.autoRotate = true;
    resume();
    clearTimeout(rotateStopTimer);
    rotateStopTimer = window.setTimeout(() => {
      stopRotate();
      scheduleIdle();
    }, AUTO_ROTATE_MS);
  };
  /** Pause once idle: no input for IDLE_MS, no camera tween in flight, no auto-rotate. */
  const scheduleIdle = (): void => {
    clearTimeout(idleTimer);
    const wait = Math.max(IDLE_MS, busyUntil - performance.now());
    idleTimer = window.setTimeout(() => {
      if (rotating) return;
      if (performance.now() < busyUntil) return scheduleIdle();
      pause();
    }, wait);
  };
  const busy = (ms: number): void => {
    busyUntil = Math.max(busyUntil, performance.now() + ms);
    resume();
    scheduleIdle();
  };
  /**
   * Any input: stop auto-rotate for good, run the loop, and re-arm the idle pause. Auto-rotate only plays once after
   * load; restarting it after the user has interacted would keep the GPU busy on a page they've left alone.
   */
  function wake(): void {
    stopRotate();
    resume();
    scheduleIdle();
  }

  for (const type of ['pointerdown', 'pointermove', 'wheel', 'touchstart'] as const) {
    host.addEventListener(type, wake, { passive: true, capture: true });
  }
  window.addEventListener('keydown', wake);
  window.addEventListener('resize', () => {
    fg.width(window.innerWidth).height(window.innerHeight);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    wake();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopRotate();
      clearTimeout(idleTimer);
      pause();
    } else {
      wake();
    }
  });
  onTheme = (): void => {
    paintMaterials();
    refreshHighlight();
  };
  reducedMq?.addEventListener('change', () => {
    if (reduced()) stopRotate();
    refreshHighlight();
  });

  // Start: a gentle auto-rotate on load (unless reduced motion), which pauses itself after AUTO_ROTATE_MS.
  updateConceptLabels(true);
  if (reduced()) scheduleIdle();
  else startRotate();

  // Debug hook for the spike's measurements (Playwright reads it).
  (root as HTMLElement & { graphDebug?: unknown }).graphDebug = {
    frames: () => frames,
    firstFrameAt: () => firstFrameAt,
    running: () => running,
    rotating: () => rotating,
    /** An on-screen concept near the middle of the area the panel leaves free (for the hover screenshot). */
    conceptNear: () => {
      const w = panel.isOpen && window.innerWidth >= NARROW ? window.innerWidth - panel.element.offsetWidth - 16 : window.innerWidth;
      const h = panel.isOpen && window.innerWidth < NARROW ? window.innerHeight - panel.element.offsetHeight : window.innerHeight;
      let best: [number, PageId] | null = null;
      for (const n of nodes3) {
        if (n.t !== 'concept' || n.id === focus) continue;
        const v = new Vector3(n.fx, n.fy, n.fz).project(camera);
        const x = ((v.x + 1) / 2) * window.innerWidth;
        const y = ((1 - v.y) / 2) * window.innerHeight;
        if (v.z > 1 || x < 20 || x > w - 20 || y < 80 || y > h - 20) continue;
        const d = Math.hypot(x - w / 2, y - h / 2);
        if (!best || d < best[0]) best = [d, n.id];
      }
      return best ? best[1] : null;
    },
    screenOf: (id: PageId) => {
      const n = n3ById.get(id);
      if (!n) return null;
      const v = new (camera.position.constructor as typeof import('three').Vector3)(n.fx, n.fy, n.fz).project(camera);
      return [((v.x + 1) / 2) * window.innerWidth, ((1 - v.y) / 2) * window.innerHeight];
    },
  };
  root.dataset.ready = '';
}

const app = typeof document !== 'undefined' ? document.getElementById('graph-app') : null;
if (app) void initGraph3d(app);
