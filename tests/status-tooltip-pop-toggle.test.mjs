import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { candidate } from '../build/candidate.mjs';
import { splitBorealisCss } from '../standalone/dlc-loader.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(ROOT_DIR, 'src');

function splitTopLevel(str, delim) {
  const out = [];
  let depth = 0;
  let quote = '';
  let cur = '';
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      cur += ch;
      if (ch === quote && str[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    if (ch === delim && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function matchCompound(el, raw) {
  if (!el || el.nodeType !== 1) return false;
  let s = raw.trim();
  if (!s) return false;
  if (s === '*') return true;
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '#') {
      const m = s.slice(i + 1).match(/^[A-Za-z0-9_-]+/);
      if (!m || el.id !== m[0]) return false;
      i += 1 + m[0].length;
    } else if (ch === '.') {
      const m = s.slice(i + 1).match(/^[A-Za-z0-9_-]+/);
      if (!m || !el.classList.contains(m[0])) return false;
      i += 1 + m[0].length;
    } else if (ch === '[') {
      const end = s.indexOf(']', i + 1);
      if (end < 0) return false;
      const inner = s.slice(i + 1, end).trim();
      const m = inner.match(/^([^\s=*^$|~]+)(?:\s*(\*=|\^=|\$=|=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))(?:\s+([iI]))?)?$/);
      if (!m) return false;
      const av = el.getAttribute(m[1]);
      if (av === null) return false;
      if (m[2]) {
        const exp = m[3] ?? m[4] ?? m[5] ?? '';
        const a = m[6] ? av.toLowerCase() : av;
        const b = m[6] ? exp.toLowerCase() : exp;
        if (m[2] === '=' && a !== b) return false;
        if (m[2] === '*=' && !a.includes(b)) return false;
        if (m[2] === '^=' && !a.startsWith(b)) return false;
        if (m[2] === '$=' && !a.endsWith(b)) return false;
      }
      i = end + 1;
    } else if (ch === ':') {
      if (s.startsWith(':first-child', i)) {
        if ((el.parentNode?.children || [])[0] !== el) return false;
        i += ':first-child'.length;
        continue;
      }
      const m = s.slice(i + 1).match(/^([a-z-]+)\(/i);
      if (!m) return false;
      const name = m[1].toLowerCase();
      let p = i + 1 + m[0].length;
      let d = 1;
      while (p < s.length && d > 0) {
        if (s[p] === '(') d += 1;
        else if (s[p] === ')') d -= 1;
        p += 1;
      }
      const arg = s.slice(i + 1 + m[0].length, p - 1);
      if (name === 'not' && matchesSelector(el, arg)) return false;
      if (name === 'is' && !matchesSelector(el, arg)) return false;
      i = p;
    } else {
      const m = s.slice(i).match(/^[A-Za-z0-9_-]+/);
      if (!m || el.tagName.toLowerCase() !== m[0].toLowerCase()) return false;
      i += m[0].length;
    }
  }
  return true;
}

function matchesSelector(el, sel) {
  if (!el || el.nodeType !== 1 || !sel) return false;
  return splitTopLevel(String(sel), ',').some((branch) => {
    const tokens = [];
    let cur = '';
    let depth = 0;
    let quote = '';
    for (let i = 0; i < branch.length; i += 1) {
      const ch = branch[i];
      if (quote) { cur += ch; if (ch === quote && branch[i - 1] !== '\\') quote = ''; continue; }
      if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
      if (ch === '(' || ch === '[') depth += 1;
      else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
      if (depth === 0 && (ch === '>' || /\s/.test(ch))) {
        if (cur) tokens.push(cur);
        if (ch === '>') tokens.push('>');
        cur = '';
      } else cur += ch;
    }
    if (cur) tokens.push(cur);
    if (!tokens.length || !matchCompound(el, tokens[tokens.length - 1])) return false;
    let node = el.parentElement;
    for (let i = tokens.length - 2; i >= 0; i -= 1) {
      if (tokens[i] === '>') {
        i -= 1;
        if (i < 0 || !node || !matchCompound(node, tokens[i])) return false;
        node = node.parentElement;
        continue;
      }
      while (node && !matchCompound(node, tokens[i])) node = node.parentElement;
      if (!node) return false;
      node = node.parentElement;
    }
    return true;
  });
}

function createFakeDom() {
  class FakeStyle {
    constructor() { this._props = new Map(); }
    setProperty(k, v, p) { this._props.set(k, { value: String(v), priority: p || '' }); }
    removeProperty(k) { const prev = this._props.get(k); this._props.delete(k); return prev ? prev.value : ''; }
    getPropertyValue(k) { return this._props.get(k)?.value || ''; }
    getPropertyPriority(k) { return this._props.get(k)?.priority || ''; }
    get display() { return this.getPropertyValue('display'); }
    set display(v) { this.setProperty('display', v); }
    get visibility() { return this.getPropertyValue('visibility'); }
    set visibility(v) { this.setProperty('visibility', v); }
  }

  class FakeEl {
    constructor(tag, attrs = {}, doc = null) {
      this.nodeType = 1;
      this.tagName = String(tag || 'div').toUpperCase();
      this.ownerDocument = doc;
      this.parentNode = null;
      this.parentElement = null;
      this.children = [];
      this.attributes = new Map();
      this.listeners = new Map();
      this.hidden = false;
      this.disabled = false;
      this.style = new FakeStyle();
      this._text = '';
      this._className = '';
      this.id = '';
      for (const [k, v] of Object.entries(attrs)) this.setAttribute(k, v);
    }
    get className() { return this._className; }
    set className(v) { this._className = String(v || ''); this.attributes.set('class', this._className); }
    get classList() {
      const toks = () => this._className.split(/\s+/).filter(Boolean);
      return {
        contains: (c) => toks().includes(c),
        add: (...cs) => { const s = new Set(toks()); for (const c of cs) if (c) s.add(c); this.className = [...s].join(' '); },
        remove: (...cs) => { const s = new Set(toks()); for (const c of cs) s.delete(c); this.className = [...s].join(' '); },
      };
    }
    get isConnected() {
      for (let c = this; c; c = c.parentNode) if (c === this.ownerDocument?.documentElement) return true;
      return false;
    }
    get firstChild() { return this.children[0] || null; }
    get firstElementChild() { return this.children[0] || null; }
    get lastElementChild() { return this.children[this.children.length - 1] || null; }
    get textContent() { return this.children.length ? this._text + this.children.map((c) => c.textContent).join('') : this._text; }
    set textContent(v) { this.children = []; this._text = String(v ?? ''); }
    setAttribute(k, v) {
      const s = String(v);
      if (k === 'id') this.id = s;
      else if (k === 'class') this._className = s;
      if (k === 'hidden') this.hidden = true;
      this.attributes.set(k, s);
    }
    getAttribute(k) {
      if (k === 'id') return this.id || null;
      if (k === 'class') return this.attributes.has('class') ? this._className : null;
      return this.attributes.has(k) ? this.attributes.get(k) : null;
    }
    hasAttribute(k) { return this.getAttribute(k) !== null; }
    removeAttribute(k) {
      if (k === 'id') this.id = '';
      else if (k === 'class') this._className = '';
      if (k === 'hidden') this.hidden = false;
      this.attributes.delete(k);
    }
    appendChild(c) {
      if (!c) return c;
      c.remove();
      c.parentNode = this;
      c.parentElement = this;
      this.children.push(c);
      return c;
    }
    insertBefore(c, ref) {
      if (!ref) return this.appendChild(c);
      const i = this.children.indexOf(ref);
      if (i < 0) return this.appendChild(c);
      c.remove();
      c.parentNode = this;
      c.parentElement = this;
      this.children.splice(i, 0, c);
      return c;
    }
    remove() {
      if (!this.parentNode) return;
      const i = this.parentNode.children.indexOf(this);
      if (i >= 0) this.parentNode.children.splice(i, 1);
      this.parentNode = null;
      this.parentElement = null;
    }
    contains(other) {
      for (let c = other; c; c = c.parentNode) if (c === this) return true;
      return false;
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    removeEventListener(type, fn) {
      const list = this.listeners.get(type);
      if (!list) return;
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    }
    dispatchEvent(ev) {
      for (const fn of [...(this.listeners.get(ev.type) || [])]) fn(ev);
      return true;
    }
    matches(sel) { return matchesSelector(this, sel); }
    closest(sel) {
      for (let c = this; c; c = c.parentElement) if (matchesSelector(c, sel)) return c;
      return null;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    querySelectorAll(sel) {
      const out = [];
      for (const ch of this.children) {
        if (matchesSelector(ch, sel)) out.push(ch);
        out.push(...ch.querySelectorAll(sel));
      }
      return out;
    }
    checkVisibility() { return !this.hidden && this.style.display !== 'none' && this.style.visibility !== 'hidden'; }
    getBoundingClientRect() { return { left: 220, top: 320, right: 236, bottom: 336, width: 16, height: 16 }; }
  }

  const doc = {
    hidden: false,
    documentElement: null,
    head: null,
    body: null,
    createElement: (tag) => new FakeEl(tag, {}, doc),
    createElementNS: (_ns, tag) => new FakeEl(tag, {}, doc),
    getElementById: (id) => doc.documentElement.querySelector(`#${id}`),
    querySelector: (sel) => doc.documentElement.querySelector(sel),
    querySelectorAll: (sel) => doc.documentElement.querySelectorAll(sel),
    addEventListener: (type, fn) => doc.documentElement.addEventListener(type, fn),
    removeEventListener: (type, fn) => doc.documentElement.removeEventListener(type, fn),
    dispatchEvent: (ev) => doc.documentElement.dispatchEvent(ev),
  };
  doc.documentElement = new FakeEl('html', { 'data-ag-theme-id': 'borealis', 'data-ag-borealis-polarity': 'dark' }, doc);
  doc.documentElement.lang = 'zh-CN';
  doc.head = new FakeEl('head', {}, doc);
  doc.body = new FakeEl('body', {}, doc);
  doc.documentElement.appendChild(doc.head);
  doc.documentElement.appendChild(doc.body);
  return { doc, FakeEl };
}

test('status tooltip positioning/visibility rules stay in core CSS and out of lazy BR_POP slices', () => {
  const { files, plan } = candidate();
  const fullCss = splitBorealisCss({ entry: plan.entry }, files);
  const { doc, FakeEl } = createFakeDom();
  const baseStyle = new FakeEl('style', { id: 'ag-prism-theme-pack-css' }, doc);
  doc.head.appendChild(baseStyle);

  const win = {
    document: doc,
    Date,
    performance: { now: () => Date.now() },
    setTimeout: () => 1,
    clearTimeout: () => {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(files.get('borealis-bus-router.js').toString('utf8'), win, { filename: 'borealis-bus-router.js' });

  const router = win.__agPrismBorealisModules.createBusRouter(doc);
  router.applySheets(doc, baseStyle, fullCss);
  const popStyle = doc.getElementById('ag-prism-borealis-pop-style');
  assert.ok(popStyle, 'lazy pop-style sheet must be created');

  const coreCss = baseStyle.textContent;
  const popCss = popStyle.textContent;

  // Core CSS must own .ag-br-status-tooltip fixed positioning and default hidden state
  assert.match(
    coreCss,
    /\.ag-br-status-tooltip\{position:fixed;[^}]*opacity:0;visibility:hidden;/,
    'core CSS must keep .ag-br-status-tooltip fixed and hidden even when pop-style is disabled',
  );
  assert.match(
    coreCss,
    /\.ag-br-status-tooltip\{[\s\S]*?&\[data-visible="1"\]\{opacity:1;visibility:visible;/,
    'core CSS must define .ag-br-status-tooltip[data-visible="1"] visible state',
  );

  // Lazy pop-style must NOT own .ag-br-status-tooltip layout/visibility rules
  assert.equal(
    /\.ag-br-status-tooltip\{/.test(popCss),
    false,
    'lazy BR_POP sheet must not hold .ag-br-status-tooltip rule block (prevents ghost flash on pop-style toggle)',
  );

  // Generic [role="tooltip"] host styling inside BR_POP must exclude .ag-br-status-tooltip
  assert.match(
    popCss,
    /\[role="tooltip"\]:not\(\.ag-br-status-tooltip\)\{/,
    'host-native [role="tooltip"] rule in BR_POP must exclude .ag-br-status-tooltip',
  );
  assert.equal(
    /\.reactTooltipComponenttooltip,\[role="tooltip"\]\{/.test(popCss),
    false,
    'unscoped [role="tooltip"] rule must not match .ag-br-status-tooltip during pop-style toggles',
  );

  router.destroy();
});

test('status tooltip toggles aria-hidden cleanly and hidden tooltip never wakes pop-style on clicks', () => {
  const { files } = candidate();
  const { doc, FakeEl } = createFakeDom();
  const baseStyle = new FakeEl('style', { id: 'ag-prism-theme-pack-css' }, doc);
  doc.head.appendChild(baseStyle);

  let now = 1000;
  let nextTid = 1;
  const timers = new Map();
  const winLsns = new Map();
  class FakeSidebarStatusEngine {
    constructor() { this.entries = new Map(); }
    registerThread(tid, slotEl, st = 'idle') {
      slotEl.setAttribute('data-state', st);
      this.entries.set(tid, { slotEl, state: st });
    }
    getThreadState(tid) { return this.entries.get(tid)?.state || 'idle'; }
    setThreadState(tid, st) {
      const e = this.entries.get(tid);
      if (e) { e.state = st; e.slotEl?.setAttribute('data-state', st); }
    }
    beginSettle(tid) { this.setThreadState(tid, 'settling'); }
    unregisterThread(tid) { this.entries.delete(tid); }
    refreshReducedMotion() {}
    setTheme() {}
    isRafActive() { return false; }
    destroy() { this.entries.clear(); }
  }

  const win = {
    document: doc,
    innerWidth: 1280,
    innerHeight: 800,
    Date: { now: () => now },
    performance: { now: () => now },
    setTimeout(fn, ms) {
      const id = nextTid++;
      timers.set(id, { fn, at: now + Math.max(0, ms || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    setInterval: () => 1,
    clearInterval: () => {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    addEventListener(type, fn) {
      if (!winLsns.has(type)) winLsns.set(type, []);
      winLsns.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const l = winLsns.get(type);
      if (!l) return;
      const i = l.indexOf(fn);
      if (i >= 0) l.splice(i, 1);
    },
    dispatchEvent(ev) {
      for (const fn of [...(winLsns.get(ev.type) || [])]) fn(ev);
      return true;
    },
    __agPrismBorealisKitEngine: { SidebarStatusEngine: FakeSidebarStatusEngine },
  };
  win.window = win;
  win.globalThis = win;

  const advance = (ms) => {
    const target = now + ms;
    for (let guard = 0; guard < 120; guard += 1) {
      const due = [...timers.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at);
      if (!due.length) break;
      const [id, entry] = due[0];
      timers.delete(id);
      now = entry.at;
      entry.fn();
    }
    now = target;
  };

  for (const rel of ['borealis-bus-router.js', 'borealis-status-rows.js', 'borealis-icons-status.js']) {
    vm.runInNewContext(files.get(rel).toString('utf8'), win, { filename: rel });
  }
  const mods = win.__agPrismBorealisModules;
  const router = mods.createBusRouter(doc);
  router.applySheets(doc, baseStyle, '/*core*//*@BR_POP_S*/.p{color:red}/*@BR_POP_E*/');
  mods.warmSheet = (k, ms, retries) => router.warmSheet(k, ms, retries);
  mods.reclaimSheet = (k, ms, retries) => router.scheduleReclaim(k, ms, retries);

  const popSheet = doc.getElementById('ag-prism-borealis-pop-style');
  assert.ok(popSheet);

  const list = new FakeEl('div', { 'data-testid': 'conversation-list-sidebar' }, doc);
  const row = new FakeEl('div', { 'data-testid': 'conversation-row-sidebar', 'data-conversation-id': 'c-task' }, doc);
  const spinner = new FakeEl('span', { 'data-testid': 'status-task-running' }, doc);
  row.appendChild(spinner);
  list.appendChild(row);
  doc.body.appendChild(list);

  const ctrl = mods.createIconsStatusController(doc, {});
  ctrl.sync('dark', false);
  const slot = row.querySelector('[data-testid="borealis-status-badge"]');
  assert.ok(slot, 'status slot must mount for background task row');

  // Hover shows tooltip and clears aria-hidden
  doc.dispatchEvent({ type: 'pointerover', target: slot, buttons: 0 });
  const tip = doc.querySelector('.ag-br-status-tooltip');
  assert.ok(tip, 'tooltip must mount on hover');
  assert.equal(tip.getAttribute('data-visible'), '1');
  assert.equal(tip.getAttribute('aria-hidden'), null);

  // Pointer leave hides tooltip and sets aria-hidden="true"
  doc.dispatchEvent({ type: 'pointerout', target: slot, relatedTarget: null });
  assert.equal(tip.getAttribute('data-visible'), '0');
  assert.equal(tip.getAttribute('aria-hidden'), 'true');
  assert.equal(tip.matches(mods.POP_LIVE_SEL), false, 'hidden tooltip must never match POP_LIVE_SEL');

  advance(900);
  assert.equal(popSheet.disabled, true, 'pop-style must reclaim after tooltip hides');

  // Track disabled flips while clicking with hidden tooltip mounted on body
  let flips = 0;
  let curDisabled = popSheet.disabled;
  Object.defineProperty(popSheet, 'disabled', {
    configurable: true,
    get: () => curDisabled,
    set: (v) => {
      const b = Boolean(v);
      if (b !== curDisabled) { curDisabled = b; flips += 1; }
    },
  });

  for (let i = 0; i < 3; i += 1) {
    doc.dispatchEvent({ type: 'click', target: doc.body });
    advance(1200);
  }
  assert.equal(popSheet.disabled, true, 'clicks with hidden tooltip must keep pop-style disabled');
  assert.equal(flips, 0, 'hidden tooltip must cause 0 pop-style disabled flips across clicks');

  // Unrelated popup wakeup/reclaim cycle leaves hidden tooltip untouched (data-visible="0", aria-hidden="true")
  doc.dispatchEvent({ type: 'contextmenu', target: doc.body });
  assert.equal(popSheet.disabled, false, 'unrelated contextmenu wakes pop-style');
  assert.equal(tip.getAttribute('data-visible'), '0');
  assert.equal(tip.getAttribute('aria-hidden'), 'true');
  advance(900);
  assert.equal(popSheet.disabled, true, 'pop-style reclaims cleanly after unrelated wakeup');
  assert.equal(tip.getAttribute('data-visible'), '0');
  assert.equal(tip.getAttribute('aria-hidden'), 'true');

  // Re-hovering clears aria-hidden and shows tooltip again; blur hides & restores aria-hidden
  doc.dispatchEvent({ type: 'pointerover', target: slot, buttons: 0 });
  assert.equal(tip.getAttribute('data-visible'), '1');
  assert.equal(tip.getAttribute('aria-hidden'), null);
  win.dispatchEvent({ type: 'blur' });
  assert.equal(tip.getAttribute('data-visible'), '0');
  assert.equal(tip.getAttribute('aria-hidden'), 'true');

  ctrl.destroy();
  router.destroy();
});

test('edited source and candidate files satisfy size, UTF-8/LF, pure ASCII CSS, zero :has(, and zero HTML sinks', () => {
  const { files, plan } = candidate();
  assert.deepEqual(plan.blockers, [], 'candidate build must report 0 blockers');

  for (const rel of ['borealis-styles-sidebar.css', 'borealis-styles-host-native.css', 'borealis-icons-status.js']) {
    const srcBuf = fs.readFileSync(path.join(SRC_DIR, rel));
    assert.equal(srcBuf[0] === 0xef && srcBuf[1] === 0xbb && srcBuf[2] === 0xbf, false, `src/${rel} has BOM`);
    const srcTxt = srcBuf.toString('utf8');
    assert.equal(/\r\n/.test(srcTxt), false, `src/${rel} has CRLF`);
    if (rel.endsWith('.css')) {
      assert.equal(/[^\x00-\x7f]/.test(srcTxt), false, `src/${rel} must be pure ASCII`);
      assert.equal(/:has\(/.test(srcTxt), false, `src/${rel} must not use :has(`);
      assert.equal(srcTxt.split('/*!@BR_POP_S*/').length, srcTxt.split('/*!@BR_POP_E*/').length, `src/${rel} unbalanced BR_POP`);
    } else {
      assert.equal(/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML\b/.test(srcTxt), false, `src/${rel} must avoid HTML sinks`);
    }
  }

  for (const rel of ['borealis-styles-sidebar.css', 'borealis-styles-sidebar-continued.css', 'borealis-styles-host-native.css', 'borealis-icons-status.js']) {
    const buf = files.get(rel);
    assert.ok(buf, `missing candidate artifact ${rel}`);
    assert.ok(buf.length <= 40960, `candidate ${rel} exceeds 40,960 B (${buf.length} B)`);
  }
});
