import fs from 'node:fs';
import path from 'node:path';
import { writeFileAtomicSync } from './config-store.mjs';
import { MAX_METADATA_BYTES, resolvePaths } from './constants.mjs';

function readRegularJsonSync(filePath, maxBytes = MAX_METADATA_BYTES) {
  try {
    if (!filePath || !fs.existsSync(filePath)) return null;
    const st = fs.lstatSync(filePath);
    if (st.isSymbolicLink() || !st.isFile() || st.size > maxBytes) return null;
    const text = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function defaultIsPidAlive(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    // Signal 0 is silent & AV-safe on Windows/macOS/Linux (never spawns PowerShell/tasklist).
    process.kill(n, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === 'EPERM');
  }
}

export function readDaemonLock(pidFile) {
  try {
    if (!pidFile || !fs.existsSync(pidFile)) return { pid: 0, token: '', valid: false };
    const st = fs.lstatSync(pidFile);
    if (st.isSymbolicLink() || !st.isFile() || st.size > 4096) {
      return { pid: 0, token: '', valid: false };
    }
    const raw = fs.readFileSync(pidFile, 'utf8').trim();
    if (!raw) return { pid: 0, token: '', valid: false };
    if (/^\d+$/.test(raw)) {
      const pid = Number.parseInt(raw, 10);
      return { pid: Number.isInteger(pid) && pid > 0 ? pid : 0, token: '', valid: pid > 0 };
    }
    const parsed = JSON.parse(raw);
    const pid = Number(parsed?.pid);
    const token = typeof parsed?.token === 'string' ? parsed.token.trim() : '';
    const valid = Number.isInteger(pid) && pid > 0;
    return { pid: valid ? pid : 0, token, valid };
  } catch {
    return { pid: 0, token: '', valid: false };
  }
}

const PRISM_IDS = Object.freeze(['obsidian-prism', 'antigravity-prism']);
const MASTER_SIGNAL_MAX_BYTES = 64 * 1024;
const MASTER_LEASE_DEFAULT_MS = 180_000;
const MASTER_LEASE_MAX_MS = 10 * 60_000;

export function readPrismMasterSignal(signalPath, opts = {}) {
  const empty = { present: false, active: false, expired: false, pid: 0, instanceId: '', themeId: '', reason: 'absent' };
  if (!signalPath) return empty;
  let st;
  try {
    st = fs.lstatSync(signalPath);
  } catch {
    return empty;
  }
  if (st.isSymbolicLink()) {
    return { ...empty, present: true, reason: 'symlink-refused' };
  }
  if (!st.isFile() || st.size > MASTER_SIGNAL_MAX_BYTES) {
    return { ...empty, present: true, reason: 'invalid-file' };
  }
  let data;
  try {
    const text = fs.readFileSync(signalPath, 'utf8').replace(/^\uFEFF/, '');
    data = JSON.parse(text);
  } catch {
    return { ...empty, present: true, reason: 'malformed-json' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ...empty, present: true, reason: 'malformed-json' };
  }
  if (data.master !== 'obsidian-prism') {
    return { ...empty, present: true, reason: 'wrong-master' };
  }
  if (data.active !== true) {
    return { ...empty, present: true, reason: 'inactive' };
  }
  if (data.instanceId !== undefined && (typeof data.instanceId !== 'string' || !data.instanceId.trim())) {
    return { ...empty, present: true, reason: 'invalid-instance' };
  }
  const now = typeof opts.now === 'number' && Number.isFinite(opts.now) ? opts.now : Date.now();
  const rawLease = Number(data.leaseMs);
  const leaseMs = Number.isFinite(rawLease) && rawLease > 0 ? Math.min(rawLease, MASTER_LEASE_MAX_MS) : MASTER_LEASE_DEFAULT_MS;
  const expMs = typeof data.expiresAt === 'string' ? Date.parse(data.expiresAt) : Number(data.expiresAt);
  const updRaw = data.updatedAt ?? data.heartbeatAt;
  const updMs = typeof updRaw === 'string' ? Date.parse(updRaw) : Number(updRaw);
  const validUntil = Number.isFinite(expMs) ? expMs : (Number.isFinite(updMs) ? updMs + leaseMs : NaN);
  if (!Number.isFinite(validUntil) || validUntil <= now) {
    return { ...empty, present: true, expired: true, reason: 'lease-expired' };
  }
  const rawPid = Number(data.pid);
  const pid = Number.isInteger(rawPid) && rawPid > 0 ? rawPid : 0;
  return {
    present: true,
    active: true,
    expired: false,
    pid,
    instanceId: typeof data.instanceId === 'string' ? data.instanceId.trim() : '',
    themeId: typeof data.themeId === 'string' ? data.themeId.trim() : '',
    expiresAt: validUntil,
    reason: 'master-lease-active',
  };
}

function readPluginEntry(cfg, id) {
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) return null;
  const nested = cfg.plugins && typeof cfg.plugins === 'object' && !Array.isArray(cfg.plugins)
    ? cfg.plugins[id]
    : undefined;
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) return nested;
  const direct = cfg[id];
  if (direct && typeof direct === 'object' && !Array.isArray(direct)) return direct;
  return null;
}

function resolveEnabledState(hostCfg, pluginsCfg) {
  const obsEntries = [readPluginEntry(hostCfg, 'obsidian-prism'), readPluginEntry(pluginsCfg, 'obsidian-prism')].filter(Boolean);
  for (const e of obsEntries) {
    if (e.enabled === false) return { enabled: false, explicitEnabled: false };
  }
  for (const e of obsEntries) {
    if (e.enabled === true) return { enabled: true, explicitEnabled: true };
  }
  const legacyEntries = [readPluginEntry(hostCfg, 'antigravity-prism'), readPluginEntry(pluginsCfg, 'antigravity-prism')].filter(Boolean);
  for (const e of legacyEntries) {
    if (e.enabled === false) return { enabled: false, explicitEnabled: false };
  }
  for (const e of legacyEntries) {
    if (e.enabled === true) return { enabled: true, explicitEnabled: true };
  }
  return { enabled: true, explicitEnabled: false };
}

export function detectPrismStatus(opts = {}) {
  const paths = resolvePaths(opts);
  const masterSignalPath = paths.prismMasterSignalPath || path.join(path.dirname(paths.hostConfigPath), '.obsidian-prism-master.json');
  const masterSignal = readPrismMasterSignal(masterSignalPath, opts);
  const prismManifestPath = path.join(paths.prismPluginDir, 'plugin.json');
  const manifest = readRegularJsonSync(prismManifestPath);
  const validName = !manifest?.name || PRISM_IDS.includes(String(manifest.name).trim());
  const installed = Boolean(manifest && validName);

  if (!installed) {
    if (masterSignal.active) {
      return {
        installed: false,
        enabled: true,
        explicitEnabled: false,
        daemonAlive: false,
        masterLeaseActive: true,
        active: true,
        shouldYield: true,
        pid: masterSignal.pid,
        reason: 'master-lease-active',
      };
    }
    return {
      installed: false,
      enabled: false,
      explicitEnabled: false,
      daemonAlive: false,
      masterLeaseActive: false,
      active: false,
      shouldYield: false,
      pid: 0,
      reason: 'not-installed',
    };
  }

  const hostCfg = readRegularJsonSync(paths.hostConfigPath);
  const pluginsCfg = readRegularJsonSync(paths.pluginsConfigPath);
  const { enabled, explicitEnabled } = resolveEnabledState(hostCfg, pluginsCfg);

  if (!enabled) {
    return {
      installed: true,
      enabled: false,
      explicitEnabled: false,
      daemonAlive: false,
      masterLeaseActive: false,
      active: false,
      shouldYield: false,
      pid: 0,
      reason: 'disabled-in-host-config',
    };
  }

  const lock = readDaemonLock(path.join(paths.prismPluginDir, '.daemon.pid'));
  const checkAlive = typeof opts.isPidAlive === 'function' ? opts.isPidAlive : defaultIsPidAlive;
  let daemonAlive = false;
  if (lock.valid && lock.pid > 0) {
    try {
      daemonAlive = Boolean(checkAlive(lock.pid, lock));
    } catch {
      daemonAlive = false;
    }
  }

  if (daemonAlive) {
    return {
      installed: true,
      enabled: true,
      explicitEnabled,
      daemonAlive: true,
      masterLeaseActive: masterSignal.active,
      active: true,
      shouldYield: true,
      pid: lock.pid,
      reason: 'daemon-alive',
    };
  }

  if (masterSignal.active) {
    return {
      installed: true,
      enabled: true,
      explicitEnabled,
      daemonAlive: false,
      masterLeaseActive: true,
      active: true,
      shouldYield: true,
      pid: masterSignal.pid,
      reason: 'master-lease-active',
    };
  }

  return {
    installed: true,
    enabled: true,
    explicitEnabled,
    daemonAlive: false,
    masterLeaseActive: false,
    active: false,
    shouldYield: Boolean(explicitEnabled),
    pid: 0,
    reason: lock.valid ? 'pid-not-alive' : 'no-pid-lock',
  };
}

export function notifyPrismConfigRefresh(opts = {}) {
  const paths = resolvePaths(opts);
  const clearCache = opts.clearBundleCache !== false;
  let cacheCleared = false;
  let configTouched = false;

  if (clearCache) {
    try {
      if (fs.existsSync(paths.prismBundleCachePath)) {
        const dirSt = fs.lstatSync(path.dirname(paths.prismBundleCachePath));
        const fileSt = fs.lstatSync(paths.prismBundleCachePath);
        if (!dirSt.isSymbolicLink() && !fileSt.isSymbolicLink() && fileSt.isFile()) {
          fs.unlinkSync(paths.prismBundleCachePath);
          cacheCleared = true;
        }
      }
    } catch {}
  }

  try {
    const cfg = readRegularJsonSync(paths.prismConfigPath);
    if (cfg) {
      const next = { ...cfg, _borealisSyncAt: Date.now() };
      writeFileAtomicSync(paths.prismConfigPath, `${JSON.stringify(next, null, 2)}\n`);
      configTouched = true;
    }
  } catch {
    configTouched = false;
  }

  return { ok: cacheCleared || configTouched, cacheCleared, configTouched };
}

// Explicit enablement survives PID changes. Watch parent directories so atomic
// replacements and plugin removal wake the sidecar without a periodic timer.
export function watchPrismOwnership(paths, persistent, wake) {
  // Windows Node libuv fs.watch aborts via an uncatchable C assertion (fs-event.c:72)
  // when atomic renameSync occurs inside a watched directory; fall back to polling.
  if (process.platform === 'win32') return null;
  const targets = new Map();
  for (const file of [paths.hostConfigPath, paths.pluginsConfigPath, paths.prismMasterSignalPath,
    paths.prismPluginDir, path.join(paths.prismPluginDir, 'plugin.json')].filter(Boolean)) {
    const parent = path.dirname(file);
    if (!targets.has(parent)) targets.set(parent, new Set());
    targets.get(parent).add(path.basename(file).toLowerCase());
  }
  const handles = [];
  let active = true;
  const close = () => {
    active = false;
    for (const watcher of handles.splice(0)) watcher.close();
  };
  const signal = () => {
    if (!active) return;
    close();
    wake();
  };
  try {
    for (const [dir, names] of targets) {
      const watcher = fs.watch(dir, { persistent }, (_, name) => {
        if (!name || names.has(String(name).toLowerCase())) signal();
      });
      handles.push(watcher);
      watcher.once('error', signal);
      watcher.once('close', signal);
    }
    return close;
  } catch {
    close();
    return null;
  }
}
