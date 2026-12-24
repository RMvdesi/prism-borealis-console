(function(root){
'use strict';
if(!root)return;
const mods=(root.__agPrismBorealisModules=root.__agPrismBorealisModules||{});
const SVG_NS='http://www.w3.org/2000/svg',OW='data-ag-prism-theme-pack-owned',HIA='data-ag-br-orig-icon-hidden';
const KSA='data-ag-br-kit-svg',TCA='data-ag-br-tool-capsule',MFA='data-ag-br-msg-footer',TLA='data-ag-br-thinking-live';
const WFC='[data-testid="worked-for-collapsible"]',TGC='[data-testid="tool-group-collapsible"]',TCT='[data-testid="thinking-collapsible-trigger"]';
const SP_S='[data-testid="status-loading-spinner"],[data-testid="status-task-running"],[data-testid="task-running-spinner"]';
const SCALLOP_8='M12 1.8C13.6 1.8 14.5 3.3 15.4 3.7 16.4 4.1 18.1 3.7 19.3 4.8 20.4 5.9 19.9 7.6 20.3 8.6 20.7 9.6 22.3 10.4 22.3 12 22.3 13.6 20.7 14.5 20.3 15.4 19.9 16.4 20.4 18.1 19.3 19.3 18.1 20.4 16.4 19.9 15.4 20.3 14.5 20.7 13.6 22.3 12 22.3 10.4 22.3 9.6 20.7 8.6 20.3 7.6 19.9 5.9 20.4 4.8 19.3 3.7 18.1 4.1 16.4 3.7 15.4 3.3 14.5 1.8 13.6 1.8 12 1.8 10.4 3.3 9.6 3.7 8.6 4.1 7.6 3.7 5.9 4.8 4.8 5.9 3.7 7.6 4.1 8.6 3.7 9.6 3.3 10.4 1.8 12 1.8Z';
const TN_S='[data-testid="assistant-message"],[data-testid="turn-container"]',DC_S='[data-testid="changed-files-card"]';
const AP_CARD_S=`${DC_S},[data-testid="interaction-takeover-card"],[data-testid="inline-permission-card"],[data-testid="computer-permissions-card"]`;
const AP_BTN_S='button[data-diff-action="accept"],button[data-diff-action="reject"],button[aria-label*="Accept" i],button[aria-label*="Allow" i],button[aria-label*="Reject" i],button[aria-label*="Deny" i]';
const ga=(e,k)=>e?.getAttribute?.(k),cl=(e,s)=>e?.closest?.(s),ow=(e)=>cl(e,`[${OW}="1"]`);
const sa=(e,k,v)=>{if(v==null){if(e?.hasAttribute?.(k))e.removeAttribute(k);}else if(ga(e,k)!==v)e.setAttribute(k,v);};
const qs=(r,s)=>r?.querySelector?.(s)||null,qa=(r,s)=>Array.from(r?.querySelectorAll?.(s)||[]);
const rm=(n)=>{try{n?.remove?.();}catch{}},ra=(n,k)=>{try{n?.removeAttribute?.(k);}catch{}};
const isBusy=(r)=>ga(r,'aria-busy')==='true'||ga(r,'data-running')==='true';
const pre=(p,c)=>{if(p.firstChild)p.insertBefore(c,p.firstChild);else p.appendChild(c);};
const top1=(p,c)=>{if(c&&c.parentNode===p&&p.firstChild!==c)p.insertBefore(c,p.firstChild);};
const ap=(p,...cs)=>{for(const c of cs)if(c)p.appendChild(c);return p;};
const clr=(p)=>{while(p.firstChild)p.firstChild.remove();};
const kl=(e)=>(e?.children?e.children.length:(e?.childNodes?e.childNodes.length:0));
const mk=(d,t,c,a,x)=>{const e=d.createElement(t);if(c)e.className=c;if(a)for(const k in a)e.setAttribute(k,String(a[k]));if(x!=null)e.textContent=x;return e;};
const sn=(d,t,a)=>{const e=d.createElementNS(SVG_NS,t);for(const k in a)e.setAttribute(k,String(a[k]));return e;};
const CLOVER4_24='M12,4.28C14.45,2.4 17.52,2.6 19.46,4.54C21.4,6.48 21.6,9.55 19.72,12C21.6,14.45 21.4,17.52 19.46,19.46C17.52,21.4 14.45,21.6 12,19.72C9.55,21.6 6.48,21.4 4.54,19.46C2.6,17.52 2.4,14.45 4.28,12C2.4,9.55 2.6,6.48 4.54,4.54C6.48,2.6 9.55,2.4 12,4.28Z';
function flowerSvg(d){
if(typeof mods.stepMorph?.createDonePetalSvg==='function')return mods.stepMorph.createDonePetalSvg(d,15);
const ke=root.__agPrismBorealisKitEngine;let pd='';
if(typeof ke?.getStaticShapePathD==='function')try{pd=ke.getStaticShapePathD('Clover4Leaf',24);}catch{}
const s=sn(d,'svg',{class:'v4-done-flower-svg',viewBox:'0 0 24 24',width:15,height:15,fill:'none','data-done-flower':'4','aria-hidden':'true'});
return ap(s,sn(d,'path',{class:'v4-done-flower-petal',d:pd||CLOVER4_24,fill:'currentColor',stroke:'none'}));
}
let scSeq=1;
const SH_A='M30,7.5C36.8,7.5 42.2,9.4 45.4,11.2C46.7,11.9 47.4,13.2 47.4,14.8V28.8C47.4,41.6 38.6,49.8 31.8,53.8C30.7,54.5 29.3,54.5 28.2,53.8C21.4,49.8 12.6,41.6 12.6,28.8V14.8C12.6,13.2 13.3,11.9 14.6,11.2C17.8,9.4 23.2,7.5 30,7.5Z';
const SH_B='M43.8,34.2L49.1,35C53.4,35.6 56.4,39.5 55.8,43.8L55,49.1C54.4,53.4 50.5,56.4 46.2,55.8L40.9,55C36.6,54.4 33.6,50.5 34.2,46.2L35,40.9C35.6,36.6 39.5,33.6 43.8,34.2Z';
const SCULPT_BASE={
read:{a:'M18.5,9H31.5C36.7,9 41,13.3 41,18.5V43.5C41,48.7 36.7,53 31.5,53H18.5C13.3,53 9,48.7 9,43.5V18.5C9,13.3 13.3,9 18.5,9Z',b:'M39.2,15.4L49.4,17.2C54.2,18 57.4,22.6 56.6,27.4L53,47.5C52.2,52.3 47.6,55.5 42.8,54.6L32.6,52.8C27.8,52 24.6,47.4 25.4,42.6L29,22.5C29.8,17.7 34.4,14.5 39.2,15.4Z',cut:'M17,24.5H32.5M17,33.5H27.5',cw:3.6},
search:{kit:'web-research',a:'M47.5,35C47.5,45.8 38.8,54.5 28,54.5C17.2,54.5 8.5,45.8 8.5,35C8.5,24.2 17.2,15.5 28,15.5C38.8,15.5 47.5,24.2 47.5,35Z',b:'M41.3,8.5Q42.5,5.5 43.7,8.5L46.4,15.2Q47.6,18.2 50.6,19.4L56.5,21.3Q59.5,22.5 56.5,23.7L50.6,25.6Q47.6,26.8 46.4,29.8L43.7,36.5Q42.5,39.5 41.3,36.5L38.6,29.8Q37.4,26.8 34.4,25.6L28.5,23.7Q25.5,22.5 28.5,21.3L34.4,19.4Q37.4,18.2 38.6,15.2Z'},
edit:{kit:'code-edit',a:'M17.5,8.6L30.4,7.2C35.8,6.7 40.5,10.6 41.1,16L43.6,39.8C44.2,45.2 40.3,49.9 34.9,50.5L22,51.9C16.6,52.4 11.9,48.5 11.3,43.1L8.8,19.3C8.2,13.9 12.1,9.2 17.5,8.6Z',b:'M33.2,16.2L46,17.8C51.4,18.5 55.2,23.3 54.6,28.7L51.9,50.4C51.2,55.8 46.4,59.6 41,59L28.2,57.4C22.8,56.7 19,51.9 19.6,46.5L22.3,24.8C23,19.4 27.8,15.6 33.2,16.2Z',cut:'M17.5,26.5H29.5M17.5,34.5H24.8',cw:3.5},
exec:{kit:'terminal-run',a:'M18.5,11H34.5C40.9,11 46,16.1 46,22.5V41.5C46,47.9 40.9,53 34.5,53H18.5C12.1,53 7,47.9 7,41.5V22.5C7,16.1 12.1,11 18.5,11Z',b:'M34.1,24.9C36.5,23.5 39.5,23.2 42.3,24.6L44.2,25.6C49.9,28.9 49.9,37.1 44.2,40.4L42.3,41.4C36.8,44.2 30.2,40.2 30,34V32C30.1,28.9 31.8,26.3 34.1,24.9Z',cut:'M17.5,24.5L23.5,30L17.5,35.5',cw:3.2},
browser:{a:'M17,11H40C45.5,11 50,15.5 50,21V36C50,41.5 45.5,46 40,46H17C11.5,46 7,41.5 7,36V21C7,15.5 11.5,11 17,11Z',b:'M43.5,28C51,28 57,34 57,41.5C57,49 51,55 43.5,55C36,55 30,49 30,41.5C30,34 36,28 43.5,28Z',cut:'M15,21.5H41',cw:3.4},
agent:{a:'M30.3,10.8Q32,6.5 33.7,10.8L37.7,20.3Q39.4,24.6 43.7,26.3L53.2,30.3Q57.5,32 53.2,33.7L43.7,37.7Q39.4,39.4 37.7,43.7L33.7,53.2Q32,57.5 30.3,53.2L26.3,43.7Q24.6,39.4 20.3,37.7L10.8,33.7Q6.5,32 10.8,30.3L20.3,26.3Q24.6,24.6 26.3,20.3Z',b:'M24.6,16.4Q32,9 39.4,16.4L47.6,24.6Q55,32 47.6,39.4L39.4,47.6Q32,55 24.6,47.6L16.4,39.4Q9,32 16.4,24.6Z'},
waiting:{kit:'approval-confirmed',a:SH_A,b:SH_B,fg:'dots'},
'approval-confirmed':{kit:'approval-confirmed',a:SH_A,b:SH_B,fg:'check',chk:'M21.5,30.5L27.5,36.5L38.5,24.5'},
error:{a:'M20.5,10H35.5C41.9,10 47,15.1 47,21.5V36.5C47,42.9 41.9,48 35.5,48H20.5C14.1,48 9,42.9 9,36.5V21.5C9,15.1 14.1,10 20.5,10Z',b:SH_B,cut:'M28,20.5V31.5M28,38.2H28.05',cw:4.3},
};
const CC='currentColor',SW='stroke-width',SL='stroke-linecap';
const TODO_SHAPES={
done:[['p',SCALLOP_8,{fill:CC}],['p','M8.1 12.2L10.8 14.9 16.1 9.4',{stroke:'#fff',[SW]:2.35,[SL]:'round','stroke-linejoin':'round'}]],
failed:[['r',2,2,20,20,7.2,{fill:CC}],['p','M12 7.2V13',{stroke:'#fff',[SW]:2.2,[SL]:'round'}],['c',12,16.2,1.25,{fill:'#fff'}]],
in_progress:[['c',12,12,8.4,{stroke:CC,[SW]:1.85,opacity:0.2}],['p','M12 3.6A8.4 8.4 0 0 1 20.4 12',{stroke:CC,[SW]:2.2,[SL]:'round'}],['p','M12 9.2C12.4 10.9 13.1 11.6 14.8 12 13.1 12.4 12.4 13.1 12 14.8 11.6 13.1 10.9 12.4 9.2 12 10.9 11.6 11.6 10.9 12 9.2Z',{fill:CC,opacity:0.85}]],
pending:[['r',2.9,2.9,18.2,18.2,6,{stroke:CC,[SW]:1.85,fill:CC,'fill-opacity':0.06,opacity:0.95}]],
skipped:[['r',2.9,2.9,18.2,18.2,6,{stroke:CC,[SW]:1.85,opacity:0.58,'stroke-dasharray':'4.2 3.5'}]],
};
function sculptSvg(d,kind){
const k=SCULPT_BASE[kind]?kind:'read',base=SCULPT_BASE[k];
const kt=base.kit?root.__agPrismBorealisKitEngine?.TOOL_ICONS?.[base.kit]:null;
const a=kt?.layerA||base.a,b=kt?.layerB||base.b,cut=base.cut||(k!=='waiting'&&k!=='approval-confirmed'?kt?.glyphA:'')||'';
const cw=base.cw||kt?.glyphAWidth||3.5,chk=kt?.check||base.chk||'';
const uid=`agsc-${scSeq++}`;
const s=sn(d,'svg',{class:'v4-tool-icon-svg ag-br-sculpt-svg',viewBox:'0 0 64 64',width:18,height:18,fill:'none','data-sculpt':'ceramic','data-sculpt-kind':k,'aria-hidden':'true'});
const defs=sn(d,'defs',{});
ap(defs,ap(sn(d,'clipPath',{id:`${uid}-c`}),sn(d,'path',{d:a})));
const mIdAttr=cut?`url(#${uid}-m)`:'';
if(cut)ap(defs,ap(sn(d,'mask',{id:`${uid}-m`,maskUnits:'userSpaceOnUse',x:0,y:0,width:64,height:64}),sn(d,'rect',{width:64,height:64,fill:'#fff'}),sn(d,'path',{d:cut,fill:'none',stroke:'#000',[SW]:cw,[SL]:'round','stroke-linejoin':'round'})));
const gaAttr=mIdAttr?{class:'sc-a',fill:'var(--sc-a)',mask:mIdAttr}:{class:'sc-a',fill:'var(--sc-a)'};
const ixAttr=mIdAttr?{class:'sc-ix-fill',fill:'var(--sc-c)',mask:mIdAttr}:{class:'sc-ix-fill',fill:'var(--sc-c)'};
ap(s,defs,ap(sn(d,'g',{class:'sc-b',fill:'var(--sc-b)'}),sn(d,'path',{d:b})),ap(sn(d,'g',gaAttr),sn(d,'path',{d:a})),ap(sn(d,'g',{class:'sc-ix','clip-path':`url(#${uid}-c)`}),ap(sn(d,'g',ixAttr),sn(d,'path',{d:b}))));
if(base.fg==='dots')ap(s,ap(sn(d,'g',{class:'sc-fg',fill:'var(--sc-fg)'}),sn(d,'circle',{cx:22.5,cy:30,r:2.45}),sn(d,'circle',{cx:30,cy:30,r:2.45}),sn(d,'circle',{cx:37.5,cy:30,r:2.45})));
else if(base.fg==='check'&&chk)ap(s,ap(sn(d,'g',{class:'sc-fg'}),sn(d,'path',{d:chk,fill:'none',stroke:'var(--sc-fg)',[SW]:4.2,[SL]:'round','stroke-linejoin':'round'})));
return s;
}
const CV_SEL='[data-testid="conversation-view"],[data-testid="subagent-tab-conversation"],[data-testid="side-question-tab-conversation"]';
const TH_IN=`${WFC},${TCT}`;
const RP_IN='[data-testid="planner-response-text"],[data-testid="agent-response"]';
const TB_IN='[data-testid="cascade-system-message-toolbar"]';
const IM_IN='.inline-pill img,button[title="Swarm"] img';
const NS_SEL=`${SP_S},.ag-cs-thinking-spark`;
const FB_SPIN=`${SP_S},.animate-spin`;
const SH_SEL='[data-ag-br-status-replaced="1"],[data-ag-br-swarm-hidden-native="1"],[data-ag-br-orig-icon-hidden="1"]';
const STR_SEL='[data-testid="input-cancel-button"],[data-testid="stop-button"],[data-ag-cs-thought-streaming="1"],[data-op-thought-state="streaming"]';
const CHEV_RE=/chevron|caret|arrow-down|arrow-right/i;
const MAT_CHEV_RE=/M(?:517\.85-480|480-344|504-480|480-528|384-96|480-360|480-544|530-481|560-240|480-345)/;
const SUB_RE=/\b\d+\s+subagents?\s+running\b|\d+\s*\u4e2a\u5b50(?:\u4ee3\u7406|\u667a\u80fd\u4f53)/i;
function qCvs(cvs,sel){
const out=[],seen=new Set();
for(let i=0;i<cvs.length;i+=1){
const ls=cvs[i]?.querySelectorAll?.(sel);
if(ls)for(let j=0;j<ls.length;j+=1)if(ls[j]&&!seen.has(ls[j])){seen.add(ls[j]);out.push(ls[j]);}
}
return out;
}
function tagKit(n){
if(!n)return;
if(String(n.tagName||'').toLowerCase()==='svg')sa(n,KSA,'1');
for(const s of qa(n,'svg'))sa(s,KSA,'1');
}
function isChev(svg,c){
if(!svg)return false;
const cls=String(ga(svg,'class')||''),vb=String(ga(svg,'viewBox')||'');
if(CHEV_RE.test(cls))return true;
if(c&&c.firstChild&&String(c.textContent||'').trim().length>0){
const ks=c.children||[];
for(let k=ks.length-1;k>=0;k-=1){
if(ga(ks[k],OW)!=='1'){if(svg===ks[k]||(ks[k].contains?.(svg)&&(/\bml-1\b|\bh-3\.5\b/.test(cls)||vb==='0 -960 960 960')))return true;break;}
}
}
const ps=svg.querySelectorAll?.('path, polyline');
if(ps&&ps.length===1){
const d=String(ga(ps[0],'d')||ga(ps[0],'points')||'');
if(vb==='0 -960 960 960'&&(MAT_CHEV_RE.test(d)||/\bml-1\b/.test(cls)))return true;
if(/[mM]\s*[0-9.\s,-]+(?:[lL]|(?:\s+[0-9.-]+){3,})/.test(d)&&d.length<36&&/6\s*9|9\s*18|6\s*15|15\s*18|8\s*6/.test(d))return true;
}
return false;
}
const hasShimmer=(el)=>mods.userProfile?.hasShimmer?mods.userProfile.hasShimmer(el):Boolean(el&&(el.classList?.contains?.('animate-shimmer-text')||qs(el,'.animate-shimmer-text')));
function hasProseAfter(el){
for(let d=0,cur=el;d<4&&cur;d+=1,cur=cur.parentElement){
for(let s=cur.nextElementSibling;s;s=s.nextElementSibling){
if(s.matches?.(RP_IN)||qs(s,RP_IN))return true;
}
}
return false;
}
function hasInnerTrig(w){
if(!w||ga(w,'aria-expanded')==='false')return false;
if(qs(w,TCT))return true;
const s=w.nextElementSibling;
return Boolean(s&&!s.hidden&&s.style?.display!=='none'&&qs(s,TCT));
}
function inCollapsedWorked(el){
for(let d=0,cur=el?.parentElement;d<4&&cur;d+=1,cur=cur.parentElement){
if(cur.hidden||cur.style?.display==='none')return true;
const p=cur.previousElementSibling;
if(p&&ga(p,'data-testid')==='worked-for-collapsible'&&ga(p,'aria-expanded')==='false')return true;
}
return false;
}
function isThinkLive(el,idx,tot,str){
if(ga(el,'data-op-thought-state')==='streaming'||ga(el,'data-ag-cs-spark-streaming')==='1'
||ga(el,'data-ag-cs-thought-streaming')==='1'||ga(el,'data-streaming')==='true'||hasShimmer(el))return true;
const fb=mods.readStepFiber?.(el);
if(fb&&fb.statusCode>0)return fb.isActive&&!fb.isWaiting;
if(!str||idx!==tot-1)return false;
return !hasProseAfter(el)&&Boolean(qs(el,SP_S));
}
const isStreamBurst=(doc)=>{
const h=doc?.documentElement;
if(h?.getAttribute?.('data-ag-cs-stream-active')==='1')return true;
const b=root.__agPrismDomBus||root.__agDomBus;
if(b?.isStreaming?.())return true;
return Boolean(qs(doc,STR_SEL));
};
function recentScopes(cvs){
const out=[];
for(let i=0;i<cvs.length;i+=1){
const cv=cvs[i];
if(!cv?.querySelectorAll)continue;
const tns=qa(cv,TN_S);
if(tns.length>3){
out.push(tns[tns.length-2],tns[tns.length-1]);
continue;
}
const vp=qs(cv,'[data-testid="autoscroll-viewport"]');
const kids=vp?.firstElementChild?.children?.length>4?vp.firstElementChild.children:(vp?.children?.length>4?vp.children:null);
if(kids&&kids.length>4)out.push(kids[kids.length-2],kids[kids.length-1]);
else out.push(cv);
}
return out.length?out:cvs;
}
function createConversationFxController(doc,opts={}){
const isSuspFn=typeof opts.isSuspended==='function'?opts.isSuspended:()=>false;
let dead=false,pol='dark',susp=false,mId=1;
const ths=new Map(),tls=new Map(),bgs=new Map(),tds=new Map();
const sLs=new Set(),hSv=new Set(),mFt=new Set(),tms=new Set(),seals=new Set(),cpBtns=new Map();
const rfM=new WeakMap(),tbK=new WeakMap(),eIm=new WeakSet(),sealMap=new WeakMap(),doneTh=new WeakSet(),doneTl=new WeakSet(),doneTd=new WeakSet(),doneFt=new WeakSet();
let tObs=null,tRoot=null,tTmr=0,pSig='';
const hmStr=()=>{const n=new Date();return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;};
const onCvClick=(ev)=>{
if(dead)return;
const t=typeof ev?.target?.closest==='function'?ev.target:ev?.target?.parentNode;
if(!t||!cl(t,CV_SEL))return;
const cp=cl(t,'pre button,[data-ag-br-msg-footer="1"] button');
if(cp&&!ow(cp)&&/\bcopy\b|\u590d\u5236/i.test(`${ga(cp, 'aria-label') || ''} ${ga(cp, 'title') || ''} ${ga(cp, 'data-testid') || ''} ${String(cp.textContent || '').slice(0, 32)}`)) {
const pt=cpBtns.get(cp);
if(pt){root.clearTimeout?.(pt);tms.delete(pt);}
sa(cp,'data-copied','true');cp.classList?.add?.('ag-br-copied');root.__agBrAudio?.play?.('tap');
const tid=root.setTimeout?.(()=>{tms.delete(tid);cpBtns.delete(cp);ra(cp,'data-copied');cp.classList?.remove?.('ag-br-copied');},1400);
if(tid){tms.add(tid);cpBtns.set(cp,tid);}
}
const apB=cl(t,AP_BTN_S),card=apB&&cl(apB,AP_CARD_S);
if(card?.parentNode){
const ps=sealMap.get(card);if(ps){rm(ps);seals.delete(ps);}
const ok=apB.matches?.('[data-diff-action="accept"],[aria-label*="Accept" i],[aria-label*="Allow" i]'),df=ga(card,'data-testid')==='changed-files-card';
const msg=ok?(df?'\u5df2\u786e\u8ba4\u6587\u4ef6\u53d8\u66f4':'\u5df2\u6279\u51c6\u6267\u884c'):(df?'\u5df2\u62d2\u7edd\u6587\u4ef6\u53d8\u66f4':'\u5df2\u62d2\u7edd\u6267\u884c');
const ic=sculptSvg(doc,'approval-confirmed');tagKit(ic);
const seal=ap(mk(doc,'div','ag-br-diff-seal',{[OW]:'1','data-testid':'borealis-approval-seal','data-tone':ok?'accept':'reject',role:'status'}),
ap(mk(doc,'span','ag-br-diff-seal-left'),ic,mk(doc,'span','ag-br-diff-seal-text',null,msg)),mk(doc,'span','ag-br-diff-seal-time',null,hmStr()));
card.parentNode.insertBefore(seal,card.nextSibling||null);
sealMap.set(card,seal);seals.add(seal);
}
};
doc?.addEventListener?.('click',onCvClick,true);
const offTObs=()=>{
if(tTmr){root.clearTimeout?.(tTmr);tTmr=0;}
try{tObs?.disconnect?.();}catch{}
tObs=null;tRoot=null;
};
function activeThinkNode(cv0){
for(const[h,r]of ths.entries()){
if(r.live&&h.isConnected!==false)return h.parentElement||h;
}
const cv=cv0||qs(doc,CV_SEL);
if(!cv)return null;
const tns=qa(cv,TN_S);
if(tns.length)return tns[tns.length-1];
const all=qa(cv,TH_IN);
return all.length?(all[all.length-1].parentElement||all[all.length-1]):null;
}
function onTObs(cv0){
if(dead||!hasAct()||typeof root.MutationObserver!=='function'){offTObs();return;}
const tgt=activeThinkNode(cv0);
if(!tgt){offTObs();return;}
if(tObs&&tRoot===tgt)return;
offTObs();
tObs=new root.MutationObserver(()=>{
if(dead||tTmr)return;
tTmr=root.setTimeout?.(()=>{tTmr=0;if(!dead)syncThink(undefined,undefined,true);},140)||0;
});
try{tObs.observe(tgt,{characterData:true,subtree:true});tRoot=tgt;}catch{offTObs();}
}
const prune=()=>{
for(const s of[mFt,hSv,seals])for(const e of s)if(!e||e.isConnected===false)s.delete(e);
};
function hideWrap(el,c){
const p=el?.parentElement;
if(!p||p===c||ow(p)||qs(p,`[${OW}="1"]`))return;
if((p.tagName==='SPAN'||p.tagName==='DIV')&&String(p.textContent||'').trim()===''&&kl(p)<=1){
sa(p,HIA,'1');hSv.add(p);
}
}
function hideNat(c){
if(!c||typeof c.querySelectorAll!=='function')return;
if(qs(c,NS_SEL)){
for(const e of qa(c,NS_SEL)){
if(ow(e))continue;
sa(e,HIA,'1');hSv.add(e);hideWrap(e,c);
}
}
if(!qs(c,'svg'))return;
const nSv=qa(c,'svg').filter((s)=>ga(s,KSA)!=='1'&&!ow(s));
if(!nSv.length)return;
const keep=isChev(nSv[nSv.length-1],c);
if(nSv.length===1&&keep)return;
for(let i=0,lim=keep?nSv.length-1:nSv.length;i<lim;i+=1){
const s=nSv[i];
if(isChev(s,c))continue;
if(ga(s,HIA)!=='1'){
s.setAttribute(HIA,'1');
try{s.style?.setProperty?.('display','none','important');s.style?.setProperty?.('visibility','hidden','important');}catch{}
}
hSv.add(s);hideWrap(s,c);
}
}
function hasAct(){
for(const r of ths.values())if(r.live)return true;
return false;
}
const mkPref=(p)=>mk(doc,'span','ag-br-think-prefix-wrap',{[OW]:'1','data-testid':'borealis-thinking-core','data-phase':p,'aria-hidden':'true'});
function mtDone(h){
const pw=mkPref('done'),dl=mk(doc,'span','v4-done-mark-layer'),fl=flowerSvg(doc);
tagKit(fl);dl.appendChild(fl);pw.appendChild(dl);
hideNat(h);pre(h,pw);
return{live:false,pw,wr:null,mid:'',wid:'',lw:true,hk:kl(h)};
}
function toDone(h,r){
ra(h,TLA);
if(r.mid)mods.stepMorph?.unregister?.(r.mid);
if(r.wid)mods.stepMorph?.unregisterWavy?.(r.wid);
rm(r.pw);
const wr=r.wr;
const nx=mtDone(h);
if(!isSuspFn()&&nx.pw?.classList){
nx.pw.classList.add('is-flower-settle');
const ft=root.setTimeout?.(()=>{tms.delete(ft);nx.pw?.classList?.remove?.('is-flower-settle');},380);
if(ft)tms.add(ft);
}
if(wr&&wr.parentNode===h){
sa(wr,'data-active','false');
nx.wr=wr;
const tid=root.setTimeout?.(()=>{tms.delete(tid);if(nx.wr===wr){rm(wr);nx.wr=null;}},260);
if(tid)tms.add(tid);
}else rm(wr);
ths.set(h,nx);
return nx;
}
function setEl(p,c){if(typeof p.replaceChildren==='function')p.replaceChildren(c);else{clr(p);p.appendChild(c);}}
function mtLive(h){
const sm=mods.stepMorph,pw=mkPref('thinking'),ml=mk(doc,'span','v4-morph-layer');
let mid='',wid='';
if(sm){
const{svg,path}=sm.createMorphSvg(doc,'explore',16);
tagKit(svg);ml.appendChild(svg);
mid=`th:${mId++}`;sm.register(mid,svg,path,'explore',doc,24);
}else{const fl=flowerSvg(doc);tagKit(fl);ml.appendChild(fl);}
pw.appendChild(ml);
const wr=mk(doc,'div','v4-wavy-rail',{[OW]:'1','data-testid':'borealis-thinking-wavy','data-active':'true','aria-hidden':'true'});
const wSvg=sn(doc,'svg',{class:'v4-wavy-svg',width:240,height:12,viewBox:'0 -2.5 240 12',fill:'none','data-wavy-line':'true',[KSA]:'1','aria-hidden':'true'});
const wTrk=sn(doc,'path',{class:'v4-wavy-track',fill:'none',[SW]:1.25,[SL]:'round'});
const wAct=sn(doc,'path',{class:'v4-wavy-active',fill:'none',[SW]:1.65,[SL]:'round'});
ap(wr,ap(wSvg,wTrk,wAct));
hideNat(h);pre(h,pw);h.appendChild(wr);
if(sm?.registerWavy){wid=`tw:${mId++}`;sm.registerWavy(wid,wr,wSvg,wAct,wTrk,doc);}
return{live:true,pw,wr,mid,wid,lw:false,hk:kl(h)};
}
function unTh(h){
const r=ths.get(h);
if(!r)return;
ra(h,TLA);
if(r.mid)mods.stepMorph?.unregister?.(r.mid);
if(r.wid)mods.stepMorph?.unregisterWavy?.(r.wid);
rm(r.pw);rm(r.wr);ths.delete(h);
}
function syncThink(cvsA,strA,tailOnly){
if(!doc?.querySelectorAll)return;
const cvs=cvsA||qa(doc,CV_SEL);
const str=strA!==undefined?strA:Boolean(qs(doc,STR_SEL));
const partial=Boolean(tailOnly);
const scopes=partial?recentScopes(cvs):cvs;
const tgts=[],tSeen=new Set(),lSet=new Set();
for(let c=0;c<scopes.length;c+=1){
const raw=scopes[c]?.querySelectorAll?.(TH_IN);
if(!raw||!raw.length)continue;
const cl=[];
for(let i=0;i<raw.length;i+=1)if(raw[i]&&!tSeen.has(raw[i])&&!raw[i].closest?.(`[${OW}="1"]`)){tSeen.add(raw[i]);tgts.push(raw[i]);cl.push(raw[i]);}
const elg=[];
for(let i=0;i<cl.length;i+=1){
const e=cl[i],iw=ga(e,'data-testid')==='worked-for-collapsible';
if((iw&&hasInnerTrig(e))||(!iw&&inCollapsedWorked(e)))continue;
elg.push(e);
}
let ch=null;
for(let i=0;i<elg.length;i+=1)if(isThinkLive(elg[i],i,elg.length,str))ch=elg[i];
if(ch)lSet.add(ch);
}
const al=partial?null:new Set(tgts);
for(const h of Array.from(ths.keys()))if(h.isConnected===false||(al&&!al.has(h)))unTh(h);
for(let i=0;i<tgts.length;i+=1){
const h=tgts[i],lv=lSet.has(h),r=ths.get(h);
if(r&&r.lw&&!lv&&doneTh.has(h)&&r.pw.parentNode===h&&h.firstChild===r.pw&&kl(h)===r.hk&&!h.hasAttribute?.(TLA))continue;
if(!r){
const nr=lv?mtLive(h):mtDone(h);
sa(h,TLA,nr.live?'1':null);
if(!nr.live&&nr.lw)doneTh.add(h);
ths.set(h,nr);continue;
}
if(r.lw){
if(lv){doneTh.delete(h);rm(r.pw);rm(r.wr);const lr=mtLive(h);sa(h,TLA,'1');ths.set(h,lr);continue;}
sa(h,TLA,null);hideNat(h);top1(h,r.pw);r.hk=kl(h);doneTh.add(h);continue;
}
if(!lv){toDone(h,r);doneTh.add(h);continue;}
if(kl(h)!==r.hk||h.firstChild!==r.pw){hideNat(h);top1(h,r.pw);}
if(r.wr&&r.wr.parentNode!==h)h.appendChild(r.wr);
r.hk=kl(h);sa(h,TLA,'1');sa(r.pw,'data-phase','thinking');
}
const act=hasAct();
if(act)onTObs(cvs[0]);else offTObs();
const sig=`${act ? 1 : 0}:${qs(doc, '[data-testid="interaction-takeover-card"], [data-testid="side-question-panel"], [data-testid="ask-question-option"], [data-testid="changed-files-card"] button[data-diff-action="accept"]') ? 1 : 0}`;
if(pSig&&sig!==pSig&&typeof root.CustomEvent==='function'){
try{doc.dispatchEvent?.(new root.CustomEvent('ag-borealis-draft-change',{bubbles:true}));}catch{}
}
pSig=sig;
}
const playSettle=(el)=>{
if(!el||dead||typeof el.animate!=='function')return;
const sm=mods.stepMorph;
if(sm?.getDebugState?.(doc)?.isStatic)return;
try{el.animate([{opacity:.45,transform:'scale(.76) rotate(-14deg)'},{opacity:1,transform:'scale(1.06) rotate(3deg)',offset:.65},{opacity:1,transform:'scale(1) rotate(0deg)'}],{duration:220,easing:'cubic-bezier(.22,1,.36,1)'});}catch{}
};
function unTl(r){
const x=tls.get(r);
if(!x)return;
ra(r,TCA);ra(r,'data-ag-br-step-state');ra(r,'data-ag-br-step-pos');
try{r.style?.removeProperty?.('--ag-br-trace-idx');}catch{}
rm(x.w);tls.delete(r);
}
const hasSpin=(r)=>{
if(mods.swarmGlyphs?.hasLiveNativeSpinner)return mods.swarmGlyphs.hasLiveNativeSpinner(r);
if(typeof r.querySelector==='function'&&!r.querySelector(FB_SPIN))return false;
return qa(r,FB_SPIN).some((sp)=>sp&&sp.isConnected!==false&&!sp.hidden&&!sp.closest?.(`[${OW}="1"]`)&&(sp.style?.display!=='none'||sp.matches?.(SH_SEL)||sp.closest?.(SH_SEL)));
};
function syncTools(cvsA,strA,refreshKinds,tailOnly){
if(!doc?.querySelectorAll)return;
const cvs=cvsA||qa(doc,CV_SEL),up=mods.userProfile;
const partial=Boolean(tailOnly&&!refreshKinds);
const cand=up?.collectActionRows?up.collectActionRows(partial?recentScopes(cvs):cvs):[];
const rows=[],seen=new Set(),byG=new Map(),meta=new Map();
for(const r of cand){
if(seen.has(r))continue;
seen.add(r);
const ex=tls.get(r),fb=mods.readStepFiber?.(r)||null;
const st=up?.stepStateOf?up.stepStateOf(r,fb,hasSpin):(hasShimmer(r)||hasSpin(r)||isBusy(r)?'active':'done');
if(!refreshKinds&&ex&&doneTl.has(r)&&st==='done'&&ex.ph==='done'&&ex.w.parentNode===r&&r.firstChild===ex.w&&kl(r)===ex.hk&&ga(r,'data-ag-br-step-state')==='done')continue;
const ak=up?.actionKindOf?up.actionKindOf(r,fb):'read';
const g=up?.groupFromActionKind?up.groupFromActionKind(ak):(up?.actionGroupOf?up.actionGroupOf(r,fb):'explore');
meta.set(r,{ak,g,st});rows.push(r);
if(!r.matches?.(TGC)&&!r.parentNode?.matches?.(`${TCT} + div`)){
const gk=r.parentNode||doc.body;
if(!byG.has(gk))byG.set(gk,[]);
byG.get(gk).push(r);
}
}
for(const r of tls.keys()){
if(r.isConnected===false||ga(r,'data-ag-br-swarm-glyph')==='1'||mods.swarmGlyphs?.isSubagentLaunchRow?.(r)||(!partial&&!seen.has(r)))unTl(r);
}
const sp=[];
for(const ls of byG.values()){
if(ls.length<2){if(ls[0])sp.push([ls[0],null,meta.get(ls[0])?.st||'done',null]);continue;}
let ai=-1;
for(let i=0;i<ls.length;i+=1)if(meta.get(ls[i])?.st==='active')ai=i;
for(let i=0;i<ls.length;i+=1){
const s0=meta.get(ls[i])?.st||'done';
sp.push([ls[i],i===0?'first':(i===ls.length-1?'last':'mid'),s0!=='done'?s0:(ai>=0&&i>ai?'pending':'done'),String(Math.min(i,12))]);
}
}
for(let i=0;i<rows.length;i+=1){
const r=rows[i],{ak,g,st}=meta.get(r);
const scAct=st==='waiting'?'waiting':(st==='error'?'error':ak);
const ph=st==='active'||st==='waiting'||st==='error'?st:'done';
sa(r,TCA,'1');
let x=tls.get(r);
if(!x){
const w=mk(doc,'span','ag-br-tool-icon',{[OW]:'1','data-step-action':scAct,'data-step-phase':ph,'data-tool-kind':scAct,'data-morph-group':g,'aria-hidden':'true'});
if(!/\bgap-/.test(String(r.className||'')))try{w.style.marginRight='6px';}catch{}
x={w,scAct:'',ph:'',hk:-1};
tls.set(r,x);
}
if(x.scAct!==scAct||!x.w.firstChild){
const ic=sculptSvg(doc,scAct);tagKit(ic);setEl(x.w,ic);
x.scAct=scAct;
}
sa(x.w,'data-step-action',scAct);sa(x.w,'data-step-phase',ph);sa(x.w,'data-tool-kind',scAct);sa(x.w,'data-morph-group',g);
x.ph=ph;
if(x.w.parentNode!==r||r.firstChild!==x.w||kl(r)!==x.hk){
hideNat(r);
if(x.w.parentNode!==r)pre(r,x.w);else top1(r,x.w);
x.hk=kl(r);
}
}
for(let i=0;i<sp.length;i+=1){
const[r,pos,st,ni]=sp[i];
sa(r,'data-ag-br-step-pos',pos);sa(r,'data-ag-br-step-state',st);
if(ni!=null&&r.style?.getPropertyValue?.('--ag-br-trace-idx')!==ni)r.style?.setProperty?.('--ag-br-trace-idx',ni);
const x=tls.get(r);
if(st==='done'&&x&&x.ph==='done')doneTl.add(r);else doneTl.delete(r);
}
}
function todoStateOf(it){
const raw=String(ga(it,'data-status')||ga(it,'data-state')||ga(qs(it,'[data-status]'),'data-status')||'').toLowerCase();
if(/^(?:done|completed)$/.test(raw))return'done';
if(/^(?:in_progress|running|active)$/.test(raw))return'in_progress';
if(/^(?:failed|error)$/.test(raw))return'failed';
if(/^(?:skipped|cancell?ed)$/.test(raw))return'skipped';
if(/^(?:pending|todo)$/.test(raw))return'pending';
if(hasSpin(it))return'in_progress';
return'pending';
}
function buildTodoStaticSvg(st){
const s=sn(doc,'svg',{class:`ag-br-todo-svg is-${st}`,width:18,height:18,viewBox:'0 0 24 24',fill:'none','aria-hidden':'true'});
for(const it of TODO_SHAPES[st]||TODO_SHAPES.pending){
const t=it[0];
s.appendChild(t==='p'?sn(doc,'path',{d:it[1],...it[2]}):t==='c'?sn(doc,'circle',{cx:it[1],cy:it[2],r:it[3],...it[4]}):sn(doc,'rect',{x:it[1],y:it[2],width:it[3],height:it[4],rx:it[5],...it[6]}));
}
tagKit(s);return s;
}
function unTodo(it){
const r=tds.get(it);if(!r)return;
if(r.mid)mods.stepMorph?.unregister?.(r.mid);
ra(it,'data-ag-br-todo-managed');rm(r.w);tds.delete(it);
}
function setTodoContent(rec,st,vis){
const w=rec.w,sm=mods.stepMorph,wasM=rec.morph;
sa(w,'data-ag-br-todo-state',st);
if(st==='in_progress'&&vis&&sm){
if(!rec.morph){
const{svg,path}=sm.createMorphSvg(doc,'explore',15);
tagKit(svg);setEl(w,svg);
if(!rec.mid)rec.mid=`td:${mId++}`;
sm.register(rec.mid,svg,path,'explore',doc,24);
rec.morph=true;
}
}else{
if(rec.mid){sm?.unregister?.(rec.mid);rec.mid='';}
rec.morph=false;
const ic=buildTodoStaticSvg(st);setEl(w,ic);
if(wasM&&st==='done')playSettle(ic);
}
}
function syncTodoGlyphs(cvsA,tailOnly){
if(!doc?.querySelectorAll)return;
const cvs=cvsA||qa(doc,CV_SEL),partial=Boolean(tailOnly);
const items=qCvs(partial?recentScopes(cvs):cvs,'[data-testid="step-plan-item"]'),al=partial?null:new Set(items);
for(const it of tds.keys())if(it.isConnected===false||(al&&!al.has(it)))unTodo(it);
for(let i=0;i<items.length;i+=1){
const it=items[i];
let r=tds.get(it);
if(r&&doneTd.has(it)&&!r.morph&&r.w.parentNode===it&&it.firstChild===r.w&&kl(it)===r.hk&&!hasSpin(it))continue;
const st=todoStateOf(it),vis=!it.hidden&&it.style?.display!=='none'&&!cl(it,'[hidden]');
sa(it,'data-ag-br-todo-managed','1');
if(!r){
const w=mk(doc,'span','ag-br-todo-glyph',{[OW]:'1','data-ag-br-todo-state':st,'aria-hidden':'true'});
r={w,st:'',mid:'',morph:false,hk:-1};
setTodoContent(r,st,vis);hideNat(it);pre(it,w);
r.st=st;r.hk=kl(it);tds.set(it,r);
if(st==='done'||st==='skipped')doneTd.add(it);
continue;
}
const wantM=st==='in_progress'&&vis&&Boolean(mods.stepMorph);
if(r.st!==st||r.morph!==wantM){setTodoContent(r,st,vis);r.st=st;}
if(kl(it)!==r.hk||it.firstChild!==r.w){hideNat(it);top1(it,r.w);r.hk=kl(it);}
if(st==='done'||st==='skipped')doneTd.add(it);else doneTd.delete(it);
}
}
function modelKindOf(mn){
const s=String(mn||'');
if(mods.modelFiber?.classifyModelMeta)return mods.modelFiber.classifyModelMeta(s,/orchestrator|\u7f16\u6392/i.test(s))?.icon || 'gemini';
const l=s.toLowerCase();
if(l.includes('orchestrator')||s.includes('\u7f16\u6392'))return 'orch';
if(/claude|anthropic|opus|sonnet|haiku/.test(l)) return 'claude';
if(/gpt|codex|openai/.test(l)) return 'gpt';
return 'gemini';
}
function stampSvg(v,mn){
if(v!=='files'){
if(!mn){const f=flowerSvg(doc);tagKit(f);return f;}
const fam=modelKindOf(mn);
const s=typeof mods.mkModelIcon==='function'
?mods.mkModelIcon(doc,fam,'ag-br-comp-model-svg',14)
:ap(sn(doc,'svg',{class:'ag-br-comp-model-svg ag-br-mp-gem',width:'14',height:'14',viewBox:'0 0 24 24',fill:'none','aria-hidden':'true','data-gem-family':fam}),
sn(doc,'path',{d:'M12 1.8C13.2 7.3 16.7 10.8 22.2 12C16.7 13.2 13.2 16.7 12 22.2C10.8 16.7 7.3 13.2 1.8 12C7.3 10.8 10.8 7.3 12 1.8Z',fill:'currentColor'}));
tagKit(s);return s;
}
const s=sn(doc,'svg',{class:'ag-br-comp-stamp-svg',width:'15',height:'15',viewBox:'0 0 100 100','aria-hidden':'true'});
const ke=root.__agPrismBorealisKitEngine;
let d='';
if(ke&&typeof ke.getStaticShapePathD==='function')try{d=ke.getStaticShapePathD('Clover4Leaf',92);}catch{}
const fd=d||'M50 6C68 6 72 28 50 50 72 28 94 32 94 50 94 68 72 72 50 50 72 72 68 94 50 94 32 94 28 72 50 50 28 72 6 68 6 50 6 32 28 28 50 50 28 28 32 6 50 6Z';
const ba={class:'ag-br-comp-stamp-bg',d:fd};
if(ke&&d)ba.transform='translate(4 4)';
ap(s,sn(doc,'path',ba),sn(doc,'path',{class:'ag-br-comp-stamp-check',d:'M32 52L45 64L70 37',fill:'none','stroke-width':'10','stroke-linecap':'round','stroke-linejoin':'round'}));
tagKit(s);return s;
}
const readDf=(dc)=>{
if(!dc)return null;
const rs=dc.querySelectorAll?.('[data-testid="changed-file-row"], button[data-diff-action="accept"]');
const tx=String(dc.textContent||''),am=tx.match(/\+(\d+)/), dm = tx.match(/(?:^|\s)-(\d+)/);
return{fc:rs?.length||1,add:am?Number(am[1]):0,del:dm?Number(dm[1]):0,card:dc};
};
const readModelMap=()=>{const mp=new Map();let ls=null;try{ls=mods.userProfile?.getCachedStore?.(doc)?.getState?.()?.userStatus?.cascadeModelConfigData?.clientModelConfigs;}catch{}if(Array.isArray(ls))for(let i=0;i<ls.length;i+=1){const c=ls[i],ch=c?.modelOrAlias?.choice;if(ch?.case==='model'&&ch.value>0&&c.label)mp.set(ch.value,{l:String(c.label).trim(),id:String(c.modelId||'')});}return mp;};
const fiberStepsOf=(el)=>{if(!el||typeof el!=='object')return null;let f=null;for(const k of Object.keys(el))if(k.startsWith('__reactFiber$')||k.startsWith('__reactInternalInstance$')){f=el[k];break;}for(let d=0;f&&d<10;d+=1,f=f.return){const s=f.memoizedProps?.steps||f.alternate?.memoizedProps?.steps;if(Array.isArray(s)&&s.length)return s;}return null;};
const turnGmOf=(sb,rp)=>{const ss=fiberStepsOf(sb)||fiberStepsOf(rp);if(!ss)return 0;let fb=0;for(let i=ss.length-1;i>=0;i-=1){const st=ss[i],m=st?.metadata,g=m?.generatorModel>0?+m.generatorModel:(m?.modelUsage?.model>0?+m.modelUsage.model:0);if(!g)continue;if(st?.step?.case==='plannerResponse')return g;if(!fb)fb=g;}return fb;};
function turnInfo(rp,gm,mn,mkId,tn0,df0){
const tn=tn0||rp?.closest?.(TN_S)||rp?.parentNode;
const sm=String(tn?.textContent||'').match(/(?:Thought|Worked)\s+for\s+([0-9]+(?:\.[0-9]+)?)\s*(s|m)|(?:\u601d\u8003|\u5de5\u4f5c)\u4e86?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:\u79d2|s)/i);
const el=sm?`${sm[1]||sm[3]}${sm[2]==='m'?'m':'s'}`:'';
const df=df0!==undefined?df0:readDf(qs(tn,DC_S));
if(df)return{v:'files',el,...df,tn,sig:`f:${el}:${df.fc}:${df.add}:${df.del}`,gm:0,mn:'',mk:''};
return{v:'plain',el,gm:gm||0,mn:mn||'',mk:mkId||'',card:null,tn,sig:`p:${el}:${gm||0}:${mn||''}`};
}
function findFt(rp,sbs){
for(let h=0,c=rp?.nextElementSibling;h<3&&c;h+=1,c=c.nextElementSibling){
if(c.matches?.('[data-testid="user-input-step"], [data-testid="agent-input-box"]'))return null;
if(ga(c,'data-ag-owned')==='1'||c.classList?.contains?.('ag-cf-gallery'))continue;
const tb=c.matches?.(TB_IN)?c:qs(c,TB_IN);
if(tb)return tb;
const tx=String(c.textContent||'').trim();
if(SUB_RE.test(tx)){sbs.push(c);continue;}
const bs=c.querySelectorAll?.(`button:not([${OW}="1"])`);
if(bs&&bs.length>=1&&bs.length<=7&&(ga(c,MFA)==='1'||tx.length<64))return c;
}
return null;
}
function tagTbKids(tb){
const ks=tb?.children||[];
if(tbK.get(tb)===ks.length&&ga(tb,MFA)==='1')return;
for(let k=0;k<ks.length;k+=1){
const ch=ks[k];
if(ga(ch,OW)!=='1'&&(ga(ch,'data-testid')==='idle-status-text'||SUB_RE.test(String(ch.textContent||''))))sa(ch,'data-ag-br-subagent-bar','1');
}
tbK.set(tb,ks.length);
}
function syncFooters(cvsA,strA,tailOnly){
if(!doc?.querySelectorAll)return;
const cvs=cvsA||qa(doc,CV_SEL),str=strA!==undefined?strA:Boolean(qs(doc,STR_SEL));
const sc=tailOnly?recentScopes(cvs):cvs;
const rps=qCvs(sc,RP_IN),tbs=qCvs(sc,TB_IN);
bgs.forEach((rec,sb)=>{if(!sb||sb.isConnected===false){rm(rec?.bg);bgs.delete(sb);}});
let mm=null;const getMm=()=>(mm||(mm=readModelMap()));
const sbs=[],bp=[],fm=[],seenSb=new Set();
for(let t=0;t<tbs.length;t+=1)if(ga(tbs[t],MFA)!=='1'||tbK.get(tbs[t])!==kl(tbs[t]))fm.push(tbs[t]);
for(let i=0;i<rps.length;i+=1){
const rp=rps[i];let sb=rfM.get(rp);
if(!sb||sb.isConnected===false){sb=findFt(rp,sbs);if(sb)rfM.set(rp,sb);}
if(!sb||seenSb.has(sb))continue;
seenSb.add(sb);
if(ga(sb,MFA)!=='1'||tbK.get(sb)!==kl(sb))fm.push(sb);
if(str&&i===rps.length-1)continue;
const ex=bgs.get(sb);
if(ex){
if(doneFt.has(sb)&&ex.bg?.parentNode===sb&&ga(sb,MFA)==='1')continue;
const tn=ex.tn&&ex.tn.isConnected!==false?ex.tn:(rp?.closest?.(TN_S)||rp?.parentNode);
const dc=qs(tn,DC_S);
if(!dc&&ex.v==='plain'&&ex.bg?.parentNode===sb&&ex.gm>0&&ex.mn){doneFt.add(sb);continue;}
const df=readDf(dc),gm=df?0:turnGmOf(sb,rp),mi=gm?getMm().get(gm):null,mn=mi?mi.l.slice(0,32):'';
const cSig=df?`f:${ex.el}:${df.fc}:${df.add}:${df.del}`:`p:${ex.el}:${gm}:${mn}`;
if(ex.sig===cSig&&ex.card===dc&&ex.bg?.parentNode===sb){if(df||(gm>0&&mn))doneFt.add(sb);continue;}
bp.push([sb,turnInfo(rp,gm,mn,mi?.id||'',tn,df),ex]);continue;
}
const g0=turnGmOf(sb,rp),m0=g0?getMm().get(g0):null;
bp.push([sb,turnInfo(rp,g0,m0?m0.l.slice(0,32):'',m0?.id||''),null]);
}
for(let i=0;i<sbs.length;i+=1)sa(sbs[i],'data-ag-br-subagent-bar','1');
for(let i=0;i<fm.length;i+=1){const fb=fm[i];if(ga(fb,MFA)!=='1'){fb.setAttribute(MFA,'1');mFt.add(fb);}tagTbKids(fb);}
const entering=[];
for(let i=0;i<bp.length;i+=1){
const[sb,inf,ex]=bp[i],isF=inf.v==='files';if(ex)rm(ex.bg);
const bg=mk(doc,isF?'button':'div','ag-br-completion-badge',{[OW]:'1','data-testid':'borealis-completion-badge','data-variant':inf.v});if(isF)bg.type='button';
const st=mk(doc,'span','ag-br-comp-stamp',{'aria-hidden':'true'}),mt=mk(doc,'span','ag-br-comp-meta');
ap(bg,ap(st,stampSvg(inf.v,inf.mk||inf.mn)),mt);
if(isF){
mt.textContent=inf.el?`${inf.el} \u00b7 ${inf.fc} \u6587\u4ef6`:`${inf.fc} \u6587\u4ef6\u53d8\u66f4`;
if(inf.add||inf.del)ap(bg,ap(mk(doc,'span','ag-br-comp-diff'),mk(doc,'span','is-add',null,`+${inf.add}`),mk(doc,'span','is-del',null,`-${inf.del}`)));
ap(bg,mk(doc,'span','ag-br-comp-chev',{'aria-hidden':'true'},'\u203a'));
bg.addEventListener('click',(ev)=>{ev.preventDefault();ev.stopPropagation();if(inf.card&&inf.card.isConnected!==false)inf.card.scrollIntoView?.({behavior:'smooth',block:'center'});else qs(doc,'[data-testid="toggle-aux-sidebar"]')?.click?.();});
}else{const ps=[inf.el,inf.mn].filter(Boolean);mt.textContent=ps.length?ps.join(' \u00b7 '):'\u5df2\u5b8c\u6210';}
if(!ex&&!isSuspFn()){bg.classList.add('is-entering');entering.push(bg);}
pre(sb,bg);bgs.set(sb,{bg,sig:inf.sig,v:inf.v,tn:inf.tn,card:inf.card||null,el:inf.el,gm:inf.gm,mn:inf.mn});tbK.set(sb,kl(sb));
if(isF||(inf.gm>0&&inf.mn))doneFt.add(sb);
}
if(entering.length){
const tid=root.setTimeout?.(()=>{tms.delete(tid);for(const bg of entering)bg.classList.remove('is-entering');},260);
if(tid)tms.add(tid);
}
}
function syncFloat(cvsA,tailOnly){
if(!doc?.querySelectorAll)return;
const cvs=cvsA||qa(doc,CV_SEL),imgs=qCvs(tailOnly?recentScopes(cvs):cvs,IM_IN);
for(let i=0;i<imgs.length;i+=1){const im=imgs[i];if(eIm.has(im))continue;eIm.add(im);if(ga(im,'loading')==='lazy'||ga(im,'decoding')==='async')try{im.loading='eager';im.decoding='sync';im.removeAttribute?.('loading');im.decode?.().catch?.(()=>{});}catch{}}
for(const el of sLs)if(!el||el.isConnected===false)sLs.delete(el);
const slS='[data-testid="selection-toolbar"],.agy-selection-toolbar';
if(typeof doc.querySelector==='function'&&!doc.querySelector(slS))return;
for(const b of doc.querySelectorAll(`${slS} button`)){if(!b||b.querySelector?.('.ag-br-sel-label-wrap'))continue;const lb=String(ga(b,'aria-label')||ga(b,'title')||'').trim();if(!lb||lb.length>16||String(b.textContent||'').trim().length>0)continue;const w=mk(doc,'span','ag-br-sel-label-wrap',{[OW]:'1','aria-hidden':'true'});w.appendChild(mk(doc,'span','ag-br-sel-label',null,lb));b.appendChild(w);sLs.add(w);}
}
function syncScrollBottom(){
const sm=mods.stepMorph;if(!sm?.syncScrollBottom||!doc?.querySelectorAll)return;
const bs=qa(doc,'.agy-scroll-bottom:not(.top-4)'),valid=new Set(bs);
for(let i=0;i<bs.length;i+=1)sm.syncScrollBottom(bs[i],doc);
sm.pruneScrollBottoms?.(valid);
}
let prevCvRef=null;
function sync(nPol,nSusp,scope){
if(dead)return;const nm=nPol==='light'?'light':'dark',pc=nm!==pol;pol=nm;if(typeof nSusp==='boolean')susp=nSusp;
prune();const cvs=scope?.querySelectorAll?[scope]:qa(doc,CV_SEL);
if(!cvs.length){prevCvRef=null;ths.forEach((_,h)=>unTh(h));tls.forEach((_,r)=>unTl(r));tds.forEach((_,it)=>unTodo(it));bgs.forEach((rec,sb)=>{if(!sb||sb.isConnected===false){rm(rec?.bg);bgs.delete(sb);}});mods.stepMorph?.pruneScrollBottoms?.(new Set());offTObs();syncFloat(cvs);return;}
const str=Boolean(qs(doc,STR_SEL)),sameCv=cvs[0]===prevCvRef;prevCvRef=cvs[0];
const tailOnly=!pc&&sameCv&&Boolean(scope||isStreamBurst(doc));
syncThink(cvs,str,tailOnly);syncTools(cvs,str,pc,tailOnly);syncTodoGlyphs(cvs,tailOnly);syncFooters(cvs,str,tailOnly);syncFloat(cvs,tailOnly);syncScrollBottom();
mods.stepMorph?.syncMotion?.();
}
function setSuspended(flag){const nx=Boolean(flag);if(nx===susp)return;susp=nx;mods.stepMorph?.syncMotion?.();if(!susp){syncThink();syncTodoGlyphs();syncFooters();syncScrollBottom();}}
function destroy(){
if(dead)return;dead=true;offTObs();doc?.removeEventListener?.('click',onCvClick,true);
for(const tid of tms)root.clearTimeout?.(tid);tms.clear();
for(const cp of cpBtns.keys()){ra(cp,'data-copied');cp?.classList?.remove?.('ag-br-copied');}cpBtns.clear();
for(const s of seals)rm(s);seals.clear();
ths.forEach((_,h)=>unTh(h));tls.forEach((_,r)=>unTl(r));tds.forEach((_,it)=>unTodo(it));
mods.stepMorph?.pruneScrollBottoms?.(new Set());
for(const rec of bgs.values())rm(rec?.bg);bgs.clear();
for(const w of sLs)rm(w);sLs.clear();
for(const e of mFt)ra(e,MFA);mFt.clear();
for(const n of qa(doc,'[data-ag-br-subagent-bar="1"]'))ra(n,'data-ag-br-subagent-bar');
for(const s of hSv){ra(s,HIA);try{s?.style?.removeProperty?.('display');s?.style?.removeProperty?.('visibility');}catch{}}hSv.clear();
}
return{sync,setSuspended,destroy,getDebugState:()=>{let liveTheaterCount=0;for(const r of ths.values())if(r.live)liveTheaterCount+=1;const md=mods.stepMorph?.getDebugState?.(doc);return{polarity:pol,suspended:susp,thinkingTheaterCount:ths.size,liveTheaterCount,toolIconCount:tls.size,todoGlyphCount:tds.size,activeMorphCount:md?.activeCount||0,rafActive:Boolean(md?.rafActive)};}};
}
mods.createConversationFxController=createConversationFxController;
})(typeof window!=='undefined'?window:globalThis);
