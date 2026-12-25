(function(root){
'use strict';
if(!root)return;
const mods=root.__agPrismBorealisModules||(root.__agPrismBorealisModules={});
if(mods.homeOrbLite)return;
const L2='liquid2d',ST='static',V3='velvet3d',NU='neutral',HA='happy',WK='wink',DK='dark',ORB_MODES=Object.freeze([V3,L2,ST]),MK='borealis:v4:orb-mode',CS='data-ag-cs-',F=false,Y=true;
const M=Math,{cos,sin,hypot,min,max,abs,atan2,acos,pow,PI,round,exp}=M,TAU=PI*2,HP=PI*.5;
const cl=(v,a,b)=>v<a?a:v>b?b:v,mx=(a,b,t)=>a+(b-a)*t,fin=Number.isFinite,ok=(f)=>{try{return f();}catch{}};
const h2r=(h)=>{const n=parseInt(String(h||'3b69e0').replace('#',''),16);return[(n>>16)&255,(n>>8)&255,n&255];};
const r2c=(c)=>`rgb(${round(c[0])},${round(c[1])},${round(c[2])})`,lrp=(a,b,t)=>[mx(a[0],b[0],t),mx(a[1],b[1],t),mx(a[2],b[2],t)],cpP=(p)=>p.map((c)=>c.slice());
const nOm=(v)=>v===L2||v===ST?v:V3,nSk=(v)=>/^(classic|aurora|mint_sky|amber_gold)$/.test(v)?v:'classic';
const nSt=(v)=>v==='lilac'||v==='lilac_mint'?'lilac':v==='mint'||v==='porcelain'?'mint':v==='midnight'||v==='deep_night'?'midnight':'terracotta';
const rOm=()=>nOm(ok(()=>root.localStorage?.getItem?.(MK))),wOm=(m)=>{const x=nOm(m);ok(()=>root.localStorage?.setItem?.(MK,x));return x;};
const P={
classic:{b:'3b69e0 5d89f2 86aefb 7ce2ec ffffff',dm:'6e9bff 8eb3ff b6d2ff 6be3f5 0a1228'},
aurora:{b:'6a55e2 8c78f0 c492ff a6b7ff ffffff',l:'5c45cc 7c66e6 cc94ff e2bcff ffffff',dm:'b58cff cca9ff e4d0ff 90b2ff 170e2e'},
mint_sky:{b:'45ddd0 76eae0 b0f5ee 1fb4c6 072429',m:'118494 26a6b6 58cdd9 98e8ef ffffff',lm:'118494 26a6b6 58cdd9 98e8ef ffffff',dm:'57e4d8 86eee4 b8f7f0 2bc3d4 061f24'},
amber_gold:{b:'f5cb52 f9de7d fef0b5 e3a72c 1a1820',t:'f7d859 fce582 fff1b4 e6b634 1a1820'}
};
const SH={lt:[168,72,42,.19],ll:[61,36,138,.2],lm:[12,87,77,.19],ln:[23,69,122,.19],dt:[156,62,34,.24],dl:[42,20,107,.28],dm:[7,66,58,.26],dn:[7,22,74,.38]};
const rPal=(sk,st,pl)=>{const s=P[nSk(sk)]||P.classic,k=nSt(st),pk=(pl===DK?'d':'l')+(k==='midnight'?'m':'');return(s[pk]||s[k[0]]||s.b).split(' ').map(h2r);};
const rSh=(st,pl)=>{const k=nSt(st);return SH[(pl===DK?'d':'l')+(k==='midnight'?'n':k[0])]||SH.lt;};
const dC=(x,cx,cy,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();};
const shd=(x,cx,cy,r,s,m)=>{const o=s[3]*m,g=x.createRadialGradient(cx,cy,r*.12,cx,cy,r),k=`rgba(${s[0]},${s[1]},${s[2]},`;for(const[t,v]of[[0,o],[.62,(o*.7).toFixed(3)],[.86,(o*.22).toFixed(3)],[1,0]])g.addColorStop(t,k+v+')');dC(x,cx,cy,r,g);};
function brg(x,x1,y1,r1,x2,y2,r2,c1,c2,rk){
const dx=x2-x1,dy=y2-y1,d=hypot(dx,dy),sm=r1+r2,dM=sm*(rk||1.205);if(d<=abs(r1-r2)+.5||d>=dM)return;
let u1=0,u2=0;if(d<sm){u1=acos(cl((r1*r1+d*d-r2*r2)/(2*r1*d),-1,1));u2=acos(cl((r2*r2+d*d-r1*r1)/(2*r2*d),-1,1));}
const th=atan2(dy,dx),al=acos(cl((r1-r2)/d,-1,1)),t=cl((d-sm*.9)/(dM-sm*.9),0,1),sp=mx(.36,.05,pow(t,1.22));
const a1=th+u1+(al-u1)*sp,a2=th-u1-(al-u1)*sp,a3=th+PI-u2-(PI-u2-al)*sp,a4=th-PI+u2+(PI-u2-al)*sp;
const p1x=x1+cos(a1)*r1,p1y=y1+sin(a1)*r1,p2x=x1+cos(a2)*r1,p2y=y1+sin(a2)*r1,p3x=x2+cos(a3)*r2,p3y=y2+sin(a3)*r2,p4x=x2+cos(a4)*r2,p4y=y2+sin(a4)*r2;
const d2=min(.58*sp+.07,hypot(p1x-p3x,p1y-p3y)/sm)*min(1,(d*2)/sm),h1=r1*d2,h2=r2*d2;
const ux=dx/d,uy=dy/d,g0=max(0,r1*.85),g1=max(g0+1,d-r2*.85),g=x.createLinearGradient(x1+ux*g0,y1+uy*g0,x1+ux*g1,y1+uy*g1);
g.addColorStop(0,c1);g.addColorStop(1,c2);x.fillStyle=g;x.beginPath();x.moveTo(p1x,p1y);
x.bezierCurveTo(p1x+cos(a1-HP)*h1,p1y+sin(a1-HP)*h1,p3x+cos(a3+HP)*h2,p3y+sin(a3+HP)*h2,p3x,p3y);
x.lineTo(p4x,p4y);x.bezierCurveTo(p4x+cos(a4-HP)*h2,p4y+sin(a4-HP)*h2,p2x+cos(a2+HP)*h1,p2y+sin(a2+HP)*h1,p2x,p2y);x.closePath();x.fill();
}
const plD=(x,cx,cy,w,h)=>{x.beginPath();if(typeof x.roundRect==='function')x.roundRect(cx-w*.5,cy-h*.5,w,h,min(w,h)*.5);else x.ellipse(cx,cy,w*.5,h*.5,0,0,TAU);x.fill();};
const acD=(x,cx,cy,w,h,lw)=>{x.beginPath();x.lineWidth=lw;x.lineCap='round';x.moveTo(cx-w*.56,cy+h*.18);x.quadraticCurveTo(cx,cy-h*.56,cx+w*.56,cy+h*.18);x.stroke();};
function createLiteOrbHost(opts){
const o=opts||{},cv=o.orbCanvas;if(!cv)return null;
const doc=cv.ownerDocument||root.document,html=doc?.documentElement,ctx=cv.getContext('2d',{alpha:Y});if(!ctx)return null;
cv._brLite=1;
let md=o.mode===ST?ST:L2,sk=nSk(o.initialSkin),st=nSt(o.studioId),pl=o.polarity===DK||(o.initialBgHex&&parseInt(String(o.initialBgHex).slice(1,3),16)<48)?DK:'light';
let sp=!!o.initialSuspended,rd=!!o.initialReducedMotion,dd=F,rdy=F,raf=0,dr=0,lTs=0,lDr=0,cw=148,ch=148,dpr=min(Number(root.devicePixelRatio)||1,2);
let cP=rPal(sk,st,pl),fP=cpP(cP),tP=cpP(cP),cT=1,ai='idle',ex=NU,exU=0,exI=0,nT=0,lAct=0,tpE=0,pkY=0,stC=-1,popB=0;
let lx=0,ly=0,tlx=0,tly=0,eTgt=null,glU=0,pPos=null,bx=0,by=0,sq=0,sqV=0,tl=0,tlV=0,blN=3.2,blT=-1;
const ss=[{a:-.62,rr:.2,g:.255,v:.36,dr:0,dv:0,p:0},{a:2.48,rr:.145,g:.33,v:-.29,dr:0,dv:0,p:0},{a:-2.26,rr:.105,g:.44,v:.46,dr:0,dv:0,p:0}];
const EX=[HA,WK,'greet'],pNow=()=>root.performance?.now?.()??Date.now(),gaH=(k)=>html?.getAttribute?.(k)||'',bR=()=>cv.getBoundingClientRect?.(),isL=()=>md===L2;
const rAF=(fn)=>typeof root.requestAnimationFrame==='function'?root.requestAnimationFrame(fn):0,sRaf=()=>{if(raf){root.cancelAnimationFrame?.(raf);raf=0;lTs=0;}};
const isFrz=()=>{const pm=gaH(CS+'perf-mode');return dd||sp||rd||!!doc?.hidden||gaH(CS+'win-blur')==='1'||pm==='performance'||pm==='eco';};
const wk=(a)=>{if(a)lAct=pNow();if(dd||sp||(md===ST&&stC<0))return;if(isFrz()){sRaf();return;}if(!raf){lTs=0;raf=rAF(tick);}};
const sEx=(e,ms)=>{ex=e;exU=ms?pNow()+ms:0;},sz=()=>{const r=bR(),w=max(72,round(r?.width||cv.clientWidth||148)),h=max(72,round(r?.height||cv.clientHeight||148)),nd=min(Number(root.devicePixelRatio)||1,2);if(w===cw&&h===ch&&nd===dpr&&cv.width===round(w*nd)&&cv.height===round(h*nd))return F;cw=w;ch=h;dpr=nd;cv.width=round(w*dpr);cv.height=round(h*dpr);return Y;};
const aPal=(inst,bnc)=>{const nx=rPal(sk,st,pl);if(inst||rd||sp||md===ST){cP=cpP(nx);fP=cpP(cP);tP=cpP(cP);cT=1;paint();}else{fP=cpP(cP);tP=nx;cT=0;if(bnc){sqV+=2.3;popB=max(popB,.65);for(const s of ss)s.dv+=.55;}wk(1);}};
const look=(now)=>{
let tx=0,ty=0;const r=bR(),cx=(r?.left||0)+(r?.width||cw)*.5,cy=(r?.top||0)+(r?.height||ch)*.5,src=(eTgt&&(!glU||now<glU))?eTgt:pPos;
if(src&&fin(src.x)&&fin(src.y)){const dx=(src.x-cx)/220,dy=(src.y-cy)/220,m=hypot(dx,dy),sc=m>1?1/m:1;tx=dx*sc;ty=dy*sc;}
else if(ai==='wake')ty=.62;else if(ai==='thinking'){tx=.35*cos(nT*1.8);ty=-.32+.12*sin(nT*2.6);}
if(ai==='wake'||tpE>.06)ty=mx(ty,.72,cl(tpE*.65+(ai==='wake'?.45:0),0,.85));
if(glU&&now>=glU){glU=0;eTgt=null;}tlx=cl(tx,-1,1);tly=cl(ty,-1,1);
};
function step(dt,now){
nT+=dt;if(cT<1){cT=min(1,cT+dt/.32);const e=1-pow(1-cT,3);for(let i=0;i<5;i++)cP[i]=lrp(fP[i],tP[i],e);}
if(md===ST){if(stC>=0){stC+=dt;if(stC>=.22){stC=-1;return F;}return Y;}return F;}
if(exU&&now>=exU){exU=0;ex=NU;}tpE=max(0,tpE-dt*2.4);popB=max(0,popB-dt*1.05);
const act=(now-lAct)<1200||tpE>.02||popB>.02||cT<1||exU>0||abs(sq)>.004||abs(sqV)>.01||ai!=='idle';look(now);
const lf=1-exp(-dt*(act?11:4.5));lx+=(tlx-lx)*lf;ly+=(tly-ly)*lf;
pkY+=(((ai==='wake'?1:0)*.65+cl(tpE,0,1)*.55)-pkY)*(1-exp(-dt*10));
sqV+=(-140*sq-12.5*sqV)*dt;sq+=sqV*dt;tlV+=(-120*(tl-(ex==='greet'?sin(nT*15)*.15:ex===WK?-.09:lx*.07))-13*tlV)*dt;tl+=tlV*dt;
bx=lx*.048+(tpE>.01?sin(nT*46)*tpE*.032:0);by=ly*.042+pkY*.045+sin(nT*1.65)*.022+(tpE>.01?cos(nT*38)*tpE*.024:0);
blN-=dt;if(blN<=0&&blT<0){blT=0;blN=3.1+M.random()*2.5;}if(blT>=0){blT+=dt;if(blT>=.14)blT=-1;}
const pA=atan2(ly,lx),pM=hypot(lx,ly),vM=1+(ai==='thinking'?.65:0)+tpE*.75+(act?0:-.35);let bI=-1,bD=9;
if(pM>.2&&(now-lAct)<1200)for(let i=0;i<ss.length;i++){const dA=abs(atan2(sin(ss[i].a-pA),cos(ss[i].a-pA)));if(dA<bD){bD=dA;bI=i;}}
for(let i=0;i<ss.length;i++){
const s=ss[i],pld=i===bI&&bD<1.55;
s.a=(s.a+(pld?atan2(sin(pA-s.a),cos(pA-s.a))*min(1,dt*2.4)*pM:s.v*vM*dt))%TAU;
s.p+=((pld?pM:max(popB*(i===0?.92:.75),i===0?tpE*.4:0))-s.p)*(1-exp(-dt*8));
const osc=i===0?sin(nT*1.65+2.4)*.088:sin(nT*(1.85+i*.25)+i*2.1)*.055,pD=pld?(i===0?-.075:-.14)*pM:0;
s.dv+=(-92*(s.dr-(pD+osc))-8.5*s.dv)*dt;s.dr+=s.dv*dt;
}
return Y;
}
const tf=(x,y,r,sx,sy,fn)=>{ctx.save();ctx.translate(x,y);if(r)ctx.rotate(r);ctx.scale(sx,sy);fn();ctx.restore();};
function paint(){
if(dd)return;sz();
const w=cw,h=ch,S=min(w,h),cM=r2c(cP[0]),cE=r2c(cP[4]),sh=rSh(st,pl),R=S*.292,ox=R*.105,oy=R*.128,st0=md===ST,ls=[];
ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);let x0=w*.5,y0=h*.5,sx=1,sy=1,rot=0;
if(st0){
const p=stC>=0?cl(stC/.22,0,1):0,sc=stC>=0?(1-.08*sin(p*PI)+.028*sin(p*TAU)):1;sx=sy=sc;
for(const s of[{a:-.68,rr:.17,g:.115,ci:1},{a:2.42,rr:.105,g:.12,ci:2}]){const sr=R*s.rr*sc,d=R*(1+s.rr+s.g)*sc;ls.push([x0+cos(s.a)*d,y0+sin(s.a)*d,sr,r2c(cP[s.ci]),R*sc,0]);}
}else{
x0=w*.5+bx*R;y0=h*.5+by*R;const q=cl(sq,-.22,.22);sx=1-q*.72;sy=1+q*.78;rot=tl;const br=R*min(sx,sy);
for(let i=0;i<ss.length;i++){const s=ss[i],sr=R*s.rr,d=R*(1+s.rr+s.g+s.dr),pad=sr+3;ls.push([cl(x0+cos(s.a)*d,pad,w-pad),cl(y0+sin(s.a)*d,pad,h-pad),sr,r2c(cP[i+1]),br,1.205+s.p*.27]);}
}
tf(x0+ox,y0+oy,rot,sx,sy,()=>shd(ctx,0,0,R*1.16,sh,1));
for(const[x2,y2,sr]of ls)shd(ctx,x2+ox*.6,y2+oy*.6,sr*1.26,sh,.84);
tf(x0,y0,rot,sx,sy,()=>dC(ctx,0,0,R,cM));
for(const[x2,y2,sr,cs,br,rk]of ls){if(!st0)brg(ctx,x0,y0,br,x2,y2,sr,cM,cs,rk);dC(ctx,x2,y2,sr,cs);}
tf(x0,y0,rot,sx,sy,()=>{
const eM=st0?NU:(ex!==NU?ex:(ai==='wake'||tpE>.12?'focused':ai==='thinking'?'thinking':NU));
const gx=st0?0:lx*R*.18,gy=st0?0:ly*R*.15,sep=R*.25*(1-abs(st0?0:lx)*.08),ew=R*.154,ehB=R*(eM==='focused'?.305:.275),eh=ehB*((!st0&&blT>=0)?max(.12,abs(cos((blT/.14)*PI))):1),lw=max(2.2,R*.078);
ctx.fillStyle=cE;ctx.strokeStyle=cE;
if(eM===HA||eM==='greet'){acD(ctx,gx-sep,gy,ew*1.55,ehB*.76,lw);acD(ctx,gx+sep,gy,ew*1.55,ehB*.76,lw);}
else if(eM===WK){plD(ctx,gx-sep,gy,ew,eh);acD(ctx,gx+sep,gy,ew*1.55,ehB*.76,lw);}
else{plD(ctx,gx-sep,gy,ew*(1-(st0?0:cl(-lx,0,1)*.12)),eh);plD(ctx,gx+sep,gy,ew*(1-(st0?0:cl(lx,0,1)*.12)),eh);}
});dr+=1;
}
function tick(ts){
raf=0;if(dd||isFrz())return;
const now=pNow(),idle=isL()&&(now-lAct)>1200&&tpE<=.02&&popB<=.02&&cT>=1&&!exU&&ai==='idle'&&abs(sq)<.004&&abs(sqV)<.01;
if(lDr&&(ts-lDr)<(idle?41:15)){raf=rAF(tick);return;}
const dt=lTs?cl((ts-lTs)/1000,.001,.05):.016;lTs=ts;lDr=ts;
if(step(dt,now))paint();else{paint();return;}if(!isFrz())raf=rAF(tick);
}
const ls=[],onL=(t,e,fn,op)=>{if(t?.addEventListener){t.addEventListener(e,fn,op);ls.push([t,e,fn,op]);}},PAS={passive:Y};
onL(root,'pointermove',(e)=>{if(dd||md===ST)return;pPos={x:e.clientX,y:e.clientY};wk(1);},PAS);
onL(doc,'pointerleave',()=>{pPos=null;},PAS);
onL(cv,'pointerdown',()=>{if(dd||sp)return;if(md===ST){if(!rd&&!isFrz()){stC=0;wk(1);}return;}sqV=-5.8;popB=1;for(let i=0;i<ss.length;i++)ss[i].dv=2+i*.32;sEx(EX[exI++%3],1150);wk(1);},PAS);
onL(doc,'visibilitychange',()=>{if(isFrz())sRaf();else{paint();wk(0);}},F);
let ro=null,mo=null;
if(typeof root.ResizeObserver==='function'){ro=new root.ResizeObserver(()=>{if(!dd){sz();paint();}});ok(()=>ro.observe(cv));}
if(typeof root.MutationObserver==='function'&&html){mo=new root.MutationObserver(()=>{if(isFrz())sRaf();else if(isL())wk(0);});ok(()=>mo.observe(html,{attributes:Y,attributeFilter:[CS+'win-blur',CS+'perf-mode']}));}
rdy=Y;lAct=pNow();paint();if(isL()&&!isFrz())wk(0);
const api={
setSkin(s,op){const nx=nSk(s),chg=nx!==sk;sk=nx;aPal(Boolean(op?.instant),Boolean(chg&&op?.fx!==F));if(chg)ok(()=>o.onSkinChange?.(sk));return sk;},
getSkin:()=>sk,setRimTint(){},setWhipTintRgb(){},
setBgHex(hex,inst){const r=h2r(hex),np=(r[0]*.299+r[1]*.587+r[2]*.114)<110?DK:'light';if(np!==pl){pl=np;aPal(!!inst,F);}},
setStudio(s,p,inst){const ns=nSt(s),np=p===DK?DK:'light';if(ns!==st||np!==pl){st=ns;pl=np;aPal(!!inst,!inst);}},
setAiMode(m){const nx=m==='wake'||m==='thinking'?m:'idle';if(nx===ai)return;ai=nx;if(isL()){if(nx==='wake')sqV+=1.6;wk(1);}},
setExternalLookTarget(x,y){eTgt=(fin(x)&&fin(y))?{x,y}:null;if(eTgt&&isL())wk(1);},
setExpression(e,p){sEx(String(e||NU),p?0:1200);if(isL()){if(ex===HA)sqV+=1.8;wk(1);}else paint();},
triggerWhip(nm){if(dd||sp)return F;if(md===ST){if(!rd&&!isFrz()){stC=0;wk(1);}return Y;}popB=1;if(nm==='centrifugal_fling'){sqV=4.2;for(let i=0;i<ss.length;i++){ss[i].dv=2.5+i*.35;ss[i].a+=.35;}sEx(HA,900);}else{sqV=-3.2;for(const s of ss)s.dv+=1.1;sEx(nm==='eye_sweep'?WK:HA,900);}wk(1);return Y;},
triggerPropBump(){if(!isL()||dd||sp)return;sqV=-3.8;popB=.85;for(const s of ss)s.dv+=1.2;sEx(WK,800);wk(1);},
triggerTypingBeat(){if(!isL()||dd||sp)return;tpE=min(1,tpE+.42);sqV+=.95;wk(1);},
glanceAt(x,y,d){if(!fin(x)||!fin(y))return;eTgt={x,y};glU=pNow()+(Number(d)||760);if(isL())wk(1);},
resetOrientation(){lx=ly=tlx=tly=bx=by=tl=0;paint();},
playAction(nm){if(!isL()||dd||sp)return F;sEx(nm==='look_sideback_peek'?WK:HA,950);sqV+=2.1;popB=.7;wk(1);return Y;},
setMode(m){const nx=m===ST?ST:L2;if(nx===md)return md;md=nx;stC=-1;if(md===ST){sRaf();cP=rPal(sk,st,pl);paint();}else{paint();wk(1);}return md;},
getMode:()=>md,setSuspended(f){const nx=!!f;if(nx===sp)return;sp=nx;if(sp)sRaf();else{paint();if(isL())wk(0);}},
setReducedMotion(f){const nx=!!f;if(nx===rd)return;rd=nx;if(rd){sRaf();stC=-1;paint();}else if(isL())wk(0);},
isSuspended:()=>sp,isReady:()=>rdy,getDrawCount:()=>dr,paintNow:()=>paint(),
getSnapshot:()=>({glError:0,mode:md,skinId:sk,aiMode:ai,expression:ex,drawCount:dr}),
destroy(){if(dd)return;dd=Y;rdy=F;sRaf();ok(()=>ro?.disconnect?.());ro=null;ok(()=>mo?.disconnect?.());mo=null;for(const[t,e,fn,op]of ls)ok(()=>t?.removeEventListener?.(e,fn,op));ls.length=0;ok(()=>ctx.clearRect(0,0,cv.width,cv.height));delete cv._brLite;}
};
ok(()=>o.onReady?.(api));return api;
}
mods.homeOrbLite={createLiteOrbHost,normalizeOrbMode:nOm,readSavedOrbMode:rOm,writeSavedOrbMode:wOm,ORB_MODES};
})(typeof window!=='undefined'?window:globalThis);
