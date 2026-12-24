(function (root) {
'use strict';
if (!root) return;
const mods = (root.__agPrismBorealisModules = root.__agPrismBorealisModules || {});
const SAFE_IMG_RE = /^(?:https?:\/\/|data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);(?:base64|utf8),|blob:)/i;
const PRIVACY_RE = /(?:hide\s+name\s+and\s+email|隐藏姓名和邮箱|隱藏姓名與電子郵件|名前とメールを非表示|이름\s*및\s*이메일\s*숨기기)/i;
const AVATAR_TONES = Object.freeze(['#1a73e8', '#0b8043', '#d93025', '#f29900', '#8e24aa', '#00897b']);
let cachedStore = null;
let cachedStoreDoc = null;
const safe = (fn) => { try { return fn(); } catch { return null; } };
const OP_STEP_STATUS = new Set([1, 2, 8, 9, 11]);
const QUESTION_TOOL_RE = /^(?:ask_question|ask_user_question|request_user_input)$/i;
const SUBAGENT_CASE_RE = /^(?:invokeSubagent|browserSubagent|computerSubagent|swarm|swarmAdd|manageSwarm|spawnWorker)$/i;
const SUBAGENT_TOOL_RE = /^(?:invoke_subagent|browser_subagent|computer_subagent|subagent|swarm)$/i;
const BROWSER_STEP_RE = /^(?:browserSubagent|computerSubagent|openBrowserUrl|clickBrowserPixel|captureBrowserScreenshot|browser_subagent|computer_subagent|open_browser_url|click_browser_pixel|capture_browser_screenshot)$/i;
const EDIT_STEP_RE = /^(?:codeAction|writeToFile|replaceFileContent|multiReplaceFileContent|editFile|writeFile|createFile|deleteFile|patchFile|applyPatch|updateArtifact|editNotebook|write_to_file|replace_file_content|multi_replace_file_content|edit_file|write_file|create_file|delete_file|patch_file|apply_patch|code_action)$/i;
const EXEC_STEP_RE = /^(?:runCommand|sendCommandInput|executeCommand|commandStatus|backgroundTask|runShell|runTests|manageTask|run_command|send_command_input|execute_command|command_status|background_task|manage_task|terminal|bash|powershell|shell)$/i;
const AGENT_STEP_RE = /^(?:invokeSubagent|defineSubagent|manageSubagents|mcpTool|generateImage|listResources|readResource|runWorkflow|schedule|swarm|swarmAdd|manageSwarm|spawnWorker|postMessage|sendMessage|readBoard|swarmWait|waitTimer|timer|sleep|cron|updateSteps|updateFocus|askQuestion|invoke_subagent|define_subagent|manage_subagents|mcp_tool|generate_image|list_resources|read_resource|run_workflow|post_message|send_message|read_board|swarm_wait|wait_timer|update_steps|update_focus|ask_question|ask_user_question|request_user_input)$/i;
const AGENT_BROAD_RE = /(?:swarm|board|post.?message|send.?message|read.?board|schedule|timer|timed|wait.?timer|sleep|cron|workflow|subagent|mcp|update.?steps|update.?focus|ask.?question)/i;
const SEARCH_STEP_RE = /^(?:grepSearch|findByName|find|codeSearch|listDirectory|listDir|searchWeb|webSearch|glob|grep_search|find_by_name|code_search|list_dir|list_directory|search_web|web_search)$/i;
const READ_STEP_RE = /^(?:viewFile|viewFileOutline|viewCodeItem|viewContentChunk|readFile|readDocument|readTerminal|readUrlContent|view_file|view_file_outline|view_code_item|view_content_chunk|read_file|read_document|read_terminal|read_url_content)$/i;
const KIND_RANK = Object.freeze({ edit: 6, exec: 5, browser: 4, agent: 3, search: 2, read: 1 });
const ERR_ST_RE = /^(?:error|failed|cancell?ed)$/i;
const ACT_ST_RE = /^(?:running|active|pending|in_progress|streaming)$/i;
const DONE_ST_RE = /^(?:done|completed|finished|skipped)$/i;
function pickTone(s) {
let h = 0;
const str = String(s || 'U').toLowerCase();
for (let i = 0; i < str.length; i += 1) h = ((h * 31) + str.charCodeAt(i)) >>> 0;
return AVATAR_TONES[h % AVATAR_TONES.length];
}
function computeInitials(n, e) {
const c = String(n || '').trim(), p = c.split(/\s+/).filter(Boolean);
const ch = Array.from(c || String(e || 'U').trim())[0] || 'U';
const initial1 = /[a-z]/i.test(ch) ? ch.toUpperCase() : ch;
let initials = initial1;
if (p.length >= 2) { const a = Array.from(p[0])[0] || '', b = Array.from(p[p.length - 1])[0] || ''; if (a && b) initials = `${a}${b}`.toUpperCase(); }
else if (c.length >= 2 && /^[a-z0-9]/i.test(c)) initials = c.slice(0, 2).toUpperCase();
return { initials, initial1 };
}
function getCachedStore(doc) {
const d = doc || root.document;
if (cachedStore && (!d || cachedStoreDoc === d) && typeof cachedStore.getState === 'function') return cachedStore;
cachedStore = null;
cachedStoreDoc = null;
if (!d) return null;
const anchors = [];
const sels = ['[data-testid="conversation-list-sidebar"]', '[data-testid="overview-panel"]', '[data-testid="settings-main-scroller"]', '[data-testid="settings-sidebar"]', '[role="dialog"]', '[data-testid="conversation-view"]', '[data-testid="agent-input-box"]', '[data-testid="new-conversation-button"]', '.agy-home', '#root'];
for (let i = 0; i < sels.length; i += 1) {
const list = safe(() => d.querySelectorAll?.(sels[i]));
if (list) for (let j = 0; j < list.length && anchors.length < 18; j += 1) anchors.push(list[j]);
}
if (d.body?.firstElementChild) anchors.push(d.body.firstElementChild);
for (let i = 0; i < anchors.length; i += 1) {
const el = anchors[i];
if (!el) continue;
const fk = (safe(() => Object.keys(el)) || []).find((s) => s.startsWith('__reactFiber$') || s.startsWith('__reactContainer$'));
let f = fk ? el[fk] : null;
if (fk && fk.startsWith('__reactContainer$') && f?.stateNode?.current) f = f.stateNode.current;
for (let k = 0; f && k < 80; f = f.return, k += 1) {
const st = f.memoizedProps?.store || f.memoizedProps?.value?.store;
if (typeof st?.getState === 'function') { cachedStore = st; cachedStoreDoc = d; return cachedStore; }
for (let dep = f.dependencies?.firstContext; dep; dep = dep.next) {
const dst = dep.memoizedValue?.store;
if (typeof dst?.getState === 'function') { cachedStore = dst; cachedStoreDoc = d; return cachedStore; }
}
}
if (el.id === 'root' && fk && el[fk]) {
const q = [el[fk]];
for (let v = 0; q.length && v < 120; v += 1) {
const n = q.shift();
if (!n) continue;
const st = n.memoizedProps?.store || n.memoizedProps?.value?.store;
if (typeof st?.getState === 'function') { cachedStore = st; cachedStoreDoc = d; return cachedStore; }
if (n.child) q.push(n.child);
if (n.sibling) q.push(n.sibling);
}
}
}
return null;
}
function detectDomPrivacy(doc) {
const scope = doc?.querySelector?.('[data-testid="settings-main-scroller"], div[role="dialog"][data-ag-cs-settings-dlg="1"]');
if (!scope) return null;
const sws = scope.querySelectorAll('[role="switch"], input[type="checkbox"]');
for (let i = 0; i < sws.length; i += 1) {
const sw = sws[i], ga = (k) => sw.getAttribute?.(k);
const txt = [ga('aria-label'), ga('title'), sw.parentElement?.textContent, sw.parentElement?.parentElement?.textContent].filter(Boolean).join(' ');
if (!PRIVACY_RE.test(txt)) continue;
return Boolean(sw.checked === true || ga('aria-checked') === 'true' || ga('data-state') === 'checked' || (sw.hasAttribute?.('data-checked') && ga('data-checked') !== 'false'));
}
return null;
}
function getProfile(doc) {
const d = doc || root.document;
const store = getCachedStore(d);
const st = safe(() => store?.getState?.());
const us = (st && typeof st.userStatus === 'object' && st.userStatus) || {};
const rawAv = String(us.avatarUrl || us.photoUrl || us.picture || us.pictureUrl || us.profilePictureUrl || us.profileImageUrl || '').trim();
const avatarUrl = SAFE_IMG_RE.test(rawAv) ? rawAv : '';
const domPriv = detectDomPrivacy(d);
const privacyHidden = Boolean(domPriv || us.hideNameAndEmail || us.privacyMode || st?.settings?.hideNameAndEmail || st?.preferences?.hideNameAndEmail);
let name = String(us.name || us.displayName || us.fullName || '').trim();
let email = String(us.email || us.userEmail || '').trim();
if (!name && d?.querySelector) {
const m = safe(() => String(d.querySelector('[data-testid="home-greeting"]:not(.ag-prism-hero-h1)')?.textContent || '').trim().match(/[，,]\s*([^\s？?!！。]{1,32})[？?!！。]?$/));
if (m?.[1]) name = m[1];
}
const plans = [us.userTier?.name, us.userTier?.displayName, us.planStatus?.planInfo?.displayName, us.planInfo?.displayName, us.subscriptionDisplayName, us.planStatus?.planInfo?.planName, us.planInfo?.planName, us.planName, us.tierName, us.subscriptionTier].map((v) => String(v || '').trim()).filter(Boolean);
if (privacyHidden) return { name: '', email: '', initials: 'U', initial1: 'U', tone: pickTone('U'), avatarUrl: '', effectiveAvatarUrl: '', plans, privacyHidden };
const { initials, initial1 } = computeInitials(name, email);
const tone = pickTone(email || name || initial1);
const effectiveAvatarUrl = avatarUrl;
return { name, email, initials, initial1, tone, avatarUrl, effectiveAvatarUrl, plans, privacyHidden };
}
function isBgSummary(sum) {
if (!sum || typeof sum !== 'object') return false;
if (sum.isBackgroundTask === true || sum.kind === 'background_task') return true;
const tt = String(sum.trajectoryType || sum.trajectoryMetadata?.trajectoryType || '');
return /background.?task/i.test(tt);
}
function isBgOnlySummary(sum) {
if (!sum || typeof sum !== 'object') return false;
const waitCnt = Array.isArray(sum.waitingSteps) ? sum.waitingSteps.length : (Number(sum.waitingSteps) || 0);
return (Number(sum.backgroundTaskCount) || 0) > 0 && sum.status !== 2 && waitCnt === 0 && !sum.hasRunningSubagents && !sum.hasActiveChildren;
}
function isSubSummaryRunning(sum, actMap, id) {
if (isBgSummary(sum)) return false;
if (sum && typeof sum === 'object') {
if (sum.killed === true || isBgOnlySummary(sum)) return false;
const waitCnt = Array.isArray(sum.waitingSteps) ? sum.waitingSteps.length : (Number(sum.waitingSteps) || 0);
if (sum.status === 2 || waitCnt > 0 || sum.hasRunningSubagents || sum.hasActiveChildren || sum.notFullyIdle === true) return true;
return Boolean(actMap && actMap[id]);
}
return Boolean(actMap && actMap[id]);
}
function getSwarmLiveStats(doc) {
const d = doc || root.document;
const store = getCachedStore(d);
const st = safe(() => store?.getState?.());
if (!st || typeof st !== 'object') return { cascadeId: '', activeCount: 0, totalCount: 0, hasRunning: false, activeIds: [], hasStore: false };
const cid = String(st.conversation?.convoState?.cascadeId || st.conversation?.cascadeId || '').trim();
const ts = st.trajectorySummaries && typeof st.trajectorySummaries === 'object' ? st.trajectorySummaries : {};
const idx = ts.indexes && typeof ts.indexes === 'object' ? ts.indexes : {};
const sums = ts.summaries && typeof ts.summaries === 'object' ? ts.summaries : {};
const actMap = idx.active && typeof idx.active === 'object' ? idx.active : {};
const byParentAll = idx.byParent && typeof idx.byParent === 'object' ? idx.byParent : {};
const actByParentAll = idx.activeSubagentsByParent && typeof idx.activeSubagentsByParent === 'object' ? idx.activeSubagentsByParent : {};
const actSet = new Set(), totSet = new Set();
const collectFromParent = (pId) => {
const actMapP = actByParentAll[pId], allMapP = byParentAll[pId];
if (actMapP && typeof actMapP === 'object') {
for (const [id, v] of Object.entries(actMapP)) {
if (!v || !id || id === pId || isBgSummary(sums[id])) continue;
totSet.add(id);
if (!sums[id]?.killed && !isBgOnlySummary(sums[id])) actSet.add(id);
}
}
if (allMapP && typeof allMapP === 'object') {
for (const [id, v] of Object.entries(allMapP)) {
if (!v || !id || id === pId || isBgSummary(sums[id])) continue;
totSet.add(id);
if (isSubSummaryRunning(sums[id], actMap, id)) actSet.add(id);
}
}
};
if (cid) collectFromParent(cid);
else {
for (const pId of Object.keys(actByParentAll)) collectFromParent(pId);
}
const pSum = cid && sums[cid] && typeof sums[cid] === 'object' ? sums[cid] : null;
const curKids = cid && byParentAll[cid] && typeof byParentAll[cid] === 'object' ? Object.keys(byParentAll[cid]) : [];
const allKidsKnown = curKids.length > 0 && curKids.every((k) => Boolean(sums[k]));
const pRun = Boolean(pSum && (pSum.hasRunningSubagents || (!allKidsKnown && pSum.hasActiveChildren)));
const activeCount = Math.max(actSet.size, pRun ? 1 : 0);
const totalCount = Math.max(totSet.size, activeCount);
return { cascadeId: cid, activeCount, totalCount, hasRunning: activeCount > 0 || pRun, activeIds: Array.from(actSet), hasStore: true };
}
function resolveCascadeStatus(id, doc) {
const cid = String(id || '').trim();
if (!cid) return null;
const store = getCachedStore(doc || root.document);
const st = safe(() => store?.getState?.());
const ts = st && typeof st.trajectorySummaries === 'object' ? st.trajectorySummaries : null;
if (!ts) return null;
const sums = ts.summaries && typeof ts.summaries === 'object' ? ts.summaries : {};
const idx = ts.indexes && typeof ts.indexes === 'object' ? ts.indexes : {};
const sum = sums[cid] && typeof sums[cid] === 'object' ? sums[cid] : null;
const inActive = Boolean(idx.active?.[cid]);
const hasWaitIdx = Boolean(idx.hasWaitingSteps?.[cid]);
const isUnreadIdx = Boolean(idx.serverUnread?.[cid]);
const bgIdxCnt = Number(idx.byBackgroundTaskCount?.[cid]) || 0;
const isCoordIdx = Boolean(idx.coordinator?.[cid]);
const actSubMap = idx.activeSubagentsByParent?.[cid];
let hasActSub = false;
if (actSubMap && typeof actSubMap === 'object') {
for (const [k, v] of Object.entries(actSubMap)) {
if (v && k && k !== cid && !isBgSummary(sums[k]) && !sums[k]?.killed && !isBgOnlySummary(sums[k])) { hasActSub = true; break; }
}
}
if (!sum && !inActive && !hasWaitIdx && !isUnreadIdx && !bgIdxCnt && !isCoordIdx && !hasActSub) return null;
const killed = Boolean(sum?.killed);
const rawStatus = Number(sum?.status) || 0;
const hasRunningSubagents = Boolean(sum?.hasRunningSubagents || hasActSub);
const waitArr = Array.isArray(sum?.waitingSteps) ? sum.waitingSteps : [];
const waitCnt = waitArr.length || (typeof sum?.waitingSteps === 'number' ? sum.waitingSteps : 0);
const waiting = !killed && (waitCnt > 0 || hasWaitIdx);
const waitingToolName = String(waitArr[0]?.step?.metadata?.toolCall?.name || waitArr[0]?.metadata?.toolCall?.name || '').trim();
const waitingKind = !waiting ? null : (QUESTION_TOOL_RE.test(waitingToolName) ? 'question' : 'approval');
const isBgTask = isBgSummary(sum);
const bgCount = Math.max(Number(sum?.backgroundTaskCount) || 0, bgIdxCnt);
const isWorking = !killed && !isBgTask && (rawStatus === 2 || rawStatus === 4 || rawStatus === 3 || hasRunningSubagents || (inActive && !isBgOnlySummary(sum)));
const background = !killed && (isBgTask || (!isWorking && (Boolean(sum?.notFullyIdle) || bgCount > 0)));
const active = isWorking || background;
const errReason = String(sum?.latestExecutorTerminationReason || sum?.error || '').trim();
const hasError = !killed && !active && !waiting && Boolean(sum?.hasError || rawStatus === 7 || /error|failed|crash/i.test(errReason));
const unread = Boolean(isUnreadIdx || sum?.isUnread || sum?.unread);
const unreadTone = hasError ? 'error' : (waiting ? 'amber' : (unread ? 'primary' : null));
const subagentTypeName = String(sum?.trajectoryMetadata?.subagentSpec?.typeName || sum?.subagentSpec?.typeName || sum?.subagentTypeName || '').trim();
const isCoordinator = Boolean(isCoordIdx || sum?.trajectoryMetadata?.isCoordinator || sum?.isCoordinator);
const status = killed ? 'killed' : (hasError ? 'error' : (waiting ? 'waiting' : (isWorking ? 'running' : (background ? 'background' : 'idle'))));
return {
id: cid, active, isWorking, waiting, waitingKind, waitingToolName,
background, unread, unreadTone, hasError, killed,
status, rawStatus, subagentTypeName, isCoordinator, hasRunningSubagents,
};
}
function classifyStepActionKind(stepCase, toolName) {
const sc = String(stepCase || '').trim(), tn = String(toolName || '').trim();
const probe = `${sc === 'generic' ? '' : sc} ${tn}`.trim();
if (BROWSER_STEP_RE.test(sc) || BROWSER_STEP_RE.test(tn) || /^(?:browser|computer)/i.test(sc) || /^(?:browser|computer)/i.test(tn) || /(?:browser|playwright|screenshot|cdp)/i.test(probe)) return 'browser';
if (AGENT_STEP_RE.test(sc) || AGENT_STEP_RE.test(tn) || AGENT_BROAD_RE.test(probe)) return 'agent';
if (EDIT_STEP_RE.test(sc) || EDIT_STEP_RE.test(tn) || /(?:edit|write|patch|replace|create_file|delete_file|code.?action)/i.test(probe)) return 'edit';
if (EXEC_STEP_RE.test(sc) || EXEC_STEP_RE.test(tn) || /(?:command|terminal|shell|exec|background.?task)/i.test(probe)) return 'exec';
if (SEARCH_STEP_RE.test(sc) || SEARCH_STEP_RE.test(tn) || /(?:grep|find|search|list.?dir|glob)/i.test(probe)) return 'search';
if (READ_STEP_RE.test(sc) || READ_STEP_RE.test(tn) || /(?:view|read|outline|chunk)/i.test(probe)) return 'read';
return 'read';
}
const stepToolName = (s) => String(s?.metadata?.toolCall?.name || s?.toolCall?.name || s?.step?.value?.toolName || s?.step?.value?.name || s?.step?.value?.toolCall?.name || '').trim();
const stepCaseOf = (s) => String(s?.step?.case || s?.case || '').trim();
function mergeStepsActionKind(arr, fallbackKind) {
let best = '', bestRank = 0;
for (let i = 0; i < arr.length; i += 1) {
const st = arr[i];
if (!st || typeof st !== 'object') continue;
const sc = stepCaseOf(st);
if (NON_ACT_CASE.has(sc)) continue;
const k = classifyStepActionKind(sc, stepToolName(st));
const rk = KIND_RANK[k] || 0;
if (rk > bestRank) { bestRank = rk; best = k; }
}
return best || fallbackKind || 'read';
}
function groupFromActionKind(kind) {
if (kind === 'edit') return 'edit';
if (kind === 'exec') return 'exec';
if (kind === 'browser' || kind === 'agent') return 'agent';
return 'explore';
}
function classifyStepActionGroup(stepCase, toolName) {
return groupFromActionKind(classifyStepActionKind(stepCase, toolName));
}
const isStepEnv = (o) => {
if (!o || typeof o !== 'object') return false;
const tn = String(o.$typeName || '');
if (tn.startsWith('exa.cortex_pb.')) return false;
if (tn === 'gemini_coder.Step') return true;
return Boolean(o.metadata || o.toolCall || o.step || o.case || o.status !== undefined);
};
function extractStepFromProps(p) {
if (!p || typeof p !== 'object') return null;
if (p.step && typeof p.step === 'object' && isStepEnv(p.step)) return { step: p.step, groupIsRunning: Boolean(p.isRunning) };
if (String(p.$typeName || '') === 'gemini_coder.Step' && (p.metadata || p.toolCall)) return { step: p, groupIsRunning: false };
const arr = Array.isArray(p.steps) ? p.steps : (Array.isArray(p.group?.steps) ? p.group.steps : null);
if (arr && arr.length) {
let chosen = arr[arr.length - 1];
for (let i = arr.length - 1; i >= 0; i -= 1) {
if (OP_STEP_STATUS.has(Number(arr[i]?.status) || 0)) { chosen = arr[i]; break; }
}
const gRun = Boolean(p.isRunning || p.group?.isRunning || arr.some((s) => OP_STEP_STATUS.has(Number(s?.status) || 0)));
return { step: chosen, steps: arr, groupIsRunning: gRun };
}
return null;
}
function readStepFiber(el) {
if (!el || typeof el !== 'object') return null;
const anchors = [el];
const stAnc = safe(() => el.closest?.('[data-step-index]'));
if (stAnc && stAnc !== el) anchors.push(stAnc);
if (el.parentElement && el.parentElement !== stAnc) anchors.push(el.parentElement);
let hit = null;
for (let a = 0; a < anchors.length && !hit; a += 1) {
const node = anchors[a];
if (!node || typeof node !== 'object') continue;
const ks = safe(() => Object.keys(node)) || [];
let f = null, pk = '';
for (let i = 0; i < ks.length; i += 1) {
const k = ks[i];
if (!f && (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'))) f = node[k];
else if (!pk && k.startsWith('__reactProps$')) pk = k;
}
if (pk) hit = extractStepFromProps(node[pk]) || extractStepFromProps(node[pk]?.children?.props);
for (let d = 0; !hit && f && d < 14; d += 1, f = f.return) {
hit = extractStepFromProps(f.memoizedProps) || extractStepFromProps(f.alternate?.memoizedProps);
}
}
if (!hit || !hit.step) return null;
const s = hit.step;
const statusCode = Number(s.status) || 0;
const rawSt = typeof s.status === 'string' ? s.status.trim() : String(s.state || '').trim();
const isError = statusCode === 7 || statusCode === 6 || Boolean(s.error || s.step?.value?.error || s.metadata?.error) || ERR_ST_RE.test(rawSt);
const isWaiting = !isError && (statusCode === 9 || /^waiting$/i.test(rawSt) || Boolean(s.isWaiting));
const isActive = !isError && Boolean(hit.groupIsRunning || OP_STEP_STATUS.has(statusCode) || ACT_ST_RE.test(rawSt));
const isDone = !isActive && !isError && !isWaiting && (statusCode === 3 || statusCode === 4 || statusCode === 5 || statusCode === 12 || DONE_ST_RE.test(rawSt));
const stepCase = stepCaseOf(s);
const toolName = stepToolName(s);
const isSubagent = SUBAGENT_CASE_RE.test(stepCase) || SUBAGENT_TOOL_RE.test(toolName);
const singleKind = classifyStepActionKind(stepCase, toolName);
const actionKind = hit.steps && hit.steps.length > 1 ? mergeStepsActionKind(hit.steps, singleKind) : singleKind;
const actionGroup = groupFromActionKind(actionKind);
const subagentCascadeId = String(s.step?.value?.cascadeId || s.step?.value?.subagentCascadeId || s.metadata?.subagentCascadeId || '').trim();
return {
statusCode, isActive, isWaiting, isDone, isError, groupIsRunning: hit.groupIsRunning,
stepCase, toolName, actionKind, group: actionGroup, actionGroup, isSubagent, subagentCascadeId,
};
}
const TL_IN = [
'[data-testid="tool-group-collapsible"]', '[data-testid="subagent-group-collapsible"]', '[data-testid="ephemeral-tool-status"]',
'[data-testid="view-file-step"]', '[data-testid="run-command-step"]', '[data-testid="mcp-tool-step"]',
'[data-testid="browser-subagent-row"]', '[data-testid="browser-subagent-step"]', '[data-testid="computer-subagent-row"]',
'[data-testid="running-row"]', '[data-testid="background-task-row"]', '[data-testid="tool-call-row"]',
].join(',');
const NON_ACT_CASE = new Set(['userInput', 'plannerResponse', 'thought', 'thinking', 'taskBoundary', 'stepPlan', 'todoList', 'notifyUser', 'ephemeralMessage', 'checkpoint', 'conversationHistory', 'errorMessage']);
const SKIP_STEP_S = '[data-testid="user-message"],[data-testid="user-input-step"],[data-testid="planner-response-text"],[data-testid="agent-media-slot"],[data-testid="agent-inline-card-slot"],[data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="step-plan"],[data-testid="step-plan-card"],[data-testid="changed-files-card"],[data-testid="interaction-takeover-card"],[data-testid="inline-permission-card"],[data-testid="computer-permissions-card"]';
const TERM_SUB_S = '[data-testid="agent-status-done"],[data-testid="agent-status-killed"],[data-testid="agent-status-canceled"]';
const SW_SKIP_S = '[data-ag-br-swarm-glyph="1"],[data-testid="subagent-node"],[data-testid="subagent-row"],[data-testid="subagent-call-row"]';
const OW_EXCL_S = '[data-ag-prism-theme-pack-owned="1"],[data-testid="overview-panel"],[data-testid="step-plan"],[data-testid="step-plan-card"],pre,code';
const PROSE_EXCL_S = '[data-testid="user-message"],[data-testid="user-input-step"],[data-testid="planner-response-text"],[data-testid="agent-media-slot"],[data-testid="agent-inline-card-slot"],[data-testid="changed-files-card"],[data-testid="cascade-system-message-toolbar"]';
const hasShimmer = (el) => Boolean(el && (el.classList?.contains?.('animate-shimmer-text') || el.querySelector?.('.animate-shimmer-text')));
function l0RowOf(box) {
if (!box) return null;
if (box.classList?.contains?.('flex-col')) {
const f = box.firstElementChild;
if (f && (f.tagName === 'DIV' || f.tagName === 'BUTTON') && !f.classList?.contains?.('flex-col') && (f.tagName === 'BUTTON' || f.classList?.contains?.('items-center') || f.classList?.contains?.('min-h-8') || f.getAttribute?.('role') === 'button')) return f;
}
return box;
}
function findL0Hdr(st) {
const c1 = st?.firstElementChild, c2 = c1?.firstElementChild;
const box = c1?.classList?.contains?.('flex-col') ? c1 : (c2?.classList?.contains?.('flex-col') ? c2 : null);
if (!box) return null;
const hdr = l0RowOf(box);
return hdr && hdr !== box ? hdr : null;
}
function actionKindOf(r, fb) {
if (fb?.actionKind) return fb.actionKind;
const ga = (e, k) => e?.getAttribute?.(k);
const tid = String(ga(r, 'data-testid') || ga(r?.parentElement, 'data-testid') || '').toLowerCase();
if (tid === 'view-file-step') return 'read';
if (tid === 'run-command-step' || tid === 'background-task-row' || tid === 'running-row') return 'exec';
if (tid === 'browser-subagent-row' || tid === 'browser-subagent-step' || tid === 'computer-subagent-row') return 'browser';
if (tid === 'mcp-tool-step' || tid === 'subagent-group-collapsible' || tid.includes('subagent') || r?.classList?.contains?.('group/agent-ref') || r?.querySelector?.(TERM_SUB_S)) return 'agent';
const attr = ga(r, 'data-tool-name') || ga(r, 'data-tool-kind') || '';
if (attr) return classifyStepActionKind('', attr);
if (tid === 'tool-group-collapsible') {
const body = r?.nextElementSibling;
const kids = body?.querySelectorAll?.('[data-step-action],[data-tool-kind]') || [];
let best = '', bestRank = 0;
for (let i = 0; i < kids.length; i += 1) {
const k = ga(kids[i], 'data-step-action') || ga(kids[i], 'data-tool-kind') || '';
const rk = KIND_RANK[k] || 0;
if (rk > bestRank) { bestRank = rk; best = k; }
}
if (best) return best;
}
return 'read';
}
function actionGroupOf(r, fb) {
if (fb?.actionGroup) return fb.actionGroup;
return groupFromActionKind(actionKindOf(r, fb));
}
function stepStateOf(r, fb, hasSpinFn) {
if (!r) return 'done';
if (r.querySelector?.('[data-testid="agent-status-error"]')) return 'error';
if (r.querySelector?.(TERM_SUB_S)) return 'done';
if (fb) {
if (fb.isError) return 'error';
if (fb.isWaiting) return 'waiting';
if (fb.statusCode > 0 || fb.isActive || fb.isDone) return fb.isActive ? 'active' : 'done';
}
const ds = String(r.getAttribute?.('data-status') || '').trim();
if (ERR_ST_RE.test(ds)) return 'error';
if (/^waiting$/i.test(ds) || r.querySelector?.('[data-testid="attention-dot"]')) return 'waiting';
const busy = r.getAttribute?.('aria-busy') === 'true' || r.getAttribute?.('data-running') === 'true';
if (hasShimmer(r) || r.querySelector?.('.image-gen-title-running') || (typeof hasSpinFn === 'function' && hasSpinFn(r)) || busy || r.getAttribute?.('data-testid') === 'ephemeral-tool-status') return 'active';
return 'done';
}
function collectActionRows(scopes) {
const out = [], seen = new Set();
const add = (raw) => {
const r = l0RowOf(raw);
if (!r || seen.has(r) || r.closest?.(OW_EXCL_S)) return;
if (r.matches?.(`[data-testid="worked-for-collapsible"],[data-testid="thinking-collapsible-trigger"],[data-testid="step-plan-item"],${SW_SKIP_S}`) || r.querySelector?.('.ag-br-swarm-glyph-slot') || mods.swarmGlyphs?.isSubagentLaunchRow?.(r)) return;
if (r.closest?.(PROSE_EXCL_S)) return;
seen.add(r); out.push(r);
};
for (let s = 0; s < (scopes?.length || 0); s += 1) {
const sc = scopes[s];
if (!sc?.querySelectorAll) continue;
const ls = sc.querySelectorAll(TL_IN);
for (let i = 0; i < ls.length; i += 1) add(ls[i]);
const sts = sc.querySelectorAll('[data-step-index]');
for (let i = 0; i < sts.length; i += 1) {
const st = sts[i];
if (!st || st.closest?.('[data-ag-prism-theme-pack-owned="1"],[data-testid="overview-panel"]') || st.matches?.(SKIP_STEP_S)) continue;
if (st.querySelector?.(SKIP_STEP_S) || st.querySelector?.(TL_IN)) continue;
const hdr = findL0Hdr(st);
if (!hdr) continue;
const fb = readStepFiber(st) || readStepFiber(hdr);
if (fb && NON_ACT_CASE.has(fb.stepCase)) continue;
if (fb || hdr.classList?.contains?.('min-h-8') || hdr.tagName === 'BUTTON' || hasShimmer(hdr)) add(hdr);
}
}
return out;
}
mods.resolveCascadeStatus = resolveCascadeStatus;
mods.readStepFiber = readStepFiber;
mods.userProfile = {
getProfile, getCachedStore, getSwarmLiveStats, isBgOnlySummary,
resolveCascadeStatus, readStepFiber, classifyStepActionKind, groupFromActionKind, classifyStepActionGroup,
hasShimmer, actionKindOf, actionGroupOf, stepStateOf, collectActionRows,
};
})(typeof window !== 'undefined' ? window : globalThis);
