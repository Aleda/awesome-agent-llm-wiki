/**
 * SPIKE v3: water-droplet ripples on the instanced spheres, and pulses that carry them along links.
 *
 * Sphere surface (shader, patched into MeshPhysicalMaterial with onBeforeCompile):
 * every instance has RIPPLE_SLOTS ripples, each a touch direction (unit vector, the sphere's frame = world axes,
 * since instances are never rotated), a start time and an amplitude. A ripple is a wave packet of concentric rings
 * centred on the touch direction: the envelope travels outward over the surface at GROUP_SPEED (radians of arc per
 * second), the crests move through it a bit faster (PHASE_SPEED), and it dies out in time (DECAY) and with arc
 * distance (DIST_DECAY). On top, an optional low-order (l = 2) damped oscillation of the whole drop.
 * - Vertex: radial displacement (big and mid tiers; the small tier only gets the l = 2 term).
 * - Fragment: the same formula's slope, evaluated per pixel, tilts the normal (and the clearcoat normal), so the
 *   environment reflection and the specular highlight shimmer in rings even on low-poly spheres.
 * At t ≥ LIFE a slot contributes exactly 0, so a sphere at rest is a perfect sphere.
 */
import { InstancedBufferAttribute, type BufferGeometry, type MeshPhysicalMaterial, type Vector3 } from 'three';

/** Knobs (all exposed through `RIPPLE`, and `?ripple=key:value,…` in the URL for tuning). */
export const RIPPLE = {
  /** Envelope speed over the surface, rad/s (π/2 = touch point to the rim of the facing hemisphere). */
  groupSpeed: 1.9,
  /** Crest speed, rad/s; a bit faster than the envelope, so rings visibly run outward through it. */
  phaseSpeed: 2.6,
  /** Wavenumber, rings per radian × 2π (9 → a wavelength of 0.7 rad, about 2–3 rings in the packet). */
  k: 9,
  /** Envelope half-width, rad. */
  width: 0.55,
  /** Time constant of the decay, s. */
  decay: 0.55,
  /** Decay with arc distance from the touch point, per rad. */
  distDecay: 0.45,
  /** A ripple is over (contributes exactly 0) after this, s. */
  life: 1.5,
  /** Radial displacement for amplitude 1, fraction of the radius. */
  disp: 0.035,
  /** Normal tilt for amplitude 1 (radians, roughly): what makes the highlight shimmer. */
  normal: 0.55,
  /** Whole-drop l = 2 oscillation for amplitude 1, fraction of the radius; frequency (Hz) and decay (s). */
  wobble: 0.018,
  wobbleHz: 3.2,
  wobbleDecay: 0.2,
  /** Emissive lift on the ring slopes (0 = none): keeps small spheres readable. */
  glint: 0.35,
  /** Ring density per tier (× k): fewer, broader rings on small spheres. */
  kSmall: 0.6,
  kMid: 0.8,
  /** Trigger amplitudes. */
  hover: 0.5,
  click: 0.75,
  drag: 0.45,
  release: 1,
  /** Amplitude factor at hop 0..3 of the propagation (relative to the touched sphere). */
  hops: [1, 0.55, 0.3, 0.165],
  /** A wave stops propagating below this amplitude. */
  minAmp: 0.12,
  /** Seconds for one hop: shortest links take hopMin, the longest hopMax. */
  hopMin: 0.35,
  hopMax: 0.6,
  /** The pulse leaves a sphere this long after its ripple starts, s. */
  hopDelay: 0.06,
  /** After arrival, the link's glow fades over this, s. */
  glow: 0.35,
  /** At most this many spheres ripple in one wave (hubs in a 2,000-node graph). */
  waveMax: 300,
  /** One hover ripple per sphere per this many seconds. */
  hoverDebounce: 1,
  /** While dragging: one ripple per this many seconds; one of them propagates every dragWave seconds. */
  dragEvery: 0.16,
  dragWave: 0.5,
  /** Drag speed (world units / s) that gives the full drag amplitude. */
  dragRefSpeed: 900,
  /** Debug: slow motion factor for the ripple clock (1 = real time). */
  slow: 1,
};
export type RippleKnobs = typeof RIPPLE;

/** Parse `?ripple=k:14,decay:0.5` overrides (spike-only tuning aid). */
export function applyRippleOverrides(search: string): void {
  const raw = new URLSearchParams(search).get('ripple');
  if (!raw) return;
  for (const part of raw.split(',')) {
    const [k, v] = part.split(':');
    const cur = (RIPPLE as Record<string, unknown>)[k];
    if (typeof cur === 'number' && Number.isFinite(Number(v))) (RIPPLE as Record<string, unknown>)[k] = Number(v);
  }
}

export const RIPPLE_SLOTS = 3;

/** GLSL shared by both stages: height h and slope dh/ds of all slots at unit direction p. */
const GLSL_FN = /* glsl */ `
uniform float uRipT;
uniform vec4 uRipA; // groupSpeed, phaseSpeed, k, width
uniform vec4 uRipB; // decay, distDecay, life, wobble
uniform vec4 uRipC; // wobble angular frequency, wobble decay, disp, normal gain
uniform vec4 uRipD; // glint
#ifndef RIP_KS
#define RIP_KS 1.0
#endif
// Adds slot (d, t0, a)'s height (fraction of the radius) to h and its surface gradient (normal tilt) to g.
void ripSlot(vec3 p, vec4 r, float a, bool waves, inout float h, inout vec3 g) {
  float t = uRipT - r.w;
  if (a <= 0.0 || t <= 0.0 || t >= uRipB.z) return;
  vec3 d = r.xyz;
  float c = clamp(dot(p, d), -1.0, 1.0);
  float s = acos(c);
  float sn = sqrt(max(1.0 - c * c, 1e-6));
  vec3 tang = (c * p - d) / sn; // outward tangent at p, away from the touch point
  float fade = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.7 * uRipB.z, uRipB.z, t));
  float hh = 0.0;
  float dh = 0.0;
  if (waves) {
    float x = s - uRipA.x * t;
    float w2 = uRipA.w * uRipA.w;
    float env = exp(-t / uRipB.x - s * uRipB.y - x * x / w2) * fade * a;
    float kk = uRipA.z * RIP_KS;
    float ph = kk * (s - uRipA.y * t);
    float sp = sin(ph);
    hh = env * sp * uRipC.z;
    dh = env * (kk * cos(ph) - (2.0 * x / w2 + uRipB.y) * sp) * uRipC.w / kk;
  }
  // l = 2 mode: P2(cos s) = (3c^2 - 1) / 2, dP2/ds = -3 c sin s; starts at 0 (sin), so no pop.
  float wob = uRipB.w * a * exp(-t / uRipC.y) * sin(uRipC.x * t) * fade;
  hh += wob * 0.5 * (3.0 * c * c - 1.0);
  dh += wob * -3.0 * c * sn;
  h += hh;
  g += dh * tang;
}
`;

const SLOT_NAMES = ['aR0', 'aR1', 'aR2'] as const;

export type RippleUniforms = {
  uRipT: { value: number };
  uRipA: { value: [number, number, number, number] };
  uRipB: { value: [number, number, number, number] };
  uRipC: { value: [number, number, number, number] };
  uRipD: { value: [number, number, number, number] };
};

export function rippleUniforms(): RippleUniforms {
  const u: RippleUniforms = { uRipT: { value: 0 }, uRipA: { value: [0, 0, 0, 0] }, uRipB: { value: [0, 0, 0, 0] }, uRipC: { value: [0, 0, 0, 0] }, uRipD: { value: [0, 0, 0, 0] } };
  syncRippleUniforms(u, 0);
  return u;
}

/** Copy the knobs into the uniforms (cheap; called every rendered frame so URL/console tweaks apply live). */
export function syncRippleUniforms(u: RippleUniforms, timeSec: number): void {
  const R = RIPPLE;
  u.uRipT.value = timeSec;
  u.uRipA.value = [R.groupSpeed, R.phaseSpeed, R.k, R.width];
  u.uRipB.value = [R.decay, R.distDecay, R.life, R.wobble];
  u.uRipC.value = [R.wobbleHz * Math.PI * 2, R.wobbleDecay, R.disp, R.normal];
  u.uRipD.value = [R.glint, 0, 0, 0];
}

const DECL = /* glsl */ `
varying vec3 vRipP;
varying vec4 vR0;
varying vec4 vR1;
varying vec4 vR2;
varying vec3 vRA;
`;

/**
 * Patch a sphere tier's material. `waves`: vertex displacement by the rings (big/mid tiers); without it the
 * vertices only follow the l = 2 oscillation and the rings live in the normals alone.
 */
export function patchRippleMaterial(mat: MeshPhysicalMaterial, u: RippleUniforms, waves: boolean, kScale = 1): void {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.defines = { ...sh.defines, RIP_KS: kScale.toFixed(3) };
    sh.vertexShader =
      `attribute vec4 aR0;\nattribute vec4 aR1;\nattribute vec4 aR2;\nattribute vec3 aRA;\n${DECL}${GLSL_FN}\n` +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  {
    vec3 rp = normalize(position);
    vRipP = rp; vR0 = aR0; vR1 = aR1; vR2 = aR2; vRA = aRA;
    float rh = 0.0; vec3 rg = vec3(0.0);
    ripSlot(rp, aR0, aRA.x, ${waves}, rh, rg);
    ripSlot(rp, aR1, aRA.y, ${waves}, rh, rg);
    ripSlot(rp, aR2, aRA.z, ${waves}, rh, rg);
    transformed *= 1.0 + rh;
  }`,
      );
    sh.fragmentShader =
      `${DECL}${GLSL_FN}\n` +
      sh.fragmentShader.replace(
        '#include <clearcoat_normal_fragment_begin>',
        `float ripGlint = 0.0;
  {
    vec3 rp = normalize(vRipP);
    float rh = 0.0; vec3 rg = vec3(0.0);
    ripSlot(rp, vR0, vRA.x, true, rh, rg);
    ripSlot(rp, vR1, vRA.y, true, rh, rg);
    ripSlot(rp, vR2, vRA.z, true, rh, rg);
    if (rh != 0.0 || dot(rg, rg) > 0.0) normal = normalize(normal - mat3(viewMatrix) * rg);
    ripGlint = clamp(length(rg) / max(uRipC.w, 1e-3), 0.0, 1.0);
  }
  #include <clearcoat_normal_fragment_begin>
  #ifdef USE_CLEARCOAT
    clearcoatNormal = normal;
  #endif`,
      ).replace(
        '#include <emissivemap_fragment>',
        // a faint glint on the ring slopes, so a ripple still reads on a sphere a few pixels wide
        '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uRipD.x * ripGlint;',
      );
  };
  mat.customProgramCacheKey = () => `ripple-${waves ? 1 : 0}-${kScale}`;
}

/** Per-instance ripple slots of one InstancedMesh tier. Times are seconds on the caller's clock. */
export class RippleTier {
  readonly slots: Float32Array[];
  readonly amps: Float32Array;
  private readonly attrs: InstancedBufferAttribute[];
  private readonly ampAttr: InstancedBufferAttribute;
  constructor(geo: BufferGeometry, count: number) {
    const n = Math.max(1, count);
    this.slots = SLOT_NAMES.map(() => new Float32Array(n * 4));
    this.amps = new Float32Array(n * RIPPLE_SLOTS);
    this.attrs = SLOT_NAMES.map((name, i) => {
      const a = new InstancedBufferAttribute(this.slots[i], 4);
      geo.setAttribute(name, a);
      return a;
    });
    this.ampAttr = new InstancedBufferAttribute(this.amps, RIPPLE_SLOTS);
    geo.setAttribute('aRA', this.ampAttr);
  }
  /** Remaining strength of instance j's slot s at time `now`. */
  energy(j: number, s: number, now: number): number {
    const a = this.amps[j * RIPPLE_SLOTS + s];
    const age = now - this.slots[s][j * 4 + 3];
    return a <= 0 || age >= RIPPLE.life ? 0 : a * Math.exp(-Math.max(0, age) / RIPPLE.decay);
  }
  /** Start a ripple on instance j: replaces the weakest slot (an expired one if there is any). */
  start(j: number, dir: Vector3, now: number, amp: number): void {
    let best = 0;
    let bestE = Infinity;
    for (let s = 0; s < RIPPLE_SLOTS; s++) {
      const e = this.energy(j, s, now);
      if (e < bestE) [best, bestE] = [s, e];
    }
    const arr = this.slots[best];
    arr[j * 4] = dir.x;
    arr[j * 4 + 1] = dir.y;
    arr[j * 4 + 2] = dir.z;
    arr[j * 4 + 3] = now;
    this.amps[j * RIPPLE_SLOTS + best] = amp;
    this.attrs[best].needsUpdate = true;
    this.ampAttr.needsUpdate = true;
  }
}

/** A pulse riding a link from one sphere's surface to the next; on arrival the target ripples. */
export type Pulse<N, L> = { link: L; from: N; to: N; t0: number; dur: number; amp: number; hop: number; wave: Wave<N> };
type Wave<N> = { seen: Set<N> };

export type WaveGraph<N, L> = {
  linksOf(n: N): readonly L[];
  other(l: L, n: N): N;
  pos(n: N): { x: number; y: number; z: number };
  rad(n: N): number;
  nodeOk(n: N): boolean;
  linkOk(l: L): boolean;
  /** Start a ripple on sphere n; dir is the unit touch direction in the sphere's frame. */
  ripple(n: N, dir: Vector3, amp: number, now: number): void;
};

/**
 * Breadth-first propagation: when a sphere ripples at hop h, a pulse leaves along each visible link to a sphere this
 * wave hasn't reached yet; on arrival that sphere ripples with amplitude × hops[h + 1] / hops[h], from the point where
 * the link meets its surface. Spheres are claimed when the pulse leaves, so each ripples at most once per wave.
 */
export class RippleWaves<N, L> {
  pulses: Pulse<N, L>[] = [];
  /** Glowing links after arrival: [link, from, to, arrival time, amp]. */
  glows: { link: L; from: N; to: N; t: number; amp: number }[] = [];
  /** Wall-clock second until which something is still visible. */
  until = 0;
  constructor(private readonly g: WaveGraph<N, L>, private readonly V: new () => Vector3) {}

  /** A touch: ripple `n` now; with `propagate`, also start a wave along its links. */
  touch(n: N, dir: Vector3, amp: number, now: number, propagate: boolean): void {
    this.g.ripple(n, dir, amp, now);
    this.until = Math.max(this.until, now + RIPPLE.life);
    if (!propagate) return;
    const wave: Wave<N> = { seen: new Set([n]) };
    this.emit(n, amp, 0, wave, now);
  }

  private emit(n: N, amp: number, hop: number, wave: Wave<N>, now: number): void {
    const R = RIPPLE;
    if (hop + 1 >= R.hops.length) return;
    const next = (amp * R.hops[hop + 1]) / R.hops[hop];
    if (next < R.minAmp) return;
    const a = this.g.pos(n);
    for (const l of this.g.linksOf(n)) {
      if (wave.seen.size >= R.waveMax) break;
      const m = this.g.other(l, n);
      if (wave.seen.has(m) || !this.g.linkOk(l) || !this.g.nodeOk(m)) continue;
      wave.seen.add(m);
      const b = this.g.pos(m);
      const len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) - this.g.rad(n) - this.g.rad(m));
      const dur = R.hopMin + (R.hopMax - R.hopMin) * Math.min(1, len / 420);
      const t0 = now + R.hopDelay;
      this.pulses.push({ link: l, from: n, to: m, t0, dur, amp: next, hop: hop + 1, wave });
      this.until = Math.max(this.until, t0 + dur + Math.max(R.life, R.glow));
    }
  }

  /** Advance to `now`: land arrived pulses (ripple + continue the wave), drop finished glows. */
  update(now: number): void {
    if (this.pulses.length === 0 && this.glows.length === 0) return;
    const V = this.V;
    const keep: Pulse<N, L>[] = [];
    for (const p of this.pulses) {
      if (now < p.t0 + p.dur) {
        keep.push(p);
        continue;
      }
      if (!this.g.nodeOk(p.to) || !this.g.linkOk(p.link)) continue; // filtered out mid-flight
      const a = this.g.pos(p.from);
      const b = this.g.pos(p.to);
      const dir = new V().set(a.x - b.x, a.y - b.y, a.z - b.z).normalize();
      this.g.ripple(p.to, dir, p.amp, now);
      this.until = Math.max(this.until, now + RIPPLE.life);
      this.glows.push({ link: p.link, from: p.from, to: p.to, t: now, amp: p.amp });
      this.emit(p.to, p.amp, p.hop, p.wave, now);
    }
    this.pulses = keep;
    if (this.glows.length) this.glows = this.glows.filter((g) => now - g.t < RIPPLE.glow);
  }

  clear(): void {
    this.pulses = [];
    this.glows = [];
    this.until = 0;
  }
}
