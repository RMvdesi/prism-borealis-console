(function(root){'use strict';if(!root)return;
const PRESETS=new Set(['terracotta','porcelain','lilac_mint','deep_night']),P_POL=Object.freeze({terracotta:'light',porcelain:'light',lilac_mint:'light',deep_night:'dark'});
const MOTIONS=new Set(['off','subtle','standard','ultra']),PERFS=new Set(['quality','balanced','performance','eco']),FPS_SET=new Set(['60','120','180','native']),OM_RE=/^(velvet3d|liquid2d|static)$/;
const TF_FONT="'Google Sans Code', 'JetBrains Mono', 'Cascadia Code', Consolas, 'Microsoft YaHei UI', monospace";
const TF_LH=1.32,TF_PUB=['__agTerminal','terminal','__xterm','_xterm','xterm'],DT=s=>`[data-testid="${s}"]`;
const BR=s=>'data-ag-borealis-'+s,CS=s=>'data-ag-cs-'+s,AT_POL=BR('polarity'),AT_PRE=BR('preset'),AT_MOT=BR('motion'),AT_HM=BR('home-active'),AT_OM=BR('orb-mode'),AT_VW='data-ag-br-view',AT_VF='data-ag-br-vt-freeze',AT_FPS='data-ag-br-fps',AT_BAT='data-ag-br-battery',AT_TH=CS('theme'),AT_OV=CS('theme-override'),AT_BL=CS('win-blur'),AT_CM=CS('motion'),AT_PM=CS('perf-mode'),AT_CFPS=CS('fps'),AT_TFPS=CS('target-fps'),AT_CBAT=CS('battery'),CSS_ID='ag-prism-theme-pack-css',OWN='data-ag-prism-theme-pack-owned';
const PR_KEY='ag_br_preset_v1',SB_TOP=`${DT('sidebar-split')}>div:first-child`,RPOP='[data-radix-popper-content-wrapper]';
const HM_HOST_SEL=`${SB_TOP},[data-main-content-header="true"],${DT('title-menu-bar')},.ag-br-status-tooltip`;
const VT_FRZ_SEL=`${SB_TOP},${DT('conversation-list-sidebar')},${DT('pane-titlebar-toolbar')}`;
const Z_HOME=1,Z_SB=2,Z_CV=4,Z_CP=8,Z_OV=16,Z_ST=32,Z_PL=64,Z_ALL=127;
let status='idle',dead=false,c0=null,preset='terracotta',pl='dark';
let mT='ultra',tFps='60',bSav='off',ownPm=false,mOff=false,susp=false,dSp=false,sUn=0,aUnt=0,pLk=null,pPr=null,pTm=0;
let rTimer=0,rTimerAt=0,pMask=0,pFull=false,fPend=false,fRaf=0,fFace=null,fLoad=false,fDone=false,hadB=false,missBind=0,wdTimer=0,tfTimer=0,tfHook=false;
let lastCss='',pSig='';
const obs=new Set(),lsns=[],fSc=new Set(),pSc=new Set(),rt={fullScans:0,zonedScans:0,fastFlushes:0};
const tfOrig=new WeakMap(),tfApplied=new WeakMap(),tfSet=new Set(),tfNudging=new WeakSet(),tfNudges=new Set();
let aOrb=null,mPk=null,qSet=null,sMh=null,wFx=null,hStg=null;
let pCmp=null,bRt=null,iconKit=null,iSt=null,aHr=null,cAtt=null,cFx=null,cAud=null,aStg=null,cEl=null,dbgRun=null,lastRun=false;
let vtF=false,vtST=0,vtSynT=0,pVtS=null;
const isS=v=>typeof v==='string',isF=v=>typeof v==='function',isO=v=>!!(v&&typeof v==='object'),ga=(e,k)=>e?.getAttribute?.(k),sa=(e,k,v)=>ga(e,k)!==String(v)&&e?.setAttribute?.(k,String(v)),ra=(e,k)=>e?.removeAttribute?.(k),de=d=>d?.documentElement;
const clOf=(e,s)=>e?.closest?.(s),mtOf=(e,s)=>e?.matches?.(s),qsOf=(e,s)=>e?.querySelector?.(s),qa=(e,s)=>e?.querySelectorAll?.(s)||[],now=()=>Date.now(),ct=t=>t&&root.clearTimeout?.(t),sT=(f,m)=>root.setTimeout?.(f,m),hSt=()=>isF(root.setTimeout),caf=id=>id&&isF(root.cancelAnimationFrame)&&root.cancelAnimationFrame(id),gM=()=>root.__agPrismBorealisModules,gBr=()=>root.__agPrismBorealisAssetBridge;
const isGuard=()=>vtF||bRt?.isDragResizing?.();
const emitEv=(doc,n,d)=>{if(!isF(root.CustomEvent))return;const o=d!==undefined?{detail:d}:undefined;for(const t of[root,doc])try{t?.dispatchEvent?.(new root.CustomEvent(n,o));}catch{}};
function getPol(doc,cfg){
if(pLk&&now()<pLk.until&&(pLk.pol==='light'||pLk.pol==='dark'))return pLk.pol;
const h=de(doc),b=doc?.body,o=ga(h,AT_OV);if(o==='light'||o==='dark')return o;
const c=ga(h,AT_TH);if(c==='light'||c==='dark')return c;
const cl=`${h?.className||''} ${b?.className||''}`;
if(/(?:^|\s)(?:theme-light|light-theme|light|vs)(?:\s|$)/.test(cl))return'light';
if(/(?:^|\s)(?:theme-dark|dark-theme|dark|vs-dark)(?:\s|$)/.test(cl))return'dark';
const ah=ga(h,'data-agy-theme'),ab=ga(b,'data-agy-theme');
if(ah==='light'||ah==='dark')return ah;
if(ab==='light'||ab==='dark')return ab;
try{if(isF(root.getComputedStyle)&&h){const cs=String(root.getComputedStyle(h)?.colorScheme||'').toLowerCase();if(cs.includes('light')&&!cs.includes('dark'))return'light';if(cs.includes('dark')&&!cs.includes('light'))return'dark';}}catch{}
return cfg?.themeOverride==='light'||cfg?.themeOverride==='dark'?cfg.themeOverride:'dark';
}
const lc=v=>String(v??'').trim().toLowerCase();
const iMAO=doc=>{const h=de(doc);if(!h)return false;const bm=ga(h,AT_MOT),cm=ga(h,AT_CM),pm=ga(h,AT_PM);return bm==='off'||bm==='reduced'||cm==='off'||pm==='performance';};
const nmT=v=>v==='full'?'ultra':v==='reduced'?'subtle':v;
const normMotion=(raw,perf,doc)=>{
if(perf===true||perf==='performance')return'off';
const s=nmT(lc(raw));if(MOTIONS.has(s))return s;
const h=de(doc);if(ga(h,AT_PM)==='performance')return'off';
const cm=lc(ga(h,AT_CM));if(MOTIONS.has(cm))return cm;
const bm=nmT(lc(ga(h,AT_MOT)));return MOTIONS.has(bm)?bm:'ultra';
};
const normFps=(r,d)=>{const s=lc(r);if(FPS_SET.has(s))return s;const h=de(d),a=lc(ga(h,AT_FPS)||ga(h,AT_TFPS)||ga(h,AT_CFPS));return FPS_SET.has(a)?a:'60';};
const isOnB=v=>v===true||v===1||/^(on|true|1)$/.test(lc(v)),isOffB=v=>v===false||v===0||/^(off|false|0)$/.test(lc(v));
const normBat=(r,d)=>isOnB(r)?'on':isOffB(r)?'off':isOnB(ga(de(d),AT_BAT)||ga(de(d),AT_CBAT))?'on':'off';
const eME=(doc,tier)=>emitEv(doc,'ag-br:motion-change',{motionLevel:tier,effectiveMotion:tier,off:tier==='off'});
const isRed=()=>susp||mOff,isDocRed=()=>dSp||mOff,isHardRed=doc=>mOff||iMAO(doc),isDocSusp=doc=>mOff||iMAO(doc)||!!doc?.hidden,isSusp=doc=>isDocSusp(doc)||ga(de(doc),AT_BL)==='1';
const isHV=h=>gM()?.homeTheater?.isHomeVis?.(h)??!!(h&&!h.hidden&&ga(h,'aria-hidden')!=='true'&&h.style?.display!=='none');
const sRC=(d,hh,sh)=>{
if(!d)return;
const h=de(d),ih=hh??isHV(hh===undefined?qsOf(d,'.agy-home'):null);
if(ih&&ga(h,AT_VW)==='workspace'){sa(h,AT_VW,'home');if(!isGuard())wFx?.syncRoute?.();}
bRt?.syncSheets?.(d,ih,sh===true?{set:true}:null);
try{for(const el of qa(d,HM_HOST_SEL)){if(ih)sa(el,'data-ag-br-home','1');else ra(el,'data-ag-br-home');}}catch{}
};
const fixHV=(d)=>{if(ga(de(d),AT_VW)==='workspace'&&isHV(qsOf(d,'.agy-home')))sRC(d,true);qPS(d);};
const aCs=(doc,st,css)=>{if(!isS(css))return;lastCss=css;if(bRt?.applySheets)bRt.applySheets(doc,st,css);else if(st.textContent!==css)st.textContent=css;};
const LIVE_RUN_SEL=`[data-ag-br-thinking-live="1"],[data-ag-cs-thought-streaming="1"],[data-op-thought-state="streaming"],[data-ag-cs-spark-streaming="1"],${DT('input-cancel-button')},[data-streaming="true"],[data-ag-br-status="running"]`;
const isLiveRun=doc=>!!(aOrb?.hasActive?.()||qsOf(doc,LIVE_RUN_SEL)||gM()?.userProfile?.getSwarmLiveStats?.(doc)?.hasRunning);
const effRun=doc=>dbgRun!==null?dbgRun:isLiveRun(doc);
const sLR=(doc,force)=>{if(dead||!doc)return false;const r=effRun(doc);if(force||r!==lastRun){lastRun=r;try{aStg?.setRunning?.(r);}catch{}}return r;};
const sLv=doc=>{if(dead||!doc)return;const r=effRun(doc);lastRun=r;const c={...(c0||{}),preset,polarity:pl,motionLevel:mT,reduced:isHardRed(doc),running:r};try{aStg?.sync?.(c);}catch{}try{aStg?.setRunning?.(r);}catch{}try{cEl?.sync?.(c);}catch{}};
function setPause(doc){const nx=isSusp(doc),dnx=isDocSusp(doc),cf=nx!==susp,cd=dnx!==dSp;if(!cf&&!cd)return;susp=nx;dSp=dnx;if(cf){if(nx)aOrb?.pause?.();else aOrb?.resume?.();hStg?.setReducedMotion?.(nx);cAud?.sync?.();for(const c of[hStg,pCmp,iconKit,aHr,cFx])c?.setSuspended?.(nx);sLv(doc);}if(cd)for(const c of[iSt,sMh])c?.setSuspended?.(dnx);}
const setVfCss=(doc,on)=>{try{let e=doc?.getElementById?.('ag-br-vt-freeze-style');if(!e&&on&&isF(doc?.createElement)){e=doc.createElement('style');e.id='ag-br-vt-freeze-style';e.textContent='button,a,svg,span{transition:none!important}';(doc.head||de(doc))?.appendChild?.(e);}if(e)e.disabled=!on;}catch{}};
const setVtFrz=(doc,on)=>{try{const h=de(doc);if(h){if(on)sa(h,AT_VF,'1');else ra(h,AT_VF);}for(const el of qa(doc,VT_FRZ_SEL)){if(on)sa(el,AT_VF,'1');else ra(el,AT_VF);}setVfCss(doc,on);}catch{}};
function resumeVt(doc){
if(dead)return;
ct(vtST);vtST=0;vtF=false;
if(pVtS){
const fn=pVtS;pVtS=null;ct(vtSynT);
if(hSt())vtSynT=sT(()=>{vtSynT=0;if(!dead&&!vtF)fn();else if(!dead&&!pVtS)pVtS=fn;},0);else fn();
}
fixHV(doc);
}
function aRv(origin,applyFn){
const doc=root.document,h=de(doc);let applied=false,cleaned=false;
const runApply=()=>{
if(applied)return;applied=true;const sv=doc&&isF(doc.startViewTransition)?doc.startViewTransition:null;
if(sv)try{doc.startViewTransition=(cb)=>{let p;try{p=Promise.resolve(isF(cb)?cb():undefined);}catch(e){p=Promise.reject(e).catch(()=>{});}return{updateCallbackDone:p,finished:p,skipTransition(){}};};}catch{}
try{return isF(applyFn)?applyFn():undefined;}catch{}finally{if(sv)try{doc.startViewTransition=sv;}catch{}}
};
if(dead||!h||vtF||isDocSusp(doc)||!isF(doc.startViewTransition))return runApply();
const vw=Math.max(1,+root.innerWidth||1280),vh=Math.max(1,+root.innerHeight||800);let x=vw*.5,y=vh*.5;
try{
if(origin&&typeof origin.clientX==='number'&&typeof origin.clientY==='number'&&(origin.clientX||origin.clientY)){x=origin.clientX;y=origin.clientY;}
else{const el=origin?.currentTarget||origin?.target||(isF(origin?.getBoundingClientRect)?origin:null);
if(isF(el?.getBoundingClientRect)){const r=el.getBoundingClientRect();if(r&&(r.width>0||r.height>0)){x=r.left+r.width*0.5;y=r.top+r.height*0.5;}}
else if(origin&&typeof origin.x==='number'&&typeof origin.y==='number'){x=origin.x;y=origin.y;}}
}catch{}
const maxR=Math.ceil(Math.hypot(Math.max(x,vw-x),Math.max(y,vh-y)));
vtF=true;setVtFrz(doc,true);emitEv(doc,'ag-br:vt-pause');
const cleanup=()=>{if(cleaned||dead)return;cleaned=true;setVtFrz(doc,false);if(!applied)runApply();if(vtF){resumeVt(doc);emitEv(doc,'ag-br:vt-resume');}};
if(hSt())vtST=sT(cleanup,2200);
try{
const vt=doc.startViewTransition(()=>new Promise((resolve)=>{
try{h.style?.setProperty?.('--vt-x',`${Math.round(x)}px`);h.style?.setProperty?.('--vt-y',`${Math.round(y)}px`);h.style?.setProperty?.('--vt-r',`${maxR}px`);}catch{}
let done=false,mObs=null,hardT=0;
const finish=()=>{if(done)return;done=true;ct(hardT);try{mObs?.disconnect?.();}catch{}mObs=null;resolve();};
if(hSt())hardT=sT(finish,150);
const snap=()=>`${ga(h,AT_POL)}|${ga(h,AT_PRE)}|${ga(h,AT_TH)}|${h.className||''}`,before=snap();
if(isF(root.MutationObserver))try{mObs=new root.MutationObserver(()=>{if(snap()!==before)finish();});mObs.observe(h,{attributes:true,attributeFilter:[AT_POL,AT_PRE,AT_TH,AT_OV,'class']});if(doc.body)mObs.observe(doc.body,{attributes:true,attributeFilter:['class','data-agy-theme']});}catch{}
Promise.resolve(runApply()).then(()=>{if(snap()!==before)finish();else if(hSt())sT(finish,32);else finish();}).catch(finish);
}));
Promise.resolve(vt?.finished).then(cleanup,cleanup);
}catch{runApply();cleanup();}
}
const OV_OPT={glyphsOnly:true},STR_OPT={glyphsOnly:true,turnLayout:true},ROUTE_HEADER={headerOnly:true},syncSw=()=>gM()?.syncTopbarSwarmPill?.();
const syncMh=(o)=>{if(sMh?.sync?.(pl,dSp,o)?.swarmChanged)syncSw();};
const sHS=(tp,pr,o)=>{if(!hStg)return;if(hStg.syncStudio)return hStg.syncStudio(tp,pr,o);if(tp==='dark'){hStg.setPreset?.(pr);hStg.setPolarity?.(tp);}else{hStg.setPolarity?.(tp);hStg.setPreset?.(pr);}};
function scan(doc,mask=Z_ALL,sc=null){
if(dead||!doc)return;
let liv=false;
if(mask&Z_PL){
const np=getPol(doc,c0);
if(np!==pl){pl=np;sa(de(doc),AT_POL,np);mask=Z_ALL;sc=null;}
else if(mask!==Z_ALL)mask&=~Z_PL;
if(mask&Z_PL){const ps=susp;mPk?.refreshPolarity?.(pl);qSet?.sync?.(pl,c0);setPause(doc);liv=susp!==ps;}
}
if(!mask)return;
if(mask===Z_ALL)rt.fullScans+=1;else rt.zonedScans+=1;
if(mask&(Z_PL|Z_CP|Z_ST))pCmp?.sync?.(pl,susp);
const homeLeave=(mask&Z_CV)&&(ga(de(doc),AT_HM)==='1'||hStg?.isHomeVisible?.()||now()-root.__agPrismBorealisLastHomeActiveAt<2500);
if((mask&(Z_PL|Z_HOME|Z_SB))||homeLeave){hStg?.setPolarity?.(pl);hStg?.syncVisibility?.();sRC(doc);}
else if(mask&(Z_CV|Z_ST))sRC(doc);
if(mask&(Z_PL|Z_SB|Z_OV|Z_CV|Z_CP|Z_ST)){
if(mask===Z_ALL||!sc){if(mask&Z_SB)bRt?.tagHotHost?.(mask===Z_ALL?doc:(qsOf(doc,S_CList)||doc));iconKit?.sync?.(pl,null);}
else if(Array.isArray(sc)){const st=new Set(sc);for(const s of st){if(!s||s.isConnected===false)continue;let p=s.parentElement;while(p&&!st.has(p))p=p.parentElement;if(!p){if(mask&Z_SB)bRt?.tagHotHost?.(s);iconKit?.sync?.(pl,s);}}}
else{const t0=sc.isConnected!==false?sc:null;if(mask&Z_SB)bRt?.tagHotHost?.(t0||qsOf(doc,S_CList)||doc);iconKit?.sync?.(pl,t0);}
}
if(mask&(Z_PL|Z_SB|Z_OV))iSt?.sync?.(pl,dSp,mask===Z_OV);
if(mask&(Z_PL|Z_ST))aHr?.sync?.(pl,susp);
if((mask&(Z_PL|Z_CP|Z_HOME))||((mask&Z_CV)&&aOrb?.hasActive?.()))aOrb?.syncDom?.();
if(mask&(Z_PL|Z_CP))cAtt?.sync?.();
if(mask&(Z_PL|Z_CV)){wFx?.sync?.();cFx?.sync?.(pl,susp);if(!liv)sLv(doc);}
else if(mask&(Z_CP|Z_OV))sLR(doc);
if(mask&(Z_PL|Z_OV|Z_CV))syncMh(!(mask&(Z_PL|Z_CV))?OV_OPT:(!(mask&Z_PL)&&bRt?.isStreamBurst?.())?STR_OPT:undefined);
if(mask===Z_ALL)sTF(doc);
}
function fFa(doc){
fPend=false;fRaf=0;
if(dead||!doc){fSc.clear();return;}
const scs=new Set(fSc);fSc.clear();
if(vtF||now()<aUnt||bRt?.isDragResizing?.()){
for(const sc of scs)if(sc.isConnected!==false)sSc(doc,zoneOf(sc,doc)||Z_SB,sc);
return;
}
rt.fastFlushes+=1;
let m=0;
for(const sc of scs){
if(!sc||sc.isConnected===false)continue;
let p=sc.parentElement;
while(p&&!scs.has(p))p=p.parentElement;
if(!p){bRt?.tagHotHost?.(sc);iconKit?.sync?.(pl,sc);}
if(clOf(sc,S_OV)||clOf(sc,'[data-testid="aux-pane-split"]')){m|=Z_OV;if(mtOf(sc,S_CP)||qsOf(sc,CP_IN))m|=Z_CP;}
else if(!clOf(sc,S_MENU)&&clOf(sc,S_SB))m|=Z_SB;
}
if(m&Z_CP){pCmp?.sync?.(pl,susp);aOrb?.syncDom?.();}if(m&Z_OV)syncMh(OV_OPT);if(m&(Z_OV|Z_CP))sLR(doc);if(m&Z_SB){let allCl=true;for(const sc of scs)if(sc?.isConnected!==false&&!clOf(sc,S_CList)){allCl=false;break;}iSt?.sync?.(pl,dSp,false,allCl);}
}
function sFa(doc,sc){if(dead||!sc)return;if(now()<aUnt){sSc(doc,zoneOf(sc,doc)||Z_SB,sc);return;}fSc.add(sc);if(fPend)return;fPend=true;const fn=()=>fFa(doc);if(isF(root.requestAnimationFrame))fRaf=root.requestAnimationFrame(fn);else Promise.resolve().then(fn);}
const S_CList=DT('conversation-list-sidebar'),S_ST=`${DT('settings-main-scroller')},${DT('settings-sidebar')},[role="dialog"],[role="alertdialog"]`;
const S_OV=`${DT('overview-panel')},[data-ag-cs-overview-shell="1"],.animate-overview-panel,[data-side-panel-body]`;
const S_MENU='[data-base-ui-portal],[role="menu"],[data-radix-menu-content],[data-testid*="context-menu"],.ag-cs-ctx-menu,.ag-prism-part-popup';
const S_SB=`${SB_TOP},${S_CList},${DT('title-menu-bar')},.ag-prism-partitions-root,[data-hover-card-popup],${RPOP}`;
const S_POP=`${S_MENU},[role="tooltip"],${RPOP}`,CP_IN=`#ag-prism-pulse-bar,[data-ag-prism-pulse-bar],${DT('subagent-tab-composer')},#antigravity\\.agentSidePanelInputBox`;
const S_CP=`${DT('agent-input-box')},.surface-composer,${DT('model-selector-trigger')},${CP_IN}`;
const CV_ROOT=DT('conversation-view'),PAGE_SEL='.agy-home,'+CV_ROOT,S_CV=`${CV_ROOT},${DT('autoscroll-viewport')},${DT('subagent-tab-conversation')},${DT('side-question-tab-conversation')}`,Q_LAY=`${DT('pending-user-messages')},${DT('queued-messages-card')}`;
const IGN_SEL='[data-ag-prism-theme-pack-owned="1"],[data-testid*="overlay-scrollbar"]',SC_SEL=`${S_OV},${S_SB},${S_CV},${S_CP},${S_ST}`;
function zoneOf(el,doc){if(!el||el.nodeType!==1)return 0;if(el===de(doc))return Z_PL|Z_HOME|Z_ST;if(el===doc?.body)return 0;const cl=isF(el.closest)?el.closest.bind(el):null;if(!cl)return Z_ALL;if(cl(S_ST))return Z_ST;if(cl(S_CP))return Z_CP;if(cl('.agy-home'))return Z_HOME|Z_CP;if(cl(S_CV))return Z_CV;if(cl(S_OV))return Z_OV;if(cl(S_SB))return Z_SB;if(cl(DT('aux-pane-split')))return Z_OV;return cl(DT('sidebar-split'))?Z_SB:0;}
function sSc(doc,mask=Z_ALL,sc=null){if(dead)return;pMask|=mask||Z_ALL;if(mask===Z_ALL||!sc){pFull=true;pSc.clear();}else if(!pFull)for(const s of Array.isArray(sc)?sc:[sc]){if(pSc.has(s))continue;if(pSc.size>=12){pFull=true;pSc.clear();break;}pSc.add(s);}qPS(doc);}
function qPS(doc){if(dead||!pMask||isGuard())return;const rD=()=>pMask&(Z_PL|Z_HOME)?0:Math.max(0,aUnt-now()),arm=w=>{rTimerAt=now()+w;rTimer=sT(run,w);},run=()=>{rTimer=rTimerAt=0;if(dead||isGuard())return;const rem=rD();if(rem>0&&hSt()){arm(Math.min(260,rem+16));return;}const m=pMask,sr=pFull?null:[...pSc];pMask=0;pFull=false;pSc.clear();if(m)scan(doc,m,sr?.length?sr:null);};if(!hSt()){run();return;}const rem=rD(),urg=pMask&(Z_PL|Z_HOME),w=bRt?.isStreamBurst?.()&&!(urg||pMask&Z_ST)?160:rem>0?Math.min(260,rem+16):rTimer&&urg&&rTimerAt-now()>16?0:80;if(rTimer){if(now()+w+16>=rTimerAt)return;ct(rTimer);rTimer=0;}arm(w);}
const readPr=()=>{try{const sv=root.localStorage?.getItem?.(PR_KEY);if(PRESETS.has(sv))return sv;}catch{}return'';};
const savePr=(p)=>{if(!PRESETS.has(p))return;try{root.localStorage?.setItem?.(PR_KEY,p);}catch{}};
const patchSet=(e)=>{if(!isF(root.__agPrismSetting))return false;try{root.__agPrismSetting(JSON.stringify({action:'patch-batch',entries:e}));return true;}catch{return false;}};
const PF_TB=[['orbSkin','borealis:v4:skin',/^(classic|aurora|mint_sky|amber_gold)$/],['orbMode','borealis:v4:orb-mode',OM_RE],['homeClockShape','borealis:v4:home-clock-shape',/^(Cookie7Sided|Clover4Leaf|Square)$/],['homeClockMode','borealis:v4:home-clock-mode',/^(digital|analog)$/],['mastheadClockMode','ag_br_masthead_clock_mode_v1',/^(analog|stacked)$/],['readingScale','borealis:v4:reading-scale',/^(90|100|110|120)$/]];
const isB=v=>typeof v==='boolean',rdBp=c=>{const a=isO(c?.themePrefs?.borealis)?c.themePrefs.borealis:null,b=isO(c?.currentThemePrefs)?c.currentThemePrefs:null;return a&&b?{...a,...b}:b||a;};
const wLs=(k,v)=>{try{root.localStorage?.setItem?.(k,String(v));}catch{}};
const pBP=p=>{if(!isO(p))return false;const sp=root.__agPrismThemePackSetPref;if(isF(sp))try{sp('borealis',p);return true;}catch{}return patchSet({...(isB(p.soundEnabled)?{soundEnabled:p.soundEnabled}:{}),themePrefs:{borealis:p}});};
const pfKey=c=>{try{return JSON.stringify([isB(c?.soundEnabled)?c.soundEnabled:null,rdBp(c)]);}catch{return'';}};
function hyPf(d,c){const bp=rdBp(c),h=de(d);if(bp){for(const[k,lk,re]of PF_TB){const v=bp[k];if((isS(v)||typeof v==='number')&&re.test(String(v))){wLs(lk,v);if(k==='orbMode')sa(h,AT_OM,v);}}const lm=nmT(lc(bp.lastMotion));if(lm==='subtle'||lm==='standard'||lm==='ultra'){root.__agBrLastMotion=lm;wLs('ag-br-last-motion',lm);}}const s=isB(bp?.soundEnabled)?bp.soundEnabled:isB(c?.soundEnabled)?c.soundEnabled:null;if(s!==null){wLs('ag-br-ceramic-audio',s?'on':'off');sa(h,'data-ag-br-audio',s?'on':'off');}return bp;}
function loadFont(){
if(dead||fDone||fLoad)return;
const br=gBr(),FC=root.FontFace,fs=root.document?.fonts;
if(!isF(br?.loadAssetObjectUrl)||!isF(FC)||!fs?.add)return;
fLoad=true;
Promise.resolve(br.loadAssetObjectUrl('google-sans-flex-latin-full-normal.woff2','borealis')).then((u)=>(!u||dead?null:new FC('Google Sans Flex',`url("${u}")`,{weight:'100 1000',style:'normal',display:'swap'}).load().then((ld)=>{if(!dead){fs.add(ld);fFace=ld;fDone=true;}}))).catch(()=>{}).finally(()=>{fLoad=false;});
}
function sPD(doc,np,tp,sp){preset=np;pl=tp;if(isO(c0))c0={...c0,borealisHomePreset:np,...(sp?{themeOverride:tp}:{})};const h=de(doc);sa(h,AT_PRE,np);if(sp)sa(h,AT_POL,tp);sHS(tp,np);qSet?.sync?.(tp,c0);mPk?.refreshPolarity?.(tp);}
function sPH(doc,tp){if(dead)return;for(const c of[pCmp,aHr,cFx])c?.sync?.(tp,susp);for(const c of[iSt,sMh])c?.sync?.(tp,dSp);iconKit?.sync?.(tp);aOrb?.syncDom?.();sLv(doc);}
function cPV(doc,np,tp,sp,df){if(dead)return;sPD(doc,np,tp,sp);if(df){pVtS=()=>sPH(doc,pl);ct(vtSynT);if(hSt())vtSynT=sT(()=>{vtSynT=0;if(!dead&&pVtS){const fn=pVtS;pVtS=null;fn();}},1200);return;}pVtS=null;ct(vtSynT);vtSynT=0;sPH(doc,tp);}
function aPr(doc,np,m=null){if(dead||!PRESETS.has(np))return false;savePr(np);const sp=m?.syncPolarity===true,tp=sp?(P_POL[np]||pl):pl;ct(pTm);pTm=0;pPr=null;if(sp){pLk={pol:tp,preset:np,until:now()+1400};sUn=now()+700;patchSet({borealisHomePreset:np,themeOverride:tp});if(isF(root.__agPrismToggleTheme)){if(isF(doc?.startViewTransition)){pPr={np,tp};if(hSt())pTm=sT(()=>{pTm=0;if(!dead&&pPr){const q=pPr;pPr=null;cPV(doc,q.np,q.tp,true);}},60);try{root.__agPrismToggleTheme(tp,m?.originX,m?.originY);}catch{}return true;}cPV(doc,np,tp,true);try{root.__agPrismToggleTheme(tp,m?.originX,m?.originY);}catch{}return true;}}cPV(doc,np,tp,sp);if(!sp)patchSet({borealisHomePreset:np});return true;}
const uTF=(cfg)=>{const v=lc(cfg?.terminalFont||'default');return!v||v==='default';};
const iXO=(o,xEl)=>isO(o)&&(()=>{try{return!!(o.options&&isF(o.resize)&&isF(o.refresh)&&o.element&&(!xEl||o.element===xEl));}catch{return false;}})();
const fXE=x=>{const p=o=>iXO(o,x)?o:isO(o)&&iXO(o.current,x)?o.current:null;for(let c=x,u=0;c&&u<5;u++,c=c.parentElement)for(const k of TF_PUB){let v;try{v=p(c[k]);}catch{continue;}if(v)return v;}for(let el=x,u=0;el&&u<4;u++,el=el.parentElement){let f=null;try{const k=Object.keys(el).find(n=>n.startsWith('__reactFiber$')||n.startsWith('__reactInternalInstance$'));if(k)f=el[k];}catch{}for(let d=0;f&&d<12;d++,f=f.return){try{let v=p(f.stateNode)||p(f.ref)||p(f.memoizedProps?.terminal)||p(f.memoizedProps?.xterm);if(v)return v;for(let h=f.memoizedState,s=0;h&&s<12;s++,h=h.next)if((v=p(h.memoizedState)))return v;}catch{break;}}}return null;};
const sTN=(e,r)=>{if(!e||e.done)return;e.done=true;tfNudges.delete(e);try{caf(e.id);}catch{}if(e.tid)ct(e.tid);if(e.host){if(r&&e.mod)try{if(e.host.style?.width==='calc(100% - 1px)')e.host.style.width=e.pw;}catch{}tfNudging.delete(e.host);}};
const nTR=t=>{const h=t?.element?.parentElement;if(!h?.style||tfNudging.has(h)||!isF(root.requestAnimationFrame))return;tfNudging.add(h);const e={id:0,tid:0,host:h,pw:h.style.width||'',mod:false,done:false};tfNudges.add(e);if(hSt()){e.tid=sT(()=>{e.tid=0;sTN(e,true);},120);e.tid?.unref?.();}try{e.id=root.requestAnimationFrame(()=>{if(e.done)return;try{h.style.width='calc(100% - 1px)';e.mod=true;}catch{sTN(e,false);return;}try{e.id=root.requestAnimationFrame(()=>sTN(e,true));}catch{sTN(e,true);}});}catch{sTN(e,false);}};
function cXT(d){const o=[],s=new Set(),a=t=>{if(iXO(t)&&t.element?.isConnected!==false&&!s.has(t)){s.add(t);o.push(t);}};try{const g=root.__agXtermInstances;if(g)for(const t of Array.isArray(g)?g:[...g])a(t);}catch{}for(const e of d?.querySelectorAll?.('.xterm')||[])a(fXE(e));for(const t of[...tfSet])if(t.element?.isConnected===false){tfSet.delete(t);tfOrig.delete(t);tfApplied.delete(t);}return o;}
function rTF(){tfTimer=ct(tfTimer)||0;for(const t of[...tfSet]){const o=tfOrig.get(t),p=tfApplied.get(t),op=t?.options;tfSet.delete(t);tfOrig.delete(t);tfApplied.delete(t);if(!o||!op||t.element?.isConnected===false)continue;try{let c=0;if((!p||op.fontFamily===p.fontFamily)&&op.fontFamily!==o.fontFamily){op.fontFamily=o.fontFamily;c=1;}if(!p||op.lineHeight===p.lineHeight){if(o.lineHeight===undefined){if(op.lineHeight!==undefined){delete op.lineHeight;c=1;}}else if(op.lineHeight!==o.lineHeight){op.lineHeight=o.lineHeight;c=1;}}if(c)nTR(t);}catch{}}}
function sTF(d){if(dead||!d)return;if(!uTF(c0))return rTF();if(!tfHook&&d.fonts?.ready?.then){tfHook=true;Promise.resolve(d.fonts.ready).then(()=>{if(!dead&&uTF(c0))sTF(d);}).catch(()=>{});}for(const t of cXT(d)){const op=t.options;if(!tfOrig.has(t)){let ff='monospace',lh;try{ff=isS(op.fontFamily)&&op.fontFamily?op.fontFamily:'monospace';lh=op.lineHeight;}catch{}tfOrig.set(t,{fontFamily:ff,lineHeight:lh});}tfSet.add(t);try{if(tfApplied.get(t)&&op.fontFamily===TF_FONT&&op.lineHeight===TF_LH)continue;op.fontFamily=TF_FONT;op.lineHeight=TF_LH;tfApplied.set(t,{fontFamily:TF_FONT,lineHeight:TF_LH});nTR(t);}catch{}}}
function schedTf(d){if(dead||tfTimer||!d)return;if(!hSt())return sTF(d);tfTimer=sT(()=>{tfTimer=0;if(!dead)sTF(d);},50);tfTimer?.unref?.();}
function iSb(doc){
const m=gM();
if(!m||!doc?.body)return;
m.patchBorealisPrefs=pBP;
const isS=isRed,gp=()=>pl,mkC=(c,fn,...a)=>c||(isF(fn)?fn(...a):null);
pCmp=mkC(pCmp,m.createPrismCompatController,doc);
iconKit=mkC(iconKit,m.createIconKitController,doc);
iSt=mkC(iSt,m.createIconsStatusController,doc,{isSuspended:isDocRed});
aHr=mkC(aHr,m.createAccountHeroController,doc,{getPolarity:gp,isSuspended:isS});
wFx=mkC(wFx,m.createWorkspaceFxController,{isSuspended:isS,onHomeReturn:()=>hStg?.playReturnBloom?.()});
cAtt=mkC(cAtt,m.createComposerAttachmentsController,doc,{isSuspended:isS});
cFx=mkC(cFx,m.createConversationFxController,doc,{isSuspended:isS});
aOrb=mkC(aOrb,m.createActionOrbController,{isReducedMotion:()=>mOff,isSuspended:()=>susp,getPreset:()=>preset,getPolarity:gp,triggerSendRipple:(b)=>wFx?.triggerSendRipple?.(b)});
mPk=mkC(mPk,m.createModelPickerController);
hStg=mkC(hStg,m.homeStage?.createHomeStageController,doc,{onPresetSelected:(np,mt)=>aPr(doc,np,mt),onSkinSelected:sk=>pBP({orbSkin:sk}),onOrbModeSelected:om=>pBP({orbMode:om}),initialSkin:c0?.themePrefs?.borealis?.orbSkin,initialOrbMode:c0?.themePrefs?.borealis?.orbMode,themePrefs:c0?.themePrefs});
qSet=mkC(qSet,m.createQuickSettingsController,doc,{persistSettingBatch:patchSet,toggleTheme:(p,x,y)=>{sUn=Date.now()+360;if(isF(root.__agPrismToggleTheme))try{root.__agPrismToggleTheme(p,x,y);}catch{}},getPolarity:gp});
sMh=mkC(sMh,m.createSessionMastheadController,doc,{isSuspended:isDocRed,getPolarity:gp,onSwarmCountChange:syncSw});
cAud=mkC(cAud,m.createCeramicAudioController,{isSuspended:()=>susp,isReducedMotion:()=>mOff||iMAO(doc),config:c0});
const lctx={doc,root,mods:m,getMotionLevel:()=>mT,getPreset:()=>preset,getPolarity:gp,isReduced:()=>isHardRed(doc)};
aStg=mkC(aStg,m.ambientStage?.create,lctx);
cEl=mkC(cEl,m.celebrateFx?.create,lctx);
root.__agBrLiving={
getAmbientState:()=>aStg?.getState?.()||null,getCelebrateState:()=>cEl?.getState?.()||null,
triggerMoment:(k,el)=>cEl?.triggerMoment?.(k,el)??false,
setDebugRunning:(v)=>{dbgRun=v==null?null:Boolean(v);return sLR(doc,true);},
};
if(obs.size===0&&isF(root.MutationObserver)){
const hit=(n,s)=>mtOf(n,s)||qsOf(n,s),isIgn=n=>!n||n.nodeType!==1||mtOf(n,IGN_SEL),isMenuN=n=>!!(n&&!hit(n,S_ST)&&hit(n,S_MENU)),pageZone=n=>mtOf(n,'.agy-home')?Z_HOME|Z_CV|Z_CP|Z_SB:mtOf(n,CV_ROOT)?Z_CV|Z_CP|Z_OV:0;
const rNd=(an,scoped)=>{
if(isIgn(an))return 0;
const page=pageZone(an)||((!scoped||scoped===Z_OV)&&an.firstElementChild?pageZone(qsOf(an,PAGE_SEL)):0);
if(page||scoped)return page;
if(hit(an,S_ST))return Z_ST;
if(hit(an,S_OV))return Z_OV|((mtOf(an,S_CP)||qsOf(an,CP_IN))?Z_CP:0)|(hit(an,S_CV)?Z_CV:0);
if(hit(an,S_SB))return Z_SB;
return zoneOf(an,doc);
};
let homeQueued=false;
const mHN=()=>{
if(homeQueued)return;
sRC(doc);
if(!isF(root.queueMicrotask))return;
homeQueued=true;
root.queueMicrotask(()=>{homeQueued=false;if(!dead){hStg?.syncVisibility?.();sRC(doc);}});
};
const lHN=(nodes)=>{
if(!hStg||(ga(de(doc),AT_HM)!=='1'&&!hStg.isHomeVisible?.()))return false;
for(let j=0;j<nodes.length;j++){const rn=nodes[j];if(!isIgn(rn)&&hit(rn,'.agy-home')){try{hStg.syncVisibility?.();}catch{}if(!qsOf(doc,'.agy-home'))sRC(doc,false);return true;}}
return false;
};
const o=new root.MutationObserver((muts)=>{
let mk=0,scNull=false,rD0=false,tD0=false;const scs=new Set();
const addSc=(n)=>{if(scNull)return;const r=clOf(n,SC_SEL)||null;if(scs.has(r))return;if(!r||scs.size>=12){scNull=true;scs.clear();return;}scs.add(r);};
for(let i=0;i<muts.length;i++){
const mt=muts[i],t=mt.target,adds=mt.addedNodes,rems=mt.removedNodes;
if(!t||t.nodeType!==1||clOf(t,IGN_SEL))continue;
if(mt.type==='attributes'&&t!==de(doc)&&t!==doc.body){
const an0=mt.attributeName;
if(an0==='disabled'&&!clOf(t,S_CP))continue;
if((an0==='data-state'||an0==='aria-expanded')&&!mtOf(t,PAGE_SEL)&&clOf(t,S_POP)&&!clOf(t,S_ST))continue;
}
if(t===de(doc)){
const an=mt.attributeName;
if(an===AT_BL||an===AT_MOT||an===AT_CM||an===AT_PM||an===AT_FPS||an===AT_BAT||an===AT_CFPS||an===AT_TFPS||an===AT_CBAT){
const hEl=de(doc);
if(an===AT_FPS||an===AT_CFPS||an===AT_TFPS){const nf=normFps(ga(hEl,an),doc);tFps=nf;if(ga(hEl,AT_FPS)!==nf)sa(hEl,AT_FPS,nf);if(isO(c0))c0.targetFps=nf;aOrb?.syncDom?.();sLv(doc);continue;}
if(an===AT_BAT||an===AT_CBAT){const nb=normBat(ga(hEl,an),doc);bSav=nb;if(ga(hEl,AT_BAT)!==nb)sa(hEl,AT_BAT,nb);if(isO(c0))c0.batterySaver=nb;aOrb?.syncDom?.();sLv(doc);continue;}
if(an!==AT_BL){
const prevTier=mT;
if(an===AT_MOT){const bm=lc(ga(hEl,AT_MOT));mT=normMotion(bm,ga(hEl,AT_PM),doc);if(bm==='full')sa(hEl,AT_MOT,mT);}
else{const pm=ga(hEl,AT_PM),cm=lc(ga(hEl,AT_CM));mT=pm==='performance'?'off':(MOTIONS.has(cm)?cm:normMotion(c0?.motionLevel,c0?.performanceMode,doc));if(ga(hEl,AT_MOT)!==mT)sa(hEl,AT_MOT,mT);}
mOff=mT==='off'||iMAO(doc);
if(isO(c0))c0.motionLevel=mT;
if(mT!==prevTier){eME(doc,mT);aOrb?.syncDom?.();sLv(doc);}
}
setPause(doc);continue;
}
if(an==='data-has-browser-hole'){mk|=Z_HOME;continue;}
if(an==='class'&&getPol(doc,c0)===pl)continue;
if((an===AT_OV||an===AT_TH)&&pLk&&now()>=sUn){const hv=ga(de(doc),an);if((hv==='light'||hv==='dark')&&hv!==pLk.pol)pLk=null;}
mk|=Z_PL;scNull=true;continue;
}
if(mt.type==='attributes'){
const name=mt.attributeName;
if(name==='data-turn-content'){tD0=true;mk|=Z_CV;addSc(t);continue;}
if(name==='data-cascade-id'||name==='hidden'||name==='aria-hidden'){
if(name==='aria-hidden'&&!mtOf(t,PAGE_SEL)&&(mtOf(t,S_POP)||clOf(t,S_POP)))continue;
const page=pageZone(t)||(t.firstElementChild?pageZone(qsOf(t,name==='data-cascade-id'?CV_ROOT:PAGE_SEL)):0);
if(page){rD0=true;mk|=page;addSc(t);continue;}
if(name==='hidden'){const pSel=gM()?.POP_LIVE_SEL;if(mtOf(t,'.ag-cs-nav-outline-popover,[data-base-ui-popup]')||mtOf(t,S_POP)||(pSel&&mtOf(t,pSel))){sRC(doc);continue;}}
if(name==='data-cascade-id'||name==='aria-hidden')continue;
}
}
if(t===doc.body){
if(mt.type==='attributes'){
const an=mt.attributeName;
if(an==='data-has-browser-hole'||an==='data-has-drawer-browser-hole')mk|=Z_HOME;
else if(an==='data-agy-theme'&&getPol(doc,c0)!==pl){mk|=Z_PL;scNull=true;}
continue;
}
const ns=adds?.length?adds:rems;let bz=0;
if(ns?.length)for(let j=0;j<ns.length&&j<4;j++){
const an=ns[j];
const nz=rNd(an);
if(adds?.length&&!(nz&(Z_CV|Z_HOME))&&!isIgn(an)&&isMenuN(an)){sFa(doc,an);continue;}
if(nz){if(nz&(Z_HOME|Z_CV))rD0=true;bz|=nz;addSc(an);if(adds?.length&&(nz&Z_HOME))mHN();if(adds?.length&&(nz&Z_ST))sRC(doc,undefined,true);if(adds?.length&&(nz&(Z_OV|Z_SB)))sFa(doc,an);}
}
if(rems?.length&&lHN(rems)){rD0=true;bz|=Z_HOME|Z_CV;}
if(bz)mk|=bz;continue;
}
if(mt.type==='attributes'&&(mt.attributeName==='class'||mt.attributeName==='style')&&clOf(t,S_CList)&&!mtOf(t,'button,a,[role="button"],[data-testid*="conversation-row"],[data-testid*="project-header"],.ag-prism-part-conv-row'))continue;
if(mt.type==='childList'&&(adds?.length||rems?.length)){
let real=false;
for(const lst of[adds,rems])if(!real&&lst?.length)for(let j=0;j<lst.length&&j<16;j++)if(!isIgn(lst[j])){real=true;break;}
if(!real)continue;
if(adds?.length){
if(adds.length>16)bRt?.tagHotHost?.(t);
else for(let j=0;j<adds.length;j++){const an=adds[j];if(an?.nodeType===1&&!isIgn(an))bRt?.syncOnAdded?.(an);}
}
if(rems?.length)for(let j=0;j<rems.length&&j<6;j++){const rn=rems[j];if(rn?.nodeType===1&&!isIgn(rn))bRt?.syncOnRemoved?.(rn);}
}
if(adds?.length&&uTF(c0))for(let j=0;j<adds.length&&j<6;j++){const an=adds[j];if(an?.nodeType===1&&!isIgn(an)&&(mtOf(an,'.xterm')||qsOf(an,'.xterm'))){schedTf(doc);break;}}
if(clOf(t,S_MENU)&&!clOf(t,S_ST)){if(mt.type==='childList'&&adds?.length)sFa(doc,t);continue;}
let z=zoneOf(t,doc);
if(z===Z_CV&&adds?.length){
bRt?.noteStreamActivity?.();
if(mtOf(t,CV_ROOT)){
for(let j=0;j<adds.length&&j<4;j++)if(mtOf(adds[j],DT('autoscroll-viewport'))){rD0=true;break;}
}
}
if(adds?.length&&(!z||z===Z_OV||z===Z_SB)){
const scoped=z;
for(let j=0;j<adds.length&&j<4;j++){const an=adds[j],rz=rNd(an,scoped);if(!scoped&&!(rz&(Z_CV|Z_HOME))&&!isIgn(an)&&isMenuN(an)){sFa(doc,an);continue;}if(rz&(Z_HOME|Z_CV))rD0=true;z|=rz;if(rz&Z_HOME)mHN();}
}
if(rems?.length&&lHN(rems)){rD0=true;z|=Z_HOME|Z_CV;}
if(!tD0&&mt.type==='childList'&&(z&(Z_CV|Z_CP))){
if(mtOf(t,Q_LAY)||clOf(t,Q_LAY))tD0=true;
else for(const lst of[adds,rems])if(!tD0&&lst?.length)for(let j=0;j<lst.length&&j<6;j++){const n=lst[j];if(n?.nodeType===1&&(mtOf(n,Q_LAY)||qsOf(n,Q_LAY)||ga(n,'data-turn-content')!=null||qsOf(n,'[data-turn-content]'))){tD0=true;break;}}
}
if(!z){if(mt.attributeName==='disabled'&&clOf(t,S_CP))z=Z_CP;else continue;}
if(mt.type==='childList'){
if(z===Z_SB&&clOf(t,S_CList)){let sent=false;if(adds?.length){if(adds.length>16){sFa(doc,t);sent=true;}else for(let j=0;j<adds.length;j++)if(!isIgn(adds[j])){sFa(doc,adds[j]);sent=true;}}if(!sent&&rems?.length)for(let j=0;j<rems.length&&j<16;j++)if(!isIgn(rems[j])){sFa(doc,t);sent=true;break;}if(!sent)sFa(doc,t);continue;}
if(adds?.length&&(z&Z_ST))sRC(doc,undefined,true);
if(adds?.length&&(z&(Z_OV|Z_SB)))sFa(doc,t);
}
addSc(t);mk|=z;
}
if(tD0&&!isGuard())sMh?.syncTurns?.();
if(!isGuard()&&(rD0||((mk&(Z_CV|Z_HOME))&&now()<aUnt))){
const view=wFx?.syncRoute?.();
if(view){
bRt?.syncRouteSheets?.(view.h,view.cv,view.vp);
if(view.h||view.vp)syncMh(ROUTE_HEADER);
}
}
if(mk){
if(!vtF&&(mk&Z_PL)&&getPol(doc,c0)!==pl){ct(rTimer);rTimer=rTimerAt=0;pMask=0;pFull=false;pSc.clear();scan(doc);return;}
sSc(doc,mk,scNull?null:(scs.size===1?[...scs][0]:(scs.size?[...scs]:null)));
}
});
try{
o.observe(de(doc),{attributes:true,attributeFilter:[AT_TH,AT_OV,AT_BL,AT_MOT,AT_CM,AT_PM,AT_FPS,AT_BAT,AT_CFPS,AT_TFPS,AT_CBAT,'data-agy-theme','data-has-browser-hole','class']});
o.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-agy-theme','data-has-browser-hole','data-has-drawer-browser-hole','disabled','data-selected','data-ag-cs-row-running','data-ag-sub-running','data-ag-br-thinking-live','data-streaming','data-state','data-status','aria-busy','data-running','aria-expanded','hidden','aria-hidden','data-cascade-id','data-turn-content']});
obs.add(o);
}catch{}
}
if(lsns.length===0){
const onP=()=>setPause(doc),onVtP=()=>{if(dead||vtF)return;vtF=true;ct(vtST);vtST=sT(()=>resumeVt(doc),2200);},onVtR=()=>resumeVt(doc),onSw=(ev)=>{
if(dead)return;
const rt0=ev?.detail?.resolvedTheme||ev?.detail?.theme,np=rt0==='light'||rt0==='dark'?rt0:getPol(doc,c0),df=!!(vtF||ev?.detail?.deferHeavy||ga(de(doc),AT_VF)==='1');
pLk={pol:np,preset:'',until:now()+1400};
if(pPr){const pp=pPr;pPr=null;ct(pTm);pTm=0;pLk.preset=pp.np;cPV(doc,pp.np,pp.tp,true,df);return;}
if(now()<sUn){pl=np;sa(de(doc),AT_POL,np);return;}
const tp=preset||readPr()||(np==='dark'?'deep_night':'terracotta');
pLk.preset=tp;cPV(doc,tp,np,true,df);
},addL=(tg,nm,fn,cap)=>{if(isF(tg?.addEventListener)){tg.addEventListener(nm,fn,cap);lsns.push([tg,nm,fn,cap]);}};
addL(doc,'visibilitychange',onP);
addL(root,'blur',onP);addL(root,'focus',onP);addL(root,'ag-prism-theme-switch',onSw);addL(root,'ag-br:vt-pause',onVtP);addL(root,'ag-br:vt-resume',onVtR);addL(root,'ag-br:drag-end',()=>fixHV(doc));
}
const hasBind=()=>isF(root.__agPrismThemeAssetCall)||isF(root.__agPrismSetting);
if(hasBind())hadB=true;
if(hadB&&!wdTimer&&isF(root.setInterval)){missBind=0;wdTimer=root.setInterval(()=>{if(dead){root.clearInterval?.(wdTimer);wdTimer=0;return;}if(hasBind()){missBind=0;return;}if(++missBind>=2){root.clearInterval?.(wdTimer);wdTimer=0;try{root.__agPrismThemePack?.destroy?.();}catch{}}},2500);wdTimer?.unref?.();}
}
function sync(cfg={}){
if(dead)return{ok:false,status:'destroyed'};
const doc=root.document,h=de(doc);
if(pLk&&(now()>=pLk.until||(cfg.themeOverride&&(cfg.themeOverride===pLk.pol||(now()>=sUn&&(cfg.themeOverride==='light'||cfg.themeOverride==='dark'))))))pLk=null;
const initPol=getPol(doc,cfg);
let pr=PRESETS.has(cfg.borealisHomePreset)?cfg.borealisHomePreset:(readPr()||preset||(initPol==='dark'?'deep_night':'terracotta'));
if(pLk&&now()<pLk.until&&pLk.preset&&cfg.themeOverride&&cfg.themeOverride!==pLk.pol)pr=pLk.preset;
if(!h)return{ok:false,status:'no-document'};
let st=doc.getElementById?.(CSS_ID);
const prevTier=mT,fM=status==='idle',tier=normMotion(cfg.motionLevel,cfg.performanceMode,doc),fps=normFps(cfg.targetFps,doc),bat=normBat(cfg.batterySaver,doc),pmRaw=lc(cfg.performanceMode),pm=PERFS.has(pmRaw)?pmRaw:'',npf=pfKey(cfg);
if(!fM&&cfg.cssText&&(cfg.cssText===lastCss||cfg.cssText===st?.textContent)&&pr===preset&&initPol===pl&&tier===mT&&fps===tFps&&bat===bSav&&susp===isSusp(doc)&&dSp===isDocSusp(doc)&&ga(h,'data-ag-theme-id')==='borealis'&&ga(h,AT_POL)===pl&&ga(h,AT_PRE)===pr&&ga(h,AT_MOT)===tier&&ga(h,AT_FPS)===fps&&ga(h,AT_BAT)===bat&&(!pm||ga(h,AT_PM)===pm)&&npf===pSig&&['themeOverride','language','performanceMode','terminalFont','targetFps','batterySaver'].every(k=>cfg[k]===c0[k]))return{ok:true,status,preset,polarity:pl,motionLevel:tier,targetFps:fps,batterySaver:bat};
if(fM||pr!==preset)savePr(pr);
preset=pr;mT=tier;tFps=fps;bSav=bat;pSig=npf;
if(pm){if(ga(h,AT_PM)==null)ownPm=true;sa(h,AT_PM,pm);}
sa(h,'data-ag-theme-id','borealis');sa(h,AT_PRE,pr);sa(h,AT_POL,initPol);sa(h,AT_MOT,mT);sa(h,AT_FPS,tFps);sa(h,AT_BAT,bSav);
mOff=tier==='off'||iMAO(doc);
const bp=hyPf(doc,cfg);
c0={...cfg,borealisHomePreset:pr,motionLevel:tier,targetFps:fps,batterySaver:bat,...(bp?{themePrefs:{...(isO(cfg.themePrefs)?cfg.themePrefs:{}),borealis:bp}}:{})};
if(!st){st=doc.createElement('style');st.id=CSS_ID;sa(st,OWN,'1');(doc.head||h).appendChild(st);}
if(!bRt&&isF(gM()?.createBusRouter))bRt=gM().createBusRouter(doc,{onRouteTransitionStart:(ms)=>{aUnt=Math.max(aUnt,now()+ms);}});
aCs(doc,st,cfg.cssText??root.__agPrismBorealisCss);
pl=initPol;
if(!fM&&mT!==prevTier)eME(doc,mT);
root.__agBrAnchorReveal=aRv;
loadFont();iSb(doc);bRt?.tagHotHost?.(doc);
cAud?.sync?.(c0);
sRC(doc);sHS(pl,pr,{isInit:fM,preserveSkin:true,orbSkin:bp?.orbSkin});if(bp?.orbMode&&OM_RE.test(String(bp.orbMode)))hStg?.setOrbMode?.(bp.orbMode,{persist:false});
if(vtF&&!fM)sSc(doc);else scan(doc);
status='mounted';
return{ok:true,status,preset:pr,polarity:pl,motionLevel:mT,targetFps:tFps,batterySaver:bSav};
}
const gd=x=>x?.getDebugState?.()||null;
const getDebugState=()=>({destroyed:dead,status,preset,polarity:pl,motionLevel:mT,targetFps:tFps,batterySaver:bSav,suspended:susp,docSuspended:dSp,pendingFrames:+fPend,activeObservers:obs.size,activeListeners:lsns.length,routeTelemetry:{...rt},assets:gBr()?.getStats?.()||{cached:0,pending:0},actionOrb:aOrb?.getStateSummary?.()||null,modelPicker:gd(mPk),home:gd(hStg),prismCompat:gd(pCmp),iconKit:gd(iconKit),iconsStatus:gd(iSt),accountHero:gd(aHr),quickSettings:gd(qSet),sessionMasthead:gd(sMh),composerAttachments:gd(cAtt),workspaceFx:gd(wFx),conversationFx:gd(cFx),ceramicAudio:gd(cAud),ambientStage:aStg?.getState?.()||null,celebrateFx:cEl?.getState?.()||null});
function destroy(){
if(dead)return;
dead=true;status='destroyed';dbgRun=null;lastRun=false;
ct(rTimer);rTimer=rTimerAt=0;ct(pTm);pTm=0;ct(vtST);vtST=0;ct(vtSynT);vtSynT=0;pVtS=null;vtF=false;
ct(tfTimer);tfTimer=0;rTF();tfHook=false;pPr=null;pLk=null;
if(wdTimer){root.clearInterval?.(wdTimer);wdTimer=0;}
try{caf(fRaf);}catch{}
fRaf=0;pMask=0;pFull=false;pSc.clear();fPend=false;fSc.clear();lastCss='';pSig='';
for(const o of obs)o.disconnect?.();obs.clear();
for(const[tg,nm,fn,op]of lsns)tg.removeEventListener?.(nm,fn,op);lsns.length=0;
for(const c of[aOrb,mPk,wFx,cAtt,cFx,hStg,iSt,iconKit,aHr,pCmp,bRt,qSet,sMh,cAud,aStg,cEl])try{c?.destroy?.();}catch{}
try{gM()?.stepMorph?.destroy?.();}catch{}
aOrb=mPk=wFx=cAtt=cFx=hStg=iSt=iconKit=aHr=pCmp=bRt=qSet=sMh=cAud=aStg=cEl=null;
if(fFace&&root.document?.fonts?.delete)try{root.document.fonts.delete(fFace);}catch{}
fFace=null;fDone=false;fLoad=false;gBr()?.revokeAll?.();
const doc=root.document;for(const id of[CSS_ID,'ag-br-vt-freeze-style'])doc?.getElementById?.(id)?.remove?.();
const clA=['data-ag-br-home','data-ag-br-rail',AT_VF,'data-ag-br-focused','data-ag-borealis-focused','data-ag-br-ai-beat'];
try{for(const n of qa(doc,`[${OWN}="1"]`))n.remove?.();for(const n of qa(doc,clA.map(a=>`[${a}]`).join(',')))for(const a of clA)ra(n,a);}catch{}
const h=de(doc);ra(h,'data-ag-theme-id');if(ownPm){ra(h,AT_PM);ownPm=false;}
try{h?.classList?.remove?.('ag-th-sw');for(const p of['--vt-x','--vt-y','--vt-r'])h?.style?.removeProperty?.(p);}catch{}
if(h?.attributes)for(const a of Array.from(h.attributes))if(a.name.startsWith('data-ag-borealis-')||a.name.startsWith('data-ag-br-'))h.removeAttribute(a.name);
try{const vc=root.__agBrVelvetImgCache;if(vc?.clear)vc.clear();}catch{}
for(const k of['__agBrAnchorReveal','__agBrLiving','__agPrismBorealisModules','__agBrVelvetImgCache'])try{delete root[k];}catch{}
}
const api={
init:sync,sync,syncConfig:sync,getStatus:()=>({status:dead?'destroyed':status}),getDebugState,
setHomePreset:(p,m=null)=>aPr(root.document,p,m||{syncPolarity:false}),
setOrbSkin:(id,o)=>hStg?.setOrbSkin?.(id,o)||false,
setOrbMode:(m,o)=>hStg?.setOrbMode?.(m,o)||false,
pokeHomeOrb:()=>hStg?.pokeOrb?.(),
triggerHomeOrbAction:n=>hStg?.triggerOrbAction?.(n)||false,
triggerHomePropSpin:i=>hStg?.triggerPropSpin?.(i)||null,
rescan:()=>scan(root.document),
loadAssetObjectUrl:p=>gBr()?.loadAssetObjectUrl?.(p,'borealis'),
destroy,
};
root.__agPrismThemePack=api;root.__agPrismBorealis=api;})(typeof window!='undefined'?window:globalThis);
