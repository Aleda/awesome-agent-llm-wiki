/**
 * SPIKE (graph-3d v4, v5): a rainy glass pane, using raindrop-fx@1.0.8 (https://github.com/SardineFish/raindrop-fx, MIT)
 * unmodified, as installed from npm (exact pin). Nothing is copied or patched; only its public API is used.
 *
 * Lazy chunk: main3d.ts loads this with `import('./rain3d')` (budget line `rain` in scripts/check-budgets.ts).
 *
 * Two layer modes (v5):
 * - `front` (default, 图谱在前): the rain canvas sits behind the three.js canvas and refracts the background only
 *   (the Pale Blue Dot photo, or the theme gradient). The graph is drawn on top with a transparent clear colour, so it
 *   stays sharp. The background is uploaded once and again only when it changes (resize, theme, photo, brightness).
 * - `back` (雨在前, the v4 behaviour): the rain canvas covers the graph. Each graph frame, the background plus the
 *   three canvas (rendered with `preserveDrawingBuffer`) is drawn into a 2D canvas and handed to `setBackground`.
 *
 * Fidelity to the official demo (https://sardinefish.github.io/raindrop-fx/): same default options, the rain canvas is
 * CSS-pixel sized like the demo's (every size option is in canvas pixels), and the rain runs on the library's own
 * `fx.start()` / `fx.stop()` loop. Our separate rAF loop only refreshes the background.
 *
 * Live tuning (v5): `fx.options`, `fx.simulator.options` and `fx.renderer.options` are one object, so writing
 * `fx.options[k]` takes effect on the next frame for every option the library reads per frame. The blur levels and the
 * `mist` switch are only read when the background is (re)blurred, so changing them re-runs `setBackground`; `spawnSize`
 * sizes the collision grid, so changing it calls the public `fx.simulator.resize()`. No option needs a new instance.
 */
import RaindropFX from 'raindrop-fx';
import { coverFit, DOT, FX_DEFAULTS, prefs, RAIN, REBLUR, type FxValue, type Layer } from './rainopt';

export * from './rainopt';

type FxOptions = RaindropFX['options'];

// ------------------------------------------------------------------ the pane

export interface Rain {
  readonly canvas: HTMLCanvasElement;
  readonly fx: RaindropFX;
  readonly on: boolean;
  readonly layer: Layer;
  setOn(on: boolean): void;
  setLayer(l: Layer): void;
  /** The decoded photo, or null for the plain theme gradient. */
  setPhoto(img: HTMLImageElement | null): void;
  /** Apply one raindrop-fx option now (re-blurs or regrows the collision grid when the option needs it). */
  setOption(k: string, v: FxValue): void;
  /** A wrapper knob changed (photo brightness, glow, filters): repaint and refresh the background. */
  knobsChanged(): void;
  /** The graph frame changed: in `back` mode, refresh the background at the next allowed slot. */
  dirty(): void;
  /** Theme changed: rebuild the backdrop and refresh. */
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
  layer: Layer;
  options: Record<string, FxValue>;
}

/** The `.graph-app` backdrop: `radial-gradient(ellipse at 50% 45%, bg 0%, bg 45%, deep 100%)`, farthest-corner. */
function paintGradient(ctx: CanvasRenderingContext2D, w: number, h: number, bg: string, deep: string): void {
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

/** The photo, cover-fit on the Earth dot, at `RAIN.photoB` brightness, plus a small glow on the dot. */
function paintPhoto(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number): void {
  const [dx, dy, dw, dh] = coverFit(img.naturalWidth, img.naturalHeight, w, h);
  ctx.filter = RAIN.photoB !== 1 ? `brightness(${RAIN.photoB})` : 'none';
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.filter = 'none';
  const a = Math.min(1, Math.max(0, RAIN.glow)) * Math.min(1.4, Math.max(0.4, RAIN.photoB));
  const r = Math.max(1, RAIN.glowR);
  if (a <= 0) return;
  const x = dx + DOT[0] * dw;
  const y = dy + DOT[1] * dh;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(236, 244, 255, ${a})`);
  g.addColorStop(0.3, `rgba(206, 224, 255, ${0.55 * a})`);
  g.addColorStop(1, 'rgba(190, 210, 255, 0)');
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.globalCompositeOperation = 'source-over';
}
export async function createRain(o: {
  /** The three.js canvas (rendered with preserveDrawingBuffer). */
  source: HTMLCanvasElement;
  /** Element whose `--g-bg` / `--g-bg-deep` give the plain backdrop colours. */
  styleRoot: Element;
  on: boolean;
  layer: Layer;
  photo: HTMLImageElement | null;
  /** True when the graph is drawn as a dark scene (dark theme or the photo): picks the `back` mode filter set. */
  dark: () => boolean;
}): Promise<Rain> {
  const canvas = document.createElement('canvas');
  canvas.className = 'g3-rain';
  canvas.setAttribute('aria-hidden', 'true');
  o.source.after(canvas);
  // The sharp Earth point, above the rain canvas and below the three canvas in front mode (see GraphApp.astro).
  const earth = document.createElement('span');
  earth.className = 'g3-earth';
  earth.setAttribute('aria-hidden', 'true');
  canvas.after(earth);
  let layer = o.layer;
  let photo = o.photo;
  const syncEarth = (): void => {
    earth.hidden = !photo || !on || RAIN.dot <= 0;
    earth.style.opacity = String(Math.min(1, RAIN.dot) * Math.min(1, Math.max(0.3, RAIN.photoB)));
  };
  const syncLayer = (): void => {
    for (const e of [canvas, earth]) {
      if (layer === 'front') e.dataset.behind = '';
      else delete e.dataset.behind;
    }
  };
  syncLayer();
  const size = (): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [Math.max(1, Math.round(r.width)), Math.max(1, Math.round(r.height))];
  };
  let [w, h] = size();
  canvas.width = w;
  canvas.height = h;

  const back = document.createElement('canvas');
  const bctx = back.getContext('2d', { alpha: false })!;
  const backdrop = document.createElement('canvas');
  const gctx = backdrop.getContext('2d', { alpha: false })!;
  const paintBackdrop = (): void => {
    backdrop.width = w;
    backdrop.height = h;
    if (photo) return paintPhoto(gctx, photo, w, h);
    const cs = getComputedStyle(o.styleRoot);
    const bg = cs.getPropertyValue('--g-bg').trim() || '#f6f7fb';
    const deep = cs.getPropertyValue('--g-bg-deep').trim() || bg;
    paintGradient(gctx, w, h, bg, deep);
  };
  const filter = (): string => {
    const [c, sa, b] = o.dark() ? [RAIN.dContrast, RAIN.dSaturate, RAIN.dBrightness] : [RAIN.contrast, RAIN.saturate, RAIN.brightness];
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
    bctx.drawImage(backdrop, 0, 0);
    if (layer === 'back') {
      bctx.filter = filter();
      bctx.drawImage(o.source, 0, 0, w, h);
      bctx.filter = 'none';
    }
  };
  paintBackdrop();
  copy();

  const fx = new RaindropFX({ canvas, background: back as never, ...(prefs.fx as Partial<FxOptions>) });
  const opts = fx.options as unknown as Record<string, FxValue>;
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
  /** Repaint the backdrop and upload it now (front mode has no per-frame refresh to pick it up). */
  const repaint = (): void => {
    paintBackdrop();
    refresh();
  };
  const rain: Rain = {
    canvas,
    fx,
    get on() {
      return on;
    },
    get layer() {
      return layer;
    },
    setOn(v) {
      if (v === on) return;
      on = v;
      canvas.hidden = !on;
      syncEarth();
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
    setLayer(l) {
      if (l === layer) return;
      layer = l;
      syncLayer();
      refresh();
    },
    setPhoto(img) {
      photo = img;
      syncEarth();
      repaint();
    },
    setOption(k, v) {
      if (!(k in FX_DEFAULTS)) return;
      opts[k] = Array.isArray(v) ? [...v] : v;
      if (k === 'spawnSize') fx.simulator.resize(); // grid cell = 0.3 × max size; a smaller max needs more cells
      if (REBLUR.has(k)) refresh();
    },
    knobsChanged() {
      syncEarth();
      repaint();
    },
    dirty() {
      if (layer === 'back') isDirty = true;
    },
    restyle() {
      repaint();
    },
    resize() {
      const [nw, nh] = size();
      if (nw === w && nh === h) return;
      [w, h] = [nw, nh];
      paintBackdrop();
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
      layer,
      options: { ...prefs.fx },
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
  canvas.hidden = true;
  earth.hidden = true;
  rain.setOn(o.on);
  return rain;
}
