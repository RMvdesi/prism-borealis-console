import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { candidate } from '../build/candidate.mjs';

const { files } = candidate();

function readCand(name) {
  const buf = files.get(name);
  assert.ok(Buffer.isBuffer(buf), `candidate missing ${name}`);
  return buf.toString('utf8');
}

function readCandGroup(name) {
  if (name.endsWith('.css') && !name.endsWith('-continued.css')) {
    const cont = name.replace(/\.css$/, '-continued.css');
    return `${readCand(name)}${files.has(cont) ? readCand(cont) : ''}`;
  }
  return readCand(name);
}

function createFakeDom(docAttrs = {}) {
  const listeners = new Map();
  const doc = {
    documentElement: null,
    body: null,
    activeElement: null,
    hidden: false,
    addEventListener(type, fn, cap) {
      const k = `${type}:${Boolean(cap)}`;
      if (!listeners.has(k)) listeners.set(k, new Set());
      listeners.get(k).add(fn);
    },
    removeEventListener(type, fn, cap) {
      const k = `${type}:${Boolean(cap)}`;
      listeners.get(k)?.delete(fn);
    },
    dispatchEvent(ev) {
      for (const cap of [true, false]) {
        const set = listeners.get(`${ev.type}:${cap}`);
        if (set) for (const fn of Array.from(set)) fn(ev);
      }
      return true;
    },
    createElement(tag) {
      return mkEl(tag);
    },
    createElementNS(_ns, tag) {
      return mkEl(tag);
    },
    querySelector(sel) {
      return doc.documentElement ? doc.documentElement.querySelector(sel) : null;
    },
    querySelectorAll(sel) {
      return doc.documentElement ? doc.documentElement.querySelectorAll(sel) : [];
    },
  };

  function matchSingle(el, part) {
    const p = part.trim();
    if (!p) return false;
    if (p === '*') return true;
    const tagMatch = p.match(/^([a-z0-9_-]+)/i);
    if (tagMatch && el.tagName !== tagMatch[1].toUpperCase()) return false;
    const clsMatches = [...p.matchAll(/\.((?:\\.|[a-zA-Z0-9_-])+)/g)];
    for (const m of clsMatches) {
      const want = m[1].replace(/\\(.)/g, '$1');
      if (!el.classList.contains(want)) return false;
    }
    const attrMatches = [...p.matchAll(/\[([^=\]]+)(?:=(["']?)([^"'\]]*)\2)?\]/g)];
    for (const m of attrMatches) {
      const k = m[1].trim();
      if (m[3] === undefined) {
        if (!el.hasAttribute(k)) return false;
      } else if (el.getAttribute(k) !== m[3]) {
        return false;
      }
    }
    return true;
  }

  function matchSelector(el, sel) {
    if (!el || !sel) return false;
    return String(sel)
      .split(',')
      .some((branch) => {
        const tokens = branch.trim().split(/\s+/).filter(Boolean);
        if (!tokens.length) return false;
        if (!matchSingle(el, tokens[tokens.length - 1])) return false;
        let cur = el.parentElement;
        for (let i = tokens.length - 2; i >= 0; i -= 1) {
          if (tokens[i] === '>') {
            i -= 1;
            if (!cur || !matchSingle(cur, tokens[i])) return false;
            cur = cur.parentElement;
          } else {
            let hit = false;
            while (cur) {
              if (matchSingle(cur, tokens[i])) {
                hit = true;
                cur = cur.parentElement;
                break;
              }
              cur = cur.parentElement;
            }
            if (!hit) return false;
          }
        }
        return true;
      });
  }

  function mkEl(tag = 'div', attrs = {}) {
    const attrMap = new Map();
    const children = [];
    const elListeners = new Map();
    let cls = '';
    let text = '';
    const el = {
      nodeType: 1,
      tagName: String(tag).toUpperCase(),
      isConnected: true,
      ownerDocument: doc,
      parentNode: null,
      parentElement: null,
      hidden: false,
      disabled: false,
      offsetWidth: 160,
      offsetHeight: 36,
      style: {
        display: '',
        visibility: '',
        setProperty(k, v) {
          this[k] = String(v);
        },
        removeProperty(k) {
          delete this[k];
        },
      },
      get id() {
        return attrMap.get('id') || '';
      },
      set id(v) {
        if (v) attrMap.set('id', String(v));
        else attrMap.delete('id');
      },
      get className() {
        return cls;
      },
      set className(v) {
        cls = String(v || '');
      },
      get classList() {
        const toks = () => cls.split(/\s+/).filter(Boolean);
        return {
          contains: (t) => toks().includes(t),
          add: (...ts) => {
            const s = new Set(toks());
            for (const t of ts) if (t) s.add(t);
            cls = [...s].join(' ');
          },
          remove: (...ts) => {
            const s = new Set(toks());
            for (const t of ts) s.delete(t);
            cls = [...s].join(' ');
          },
        };
      },
      get textContent() {
        return children.length ? children.map((c) => c.textContent).join('') : text;
      },
      set textContent(v) {
        children.length = 0;
        text = String(v ?? '');
      },
      get children() {
        return children;
      },
      get firstElementChild() {
        return children[0] || null;
      },
      get nextElementSibling() {
        if (!el.parentElement) return null;
        const idx = el.parentElement.children.indexOf(el);
        return idx >= 0 ? el.parentElement.children[idx + 1] || null : null;
      },
      getAttribute(k) {
        if (k === 'class') return cls || null;
        return attrMap.has(k) ? attrMap.get(k) : null;
      },
      setAttribute(k, v) {
        if (k === 'class') {
          cls = String(v);
          return;
        }
        attrMap.set(k, String(v));
      },
      removeAttribute(k) {
        if (k === 'class') cls = '';
        else attrMap.delete(k);
      },
      hasAttribute(k) {
        return k === 'class' ? cls.length > 0 : attrMap.has(k);
      },
      appendChild(child) {
        if (child.parentElement) {
          const i = child.parentElement.children.indexOf(child);
          if (i >= 0) child.parentElement.children.splice(i, 1);
        }
        child.parentNode = el;
        child.parentElement = el;
        children.push(child);
        return child;
      },
      insertBefore(child, ref) {
        const idx = ref ? children.indexOf(ref) : -1;
        child.parentNode = el;
        child.parentElement = el;
        if (idx >= 0) children.splice(idx, 0, child);
        else children.push(child);
        return child;
      },
      remove() {
        if (!el.parentElement) return;
        const i = el.parentElement.children.indexOf(el);
        if (i >= 0) el.parentElement.children.splice(i, 1);
        el.parentElement = null;
        el.parentNode = null;
      },
      contains(node) {
        for (let cur = node; cur; cur = cur.parentElement) if (cur === el) return true;
        return false;
      },
      matches(sel) {
        return matchSelector(el, sel);
      },
      closest(sel) {
        for (let cur = el; cur; cur = cur.parentElement) {
          if (matchSelector(cur, sel)) return cur;
        }
        return null;
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const c of n.children) {
            if (matchSelector(c, sel)) out.push(c);
            walk(c);
          }
        };
        walk(el);
        return out;
      },
      querySelector(sel) {
        return el.querySelectorAll(sel)[0] || null;
      },
      addEventListener(type, fn, cap) {
        const k = `${type}:${Boolean(cap)}`;
        if (!elListeners.has(k)) elListeners.set(k, new Set());
        elListeners.get(k).add(fn);
      },
      removeEventListener(type, fn, cap) {
        const k = `${type}:${Boolean(cap)}`;
        elListeners.get(k)?.delete(fn);
      },
      dispatchEvent(ev) {
        ev.target = ev.target || el;
        for (const cap of [true, false]) {
          const set = elListeners.get(`${ev.type}:${cap}`);
          if (set) for (const fn of Array.from(set)) fn(ev);
        }
        if (ev.bubbles) doc.dispatchEvent(ev);
        return true;
      },
      getBoundingClientRect() {
        return { left: 10, top: 10, right: 170, bottom: 46, width: 160, height: 36 };
      },
      focus() {
        doc.activeElement = el;
      },
      blur() {
        if (doc.activeElement === el) doc.activeElement = doc.body;
      },
      click() {
        el.dispatchEvent({ type: 'click', bubbles: true, target: el, preventDefault() {}, stopPropagation() {} });
      },
    };
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  doc.documentElement = mkEl('html', docAttrs);
  doc.body = mkEl('body');
  doc.documentElement.appendChild(doc.body);
  return { doc, mkEl };
}

function attachSendModFiber(el, sendWithModEnter, depth = 13) {
  let node = { memoizedProps: { sendWithModEnter }, return: null };
  for (let i = 0; i < depth; i += 1) node = { memoizedProps: {}, return: node };
  el.__reactFiber$test = node;
}

function countUniversalHits(cssText) {
  const splitTop = (str, sep) => {
    const out = [];
    let p = 0;
    let br = 0;
    let start = 0;
    for (let i = 0; i < str.length; i += 1) {
      const c = str[i];
      if (c === '(') p += 1;
      else if (c === ')') p = Math.max(0, p - 1);
      else if (c === '[') br += 1;
      else if (c === ']') br = Math.max(0, br - 1);
      else if (c === sep && p === 0 && br === 0) {
        out.push(str.slice(start, i).trim());
        start = i + 1;
      }
    }
    out.push(str.slice(start).trim());
    return out.filter(Boolean);
  };
  const rightmostCompound = (sel) => {
    let last = -1;
    let p = 0;
    let br = 0;
    for (let i = 0; i < sel.length; i += 1) {
      const c = sel[i];
      if (c === '(') p += 1;
      else if (c === ')') p = Math.max(0, p - 1);
      else if (c === '[') br += 1;
      else if (c === ']') br = Math.max(0, br - 1);
      else if (p === 0 && br === 0 && (c === ' ' || c === '>' || c === '+' || c === '~')) last = i;
    }
    return sel.slice(last + 1).trim();
  };
  const s = cssText.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""').replace(/\s+/g, ' ');
  let total = 0;
  const walk = (str, parentSels) => {
    let i = 0;
    const ownDecls = [];
    while (i < str.length) {
      let j = i;
      let p = 0;
      let br = 0;
      while (j < str.length) {
        const ch = str[j];
        if (ch === '(') p += 1;
        else if (ch === ')') p = Math.max(0, p - 1);
        else if (ch === '[') br += 1;
        else if (ch === ']') br = Math.max(0, br - 1);
        else if (p === 0 && br === 0 && (ch === '{' || ch === ';')) break;
        j += 1;
      }
      if (j >= str.length) {
        const tail = str.slice(i).trim();
        if (/^[a-zA-Z_-][a-zA-Z0-9_-]*\s*:/.test(tail)) ownDecls.push(tail);
        break;
      }
      const head = str.slice(i, j).trim();
      if (str[j] === ';') {
        if (/^[a-zA-Z_-][a-zA-Z0-9_-]*\s*:/.test(head)) ownDecls.push(head);
        i = j + 1;
        continue;
      }
      let k = j + 1;
      let bd = 1;
      while (k < str.length && bd > 0) {
        if (str[k] === '{') bd += 1;
        else if (str[k] === '}') bd -= 1;
        k += 1;
      }
      const body = str.slice(j + 1, k - 1);
      if (/^@(?:media|supports|layer|container|scope|document)/i.test(head)) {
        walk(body, parentSels);
      } else if (!/^@/i.test(head)) {
        const sels = splitTop(head, ',');
        const childDecls = walk(body, sels);
        if (childDecls.length > 0) {
          for (const sel of sels) {
            const rm = rightmostCompound(sel);
            let top = '';
            let p2 = 0;
            let br2 = 0;
            for (let m = 0; m < rm.length; m += 1) {
              const c = rm[m];
              if (c === '[') {
                if (p2 === 0 && br2 === 0) top += '[';
                br2 += 1;
              } else if (c === ']') {
                br2 = Math.max(0, br2 - 1);
                if (p2 === 0 && br2 === 0) top += ']';
              } else if (c === '(') p2 += 1;
              else if (c === ')') p2 = Math.max(0, p2 - 1);
              else if (p2 === 0 && br2 === 0) top += c;
            }
            const hasKey = /(?:^|\s)[a-zA-Z_]|[#.\[]/.test(top.replace(/::?[a-zA-Z0-9_-]+/g, ''));
            const bareIs = !hasKey && /:is\(|:where\(/.test(rm) && !rm.includes('&');
            const multiParentAmp = Boolean(parentSels && parentSels.length > 1 && rm.includes('&') && !hasKey);
            if (bareIs || multiParentAmp) total += 1;
          }
        }
      }
      i = k;
    }
    return ownDecls;
  };
  walk(s, null);
  return total;
}

test('terminal card wrapper skips L3 box tagging and clears right inset cleanly', () => {
  const { doc, mkEl } = createFakeDom({ 'data-ag-borealis-motion': 'ultra' });
  const cv = mkEl('div', { 'data-testid': 'conversation-view' });
  const wkHead = mkEl('button', { 'data-testid': 'worked-for-collapsible', 'aria-expanded': 'true' });
  const wkBody = mkEl('div');
  const grpHead = mkEl('button', { 'data-testid': 'tool-group-collapsible', 'aria-expanded': 'true' });
  const grpBody = mkEl('div');
  const termRow = mkEl('button', { 'data-testid': 'tool-call-row', 'aria-expanded': 'true' });
  const termDet = mkEl('div');
  const termCard = mkEl('div', { class: 'group/terminal-card' });
  termCard.appendChild(mkEl('pre'));
  termDet.appendChild(termCard);

  const plainRow = mkEl('button', { 'data-testid': 'tool-call-row', 'aria-expanded': 'true' });
  const plainDet = mkEl('div');
  plainDet.textContent = 'plain command details';

  const bgCmd = mkEl('div', { 'data-testid': 'background-task-command' });
  termCard.appendChild(bgCmd);

  grpBody.appendChild(termRow);
  grpBody.appendChild(termDet);
  grpBody.appendChild(plainRow);
  grpBody.appendChild(plainDet);
  wkBody.appendChild(grpHead);
  wkBody.appendChild(grpBody);
  cv.appendChild(wkHead);
  cv.appendChild(wkBody);
  doc.body.appendChild(cv);

  let tid = 1;
  const win = {
    document: doc,
    setTimeout: () => tid++,
    clearTimeout() {},
    getComputedStyle: () => ({ display: 'block', visibility: 'visible' }),
    matchMedia: () => ({ matches: false }),
  };
  win.window = win;
  const ctx = vm.createContext(win);
  vm.runInContext(readCand('borealis-celebration-shapes.js'), ctx);
  vm.runInContext(readCand('borealis-celebrate-fx.js'), ctx);

  const fx = win.__agPrismBorealisModules.celebrateFx.create({ root: win, doc });
  assert.equal(termDet.getAttribute('data-ag-br-tree-lvl'), null, 'terminal wrapper must not receive L3 box attr');
  assert.equal(termDet.getAttribute('data-ag-br-term-host'), '1', 'terminal wrapper must receive term-host marker');
  assert.equal(plainDet.getAttribute('data-ag-br-tree-lvl'), '3', 'non-terminal detail still receives L3 attr');
  assert.equal(plainDet.getAttribute('data-ag-br-term-host'), null);
  assert.equal(bgCmd.getAttribute('data-ag-br-tree-lvl'), null, 'background cmd inside terminal-card must skip L3');
  assert.equal(bgCmd.getAttribute('data-ag-br-term-host'), '1');

  termRow.setAttribute('aria-expanded', 'false');
  fx.sync();
  assert.equal(termDet.getAttribute('data-ag-br-term-host'), null, 'collapsing row removes term-host attr');

  termRow.setAttribute('aria-expanded', 'true');
  fx.sync();
  assert.equal(termDet.getAttribute('data-ag-br-term-host'), '1');
  fx.destroy();
  assert.equal(termDet.getAttribute('data-ag-br-term-host'), null, 'destroy strips term-host attr');
  assert.equal(bgCmd.getAttribute('data-ag-br-term-host'), null);

  const livingCss = readCandGroup('borealis-styles-living.css');
  assert.ok(livingCss.includes('.group\\/terminal-card'), 'living CSS must exclude terminal-card from L3 box');
  assert.ok(livingCss.includes('[data-ag-br-term-host="1"]'), 'living CSS must exclude term-host from L3 box');

  const addonsCss = readCandGroup('borealis-styles-prism-addons.css');
  assert.ok(addonsCss.includes('[data-ag-br-term-host="1"]'), 'prism-addons CSS must clear right whitespace on term-host');
  assert.ok(addonsCss.includes('.group\\/terminal-card>pre'), 'PR #35 terminal-card pre guard must remain intact');
});

test('router onPtrOut reschedules tooltip reclaim across keepUntil and ignores status tooltips', () => {
  const { doc, mkEl } = createFakeDom();
  const head = mkEl('head');
  doc.head = head;
  doc.documentElement.insertBefore(head, doc.body);
  const baseStyle = mkEl('style', { id: 'ag-prism-borealis-base-style' });
  head.appendChild(baseStyle);
  const statusTip = mkEl('div', { class: 'ag-br-status-tooltip', role: 'tooltip' });
  const trigger = mkEl('button');
  doc.body.appendChild(statusTip);
  doc.body.appendChild(trigger);

  let now = 1000;
  let nextTid = 1;
  const scheduled = new Map();
  doc.getElementById = (id) => doc.querySelectorAll('*').find((el) => el.getAttribute('id') === id) || null;
  const origQsa = doc.querySelectorAll.bind(doc);
  doc.querySelectorAll = (sel) => {
    if (sel.includes('[role="tooltip"]')) {
      return origQsa('[role="tooltip"]').filter((el) => {
        if (sel.includes('.ag-br-status-tooltip') && el.classList.contains('ag-br-status-tooltip')) return false;
        if (sel.includes('.hv4-island-tooltip') && el.classList.contains('hv4-island-tooltip')) return false;
        return true;
      });
    }
    return origQsa(sel);
  };
  doc.querySelector = (sel) => doc.querySelectorAll(sel)[0] || null;

  const win = {
    document: doc,
    __now: () => now,
    performance: { now: () => now },
    setTimeout(fn, ms) {
      const id = nextTid++;
      scheduled.set(id, { fn, due: now + Math.max(0, Number(ms) || 0) });
      return id;
    },
    clearTimeout(id) {
      scheduled.delete(id);
    },
    getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
    addEventListener() {},
    removeEventListener() {},
  };
  win.window = win;
  const ctx = vm.createContext(win);
  vm.runInContext('Date.now = () => __now();', ctx);
  vm.runInContext(readCand('borealis-bus-router.js'), ctx);

  const mods = win.__agPrismBorealisModules;
  const router = mods.createBusRouter(doc);
  router.applySheets(doc, baseStyle, '/*core*//*@BR_POP_S*/.tip{opacity:1}/*@BR_POP_E*/');
  const popSheet = doc.getElementById('ag-prism-borealis-pop-style');
  assert.ok(popSheet, 'pop sub-sheet must be mounted');

  const advance = (ms) => {
    const target = now + ms;
    let guard = 0;
    while (guard < 64) {
      guard += 1;
      let bestId = null;
      let best = null;
      for (const [id, rec] of scheduled.entries()) {
        if (rec.due <= target && (!best || rec.due < best.due)) {
          best = rec;
          bestId = id;
        }
      }
      if (!best) break;
      scheduled.delete(bestId);
      now = best.due;
      best.fn();
    }
    now = target;
  };

  // Scenario 1: warmSheet('pop', 500, 0) + real host tooltip still present at pointerout (+450ms),
  // then tooltip unmounts at +550ms (past initial warmSheet 520ms check).
  const hostTip = mkEl('div', { role: 'tooltip' });
  doc.body.appendChild(hostTip);
  router.warmSheet('pop', 500, 0);
  assert.equal(popSheet.disabled, false);
  advance(450);
  doc.dispatchEvent({ type: 'pointerout', target: trigger, relatedTarget: null });
  advance(100); // now = +550ms, remove host tooltip after initial keepUntil
  hostTip.remove();
  advance(600);
  assert.equal(popSheet.disabled, true, 'pointerout inside keepUntil must reschedule with retries and reclaim pop sheet');
  assert.equal(scheduled.size, 0, 'no dangling reclaim timers remain');

  // Scenario 2: late pointerout after keepUntil also reclaims cleanly.
  const hostTip2 = mkEl('div', { role: 'tooltip' });
  doc.body.appendChild(hostTip2);
  router.warmSheet('pop', 200, 0);
  assert.equal(popSheet.disabled, false);
  advance(260);
  doc.dispatchEvent({ type: 'pointerout', target: trigger, relatedTarget: null });
  advance(80);
  hostTip2.remove();
  advance(600);
  assert.equal(popSheet.disabled, true, 'late pointerout after keepUntil must reclaim pop sheet');
  assert.equal(scheduled.size, 0);

  // Scenario 3: status tooltip alone must not trigger onPtrOut reclaim scheduling.
  router.warmSheet('pop', 200, 0);
  advance(250); // popSheet reclaimed because statusTip is excluded from live tooltips
  assert.equal(popSheet.disabled, true, 'status tooltip must not keep pop sheet alive');
  router.destroy();
});

test('candidate CSS stays within universal selector budget and isolates extension plugin dialogs', () => {
  let totalUniversal = 0;
  let workspaceUniversal = 0;
  let livingUniversal = 0;
  for (const [name, buf] of files.entries()) {
    if (!name.endsWith('.css')) continue;
    assert.ok(buf.length <= 40960, `${name} exceeded 40,960 B (${buf.length} B)`);
    const text = buf.toString('utf8');
    assert.equal(/[^\x00-\x7f]/.test(text), false, `${name} must stay pure ASCII`);
    assert.equal(/:has\s*\(/.test(text), false, `${name} must contain 0 :has(`);
    const hits = countUniversalHits(text);
    totalUniversal += hits;
    if (name.includes('workspace')) workspaceUniversal += hits;
    if (name.includes('living')) livingUniversal += hits;
  }
  assert.ok(totalUniversal <= 4, `expected total universal hits <= 4, got ${totalUniversal}`);
  assert.equal(workspaceUniversal, 0, 'workspace CSS must have 0 universal hits');
  assert.equal(livingUniversal, 0, 'living CSS must have 0 universal hits');

  const hostNative = readCandGroup('borealis-styles-host-native.css');
  assert.match(hostNative, /\.agy-dialog:not\([^)]*\[data-ag-ext-plugin="1"\]/);
  assert.match(hostNative, /div\[role="dialog"\]:not\([^)]*\[data-ag-ext-plugin="1"\]/);
  assert.match(hostNative, /\[role="alertdialog"\]:not\([^)]*\[data-ag-ext-plugin="1"\]/);
});

test('model-fiber suppresses editor & lexical focus, restores descriptors, and catches prototype bypass', () => {
  const { doc, mkEl } = createFakeDom();
  const prevBtn = mkEl('button');
  let prevFocusOpts = null;
  prevBtn.focus = (opts) => {
    prevFocusOpts = opts;
    doc.activeElement = prevBtn;
  };
  const pane = mkEl('div', { 'data-tiling-pane': '1' });
  const trig = mkEl('button', { 'data-testid': 'model-selector-trigger' });
  const edProto = {
    focus() {
      edProtoCalls += 1;
      doc.activeElement = this;
      this.dispatchEvent({ type: 'focus', bubbles: false, target: this, stopPropagation() {} });
    },
  };
  let edProtoCalls = 0;
  let lexProtoCalls = 0;
  const ed = Object.assign(Object.create(edProto), mkEl('div', { contenteditable: 'true' }));
  delete ed.focus;
  const lexProto = {
    focus() {
      lexProtoCalls += 1;
    },
  };
  ed.__lexicalEditor = Object.create(lexProto);
  pane.appendChild(trig);
  pane.appendChild(ed);
  doc.body.appendChild(prevBtn);
  doc.body.appendChild(pane);

  const win = { document: doc };
  win.window = win;
  const ctxVm = vm.createContext(win);
  vm.runInContext(readCand('borealis-model-fiber.js'), ctxVm);
  const mf = win.__agPrismBorealisModules.modelFiber;

  // Case A: prototype focus on ed & __lexicalEditor suppressed and cleanly deleted in finally.
  doc.activeElement = prevBtn;
  const ok1 = mf.commitStandardOption(
    {
      setSel() {
        ed.focus();
        ed.__lexicalEditor.focus();
      },
      setIsOpen() {},
    },
    { label: 'Gemini 4 Neon' },
    trig
  );
  assert.equal(ok1, true);
  assert.equal(edProtoCalls, 0, 'ed prototype focus must be suppressed');
  assert.equal(lexProtoCalls, 0, 'lexicalEditor prototype focus must be suppressed');
  assert.equal(Object.prototype.hasOwnProperty.call(ed, 'focus'), false, 'own focus override must be deleted');
  assert.equal(Object.prototype.hasOwnProperty.call(ed.__lexicalEditor, 'focus'), false);
  ed.focus();
  assert.equal(edProtoCalls, 1, 'prototype focus resumes after commit');

  // Case B: own custom focus descriptor preserved even when setSel throws.
  let ownCalls = 0;
  const customFocus = () => {
    ownCalls += 1;
  };
  Object.defineProperty(ed, 'focus', { value: customFocus, writable: false, enumerable: true, configurable: true });
  const ok2 = mf.commitStandardOption(
    {
      setSel() {
        ed.focus();
        throw new Error('boom');
      },
    },
    { label: 'Gemini 4 Neon' },
    trig
  );
  assert.equal(ok2, false);
  assert.equal(ownCalls, 0, 'own focus must be suppressed while setSel runs');
  const restored = Object.getOwnPropertyDescriptor(ed, 'focus');
  assert.equal(restored.value, customFocus);
  assert.equal(restored.writable, false);
  assert.equal(restored.enumerable, true);
  delete ed.focus;

  // Case C: direct prototype bypass triggers capture onF -> blurs ed and restores prevBtn.
  doc.activeElement = prevBtn;
  prevFocusOpts = null;
  let blurred = false;
  ed.blur = () => {
    blurred = true;
    if (doc.activeElement === ed) doc.activeElement = doc.body;
  };
  const ok3 = mf.commitStandardOption(
    {
      setSel() {
        edProto.focus.call(ed);
      },
      setIsOpen() {},
    },
    { label: 'Gemini 4 Neon' },
    trig
  );
  assert.equal(ok3, true);
  assert.equal(blurred, true, 'bypassed focus must be blurred');
  assert.equal(doc.activeElement, prevBtn, 'previous focus must be restored');
  assert.equal(prevFocusOpts?.preventScroll, true);
});

test('sendWithModEnter works across home-theater, celebrate-fx, and action-orb on Win and macOS', () => {
  const { doc, mkEl } = createFakeDom({ 'data-ag-borealis-motion': 'ultra' });
  const box = mkEl('div', { 'data-testid': 'agent-input-box' });
  const card = mkEl('div', { class: 'surface-composer-card' });
  const ed = mkEl('div', { contenteditable: 'true' });
  const footer = mkEl('div', { class: 'agy-composer-footer' });
  const voiceAnc = mkEl('button', { 'data-testid': 'voice-start-button', 'aria-label': 'Voice input' });
  footer.appendChild(voiceAnc);
  attachSendModFiber(ed, true, 13);
  card.appendChild(ed);
  card.appendChild(footer);
  box.appendChild(card);
  doc.body.appendChild(box);

  const dispatchedKeys = [];
  ed.addEventListener('keydown', (ev) => dispatchedKeys.push(ev));

  class FakeKeyboardEvent {
    constructor(type, init = {}) {
      this.type = type;
      Object.assign(this, init);
    }
  }

  let tid = 1;
  const win = {
    document: doc,
    navigator: { platform: 'Win32', userAgent: 'Windows' },
    KeyboardEvent: FakeKeyboardEvent,
    setTimeout: () => tid++,
    clearTimeout() {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    getComputedStyle: () => ({ display: 'block', visibility: 'visible' }),
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    removeEventListener() {},
  };
  win.window = win;
  const ctx = vm.createContext(win);
  vm.runInContext(readCand('borealis-home-interactions.js'), ctx);
  vm.runInContext(readCand('borealis-home-theater.js'), ctx);
  vm.runInContext(readCand('borealis-celebration-shapes.js'), ctx);
  vm.runInContext(readCand('borealis-celebrate-fx.js'), ctx);
  vm.runInContext(readCand('borealis-orb-gestures.js'), ctx);
  vm.runInContext(readCand('borealis-action-orb.js'), ctx);

  const mods = win.__agPrismBorealisModules;
  assert.equal(mods.readSendWithModEnter(ed, doc), true, 'must read sendWithModEnter=true from step-13 Fiber');
  assert.equal(mods.isSendEnterKey({ key: 'Enter' }, true), false, 'bare Enter does not send in mod mode');
  assert.equal(mods.isSendEnterKey({ key: 'Enter', shiftKey: true }, true), false, 'Shift+Enter does not send');
  assert.equal(mods.isSendEnterKey({ key: 'Enter', ctrlKey: true }, true), true, 'Ctrl+Enter sends');
  assert.equal(mods.isSendEnterKey({ key: 'Enter', metaKey: true }, true), true, 'Cmd+Enter sends');
  assert.equal(mods.isSendEnterKey({ key: 'Enter', altKey: true }, true), true, 'Alt+Enter sends');
  assert.equal(mods.isSendEnterKey({ key: 'Enter', shiftKey: true, ctrlKey: true }, true), true, 'Shift+Ctrl+Enter sends');
  assert.equal(mods.isSendEnterKey({ key: 'Enter' }, false), true, 'bare Enter sends when mod mode is off');
  assert.equal(mods.isSendEnterKey({ key: 'Enter', shiftKey: true }, false), false);

  const fx = mods.celebrateFx.create({ root: win, doc });
  const fireKey = (extra) => doc.dispatchEvent({ type: 'keydown', key: 'Enter', target: ed, ...extra });
  fireKey({});
  assert.equal(fx.getState().momentCounts.empty_shake, 0, 'bare Enter must not trigger empty_shake in mod mode');
  fireKey({ shiftKey: true });
  assert.equal(fx.getState().momentCounts.empty_shake, 0);
  fireKey({ ctrlKey: true });
  assert.equal(fx.getState().momentCounts.empty_shake, 1, 'Ctrl+Enter triggers in mod mode');
  ed.textContent = 'hello';
  fireKey({ shiftKey: true, metaKey: true });
  assert.equal(fx.getState().momentCounts.send, 1, 'Shift+Cmd+Enter arms send press in mod mode');
  fx.destroy();

  const orbCtx = {
    root: win,
    doc,
    isSuspended: () => false,
    getPreset: () => 'terracotta',
    getPolarity: () => 'dark',
    getMotionLevel: () => 'standard',
    isHomeMode: () => false,
  };
  // Action orb title + fallback keydown dispatch under Win32 (Ctrl+Enter) and macOS (Cmd+Enter).
  const orbWin = mods.createActionOrbController(orbCtx);
  orbWin.syncDom();
  const btnWin = box.querySelector('[data-testid="borealis-action-orb"]');
  assert.ok(btnWin, 'action orb button created');
  assert.ok(btnWin.getAttribute('title').includes('Ctrl+Enter'), `expected Ctrl+Enter title, got ${btnWin.getAttribute('title')}`);
  btnWin.click();
  assert.equal(dispatchedKeys.length, 1);
  assert.equal(dispatchedKeys[0].ctrlKey, true);
  assert.equal(dispatchedKeys[0].metaKey, false);
  orbWin.destroy();

  // Switch to macOS + HTML attr override = false -> true.
  win.navigator = { platform: 'MacIntel', userAgent: 'Macintosh' };
  doc.documentElement.setAttribute('data-ag-cs-send-with-mod-enter', '1');
  dispatchedKeys.length = 0;
  const orbMac = mods.createActionOrbController(orbCtx);
  orbMac.syncDom();
  const btnMac = box.querySelector('[data-testid="borealis-action-orb"]');
  assert.ok(btnMac.getAttribute('title').includes('Cmd+Enter'), `expected Cmd+Enter title, got ${btnMac.getAttribute('title')}`);
  btnMac.click();
  assert.equal(dispatchedKeys.length, 1);
  assert.equal(dispatchedKeys[0].metaKey, true);
  assert.equal(dispatchedKeys[0].ctrlKey, false);
  orbMac.destroy();

  doc.documentElement.setAttribute('data-ag-cs-send-with-mod-enter', '0');
  dispatchedKeys.length = 0;
  const orbStd = mods.createActionOrbController(orbCtx);
  orbStd.syncDom();
  const btnStd = box.querySelector('[data-testid="borealis-action-orb"]');
  assert.ok(btnStd.getAttribute('title').includes('(Enter)'), `expected (Enter) title, got ${btnStd.getAttribute('title')}`);
  btnStd.click();
  assert.equal(dispatchedKeys.length, 1);
  assert.equal(dispatchedKeys[0].ctrlKey, false);
  assert.equal(dispatchedKeys[0].metaKey, false);
  orbStd.destroy();
});
