/**
 * Canvas 2D renderer for the homepage graph (Task 11, spec §8.2–§8.3).
 *
 * Browser code: only `import type` from build.ts / schema.ts /
 * content-index.ts, so d3-force and zod never reach the bundle.
 *
 * Frame pipeline (`draw`):
 *  1. Cull: an index quadtree (built once) gives the nodes whose centre is
 *     inside the viewport grown by a margin (largest droplet, card and
 *     label half-widths). Only these are animated and drawn.
 *  2. Edges: thin curved threads in the from-node's type colour, batched
 *     into one path per (colour, gate) bucket. Drawn if at least one end
 *     is on screen. Source edges fade in with L1; `by` edges only when
 *     `showEntities`. Edges touching the hovered node are drawn on top.
 *  3. Droplets (clear glass, polish G1): a soft contact glow in the type
 *     colour (sprite, always on, also while the camera moves: polish G2),
 *     a mostly transparent body (radial gradient, alpha 0.13 centre → 0.5
 *     edge, so edges and the background show through), a thin bright rim
 *     stroke, and one shared glass sprite with the specular highlights and
 *     the bottom caustic. Every gradient and sprite is built once per theme
 *     in `readTheme` (unit space; each droplet is placed with
 *     `setTransform`), so a frame builds no gradient and sets no shadowBlur.
 *     Droplets under SMALL_R screen px (the 1,700 source beads of a 2,000-
 *     node graph during the L0↔L1 crossfade) are circles batched into one
 *     path per (colour, dim) bucket: a frame's canvas op count, which is
 *     what Chromium pays for on the main thread when it serializes the
 *     canvas, stays near the number of large droplets (polish G2).
 *  4. L2 source cards, then screen-space labels (polish G5, Obsidian-style
 *     density): a placement pass picks which labels to draw. Candidates are
 *     the root, topics, concepts whose per-node fade-in alpha
 *     (`nodeLabelAlpha`, earlier for more important concepts) is above
 *     zero, and entities when shown,
 *     inside the viewport grown by PAN_SLACK. They are taken hovered node
 *     first, then the focus, then the hovered node's and the focus's
 *     neighbours, then everyone by build-time importance `w` (while
 *     hovering, only the hovered node and its neighbours). Each label box
 *     is kept only if it clears every box already kept (by a gap that
 *     covers drift and a 2 % zoom) and every `ViewState.reserved` rect,
 *     up to one label per LABEL_AREA_PX of screen. Root and topic labels
 *     have alternative spots (above, shifted inward or outward, see
 *     `fitLabel`) and stay inside the viewport (final fix F2); the drawn box
 *     is the kept spot. The placement is cached:
 *     it is redone only when k moves more than 2 %, the view leaves the
 *     slack, or the visible set, hover, focus, reserved rects, size or
 *     theme change; a pan just moves the kept labels with their nodes.
 *     Labels are pre-rendered haloed sprites (`drawLabel`). Then the hover
 *     relation pills and the focus ring.
 *
 * Camera convention: see camera.ts (`screen = (world - cam) · k`).
 */
import { quadtree, type Quadtree, type QuadtreeLeaf } from 'd3-quadtree';
import type { GNode, GraphData } from './build';
import type { PageId } from '../lib/content-index';
import type { PageType } from '../lib/schema';
import { REL_LABEL, TYPE_LABEL } from '../lib/labels';
import type { Camera } from './camera';
import { CARD_H, CARD_W, isRootNode, lodAlpha, nodeLabelAlpha, screenRadius } from './lod';
import { breath, DRIFT_AMP, DROPLET_INSET, DROPLET_POINTS, dropletInto, driftInto } from './droplet';

export interface ViewState {
  hover?: PageId;
  focus?: PageId;
  /** Nodes that pass the filters (Task 13). Nodes outside it, and their edges, are not drawn. */
  visible: Set<PageId>;
  reducedMotion: boolean;
  /** Entity nodes and `by` edges are drawn only when true (default false). */
  showEntities?: boolean;
  /** `REL` indexes to draw edges for (Task 13 rel filter); absent means every rel is drawn. `by` edges are governed by `showEntities` only, never by this. */
  rels?: Set<number>;
  /** Neighbours of `hover` (Task 12 `neighbors`); they stay at full opacity while the rest dim to 0.15. */
  neighbors?: Set<PageId>;
  /** Animation clock in ms, normally the rAF timestamp; defaults to `performance.now()`. */
  time?: number;
  /** Screen rects (CSS px) no node label may cover: the top bar and the open side panel (polish G5). */
  reserved?: readonly ScreenRect[];
}

export interface ScreenRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** One label per this many CSS px² of viewport at most (polish G5). */
export const LABEL_AREA_PX = 9000;
/** Most node labels a `w` × `h` CSS px view draws in one frame. */
export function labelCap(w: number, h: number): number {
  return Math.floor((Math.max(0, w) * Math.max(0, h)) / LABEL_AREA_PX);
}

export interface Renderer {
  draw(cam: Camera, state: ViewState): void;
  /** Size the canvas to `w` × `h` CSS px at device pixel ratio `dpr`. */
  resize(w: number, h: number, dpr: number): void;
  /** Re-read the colour tokens (call after the theme changes). */
  refreshTheme(): void;
  /**
   * Screen-px boxes (CSS px, halo included) of the node labels drawn in the
   * last frame, topic labels including their "N 份素材" line. Relation pills
   * avoid these; e2e uses them to check labels stay on screen (Task 12).
   */
  labelBoxes(): LabelBox[];
  /** Label placement counters: `placements` counts placement passes since creation (the cache test reads it). */
  labelStats(): { placements: number; placed: number };
}

export interface LabelBox extends ScreenRect {
  id: PageId;
}

// ---------------------------------------------------------------- culling

export function buildQuadtree(nodes: GNode[]): Quadtree<GNode> {
  return quadtree<GNode>()
    .x((n) => n.x)
    .y((n) => n.y)
    .addAll(nodes);
}

/** Ids of the nodes whose centre lies inside `rect` (world units, inclusive). */
export function visibleIds(
  qt: Quadtree<GNode>,
  rect: { x0: number; y0: number; x1: number; y1: number },
): Set<PageId> {
  const out = new Set<PageId>();
  qt.visit((node, x0, y0, x1, y1) => {
    if (!node.length) {
      let leaf: QuadtreeLeaf<GNode> | undefined = node as QuadtreeLeaf<GNode>;
      do {
        const d = leaf.data;
        if (d.x >= rect.x0 && d.x <= rect.x1 && d.y >= rect.y0 && d.y <= rect.y1) out.add(d.id);
        leaf = leaf.next;
      } while (leaf);
    }
    return x0 > rect.x1 || y0 > rect.y1 || x1 < rect.x0 || y1 < rect.y0;
  });
  return out;
}

// ------------------------------------------------------------------- loop

/**
 * `requestAnimationFrame` loop calling `step(timestamp)` once per frame.
 * While `doc.hidden` is true no frame is scheduled at all; the loop
 * resumes on the next `visibilitychange` that makes the page visible.
 */
export function createLoop(step: (t: number) => void, doc: Document): { start(): void; stop(): void } {
  let running = false;
  let pending: number | null = null;

  const frame = (t: number): void => {
    pending = null;
    if (!running || doc.hidden) return;
    step(t);
    schedule();
  };
  const schedule = (): void => {
    if (pending === null && running && !doc.hidden) pending = requestAnimationFrame(frame);
  };
  const cancel = (): void => {
    if (pending !== null) cancelAnimationFrame(pending);
    pending = null;
  };
  const onVisibility = (): void => {
    if (doc.hidden) cancel();
    else schedule();
  };

  return {
    start() {
      if (running) return;
      running = true;
      doc.addEventListener('visibilitychange', onVisibility);
      schedule();
    },
    stop() {
      running = false;
      doc.removeEventListener('visibilitychange', onVisibility);
      cancel();
    },
  };
}

// ------------------------------------------------------------------ theme

type RGB = [number, number, number];

const TYPES = ['topic', 'concept', 'paper', 'blog', 'video', 'podcast', 'entity'] as const;
type NodeType = (typeof TYPES)[number];
const SOURCE_TYPES: ReadonlySet<PageType> = new Set<PageType>(['paper', 'blog', 'video', 'podcast']);

/** Light-theme token values (tokens.css), used when a variable can't be read. */
const FALLBACK: Record<NodeType, string> = {
  topic: '#3730a3',
  concept: '#0f766e',
  paper: '#1d4ed8',
  blog: '#b45309',
  video: '#be123c',
  podcast: '#6d28d9',
  entity: '#475569',
};

/** Parse `#rgb`, `#rrggbb(aa)` or `rgb()/rgba()`; `null` if unrecognised. */
export function parseColor(input: string): RGB | null {
  const s = input.trim().toLowerCase();
  let m = /^#([0-9a-f]{3})$/.exec(s);
  if (m) return [0, 1, 2].map((i) => parseInt(m![1][i] + m![1][i], 16)) as RGB;
  m = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/.exec(s);
  if (m) return [0, 2, 4].map((i) => parseInt(m![1].slice(i, i + 2), 16)) as RGB;
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(s);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])].map((v) => Math.round(Math.min(255, v))) as RGB;
  return null;
}

const rgba = (c: RGB, a: number): string => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (c: RGB, d: RGB, f: number): RGB => [0, 1, 2].map((i) => Math.round(c[i] + (d[i] - c[i]) * f)) as RGB;

interface Tone {
  rgb: RGB;
  solid: string;
  /** Emphasis stroke for cards and hover relation labels. */
  rim: string;
  /** Droplet rim: a thin bright ring, the type colour lifted toward white. */
  edge: string;
  /** Unit-space clear-glass body gradient, or null without a 2D context. */
  body: CanvasGradient | null;
  /** Flat body colour for batched small droplets (about the body gradient's mean alpha). */
  flat: string;
  /** Pre-rendered soft contact glow (see `glowSprite`), or null without a 2D context. */
  halo: CanvasImageSource | null;
}

/** Precomputed `ctx.font` strings, so the hot loop never builds a font string. */
interface Fonts {
  root: string;
  topic: string;
  concept: string;
  sub: string;
  small: string;
  cardTitle: string;
}

interface Theme {
  dark: boolean;
  tones: Tone[];
  ink: string;
  muted: string;
  halo: string;
  cardBg: string;
  cardBorder: string;
  cardShadow: string;
  /** Shared white glass highlights (see `glassSprite`), or null without a 2D context. */
  glass: CanvasImageSource | null;
  /** Specular highlight fill of batched small droplets. */
  spec: string;
  /** Unit-space background pool around Agent (alpha 1 → 0; scaled by `poolAlpha` via globalAlpha), or null without a 2D context. */
  pool: CanvasGradient | null;
  poolAlpha: number;
  fonts: Fonts;
}

const FONT_STACK = 'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
const WHITE: RGB = [255, 255, 255];

function cssVar(name: string): string {
  try {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  } catch {
    return '';
  }
}

/** An offscreen canvas of `w` × `h` device px with its 2D context, or null where canvases are unavailable (happy-dom). */
function offscreen(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  try {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const cx = cv.getContext('2d');
    return cx ? [cv, cx] : null;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ droplet look (polish G1)
// One place for every droplet gradient and sprite. All alphas are the same
// in light and dark; only the colours (theme tokens) differ.

/** Body alpha at the centre and at the edge: clear glass that still shows its outline. */
const BODY_ALPHA = [0.13, 0.15, 0.25, 0.5] as const;
const BODY_STOPS = [0, 0.55, 0.82, 1] as const;
/**
 * Rim stroke: alpha 0.9, 1.25 screen px, in the type colour lifted toward
 * white. The lift is a colour choice per theme (0.45 dark: a bright
 * fresnel ring on a dark ground; 0.3 light: white would vanish on a light
 * ground, so the ring stays near the type colour). Alphas are shared.
 */
const EDGE_LIFT = { light: 0.3, dark: 0.45 } as const;
const EDGE_ALPHA_RIM = 0.9;
const EDGE_PX = 1.25;
/** Peak alpha of the contact glow, both themes. */
const GLOW_ALPHA = 0.4;
/** Flat body alpha of a batched small droplet: the area-weighted mean of BODY_ALPHA over BODY_STOPS. */
const FLAT_ALPHA = 0.24;
/** Primary specular of a batched small droplet (R ≥ GLASS_MIN_R): the glass sprite's main ellipse, in units of R. */
const SPEC = { x: -0.36, y: -0.44, rx: 0.3, ry: 0.17, rot: -0.65, alpha: 0.75 } as const;
const SPEC_COS = Math.cos(SPEC.rot);
const SPEC_SIN = Math.sin(SPEC.rot);

/** Glow sprite width in px and the fraction of its half-width where the droplet rim sits. */
const GLOW_PX = 128;
export const GLOW_RIM = 0.62;
/** The glow's lower half is stretched down by this factor (light pooling under the drop); the sprite is GLOW_PX × GLOW_PX·(1 + GLOW_POOL)/2 px. */
const GLOW_POOL = 1.125;
/** A concept's contact glow ramps linearly from 0 at this screen radius to full at the next (final fix F4: no glow pop mid-zoom). */
const GLOW_FADE_R0 = 8;
const GLOW_FADE_R1 = 12;

/**
 * Soft contact glow in `rgb` at peak alpha `a`, rendered once per theme.
 * Clear under the body at every angle (alpha 0 out to the rim, final fix
 * F3), peaking just outside the rim (past the outline wobble), then a
 * smooth Gaussian-like falloff. The upper half is round and centred on
 * the droplet; only the lower half is stretched down by GLOW_POOL, like
 * light pooling under a drop, which only widens the clear zone below.
 * Replaces a per-draw `shadowBlur`, which is the costliest canvas op at
 * high DPR.
 */
function glowSprite(rgb: RGB, a: number): CanvasImageSource | null {
  const h = GLOW_PX / 2;
  const o = offscreen(GLOW_PX, Math.round(h * (1 + GLOW_POOL)));
  if (!o) return null;
  const [cv, cx] = o;
  const gr = cx.createRadialGradient(h, h, 0, h, h, h);
  const stops: [number, number][] = [[0, 0], [GLOW_RIM, 0], [0.7, 0.9], [0.78, 0.55], [0.86, 0.25], [0.93, 0.08], [1, 0]];
  for (const [o2, f] of stops) gr.addColorStop(o2, rgba(rgb, a * f));
  cx.fillStyle = gr;
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillRect(0, 0, GLOW_PX, h);
  // Lower half: the same gradient, scaled down about the centre row (continuous at the seam).
  cx.setTransform(1, 0, 0, GLOW_POOL, 0, h * (1 - GLOW_POOL));
  cx.fillRect(0, h, GLOW_PX, h);
  cx.setTransform(1, 0, 0, 1, 0, 0);
  return cv;
}

/** Glass sprite size in px; it covers the unit square [-1, 1]² of a droplet. */
const GLASS_PX = 256;

/**
 * White glass highlights for every droplet, rendered once per theme (they
 * are colourless, so one sprite serves all tones): a crisp elliptical
 * primary specular upper-left (alpha 0.85), a small secondary highlight
 * beside it, and a faint caustic band inside the bottom rim where light
 * focused through the drop exits. Everything sits within radius
 * 1 − DROPLET_INSET, so it stays inside the wobbling outline.
 */
function glassSprite(): CanvasImageSource | null {
  const o = offscreen(GLASS_PX, GLASS_PX);
  if (!o) return null;
  const [cv, cx] = o;
  const h = GLASS_PX / 2;
  const blob = (x: number, y: number, rx: number, ry: number, rot: number, stops: [number, number][]): void => {
    cx.setTransform(1, 0, 0, 1, h + h * x, h + h * y);
    cx.rotate(rot);
    cx.scale(h * rx, h * ry);
    const gr = cx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [o2, a] of stops) gr.addColorStop(o2, `rgba(255,255,255,${a})`);
    cx.fillStyle = gr;
    cx.beginPath();
    cx.arc(0, 0, 1, 0, TAU);
    cx.fill();
  };
  // Caustic: a wide, flat, faint band low in the drop, a little right of centre.
  blob(0.1, 0.56, 0.52, 0.2, 0.12, [[0, 0.34], [0.55, 0.18], [1, 0]]);
  // Primary specular: crisp plateau, quick falloff.
  blob(-0.36, -0.44, 0.3, 0.17, -0.65, [[0, 0.85], [0.62, 0.8], [0.85, 0.35], [1, 0]]);
  // Secondary: a small round glint beside the primary.
  blob(0.02, -0.66, 0.065, 0.065, 0, [[0, 0.7], [0.5, 0.55], [1, 0]]);
  return cv;
}

/** Card drop shadow, padding `CARD_PAD` px around the card, rendered once per theme and DPR. */
const CARD_PAD = 24;
function cardShadowSprite(color: string, dpr: number): CanvasImageSource | null {
  const o = offscreen(Math.ceil((CARD_W + 2 * CARD_PAD) * dpr), Math.ceil((CARD_H + 2 * CARD_PAD) * dpr));
  if (!o) return null;
  const [cv, cx] = o;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.shadowColor = color;
  cx.shadowBlur = 14 * dpr;
  cx.shadowOffsetY = 3 * dpr;
  // Draw the shape far off-canvas and keep only its shadow, so the sprite is shadow-only.
  const off = 10000;
  cx.shadowOffsetX = off * dpr;
  cx.beginPath();
  roundRectPath(cx, CARD_PAD - off, CARD_PAD, CARD_W, CARD_H, 10);
  cx.fillStyle = '#000';
  cx.fill();
  return cv;
}

function readTheme(ctx: CanvasRenderingContext2D | null): Theme {
  let dark = false;
  try {
    dark = document.documentElement.dataset.theme === 'dark';
  } catch {
    /* no document */
  }
  const tones = TYPES.map((t): Tone => {
    const rgb = parseColor(cssVar(`--c-${t}`)) ?? (parseColor(FALLBACK[t]) as RGB);
    let body: CanvasGradient | null = null;
    if (ctx) {
      // Unit-space clear-glass body: nearly clear centre, denser toward the edge so the outline reads.
      body = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (let q = 0; q < BODY_STOPS.length; q++) body.addColorStop(BODY_STOPS[q], rgba(rgb, BODY_ALPHA[q]));
    }
    return {
      rgb,
      flat: rgba(rgb, FLAT_ALPHA),
      solid: rgba(rgb, 1),
      rim: rgba(rgb, 0.6),
      edge: rgba(mix(rgb, WHITE, dark ? EDGE_LIFT.dark : EDGE_LIFT.light), EDGE_ALPHA_RIM),
      body,
      halo: ctx ? glowSprite(rgb, GLOW_ALPHA) : null,
    };
  });
  const cardBg = cssVar('--card-bg') || (dark ? '#1e2230' : '#ffffff');
  let pool: CanvasGradient | null = null;
  if (ctx) {
    pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    pool.addColorStop(0, rgba(tones[0].rgb, 1));
    pool.addColorStop(1, rgba(tones[0].rgb, 0));
  }
  const ff = cssVar('--sl-font') || FONT_STACK;
  return {
    dark,
    tones,
    ink: cssVar('--c-ink') || (dark ? '#e2e8f0' : '#0f172a'),
    muted: cssVar('--c-muted') || (dark ? 'rgba(226,232,240,0.68)' : 'rgba(15,23,42,0.6)'),
    halo: rgba(parseColor(cardBg) ?? (dark ? [30, 34, 48] : WHITE), 0.85),
    cardBg,
    cardBorder: cssVar('--card-border') || (dark ? 'rgba(226,232,240,0.12)' : 'rgba(15,23,42,0.1)'),
    cardShadow: dark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.14)',
    glass: ctx ? glassSprite() : null,
    spec: `rgba(255,255,255,${SPEC.alpha})`,
    pool,
    poolAlpha: dark ? 0.12 : 0.07,
    fonts: {
      root: `600 20px ${ff}`,
      topic: `600 18px ${ff}`,
      concept: `500 13px ${ff}`,
      sub: `12px ${ff}`,
      small: `11px ${ff}`,
      cardTitle: `600 13px ${ff}`,
    },
  };
}

/** FNV-1a of an id: per-node wobble/drift seed that does not change when other nodes are added. */
function hashId(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h | 0;
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** `s` cut with an ellipsis to fit `max` px in the context's current font. */
function ellipsize(ctx: CanvasRenderingContext2D, s: string, max: number): string {
  if (ctx.measureText(s).width <= max) return s;
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ctx.measureText(s.slice(0, mid) + '…').width <= max) lo = mid;
    else hi = mid - 1;
  }
  return s.slice(0, lo).trimEnd() + '…';
}

/** White type glyph (about 10 px) centred at (cx, cy) inside the card badge. */
function drawGlyph(ctx: CanvasRenderingContext2D, t: PageType, cx: number, cy: number): void {
  ctx.beginPath();
  if (t === 'video') {
    ctx.moveTo(cx - 2.2, cy - 3.4);
    ctx.lineTo(cx + 3.6, cy);
    ctx.lineTo(cx - 2.2, cy + 3.4);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (t === 'paper') {
    ctx.moveTo(cx - 3, cy - 4);
    ctx.lineTo(cx + 1.2, cy - 4);
    ctx.lineTo(cx + 3, cy - 2.2);
    ctx.lineTo(cx + 3, cy + 4);
    ctx.lineTo(cx - 3, cy + 4);
    ctx.closePath();
    ctx.moveTo(cx - 1.4, cy - 0.6);
    ctx.lineTo(cx + 1.4, cy - 0.6);
    ctx.moveTo(cx - 1.4, cy + 1.8);
    ctx.lineTo(cx + 1.4, cy + 1.8);
  } else if (t === 'podcast') {
    roundRectPath(ctx, cx - 1.8, cy - 4.4, 3.6, 5.6, 1.8);
    ctx.moveTo(cx - 3.4, cy - 0.4);
    ctx.arc(cx, cy - 0.4, 3.4, Math.PI, 0, true);
    ctx.moveTo(cx, cy + 3);
    ctx.lineTo(cx, cy + 4.4);
  } else {
    ctx.moveTo(cx - 3.4, cy - 2.6);
    ctx.lineTo(cx + 3.4, cy - 2.6);
    ctx.moveTo(cx - 3.4, cy);
    ctx.lineTo(cx + 3.4, cy);
    ctx.moveTo(cx - 3.4, cy + 2.6);
    ctx.lineTo(cx + 0.8, cy + 2.6);
  }
  ctx.stroke();
}

const EDGE_ALPHA = 0.18;
/** Droplets are drawn one by one from this screen radius (CSS px) up; smaller ones are circles batched per colour (polish G2). */
const SMALL_R = 8;
/** Below this radius a droplet is a solid dot (no rim). */
const DOT_R = 2.5;
/** Glass highlights (sprite, or the batched specular) appear from this radius. */
const GLASS_MIN_R = 6;
/** Nodes under this screen radius, and their edges, are not drawn at all. */
const MIN_DRAW_R = 0.6;
/** Small-droplet buckets: (tone, dimmed, dot) → tone · 4 + dimmed · 2 + dot. */
const N_BUCKETS = TYPES.length * 4;
const SKIP = -2;
const BIG = -1;
const EDGE_BEND = 0.08;
const DIM = 0.15;
/** Label line heights in CSS px for the label boxes (font size plus a little leading). */
const LINE_H = { root: 24, topic: 22, sub: 15, concept: 16, small: 14 } as const;
/** Halo stroke (3.5 px) half-width plus 1 px, added around every label box. */
const LABEL_PAD = 3;
const HALO_PX = 3.5;
/**
 * Haloed labels are pre-rendered sprites (polish G2): a stroked halo cannot
 * use Chromium's glyph cache, so re-stroking ~300 labels every frame was
 * ~95 % of a crossfade frame at 4× CPU. At most this many sprites are built
 * per frame (the rest draw directly that frame), and the cache is dropped
 * past LABEL_SPRITE_CAP entries.
 */
const LABEL_SPRITES_PER_FRAME = 32;
const LABEL_SPRITE_CAP = 2000;

/**
 * Label placement (polish G5). PAN_SLACK: CSS px the placement region
 * extends past each viewport edge, so a pan up to that far reuses it.
 * PLACE_GAP: px kept between label boxes at placement, covering both
 * nodes' drift (±3 px per axis each); PLACE_ZOOM: k may move this
 * fraction before a re-place, and the gap grows by it times the
 * anchors' distance (and the droplet radii, which labels hang below) so
 * kept labels never meet in between. GRID_PX: collision grid cell size.
 */
const PAN_SLACK = 160;
const PLACE_GAP = 7;
const PLACE_ZOOM = 0.02;
const PLACE_ZOOM_GAP = 0.021;
const GRID_PX = 96;
/** Largest extra gap a pair of label boxes can need (anchors at most ~2 label widths apart), so the grid query never misses a clash. */
const GRID_REACH = 24;
const MAX_RESERVED = 8;
const TIER_HOVER = 0;
const TIER_FOCUS = 1;
const TIER_HOVER_NB = 2;
const TIER_FOCUS_NB = 3;
const TIER_REST = 4;

interface LabelSprite {
  img: CanvasImageSource;
  /** CSS px from the anchor (x centre, y top) to the sprite's top-left corner. */
  ox: number;
  oy: number;
  /** Drawn size in CSS px: the sprite canvas size / dpr, so it maps 1:1 to device pixels. */
  w: number;
  h: number;
}
/** Curve parameters tried, in order, for a relation pill. */
const PILL_T = [0.5, 0.36, 0.64] as const;
/** Screen-px half-extent of anything drawn around a node centre (card half-width, widest label). */
const SCREEN_MARGIN = Math.max(CARD_W / 2, 140) + 8;
const KIND_ROOT = 0;
const KIND_TOPIC = 1;
const KIND_CONCEPT = 2;
const KIND_SOURCE = 3;
const KIND_ENTITY = 4;
const GATE_ALWAYS = 0;
const GATE_L1 = 1;
const GATE_BY = 2;
const REL_NAMES: string[] = Object.values(REL_LABEL);
const TAU = Math.PI * 2;

interface CardText {
  title: string;
  meta: string;
  summary: string;
}

// --------------------------------------------------------------- renderer

/**
 * Create a renderer drawing `data` into `canvas`. Never throws: without a
 * 2D context (e.g. happy-dom) every method is a no-op apart from sizing.
 */
export function createRenderer(canvas: HTMLCanvasElement, data: GraphData): Renderer {
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  let theme = readTheme(ctx);
  let vw = 0;
  let vh = 0;
  let dpr = 1;

  const nodes = data.nodes;
  const N = nodes.length;
  const indexOf = new Map<PageId, number>();
  const kind = new Uint8Array(N);
  const tone = new Uint8Array(N);
  const seed = new Int32Array(N);
  const subLabel: string[] = new Array(N).fill('');
  let maxR = 0;
  nodes.forEach((n, i) => {
    indexOf.set(n.id, i);
    kind[i] = isRootNode(n) ? KIND_ROOT : n.t === 'topic' ? KIND_TOPIC : n.t === 'concept' ? KIND_CONCEPT : SOURCE_TYPES.has(n.t) ? KIND_SOURCE : KIND_ENTITY;
    tone[i] = Math.max(0, TYPES.indexOf(n.t as NodeType));
    seed[i] = hashId(n.id);
    maxR = Math.max(maxR, n.r);
  });
  // "N 份素材" under the root and each topic: the build-time count `n` (build.ts, same rule as 来源数).
  nodes.forEach((n, i) => {
    if (kind[i] <= KIND_TOPIC && n.n) subLabel[i] = `${n.n} 份素材`;
  });

  // Edges, bucketed by (colour of the from-node, visibility gate) so each bucket is one stroked path.
  const ea = new Int32Array(data.edges.length);
  const eb = new Int32Array(data.edges.length);
  const er = new Int32Array(data.edges.length);
  const bucketLists = new Map<number, number[]>();
  data.edges.forEach((e, j) => {
    ea[j] = e.a;
    eb[j] = e.b;
    er[j] = e.r;
    if (!(e.a >= 0 && e.a < N && e.b >= 0 && e.b < N)) return;
    const gate = e.r >= REL_NAMES.length || kind[e.a] === KIND_ENTITY || kind[e.b] === KIND_ENTITY
      ? GATE_BY
      : kind[e.a] === KIND_SOURCE || kind[e.b] === KIND_SOURCE ? GATE_L1 : GATE_ALWAYS;
    const key = tone[e.a] * 3 + gate;
    const list = bucketLists.get(key) ?? [];
    list.push(j);
    bucketLists.set(key, list);
  });
  const buckets = [...bucketLists].map(([key, list]) => ({ tone: Math.floor(key / 3), gate: key % 3, list: Int32Array.from(list) }));

  // Index quadtree for per-frame culling (indices avoid a GNode -> index lookup).
  const qt = quadtree<number>()
    .x((i) => nodes[i].x)
    .y((i) => nodes[i].y)
    .addAll(nodes.map((_, i) => i));

  // Per-frame scratch, allocated once.
  const pos = new Float64Array(2 * N);
  const rad = new Float64Array(N);
  const onScreen = new Uint32Array(N);
  const placed = new Uint32Array(N);
  const vis = new Int32Array(N);
  const hl = new Int32Array(data.edges.length);
  const ok = new Uint8Array(N);
  const pts = new Float64Array(DROPLET_POINTS * 2);
  const dbuf = new Float64Array(2);
  const cards: (CardText | undefined)[] = new Array(N);
  /**
   * Text widths per font string, then per text: each string is measured once
   * per font (cleared when the theme changes). Node labels, the "N 份素材"
   * lines and relation pills all go through `textWidth`.
   */
  const textW = new Map<string, Map<string, number>>();
  // Small-droplet batching scratch: per-node bucket (or BIG / SKIP), counting-sorted node list, per-bucket alpha.
  const nodeBucket = new Int16Array(N);
  const bucketCount = new Int32Array(N_BUCKETS + 1);
  const bucketAlpha = new Float64Array(N_BUCKETS);
  const smallIdx = new Int32Array(N);
  // Label boxes drawn this frame: x0, y0, x1, y1 per entry, owner node in lboxNode.
  const lbox = new Float64Array(4 * N);
  const lboxNode = new Int32Array(N);
  let nLabel = 0;
  let frame = 0;
  let nVis = 0;
  let rx0 = 0;
  let ry0 = 0;
  let rx1 = 0;
  let ry1 = 0;
  let cam: Camera = { x: 0, y: 0, k: 1 };
  let clock = 0;
  let reduced = false;
  /** `ViewState.rels` for the in-progress frame; undefined means every rel draws (Task 13). */
  let relFilter: Set<number> | undefined;
  let cardShadow: CanvasImageSource | null = null;
  let cardShadowDpr = 0;
  /** Last font assigned to the context; `ctx.font` is only set when it changes (reset when a resize clears the context state). */
  let curFont = '';
  const font = (c: CanvasRenderingContext2D, f: string): void => {
    if (f !== curFont) {
      c.font = f;
      curFont = f;
    }
  };
  /** Label sprites by font, then fill colour, then text. Halo colour and DPR are fixed per cache (see `refreshTheme`, and the DPR check in `draw`). */
  const sprites = new Map<string, Map<string, Map<string, LabelSprite>>>();
  let nSprites = 0;
  let spriteBudget = 0;
  let spriteDpr = 0;
  /** Font size in px of a `ctx.font` string. */
  const fontPx = (f: string): number => Number(/(\d+(?:\.\d+)?)px/.exec(f)?.[1] ?? 12);
  const buildSprite = (c: CanvasRenderingContext2D, f: string, colour: string, s: string): LabelSprite | null => {
    const px = fontPx(f);
    const w = textWidth(c, f, s) + 2 * LABEL_PAD;
    const h = Math.ceil(px * 1.5) + 2 * LABEL_PAD;
    const o = offscreen(Math.ceil(w * dpr), Math.ceil(h * dpr));
    if (!o) return null;
    const [cv, cx] = o;
    const oy = LABEL_PAD;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.font = f;
    cx.textAlign = 'left';
    cx.textBaseline = 'top';
    cx.lineJoin = 'round';
    cx.lineWidth = HALO_PX;
    cx.strokeStyle = theme.halo;
    cx.fillStyle = colour;
    cx.strokeText(s, LABEL_PAD, oy);
    cx.fillText(s, LABEL_PAD, oy);
    // Drawn size is the backing store's size in CSS px, so the image maps 1:1 to device pixels (no resampling blur); ox stays the logical centre.
    return { img: cv, ox: w / 2, oy, w: cv.width / dpr, h: cv.height / dpr };
  };
  /**
   * Draw `s` centred on `x`, its top at `y`, in font `f` and `colour` with
   * the theme halo, at the context's current globalAlpha and the dpr
   * transform. Uses the cached sprite, building it within the frame's
   * budget; otherwise strokes and fills the text directly at the same
   * device-pixel origin the sprite would use, so a label does not shift
   * when its sprite arrives a frame later.
   */
  const drawLabel = (c: CanvasRenderingContext2D, f: string, colour: string, s: string, x: number, y: number): void => {
    let byColour = sprites.get(f);
    if (!byColour) sprites.set(f, (byColour = new Map()));
    let byText = byColour.get(colour);
    if (!byText) byColour.set(colour, (byText = new Map()));
    let sp = byText.get(s);
    if (!sp && spriteBudget > 0 && ctx) {
      spriteBudget--;
      const built = buildSprite(c, f, colour, s);
      if (built) {
        sp = built;
        byText.set(s, sp);
        nSprites++;
      } else spriteBudget = 0; // no offscreen canvases here: draw directly from now on
    }
    const ox = sp ? sp.ox : textWidth(c, f, s) / 2 + LABEL_PAD;
    const x0 = Math.round((x - ox) * dpr) / dpr;
    const y0 = Math.round((y - LABEL_PAD) * dpr) / dpr;
    if (sp) {
      c.drawImage(sp.img, x0, y0, sp.w, sp.h);
      return;
    }
    font(c, f);
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.lineJoin = 'round';
    c.lineWidth = HALO_PX;
    c.strokeStyle = theme.halo;
    c.fillStyle = colour;
    c.strokeText(s, x0 + LABEL_PAD, y0 + LABEL_PAD);
    c.fillText(s, x0 + LABEL_PAD, y0 + LABEL_PAD);
  };
  const clearSprites = (): void => {
    sprites.clear();
    nSprites = 0;
  };
  /** Width of `s` in font `f`, measured once (sets the font only on a cache miss). */
  const textWidth = (c: CanvasRenderingContext2D, f: string, s: string): number => {
    let m = textW.get(f);
    if (!m) {
      m = new Map();
      textW.set(f, m);
    }
    let w = m.get(s);
    if (w === undefined) {
      font(c, f);
      w = c.measureText(s).width;
      m.set(s, w);
    }
    return w;
  };

  const place = (i: number): void => {
    if (placed[i] === frame) return;
    placed[i] = frame;
    const n = nodes[i];
    driftInto(dbuf, 0, clock, seed[i], reduced);
    pos[2 * i] = (n.x - cam.x) * cam.k + dbuf[0];
    pos[2 * i + 1] = (n.y - cam.y) * cam.k + dbuf[1];
    rad[i] = screenRadius(n, cam.k);
  };

  let lodSource = 0;
  let lodEntity = 0;
  const visitor = (node: { length?: number }, x0: number, y0: number, x1: number, y1: number): boolean => {
    if (!node.length) {
      let leaf: QuadtreeLeaf<number> | undefined = node as unknown as QuadtreeLeaf<number>;
      do {
        const i = leaf.data;
        const n = nodes[i];
        if (ok[i] && n.x >= rx0 && n.x <= rx1 && n.y >= ry0 && n.y <= ry1) {
          const k = kind[i];
          if ((k !== KIND_SOURCE || lodSource > 0.001) && (k !== KIND_ENTITY || lodEntity > 0.001)) {
            onScreen[i] = frame;
            vis[nVis++] = i;
            place(i);
          }
        }
        leaf = leaf.next;
      } while (leaf);
    }
    return x0 > rx1 || y0 > ry1 || x1 < rx0 || y1 < ry0;
  };

  // Edge geometry: a gentle quadratic bend, trimmed to the droplet rims.
  const geo = new Float64Array(6);
  const edgeGeom = (A: number, B: number): boolean => {
    const ax = pos[2 * A];
    const ay = pos[2 * A + 1];
    const bx = pos[2 * B];
    const by = pos[2 * B + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    if (len <= rad[A] + rad[B] + 1) return false;
    const cx = (ax + bx) / 2 - dy * EDGE_BEND;
    const cy = (ay + by) / 2 + dx * EDGE_BEND;
    const la = Math.hypot(cx - ax, cy - ay) || 1;
    const lb = Math.hypot(cx - bx, cy - by) || 1;
    // Trim to just inside the rim so the thread still meets the wobbling outline (seen through the glass).
    const ta = rad[A] * (1 - DROPLET_INSET);
    const tb = rad[B] * (1 - DROPLET_INSET);
    geo[0] = ax + ((cx - ax) / la) * ta;
    geo[1] = ay + ((cy - ay) / la) * ta;
    geo[2] = cx;
    geo[3] = cy;
    geo[4] = bx + ((cx - bx) / lb) * tb;
    geo[5] = by + ((cy - by) / lb) * tb;
    return true;
  };
  /**
   * Shared culling test for an edge: both ends pass the filters, its rel is
   * selected (Task 13; `by` edges are gated by `showEntities` alone via the
   * GATE_BY bucket, never by `relFilter`), and at least one end is on screen.
   */
  const edgeLive = (j: number): boolean => {
    const A = ea[j];
    const B = eb[j];
    if (!ok[A] || !ok[B] || (onScreen[A] !== frame && onScreen[B] !== frame)) return false;
    if (relFilter && er[j] < REL_NAMES.length && !relFilter.has(er[j])) return false;
    place(A);
    place(B);
    return rad[A] >= MIN_DRAW_R && rad[B] >= MIN_DRAW_R;
  };

  /** Closed droplet outline in unit space (radius 1): Catmull-Rom through the control points, or a circle when reduced. */
  const outline = (c: CanvasRenderingContext2D, i: number): void => {
    if (reduced) {
      c.arc(0, 0, 1, 0, TAU);
      return;
    }
    dropletInto(pts, 1, clock, seed[i], false);
    const P = DROPLET_POINTS;
    c.moveTo(pts[0], pts[1]);
    for (let s = 0; s < P; s++) {
      const p0 = ((s + P - 1) % P) * 2;
      const p1 = s * 2;
      const p2 = ((s + 1) % P) * 2;
      const p3 = ((s + 2) % P) * 2;
      c.bezierCurveTo(
        pts[p1] + (pts[p2] - pts[p0]) / 6,
        pts[p1 + 1] + (pts[p2 + 1] - pts[p0 + 1]) / 6,
        pts[p2] - (pts[p3] - pts[p1]) / 6,
        pts[p2 + 1] - (pts[p3 + 1] - pts[p1 + 1]) / 6,
        pts[p2],
        pts[p2 + 1],
      );
    }
    c.closePath();
  };

  const drawDroplet = (c: CanvasRenderingContext2D, i: number, alpha: number, emphasis: boolean): void => {
    const R = rad[i];
    const sx = pos[2 * i];
    const sy = pos[2 * i + 1];
    const tn = theme.tones[tone[i]];
    if (R < 2.5) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalAlpha = alpha * 0.8;
      c.fillStyle = tn.solid;
      c.beginPath();
      c.arc(sx, sy, Math.max(R, 1.2), 0, TAU);
      c.fill();
      return;
    }
    const k = kind[i];
    c.globalAlpha = alpha;
    // Contact glow: the pre-rendered sprite, centred on the droplet with its rim ring at the droplet rim (its lower half pools downward, see glowSprite). Always on (polish G2: no glow pop when a wheel stops); a concept's glow fades in from R = 8 px to 12 px (final fix F4).
    const glowA = emphasis || k <= KIND_TOPIC ? 1 : k === KIND_CONCEPT ? Math.min(1, (R - GLOW_FADE_R0) / (GLOW_FADE_R1 - GLOW_FADE_R0)) : 0;
    if (tn.halo && glowA > 0) {
      const ext = (R / GLOW_RIM) * (emphasis ? 1.12 : 1);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalAlpha = alpha * glowA;
      c.drawImage(tn.halo, sx - ext, sy - ext, 2 * ext, ext * (1 + GLOW_POOL));
      c.globalAlpha = alpha;
    }
    // Body, rim and highlights share the droplet transform: unit space, with the breathing squash.
    const s = breath(clock, seed[i], reduced);
    c.setTransform(dpr * R * (2 - s), 0, 0, dpr * R * s, dpr * sx, dpr * sy);
    c.beginPath();
    outline(c, i);
    if (tn.body) c.fillStyle = tn.body;
    c.fill();
    c.lineWidth = (emphasis ? 2 : EDGE_PX) / R;
    c.strokeStyle = tn.edge;
    c.stroke();
    if (R >= GLASS_MIN_R && theme.glass) c.drawImage(theme.glass, -1, -1, 2, 2);
  };

  const cardText = (c: CanvasRenderingContext2D, i: number): CardText => {
    let ct = cards[i];
    if (ct) return ct;
    const n = nodes[i];
    font(c, theme.fonts.cardTitle);
    const title = ellipsize(c, n.l, CARD_W - 40 - 12);
    font(c, theme.fonts.small);
    const metaRaw = [n.o, n.d].filter((v) => v).join(' · ') || TYPE_LABEL[n.t];
    ct = { title, meta: ellipsize(c, metaRaw, CARD_W - 28), summary: ellipsize(c, n.s, CARD_W - 28) };
    cards[i] = ct;
    return ct;
  };

  const drawCard = (c: CanvasRenderingContext2D, i: number, alpha: number, emphasis: boolean): void => {
    const n = nodes[i];
    const tn = theme.tones[tone[i]];
    const x0 = Math.round(pos[2 * i] - CARD_W / 2);
    const y0 = Math.round(pos[2 * i + 1] - CARD_H / 2);
    const text = cardText(c, i);
    c.globalAlpha = alpha;
    if (cardShadow) c.drawImage(cardShadow, x0 - CARD_PAD, y0 - CARD_PAD, CARD_W + 2 * CARD_PAD, CARD_H + 2 * CARD_PAD);
    c.beginPath();
    roundRectPath(c, x0, y0, CARD_W, CARD_H, 10);
    c.fillStyle = theme.cardBg;
    c.fill();
    c.lineWidth = emphasis ? 1.5 : 1;
    c.strokeStyle = emphasis ? tn.rim : theme.cardBorder;
    c.stroke();
    c.save();
    c.clip();
    c.fillStyle = tn.solid;
    c.fillRect(x0, y0, 4, CARD_H);
    c.restore();
    c.globalAlpha = alpha;
    // Type badge.
    c.beginPath();
    c.arc(x0 + 24, y0 + 18, 9, 0, TAU);
    c.fillStyle = tn.solid;
    c.fill();
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.3;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    drawGlyph(c, n.t, x0 + 24, y0 + 18);
    // Text rows.
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    font(c, theme.fonts.cardTitle);
    c.fillStyle = theme.ink;
    c.fillText(text.title, x0 + 40, y0 + 18);
    font(c, theme.fonts.small);
    c.fillStyle = theme.muted;
    c.fillText(text.meta, x0 + 16, y0 + 37);
    c.fillText(text.summary, x0 + 16, y0 + 52);
  };

  // ------------------------------------------------------------ label placement (polish G5)
  // Label-able nodes (everything but sources) by importance `w` desc, then index.
  const labelOrder = Int32Array.from(nodes.map((_, i) => i).filter((i) => kind[i] !== KIND_SOURCE)).sort((p, q) => (nodes[q].w ?? 0) - (nodes[p].w ?? 0) || p - q);
  /** Concept importance rank in [0, 1] (log scale), for the per-node label fade-in. */
  const rank = new Float64Array(N);
  for (const kd of [KIND_CONCEPT]) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < N; i++) {
      if (kind[i] !== kd) continue;
      const lw = Math.log1p(nodes[i].w ?? 0);
      lo = Math.min(lo, lw);
      hi = Math.max(hi, lw);
    }
    if (!(hi > lo)) continue;
    for (let i = 0; i < N; i++) if (kind[i] === kd) rank[i] = (Math.log1p(nodes[i].w ?? 0) - lo) / (hi - lo);
  }
  const tier = new Uint8Array(N);
  /** Placed labels in priority order, their boxes (placement screen space: undrifted, at the placement camera) and anchors. */
  const plList = new Int32Array(N);
  const pbox = new Float64Array(4 * N);
  const panc = new Float64Array(3 * N);
  let nPl = 0;
  let placements = 0;
  let pValid = false;
  let pK = 0;
  let pX = 0;
  let pY = 0;
  let pHover = -1;
  let pFocus = -1;
  let pNb = -1;
  let pOk = 0;
  const pRes = new Float64Array(4 * MAX_RESERVED);
  let pnRes = -1;
  // Collision grid over the placement region: per-cell linked lists of placed-box entries.
  let gridHead = new Int32Array(0);
  let gridW = 0;
  let entNext = new Int32Array(256);
  let entBox = new Int32Array(256);
  let nEnt = 0;
  const geom = new Float64Array(4);
  /**
   * Root/topic label placement chosen by the placement pass (final fix F2):
   * `lAbove[i]` 1 = above the droplet (else below), `lShift[i]` = horizontal
   * screen-px offset of the label centre from the anchor. Both are read by
   * `labelGeom`, so the drawn box, `labelBoxes()` and the pills' clash
   * check all use the placement that was kept.
   */
  const lAbove = new Uint8Array(N);
  const lShift = new Float64Array(N);
  /** Screen box (halo included) of node i's label with its anchor at (x, y) and droplet radius R, into `geom`; root/topic labels honour lAbove/lShift. Returns the text top. */
  const labelGeom = (c: CanvasRenderingContext2D, i: number, x: number, y: number, R: number): number => {
    const kd = kind[i];
    const n = nodes[i];
    let halfW: number;
    let top: number;
    let bottom: number;
    if (kd <= KIND_TOPIC) {
      halfW = textWidth(c, kd === KIND_ROOT ? theme.fonts.root : theme.fonts.topic, n.l) / 2;
      let hgt = kd === KIND_ROOT ? LINE_H.root : LINE_H.topic;
      if (subLabel[i]) {
        halfW = Math.max(halfW, textWidth(c, theme.fonts.sub, subLabel[i]) / 2);
        hgt += 1 + LINE_H.sub;
      }
      top = lAbove[i] ? y - R - 8 - hgt : y + R + 8;
      bottom = top + hgt;
      x += lShift[i];
    } else {
      top = y + R + 5;
      halfW = textWidth(c, kd === KIND_CONCEPT ? theme.fonts.concept : theme.fonts.small, n.l) / 2;
      bottom = top + (kd === KIND_CONCEPT ? LINE_H.concept : LINE_H.small);
    }
    geom[0] = x - halfW - LABEL_PAD;
    geom[1] = top - LABEL_PAD;
    geom[2] = x + halfW + LABEL_PAD;
    geom[3] = bottom + LABEL_PAD;
    return top;
  };
  /** Label alpha of node i at zoom k from the zoom level alone (hover dimming aside): root/topics always 1. */
  const labelAlpha = (i: number, k: number, showEntities: boolean): number => {
    const kd = kind[i];
    if (kd <= KIND_TOPIC) return 1;
    if (kd === KIND_CONCEPT) return nodeLabelAlpha(rank[i], k);
    // Entity labels keep the plain L1 ramp, the same as their dots, so a label never shows before its dot.
    return kd === KIND_ENTITY && showEntities ? nodeLabelAlpha(0, k) : 0;
  };
  /** True if box `b`, grown by `pad` px on every side, overlaps a reserved rect. */
  const hitsReserved = (b: ArrayLike<number>, res: readonly ScreenRect[] | undefined, pad = 0): boolean => {
    if (!res) return false;
    for (const r of res) if (b[0] - pad < r.x1 && b[2] + pad > r.x0 && b[1] - pad < r.y1 && b[3] + pad > r.y0) return true;
    return false;
  };
  const sameReserved = (res: readonly ScreenRect[] | undefined): boolean => {
    const n = res ? Math.min(res.length, MAX_RESERVED) : 0;
    if (n !== pnRes) return false;
    for (let j = 0; j < n; j++) {
      const r = res![j];
      if (pRes[4 * j] !== r.x0 || pRes[4 * j + 1] !== r.y0 || pRes[4 * j + 2] !== r.x1 || pRes[4 * j + 3] !== r.y1) return false;
    }
    return true;
  };
  /** True if box `b` (anchor ax, ay, radius R) comes within the drift/zoom gap of box `q` (anchor qx, qy, radius qR). */
  const nearBox = (b: ArrayLike<number>, ax: number, ay: number, R: number, q: ArrayLike<number>, qo: number, qx: number, qy: number, qR: number): boolean => {
    const mx = PLACE_GAP + PLACE_ZOOM_GAP * Math.abs(ax - qx);
    const my = PLACE_GAP + PLACE_ZOOM_GAP * (Math.abs(ay - qy) + R + qR);
    return b[0] < q[qo + 2] + mx && b[2] + mx > q[qo] && b[1] < q[qo + 3] + my && b[3] + my > q[qo + 1];
  };
  /**
   * The first placed box (other than `skip`) that box `geom` (anchor ax, ay,
   * radius R) comes within the drift/zoom gap of, or -1. A box moved by the
   * root/topic repair (see `fitLabel`) keeps stale grid entries at its old
   * cells; they read the current `pbox`, so they only cost a redundant test.
   */
  const clashWith = (ax: number, ay: number, R: number, gx0: number, gy0: number, skip = -1): number => {
    const x0 = geom[0] - GRID_REACH - PLACE_GAP;
    const x1 = geom[2] + GRID_REACH + PLACE_GAP;
    const c0 = Math.max(0, Math.floor((x0 - gx0) / GRID_PX));
    const c1 = Math.min(gridW - 1, Math.floor((x1 - gx0) / GRID_PX));
    const r0 = Math.max(0, Math.floor((geom[1] - GRID_REACH - PLACE_GAP - gy0) / GRID_PX));
    const r1 = Math.min(gridHead.length / gridW - 1, Math.floor((geom[3] + GRID_REACH + PLACE_GAP - gy0) / GRID_PX));
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        for (let e = gridHead[row * gridW + col]; e >= 0; e = entNext[e]) {
          const p = entBox[e];
          if (p !== skip && nearBox(geom, ax, ay, R, pbox, 4 * p, panc[3 * p], panc[3 * p + 1], panc[3 * p + 2])) return p;
        }
      }
    }
    return -1;
  };
  const gridAdd = (p: number, gx0: number, gy0: number): void => {
    const gh = gridHead.length / gridW;
    const c0 = Math.max(0, Math.floor((pbox[4 * p] - gx0) / GRID_PX));
    const c1 = Math.min(gridW - 1, Math.floor((pbox[4 * p + 2] - gx0) / GRID_PX));
    const r0 = Math.max(0, Math.floor((pbox[4 * p + 1] - gy0) / GRID_PX));
    const r1 = Math.min(gh - 1, Math.floor((pbox[4 * p + 3] - gy0) / GRID_PX));
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        if (nEnt === entNext.length) {
          const nn = new Int32Array(2 * nEnt);
          nn.set(entNext);
          entNext = nn;
          const nb = new Int32Array(2 * nEnt);
          nb.set(entBox);
          entBox = nb;
        }
        const cell = row * gridW + col;
        entBox[nEnt] = p;
        entNext[nEnt] = gridHead[cell];
        gridHead[cell] = nEnt++;
      }
    }
  };
  /** Root/topic label spots (final fix F2): below, above, below/above shifted toward the viewport interior, then away from it. */
  const LABEL_SPOTS = 6;
  /**
   * Put root/topic label i at spot `spot` for anchor (ax, ay), radius R:
   * sets lAbove/lShift and `geom`. False if the spot doesn't exist (a shift
   * that clamps to nothing) or, for an anchor on screen, if the box isn't
   * fully inside the viewport by DRIFT_AMP (a kept topic label is never cut
   * off at the edge). Shifts move the label centre by up to half its width
   * (so it still overlaps its droplet's column), clamped inside the
   * viewport; a shift that clamps to 0 is no spot.
   */
  const labelSpot = (c: CanvasRenderingContext2D, i: number, spot: number, ax: number, ay: number, R: number): boolean => {
    const m = DRIFT_AMP;
    lAbove[i] = spot & 1;
    lShift[i] = 0;
    labelGeom(c, i, ax, ay, R);
    const onView = ax >= 0 && ax <= vw && ay >= 0 && ay <= vh;
    if (spot >= 2) {
      const half = (geom[2] - geom[0]) / 2;
      const inward = ax < vw / 2 ? 1 : -1;
      // Interior shift: just enough to bring a cut label inside the viewport, else half the width inward; then the same outward.
      let s = spot < 4 ? (geom[0] < m ? m - geom[0] : geom[2] > vw - m ? vw - m - geom[2] : inward * half) : -inward * half;
      s = Math.max(-half, Math.min(half, s));
      if (onView) s = Math.max(m - geom[0], Math.min(vw - m - geom[2], s));
      // No shift left: the same box as the unshifted spot. A sub-px shift is kept: it can be what un-cuts a label.
      if (s === 0) return false;
      lShift[i] = s;
      labelGeom(c, i, ax, ay, R);
    }
    return !(onView && (geom[0] < m || geom[2] > vw - m || geom[3] > vh - m));
  };
  const spotBox = new Float64Array(4);
  /**
   * Find a spot for node i's label (anchor ax, ay, radius R, placement
   * screen space) inside the placement region, clear of every reserved rect
   * (grown by DRIFT_AMP, final fix F5) and every placed box. Leaves it in
   * `geom` and returns true, or false if none. Concepts and entities have
   * one spot, below. Root and topic labels (final fix F2) try their
   * LABEL_SPOTS in order; if all are taken and the only blocker of some
   * spot is another root/topic label, that label is moved to one of its own
   * free spots (one level of repair, so the greedy order can't strand a
   * topic label next to the root on a phone). The moved label's `pbox` is
   * updated in place and re-added to the grid.
   */
  const fitLabel = (c: CanvasRenderingContext2D, i: number, ax: number, ay: number, R: number, rx0: number, ry0: number, rx1: number, ry1: number, res: readonly ScreenRect[] | undefined): boolean => {
    // Reserved rects grow by the drift amplitude (final fix F5): the draw-time check uses drifted boxes, so a label kept here never blinks.
    const open = (): boolean => !(geom[2] < rx0 || geom[0] > rx1 || geom[3] < ry0 || geom[1] > ry1) && !hitsReserved(geom, res, DRIFT_AMP);
    if (kind[i] > KIND_TOPIC) {
      labelGeom(c, i, ax, ay, R);
      return open() && clashWith(ax, ay, R, rx0, ry0) < 0;
    }
    for (let spot = 0; spot < LABEL_SPOTS; spot++) {
      if (labelSpot(c, i, spot, ax, ay, R) && open() && clashWith(ax, ay, R, rx0, ry0) < 0) return true;
    }
    // Repair: move a lone root/topic blocker to another of its spots.
    for (let spot = 0; spot < LABEL_SPOTS; spot++) {
      if (!labelSpot(c, i, spot, ax, ay, R) || !open()) continue;
      const b = clashWith(ax, ay, R, rx0, ry0);
      const j = plList[b];
      if (kind[j] > KIND_TOPIC || clashWith(ax, ay, R, rx0, ry0, b) >= 0) continue;
      spotBox.set(geom);
      const jx = panc[3 * b];
      const jy = panc[3 * b + 1];
      const jR = panc[3 * b + 2];
      const jAbove = lAbove[j];
      const jShift = lShift[j];
      for (let js = 0; js < LABEL_SPOTS; js++) {
        if (!labelSpot(c, j, js, jx, jy, jR) || (lAbove[j] === jAbove && lShift[j] === jShift) || !open()) continue;
        if (nearBox(geom, jx, jy, jR, spotBox, 0, ax, ay, R) || clashWith(jx, jy, jR, rx0, ry0, b) >= 0) continue;
        pbox.set(geom, 4 * b);
        gridAdd(b, rx0, ry0);
        labelSpot(c, i, spot, ax, ay, R);
        return true;
      }
      lAbove[j] = jAbove;
      lShift[j] = jShift;
    }
    lAbove[i] = 0;
    lShift[i] = 0;
    return false;
  };
  /**
   * The placement pass (see the header, step 4): fills `plList` with the
   * labels to draw, in priority order, for camera `cm` (drift ignored; the
   * gap covers it). `hi`/`fi` are the hovered and focused node (or -1).
   */
  const placeLabels = (c: CanvasRenderingContext2D, cm: Camera, hi: number, fi: number, nb: Set<PageId> | undefined, showEntities: boolean, res: readonly ScreenRect[] | undefined): void => {
    placements++;
    const k = cm.k;
    pK = k;
    pX = cm.x;
    pY = cm.y;
    const rx0 = -PAN_SLACK;
    const ry0 = -PAN_SLACK;
    const rx1 = vw + PAN_SLACK;
    const ry1 = vh + PAN_SLACK;
    gridW = Math.max(1, Math.ceil((rx1 - rx0) / GRID_PX));
    const cells = gridW * Math.max(1, Math.ceil((ry1 - ry0) / GRID_PX));
    if (gridHead.length !== cells) gridHead = new Int32Array(cells);
    gridHead.fill(-1);
    nEnt = 0;
    nPl = 0;
    const cap = labelCap(rx1 - rx0, ry1 - ry0);
    // Tiers, lowest priority first so a later (higher) tier overwrites.
    for (let v = 0; v < labelOrder.length; v++) tier[labelOrder[v]] = TIER_REST;
    if (fi >= 0) {
      for (let j = 0; j < ea.length; j++) {
        if (ea[j] === fi && ok[eb[j]]) tier[eb[j]] = TIER_FOCUS_NB;
        else if (eb[j] === fi && ok[ea[j]]) tier[ea[j]] = TIER_FOCUS_NB;
      }
    }
    if (hi >= 0 && nb) {
      for (const id of nb) {
        const j = indexOf.get(id);
        if (j !== undefined) tier[j] = TIER_HOVER_NB;
      }
    }
    if (fi >= 0) tier[fi] = TIER_FOCUS;
    if (hi >= 0) tier[hi] = TIER_HOVER;
    // While hovering, only the hovered node and its neighbours are labelled.
    const lastTier = hi >= 0 ? TIER_HOVER_NB : TIER_REST;
    const firstTier = hi >= 0 || fi >= 0 ? TIER_HOVER : TIER_REST;
    for (let t = firstTier; t <= lastTier && nPl < cap; t++) {
      for (let v = 0; v < labelOrder.length && nPl < cap; v++) {
        const i = labelOrder[v];
        if (tier[i] !== t || !ok[i] || labelAlpha(i, k, showEntities) < 0.01) continue;
        const n = nodes[i];
        const ax = (n.x - pX) * k;
        const ay = (n.y - pY) * k;
        const R = screenRadius(n, k);
        if (!fitLabel(c, i, ax, ay, R, rx0, ry0, rx1, ry1, res)) continue;
        const p = nPl++;
        plList[p] = i;
        pbox.set(geom, 4 * p);
        panc[3 * p] = ax;
        panc[3 * p + 1] = ay;
        panc[3 * p + 2] = R;
        gridAdd(p, rx0, ry0);
      }
    }
    pHover = hi;
    pFocus = fi;
    pNb = nb ? nb.size : -1;
    pnRes = res ? Math.min(res.length, MAX_RESERVED) : 0;
    for (let j = 0; j < pnRes; j++) {
      const r = res![j];
      pRes[4 * j] = r.x0;
      pRes[4 * j + 1] = r.y0;
      pRes[4 * j + 2] = r.x1;
      pRes[4 * j + 3] = r.y1;
    }
    pValid = true;
  };
  /** Whether the cached placement still holds for camera `cm` (see the header, step 4). */
  const placementHolds = (cm: Camera, hi: number, fi: number, nb: Set<PageId> | undefined, okHash: number, res: readonly ScreenRect[] | undefined): boolean => {
    if (!pValid || okHash !== pOk || hi !== pHover || fi !== pFocus || (nb ? nb.size : -1) !== pNb) return false;
    if (Math.abs(cm.k / pK - 1) > PLACE_ZOOM || !sameReserved(res)) return false;
    // The current viewport, in placement screen coordinates, must stay inside the slack region.
    const x0 = (cm.x - pX) * pK;
    const y0 = (cm.y - pY) * pK;
    const x1 = (cm.x + vw / cm.k - pX) * pK;
    const y1 = (cm.y + vh / cm.k - pY) * pK;
    return x0 >= -PAN_SLACK && y0 >= -PAN_SLACK && x1 <= vw + PAN_SLACK && y1 <= vh + PAN_SLACK;
  };

  const dim = new Float64Array(N);
  const MAX_PILLS = 64;
  const boxes = new Float64Array(4 * MAX_PILLS);
  const rootIdx = kind.indexOf(KIND_ROOT);

  function draw(camera: Camera, st: ViewState): void {
    const c = ctx;
    if (!c || vw <= 0 || vh <= 0) return;
    frame = (frame + 1) >>> 0 || 1;
    cam = camera;
    clock = (st.time ?? (typeof performance !== 'undefined' ? performance.now() : Date.now())) / 1000;
    reduced = st.reducedMotion;
    relFilter = st.rels;
    if (cardShadowDpr !== dpr) {
      cardShadow = cardShadowSprite(theme.cardShadow, dpr);
      cardShadowDpr = dpr;
    }
    const k = cam.k;
    const a = lodAlpha(k);
    const l1 = a.conceptLabel;
    const showEntities = st.showEntities === true;
    lodSource = a.sourceDot + a.sourceCard;
    lodEntity = showEntities ? l1 : 0;
    // okHash fingerprints the drawable set, so the label placement notices a filter change even when `visible` is the same Set mutated in place.
    let okHash = 0x811c9dc5;
    for (let i = 0; i < N; i++) {
      ok[i] = st.visible.has(nodes[i].id) && (kind[i] !== KIND_ENTITY || showEntities) ? 1 : 0;
      if (ok[i]) okHash = Math.imul(okHash ^ i, 0x01000193);
    }
    const hi = st.hover !== undefined ? indexOf.get(st.hover) ?? -1 : -1;
    const nb = st.neighbors;

    // Background: a faint pool of the topic colour around Agent.
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalAlpha = 1;
    c.clearRect(0, 0, vw, vh);
    if (rootIdx >= 0 && theme.pool) {
      // The theme's unit pool gradient, scaled to radius 1500·k about Agent; the fill covers exactly the viewport.
      const gx = (nodes[rootIdx].x - cam.x) * k;
      const gy = (nodes[rootIdx].y - cam.y) * k;
      const S = 1500 * k;
      c.setTransform(dpr * S, 0, 0, dpr * S, dpr * gx, dpr * gy);
      c.globalAlpha = theme.poolAlpha;
      c.fillStyle = theme.pool;
      c.fillRect(-gx / S, -gy / S, vw / S, vh / S);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalAlpha = 1;
    }

    // 1. Cull.
    const m = (Math.max(maxR * k, 40) + SCREEN_MARGIN) / k;
    rx0 = cam.x - m;
    ry0 = cam.y - m;
    rx1 = cam.x + vw / k + m;
    ry1 = cam.y + vh / k + m;
    nVis = 0;
    qt.visit(visitor);
    const order = vis.subarray(0, nVis).sort(); // node order: root, topics, concepts, sources, entities
    for (let v = 0; v < nVis; v++) {
      const i = order[v];
      dim[i] = hi < 0 || i === hi || (nb !== undefined && nb.has(nodes[i].id)) ? 1 : DIM;
    }

    // 2. Edges, one path per bucket; edges touching the hovered node are deferred.
    c.lineWidth = 1;
    c.lineCap = 'round';
    let nHl = 0;
    const edgeDim = hi >= 0 ? DIM : 1;
    for (const bk of buckets) {
      const gate = bk.gate === GATE_ALWAYS ? 1 : bk.gate === GATE_L1 ? l1 : lodEntity;
      if (gate < 0.01) continue;
      c.globalAlpha = EDGE_ALPHA * gate * edgeDim;
      c.strokeStyle = theme.tones[bk.tone].solid;
      c.beginPath();
      for (let q = 0; q < bk.list.length; q++) {
        const j = bk.list[q];
        if (!edgeLive(j)) continue;
        if (hi >= 0 && (ea[j] === hi || eb[j] === hi)) {
          hl[nHl++] = j;
          continue;
        }
        if (!edgeGeom(ea[j], eb[j])) continue;
        c.moveTo(geo[0], geo[1]);
        c.quadraticCurveTo(geo[2], geo[3], geo[4], geo[5]);
      }
      c.stroke();
    }
    c.lineWidth = 1.6;
    for (let q = 0; q < nHl; q++) {
      const j = hl[q];
      if (!edgeGeom(ea[j], eb[j])) continue;
      c.globalAlpha = 0.75 * (kind[ea[j]] === KIND_SOURCE || kind[eb[j]] === KIND_SOURCE ? l1 : 1);
      c.strokeStyle = theme.tones[tone[ea[j]]].solid;
      c.beginPath();
      c.moveTo(geo[0], geo[1]);
      c.quadraticCurveTo(geo[2], geo[3], geo[4], geo[5]);
      c.stroke();
    }

    // 3. Droplets. Small ones (under SMALL_R, never the hovered node) first, as
    //    batched circles; they are sources, entities and far-out concepts, which
    //    sit behind the large droplets anyway. Then large ones back to front so
    //    Agent ends on top.
    bucketCount.fill(0);
    for (let v = 0; v < nVis; v++) {
      const i = order[v];
      const kd = kind[i];
      const lod = kd === KIND_SOURCE ? a.sourceDot : kd === KIND_ENTITY ? lodEntity : 1;
      const alpha = lod * dim[i];
      const R = rad[i];
      if (alpha < 0.01 || R < MIN_DRAW_R) nodeBucket[i] = SKIP;
      else if (R >= SMALL_R || i === hi) nodeBucket[i] = BIG;
      else {
        const b = tone[i] * 4 + (dim[i] < 1 ? 2 : 0) + (R < DOT_R ? 1 : 0);
        nodeBucket[i] = b;
        bucketAlpha[b] = alpha;
        bucketCount[b + 1]++;
      }
    }
    for (let b = 1; b <= N_BUCKETS; b++) bucketCount[b] += bucketCount[b - 1];
    // Counting sort into smallIdx: bucket b holds smallIdx[bucketCount[b] .. bucketCount[b + 1]) once filled.
    for (let v = 0; v < nVis; v++) {
      const i = order[v];
      const b = nodeBucket[i];
      if (b >= 0) smallIdx[bucketCount[b]++] = i;
    }
    // After the fill bucketCount[b] is bucket b's end; its start is the previous bucket's end.
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.lineWidth = EDGE_PX;
    // Highest tone first (entities, sources, then concepts), the same back-to-front order as before batching.
    for (let b = N_BUCKETS - 1; b >= 0; b--) {
      const s0 = b > 0 ? bucketCount[b - 1] : 0;
      const s1 = bucketCount[b];
      if (s1 <= s0) continue;
      const tn = theme.tones[b >> 2];
      const dot = (b & 1) === 1;
      c.globalAlpha = dot ? bucketAlpha[b] * 0.8 : bucketAlpha[b];
      c.beginPath();
      for (let q = s0; q < s1; q++) {
        const i = smallIdx[q];
        const R = dot ? Math.max(rad[i], 1.2) : rad[i];
        c.moveTo(pos[2 * i] + R, pos[2 * i + 1]);
        c.arc(pos[2 * i], pos[2 * i + 1], R, 0, TAU);
      }
      if (dot) {
        c.fillStyle = tn.solid;
        c.fill();
        continue;
      }
      c.fillStyle = tn.flat;
      c.fill();
      c.strokeStyle = tn.edge;
      c.stroke();
      // Specular highlight from GLASS_MIN_R up, where full droplets get the glass sprite.
      let spec = false;
      for (let q = s0; q < s1; q++) {
        const i = smallIdx[q];
        const R = rad[i];
        if (R < GLASS_MIN_R) continue;
        if (!spec) {
          c.beginPath();
          spec = true;
        }
        const ex = pos[2 * i] + SPEC.x * R;
        const ey = pos[2 * i + 1] + SPEC.y * R;
        c.moveTo(ex + SPEC.rx * R * SPEC_COS, ey + SPEC.rx * R * SPEC_SIN);
        c.ellipse(ex, ey, SPEC.rx * R, SPEC.ry * R, SPEC.rot, 0, TAU);
      }
      if (spec) {
        c.fillStyle = theme.spec;
        c.fill();
      }
    }
    for (let v = nVis - 1; v >= 0; v--) {
      const i = order[v];
      if (nodeBucket[i] === BIG) drawDroplet(c, i, (kind[i] === KIND_SOURCE ? a.sourceDot : kind[i] === KIND_ENTITY ? lodEntity : 1) * dim[i], i === hi);
    }

    // 4a. L2 source cards (under the labels, so concept names stay readable).
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (a.sourceCard >= 0.01) {
      for (let v = 0; v < nVis; v++) {
        const i = order[v];
        if (kind[i] === KIND_SOURCE) drawCard(c, i, a.sourceCard * dim[i], i === hi);
      }
    }

    // 4b. Labels (screen space, constant size, haloed; cached sprites, see drawLabel).
    if (spriteDpr !== dpr || nSprites > LABEL_SPRITE_CAP) {
      clearSprites();
      spriteDpr = dpr;
    }
    spriteBudget = LABEL_SPRITES_PER_FRAME;
    const fi = st.focus !== undefined ? indexOf.get(st.focus) ?? -1 : -1;
    const res = st.reserved;
    if (!placementHolds(cam, hi, fi, nb, okHash, res)) {
      placeLabels(c, cam, hi, fi, nb, showEntities, res);
      pOk = okHash;
    }
    // Draw the kept labels that are on screen this frame, in priority order, up to the cap; reserved rects are re-checked since a pan may slide a label under the panel.
    nLabel = 0;
    let hoverDrawn = false;
    const cap = labelCap(vw, vh);
    const accent = theme.tones[0].solid;
    for (let p = 0; p < nPl && nLabel < cap; p++) {
      const i = plList[p];
      if (onScreen[i] !== frame) continue;
      const alpha = labelAlpha(i, k, showEntities) * dim[i];
      if (alpha < 0.01) continue;
      const x = pos[2 * i];
      const y = pos[2 * i + 1];
      const top = labelGeom(c, i, x, y, rad[i]);
      if (geom[2] < 0 || geom[0] > vw || geom[3] < 0 || geom[1] > vh || hitsReserved(geom, res)) continue;
      const kd = kind[i];
      const n = nodes[i];
      c.globalAlpha = alpha;
      if (kd <= KIND_TOPIC) {
        // The placement's side (below/above) and shift, the same box labelBoxes() reports.
        const lx = x + lShift[i];
        drawLabel(c, kd === KIND_ROOT ? theme.fonts.root : theme.fonts.topic, accent, n.l, lx, top);
        if (subLabel[i]) drawLabel(c, theme.fonts.sub, theme.muted, subLabel[i], lx, top + (kd === KIND_ROOT ? LINE_H.root : LINE_H.topic) + 1);
      } else {
        drawLabel(c, kd === KIND_CONCEPT ? theme.fonts.concept : theme.fonts.small, kd === KIND_CONCEPT ? theme.ink : theme.muted, n.l, x, y + rad[i] + 5);
      }
      lbox.set(geom, 4 * nLabel);
      lboxNode[nLabel++] = i;
      if (i === hi) hoverDrawn = true;
    }

    // 4c. Relation labels on the hovered node's edges.
    font(c, theme.fonts.small);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let nBox = 0;
    for (let q = 0; q < nHl; q++) {
      const j = hl[q];
      const r = er[j];
      const pillAlpha = 0.95 * (kind[ea[j]] === KIND_SOURCE || kind[eb[j]] === KIND_SOURCE ? l1 : 1);
      if (pillAlpha < 0.01 || r < 0 || r >= REL_NAMES.length || !edgeGeom(ea[j], eb[j])) continue;
      const s = REL_NAMES[r];
      const w = textWidth(c, theme.fonts.small, s) + 12;
      // Greedy de-overlap: a pill goes at the curve's midpoint, else a bit
      // towards either end, at the first spot that covers neither a placed
      // pill nor a node label; otherwise it is skipped. Stop at MAX_PILLS.
      if (nBox >= MAX_PILLS) break;
      let mx = 0;
      let my = 0;
      let found = false;
      for (let tIdx = 0; tIdx < PILL_T.length && !found; tIdx++) {
        const t = PILL_T[tIdx];
        const u = 1 - t;
        mx = u * u * geo[0] + 2 * u * t * geo[2] + t * t * geo[4];
        my = u * u * geo[1] + 2 * u * t * geo[3] + t * t * geo[5];
        const x0 = mx - w / 2;
        const x1 = mx + w / 2;
        const y0 = my - 9;
        const y1 = my + 9;
        let clash = false;
        for (let b = 0; b < nBox && !clash; b++) {
          clash = x0 < boxes[4 * b + 2] && x1 > boxes[4 * b] && y0 < boxes[4 * b + 3] + 1 && y1 + 1 > boxes[4 * b + 1];
        }
        for (let b = 0; b < nLabel && !clash; b++) {
          clash = x0 < lbox[4 * b + 2] && x1 > lbox[4 * b] && y0 < lbox[4 * b + 3] && y1 > lbox[4 * b + 1];
        }
        found = !clash;
      }
      if (!found) continue;
      boxes[4 * nBox] = mx - w / 2;
      boxes[4 * nBox + 1] = my - 9;
      boxes[4 * nBox + 2] = mx + w / 2;
      boxes[4 * nBox + 3] = my + 9;
      nBox++;
      c.globalAlpha = pillAlpha;
      c.beginPath();
      roundRectPath(c, mx - w / 2, my - 9, w, 18, 9);
      c.fillStyle = theme.cardBg;
      c.fill();
      c.lineWidth = 1;
      c.strokeStyle = theme.tones[tone[ea[j]]].rim;
      c.stroke();
      c.fillStyle = theme.ink;
      c.fillText(s, mx, my + 0.5);
    }

    // Keep the hovered node's own label on top of the relation pills.
    if (nHl > 0 && hoverDrawn) {
      const kd = kind[hi];
      c.globalAlpha = labelAlpha(hi, k, showEntities);
      const f = kd === KIND_ROOT ? theme.fonts.root : kd === KIND_TOPIC ? theme.fonts.topic : kd === KIND_CONCEPT ? theme.fonts.concept : theme.fonts.small;
      const colour = kd <= KIND_TOPIC ? theme.tones[0].solid : kd === KIND_CONCEPT ? theme.ink : theme.muted;
      const y = pos[2 * hi + 1];
      drawLabel(c, f, colour, nodes[hi].l, pos[2 * hi], kd <= KIND_TOPIC ? y + rad[hi] + 8 : y + rad[hi] + 5);
    }

    // 4d. Focus ring.
    if (fi >= 0 && onScreen[fi] === frame) {
      const x = pos[2 * fi];
      const y = pos[2 * fi + 1];
      c.globalAlpha = 0.9;
      c.strokeStyle = theme.tones[tone[fi]].solid;
      c.lineWidth = 1.5;
      c.setLineDash([5, 4]);
      c.lineDashOffset = reduced ? 0 : -clock * 8;
      c.beginPath();
      if (kind[fi] === KIND_SOURCE && a.sourceCard >= 0.5) {
        roundRectPath(c, Math.round(x - CARD_W / 2) - 4, Math.round(y - CARD_H / 2) - 4, CARD_W + 8, CARD_H + 8, 13);
      } else {
        c.arc(x, y, rad[fi] + 6, 0, TAU);
      }
      c.stroke();
      c.setLineDash([]);
      c.lineDashOffset = 0;
    }
    c.globalAlpha = 1;
  }

  return {
    draw,
    resize(w: number, h: number, ratio: number) {
      vw = Math.max(0, w);
      vh = Math.max(0, h);
      dpr = ratio > 0 && Number.isFinite(ratio) ? ratio : 1;
      canvas.width = Math.max(1, Math.round(vw * dpr));
      canvas.height = Math.max(1, Math.round(vh * dpr));
      curFont = '';
      pValid = false;
      if (canvas.style) {
        canvas.style.width = `${vw}px`;
        canvas.style.height = `${vh}px`;
      }
    },
    labelBoxes() {
      const out: LabelBox[] = [];
      for (let b = 0; b < nLabel; b++) {
        out.push({ id: nodes[lboxNode[b]].id, x0: lbox[4 * b], y0: lbox[4 * b + 1], x1: lbox[4 * b + 2], y1: lbox[4 * b + 3] });
      }
      return out;
    },
    refreshTheme() {
      theme = readTheme(ctx);
      textW.clear();
      clearSprites();
      cards.fill(undefined);
      cardShadowDpr = 0;
      curFont = '';
      pValid = false;
    },
    labelStats() {
      return { placements, placed: nPl };
    },
  };
}
