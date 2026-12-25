{
const $=i=>document.getElementById(i),N=STOPS.length,INK=['#e2703a','#f2c62e','#2a9150','#cf6ea4'];
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const HEROES=[['Tiger','tiger-face','#d8262c'],['Panda','panda','#2457c5'],['Lion','lion','#7a2fa0'],['Penguin','penguin','#e0207a']];
// name, fewest and most stops for a right answer, how often the computer is right. The exact number stays secret until the answer is in,
// so nobody can pick a level to land on a stop they like.
const LEVELS={1:['Easy',1,4,.85],2:['Medium',3,7,.65],3:['Hard',6,10,.45]},stepsFor=v=>LEVELS[v][1]+Math.floor(Math.random()*(LEVELS[v][2]-LEVELS[v][1]+1)),levelFor=n=>Math.ceil(n/2),AN={1:'an easy',2:'a medium',3:'a hard'};
const WAITPAY=6,QUICKWAIT=3,CONTS=['Asia','Europe','Africa','North America','South America','Oceania'];
let S=null,sound=true,ac=null,FAST=false;

// ---------- pictures ----------
const url={},img={};let dirty=true;
const load=(k,svg)=>{url[k]=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),f=k.startsWith('flag:');c.width=f?160:256;c.height=f?120:256;c.getContext('2d').drawImage(im,0,0,c.width,c.height);img[k]=c;dirty=true};im.src=url[k]};
for(const k in ART)load(k,ART[k]);for(const k in FLAGS)load('flag:'+k,FLAGS[k]);

// ---------- route ----------
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
const along=(i,t)=>{const a=STOPS[i-1]||STOPS[i],b=STOPS[i],c=STOPS[i+1]||b,d=STOPS[i+2]||c;return [cr(a.x,b.x,c.x,d.x,t),cr(a.y,b.y,c.y,d.y,t)]};
const route=new Path2D();route.moveTo(STOPS[0].x,STOPS[0].y);for(let i=0;i<N-1;i++)for(let k=1;k<=16;k++)route.lineTo(...along(i,k/16));
const shapes=INK.map((_,c)=>{const p=new Path2D();LAND.filter(l=>l[0]===c).forEach(l=>p.addPath(new Path2D(l[1])));return p});
const kind=s=>/^[csrh]/.test(s.ev)?'good':/^g/.test(s.ev)?(+s.ev.slice(1)>STOPS.indexOf(s)+1?'trip':'bad'):s.ev==='F'||!s.ev?'home':'bad';
STOPS.forEach(s=>s.kind=kind(s));const RING={good:'#f4c623',bad:'#d8262c',trip:'#2457c5',home:'#1c8748'};

// ---------- drawing ----------
const cv=$('cv'),g=cv.getContext('2d'),M=150;let vw=0,vh=0,dpr=1;
const cam={x:2300,y:700,k:.8,tx:2300,ty:700,tk:.8,follow:true};let trip=null,frame=null;
const fitK=()=>Math.min(vw/(MAPW+2*M),vh/(MAPH+2*M)),nearK=()=>Math.max(.62,Math.min(1.05,Math.min(vw/520,vh/430)));
const size=()=>{const r=cv.getBoundingClientRect();vw=r.width;vh=r.height;dpr=Math.min(2,devicePixelRatio||1);cv.width=vw*dpr;cv.height=vh*dpr;dirty=true};
const roSize=new ResizeObserver(size);roSize.observe(cv);
const flagsRow=['bd','np','jp','am','us','gb','ch','tr','nl','at','fi','lu','gr','pt','ie','be','it','de','fr','kr','cn','tj','ir','lk','br','ke','eg','au'];
const text=(t,x,y,px,fill,stroke,w)=>{g.font=`700 ${px}px "Baloo 2","Trebuchet MS",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.strokeText(t,x,y)}g.fillStyle=fill;g.fillText(t,x,y)};
const pic=(k,x,y,s,h=s)=>{if(img[k])g.drawImage(img[k],x-s/2,y-h/2,s,h)};
const pos=p=>p.at||[STOPS[Math.max(0,p.sq-1)].x,STOPS[Math.max(0,p.sq-1)].y];
function draw(){
  const {x,y,k}=cam;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#7fc4e3';g.fillRect(0,0,vw,vh);
  g.setTransform(dpr*k,0,0,dpr*k,dpr*(vw/2-x*k),dpr*(vh/2-y*k));
  const L=x-vw/2/k-160,R=x+vw/2/k+160,T=y-vh/2/k-160,B=y+vh/2/k+160,see=(a,b)=>a>L&&a<R&&b>T&&b<B;
  // printed frame with flags
  g.fillStyle='#fff';g.fillRect(-M,-M,MAPW+2*M,MAPH+2*M);
  let n=0;const fl=(a,b)=>{if(see(a,b)){pic('flag:'+flagsRow[n%flagsRow.length],a,b,88,66);g.strokeStyle='#1f2466';g.lineWidth=2;g.strokeRect(a-44,b-33,88,66)}n++};
  for(let a=-M+60;a<MAPW+M;a+=(MAPW+2*M-120)/29)fl(a,-M+50),fl(a,MAPH+M-50);
  for(let i=1;i<16;i++){const b=-M+50+i*(MAPH+2*M-100)/16;fl(-M+60,b);fl(MAPW+M-60,b)}
  g.fillStyle='#b8322a';g.fillRect(-34,-34,MAPW+68,MAPH+68);g.fillStyle='#fff';g.fillRect(-18,-18,MAPW+36,MAPH+36);g.fillStyle='#1f2466';g.fillRect(-10,-10,MAPW+20,MAPH+20);g.fillStyle='#7fc4e3';g.fillRect(0,0,MAPW,MAPH);
  g.save();g.beginPath();g.rect(0,0,MAPW,MAPH);g.clip();
  g.lineJoin='round';shapes.forEach((p,i)=>{g.fillStyle=INK[i];g.fill(p);g.strokeStyle='#4a3a4a';g.lineWidth=1.4;g.stroke(p)});
  g.restore();
  for(const [t,a,b] of CONTINENTS)text(t,a,b,62,'#1f2466aa','#ffffffaa',9);
  for(const [p,a,b,s] of PICTURES)if(see(a,b))pic(p,a,b,s);
  g.lineCap='round';g.strokeStyle='#1f2466';g.lineWidth=9;g.stroke(route);g.strokeStyle='#fff';g.lineWidth=5.5;g.stroke(route);
  STOPS.forEach((s,i)=>{if(!see(s.x,s.y))return;g.beginPath();g.arc(s.x,s.y,20,0,7);g.fillStyle=RING[s.kind];g.fill();g.strokeStyle='#1f2466';g.lineWidth=2;g.stroke();g.beginPath();g.arc(s.x,s.y,14.5,0,7);g.fillStyle='#fff';g.fill();text(i+1,s.x,s.y+1.5,i>98?14:17,'#1f2466')});
  if(frame){const s=STOPS[frame.to-1],z=still?.5:(Math.sin(performance.now()/220)+1)/2;g.beginPath();g.arc(s.x,s.y,30+z*12,0,7);g.strokeStyle='#fff';g.lineWidth=14;g.stroke();g.strokeStyle=frame.c;g.lineWidth=8;g.stroke()}
  if(k>.24)STOPS.forEach(s=>{if(see(s.x,s.y))text(s.name,s.x+s.lx,s.y+s.ly+1,21,'#1f2466','#fff',6)});
  if(trip){g.setLineDash([4,16]);g.strokeStyle='#fff';g.lineWidth=9;g.beginPath();g.moveTo(...trip.a);g.quadraticCurveTo(...trip.c,...trip.b);g.stroke();g.strokeStyle='#d8262c';g.lineWidth=6;g.stroke();g.setLineDash([])}
  if(S){const cur=S.p[S.t],list=S.p.filter(p=>p!==cur).concat(cur),u=Math.max(1,.32/k);
    for(const p of list){const [a,b]=pos(p),mates=S.p.filter(q=>q.sq===p.sq&&!q.at),o=p.at?0:(mates.indexOf(p)-(mates.length-1)/2)*30*u,X=a+o,Y=b-14-(p.hop||0),r=25*u*(p===cur?1.15:1);
      if(trip&&p.at)pic(trip.v,X,Y-10*u,110*u);
      g.fillStyle='#1f246644';g.beginPath();g.ellipse(a+o,b+2,r*.5,r*.2,0,0,7);g.fill();
      g.fillStyle=p.c;g.strokeStyle='#fff';g.lineWidth=3*u;g.beginPath();g.moveTo(X,Y+14);g.lineTo(X-r*.72,Y-r*1.05);g.arc(X,Y-r*1.7,r,2.45,.69);g.closePath();g.stroke();g.fill();
      g.beginPath();g.arc(X,Y-r*1.7,r*.8,0,7);g.fillStyle='#fff';g.fill();pic(p.art,X,Y-r*1.7,r*1.35);
      if(frame&&p===cur&&frame.n){const q=19*u;g.beginPath();g.arc(X+r*1.1,Y-r*2.6,q,0,7);g.fillStyle='#f4c623';g.fill();g.strokeStyle='#1f2466';g.lineWidth=3*u;g.stroke();text(frame.n,X+r*1.1,Y-r*2.6+1.5*u,26*u,'#1f2466')}}}
}
let last=0;
function tick(t){
  const dt=Math.min(50,t-last);last=t;
  if(!S&&!still){const q=(t/2600)%(N-1),i=Math.floor(q),[a,b]=along(i,q-i);cam.tx=a;cam.ty=b-vh*-.18/cam.k;cam.tk=nearK()*.8}
  else if(S&&cam.follow&&frame){cam.tx=frame.x;cam.ty=frame.y;cam.tk=frame.k}
  else if(S&&cam.follow&&!trip){const [a,b]=pos(S.p[S.t]);cam.tx=a;cam.ty=b-(!$('card').hidden||!$('ask').hidden?-Math.min(150,vh*.28)/nearK():30);cam.tk=nearK()}
  const f=still?1:1-Math.exp(-dt/(S?170:900));let m=0;for(const [a,b] of [['x','tx'],['y','ty'],['k','tk']]){const d=cam[b]-cam[a];if(Math.abs(d)>(a==='k'?.0005:.2)){cam[a]+=d*f;m=1}}
  if(m||dirty||trip||frame){dirty=false;if(vw)draw()}
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);if(document.fonts)document.fonts.load('700 20px "Baloo 2"').then(()=>dirty=true,()=>{});
const clampCam=()=>{cam.tk=Math.max(fitK()*.95,Math.min(2.2,cam.tk));cam.tx=Math.max(-M,Math.min(MAPW+M,cam.tx));cam.ty=Math.max(-M,Math.min(MAPH+M,cam.ty))};
const viewLabel=()=>$('bView').textContent=cam.follow?'Full map':'Follow me';
const whole=()=>{cam.follow=false;cam.tx=MAPW/2;cam.ty=MAPH/2;cam.tk=fitK();viewLabel()};
const snap=()=>{cam.x=cam.tx;cam.y=cam.ty;cam.k=cam.tk;dirty=true};
// drag, pinch, wheel, tap
const pts=new Map();let moved=0;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);if(!pts.size)moved=0;pts.set(e.pointerId,[e.clientX,e.clientY])};
cv.onpointermove=e=>{const o=pts.get(e.pointerId);if(!o||!S)return;const n=[e.clientX,e.clientY],others=[...pts].filter(([i])=>i!==e.pointerId);
  moved+=Math.hypot(n[0]-o[0],n[1]-o[1]);if(moved>8&&!trip){if(cam.follow){cam.follow=false;viewLabel()}
  if(others.length){const q=others[0][1],d0=Math.hypot(o[0]-q[0],o[1]-q[1]),d1=Math.hypot(n[0]-q[0],n[1]-q[1]);if(d0>10)cam.tk=cam.k*d1/d0}else{cam.tx=cam.x-(n[0]-o[0])/cam.k;cam.ty=cam.y-(n[1]-o[1])/cam.k}clampCam();snap()}
  pts.set(e.pointerId,n)};
cv.onpointerup=e=>{if(pts.size===1&&moved<=8&&S&&!trip&&$('card').hidden){const r=cv.getBoundingClientRect(),x=cam.x+(e.clientX-r.left-vw/2)/cam.k,y=cam.y+(e.clientY-r.top-vh/2)/cam.k;let b=null,bd=Math.max(34,24/cam.k);STOPS.forEach((s,i)=>{const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;b=i}});if(b!==null)about(b+1)}pts.delete(e.pointerId)};
cv.onpointercancel=e=>pts.delete(e.pointerId);
cv.addEventListener('wheel',e=>{e.preventDefault();if(!S||trip)return;cam.follow=false;viewLabel();cam.tk=cam.k*Math.exp(-e.deltaY*.0015);clampCam();cam.x=cam.tx;cam.k=cam.tk;dirty=true},{passive:false});

// ---------- sound ----------
const beep=(...ns)=>{if(!sound||!ac||FAST)return;ns.forEach(([f,at,len=.12,type='triangle'])=>{const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.value=f;v.gain.setValueAtTime(.16,t);v.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+len)})};
const sfx={step:()=>beep([520,0,.07]),good:()=>beep([523,0],[659,.1],[784,.2,.25]),bad:()=>beep([330,0,.18],[247,.17,.3]),trip:()=>beep([392,0],[494,.12],[587,.24],[784,.36,.3]),win:()=>beep([523,0],[523,.15],[523,.3],[698,.45,.4],[880,.8,.6])};

// ---------- small helpers ----------
const STOP={};const sl=async(s,ms)=>{if(!FAST)await new Promise(r=>setTimeout(r,still?Math.min(ms,500):ms));if(s!==S)throw STOP};
const anim=async(s,ms,f)=>{if(FAST||still){f(1);dirty=true;return sl(s,60)}const t0=performance.now();await new Promise(r=>{const go=()=>{const q=Math.min(1,(performance.now()-t0)/ms);if(s===S)f(q);dirty=true;q<1&&s===S?requestAnimationFrame(go):r()};go();setTimeout(r,ms+400)});if(s!==S)throw STOP;f(1);dirty=true};
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const say=(a,b='')=>{$('say').textContent=a;$('sub').textContent=b};
let tt;const toast=t=>{const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2200)};
const coins=n=>n+(n===1?' coin':' coins');
const choices=lv=>{$('pick').innerHTML=lv.map(v=>`<button class="lv${v}" data-v="${v}"><b>${LEVELS[v][0]}</b><span>${lv.length>1?LEVELS[v][1]+' to '+LEVELS[v][2]:'question'}</span></button>`).join('')};
const isMe=p=>Online.on&&Online.mine(p);
function hud(){if(!S)return;$('players').innerHTML=S.p.map((p,i)=>`<button data-i="${i}" class="${i===S.t?'on':''}" style="--c:${p.c}" aria-label="${esc(p.name)}, stop ${p.sq}, ${coins(p.coins)}. Open passport"><img src="${url[p.art]}" alt=""><b>${esc(p.name)}${isMe(p)?' (you)':''}</b><span>${Online.on&&Online.seats[p.seat]?.away?'Away':p.done?'Home! No. '+p.done:(p.sq?'<u>Stop </u>'+p.sq:'Not out')+' <i></i> '+p.coins}</span></button>`).join('');dirty=true}
$('players').onclick=e=>{const b=e.target.closest('button');if(b)passport(S.p[b.dataset.i])};
const save=()=>{if(FAST)return;if(Online.on)return Online.snapshot(S);try{localStorage.setItem('world-ludo-1',JSON.stringify(S))}catch(e){}};
const read=()=>{try{const s=JSON.parse(localStorage.getItem('world-ludo-1'));return s&&s.p&&s.p.length&&!s.over?s:null}catch(e){return null}};

// ---------- what a stop does, in words ----------
const nm=i=>STOPS[i-1].name;
function outcome(i,quick){const e=STOPS[i-1].ev,v=+e.slice(1),back=(n)=>`Go back ${n} stops`;
  return {c:()=>`Win ${coins(v)}`,x:()=>`Pay ${coins(v)}`,s:()=>`Move ahead ${v} stops`,b:()=>back(v),r:()=>'Take another turn right now!',m:()=>'Miss your next turn',h:()=>'Lucky shield: it blocks your next setback',
  w:()=>`Stay here until you answer ${AN[levelFor(v)]} question`+(quick?`, or for ${QUICKWAIT} turns`:''),W:()=>quick?`Stay here until you answer ${AN[levelFor(v)]} question, or for ${QUICKWAIT} turns`:`Stay here until you answer ${AN[levelFor(v)]} question two times`,
  g:()=>`Travel to ${nm(v)} (stop ${v})`+(i===61?`, and stay until you answer a medium question${quick?`, or for ${QUICKWAIT} turns`:''}`:''),D:()=>quick?'Run back to Brazil (stop 84)':'Start the whole tour again from Dhaka',F:()=>'Finish the world tour!'}[e[0]]?.()||'Start here'}

// ---------- dialogs ----------
let iDone=null;
function info(head,html,btn='Close',alt=''){return new Promise(r=>{$('iHead').textContent=head;$('iBody').innerHTML=html;$('iGo').textContent=btn;$('iAlt').hidden=!alt;$('iAlt').textContent=alt;$('info').hidden=false;$('info').firstElementChild.scrollTop=0;$('iHead').focus();iDone=v=>{$('info').hidden=true;iDone=null;r(v)}})}
$('iGo').onclick=()=>iDone?.(true);$('iAlt').onclick=()=>iDone?.(false);
$('info').onclick=e=>{if(e.target===$('info')&&$('iAlt').hidden)iDone?.(true)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&iDone&&$('iAlt').hidden)iDone(true)});
const head=i=>{const s=STOPS[i-1];return `<div style="display:flex;gap:14px;align-items:center"><img src="${url[s.pic]}" alt="" width="84" height="84"><div>${s.old?`<p>Old name: ${s.old}</p>`:''}<p>${s.t}</p></div></div>`};
const about=i=>{if(!iDone)info(`${i}. ${nm(i)}`,head(i)+`<p style="margin-top:10px;font-size:18px;font-weight:800">${outcome(i,S.quick)}</p>`)};
const passport=p=>{if(iDone)return;info(`${p.name}'s passport`,`<p>${p.seen.length} of ${N} places visited, ${coins(p.coins)}${p.shield?', 1 lucky shield':''}</p><div class="stamps" style="margin-top:10px">${p.seen.map(i=>`<span><img src="${url[STOPS[i-1].flag?'flag:'+STOPS[i-1].flag:STOPS[i-1].pic]}" alt="">${nm(i)}</span>`).join('')||'No stamps yet.'}</div>`)};
const rules=()=>{if(iDone)return;const q=S?S.quick:$('mQuick').checked;info('How to play',`<ul><li>Follow the white line from Dhaka (1) to Mecca (109). First to finish flies home and wins.</li>${q?'':'<li>Answer a hard question to leave home, then an easy one to get your passport.</li>'}<li>Gold stops give a reward. Red stops are a setback. Blue stops are a trip far ahead.</li><li>On your turn, choose a question. A right answer moves you a surprise number of stops: easy 1 to 4, medium 3 to 7, hard 6 to 10. You find out how many after you answer.</li><li>Be quick! If you are wrong or time runs out, you stay where you are.</li><li>If a trip or a setback moves you, the place you arrive at does nothing.</li><li>Stuck? Answer the question to get free, or pay ${WAITPAY} coins to leave.${q?` You are also free after ${QUICKWAIT} tries.`:''}</li><li>A lucky shield blocks one setback by itself.</li><li>Tap any stop to read about it. Tap a player to see their passport.</li></ul>`)};
$('bRules').onclick=rules;
$('bView').onclick=()=>{if(cam.follow)whole();else{cam.follow=true;viewLabel()}};
$('bSound').onclick=()=>{sound=!sound;$('bSound').textContent=sound?'Sound on':'Sound off'};
$('bNew').onclick=async()=>{if(iDone)return;
  if(Online.on){const end=Online.host;if(await info(end?'End this game?':'Leave this game?',end?'<p>Everyone goes back to the waiting room.</p>':'<p>The computer plays for you if you leave. You can come back with the same code.</p>',end?'End game':'Leave','Keep playing')){if(end)Online.toLobby();else{Online.leave();home()}}return}
  if(S&&!S.over){if(!await info('Start a new game?','<p>Your game is saved, so you can carry on with it from the start screen.</p>','New game','Keep playing'))return}home()};

// One decision by one player. On one device it is simply asked; online its number and result go through the host, so every device sees the same.
async function decide(s,p,human,bot){let v;
  if(!Online.on||FAST)v=p&&p.cpu?bot():await human();
  else{const n=s.seq++,w=Online.wait(n);
    if(p&&p.cpu){if(Online.host)Online.submit(n,bot())}
    else if(p?Online.mine(p):Online.host)Promise.resolve(human()).then(x=>{if(s===S)Online.submit(n,x)});
    else if(Online.host)Online.watch(n,p,bot);
    v=await w}
  if(s!==S)throw STOP;return v}

const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const countries=[...new Set(STOPS.map(s=>s.k).filter(k=>k&&!/^[*-]/.test(k)))];
async function card(s,p,i,blocked){const c=STOPS[i-1],q=s.quick;
  $('cPic').src=url[c.pic];$('cWhere').innerHTML=(c.flag?`<img src="${url['flag:'+c.flag]}" alt="">`:'')+`<span>Stop ${i}</span>`;$('cName').textContent=c.name;$('cOld').textContent=c.old?'Old name: '+c.old:'';$('cText').textContent=c.t;
  $('cOut').textContent=blocked?'Your lucky shield blocks this setback!':outcome(i,q);$('cOut').className=blocked?'':c.kind==='bad'?'bad':c.kind==='trip'?'trip':'';
  const mine=!p.cpu&&Online.mine(p),q2=s.quiz&&!p.cpu&&c.k!=='-'&&c.ev!=='F'&&!p.asked.includes(i),ask=q2&&mine;let bonus=0;if(q2)p.asked.push(i);$('quiz').hidden=!ask;$('cGo').hidden=!mine;
  if(ask){const cont=c.k[0]==='*',a=cont?c.k.slice(1):c.k,o=mix([a,...mix((cont?CONTS:countries).filter(x=>x!==a)).slice(0,2)]);
    $('qText').textContent=cont?`Which continent is ${c.name} part of?`:`Which country is ${c.name} in?`;$('qOpts').innerHTML=o.map(x=>`<button>${x}</button>`).join('');
    $('qOpts').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const ok=b.textContent===a;for(const x of $('qOpts').children){x.disabled=true;if(x.textContent===a)x.className='ok'}if(!ok)b.className='no';$('qText').textContent=ok?'Yes! You win 2 bonus coins.':`Good try! ${c.name} is ${cont?'part of':'in'} ${a}.`;if(ok){bonus=2;sfx.good()}else sfx.bad()}}
  (blocked||c.kind==='good'||c.kind==='home'?sfx.good:c.kind==='trip'?sfx.trip:sfx.bad)();
  $('card').hidden=false;$('card').firstElementChild.scrollTop=0;if(mine)$('cName').focus();
  if(p.cpu)await sl(s,3000);else{const d=await decide(s,p,()=>new Promise(r=>{$('cGo').onclick=()=>r({b:bonus});if(!ask)setTimeout(()=>r({b:0}),12000)}),()=>({b:0}));p.coins+=d.b||0;if(!mine)await sl(s,1200)}
  $('card').hidden=true;hud()}

// ---------- rules engine ----------
const stamp=(p,i)=>{if(!p.seen.includes(i))p.seen.push(i)};
// Slow enough for young children: zoom out to show the whole move, ring the landing stop, then count every hop
const HOP=750,REST=350,LOOK=1300;
async function walk(s,p,n){const d=Math.sign(n),from=p.sq,to=Math.max(1,Math.min(N,from+n)),len=Math.abs(to-from);if(!len)return;
  const part=STOPS.slice(Math.min(from,to)-1,Math.max(from,to)),xs=part.map(q=>q.x),ys=part.map(q=>q.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  frame={to,c:p.c,n:0,x:(x0+x1)/2,y:(y0+y1)/2-35,k:Math.max(fitK(),Math.min(nearK(),vw/(x1-x0+190),vh/(y1-y0+260)))};
  say(`${p.name} hops ${d<0?'back ':''}${len} ${len===1?'stop':'stops'}`,`From ${nm(from)} to ${nm(to)}`);
  try{await sl(s,LOOK);
    for(let k=1;k<=len;k++){const i=d>0?p.sq-1:p.sq-2;await anim(s,len>5?550:HOP,t=>{t=t*t*(3-2*t);p.at=along(i,d>0?t:1-t);p.hop=Math.sin(t*Math.PI)*30});p.sq+=d;p.at=null;p.hop=0;frame.n=k;sfx.step();hud();$('sub').textContent=`${k}: ${nm(p.sq)}`;await sl(s,len>5?250:REST)}
    await sl(s,500)}finally{if(s===S)frame=null;dirty=true}}
async function fly(s,p,to,v){const a=STOPS[p.sq-1],b=STOPS[to-1],A=[a.x,a.y],B=[b.x,b.y],d=Math.hypot(A[0]-B[0],A[1]-B[1]);trip={a:A,b:B,c:[(A[0]+B[0])/2,Math.max(30,(A[1]+B[1])/2-d*.28)],v};p.at=A;
  cam.tx=(A[0]+B[0])/2;cam.ty=(A[1]+B[1])/2-d*.07;cam.tk=Math.min(nearK(),Math.max(fitK(),Math.min(vw/(Math.abs(A[0]-B[0])+260),vh/(Math.abs(A[1]-B[1])+d*.2+320))));sfx.trip();
  try{await sl(s,700);await anim(s,3600,t=>{t=t*t*(3-2*t);const u=1-t;p.at=[0,1].map(i=>u*u*A[i]+2*u*t*trip.c[i]+t*t*B[i])});p.sq=to;await sl(s,500)}finally{trip=null;p.at=null;dirty=true}hud()}
async function land(s,p){const i=p.sq,c=STOPS[i-1],e=c.ev[0],v=+c.ev.slice(1);stamp(p,i);if(!e)return false;
  const block=c.kind==='bad'&&p.shield;await card(s,p,i,block);if(s!==S)throw STOP;
  if(block){p.shield=0;hud();return false}
  if(e==='c')p.coins+=v;if(e==='x')p.coins=Math.max(0,p.coins-v);if(e==='h')p.shield=1;if(e==='m')p.miss=1;
  if(e==='w')p.wait={n:v,left:1,turns:0};if(e==='W')p.wait={n:v,left:s.quick?1:2,turns:0};
  hud();
  if(e==='s')await walk(s,p,v);if(e==='b')await walk(s,p,-v);
  if(e==='g'){await fly(s,p,v,i===31?'locomotive':[9,10,12,77].includes(i)?'passenger-ship':'airplane');if(i===61)p.wait={n:3,left:1,turns:0};toast(`Welcome to ${nm(p.sq)}!`)}
  if(e==='D'){if(s.quick)await fly(s,p,84,'airplane');else{await fly(s,p,1,'airplane')}}
  if(e==='F'){await fly(s,p,1,'airplane');p.done=s.p.filter(q=>q.done).length+1;hud();return false}
  stamp(p,p.sq);return e==='r'}
// Quiz power: returns [true or false, level], or ['pay']. need = the only level allowed, or 0 for a free choice
const qKey=q=>q.id||q.q;
async function ask(s,p,need,pay){const box=$('pick'),mine=!p.cpu&&Online.mine(p);s.used=s.used||[];
  if(p.cpu)await sl(s,900);
  if(mine){choices(need?[need]:[1,2,3]);$('pay').hidden=!pay;$('pay').textContent=`Pay ${WAITPAY} coins to leave`}
  const d=await decide(s,p,async()=>{const act=await new Promise(r=>{box.onclick=e=>{const b=e.target.closest('button');if(b)r(+b.dataset.v)};$('pay').onclick=()=>r('pay')});if(act==='pay')return {act};
      let pool=QUESTIONS.filter(q=>q.v===act&&!s.used.includes(qKey(q)));if(!pool.length)pool=QUESTIONS.filter(q=>q.v===act);const q=pool[Math.floor(Math.random()*pool.length)];return {act:'q',v:act,key:qKey(q),opts:mix([q.a,...mix(q.w).slice(0,act===1?2:3)])}},
    ()=>{if(pay)return {act:'pay'};const v=need||1+Math.floor(Math.random()*3);return {act:'bot',v,ok:Math.random()<LEVELS[v][3],n:stepsFor(v)}});
  box.innerHTML='';$('pay').hidden=true;
  if(d.act==='pay'&&pay)return ['pay'];
  const v=need||d.v||1,q=d.act==='q'&&QUESTIONS.find(x=>qKey(x)===d.key&&x.v===v);
  const steps=n=>n>=LEVELS[v][1]&&n<=LEVELS[v][2]?n:LEVELS[v][1];
  if(!q){say(`${p.name} picks ${AN[v]} question`,'Thinking...');await sl(s,1500);say(`${p.name} is ${d.ok?'right!':'wrong'}`,'');(d.ok?sfx.good:sfx.bad)();await sl(s,1100);return [!!d.ok,steps(d.n)]}
  if(s.used.includes(d.key)){const ks=QUESTIONS.filter(x=>x.v===v).map(qKey);s.used=s.used.filter(k=>!ks.includes(k))}s.used.push(d.key);
  const src=q.f?url['flag:'+q.f]:q.p?url[q.p]:'';$('aPic').hidden=!src;if(src)$('aPic').src=src;
  $('aLevel').textContent=`${p.name}: ${LEVELS[v][0].toLowerCase()} question`;$('aLevel').className='lv'+v;$('aQ').textContent=q.q;$('aRes').textContent=mine?'':`${p.name} is choosing an answer. What would you say?`;$('aGo').hidden=true;
  $('aOpts').innerHTML=d.opts.map(x=>`<button${mine?'':' disabled'}>${esc(x)}</button>`).join('');$('ask').hidden=false;$('ask').firstElementChild.scrollTop=0;$('aQ').focus();
  const stop=clock(s.secs||5,mine);
  const {a,n}=await decide(s,p,()=>new Promise(r=>{const done=x=>{stop();for(const b of $('aOpts').children)b.disabled=true;r({a:x,n:stepsFor(v)})};stop.end=()=>done('');
      $('aOpts').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)done(b.textContent)}}),()=>({a:Math.random()<LEVELS[v][3]?q.a:d.opts.find(x=>x!==q.a),n:stepsFor(v)}));
  stop();const ok=a===q.a,go=steps(n),st=x=>x+(x===1?' stop':' stops');for(const x of $('aOpts').children){x.disabled=true;x.className=x.textContent===q.a?'ok':x.textContent===a?'no':''}(ok?sfx.good:sfx.bad)();
  $('aRes').textContent=(ok?'Correct! ':(a?'':"Time's up! ")+`The answer is ${q.a}. `)+(need?(ok?'':'Try again next turn.'):ok?`${mine?'You move':p.name+' moves'} ${st(go)}!`:`${mine?'You stay':p.name+' stays'} here.`);
  if(mine){$('aGo').hidden=false;$('aGo').focus();await new Promise(r=>{$('aGo').onclick=r;setTimeout(r,ok?2500:4000)})}else await sl(s,ok?2200:3000);
  if(s!==S)throw STOP;$('ask').hidden=true;return [ok,go]}
// the answer timer. Every screen shows it, but only the player's own device calls time
function clock(secs,mine){const t0=performance.now();let beepAt=3,id;const f=()=>{},stop=()=>clearInterval(id);stop.end=f;
  const show=()=>{const left=Math.max(0,secs-(performance.now()-t0)/1000),n=Math.ceil(left);$('aBar').style.width=left/secs*100+'%';$('aSec').textContent=n;$('aTime').className=n<=2?'low':'';if(mine&&n<=beepAt&&n>0){beepAt=n-1;beep([660,0,.06])}if(!left){stop();stop.end()}};
  show();id=setInterval(show,100);return stop}
async function turn(s,p){
  if(p.miss){p.miss=0;say(`${p.name} misses this turn`);toast(`${p.name} misses a turn`);hud();return sl(s,1600)}
  let again=true;
  while(again&&!p.done){again=false;cam.follow=true;viewLabel();const w=p.wait,pay=w&&p.coins>=WAITPAY;
    const lock=!p.sq?3:!p.pass?1:w?levelFor(w.n):0,goal=!p.sq?'leave home':!p.pass?'get your passport':w?`leave ${nm(p.sq)}`+(w.left>1?' (two times)':''):'';
    say(p.cpu||!Online.mine(p)?`${p.name}'s turn`:lock?`${p.name}, answer to go!`:`${p.name}, pick a question!`,lock?`Answer ${AN[lock]} question to ${goal}`:`${N-p.sq} stops to Mecca`);
    const [ok,n]=await ask(s,p,lock,pay);
    if(ok==='pay'){p.coins-=WAITPAY;p.wait=null;hud();toast(`${p.name} pays ${WAITPAY} coins and is free!`);await sl(s,900);again=true;continue}
    if(!p.sq){if(ok){p.sq=1;stamp(p,1);hud();toast('Hello from Dhaka!');again=true;await sl(s,900)}continue}
    if(!p.pass){if(ok){p.pass=1;hud();toast('You have your passport!');again=true;await sl(s,900)}continue}
    if(w){w.turns++;if(ok)w.left--;if(w.left<1){p.wait=null;toast(`${p.name} is free! Go again`);again=true}else if(s.quick&&w.turns>=QUICKWAIT){p.wait=null;toast('You waited long enough. Free next turn!')}else if(ok)toast('One more to go!');await sl(s,1300);continue}
    if(!ok){toast(`${p.name} stays at ${nm(p.sq)}`);await sl(s,700);continue}
    toast(`${p.name} moves ${n}`);await walk(s,p,n);again=await land(s,p);if(again&&!p.done){toast('Take another turn!');await sl(s,600)}}
}
async function play(s){$('start').hidden=true;$('card').hidden=true;$('ask').hidden=true;$('info').hidden=true;iDone=null;$('pick').innerHTML='';$('pay').hidden=true;trip=frame=null;s.p.forEach(p=>{p.at=null;p.hop=0});S=s;$('bNew').textContent=Online.on?(Online.host?'End game':'Leave'):'New game';netBar();hud();cam.follow=true;viewLabel();
  try{for(;;){const p=s.p[s.t];if(!p.done){hud();save();await turn(s,p);await sl(s,350);s.turns++;
        if(p.done){const left=s.p.filter(q=>!q.done).length;if(!left)s.over=1;save();const more=await finish(s,p,left);if(s!==S)throw STOP;if(!more||!left)return Online.on?(Online.host?Online.toLobby():0):home();}}
      s.t=(s.t+1)%s.p.length}}catch(e){if(e!==STOP)throw e}}
async function finish(s,p,left){sfx.win();if(FAST)return false;if(!still)for(let i=0;i<70;i++){const b=document.createElement('i');b.className='bit';b.style.cssText=`left:${Math.random()*100}%;background:${['#f4c623','#d8262c','#1c8748','#2457c5','#cf6ea4'][i%5]};animation-delay:${Math.random()*1.6}s`;document.body.append(b);setTimeout(()=>b.remove(),5400)}
  const r=[...s.p].sort((a,b)=>(a.done||9)-(b.done||9)||b.sq-a.sq),rich=[...s.p].sort((a,b)=>b.coins-a.coins)[0],far=[...s.p].sort((a,b)=>b.seen.length-a.seen.length)[0];
  const body=r.map((q,i)=>`<div class="rank"><b>${i+1}</b><img src="${url[q.art]}" alt=""><span>${esc(q.name)}</span><span>${q.done?'Home':'Stop '+q.sq}</span></div>`).join('')+`<p style="margin-top:10px">Richest traveller: ${esc(rich.name)}, ${coins(rich.coins)}</p><p>Most places visited: ${esc(far.name)}, ${far.seen.length}</p>`;
  const title=p.done===1?`${p.name} wins the world tour!`:`${p.name} is home too!`,wait=Online.on&&!Online.host;
  if(wait){info(title,body+'<p style="margin-top:10px;font-weight:800">Waiting for the host to choose what is next.</p>');$('iGo').hidden=true}
  let v;try{v=(await decide(s,null,async()=>({more:await info(title,body,left?'Keep playing':Online.on?'Back to waiting room':'New game',left?(Online.on?'Back to waiting room':'New game'):'')}),()=>({more:true}))).more}finally{$('iGo').hidden=false}
  if(wait){$('info').hidden=true;iDone=null}
  if(!v||!left){s.over=1;if(!Online.on)save()}return v}

// ---------- start screen ----------
let who=[1,2,0,0];const LAB=['Not playing','Player','Computer'];
$('setup').innerHTML=HEROES.map((h,i)=>`<div class="pl" style="--c:${h[2]}"><img src="${url[h[1]]}" alt=""><input id="n${i}" maxlength="12" value="${h[0]}" aria-label="Name of player ${i+1}" autocomplete="off"><button id="w${i}"></button></div>`).join('');
const showWho=()=>who.forEach((v,i)=>{const b=$('w'+i);b.textContent=LAB[v];b.className=['off','me',''][v];b.setAttribute('aria-label',`Player ${i+1}: ${LAB[v]}. Tap to change`);$('goBtn').disabled=false});
HEROES.forEach((_,i)=>$('w'+i).onclick=()=>{who[i]=(who[i]+1)%3;showWho()});showWho();
const home=()=>{S=null;trip=frame=null;$('info').hidden=true;iDone=null;$('iGo').hidden=false;netBar();lobby();$('bNew').textContent='New game';$('resume').hidden=!Online.saved()||Online.on;$('start').hidden=false;$('card').hidden=true;$('ask').hidden=true;$('cont').hidden=!read();$('toast').hidden=true;$('start').scrollTop=0};
const wake=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}};
const picked=n=>+(document.querySelector(`input[name=${n}]:checked`)?.value||5);
const make=()=>{const quick=$('mQuick').checked,p=HEROES.map((h,i)=>({name:$('n'+i).value.trim()||h[0],art:h[1],c:h[2],cpu:who[i]===2,on:who[i],sq:quick?1:0,pass:quick?1:0,coins:5,miss:0,shield:0,wait:null,seen:quick?[1]:[],asked:[],done:0})).filter(q=>q.on);return {p,t:0,turns:0,quick,secs:picked('secs'),quiz:$('quizOn').checked}};
$('goBtn').onclick=()=>{if(!who.some(Boolean))who[0]=1,showWho();wake();tally('started-on-one-device',true);play(make())};
$('cont').onclick=()=>{const s=read();if(s){s.p.forEach(p=>{p.at=null;p.hop=0});wake();play(s)}};

// ---------- playing on many devices ----------
let tab='one';const note=t=>{$('oNote').textContent=t||'';$('oNote').hidden=!t};
function netBar(){const b=$('net');b.hidden=!Online.on||!S;b.textContent=Online.status||`Game ${Online.code}`;b.className=Online.status?'warn':''}
function lobby(){const inRoom=Online.on&&!!Online.code&&Online.seats.some(Boolean);
  $('tOne').className=tab==='one'?'on':'';$('tMany').className=tab==='many'?'on':'';$('tabs').hidden=Online.on;$('one').hidden=tab!=='one';$('many').hidden=tab!=='many';$('door').hidden=Online.on;$('room').hidden=!inRoom;$('oWait').hidden=!Online.on||inRoom;$('oLook').textContent=(Online.code?Online.code+': ':'')+(Online.status||'Joining...');$('oBack').hidden=!Online.host;
  if(!inRoom)return;$('rCode').textContent=Online.code;
  $('seats').innerHTML=HEROES.map((h,i)=>{const s=Online.seats[i],me=i===Online.mySeat,H=Online.host;const what=me?'You':!s?'Free seat':s.kind==='cpu'?'Computer':s.away?'Away, can come back':'Player ready';
    const btns=!s?`<button data-a="sit" data-i="${i}">Sit here</button>`+(H?`<button data-a="cpu" data-i="${i}">Add computer</button>`:''):H&&!me?`<button data-a="${s.kind==='cpu'?'cpu':'kick'}" data-i="${i}">Remove</button>`:'';
    return `<div class="seat" style="--c:${h[2]}"><img src="${url[h[1]]}" alt=""><div><b>${h[0]}</b><span>${what}</span></div><div>${btns}</div></div>`}).join('');
  $('oQuick').checked=Online.quick;$('oClassic').checked=!Online.quick;$('oQuick').disabled=$('oClassic').disabled=!Online.host;document.querySelectorAll('input[name=osecs]').forEach(x=>{x.checked=+x.value===Online.secs;x.disabled=!Online.host;x.onchange=()=>Online.setSecs(+x.value)});
  const n=Online.seats.filter(Boolean).length;$('oStart').hidden=!Online.host;$('oStart').disabled=n<2;$('oStart').textContent=n<2?'Waiting for one more player':'Start the tour';$('oHold').hidden=Online.host;linkInfo()}
const linkInfo=()=>{const [n,all]=Online.links(),t=Online.on?`Connected through ${n} of ${all} relays`:'';if($('oLinks').textContent!==t)$('oLinks').textContent=t;$('oLinks').title=Online.relays().map(([u,c])=>(c?'on ':'off ')+u.split('/')[2]).join(', ')};setInterval(()=>{if(!S&&Online.on)linkInfo()},1000);
$('tOne').onclick=()=>{tab='one';note();lobby()};$('tMany').onclick=()=>{tab='many';lobby()};
$('oMake').onclick=async()=>{wake();note();$('oMake').disabled=true;$('oMake').textContent='Making your game...';try{await Online.create()}catch(e){note(e.message)}$('oMake').disabled=false;$('oMake').textContent='Create a game';lobby()};
$('joinForm').onsubmit=e=>{e.preventDefault();wake();note();Online.join($('oCode').value);lobby()};
$('seats').onclick=e=>{const b=e.target.closest('button');if(b)Online[b.dataset.a](+b.dataset.i)};
$('oQuick').onchange=$('oClassic').onchange=()=>Online.setQuick($('oQuick').checked);
$('oLeave').onclick=()=>{Online.leave();lobby()};$('oCancel').onclick=()=>{Online.leave();lobby()};
$('oShare').onclick=async()=>{const u=location.origin+location.pathname+'?v=8#'+Online.code,b=$('oShare');try{if(navigator.share)return await navigator.share({title:'World Ludo',text:`Play World Ludo with me! Code: ${Online.code}`,url:u});await navigator.clipboard.writeText(u);b.textContent='Link copied'}catch(e){if(e.name==='AbortError')return;b.textContent='Tell them the code above'}setTimeout(()=>b.textContent='Invite players',2500)};
$('oStart').onclick=()=>{wake();tally('started-on-many-devices',true);const quick=Online.quick,p=HEROES.map((h,i)=>({name:h[0],art:h[1],c:h[2],seat:i,cpu:Online.seats[i]?.kind==='cpu',on:!!Online.seats[i],sq:quick?1:0,pass:quick?1:0,coins:5,miss:0,shield:0,wait:null,seen:quick?[1]:[],asked:[],done:0})).filter(q=>q.on);Online.start({p,t:0,turns:0,quick,secs:Online.secs,quiz:false,used:[]})};
$('resume').onclick=async()=>{wake();tab='many';$('resume').textContent='Opening your game...';try{await Online.resume()}catch(e){note(e.message);lobby()}$('resume').textContent='Carry on hosting your last game'};
Online.seq=()=>S?.seq||0;Online.onRoom=()=>{if(S)hud();else lobby()};Online.onStatus=()=>{netBar();if(!S)lobby()};Online.onStart=s=>{note();play(s)};Online.onEnd=()=>{tab='many';home()};Online.onClosed=t=>{tab='many';home();note(t)};
const invited=Online.tidy(location.hash);if(invited){tab='many';$('oCode').value=invited}
home();if(Online.again())tab='many',lobby();else if(invited){Online.join(invited);history.replaceState(null,'',location.pathname+location.search);lobby()}
window.worldLudo={state:()=>S,resume:s=>play(s),async test(quick,n=2){FAST=true;who=[2,2,2,2].map((v,i)=>i<n?v:0);(quick?$('mQuick'):$('mClassic')).checked=true;const s=make();await play(s);FAST=false;return {turns:s.turns,coins:s.p.map(p=>p.coins),seen:s.p.map(p=>p.seen.length),won:s.p.some(p=>p.done)}}};
}
