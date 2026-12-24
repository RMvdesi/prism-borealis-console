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
const BOARD_POST_RE = /^(?:postMessage|sendMessage|swarmBoardPost|boardPost|sendBoardMessage|post_message|send_message|board_post)$/i;
const BOARD_READ_RE = /^(?:readBoard|readSwarmBoard|getBoardMessages|boardRead|read_board|board_read)$/i;
const TIMER_STEP_RE = /^(?:schedule|swarmWait|timer|timed|waitTimer|sleep|cron|delay|swarm_wait|wait_timer)$/i;
const PLAN_STEP_RE = /^(?:updateSteps|updateFocus|askQuestion|taskBoundary|stepPlan|todoList|update_steps|update_focus|ask_question|ask_user_question|request_user_input|task_boundary|step_plan|todo_list)$/i;
const AGENT_STEP_RE = /^(?:invokeSubagent|defineSubagent|manageSubagents|mcpTool|generateImage|listResources|runWorkflow|swarm|swarmAdd|manageSwarm|spawnWorker|invoke_subagent|define_subagent|manage_subagents|mcp_tool|generate_image|list_resources|run_workflow)$/i;
const EDIT_STEP_RE = /^(?:codeAction|writeToFile|replaceFileContent|multiReplaceFileContent|editFile|writeFile|createFile|deleteFile|patchFile|applyPatch|updateArtifact|editNotebook|write_to_file|replace_file_content|multi_replace_file_content|edit_file|write_file|create_file|delete_file|patch_file|apply_patch|code_action)$/i;
const EXEC_STEP_RE = /^(?:runCommand|sendCommandInput|executeCommand|commandStatus|backgroundTask|runShell|runTests|manageTask|run_command|send_command_input|execute_command|command_status|background_task|manage_task|terminal|bash|powershell|shell)$/i;
const SEARCH_STEP_RE = /^(?:grepSearch|findByName|find|codeSearch|listDirectory|listDir|searchWeb|webSearch|searchMarketplace|geminiSearchDocs|searchDocuments|glob|grep_search|find_by_name|code_search|list_dir|list_directory|search_web|web_search|search_marketplace|gemini_search_docs|search_documents)$/i;
const READ_STEP_RE = /^(?:viewFile|viewFileOutline|viewCodeItem|viewContentChunk|readFile|readDocument|readTerminal|readUrlContent|readResource|view_file|view_file_outline|view_code_item|view_content_chunk|read_file|read_document|read_terminal|read_url_content|read_resource)$/i;
const KIND_RANK = Object.freeze({ edit: 10, exec: 9, browser: 8, board_post: 7, board_read: 6, timer: 5, plan: 4, agent: 3, search: 2, read: 1 });
const SH_A = 'M30,7.5C36.8,7.5 42.2,9.4 45.4,11.2C46.7,11.9 47.4,13.2 47.4,14.8V28.8C47.4,41.6 38.6,49.8 31.8,53.8C30.7,54.5 29.3,54.5 28.2,53.8C21.4,49.8 12.6,41.6 12.6,28.8V14.8C12.6,13.2 13.3,11.9 14.6,11.2C17.8,9.4 23.2,7.5 30,7.5Z';
const SH_B = 'M43.8,34.2L49.1,35C53.4,35.6 56.4,39.5 55.8,43.8L55,49.1C54.4,53.4 50.5,56.4 46.2,55.8L40.9,55C36.6,54.4 33.6,50.5 34.2,46.2L35,40.9C35.6,36.6 39.5,33.6 43.8,34.2Z';
const SCULPT_SPECS = Object.freeze({
read: { a: 'M18.5,9H31.5C36.7,9 41,13.3 41,18.5V43.5C41,48.7 36.7,53 31.5,53H18.5C13.3,53 9,48.7 9,43.5V18.5C9,13.3 13.3,9 18.5,9Z', b: 'M39.2,15.4L49.4,17.2C54.2,18 57.4,22.6 56.6,27.4L53,47.5C52.2,52.3 47.6,55.5 42.8,54.6L32.6,52.8C27.8,52 24.6,47.4 25.4,42.6L29,22.5C29.8,17.7 34.4,14.5 39.2,15.4Z', cut: 'M17,24.5H32.5M17,33.5H27.5', cw: 3.6 },
search: { kit: 'web-research', a: 'M47.5,35C47.5,45.8 38.8,54.5 28,54.5C17.2,54.5 8.5,45.8 8.5,35C8.5,24.2 17.2,15.5 28,15.5C38.8,15.5 47.5,24.2 47.5,35Z', b: 'M41.3,8.5Q42.5,5.5 43.7,8.5L46.4,15.2Q47.6,18.2 50.6,19.4L56.5,21.3Q59.5,22.5 56.5,23.7L50.6,25.6Q47.6,26.8 46.4,29.8L43.7,36.5Q42.5,39.5 41.3,36.5L38.6,29.8Q37.4,26.8 34.4,25.6L28.5,23.7Q25.5,22.5 28.5,21.3L34.4,19.4Q37.4,18.2 38.6,15.2Z' },
edit: { kit: 'code-edit', a: 'M17.5,8.6L30.4,7.2C35.8,6.7 40.5,10.6 41.1,16L43.6,39.8C44.2,45.2 40.3,49.9 34.9,50.5L22,51.9C16.6,52.4 11.9,48.5 11.3,43.1L8.8,19.3C8.2,13.9 12.1,9.2 17.5,8.6Z', b: 'M33.2,16.2L46,17.8C51.4,18.5 55.2,23.3 54.6,28.7L51.9,50.4C51.2,55.8 46.4,59.6 41,59L28.2,57.4C22.8,56.7 19,51.9 19.6,46.5L22.3,24.8C23,19.4 27.8,15.6 33.2,16.2Z', cut: 'M17.5,26.5H29.5M17.5,34.5H24.8', cw: 3.5 },
exec: { kit: 'terminal-run', a: 'M18.5,11H34.5C40.9,11 46,16.1 46,22.5V41.5C46,47.9 40.9,53 34.5,53H18.5C12.1,53 7,47.9 7,41.5V22.5C7,16.1 12.1,11 18.5,11Z', b: 'M34.1,24.9C36.5,23.5 39.5,23.2 42.3,24.6L44.2,25.6C49.9,28.9 49.9,37.1 44.2,40.4L42.3,41.4C36.8,44.2 30.2,40.2 30,34V32C30.1,28.9 31.8,26.3 34.1,24.9Z', cut: 'M17.5,24.5L23.5,30L17.5,35.5', cw: 3.2 },
browser: { a: 'M17,11H40C45.5,11 50,15.5 50,21V36C50,41.5 45.5,46 40,46H17C11.5,46 7,41.5 7,36V21C7,15.5 11.5,11 17,11Z', b: 'M43.5,28C51,28 57,34 57,41.5C57,49 51,55 43.5,55C36,55 30,49 30,41.5C30,34 36,28 43.5,28Z', cut: 'M15,21.5H41', cw: 3.4 },
board_post: { a: 'M17.5,17H34.5C40.3,17 45,21.7 45,27.5V44.5C45,50.3 40.3,55 34.5,55H17.5C11.7,55 7,50.3 7,44.5V27.5C7,21.7 11.7,17 17.5,17Z', b: 'M51.2,9.2Q57,7 54.8,12.8L48.2,30.2Q46,36 41.6,31.6L32.4,22.4Q28,18 33.8,15.8Z', cut: 'M16,32H33.5M16,40.5H27.5', cw: 3.5 },
board_read: { a: 'M17.5,15H39.5C45.3,15 50,19.7 50,25.5V42.5C50,48.3 45.3,53 39.5,53H17.5C11.7,53 7,48.3 7,42.5V25.5C7,19.7 11.7,15 17.5,15Z', b: 'M57,20C57,26.6 51.6,32 45,32C38.4,32 33,26.6 33,20C33,13.4 38.4,8 45,8C51.6,8 57,13.4 57,20Z', cut: 'M16,35H39.5M16,43H31', cw: 3.5 },
timer: { a: 'M50.5,34.5C50.5,46.4 40.9,56 29,56C17.1,56 7.5,46.4 7.5,34.5C7.5,22.6 17.1,13 29,13C40.9,13 50.5,22.6 50.5,34.5Z', b: 'M31,13.5C31,10.2 33.7,7.8 37,8.2C47.8,9.6 56.4,18.2 57.8,29C58.2,32.3 55.8,35 52.5,35H36.5C33.5,35 31,32.5 31,29.5Z', cut: 'M29,20.5V25M15,34.5H19.5', cw: 3.4 },
plan: { a: 'M18,8H40C45.5,8 50,12.5 50,18V44C50,49.5 45.5,54 40,54H18C12.5,54 8,49.5 8,44V18C8,12.5 12.5,8 18,8Z', b: 'M56.5,44.5C56.5,51.7 50.7,57.5 43.5,57.5C36.3,57.5 30.5,51.7 30.5,44.5C30.5,37.3 36.3,31.5 43.5,31.5C50.7,31.5 56.5,37.3 56.5,44.5Z', cut: 'M16.5,21H39.5M16.5,29.5H33', cw: 3.5, fg: 'check', chk: 'M36.5,44.6L40.3,48.4L47.2,41', fsw: 3.6 },
agent: { a: 'M30.3,10.8Q32,6.5 33.7,10.8L37.7,20.3Q39.4,24.6 43.7,26.3L53.2,30.3Q57.5,32 53.2,33.7L43.7,37.7Q39.4,39.4 37.7,43.7L33.7,53.2Q32,57.5 30.3,53.2L26.3,43.7Q24.6,39.4 20.3,37.7L10.8,33.7Q6.5,32 10.8,30.3L20.3,26.3Q24.6,24.6 26.3,20.3Z', b: 'M24.6,16.4Q32,9 39.4,16.4L47.6,24.6Q55,32 47.6,39.4L39.4,47.6Q32,55 24.6,47.6L16.4,39.4Q9,32 16.4,24.6Z' },
waiting: { kit: 'approval-confirmed', a: SH_A, b: SH_B, fg: 'dots' },
'approval-confirmed': { kit: 'approval-confirmed', a: SH_A, b: SH_B, fg: 'check', chk: 'M21.5,30.5L27.5,36.5L38.5,24.5' },
error: { a: 'M20.5,10H35.5C41.9,10 47,15.1 47,21.5V36.5C47,42.9 41.9,48 35.5,48H20.5C14.1,48 9,42.9 9,36.5V21.5C9,15.1 14.1,10 20.5,10Z', b: SH_B, cut: 'M28,20.5V31.5M28,38.2H28.05', cw: 4.3 },
});
const SCALLOP_8 = 'M12 1.8C13.6 1.8 14.5 3.3 15.4 3.7 16.4 4.1 18.1 3.7 19.3 4.8 20.4 5.9 19.9 7.6 20.3 8.6 20.7 9.6 22.3 10.4 22.3 12 22.3 13.6 20.7 14.5 20.3 15.4 19.9 16.4 20.4 18.1 19.3 19.3 18.1 20.4 16.4 19.9 15.4 20.3 14.5 20.7 13.6 22.3 12 22.3 10.4 22.3 9.6 20.7 8.6 20.3 7.6 19.9 5.9 20.4 4.8 19.3 3.7 18.1 4.1 16.4 3.7 15.4 3.3 14.5 1.8 13.6 1.8 12 1.8 10.4 3.3 9.6 3.7 8.6 4.1 7.6 3.7 5.9 4.8 4.8 5.9 3.7 7.6 4.1 8.6 3.7 9.6 3.3 10.4 1.8 12 1.8Z';
const CC = 'currentColor', SW = 'stroke-width', SL = 'stroke-linecap';
const TODO_SHAPES = Object.freeze({
done: [['p', SCALLOP_8, { fill: CC }], ['p', 'M8.1 12.2L10.8 14.9 16.1 9.4', { stroke: '#fff', [SW]: 2.35, [SL]: 'round', 'stroke-linejoin': 'round' }]],
failed: [['r', 2, 2, 20, 20, 7.2, { fill: CC }], ['p', 'M12 7.2V13', { stroke: '#fff', [SW]: 2.2, [SL]: 'round' }], ['c', 12, 16.2, 1.25, { fill: '#fff' }]],
in_progress: [['c', 12, 12, 8.4, { stroke: CC, [SW]: 1.85, opacity: 0.2 }], ['p', 'M12 3.6A8.4 8.4 0 0 1 20.4 12', { stroke: CC, [SW]: 2.2, [SL]: 'round' }], ['p', 'M12 9.2C12.4 10.9 13.1 11.6 14.8 12 13.1 12.4 12.4 13.1 12 14.8 11.6 13.1 10.9 12.4 9.2 12 10.9 11.6 11.6 10.9 12 9.2Z', { fill: CC, opacity: 0.85 }]],
pending: [['r', 2.9, 2.9, 18.2, 18.2, 6, { stroke: CC, [SW]: 1.85, fill: CC, 'fill-opacity': 0.06, opacity: 0.95 }]],
skipped: [['r', 2.9, 2.9, 18.2, 18.2, 6, { stroke: CC, [SW]: 1.85, opacity: 0.58, 'stroke-dasharray': '4.2 3.5' }]],
});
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
if (BOARD_POST_RE.test(sc) || BOARD_POST_RE.test(tn) || /(?:post.?message|send.?message|board.?post)/i.test(probe)) return 'board_post';
if (BOARD_READ_RE.test(sc) || BOARD_READ_RE.test(tn) || /(?:read.?board|board.?read|board.?message|swarm.?board)/i.test(probe)) return 'board_read';
if (TIMER_STEP_RE.test(sc) || TIMER_STEP_RE.test(tn) || /(?:schedule|swarm.?wait|wait.?timer|\btimer\b|\btimed\b|\bsleep\b|\bcron\b)/i.test(probe)) return 'timer';
if (PLAN_STEP_RE.test(sc) || PLAN_STEP_RE.test(tn) || /(?:update.?steps|update.?focus|ask.?question|ask.?user|request.?user.?input|task.?boundary|step.?plan|todo.?list)/i.test(probe)) return 'plan';
if (READ_STEP_RE.test(sc) || READ_STEP_RE.test(tn)) return 'read';
if (AGENT_STEP_RE.test(sc) || AGENT_STEP_RE.test(tn) || /(?:swarm|subagent|workflow|generate.?image|\bmcp[_:-]?)/i.test(probe)) return 'agent';
if (EDIT_STEP_RE.test(sc) || EDIT_STEP_RE.test(tn) || /(?:edit|write|patch|replace|create_file|delete_file|code.?action)/i.test(probe)) return 'edit';
if (EXEC_STEP_RE.test(sc) || EXEC_STEP_RE.test(tn) || /(?:command|terminal|shell|exec|background.?task|manage.?task|run.?tests)/i.test(probe)) return 'exec';
if (SEARCH_STEP_RE.test(sc) || SEARCH_STEP_RE.test(tn) || /(?:grep|find|search|list.?dir|glob)/i.test(probe)) return 'search';
if (/(?:view|read|outline|chunk)/i.test(probe)) return 'read';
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
if (kind === 'read' || kind === 'search') return 'explore';
return 'agent';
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
function readModelMap(doc) {
const mp = new Map();
const ls = safe(() => getCachedStore(doc)?.getState?.()?.userStatus?.cascadeModelConfigData?.clientModelConfigs);
if (Array.isArray(ls)) for (let i = 0; i < ls.length; i += 1) {
const c = ls[i], ch = c?.modelOrAlias?.choice;
if (ch?.case === 'model' && ch.value > 0 && c.label) mp.set(ch.value, { l: String(c.label).trim(), id: String(c.modelId || '') });
}
return mp;
}
function fiberStepsOf(el) {
if (!el || typeof el !== 'object') return null;
let f = null;
for (const k of Object.keys(el)) if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) { f = el[k]; break; }
for (let d = 0; f && d < 10; d += 1, f = f.return) {
const s = f.memoizedProps?.steps || f.alternate?.memoizedProps?.steps;
if (Array.isArray(s) && s.length) return s;
}
return null;
}
function turnGmOf(sb, rp) {
const ss = fiberStepsOf(sb) || fiberStepsOf(rp);
if (!ss) return 0;
let fb = 0;
for (let i = ss.length - 1; i >= 0; i -= 1) {
const st = ss[i], m = st?.metadata, g = m?.generatorModel > 0 ? +m.generatorModel : (m?.modelUsage?.model > 0 ? +m.modelUsage.model : 0);
if (!g) continue;
if (st?.step?.case === 'plannerResponse') return g;
if (!fb) fb = g;
}
return fb;
}
mods.resolveCascadeStatus = resolveCascadeStatus;
mods.readStepFiber = readStepFiber;
mods.sculptSpecs = SCULPT_SPECS;
mods.todoShapes = TODO_SHAPES;
mods.userProfile = {
getProfile, getCachedStore, getSwarmLiveStats, isBgOnlySummary,
resolveCascadeStatus, readStepFiber, classifyStepActionKind, groupFromActionKind, classifyStepActionGroup,
hasShimmer, actionKindOf, actionGroupOf, stepStateOf, collectActionRows, readModelMap, turnGmOf,
};
})(typeof window !== 'undefined' ? window : globalThis);
