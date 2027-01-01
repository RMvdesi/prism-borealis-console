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

function createHarness(lang = 'zh-CN') {
  const listeners = new Map();
  const doc = {
    documentElement: null,
    body: null,
    activeElement: null,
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
    for (const m of p.matchAll(/\.((?:\\.|[a-zA-Z0-9_-])+)/g)) {
      const want = m[1].replace(/\\(.)/g, '$1');
      if (!el.classList.contains(want)) return false;
    }
    for (const m of p.matchAll(/\[([^=\]]+)(?:=(["']?)([^"'\]]*)\2)?\]/g)) {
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
        if (!tokens.length || !matchSingle(el, tokens[tokens.length - 1])) return false;
        let cur = el.parentElement;
        for (let i = tokens.length - 2; i >= 0; i -= 1) {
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
      tabIndex: 0,
      offsetWidth: 160,
      offsetHeight: 32,
      offsetTop: 0,
      style: {
        left: '',
        bottom: '',
        transform: '',
        height: '',
        setProperty(k, v) {
          this[k] = String(v);
        },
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
      get firstChild() {
        return children[0] || null;
      },
      getAttribute(k) {
        if (k === 'class') return cls || null;
        return attrMap.has(k) ? attrMap.get(k) : null;
      },
      setAttribute(k, v) {
        if (k === 'class') cls = String(v);
        else attrMap.set(k, String(v));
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
        for (let cur = el; cur; cur = cur.parentElement) if (matchSelector(cur, sel)) return cur;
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
        ev.preventDefault = ev.preventDefault || (() => {});
        let stopped = false;
        let immStopped = false;
        ev.stopPropagation = () => {
          stopped = true;
        };
        ev.stopImmediatePropagation = () => {
          stopped = true;
          immStopped = true;
        };
        // Window capture phase first.
        const capSet = winListeners.get(`${ev.type}:true`);
        if (capSet) {
          for (const fn of Array.from(capSet)) {
            fn(ev);
            if (immStopped) break;
          }
        }
        if (stopped) return false;
        for (const cap of [true, false]) {
          const set = elListeners.get(`${ev.type}:${cap}`);
          if (set) for (const fn of Array.from(set)) fn(ev);
        }
        return true;
      },
      getBoundingClientRect() {
        return { left: 120, top: 560, right: 260, bottom: 592, width: 140, height: 32 };
      },
      focus() {
        doc.activeElement = el;
      },
      click() {
        const ok = el.dispatchEvent({ type: 'click', bubbles: true, isTrusted: true, target: el });
        if (ok && typeof el.onclick === 'function') el.onclick();
      },
    };
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  doc.documentElement = mkEl('html', { lang, 'data-ag-cs-lang': lang });
  doc.body = mkEl('body');
  doc.documentElement.appendChild(doc.body);

  const winListeners = new Map();
  const warmCalls = [];
  const reclaimCalls = [];
  const timers = new Map();
  let nextTid = 1;
  const win = {
    document: doc,
    innerWidth: 1280,
    innerHeight: 720,
    navigator: { language: lang },
    requestAnimationFrame: (fn) => {
      fn();
      return 1;
    },
    cancelAnimationFrame() {},
    setTimeout(fn, ms) {
      const id = nextTid++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    addEventListener(type, fn, cap) {
      const k = `${type}:${Boolean(cap)}`;
      if (!winListeners.has(k)) winListeners.set(k, new Set());
      winListeners.get(k).add(fn);
    },
    removeEventListener(type, fn, cap) {
      const k = `${type}:${Boolean(cap)}`;
      winListeners.get(k)?.delete(fn);
    },
  };
  win.window = win;
  const ctx = vm.createContext(win);
  vm.runInContext(readCand('borealis-model-fiber.js'), ctx);
  win.__agPrismBorealisModules.warmSheet = (...args) => warmCalls.push(args);
  win.__agPrismBorealisModules.reclaimSheet = (...args) => reclaimCalls.push(args);
  vm.runInContext(readCand('borealis-model-picker.js'), ctx);
  return { doc, mkEl, win, warmCalls, reclaimCalls, timers, mods: win.__agPrismBorealisModules };
}

function attachModelFiber(trig, footerExtra) {
  const opt1 = { label: 'Gemini 4 Neon (High)', effort: 'high', value: 'neon-high' };
  const opt2 = { label: 'Gemini 4 Neon (Low)', effort: 'low', value: 'neon-low' };
  const effMap = new Map([['Gemini 4 Neon', new Map([['high', opt1], ['low', opt2]])]]);
  const scNode = {
    memoizedProps: {
      value: { modelOptions: [opt1, opt2], effortIndex: effMap, selectedModel: opt1 },
      footerExtra,
    },
    return: {
      memoizedProps: {
        setIsOpen() {},
        setSelectedModel() {},
        modelOptions: [opt1, opt2],
        selectedModel: opt1,
        conversationId: undefined,
        placement: 'top',
      },
      return: null,
    },
  };
  trig.__reactFiber$test = { memoizedProps: {}, return: scNode };
}

test('readAgentFooter enforces host lwe visibility gate and filters disabled agents', () => {
  const { mods } = createHarness('zh-CN');
  const mf = mods.modelFiber;

  assert.equal(mf.readAgentFooter(null), null);
  assert.equal(mf.readAgentFooter({ agentScriptsEnabled: false, agentCustomizations: [] }), null);

  // hideAgentSelectorIfEmpty === true with 0 enabled agents and no selection -> hidden
  assert.equal(
    mf.readAgentFooter({
      agentScriptsEnabled: true,
      isLoadingAgentScripts: false,
      agentScriptsError: null,
      hideAgentSelectorIfEmpty: true,
      agentCustomizations: [{ path: '/a.md', agent: { name: 'Disabled', disabled: true } }],
      selectedAgentScriptItem: null,
    }),
    null
  );

  // Visible when selected exists even if hideIfEmpty === true and list is empty
  const withSel = mf.readAgentFooter({
    agentScriptsEnabled: true,
    hideAgentSelectorIfEmpty: true,
    agentCustomizations: [],
    selectedAgentScriptItem: { path: '/x.md', agent: { name: 'Reviewer' } },
  });
  assert.ok(withSel);
  assert.equal(mf.getAgentItemName(withSel.selected), 'Reviewer');

  // Visible when loading or error exists
  assert.ok(
    mf.readAgentFooter({
      agentScriptsEnabled: true,
      isLoadingAgentScripts: true,
      hideAgentSelectorIfEmpty: true,
      agentCustomizations: [],
    })
  );
  assert.ok(
    mf.readAgentFooter({
      agentScriptsEnabled: true,
      agentScriptsError: 'disk timeout',
      hideAgentSelectorIfEmpty: true,
      agentCustomizations: [],
    })
  );

  // Filters disabled entries out of items
  const active = mf.readAgentFooter({
    agentScriptsEnabled: true,
    agentCustomizations: [
      { path: '/1.md', agent: { name: 'Architect', disabled: false } },
      { path: '/2.md', agent: { name: 'Muted', disabled: true } },
    ],
  });
  assert.equal(active.items.length, 1);
  assert.equal(mf.getAgentItemName(active.items[0]), 'Architect');
});

test('model picker renders no Agent row when footerExtra is absent (existing conversation)', () => {
  const { doc, mkEl, mods } = createHarness('zh-CN');
  const trig = mkEl('button', { 'data-testid': 'model-selector-trigger' });
  trig.textContent = 'Gemini 4 Neon (High)';
  attachModelFiber(trig, undefined);
  doc.body.appendChild(trig);

  const ctrl = mods.createModelPickerController();
  trig.click();
  assert.equal(ctrl.isOpen(), true);
  assert.equal(doc.querySelector('[data-testid="borealis-agent-entry"]'), null);
  assert.equal(doc.querySelector('[data-testid="borealis-agent-subcard"]'), null);
  assert.equal(ctrl.getDebugState().agentFooterVisible, false);
  // A2: trigger stays clean with no custom agent badge
  assert.equal(trig.querySelector('.ag-br-mp-agent-val'), null);
  ctrl.destroy();
});

test('model picker renders Agent footer row + secondary subcard, refreshes, switches, warms pop, and falls back natively', () => {
  const { doc, mkEl, warmCalls, mods } = createHarness('zh-CN');
  const trig = mkEl('button', { 'data-testid': 'model-selector-trigger' });
  trig.textContent = 'Gemini 4 Neon (High)';
  let nativeTriggerClicks = 0;
  trig.onclick = () => {
    nativeTriggerClicks += 1;
  };

  const agentA = { path: '/agents/reviewer.md', agent: { name: 'Code Reviewer', description: 'Strict diff review' } };
  const agentB = { path: '/agents/designer.md', agent: { name: 'UI Sculptor', disabled: false } };
  const agentOff = { path: '/agents/off.md', agent: { name: 'Disabled One', disabled: true } };
  let refreshCount = 0;
  const selections = [];
  const footerExtra = {
    props: {
      agentScriptsEnabled: true,
      selectedAgentScriptItem: null,
      setSelectedAgentScriptItem(agent, p) {
        selections.push([agent, p]);
        footerExtra.props.selectedAgentScriptItem = agent ? { agent, path: p } : null;
      },
      agentCustomizations: [agentA, agentB, agentOff],
      refreshAgentScripts() {
        refreshCount += 1;
      },
      isLoadingAgentScripts: false,
      agentScriptsError: null,
      hideAgentSelectorIfEmpty: false,
    },
  };
  attachModelFiber(trig, footerExtra);
  doc.body.appendChild(trig);

  const ctrl = mods.createModelPickerController();
  trig.click();
  assert.equal(ctrl.isOpen(), true);
  assert.equal(nativeTriggerClicks, 0, 'Borealis intercepts first trigger click');

  const entry = doc.querySelector('[data-testid="borealis-agent-entry"]');
  const subcard = doc.querySelector('[data-testid="borealis-agent-subcard"]');
  assert.ok(entry, 'Agent footer row rendered inside model picker');
  assert.ok(subcard, 'Agent secondary subcard mounted');
  assert.equal(entry.querySelector('.ag-br-mp-agent-val').textContent, '默认');
  assert.equal(subcard.getAttribute('data-open'), '0');
  // A2: composer trigger has zero extra badges
  assert.equal(trig.querySelector('[data-testid="borealis-agent-entry"]'), null);

  // Open secondary subcard -> triggers refreshAgentScripts + warms pop sheet
  warmCalls.length = 0;
  entry.click();
  assert.equal(subcard.getAttribute('data-open'), '1');
  assert.equal(entry.getAttribute('data-sub-open'), 'true');
  assert.equal(refreshCount, 1, 'opening subcard calls refreshAgentScripts once');
  assert.ok(
    warmCalls.some((c) => c[0] === 'pop' && c[1] === 560 && c[2] === 1),
    'opening subcard warms pop sheet'
  );

  // Only Default + 2 enabled agents rendered (disabled agent excluded)
  const opts = subcard.querySelectorAll('[role="option"]');
  assert.equal(opts.length, 3);
  assert.equal(opts[0].getAttribute('aria-selected'), 'true');

  // Select custom agent A
  opts[1].click();
  assert.equal(selections.length, 1);
  assert.equal(selections[0][0], agentA.agent);
  assert.equal(selections[0][1], agentA.path);
  assert.equal(entry.getAttribute('data-has-agent'), '1');
  assert.equal(entry.querySelector('.ag-br-mp-agent-val').textContent, 'Code Reviewer');
  assert.equal(opts[1].getAttribute('aria-selected'), 'true');
  assert.equal(opts[0].getAttribute('aria-selected'), 'false');

  // Switch back to Default
  opts[0].click();
  assert.equal(selections.length, 2);
  assert.equal(selections[1][0], undefined);
  assert.equal(entry.getAttribute('data-has-agent'), null);
  assert.equal(entry.querySelector('.ag-br-mp-agent-val').textContent, '默认');
  assert.equal(opts[0].getAttribute('aria-selected'), 'true');

  // Click Manage / New (Native): closes Borealis picker, warms set + pop, forwards passOnce click to native trigger
  warmCalls.length = 0;
  const manageBtn = subcard.querySelector('[data-testid="borealis-agent-manage-native"]');
  assert.ok(manageBtn);
  manageBtn.click();
  assert.equal(ctrl.isOpen(), false, 'Borealis picker closed cleanly');
  assert.equal(nativeTriggerClicks, 1, 'passOnce forwards single click to native trigger');
  assert.ok(warmCalls.some((c) => c[0] === 'set' && c[1] === 560 && c[2] === 1), 'warms set sheet for native modal');
  assert.ok(warmCalls.some((c) => c[0] === 'pop' && c[1] === 560 && c[2] === 1), 'warms pop sheet for native menu');
  ctrl.destroy();
});

test('Agent selector supports English labels and CSS stays inside BR_POP slice with zero hygiene violations', () => {
  const { doc, mkEl, mods } = createHarness('en-US');
  const trig = mkEl('button', { 'data-testid': 'model-selector-trigger' });
  trig.textContent = 'Gemini 4 Neon (High)';
  attachModelFiber(trig, {
    props: {
      agentScriptsEnabled: true,
      agentCustomizations: [],
      isLoadingAgentScripts: false,
      agentScriptsError: null,
      hideAgentSelectorIfEmpty: false,
    },
  });
  doc.body.appendChild(trig);

  const ctrl = mods.createModelPickerController();
  trig.click();
  const entry = doc.querySelector('[data-testid="borealis-agent-entry"]');
  const manageBtn = doc.querySelector('[data-testid="borealis-agent-manage-native"]');
  assert.ok(entry.textContent.includes('Custom Agent'));
  assert.equal(entry.querySelector('.ag-br-mp-agent-val').textContent, 'Default');
  assert.ok(manageBtn.textContent.includes('Manage / New (Native)'));
  ctrl.destroy();

  const compCss = readCandGroup('borealis-styles-composer.css');
  const popBlocks = compCss.match(/\/\*!?@BR_POP_S\*\/[\s\S]*?\/\*!?@BR_POP_E\*\//g) || [];
  const popSlice = popBlocks.join('\n');
  assert.ok(popSlice.includes('.ag-br-mp-agent-row'), 'agent row CSS must live inside BR_POP slice');
  assert.ok(popSlice.includes('.ag-br-agent-subcard'), 'agent subcard CSS must live inside BR_POP slice');
  assert.ok(popSlice.includes('.ag-br-agent-manage'), 'agent manage button CSS must live inside BR_POP slice');
});
