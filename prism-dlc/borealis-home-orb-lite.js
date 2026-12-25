(function(root){
'use strict';
if(!root)return;
const mods=root.__agPrismBorealisModules||(root.__agPrismBorealisModules={});
if(mods.homeOrbLite)return;
const L2='liquid2d',ST='static',V3='velvet3d',NU='neutral',HA='happy',WK='wink',DK='dark',ORB_MODES=Object.freeze([V3,L2,ST]),MK='borealis:v4:orb-mode',CS='data-ag-cs-',F=false,Y=true;
const M=Math,{cos,sin,hypot,min,max,abs,atan2,pow,PI,round,exp}=M,TAU=PI*2;
const cl=(v,a,b)=>v<a?a:v>b?b:v,mx=(a,b,t)=>a+(b-a)*t,fin=Number.isFinite,ok=(f)=>{try{return f();}catch{}};
const h2r=(h)=>{const n=parseInt(String(h||'3b63d6').replace('#',''),16);return[(n>>16)&255,(n>>8)&255,n&255];};
const r2c=(c)=>`rgb(${round(c[0])},${round(c[1])},${round(c[2])})`,lrp=(a,b,t)=>[mx(a[0],b[0],t),mx(a[1],b[1],t),mx(a[2],b[2],t)],cpP=(p)=>p.map((c)=>c.slice());
const nOm=(v)=>v===L2||v===ST?v:V3,nSk=(v)=>/^(classic|aurora|mint_sky|amber_gold)$/.test(v)?v:'classic';
const nSt=(v)=>v==='lilac'||v==='lilac_mint'?'lilac':v==='mint'||v==='porcelain'?'mint':v==='midnight'||v==='deep_night'?'midnight':'terracotta';
const rOm=()=>nOm(ok(()=>root.localStorage?.getItem?.(MK))),wOm=(m)=>{const x=nOm(m);ok(()=>root.localStorage?.setItem?.(MK,x));return x;};
// [c0_base, cRim_shade, c1_ribbon1, c2_crest2, cE_eye]
const P={
classic:{b:'3b63d6 2847ab b7a4f7 96edf4 f8fbff',dm:'5785f8 3c64d8 cbbaff a2f4fa f8fbff'},
aurora:{b:'5d4cd9 4332b0 cd8eff b7c4ff fbf8ff',l:'4c3ac4 352499 c685ff d8d6ff fbf8ff',dm:'7c60f2 5b41cf dfa8ff c4d2ff fbf8ff'},
mint_sky:{b:'0f8e9d 0a6c79 84dfe8 effaf2 f9fffd',m:'0d7c8c 085b68 5cd2dc e8f9f4 f9fffd',lm:'0d7c8c 085b68 5cd2dc e8f9f4 f9fffd',dm:'1ab5c0 0f8e9c 8df0ea f2fcf5 f9fffd'},
amber_gold:{b:'f4c446 e2a12f fce490 fff8df 332746',t:'f5c84b e4a734 fde99b fffae5 332746'}
};
const SH={lt:[168,72,42,.18],ll:[61,36,138,.2],lm:[12,87,77,.19],ln:[23,69,122,.19],dt:[156,62,34,.24],dl:[42,20,107,.28],dm:[7,66,58,.26],dn:[7,22,74,.38]};
const rPal=(sk,st,pl)=>{const s=P[nSk(sk)]||P.classic,k=nSt(st),pk=(pl===DK?'d':'l')+(k==='midnight'?'m':'');return(s[pk]||s[k[0]]||s.b).split(' ').map(h2r);};
const rSh=(st,pl)=>{const k=nSt(st);return SH[(pl===DK?'d':'l')+(k==='midnight'?'n':k[0])]||SH.lt;};
function bPts(R,t,st0,pA,pM,rip,rPh){
const N=64,pts=[];
for(let i=0;i<N;i++){
const a=(i/N)*TAU;let d=0;
if(st0){
const ph=t*.9;
d=.06*sin(ph)*cos(2*a-ph*.42)+.054*sin(ph*.72+1.25)*cos(3*a+ph*.34)+.036*(.5+.5*cos(ph*.55-.75))*cos(4*a-ph*.24);
if(rip>.005)d+=.044*rip*cos(3*a-rPh);
}else{
d=.022*cos(2*a-t*.85)+.02*cos(3*a+t*1.12)+.01*cos(4*a-t*.68);
if(pM>.04){const da=atan2(sin(a-pA),cos(a-pA));d+=.068*pM*exp(-(da*da)/.52);}
if(rip>.005)d+=.048*rip*cos(3*a-rPh)+.02*rip*sin(5*a+rPh*.8);
}
const rr=R*(1+d);pts.push([cos(a)*rr,sin(a)*rr]);
}
return pts;
}
function trace(x,pts,sc){
const n=pts.length,s=sc||1;x.beginPath();
for(let i=0;i<n;i++){
const p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n],p3=pts[(i+2)%n];
const x1=p1[0]*s,y1=p1[1]*s,x2=p2[0]*s,y2=p2[1]*s;
if(!i)x.moveTo(x1,y1);
x.bezierCurveTo(x1+(x2-p0[0]*s)/6,y1+(y2-p0[1]*s)/6,x2-(p3[0]*s-x1)/6,y2-(p3[1]*s-y1)/6,x2,y2);
}
x.closePath();
}
function shdB(x,pts,sh){
const rgb=`rgba(${sh[0]},${sh[1]},${sh[2]},`,op=sh[3];
for(const[sc,w]of[[1.105,.18],[1.068,.24],[1.032,.28],[.996,.3]]){x.fillStyle=rgb+(op*w).toFixed(3)+')';trace(x,pts,sc);x.fill();}
}
function eyePill(x,w,h){x.beginPath();if(typeof x.roundRect==='function')x.roundRect(-w*.5,-h*.5,w,h,min(w,h)*.5);else x.ellipse(0,0,w*.5,h*.5,0,0,TAU);x.fill();}
function eyeArc(x,w,h,lw){x.beginPath();x.lineWidth=lw;x.lineCap='round';x.moveTo(-w*.58,h*.18);x.quadraticCurveTo(0,-h*.58,w*.58,h*.18);x.stroke();}
function createLiteOrbHost(opts){
const o=opts||{},cv=o.orbCanvas;if(!cv)return null;
const doc=cv.ownerDocument||root.document,html=doc?.documentElement,ctx=cv.getContext('2d',{alpha:Y});if(!ctx)return null;
cv._brLite=1;
let md=o.mode===ST?ST:L2,sk=nSk(o.initialSkin),st=nSt(o.studioId),pl=o.polarity===DK||(o.initialBgHex&&parseInt(String(o.initialBgHex).slice(1,3),16)<48)?DK:'light';
let sp=!!o.initialSuspended,rd=!!o.initialReducedMotion,dd=F,rdy=F,raf=0,dr=0,lTs=0,lDr=0,cw=148,ch=148,dpr=min(Number(root.devicePixelRatio)||1,2);
let cP=rPal(sk,st,pl),fP=cpP(cP),tP=cpP(cP),cT=1,ai='idle',ex=NU,exU=0,exI=0,nT=0,lAct=0,tpE=0,pkY=0;
let lx=0,ly=0,tlx=0,tly=0,eTgt=null,glU=0,pPos=null,bx=0,by=0,sq=0,sqV=0,tl=0,tlV=0,rip=0,rPh=0,blN=3.2,blT=-1;
const EX=[HA,WK,'greet'],pNow=()=>root.performance?.now?.()??Date.now(),gaH=(k)=>html?.getAttribute?.(k)||'',bR=()=>cv.getBoundingClientRect?.(),isL=()=>md===L2;
const rAF=(fn)=>typeof root.requestAnimationFrame==='function'?root.requestAnimationFrame(fn):0,sRaf=()=>{if(raf){root.cancelAnimationFrame?.(raf);raf=0;lTs=0;}};
const isFrz=()=>{const pm=gaH(CS+'perf-mode');return dd||sp||rd||!!doc?.hidden||gaH(CS+'win-blur')==='1'||pm==='performance'||pm==='eco';};
const wk=(a)=>{if(a)lAct=pNow();if(dd||sp)return;if(isFrz()){sRaf();return;}if(!raf){lTs=0;raf=rAF(tick);}};
const sEx=(e,ms)=>{ex=e;exU=ms?pNow()+ms:0;},sz=()=>{const r=bR(),w=max(72,round(r?.width||cv.clientWidth||148)),h=max(72,round(r?.height||cv.clientHeight||148)),nd=min(Number(root.devicePixelRatio)||1,2);if(w===cw&&h===ch&&nd===dpr&&cv.width===round(w*nd)&&cv.height===round(h*nd))return F;cw=w;ch=h;dpr=nd;cv.width=round(w*dpr);cv.height=round(h*dpr);return Y;};
const aPal=(inst,bnc)=>{const nx=rPal(sk,st,pl);if(inst||rd||sp){cP=cpP(nx);fP=cpP(cP);tP=cpP(cP);cT=1;paint();}else{fP=cpP(cP);tP=nx;cT=0;if(bnc){sqV+=2.1;rip=max(rip,.72);}wk(1);}};
const look=(now)=>{
let tx=0,ty=0;const r=bR(),cx=(r?.left||0)+(r?.width||cw)*.5,cy=(r?.top||0)+(r?.height||ch)*.5,src=(eTgt&&(!glU||now<glU))?eTgt:pPos;
if(src&&fin(src.x)&&fin(src.y)){const dx=(src.x-cx)/220,dy=(src.y-cy)/220,m=hypot(dx,dy),sc=m>1?1/m:1;tx=dx*sc;ty=dy*sc;}
else if(ai==='wake')ty=.64;else if(ai==='thinking'){tx=.38*cos(nT*1.8);ty=-.3+.12*sin(nT*2.5);}
if(ai==='wake'||tpE>.06)ty=mx(ty,.74,cl(tpE*.65+(ai==='wake'?.48:0),0,.88));
if(glU&&now>=glU){glU=0;eTgt=null;}tlx=cl(tx,-1,1);tly=cl(ty,-1,1);
};
function step(dt,now){
nT+=dt;if(cT<1){cT=min(1,cT+dt/.34);const e=1-pow(1-cT,3);for(let i=0;i<5;i++)cP[i]=lrp(fP[i],tP[i],e);}
if(rip>0){rip=max(0,rip-dt*(md===ST?.9:1.45));rPh+=dt*(md===ST?5.2:9.2);}
sqV+=(-145*sq-13*sqV)*dt;sq+=sqV*dt;
if(md===ST){bx=0;by=sin(nT*.9)*.014;tl=0;return Y;}
if(exU&&now>=exU){exU=0;ex=NU;}tpE=max(0,tpE-dt*2.4);
const act=(now-lAct)<1200||tpE>.02||rip>.02||cT<1||exU>0||abs(sq)>.004||abs(sqV)>.01||ai!=='idle';look(now);
const lf=1-exp(-dt*(act?10.5:4.2));lx+=(tlx-lx)*lf;ly+=(tly-ly)*lf;
pkY+=(((ai==='wake'?1:0)*.65+cl(tpE,0,1)*.55)-pkY)*(1-exp(-dt*10));
tlV+=(-118*(tl-(ex==='greet'?sin(nT*15)*.14:ex===WK?-.08:lx*.065))-13*tlV)*dt;tl+=tlV*dt;
bx=lx*.05+(tpE>.01?sin(nT*44)*tpE*.026:0);by=ly*.044+pkY*.042+sin(nT*1.5)*.018+(tpE>.01?cos(nT*36)*tpE*.02:0);
blN-=dt;if(blN<=0&&blT<0){blT=0;blN=3.2+M.random()*2.6;}if(blT>=0){blT+=dt;if(blT>=.14)blT=-1;}
return Y;
}
function paint(){
if(dd)return;sz();
const w=cw,h=ch,S=min(w,h),st0=md===ST,R=S*.348,ox=R*.105,oy=R*.132,sh=rSh(st,pl);
const c0=r2c(cP[0]),cRm=r2c(cP[1]),c1=r2c(cP[2]),c2=r2c(cP[3]),cE=r2c(cP[4]);
ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
const x0=w*.5+bx*R,y0=h*.5+by*R,q=cl(sq,-.2,.2),sx=1-q*.68,sy=1+q*.74,rot=st0?0:tl;
const pA=atan2(ly,lx),pM=st0?0:min(1,hypot(lx,ly)),pts=bPts(R,nT,st0,pA,pM,rip,rPh);
// 1. 45deg same-hue paper-ceramic contact shadow
ctx.save();ctx.translate(x0+ox,y0+oy);if(rot)ctx.rotate(rot);ctx.scale(sx,sy);shdB(ctx,pts,sh);ctx.restore();
// 2. Sculpted ceramic body + V7 diagonal solid mineral ribbons (liquid2d) OR pure monochrome fluid (static)
ctx.save();ctx.translate(x0,y0);if(rot)ctx.rotate(rot);ctx.scale(sx,sy);
trace(ctx,pts,1);ctx.fillStyle=c0;ctx.fill();
if(!st0){
ctx.save();trace(ctx,pts,1);ctx.clip();
const px1=lx*R*.19,py1=ly*R*.15,px2=lx*R*.29,py2=ly*R*.22,wv=sin(nT*.92+rip*2.4)*R*.075,wv2=cos(nT*1.12-rip*2)*R*.065,tpW=tpE*R*.06*sin(nT*14);
// Lower-right matte stoneware shade crescent (pure solid evenodd)
ctx.fillStyle=cRm;ctx.beginPath();ctx.rect(-R*1.6,-R*1.6,R*3.2,R*3.2);
ctx.arc(-R*.14-px1*.32,-R*.16-py1*.32,R*.955,0,TAU,Y);ctx.fill('evenodd');
// Diagonal aurora ribbons (-26deg flow matching top-left key light)
ctx.save();ctx.rotate(-.46+lx*.08);
// Ribbon 1: Sweeping V7 primary cloud-silk wave across upper-left -> right-shoulder arc
ctx.fillStyle=c1;ctx.beginPath();ctx.moveTo(-R*1.5,-R*1.5);ctx.lineTo(R*1.5,-R*1.5);
ctx.lineTo(R*1.5,-R*.16+py1-wv*.6+tpW);
ctx.bezierCurveTo(R*.68+px1,-R*.5+py1+wv,R*.02+px1,-R*.68+py1-wv,-R*.6+px1,-R*.36+py1+wv*.7);
ctx.bezierCurveTo(-R*1.02+px1,-R*.14+py1,-R*1.3,-R*.04+py1,-R*1.5,-R*.14+py1);ctx.closePath();ctx.fill();
// Sleek curved lower-edge mineral wrap echo (hugging lower-left arc)
ctx.beginPath();ctx.moveTo(-R*1.4,R*1.45);ctx.lineTo(R*.45+px1*.7,R*1.45);
ctx.bezierCurveTo(-R*.02+px1*.7,R*.82+py1*.7-wv*.4,-R*.58+px1*.7,R*.64+py1*.7+wv*.5,-R*1.4,R*.72+py1*.7);
ctx.closePath();ctx.fill();
// Ribbon 2: Tight sunlit top-left luminous crest silk (faster parallax layer)
ctx.rotate(-.16);
ctx.fillStyle=c2;ctx.beginPath();ctx.moveTo(-R*1.5,-R*1.5);ctx.lineTo(R*1.25,-R*1.5);
ctx.bezierCurveTo(R*.68+px2,-R*.78+py2+wv2*.5,-R*.04+px2,-R*.9+py2-wv2,-R*.68+px2,-R*.56+py2+wv2*.6);
ctx.bezierCurveTo(-R*1.06+px2,-R*.36+py2,-R*1.3,-R*.28+py2,-R*1.5,-R*.36+py2);ctx.closePath();ctx.fill();
ctx.restore();
ctx.restore();
// 3. Spherical-perspective porcelain eyes (wrapped on 3D hemisphere)
const eM=ex!==NU?ex:(ai==='wake'||tpE>.12?'focused':ai==='thinking'?'thinking':NU);
const yaw=lx*.54,pit=ly*.42+.07+(eM==='focused'?.06:0),Re=R*.88,bl=blT>=0?max(.1,abs(cos((blT/.14)*PI))):1;
const ew0=R*.12,eh0=R*(eM==='focused'?.242:.22),lw=max(2.1,R*.068);
ctx.fillStyle=cE;ctx.strokeStyle=cE;
for(const s of[-1,1]){
const ph=s*.265+yaw,cPh=cos(ph),sPh=sin(ph),cPt=cos(pit),sPt=sin(pit);
const exX=sPh*cPt*Re,exY=sPt*Re,ws=max(.42,cPh),hs=max(.56,cPt),et=-sPh*sPt*.52;
ctx.save();ctx.translate(exX,exY);ctx.rotate(et);
if(eM===HA||eM==='greet')eyeArc(ctx,ew0*1.65*ws,eh0*.76*hs,lw);
else if(eM===WK&&s>0)eyeArc(ctx,ew0*1.65*ws,eh0*.76*hs,lw);
else eyePill(ctx,ew0*ws,eh0*hs*bl);
ctx.restore();
}
}
ctx.restore();dr+=1;
}
function tick(ts){
raf=0;if(dd||isFrz())return;
const now=pNow(),st0=md===ST,idle=!st0&&(now-lAct)>1200&&tpE<=.02&&rip<=.02&&cT>=1&&!exU&&ai==='idle'&&abs(sq)<.004&&abs(sqV)<.01;
if(lDr&&(ts-lDr)<(st0||idle?42:15)){raf=rAF(tick);return;}
const dt=lTs?cl((ts-lTs)/1000,.001,.06):.016;lTs=ts;lDr=ts;
step(dt,now);paint();if(!isFrz())raf=rAF(tick);
}
const ls=[],onL=(t,e,fn,op)=>{if(t?.addEventListener){t.addEventListener(e,fn,op);ls.push([t,e,fn,op]);}},PAS={passive:Y};
onL(root,'pointermove',(e)=>{if(dd||md===ST)return;pPos={x:e.clientX,y:e.clientY};wk(1);},PAS);
onL(doc,'pointerleave',()=>{pPos=null;},PAS);
onL(cv,'pointerdown',()=>{if(dd||sp)return;if(md===ST){if(!rd&&!isFrz()){rip=1;sqV=-2.6;wk(1);}return;}sqV=-5.6;rip=1;sEx(EX[exI++%3],1150);wk(1);},PAS);
onL(doc,'visibilitychange',()=>{if(isFrz())sRaf();else{paint();wk(0);}},F);
let ro=null,mo=null;
if(typeof root.ResizeObserver==='function'){ro=new root.ResizeObserver(()=>{if(!dd){sz();paint();}});ok(()=>ro.observe(cv));}
if(typeof root.MutationObserver==='function'&&html){mo=new root.MutationObserver(()=>{if(isFrz())sRaf();else wk(0);});ok(()=>mo.observe(html,{attributes:Y,attributeFilter:[CS+'win-blur',CS+'perf-mode']}));}
rdy=Y;lAct=pNow();paint();if(!isFrz())wk(0);
const api={
setSkin(s,op){const nx=nSk(s),chg=nx!==sk;sk=nx;aPal(Boolean(op?.instant),Boolean(chg&&op?.fx!==F));if(chg)ok(()=>o.onSkinChange?.(sk));return sk;},
getSkin:()=>sk,setRimTint(){},setWhipTintRgb(){},
setBgHex(hex,inst){const r=h2r(hex),np=(r[0]*.299+r[1]*.587+r[2]*.114)<110?DK:'light';if(np!==pl){pl=np;aPal(!!inst,F);}},
setStudio(s,p,inst){const ns=nSt(s),np=p===DK?DK:'light';if(ns!==st||np!==pl){st=ns;pl=np;aPal(!!inst,!inst);}},
setAiMode(m){const nx=m==='wake'||m==='thinking'?m:'idle';if(nx===ai)return;ai=nx;if(isL()){if(nx==='wake'){sqV+=1.6;rip=max(rip,.4);}wk(1);}},
setExternalLookTarget(x,y){eTgt=(fin(x)&&fin(y))?{x,y}:null;if(eTgt&&isL())wk(1);},
setExpression(e,p){sEx(String(e||NU),p?0:1200);if(isL()){if(ex===HA){sqV+=1.8;rip=max(rip,.45);}wk(1);}else paint();},
triggerWhip(nm){if(dd||sp)return F;rip=1;if(md===ST){if(!rd&&!isFrz()){sqV=-2.4;wk(1);}return Y;}if(nm==='centrifugal_fling'){sqV=4.2;sEx(HA,900);}else{sqV=-3.4;sEx(nm==='eye_sweep'?WK:HA,900);}wk(1);return Y;},
triggerPropBump(){if(!isL()||dd||sp)return;sqV=-3.8;rip=.85;sEx(WK,800);wk(1);},
triggerTypingBeat(){if(!isL()||dd||sp)return;tpE=min(1,tpE+.42);sqV+=.95;wk(1);},
glanceAt(x,y,d){if(!fin(x)||!fin(y))return;eTgt={x,y};glU=pNow()+(Number(d)||760);if(isL())wk(1);},
resetOrientation(){lx=ly=tlx=tly=bx=by=tl=0;paint();},
playAction(nm){if(!isL()||dd||sp)return F;sEx(nm==='look_sideback_peek'?WK:HA,950);sqV+=2.1;rip=.7;wk(1);return Y;},
setMode(m){const nx=m===ST?ST:L2;if(nx===md)return md;md=nx;if(isFrz()){sRaf();paint();}else{paint();wk(1);}return md;},
getMode:()=>md,setSuspended(f){const nx=!!f;if(nx===sp)return;sp=nx;if(sp)sRaf();else{paint();wk(0);}},
setReducedMotion(f){const nx=!!f;if(nx===rd)return;rd=nx;if(rd){sRaf();paint();}else wk(0);},
isSuspended:()=>sp,isReady:()=>rdy,getDrawCount:()=>dr,paintNow:()=>paint(),
getSnapshot:()=>({glError:0,mode:md,skinId:sk,aiMode:ai,expression:ex,drawCount:dr}),
destroy(){if(dd)return;dd=Y;rdy=F;sRaf();ok(()=>ro?.disconnect?.());ro=null;ok(()=>mo?.disconnect?.());mo=null;for(const[t,e,fn,op]of ls)ok(()=>t?.removeEventListener?.(e,fn,op));ls.length=0;ok(()=>ctx.clearRect(0,0,cv.width,cv.height));delete cv._brLite;}
};
ok(()=>o.onReady?.(api));return api;
}
mods.homeOrbLite={createLiteOrbHost,normalizeOrbMode:nOm,readSavedOrbMode:rOm,writeSavedOrbMode:wOm,ORB_MODES};
})(typeof window!=='undefined'?window:globalThis);
