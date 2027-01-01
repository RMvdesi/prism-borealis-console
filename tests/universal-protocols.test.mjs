import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { candidate } from '../build/candidate.mjs';
import { detectPrismStatus, readPrismMasterSignal } from '../standalone/prism-detector.mjs';
import { createRuntimeEnv } from './home-runtime-fixture.mjs';

const { files, plan } = candidate();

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

function writeJson(filePath, obj) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(obj, null, 2)}\n`, 'utf8');
}

function fireEvt(target, type, detail) {
  const ev = detail !== undefined ? { type, detail } : { type };
  target.dispatchEvent(ev);
}

test('action-orb and ambient-stage handle ag-theme:vt-* and ag-br:vt-* idempotently across single, legacy, dual, and overlapping cycles', () => {
  const { win, doc, MiniNode } = createRuntimeEnv();
  const box = new MiniNode('div');
  box.setAttribute('data-testid', 'agent-input-box');
  const ed = new MiniNode('div');
  ed.setAttribute('contenteditable', 'true');
  ed.textContent = 'hello';
  const voice = new MiniNode('button');
  voice.setAttribute('data-testid', 'voice-start-button');
  box.appendChild(ed);
  box.appendChild(voice);
  doc.body.appendChild(box);

  for (const rel of [...plan.groups['borealis-action-orb.js'], ...plan.groups['borealis-ambient-stage.js']]) {
    vm.runInNewContext(files.get(rel).toString(), win, { filename: rel });
  }

  let orbPauses = 0;
  let orbResumes = 0;
  const origCaf = win.cancelAnimationFrame;
  const origRaf = win.requestAnimationFrame;
  win.cancelAnimationFrame = (id) => {
    orbPauses += 1;
    return origCaf(id);
  };
  win.requestAnimationFrame = (fn) => {
    orbResumes += 1;
    return origRaf(fn);
  };

  const orb = win.__agPrismBorealisModules.createActionOrbController({
    root: win,
    doc,
    isSuspended: () => false,
    getPreset: () => 'terracotta',
    getPolarity: () => 'dark',
    getMotionLevel: () => 'ultra',
    isHomeMode: () => false,
  });
  orb.syncDom();
  assert.equal(orb.getStateSummary().vtPaused, false);

  // 1) Standard event alone
  fireEvt(win, 'ag-theme:vt-pause', { cycleId: 1, themeId: 'borealis' });
  assert.equal(orb.getStateSummary().vtPaused, true);
  fireEvt(win, 'ag-theme:vt-resume', { cycleId: 1, themeId: 'borealis' });
  assert.equal(orb.getStateSummary().vtPaused, false);

  // 2) Legacy event alone (no cycleId)
  fireEvt(win, 'ag-br:vt-pause');
  assert.equal(orb.getStateSummary().vtPaused, true);
  fireEvt(win, 'ag-br:vt-resume');
  assert.equal(orb.getStateSummary().vtPaused, false);

  // 3) Synchronous dual emit with same cycleId must stay strictly idempotent
  const pausesBefore = orbPauses;
  const resumesBefore = orbResumes;
  fireEvt(win, 'ag-theme:vt-pause', { cycleId: 7, themeId: 'borealis' });
  fireEvt(win, 'ag-br:vt-pause', { cycleId: 7, themeId: 'borealis' });
  assert.equal(orb.getStateSummary().vtPaused, true);
  assert.ok(orbPauses - pausesBefore <= 1, 'dual pause must not run pause twice');

  // Overlapping cycle 8 supersedes cycle 7; stale cycle 7 resume must be ignored
  fireEvt(win, 'ag-theme:vt-pause', { cycleId: 8, themeId: 'borealis' });
  fireEvt(win, 'ag-theme:vt-resume', { cycleId: 7, themeId: 'borealis' });
  assert.equal(orb.getStateSummary().vtPaused, true, 'stale cycleId resume must not unpause newer cycle');

  fireEvt(win, 'ag-theme:vt-resume', { cycleId: 8, themeId: 'borealis' });
  const resumesAfterFirst = orbResumes;
  fireEvt(win, 'ag-br:vt-resume', { cycleId: 8, themeId: 'borealis' });
  assert.equal(orb.getStateSummary().vtPaused, false);
  assert.equal(orbResumes, resumesAfterFirst, 'duplicate resume must not re-schedule rAF');
  assert.ok(resumesAfterFirst >= resumesBefore);

  // Ambient stage also listens to both event names idempotently
  const ambient = win.__agPrismBorealisModules.ambientStage.create({
    root: win,
    doc,
    preset: 'terracotta',
    polarity: 'dark',
    motionLevel: 'ultra',
  });
  fireEvt(win, 'ag-theme:vt-pause', { cycleId: 11 });
  fireEvt(win, 'ag-br:vt-pause', { cycleId: 11 });
  fireEvt(win, 'ag-theme:vt-pause', { cycleId: 12 });
  fireEvt(win, 'ag-theme:vt-resume', { cycleId: 11 });
  fireEvt(win, 'ag-theme:vt-resume', { cycleId: 12 });
  fireEvt(win, 'ag-br:vt-resume', { cycleId: 12 });
  ambient.destroy();
  orb.destroy();
});

test('home-stage, client, and sidebar CSS support dual VT freeze events and attributes cleanly', async () => {
  const { win, doc, MiniNode, flushTimers } = createRuntimeEnv();
  const home = new MiniNode('div');
  home.className = 'agy-home';
  const sbSplit = new MiniNode('div');
  sbSplit.setAttribute('data-testid', 'sidebar-split');
  const sbPane = new MiniNode('div');
  sbSplit.appendChild(sbPane);
  const tb = new MiniNode('div');
  tb.setAttribute('data-testid', 'pane-titlebar-toolbar');
  doc.body.appendChild(home);
  doc.body.appendChild(sbSplit);
  doc.body.appendChild(tb);

  for (const name of ['home-popovers', 'home-theater', 'home-living', 'home-orb-lite', 'home-stage', 'client']) {
    for (const rel of plan.groups[`borealis-${name}.js`]) {
      vm.runInNewContext(files.get(rel).toString(), win, { filename: rel });
    }
  }

  const emitted = [];
  for (const nm of ['ag-theme:vt-pause', 'ag-br:vt-pause', 'ag-theme:vt-resume', 'ag-br:vt-resume']) {
    win.addEventListener(nm, (ev) => emitted.push({ name: nm, cycleId: ev?.detail?.cycleId }));
  }

  let resolveVt;
  doc.startViewTransition = (cb) => {
    const p = Promise.resolve(cb());
    const fin = new Promise((r) => {
      resolveVt = r;
    });
    return { updateCallbackDone: p, finished: fin, skipTransition() {} };
  };

  const pack = win.__agPrismThemePack;
  pack.init({ themeId: 'borealis', cssText: 'html{}' });

  // Trigger borealis anchor reveal -> dual-stamps attributes & dual-emits events with matching cycleId
  win.__agBrAnchorReveal(null, () => {});
  assert.equal(doc.documentElement.getAttribute('data-ag-theme-vt-freeze'), '1');
  assert.equal(doc.documentElement.getAttribute('data-ag-br-vt-freeze'), '1');
  assert.equal(tb.getAttribute('data-ag-theme-vt-freeze'), '1');
  assert.equal(tb.getAttribute('data-ag-br-vt-freeze'), '1');
  const pauses = emitted.filter((e) => e.name.endsWith(':vt-pause'));
  assert.equal(pauses.length, 2);
  assert.equal(pauses[0].name, 'ag-theme:vt-pause');
  assert.equal(pauses[1].name, 'ag-br:vt-pause');
  assert.ok(pauses[0].cycleId > 0 && pauses[0].cycleId === pauses[1].cycleId);

  // Finish VT -> clears both attributes and emits both resumes with same cycleId
  resolveVt();
  await new Promise((r) => setImmediate(r));
  flushTimers(400);
  assert.equal(doc.documentElement.getAttribute('data-ag-theme-vt-freeze'), null);
  assert.equal(doc.documentElement.getAttribute('data-ag-br-vt-freeze'), null);
  assert.equal(tb.getAttribute('data-ag-theme-vt-freeze'), null);
  assert.equal(tb.getAttribute('data-ag-br-vt-freeze'), null);
  const resumes = emitted.filter((e) => e.name.endsWith(':vt-resume'));
  assert.equal(resumes.length, 2);
  assert.equal(resumes[0].cycleId, pauses[0].cycleId);
  assert.equal(resumes[1].cycleId, pauses[0].cycleId);

  // External host dual-emit with same cycleId keeps client transitioning state accurate
  fireEvt(win, 'ag-theme:vt-pause', { cycleId: 42 });
  fireEvt(win, 'ag-br:vt-pause', { cycleId: 42 });
  fireEvt(win, 'ag-theme:vt-resume', { cycleId: 42 });
  fireEvt(win, 'ag-br:vt-resume', { cycleId: 42 });

  // Home stage idempotent dual-listen + clean destroy
  const stage = win.__agPrismBorealisModules.homeStage.createHomeStageController(doc, { initialOrbMode: 'static' });
  fireEvt(win, 'ag-theme:vt-pause', { cycleId: 55 });
  fireEvt(win, 'ag-br:vt-pause', { cycleId: 55 });
  fireEvt(doc, 'ag-theme:vt-pause', { cycleId: 55 });
  fireEvt(doc, 'ag-br:vt-pause', { cycleId: 55 });
  fireEvt(win, 'ag-theme:vt-resume', { cycleId: 55 });
  fireEvt(win, 'ag-br:vt-resume', { cycleId: 55 });
  stage.destroy();
  pack.destroy();

  const sbCss = readCandGroup('borealis-styles-sidebar.css');
  assert.ok(sbCss.includes('[data-ag-br-vt-freeze="1"]'));
  assert.ok(sbCss.includes('[data-ag-theme-vt-freeze="1"]'));
});

test('prism-detector recognizes active single-master lease and safely ignores expired, inactive, symlink, malformed, and absent files', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'br-master-lease-'));
  try {
    const geminiDir = path.join(root, '.gemini');
    const cfgDir = path.join(geminiDir, 'config');
    const prismPluginDir = path.join(cfgDir, 'plugins', 'obsidian-prism');
    const signalPath = path.join(cfgDir, '.obsidian-prism-master.json');
    const now = Date.parse('2027-01-01T12:00:00.000Z');

    // 1) Legacy absent signal file -> 100% backward compatible (not installed -> no yield)
    const sAbsent = detectPrismStatus({ homeDir: root, geminiDir, now });
    assert.equal(sAbsent.shouldYield, false);
    assert.equal(sAbsent.masterLeaseActive, false);
    assert.equal(sAbsent.reason, 'not-installed');

    // 2) Active lease yields cleanly even without .daemon.pid or plugin.json
    writeJson(signalPath, {
      master: 'obsidian-prism',
      active: true,
      instanceId: 'inst-1',
      pid: 31337,
      themeId: 'borealis',
      updatedAt: new Date(now - 20_000).toISOString(),
      expiresAt: new Date(now + 160_000).toISOString(),
    });
    const sActiveNoPlugin = detectPrismStatus({ homeDir: root, geminiDir, now });
    assert.equal(sActiveNoPlugin.active, true);
    assert.equal(sActiveNoPlugin.masterLeaseActive, true);
    assert.equal(sActiveNoPlugin.shouldYield, true);
    assert.equal(sActiveNoPlugin.pid, 31337);
    assert.equal(sActiveNoPlugin.reason, 'master-lease-active');

    // 3) Installed + enabled (implicit) + dead pid + active lease -> yields via master lease
    writeJson(path.join(prismPluginDir, 'plugin.json'), { name: 'obsidian-prism', version: '1.1.7' });
    writeJson(path.join(prismPluginDir, '.daemon.pid'), { pid: 999999 });
    const sInstalledActive = detectPrismStatus({ homeDir: root, geminiDir, now, isPidAlive: () => false });
    assert.equal(sInstalledActive.active, true);
    assert.equal(sInstalledActive.masterLeaseActive, true);
    assert.equal(sInstalledActive.shouldYield, true);
    assert.equal(sInstalledActive.reason, 'master-lease-active');

    // 4) Active lease using updatedAt/heartbeatAt + leaseMs fallback (no expiresAt)
    writeJson(signalPath, {
      master: 'obsidian-prism',
      active: true,
      instanceId: 'inst-2',
      heartbeatAt: new Date(now - 30_000).toISOString(),
      leaseMs: 180_000,
    });
    const sigFallback = readPrismMasterSignal(signalPath, { now });
    assert.equal(sigFallback.active, true);

    // 5) Expired lease -> standalone resurges cleanly (does NOT deadlock)
    writeJson(signalPath, {
      master: 'obsidian-prism',
      active: true,
      instanceId: 'inst-3',
      updatedAt: new Date(now - 300_000).toISOString(),
      expiresAt: new Date(now - 10_000).toISOString(),
    });
    const sExpired = detectPrismStatus({ homeDir: root, geminiDir, now, isPidAlive: () => false });
    assert.equal(sExpired.active, false);
    assert.equal(sExpired.masterLeaseActive, false);
    assert.equal(sExpired.shouldYield, false);
    assert.equal(sExpired.reason, 'pid-not-alive');

    // 6) active: false -> standalone resurges cleanly
    writeJson(signalPath, {
      master: 'obsidian-prism',
      active: false,
      instanceId: 'inst-4',
      updatedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 180_000).toISOString(),
    });
    const sInactive = detectPrismStatus({ homeDir: root, geminiDir, now, isPidAlive: () => false });
    assert.equal(sInactive.active, false);
    assert.equal(sInactive.masterLeaseActive, false);
    assert.equal(sInactive.shouldYield, false);

    // 7) Malformed JSON -> safely ignored with zero throw
    fs.writeFileSync(signalPath, '{broken json', 'utf8');
    const sMalformed = detectPrismStatus({ homeDir: root, geminiDir, now, isPidAlive: () => false });
    assert.equal(sMalformed.active, false);
    assert.equal(sMalformed.masterLeaseActive, false);
    assert.equal(sMalformed.shouldYield, false);

    // 8) Symlink signal file -> strictly refused via lstatSync
    const decoyPath = path.join(root, 'decoy.json');
    writeJson(decoyPath, {
      master: 'obsidian-prism',
      active: true,
      instanceId: 'decoy',
      expiresAt: new Date(now + 180_000).toISOString(),
    });
    fs.unlinkSync(signalPath);
    let symlinkCreated = false;
    try {
      fs.symlinkSync(decoyPath, signalPath, 'file');
      symlinkCreated = true;
    } catch {}
    if (symlinkCreated) {
      const symRes = readPrismMasterSignal(signalPath, { now });
      assert.equal(symRes.active, false);
      assert.equal(symRes.reason, 'symlink-refused');
      const sSym = detectPrismStatus({ homeDir: root, geminiDir, now, isPidAlive: () => false });
      assert.equal(sSym.shouldYield, false);
      assert.equal(sSym.masterLeaseActive, false);
    }

    // 9) Explicitly disabled in host config overrides even an active lease
    try { fs.unlinkSync(signalPath); } catch {}
    writeJson(signalPath, {
      master: 'obsidian-prism',
      active: true,
      instanceId: 'inst-5',
      expiresAt: new Date(now + 180_000).toISOString(),
    });
    writeJson(path.join(cfgDir, 'config.json'), { plugins: { 'obsidian-prism': { enabled: false } } });
    const sDisabled = detectPrismStatus({ homeDir: root, geminiDir, now, isPidAlive: () => true });
    assert.equal(sDisabled.enabled, false);
    assert.equal(sDisabled.shouldYield, false);
    assert.equal(sDisabled.reason, 'disabled-in-host-config');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
