// Anonymous visitor count, through GoatCounter. It sends only a page or event name:
// no player names, no game codes, no cookies, and no script from outside.
const tally=(name,event)=>{
  if(location.hostname!=='rushdishams.github.io'||navigator.webdriver)return;
  const i=new Image();i.referrerPolicy='no-referrer';
  i.src='https://rushdishams.goatcounter.com/count?p='+encodeURIComponent(name)+(event?'&e=true':'')+'&rnd='+Math.random().toString(36).slice(2);
};
tally('/world-ludo/');
