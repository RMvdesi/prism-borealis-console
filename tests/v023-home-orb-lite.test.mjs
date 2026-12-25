import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  sanitizeBorealisPrefs,
  patchStandaloneConfig,
  readStandaloneConfig,
} from '../standalone/config-store.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const readDlc = (rel) => fs.readFileSync(path.join(DLC_DIR, rel), 'utf8');

class MiniStyle {
  constructor() { this._m = new Map(); this.display = ''; }
  setProperty(k, v) { this._m.set(String(k), String(v)); if (k === 'display') this.display = String(v); }
  getPropertyValue(k) { return this._m.get(String(k)) || ''; }
  removeProperty(k) { this._m.delete(String(k)); if (k === 'display') this.display = ''; }
}

class MiniClassList {
  constructor(el) { this._el = el; }
  _set() { return new Set(String(this._el.className || '').split(/\s+/).filter(Boolean)); }
  _save(s) { const v = [...s].join(' '); this._el.className = v; this._el.attributes.set('class', v); }
  add(...xs) { const s = this._set(); for (const x of xs) if (x) s.add(x); this._save(s); }
  remove(...xs) { const s = this._set(); for (const x of xs) s.delete(x); this._save(s); }
  contains(x) { return this._set().has(x); }
}

function makeSimpleCtx2d(state) {
  const noop = () => {};
  const grad = { addColorStop: noop };
  const ctx = {
    save: noop, restore: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, quadraticCurveTo: noop, bezierCurveTo: noop,
    arc: noop, ellipse: noop, roundRect: noop, rect: noop,
    fill: noop, stroke: noop, clip: noop, clearRect: noop,
    translate: noop, rotate: noop, scale: noop, setTransform: noop,
    createRadialGradient: () => grad,
    createLinearGradient: () => grad,
  };
  Object.defineProperty(ctx, 'filter', {
    get() { return state.filterVal; },
    set(v) { state.filterSets += 1; state.filterVal = v; },
  });
  return ctx;
}

class MiniEl {
  constructor(tag, attrs = {}, cls = '') {
    this.nodeType = 1;
    this.tagName = String(tag || 'div').toUpperCase();
    this.id = attrs.id || '';
    this.className = cls || attrs.class || '';
    this.classList = new MiniClassList(this);
    this.attributes = new Map();
    if (this.className) this.attributes.set('class', this.className);
    for (const [k, v] of Object.entries(attrs)) if (k !== 'class') this.attributes.set(k, String(v));
    this.children = [];
    this.parentNode = null;
    this.parentElement = null;
    this.style = new MiniStyle();
    this.textContent = '';
    this.title = '';
    this.type = '';
    this.hidden = false;
    this.disabled = false;
    this.width = 240;
    this.height = 240;
    this.clientWidth = 240;
    this.clientHeight = 240;
    this._listeners = new Map();
    this._shadow = null;
    this.dataset = {};
    this._ctxState = null;
  }
  get firstChild() { return this.children[0] || null; }
  get isConnected() {
    let cur = this;
    while (cur) { if (cur._isDocRoot) return true; cur = cur.parentNode; }
    return false;
  }
  getAttribute(k) {
    if (k === 'id' && this.id) return this.id;
    if (k === 'class') return this.className || null;
    return this.attributes.has(k) ? this.attributes.get(k) : null;
  }
  hasAttribute(k) { return this.getAttribute(k) !== null; }
  setAttribute(k, v) {
    const s = String(v);
    if (k === 'id') this.id = s;
    if (k === 'class') this.className = s;
    this.attributes.set(k, s);
    this._onAttr?.(k, s);
  }
  removeAttribute(k) {
    if (k === 'id') this.id = '';
    if (k === 'class') this.className = '';
    this.attributes.delete(k);
    this._onAttr?.(k, null);
  }
  appendChild(ch) {
    if (!ch) return ch;
    ch.remove?.();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.push(ch);
    return ch;
  }
  append(...xs) { for (const x of xs) if (x && typeof x === 'object') this.appendChild(x); }
  replaceChildren(...xs) {
    for (const c of this.children) { c.parentNode = null; c.parentElement = null; }
    this.children = [];
    this.append(...xs);
  }
  insertBefore(ch, ref) {
    if (!ref) return this.appendChild(ch);
    const i = this.children.indexOf(ref);
    if (i < 0) return this.appendChild(ch);
    ch.remove?.();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.splice(i, 0, ch);
    return ch;
  }
  removeChild(ch) {
    const i = this.children.indexOf(ch);
    if (i >= 0) { this.children.splice(i, 1); ch.parentNode = null; ch.parentElement = null; }
    return ch;
  }
  remove() {
    if (!this.parentNode) return;
    const i = this.parentNode.children.indexOf(this);
    if (i >= 0) this.parentNode.children.splice(i, 1);
    this.parentNode = null;
    this.parentElement = null;
  }
  contains(other) {
    let cur = other;
    while (cur) { if (cur === this) return true; cur = cur.parentNode; }
    return false;
  }
  matches(sel) {
    return String(sel || '').split(',').map((s) => s.trim()).filter(Boolean).some((s) => {
      if (s.startsWith('#')) return this.id === s.slice(1);
      let rest = s;
      for (const m of rest.matchAll(/\[([^\]=]+)(?:="([^"]*)")?\]/g)) {
        const v = this.getAttribute(m[1]);
        if (m[2] === undefined) { if (v === null) return false; }
        else if (v !== m[2]) return false;
        rest = rest.replace(m[0], '');
      }
      for (const m of rest.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
        if (!this.classList.contains(m[1])) return false;
      }
      const tag = rest.replace(/\.[A-Za-z0-9_-]+/g, '').trim().toUpperCase();
      return !tag || tag === '*' || this.tagName === tag;
    });
  }
  closest(sel) {
    let cur = this;
    while (cur && cur.nodeType === 1) { if (cur.matches(sel)) return cur; cur = cur.parentElement; }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const ch of n.children) { if (ch.matches(sel)) out.push(ch); walk(ch); }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener(type, fn) {
    if (!this._listeners.has(type)) this._listeners.set(type, []);
    this._listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const a = this._listeners.get(type);
    if (!a) return;
    const i = a.indexOf(fn);
    if (i >= 0) a.splice(i, 1);
  }
  dispatchEvent(ev) {
    const list = [...(this._listeners.get(ev.type) || [])];
    for (const fn of list) fn(ev);
    return true;
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth || 160, height: this.clientHeight || 160, right: this.clientWidth || 160, bottom: this.clientHeight || 160 }; }
  getContext(type) {
    if (this._onGetContext) return this._onGetContext(type, this);
    if (type !== '2d') return null;
    if (!this._ctxState) this._ctxState = { filterSets: 0, filterVal: 'none', ctx: null };
    if (!this._ctxState.ctx) this._ctxState.ctx = makeSimpleCtx2d(this._ctxState);
    return this._ctxState.ctx;
  }
}

class MiniEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
    this.bubbles = Boolean(init.bubbles);
    this.target = init.target || null;
    this.currentTarget = null;
    this.defaultPrevented = false;
  }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() {}
}

function makeEnv(opts = {}) {
  const clock = { now: 100 };
  const ls = new Map();
  const winListeners = new Map();
  const docListeners = new Map();
  const moInstances = [];
  let rafSeq = 1;
  const rafs = new Map();
  let tSeq = 1;
  const timers = new Map();
  const webglCalls = [];
  const ctx2dStates = [];
  const velvetCalls = [];

  const html = new MiniEl('html');
  html._isDocRoot = true;
  html.lang = opts.lang || 'zh-CN';
  html._onAttr = (k) => {
    for (const mo of moInstances) {
      if (mo.target === html && (!mo.filter || mo.filter.includes(k))) {
        mo.cb([{ type: 'attributes', target: html, attributeName: k }]);
      }
    }
  };
  const head = new MiniEl('head');
  const body = new MiniEl('body');
  html.appendChild(head);
  html.appendChild(body);

  const mkEl = (tag) => {
    const el = new MiniEl(tag);
    if (el.tagName === 'CANVAS') {
      el._onGetContext = (type) => {
        if (String(type).includes('webgl')) {
          webglCalls.push(type);
          return opts.webglStub || null;
        }
        if (type === '2d') {
          if (!el._ctxState) {
            el._ctxState = { filterSets: 0, filterVal: 'none', ctx: null };
            el._ctxState.ctx = makeSimpleCtx2d(el._ctxState);
            ctx2dStates.push(el._ctxState);
          }
          return el._ctxState.ctx;
        }
        return null;
      };
    }
    return el;
  };

  const doc = {
    documentElement: html,
    head,
    body,
    hidden: false,
    visibilityState: 'visible',
    createElement: mkEl,
    createElementNS: (_ns, t) => mkEl(t),
    getElementById: (id) => html.querySelector(`#${id}`),
    querySelector: (sel) => html.querySelector(sel),
    querySelectorAll: (sel) => html.querySelectorAll(sel),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const a = docListeners.get(type);
      if (!a) return;
      const i = a.indexOf(fn);
      if (i >= 0) a.splice(i, 1);
    },
    dispatchEvent(ev) {
      for (const fn of [...(docListeners.get(ev.type) || [])]) fn(ev);
      return true;
    },
  };

  class MiniMO {
    constructor(cb) { this.cb = cb; this.target = null; this.filter = null; }
    observe(target, o = {}) { this.target = target; this.filter = o.attributeFilter || null; moInstances.push(this); }
    disconnect() { const i = moInstances.indexOf(this); if (i >= 0) moInstances.splice(i, 1); }
  }

  const win = {
    document: doc,
    devicePixelRatio: 2,
    innerWidth: 1280,
    innerHeight: 800,
    navigator: { language: opts.lang || 'zh-CN' },
    CustomEvent: MiniEvent,
    Event: MiniEvent,
    MutationObserver: MiniMO,
    localStorage: {
      getItem: (k) => (ls.has(k) ? ls.get(k) : null),
      setItem: (k, v) => { ls.set(k, String(v)); },
      removeItem: (k) => { ls.delete(k); },
    },
    performance: { now: () => clock.now },
    requestAnimationFrame: (fn) => { const id = rafSeq++; rafs.set(id, fn); return id; },
    cancelAnimationFrame: (id) => { rafs.delete(id); },
    setTimeout: (fn, ms) => { const id = tSeq++; timers.set(id, { fn, at: clock.now + (Number(ms) || 0) }); return id; },
    clearTimeout: (id) => { timers.delete(id); },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: (el) => ({ display: el?.style?.display || 'block' }),
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const a = winListeners.get(type);
      if (!a) return;
      const i = a.indexOf(fn);
      if (i >= 0) a.splice(i, 1);
    },
    dispatchEvent(ev) {
      for (const fn of [...(winListeners.get(ev.type) || [])]) fn(ev);
      return true;
    },
    __agPrismBorealisAssetBridge: {
      loadAssetObjectUrl: (assetPath) => {
        if (String(assetPath).includes('velvet_micro')) velvetCalls.push(assetPath);
        return Promise.resolve(`blob:mock/${assetPath}`);
      },
      getStats: () => ({ cached: 0, pending: 0 }),
    },
  };
  win.window = win;
  win.globalThis = win;

  const stepRaf = (dtMs = 16) => {
    clock.now += dtMs;
    const pending = [...rafs.entries()];
    rafs.clear();
    for (const [, fn] of pending) fn(clock.now);
  };
  const flushTimers = (upToMs = 5000) => {
    for (let k = 0; k < 40; k += 1) {
      const due = [...timers.entries()].filter(([, e]) => e.at <= clock.now + upToMs).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timers.delete(due[0]);
      if (due[1].at > clock.now) clock.now = due[1].at;
      due[1].fn();
    }
  };
  return {
    win, doc, html, head, body, ls, rafs, timers, clock, webglCalls, ctx2dStates, velvetCalls,
    ctx: vm.createContext(win), stepRaf, flushTimers,
  };
}

test('orb-lite: liquid2d and static use 0 WebGL2, 0 ctx.filter, support 4x4 palettes, 4 interactions, 0fps guards, and destroy', () => {
  const src = readDlc('borealis-home-orb-lite.js');
  assert.equal(/innerHTML/.test(src), false, 'borealis-home-orb-lite.js must have 0 innerHTML');
  assert.equal(/\.filter\s*=/.test(src), false, 'borealis-home-orb-lite.js must not assign ctx.filter');
  assert.equal(/webgl/i.test(src), false, 'borealis-home-orb-lite.js must not touch WebGL');
  assert.ok(Buffer.byteLength(src, 'utf8') <= 13800, 'borealis-home-orb-lite.js stays compact');

  const env = makeEnv();
  vm.runInContext(src, env.ctx, { filename: 'borealis-home-orb-lite.js' });
  const mod = env.win.__agPrismBorealisModules.homeOrbLite;
  assert.deepEqual([...mod.ORB_MODES], ['velvet3d', 'liquid2d', 'static']);
  assert.equal(mod.normalizeOrbMode('liquid2d'), 'liquid2d');
  assert.equal(mod.normalizeOrbMode('bad'), 'velvet3d');

  // liquid2d mode
  const canvas = env.doc.createElement('canvas');
  env.body.appendChild(canvas);
  let readyApi = null;
  const host = mod.createLiteOrbHost({
    orbCanvas: canvas, mode: 'liquid2d', studioId: 'terracotta', polarity: 'light', skinId: 'classic',
    onReady: (api) => { readyApi = api; },
  });
  assert.equal(readyApi, host);
  assert.equal(env.webglCalls.length, 0);
  assert.equal(env.ctx2dStates.every((s) => s.filterSets === 0), true);
  assert.equal(host.getSnapshot().glError, 0);
  assert.equal(host.getSnapshot().mode, 'liquid2d');

  // 4x4 studio x skin combinations
  for (const [st, pol] of [['terracotta', 'light'], ['lilac', 'light'], ['mint', 'light'], ['midnight', 'dark']]) {
    for (const sk of ['classic', 'aurora', 'mint_sky', 'amber_gold']) {
      host.setStudio(st, pol, true);
      host.setSkin(sk);
      assert.equal(host.getSkin(), sk);
    }
  }

  // 4 interactions: gaze, click expression cycle, typing beat + wake, whip
  host.setExternalLookTarget(0.8, -0.4);
  const exprs = new Set();
  for (let i = 0; i < 4; i += 1) {
    canvas.dispatchEvent(new MiniEvent('pointerdown', { target: canvas }));
    exprs.add(host.getSnapshot().expression);
  }
  assert.ok(exprs.size >= 2, `click must cycle playful expressions, got ${[...exprs]}`);
  host.setAiMode('wake');
  host.triggerTypingBeat();
  assert.equal(host.getSnapshot().aiMode, 'wake');
  host.triggerWhip({ dir: 1 });
  env.stepRaf(20);
  assert.ok(host.getDrawCount() > 1);

  // 0fps guards: win-blur, doc.hidden, suspended, reduced, perf=performance|eco
  for (const [setup, reset] of [
    [() => env.html.setAttribute('data-ag-cs-win-blur', '1'), () => env.html.removeAttribute('data-ag-cs-win-blur')],
    [() => { env.doc.hidden = true; }, () => { env.doc.hidden = false; }],
    [() => host.setSuspended(true), () => host.setSuspended(false)],
    [() => host.setReducedMotion(true), () => host.setReducedMotion(false)],
    [() => env.html.setAttribute('data-ag-cs-perf-mode', 'performance'), () => env.html.removeAttribute('data-ag-cs-perf-mode')],
    [() => env.html.setAttribute('data-ag-cs-perf-mode', 'eco'), () => env.html.removeAttribute('data-ag-cs-perf-mode')],
  ]) {
    setup();
    env.stepRaf(32);
    assert.equal(env.rafs.size, 0, 'lite orb must stop rAF under 0fps guard');
    reset();
  }

  // static mode (Pure Fluid): eyeless gentle morph throttled to >=42ms, 0fps under freeze guards
  host.setMode('static');
  assert.equal(host.getMode(), 'static');
  assert.ok(env.rafs.size > 0, 'static Pure Fluid should breathe gently when unfrozen');
  const dr0 = host.getDrawCount();
  env.stepRaf(16);
  const dr1 = host.getDrawCount();
  env.stepRaf(16);
  env.stepRaf(16);
  assert.equal(host.getDrawCount(), dr1, 'static Pure Fluid must skip sub-42ms frames');
  env.stepRaf(16);
  assert.equal(host.getDrawCount(), dr1 + 1, 'static Pure Fluid must paint once >=42ms elapsed');
  assert.ok(dr1 >= dr0, 'static Pure Fluid advances drawCount on throttled cadence');
  for (const [setup, reset] of [
    [() => env.html.setAttribute('data-ag-cs-win-blur', '1'), () => env.html.removeAttribute('data-ag-cs-win-blur')],
    [() => { env.doc.hidden = true; }, () => { env.doc.hidden = false; }],
    [() => host.setSuspended(true), () => host.setSuspended(false)],
    [() => host.setReducedMotion(true), () => host.setReducedMotion(false)],
    [() => env.html.setAttribute('data-ag-cs-perf-mode', 'performance'), () => env.html.removeAttribute('data-ag-cs-perf-mode')],
    [() => env.html.setAttribute('data-ag-cs-perf-mode', 'eco'), () => env.html.removeAttribute('data-ag-cs-perf-mode')],
  ]) {
    setup();
    env.stepRaf(48);
    assert.equal(env.rafs.size, 0, 'static Pure Fluid must stop rAF under 0fps guard');
    reset();
  }
  assert.equal(env.webglCalls.length, 0);
  host.destroy();
  assert.equal(env.rafs.size, 0);

  // Fresh static mount draws once, schedules throttled breathing rAF, freezes to 0fps under win-blur, and cleans up on destroy
  const c2 = env.doc.createElement('canvas');
  env.body.appendChild(c2);
  const stHost = mod.createLiteOrbHost({ orbCanvas: c2, mode: 'static', studioId: 'midnight', polarity: 'dark', skinId: 'aurora' });
  assert.equal(stHost.getSnapshot().drawCount, 1);
  assert.equal(env.rafs.size, 1);
  assert.equal(env.webglCalls.length, 0);
  env.html.setAttribute('data-ag-cs-win-blur', '1');
  env.stepRaf(48);
  assert.equal(env.rafs.size, 0);
  env.html.removeAttribute('data-ag-cs-win-blur');
  stHost.destroy();
  assert.equal(env.rafs.size, 0);
});

test('home-stage: non-velvet3d skips warmV 2K velvet preload and 0 WebGL2; setOrbMode hot-switches and listens to events', () => {
  const env = makeEnv({
    webglStub: { getParameter: () => '', isContextLost: () => false },
  });
  const home = env.doc.createElement('div');
  home.className = 'agy-home';
  env.body.appendChild(home);

  const v7Calls = [];
  env.win.__agPrismBorealisOrbEngine = {
    createBorealisOrbHost: (opts) => {
      v7Calls.push(opts);
      const api = {
        setSkin() {}, getSkin: () => 'classic', setBgHex() {}, setRimTint() {}, setWhipTintRgb() {},
        setAiMode() {}, setExternalLookTarget() {}, setExpression() {}, triggerWhip() {}, triggerPropBump() {},
        glanceAt() {}, resetOrientation() {}, playAction() {}, setSuspended() {}, setReducedMotion() {},
        isSuspended: () => false, isReady: () => true, getDrawCount: () => 1,
        getSnapshot: () => ({ glError: 0 }), destroy() { api._destroyed = true; },
      };
      opts.onReady?.(api);
      return api;
    },
  };

  vm.runInContext(readDlc('borealis-home-popovers.js'), env.ctx, { filename: 'borealis-home-popovers.js' });
  vm.runInContext(readDlc('borealis-home-theater.js'), env.ctx, { filename: 'borealis-home-theater.js' });
  vm.runInContext(readDlc('borealis-home-living.js'), env.ctx, { filename: 'borealis-home-living.js' });
  vm.runInContext(readDlc('borealis-home-orb-lite.js'), env.ctx, { filename: 'borealis-home-orb-lite.js' });
  vm.runInContext(readDlc('borealis-home-stage.js'), env.ctx, { filename: 'borealis-home-stage.js' });

  const persisted = [];
  const stage = env.win.__agPrismBorealisModules.homeStage.createHomeStageController(env.doc, {
    initialOrbMode: 'liquid2d',
    onOrbModeSelected: (m) => persisted.push(m),
  });
  stage.setPolarity('dark');
  stage.setPreset('deep_night');
  stage.syncVisibility();
  env.flushTimers(2000);
  env.stepRaf(20);

  assert.equal(env.html.getAttribute('data-ag-borealis-orb-mode'), 'liquid2d');
  assert.equal(env.velvetCalls.length, 0, 'liquid2d must skip velvet_micro_2k preload');
  assert.equal(env.webglCalls.length, 0, 'liquid2d must not create WebGL2 context');
  assert.equal(v7Calls.length, 0);
  const dbg1 = stage.getDebugState();
  assert.equal(dbg1.orbMode, 'liquid2d');
  assert.equal(dbg1.orb.engine, 'lite-liquid-2d');
  assert.equal(dbg1.orb.webgl2, false);

  // Hot-switch liquid2d -> static
  assert.equal(stage.setOrbMode('static'), 'static');
  assert.equal(env.html.getAttribute('data-ag-borealis-orb-mode'), 'static');
  assert.equal(stage.getDebugState().orb.engine, 'lite-static-2d');
  assert.equal(stage.getDebugState().orb.webgl2, false);
  assert.equal(persisted[0], 'static');

  // External ag-br:orb-mode-change switches static -> velvet3d (loads v7 once)
  env.win.dispatchEvent(new MiniEvent('ag-br:orb-mode-change', { detail: { orbMode: 'velvet3d' } }));
  assert.equal(stage.getDebugState().orbMode, 'velvet3d');
  assert.equal(stage.getDebugState().orb.engine, 'v7-verbatim');
  assert.equal(stage.getDebugState().orb.webgl2, true);
  assert.equal(v7Calls.length, 1);

  // Switching back to liquid2d releases v7 without loop
  assert.equal(stage.setOrbMode('liquid2d', { persist: false }), 'liquid2d');
  assert.equal(stage.getDebugState().orb.engine, 'lite-liquid-2d');
  stage.destroy();
});

test('quick-settings and dock-themes-slot: bidirectional orbMode sync, zh/en labels, pure ASCII CSS, 0 :has(', () => {
  const qsSrc = readDlc('borealis-quick-settings.js');
  const dkSrc = readDlc('borealis-dock-themes-slot.js');
  assert.equal(/innerHTML/.test(qsSrc), false);
  assert.equal(/innerHTML/.test(dkSrc), false);
  assert.equal(/:has\s*\(/i.test(qsSrc), false);
  assert.equal(/:has\s*\(/i.test(dkSrc), false);

  const env = makeEnv({ lang: 'zh-CN' });
  env.html.setAttribute('data-ag-theme-id', 'borealis');
  env.html.setAttribute('data-ag-borealis-polarity', 'dark');
  env.html.setAttribute('data-ag-borealis-preset', 'deep_night');
  env.html.setAttribute('data-ag-borealis-orb-mode', 'velvet3d');
  const trig = env.doc.createElement('button');
  trig.setAttribute('data-testid', 'settings-button');
  env.body.appendChild(trig);
  const slot = env.doc.createElement('div');
  env.body.appendChild(slot);

  const savedPrefs = [];
  env.win.__agPrismThemePackSetPref = (_id, p) => savedPrefs.push(p);
  vm.runInContext(qsSrc, env.ctx, { filename: 'borealis-quick-settings.js' });
  vm.runInContext(dkSrc, env.ctx, { filename: 'borealis-dock-themes-slot.js' });
  env.win.__agPrismBorealisModules.patchBorealisPrefs = (p) => { savedPrefs.push(p); return true; };

  const qs = env.win.__agPrismBorealisModules.createQuickSettingsController(env.doc, {
    getPolarity: () => 'dark',
    persistSettingBatch: () => true,
  });
  qs.sync('dark', { borealisHomePreset: 'deep_night', themePrefs: { borealis: { orbMode: 'velvet3d' } } });
  env.doc.dispatchEvent(new MiniEvent('click', { target: trig }));
  const slotApi = env.win.__agPrismThemeDockSlots.borealis;
  slotApi.mount(slot, {
    config: { borealisHomePreset: 'deep_night', themePrefs: { borealis: { orbMode: 'velvet3d' } } },
    savePref: (p) => savedPrefs.push(p),
  });

  // Dock clicks liquid2d -> QS reflects liquid2d
  const dockLiq = slot.querySelector('[data-testid="borealis-dock-orb-mode-liquid2d"]');
  assert.ok(dockLiq);
  dockLiq.dispatchEvent(new MiniEvent('click', { target: dockLiq }));
  assert.equal(slotApi.getDebugState().slots[0].orbMode, 'liquid2d');
  assert.equal(env.html.getAttribute('data-ag-borealis-orb-mode'), 'liquid2d');
  assert.equal(qs.getDebugState().orbMode, 'liquid2d');
  assert.ok(savedPrefs.some((p) => p?.orbMode === 'liquid2d'));

  // QuickSettings clicks static -> Dock reflects static
  const qsStatic = env.doc.querySelector('[data-testid="borealis-qs-orb-mode-static"]');
  assert.ok(qsStatic);
  qsStatic.dispatchEvent(new MiniEvent('click', { target: qsStatic }));
  assert.equal(qs.getDebugState().orbMode, 'static');
  assert.equal(slotApi.getDebugState().slots[0].orbMode, 'static');
  assert.equal(env.html.getAttribute('data-ag-borealis-orb-mode'), 'static');

  // Verify bilingual Chinese/English labels present (3rd tier: Pure Fluid / 纯色流体, underlying value stays 'static')
  const stageSrc = readDlc('borealis-home-stage.js');
  assert.ok(qsSrc.includes('\u4e1d\u7ed2 3D') && qsSrc.includes('\u8f7b\u76c8\u7eaf\u8272') && qsSrc.includes('\u7eaf\u8272\u6d41\u4f53'));
  assert.ok(qsSrc.includes('Velvet 3D') && qsSrc.includes('Living 2D') && qsSrc.includes('Pure Fluid'));
  assert.ok(dkSrc.includes('\u4e1d\u7ed2 3D') && dkSrc.includes('\u8f7b\u76c8\u7eaf\u8272') && dkSrc.includes('\u7eaf\u8272\u6d41\u4f53'));
  assert.ok(dkSrc.includes('Velvet 3D') && dkSrc.includes('Living 2D') && dkSrc.includes('Pure Fluid'));
  assert.ok(stageSrc.includes('\u7eaf\u8272\u6d41\u4f53\u914d\u8272'), 'home-stage skin subtitle must use 纯色流体配色');
  assert.equal(stageSrc.includes('\u7d20\u70e7\u74f7\u73e0\u914d\u8272'), false);
  assert.equal(qsSrc.includes('\u6781\u7b80\u9759\u6b62'), false);
  assert.equal(dkSrc.includes('\u6781\u7b80\u9759\u6b62'), false);

  qs.destroy();
  slotApi.unmount(slot);
});

test('client and standalone: 8-key orbMode whitelist persistence, hydration, API exposure, and proto-pollution defense', () => {
  // config-store.mjs
  assert.deepEqual(sanitizeBorealisPrefs({ orbMode: 'velvet3d' }), { orbMode: 'velvet3d' });
  assert.deepEqual(sanitizeBorealisPrefs({ orbMode: 'liquid2d' }), { orbMode: 'liquid2d' });
  assert.deepEqual(sanitizeBorealisPrefs({ orbMode: 'static' }), { orbMode: 'static' });
  assert.deepEqual(sanitizeBorealisPrefs({ orbMode: 'invalid' }), {});
  assert.deepEqual(sanitizeBorealisPrefs(Object.create({ orbMode: 'liquid2d' })), {});
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'br-orb-cfg-'));
  try {
    const cfgPath = path.join(tmpDir, 'config.json');
    patchStandaloneConfig({ themePrefs: { borealis: { orbMode: 'liquid2d', orbSkin: 'aurora' } } }, cfgPath);
    assert.equal(readStandaloneConfig(cfgPath).themePrefs.borealis.orbMode, 'liquid2d');
    patchStandaloneConfig({ themePrefs: { borealis: { orbMode: 'bogus' } } }, cfgPath);
    assert.equal(readStandaloneConfig(cfgPath).themePrefs.borealis.orbMode, 'liquid2d');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // borealis-client.js
  const env = makeEnv();
  const hCalls = [];
  const prefCalls = [];
  let stageOpts = null;
  env.win.__agPrismThemePackSetPref = (tid, p) => prefCalls.push([tid, p]);
  env.win.__agPrismBorealisModules = {
    homeStage: {
      createHomeStageController: (_doc, opts) => {
        stageOpts = opts;
        return {
          setOrbMode: (m, o) => { hCalls.push([m, Boolean(o?.persist)]); return true; },
          setPolarity() {}, setPreset() {}, syncVisibility() {}, destroy() {},
        };
      },
    },
  };
  vm.runInContext(readDlc('borealis-client.js'), env.ctx, { filename: 'borealis-client.js' });
  env.win.__agPrismBorealis.sync({ cssText: 'a{}', themePrefs: { borealis: { orbMode: 'liquid2d' } } });
  assert.equal(env.ls.get('borealis:v4:orb-mode'), 'liquid2d');
  assert.equal(env.html.getAttribute('data-ag-borealis-orb-mode'), 'liquid2d');
  assert.equal(stageOpts.initialOrbMode, 'liquid2d');
  assert.equal(hCalls[0][0], 'liquid2d');
  assert.equal(hCalls[0][1], false);
  stageOpts.onOrbModeSelected('static');
  assert.equal(prefCalls[0][1].orbMode, 'static');
  assert.equal(env.win.__agPrismBorealis.setOrbMode('static', { persist: true }), true);
  assert.equal(hCalls[1][0], 'static');
  assert.equal(hCalls[1][1], true);
  env.win.__agPrismBorealis.sync({ cssText: 'a{}', themePrefs: { borealis: { orbMode: 'evil' } } });
  assert.equal(env.html.getAttribute('data-ag-borealis-orb-mode'), 'liquid2d');
  assert.equal(env.ls.get('borealis:v4:orb-mode'), 'liquid2d');

  // standalone-shim.js
  const sEnv = makeEnv();
  sEnv.win.__agBrStandaloneInit = {
    config: { themePrefs: { borealis: { orbMode: 'liquid2d' } } },
    updateStatus: { currentVersion: '0.2.2' },
  };
  vm.runInContext(readDlc('../standalone/standalone-shim.js'), sEnv.ctx, { filename: 'standalone-shim.js' });
  assert.equal(sEnv.win.__agBorealisStandalone.getState().config.themePrefs.borealis.orbMode, 'liquid2d');
  assert.equal(sEnv.html.getAttribute('data-ag-borealis-orb-mode'), 'liquid2d');
  sEnv.win.__agBorealisStandalone.syncConfig({ themePrefs: { borealis: { orbMode: 'bad' } } });
  assert.equal(sEnv.win.__agBorealisStandalone.getState().config.themePrefs.borealis.orbMode, 'liquid2d');
  sEnv.win.__agBorealisStandalone.syncConfig({ themePrefs: { borealis: Object.create({ orbMode: 'velvet3d' }) } });
  assert.equal(sEnv.win.__agBorealisStandalone.getState().config.themePrefs.borealis.orbMode, 'liquid2d');
  sEnv.win.__agBorealisStandalone.syncConfig({ themePrefs: { borealis: { orbMode: 'static' } } });
  assert.equal(sEnv.html.getAttribute('data-ag-borealis-orb-mode'), 'static');
  sEnv.win.__agBorealisStandalone.destroy();
});

test('home-stage AB() prefix regression: home-ready, focusin/focusout focused attr, battery eco reclaim, zero trailing-hyphen attrs', () => {
  const assertNoDirtyAttrs = (rootEl, phase) => {
    const walk = (node) => {
      for (const k of node.attributes.keys()) {
        assert.equal(/^data-ag-[a-z-]*-$/.test(k), false, `dirty trailing-hyphen attr "${k}" found on <${node.tagName}> at ${phase}`);
      }
      for (const ch of node.children) walk(ch);
    };
    walk(rootEl);
  };

  const runScenario = (batteryVal) => {
    const env = makeEnv({
      webglStub: { getParameter: () => '', isContextLost: () => false },
    });
    env.html.setAttribute('data-ag-theme-id', 'borealis');
    env.html.setAttribute('data-ag-borealis-polarity', 'dark');
    env.html.setAttribute('data-ag-borealis-preset', 'deep_night');
    env.html.setAttribute('data-ag-borealis-motion', 'ultra');
    env.html.setAttribute('data-ag-cs-perf-mode', 'quality');
    env.html.setAttribute('data-ag-br-battery', batteryVal);
    env.html.setAttribute('data-ag-cs-battery', 'off');
    env.doc.hidden = false;

    const home = env.doc.createElement('div');
    home.className = 'agy-home';
    const outer = env.doc.createElement('div');
    const inner = env.doc.createElement('div');
    const ib = env.doc.createElement('div');
    ib.setAttribute('data-testid', 'agent-input-box');
    const sc = env.doc.createElement('div');
    sc.className = 'surface-composer';
    const card = env.doc.createElement('div');
    card.className = 'surface-composer-card';
    const ed = env.doc.createElement('div');
    ed.setAttribute('contenteditable', 'true');
    card.appendChild(ed);
    sc.appendChild(card);
    ib.appendChild(sc);
    inner.appendChild(ib);
    outer.appendChild(inner);
    home.appendChild(outer);
    env.body.appendChild(home);

    vm.runInContext(readDlc('borealis-home-popovers.js'), env.ctx, { filename: 'borealis-home-popovers.js' });
    vm.runInContext(readDlc('borealis-home-theater.js'), env.ctx, { filename: 'borealis-home-theater.js' });
    vm.runInContext(readDlc('borealis-home-living.js'), env.ctx, { filename: 'borealis-home-living.js' });
    vm.runInContext(readDlc('borealis-home-orb-lite.js'), env.ctx, { filename: 'borealis-home-orb-lite.js' });
    vm.runInContext(readDlc('borealis-home-stage.js'), env.ctx, { filename: 'borealis-home-stage.js' });

    const stage = env.win.__agPrismBorealisModules.homeStage.createHomeStageController(env.doc, { initialOrbMode: 'liquid2d' });
    stage.syncVisibility();
    env.flushTimers(2000);
    env.stepRaf(20);

    // 1. home-ready must be set on .agy-home (fixes invisible composer regression)
    assert.equal(home.getAttribute('data-ag-br-home-ready'), '1', `battery=${batteryVal}: missing data-ag-br-home-ready`);
    assertNoDirtyAttrs(env.html, `mount/${batteryVal}`);

    // 2. focusin sets data-ag-br-focused="1" and focusout clears it without touching home-ready
    home.dispatchEvent(new MiniEvent('focusin', { target: ed }));
    assert.equal(ib.getAttribute('data-ag-br-focused'), '1');
    assert.equal(ib.getAttribute('data-ag-borealis-focused'), '1');
    assert.equal(card.getAttribute('data-ag-br-focused'), '1');
    assert.equal(sc.getAttribute('data-ag-br-focused'), '1');
    assert.equal(home.getAttribute('data-ag-br-home-ready'), '1');
    assertNoDirtyAttrs(env.html, `focusin/${batteryVal}`);

    home.dispatchEvent(new MiniEvent('focusout', { target: ed, relatedTarget: null }));
    assert.equal(ib.getAttribute('data-ag-br-focused'), null);
    assert.equal(ib.getAttribute('data-ag-borealis-focused'), null);
    assert.equal(card.getAttribute('data-ag-br-focused'), null);
    assert.equal(sc.getAttribute('data-ag-br-focused'), null);
    assert.equal(home.getAttribute('data-ag-br-home-ready'), '1');
    assertNoDirtyAttrs(env.html, `focusout/${batteryVal}`);

    // 3. Leaving Home checks isBat() via sVF eco reclaim (8s vs 60s)
    home.remove();
    stage.syncVisibility();
    env.flushTimers(8500);
    const freedAt8s = stage.getDebugState().vramFreed;
    stage.destroy();
    return freedAt8s;
  };

  assert.equal(runScenario('on'), true, 'data-ag-br-battery="on" must trigger 8s eco VRAM reclaim');
  assert.equal(runScenario('off'), false, 'data-ag-br-battery="off" must wait 60s before VRAM reclaim');
});
