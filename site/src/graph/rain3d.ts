/**
 * SPIKE (graph-3d v4): a rainy glass pane in front of the 3D graph, using raindrop-fx@1.0.8
 * (https://github.com/SardineFish/raindrop-fx, MIT) unmodified and with its default options.
 *
 * Lazy chunk: main3d.ts loads this with `import('./rain3d')`, so raindrop-fx and its zogra renderer
 * stay out of the 3D chunk (budget line `rain` in scripts/check-budgets.ts).
 *
 * How the graph gets onto the glass: raindrop-fx refracts a `background` texture. Each refresh draws
 * the page backdrop (the same radial gradient as `.graph-app`) plus the three.js canvas into a 2D
 * canvas at CSS-pixel size and hands that canvas to `setBackground`, which re-uploads and re-blurs it.
 * The three renderer uses `preserveDrawingBuffer`, so the copy can run in the rain's own frame, after
 * the graph has gone idle, without asking three to render again.
 *
 * Fidelity to the official demo (https://sardinefish.github.io/raindrop-fx/):
 * - Same options: the library defaults; `?rainopt=` overrides are for tuning only.
 * - Same scale: the demo sizes its canvas in CSS pixels (`canvas.width = rect.width`, no DPR), and every
 *   size option (drops 60–100 px, droplets 10–30 px, gravity 2400 px/s²) is in canvas pixels, so the
 *   rain canvas here is CSS-pixel sized too. A DPR-2 canvas would halve every drop.
 * - Same loop: the rain is driven by the library's own `fx.start()` / `fx.stop()`. Our separate rAF loop
 *   only snapshots the graph and calls the public `fx.setBackground()`.
 * The package is used as installed from npm (`raindrop-fx@1.0.8`, exact pin); nothing is copied or patched.
 * - Same opacity: the library always paints an opaque frame, so the rain canvas fully covers the
 *   three canvas; nothing of the sharp graph leaks through around the drops.
 */
import RaindropFX from 'raindrop-fx';

type FxOptions = RaindropFX['options'];

/** Extra knobs of this wrapper (not raindrop-fx options); all can be set with `?rainopt=key:value`. */
export const RAIN = {
  /**
   * Max background refreshes per second (the rain itself always runs every frame). 60 = every graph frame:
   * one refresh costs ~1.3–1.9 ms GPU-synced at 1440×900 (M5), so throttling was not needed.
   */
  hz: 60,
  /**
   * Pre-filter on the graph pixels only (the three canvas is transparent outside the scene, so the theme
   * backdrop is untouched) before raindrop-fx blurs them. This is the one readability aid: it makes the graph
   * behind the glass more saturated (light) or brighter (dark) and leaves every rain option at its default.
   * Light theme: */
  contrast: 1.2,
  saturate: 1.6,
  brightness: 0.8,
  /** Dark theme: */
  dContrast: 1,
  dSaturate: 1.3,
  dBrightness: 1.5,
};

export interface Rain {
  readonly canvas: HTMLCanvasElement;
  readonly fx: RaindropFX;
  readonly on: boolean;
  setOn(on: boolean): void;
  /** The graph frame changed: refresh the background at the next allowed slot. */
  dirty(): void;
  /** Theme changed: rebuild the backdrop gradient and refresh. */
  restyle(): void;
  resize(): void;
  stats(): RainStats;
  /** Measure `n` synchronous refreshes (GPU-synced with a 1-pixel readPixels after each). */
  bench(n: number): { copyMs: number; setBgMs: number; syncedMs: number };
}

export interface RainStats {
  frames: number;
  refreshes: number;
  /** Mean CPU time of the 2D copy and of `setBackground` per refresh, ms. */
  copyMs: number;
  setBgMs: number;
  drops: number;
  size: [number, number];
  options: Partial<FxOptions>;
}

/** Parse `?rainopt=spawnSize:40/80,mist:false,hz:60` into raindrop-fx options and wrapper knobs. */
export function parseRainOpt(q: string | null): { fx: Record<string, unknown>; knobs: Partial<typeof RAIN> } {
  const fx: Record<string, unknown> = {};
  const knobs: Partial<typeof RAIN> = {};
  if (!q) return { fx, knobs };
  for (const part of q.split(',')) {
    const i = part.indexOf(':');
    if (i <= 0) continue;
    const k = part.slice(0, i).trim();
    const raw = part.slice(i + 1).trim();
    const val = (s: string): unknown => (s === 'true' ? true : s === 'false' ? false : Number.isFinite(+s) ? +s : s);
    const v = raw.includes('/') ? raw.split('/').map(val) : val(raw);
    if (k in RAIN) {
      if (typeof v === 'number') (knobs as Record<string, number>)[k] = v;
    } else fx[k] = v;
  }
  return { fx, knobs };
}

/** The `.graph-app` backdrop: `radial-gradient(ellipse at 50% 45%, bg 0%, bg 45%, deep 100%)`, farthest-corner. */
function paintBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, bg: string, deep: string): void {
  const cx = 0.5 * w;
  const cy = 0.45 * h;
  // Ellipse farthest-corner = farthest-side radii scaled by √2 (CSS Images 3, §3.1.2).
  const rx = Math.SQRT2 * Math.max(cx, w - cx);
  const ry = Math.SQRT2 * Math.max(cy, h - cy);
  ctx.save();
  ctx.setTransform(rx, 0, 0, ry, cx, cy);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, bg);
  g.addColorStop(0.45, bg);
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.fillRect(-cx / rx, -cy / ry, w / rx, h / ry);
  ctx.restore();
}

export async function createRain(o: {
  /** The three.js canvas (rendered with preserveDrawingBuffer). */
  source: HTMLCanvasElement;
  /** Element whose `--g-bg` / `--g-bg-deep` give the backdrop colours. */
  styleRoot: Element;
  /** raindrop-fx option overrides (normally empty: library defaults). */
  options?: Record<string, unknown>;
  knobs?: Partial<typeof RAIN>;
  on: boolean;
}): Promise<Rain> {
  Object.assign(RAIN, o.knobs);
  const canvas = document.createElement('canvas');
  canvas.className = 'g3-rain';
  canvas.setAttribute('aria-hidden', 'true');
  o.source.after(canvas);
  const size = (): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [Math.max(1, Math.round(r.width)), Math.max(1, Math.round(r.height))];
  };
  let [w, h] = size();
  canvas.width = w;
  canvas.height = h;

  const back = document.createElement('canvas');
  const bctx = back.getContext('2d', { alpha: false })!;
  const grad = document.createElement('canvas');
  const gctx = grad.getContext('2d', { alpha: false })!;
  const paintGrad = (): void => {
    grad.width = w;
    grad.height = h;
    const cs = getComputedStyle(o.styleRoot);
    const bg = cs.getPropertyValue('--g-bg').trim() || '#f6f7fb';
    const deep = cs.getPropertyValue('--g-bg-deep').trim() || bg;
    paintBackdrop(gctx, w, h, bg, deep);
  };
  const filter = (): string => {
    const dark = document.documentElement.dataset.theme === 'dark';
    const [c, sa, b] = dark ? [RAIN.dContrast, RAIN.dSaturate, RAIN.dBrightness] : [RAIN.contrast, RAIN.saturate, RAIN.brightness];
    const f: string[] = [];
    if (c !== 1) f.push(`contrast(${c})`);
    if (sa !== 1) f.push(`saturate(${sa})`);
    if (b !== 1) f.push(`brightness(${b})`);
    return f.length ? f.join(' ') : 'none';
  };
  const copy = (): void => {
    if (back.width !== w || back.height !== h) {
      back.width = w;
      back.height = h;
    }
    bctx.filter = 'none';
    bctx.drawImage(grad, 0, 0);
    bctx.filter = filter();
    bctx.drawImage(o.source, 0, 0, w, h);
  };
  paintGrad();
  copy();

  const fx = new RaindropFX({ canvas, background: back as never, ...(o.options as Partial<FxOptions>) });
  const gl = (fx.renderer as unknown as { renderer: { gl: WebGL2RenderingContext } }).renderer.gl;

  let on = false;
  let raf = 0;
  let frames = 0;
  let refreshes = 0;
  let copySum = 0;
  let setSum = 0;
  let isDirty = false;
  let lastRefresh = -1e9;

  const refresh = (): void => {
    const t0 = performance.now();
    copy();
    const t1 = performance.now();
    void fx.setBackground(back as never); // synchronous for a canvas source (no image decode to await)
    const t2 = performance.now();
    copySum += t1 - t0;
    setSum += t2 - t1;
    refreshes++;
  };
  const frame = (t: number): void => {
    raf = requestAnimationFrame(frame);
    if (isDirty && t - lastRefresh >= 1000 / RAIN.hz - 1) {
      isDirty = false;
      lastRefresh = t;
      refresh();
    }
    frames++;
  };

  const rain: Rain = {
    canvas,
    fx,
    get on() {
      return on;
    },
    setOn(v) {
      if (v === on) return;
      on = v;
      canvas.hidden = !on;
      if (on) {
        copy();
        // The library's own loop (loads its assets + this background, then rAF forever). If it was switched off
        // while the assets were loading, stop the loop it has just started.
        void fx.start().then(() => {
          if (!on) fx.stop();
        });
        raf = requestAnimationFrame(frame);
      } else {
        fx.stop();
        cancelAnimationFrame(raf);
      }
    },
    dirty() {
      isDirty = true;
    },
    restyle() {
      paintGrad();
      isDirty = true;
    },
    resize() {
      const [nw, nh] = size();
      if (nw === w && nh === h) return;
      [w, h] = [nw, nh];
      paintGrad();
      copy();
      fx.resize(w, h);
      isDirty = true;
    },
    stats: () => ({
      frames,
      refreshes,
      copyMs: refreshes ? copySum / refreshes : 0,
      setBgMs: refreshes ? setSum / refreshes : 0,
      drops: fx.simulator.raindrops.length,
      size: [w, h],
      options: o.options ?? {},
    }),
    bench(n) {
      const px = new Uint8Array(4);
      let c = 0;
      let s = 0;
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        const a = performance.now();
        copy();
        const b = performance.now();
        void fx.setBackground(back as never);
        s += performance.now() - b;
        c += b - a;
      }
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return { copyMs: c / n, setBgMs: s / n, syncedMs: (performance.now() - t0) / n };
    },
  };
  rain.setOn(o.on);
  return rain;
}
