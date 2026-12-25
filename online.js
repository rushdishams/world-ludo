// Playing on many devices. One device hosts. Messages travel through free public MQTT relays over secure web sockets,
// so it works across different networks. They are scrambled with a key made from the game code.
// Every device runs the same rules. Only decisions are sent, numbered 0, 1, 2... in a log the host keeps.
// Several relays are used at once: copies are ignored, and anything lost is asked for again.
const Online=(()=>{
// Port 443 comes first because it is open almost everywhere. An entry may be [address, options].
const RELAYS=window.RELAYS||['wss://mqtt.eclipseprojects.io:443/mqtt',['wss://public.cloud.shiftr.io:443',{username:'public',password:'public'}],'wss://test.mosquitto.org:443/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const ROOM='world-ludo-room',LIVE='world-ludo-live',BEAT=4000,AWAY=15000,BOTAFTER=8000,SLOW=120000;
const WORDS=['TIGER','PANDA','LION','CAMEL','ZEBRA','KOALA','OTTER','EAGLE','WHALE','LLAMA','HIPPO','GECKO','ROBIN','BISON','MOOSE','SEAL','CRANE','TURTLE','RABBIT','DOLPHIN'];
const o={on:false,host:false,code:'',seats:[null,null,null,null],quick:true,secs:5,playing:false,round:0,mySeat:-1,status:'',
  onRoom(){},onStart(){},onEnd(){},onClosed(){},onStatus(){},seq:()=>0};
let me='',links=new Map(),log=[],waits=new Map(),pend=new Map(),snap=null,beat=null,lock=null;
let relays=[],key=null,topic='',seen=new Set(),chain=Promise.resolve(),session=0,openedAt=0,lastHost=0,lastK=0,k=0,foundAt=0,joined=false,live=false,wantSync=false,hiddenAt=0;
const rnd=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return [...a].map(x=>(x%36).toString(36)).join('')};
const ses={get(n){try{return sessionStorage.getItem(n)||''}catch(e){return ''}},set(n,v){try{v?sessionStorage.setItem(n,v):sessionStorage.removeItem(n)}catch(e){}}};
const token=()=>{me=me||ses.get('world-ludo-me')||rnd(16);ses.set('world-ludo-me',me);return me};
const newCode=()=>WORDS[Math.floor(Math.random()*WORDS.length)]+'-'+(100+Math.floor(Math.random()*900));
const tidy=c=>{const m=String(c).toUpperCase().match(/([A-Z]{3,8})[^A-Z0-9]*(\d{3})/);return m?m[1]+'-'+m[2]:''};
const status=t=>{if(t!==o.status){o.status=t;o.onStatus(t)}};
const str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
// everything that arrives is checked before the rules see it
const clean=v=>{v=v&&typeof v==='object'?v:{};const r={};if(['pay','q','bot'].includes(v.act))r.act=v.act;if([1,2,3].includes(v.v))r.v=v.v;r.ok=v.ok===true;if(Number.isInteger(v.n)&&v.n>0&&v.n<11)r.n=v.n;r.more=v.more===true;r.b=v.b===2?2:0;r.key=str(v.key,200);r.a=str(v.a,80);r.opts=Array.isArray(v.opts)?v.opts.slice(0,4).map(x=>str(x,80)):[];return r};
const awake=async()=>{try{if(o.on&&document.visibilityState==='visible')lock=await navigator.wakeLock.request('screen')}catch(e){}};

// ---------- relays ----------
async function keys(code){const e=new TextEncoder(),b=await crypto.subtle.importKey('raw',e.encode(code),'PBKDF2',false,['deriveBits']);
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('world-ludo-v2'),iterations:150000},b,384));
  key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']);topic='wldo2/'+[...bits.slice(32)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const up=()=>relays.filter(r=>r.connected);
function connect(){hangUp();const my=session;relays=RELAYS.map(x=>{const [u,more]=Array.isArray(x)?x:[x,{}],r=mqtt.connect(u,{...more,clientId:'wldo-'+rnd(12),clean:true,keepalive:25,reconnectPeriod:2500,connectTimeout:9000,queueQoSZero:false});
  r.on('connect',()=>{r.subscribe([topic+'/'+(o.host?'h':'c'),topic+'/r'],()=>{if(my!==session)return;if(o.host)room(true);else hello()})});
  r.on('message',(t,p,pk)=>{if(my===session&&p.length)take(new Uint8Array(p),t.endsWith('/r'))});r.on('error',()=>{});r.where=u;return r});openedAt=Date.now()}
const hangUp=()=>{relays.forEach(r=>{try{r.end(true)}catch(e){}});relays=[]};
function post(m,to='',keep=false){const K=key,T=topic,Rs=relays,ch=keep?'r':o.host?'c':'h',box=JSON.stringify({i:rnd(12),f:me,to,m});chain=chain.then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},K,new TextEncoder().encode(box))),d=new Uint8Array(12+c.length);d.set(iv);d.set(c,12);
    Rs.forEach(r=>{if(r.connected)r.publish(T+'/'+ch,d,{retain:keep})})}).catch(()=>{})}
let inbox=Promise.resolve();
function take(d,kept){const my=session,K=key;inbox=inbox.then(async()=>{let b;try{b=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},K,d.slice(12))))}catch(e){return}
    if(my!==session||!b||!b.m||typeof b.m!=='object'||b.f===me&&!kept||b.to&&b.to!==me||seen.has(b.i))return;seen.add(b.i);if(seen.size>4000)seen=new Set([...seen].slice(-1500));
    if(o.host){if(!kept)fromPlayer(str(b.f,40),b.m);else if(b.f!==me)clash=true}else fromHost(b.m,kept)}).catch(e=>setTimeout(()=>{throw e}))}
let clash=false;

// ---------- shared by all devices ----------
const store=()=>{if(!o.host)return;try{localStorage.setItem(ROOM,JSON.stringify({code:o.code,seats:o.seats,quick:o.quick,secs:o.secs,playing:o.playing,round:o.round,snap,log,me,at:Date.now()}))}catch(e){}};
const forget=()=>{try{localStorage.removeItem(ROOM)}catch(e){}};
const put=(n,v)=>{if(log[n]!==undefined)return;log[n]=clean(v);pend.delete(n);const w=waits.get(n);waits.delete(n);if(o.host){post({t:'in',round:o.round,n,v:log[n]});store()}if(w)w(log[n])};
o.mine=p=>!o.on||p.seat===o.mySeat;
o.wait=n=>log[n]!==undefined?Promise.resolve(log[n]):new Promise(r=>waits.set(n,r));
o.submit=(n,v)=>{if(o.host)return put(n,v);if(log[n]!==undefined)return;pend.set(n,clean(v));post({t:'in',round:o.round,n,v:pend.get(n)})};
// the host plays for someone who has left, or who has not answered for two minutes
o.watch=(n,p,bot)=>{const round=o.round,t0=Date.now();let gone=0;const t=setInterval(()=>{if(!o.on||round!==o.round||log[n]!==undefined)return clearInterval(t);const s=o.seats[p.seat];gone=s&&s.away?gone||Date.now():0;if(!s||gone&&Date.now()-gone>BOTAFTER||Date.now()-t0>SLOW){clearInterval(t);put(n,bot())}},500)};
o.snapshot=s=>{if(o.host){snap=JSON.parse(JSON.stringify(s));store()}};

// ---------- host ----------
const room=keep=>{const m={t:'room',seats:o.seats.map(s=>s&&{kind:s.kind,id:s.id,away:!!s.away}),quick:o.quick,secs:o.secs,playing:o.playing,round:o.round,len:log.length,k:k=Math.max(k+1,Date.now())};if(keep)post(m,'',true);post(m)};
const tell=()=>{o.mySeat=o.seats.findIndex(s=>s&&s.id===me);store();room(true);o.onRoom()};
const start=()=>({t:'start',round:o.round,snap,log:log.slice(snap.seq||0)});
const seatFor=id=>{let i=o.seats.findIndex(s=>s&&s.id===id);if(i>=0)return i;const away=()=>o.seats.findIndex(s=>s&&s.kind==='human'&&s.away&&s.id!==me);
  if(o.playing){i=away();if(i>=0)o.seats[i].id=id;return i}
  i=o.seats.findIndex(s=>!s);if(i<0)i=o.seats.findIndex(s=>s.kind==='cpu');if(i<0)i=away();if(i>=0)o.seats[i]={kind:'human',id};return i};
function fromPlayer(id,m){if(!id)return;
  if(m.t==='hi'){const had=o.seats.findIndex(s=>s&&s.id===id),i=seatFor(id);if(i<0)return post({t:'no',why:o.playing?'That game has already started.':'That game is full.'},id);links.set(id,Date.now());if(had<0||o.seats[i].away){o.seats[i].away=false;tell()}else room();return}
  const i=o.seats.findIndex(s=>s&&s.id===id);if(i<0)return;links.set(id,Date.now());
  if(m.t==='bye'){links.delete(id);if(o.playing)o.seats[i].away=true;else o.seats[i]=null;return tell()}
  if(o.seats[i].away){o.seats[i].away=false;tell()}
  if(m.t==='seat'&&!o.playing&&[0,1,2,3].includes(m.i)&&!o.seats[m.i]){o.seats[i]=null;o.seats[m.i]={kind:'human',id};tell()}
  if(m.t==='sync'&&o.playing&&snap)post(start(),id);
  if(m.t==='need'&&m.round===o.round&&Number.isInteger(m.n)&&m.n>=0)post({t:'ins',round:o.round,n:m.n,v:log.slice(m.n,m.n+200)},id);
  if(m.t==='in'&&m.round===o.round&&Number.isInteger(m.n)&&m.n>=0&&m.n<=log.length){if(log[m.n]!==undefined)post({t:'in',round:o.round,n:m.n,v:log[m.n]},id);else put(m.n,m.v)}}
const hostBeat=()=>{clearInterval(beat);let was=null;beat=setInterval(()=>{let ch=false;o.seats.forEach(s=>{if(s&&s.kind==='human'&&s.id!==me&&!s.away&&Date.now()-(links.get(s.id)||0)>AWAY){s.away=true;ch=true}});if(ch)tell();else room();
    status(up().length?'':'Lost the internet. Trying again...')},BEAT)};
const ready=ms=>new Promise(r=>{const t0=Date.now(),t=setInterval(()=>{if(up().length||Date.now()-t0>ms){clearInterval(t);r(up().length>0)}},100)});
const begin=async host=>{session++;const my=session;o.on=true;o.host=host;token();seen=new Set();await keys(o.code);if(my!==session)return false;connect();return true};
const NONET='Could not reach the game relays. Check your internet and try again.';
o.create=async()=>{o.leave();for(let tries=0;tries<4;tries++){o.code=newCode();o.playing=false;o.round=0;o.quick=true;o.secs=5;o.seats=[{kind:'human',id:token()},null,null,null];clash=false;
    // listen first, in case someone else is already using this code
    await begin(true);const quiet=session;if(!await ready(12000)){o.leave();throw new Error(NONET)}await new Promise(r=>setTimeout(r,900));if(quiet!==session)return;if(!clash)break}
  hostBeat();ses.set(LIVE,'host');tell();awake()};
o.saved=()=>{try{const r=JSON.parse(localStorage.getItem(ROOM));return r&&r.code&&Date.now()-r.at<864e5?r:null}catch(e){return null}};
o.resume=async()=>{const r=o.saved();if(!r)return;o.leave(true);Object.assign(o,{code:r.code,seats:r.seats,quick:r.quick,secs:r.secs||5,playing:r.playing&&!!r.snap,round:r.round});snap=r.snap;log=r.log||[];me=r.me;o.seats.forEach(s=>{if(s&&s.kind==='human')s.away=s.id!==me});
  o.on=o.host=true;await begin(true);hostBeat();ses.set(LIVE,'host');tell();awake();if(o.playing)o.onStart(JSON.parse(JSON.stringify(snap)))};
o.cpu=i=>{const s=o.seats[i];if(!o.host||o.playing||s&&s.kind==='human')return;o.seats[i]=s?null:{kind:'cpu'};tell()};
o.kick=i=>{const s=o.seats[i];if(!o.host||!s||s.id===me)return;links.delete(s.id);o.seats[i]=null;post({t:'no',why:'The host removed you from the game.'},s.id);tell()};
o.sit=i=>{if(o.playing||o.seats[i])return;if(o.host){o.seats=o.seats.map(s=>s&&s.id===me?null:s);o.seats[i]={kind:'human',id:me};tell()}else post({t:'seat',i})};
o.setSecs=n=>{if(o.host&&[5,10,20].includes(n)){o.secs=n;tell()}};
o.setQuick=q=>{if(o.host){o.quick=q;tell()}};
o.start=s=>{o.playing=true;o.round++;log=[];waits.clear();s.seq=0;snap=JSON.parse(JSON.stringify(s));post(start());tell();awake();o.onStart(s)};
o.toLobby=()=>{o.playing=live=false;snap=null;log=[];waits.clear();pend.clear();if(o.host)tell();o.onEnd()};

// ---------- joining ----------
const hello=()=>post({t:'hi'});
const fail=why=>{o.leave();o.onClosed(why)};
function fromHost(m,kept){
  if(m.t==='no')return kept?0:fail(str(m.why,120));
  if(m.t==='gone')return kept&&!joined?0:fail('The host closed the game.');
  if(!kept)lastHost=Date.now();foundAt=foundAt||Date.now();
  if(m.t==='room'&&Array.isArray(m.seats)&&m.k>=lastK){lastK=m.k;const mine=m.seats.findIndex(s=>s&&s.id===me);if(mine<0){if(!kept)hello();return}
    joined=true;o.seats=[0,1,2,3].map(i=>{const s=m.seats[i];return s?{kind:s.kind==='cpu'?'cpu':'human',away:!!s.away}:null});o.quick=!!m.quick;o.secs=[5,10,20].includes(m.secs)?m.secs:5;o.mySeat=mine;if(!kept)status('');
    if(!m.playing){if(live)return o.toLobby();o.playing=false}
    else if(!live||m.round!==o.round){o.playing=true;wantSync=true;post({t:'sync'})}
    else for(let n=0;n<m.len;n++)if(log[n]===undefined&&n>=base){post({t:'need',round:o.round,n});break}
    o.onRoom()}
  if(m.t==='start'&&m.snap&&Array.isArray(m.snap.p)&&Array.isArray(m.log)&&(!live||m.round!==o.round||wantSync)){joined=true;live=true;wantSync=false;o.playing=true;o.round=m.round;waits.clear();pend.clear();log=[];base=m.snap.seq|0;m.log.forEach((v,i)=>log[base+i]=clean(v));status('');awake();o.onStart(m.snap)}
  if(m.t==='in'&&live&&m.round===o.round&&Number.isInteger(m.n))put(m.n,m.v);
  if(m.t==='ins'&&live&&m.round===o.round&&Number.isInteger(m.n)&&Array.isArray(m.v))m.v.forEach((v,i)=>put(m.n+i,v))}
let base=0;
o.join=async code=>{code=tidy(code);if(!code)return o.onClosed('A code looks like TIGER-427.');o.leave();o.code=code;joined=live=false;lastHost=lastK=foundAt=0;status('Looking for the game...');o.on=true;o.onStatus(o.status);ses.set(LIVE,code);
  if(!await begin(false))return;awake();clearInterval(beat);let n=0;beat=setInterval(()=>{n++;const age=Date.now()-openedAt;
    if(!up().length){if(age>9000)status('Trying to reach the internet...')}
    else if(!joined){if(n%2)hello();status(foundAt?'Found the game! Waiting for the host to come back to their screen...':age>9000?'Still looking. Check the code, and ask the host to open the game on their screen.':'Looking for the game...')}
    else{post({t:'ping'});pend.forEach((v,i)=>post({t:'in',round:o.round,n:i,v}));if(Date.now()-lastHost>AWAY)status('Waiting for the host to come back...')}},2500)};
o.leave=keep=>{if(o.on&&o.host&&!keep){post({t:'gone'},'',true);post({t:'gone'});forget()}else if(o.on&&!o.host)post({t:'bye'});
  if(!keep)ses.set(LIVE,'');const old=relays;relays=[];session++;chain.then(()=>setTimeout(()=>old.forEach(r=>{try{r.end(true)}catch(e){}}),700));
  clearInterval(beat);links=new Map();waits.clear();pend.clear();log=[];snap=null;o.on=o.host=o.playing=live=joined=false;o.mySeat=-1;o.seats=[null,null,null,null];try{lock&&lock.release()}catch(e){}lock=null;status('')};
// phones pause a page while another app is open: link up again on return, and reload if the browser cannot
const back=()=>{if(!o.on||!key)return;const away=hiddenAt?Date.now()-hiddenAt:0;hiddenAt=0;awake();if(away<3000&&up().length)return;connect();const my=session;
  setTimeout(()=>{if(my===session&&o.on&&!up().length&&navigator.onLine&&!ses.get('world-ludo-reload')){ses.set('world-ludo-reload','1');location.reload()}},9000);setTimeout(()=>{if(up().length)ses.set('world-ludo-reload','')},12000);
  if(!o.host&&live)setTimeout(()=>{if(live&&log.length-o.seq()>1){wantSync=true;post({t:'sync'})}},3000)};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')hiddenAt=Date.now();else back()});
addEventListener('pageshow',e=>{if(e.persisted)back()});addEventListener('online',back);
// after a reload in the same tab, go straight back in
o.again=()=>{const v=ses.get(LIVE);if(v==='host'&&o.saved()){o.resume();return true}if(tidy(v)){o.join(v);return true}return false};
o.links=()=>[up().length,relays.length];o.relays=()=>relays.map(r=>[r.where,r.connected]);
o.tidy=tidy;return o})();
