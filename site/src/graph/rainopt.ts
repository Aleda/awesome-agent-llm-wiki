/**
 * SPIKE (graph-3d v5): raindrop-fx option table, wrapper knobs, `?rainopt=` parsing and saved settings. No WebGL and
 * no raindrop-fx import here, so unit tests can load it; rain3d.ts re-exports all of it.
 */
export type FxValue = number | boolean | string | number[];
export type Layer = 'front' | 'back';

/**
 * raindrop-fx 1.0.8 defaults, as in the constructor of `dist/index.js` (the file Vite bundles). Every option except
 * `canvas`, `width`, `height`, `viewport` and `background`, which the wrapper owns. tests/rain-defaults.test.ts checks
 * this table against the installed bundle. (The demo's newer build also has `backgroundWrapMode`; 1.0.8 has not.)
 */
export const FX_DEFAULTS: Readonly<Record<string, FxValue>> = {
  spawnInterval: [0.1, 0.1],
  spawnSize: [60, 100],
  spawnLimit: 2000,
  gravity: 2400,
  slipRate: 0,
  motionInterval: [0.1, 0.4],
  colliderSize: 1,
  trailDropDensity: 0.2,
  trailDistance: [20, 30],
  trailDropSize: [0.3, 0.5],
  trailSpread: 0.6,
  initialSpread: 0.5,
  shrinkRate: 0.01,
  velocitySpread: 0.3,
  evaporate: 10,
  xShifting: [0, 0.1],
  backgroundBlurSteps: 3,
  mist: true,
  mistColor: [0.01, 0.01, 0.01, 1],
  mistBlurStep: 4,
  mistTime: 10,
  dropletsPerSeconds: 500,
  dropletSize: [10, 30],
  smoothRaindrop: [0.96, 0.99],
  refractBase: 0.4,
  refractScale: 0.6,
  raindropCompose: 'smoother',
  raindropLightPos: [-1, 1, 2, 0],
  raindropDiffuseLight: [0.2, 0.2, 0.2],
  raindropShadowOffset: 0.8,
  raindropEraserSize: [0.93, 1.0],
  raindropSpecularLight: [0, 0, 0],
  raindropSpecularShininess: 256,
  raindropLightBump: 1,
};
/** Options read only when the background is blurred (`reloadBackground` → `blurBackground`). */
export const REBLUR = new Set(['backgroundBlurSteps', 'mistBlurStep', 'mist']);
const ENUMS: Record<string, readonly string[]> = { raindropCompose: ['smoother', 'harder'] };

/** Extra knobs of this wrapper (not raindrop-fx options); all can be set with `?rainopt=key:value`. */
export const RAIN = {
  /** Max background refreshes per second in `back` mode (one refresh ≈ 1.3–1.9 ms GPU-synced at 1440×900, M5). */
  hz: 60,
  /**
   * `back` mode only: CSS filter on the graph pixels before raindrop-fx blurs them (the three canvas is transparent
   * outside the scene, so the backdrop is untouched). Light scene (light theme, plain background): */
  contrast: 1.2,
  saturate: 1.6,
  brightness: 0.8,
  /** Dark scene (dark theme, or the photo in either theme): */
  dContrast: 1,
  dSaturate: 1.3,
  dBrightness: 1.5,
  /** Photo brightness (CSS `brightness()`, applied to the page backdrop and the rain's copy alike). */
  photoB: 1,
  /** Glow drawn on the Earth dot in the rain's copy of the photo, so the library's blur leaves a soft light there. */
  glow: 1,
  /** Glow radius, CSS px. Under the default mist (4 blur levels = 1/16 size) a 7 px glow vanishes; 24 px stays a soft light. */
  glowR: 24,
  /**
   * Opacity of the sharp Earth point drawn over the rain canvas (a 3 px DOM dot at the photo's dot position). The mist
   * blurs the photo's own 3 px dot away, so this keeps the point of light visible; 0 hides it.
   */
  dot: 1,
};
export type Knob = keyof typeof RAIN;
export const RAIN_DEFAULTS: Readonly<typeof RAIN> = { ...RAIN };

/** The Earth dot in PIA23645 as a fraction of the image; also the cover-fit anchor, so it lands at that viewport fraction. */
export const DOT: readonly [number, number] = [0.5945, 0.5195];

/** Cover-fit `iw×ih` into `w×h`, anchored like CSS `background-position: DOT[0] DOT[1]`: [dx, dy, dw, dh]. */
export function coverFit(iw: number, ih: number, w: number, h: number): [number, number, number, number] {
  const s = Math.max(w / iw, h / ih);
  const dw = iw * s;
  const dh = ih * s;
  return [(w - dw) * DOT[0], (h - dh) * DOT[1], dw, dh];
}
// ------------------------------------------------------------------ ?rainopt= and saved settings

const num = (s: string): number | null => (s.trim() !== '' && Number.isFinite(+s) ? +s : null);

/** Check one `?rainopt=` value against the option's default: same shape (number, boolean, enum, same-length array). */
function coerce(k: string, raw: string): FxValue | null {
  const d = FX_DEFAULTS[k];
  if (Array.isArray(d)) {
    const parts = raw.split('/').map(num);
    return parts.length === d.length && parts.every((x) => x !== null) ? (parts as number[]) : null;
  }
  if (typeof d === 'boolean') return raw === 'true' ? true : raw === 'false' ? false : null;
  if (typeof d === 'number') return num(raw);
  return ENUMS[k]?.includes(raw) ? raw : null;
}

/**
 * Parse `?rainopt=spawnSize:40/80,mist:false,hz:60` (the v4 format: `key:value`, arrays joined with `/`) into
 * raindrop-fx options and wrapper knobs. Unknown keys and values of the wrong shape are dropped, so a URL cannot set
 * `background`, `canvas` or a malformed array.
 */
export function parseRainOpt(q: string | null): { fx: Record<string, FxValue>; knobs: Partial<typeof RAIN> } {
  const fx: Record<string, FxValue> = {};
  const knobs: Partial<typeof RAIN> = {};
  if (!q) return { fx, knobs };
  for (const part of q.split(',')) {
    const i = part.indexOf(':');
    if (i <= 0) continue;
    const k = part.slice(0, i).trim();
    const raw = part.slice(i + 1).trim();
    if (k in RAIN) {
      const v = num(raw);
      if (v !== null) knobs[k as Knob] = v;
    } else if (k in FX_DEFAULTS) {
      const v = coerce(k, raw);
      if (v !== null) fx[k] = v;
    }
  }
  return { fx, knobs };
}

const fmt = (v: FxValue): string =>
  Array.isArray(v) ? v.map((x) => String(+x.toFixed(4))).join('/') : typeof v === 'number' ? String(+v.toFixed(4)) : String(v);
export const sameValue = (a: FxValue, b: FxValue): boolean => fmt(a) === fmt(b);

/** The inverse of `parseRainOpt`, listing only values that differ from the defaults. */
export function serializeRainOpt(fx: Record<string, FxValue>, knobs: Partial<typeof RAIN>): string {
  const out: string[] = [];
  for (const k of Object.keys(FX_DEFAULTS)) if (k in fx && !sameValue(fx[k], FX_DEFAULTS[k])) out.push(`${k}:${fmt(fx[k])}`);
  for (const k of Object.keys(RAIN_DEFAULTS) as Knob[]) {
    const v = knobs[k];
    if (v !== undefined && !sameValue(v, RAIN_DEFAULTS[k])) out.push(`${k}:${fmt(v)}`);
  }
  return out.join(',');
}

const STORE = 'g3.rainopt';
export function readStore(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
export function writeStore(key: string, v: string | null): void {
  try {
    if (v === null || v === '') localStorage.removeItem(key);
    else localStorage.setItem(key, v);
  } catch {
    /* private window, blocked storage: the setting just isn't remembered */
  }
}
/** Replace one query parameter without a navigation (null or '' removes it). */
export function setUrlParam(name: string, v: string | null): void {
  const u = new URL(location.href);
  if (v === null || v === '') u.searchParams.delete(name);
  else u.searchParams.set(name, v);
  history.replaceState(history.state, '', u.pathname + u.search + u.hash);
}

/** Current raindrop-fx overrides (only the keys that differ from FX_DEFAULTS). The wrapper knobs live in `RAIN`. */
export const prefs: { fx: Record<string, FxValue> } = { fx: {} };

/** Saved settings first, then `?rainopt=` on top (a URL someone sent wins over what this browser remembered). */
export function loadPrefs(urlQ: string | null): void {
  const s = parseRainOpt(readStore(STORE));
  const u = parseRainOpt(urlQ);
  prefs.fx = { ...s.fx, ...u.fx };
  Object.assign(RAIN, s.knobs, u.knobs);
}
export const fxValue = (k: string): FxValue => (k in prefs.fx ? prefs.fx[k] : FX_DEFAULTS[k]);
export function setFxPref(k: string, v: FxValue): void {
  if (sameValue(v, FX_DEFAULTS[k])) delete prefs.fx[k];
  else prefs.fx[k] = Array.isArray(v) ? [...v] : v;
}
export const rainOptString = (): string => serializeRainOpt(prefs.fx, RAIN);
/** Remember the settings (localStorage) and mirror them into `?rainopt=`, so a reload keeps them. */
export function savePrefs(): void {
  const s = rainOptString();
  writeStore(STORE, s);
  setUrlParam('rainopt', s);
}
export function resetPrefs(): void {
  prefs.fx = {};
  Object.assign(RAIN, RAIN_DEFAULTS);
  savePrefs();
}
