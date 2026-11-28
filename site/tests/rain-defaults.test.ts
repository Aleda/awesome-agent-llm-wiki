// SPIKE (graph-3d v5): the tuning panel's default table must match the installed raindrop-fx bundle, and
// `?rainopt=` must round-trip.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { coverFit, DOT, FX_DEFAULTS, parseRainOpt, RAIN_DEFAULTS, serializeRainOpt } from '../src/graph/rainopt';

const require = createRequire(import.meta.url);

/** The `{spawnInterval:…,raindropLightBump:1}` literal in the constructor of dist/index.js, as plain values. */
function bundleDefaults(): Record<string, unknown> {
  const src = readFileSync(require.resolve('raindrop-fx'), 'utf8');
  const m = /\{(spawnInterval:\[[^}]*?raindropLightBump:[^,}]+)\}/.exec(src);
  if (!m) throw new Error('defaults literal not found in raindrop-fx dist');
  const out: Record<string, unknown> = {};
  // Split on top-level commas only (arrays and `new X(a,b)` contain commas).
  let depth = 0;
  let cur = '';
  const parts: string[] = [];
  for (const ch of m[1]) {
    if (ch === '[' || ch === '(') depth++;
    if (ch === ']' || ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  parts.push(cur);
  for (const p of parts) {
    const i = p.indexOf(':');
    const k = p.slice(0, i);
    const v = p.slice(i + 1);
    if (['viewport', 'canvas', 'width', 'height', 'background'].includes(k)) continue;
    // minified literals: .1, 2e3, !0 / !1, "smoother"
    out[k] = JSON.parse(v.replace(/!0/g, 'true').replace(/!1/g, 'false').replace(/(^|[[,])\./g, '$10.'));
  }
  return out;
}

describe('raindrop-fx defaults (v5 tuning panel)', () => {
  it('match the installed 1.0.8 bundle key for key', () => {
    expect(FX_DEFAULTS).toEqual(bundleDefaults());
  });
});

describe('?rainopt=', () => {
  it('parses the v4 format and drops unknown keys and malformed values', () => {
    const r = parseRainOpt('spawnSize:40/80,mist:false,hz:30,background:http://x,mistColor:1/2,raindropCompose:harder,bogus:1');
    expect(r.fx).toEqual({ spawnSize: [40, 80], mist: false, raindropCompose: 'harder' });
    expect(r.knobs).toEqual({ hz: 30 });
  });
  it('serializes only non-defaults and round-trips', () => {
    const fx = { mistTime: 25, backgroundBlurSteps: 3, mistColor: [0.1, 0.2, 0.3, 0.5] };
    const s = serializeRainOpt(fx, { ...RAIN_DEFAULTS, photoB: 0.8 });
    expect(s).toBe('mistColor:0.1/0.2/0.3/0.5,mistTime:25,photoB:0.8');
    const back = parseRainOpt(s);
    expect(back.fx).toEqual({ mistColor: [0.1, 0.2, 0.3, 0.5], mistTime: 25 });
    expect(back.knobs).toEqual({ photoB: 0.8 });
  });
});

describe('cover fit on the Earth dot', () => {
  it('puts the dot at the same viewport fraction as CSS background-position', () => {
    for (const [w, h] of [
      [1440, 900],
      [375, 667],
      [320, 800],
    ]) {
      const [dx, dy, dw, dh] = coverFit(2560, 2533, w, h);
      expect(dw).toBeGreaterThanOrEqual(w - 1e-6);
      expect(dh).toBeGreaterThanOrEqual(h - 1e-6);
      expect((dx + DOT[0] * dw) / w).toBeCloseTo(DOT[0], 6);
      expect((dy + DOT[1] * dh) / h).toBeCloseTo(DOT[1], 6);
    }
  });
});
