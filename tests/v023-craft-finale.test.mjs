import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const readDlc = (rel) => fs.readFileSync(path.join(DLC_DIR, rel), 'utf8');

class MiniStyle {
  constructor() {
    this._m = new Map();
    this.display = '';
    this.pointerEvents = '';
    this.marginRight = '';
    this.verticalAlign = '';
  }
  setProperty(k, v) { this._m.set(String(k), String(v)); }
  getPropertyValue(k) { return this._m.get(String(k)) || ''; }
  removeProperty(k) { this._m.delete(String(k)); }
}

class MiniClassList {
  constructor(el) { this._el = el; }
  _set() { return new Set(String(this._el.className || '').split(/\s+/).filter(Boolean)); }
  _save(s) { const v = [...s].join(' '); this._el.className = v; this._el.attributes.set('class', v); }
  add(...xs) { const s = this._set(); for (const x of xs) if (x) s.add(x); this._save(s); }
  remove(...xs) { const s = this._set(); for (const x of xs) s.delete(x); this._save(s); }
  contains(x) { return this._set().has(x); }
}

function splitTop(str, sep) {
  const out = []; let cur = ''; let depth = 0;
  for (const ch of String(str || '')) {
    if (ch === '[' || ch === '(') depth += 1;
    else if (ch === ']' || ch === ')') depth -= 1;
    if (ch === sep && depth === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function matchAtom(el, raw) {
  if (!el || el.nodeType !== 1 || !raw) return false;
  let rest = raw.trim();
  const nots = [...rest.matchAll(/:not\(([^)]+)\)/g)];
  for (const m of nots) {
    if (matchList(el, m[1])) return false;
    rest = rest.replace(m[0], '');
  }
  for (const m of rest.matchAll(/\[([^\]=^*$|~]+)(?:(\^=|\*=|\$=|=)"([^"]*)")?\]/g)) {
    const val = el.getAttribute(m[1]);
    if (!m[2]) { if (val === null) return false; }
    else if (m[2] === '=') { if (val !== m[3]) return false; }
    else if (m[2] === '^=') { if (!val || !val.startsWith(m[3])) return false; }
    else if (m[2] === '*=') { if (!val || !val.includes(m[3])) return false; }
    else if (m[2] === '$=') { if (!val || !val.endsWith(m[3])) return false; }
    rest = rest.replace(m[0], '');
  }
  for (const m of rest.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
    if (!el.classList.contains(m[1])) return false;
  }
  rest = rest.replace(/\.[A-Za-z0-9_-]+/g, '');
  const idm = rest.match(/#([A-Za-z0-9_-]+)/);
  if (idm) { if (el.id !== idm[1]) return false; rest = rest.replace(idm[0], ''); }
  const tag = rest.trim().toUpperCase();
  if (tag && tag !== '*' && el.tagName !== tag) return false;
  return true;
}

function matchComplex(el, sel) {
  const segs = splitTop(sel, ' ');
  if (!segs.length || !matchAtom(el, segs[segs.length - 1])) return false;
  let cur = el.parentElement;
  for (let i = segs.length - 2; i >= 0; i -= 1) {
    let found = false;
    while (cur && cur.nodeType === 1) {
      if (matchAtom(cur, segs[i])) { found = true; cur = cur.parentElement; break; }
      cur = cur.parentElement;
    }
    if (!found) return false;
  }
  return true;
}

function matchList(el, selectorList) {
  for (const part of splitTop(selectorList, ',')) {
    if (matchComplex(el, part)) return true;
  }
  return false;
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
    this.hidden = false;
    this.clientWidth = 0;
  }
  get childElementCount() { return this.children.length; }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return i >= 0 ? (this.parentNode.children[i + 1] || null) : null;
  }
  get nextElementSibling() { return this.nextSibling; }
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
  hasAttribute(k) {
    if (k === 'id') return Boolean(this.id);
    if (k === 'class') return Boolean(this.className);
    return this.attributes.has(k);
  }
  setAttribute(k, v) {
    const s = String(v);
    if (k === 'id') this.id = s;
    if (k === 'class') this.className = s;
    this.attributes.set(k, s);
  }
  removeAttribute(k) {
    if (k === 'id') this.id = '';
    if (k === 'class') this.className = '';
    this.attributes.delete(k);
  }
  appendChild(ch) {
    if (!ch) return ch;
    ch.remove?.();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.push(ch);
    return ch;
  }
  insertBefore(ch, ref) {
    if (!ref) return this.appendChild(ch);
    const i = this.children.indexOf(ref);
    if (i < 0) return this.appendChild(ch);
    ch.remove();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.splice(i, 0, ch);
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
  matches(sel) { return matchList(this, sel); }
  closest(sel) {
    let cur = this;
    while (cur && cur.nodeType === 1) { if (matchList(cur, sel)) return cur; cur = cur.parentElement; }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const ch of n.children) { if (matchList(ch, sel)) out.push(ch); walk(ch); }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth || 16, height: 16, right: this.clientWidth || 16, bottom: 16 }; }
}

function makeDoc() {
  const html = new MiniEl('html');
  html._isDocRoot = true;
  const head = new MiniEl('head');
  const body = new MiniEl('body');
  html.appendChild(head);
  html.appendChild(body);
  return {
    documentElement: html,
    head,
    body,
    hidden: false,
    visibilityState: 'visible',
    createElement: (t) => new MiniEl(t),
    createElementNS: (_ns, t) => new MiniEl(t),
    getElementById: (id) => html.querySelector(`#${id}`),
    querySelector: (sel) => html.querySelector(sel),
    querySelectorAll: (sel) => html.querySelectorAll(sel),
    addEventListener() {},
    removeEventListener() {},
  };
}

function makeRuntime(doc, clock) {
  let tid = 1;
  const timers = new Map();
  let rafSeq = 1;
  const rafs = new Map();
  const win = {
    document: doc,
    performance: { now: () => clock.now },
    getComputedStyle: (el) => ({ display: el?.style?.display || 'flex' }),
    setTimeout(fn, ms) { const id = tid++; timers.set(id, { fn, at: clock.now + (Number(ms) || 0) }); return id; },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn) { const id = rafSeq++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: false }),
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: undefined,
  };
  win.window = win;
  win.globalThis = win;
  const flushTimers = (upToMs) => {
    while (true) {
      const due = [...timers.entries()].filter(([, e]) => e.at <= upToMs).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timers.delete(due[0]);
      clock.now = due[1].at;
      due[1].fn();
    }
  };
  return { win, ctx: vm.createContext(win), timers, flushTimers };
}

function maxWaveAmp(d) {
  const ys = [...String(d || '').matchAll(/,(-?\d+(?:\.\d+)?)/g)].map((m) => Math.abs(Number(m[1]) - 3.5));
  return ys.length ? Math.max(...ys) : 0;
}

test('finale: zen decaying wavy enter 460ms, exit 480ms flatten+fade to 0fps, mid-exit re-ignite, win-blur instant reset', () => {
  const clock = { now: 0 };
  const doc = makeDoc();
  const { win, ctx } = makeRuntime(doc, clock);
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });

  const sgSrc = readDlc('borealis-swarm-glyphs.js');
  assert.ok(sgSrc.includes('u*(w/54)*(1-0.16*u)-tSec*0.36'), 'zenWavyPath must lock B-tier pace (lambda=54px, 0.36Hz)');

  const sm = win.__agPrismBorealisModules.stepMorph;
  const rail = new MiniEl('div', {}, 'v4-wavy-rail');
  rail.clientWidth = 260;
  const svg = new MiniEl('svg');
  const act = new MiniEl('path');
  const trk = new MiniEl('path');
  svg.appendChild(trk);
  svg.appendChild(act);
  rail.appendChild(svg);
  doc.body.appendChild(rail);

  assert.equal(sm.registerWavy('zw', rail, svg, act, trk, doc), true);
  assert.equal(rail.getAttribute('data-active'), 'true');
  const ampAt0 = maxWaveAmp(act.getAttribute('d'));
  assert.ok(ampAt0 < 0.05, `initial frame must start nearly flat line, got ${ampAt0}`);

  // Rise through 460ms enter window
  for (const dt of [80, 80, 80, 80, 80, 80]) { clock.now += dt; sm.stepFrame(clock.now); }
  const fullD = act.getAttribute('d');
  const ys = [...fullD.matchAll(/,(-?\d+(?:\.\d+)?)/g)].map((m) => Math.abs(Number(m[1]) - 3.5));
  const nearPeak = Math.max(...ys.slice(0, Math.floor(ys.length / 2)));
  const farPeak = Math.max(...ys.slice(Math.floor(ys.length * 0.7)));
  assert.ok(nearPeak > 0.8 && nearPeak > farPeak * 1.4, `zen wave must decay left->right: near=${nearPeak} far=${farPeak}`);

  // Trigger exitWavy -> sets exiting phase, flattens over 320ms, finishes at 480ms
  let exited = 0;
  assert.equal(sm.exitWavy('zw', () => { exited += 1; }), true);
  assert.equal(rail.getAttribute('data-wavy-phase'), 'exiting');
  assert.equal(rail.getAttribute('data-active'), 'false');

  // Mid-exit re-ignite cancels exit smoothly
  clock.now += 80; sm.stepFrame(clock.now);
  assert.equal(sm.registerWavy('zw', rail, svg, act, trk, doc), true);
  assert.equal(rail.getAttribute('data-wavy-phase'), null);
  assert.equal(rail.getAttribute('data-active'), 'true');
  assert.equal(exited, 0);

  // Full exit -> settles flat and drops to 0fps
  assert.equal(sm.exitWavy('zw', () => { exited += 1; }), true);
  for (let i = 0; i < 8; i += 1) { clock.now += 75; sm.stepFrame(clock.now); }
  assert.equal(exited, 1, 'exitWavy must invoke onDone after 480ms');
  assert.equal(sm.getDebugState(doc).wavyCount, 0);
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);

  // Re-register then win-blur flushes instantly to 0fps
  sm.registerWavy('zw', rail, svg, act, trk, doc);
  sm.exitWavy('zw');
  doc.documentElement.setAttribute('data-ag-cs-win-blur', '1');
  sm.syncMotion();
  sm.stepFrame(clock.now + 50);
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  sm.destroy();
});

test('finale: dual-track worked-for-collapsible stays alive with finished inner trigger, hands off wavy rail, and triggers 0.65s anneal across 4 channels', () => {
  const wsCss = readDlc('borealis-styles-workspace.css');
  const moCss = readDlc('borealis-styles-motion.css');
  assert.ok(wsCss.includes('transition:color .65s'), 'workspace.css must cool think-prefix-wrap over .65s');
  assert.ok(wsCss.includes('ag-br-anneal-settle'), 'workspace.css must define ag-br-anneal-settle');
  assert.ok(wsCss.includes('[data-wavy-phase="exiting"]'), 'workspace.css must style exiting wavy rail');
  assert.ok(moCss.includes('.65s'), 'motion.css must apply .65s sculpt cooldown');
  assert.ok(moCss.includes('ag-br-swarm-glyph-wrap'), 'motion.css must cover Swarm anneal wrapper');

  const clock = { now: 0 };
  const doc = makeDoc();
  const { win, ctx, flushTimers } = makeRuntime(doc, clock);
  vm.runInContext(readDlc('borealis-user-profile.js'), ctx, { filename: 'borealis-user-profile.js' });
  vm.runInContext(readDlc('engines/borealis-kit-status.bundle.js'), ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });
  vm.runInContext(readDlc('borealis-conversation-fx.js'), ctx, { filename: 'borealis-conversation-fx.js' });

  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  const histDone = new MiniEl('button', { 'data-testid': 'thinking-collapsible-trigger' });
  histDone.textContent = 'Thought for 4s';
  cv.appendChild(histDone);

  const worked = new MiniEl('button', { 'data-testid': 'worked-for-collapsible' });
  worked.textContent = 'Working 12s';
  const body = new MiniEl('div');
  const innerThink = new MiniEl('button', { 'data-testid': 'thinking-collapsible-trigger' });
  innerThink.textContent = 'Thought for 2s';
  const toolRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  toolRow.__reactProps$t = { step: { status: 2, case: 'generic', metadata: { toolCall: { name: 'post_message' } } } };
  body.appendChild(innerThink);
  body.appendChild(toolRow);
  cv.appendChild(worked);
  cv.appendChild(body);

  const todoItem = new MiniEl('div', { 'data-testid': 'step-plan-item', 'data-status': 'in_progress' });
  cv.appendChild(todoItem);

  const stopBtn = new MiniEl('button', { 'data-testid': 'stop-button' });
  cv.appendChild(stopBtn);
  doc.body.appendChild(cv);

  const fx = win.__agPrismBorealisModules.createConversationFxController(doc, {});
  fx.sync('dark', false);

  // Historical done trigger must NOT trigger anneal on first mount
  const histWrap = histDone.querySelector('.ag-br-think-prefix-wrap');
  assert.equal(histWrap.getAttribute('data-phase'), 'done');
  assert.equal(histWrap.getAttribute('data-ag-br-anneal'), null, 'historical done mount must not anneal');

  // Outer worked-for-collapsible stays LIVE even though inner thinking trigger already finished
  const workedWrap = worked.querySelector('.ag-br-think-prefix-wrap');
  assert.equal(workedWrap.getAttribute('data-phase'), 'thinking', 'outer worked-for must stay alive while tool runs');
  assert.ok(worked.querySelector('.v4-wavy-rail'), 'outer worked-for displays wavy rail when inner thinking is idle');

  // Activate inner thinking -> outer stays alive (same wrap node!), wavy hands off to inner (no double wavy)
  const innerSpin = new MiniEl('span', { 'data-testid': 'status-loading-spinner' });
  innerThink.appendChild(innerSpin);
  fx.sync('dark', false);
  assert.equal(worked.querySelector('.ag-br-think-prefix-wrap'), workedWrap, 'outer wrap reused');
  assert.equal(workedWrap.getAttribute('data-phase'), 'thinking');
  assert.ok(innerThink.querySelector('.v4-wavy-rail'), 'active inner trigger mounts wavy rail');

  // Finish tool + inner thinking + remove stopBtn + add final prose -> all 3 channels anneal in place
  innerSpin.remove();
  toolRow.__reactProps$t.step.status = 3;
  todoItem.setAttribute('data-status', 'done');
  stopBtn.remove();
  const prose = new MiniEl('div', { 'data-testid': 'planner-response-text' });
  cv.appendChild(prose);
  fx.sync('dark', false);

  assert.equal(worked.querySelector('.ag-br-think-prefix-wrap'), workedWrap, 'thinking->done must reuse same wrap node');
  assert.equal(workedWrap.getAttribute('data-phase'), 'done');
  assert.equal(workedWrap.getAttribute('data-ag-br-anneal'), '1', 'outer wrap must pulse anneal');
  assert.equal(toolRow.querySelector('.ag-br-tool-icon').getAttribute('data-ag-br-anneal'), '1', 'tool sculpt must pulse anneal');
  assert.equal(todoItem.querySelector('.ag-br-todo-glyph').getAttribute('data-ag-br-anneal'), '1', 'todo glyph must pulse anneal');

  flushTimers(clock.now + 750);
  assert.equal(workedWrap.getAttribute('data-ag-br-anneal'), null, 'anneal clears after 700ms');
  assert.equal(toolRow.querySelector('.ag-br-tool-icon').getAttribute('data-ag-br-anneal'), null);
  assert.equal(todoItem.querySelector('.ag-br-todo-glyph').getAttribute('data-ag-br-anneal'), null);

  // Verify session-masthead.js Swarm anneal contract
  const smJs = readDlc('borealis-session-masthead.js');
  assert.ok(smJs.includes('ag-br-swarm-glyph-wrap') && smJs.includes('data-ag-br-anneal'), 'session-masthead must wire Swarm anneal wrapper');
  fx.destroy();
});

test('finale: icon-kit replaces 3 missed Material doc/skill icons while strictly skipping blacklisted nodes and restoring on destroy', () => {
  const doc = makeDoc();
  const mkDocSvg = () => {
    const s = new MiniEl('svg', { viewBox: '0 -960 960 960' });
    s.appendChild(new MiniEl('path', { d: 'M330-250H630v-60H330v60Zm0-160H630' }));
    return s;
  };
  const mkChev = () => {
    const s = new MiniEl('svg', { viewBox: '0 -960 960 960' });
    s.appendChild(new MiniEl('path', { d: 'M517.85-480L354.92-642.92' }));
    return s;
  };

  const ov = new MiniEl('div', { 'data-testid': 'overview-panel' });
  const artRow = new MiniEl('div', { 'data-testid': 'artifact-row' });
  const artDoc = mkDocSvg(); const artChev = mkChev();
  artRow.appendChild(artDoc); artRow.appendChild(artChev);
  const skRow = new MiniEl('div', { 'data-testid': 'accumulated-item-skill_used' });
  const skDoc = mkDocSvg();
  skRow.appendChild(skDoc);
  ov.appendChild(artRow); ov.appendChild(skRow);
  doc.body.appendChild(ov);

  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  const inlineBtn = new MiniEl('button');
  const inlineDoc = mkDocSvg();
  inlineBtn.appendChild(inlineDoc);
  inlineBtn.textContent = 'motion_gif_preview.md';

  const blockedCap = new MiniEl('button', { 'data-ag-br-tool-capsule': '1' });
  const blockedDoc1 = mkDocSvg();
  blockedCap.appendChild(blockedDoc1);
  const blockedThink = new MiniEl('button', { 'data-testid': 'thinking-collapsible-trigger' });
  const blockedDoc2 = mkDocSvg();
  blockedThink.appendChild(blockedDoc2);

  cv.appendChild(inlineBtn);
  cv.appendChild(blockedCap);
  cv.appendChild(blockedThink);
  doc.body.appendChild(cv);

  const { win, ctx } = makeRuntime(doc, { now: 0 });
  vm.runInContext(readDlc('borealis-icon-kit.js'), ctx, { filename: 'borealis-icon-kit.js' });
  const ik = win.__agPrismBorealisModules.createIconKitController(doc);
  ik.sync('dark');

  const isHid = (el) => el.style.getPropertyValue('display') === 'none' || el.style.display === 'none' || el.getAttribute('data-ag-br-orig-icon-hidden') === '1';
  assert.equal(artRow.getAttribute('data-ag-br-icon-lead'), '1');
  assert.equal(isHid(artDoc), true, 'artifact leading doc svg must be hidden');
  assert.equal(isHid(artChev), false, 'artifact right chevron must stay visible');
  assert.ok(artRow.querySelector('[data-micro-dual="file-text"]'), 'artifact-row must mount file-text glyph');
  assert.equal(skRow.getAttribute('data-ag-br-icon-lead'), '1');
  assert.equal(isHid(skDoc), true, 'skill_used leading doc svg must be hidden');
  assert.ok(skRow.querySelector('[data-micro-dual="sparkle"]'), 'skill_used row must mount sparkle glyph');
  assert.equal(inlineBtn.getAttribute('data-ag-br-icon-lead'), '1');
  assert.equal(isHid(inlineDoc), true, 'inline doc svg must be hidden');
  assert.ok(inlineBtn.querySelector('[data-micro-dual="file-text"]'), 'inline doc button must mount file-text glyph');

  assert.equal(blockedCap.getAttribute('data-ag-br-icon-lead'), null, 'tool capsule must be skipped');
  assert.equal(blockedCap.querySelector('[data-micro-dual]'), null);
  assert.equal(blockedThink.getAttribute('data-ag-br-icon-lead'), null, 'thinking trigger must be skipped');
  assert.equal(blockedThink.querySelector('[data-micro-dual]'), null);

  ik.destroy();
  assert.equal(artRow.getAttribute('data-ag-br-icon-lead'), null);
  assert.equal(skRow.getAttribute('data-ag-br-icon-lead'), null);
  assert.equal(inlineBtn.getAttribute('data-ag-br-icon-lead'), null);
  assert.equal(doc.querySelectorAll('[data-micro-dual]').length, 0);
});
