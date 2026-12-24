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
  }
  setProperty(k, v) { this._m.set(String(k), String(v)); }
  getPropertyValue(k) { return this._m.get(String(k)) || ''; }
  removeProperty(k) { this._m.delete(String(k)); }
}

class MiniClassList {
  constructor(el) { this._el = el; }
  _set() { return new Set(String(this._el.className || '').split(/\s+/).filter(Boolean)); }
  _save(s) {
    const val = [...s].join(' ');
    this._el.className = val;
    this._el.attributes.set('class', val);
  }
  add(...xs) { const s = this._set(); for (const x of xs) if (x) s.add(x); this._save(s); }
  remove(...xs) { const s = this._set(); for (const x of xs) s.delete(x); this._save(s); }
  contains(x) { return this._set().has(x); }
  toggle(x, f) { const s = this._set(); const on = f !== undefined ? Boolean(f) : !s.has(x); on ? s.add(x) : s.delete(x); this._save(s); return on; }
}

function simpleMatches(el, selectorList) {
  if (!el || el.nodeType !== 1 || !selectorList) return false;
  const parts = [];
  let cur = '';
  let depth = 0;
  for (const ch of String(selectorList)) {
    if (ch === '[' || ch === '(') depth += 1;
    else if (ch === ']' || ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  for (const sel of parts) {
    if (!sel) continue;
    let ok = true;
    let rest = sel;
    const attrs = [...rest.matchAll(/\[([^\]=^*$|~]+)(?:(\^=|\*=|\$=|=)"([^"]*)")?\]/g)];
    for (const m of attrs) {
      const val = el.getAttribute(m[1]);
      if (!m[2]) { if (val === null) { ok = false; break; } }
      else if (m[2] === '=') { if (val !== m[3]) { ok = false; break; } }
      else if (m[2] === '^=') { if (!val || !val.startsWith(m[3])) { ok = false; break; } }
      else if (m[2] === '*=') { if (!val || !val.includes(m[3])) { ok = false; break; } }
      else if (m[2] === '$=') { if (!val || !val.endsWith(m[3])) { ok = false; break; } }
      rest = rest.replace(m[0], '');
    }
    if (!ok) continue;
    for (const m of rest.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
      if (!el.classList.contains(m[1])) { ok = false; break; }
    }
    if (!ok) continue;
    rest = rest.replace(/\.[A-Za-z0-9_-]+/g, '');
    const idm = rest.match(/#([A-Za-z0-9_-]+)/);
    if (idm) {
      if (el.id !== idm[1]) continue;
      rest = rest.replace(idm[0], '');
    }
    const tag = rest.trim().toUpperCase();
    if (tag && tag !== '*' && el.tagName !== tag) continue;
    return true;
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
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') continue;
      this.attributes.set(k, String(v));
    }
    this.children = [];
    this.parentNode = null;
    this.parentElement = null;
    this.style = new MiniStyle();
    this.textContent = '';
    this.hidden = false;
    this.clientWidth = 0;
    this._listeners = new Map();
  }
  get childElementCount() { return this.children.length; }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return i >= 0 ? (this.parentNode.children[i + 1] || null) : null;
  }
  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur._isDocRoot) return true;
      cur = cur.parentNode;
    }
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
  removeChild(ch) {
    const i = this.children.indexOf(ch);
    if (i >= 0) {
      this.children.splice(i, 1);
      ch.parentNode = null;
      ch.parentElement = null;
    }
    return ch;
  }
  insertBefore(ch, ref) {
    if (!ref) return this.appendChild(ch);
    const idx = this.children.indexOf(ref);
    if (idx < 0) return this.appendChild(ch);
    ch.remove();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.splice(idx, 0, ch);
    return ch;
  }
  remove() {
    if (!this.parentNode) return;
    const i = this.parentNode.children.indexOf(this);
    if (i >= 0) this.parentNode.children.splice(i, 1);
    this.parentNode = null;
    this.parentElement = null;
  }
  matches(sel) { return simpleMatches(this, sel); }
  closest(sel) {
    let cur = this;
    while (cur && cur.nodeType === 1) {
      if (simpleMatches(cur, sel)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (node) => {
      for (const ch of node.children) {
        if (simpleMatches(ch, sel)) out.push(ch);
        walk(ch);
      }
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
  getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth || 16, height: 16, right: this.clientWidth || 16, bottom: 16 }; }
}

function makeMiniDoc() {
  const html = new MiniEl('html');
  html._isDocRoot = true;
  const head = new MiniEl('head');
  const body = new MiniEl('body');
  html.appendChild(head);
  html.appendChild(body);
  const listeners = new Map();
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
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const a = listeners.get(type);
      if (!a) return;
      const i = a.indexOf(fn);
      if (i >= 0) a.splice(i, 1);
    },
    _listeners: listeners,
  };
}

function makeRuntime(doc, clock) {
  let rafSeq = 1;
  const rafs = new Map();
  const win = {
    document: doc,
    performance: { now: () => clock.now },
    requestAnimationFrame: (fn) => { const id = rafSeq++; rafs.set(id, fn); return id; },
    cancelAnimationFrame: (id) => { rafs.delete(id); },
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: false }),
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: undefined,
  };
  win.window = win;
  win.globalThis = win;
  return { win, ctx: vm.createContext(win), rafs };
}

test('v2 motion: 6 action kinds + waiting/error classification in user-profile.js', () => {
  const doc = makeMiniDoc();
  const { win, ctx } = makeRuntime(doc, { now: 0 });
  vm.runInContext(readDlc('borealis-user-profile.js'), ctx, { filename: 'borealis-user-profile.js' });

  const up = win.__agPrismBorealisModules.userProfile;
  const kindCases = [
    ['viewFile', 'read_file', 'read'],
    ['grepSearch', 'grep_search', 'search'],
    ['codeAction', 'edit_file', 'edit'],
    ['runCommand', 'run_command', 'exec'],
    ['browserSubagent', 'browser_open', 'browser'],
    ['mcpTool', 'mcp_server_tool', 'agent'],
  ];
  for (const [sc, tn, expected] of kindCases) {
    assert.equal(up.classifyStepActionKind(sc, tn), expected, `classifyStepActionKind(${sc}, ${tn})`);
    const row = new MiniEl('div', { 'data-testid': 'tool-call-row' });
    row.__reactProps$t = { step: { status: 2, case: sc, metadata: { toolCall: { name: tn } } } };
    const fb = up.readStepFiber(row);
    assert.equal(fb.actionKind, expected);
    assert.equal(fb.isActive, true);
    assert.equal(up.actionKindOf(row, fb), expected);
    assert.equal(up.stepStateOf(row, fb), 'active');
  }

  const waitRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  waitRow.__reactProps$t = { step: { status: 9, case: 'runCommand', metadata: { toolCall: { name: 'run_command' } } } };
  const waitFb = up.readStepFiber(waitRow);
  assert.equal(waitFb.isWaiting, true);
  assert.equal(waitFb.isError, false);
  assert.equal(up.stepStateOf(waitRow, waitFb), 'waiting');

  const waitRow2 = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  waitRow2.__reactProps$t = { step: { status: 'waiting', isWaiting: true, case: 'viewFile' } };
  assert.equal(up.readStepFiber(waitRow2).isWaiting, true);

  for (const errStep of [
    { status: 7, case: 'runCommand' },
    { status: 6, case: 'codeAction' },
    { status: 3, case: 'runCommand', error: 'boom' },
    { status: 'failed', case: 'viewFile' },
    { status: 'canceled', case: 'viewFile' },
  ]) {
    const errRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
    errRow.__reactProps$t = { step: errStep };
    const errFb = up.readStepFiber(errRow);
    assert.equal(errFb.isError, true, `expected isError for ${JSON.stringify(errStep)}`);
    assert.equal(up.stepStateOf(errRow, errFb), 'error');
  }
});

test('v2 motion: pure 4-petal 4 shapes and same-row wavy rail clamp/blur/0fps guards', () => {
  const sgJs = readDlc('borealis-swarm-glyphs.js');
  const wsCss = readDlc('borealis-styles-workspace.css');
  assert.equal(/Math\.min\(\s*160/.test(sgJs), false, 'swarm-glyphs.js must drop 160px wavy rail hard clamp');
  assert.ok(wsCss.includes('.ag-br-petal-morph-svg'));
  assert.ok(wsCss.includes('.v4-done-flower-svg'));
  assert.ok(wsCss.includes('.v4-wavy-rail'));
  assert.ok(wsCss.includes('max-width:104px!important'));

  const doc = makeMiniDoc();
  const { win, ctx } = makeRuntime(doc, { now: 0 });
  vm.runInContext(readDlc('engines/borealis-kit-status.bundle.js'), ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(sgJs, ctx, { filename: 'borealis-swarm-glyphs.js' });

  const sm = win.__agPrismBorealisModules.stepMorph;
  const pureExpected = ['Circle', 'Square', 'Clover4Leaf', 'Diamond'];
  assert.deepEqual([...sm.PURE_PETAL_SHAPES], pureExpected);
  for (const g of Object.keys(sm.ACTION_MORPH_GROUPS)) {
    for (const sh of sm.ACTION_MORPH_GROUPS[g]) {
      assert.ok(pureExpected.includes(sh), `${g} must use pure 4-petal shape, got ${sh}`);
      assert.equal(/Burst|Cookie|Flower|Scallop|Clover8/i.test(sh), false, `${g} must exclude multi-petal shape ${sh}`);
    }
  }

  const morph = sm.createMorphSvg(doc, 'explore', 16);
  assert.equal(morph.svg.className, 'ag-br-petal-morph-svg');
  assert.equal(morph.svg.getAttribute('viewBox'), '0 0 24 24');
  assert.equal(morph.svg.children.length, 1, 'solid morph SVG must not add center dot');
  assert.equal(morph.path.getAttribute('fill'), 'currentColor');
  assert.equal(morph.path.getAttribute('stroke'), 'none');
  assert.equal(morph.path.getAttribute('fill-opacity'), null, 'solid morph must drop fill-opacity');
  assert.equal(morph.path.getAttribute('stroke-width'), null, 'solid morph must drop stroke-width');
  assert.equal(morph.svg.querySelector('circle'), null, 'solid morph must drop center circle');

  const doneSvg = sm.createDonePetalSvg(doc);
  assert.equal(doneSvg.className, 'v4-done-flower-svg');
  assert.equal(doneSvg.getAttribute('width'), '15');
  assert.equal(doneSvg.getAttribute('height'), '15');
  assert.equal(doneSvg.getAttribute('viewBox'), '0 0 24 24');
  assert.equal(doneSvg.getAttribute('data-done-flower'), '4');
  assert.equal(doneSvg.children.length, 1, 'solid done petal must not add center dot');
  const donePath = doneSvg.querySelector('path');
  assert.equal(donePath.getAttribute('fill'), 'currentColor');
  assert.equal(donePath.getAttribute('stroke'), 'none');
  assert.equal(doneSvg.querySelector('circle'), null);
  assert.ok(wsCss.includes('--df-ink'), 'workspace.css must define --df-ink for done petal');
  assert.ok(wsCss.includes('.v4-done-flower-svg{width:15px;height:15px}'), 'workspace.css must size done petal to 15px');
  const cfJs = readDlc('borealis-conversation-fx.js');
  assert.ok(cfJs.includes("createMorphSvg(doc,'explore',16)"), 'thinking morph must mount at 16px');
  assert.ok(cfJs.includes("createMorphSvg(doc,'explore',15)"), 'todo morph must mount at 15px');
  assert.ok(cfJs.includes('createDonePetalSvg(d,15)'), 'done petal must mount at 15px');

  const host = new MiniEl('span');
  host.appendChild(morph.svg);
  doc.body.appendChild(host);
  assert.equal(sm.register('row-1', host, morph.path, 'explore', doc, 24), true);

  const railWide = new MiniEl('div', {}, 'v4-wavy-rail');
  railWide.clientWidth = 280;
  const wSvg1 = new MiniEl('svg');
  const wAct1 = new MiniEl('path');
  const wTrk1 = new MiniEl('path');
  wSvg1.appendChild(wTrk1);
  wSvg1.appendChild(wAct1);
  railWide.appendChild(wSvg1);
  doc.body.appendChild(railWide);
  assert.equal(sm.registerWavy('w-wide', railWide, wSvg1, wAct1, wTrk1, doc), true);
  assert.equal(wSvg1.getAttribute('width'), '104');
  assert.equal(wSvg1.getAttribute('viewBox'), '0 -1.5 104 10');
  assert.equal(railWide.getAttribute('data-active'), 'true');

  const railNarrow = new MiniEl('div', {}, 'v4-wavy-rail');
  railNarrow.clientWidth = 18;
  const wSvg2 = new MiniEl('svg');
  const wAct2 = new MiniEl('path');
  wSvg2.appendChild(wAct2);
  railNarrow.appendChild(wSvg2);
  doc.body.appendChild(railNarrow);
  assert.equal(sm.registerWavy('w-narrow', railNarrow, wSvg2, wAct2, null, doc), true);
  assert.equal(wSvg2.getAttribute('width'), '40');
  assert.equal(wSvg2.getAttribute('viewBox'), '0 -1.5 40 10');

  doc.documentElement.setAttribute('data-ag-cs-win-blur', '1');
  sm.syncMotion();
  assert.equal(sm.getDebugState(doc).targetFps, 24);
  assert.equal(railWide.getAttribute('data-active'), 'false');
  assert.equal(railNarrow.getAttribute('data-active'), 'false');

  doc.documentElement.removeAttribute('data-ag-cs-win-blur');
  doc.documentElement.setAttribute('data-ag-borealis-motion', 'off');
  sm.syncMotion();
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  assert.equal(railWide.getAttribute('data-active'), 'false');

  doc.documentElement.removeAttribute('data-ag-borealis-motion');
  sm.destroy();
});

test('v2 motion: conversation-fx 8 sculpture kinds, unique defs ids, approval fill=none, active->done same-node reuse', () => {
  const cfJs = readDlc('borealis-conversation-fx.js');
  const moCss = readDlc('borealis-styles-motion.css');
  assert.equal(/createThinkingTheater|runRaf/.test(cfJs), false, 'conversation-fx.js must drop legacy theater rAF');
  for (const tok of ['.ag-br-sculpt-svg', '.sc-a', '.sc-b', '.sc-ix-fill', '.sc-fg', 'data-step-action', 'data-step-phase']) {
    assert.ok(moCss.includes(tok), `motion.css must define ${tok}`);
  }

  const doc = makeMiniDoc();
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  const actionDefs = [
    ['viewFile', 'read_file', 'read'],
    ['grepSearch', 'grep_search', 'search'],
    ['codeAction', 'edit_file', 'edit'],
    ['runCommand', 'run_command', 'exec'],
    ['browserSubagent', 'browser_open', 'browser'],
    ['mcpTool', 'mcp_server_tool', 'agent'],
  ];
  const rowsByKind = new Map();
  for (const [sc, tn, kind] of actionDefs) {
    const row = new MiniEl('div', { 'data-testid': 'tool-call-row' });
    row.__reactProps$t = { step: { status: 2, case: sc, metadata: { toolCall: { name: tn } } } };
    cv.appendChild(row);
    rowsByKind.set(kind, row);
  }
  const waitRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  waitRow.__reactProps$t = { step: { status: 9, case: 'runCommand', metadata: { toolCall: { name: 'run_command' } } } };
  cv.appendChild(waitRow);
  const errRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  errRow.__reactProps$t = { step: { status: 7, case: 'runCommand', metadata: { toolCall: { name: 'run_command' } } } };
  cv.appendChild(errRow);

  const card = new MiniEl('div', { 'data-testid': 'changed-files-card' });
  const acceptBtn = new MiniEl('button', { 'data-diff-action': 'accept' });
  card.appendChild(acceptBtn);
  cv.appendChild(card);
  doc.body.appendChild(cv);

  const { win, ctx } = makeRuntime(doc, { now: 0 });
  vm.runInContext(readDlc('borealis-user-profile.js'), ctx, { filename: 'borealis-user-profile.js' });
  vm.runInContext(readDlc('engines/borealis-kit-status.bundle.js'), ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });
  vm.runInContext(cfJs, ctx, { filename: 'borealis-conversation-fx.js' });

  const fx = win.__agPrismBorealisModules.createConversationFxController(doc, {});
  fx.sync('dark', false);
  for (const fn of doc._listeners.get('click') || []) fn({ target: acceptBtn });

  const seal = cv.querySelector('[data-testid="borealis-approval-seal"]');
  assert.ok(seal, 'accept click must render borealis-approval-seal');

  const allSvgs = cv.querySelectorAll('.ag-br-sculpt-svg');
  assert.equal(allSvgs.length, 9);
  const seenIds = new Set();
  const seenKinds = new Set();
  for (const svg of allSvgs) {
    assert.equal(svg.getAttribute('viewBox'), '0 0 64 64');
    assert.equal(svg.getAttribute('data-sculpt'), 'ceramic');
    seenKinds.add(svg.getAttribute('data-sculpt-kind'));
    for (const defEl of [...svg.querySelectorAll('clipPath'), ...svg.querySelectorAll('mask')]) {
      const id = defEl.getAttribute('id');
      assert.ok(id && /^agsc-\d+-(c|m)$/.test(id), `unexpected defs id ${id}`);
      assert.equal(seenIds.has(id), false, `duplicate defs id ${id}`);
      seenIds.add(id);
    }
  }
  for (const k of ['read', 'search', 'edit', 'exec', 'browser', 'agent', 'waiting', 'error', 'approval-confirmed']) {
    assert.ok(seenKinds.has(k), `missing sculpture kind ${k}`);
  }

  const checkPath = seal.querySelector('.ag-br-sculpt-svg').querySelector('.sc-fg').querySelector('path');
  assert.ok(checkPath);
  assert.equal(checkPath.getAttribute('fill'), 'none');

  const activeSvgs = new Map();
  for (const [kind, row] of rowsByKind.entries()) {
    const wrap = row.querySelector('.ag-br-tool-icon');
    assert.equal(wrap.getAttribute('data-step-action'), kind);
    assert.equal(wrap.getAttribute('data-step-phase'), 'active');
    activeSvgs.set(kind, wrap.querySelector('.ag-br-sculpt-svg'));
    row.__reactProps$t.step.status = 3;
  }

  fx.sync('dark', false);
  for (const [kind, row] of rowsByKind.entries()) {
    const wrap = row.querySelector('.ag-br-tool-icon');
    assert.equal(wrap.getAttribute('data-step-action'), kind);
    assert.equal(wrap.getAttribute('data-step-phase'), 'done');
    assert.equal(wrap.querySelector('.ag-br-sculpt-svg'), activeSvgs.get(kind), `${kind} active->done must reuse same <svg>`);
  }

  fx.destroy();
  assert.equal((doc._listeners.get('click') || []).length, 0);
});

test('v2 motion: scroll-bottom steady disc + 56x56 Clover4Leaf/Square halo plate toggles data-ag-br-sb-halo and drops immediately to 0fps', () => {
  for (const cssFile of ['borealis-styles-motion.css', 'borealis-styles-living.css']) {
    const lines = readDlc(cssFile).split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      if (lines[i].includes('.agy-scroll-bottom')) {
        assert.equal(/\btransform\s*:/i.test(lines[i]), false, `${cssFile}:${i + 1} must not declare transform on .agy-scroll-bottom`);
      }
    }
  }

  const clock = { now: 0 };
  const doc = makeMiniDoc();
  const { win, ctx } = makeRuntime(doc, clock);
  vm.runInContext(readDlc('engines/borealis-kit-status.bundle.js'), ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });

  const sm = win.__agPrismBorealisModules.stepMorph;
  assert.deepEqual([...sm.SB_SHAPES], ['Clover4Leaf', 'Square']);

  const btn = new MiniEl('button', {}, 'agy-scroll-bottom');
  const origMatches = btn.matches.bind(btn);
  btn.matches = (sel) => (sel === ':focus-visible' ? true : origMatches(sel));
  const nativeArrow = new MiniEl('svg');
  btn.appendChild(nativeArrow);
  doc.body.appendChild(btn);

  assert.equal(sm.syncScrollBottom(btn, doc), true);
  assert.equal(btn.getAttribute('data-ag-br-sb-morph'), '1');
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '0', 'rest state must keep halo tucked');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);

  assert.equal(btn.children.length, 3, 'scroll-bottom must layer [plate, disc, arrow]');
  const plate = btn.children[0];
  const disc = btn.children[1];
  assert.equal(plate.className, 'ag-br-sb-morph-plate');
  assert.equal(plate.getAttribute('viewBox'), '0 0 56 56');
  assert.equal(disc.className, 'ag-br-sb-disc');
  assert.equal(btn.children[2], nativeArrow);
  const pathEl = plate.querySelector('.ag-br-sb-morph-path');
  const initD = pathEl.getAttribute('d');
  assert.ok(initD && initD.length > 8);

  doc.documentElement.setAttribute('data-ag-cs-stream-active', '1');
  sm.syncMotion();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '1');
  assert.equal(sm.getDebugState(doc).scrollBottomCount, 1);
  assert.equal(sm.getDebugState(doc).rafActive, true);

  clock.now = 100;
  assert.equal(sm.stepFrame(clock.now), true);
  clock.now = 800;
  assert.equal(sm.stepFrame(clock.now), true);
  assert.notEqual(pathEl.getAttribute('d'), initD, 'halo plate must morph between Clover4Leaf and Square');
  assert.match(String(pathEl.getAttribute('transform') || ''), /^rotate\([^)]+ 28 28\)$/);

  // Hover immediately hides halo and drops to 0fps
  for (const fn of btn._listeners.get('pointerenter') || []) fn();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '0');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);

  for (const fn of btn._listeners.get('pointerleave') || []) fn();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '1');
  assert.equal(sm.getDebugState(doc).rafActive, true);

  // Focus-visible immediately hides halo and drops to 0fps
  for (const fn of btn._listeners.get('focusin') || []) fn();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '0');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  for (const fn of btn._listeners.get('focusout') || []) fn();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '1');
  assert.equal(sm.getDebugState(doc).rafActive, true);

  // win-blur immediately hides halo and drops to 0fps
  doc.documentElement.setAttribute('data-ag-cs-win-blur', '1');
  sm.syncMotion();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '0');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  doc.documentElement.removeAttribute('data-ag-cs-win-blur');
  sm.syncMotion();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '1');
  assert.equal(sm.getDebugState(doc).rafActive, true);

  // Stream end immediately hides halo and drops to 0fps
  doc.documentElement.removeAttribute('data-ag-cs-stream-active');
  sm.syncMotion();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '0');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);

  sm.destroy();
  assert.equal(btn.getAttribute('data-ag-br-sb-morph'), null);
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), null);
  assert.equal(btn.querySelector('.ag-br-sb-morph-plate'), null);
  assert.equal(btn.querySelector('.ag-br-sb-disc'), null);
  for (const ev of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) {
    assert.equal((btn._listeners.get(ev) || []).length, 0, `destroy() must detach ${ev}`);
  }
  assert.equal(sm.getDebugState(doc).scrollBottomCount, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  assert.equal(sm.getDebugState(doc).targetFps, 0);
});
