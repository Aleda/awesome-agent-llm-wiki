/**
 * SPIKE (graph-3d v5): the 调参 panel. Every raindrop-fx 1.0.8 option that affects mist, blur, drops, lighting and
 * refraction, plus the wrapper's own knobs (layer mode, background, photo brightness, Earth-dot glow, the `back` mode
 * snapshot filter). Each control shows its current value and the default.
 *
 * Lazy chunk (imported on the first click on 调参). It gets the rain module from main3d instead of importing it, so
 * the budget check can measure it on its own.
 *
 * Values apply live through `rain.setOption` (see rain3d.ts for which ones re-blur or regrow the grid; none needs a
 * new instance, so the drops on the glass are kept). Settings are saved to localStorage and mirrored into `?rainopt=`.
 */
import type { Rain } from './rain3d';
import type { FxValue, Knob, Layer } from './rainopt';

type RainMod = typeof import('./rain3d');

export interface Tuner {
  readonly element: HTMLElement;
  toggle(): void;
  close(): void;
}

export interface TunerCtx {
  root: HTMLElement;
  button: HTMLButtonElement | null;
  mod: RainMod;
  rain: () => Rain | null;
  layer: () => Layer;
  setLayer: (l: Layer) => void;
  photo: () => boolean;
  setPhoto: (on: boolean) => void;
  sceneDark: () => boolean;
  knobsChanged: () => void;
}

interface Ctl {
  k: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  /** Component labels for an array option. */
  parts?: string[];
  unit?: string;
  note?: string;
  /** Enum labels. */
  choices?: Record<string, string>;
}
interface Group {
  title: string;
  items: Ctl[];
  /** Wrapper knobs (RAIN) instead of raindrop-fx options. */
  knob?: boolean;
  /** Only shown in 雨在前 mode. */
  backOnly?: boolean;
  open?: boolean;
  note?: string;
}

const MINMAX = ['最小', '最大'];
const RGB = ['R', 'G', 'B'];
const REBLUR_NOTE = '改后重新模糊背景';

const FX_GROUPS: Group[] = [
  {
    title: '雾',
    open: true,
    note: '雾会在「起满用时」内盖满玻璃，雨滴和拖尾擦出的地方变清楚。',
    items: [
      { k: 'mist', label: '起雾', note: REBLUR_NOTE },
      { k: 'mistTime', label: '起满用时', min: 1, max: 60, step: 0.5, unit: '秒' },
      { k: 'mistColor', label: '雾色（叠加）', min: 0, max: 1, step: 0.01, parts: ['R', 'G', 'B', 'A'] },
    ],
  },
  {
    title: '模糊',
    open: true,
    note: '每一级把背景缩小一半再模糊；雾区用「雾的模糊级数」，水滴和拖尾里用「背景模糊级数」。',
    items: [
      { k: 'backgroundBlurSteps', label: '背景模糊级数', min: 1, max: 8, step: 1, note: REBLUR_NOTE },
      { k: 'mistBlurStep', label: '雾的模糊级数', min: 1, max: 8, step: 1, note: REBLUR_NOTE },
    ],
  },
  {
    title: '雨滴',
    items: [
      { k: 'spawnInterval', label: '生成间隔', min: 0.005, max: 1, step: 0.005, parts: ['最短', '最长'], unit: '秒' },
      { k: 'spawnSize', label: '雨滴大小', min: 10, max: 250, step: 1, parts: MINMAX, unit: 'px', note: '改后重建碰撞网格' },
      { k: 'spawnLimit', label: '雨滴上限', min: 0, max: 3000, step: 50 },
      { k: 'dropletsPerSeconds', label: '小水珠每秒', min: 0, max: 3000, step: 10 },
      { k: 'dropletSize', label: '小水珠大小', min: 1, max: 80, step: 1, parts: MINMAX, unit: 'px' },
      { k: 'gravity', label: '重力', min: 0, max: 8000, step: 50, unit: 'px/s²' },
      { k: 'slipRate', label: '滑落倾向', min: 0, max: 1, step: 0.01 },
      { k: 'motionInterval', label: '运动变化间隔', min: 0.01, max: 2, step: 0.01, parts: ['最短', '最长'], unit: '秒' },
      { k: 'xShifting', label: '横向偏移', min: 0, max: 0.5, step: 0.005, parts: MINMAX },
      { k: 'colliderSize', label: '碰撞尺寸', min: 0.2, max: 2, step: 0.01 },
      { k: 'evaporate', label: '蒸发（每秒）', min: 0, max: 100, step: 0.5 },
      { k: 'initialSpread', label: '落下时铺开', min: 0, max: 1.5, step: 0.01 },
      { k: 'shrinkRate', label: '铺开收缩', min: 0.001, max: 0.5, step: 0.001 },
      { k: 'velocitySpread', label: '速度拉长', min: 0, max: 1, step: 0.01 },
      { k: 'trailDropDensity', label: '拖尾水珠密度', min: 0.05, max: 1, step: 0.01 },
      { k: 'trailDropSize', label: '拖尾水珠大小', min: 0.05, max: 1, step: 0.01, parts: MINMAX },
      { k: 'trailDistance', label: '拖尾间距', min: 1, max: 120, step: 1, parts: MINMAX, unit: 'px' },
      { k: 'trailSpread', label: '拖尾拉长', min: 0, max: 1.5, step: 0.01 },
      { k: 'smoothRaindrop', label: '边缘平滑', min: 0.5, max: 1, step: 0.005, parts: ['内', '外'] },
      { k: 'raindropEraserSize', label: '擦雾边缘', min: 0.5, max: 1.2, step: 0.005, parts: ['内', '外'] },
      { k: 'raindropCompose', label: '叠加方式', choices: { smoother: '柔和 smoother', harder: '硬 harder' } },
    ],
  },
  {
    title: '光照',
    items: [
      { k: 'raindropLightPos', label: '光源方向', min: -4, max: 4, step: 0.05, parts: ['x', 'y', 'z', 'w'] },
      { k: 'raindropDiffuseLight', label: '漫反射', min: 0, max: 1, step: 0.01, parts: RGB },
      { k: 'raindropShadowOffset', label: '阴影偏移', min: -1, max: 2, step: 0.01 },
      { k: 'raindropSpecularLight', label: '高光', min: 0, max: 2, step: 0.01, parts: RGB },
      { k: 'raindropSpecularShininess', label: '高光锐度', min: 1, max: 1024, step: 1 },
      { k: 'raindropLightBump', label: '凹凸', min: 0, max: 4, step: 0.01 },
    ],
  },
  {
    title: '折射',
    items: [
      { k: 'refractBase', label: '基础折射', min: 0, max: 2, step: 0.01 },
      { k: 'refractScale', label: '随雨滴大小增加', min: 0, max: 2, step: 0.01 },
    ],
  },
];
const SCENE_KNOBS: Group = {
  title: '背景',
  knob: true,
  items: [
    { k: 'photoB', label: '背景亮度', min: 0.2, max: 2, step: 0.01 },
    { k: 'glow', label: '地球光晕', min: 0, max: 1, step: 0.01, note: '只加在交给雨的那份照片上，模糊后光点仍可见' },
    { k: 'glowR', label: '光晕半径', min: 1, max: 60, step: 0.5, unit: 'px' },
    { k: 'dot', label: '地球光点（清晰）', min: 0, max: 1, step: 0.01, note: '画在雨层上面的 3 px 亮点；雾会把照片里的光点抹掉' },
  ],
};
const SNAPSHOT_KNOBS: Group = {
  title: '图谱快照滤镜（雨在前）',
  knob: true,
  backOnly: true,
  note: '雨在前时，图谱画面先过这组 CSS 滤镜再交给雨模糊、折射。',
  items: [
    { k: 'dContrast', label: '深色场景 对比度', min: 0, max: 3, step: 0.01 },
    { k: 'dSaturate', label: '深色场景 饱和度', min: 0, max: 3, step: 0.01 },
    { k: 'dBrightness', label: '深色场景 亮度', min: 0, max: 3, step: 0.01 },
    { k: 'contrast', label: '浅色场景 对比度', min: 0, max: 3, step: 0.01 },
    { k: 'saturate', label: '浅色场景 饱和度', min: 0, max: 3, step: 0.01 },
    { k: 'brightness', label: '浅色场景 亮度', min: 0, max: 3, step: 0.01 },
    { k: 'hz', label: '背景刷新上限', min: 1, max: 60, step: 1, unit: '次/秒' },
  ],
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const show = (v: FxValue): string =>
  Array.isArray(v) ? v.map((x) => String(+x.toFixed(3))).join(' / ') : typeof v === 'boolean' ? (v ? '开' : '关') : typeof v === 'number' ? String(+v.toFixed(3)) : v;

export function createTuner(ctx: TunerCtx): Tuner {
  const { mod } = ctx;
  const panel = el('section', 'g3-tune');
  panel.id = 'graph-tune';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '调参');
  panel.hidden = true;

  const head = el('header', 'g3-tune__top');
  head.append(el('h2', 'g3-tune__title', '调参'));
  const closeBtn = el('button', 'g3-tune__close');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', '关闭调参');
  closeBtn.textContent = '×';
  head.append(closeBtn);
  const body = el('div', 'g3-tune__body');
  panel.append(head, body);

  let saveTimer = 0;
  const save = (): void => {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => mod.savePrefs(), 250);
  };
  /** Re-read every control from the current state (after a reset, or a layer switch). */
  const refreshers: (() => void)[] = [];
  const refreshAll = (): void => refreshers.forEach((f) => f());

  // ---- 场景: layer mode and background as two-way switches
  const seg = (title: string, opts: [string, string][], get: () => string, set: (v: string) => void, def: string): HTMLElement => {
    const row = el('div', 'g3-tune__row');
    const h = el('div', 'g3-tune__head');
    h.append(el('span', 'g3-tune__label', title), el('span', 'g3-tune__def', `默认 ${opts.find((o) => o[0] === def)![1]}`));
    const box = el('div', 'g3-tune__seg');
    box.setAttribute('role', 'radiogroup');
    box.setAttribute('aria-label', title);
    const btns = opts.map(([v, label]) => {
      const b = el('button', 'g3-tune__segbtn', label);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.addEventListener('click', () => {
        set(v);
        refreshAll();
      });
      box.append(b);
      return [v, b] as const;
    });
    refreshers.push(() => btns.forEach(([v, b]) => b.setAttribute('aria-checked', String(get() === v))));
    row.append(h, box);
    return row;
  };
  const scene = el('fieldset', 'g3-tune__group g3-tune__group--scene');
  scene.append(el('legend', 'g3-tune__legend', '场景'));
  scene.append(
    seg('层次', [['front', '图谱在前'], ['back', '雨在前']], ctx.layer, (v) => ctx.setLayer(v as Layer), 'front'),
    seg('背景', [['photo', '星空'], ['plain', '纯色']], () => (ctx.photo() ? 'photo' : 'plain'), (v) => ctx.setPhoto(v === 'photo'), 'photo'),
  );
  body.append(scene);
  // ---- one control row: label + key, current value, default, then a slider per component (or a switch / select)
  let uid = 0;
  const row = (c: Ctl, knob: boolean): HTMLElement => {
    const get = (): FxValue => (knob ? mod.RAIN[c.k as Knob] : mod.fxValue(c.k));
    const def: FxValue = knob ? mod.RAIN_DEFAULTS[c.k as Knob] : mod.FX_DEFAULTS[c.k];
    const wrap = el('div', 'g3-tune__row');
    const h = el('div', 'g3-tune__head');
    const name = el('span', 'g3-tune__label', c.label);
    name.append(el('code', 'g3-tune__key', c.k));
    const out = el('output', 'g3-tune__val');
    const unit = c.unit ? ` ${c.unit}` : '';
    h.append(name, out, el('span', 'g3-tune__def', `默认 ${show(def)}${unit}`));
    wrap.append(h);
    if (c.note) wrap.append(el('p', 'g3-tune__note', c.note));
    const mark = (): void => {
      out.textContent = show(get()) + unit;
      wrap.classList.toggle('is-changed', !mod.sameValue(get(), def));
    };
    const set = (v: FxValue): void => {
      if (knob) {
        mod.RAIN[c.k as Knob] = v as number;
        ctx.knobsChanged();
      } else {
        mod.setFxPref(c.k, v);
        ctx.rain()?.setOption(c.k, v);
      }
      save();
      mark();
    };
    let sync: () => void;
    if (typeof def === 'boolean') {
      const lab = el('label', 'g3-tune__check');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.addEventListener('change', () => set(cb.checked));
      lab.append(cb, el('span', undefined, '开'));
      wrap.append(lab);
      sync = () => (cb.checked = get() === true);
    } else if (c.choices) {
      const sel = el('select', 'g3-tune__select');
      sel.setAttribute('aria-label', c.label);
      for (const [v, label] of Object.entries(c.choices)) {
        const o = el('option', undefined, label);
        o.value = v;
        sel.append(o);
      }
      sel.addEventListener('change', () => set(sel.value));
      wrap.append(sel);
      sync = () => (sel.value = String(get()));
    } else {
      const n = Array.isArray(def) ? def.length : 1;
      const inputs = Array.from({ length: n }, (_, i) => {
        const line = el('label', 'g3-tune__slider');
        const r = el('input');
        r.type = 'range';
        r.min = String(c.min);
        r.max = String(c.max);
        r.step = String(c.step);
        r.id = `g3t-${++uid}`;
        r.setAttribute('aria-label', c.parts ? `${c.label} ${c.parts[i]}` : c.label);
        if (c.parts) line.append(el('span', 'g3-tune__part', c.parts[i]));
        line.append(r);
        wrap.append(line);
        r.addEventListener('input', () => {
          const cur = get();
          if (Array.isArray(cur)) {
            const next = [...cur];
            next[i] = +r.value;
            set(next);
          } else set(+r.value);
        });
        return r;
      });
      sync = () => {
        const v = get();
        inputs.forEach((r, i) => (r.value = String(Array.isArray(v) ? v[i] : v)));
      };
    }
    refreshers.push(() => {
      sync();
      mark();
    });
    return wrap;
  };

  const group = (g: Group): HTMLElement => {
    const d = el('details', 'g3-tune__group');
    d.open = !!g.open;
    const sum = el('summary', 'g3-tune__legend', g.title);
    d.append(sum);
    if (g.note) d.append(el('p', 'g3-tune__note', g.note));
    if (g.backOnly) {
      const which = el('p', 'g3-tune__note');
      d.append(which);
      refreshers.push(() => {
        d.hidden = ctx.layer() !== 'back';
        which.textContent = `现在用的是${ctx.sceneDark() ? '深色' : '浅色'}场景那组（照片开着时总是深色场景）。`;
      });
    }
    for (const c of g.items) d.append(row(c, !!g.knob));
    return d;
  };
  scene.append(...SCENE_KNOBS.items.map((c) => row(c, true)));
  body.append(...FX_GROUPS.map(group), group(SNAPSHOT_KNOBS));
  // ---- footer: reset, copy a URL with ?rainopt= to send back
  const foot = el('footer', 'g3-tune__foot');
  const resetBtn = el('button', 'graph-btn g3-tune__btn', '重置为默认');
  resetBtn.type = 'button';
  const copyBtn = el('button', 'graph-btn g3-tune__btn g3-tune__btn--primary', '复制参数');
  copyBtn.type = 'button';
  const urlBox = el('input', 'g3-tune__url');
  urlBox.readOnly = true;
  urlBox.hidden = true;
  urlBox.setAttribute('aria-label', '参数链接');
  const msg = el('p', 'g3-tune__msg');
  msg.setAttribute('aria-live', 'polite');
  foot.append(resetBtn, copyBtn, urlBox, msg);
  panel.append(foot);

  const shareUrl = (): string => {
    const q = [`layer=${ctx.layer()}`, `bg=${ctx.photo() ? 'photo' : 'plain'}`];
    const s = mod.rainOptString();
    if (s) q.push(`rainopt=${s}`);
    return `${location.origin}${location.pathname}?${q.join('&')}`;
  };
  copyBtn.addEventListener('click', () => {
    const u = shareUrl();
    urlBox.value = u;
    urlBox.hidden = false;
    const fallback = (): void => {
      urlBox.focus();
      urlBox.select();
      msg.textContent = '浏览器不允许直接写剪贴板，链接已选中，按 ⌘C / Ctrl+C 复制。';
    };
    if (!navigator.clipboard?.writeText) return fallback();
    navigator.clipboard.writeText(u).then(() => {
      msg.textContent = '已复制。把链接发回来就行。';
    }, fallback);
  });
  resetBtn.addEventListener('click', () => {
    clearTimeout(saveTimer);
    mod.resetPrefs();
    const r = ctx.rain();
    if (r) for (const k of Object.keys(mod.FX_DEFAULTS)) r.setOption(k, mod.FX_DEFAULTS[k]);
    ctx.knobsChanged();
    ctx.setLayer('front');
    ctx.setPhoto(true);
    for (const k of ['layer', 'bg']) {
      mod.writeStore(`g3.${k}`, null);
      mod.setUrlParam(k, null);
    }
    urlBox.hidden = true;
    msg.textContent = '已恢复默认。';
    refreshAll();
  });

  // ---- open / close
  const setOpen = (open: boolean): void => {
    panel.hidden = !open;
    ctx.button?.setAttribute('aria-expanded', String(open));
    if (open) {
      refreshAll();
      closeBtn.focus({ preventScroll: true });
    }
  };
  closeBtn.addEventListener('click', () => {
    setOpen(false);
    ctx.button?.focus();
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    setOpen(false);
    ctx.button?.focus();
  });
  ctx.root.append(panel);

  return {
    element: panel,
    toggle: () => setOpen(panel.hidden),
    close: () => setOpen(false),
  };
}
