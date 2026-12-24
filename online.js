// Playing on many devices. One device hosts; the others link to it directly (WebRTC, through PeerJS).
// Every device runs the same rules. Only the players' decisions are sent, numbered 0, 1, 2... in a log the host keeps.
const Online=(()=>{
const PRE='world-ludo-game-',ROOM='world-ludo-room',AWAY=12000,BOTAFTER=8000,SLOW=120000;
const WORDS=['TIGER','PANDA','LION','CAMEL','ZEBRA','KOALA','OTTER','EAGLE','WHALE','LLAMA','HIPPO','GECKO','ROBIN','BISON','MOOSE','SEAL','CRANE','TURTLE','RABBIT','DOLPHIN'];
const o={on:false,host:false,code:'',seats:[null,null,null,null],quick:true,playing:false,round:0,mySeat:-1,status:'',
  onRoom(){},onStart(){},onEnd(){},onClosed(){},onStatus(){},seq:()=>0};
let peer=null,link=null,links=new Map(),log=[],waits=new Map(),snap=null,me='',beat=null,lastPong=0,retry=null,joined=false,lock=null;
const token=()=>{try{me=me||sessionStorage.getItem('world-ludo-me')||''}catch(e){}if(!me){const a=new Uint32Array(3);crypto.getRandomValues(a);me=[...a].map(x=>x.toString(36)).join('')}try{sessionStorage.setItem('world-ludo-me',me)}catch(e){}return me};
const newCode=()=>WORDS[Math.floor(Math.random()*WORDS.length)]+'-'+(100+Math.floor(Math.random()*900));
const tidy=c=>{const m=String(c).toUpperCase().match(/([A-Z]{3,8})[^A-Z0-9]*(\d{3})/);return m?m[1]+'-'+m[2]:''};
const status=t=>{o.status=t;o.onStatus(t)};
const str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
// everything that arrives is checked before the rules see it
const clean=v=>{v=v&&typeof v==='object'?v:{};const r={};if(['pay','q','bot'].includes(v.act))r.act=v.act;if([1,2,3].includes(v.v))r.v=v.v;r.ok=v.ok===true;r.more=v.more===true;r.b=v.b===2?2:0;r.key=str(v.key,200);r.a=str(v.a,80);r.opts=Array.isArray(v.opts)?v.opts.slice(0,4).map(x=>str(x,80)):[];return r};
const awake=async()=>{try{if(o.on&&o.playing&&document.visibilityState==='visible')lock=await navigator.wakeLock.request('screen')}catch(e){}};
const store=()=>{if(!o.host)return;try{localStorage.setItem(ROOM,JSON.stringify({code:o.code,seats:o.seats,quick:o.quick,playing:o.playing,round:o.round,snap,log,me,at:Date.now()}))}catch(e){}};
const forget=()=>{try{localStorage.removeItem(ROOM)}catch(e){}};
const send=(c,m)=>{try{if(c&&c.open)c.send(m)}catch(e){}};
const all=m=>links.forEach(l=>send(l.c,m));
const pub=()=>({t:'room',seats:o.seats.map(s=>s&&{kind:s.kind,away:!!s.away}),quick:o.quick,playing:o.playing});
const tell=()=>{links.forEach((l,id)=>send(l.c,{...pub(),you:o.seats.findIndex(s=>s&&s.id===id)}));o.mySeat=o.seats.findIndex(s=>s&&s.id===me);store();o.onRoom()};
const startMsg=()=>({t:'start',round:o.round,snap,log:log.slice(snap.seq||0)});
const put=(n,v)=>{if(log[n]!==undefined)return;log[n]=clean(v);const w=waits.get(n);waits.delete(n);if(o.host){all({t:'in',round:o.round,n,v:log[n]});store()}if(w)w(log[n])};
// ----- used by the rules -----
o.mine=p=>!o.on||p.seat===o.mySeat;
o.wait=n=>log[n]!==undefined?Promise.resolve(log[n]):new Promise(r=>waits.set(n,r));
o.submit=(n,v)=>{if(o.host)put(n,v);else send(link,{t:'in',round:o.round,n,v:clean(v)})};
// the host plays for someone who has left, or who has not answered for two minutes
o.watch=(n,p,bot)=>{const round=o.round,t0=Date.now();let gone=0;const t=setInterval(()=>{if(!o.on||round!==o.round||log[n]!==undefined)return clearInterval(t);const s=o.seats[p.seat];gone=s&&s.away?gone||Date.now():0;if(!s||gone&&Date.now()-gone>BOTAFTER||Date.now()-t0>SLOW){clearInterval(t);put(n,bot())}},500)};
o.snapshot=s=>{if(o.host){snap=JSON.parse(JSON.stringify(s));store()}};
// ----- host -----
const seatFor=id=>{let i=o.seats.findIndex(s=>s&&s.id===id);if(i>=0)return i;
  if(o.playing){i=o.seats.findIndex(s=>s&&s.kind==='human'&&s.away);if(i>=0)o.seats[i].id=id;return i}
  i=o.seats.findIndex(s=>!s);if(i<0)i=o.seats.findIndex(s=>s.kind==='cpu');if(i>=0)o.seats[i]={kind:'human',id};return i};
const hear=c=>{let id='';
  c.on('data',m=>{if(!m||typeof m!=='object')return;
    if(m.t==='hi'){id=str(m.id,60);if(!id||id===me)return;const i=seatFor(id);if(i<0){send(c,{t:'no',why:o.playing?'That game has already started.':'That game is full.'});setTimeout(()=>c.close(),800);id='';return}
      const old=links.get(id);links.set(id,{c,at:Date.now()});if(old&&old.c!==c)old.c.close();o.seats[i].away=false;tell();if(o.playing&&snap)send(c,startMsg());return}
    const l=links.get(id);if(!l||l.c!==c)return;l.at=Date.now();
    if(m.t==='ping')send(c,{t:'pong'});
    if(m.t==='seat'&&!o.playing&&[0,1,2,3].includes(m.i)&&!o.seats[m.i]){o.seats=o.seats.map(s=>s&&s.id===id?null:s);o.seats[m.i]={kind:'human',id};tell()}
    if(m.t==='sync'&&o.playing&&snap)send(c,startMsg());
    if(m.t==='in'&&m.round===o.round&&Number.isInteger(m.n)&&m.n>=0&&m.n<=log.length)put(m.n,m.v);
    if(m.t==='bye')gone(id,c,true)});
  c.on('close',()=>gone(id,c));c.on('error',()=>gone(id,c))};
const gone=(id,c,left)=>{const l=links.get(id);if(!l||l.c!==c)return;links.delete(id);const i=o.seats.findIndex(s=>s&&s.id===id);if(i>=0){if(o.playing)o.seats[i].away=true;else if(left)o.seats[i]=null;else o.seats[i]=null;tell()}setTimeout(()=>c.close(),200)};
const openHost=(again,tries=0)=>new Promise((ok,no)=>{let settled=false;peer=new Peer(PRE+o.code,window.PEER_OPTS||{});const mine=peer;
  peer.on('open',()=>{settled=true;status('');ok()});peer.on('connection',hear);
  peer.on('disconnected',()=>{if(peer===mine&&o.on&&settled)setTimeout(()=>{if(peer===mine&&!mine.destroyed)mine.reconnect()},2000)});
  peer.on('error',e=>{if(settled||peer!==mine)return;settled=true;mine.destroy();if(e.type==='unavailable-id'&&tries<(again?20:5)){if(!again)o.code=newCode();setTimeout(()=>openHost(again,tries+1).then(ok,no),again?4000:100)}else no(new Error('Could not reach the matching service. Check your internet and try again.'))})});
const hostBeat=()=>{clearInterval(beat);beat=setInterval(()=>links.forEach((l,id)=>{if(Date.now()-l.at>AWAY)gone(id,l.c)}),2000)};
o.create=async()=>{o.leave();o.on=o.host=true;o.code=newCode();o.playing=false;o.round=0;o.quick=true;token();o.seats=[{kind:'human',id:me},null,null,null];o.mySeat=0;try{await openHost(false)}catch(e){o.leave();throw e}hostBeat();tell()};
o.saved=()=>{try{const r=JSON.parse(localStorage.getItem(ROOM));return r&&r.playing&&r.snap&&Date.now()-r.at<864e5?r:null}catch(e){return null}};
o.resume=async()=>{const r=o.saved();if(!r)return;o.leave(true);o.on=o.host=true;Object.assign(o,{code:r.code,seats:r.seats,quick:r.quick,playing:true,round:r.round});snap=r.snap;log=r.log;me=r.me;o.seats.forEach(s=>{if(s&&s.kind==='human')s.away=s.id!==me});try{await openHost(true)}catch(e){o.leave(true);throw e}hostBeat();tell();awake();o.onStart(JSON.parse(JSON.stringify(snap)))};
o.cpu=i=>{const s=o.seats[i];if(!o.host||o.playing||s&&s.kind==='human')return;o.seats[i]=s?null:{kind:'cpu'};tell()};
o.kick=i=>{const s=o.seats[i];if(!o.host||!s||s.id===me)return;const l=links.get(s.id);links.delete(s.id);o.seats[i]=null;if(l){send(l.c,{t:'no',why:'The host removed you from the game.'});setTimeout(()=>l.c.close(),800)}tell()};
o.sit=i=>{if(o.playing||o.seats[i])return;if(o.host){o.seats=o.seats.map(s=>s&&s.id===me?null:s);o.seats[i]={kind:'human',id:me};tell()}else send(link,{t:'seat',i})};
o.setQuick=q=>{if(o.host){o.quick=q;tell()}};
o.start=s=>{o.playing=true;o.round++;log=[];waits.clear();s.seq=0;snap=JSON.parse(JSON.stringify(s));tell();all(startMsg());awake();o.onStart(s)};
o.toLobby=()=>{o.playing=false;snap=null;log=[];waits.clear();if(o.host){o.seats=o.seats.map(s=>s&&s.away?null:s);all({t:'end'});tell()}o.onEnd()};
// ----- joining -----
const drop=()=>{const p=peer;peer=null;link=null;try{p&&p.destroy()}catch(e){}};
const again=()=>{clearTimeout(retry);if(!o.on||o.host)return;drop();status('Lost the link. Trying again...');retry=setTimeout(dial,2000)};
const fail=why=>{o.leave();o.onClosed(why)};
let giveUp=null;
const dial=()=>{if(!o.on||o.host)return;const mine=peer=new Peer(window.PEER_OPTS||{});lastPong=Date.now();
  mine.on('open',()=>{if(peer!==mine)return;const c=link=mine.connect(PRE+o.code,{reliable:true});
    c.on('open',()=>{lastPong=Date.now();send(c,{t:'hi',id:token()})});c.on('data',m=>{if(peer===mine&&m&&typeof m==='object')fromHost(m)});c.on('close',()=>{if(peer===mine)again()})});
  mine.on('error',e=>{if(peer!==mine)return;if(!joined)fail(e.type==='peer-unavailable'?'No game found with that code. Check the code, and that the host has the game open.':'Could not connect. Check your internet and try again.');else again()})};
const fromHost=m=>{lastPong=Date.now();
  if(m.t==='no')return fail(str(m.why,120));
  if(m.t==='room'&&Array.isArray(m.seats)){o.seats=[0,1,2,3].map(i=>{const s=m.seats[i];return s?{kind:s.kind==='cpu'?'cpu':'human',away:!!s.away}:null});o.quick=!!m.quick;o.playing=!!m.playing;o.mySeat=[0,1,2,3].includes(m.you)?m.you:-1;joined=true;clearTimeout(giveUp);status('');o.onRoom()}
  if(m.t==='start'&&m.snap&&Array.isArray(m.snap.p)&&Array.isArray(m.log)){o.playing=true;o.round=m.round;waits.clear();log=[];const b=m.snap.seq|0;m.log.forEach((v,i)=>log[b+i]=clean(v));awake();o.onStart(m.snap)}
  if(m.t==='in'&&m.round===o.round&&Number.isInteger(m.n))put(m.n,m.v);
  if(m.t==='end')o.toLobby()};
o.join=code=>{code=tidy(code);if(!code)return o.onClosed('A code looks like TIGER-427.');o.leave();o.on=true;o.host=false;o.code=code;joined=false;status('Joining...');dial();clearTimeout(giveUp);giveUp=setTimeout(()=>{if(!joined&&o.on)fail('Could not link to the host. Some school, office or mobile networks block this. Try the same Wi-Fi.')},25000);
  clearInterval(beat);beat=setInterval(()=>{if(!joined)return;send(link,{t:'ping'});if(link&&Date.now()-lastPong>AWAY)again()},3000)};
o.leave=keep=>{if(o.on&&!o.host)send(link,{t:'bye'});if(o.host&&o.on)all({t:'no',why:'The host closed the game.'});const p=peer;peer=null;link=null;setTimeout(()=>{try{p&&p.destroy()}catch(e){}},p?400:0);clearInterval(beat);clearTimeout(retry);clearTimeout(giveUp);if(o.host&&!keep)forget();links=new Map();waits.clear();log=[];snap=null;o.on=o.host=o.playing=false;o.mySeat=-1;o.seats=[null,null,null,null];try{lock&&lock.release()}catch(e){}lock=null;status('')};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||!o.on)return;awake();if(!o.host&&joined){if(!link||!link.open||Date.now()-lastPong>AWAY)again();else if(o.playing&&log.length-o.seq()>1)send(link,{t:'sync'})}});
o.tidy=tidy;return o})();
