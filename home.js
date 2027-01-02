/* 한밤타로 홈 본문 스크립트. 2027-01-01 L4: index.html 안에 있던 것을 그대로 옮김(폰에 저장돼 다음부터 바로 뜸). 내용은 한 글자도 안 바꿈 */
addEventListener("DOMContentLoaded",function(){
var C="/assets/card/";
/* 덱: 기본 / 달빛하루(님 직접 만든 덱). ?deck=dalbit 또는 상점의 '이 덱으로 뽑기' */
var DK="/assets/packs/dalbit/",PKS=(function(){var o={};HB_DECKS.list.forEach(function(d){o[d.id]=d.name});return o})() /* 12-27 덱 목록은 decks.js 한 곳: 가장 새 덱이 맨 앞·기본 */,PKMISS={},DECK=(function(){var q=(location.search.match(/[?&]deck=(\w+)/)||[])[1];if(q==="basic")return "basic";if(PKS[q]&&HB_DECKS.owned(q)){HB_DECKS.choose(q);return q}return HB_DECKS.current()})(); /* 01-02 님 "2는 잠가": 안 산 유료 덱은 ?deck= 로도 못 씀 → 지금 장착 덱으로 */ /* 대표님 결정(12/25 "달빛하루로 바꿔"): 모든 뽑기 = 달빛하루. 옛 기본 덱은 ?deck=basic 으로만 */
function ISPK(){return DECK!=="basic"}function PK(){return "/assets/packs/"+(ISPK()?DECK:"dalbit")+"/"} /* 추가덱(12/25): 달빛하루·한밤타로·미미엘. PKMISS: 빠진 카드가 있는 덱만 적기(그 카드는 달빛하루 그림으로) */
/* 2026-12-26 깜박임: 그림을 다 받아 화면에 그릴 준비(decode)가 끝난 뒤에 바꾸도록 하는 도우미 */
function preImg(urls,cb){var n=urls.length,done=false,t=setTimeout(fin,1500);function fin(){if(done)return;done=true;clearTimeout(t);cb&&cb()}if(!n){fin();return}urls.forEach(function(u){var im=new Image();im.decoding="async";im.onload=im.onerror=function(){var p=im.decode?im.decode().catch(function(){}):Promise.resolve();p.then(function(){if(--n<=0)fin()})};im.src=u})}
function FRONT(i){if(!ISPK())return C+i+".webp";var m=PKMISS[DECK];return (m&&m.indexOf(i)>=0?DK:PK())+i+".webp"}function DAR(){return ISPK()?1.5:412/240}

function won(n){return n.toLocaleString("ko-KR")+"원"}
/* 별 하늘 (대문·뽑기 화면 같이 씀) */
var still=matchMedia("(prefers-reduced-motion:reduce)").matches;
/* 2026-12-28 뽑기 배경 하늘(진짜 밤하늘처럼): 은하수 띠·먼지 틈·성운 층, 색온도 다른 별(흰별 위주 + 푸른·노랑·붉은·연보라),
   작은 별은 흐리고 큰 별은 십자 광휘, 별마다 밝기·반짝임 리듬 제각각, 아주 느린 시차 이동(원경 정지·근경 조금),
   별똥별(가운데 위주·가끔), 오늘(KST) 실제 달 위상, 손가락 시차.
   캔버스 한 장(#rsky)에 그린다: 정적 바탕(하늘·성운·은하수·먼 별·달)은 크기 바뀔 때 오프스크린에 한 번만 그리고 프레임마다 drawImage 1번,
   그 위에 반짝이는 별 스프라이트·근경 별·별똥별만. 그라디언트 매 프레임 생성 없음.
   갱신율: 집결~공개 연출 30 · 카드 고르기 30(손가락 움직임 순간 60) · 결과 20 · 탭 숨김/화면 밖 정지 · 애니메이션 줄임 정지 */
function moonPh(dt){var RAD=Math.PI/180,d=(dt.getTime()-Date.UTC(2000,0,1,12,0,0))/86400000,
 D=297.8501921+12.19074912*d,M=357.5291092+0.98560028*d,Mp=134.9633964+13.06499295*d,
 el=D+6.289*Math.sin(Mp*RAD)+1.274*Math.sin((2*D-Mp)*RAD)+0.658*Math.sin(2*D*RAD)+0.214*Math.sin(2*Mp*RAD)-2.101*Math.sin(M*RAD)-0.02*Math.sin(2*M*RAD);
 return ((el/360)%1+1)%1}
window.HB_LITE=(navigator.deviceMemory||8)<=3||(navigator.hardwareConcurrency||8)<=2;
function deepSky(cv){
 var cx=cv.getContext("2d"),W=0,H=0,dpr=1,on=false,held=false,gap=0,HELDGAP=33,raf=0,tmo=0,lastDraw=-1e9;
 var base=null,BX=0,BY=0,pad=26,tw=[],near=[],shoots=[],nextShoot=0,MOONR=22;
 var par={x:0,y:0,tx:0,ty:0,until:0};
 var COL=[[255,255,255],[220,233,255],[168,200,255],[255,236,194],[255,214,150],[255,188,160],[216,198,255]]
 var SPR=[],FLARE=null;
 function rgba(c,a){return "rgba("+c[0]+","+c[1]+","+c[2]+","+a+")"}
 function mkSprite(c){var s=48,c2=document.createElement("canvas");c2.width=c2.height=s;var g=c2.getContext("2d"),gr=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
  gr.addColorStop(0,"rgba(255,255,255,.96)");gr.addColorStop(.16,rgba(c,.92));gr.addColorStop(.36,rgba(c,.4));gr.addColorStop(.62,rgba(c,.1));gr.addColorStop(1,rgba(c,0));
  g.fillStyle=gr;g.fillRect(0,0,s,s);return c2}
 function mkFlare(){var s=96,c2=document.createElement("canvas");c2.width=c2.height=s;var g=c2.getContext("2d");g.translate(s/2,s/2);
  var gr=g.createRadialGradient(0,0,0,0,0,s*.36);gr.addColorStop(0,"rgba(255,250,236,.9)");gr.addColorStop(.2,"rgba(255,244,214,.45)");gr.addColorStop(.5,"rgba(243,220,154,.12)");gr.addColorStop(1,"rgba(243,220,154,0)");
  g.fillStyle=gr;g.beginPath();g.arc(0,0,s*.36,0,6.283185);g.fill();
  [[1,0],[0,1]].forEach(function(d){var lg=g.createLinearGradient(-s/2*d[0],-s/2*d[1],s/2*d[0],s/2*d[1]);lg.addColorStop(0,"rgba(255,244,214,0)");lg.addColorStop(.40,"rgba(255,244,214,.04)");lg.addColorStop(.5,"rgba(255,250,236,.8)");lg.addColorStop(.60,"rgba(255,244,214,.04)");lg.addColorStop(1,"rgba(255,244,214,0)");
   g.fillStyle=lg;if(d[0])g.fillRect(-s/2,-1,s,2);else g.fillRect(-1,-s/2,2,s)});
  return c2}
 function drawMoon(b,x,y,R,ph){
  var lit=(1-Math.cos(ph*6.283185307))/2,wax=ph<.5;
  var hg=b.createRadialGradient(x,y,R*.6,x,y,R*3.1);hg.addColorStop(0,"rgba(208,201,226,.13)");hg.addColorStop(.4,"rgba(150,150,205,.06)");hg.addColorStop(1,"rgba(110,110,180,0)");
  b.fillStyle=hg;b.beginPath();b.arc(x,y,R*3.1,0,6.283185);b.fill();
  b.fillStyle="rgba(41,29,74,.42)";b.beginPath();b.arc(x,y,R,0,6.283185);b.fill();
  if(lit>.004){var rx=Math.max(.01,R*Math.abs(Math.cos(ph*6.283185307)));
   b.beginPath();
   if(wax){b.arc(x,y,R,-Math.PI/2,Math.PI/2,false);b.ellipse(x,y,rx,R,0,Math.PI/2,-Math.PI/2,lit<.5)}
   else{b.arc(x,y,R,Math.PI/2,Math.PI*1.5,false);b.ellipse(x,y,rx,R,0,Math.PI*1.5,Math.PI/2,lit<.5)}
   b.closePath();
   var lg=b.createLinearGradient(x-R,y-R*.8,x+R,y+R*.8);lg.addColorStop(0,"rgba(240,236,220,.60)");lg.addColorStop(.55,"rgba(216,210,196,.52)");lg.addColorStop(1,"rgba(180,174,168,.44)");
   b.fillStyle=lg;b.fill();
  }
  b.strokeStyle="rgba(232,228,214,.10)";b.lineWidth=Math.max(.6,R*.05);b.beginPath();b.arc(x,y,R,0,6.283185);b.stroke();
 }
 function buildBase(){
  BX=W+pad*2;BY=H+pad*2;
  base=document.createElement("canvas");base.width=Math.round(BX*dpr);base.height=Math.round(BY*dpr);
  var b=base.getContext("2d");b.setTransform(dpr,0,0,dpr,0,0);
  var P=pad,w=BX,h=BY,u=Math.min(W,H);
  /* 1) 불투명 깊은 밤하늘 바탕 하나 */
  var bg=b.createLinearGradient(0,0,w*.3,h);bg.addColorStop(0,"#04050d");bg.addColorStop(.34,"#080a1d");bg.addColorStop(.62,"#1d0e3c");bg.addColorStop(.86,"#170a34");bg.addColorStop(1,"#0e071b");
  b.fillStyle=bg;b.fillRect(0,0,w,h);
  function cloud(x,y,rx,ry,col,a,rot){b.save();b.translate(x,y);b.rotate(rot||0);b.scale(rx,ry);var g=b.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,"rgba("+col+","+a+")");g.addColorStop(.5,"rgba("+col+","+(a*.5)+")");g.addColorStop(1,"rgba("+col+",0)");b.fillStyle=g;b.beginPath();b.arc(0,0,1,0,6.283185);b.fill();b.restore()}
  /* 2) 성운 층: 큰 색 구름을 여러 겹 (깊이감) */
  cloud(P+W*.20,P+H*.26,u*.66,u*.42,"116,80,226",.32,-.5);
  cloud(P+W*.84,P+H*.32,u*.54,u*.34,"46,96,216",.26,.35);
  cloud(P+W*.58,P+H*.12,u*.44,u*.24,"214,92,190",.12,.05);
  cloud(P+W*.12,P+H*.72,u*.48,u*.30,"78,58,192",.20,.2);
  cloud(P+W*.90,P+H*.82,u*.44,u*.28,"34,122,158",.14,-.2);
  cloud(P+W*.46,P+H*.58,u*.5,u*.3,"243,210,122",.045,0);
  cloud(P+W*.70,P+H*.55,u*.30,u*.2,"190,110,240",.10,.5);
  /* 3) 은하수 띠: 화면을 대각선으로 가로지름 (중심 0.5W·0.55H, 기울기 -27°) */
  b.save();b.translate(P+W*.5,P+H*.55);b.rotate(-27*Math.PI/180);
  var L=Math.hypot(w,h)*.62,th=u*.15;
  var tg=b.createLinearGradient(0,-th*2.2,0,th*2.2);
  tg.addColorStop(0,"rgba(160,136,219,0)");tg.addColorStop(.28,"rgba(154,130,215,.06)");tg.addColorStop(.42,"rgba(205,189,234,.13)");tg.addColorStop(.5,"rgba(236,227,243,.20)");tg.addColorStop(.58,"rgba(205,189,234,.13)");tg.addColorStop(.72,"rgba(154,130,215,.06)");tg.addColorStop(1,"rgba(160,136,219,0)");
  b.fillStyle=tg;b.fillRect(-L,-th*2.2,L*2,th*4.4);
  /* 3b) 띠 안 별 구름: 아주 작고 흐린 먼 별 ~1300개. 두께는 가우시안, 은하 중심(가운데) 쪽이 더 촘촘·밝게 */
  for(var i=0;i<1300;i++){
   var uu=(Math.random()*2-1)*L,vv=((Math.random()+Math.random()+Math.random()+Math.random()-2)/1.2)*th;
   var cw=1-.5*Math.min(1,Math.abs(uu)/L),cc=COL[(Math.random()*COL.length)|0],sz=.35+Math.random()*Math.random()*1.05;
   var al=(.14+Math.random()*.5)*cw*(1-Math.min(.6,Math.abs(vv)/(th*2.1)));if(al<=.02)continue;
   b.fillStyle=rgba(cc,al.toFixed(2));b.beginPath();b.arc(uu,vv,sz,0,6.283185);b.fill();
  }
  /* 3c) 먼지 틈: 띠를 가로지르는 어두운 가느다란 구름 몇 줄 */
  for(var k=0;k<7;k++){var du=(Math.random()*2-1)*L*.85,dv=(Math.random()*2-1)*th*.9;cloud(du,dv,L*(.18+Math.random()*.3),th*(.16+Math.random()*.22),"5,4,12",.22+Math.random()*.14,(Math.random()-.5)*.3)}
  /* 3d) 붉은 수소 성운 한 줌 (아주 옅게) */
  cloud(-L*.18,th*.15,u*.14,u*.09,"236,96,150",.10,.1);
  cloud(L*.25,-th*.2,u*.12,u*.08,"255,140,120",.07,-.2);
  b.restore();
  /* 4) 화면 전체 먼 별(정적, 작고 흐리게) 560개 — 가운데(카드 뒤 중앙 언저리) 밀도·밝기 높게 */
  for(var i=0;i<560;i++){
   var x,y;
   if(Math.random()<.66){x=w*(.5+(Math.random()+Math.random()+Math.random()-1.5)*.42);y=h*(.46+(Math.random()+Math.random()+Math.random()-1.5)*.44)}else{x=Math.random()*w;y=Math.random()*h}
   var dx=(x-(P+W*.5))/(u*.8),dy=(y-(P+H*.46))/(u*.8),cf=1-.5*Math.min(1,Math.hypot(dx,dy));
   var cc2=COL[(Math.random()*COL.length)|0],rr=.35+Math.random()*Math.random()*1.1,aa=(.2+Math.random()*.5)*(.5+.5*cf);
   b.fillStyle=rgba(cc2,aa.toFixed(2));b.beginPath();b.arc(x,y,rr,0,6.283185);b.fill();
  }
  /* 5) 오늘(KST) 실제 달 위상 — 은하수 띠 아래 오른쪽, 은은하게 (카드 앞으로 튀지 않게) */
  MOONR=Math.max(13,Math.min(26,u*.05));
  drawMoon(b,P+W*.775,P+H*.735,MOONR,moonPh(new Date()));
 }
 function buildDyn(){
  tw=[];near=[];
  var area=W*H,nT=Math.max(64,Math.min(130,Math.round(area/3400))),nN=Math.max(10,Math.min(24,Math.round(area/19000)));
  function g3(){return (Math.random()+Math.random()+Math.random()-1.5)/1.5}
  for(var i=0;i<nT;i++){
   var x,y;
   if(Math.random()<.68){x=W*(.5+g3()*.42);y=H*(.42+g3()*.38)}else{x=Math.random()*W;y=Math.random()*H}
   if(x<0||x>W||y<0||y>H){i--;continue}
   var d=Math.hypot((x-W*.5)/(W*.7),(y-H*.42)/(H*.7)),cf=1-.45*Math.min(1,d),big=Math.random();
   var r=big>.9?2.6+Math.random()*1.4:big>.6?1.5+Math.random()*.9:.8+Math.random()*.8;
   tw.push({x:x,y:y,r:r*(.82+cf*.3),c:(Math.random()*COL.length)|0,b:(.38+Math.random()*.55)*cf,amp:.16+Math.random()*Math.random()*.62,ph:Math.random()*6.283,sp:.5+Math.random()*1.9,d:.35+Math.random()*.65,fl:r>2.5});
  }
  for(var i=0;i<nN;i++)near.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.006+.0015,vy:(Math.random()-.5)*.004-.0012,r:1.8+Math.random()*1.4,c:(Math.random()*COL.length)|0,ph:Math.random()*6.283,sp:.4+Math.random()*.8,b:.55+Math.random()*.3,d:1.1+Math.random()*.7});
  nextShoot=0;
 }
 function size(){
  var w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;if(!w||!h)return;
  if(w===W&&h===H&&base)return;
  W=w;H=h;dpr=Math.min(window.HB_LITE?1:1.5,window.devicePixelRatio||1);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  if(!SPR.length){for(var i=0;i<COL.length;i++)SPR.push(mkSprite(COL[i]));FLARE=mkFlare()}
  buildBase();buildDyn();stillsDrawn=false;
 }
 var stillsDrawn=false;
 function draw(now,dt){
  var t=now*.001,c=cx;
  c.setTransform(dpr,0,0,dpr,0,0);
  /* 손가락 시차: 손의 위치를 천천히 따라가고(반대 방향으로 살짝), 손을 떼면 제자리로 */
  if(now<par.until){par.x+=(par.tx-par.x)*Math.min(1,dt*.022);par.y+=(par.ty-par.y)*Math.min(1,dt*.022)}
  else{par.x+=(0-par.x)*Math.min(1,dt*.004);par.y+=(0-par.y)*Math.min(1,dt*.004)}
  var px=par.x,py=par.y;
  c.globalAlpha=1;c.globalCompositeOperation="source-over";
  c.drawImage(base,-pad+px*.45,-pad+py*.45,BX,BY);
  c.globalCompositeOperation="lighter";
  for(var i=0;i<tw.length;i++){var s=tw[i],a=s.b*(1-s.amp+s.amp*Math.sin(s.ph+t*s.sp));if(a<.03)continue;
   var rr=s.r*2.3,x=s.x+px*s.d,y=s.y+py*s.d;
   c.globalAlpha=Math.min(1,a);c.drawImage(SPR[s.c],x-rr,y-rr,rr*2,rr*2);
   if(s.fl&&a>.34){var fr=s.r*9;c.globalAlpha=Math.min(.9,(a-.34)*2.4);c.drawImage(FLARE,x-fr*.5,y-fr*.5,fr,fr)}
  }
  for(var i=0;i<near.length;i++){var s=near[i];s.x+=s.vx*dt;s.y+=s.vy*dt;
   if(s.x<-20)s.x=W+20;else if(s.x>W+20)s.x=-20;if(s.y<-20)s.y=H+20;else if(s.y>H+20)s.y=-20;
   var a=s.b*(.78+.22*Math.sin(s.ph+t*s.sp)),rr=s.r*2.8,x=s.x+px*s.d,y=s.y+py*s.d;
   c.globalAlpha=a;c.drawImage(SPR[s.c],x-rr,y-rr,rr*2,rr*2)}
  /* 별똥별: 몇 초~십몇 초 간격, 가운데 위주로 가로로 스침 */
  if(!still){
   if(!nextShoot)nextShoot=t+1.2+Math.random()*2.2;
   if(t>nextShoot&&shoots.length<2){nextShoot=t+5+Math.random()*8.5;
    var sx=W*(.2+Math.random()*.6),sy=H*(.05+Math.random()*.36),dir=Math.random()<.5?1:-1,ang=(10+Math.random()*16)*Math.PI/180,sp2=.42+Math.random()*.3;
    shoots.push({x:sx,y:sy,vx:dir*Math.cos(ang)*sp2,vy:Math.sin(ang)*sp2,len:70+Math.random()*85,age:0,dur:620+Math.random()*380,al:.55+Math.random()*.35})}
   for(var i=shoots.length-1;i>=0;i--){var sh=shoots[i];sh.age+=dt;var u=sh.age/sh.dur;if(u>=1){shoots.splice(i,1);continue}
    var al=sh.al*Math.min(1,u/.12)*(u>.62?1-(u-.62)/.38:1),hx=sh.x+sh.vx*sh.age,hy=sh.y+sh.vy*sh.age,mag=Math.hypot(sh.vx,sh.vy)||1,dxn=sh.vx/mag,dyn=sh.vy/mag,Ln=sh.len*(.45+.55*Math.min(1,u*3)),tx2=hx-dxn*Ln,ty2=hy-dyn*Ln;
    var g=c.createLinearGradient(tx2,ty2,hx,hy);g.addColorStop(0,"rgba(255,240,200,0)");g.addColorStop(.55,"rgba(255,240,200,"+(al*.35).toFixed(3)+")");g.addColorStop(.92,"rgba(255,248,224,"+al.toFixed(3)+")");g.addColorStop(1,"rgba(255,255,245,"+Math.min(1,al*1.2).toFixed(3)+")");
    c.strokeStyle=g;c.lineWidth=1.9;c.lineCap="round";c.beginPath();c.moveTo(tx2,ty2);c.lineTo(hx,hy);c.stroke();
    c.globalAlpha=al*.85;c.drawImage(SPR[3],hx-7,hy-7,14,14);
   }
  }
  c.globalAlpha=1;c.globalCompositeOperation="source-over";
 }
 function loopRaf(now){
  raf=0;if(!on)return;
  if(still){if(!stillsDrawn){stillsDrawn=true;lastDraw=now;draw(now,16)}return}
  raf=requestAnimationFrame(loopRaf);
  if(document.hidden)return;
  var g=held?HELDGAP:gap;if(now<par.until)g=0;
  if(g>0&&now-lastDraw<g-2)return;
  var dt=lastDraw<-1e8?16:Math.min(96,now-lastDraw);lastDraw=now;
  draw(now,dt);
 }
 /* 2026-12-28: 카드 78장이 움직이는 동안(hold)에는 rAF를 잡아두지 않고 110ms마다 타이머로만 별을 그린다.
    rAF가 떠 있으면 크로미움은 매 프레임 BeginMainFrame을 돌며 합성 애니메이션의 카드 78장 스타일을 매 프레임 다시 맞춘다(재계산).
    rAF를 비우면 카드 transform/opacity 애니메이션은 컴포지터가 단독으로 60fps로 돌린다 */
 function loopTmo(){
  tmo=0;if(!on||still)return;
  if(!held){if(!raf){lastDraw=-1e9;raf=requestAnimationFrame(loopRaf)}return}
  tmo=setTimeout(loopTmo,110);
  if(document.hidden)return;
  var now=performance.now(),dt=lastDraw<-1e8?60:Math.min(240,now-lastDraw);lastDraw=now;
  draw(now,dt);
 }
 function start(){size();if(!base)return;
  if(still){if(!on){on=true;stillsDrawn=false}if(!stillsDrawn){stillsDrawn=true;draw(performance.now(),16)}return}
  if(on)return;on=true;lastDraw=-1e9;
  if(held)tmo=setTimeout(loopTmo,0);else raf=requestAnimationFrame(loopRaf)}
 function stop(){on=false;if(raf){cancelAnimationFrame(raf);raf=0}if(tmo){clearTimeout(tmo);tmo=0}}
 function hold(h){held=h}
 function setGap(v){gap=v}
 function parInput(x,y){if(!on)return;var nx=Math.max(-1,Math.min(1,(x/W-.5)*2)),ny=Math.max(-1,Math.min(1,(y/H-.5)*2));par.tx=-nx*11;par.ty=-ny*8;par.until=performance.now()+380}
 function parEnd(){par.until=0}
 return{start:start,stop:stop,hold:hold,setGap:setGap,par:parInput,parEnd:parEnd};
}
function Sky(cv,dense,deep){var cx=cv.getContext("2d"),st=[],W,H,dpr=Math.min(window.HB_LITE?1:deep?2:1.5,window.devicePixelRatio||1),shoot=null,on=false,odd=false,held=false;
 if(deep)return deepSky(cv);
 function size(){W=cv.clientWidth;H=cv.clientHeight;if(!W||!H)return;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0);st=[];var n=Math.round(W*H/(dense||5200));for(var i=0;i<n;i++)st.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.4+.3,p:Math.random()*6.28,s:Math.random()*.02+.005,v:Math.random()*.15+.03})}
 function frame(){if(!on)return;odd=!odd;if(odd||held){if(!still)requestAnimationFrame(frame);return}cx.clearRect(0,0,W,H);if(deep)return deepF();for(var i=0;i<st.length;i++){var s=st[i];s.p+=s.s*2;s.y-=s.v*2;if(s.y<0)s.y=H;cx.globalAlpha=.35+.65*Math.abs(Math.sin(s.p));cx.fillStyle=i%9?"#fff":"#f3dc9a";cx.beginPath();cx.arc(s.x,s.y,s.r,0,6.28);cx.fill()}
  if(!shoot&&Math.random()<(dense?.02:.006))shoot={x:Math.random()*W*.7+W*.3,y:Math.random()*H*.4,l:0};
  if(shoot){shoot.l+=28;var a=1-shoot.l/400;cx.globalAlpha=Math.max(a,0);var g=cx.createLinearGradient(shoot.x,shoot.y,shoot.x+80,shoot.y-40);g.addColorStop(0,"#fff");g.addColorStop(1,"rgba(255,255,255,0)");cx.strokeStyle=g;cx.lineWidth=1.6;cx.beginPath();cx.moveTo(shoot.x-shoot.l*.9,shoot.y+shoot.l*.45);cx.lineTo(shoot.x-shoot.l*.9+80,shoot.y+shoot.l*.45-40);cx.stroke();if(a<=0)shoot=null}
  cx.globalAlpha=1;if(!still)requestAnimationFrame(frame)}
 /* 깊은 우주: 별이 화면 가운데 먼 곳에서 천천히 다가오며 퍼짐. 끝없이 이어지고 화면 크기와 상관없이 같은 느낌 */
 var Z=null;function zr(s,far){s.x=(Math.random()-.5)*2;s.y=(Math.random()-.5)*2;s.z=far?1:Math.random()*.95+.05;s.c=Math.random()<.12?"#f3dc9a":Math.random()<.2?"#bcd4ff":"#fff";s.r=Math.random()*1.1+.5;s.p=Math.random()*6.28}
 function deepF(){var M=Math.max(W,H)*.62,cxw=W/2,cyh=H*.46;if(!Z||Z.length!==st.length){Z=st.map(function(){var o={};zr(o,false);return o})}
  for(var i=0;i<Z.length;i++){var s=Z[i];s.z-=.0016;s.p+=.04;if(s.z<=.04){zr(s,true);continue}var k=1/s.z,x=cxw+s.x*M*k*.35,y=cyh+s.y*M*k*.35;if(x<-20||x>W+20||y<-20||y>H+20){zr(s,true);continue}
   var a=Math.min(1,(1-s.z)*1.6)*(.65+.35*Math.abs(Math.sin(s.p)));cx.globalAlpha=a;cx.fillStyle=s.c;cx.beginPath();cx.arc(x,y,Math.min(2.6,s.r*(.35+k*.18)),0,6.28);cx.fill()}
  cx.globalAlpha=1;if(!still)requestAnimationFrame(frame)}
 addEventListener("resize",size);
 return{start:function(){size();if(!on){on=true;frame()}},stop:function(){on=false},hold:function(h){held=h}}}
var gateSky=Sky(document.getElementById("sky"),9000);gateSky.start();
function loadPhoto(el){if(!el||el.dataset.ok||!el.dataset.src)return;var im=new Image();im.onload=function(){el.style.backgroundImage="url('"+el.dataset.src+"')";el.classList.add("on")};im.src=el.dataset.src;el.dataset.ok=1}
/* 대문 NASA 사진은 한밤타로 그림으로 바뀌어서 안 불러옴 */
if(!still&&matchMedia("(pointer:fine)").matches){addEventListener("pointermove",function(e){var x=(e.clientX/innerWidth-.5),y=(e.clientY/innerHeight-.5);document.querySelectorAll(".photo").forEach(function(p){p.style.translate=(x*-18)+"px "+(y*-12)+"px"})},{passive:true})}

/* 뒷면 무늬 (자체 SVG) */
function backSVG(o){
 var id="b"+Math.random().toString(36).slice(2,7),a=o.a,b=o.b,c=o.c||"#d9b65c",m="";
 if(o.k==="star")m='<g fill="none" stroke="'+c+'" stroke-width="1.2" opacity=".9"><circle cx="60" cy="103" r="34"/><circle cx="60" cy="103" r="24" stroke-dasharray="2 4"/><path d="M60 69l7 27 27 7-27 7-7 27-7-27-27-7 27-7z" fill="'+c+'"/></g>';
 if(o.k==="moon")m='<g fill="'+c+'"><path d="M70 72a32 32 0 1 0 0 62 26 26 0 1 1 0-62z"/><circle cx="30" cy="40" r="2"/><circle cx="92" cy="58" r="1.5"/><circle cx="88" cy="160" r="2"/><circle cx="26" cy="168" r="1.4"/></g>';
 if(o.k==="sun")m='<g stroke="'+c+'" stroke-width="2" fill="none"><circle cx="60" cy="103" r="18" fill="'+c+'"/>'+Array.from({length:16},function(_,i){var t=i/16*6.283;return '<line x1="'+(60+Math.cos(t)*24).toFixed(1)+'" y1="'+(103+Math.sin(t)*24).toFixed(1)+'" x2="'+(60+Math.cos(t)*(i%2?34:42)).toFixed(1)+'" y2="'+(103+Math.sin(t)*(i%2?34:42)).toFixed(1)+'"/>'}).join("")+'</g>';
 if(o.k==="eye")m='<g fill="none" stroke="'+c+'" stroke-width="1.6"><path d="M22 103q38-40 76 0-38 40-76 0z"/><circle cx="60" cy="103" r="12" fill="'+c+'"/><path d="M60 52v14M60 140v14M30 70l8 8M90 70l-8 8"/></g>';
 if(o.k==="rose")m='<g fill="none" stroke="'+c+'" stroke-width="1.4">'+Array.from({length:6},function(_,i){return '<ellipse cx="60" cy="103" rx="12" ry="34" transform="rotate('+(i*30)+' 60 103)"/>'}).join("")+'<circle cx="60" cy="103" r="6" fill="'+c+'"/></g>';
 if(o.k==="grid")m='<g fill="none" stroke="'+c+'" stroke-width="1" opacity=".8"><path d="M60 40l40 63-40 63-40-63z"/><path d="M60 60l26 43-26 43-26-43z"/><circle cx="60" cy="103" r="5" fill="'+c+'"/></g>';
 if(o.k==="wave")m='<g fill="none" stroke="'+c+'" stroke-width="1.4" opacity=".9">'+Array.from({length:7},function(_,i){var y=50+i*18;return '<path d="M10 '+y+'q12-10 25 0t25 0 25 0 25 0"/>'}).join("")+'</g>';
 if(o.k==="cat")m='<g fill="'+c+'"><path d="M42 140c0-22 6-36 18-36s18 14 18 36z"/><circle cx="60" cy="94" r="14"/><path d="M48 86l2-14 8 10zM72 86l-2-14-8 10z"/><path d="M78 136q18-4 12-24" stroke="'+c+'" stroke-width="3" fill="none"/></g><g fill="'+(o.b)+'"><circle cx="55" cy="93" r="2"/><circle cx="65" cy="93" r="2"/></g>';
 return '<svg viewBox="0 0 120 206" preserveAspectRatio="none"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient><pattern id="'+id+'p" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r=".8" fill="'+c+'" opacity=".35"/></pattern></defs><rect width="120" height="206" rx="8" fill="url(#'+id+')"/><rect width="120" height="206" fill="url(#'+id+'p)"/><rect x="7" y="7" width="106" height="192" rx="5" fill="none" stroke="'+c+'" stroke-width="1.2" opacity=".8"/><rect x="11" y="11" width="98" height="184" rx="3" fill="none" stroke="'+c+'" stroke-width=".6" opacity=".5"/>'+m+'</svg>';
}
var DEF={k:"star",a:"#3e2469",b:"#1a102b"};
/* 카드 뒷면 HD (자체 벡터 디자인) */
function backHD(){var W=240,H=412,cx=120,cy=206,P=function(n){return n.toFixed(2)},o=[];
 o.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 412"><defs>');
 o.push('<radialGradient id="hbg" cx="50%" cy="48%" r="75%"><stop offset="0" stop-color="#4f2799"/><stop offset=".55" stop-color="#2d155e"/><stop offset="1" stop-color="#120923"/></radialGradient>');
 o.push('<linearGradient id="hgd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c4"/><stop offset=".28" stop-color="#e2bd62"/><stop offset=".5" stop-color="#a87a2a"/><stop offset=".72" stop-color="#f1d58a"/><stop offset="1" stop-color="#b98b35"/></linearGradient>');
 o.push('<radialGradient id="hgl" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f6dc8c" stop-opacity=".55"/><stop offset="1" stop-color="#f6dc8c" stop-opacity="0"/></radialGradient>');
 o.push('<pattern id="hht" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#e2bd62" stroke-width=".35" opacity=".16"/></pattern>');
 o.push('</defs>');
 o.push('<rect width="240" height="412" rx="16" fill="url(#hbg)"/><rect width="240" height="412" rx="16" fill="url(#hht)"/>');
 // 별 점 (고정 배치)
 var sd=7;function rnd(){sd=(sd*9301+49297)%233280;return sd/233280}
 for(var i=0;i<70;i++){var x=18+rnd()*204,y=20+rnd()*372,r=rnd()<.15?1.1:.5;if(Math.hypot(x-cx,y-cy)<92)continue;o.push('<circle cx="'+P(x)+'" cy="'+P(y)+'" r="'+r+'" fill="#fff4d6" opacity="'+P(.35+rnd()*.5)+'"/>')}
 // 테두리
 o.push('<rect x="8" y="8" width="224" height="396" rx="12" fill="none" stroke="url(#hgd)" stroke-width="2.4"/>');
 o.push('<rect x="15" y="15" width="210" height="382" rx="8" fill="none" stroke="url(#hgd)" stroke-width=".8" opacity=".85"/>');
 // 모서리 장식
 [[15,15,1,1],[225,15,-1,1],[15,397,1,-1],[225,397,-1,-1]].forEach(function(c){var x=c[0],y=c[1],sx=c[2],sy=c[3];
  o.push('<path d="M'+x+' '+(y+sy*26)+'Q'+x+' '+y+' '+(x+sx*26)+' '+y+'" fill="none" stroke="url(#hgd)" stroke-width="1.2"/>');
  o.push('<path d="M'+(x+sx*13)+' '+(y+sy*6)+'l2.2 4.8 4.8 2.2-4.8 2.2-2.2 4.8-2.2-4.8-4.8-2.2 4.8-2.2z" fill="url(#hgd)"/>');});
 // 위·아래 달의 위상
 function moons(y){var xs=[84,120,156];o.push('<g fill="url(#hgd)">');
  o.push('<path d="M'+xs[0]+' '+(y-7)+'A7 7 0 0 0 '+xs[0]+' '+(y+7)+'A3.6 7 0 0 1 '+xs[0]+' '+(y-7)+'Z"/>');
  o.push('<circle cx="'+xs[1]+'" cy="'+y+'" r="7"/><circle cx="'+xs[1]+'" cy="'+y+'" r="10" fill="none" stroke="url(#hgd)" stroke-width=".6"/>');
  o.push('<path d="M'+xs[2]+' '+(y-7)+'A7 7 0 0 1 '+xs[2]+' '+(y+7)+'A3.6 7 0 0 0 '+xs[2]+' '+(y-7)+'Z"/></g>');
  o.push('<path d="M40 '+y+'H70M170 '+y+'H200" stroke="url(#hgd)" stroke-width=".7"/>')}
 moons(48);moons(364);
 // 가운데 메달
 o.push('<circle cx="'+cx+'" cy="'+cy+'" r="96" fill="url(#hgl)" opacity=".5"/>');
 o.push('<circle cx="'+cx+'" cy="'+cy+'" r="84" fill="none" stroke="url(#hgd)" stroke-width=".7"/>');
 o.push('<circle cx="'+cx+'" cy="'+cy+'" r="78" fill="none" stroke="url(#hgd)" stroke-width="1.8"/>');
 for(var i=0;i<72;i++){var t=i/72*6.2832,r1=70,r2=i%6?74:76;o.push('<line x1="'+P(cx+Math.cos(t)*r1)+'" y1="'+P(cy+Math.sin(t)*r1)+'" x2="'+P(cx+Math.cos(t)*r2)+'" y2="'+P(cy+Math.sin(t)*r2)+'" stroke="#e8c97a" stroke-width="'+(i%6?.5:1)+'"/>')}
 for(var i=0;i<12;i++){var t=i/12*6.2832+.26;o.push('<circle cx="'+P(cx+Math.cos(t)*89)+'" cy="'+P(cy+Math.sin(t)*89)+'" r="1.6" fill="url(#hgd)"/>')}
 o.push('<circle cx="'+cx+'" cy="'+cy+'" r="64" fill="none" stroke="url(#hgd)" stroke-width=".6" stroke-dasharray="1.5 3"/>');
 // 태양 빛살
 var ray='';for(var i=0;i<24;i++){var t=i/24*6.2832,L=i%2?52:60,w=i%2?.06:.09;ray+='M'+P(cx+Math.cos(t-w)*34)+' '+P(cy+Math.sin(t-w)*34)+'L'+P(cx+Math.cos(t)*L)+' '+P(cy+Math.sin(t)*L)+'L'+P(cx+Math.cos(t+w)*34)+' '+P(cy+Math.sin(t+w)*34)+'Z'}
 o.push('<path d="'+ray+'" fill="url(#hgd)"/>');
 o.push('<circle cx="'+cx+'" cy="'+cy+'" r="31" fill="#200f41" stroke="url(#hgd)" stroke-width="1.6"/>');
 o.push('<path d="M'+(cx+4)+' '+(cy-22)+'A22 22 0 0 0 '+(cx+4)+' '+(cy+22)+'A12 22 0 0 1 '+(cx+4)+' '+(cy-22)+'Z" fill="url(#hgd)"/>');
 o.push('<path d="M'+(cx+9)+' '+(cy-9)+'l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff4d6"/>');
 o.push('</svg>');return o.join("")}


/* 대문: 은은하게 빛나는 카드 뒷면 */
/* 12-31 님 "달나라로 떠나기 뒤에 카드 … 항상 최신에 나온 카드 뒷면으로": decks.js 맨 앞(가장 새로 나온 덱)의 뒷면 그림. 새 덱을 넣으면 저절로 바뀜 */
var gEC=document.getElementById("gEnterCard");if(gEC){var gND=window.HB_DECKS&&HB_DECKS.by[HB_DECKS.newest];gEC.innerHTML=gND?'<img src="'+gND.dir+'back.webp" width="640" height="960" alt="" decoding="async" fetchpriority="high">':backSVG(DEF)}



/* 뽑기 부채꼴 */


/* 가상 아이템 */
var packs=[]; /* 12-28 님 "카드팩5장 전부 삭제" → 12-29 님 "7장3장 카드팩 삭제": 황금 태양(7장)·신비의 눈(3장) 팩도 삭제, 카드팩 줄엔 덱만 남음 */
var frames=[
 {n:"은빛 별실",d:"은실과 별, 초승달",p:2000,fimg:"/assets/frames/silverstar.webp",c:17,b:"new"},
 {n:"루비 장미",d:"로즈골드 넝쿨과 루비 장미",p:2000,fimg:"/assets/frames/rubyrose.webp",c:6,b:"new"},
 {n:"오로라 수정",d:"무지갯빛 실과 수정",p:2000,fimg:"/assets/frames/aurora.webp",c:18,b:"new"}
];
var backs=[ /* 12-28 님 "나머지 뒷면 삭제": 스샷의 3개만 */
 {n:"한밤 보랏빛",d:"보라·은빛 달과 별",p:2000,img:"/assets/backs/hanbam.webp",b:"new"},
 {n:"은하 나비",d:"보랏빛 은하와 달 나비",p:2000,img:"/assets/backs/galaxymoth.webp",b:"new"},
 {n:"첫 번째 달의 축제",d:"분홍 리본과 장미, 보름달",p:2000,img:"/assets/backs/firstmoon.webp",b:"new"}
];
function badge(b){return b?'<span class="badge '+b+'">'+(b==="new"?"NEW":"인기")+'</span>':""}
function dalp(n){return '<span class="p">달파편 '+n+'개</span>'} /* 12-28 님 "테두리 뒷면 달파편 20개로" */
function price(p){return '<span class="p">'+(p?won(p):"기본 제공")+'</span>'} function soonP(){return '<span class="p">Coming soon</span>'} /* 01-02 님 "가격도 전부 커밍순으로" */
function packSVG(k){var s=backSVG({k:k,a:"transparent",b:"transparent",c:"#fff"});return s.replace(/<rect[^>]*url\(#[^)]*\)"\/>/g,"").replace(/<rect x="(7|11)"[^>]*\/>/g,"")}
var H={
 pack:HB_DECKS.list.map(function(d){return '<a class="it" data-f="pack" href="/deck-'+d.id+'.html"><span class="ph">'+(d.isNew?badge("new"):"")+'<span class="dk-one"><img src="'+d.dir+'back.webp" alt="" loading="lazy"></span></span><span class="t"><span class="k">덱 · 78장 + 뒷면</span><span class="n">'+d.name+' 덱</span><span class="d">'+d.desc+', 78장 전체 보기</span>'+(d.base?price(0):soonP())+'</span></a>'}).join("")+packs.map(function(x){return '<a class="it" data-f="pack" href="#shop"><span class="ph" style="background:linear-gradient(180deg,#fff,#f2edf9)">'+badge(x.b)+'<span class="pack" style="background:'+x.g+'">'+packSVG(x.ic)+'<span class="cnt">'+x.cnt+'</span><span class="lbl"><small>CARD PACK</small>'+x.n.replace(" 팩","")+'</span></span></span><span class="t"><span class="k">카드팩 · '+x.cnt+'</span><span class="n">'+x.n+'</span><span class="d">'+x.d+'</span>'+price(x.p)+'</span></a>'}).join(""),
 frame:frames.map(function(x){return '<a class="it" data-f="frame" href="#shop"><span class="ph" style="background:linear-gradient(180deg,#fff,#f3f3f3)">'+badge(x.b)+''+(x.fimg?'<span class="frame" style="padding:0;aspect-ratio:2/3;background:#2a1750;overflow:hidden"><img src="'+DK+x.c+'.webp" alt="" loading="lazy" style="position:absolute;left:5%;top:4%;width:90%;height:92%;border-radius:4px"><img src="'+x.fimg+'" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:fill;border-radius:0"></span>':'<span class="frame" style="'+x.css+'"><img src="'+C+x.c+'.webp" alt="" loading="lazy"></span>')+'</span><span class="t"><span class="k">테두리</span><span class="n">'+x.n+'</span><span class="d">'+x.d+'</span>'+dalp(20)+'</span></a>'}).join(""),
 back:backs.map(function(x){return '<a class="it" data-f="back" href="#shop"><span class="ph" style="background:linear-gradient(180deg,#fff,#efeff3);perspective:600px">'+badge(x.b)+'<span class="cback">'+(x.img?'<img src="'+x.img+'" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">':backSVG(x.o))+'</span></span><span class="t"><span class="k">카드 뒷면</span><span class="n">'+x.n+'</span><span class="d">'+x.d+'</span>'+dalp(20)+'</span></a>'}).join("")
};
var T={pack:["카드팩","새 카드 묶음"],frame:["테두리","카드 바깥 틀"],back:["카드 뒷면","섞을 때 보이는 면"]};
var G=document.getElementById("groups");
var AR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 5l-7 7 7 7"/></svg>',AR2='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 5l7 7-7 7"/></svg>';
G.innerHTML=["pack"].map(function(k){return '<div class="group" id="g-'+k+'"><div class="sec-h"><h3>'+T[k][0]+'</h3><div class="arrows"><a href="#g-'+k+'">전체 보기</a><button class="arrow" type="button" data-r="r-'+k+'" data-d="-1" aria-label="이전">'+AR+'</button><button class="arrow" type="button" data-r="r-'+k+'" data-d="1" aria-label="다음">'+AR2+'</button></div></div><div class="rail" id="r-'+k+'">'+H[k]+'</div></div>'}).join("")+'<details class="group more" id="g-frame"><summary><span>꾸미기 더 보기<small>테두리 '+frames.length+' · 카드 뒷면 '+backs.length+'</small></span></summary><span id="g-back"></span><div class="rail" id="r-more">'+H.frame+H.back+'</div></details>';
(function(){var en=document.querySelector(".gate .enter"),b=en&&en.querySelector(".gmore");if(b)b.addEventListener("click",function(){en.classList.add("tg-open");b.setAttribute("aria-expanded","true")});var op=function(){var h=location.hash;if(h==="#g-frame"||h==="#g-back"){var d=document.getElementById("g-frame");if(d)d.open=true}};addEventListener("hashchange",op);document.addEventListener("click",function(e){var a=e.target.closest('a[href="#g-frame"],a[href="#g-back"]');if(a){var d=document.getElementById("g-frame");if(d)d.open=true}},true);op()})();
G.addEventListener("click",function(e){var b=e.target.closest(".arrow");if(!b)return;var r=document.getElementById(b.dataset.r);r.scrollBy({left:r.clientWidth*.9*b.dataset.d,behavior:"smooth"})});
(function(){var N=HB_DECKS.by[HB_DECKS.newest],t=document.getElementById("tilePack"),a=t.parentNode;var h=a.querySelector("h3");if(h)h.textContent=N.name;t.innerHTML='<span class="dk-fan"><img src="'+N.dir+'t/back.webp" alt="" width="320" height="480" loading="lazy" decoding="async"><img src="'+N.dir+'t/'+N.art[0]+'.webp" alt="" width="320" height="480" loading="lazy" decoding="async"><img src="'+N.dir+'t/'+N.art[1]+'.webp" alt="" width="320" height="480" loading="lazy" decoding="async"></span>'; /* 01-02 P2 가볍게: 첫 화면 밖이라 작은 그림(t/)으로 나중에 받음 */
 /* 01-02 님 "2는 잠가": 안 산 새 덱이면 뽑기 대신 78장 구경 페이지로 */
 function own(){var o=HB_DECKS.owned(N.id),pl=a.querySelector(".pl");if(o){a.dataset.deck=N.id;a.dataset.open="today";a.setAttribute("href","#");if(pl)pl.textContent="이 덱으로 뽑기"}else{delete a.dataset.deck;a.removeAttribute("data-open");a.setAttribute("href","/deck-"+N.id+".html");if(pl)pl.textContent="78장 구경하기"}}own();addEventListener("hb:deck",own)})();
/* 12-28 테두리는 최신 3개만: 타일도 새 테두리 2개(그림 테두리 + 황금 달밤 카드) */document.getElementById("tileFrame").innerHTML='<span style="display:flex;gap:6%;width:70%;justify-content:center">'+[0,1].map(function(i){var f=frames[i];return '<span style="position:relative;display:block;width:40%;aspect-ratio:2/3;background:#2a1750;border-radius:6px;overflow:hidden'+(i?';transform:translateY(8%)':'')+'"><img loading="lazy" decoding="async" src="'+DK+f.c+'.webp" alt="" width="320" height="480" style="position:absolute;left:5%;top:4%;width:90%;height:92%;object-fit:cover;border-radius:3px"><img loading="lazy" decoding="async" src="'+f.fimg+'" alt="" width="320" height="480" style="position:absolute;inset:0;width:100%;height:100%"></span>'}).join("")+'</span>';
/* ===== 뽑기 화면 ===== */
var R$=function(id){return document.getElementById(id)};
var rit=R$("ritual"),wrap=R$("ringWrap"),ring=R$("ring3"),guide=R$("rGuide"),flash=R$("flash"),burst=R$("burst"),rev=R$("reveal");
var CARDS=(window.SITE&&SITE.cards)||[],TOP=(window.SITE&&SITE.topics)||{};
/* 달파편 리딩 (2026-12-25 v2): 리딩 고르기에서 달파편을 쓰고 넘어오면 ?reading=종류 로 바로 펼침 */
[["light","마음속 물음 하나"],["basic","밤에서 새벽까지"],["deep","일곱 별의 긴 이야기"]].forEach(function(x){TOP[x[0]]=TOP[x[0]]||{name:x[1]}});
/* 01-02 님 지시: 주소로 들어오는 홈 라우트를 한 곳에서 한 번만 고름 (중복 실행·무료 한도 이중 차감 없음).
   우선순위는 예전 코드가 실제로 돌던 순서 그대로: ① ?today=1 (아침 알림, c·r = 보여 줄 카드) ② ?open=ny (2027 신년 한 장) ③ ?reading=light|basic|deep (달파편 리딩, 메뉴에서 만든 15분 세션이 있어야 펼침) ④ ?c= (친구가 보낸 카드 선물, to·r 같이).
   예전엔 ①~③이 주소를 통째로 지워서(상태·UTM·#해시·나머지 파라미터까지) 뒤 순서는 못 봤음 → 이제는 이긴 라우트가 실제로 쓴 파라미터만 지우고 history.state·경로·안 쓴 query·#해시는 그대로 둠.
   ① today 는 c·r 을 같은 분기에서 지워서 ④ 선물로 새지 않게 함. 진 라우트의 파라미터는 주소에 남지만 이번에 실행하지 않음 */
var ROUTE=(function(){var q=new URLSearchParams(location.search),o={kind:null,drop:[]};
 if(q.get("today")==="1"){o.kind="today";o.drop=["today","c","r"];var cv=q.get("c"),rv=q.get("r");if(cv!=null&&/^\d{1,2}$/.test(cv)&&+cv<78)o.push={c:+cv,r:rv==="1"};return o}
 if(q.get("open")==="ny"){o.kind="ny";o.drop=["open"];return o}
 var rd=q.get("reading");if(rd==="light"||rd==="basic"||rd==="deep"){o.kind="reading";o.type=rd;o.drop=["reading"];return o}
 var gc=parseInt(q.get("c"),10);if(!isNaN(gc)&&gc>=0&&gc<78){o.kind="gift";o.c=gc;o.to=q.get("to");o.r=q.get("r")==="1";o.drop=["c","to","r"]}
 return o})(),ROUTE_DONE=false;
/* 쓴 파라미터만 지움: 원래 주소 글자(인코딩)를 그대로 두고 그 키만 뺌. history.state·#해시 유지, 기록은 새로 안 쌓음(뒤로 가기 그대로) */
function routeDrop(keys){try{var raw=location.search.replace(/^\?/,"");if(!raw)return;var keep=raw.split("&").filter(function(seg){if(!seg)return false;var k=seg.split("=")[0];try{k=decodeURIComponent(k.replace(/\+/g," "))}catch(_){}return keys.indexOf(k)<0});history.replaceState(history.state,"",location.pathname+(keep.length?"?"+keep.join("&"):"")+location.hash)}catch(_){}}
/* 라우트 실행은 한 번뿐 (dive 안의 diving·무료 한도 검사는 그대로) */
function routeGo(tp,ms){if(ROUTE_DONE)return;ROUTE_DONE=true;setTimeout(function(){try{dive(tp,"")}catch(_){}},ms)}
/* 12-30 아침 7시 알림: 오늘의 한 장을 바로 열고, 알림에 보여 준 그 카드가 나오게 (하루 무료 1번 규칙은 그대로) */
if(ROUTE.kind==="today"){if(ROUTE.push)window.PUSHC=ROUTE.push;routeDrop(ROUTE.drop);addEventListener("load",function(){routeGo("today",450)})}
/* 12-30 님 벤치마크 지시서 1번: 2027 신년 한 장을 바로 (오늘의 무료 한 장과 같은 하루 1번) */
if(ROUTE.kind==="ny"){routeDrop(ROUTE.drop);addEventListener("load",function(){routeGo("ny",450)})}
/* 달파편 리딩 (2026-12-25 v2): 메뉴에서 달파편을 쓰고 넘어오면 ?reading=종류 로 바로 펼침 (세션 15분 안 + 종류가 같을 때만) */
var RD=null;(function(){var rdOff=function(){document.documentElement.classList.remove("rd-go")};if(ROUTE.kind!=="reading"){setTimeout(rdOff,0);return}try{var p=JSON.parse(sessionStorage.getItem("mt.reading")||"null");if(p&&p.type===ROUTE.type&&Date.now()-p.ts<15*60000){RD=p;var q=sessionStorage.getItem("mt.sit");if(q&&q!=="today"&&TOP[q]&&TOP[q].up)RD.sit=q}sessionStorage.removeItem("mt.sit")}catch(_){}routeDrop(ROUTE.drop);if(RD)routeGo(RD.type,350);setTimeout(rdOff,RD?4000:0)})();
var SPREAD={basic:["지나온 밤","지금의 달","다가올 새벽"],deep:["지나온 밤","지금의 달","다가올 새벽","조언","숨은 변수","걸림돌","최종 흐름"]};
/* 78장 풀이 (대표님 파일 2026-12-25): readings78.json, 사이트 카드 번호 순서. 뽑기 들어갈 때 미리 받아 둠 */
/* 통합 리딩 (대표님 파일 2026-12-25): integrated78.json = 카드별 [지나온·지금·다가올] 한 줄 + 분위기 7 + 달 마무리 5 + 7장 연결 5 */
/* 12-28 님 "적용해": 3장·7장 새 풀이(talk.js + talk-data.json, 카드 설명 없이 질문자 이야기로). 엔진과 같이 받아 둠 → 둘 다 와야 ENG가 켜짐(풀이가 옛것→새것으로 바뀌는 일 없음) */
/* 12-31 님 "1장도 넣어": 1장 결과에 카드마다 테마별 문장(78장 × 오늘·2027 신년·연애·돈·일·관계 × 정·역). 페이지 열 때 미리 받아 둠, 없으면 예전 한 줄 */
var TH1=null,TH1p=0;function th1Load(){if(TH1p)return;TH1p=1;try{fetch("/theme1.json?v=1").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){if(d&&d["0"]&&d["77"])TH1=d}).catch(function(){})}catch(_){}}
function th1(i,rv,k){var e=TH1&&k&&TH1[i];e=e&&e[rv?"r":"u"];return (e&&e[k])||""}
var TALK=null,TALKp=null;function talkLoad(){if(!TALKp)TALKp=fetch("/talk-data.json?v=4").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){if(d&&d["0"]&&d["77"])TALK=d;return TALK}).catch(function(){return null});return TALKp}
var ENG=null,ENGp=null;function engLoad(){if(!ENGp)ENGp=fetch("/tarot-v2-engine-78.json?v=8").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){return talkLoad().then(function(){return d},function(){return d})}).then(function(d){if(d&&d.meta&&d.meta.schema==="hanbam-tarot-engine-v2"&&d.cards&&d.card_order&&d.card_order.length===78)ENG=d;return ENG}).catch(function(){ENGp=null;return null});return ENGp}
var INT=null,INTp=null;function intLoad(){engLoad();if(!INTp)INTp=fetch("/integrated78.json?v=1").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){if(d&&d.c&&d.c.length===78)INT=d;return INT}).catch(function(){INTp=null;return null});return INTp}
var INTMEM=null;
/* 12-28 통합 리딩 글을 기록에도 남김 → 지나온 밤의 기록에서 그때 리딩 그대로 다시 보기 */
/* 12-28 님 지시서: 통합 리딩은 HTML 대신 순수 글(text, 2,500자까지)·한 줄 답(lead)·카드별 한 줄(cardLines)로 저장 → 기록 1건 몇 KB. 한 번만(INTSAVED) */
function intHTML(sp){var h=intHTML0(sp);if(h&&curRec&&curRec!==INTSAVED&&window.TarotStore&&TarotStore.patch){INTSAVED=curRec;try{var o=(INTMEM&&INTMEM.h===h&&INTMEM.o)||null,tx=(o&&o.text)||TarotStore.plain(h.replace(/<small>[^<]*<\/small>/,"")),ld=(o&&o.leadLine)||((String(tx).split(/\n/)[0].match(/^[^.!?]*[.!?]+/)||[String(tx).split(/\n/)[0]])[0]);TarotStore.patch(curRec,{text:tx,lead:ld,cardLines:(o&&o.cardLines)||null})}catch(_){}}return h}
function talkTopic(){return (curPaid&&curPaid.sit)||"today"}
function talkKw(x){var L={love:"L",relation:"L",money:"W",work:"W",today:"D"}[talkTopic()]||"D",e=TALK&&TALK[x.c]&&TALK[x.c][x.rev?"r":"u"]&&TALK[x.c][x.rev?"r":"u"][L];return e?(e[4]||String(e[1]).trim().split(/\s+/).pop()):""}
var TKCOL=["#9fb4ff","#f3dc9a","#ffb48a","#9fe6b8","#d6adff","#ff94a6","#ffe07a"];
function talkHTML(sp){if(!(window.HBTalk&&TALK&&(sp.length===3||sp.length===7)))return null;var _tp=talkTopic(),_k="tk"+sp.length+":"+_tp+":"+sp.map(function(x){return x.c+(x.rev?"r":"")}).join(",");if(INTMEM&&INTMEM.k===_k){window.__HBSevenOut=INTMEM.o||null;return INTMEM.h}
 var o=HBTalk.assemble(TALK,sp.map(function(x){return {i:x.c,reversed:!!x.rev}}),{seed:Math.floor(Math.random()*1e9),topic:_tp});if(!o||!o.segs)return null;
 var ar=(1/DAR()).toFixed(4),row='<div class="tk-row n'+sp.length+'"><div class="tk-bz"></div>'+sp.map(function(x,k){return '<figure data-k="'+k+'" data-kw="'+esc(talkKw(x))+'" style="--c:'+TKCOL[k]+'"><div class="tk-cw"><img src="'+FRONT(x.c)+'" alt="'+esc(x.p||"")+'" decoding="async" style="aspect-ratio:'+ar+'"'+(x.rev?' class="rev"':'')+'><figcaption>'+esc(x.p||"")+(x.rev?' <small>거꾸로</small>':'')+'</figcaption></div></figure>'}).join("")+'</div>';
 var last=o.segs.length-1,tint=function(h,cs){cs.forEach(function(k){var P=o.parts[k],an=P.s?h.indexOf(esc(String(P.s).slice(0,6))):-1;if(an<0)an=0;var en=an+esc(String(P.s||"")).length+40;(o.kw&&o.kw[k]||[P.k,P.k2]).forEach(function(w){var ph=esc(w||""),at=ph?h.indexOf(ph,an):-1;if(at>=0&&at<en&&h.slice(0,at).split("<").length===h.slice(0,at).split(">").length)h=h.slice(0,at)+'<b class="tk-ph" data-k="'+k+'" style="color:'+TKCOL[k]+'">'+ph+'</b>'+h.slice(at+ph.length)})});return h};
 var segs=o.segs.map(function(g,i){var h;if(i===0)h='<strong class="tk-lead">'+tint(esc(g.text),g.cards)+'</strong>';else if(i===last&&o.endBold&&g.text.lastIndexOf(o.endBold)>=0){var at=g.text.lastIndexOf(o.endBold);h=tint(esc(g.text.slice(0,at)),g.cards)+'<strong class="tk-end">'+tint(esc(o.endBold),g.cards)+'</strong>'}else h=tint(esc(g.text),g.cards);
  var gr=g.cards.length>1?"linear-gradient("+g.cards.map(function(k){return TKCOL[k]}).join(",")+")":TKCOL[g.cards[0]];return '<p class="tk-seg'+(i===0?' on':'')+'" data-i="'+i+'" data-c="'+g.cards.join(",")+'" style="--g:'+gr+'">'+h+'</p>'}).join("");
 var _h='<div class="rv-int tk" id="rvInt"><small>통합 리딩</small><div class="tk-wrap"><i class="tk-sen"></i><div class="tk-board">'+row+'</div><div class="tk-txt">'+segs+'</div></div></div>';
 o.highlightKeywords=o.segs[0].cards.map(function(k){return talkKw(sp[k])}).filter(Boolean);INTMEM={k:_k,h:_h,o:o};window.__HBSevenOut=o;return _h}
/* 12-28 님 "말풍선 라인 상단 고정 / 읽어주기는 카드 설명 없이 바로 리딩 / 목소리 속도에 맞춰 천천히 올라가게":
   폰(위 카드 + 아래 풀이)에서 새 풀이 카드판이 풀이 칸 맨 위에 닿으면 큰 카드를 숨기고 풀이 칸을 화면 전체로 넓힘(카드판은 화면 맨 위 고정).
   넓힐 때 스크롤 위치를 같은 만큼 빼서 글자는 그 자리 그대로(튀지 않음). 다시 40px 넘게 올리면 원래대로. */
function tkFullInit(ri,po){if(!po||ri.__tkFull)return;var sen=ri.querySelector(".tk-sen");if(!sen)return;var on=false;
 function ok(){return rit.classList.contains("split-m")&&po.classList.contains("split")&&!po.classList.contains("side")}
 function set(v){if(v===on)return;if(v){var d=po.getBoundingClientRect().top;po.__tkD=d;cancelAnimationFrame(po.__tkA);rit.classList.add("tk-full");document.documentElement.classList.add("tk-fullm");po.scrollTop=Math.max(0,po.scrollTop-d)}else{var d2=po.__tkD||0;cancelAnimationFrame(po.__tkA);rit.classList.remove("tk-full");document.documentElement.classList.remove("tk-fullm");po.scrollTop=po.scrollTop+d2}on=v}
 function chk(){if(!ri.isConnected){po.removeEventListener("scroll",chk);set(false);return}if(!ok()){set(false);return}var y=sen.getBoundingClientRect().top;if(!on){if(y<=po.getBoundingClientRect().top+1)set(true)}else if(!ri.__tkHold&&y>(po.__tkD||0)+40)set(false)}
 po.addEventListener("scroll",chk,{passive:true});ri.__tkFull=function(v){if(ok())set(v)};ri.__tkOn=function(){return on}}
function tkTtsText(ri){var sg=[].slice.call(ri.querySelectorAll(".tk-seg")),tx=sg.map(function(p){return p.textContent.replace(/\s+/g," ").trim()});
 ri.__tkCnt=tx.map(function(t){try{return Math.max(1,HBTts._split(t).length)}catch(_){return 1}});return tx.join("\n\n")}
function tkScroll(po,to,ms){cancelAnimationFrame(po.__tkA);var fr=po.scrollTop,t0=performance.now();to=Math.max(0,to);(function f(n){var p=Math.min(1,(n-t0)/ms),e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;po.scrollTop=fr+(to-fr)*e;if(p<1)po.__tkA=requestAnimationFrame(f)})(t0)}
function tkTtsSync(ri,po,st,i){var c=ri.__tkCtl;if(!c)return;if(st!=="play"){if(st!=="pause"){c.lock(false);ri.__tkHold=false}return}c.lock(true);ri.__tkHold=true;
 var cnt=ri.__tkCnt||[],k=0,acc=0,n=i-1;for(;k<cnt.length;k++){if(n<acc+cnt[k])break;acc+=cnt[k]}if(k>=cnt.length)k=cnt.length-1;var fr=cnt[k]>1?(n-acc)/cnt[k]:0;
 if(ri.__tkFull&&!ri.__tkOn())ri.__tkFull(true);c.show(k);if(!po)return;
 requestAnimationFrame(function(){var sg=c.segs[k],bd=c.board;if(!sg)return;var pr=po.getBoundingClientRect(),top=sg.getBoundingClientRect().top-pr.top+po.scrollTop,bh=bd?bd.offsetHeight:0,room=po.clientHeight-bh-24,extra=Math.max(0,sg.offsetHeight-room*.6);
  tkScroll(po,top-bh-14+extra*fr,1400)})}
function intHTML0(sp){try{var _t=talkHTML(sp);if(_t)return _t}catch(_){}if(window.HBTarotV2&&ENG){try{var _tp=(curPaid&&curPaid.sit)||"today";var _k=sp.length+":"+_tp+":"+sp.map(function(x){return x.c+(x.rev?"r":"")}).join(",");if(INTMEM&&INTMEM.k===_k){window.__HBSevenOut=INTMEM.o||null;return INTMEM.h;}var _cs=sp.map(function(x){return {name:ENG.card_order[x.c],reversed:!!x.rev}});var _o=null;if(sp.length===7&&window.HBSeven){try{_o=window.HBSeven.assemble(ENG,_cs,{seed:Math.floor(Math.random()*1e9),topic:_tp})}catch(_){_o=null}}if(!_o)_o=window.HBTarotV2.assemble(ENG,_cs,{seed:Math.floor(Math.random()*1e9)});if(_o&&_o.html){var _cl="";if(_o.cardLines&&_o.cardLines.length){_cl='<div class="rv-cl-l"><b>뽑힌 7장 한 줄 역할</b><ol>'+_o.cardLines.map(function(s){return "<li>"+esc(s)+"</li>"}).join("")+"</ol></div>"}var _h='<div class="rv-int" id="rvInt"><small>통합 리딩</small>'+String(_o.html).replace(/<h4 class="rv-h">[^<]*\d\s*장[^<]*<\/h4>/g,'<i class="rv-gap"></i>').replace(/^(<i class="rv-gap"><\/i>)+/,"")+_cl+"</div>";INTMEM={k:_k,h:_h,o:_o};window.__HBSevenOut=_o;return _h}}catch(_){}}
 if(!INT)return "";var n=sp.length,pos={},maj=0,rv=0,su={wand:0,cup:0,sword:0,pentacle:0},SU=["wand","cup","sword","pentacle"];
 sp.forEach(function(x){pos[x.p]=x;var c=x.c;if(c<22)maj++;else su[SU[c<62?Math.floor((c-22)/10):Math.floor((c-62)/4)]]++;if(x.rev)rv++});
 var t=[["지나온 밤",0],["지금의 달",1],["다가올 새벽",2]].map(function(q){var x=pos[q[0]];return x&&INT.c[x.c]?INT.c[x.c][q[1]]:""}).filter(Boolean).join(" ");
 var link="";if(pos["조언"]&&pos["걸림돌"]&&pos["최종 흐름"]&&INT.links&&INT.links.length){var nm=function(x){return (CARDS[x.c]||{}).n||""},seed=sp.reduce(function(a,x){return a+x.c},0);link=INT.links[seed%INT.links.length].replace(/\{조언카드\}/g,nm(pos["조언"])).replace(/\{걸림돌카드\}/g,nm(pos["걸림돌"])).replace(/\{최종카드\}/g,nm(pos["최종 흐름"]))}
 var mk;if(maj>=(n>=7?4:2))mk="major";else{var best=0,who=[];SU.forEach(function(k){if(su[k]>best){best=su[k];who=[k]}else if(su[k]===best&&best>0)who.push(k)});mk=who.length===1?who[0]:"mixed"}
 var md=INT.mood[mk]||"";if(rv>0&&rv*2>=n)md+=" "+INT.mood.reversed;var cl=INT.close[moonIdx()]||"";
 return '<div class="rv-int" id="rvInt"><small>통합 리딩</small><p>'+esc(t)+'</p>'+(link?'<p>'+esc(link)+'</p>':'')+'<p>'+esc(md)+'</p>'+(cl?'<p class="rv-cl">'+esc(cl)+'</p>':'')+'</div>'}
var R78=null,R78p=null,PH5=["그믐","초승","상현","차오름","보름"];function r78(){intLoad();if(!R78p)R78p=fetch("/readings78.json?v=1").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){if(Array.isArray(d)&&d.length===78)R78=d;return R78}).catch(function(){R78p=null;return null});return R78p}
function moonIdx(){try{if(window.DalStore){var s=DalStore.stage(DalStore.state().cells);return Math.min(4,DalStore.TIER[Math.max(0,s.idx)])}}catch(_){}return 0}
function moonName(){try{if(window.DalStore)return DalStore.stage(DalStore.state().cells).name}catch(_){}return PH5[moonIdx()]}
/* 달 10단계 → 달 차오름 그림(f00~f11) 장 번호. index.html·shell.js·moon.html 같은 표 */
var MOON_FILL=[0,2,4,5,6,7,8,9,10,11];
var curSpread=[],curPaid=null,curSeen=false,curRec=null,INTSAVED=null;
/* 3장·7장: 한 장씩 끝까지 당기면 아래 자리 칸으로 날아가고, 마지막 장을 당긴 뒤에 워프 */
var picks=[];function needN(){return (RD&&RD.type===topic&&!friend&&SPREAD[RD.type])?SPREAD[RD.type].length:1}
function setTray(){var t=R$("rTray");if(t)t.remove();picks=[];var n=needN();if(n<2)return;var P=SPREAD[RD.type];t=document.createElement("div");t.className="r-tray"+(n>5?" n7":"");t.id="rTray";t.setAttribute("aria-label","고른 카드 자리");
 t.innerHTML=P.map(function(p,k){return '<div class="ts"><i></i><small>'+esc(p)+'</small></div>'}).join("");rit.appendChild(t);
 R$("rGuide").innerHTML="카드 <b>"+n+"장</b>을 한 장씩 <b>아래로</b> 당겨 봐<small>첫 자리: "+esc(P[0])+"</small>"}
function spreadFor(type,first){var pos=SPREAD[type];if(!pos)return[];var used={},out=[],fi=Math.max(0,pos.indexOf("지금의 달"));used[first]=1;for(var i=0;i<pos.length;i++){var c;if(i===fi)c=first;else{do{c=Math.floor(Math.random()*78)}while(used[c]);used[c]=1}out.push({p:pos[i],c:c,rev:REV&&i!==fi&&Math.random()<.3})}return out}
function dMoon(f,sz){var r=17,d=2*r*f,id="dm"+Math.random().toString(36).slice(2,7);return '<svg class="moon" width="'+sz+'" height="'+sz+'" viewBox="0 0 40 40" aria-hidden="true"><defs><mask id="'+id+'"><rect width="40" height="40" fill="#fff"/>'+(f<1?'<circle cx="'+(20-d)+'" cy="20" r="'+r+'" fill="#000"/>':'')+'</mask></defs><circle cx="20" cy="20" r="'+r+'" fill="#3e2f5a"/><circle cx="20" cy="20" r="'+r+'" fill="#ece7f6" mask="url(#'+id+')"/></svg>'}
/* 달파편을 써서 달이 차오르는 순간: 달 차오르는 그림을 지금 단계까지 한 번 재생하고 사라짐 */
function fillFx(){if(still||!window.DalStore)return;var st=DalStore.state(),idx=DalStore.stage(st.cells).idx,stop=MOON_FILL[Math.max(0,Math.min(MOON_FILL.length-1,idx))];if(st.cycle>0)stop=11;
 var U=function(i){return "/moon-life/fill/f"+(i<10?"0":"")+i+".webp"},im=document.createElement("img");im.className="fillfx";im.alt="";
 var L=[];for(var k=0;k<=stop;k++)L.push(U(k));
 /* 깜박임: 프레임을 받기 전에 넘기면 빈 칸이 번쩍였음 → 전부 받은 뒤 시작 */
 preImg(L,function(){im.src=U(0);document.body.appendChild(im);var i=0;(function step(){im.src=U(i);if(i<stop){i++;setTimeout(step,130)}else{setTimeout(function(){im.classList.add("out")},900);setTimeout(function(){im.remove()},1600)}})()})}
function dToast(t,f){var d=document.createElement("div");d.className="dtoast";d.innerHTML=dMoon(f==null?.3:f,22)+"<span>"+esc(t)+"</span>";document.body.appendChild(d);requestAnimationFrame(function(){d.classList.add("on")});setTimeout(function(){d.classList.remove("on");setTimeout(function(){d.remove()},400)},2800)}
var RB=null,RBbusy=0;function bakeBack(){var d=Math.min(2,devicePixelRatio||1),w=Math.round(G.cw*d),h=Math.round(G.ch*d);if(!w||!h||(RB&&RB.w===w)||RBbusy===w)return;RBbusy=w;var im=new Image();im.onload=function(){try{var c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);c.toBlob(function(b){RBbusy=0;if(!b)return;if(RB)URL.revokeObjectURL(RB.u);RB={w:w,u:URL.createObjectURL(b)};if(!ISPK())els.forEach(function(e){e.style.backgroundImage="url('"+RB.u+"')"})},"image/png")}catch(_){RBbusy=0}};im.onerror=function(){RBbusy=0};im.src=backURL.slice(5,-2)}
var N=78,backURL="url('data:image/svg+xml,"+encodeURIComponent(backHD()).replace(/'/g,"%27")+"')";
/* 12-29 님 "뽑기에 역방향 온오프 추가 디폴트는 오프": 뽑기 화면 위 스위치, 기기에 기억(mtRev). 켜면 3장·7장 첫 장 외 카드와 1장이 30% 확률로 역방향. */
var REV=/[?&]rev=1(&|$)/.test(location.search)||(function(){try{return localStorage.getItem("mtRev")==="1"}catch(_){return false}})();
function rvBtnSet(){var b=document.getElementById("rRv");if(!b)return;b.setAttribute("aria-pressed",REV?"true":"false");b.querySelector("b").textContent=REV?"켬":"끔"}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("#rRv");if(!b)return;REV=!REV;try{localStorage.setItem("mtRev",REV?"1":"0")}catch(_){}rvBtnSet()});
document.addEventListener("DOMContentLoaded",rvBtnSet);rvBtnSet();
/* 배경: 전반·후반은 밤하늘 4장 중 무작위(서로 다르게), 카드를 뽑는 순간엔 별 궤적 2장 중 무작위 */
var START="",FINALE=""; /* 12-28: 사진 배경 없앰, 코드로 그린 우주 공간(.rbg.space) */
var SKY=[1,2,3,4].map(function(n){return "/assets/skyhd/sky"+n+".webp"}),TRAIL=["/assets/skyhd/trail1.webp","/assets/skyhd/trail2.webp"],bgA=0,bgB=1,bgL=0;
function pickSky(not){var i;do{i=Math.random()*SKY.length|0}while(i===not);return i}
var preS=false;function preSky(){bgA=pickSky(-1);bgB=pickSky(bgA);preS=true;}
function setBg(url,cls){rit.dataset.scene=cls||"" /* 12-28: 배경은 그대로, 장면 표시만 */}
var PACK=(location.search.match(/[?&]pack=(classic|fancy)/)||[])[1]||"fancy"; /* 카드팩: 1 클래식 / 2 화려(기본) */ /* 역방향 옵션: 기본 꺼짐 (정방향만). ?rev=1 로만 켬 */
var friend="",els=[],deck=[],G={},sel=-1,hov=-1,phase="idle",topic="today",ritSky=Sky(R$("rsky"),2600,true),runId=0,drag=false,liftOn=false;
var X=new Float32Array(N),Y=new Float32Array(N),A=new Float32Array(N),S=new Float32Array(N).fill(1),O=new Float32Array(N).fill(1),lift=new Float32Array(N),ltg=new Float32Array(N);
/* 달 시계 무브먼트: 코드로 그린 그림 (사진·상표 없음). 톱니는 바퀴 회전(--rot)에 맞춰 돌고, 밸런스는 혼자 흔들려
   ▣ 대표님 달 시계 원판 4장 (2026-12-25 받음, 배경 따서 webp로):
     /assets/clock/stage1.webp  그믐·초승달·눈썹달 (달 아직 작을 때)
     /assets/clock/stage2.webp  상현달·부푼달
     /assets/clock/stage3.webp  차오름·너른달·환한달
     /assets/clock/stage4.webp  가득달·보름달 (해·달 반반, 12-25 01:56 새 그림으로 교체)
     바꿀 때: 정사각 640×640 webp, 원판 중심이 그림 정중앙, 바깥은 투명. 파일 이름만 맞추면 돼.
     그림을 못 불러오면 코드로 그린 톱니가 대신 나와. */
var CLOCK_IMG=true,CLOCK_FILE=["stage1","stage1","stage1","stage2","stage2","stage3","stage3","stage3","stage4","stage4"]; /* 10단계별 원판 그림 */
function moonMovement(code){
 var sidx=window.DalStore?DalStore.stage(DalStore.state().cells).idx:0,stf=CLOCK_FILE[Math.max(0,sidx)],gn=0,useImg=CLOCK_IMG&&!code;
 function f(n){return n.toFixed(2)}
 function gp(r,n,d){var p="",s=Math.PI*2/n;for(var i=0;i<n;i++){var a=i*s;[[a,r-d],[a+s*.18,r],[a+s*.48,r],[a+s*.66,r-d]].forEach(function(q,j){p+=(i+j?"L":"M")+f(Math.cos(q[0])*q[1])+" "+f(Math.sin(q[0])*q[1])})}return p+"Z"}
 function gear(x,y,r,n,k,fill){gn++;var sp="";for(var i=0;i<5;i++){var a=i*Math.PI*2/5,b=a+.5;sp+='<path d="M'+f(Math.cos(a)*r*.22)+' '+f(Math.sin(a)*r*.22)+'Q'+f(Math.cos(b)*r*.55)+' '+f(Math.sin(b)*r*.55)+' '+f(Math.cos(a+.9)*r*.76)+' '+f(Math.sin(a+.9)*r*.76)+'" stroke="'+fill+'" stroke-width="'+f(r*.12)+'" fill="none" stroke-linecap="round"/>'}
  return '<g transform="translate('+x+' '+y+')"><g class="spin" style="--k:'+k+'"><path d="'+gp(r,n,r*.09+1)+'" fill="'+fill+'" stroke="#3a2a12" stroke-width=".35"/><circle r="'+f(r*.78)+'" fill="#1f103c"/><circle r="'+f(r*.78)+'" fill="none" stroke="#ede4ff" stroke-opacity=".18" stroke-width=".4"/>'+sp+'<circle r="'+f(r*.26)+'" fill="'+fill+'"/><circle r="'+f(r*.12)+'" fill="url(#mvJw)"/></g></g>'}
 function jewel(x,y,r){return '<g transform="translate('+x+' '+y+')"><circle class="jg" r="'+f(r*2.4)+'" fill="#b774ff" opacity=".35" filter="url(#mvBl)"/><circle r="'+r+'" fill="url(#mvJw)"/><circle cx="'+f(-r*.35)+'" cy="'+f(-r*.35)+'" r="'+f(r*.3)+'" fill="#fff" opacity=".8"/></g>'}
 function screw(x,y,a){return '<g transform="translate('+x+' '+y+') rotate('+a+')"><circle r="3.2" fill="url(#mvSil)" stroke="#6a5f83" stroke-width=".4"/><path d="M-2.4 0H2.4" stroke="#68598a" stroke-width=".9"/></g>'}
 var ros="",con="",tk="",st="",hs="";
 for(var i=0;i<40;i++){var a=i*Math.PI/20;ros+='<circle cx="'+f(Math.cos(a)*30)+'" cy="'+f(Math.sin(a)*30)+'" r="30"/>'}
 for(var r=64;r<=90;r+=2.2)con+='<circle r="'+f(r)+'"/>';
 for(i=0;i<60;i++){var a2=i*Math.PI/30,r1=i%5?89:85.5;tk+='<path d="M'+f(Math.cos(a2)*r1)+' '+f(Math.sin(a2)*r1)+'L'+f(Math.cos(a2)*92.5)+' '+f(Math.sin(a2)*92.5)+'"/>'}
 [[-70,-52,1.4],[66,-58,1],[78,30,1.3],[-80,24,1],[-20,-82,1.1],[24,80,1.2],[-56,70,.9],[8,-30,.8]].forEach(function(s){st+='<path transform="translate('+s[0]+' '+s[1]+') scale('+s[2]+')" d="M0-3.2L.7-.7 3.2 0 .7.7 0 3.2-.7.7-3.2 0-.7-.7Z" fill="#f3e6b6"/>'});
 for(var t=0,pts=[];t<=6*Math.PI;t+=.25){var rr=2.4+t*.5;pts.push(f(Math.cos(t)*rr)+" "+f(Math.sin(t)*rr))}hs='<path d="M'+pts.join("L")+'" fill="none" stroke="#ede5fc" stroke-width=".45" opacity=".85"/>';
 var ph=[[0,-76,1],[76,0,.5],[0,76,0],[-76,0,.22]].map(function(p){var d=2*6*p[2];return '<g transform="translate('+p[0]+' '+p[1]+')"><circle r="6" fill="#3e2f5a" stroke="#d7caf0" stroke-opacity=".5" stroke-width=".4"/>'+(p[2]>0?'<circle r="6" fill="url(#mvSil)" mask="url(#mvM'+p[2]+')"/>':'')+'</g>'+(p[2]>0&&p[2]<1?'':'')}).join("");
 var masks=[.5,.22].map(function(v){return '<mask id="mvM'+v+'"><rect x="-7" y="-7" width="14" height="14" fill="#fff"/><circle cx="'+f(-12*v)+'" r="6" fill="#000"/></mask>'}).join("")+'<mask id="mvM1"><rect x="-7" y="-7" width="14" height="14" fill="#fff"/></mask>';
 return '<svg class="mv" viewBox="-100 -100 200 200" aria-hidden="true"><defs>'+
  '<radialGradient id="mvBase" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#422976"/><stop offset=".72" stop-color="#221241"/><stop offset="1" stop-color="#0e071d"/></radialGradient>'+
  '<linearGradient id="mvSil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5f0ff"/><stop offset=".5" stop-color="#b2a7ca"/><stop offset="1" stop-color="#eee8f9"/></linearGradient>'+
  '<linearGradient id="mvGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a8"/><stop offset=".5" stop-color="#c39437"/><stop offset="1" stop-color="#f3d27a"/></linearGradient>'+
  '<radialGradient id="mvJw"><stop offset="0" stop-color="#f4e5ff"/><stop offset=".45" stop-color="#b774ff"/><stop offset="1" stop-color="#5616a7"/></radialGradient>'+
  '<filter id="mvBl" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2"/></filter>'+masks+'</defs>'+
  '<circle r="99" fill="url(#mvBase)"/>'+
  '<g fill="none" stroke="#e0d4f7" stroke-opacity=".12" stroke-width=".35">'+ros+'</g>'+
  '<g fill="none" stroke="#e0d4f7" stroke-opacity=".14" stroke-width=".3">'+con+'</g>'+
  '<circle r="96.5" fill="none" stroke="url(#mvSil)" stroke-width="3"/><circle r="93.6" fill="none" stroke="#f3d27a" stroke-opacity=".55" stroke-width=".6"/>'+
  '<g stroke="#efe9fb" stroke-width=".6" opacity=".7">'+tk+'</g>'+(useImg?'':ph+st)+
  (useImg?'<image class="disc" href="/assets/clock/'+stf+'.webp?v=2" x="-91" y="-91" width="182" height="182" onerror="var h=this.closest(\'.r-hub\');if(h)h.innerHTML=moonMovement(true)"/><circle r="91" fill="none" stroke="#f3d27a" stroke-opacity=".35" stroke-width=".8"/></svg>':(
  gear(-50,24,24,30,-2.2,"url(#mvGold)")+gear(34,40,16,22,3.3,"url(#mvSil)")+gear(50,-24,12,16,-4.4,"url(#mvGold)")+gear(-8,56,9,12,5.9,"url(#mvSil)")+
  '<path d="M-74 -8C-60 -48 -20 -66 22 -62C10 -52 -2 -46 -14 -34C-30 -30 -48 -22 -60 -2Z" fill="url(#mvSil)" opacity=".92" stroke="#f3d27a" stroke-opacity=".6" stroke-width=".5"/>'+
  '<path d="M18 62C40 60 62 44 70 18C60 26 50 30 40 30C34 44 28 54 18 62Z" fill="url(#mvSil)" opacity=".9" stroke="#f3d27a" stroke-opacity=".6" stroke-width=".5"/>'+
  screw(-62,-20,20)+screw(8,-58,70)+screw(58,30,-30)+screw(24,58,45)+
  '<g transform="translate(-34 -40)"><g class="bal"><circle r="16" fill="none" stroke="url(#mvGold)" stroke-width="2.4"/><circle r="16" fill="none" stroke="#3a2a12" stroke-width=".3"/>'+[0,1,2,3].map(function(i){var a=i*Math.PI/2+.4;return '<path d="M0 0L'+f(Math.cos(a)*15)+' '+f(Math.sin(a)*15)+'" stroke="url(#mvGold)" stroke-width="1.4"/>'}).join("")+hs+'<circle r="2.6" fill="url(#mvJw)"/></g></g>'+
  '<g class="rotor"><circle r="36" fill="none"/><path d="M0 -34A34 34 0 1 0 0 34A42 42 0 0 1 0 -34Z" fill="url(#mvSil)" stroke="#f3d27a" stroke-width=".7" opacity=".95"/><path d="M-6 -26A27 27 0 0 0 -6 26" fill="none" stroke="#8a7da7" stroke-width=".4" stroke-dasharray="1.2 1.6"/></g>'+
  '<circle r="17" fill="url(#mvSil)"/><circle cx="-5" cy="-4" r="3.6" fill="#9a8db3" opacity=".45"/><circle cx="6" cy="5" r="2.4" fill="#9a8db3" opacity=".4"/><circle cx="4" cy="-8" r="1.6" fill="#9a8db3" opacity=".4"/><circle r="17" fill="none" stroke="#f3d27a" stroke-opacity=".7" stroke-width=".7"/>'+
  jewel(0,0,3.2)+jewel(14,-64,2.2)+jewel(-66,-4,2.2)+jewel(62,8,2.2)+jewel(-16,66,2)+jewel(34,40,2)+jewel(50,-24,1.8)+
  '</svg>'));
}
var glow=document.createElement("div");glow.className="r-glow";ring.appendChild(glow);var hub=document.createElement("div");hub.className="r-hub";var grip=document.createElement("div");grip.className="r-grip";grip.setAttribute("role","slider");grip.tabIndex=0;grip.setAttribute("aria-label","달 시계 돌리기 (좌우 화살표)");grip.setAttribute("aria-valuemin","0");grip.setAttribute("aria-valuemax","360");grip.innerHTML="<i>‹</i><span>달 시계를 잡고 돌려</span><i>›</i>";rit.appendChild(grip);hub.innerHTML=moonMovement();ring.appendChild(hub);
for(var i=0;i<N;i++){var e=document.createElement("div");e.className="rc";e.dataset.i=i;e.setAttribute("aria-hidden","true");ring.appendChild(e);els.push(e)}
var seal=document.createElement("div");seal.className="r-seal";seal.innerHTML="<b>TAROT</b><i>78</i>";ring.appendChild(seal);
function cl1(x){return x<0?0:x>1?1:x}
function eio(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function esn(t){return -(Math.cos(Math.PI*t)-1)/2}
function geo(){var W=innerWidth,H=innerHeight,m=W<720||H/W>1.25,tall=Math.max(0,Math.min(.06,(H/W-1.95)*.15)); /* 12-28 님 "세로모드 어이없는 비율": 폭 대신 화면 비율로 판단(데스크톱 사이트 보기·넓은 폰·세로 태블릿도 폰 배치), 키 큰 폰은 부채를 조금 아래로 */G.m=m;G.W=W;G.H=H;
 G.ch=m?Math.min(H*.29,W*.56):Math.min(H*.28,W*.14);G.cw=G.ch/DAR();G.cx=W/2;G.cy=H*.4;G.step=360/N;
 /* 360도 원: 화면엔 아래쪽 약 90도만, 위쪽에 원 가운데가 살짝 보이게. 카드 바깥 끝 간격이 손가락으로 찍을 만큼 */
 G.R=m?Math.max(W*.86,N*30/(2*Math.PI)):Math.min(Math.max(W*.36,H*.5),H*.62);G.wx=W/2;G.wy=Math.min(H*.12,H*.5-G.R*.25);G.wy=H*(m?.47+tall:.56)-G.R;G.R0=Math.min(W,H)*(m?.32:.26);G.zz=G.ch*.075;
 var bgU=ISPK()?"url('"+PK()+"back-ring.webp')":(RB?"url('"+RB.u+"')":backURL);bakeBack();
 for(var i=0;i<N;i++){var s=els[i].style;s.backgroundImage=bgU;s.backgroundSize=ISPK()?"cover":"";s.width=G.cw+"px";s.height=G.ch+"px";s.left="0";s.top="0";s.setProperty("--rr",(G.cw*.065).toFixed(1)+"px")}
 var g=G.ch*2.6;glow.style.width=g+"px";glow.style.height=g+"px";
 var hr=(G.R-G.ch*.6)*2*.96;ring.style.setProperty("--vd",((G.R+G.ch*.75)*2).toFixed(0)+"px");hub.style.width=hr+"px";hub.style.height=hr+"px";hub.style.left=(-hr/2)+"px";hub.style.top=(-hr/2)+"px";var gy=Math.max(70,Math.min(G.wy+hr/2*.78,G.H*.32));grip.style.left=G.wx+"px";grip.style.top=gy+"px";
 seal.style.width=(G.cw*1.12)+"px";seal.style.height=(G.ch*.2)+"px";seal.style.fontSize=(G.ch*.07)+"px"}
function wpos(i,cx,cy,r,sp,ro){var th=(i*G.step*sp+(ro||0))*Math.PI/180;return{x:cx+r*Math.sin(th),y:cy+r*Math.cos(th),a:-(i*G.step*sp+(ro||0))}}
/* 지그재그: 한 장씩 바깥·안쪽으로 살짝 엇갈려 회전이 눈에 잘 보이게 */
function zz(i){return (i%2?-1:1)*(G.zz||0)}
function nang(a){a%=360;if(a>180)a-=360;if(a<-180)a+=360;return a}
function put(i){var t="translate3d("+(X[i]-G.cw/2).toFixed(1)+"px,"+(Y[i]-G.ch/2).toFixed(1)+"px,0) rotate("+A[i].toFixed(2)+"deg)";if(S[i]!==1)t+=" scale("+S[i].toFixed(3)+")";if(lift[i])t+=" translateY("+(-lift[i]).toFixed(1)+"px)";if(R2[i])t+=" rotate("+R2[i].toFixed(2)+"deg)";els[i].style.transform=t;els[i].style.opacity=O[i]<1?O[i].toFixed(2):""}
function tween(ms,fn,done){var id=runId,t0=performance.now();if(still)ms=1;(function f(now){if(id!==runId)return;var t=Math.min(1,(now-t0)/ms);fn(t);if(t<1)requestAnimationFrame(f);else if(done)done()})(t0)}
function later(fn,ms){var id=runId;setTimeout(function(){if(id===runId)fn()},still?1:ms)}
function flashAt(x,y){flash.style.setProperty("--fx",x+"px");flash.style.setProperty("--fy",y+"px");if(still)return;flash.animate([{opacity:0},{opacity:.35,offset:.22},{opacity:0}],{duration:1000,easing:"cubic-bezier(.3,.6,.3,1)"})}
function shock(x,y,n){if(still)return;for(var k=0;k<(n||1);k++)(function(dl){var sk=document.createElement("i");sk.className="shock";rit.appendChild(sk);sk.animate([{transform:"translate("+x+"px,"+y+"px) scale(.4)",opacity:1},{transform:"translate("+x+"px,"+y+"px) scale("+(Math.max(innerWidth,innerHeight)/40)+")",opacity:0}],{duration:900,delay:dl,easing:"cubic-bezier(.1,.6,.2,1)",fill:"forwards"}).onfinish=function(){sk.remove()}})(k*140)}
/* 1) 우주에 흩어진 78장이 한 점으로 모임 */
/* 12-28 프레임 최적화: 78장을 매 프레임 JS로 재배치(put → 78개 스타일 재계산 + 커밋)하던 집결·카드팩·펼침·올라오기를
   컴포지터 transform/opacity 애니메이션(WAAPI)으로 옮겼다. 궤적은 기존 공식 그대로(표본 키프레임) */
var CA=[];function caClear(){for(var k=0;k<CA.length;k++){try{CA[k].cancel()}catch(_){}}CA.length=0}
function caAdd(a){if(a)CA.push(a);return a}
function intro(){clearPlanet();phase="intro";ring.classList.add("anim","lay");ritSky.hold(true);seal.classList.toggle("cl",PACK==="classic");seal.innerHTML=PACK!=="classic"?"<b>TAROT</b><i>78</i>":"<b>TAROT</b><i>· 78</i>";if(CLOCK_IMG)hub.innerHTML=moonMovement();var gi=hub.querySelector("img");if(gi&&gi.decode)gi.decode().catch(function(){});ring.style.transform="";hub.classList.remove("on","used","grab");grip.classList.remove("on","used");rot=0;guide.classList.add("off");hov=-1;sel=-1;drag=false;grab=-1;lift.fill(0);ltg.fill(0);lv.fill(0);R2.fill(0);els.forEach(function(x){x.style.removeProperty("--g")});
 caClear();
 var cx=G.cx,cy=G.cy,R0=Math.max(G.W,G.H)*.75,p=[];
 for(var i=0;i<N;i++)p.push({a:Math.random()*6.283,r:R0*(.45+Math.random()*.8),d:Math.random()*650,s:.3+Math.random()*.5,t:(Math.random()*2-1)*220});
 var OFF=[0,.06,.13,.2,.28,.36,.44,.52,.6,.68,.76,.84,.92,1];
 for(var i=0;i<N;i++){var q=p[i],kf=[];
  for(var k=0;k<OFF.length;k++){var ms=OFF[k]*1700,qq=cl1((ms-q.d)/1050),e=1-Math.pow(1-qq,3),an=q.a+e*1.7,rr=q.r*(1-e),x=cx+i*.05+Math.cos(an)*rr,y=cy-i*.13+Math.sin(an)*rr;
   kf.push({offset:OFF[k],transform:"translate3d("+(x-G.cw/2).toFixed(1)+"px,"+(y-G.ch/2).toFixed(1)+"px,0) rotate("+(q.t*(1-e)).toFixed(2)+"deg) scale("+(q.s+(1-q.s)*e).toFixed(3)+")",opacity:Math.min(1,qq*4).toFixed(2)})}
  if(!still)caAdd(els[i].animate(kf,{duration:1700,easing:"linear",fill:"forwards"}));
  else{els[i].style.transform=kf[kf.length-1].transform;els[i].style.opacity=""}
 }
 later(packUp,1700)}
/* 2) 모인 카드가 번쩍하며 카드팩으로 변신 → 띠가 풀림 */
function packUp(){var cx=G.cx,cy=G.cy-N*.065,g=G.ch*1.3,sw=G.cw*1.12,sh=G.ch*.2,sb="translate("+(cx-sw/2)+"px,"+(cy-sh/2)+"px)",fz=PACK!=="classic";

 if(fz){flashAt(cx,cy);buzz(10);sparks(cx,cy);shock(cx,cy,1);
  if(!still)glow.animate([{opacity:0,transform:"translate("+(cx-g)+"px,"+(cy-g)+"px) scale(.25)"},{opacity:1,offset:.3,transform:"translate("+(cx-g)+"px,"+(cy-g)+"px) scale(1)"},{opacity:0,transform:"translate("+(cx-g)+"px,"+(cy-g)+"px) scale(1.5)"}],{duration:1100,easing:"ease-out"})}
 else buzz(6);
 var D=fz?1500:1100;
 seal.animate([{opacity:0,transform:sb+" scaleX(0)"},{opacity:1,offset:.22,transform:sb+" scaleX(1)"},{opacity:1,offset:.72,transform:sb+" scaleX(1)"},{opacity:0,transform:sb+(fz?" translateY("+(-G.ch*.55)+"px) scale(1.25)":" translateY("+(G.ch*.08)+"px)")}],{duration:still?1:D,easing:"cubic-bezier(.2,.8,.2,1)",fill:"forwards"});
 /* 카드 78장 숨쉬는 스케일(기존 S[i]=1+b): 카드마다 같은 이동값 + scale 만 바꾸는 4키프레임으로 (인라인 스타일 재계산 없음) */
 if(!still){var mf=fz?.08:.03;
  for(var i=0;i<N;i++){var bt="translate3d("+(G.cx+i*.05-G.cw/2).toFixed(1)+"px,"+(G.cy-i*.13-G.ch/2).toFixed(1)+"px,0) rotate(0deg) ";
   caAdd(els[i].animate([{transform:bt+"scale(1)",easing:"cubic-bezier(.37,0,.63,1)"},{transform:bt+"scale("+(1+mf).toFixed(3)+")",offset:.14,easing:"cubic-bezier(.37,0,.63,1)"},{transform:bt+"scale(1)",offset:.28},{transform:bt+"scale(1)"}],{duration:D,fill:"forwards"}))}}
 later(moveDeck,D)}
/* 3) 가운데서 360도로 활짝 → 4) 줌이 빠지며 아래쪽 90도만 보이게 올라감 */
var rot=0,vel=0,touched=false,spinOn=false,tickK=null,vs=[];
function moveDeck(){var cx=G.cx,cy=G.cy;
 if(still){for(var i=0;i<N;i++){X[i]=cx;Y[i]=cy;A[i]=0;S[i]=1;put(i)}rise();return}
 caClear();
 var b0="translate3d("+(cx-G.cw/2).toFixed(1)+"px,"+(cy-G.ch/2).toFixed(1)+"px,0) ";
 for(var i=0;i<N;i++){var th=i*G.step;
  caAdd(els[i].animate([{transform:b0+"rotate(0deg) translateY(0px)"},{transform:b0+"rotate("+(-th).toFixed(2)+"deg) translateY("+G.R0.toFixed(1)+"px)"}],{duration:1500,easing:"cubic-bezier(.65,0,.35,1)",fill:"forwards"}))}
 later(rise,1500)}
function rise(){var cx=G.cx,cy=G.cy;
 if(still){for(var i=0;i<N;i++){var p=wpos(i,G.wx,G.wy,G.R+zz(i),1,180);X[i]=p.x;Y[i]=p.y;A[i]=p.a;put(i)}riseDone();return}
 caClear();
 for(var i=0;i<N;i++){var th=i*G.step+180;
  caAdd(els[i].animate([{transform:"translate3d("+(cx-G.cw/2).toFixed(1)+"px,"+(cy-G.ch/2).toFixed(1)+"px,0) rotate("+(-th).toFixed(2)+"deg) translateY("+G.R0.toFixed(1)+"px)"},{transform:"translate3d("+(G.wx-G.cw/2).toFixed(1)+"px,"+(G.wy-G.ch/2).toFixed(1)+"px,0) rotate("+(-th).toFixed(2)+"deg) translateY("+(G.R+zz(i)).toFixed(1)+"px)"}],{duration:1100,easing:"cubic-bezier(.65,0,.35,1)",fill:"forwards"}))}
 later(riseDone,1100)}
function riseDone(){caClear();rot=0;vel=0;touched=false;tickK=null;wheelMode();phase="choose";hub.classList.add("on");var trS=R$("rTray");if(trS)trS.classList.add("show");ritSky.setGap(33);requestAnimationFrame(function(){ring.classList.remove("anim");guide.classList.remove("off");grip.classList.add("on");later(function(){ritSky.hold(false)},500);idleSpin()})}

function wheelMode(){for(var i=0;i<N;i++){var p=wpos(i,0,0,G.R+zz(i),1,180);X[i]=p.x;Y[i]=p.y;A[i]=p.a;S[i]=1;O[i]=1;put(i)}spin()}
var DBG=/dbg/.test(location.search)?document.body.appendChild(Object.assign(document.createElement("div"),{style:"position:fixed;left:8px;top:70px;z-index:99;color:#0f0;font:12px monospace;background:#000a;padding:4px;pointer-events:none"})):null;
function dbg(){if(!DBG)return;var t="rot="+rot.toFixed(1)+" hov="+hov;if(hov>=0){var b=els[hov].getBoundingClientRect();t+=" at "+(b.left+b.width/2|0)+","+(b.top+b.height/2|0);els.forEach(function(e){e.style.outline=""});els[hov].style.outline="4px solid red"}DBG.textContent=t}
var spinQ=false;function spin(){if(spinQ)return;spinQ=true;requestAnimationFrame(spinNow)}var hrot=-1e9;function spinNow(){spinQ=false;if(phase==="intro")return;dbg();ring.style.transform="translate3d("+G.wx.toFixed(1)+"px,"+G.wy.toFixed(1)+"px,0) rotate("+rot.toFixed(3)+"deg)";if(Math.abs(rot-hrot)>=.15){hrot=rot;hub.style.setProperty("--rot",rot.toFixed(2)+"deg");grip.setAttribute("aria-valuenow",String(Math.round(((rot%360)+360)%360)))}}
function placeFan(){wheelMode()}
function idleSpin(){var id=runId;(function f(){if(id!==runId||phase!=="choose")return;if(!touched&&!still&&!spinOn&&grab<0){rot+=.03;spin()}requestAnimationFrame(f)})()}
/* 룰렛 손맛: 카드 한 장 지날 때마다 따락 (소리 + 안드로이드 진동) */
var AC=null,lastTk=0,lastBz=0;
function audio(){if(!AC){try{var K=window.AudioContext||window.webkitAudioContext;if(K)AC=new K()}catch(_){}}if(AC&&AC.state==="suspended")try{AC.resume()}catch(_){}}
function tick(){var now=performance.now();if(now-lastTk<22)return;lastTk=now;if(AC&&AC.state==="running"){var t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type="triangle";o.frequency.setValueAtTime(2400,t);o.frequency.exponentialRampToValueAtTime(700,t+.03);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+.04);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.05)}if(now-lastBz>45){lastBz=now;buzz(3)}}
function tickCheck(){var k=Math.floor((rot+G.step/2)/G.step);if(tickK===null)tickK=k;if(k!==tickK){tickK=k;tick()}}
/* 스피너 물리: 놓은 순간 속도로 쭉 돌다가, 공기저항+마찰로 서서히 줄고, 마지막엔 카드 한 칸에 딸깍 걸려 멈춤 */
var FR=.018,DRAG=.011,VMAX=28;
function coast(){if(spinOn)return;spinOn=true;var id=runId,last=performance.now(),settle=false;(function f(now){if(id!==runId||phase!=="choose"||drag||grab>=0){spinOn=false;return}var dt=Math.max(0,Math.min(3,(now-last)/16.67));last=Math.max(last,now);
 if(!settle){var a=(FR+DRAG*Math.abs(vel))*dt;if(Math.abs(vel)<=a+.35){settle=true}else vel-=Math.sign(vel)*a}
 if(settle){var tg=Math.round(rot/G.step)*G.step,df=tg-rot;vel+=df*.06*dt;vel*=Math.pow(.8,dt);if(Math.abs(df)<.03&&Math.abs(vel)<.02){rot=tg;spin();spinOn=false;return}}
 rot+=vel*dt;spin();tickCheck();requestAnimationFrame(f)})(last)}
function open(tp,fr){document.documentElement.classList.remove("rd-go");runId++;try{if(window.HB_DECKS&&DECK!=="basic"&&!/[?&]deck=/.test(location.search)){DECK=HB_DECKS.current();HB_DECKS.used(DECK);var nx=HB_DECKS.by[HB_DECKS.current()];if(nx&&nx.id!==DECK)preImg([nx.dir+"back.webp"])}}catch(_){} /* 12-27 장착 방식(고른 덱·랜덤·로테이션): 뽑기 시작할 때 이번 덱을 정하고 다음 덱을 미리 정함 */topic=tp||"today";friend=fr||"";R$("rTopic").textContent=friend?friend+"님을 떠올리며 뽑는 중":(RD&&RD.type===topic&&RD.q?RD.q:((TOP[topic]&&TOP[topic].name)||"오늘의 카드")+(RD&&RD.type===topic&&RD.sit?" · "+TOP[RD.sit].name:""));var QH=document.documentElement;if(RD&&RD.type===topic&&RD.q&&/^#[0-9a-f]{6}$/i.test(RD.qc||"")){QH.style.setProperty("--qc",RD.qc);QH.classList.add("qd")}else{QH.style.removeProperty("--qc");QH.classList.remove("qd")}
 deck=Array.from({length:N},function(_,i){return i});for(var i=N-1;i>0;i--){var j=Math.random()*(i+1)|0,t=deck[i];deck[i]=deck[j];deck[j]=t}
 wcAll();els.forEach(function(x){x.style.visibility="";x.classList.remove("lift","pk");delete x.dataset.used});
 R$("rGuide").innerHTML=(friend?esc(friend)+"님을 떠올리면서<br>":"")+"위 달 시계를 돌리고<br>마음 가는 한 장을 <b>아래로</b> 당겨 봐<small>쭉 당기면 뽑혀</small>";
 dkUI();r78();th1Load();rit.hidden=false;if(!preS){bgA=pickSky(-1);bgB=pickSky(bgA)}preS=false;setBg(START,"start");document.body.classList.add("lock");gateSky.stop();ritSky.start();ritSky.setGap(0);geo();clearBig();setTray();intro()}
function close(){document.documentElement.classList.remove("qd");clearPlanet();runId++;caClear();rit.hidden=true;ring.classList.remove("lay","anim");ritSky.hold(false);document.body.classList.remove("lock");ritSky.stop();gateSky.start();clearBig();phase="idle"}
function burstAt(x,y){burst.style.setProperty("--bx",Math.round(x)+"px");burst.style.setProperty("--by",Math.round(y)+"px")}
function clearBig(){if(window.HBTts)try{HBTts.stop()}catch(_){}rit.classList.remove("rv-on");burst.style.removeProperty("--bx");burst.style.removeProperty("--by");var b=document.querySelector(".big");if(b)b.remove();var tr=R$("rTray");if(tr)tr.remove();rit.querySelectorAll(".tfly").forEach(function(e){e.remove()});burst.style.opacity="";var po=R$("rPost");if(po)po.remove();var pc=rit.querySelector(".p-cue");if(pc)pc.remove();rit.classList.remove("leave","split-on","split-m","int-on","int-done");document.documentElement.classList.remove("split-m","int-m");var rs=rit.querySelector(".rv-side");if(rs)rs.remove();var ifl=rit.querySelector(".int-full");if(ifl)ifl.remove();burst.classList.remove("on","major");rit.classList.remove("shake");rit.querySelectorAll(".mj-banner").forEach(function(e){e.remove()});rev.hidden=true;wrap.style.opacity="";wrap.style.transition="";wrap.style.transform="";ring.classList.remove("dim","pull")}
document.addEventListener("click",function(e){var dk=e.target.closest("[data-deck]");if(dk&&PKS[dk.dataset.deck]&&!HB_DECKS.owned(dk.dataset.deck)){e.preventDefault();location.href="/deck-"+dk.dataset.deck+".html";return}if(dk&&PKS[dk.dataset.deck]){DECK=dk.dataset.deck;HB_DECKS.choose(DECK);dkUI()}var o=e.target.closest("[data-open]");if(o){e.preventDefault();dive(o.dataset.open,"")}var f=e.target.closest("[data-focus]");if(f){setTimeout(function(){var i=document.getElementById(f.dataset.focus);i&&i.focus({preventScroll:true})},500)}});
function xOut(){var r=document.referrer||"";if(RD){location.href="/menu.html#reading";return}if(r.indexOf(location.origin+"/menu.html")===0&&history.length>1){history.back();return}close()}
R$("rX").onclick=xOut;
if(R$("rX2"))R$("rX2").onclick=xOut;
function dkUI(){var bx=rit.querySelector(".r-dk");if(bx&&!bx.querySelector("[data-dk]"))bx.insertAdjacentHTML("beforeend",HB_DECKS.list.filter(function(d){return HB_DECKS.owned(d.id)}).map(function(d){return '<button type="button" data-dk="'+d.id+'">'+d.name+'</button>'}).join(""));try{document.documentElement.style.setProperty("--dkb",'url("'+PK()+'back.webp")')}catch(_){}rit.querySelectorAll("[data-dk]").forEach(function(b){b.classList.toggle("on",b.dataset.dk===DECK);b.setAttribute("aria-pressed",b.dataset.dk===DECK)})}dkUI();

function admDk(){try{var rDkA=R$("rDk");if(rDkA&&window.DalStore&&DalStore.admin&&DalStore.admin.on())rDkA.hidden=false}catch(_){}}admDk();addEventListener("mt:admin",admDk); /* 12-30 관리자: 뽑기 화면 덱 고르기 */
var rDkEl=rit.querySelector(".r-dk");if(rDkEl)rDkEl.addEventListener("click",function(e){var b=e.target.closest("[data-dk]");if(!b||b.dataset.dk===DECK||!HB_DECKS.owned(b.dataset.dk))return;DECK=b.dataset.dk;HB_DECKS.choose(DECK);dkUI();if(phase==="intro"||phase==="choose"){runId++;clearBig();geo();intro()}});
function pkUI(){rit.querySelectorAll("[data-pk]").forEach(function(b){b.classList.toggle("on",b.dataset.pk===PACK);b.setAttribute("aria-pressed",b.dataset.pk===PACK)})}pkUI();
var rPkEl=rit.querySelector(".r-pk");if(rPkEl)rPkEl.addEventListener("click",function(e){var b=e.target.closest("[data-pk]");if(!b||b.dataset.pk===PACK)return;PACK=b.dataset.pk;try{localStorage.setItem("mtPack",PACK)}catch(_){}pkUI();if(phase==="intro"||phase==="choose"){runId++;clearBig();geo();intro()}});addEventListener("keydown",function(e){if(e.key==="Escape"&&!rit.hidden)close()});
addEventListener("resize",function(){if(rit.hidden||phase!=="choose")return;geo();placeFan()});
/* ===== 만지작 훑기 → 아래로 끝까지 당겨야 뽑힘 (자체 물리 코드) ===== */
var lv=new Float32Array(N),R2=new Float32Array(N),grab=-1,anc=null,gp=null,lastP=null;
var preDone={};function pre(i){if(preDone[i])return preDone[i];var im=new Image();im.src=FRONT(deck[i]);return preDone[i]=(im.decode?im.decode().catch(function(){}):Promise.resolve())}
function tapSnd(){if(!AC||AC.state!=="running")return;var t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type="sine";o.frequency.setValueAtTime(1150,t);o.frequency.exponentialRampToValueAtTime(520,t+.07);g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.0001,t+.09);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.1)}
function tapFx(i){var el=els[i];if(!still&&el.animate){var f=el.querySelector(".tfx");if(!f){f=document.createElement("i");f.className="tfx";el.appendChild(f)}f.animate([{opacity:.55},{opacity:0}],{duration:380,easing:"ease-out"})}tapSnd();buzz(14)}
function buzz(p){if(navigator.vibrate)try{navigator.vibrate(p)}catch(_){}}
function hit(x,y,any){var dx=x-G.wx,dy=y-G.wy,d=Math.hypot(dx,dy);if(!any&&(d<G.R-G.ch*.62||d>G.R+G.ch*.8))return -1;var th=Math.atan2(dx,dy)*180/Math.PI,i=Math.round(nang(th+rot-180)/G.step);i=((i%N)+N)%N;if(els[i]&&els[i].dataset.used){for(var k=1;k<N;k++){var a=(i+k)%N,b=((i-k)%N+N)%N;if(!els[a].dataset.used){i=a;break}if(!els[b].dataset.used){i=b;break}}}return i}
function setHov(i){if(i===hov)return;if(hov>=0)els[hov].classList.remove("lift");hov=i;ltg.fill(0);
 if(i>=0){els[i].classList.add("lift");pre(i);for(var d=-3;d<=3;d++){var j=((i+d)%N+N)%N;ltg[j]=-G.ch*(d===0?.2:d*d===1?.07:d*d===4?.03:.012)}lv[i]-=G.ch*2.2;buzz(4)}
 liftLoop();dbg()}
var WC=[],WCT=[];function wcOn(i){if(WCT[i]){clearTimeout(WCT[i]);WCT[i]=0}if(!WC[i]){WC[i]=1;els[i].style.willChange="transform"}}function wcOff(i){if(!WC[i]||WCT[i])return;WCT[i]=setTimeout(function(){WCT[i]=0;if(i===hov||i===grab||lift[i])return;WC[i]=0;els[i].style.willChange=""},450)}function wcAll(){for(var i=0;i<WC.length;i++){if(WCT[i])clearTimeout(WCT[i]);if(WC[i]&&els[i])els[i].style.willChange=""}WC=[];WCT=[]}
function liftLoop(){if(still){for(var i=0;i<N;i++){if(i===grab)continue;lift[i]=ltg[i];R2[i]=0;lv[i]=0;put(i)}return}if(liftOn)return;liftOn=true;var last=performance.now();
 requestAnimationFrame(function f(now){var dt=Math.min(.034,Math.max(.008,(now-last)/1000)),busy=false,k=G.m?420:460,c=2*Math.sqrt(k)*.42;last=now;
  for(var i=0;i<N;i++){if(i===grab)continue;var d=ltg[i]-lift[i];if(Math.abs(d)<.25&&Math.abs(lv[i])<6&&Math.abs(R2[i])<.1){if(lift[i]!==ltg[i]||R2[i]||lv[i]){lift[i]=ltg[i];lv[i]=0;R2[i]=0;put(i)}if(!ltg[i])wcOff(i);continue}
   busy=true;wcOn(i);lv[i]+=(k*d-c*lv[i])*dt;lift[i]+=lv[i]*dt;R2[i]*=.84;put(i)}
  if(busy&&(phase==="choose"))requestAnimationFrame(f);else liftOn=false})}
function cam(s,fx,fy,tr){wrap.style.transition=tr?"transform .5s cubic-bezier(.2,.9,.25,1.15)":"";wrap.style.transform=s===1?"":"translate("+(fx*(1-s)).toFixed(1)+"px,"+(fy*(1-s)).toFixed(1)+"px) scale("+s.toFixed(3)+")"}
function hint(t){var g=R$("rGuide");g.innerHTML=t;g.classList.remove("off");g.classList.remove("nudge");void g.offsetWidth;g.classList.add("nudge")}
var pullRaf=0,pullPt=null;
function startGrab(i,x,y){grab=i;pre(i);var f=wpos(i,G.wx,G.wy,G.R+zz(i),1,180-rot);var _ux=x-G.wx,_uy=y-G.wy,_ul=Math.hypot(_ux,_uy)||1;gp={x:x,y:y,ux:_ux/_ul,uy:_uy/_ul,T:Math.max(G.ch*.55,(G.H*.86-y)*.42),p:0,n:0,fx:f.x,fy:f.y,l0:lift[i],t:performance.now(),v:0,py:y,pt:performance.now()};
 els[i].classList.add("lift","pk");ring.classList.add("pull");guide.classList.add("off");ritSky.hold(true);buzz(8)}
function flushPull(){pullRaf=0;if(grab<0||!gp||!pullPt)return;var i=grab,g=gp,x=pullPt.x,y=pullPt.y,_ddx=x-g.x,_ddy=y-g.y,d=Math.max(0,_ddy,_ddx*g.ux+_ddy*g.uy,_ddy>Math.abs(_ddx)*.4?Math.hypot(_ddx,_ddy)*.9:0),p=Math.min(1,d/g.T),vis=d*(1-.32*p),now=performance.now();
 g.v=(y-g.py)/Math.max(.008,(now-g.pt)/1000)*.4+g.v*.6;g.py=y;g.pt=now;g.p=p;
 lift[i]=g.l0*(1-Math.min(1,d/40))-vis;R2[i]=Math.max(-12,Math.min(12,(x-g.x)*.07))-nang(A[i]+rot)*p*.8;put(i);
 els[i].style.setProperty("--g",(.4+.6*p).toFixed(2));
 var n=Math.floor(p*5);if(n>g.n){buzz(5+n*3);g.n=n}else if(n<g.n)g.n=n;
 cam(1+.1*p,g.fx,g.fy+vis*.6);
 if(p>=1)fire(i)}
function pullMove(x,y){pullPt={x:x,y:y};if(!pullRaf)pullRaf=requestAnimationFrame(flushPull)}
function letGo(){if(pullRaf){cancelAnimationFrame(pullRaf);pullRaf=0;if(pullPt&&gp){var _g0=gp;flushPull();if(_g0.p>=1)return}}pullPt=null;var i=grab,g=gp;grab=-1;gp=null;ring.classList.remove("pull");els[i].classList.remove("pk");els[i].style.removeProperty("--g");ritSky.hold(false);
 lv[i]=0;cam(1,0,0,true);liftLoop();
 if(g&&g.p>.08)hint("조금만 더! <b>아래로</b> 쭉 당겨야 뽑혀<small>중간에 놓으면 제자리로 돌아가</small>")}
var mode=null,down=null,gearOn=false;
rit.addEventListener("pointerdown",function(e){audio();if(phase!=="choose"||e.target.closest("button,a,input,.post"))return;var gd=Math.hypot(e.clientX-G.wx,e.clientY-G.wy)<G.R-G.ch*.6,i=gd?-1:hit(e.clientX,e.clientY);if(!gd&&i<0)return;touched=true;if(window.hbBgmKick)try{hbBgmKick()}catch(_){}drag=true;mode=gd?"spin":null;gearOn=gd;if(gd){hub.classList.add("grab","used");grip.classList.add("used")}vel=0;vs=[{r:rot,t:performance.now()}];down={x:e.clientX,y:e.clientY};lastP={x:e.clientX,y:e.clientY,t:performance.now(),a:Math.atan2(e.clientX-G.wx,e.clientY-G.wy)*180/Math.PI};guide.classList.add("off");if(i>=0){setHov(i);tapFx(i)}try{rit.setPointerCapture(e.pointerId)}catch(_){}});
rit.addEventListener("pointermove",function(e){if(phase!=="choose")return;var x=e.clientX,y=e.clientY;
 if(grab>=0){pullMove(x,y);return}
 if(drag){var dx=x-down.x,dy=y-down.y;
  if(!mode&&Math.hypot(dx,dy)>8){var _rx=down.x-G.wx,_ry=down.y-G.wy,_rl=Math.hypot(_rx,_ry)||1,_rad=(dx*_rx+dy*_ry)/_rl;mode=(hov>=0&&(dy>Math.abs(dx)*.6||_rad>Math.hypot(dx,dy)*.75))?"pull":"none";if(mode==="pull"&&els[hov].dataset.used){mode="none";hint("이미 고른 카드야<small>다른 카드를 아래로 당겨 봐</small>")}}
  if(mode==="pull"){startGrab(hov,x,down.y);pullMove(x,y);return}
  if(mode==="spin"){var now=performance.now(),a=Math.atan2(x-G.wx,y-G.wy)*180/Math.PI,d=nang(lastP.a-a);rot+=d;vs.push({r:rot,t:now});while(vs.length>2&&now-vs[0].t>90)vs.shift();lastP={x:x,y:y,t:now,a:a};spin();tickCheck()}}
 else if(e.pointerType==="mouse")setHov(hit(x,y))});
function endPress(){hub.classList.remove("grab");gearOn=false;if(grab>=0){letGo()}else if(drag&&mode==="spin"){var now=performance.now(),v0=vs[0],v1=vs[vs.length-1];vel=0;if(v0&&v1&&v1.t>v0.t&&now-v1.t<70)vel=(v1.r-v0.r)/((v1.t-v0.t)/16.67)*1.15;vel=Math.max(-VMAX,Math.min(VMAX,vel));drag=false;coast();if(hov>=0){els[hov].classList.remove("lift");hov=-1;ltg.fill(0);liftLoop()}}else if(drag&&hov>=0&&!mode){hint("고른 카드를 <b>아래로 끝까지</b> 끌어내려 봐<small>펼친 카드를 만지작 훑다가 마음 가는 한 장에서</small>")}drag=false;mode=null}
rit.addEventListener("pointerup",endPress);rit.addEventListener("pointercancel",function(){hub.classList.remove("grab");gearOn=false;if(grab>=0)letGo();drag=false;mode=null});
rit.addEventListener("pointermove",function(e){if(phase==="choose")ritSky.par(e.clientX,e.clientY)},{passive:true});
rit.addEventListener("pointerdown",function(e){if(phase==="choose")ritSky.par(e.clientX,e.clientY)},{passive:true});
rit.addEventListener("pointerup",function(){ritSky.parEnd()},{passive:true});
rit.addEventListener("pointercancel",function(){ritSky.parEnd()},{passive:true});
rit.addEventListener("keydown",function(e){if(phase!=="choose")return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();touched=true;audio();vel=(e.key==="ArrowRight"?-1:1)*G.step*.35;grip.classList.add("used");hub.classList.add("used");coast();var b=hit(G.wx,G.wy+G.R,true);setHov(b)}else if((e.key==="Enter"||e.key===" "||e.key==="ArrowDown")&&hov>=0&&!e.target.closest("button")){e.preventDefault();pre(hov);fire(hov)}});
/* 끝까지 당겨짐 → 아래로 튕겨 나감 */
function pickOne(i){var el=els[i],r=el.getBoundingClientRect(),k=picks.length,tr=R$("rTray"),slot=tr&&tr.children[k],n=needN();
 picks.push(deck[i]);el.dataset.used="1";grab=-1;gp=null;drag=false;ring.classList.remove("pull");el.classList.remove("lift","pk");el.style.removeProperty("--g");lv[i]=0;cam(1,0,0,true);ritSky.hold(false);if(hov===i){hov=-1;ltg.fill(0)}liftLoop();pre(i);buzz([14,30,14]);
 var bg=el.style.backgroundImage,bs=el.style.backgroundSize;el.style.visibility="hidden";
 function fill(){if(!slot)return;slot.classList.add("on");var ic=slot.querySelector("i");ic.style.backgroundImage=bg;ic.style.backgroundSize=bs||"100% 100%"}
 if(slot&&!still){var sr=slot.querySelector("i").getBoundingClientRect(),fl=document.createElement("i"),w=G.cw,h=G.ch,cx=r.left+r.width/2,cy=r.top+r.height/2,ra=nang(A[i]+rot);
  fl.className="tfly";fl.style.cssText="width:"+w+"px;height:"+h+"px;left:"+(cx-w/2)+"px;top:"+(cy-h/2)+"px;background-image:"+bg+";background-size:"+(bs||"100% 100%");rit.appendChild(fl);
  var a=fl.animate([{transform:"rotate("+ra.toFixed(1)+"deg)"},{transform:"translate("+((sr.left+sr.width/2-cx)*.5).toFixed(1)+"px,"+((sr.top+sr.height/2-cy)*.5-40).toFixed(1)+"px) rotate("+(ra*.4).toFixed(1)+"deg) scale(.7)",offset:.45},{transform:"translate("+(sr.left+sr.width/2-cx).toFixed(1)+"px,"+(sr.top+sr.height/2-cy).toFixed(1)+"px) scale("+(sr.width/w).toFixed(3)+")"}],{duration:620,easing:"cubic-bezier(.3,.7,.2,1)",fill:"forwards"});
  a.onfinish=function(){fl.remove();fill();sparks(sr.left+sr.width/2,sr.top+sr.height/2,1);slot.animate([{transform:"scale(.9)"},{transform:"scale(1.07)",offset:.45},{transform:"scale(1)"}],{duration:380,easing:"cubic-bezier(.2,.8,.2,1)"})}}else fill();
 hint("<b>"+picks.length+" / "+n+"</b> · 다음 한 장도 <b>아래로</b> 당겨 봐<small>다음 자리: "+esc(SPREAD[RD.type][picks.length])+"</small>")}
function fire(i){if(phase!=="choose")return;if(pullRaf){cancelAnimationFrame(pullRaf);pullRaf=0}pullPt=null;ritSky.hold(false);ritSky.setGap(33);
 if(els[i]&&els[i].dataset.used){grab=-1;return}
 var nn=needN();if(nn>1&&picks.length<nn-1){pickOne(i);return}
 if(nn>1){picks.push(deck[i]);var trw=R$("rTray");if(trw){var ls=trw.children[picks.length-1];if(ls){ls.classList.add("on","last")}trw.classList.add("go")}}grip.classList.add("used");hub.classList.add("used");try{grip.blur()}catch(_){}grab=-1;var pb=rit.querySelector(".rbg.on");if(pb&&!still)pb.animate([{transform:"scale(1)"},{transform:"scale(1.22)"}],{duration:3000,easing:"cubic-bezier(.5,0,.85,.4)"});drag=false;guide.classList.add("off");warpFx(3000);buzz([18,28,40]);ring.classList.remove("pull");ring.classList.add("dim");els[i].classList.add("lift","pk");drop(i)}
/* 6) 다 나오면 아래로 툭 낙하 → 번쩍 → 3바퀴 빙글 → 공개 */
function sparks(x,y,sm){if(still)return;for(var j=0,nS=sm?8:(G.m?12:22);j<nS;j++){var sp=document.createElement("i");sp.className="spark";rit.appendChild(sp);var A=Math.random()*6.283,D=sm?22+Math.random()*34:90+Math.random()*Math.min(innerWidth,innerHeight)*.45,sz=.5+Math.random();
  sp.animate([{transform:"translate("+x+"px,"+y+"px) scale("+sz+")",opacity:1},{transform:"translate("+(x+Math.cos(A)*D)+"px,"+(y+Math.sin(A)*D)+"px) scale(0)",opacity:0}],{duration:700+Math.random()*500,easing:"cubic-bezier(.1,.7,.2,1)",fill:"forwards"}).onfinish=function(){this.effect.target.remove()}}}
function warpFx(ms){if(still)return;var cv=document.createElement("canvas");cv.className="warpfx";rit.appendChild(cv);var dp=Math.min(window.HB_LITE?1:1.25,devicePixelRatio||1),W=innerWidth,H=innerHeight;cv.width=W*dp;cv.height=H*dp;var x=cv.getContext("2d");x.setTransform(dp,0,0,dp,0,0);x.lineCap="round";
 /* 앞으로 날아가는 워프: 별이 가운데(카드 뒤)에서 생겨 화면 가장자리로 스쳐 지나감. 카드는 우리와 같이 가운데 머묾 */
 var cx0=W/2,cy0=H*.47,F=Math.max(W,H)*.9,St=[],n=Math.round((G.m?170:260)*(window.HB_LITE?.65:1));function spawn(s,far){s.a=Math.random()*6.283;s.r=Math.min(W,H)*(.2+Math.random()*.38);s.z=far?.25+Math.random()*.75:1;s.pz=s.z;s.c=Math.random()<.2;s.w=.6+Math.random()*1.2;return s}
 for(var i=0;i<n;i++)St.push(spawn({},false));St.forEach(function(s){s.z=.05+Math.random()*.95;s.pz=s.z});
 var t0=performance.now(),last=t0;(function f(){var now=performance.now(),t=(now-t0)/ms,dt=Math.max(0,Math.min(3,(now-last)/16.67));last=Math.max(last,now);if(t>=1){cv.remove();return}x.clearRect(0,0,W,H);
  var ramp=t<.35?t/.35:1,sp=(.003+ramp*ramp*.016)*dt,al=Math.min(1,t*5)*(t>.86?1-(t-.86)/.14:1),sh=ramp*2.2;x.globalAlpha=al*.6; /* 12-28: 워프 빛줄기도 달빛색, 밝기 낮춤 */
  var ox=cx0+(Math.random()-.5)*sh,oy=cy0+(Math.random()-.5)*sh;
  for(var i=0;i<St.length;i++){var s=St[i];s.pz=s.z;s.z-=sp*(.6+s.w*.4);if(s.z<=.02){spawn(s,true);continue}
   var k1=1/Math.min(1.3,s.z+sp*(.6+s.w*.4)*(6+ramp*18)),k2=1/s.z,ca=Math.cos(s.a),sa=Math.sin(s.a),x1=ox+ca*s.r*k1,y1=oy+sa*s.r*k1,x2=ox+ca*s.r*k2,y2=oy+sa*s.r*k2;
   if(x2<-40||x2>W+40||y2<-40||y2>H+40){spawn(s,true);continue}
   x.strokeStyle=s.c?"#f3dc9a":"#e6dcc0";x.lineWidth=s.w*Math.min(4,1.2+k2*.3);x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke()}
  requestAnimationFrame(f)})()}
function arrive(){clearPlanet();if(still)return;var p=document.createElement("div");p.className="planet";var m=document.createElement("div");m.className="moon";rit.appendChild(p);rit.appendChild(m);void p.offsetWidth;p.classList.add("on");m.classList.add("on")}
function clearPlanet(){rit.querySelectorAll(".planet,.moon").forEach(function(e){e.remove()})}
function majorFx(W,ty,bh,c){if(still)return;var cy=ty+bh/2;setTimeout(function(){flashAt(W/2,cy);sparks(W/2,cy)},140);setTimeout(function(){sparks(W/2,cy)},320);shock(W/2,cy,3);rit.classList.remove("shake");void rit.offsetWidth;rit.classList.add("shake");if(navigator.vibrate)try{navigator.vibrate([40,40,60,40,90])}catch(_){}
 var bn=document.createElement("div");bn.className="mj-banner";bn.innerHTML="<small>MAJOR ARCANA · 메이저 카드</small><b>"+esc(c.n||"")+"</b>";rit.appendChild(bn);void bn.offsetWidth;bn.classList.add("on");setTimeout(function(){bn.remove()},2400)}
function drop(i){phase="reveal";var PKS=(needN()>1&&picks.length===needN())?picks.slice():null;
 var el=els[i],r2=el.getBoundingClientRect(),_pc=(window.PUSHC&&topic==="today"&&!friend)?window.PUSHC:null,idx=PKS?PKS[0]:_pc?_pc.c:/[?&]major=1/.test(location.search)?deck[i]%22:deck[i],MJ=idx<22,XB=MJ&&!still?700:0,isRev=_pc?_pc.r:REV&&Math.random()<.3,_pz=(window.PUSHC=null),c=CARDS[idx]||{n:"카드 "+idx,e:"",a:"",r:"",d:"",dr:""};
 var paidR=RD&&RD.type===topic&&!friend?RD:null,dres=null,spread=[];curSeen=false;try{loadImg(FRONT(idx)).then(function(im){return im.decode&&im.decode()}).catch(function(){})}catch(_){} /* 12-28: 뒤집기 전 앞면 그림 미리 풀어 둠 */
 curRec=null;if(!friend&&window.TarotStore)try{curSeen=TarotStore.all().some(function(r){return r&&r.card===idx});curRec=TarotStore.add(topic,idx,isRev,!!paidR).id}catch(_){}
 if(friend&&window.DalStore)try{DalStore.friendUse();frLeft()}catch(_){}
 if(!friend&&window.DalStore)try{if(paidR)spread=PKS?SPREAD[paidR.type].map(function(p,k){return {p:p,c:PKS[k],rev:false}}):spreadFor(paidR.type,idx);dres=DalStore.record(idx,paidR?paidR.type:"today",paidR,spread.map(function(x){return x.c}))}catch(_){}
 /* 12-28 기록 다시 보기: 펼친 카드·주제·덱·달 단계를 기록에 같이 남김 */
 if(curRec&&TarotStore.patch)try{var rx={dk:DECK,mi:moonIdx(),mn:moonName()};if(curSeen)rx.sn=1;if(paidR&&paidR.sit)rx.sit=paidR.sit;/* 12-28 님 지시서: 그림은 저장 안 하고 카드 번호·자리만(cards), 몇 장 리딩인지(spread) */rx.spread=spread.length>=7?7:spread.length>=3?3:1;rx.cards=spread.length?spread.map(function(x){return {c:x.c,rev:!!x.rev,pos:x.p}}):[{c:idx,rev:!!isRev}];TarotStore.patch(curRec,rx)}catch(_){}
 curSpread=spread;curPaid=paidR;
 if(paidR){RD=null;try{sessionStorage.removeItem("mt.reading")}catch(_){}}
 setTimeout(function(){var q=[];if(paidR&&!paidR.adm)q.push([DalStore.copy.spend(paidR.paid+paidR.free),.3]);if(dres&&dres.full)q.push([DalStore.copy.full,1]);else if(dres&&dres.up)q.push([DalStore.copy.up(dres.stage.name),DalStore.phase(DalStore.state().cells)]);q.forEach(function(x,k){setTimeout(function(){dToast(x[0],x[1])},k*3200)});if(paidR)fillFx()},1600);
 var W=innerWidth,H=innerHeight,bw=Math.min(W*.56,(H*.56)/DAR(),300),bh=bw*DAR();
 var b=document.createElement("div");b.className="big";b.style.width=bw+"px";b.style.height=bh+"px";b.style.setProperty("--s",1);
 b.style.setProperty("--bw",bw+"px");b.innerHTML='<div class="fl"><div class="tl"><div class="in"><div class="bk" style="background-image:'+(ISPK()?"url(&quot;"+PK()+"back.webp&quot;)":backURL.replace(/"/g,"&quot;"))+';background-size:'+(ISPK()?"cover":"100% 100%")+'"></div><div class="fc'+(ISPK()?" full":"")+'"><div class="frm"></div><div class="art"><img src="'+FRONT(idx)+'" alt="'+c.n+'"'+(isRev?' class="rev"':'')+' decoding="sync"></div><div class="plate"><b>'+c.n+'</b><i>'+(c.e||"").toUpperCase()+(isRev?" · 역방향":"")+'</i></div><div class="gl"></div></div></div></div></div>';
 rit.appendChild(b);el.style.visibility="hidden";
 var wt=getComputedStyle(wrap).transform,cs=wt&&wt!=="none"?(new DOMMatrix(wt).a||1):1,ra=nang(A[i]+rot+R2[i]),k=G.cw*cs/bw,sx=r2.left+r2.width/2-bw/2,sy=r2.top+r2.height/2-bh/2,tx=W/2-bw/2,ty=Math.max(64,H*.44-bh/2),kb=.78,yb=Math.min(H*(G.m?.67:.64),H-bh*kb/2-20)-bh/2;
 function T(x,y,s,r){return "translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px) scale("+s.toFixed(3)+")"+(r?" rotate("+r.toFixed(1)+"deg)":"")}
 var WP=3000,DV=720;          /* 1) 폰 아래쪽으로 광속 워프: 살짝 들렸다가 아래로 쏜살같이 빠져나감 (약 3초) */
 var yh=H*.47-bh*kb/2;          /* 워프 동안 카드가 머무는 자리: 화면 가운데 앞 */
 b.animate([{transform:T(sx,sy,k,ra)},{transform:T(sx,sy+18,k*1.04,ra*.6),offset:.18,easing:"cubic-bezier(.3,0,.2,1)"},{transform:T(tx,yh,kb,0)}],{duration:still?1:DV,easing:"cubic-bezier(.2,.7,.2,1)",fill:"forwards"});
 if(!still){var tlw=b.querySelector(".tl");later(function(){b.classList.add("travel");tlw.animate([{transform:"translate(0,0) rotate(0deg)"},{transform:"translate(-2px,1px) rotate(-.8deg)"},{transform:"translate(2px,-1px) rotate(.7deg)"},{transform:"translate(-1px,-2px) rotate(-.4deg)"},{transform:"translate(0,0) rotate(0deg)"}],{duration:420,iterations:Math.max(1,Math.round((WP-DV)/420)),easing:"ease-in-out"})},DV)}
 wrap.style.transition="opacity .45s";wrap.style.opacity="0";
 var inn=b.querySelector(".in");
 later(function(){buzz([30,60,30,60,30])},DV*.4);
 later(function(){flashAt(W/2,H*.12)},WP-110);
 later(function(){setBg(FINALE,"finale");clearPlanet()},WP-140);   /* 워프 끝: 다른 행성 하늘로 도착 */
 later(function(){                                               /* 2) 워프 끝 → 위에서 아래로 툭 떨어져 착지 */
  b.classList.remove("travel");b.animate([{transform:T(tx,yh,kb,0)},{transform:T(tx,yh+(yb-yh)*.55,kb*1.07,0),offset:.45,easing:"cubic-bezier(.2,.8,.3,1)"},{transform:T(tx,yb-bh*kb*.02,kb*.99,0),offset:.8,easing:"ease-in-out"},{transform:T(tx,yb,kb,0)}],{duration:still?1:620,fill:"forwards"});
 },WP);
 later(function(){flashAt(W/2,yb+bh/2);buzz(22)},WP+500);
 later(function(){                                               /* 3) 착지 → 3바퀴 */
  shock(W/2,yb+bh/2,1);
  b.animate([{transform:T(tx,yb,kb)},{transform:T(tx,ty,1)}],{duration:still?1:1700,easing:"cubic-bezier(.2,.75,.2,1)",fill:"forwards"});
  inn.animate([{transform:"rotateY(0deg)"},{transform:"rotateY(1260deg)"}],{duration:still?1:1700,easing:"cubic-bezier(.25,.1,.15,1)",fill:"forwards"});
 },WP+620);
 if(XB)later(function(){b.classList.add("charge");buzz([10,60,10,60,10,60])},WP+2320-XB+120);   /* 메이저: 공개 전 금빛 모으기 */
 later(function(){                                               /* 공개: 펑 (메이저는 더 세게) */
  if(MJ){b.classList.remove("charge");burst.classList.add("major");majorFx(W,ty,bh,c)}
  burstAt(W/2,ty+bh/2);burst.classList.add("on");flashAt(W/2,ty+bh/2);
  if(!still)b.querySelector(".tl").animate([{scale:1},{scale:1.1,offset:.3},{scale:.98,offset:.65},{scale:1}],{duration:680,easing:"cubic-bezier(.2,.8,.2,1)"});
  sparks(W/2,ty+bh/2);b.classList.add("glint");shock(W/2,ty+bh/2,2);if(navigator.vibrate)try{navigator.vibrate([20,40,30])}catch(_){}
 },WP+2320+XB);

 later(function(){if(R78)showPost(b,ty,bh,idx,isRev,c);else{var go=false,f=function(){if(go)return;go=true;showPost(b,ty,bh,idx,isRev,c)};var pr=r78();if(pr)pr.then(f,f);setTimeout(f,1500)}},WP+2810+XB+(MJ?900:0))}
/* v5 7장 맵 5종 — 좌표는 1080×1350 기준(x,y,기울기 deg). 카드 낙하·키워드·글로우·종합 해설 흐름은 5개 모두 같다 */
var RV_MAPS=[
 {id:1,name:"말굽 호",p:[[130,470,-12],[266,395,-8],[403,350,-4],[540,334,0],[677,350,4],[814,395,8],[950,470,12]]},
 {id:2,name:"십자와 기둥",p:[[420,505,0],[420,250,0],[420,760,0],[220,505,0],[620,505,0],[865,370,0],[865,640,0]]},
 {id:3,name:"말굽 일곱",p:[[130,345,-12],[266,440,-8],[403,530,-4],[540,595,0],[677,530,4],[814,440,8],[950,345,12]]},
 {id:4,name:"쌓인 층",p:[[165,750,-4],[415,750,-1],[665,750,1],[915,750,4],[290,505,-2],[790,505,2],[540,260,0]]},
 {id:5,name:"북두칠성",p:[[120,590,-8],[260,495,-5],[405,435,-2],[560,385,0],[755,360,3],[900,585,6],[620,625,2]],line:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]]}
];
/* 2026-12-27 대표님 "박스 좌우 최대, 미니 카드도 무슨 카드인지 보이게 맥스로": 맵 5개를 카드 크기 단위(가로 1·세로 1.5)로 다시 잡고,
   실제 박스 크기(폰은 카드 밑 칸 한 화면)에 맞춰 카드가 가장 크게 들어가도록 매번 계산. 키워드 한 줄 자리·아래 글로우 자리 포함 */
var RV_LAY={1:[[0.0,1.0,-12],[1.22,0.45,-8],[2.44,0.12,-4],[3.66,0,0],[4.88,0.12,4],[6.1,0.45,8],[7.32,1.0,12]],
 2:[[1.25,1.9,0],[1.25,0,0],[1.25,3.8,0],[0,1.9,0],[2.5,1.9,0],[4.0,.95,0],[4.0,2.85,0]],
 3:[[0.0,0,-12],[1.22,0.55,-8],[2.44,0.95,-4],[3.66,1.1,0],[4.88,0.95,4],[6.1,0.55,8],[7.32,0,12]],
 4:[[0,3.95,-4],[1.25,3.95,-1],[2.5,3.95,1],[3.75,3.95,4],[.95,1.97,-2],[2.8,1.97,2],[1.875,0,0]],
 5:[[0,1.9,-8],[1.17,1.1,-5],[2.4,.6,-2],[3.67,.2,0],[5.3,0,3],[6.5,1.9,6],[4.17,2.2,2]],
 n3:[[0,.25,-5],[1.3,0,0],[2.6,.25,5]]};
/* 2026-12-27 대표님 "모서리 조금 가려져도 되니 카드 최대로, 사람이 놓은 것처럼 기울여서, 글씨는 남는 자리에 색 다르게, 카드 들어갈 때 같이":
   카드 간격을 조금씩 좁혀 보며(겹침은 카드 한 장의 26%까지, 위 카드들에 가리는 건 34%까지) 카드가 가장 커지는 배치를 고르고,
   카드마다 손으로 놓은 듯 살짝 더 기울임(뽑은 카드로 정해져서 다시 그려도 같음). 키워드는 카드 옆 빈자리 중 안 겹치는 곳에 색색으로. */
/* 2026-12-27 대표님 "7장 미니맵 각자 개성": 자리마다 색·상징 (그림은 코드로 직접 그림) */
var RV_POS={"지나온 밤":["past","#a9bcff",'<path d="M15.5 3.5a8.5 8.5 0 1 0 0 17 6.8 8.5 0 0 1 0-17z" fill="currentColor"/>'],
 "지금의 달":["now","#f6dd8f",'<circle cx="12" cy="12" r="7.2" fill="currentColor"/><circle cx="9.6" cy="10" r="1.3" fill="#180c34" opacity=".35"/><circle cx="14" cy="14.2" r="1.7" fill="#180c34" opacity=".3"/>'],
 "다가올 새벽":["dawn","#ffb08a",'<path d="M5 16.5a7 7 0 0 1 14 0z" fill="currentColor"/><path d="M3 18.6h18M12 4.2v2.6M5.6 7.4l1.8 1.8M18.4 7.4l-1.8 1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'],
 "조언":["adv","#8ff0c0",'<path d="M12 2.8l1.9 6.9 6.9 1.9-6.9 1.9-1.9 6.9-1.9-6.9-6.9-1.9 6.9-1.9z" fill="currentColor"/>'],
 "숨은 변수":["hid","#d0aeff",'<path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="currentColor"/>'],
 "걸림돌":["obs","#ff8a9a",'<path d="M13.6 2.5L5.5 13.6h5.6l-1.2 7.9 8.6-11.6h-5.8z" fill="currentColor"/>'],
 "최종 흐름":["fin","#ffe39a",'<path d="M3.5 17.5l1.6-9.2 4.4 4.1 2.5-7.4 2.5 7.4 4.4-4.1 1.6 9.2z" fill="currentColor"/><path d="M4 19.7h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>']};
function rvPos(p,k){return RV_POS[p]||["k"+k,RV_KWC[k%7],RV_POS["지금의 달"][2]]}
var RV_KWC=["#f6dd8f","#ff9ec4","#8fd6ff","#93f0c6","#d0aeff","#ffc08a","#eef3ff"];
function rvHash(t){var h=2166136261;t=String(t);for(var i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rvLayout(mapEl,po,lay,lines){if(!mapEl||!lay)return;var bd=mapEl.querySelector(".rv-bd");if(!bd)return;
 mapEl.classList.add("lay");var W=mapEl.clientWidth;if(!W)return;var phone=document.documentElement.classList.contains("split-m");
 var Hmax=Math.min(W*.8,phone&&po?Math.max(190,po.clientHeight-12):innerHeight*.74);
 var n3=lay.length<5,K0=n3?1.22:1.36,K=K0,pad=8,keyH=Math.max(30,Math.min(42,Hmax*.1)),Wb=W-pad*2,Hb=Hmax-pad*2-keyH,best=null;
 var rm=0;lay.forEach(function(q){rm=Math.max(rm,Math.abs(q[2])*.8+5.9)});rm=rm*Math.PI/180;var fW=Math.cos(rm)+1.5*Math.sin(rm),fH=1.5*Math.cos(rm)+Math.sin(rm);
 for(;K>=.98&&!best;K-=.06)for(var fx=1;fx>=.6;fx-=.04)for(var fy=1;fy>=.52;fy-=.04){var P=lay.map(function(q){return [q[0]*fx,q[1]*fy]}),ok=true,cov=P.map(function(){return 0});
  for(var i=0;i<P.length&&ok;i++)for(var j=i+1;j<P.length;j++){var ox=Math.max(0,K*1.04-Math.abs(P[i][0]-P[j][0])),oy=Math.max(0,K*1.56-Math.abs(P[i][1]-P[j][1])),a=ox*oy/(K*K*1.5);if(a>.26){ok=false;break}cov[i]+=a}
  if(!ok||Math.max.apply(null,cov)>.34)continue;
  var mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;P.forEach(function(q){mnx=Math.min(mnx,q[0]);mxx=Math.max(mxx,q[0]);mny=Math.min(mny,q[1]);mxy=Math.max(mxy,q[1])});
  var LW=mxx-mnx+K*fW,LH=mxy-mny+K*fH,u=Math.min(Wb/LW,Hb/LH);if(!best||u>best.u*1.005)best={u:u,P:P,LW:LW,LH:LH,mnx:mnx,mny:mny,K:K}}
 if(!best)return;K=best.K;var u=best.u,cw=K*u,ch=cw*1.5,kwH=Math.max(16,Math.min(26,u*.42)),H=Math.min(Hmax,best.LH*u+pad*2+keyH+kwH*1.6),Hb2=H-pad*2-keyH;
 var ox0=pad+(Wb-best.LW*u)/2+(K*fW/2-best.mnx)*u,oy0=pad+(Hb2-best.LH*u)/2+(K*fH/2-best.mny)*u;
 mapEl.style.height=Math.round(H)+"px";mapEl.style.setProperty("--cw",cw.toFixed(1)+"px");mapEl.style.setProperty("--u",u.toFixed(1)+"px");
 var cs=bd.children,pts=[],rots=[];for(var i=0;i<cs.length&&i<best.P.length;i++){var x=ox0+best.P[i][0]*u,y=oy0+best.P[i][1]*u,jt=((rvHash((cs[i].dataset.c||"")+":"+i)%1300)/100-6.5)*.9,r=lay[i][2]*.8+jt;
  pts.push([x,y]);rots.push(r);cs[i].style.left=x.toFixed(1)+"px";cs[i].style.top=y.toFixed(1)+"px";cs[i].style.width=cw.toFixed(1)+"px";cs[i].style.setProperty("--rot",r.toFixed(1)+"deg")}
 mapEl.__geo={pts:pts,rots:rots,cw:cw,ch:ch,W:W,H:H,keyH:keyH,u:u};rvKwPlace(mapEl);
 var sv=mapEl.querySelector(".rv-line");if(sv&&lines){sv.setAttribute("viewBox","0 0 "+W+" "+H);sv.innerHTML=lines.map(function(e){var a=pts[e[0]],c=pts[e[1]];return a&&c?'<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+c[0].toFixed(1)+'" y2="'+c[1].toFixed(1)+'"/>':""}).join("")}}
/* 키워드 자리: 카드 둘레 후보 중 다른 카드·다른 키워드·박스 밖·아래 큰 키워드 자리를 가장 덜 건드리는 곳 */
function rvKwPlace(mapEl){var g=mapEl&&mapEl.__geo,ly=mapEl&&mapEl.querySelector(".rv-kws");if(!g||!ly)return;var ks=ly.children;if(!ks.length)return;
 var fs=Math.max(12,Math.min(17,g.u*.3));ly.style.setProperty("--kf",fs.toFixed(1)+"px");
 var cards=g.pts.map(function(p,i){var a=Math.abs(g.rots[i])*Math.PI/180,w=g.cw*Math.cos(a)+g.ch*Math.sin(a),h=g.ch*Math.cos(a)+g.cw*Math.sin(a);return [p[0]-w/2,p[1]-h/2-g.cw*.3,p[0]+w/2,p[1]+h/2]});
 var ov=function(A,B){var x=Math.min(A[2],B[2])-Math.max(A[0],B[0]),y=Math.min(A[3],B[3])-Math.max(A[1],B[1]);return x>0&&y>0?x*y:0},placed=[];
 for(var k=0;k<ks.length&&k<cards.length;k++){var el=ks[k];if(!el.textContent){placed.push(null);continue}
  var kw=el.offsetWidth||fs*3,kh=el.offsetHeight||fs*1.4,C=cards[k],cx=g.pts[k][0],cy=g.pts[k][1],hw=(C[2]-C[0])/2,hh=(C[3]-C[1])/2,G=Math.max(6,fs*.45),cand=[];
  [-.55,0,.55].forEach(function(t){cand.push([C[2]+G+kw/2,cy+t*hh,0,"r"]);cand.push([C[0]-G-kw/2,cy+t*hh,0,"l"])});
  [-.6,0,.6].forEach(function(t){cand.push([cx+t*hw,C[1]-G-kh/2,0,"t"]);cand.push([cx+t*hw,C[3]+G+kh/2,0,"b"])});
  cand.push([cx,C[3]-kh/2-3,1,"in"]);cand.push([cx,C[1]+kh/2+3,1,"in"]);
  var bestS=1e18,bc=null;cand.forEach(function(c){var R=[c[0]-kw/2,c[1]-kh/2,c[0]+kw/2,c[1]+kh/2],A=kw*kh,sc=0;
   cards.forEach(function(D,i){var o=ov(R,D);sc+=o/A*(i===k?(c[2]?1.4:2.2):3.2)});
   placed.forEach(function(P){if(P)sc+=ov(R,P)/A*14});
   var out=Math.max(0,6-R[0])+Math.max(0,R[2]-(g.W-6))+Math.max(0,22-R[1])+Math.max(0,R[3]-(g.H-g.keyH));sc+=out/kh*6;
   sc+=Math.hypot(c[0]-cx,c[1]-cy)/(g.cw*40);if(sc<bestS){bestS=sc;bc=[c,R]}});
  placed.push(bc[1]);var tl=((rvHash(el.textContent+k)%700)/100-3.5);el.style.left=bc[0][0].toFixed(1)+"px";el.style.top=bc[0][1].toFixed(1)+"px";el.setAttribute("data-t",bc[0][3]||"in");el.style.setProperty("--kr",tl.toFixed(1)+"deg")}}
function rvMapPick(spread){var k=spread.map(function(x){return x.c+(x.rev?"r":"")}).join(",");var st=window.__rvMapPick;if(st&&st.k===k&&st.i>=0&&st.i<RV_MAPS.length)return st.i;var i=Math.floor(Math.random()*RV_MAPS.length);window.__rvMapPick={k:k,i:i};return i}
/* 12-28 님 "리딩 최상단 타로 읽어주기": 기기 기본 음성(tts.js)으로 풀이를 읽음. 지원 안 하는 기기는 바가 아예 안 생김(자리도 안 잡음) */
function ttsTx(el){if(!el)return"";var bl=el.querySelectorAll("h3,h4,.badge,p,li,.rv-cl-l>b"),out=[];[].forEach.call(bl,function(n){if(n.closest(".tts-bar")||n.closest("small.k,.k"))return;if(n.matches("p")&&n.parentNode&&n.parentNode.closest&&n.parentNode.closest("li"))return;var t=[].map.call(n.childNodes,function(z){return z.nodeType===1&&/^(I|SMALL)$/.test(z.tagName)&&z===n.firstElementChild&&!/\S/.test((n.textContent.split(z.textContent)[0]||""))&&n.tagName==="P"?z.textContent+". ":z.textContent}).join("").replace(/\s+/g," ").trim();if(t)out.push(t)});return out.join("\n\n")}
function ttsBar(src,hook){if(!(window.HBTts&&HBTts.ok))return null;var d=document.createElement("div");d.className="tts-bar";d.setAttribute("role","group");d.setAttribute("aria-label","타로 읽어주기");
 d.innerHTML='<button class="tts-go" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-p" d="M8 5v14l11-7z"/><path class="i-z" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg><b>읽어주기</b></button><button class="tts-st" type="button" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z"/></svg><b>멈추기</b></button><span class="tts-n" aria-live="polite"></span>';
 var go=d.querySelector(".tts-go"),st=d.querySelector(".tts-st"),nn=d.querySelector(".tts-n"),gb=go.querySelector("b"),S="idle";
 function ui(s,i,m){S=(s==="play"||s==="pause")?s:"idle";d.classList.toggle("on",S==="play");d.classList.toggle("pz",S==="pause");st.hidden=S==="idle";gb.textContent=S==="play"?"잠시 멈춤":S==="pause"?"이어 듣기":(s==="end"?"다시 듣기":"읽어주기");nn.textContent=S==="idle"?(s==="error"?"읽기를 못 했어":""):(i+" / "+m+" 문장");if(hook)try{hook(s,i,m)}catch(_){}if(s==="end"){var ps=document.getElementById("pSteps");if(ps)setTimeout(function(){try{ps.scrollIntoView({behavior:"smooth",block:"center"})}catch(_){ps.scrollIntoView()}},700)}}
 go.addEventListener("click",function(e){e.stopPropagation();if(S==="play"){HBTts.pause();return}if(S==="pause"){HBTts.resume();return}var t=typeof src==="function"?src():src;if(!HBTts.play(t,ui))ui("error")});
 st.addEventListener("click",function(e){e.stopPropagation();HBTts.stop()});return d}
/* 12-30 님 벤치마크 지시서 5번: 리딩 결과 아래 '맞춤 추천' 딱 1개 (지금 주제로 한 단계 더 깊은 리딩). 누르면 카드 뽑기 화면 그 타일로 가서 빛나기만 함(달은 안 씀) */
/* 12-30 님 벤치마크 지시서 7번: 오늘의 한 장 아래 4줄 리포트 — 연애·재물·일·관계 막대 + 한 줄. 같은 날·같은 카드(정/역)면 늘 같은 결과(무작위 없음) */
function rep4HTML(idx,isRev){var d=new Date(Date.now()+9*3600e3).toISOString().slice(0,10),h=0,s=d+"|"+idx+"|"+(isRev?1:0);for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
 var AX=[["연애",["마음을 먼저 건네기 좋은 흐름이야.","천천히 다가가면 닿는 날이야.","오늘은 내 마음부터 돌봐도 괜찮아."]],["재물",["작은 기회를 챙기기 좋은 날이야.","새는 곳 한 군데만 막아 봐.","큰 결정은 하루 미뤄도 괜찮아."]],["일",["하던 일을 끝까지 밀기 좋은 날이야.","막힌 곳 하나만 풀어도 충분해.","오늘은 정리와 쉼이 먼저야."]],["관계",["고마운 사람에게 한마디 건네 봐.","짧고 부드러운 말이 잘 통해.","혼자만의 시간이 힘이 되는 날이야."]]];
 return '<section class="rep4" aria-label="오늘의 네 줄"><p class="k">오늘의 네 줄 <small>같은 날·같은 카드면 늘 같아</small></p>'+AX.map(function(a,k){h=(h*1103515245+12345)>>>0;var v=45+(h>>>8)%46;if(isRev)v=Math.max(40,v-8);var b=v>=75?0:v>=58?1:2;return '<div class="r4"><b>'+a[0]+'</b><span class="bar" aria-hidden="true"><i style="width:'+v+'%"></i></span><em>'+v+'</em><p>'+a[1][b]+'</p></div>'}).join("")+'</section>'}
function recHTML(spread,paidR,QQ){if(friend)return "";var n=spread&&spread.length?spread.length:1,QS={q3:"love",q4:"love",q5:"love",q6:"love",q7:"love",q8:"money",q9:"money",q12:"work",q13:"work"},sit=(paidR&&paidR.sit)||(QQ&&QS[QQ.qid])||"";
 var go=n>=7?"light":n>=3?"deep":"basic",nm={light:"한 장 타로",basic:"세 장 리딩",deep:"일곱 장 리딩"}[go],sn={love:"연애",money:"돈",work:"일",relation:"관계"}[sit]||"",why=n>=7?"마음에 남은 물음 하나만 한 장으로":n>=3?"같은 흐름을 일곱 장으로 길게":"같은 물음을 세 장 흐름으로";
 return '<p class="ps-rec"><a href="/menu.html?go='+go+(sit?"&amp;sit="+sit:"")+'"><small>이어서 보기</small><b>'+nm+(sn?" · "+sn:"")+'</b><em>'+why+'</em></a></p>'}
function showPost(b,ty,bh,idx,isRev,c){var spread=curSpread||[],paidR=curPaid,RR=R78&&R78[idx],mi=moonIdx(),MO=RR?RR.m[mi]:null,mn=moonName(),MLAB=/뜨지 않았어$/.test(mn)?"아직 달이 뜨지 않았을 때의 달":esc(mn)+(/달$/.test(mn)?"":"의 달");
 var tl=b.querySelector(".tl"),gl=b.querySelector(".gl");function tiltTo(x,y){var r=b.getBoundingClientRect(),nx=(x-(r.left+r.width/2))/r.width,ny=(y-(r.top+r.height/2))/r.height;nx=Math.max(-1,Math.min(1,nx));ny=Math.max(-1,Math.min(1,ny));tl.style.transform="rotateY("+(nx*10).toFixed(2)+"deg) rotateX("+(-ny*8).toFixed(2)+"deg)";gl.style.setProperty("--gx",(50-nx*40)+"%");gl.style.setProperty("--gy",(40-ny*40)+"%")}
 if(!still){rit.addEventListener("pointermove",function(e){if(phase==="reveal")tiltTo(e.clientX,e.clientY)});rit.addEventListener("pointerleave",function(){tl.style.transform=""})}var tp=TOP[topic],line=th1(idx,isRev,topic)||(topic!=="today"&&tp&&tp.up?(isRev?tp.rev:tp.up):""),kw=String(isRev?c.r:c.a).split(/,\s*/).filter(Boolean);
 var po=document.createElement("div");po.className="post";po.id="rPost";if(paidR&&paidR.q&&!friend&&/^#[0-9a-f]{6}$/i.test(paidR.qc||"")){po.classList.add("qd");po.style.setProperty("--qc",paidR.qc)}
 var sym='<section class="sym"><p class="k">'+(friend?esc(friend)+'님에게 온 오늘 밤의 카드':((tp&&tp.name)||"오늘 밤의 한 장"))+' · 카드의 상징</p><h3>'+c.n+'</h3><p class="en">'+(c.e||"")+'</p><span class="badge">'+(isRev?"역방향":"정방향")+'</span><div class="kws">'+kw.map(function(w){return "<span>"+esc(w)+"</span>"}).join("")+'</div><p class="desc">'+esc((isRev?c.dr:c.d)||"")+'</p>'+(line?'<p class="one">'+esc(line)+'</p>':'<p class="one">'+esc(isRev?S1.rev:S1.up)+'</p>')+'</section>';
 var ST=paidR&&paidR.sit&&TOP[paidR.sit],QQ=paidR&&paidR.q&&!friend?paidR:null;if(RR)sym='<section class="sym"><p class="k">'+(friend?esc(friend)+'님에게 온 오늘 밤의 카드':QQ?esc(QQ.cat||"")+' · 나의 물음':((tp&&tp.name)||"오늘 밤의 한 장")+(ST?" · "+ST.name:""))+'</p>'+(QQ?'<p class="q8">'+esc(QQ.q)+'</p>':'')+'<h3>'+c.n+'</h3><p class="en">'+(c.e||"")+'</p><span class="badge">'+(isRev?"역방향":"정방향")+'</span><div class="kws">'+kw.map(function(w){return "<span>"+esc(w)+"</span>"}).join("")+'</div>'+(function(){var k=(paidR&&paidR.sit)||(!friend&&(topic==="today"||topic==="ny")?topic:""),t=QQ?"":th1(idx,isRev,k),T0=TOP[k];if(t)return '<p class="sit"><i>'+esc((T0&&T0.name)||"")+'</i>'+esc(t)+'</p>';return ST?'<p class="sit"><i>'+esc(ST.name)+'</i>'+esc(isRev?ST.rev:ST.up)+'</p>':''})()+'<p class="mo-o"><i>'+MLAB+'</i>'+esc(MO[0])+'</p><p class="desc">'+esc(RR.b[curSeen?1:0])+'</p>'+(spread.length?'':'<p class="pos"><small>오늘 밤의 물음</small>'+esc(RR.p["한 장 질문"])+'</p><p class="mo-c">'+esc(MO[1])+'</p>')+'</section>';
 if(!friend&&!paidR&&!(spread&&spread.length)&&(topic==="today"||topic==="ny"))sym+=rep4HTML(idx,isRev);
 var sns=friend?'<section class="sns"><p class="k">SHARE</p><h4>'+esc(friend)+'님에게 보내기</h4><p class="s">링크로 전해져. 받은 사람이 직접 카드를 살며시 뒤집어 보게 돼.</p><div class="share-row"><button class="pill gold" type="button" id="shGo">친구에게 보내기</button><button class="pill ghost" type="button" id="shSave">이미지 저장</button><button class="pill ghost" type="button" id="shCopy">링크 복사</button></div><p class="nt" id="shMsg">카카오톡·인스타 등 휴대폰 공유창으로 보내져.</p></section>'
  :'<section class="sns ps" id="pSteps"><h4>이 밤을 나눠 볼까</h4>'+
   '<div class="ps-row"><button class="pill gold" type="button" id="svShare">친구에게 공유</button><button class="pill ghost" type="button" id="svCopy">링크 복사</button></div><p class="ps-img"><button type="button" id="svImg">카드 이미지로 저장</button></p><p class="nt" id="svMsg"></p>'+recHTML(spread,paidR,QQ)+
   '<form class="fr-form ps-fr" id="pFr" autocomplete="off"><input id="pName" maxlength="10" placeholder="친구 이름" aria-label="친구 이름"><button class="pill gold" type="submit">친구 카드 뽑아 주기 ✦</button></form>'+
   (QQ?'<div class="ps-row ps-q"><a class="pill ghost" href="/menu.html#reading">다른 질문 고르기</a><button class="pill qc" type="button" id="rAgain">한 번 더 뽑기</button></div>':'<div class="ps-row ps-again"><button class="pill ghost" type="button" id="rAgain">다시 뽑기</button></div>')+'</section>';
 var spr=spread.length?'<section class="spr"><p class="k">'+esc(TOP[topic].name)+' · 펼친 카드</p><div class="spr-g'+(R78?' txt':'')+'">'+spread.map(function(x){var cc=CARDS[x.c]||{n:"카드 "+x.c,a:""};var tx=R78&&R78[x.c]&&R78[x.c].p[x.p];return '<span class="sc'+(x.c===idx?" me":"")+(tx?" tx":"")+'"><img src="'+FRONT(x.c)+'" alt=""'+(x.rev?' class="rev"':'')+' loading="lazy"><span><small>'+esc(x.p)+'</small><b>'+esc(cc.n)+(x.rev?' · 역':'')+'</b><em>'+esc(String((x.rev?cc.r:cc.a)||"").split(/,\s*/).slice(0,2).join(" · "))+'</em>'+(tx?'<p class="st">'+esc(tx)+'</p>':'')+'</span></span>'}).join("")+'</div>'+(MO?'<p class="mo-c">'+esc(MO[1])+'</p>':'')+'</section>':'';
 var STEP=!!(RR&&spread.length>1),wait="";
 if(STEP){var mi=rvMapPick(spread),MP=RV_MAPS[mi],N3=spread.length<7;
  /* 3장: 7칸 맵 좌표를 그대로 쓰면 없는 카드를 그리려다 결과 화면이 멈췄음 → 3장 전용 한 줄 배치(배경은 맵 그대로) */
  if(N3)MP={id:MP.id,name:MP.name,p:[[238,610,-6],[540,545,0],[842,610,6]].slice(0,spread.length)};
  var rvTight=!N3&&(MP.id===1||MP.id===3);
  var rvCells=MP.p.map(function(q,k){var PZ=rvPos(spread[k].p,k);return '<span class="rv-c p-'+PZ[0]+'" data-k="'+k+'" data-c="'+spread[k].c+(spread[k].rev?"r":"")+'" style="left:'+(q[0]/10.8).toFixed(2)+'%;top:'+(q[1]/13.5).toFixed(2)+'%;--rot:'+q[2]+'deg;--pc:'+PZ[1]+'"><i class="bk"></i><i class="em" aria-hidden="true"><svg viewBox="0 0 24 24">'+PZ[2]+'</svg></i><img src="'+FRONT(spread[k].c)+'" alt="" decoding="sync" width="200" height="300"><small class="kw" data-k="'+k+'"></small></span>'}).join("");
  var rvLine="";if(MP.line&&!N3){rvLine='<svg class="rv-line" viewBox="0 0 1080 1350" preserveAspectRatio="none" aria-hidden="true">'+MP.line.map(function(e){var a=MP.p[e[0]],b2=MP.p[e[1]];return '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b2[0]+'" y2="'+b2[1]+'"/>'}).join("")+'</svg>'}
  sym='<section class="sym"><p class="k">'+esc((tp&&tp.name)||"")+(ST?' · '+esc(ST.name):'')+' · '+spread.length+'장</p>'+(ST?'<p class="sit"><i>'+esc(ST.name)+'</i>'+esc(ST.up)+'</p>':'')+(MO?'<p class="mo-o"><i>'+MLAB+'</i>'+esc(MO[0])+'</p>':'')+
   '<div class="rv-map m'+MP.id+(N3?' n3':'')+(rvTight?' tight':'')+'" id="rvMap" data-map="'+MP.id+'"><div class="rv-bg" aria-hidden="true"><i class="st"></i></div>'+rvLine+'<div class="rv-bd'+(N3?' n3':'')+'" id="rvR">'+rvCells+'</div><div class="rv-kws" aria-hidden="true">'+MP.p.map(function(q,k){return '<b data-k="'+k+'" style="--kc:'+rvPos(spread[k].p,k)[1]+'"></b>'}).join("")+'</div><p class="rv-key" id="rvKey" aria-live="polite"></p></div>'+
   '<p class="rv-hint" id="rvHint">카드가 차례로 놓이고, 이어서 종합 해설이 펼쳐집니다</p>'+
   '<p class="mo-c" id="rvEnd" hidden>'+esc(MO?MO[1]:"")+'</p></section>';
  spr="";wait=" rv-wait"}
 if(wait)sns=sns.replace('<section class="sns"','<section class="sns rv-wait"');
 var SPLIT=true,SL=null;
 if(!STEP&&RR&&MO){var moO='<p class="mo-o"><i>'+MLAB+'</i>'+esc(MO[0])+'</p>';if(sym.indexOf(moO)>=0){sym=sym.replace(moO,"");sym=sym.indexOf('<p class="mo-c">')>=0?sym.replace('<p class="mo-c">',moO+'<p class="mo-c">'):sym.replace(/<\/section>$/,moO+'</section>')}}
 po.innerHTML='<div class="sp" style="height:'+(ty+bh+76)+'px"></div>'+sym+spr+sns+'<section class="home-out in'+wait+'" id="pHome"><p class="rv-ai">참고용 풀이야 · 의료·법률·금융 판단을 대신하지 않아<br>미리 써 둔 풀이 글을 카드에 맞춰 보여 줘 · 일부 문장은 AI 도움으로 썼어 · 실시간 AI 생성 없음</p><button class="pill gold" type="button" id="rOut">나가기</button></section>';
 /* 12-28 기록: 1장 풀이 글도 기록에 한 번 남김(카드 번호는 위에서 이미) */
 if(!STEP&&curRec&&curRec!==INTSAVED&&window.TarotStore&&TarotStore.patch){INTSAVED=curRec;try{var syT=po.querySelector("section.sym"),pT=function(q){var e=syT&&syT.querySelector(q);if(!e)return"";return [].map.call(e.childNodes,function(z){return z.nodeType===1&&/^(I|SMALL)$/.test(z.tagName)?z.textContent+" · ":z.textContent}).join("").trim()};var dsT=pT("p.desc");TarotStore.patch(curRec,{text:[pT("p.sit"),pT("p.mo-o"),dsT,pT("p.pos"),pT("p.mo-c")||pT("p.one")].filter(Boolean).join("\n\n"),lead:((String(dsT).match(/^[^.!?]*[.!?]+/)||[dsT])[0])})}catch(_){}}
 if(!STEP){var sy0=po.querySelector("section.sym"),ds0=sy0&&sy0.querySelector("p.desc");if(ds0){var tb1=ttsBar(function(){return ttsTx(sy0)});if(tb1)ds0.parentNode.insertBefore(tb1,ds0)}}
 function swapBig(x,fx){var cc=CARDS[x.c]||{n:"",e:""},im=b.querySelector(".art img"),pl=b.querySelector(".plate");function put(){if(im){im.decoding="sync";im.src=FRONT(x.c);im.alt=cc.n;im.classList.toggle("rev",!!x.rev)}if(pl)pl.innerHTML="<b>"+esc(cc.n)+"</b><i>"+esc((cc.e||"").toUpperCase())+(x.rev?" · 역방향":"")+"</i>"}
  var u=FRONT(x.c);if(!fx||still){preImg([u],put);return}var tk=(b.__swT=(b.__swT||0)+1);preImg([u],function(){if(tk!==b.__swT)return;go2()});function go2(){var t=b.querySelector(".tl");b.querySelectorAll(".art img.xf").forEach(function(z){z.remove()});if(im){var ol=im.cloneNode();ol.classList.add("xf");ol.removeAttribute("id");ol.alt="";ol.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;will-change:opacity";im.parentNode.appendChild(ol);put();ol.animate([{opacity:1},{opacity:0}],{duration:340,easing:"ease-out",fill:"forwards"}).onfinish=function(){ol.remove()}}else put();t.animate([{scale:1},{scale:.97,offset:.4},{scale:1}],{duration:380,easing:"cubic-bezier(.3,.6,.3,1)"})}}
 if(STEP){preImg(spread.map(function(x){return FRONT(x.c)}));if(spread[0]&&spread[0].c!==idx)swapBig(spread[0],false)}

 var intReady=false;function openInt(){var f=buildInt();if(!f)return;rit.classList.add("int-on");document.documentElement.classList.add("int-m");clearTimeout(rit.__intT);rit.__intT=setTimeout(function(){if(f.classList.contains("on"))rit.classList.add("int-done")},320);
  f.scrollTop=0;requestAnimationFrame(function(){f.classList.add("on")})}
 function buildInt(){var f=rit.querySelector(".int-full");if(!f){var h=intHTML(spread);if(!h)return null;f=document.createElement("div");f.className="int-full";f.setAttribute("role","dialog");f.setAttribute("aria-label","통합 리딩");
   f.innerHTML='<button class="if-x" type="button" aria-label="통합 리딩 닫기">✕</button><div class="if-in"><p class="if-cards">'+spread.map(function(x){return esc(x.p)+' '+esc((CARDS[x.c]||{}).n||"")}).join(" · ")+'</p>'+h+'<div class="if-btns"><button class="pill ghost" type="button" data-if="card">카드로 돌아가기</button><button class="pill gold" type="button" data-if="go">계속</button></div></div>';
   rit.appendChild(f);f.addEventListener("click",function(e){var t=e.target.closest(".if-x,[data-if]");if(!t)return;clearTimeout(rit.__intT);rit.classList.remove("int-done","int-on");document.documentElement.classList.remove("int-m");f.classList.remove("on");if(t.dataset.if==="card"){var rr2=R$("rvMap")||R$("rvR");if(rr2)setTimeout(function(){try{(function(){var oy=0,oe=rr2;while(oe&&oe!==po){oy+=oe.offsetTop;oe=oe.offsetParent}if(!oe)oy=po.scrollTop+rr2.getBoundingClientRect().top-po.getBoundingClientRect().top;po.scrollTo({top:Math.max(0,oy-12),behavior:still?"auto":"smooth"})})()}catch(_){}},80)}if(t.dataset.if==="go"){var sn=po.querySelector(".sns");if(sn)setTimeout(function(){try{po.scrollTo({top:po.scrollTop+sn.getBoundingClientRect().top-po.getBoundingClientRect().top-4,behavior:still?"auto":"smooth"})}catch(_){}},80)}})}
  return f}
 function showInt(){var go=function(){if(intReady)return;var h=intHTML(spread);if(!h){var re0=R$("rvEnd");if(re0)re0.hidden=false;return}intReady=true;
   /* 2026-12-27 대표님: 아래 작은 글씨 통합 리딩은 빼고, 크게 보기 버튼으로만 · 카드와 쉽게 왔다 갔다 */
   var L=R$("rvHint")||R$("rvR");
   fillBoardKw();fillKeyGlow();var re=R$("rvEnd");if(re)re.hidden=h.indexOf('class="rv-int tk"')>=0; /* 12-28 님: 새 풀이는 굵은 결론으로 끝, 뒤 한 줄 조언 없음 */
   /* 12-28 님 "자세히 보기없이 카드 공개후 하단에 바로 뜨게": 크게 보기 버튼·옆 버튼·전체 화면 대신 통합 리딩을 맵 아래에 바로 펼침 */
   var hn=R$("rvHint");if(hn)hn.textContent="작은 카드를 누르거나 큰 카드를 좌우로 넘기면 다시 크게 볼 수 있어";
   var iw=document.createElement("div");iw.className="rv-inl";iw.innerHTML=h;L.parentNode.insertBefore(iw,L.nextSibling);var ri=iw.querySelector(".rv-int");if(ri)ri.classList.add("in");if(ri&&ri.classList.contains("tk")&&window.HBTalk&&HBTalk.board){var _tkb=function(){try{HBTalk.board(ri)}catch(_){}};var _ims=[].slice.call(ri.querySelectorAll(".tk-row img"));preImg(_ims.map(function(z){return z.src}),function(){requestAnimationFrame(_tkb)})}if(ri){var TKm=ri.classList.contains("tk");var tb=ttsBar(function(){return TKm?tkTtsText(ri):spread.map(function(x){return x.p+", "+((CARDS[x.c]||{}).n||"")+(x.rev?", 역방향":"")}).join(". ")+".\n\n"+ttsTx(ri)},TKm?function(st,i){tkTtsSync(ri,po,st,i)}:null);var sm=ri.querySelector("small"),tbd=TKm&&ri.querySelector(".tk-board");if(tb){if(tbd)tbd.insertBefore(tb,tbd.firstChild);else if(sm)sm.parentNode.insertBefore(tb,sm.nextSibling);else ri.insertBefore(tb,ri.firstChild)}if(TKm)tkFullInit(ri,po)}
   po.querySelectorAll(".rv-wait").forEach(function(z){z.classList.remove("rv-wait")})};
  if(ENG)go();else Promise.all([intLoad(),engLoad()]).then(go,go)}
 function fillBoardKw(){try{var K=ENG&&ENG.assembly&&ENG.assembly.seven_story&&ENG.assembly.seven_story.keywords;if(!K)return;var rv=R$("rvR");if(!rv)return;var TK=TALK&&(spread.length===3||spread.length===7);[].forEach.call(rv.children,function(sl,k){var x=spread[k];if(!x)return;var nm=ENG.card_order[x.c],o=K[nm]||{},kw=TK?talkKw(x):((x.rev?o.rev:o.up)||o.up||"");var ws=String(kw).split(/\s*,\s*/).filter(Boolean).slice(0,2);var q=sl.querySelector("small.kw");if(q&&ws.length)q.textContent=ws[0];var mp=rv.closest(".rv-map"),kb=mp&&mp.querySelector('.rv-kws b[data-k="'+k+'"]');if(kb&&ws.length)kb.textContent=ws[0]});rvKwPlace(rv.closest(".rv-map"))}catch(_){}}
 function fillKeyGlow(){try{var kq=R$("rvKey");if(!kq)return;var o=window.__HBSevenOut,hk=(o&&o.highlightKeywords)||[];if(!hk.length)return;kq.innerHTML=hk.slice(0,2).map(function(w){return "<span>"+esc(w)+"</span>"}).join("");requestAnimationFrame(function(){kq.classList.add("on")})}catch(_){}}
 function markCur(k){var r=R$("rvR");if(!r)return;[].forEach.call(r.children,function(z,i){z.classList.toggle("cur",i===k)});var ly=document.querySelector("#rvMap .rv-kws");if(ly)[].forEach.call(ly.children,function(z,i){z.classList.toggle("cur",i===k)})}
 /* v5: 빈 자리 7칸 맵 보드에 카드가 한 장씩 내려앉고(전체 1.2~2초), 다 놓이면 개별 해석 없이 종합 해설이 바로 이어 붙는다 */
 if(STEP){var pick=function(t){var sl=t&&t.closest(".rv-c.open");if(!sl)return;var k=+sl.dataset.k,x=spread[k];if(!x)return;markCur(k);swapBig(x,true);buzz(12)};
  var rvRow=po.querySelector("#rvR");rvRow.addEventListener("click",function(ev){pick(ev.target)});rvRow.addEventListener("keydown",function(ev){if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();pick(ev.target)}});
  var RM=false;try{RM=matchMedia("(prefers-reduced-motion:reduce)").matches}catch(_){}
  var STAG=RM?0:1000,DROP=RM?0:520;
  var cells=[].slice.call(rvRow.children);
  /* 2026-12-27 대표님 "크게 보여주고 → 자기 자리에 가서 박히고"를 한 장씩: 위 큰 카드로 보여 줌 → 잠깐 머묾 → 그 카드가 맵의 제자리로 날아가 꽂힘(눌림·빛 고리·반짝이·진동) → 다음 장.
     7장 그림은 시작 전에 다 받아 두고, 움직임은 transform·opacity만 써서 폰에서도 부드럽게. 맵을 누르면 남은 장은 바로 놓임. */
  var landOne=function(k,hit){var sl=cells[k];if(!sl||sl.classList.contains("open"))return;sl.classList.add("open","land");if(hit)sl.classList.add("hit");var kb0=sl.closest(".rv-map");kb0=kb0&&kb0.querySelector('.rv-kws b[data-k="'+k+'"]');if(kb0)kb0.classList.add("on");sl.setAttribute("role","button");sl.tabIndex=0;markCur(k);
   if(hit&&!still&&!RM){try{var sr=sl.getBoundingClientRect();sparks(sr.left+sr.width/2,sr.top+sr.height/2,1)}catch(_){}buzz([14,24,10])}};
  /* 12-28 님 "뽑고 펼치는속도…천천히넘어감 / 건너뛰기 추가": 펼치는 동안 아래 가운데 건너뛰기 버튼, 누르면 남은 카드 바로 다 놓임 */
  var skBtn=null,skHide=function(){var e=skBtn;skBtn=null;if(!e)return;e.classList.remove("on");setTimeout(function(){e.remove()},260)};
  var skShow=function(){document.querySelectorAll(".rv-skip").forEach(function(e){e.remove()});var e=document.createElement("button");e.type="button";e.className="rv-skip";e.setAttribute("aria-label","건너뛰기 · 남은 카드 바로 펼치기");e.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l8 7-8 7z M12 5l8 7-8 7z" fill="currentColor"/></svg><b>건너뛰기</b>';e.addEventListener("click",function(ev){ev.stopPropagation();skAll()});rit.appendChild(e);skBtn=e;requestAnimationFrame(function(){requestAnimationFrame(function(){if(skBtn===e)e.classList.add("on")})})};
  var skAll=function(){if(!boardDone&&!skip){skip=true;document.querySelectorAll(".fly-c").forEach(function(e){e.remove()});try{b.querySelector(".tl").getAnimations().forEach(function(z){z.cancel()})}catch(_){}finish()}skHide()};
  var boardDone=false,skip=false,finish=function(){skHide();if(boardDone)return;boardDone=true;for(var q=0;q<cells.length;q++)landOne(q,false);markCur(cells.length-1);setTimeout(showInt,RM?0:380)};
  /* 12-28 님 "세 바퀴 돌고 번쩍하고 3초 정지": 카드마다 1장 뽑기처럼 큰 카드가 세 바퀴 돌며(첫 반 바퀴 뒷면에서 새 카드로 바뀜) 펼쳐지고 → 1장 공개와 같은 금빛 번쩍(밝기 0.35 상한)·반짝이·빛 고리 2겹·튀어오름·광택, 메이저 카드는 1장처럼 메이저 연출까지 → 3초 정지 → 제자리로 날아감. 한 장 약 5.5초(회전 1.7 + 정지 3 + 날기 0.6 + 쉼 0.2). */
  var SPIN=1700,HOLD=3000,FLY=600,REST=200;
  var pop=function(x){try{var r=b.querySelector(".fc").getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;if(x&&x.c<22)majorFx(cx*2,r.top,r.height,CARDS[x.c]||{});flashAt(cx,cy);sparks(cx,cy);shock(cx,cy,2);b.querySelector(".tl").animate([{scale:1},{scale:1.1,offset:.3},{scale:.98,offset:.65},{scale:1}],{duration:680,easing:"cubic-bezier(.2,.8,.2,1)"});b.classList.remove("glint");void b.offsetWidth;b.classList.add("glint");buzz([20,40,30])}catch(_){}};
  var spinBig=function(x,done){var t=b.querySelector(".tl");if(!t||still||RM){swapBig(x,false);done();return}
   var an=t.animate([{transform:"rotateY(0deg)",easing:"cubic-bezier(.5,0,1,1)"},{transform:"rotateY(180deg)",offset:.14,easing:"cubic-bezier(0,0,.15,1)"},{transform:"rotateY(1080deg)"}],{duration:SPIN});
   setTimeout(function(){if(!skip&&!boardDone)swapBig(x,false)},SPIN*.1);
   var ok=false,fin=function(){if(ok)return;ok=true;if(!skip&&!boardDone)pop(x);done()};an.onfinish=fin;an.oncancel=fin};
  var flyTo=function(k,done){var sl=cells[k],bi=b.querySelector(".art img"),bk=sl&&sl.querySelector("i.bk");if(!sl||!bi||!bk||still){done();return}
   var a=bi.getBoundingClientRect(),z=bk.getBoundingClientRect();if(!a.width||!z.width){done();return}
   var f=document.createElement("img");f.className="fly-c";f.alt="";f.src=FRONT(spread[k].c);f.decoding="sync";
   f.style.cssText="left:"+a.left+"px;top:"+a.top+"px;width:"+a.width+"px;height:"+a.height+"px";document.body.appendChild(f);
   var sc=(sl.offsetWidth||z.width)/a.width,dx=z.left+z.width/2-(a.left+a.width/2),dy=z.top+z.height/2-(a.top+a.height/2),rot=parseFloat(getComputedStyle(sl).getPropertyValue("--rot"))||0;
   var an=f.animate([{transform:"translate(0,0) scale(1) rotate(0deg)"},
     {transform:"translate("+(dx*.45)+"px,"+(dy*.35-18)+"px) scale("+(.55+sc*.45)+") rotate("+(rot*.5)+"deg)",offset:.45},
     {transform:"translate("+dx+"px,"+dy+"px) scale("+sc+") rotate("+rot+"deg)"}],{duration:FLY,easing:"cubic-bezier(.55,0,.25,1)",fill:"forwards"});
   an.onfinish=function(){done();requestAnimationFrame(function(){f.remove()})};an.oncancel=function(){f.remove();done()}};
  var seq=function(k){if(skip||boardDone)return;if(k>=cells.length){finish();return}
   spinBig(spread[k],function(){if(skip||boardDone)return;setTimeout(function(){if(skip||boardDone)return;flyTo(k,function(){landOne(k,true);setTimeout(function(){seq(k+1)},REST)})},HOLD)})};
  var runBoard=function(){var kwF=function(){if(ENG)fillBoardKw();else engLoad().then(fillBoardKw,function(){})};if(RM){kwF();doLay();finish();return}preImg(spread.map(function(x){return FRONT(x.c)}),function(){kwF();doLay();skShow();seq(0)})};
  rvRow.addEventListener("click",function(){if(!boardDone&&!skip)skAll()},true);
  /* 큰 카드 좌우로 넘기기(손가락·마우스)·화살표 키: 펼친 카드를 차례로 다시 크게 */
  var curK=function(){var r=R$("rvR"),i=-1;if(r)[].forEach.call(r.children,function(z,j){if(z.classList.contains("cur"))i=j});return i},
   step=function(d){var r=R$("rvR");if(!r)return;var n=r.children.length,i=curK(),j=i;for(var t=0;t<n;t++){j=(j+d+n)%n;if(r.children[j].classList.contains("open"))break}if(j===i||!r.children[j].classList.contains("open"))return;markCur(j);swapBig(spread[j],true);buzz(10)};
  /* 12-29 님 "큰카드 좌우로밀어서 이동가능하게": 폰에서 손을 대면 브라우저가 터치를 가져가 넘기기가 안 먹었음 →
     가로 끌기는 직접 처리(touch-action:pan-y), 카드가 손가락을 따라오고 놓으면 옆 카드로 밀려 넘어감 */
  var sx=null,sy=0,hz=false,hdx=0,hAnim=0;b.style.touchAction="pan-y";
  var hSet=function(x,ms){b.style.transition=ms?"translate "+ms+"ms cubic-bezier(.2,.8,.2,1),opacity "+ms+"ms":"none";b.style.translate=x?x.toFixed(1)+"px 0":"";b.style.opacity=x?String(Math.max(.35,1-Math.abs(x)/(innerWidth*1.1))):""};
  var hOpenN=function(){var r=R$("rvR");return r?r.querySelectorAll(".open").length:0};
  b.addEventListener("pointerdown",function(e){if(phase!=="reveal"||e.target.closest("button,a,input"))return;clearTimeout(hAnim);sx=e.clientX;sy=e.clientY;hz=false;hdx=0},{passive:true});
  b.addEventListener("pointermove",function(e){if(sx===null)return;var dx=e.clientX-sx,dy=e.clientY-sy;if(!hz){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.2&&hOpenN()>1){hz=true;b.__hz=true;try{b.setPointerCapture(e.pointerId)}catch(_){}}else return}hdx=dx;hSet(dx,0)},{passive:true});
  var hEnd=function(){if(sx===null)return;sx=null;if(!hz){return}hz=false;var dx=hdx,W=innerWidth;if(Math.abs(dx)>Math.min(90,W*.18)){var d=dx<0?1:-1;hSet(-d*W*.7,170);hAnim=setTimeout(function(){step(d);hSet(d*W*.45,0);requestAnimationFrame(function(){requestAnimationFrame(function(){hSet(0,260);hAnim=setTimeout(function(){b.style.transition="";b.__hz=false},280)})})},175)}else{hSet(0,220);hAnim=setTimeout(function(){b.style.transition="";b.__hz=false},240)}};
  b.addEventListener("pointerup",hEnd,{passive:true});
  b.addEventListener("pointercancel",function(){if(hz){hdx=0;hEnd()}sx=null;hz=false;b.__hz=false});
  var onKey=function(e){if(!b.isConnected){removeEventListener("keydown",onKey);return}if(phase!=="reveal"||rit.classList.contains("int-on"))return;if(e.key==="ArrowRight")step(1);else if(e.key==="ArrowLeft")step(-1)};addEventListener("keydown",onKey);
  var LAY=N3?RV_LAY.n3:RV_LAY[MP.id],LINES=(!N3&&MP.line)?MP.line:null,doLay=function(){try{rvLayout(R$("rvMap"),po,LAY,LINES)}catch(_){}};
  var onRsL=function(){if(!po.isConnected){removeEventListener("resize",onRsL);return}doLay()};addEventListener("resize",onRsL);doLay();requestAnimationFrame(doLay);
  setTimeout(function(){if(ENG)fillBoardKw();doLay();try{var mp=R$("rvMap");if(mp&&rit.classList.contains("split-m")){/* 2026-12-27 미니맵 위가 잘림: 글 덩어리가 아직 30px 아래에서 올라오는 중에 위치를 재서, 다 올라온 뒤 맵 윗부분이 큰 카드 밑에 가려졌음 → 움직임과 상관없는 실제 위치(offsetTop)로 맞춤 */
var oy=0,oe=mp;while(oe&&oe!==po){oy+=oe.offsetTop;oe=oe.offsetParent}if(!oe)oy=po.scrollTop+mp.getBoundingClientRect().top-po.getBoundingClientRect().top;var vis=oy-po.scrollTop;if(vis<0||vis+mp.offsetHeight>po.clientHeight)po.scrollTo({top:Math.max(0,oy-6),behavior:(RM||still)?"auto":"smooth"})}}catch(_){}runBoard()},120);
  if(ENG)fillBoardKw();else engLoad().then(fillBoardKw,fillBoardKw)}
 if(SPLIT){po.classList.add("split");rit.classList.add("split-on");b.__po=po;SL=splitPlace(b,ty,true);po.classList.toggle("side",SL.side);
  var onRs=function(){if(!b.isConnected||!po.isConnected){removeEventListener("resize",onRs);return}SL=splitPlace(b,0,false);po.classList.toggle("side",SL.side)};addEventListener("resize",onRs);
  /* 카드(위) 위에서 끌어도 아래 풀이가 스크롤되게 */
  var ty0=null,vy=0,lt=0,mom=0;rit.addEventListener("touchstart",function(e){if(!po.isConnected||phase!=="reveal"||e.target.closest(".post,.int-full,button,a,input"))return;cancelAnimationFrame(mom);ty0=e.touches[0].clientY;vy=0;lt=performance.now()},{passive:true});
  rit.addEventListener("touchmove",function(e){if(ty0===null||b.__hz)return;var y=e.touches[0].clientY,d=ty0-y,n=performance.now();po.scrollTop+=d;vy=d/Math.max(1,n-lt);lt=n;ty0=y},{passive:true});
  rit.addEventListener("touchend",function(){if(ty0===null)return;ty0=null;if(b.__hz)return;var v=vy*16;(function st(){if(Math.abs(v)<.5)return;po.scrollTop+=v;v*=.94;mom=requestAnimationFrame(st)})()},{passive:true});
  rit.addEventListener("wheel",function(e){if(phase!=="reveal"||e.target.closest(".post,.int-full"))return;po.scrollTop+=e.deltaY},{passive:true})}
 rit.appendChild(po);
 var secs=po.querySelectorAll("section");requestAnimationFrame(function(){secs[0].classList.add("in")});
 var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting)en.target.classList.add("in")})},{root:po,threshold:.2});secs.forEach(function(x){io.observe(x)});
 var raf=0;po.addEventListener("scroll",function(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;var st=po.scrollTop;if(SPLIT)return; /* 12-28 님 "최하단 나가기 버튼만으로 나갈수있음": 끝까지 내려도 저절로 안 나감 */b.style.top=(-st)+"px";burst.style.opacity=Math.max(0,1-st/300);
   })},{passive:true});
 ritSky.setGap(50);rit.classList.add("rv-on");R$("rOut").onclick=xOut;
 if(friend)wireShare(friend,idx,isRev);
 else{R$("pFr").addEventListener("submit",function(e){e.preventDefault();var n=cleanName(R$("pName").value);if(!n){R$("pName").focus();R$("pName").placeholder="떠오르는 이름을 적어 줘";return}close();dive("today",n)});
  R$("rAgain").onclick=function(){if(paidR){location.href="/menu.html"+(paidR.qid&&/^q\d{1,2}$/.test(paidR.qid)?"?q="+paidR.qid:"")+"#reading";return}close();dive(topic,"")};
  wireMine(spread.length?spread:[{c:idx,rev:isRev,p:""}],QQ&&QQ.q?String(QQ.q):((tp&&tp.name)||"오늘 밤의 한 장")+(ST?" · "+ST.name:""),MO?MO[1]:(isRev?S1.rev:S1.up))}
 /* 첫 화면: 아래에 뭐가 더 있다는 걸 살짝 보여줌 */
 if(SPLIT)return;
 var cue=document.createElement("div");cue.className="p-cue";cue.innerHTML="<span>아래로 내려 봐</span><i></i>";cue.style.top=(ty+bh+18)+"px";rit.appendChild(cue);po.addEventListener("scroll",function(){cue.classList.toggle("off",po.scrollTop>20)},{passive:true})}
/* 한 장 결과 자리: 폰=위 반(카드 높이 = 위 영역의 96%, 위 여백 8px), 넓은 가로 화면=왼쪽 반(최대 80vh). 카드 비율은 덱 비율(DAR) 그대로 */
function splitPlace(b,ty,anim){var W=innerWidth,H=innerHeight,side=W>=1024&&W>H,ar=DAR(),aw=side?W/2:W,SC=44,ch=side?Math.min(H*.8,(aw-64)*ar):Math.min((W-2*SC)*ar,H*.6),cw=ch/ar,
 /* 12-28: 좌우 분할(넓은 가로)에서 카드와 글 사이 가운데 여백이 넓다 → 카드+간격+글 묶음을 화면 가운데로 모음(카드·글 크기는 그대로) */
 gapS=side?Math.round(Math.max(36,Math.min(72,W*.036))):0,twS=side?Math.max(300,Math.min(560,W-cw-gapS-32)):0,stS=side?Math.max(16,(W-(cw+gapS+twS))/2):0,
 cx=side?stS+cw/2:aw/2,cy=side?H/2:8+ch/2,ah=side?H:Math.round(8+ch+2);
 if(!side&&b.__po)b.__po.style.top=ah+"px";else if(b.__po)b.__po.style.top="";
 var de=document.documentElement;de.style.setProperty("--ah",ah+"px");de.style.setProperty("--sc",Math.max(44,(W-cw)/2)+"px");
 if(side){de.style.setProperty("--tw",Math.round(Math.min(560,twS))+"px");de.style.setProperty("--pl",Math.round(stS+cw+gapS-12)+"px")}else{de.style.removeProperty("--tw");de.style.removeProperty("--pl")}
 burstAt(cx,cy);
 de.classList.toggle("split-m",!side);rit.classList.toggle("split-m",!side);
 var bw0=parseFloat(b.style.width),bh0=parseFloat(b.style.height),tr=function(x,y,s){return "translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px) scale("+s.toFixed(4)+")"};
 function fin(){b.getAnimations().forEach(function(z){z.cancel()});b.style.top="0px";b.style.width=cw+"px";b.style.height=ch+"px";b.style.setProperty("--bw",cw+"px");b.style.transform=tr(cx-cw/2,cy-ch/2,1)}
 if(anim&&!still){var a=b.animate([{transform:tr(W/2-bw0/2,ty,1)},{transform:tr(cx-bw0/2,cy-bh0/2,ch/bh0)}],{duration:700,easing:"cubic-bezier(.2,.8,.2,1)",fill:"forwards"});a.onfinish=fin}else fin();
 return {side:side,ch:ch,cw:cw,ah:ah}}
function goHome(){phase="home";var sh=R$("shop");scrollTo(0,sh.offsetTop-56);rit.classList.add("leave");setTimeout(function(){close();burst.style.opacity=""},580)}

/* ===== 친구 점: 공유 이미지·링크·받은 화면 ===== */
var S1=(window.SITE&&SITE.oneline)||{up:"",rev:""};
function esc(t){return String(t).replace(/[&<>"']/g,function(m){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]})}
function cleanName(t){return String(t||"").replace(/[<>\\/"'`{}]/g,"").trim().slice(0,10)}
var imgCache={};function loadImg(src){return imgCache[src]||(imgCache[src]=new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i)};i.onerror=no;i.src=src}))}
function wrapText(cx,t,x,y,max,lh){var w=t.split(" "),line="",yy=y;for(var i=0;i<w.length;i++){var test=line?line+" "+w[i]:w[i];if(cx.measureText(test).width>max&&line){cx.fillText(line,x,yy);line=w[i];yy+=lh}else line=test}cx.fillText(line,x,yy);return yy}
function rr(cx,x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
/* 12-28 님 "공유시 가는 이미지도 처음버젼임": 공유 그림에 지금 로고·글꼴. 로고 바탕(남색)은 밝은 쪽만 겹쳐서 안 보이게 */
function loadLogo(){return loadImg("/assets/brand/logo.webp?v=2").catch(function(){return null})}
function drawLogo(cx,lg,W,y,k){if(!lg){cx.fillText("✦ 한밤타로",W/2,y+88*k);return}var w=400*k,h=w*lg.height/lg.width;cx.save();cx.globalCompositeOperation="lighten";cx.drawImage(lg,W/2-w/2,y,w,h);cx.restore()}
function drawShare(cv,name,idx,isRev){var W=cv.width,H=cv.height,k=W/1080,cx=cv.getContext("2d"),c=CARDS[idx]||{n:"",a:"",r:""};
 return Promise.all([loadImg(FRONT(idx)),loadLogo()]).then(function(z){var im=z[0],lg=z[1];
  var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#3e2469");g.addColorStop(.55,"#241442");g.addColorStop(1,"#0f091a");cx.fillStyle=g;cx.fillRect(0,0,W,H);
  var rg=cx.createRadialGradient(W/2,H*.42,10,W/2,H*.42,W*.75);rg.addColorStop(0,"rgba(243,220,154,.35)");rg.addColorStop(1,"rgba(243,220,154,0)");cx.fillStyle=rg;cx.fillRect(0,0,W,H);
  var seed=idx*97+7;function rnd(){seed=(seed*9301+49297)%233280;return seed/233280}
  for(var i=0;i<260;i++){cx.globalAlpha=.3+rnd()*.7;cx.fillStyle=i%7?"#fff":"#f3dc9a";cx.beginPath();cx.arc(rnd()*W,rnd()*H,(rnd()*2.2+.4)*k,0,6.283);cx.fill()}cx.globalAlpha=1;
  cx.save();cx.translate(W/2,H*.44);cx.strokeStyle="rgba(243,220,154,.35)";cx.lineWidth=2*k;cx.beginPath();cx.arc(0,0,440*k,0,6.283);cx.stroke();cx.setLineDash([6*k,12*k]);cx.beginPath();cx.arc(0,0,380*k,0,6.283);cx.stroke();cx.restore();
  cx.textAlign="center";cx.fillStyle="#f3dc9a";cx.font="800 "+(34*k)+"px 'Gowun Batang','Nanum Myeongjo','Noto Serif KR','Noto Serif CJK KR',AppleMyungjo,Batang,serif";drawLogo(cx,lg,W,52*k,k);
  cx.fillStyle="#fff";cx.font="800 "+(64*k)+"px 'Gowun Batang','Nanum Myeongjo','Noto Serif KR','Noto Serif CJK KR',AppleMyungjo,Batang,serif";cx.fillText((name||"친구")+"님을 위한",W/2,268*k);cx.fillText("오늘의 카드",W/2,348*k);
  var cw=520*k,ch=cw*DAR(),x=W/2-cw/2,y=H*.44-ch/2+20*k;
  cx.save();cx.shadowColor="rgba(243,220,154,.7)";cx.shadowBlur=60*k;rr(cx,x-12*k,y-12*k,cw+24*k,ch+24*k,30*k);cx.fillStyle="#f3dc9a";cx.fill();cx.restore();
  cx.save();rr(cx,x,y,cw,ch,20*k);cx.clip();if(isRev){cx.translate(W/2,y+ch/2);cx.rotate(Math.PI);cx.drawImage(im,-cw/2,-ch/2,cw,ch)}else cx.drawImage(im,x,y,cw,ch);cx.restore();
  var ty=y+ch+110*k;cx.fillStyle="#fff";cx.font="900 "+(76*k)+"px 'Gowun Batang','Nanum Myeongjo','Noto Serif KR','Noto Serif CJK KR',AppleMyungjo,Batang,serif";cx.fillText(c.n,W/2,ty);
  cx.fillStyle="#f3dc9a";cx.font="700 "+(34*k)+"px 'Gowun Batang','Nanum Myeongjo','Noto Serif KR','Noto Serif CJK KR',AppleMyungjo,Batang,serif";cx.fillText((isRev?"역방향":"정방향")+" · "+(isRev?c.r:c.a),W/2,ty+66*k);
  cx.fillStyle="rgba(255,255,255,.85)";cx.font="500 "+(34*k)+"px 'Gowun Batang','Nanum Myeongjo','Noto Serif KR','Noto Serif CJK KR',AppleMyungjo,Batang,serif";wrapText(cx,isRev?S1.rev:S1.up,W/2,ty+140*k,860*k,50*k);
  cx.fillStyle="rgba(255,255,255,.55)";cx.font="600 "+(28*k)+"px 'Gowun Batang','Nanum Myeongjo','Noto Serif KR','Noto Serif CJK KR',AppleMyungjo,Batang,serif";cx.fillText("너도 누군가를 떠올려 봐 → 한밤타로",W/2,H-80*k);
 })}
/* 12-31 공유 미리보기: 카드마다 그림 있는 c/N.html 로 보냄(카톡·문자 미리보기에 그 카드가 보임), 그 페이지가 바로 ?to= 화면으로 넘겨 줌 */
function shareURL(name,idx,isRev){return location.origin+"/c/"+idx+".html?to="+encodeURIComponent(name)+"&r="+(isRev?1:0)}
function wireShare(name,idx,isRev){var cv=document.createElement("canvas");cv.width=1080;cv.height=1920;var url=shareURL(name,idx,isRev),msg=R$("shMsg"),ready=drawShare(cv,name,idx,isRev),blobP=ready.then(function(){return new Promise(function(r){cv.toBlob(r,"image/png")})});
 var text=name+"님, 너를 떠올리며 뽑은 카드야 ✦";
 /* 12-28 님 "친구 보내면 링크도 같이 가야징": 그림 파일과 같이 보내면 글·링크를 버리는 메신저가 있어서 링크만 보냄(그림은 이미지 저장 버튼) */
 R$("shGo").onclick=function(){
   /* 01-01 님 "누르면 카톡 창이 올라와야지": tabs.js HBShare (카카오 키 있으면 카톡 창 → 폰 공유창 → 복사+안내) */
   if(window.HBShare)return HBShare({title:"한밤타로 · "+name+"님에게 온 카드",text:text,url:url,img:location.origin+"/assets/share/c/"+idx+".jpg",button:"카드 뒤집어 보기"});
   if(navigator.share)return navigator.share({title:"한밤타로",text:text,url:url}).catch(function(){});
   return copy(text+" "+url).then(function(){msg.textContent="이 기기엔 공유창이 없어서 글과 링크를 복사했어. 메신저에 붙여 넣어 줘."})};
 R$("shSave").onclick=function(){blobP.then(function(b){var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="modu-tarot-"+idx+".png";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);msg.textContent="이미지를 저장했어."})};
 R$("shCopy").onclick=function(){copy(url).then(function(){msg.textContent="링크를 복사했어."})};
 ready.then(function(){var im=new Image();im.className="share-prev";im.alt="보낼 이미지 미리보기";im.src=cv.toDataURL("image/jpeg",.7);var row=R$("shGo").closest(".share-row");row.parentNode.insertBefore(im,row)});}
/* 2026-12-26 리딩 끝 3단계: 1 리딩 저장(그림) · 2 친구에게 공유 · 3 친구 거 뽑아 주기 */
function drawMine(cv,items,title,closing){var W=cv.width,H=cv.height,k=W/1080,cx=cv.getContext("2d"),F="'Gowun Batang','Nanum Myeongjo','Noto Serif KR','Noto Serif CJK KR',AppleMyungjo,Batang,serif",n=items.length;
 return Promise.all(items.map(function(x){return loadImg(FRONT(x.c)).catch(function(){return null})}).concat(loadLogo())).then(function(ims){var lg=ims.pop();
  var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#3e2469");g.addColorStop(.55,"#241442");g.addColorStop(1,"#0f091a");cx.fillStyle=g;cx.fillRect(0,0,W,H);
  var seed=(items[0]?items[0].c:1)*97+7;function rnd(){seed=(seed*9301+49297)%233280;return seed/233280}
  for(var i=0;i<220;i++){cx.globalAlpha=.3+rnd()*.7;cx.fillStyle=i%7?"#fff":"#f3dc9a";cx.beginPath();cx.arc(rnd()*W,rnd()*H,(rnd()*2.2+.4)*k,0,6.283);cx.fill()}cx.globalAlpha=1;
  cx.textAlign="center";cx.fillStyle="#f3dc9a";cx.font="800 "+(34*k)+"px "+F;drawLogo(cx,lg,W,44*k,k);
  cx.fillStyle="#fff";cx.font="800 "+(56*k)+"px "+F;cx.fillText(title||"오늘 밤의 카드",W/2,256*k);
  var cols=n<=1?1:n<=3?n:4,rows=Math.ceil(n/cols),gap=28*k,cw=n<=1?520*k:Math.min(300*k,(W-120*k-(cols-1)*gap)/cols),ch=cw*DAR(),lab=n<=1?150*k:104*k,gh=rows*(ch+lab)+(rows-1)*24*k,top=300*k+Math.max(0,(1240*k-gh)/2);
  items.forEach(function(x,i){var r=Math.floor(i/cols),inRow=Math.min(cols,n-r*cols),c=i-r*cols,rw=inRow*cw+(inRow-1)*gap,X=W/2-rw/2+c*(cw+gap),Y=top+r*(ch+lab+24*k),im=ims[i],cc=CARDS[x.c]||{n:""};
   cx.save();cx.shadowColor="rgba(243,220,154,.55)";cx.shadowBlur=30*k;rr(cx,X-5*k,Y-5*k,cw+10*k,ch+10*k,16*k);cx.fillStyle="#f3dc9a";cx.fill();cx.restore();
   cx.save();rr(cx,X,Y,cw,ch,12*k);cx.clip();cx.fillStyle="#2a1750";cx.fillRect(X,Y,cw,ch);if(im){if(x.rev){cx.translate(X+cw/2,Y+ch/2);cx.rotate(Math.PI);cx.drawImage(im,-cw/2,-ch/2,cw,ch)}else cx.drawImage(im,X,Y,cw,ch)}cx.restore();
   var ly=Y+ch+(n<=1?70:40)*k;if(x.p){cx.fillStyle="#f3dc9a";cx.font="700 "+(26*k)+"px "+F;cx.fillText(x.p,X+cw/2,ly);ly+=40*k}
   var fs=(n<=1?64:32)*k;cx.fillStyle="#fff";cx.font="800 "+fs+"px "+F;var nm=cc.n+(x.rev?" · 역":"");while(cx.measureText(nm).width>cw+20*k&&fs>18*k){fs-=2*k;cx.font="800 "+fs+"px "+F}cx.fillText(nm,X+cw/2,ly)});
  if(closing){cx.fillStyle="rgba(255,255,255,.85)";cx.font="500 "+(32*k)+"px "+F;wrapText(cx,closing,W/2,H-250*k,880*k,48*k)}
  cx.fillStyle="rgba(255,255,255,.55)";cx.font="600 "+(26*k)+"px "+F;cx.fillText("한밤타로 · 하루 한 장, 스스로에게 묻는 시간",W/2,H-70*k)})}
function wireMine(items,title,closing){var cv=document.createElement("canvas");cv.width=1080;cv.height=1920;var msg=R$("svMsg"),url=location.origin+"/"+(items&&items[0]&&items[0].c!=null?"c/"+items[0].c+".html":""),d=new Date(),fn="hanbam-reading-"+d.getFullYear()+("0"+(d.getMonth()+1)).slice(-2)+("0"+d.getDate()).slice(-2)+".png",
  ready=drawMine(cv,items,title,closing),blobP=ready.then(function(){return new Promise(function(r){cv.toBlob(r,"image/png")})}),text="오늘 밤 한밤타로에서 펼친 내 카드야 ✦";
 (R$("svImg")||{}).onclick=function(){var me=this;blobP.then(function(b){var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=fn;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);me.textContent="저장했어 ✓"})};
 R$("svShare").onclick=function(){var sImg=location.origin+"/assets/share/c/"+(items&&items[0]?items[0].c:0)+".jpg";if(window.HBShare&&(HBShare.kakaoOn()||HBShare.inKakao||!navigator.share))return HBShare({title:"한밤타로",text:text,url:url,img:sImg});blobP.then(function(b){var f=new File([b],fn,{type:"image/png"});
   if(navigator.canShare&&navigator.canShare({files:[f]})){copy(url).then(function(){msg.textContent="링크도 복사해 뒀어. 그림만 갔으면 대화창에 붙여 넣어 줘."},function(){});return navigator.share({files:[f],text:text+" "+url})}
   if(navigator.share)return navigator.share({title:"한밤타로",text:text,url:url});
   return copy(text+" "+url).then(function(){msg.textContent="이 기기엔 공유창이 없어서 글과 링크를 복사했어. 메신저에 붙여 넣어 줘."})}).catch(function(){})};
 R$("svCopy").onclick=function(){copy(text+" "+url).then(function(){msg.textContent="링크를 복사했어."})}}
function copy(t){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t);return new Promise(function(ok){var ta=document.createElement("textarea");ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand("copy")}catch(_){}ta.remove();ok()})}
R$("frForm").addEventListener("submit",function(e){e.preventDefault();var n=cleanName(R$("frName").value);if(!n){R$("frName").focus();R$("frName").placeholder="떠오르는 이름을 적어 줘";return}
 if(window.DalStore&&DalStore.friendLeft()<=0&&!noLimit()){var fm=document.querySelector(".fr-left");if(fm){fm.textContent="친구에게 건네는 별은 하루 5번까지야. 내일 0시에 다시 채워져.";fm.classList.add("warn")}return}
 dive("today",n)});
function frLeft(){var fm=document.querySelector(".fr-left");if(fm&&window.DalStore)fm.textContent="오늘 건넬 수 있는 별 "+DalStore.friendLeft()+"번 남았어 · 하루 5번 무료"}
addEventListener("load",frLeft);addEventListener("pageshow",frLeft);

/* 대문 → 우주로 내려가기 → 카드 원 (자체 코드) */
var dv=R$("dive"),dcv=R$("diveCv"),dcx=dcv.getContext("2d"),dL=R$("dLines"),dPaths=dL.querySelectorAll("path"),dCap=R$("dCap"),dSt=R$("dSteps").children,dFl=R$("dFlash"),dPh=dv.querySelector(".photo"),diving=false,dT0=0,dDur=4800,dArg=null,dStars=[],dW,dH,dDpr=Math.min(window.HB_LITE?1:1.5,devicePixelRatio||1),dLast=0,dCapI=-1;
function ez(x){x=Math.max(0,Math.min(1,x));return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2}
function cl(x){return Math.max(0,Math.min(1,x))}
function dSize(){dW=dv.clientWidth;dH=dv.clientHeight;dcv.width=dW*dDpr;dcv.height=dH*dDpr;dcx.setTransform(dDpr,0,0,dDpr,0,0);dStars=[];var n=Math.round(Math.min(520,dW*dH/2600));for(var i=0;i<n;i++)dStars.push(nStar(Math.random()))}
function nStar(z){return{x:(Math.random()*2-1)*1.2,y:(Math.random()*2-1)*1.2,z:z||1,px:null,py:null,g:Math.random()<.12}}
function caps(f){return f?[["숨 한 번 고르고","선을 따라 들어가"],[esc(f)+"님을 떠올려","얼굴 하나, 목소리 하나"],["더 깊이, 별 사이로",""],[esc(f)+"님 카드가 기다리고 있어",""]]:[["숨 한 번 고르고","선을 따라 들어가"],["마음에 걸리는 거 하나만","떠올리면 돼"],["더 깊이, 별 사이로",""],["78장이 기다리고 있어",""]]}
/* 12-30 님 "관리자 테스트": 님 구글 계정으로 로그인했을 때만 하루 제한 없음 (dal.js 관리자 확인, 주소로는 못 켬) */
function noLimit(){try{return !!(window.HB_FREE&&HB_FREE.admin&&HB_FREE.admin())}catch(_){return false}} /* 01-02 님 "관리자는 전부 열어": 운영자 계정이면 하루 횟수 제한 없음 */
function limitNote(){var t=document.querySelector(".lim");if(!t){t=document.createElement("div");t.className="lim";t.setAttribute("role","status");document.body.appendChild(t)}t.innerHTML="오늘 밤의 한 장은 하루 한 번이야. 달빛을 채우면 더 펼칠 수 있고, 친구에게 건네는 별은 하루 5번 무료야.<br><a href=\"/menu.html#reading\">리딩 고르기</a> · <a href=\"/moon-lake.html\">달빛 호수</a>";t.classList.remove("on");void t.offsetWidth;t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove("on")},8000)}
function dive(tp,fr){th1Load();if(diving)return;if(!rit.hidden)return;if(!fr&&!(RD&&RD.type===tp)&&!noLimit()&&window.TarotStore&&TarotStore.freeLeft()<=0){limitNote();return}preSky();
 if(still){open(tp,fr);return}
 diving=true;dArg=[tp,fr];var g=document.querySelector(".gate");if(scrollY<g.offsetHeight)scrollTo(0,g.offsetHeight);
 document.body.classList.add("lock");dv.hidden=false;loadPhoto(dPh);gateSky.stop();dSize();
 dPaths.forEach(function(p){p.style.strokeDashoffset=1000});dL.style.transform="";dL.style.opacity=1;dFl.style.opacity=0;dCap.className="d-cap";dCapI=-1;for(var i=0;i<dSt.length;i++)dSt[i].className="";
 dv._c=caps(fr);diveLen();dv.classList.remove("out");void dv.offsetWidth;dv.classList.add("on");setTimeout(function(){document.documentElement.classList.remove("rd-go")},1100);dT0=performance.now()-(dv._seen?dDur*.75:0);dLast=performance.now();requestAnimationFrame(dFrame)}
function dFrame(now){if(!diving)return;var t=cl((now-dT0)/dDur),dt=Math.max(0,Math.min(50,now-dLast))/1000;dLast=now;
 /* 1) 선 세 줄이 차례로 그려짐 */
 for(var i=0;i<dPaths.length;i++)dPaths[i].style.strokeDashoffset=1000*(1-ez((t-.03-(i%3)*.07)/.3));
 /* 2) 아래로 내려가기: 선은 위로 지나가고, 사진은 가까워지고, 별은 위로 흐름 */
 var e=ez((t-.36)/.5);
 dL.style.transform="translateY("+(-e*115)+"%) scaleY("+(1+e*2.2)+")";dL.style.opacity=1-cl((t-.6)/.22);
 dPh.style.transform="scale("+(1.04+e*1.5)+") translateY("+(-e*14)+"%)";
 var sp=.06+ .9*e+ .25*ez((t-.12)/.3);
 var vx=dW/2,vy=dH*.64,k=Math.min(dW,dH)*.55;
 dcx.clearRect(0,0,dW,dH);
 for(var j=0;j<dStars.length;j++){var s=dStars[j];s.z-=sp*dt*(.6+.4*s.z);if(s.z<=.03){dStars[j]=nStar(1);continue}
  var sx=vx+s.x/s.z*k,sy=vy+s.y/s.z*k-(1-s.z)*dH*.35*e;
  if(sx<-60||sx>dW+60||sy<-60||sy>dH+60){dStars[j]=nStar(1);continue}
  var a=cl((1-s.z)*1.6),w=Math.max(.6,(1-s.z)*2.6);dcx.strokeStyle=s.g?"rgba(243,220,154,"+a+")":"rgba(255,255,255,"+a+")";dcx.lineWidth=w;dcx.lineCap="round";dcx.beginPath();
  if(s.px==null){dcx.moveTo(sx,sy);dcx.lineTo(sx+.1,sy+.1)}else{dcx.moveTo(s.px,s.py);dcx.lineTo(sx,sy)}dcx.stroke();s.px=sx;s.py=sy}
 /* 3) 단계 글자 하나씩 */
 var ci=t<.05?-1:t<.27?0:t<.48?1:t<.68?2:t<.88?3:-2;
 if(ci!==dCapI){dCapI=ci;dCap.classList.remove("in");if(ci>=0)(function(c){setTimeout(function(){if(dCapI!==ci)return;dCap.innerHTML=c[0]+(c[1]?"<small>"+c[1]+"</small>":"");dCap.classList.add("in")},ci===0?0:220)})(dv._c[ci]);for(var q=0;q<dSt.length;q++)dSt[q].className=q<=ci||ci===-2?"on":""}
 /* 4) 빛이 터지면서 카드 원으로 */
 dFl.style.opacity=(cl((t-.86)/.12)*.35).toFixed(3);
 if(t>=1){diving=false;open(dArg[0],dArg[1]);setTimeout(function(){dv.classList.add("out");setTimeout(function(){dv.hidden=true;dv.classList.remove("on","out")},460)},120);return}
 requestAnimationFrame(dFrame)}
R$("dSkip").onclick=function(){dT0=performance.now()-dDur*.9};
/* 12-28 님 "내려가는연출 하루한번만": 아래로 내리면 바로 뽑기로 가는 자동 연출은 그날(한국 시간 자정 기준) 한 번만 나온다. 이미 본 날에는 스크롤해도 자동으로 들어가지 않는다(버튼으로는 들어감). */
function diveSeenToday(){try{var d=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);return localStorage.getItem("hbDiveDay")===d}catch(_){return false}}
function diveLen(){var d=new Date(Date.now()+9*3600e3).toISOString().slice(0,10),k="hbDiveDay",seen;try{seen=localStorage.getItem(k)===d;localStorage.setItem(k,d)}catch(_){seen=false}
 dDur=4800;dv.style.transition=seen?"opacity .18s ease":"";dv._seen=seen}
/* 대문에서 아래로 내리면 자동으로 들어가기 */
var armed=scrollY<40,gateEl=document.querySelector(".gate"),lastY=scrollY;
var jumpT=0;function jumpHold(){jumpT=Date.now()+1600}if(location.hash.length>1)jumpHold();addEventListener("hashchange",jumpHold);document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(a&&a.getAttribute("href").length>1)jumpHold()},true);
addEventListener("scroll",function(){var y=scrollY,h=gateEl.offsetHeight;if(y<h*.08)armed=true;
 var f=R$("gFr"),fn=cleanName(R$("gName").value);if(armed&&Date.now()>jumpT&&!diving&&rit.hidden&&R$("gift").hidden&&!diveSeenToday()&&y>lastY&&y>h*.3&&y<h&&(f.hidden||fn)){armed=false;dive("today",f.hidden?"":fn)}
 lastY=y},{passive:true});
R$("gFrBtn").onclick=function(){var f=R$("gFr");f.hidden=false;document.querySelector(".gate .scroll-cue").style.opacity=0;R$("gName").focus({preventScroll:true})};
R$("gFr").addEventListener("submit",function(e){e.preventDefault();var n=cleanName(R$("gName").value);if(!n){R$("gName").focus();R$("gName").placeholder="떠오르는 이름을 적어 줘";return}armed=false;dive("today",n)});
addEventListener("resize",function(){if(diving)dSize()});
/* 예시 이미지 */
drawShare(R$("frMock"),"지민",17,false).catch(function(){});
/* 받은 링크로 들어온 경우 */
(function(){if(ROUTE.kind!=="gift"||ROUTE_DONE)return;var ci=ROUTE.c;if(ci>=CARDS.length)return;ROUTE_DONE=true;var n=cleanName(ROUTE.to),isR=ROUTE.r,c=CARDS[ci],gift=R$("gift");
 gift.innerHTML='<div class="g-top"><div class="gc" id="gc" role="button" tabindex="0" aria-label="카드 뒤집기"><div class="in"><div class="bk">'+(ISPK()?'<img src="'+PK()+'back.webp" alt="" style="width:100%;height:100%;object-fit:cover;display:block">':backSVG(DEF).replace("<svg ",'<svg xmlns="http://www.w3.org/2000/svg" '))+'</div><div class="fc"><img src="'+FRONT(ci)+'" alt="'+c.n+'"'+(isR?' class="rev"':'')+'></div></div></div></div><div class="g-pan"><p class="from">누군가 너를 떠올리며 뽑은 카드</p><h2>'+(n?esc(n)+'님의':'너의')+' 오늘의 카드</h2><p class="tap" id="gTap">카드를 눌러 살며시 뒤집어 봐</p><div class="res" id="gRes" hidden><h3>'+c.n+'</h3><p>'+(isR?"역방향":"정방향")+' · '+(isR?c.r:c.a)+'</p><p>'+esc(isR?S1.rev:S1.up)+'</p></div><div class="btns" id="gBtns" hidden><a class="pill gold" href="#friend" id="gBack">나도 누군가에게 별 건네기 ✦</a><button class="pill ghost" type="button" id="gMine">나의 한 장 만나기</button></div></div>';gift.classList.add("split");
 gift.hidden=false;document.body.classList.add("lock");
 function flip(){var g=R$("gc");if(g.classList.contains("flip"))return;g.classList.add("flip");R$("gTap").hidden=true;setTimeout(function(){R$("gRes").hidden=false;R$("gBtns").hidden=false},700)}
 R$("gc").onclick=flip;R$("gc").onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();flip()}};
 function shut(){gift.hidden=true;document.body.classList.remove("lock");routeDrop(ROUTE.drop)}
 R$("gBack").onclick=function(e){e.preventDefault();shut();scrollTo(0,0);R$("gFr").hidden=false;document.querySelector(".gate .scroll-cue").style.opacity=0;setTimeout(function(){R$("gName").focus({preventScroll:true})},300)};
 R$("gMine").onclick=function(){shut();dive("today","")};})();

});
