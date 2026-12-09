/* Bento 3.0 — Smart reminders (additive layer, loaded after bank.js).
   Stores its own config in localStorage bento3-rem-v1 and reads the app's
   targets read-only through the app's own global helpers. */
(function(){
'use strict';
var RKEY='bento3-rem-v1';
function def(){return {v:1,global:false,targets:{},overdue:{on:false,afterMin:10,everyMin:20,maxPerDay:3},plan:{on:false,time:'08:00'},review:{on:false,time:'21:30'},quiet:{on:false,from:'23:00',to:'07:00'},snoozeMin:10,maxPerHour:6,fired:{},pending:[]};}
var S=def();
try{var raw=localStorage.getItem(RKEY);if(raw){var p=JSON.parse(raw);if(p&&p.v===1)S=p;}}catch(e){}
function saveR(){try{localStorage.setItem(RKEY,JSON.stringify(S));}catch(e){}}
(function(){var cut=Date.now()-7*86400000,ch=false;Object.keys(S.fired).forEach(function(k){if(S.fired[k]<cut){delete S.fired[k];ch=true;}});if(ch)saveR();})();
window.BentoReminders={state:S,save:saveR,tick:tick};

function targets(){try{return db.targets.filter(function(t){return t&&t.status!=='archived';});}catch(e){return [];}}
function todays(){try{return dayTargets(today());}catch(e){return [];}}
function occ(t,iso){try{return getOcc(t,iso,true);}catch(e){return null;}}
function hm(hmStr){var p=(hmStr||'').split(':');if(p.length!==2)return null;var h=parseInt(p[0],10),m=parseInt(p[1],10);if(isNaN(h)||isNaN(m)||h<0||h>23||m<0||m>59)return null;return h*60+m;}
function nowMin(){var d=new Date();return d.getHours()*60+d.getMinutes()+d.getSeconds()/60;}
function inQuiet(){if(!S.quiet.on)return false;var a=hm(S.quiet.from),b=hm(S.quiet.to),n=nowMin();if(a===null||b===null)return false;return a<=b?(n>=a&&n<b):(n>=a||n<b);}
function recentCount(){var cut=Date.now()-3600000,c=0;Object.keys(S.fired).forEach(function(k){if(S.fired[k]>=cut)c++;});return c;}
function fkey(k){return S.fired[k+'|'+today()]||0;}
function mark(k){S.fired[k+'|'+today()]=Date.now();saveR();}
function late(){return 45;}

function deliver(title,body){
  var shown=false;
  if('serviceWorker' in navigator&&navigator.serviceWorker.controller){try{navigator.serviceWorker.controller.postMessage({type:'rem-notify',title:title,body:body});shown=true;}catch(e){}}
  if(!shown&&'Notification' in window&&Notification.permission==='granted'){try{var n=new Notification(title,{body:body,tag:'bento-'+Date.now()});n.onclick=function(){try{window.focus();}catch(e){}};shown=true;}catch(e){}}
  return shown;
}
function fire(title,body,key){
  if(inQuiet())return false;
  if(recentCount()>=S.maxPerHour)return false;
  mark(key);
  deliver(title,body);
  snackbar(title,body,key);
  return true;
}
function fireTest(){var shown=deliver('Bento test reminder','This is how your reminders will look.');snackbar('Bento test reminder','This is how your reminders will look.','test');toast(shown?'Test notification sent':'Browser notification unavailable, shown in-app instead',shown?'pos':'');}

var snackTimer=null;
function snackbar(title,body,key){
  var el=document.getElementById('rem-snack');
  if(!el){el=document.createElement('div');el.id='rem-snack';el.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:86px;max-width:430px;width:calc(100% - 24px);background:var(--bg2);border:1px solid var(--bd);border-radius:12px;padding:12px 14px;z-index:90;box-shadow:0 8px 24px rgba(0,0,0,.25)';document.body.appendChild(el);}
  el.innerHTML='<div style="font-weight:700;font-size:.92rem">'+esc(title)+'</div><div style="font-size:.8rem;color:var(--tx3);margin:3px 0 8px">'+esc(body)+'</div><div style="display:flex;gap:8px"><button id="rem-snooze" class="small" style="margin:0">Snooze '+S.snoozeMin+'m</button><button id="rem-dismiss" class="small" style="margin:0">Dismiss</button></div>';
  document.getElementById('rem-snooze').onclick=function(){S.pending.push({key:key,title:title,body:body,until:Date.now()+S.snoozeMin*60000});saveR();hideSnack();};
  document.getElementById('rem-dismiss').onclick=hideSnack;
  if(snackTimer)clearTimeout(snackTimer);
  snackTimer=setTimeout(hideSnack,30000);
}
function hideSnack(){var el=document.getElementById('rem-snack');if(el)el.remove();if(snackTimer){clearTimeout(snackTimer);snackTimer=null;}}

function duePending(){
  var now=Date.now(),rest=[];
  S.pending.forEach(function(p){if(p.until<=now){deliver(p.title,p.body);snackbar(p.title,p.body,p.key+'|snz');mark(p.key+'|snz');}else rest.push(p);});
  if(rest.length!==S.pending.length){S.pending=rest;saveR();}
}

function tick(){
  duePending();
  if(!S.global&&!S.overdue.on&&!S.plan.on&&!S.review.on)return;
  var iso=today(),list=todays(),nm=nowMin(),win=late();
  if(S.global){
    list.forEach(function(t){
      if(!t||!t.time)return;
      var o=occ(t,iso);if(!o||o.status!=='pending')return;
      var cfg=S.targets[t.id]||{};
      if(cfg.on===false)return;
      var dl=hm(t.time);if(dl===null)return;
      var offs=(cfg.before&&cfg.before.length)?cfg.before:[15];
      var slots=[];
      offs.forEach(function(m){var f=dl-(parseInt(m,10)||0);if(f>=0)slots.push({k:t.id+'|'+iso+'|b'+m,min:f,label:t.title+' is due at '+fmtTime(t.time)});});
      (cfg.times||[]).forEach(function(x){var f=hm(x.trim());if(f!==null)slots.push({k:t.id+'|'+iso+'|t'+f,min:f,label:t.title});});
      slots.forEach(function(s2){if(nm>=s2.min&&nm<=s2.min+win&&!fkey(s2.k)){var lk=t.id+'|'+iso;if(s2.k.indexOf('|b15')>0&&window.reminded&&window.reminded[lk])return;fire('Bento reminder',s2.label,s2.k);try{window.reminded[lk]=true;}catch(e){}}});
    });
  }
  if(S.overdue.on){
    var after=S.overdue.afterMin||10,ev=S.overdue.everyMin||20,mx=S.overdue.maxPerDay||3;
    list.forEach(function(t){
      if(!t||!t.time)return;
      var o=occ(t,iso);if(!o||o.status!=='pending')return;
      var dl=hm(t.time);if(dl===null)return;
      var past=nm-dl-after;if(past<0)return;
      var n=Math.floor(past/ev)+1;if(n>mx)return;
      var k=t.id+'|'+iso+'|od'+n;
      if(!fkey(k)){fire('Overdue: '+t.title,'Still pending. It was due at '+fmtTime(t.time)+'.',k);try{window.reminded[t.id+'|'+iso]=true;}catch(e){}}
    });
  }
  if(S.plan.on){var pf=hm(S.plan.time);if(pf!==null&&nm>=pf&&nm<=pf+win&&!fkey('plan|'+iso))fire('Plan your day','Set up and review today\'s targets in Bento.','plan|'+iso);}
  if(S.review.on){var rf=hm(S.review.time);if(rf!==null&&nm>=rf&&nm<=rf+win&&!fkey('review|'+iso))fire('End-of-day review','Log anything unfinished before the day closes.','review|'+iso);}
}
setInterval(tick,20000);
setTimeout(tick,1500);

function ensureSW(){try{if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});}catch(e){}}
function perm(){return ('Notification' in window)?Notification.permission:'unsupported';}
function updatePermLine(){
  var el=document.getElementById('rem-perm');if(!el)return;
  var p=perm(),txt=p==='granted'?'Allowed. Reminders fire while the app is open.':p==='denied'?'Blocked by the browser. Allow notifications for this site in the browser site settings (the lock icon by the address), then press Re-check. Do not re-ask from here.':p==='unsupported'?'This browser has no notification support. In-app reminders still work.':'Not asked yet.';
  el.textContent='Status: '+txt;
}
function enableRem(){
  if(!('Notification' in window)){toast('This browser does not support notifications','neg');return;}
  if(Notification.permission==='denied'){updatePermLine();toast('Blocked. Allow this site in browser settings, then press Re-check','neg');return;}
  Notification.requestPermission().then(function(p){
    try{db.settings.notif=p;save();}catch(e){}
    updatePermLine();
    if(p==='granted'){ensureSW();toast('Notifications enabled','pos');}else{toast('Notifications '+p,'neg');}
  });
}

function cfgOf(id){if(!S.targets[id])S.targets[id]={on:true,before:[15],times:[]};return S.targets[id];}
function remUIHTML(){
  var rows='';
  var p=perm();
  rows+='<div class="setrow"><div class="info"><div class="l">Notification permission</div><div class="d" id="rem-perm"></div><div class="d">Reminders fire while Bento is open in a tab, including in the background. They cannot wake the app after the browser is closed; that needs a push server or a native app (an APK wrapper can cover it). Reminders falling inside quiet hours are skipped, not queued.</div></div><div class="actions">'+(p==='denied'||p==='granted'?'<button class="small" id="rem-recheck">Re-check</button> ':'')+(p==='granted'?'<button class="small" id="rem-test">Test notification</button>':'<button class="small" id="rem-enable">Enable notifications</button>')+'</div></div>';
  rows+='<div class="setrow"><div class="info"><div class="l">Reminders on</div><div class="d">Master switch for target reminders. Each target below can also be fine-tuned.</div></div><input type="checkbox" id="rem-g"'+(S.global?' checked':'')+'></div>';
  targets().forEach(function(t){
    var c=cfgOf(t.id);
    var b=c.before||[];
    var has=b.indexOf(15)>=0,b30=b.indexOf(30)>=0,b60=b.indexOf(60)>=0;
    rows+='<div class="setrow"><div class="info"><div class="l">'+esc(t.title)+(t.time?' · '+fmtTime(t.time):' · no scheduled time')+'</div><div class="d">Remind before deadline and at extra times. Fires only on days this target is scheduled, and only while it is still pending.</div></div><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">'
      +'<label style="display:inline-flex;align-items:center;gap:4px;font-size:.78rem"><input type="checkbox" id="rem-t-'+t.id+'-on"'+(c.on!==false?' checked':'')+'>On</label>'
      +'<label style="display:inline-flex;align-items:center;gap:4px;font-size:.78rem"><input type="checkbox" id="rem-t-'+t.id+'-b15"'+(has?' checked':'')+'>15m</label>'
      +'<label style="display:inline-flex;align-items:center;gap:4px;font-size:.78rem"><input type="checkbox" id="rem-t-'+t.id+'-b30"'+(b30?' checked':'')+'>30m</label>'
      +'<label style="display:inline-flex;align-items:center;gap:4px;font-size:.78rem"><input type="checkbox" id="rem-t-'+t.id+'-b60"'+(b60?' checked':'')+'>60m</label>'
      +'<input id="rem-t-'+t.id+'-times" placeholder="extra times, e.g. 05:45, 22:00" value="'+esc((c.times||[]).join(', '))+'" style="width:170px;font-size:.78rem">'
      +'</div></div>';
  });
  rows+='<div class="setrow"><div class="info"><div class="l">Overdue follow-ups</div><div class="d">If a target is still pending after its deadline, follow up a few times, then stop. Never for completed or excused targets.</div></div><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><label style="display:inline-flex;align-items:center;gap:4px;font-size:.78rem"><input type="checkbox" id="rem-od-on"'+(S.overdue.on?' checked':'')+'>On</label><label style="font-size:.78rem">after <input type="number" id="rem-od-after" min="1" value="'+S.overdue.afterMin+'" style="width:56px"> min</label><label style="font-size:.78rem">every <input type="number" id="rem-od-every" min="5" value="'+S.overdue.everyMin+'" style="width:56px"> min</label><label style="font-size:.78rem">max <input type="number" id="rem-od-max" min="1" value="'+S.overdue.maxPerDay+'" style="width:48px">/day</label></div></div>';
  rows+='<div class="setrow"><div class="info"><div class="l">Daily planning reminder</div><div class="d">A morning nudge to set up the day.</div></div><div style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="rem-plan-on"'+(S.plan.on?' checked':'')+'><input type="time" id="rem-plan-time" value="'+S.plan.time+'"></div></div>';
  rows+='<div class="setrow"><div class="info"><div class="l">End-of-day review reminder</div><div class="d">An evening nudge to review and close the day.</div></div><div style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="rem-rev-on"'+(S.review.on?' checked':'')+'><input type="time" id="rem-rev-time" value="'+S.review.time+'"></div></div>';
  rows+='<div class="setrow"><div class="info"><div class="l">Quiet hours</div><div class="d">No notifications inside this window; they are skipped, not queued.</div></div><div style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="rem-q-on"'+(S.quiet.on?' checked':'')+'><input type="time" id="rem-q-from" value="'+S.quiet.from+'"><span style="font-size:.78rem">to</span><input type="time" id="rem-q-to" value="'+S.quiet.to+'"></div></div>';
  rows+='<div class="setrow"><div class="info"><div class="l">Frequency guard</div><div class="d">Snooze length for reminder pop-ups, and a cap on notifications per hour to prevent spam.</div></div><div style="display:flex;gap:8px;align-items:center"><label style="font-size:.78rem">snooze <input type="number" id="rem-snoozemin" min="1" value="'+S.snoozeMin+'" style="width:52px"> min</label><label style="font-size:.78rem">max <input type="number" id="rem-maxh" min="1" value="'+S.maxPerHour+'" style="width:52px">/hour</label></div></div>';
  rows+='<div class="d" style="margin-top:4px">Changes save instantly.</div>';
  return rows;
}
function bindRemUI(){
  updatePermLine();
  var g=document.getElementById('rem-g');if(g)g.onchange=function(){S.global=g.checked;saveR();};
  targets().forEach(function(t){
    var c=cfgOf(t.id);
    var on=document.getElementById('rem-t-'+t.id+'-on');if(on)on.onchange=function(){c.on=on.checked;saveR();};
    var b15=document.getElementById('rem-t-'+t.id+'-b15'),b30=document.getElementById('rem-t-'+t.id+'-b30'),b60=document.getElementById('rem-t-'+t.id+'-b60');
    function rb(){c.before=[];if(b15&&b15.checked)c.before.push(15);if(b30&&b30.checked)c.before.push(30);if(b60&&b60.checked)c.before.push(60);saveR();}
    if(b15)b15.onchange=rb;if(b30)b30.onchange=rb;if(b60)b60.onchange=rb;
    var ti=document.getElementById('rem-t-'+t.id+'-times');if(ti)ti.onchange=function(){c.times=ti.value.split(',').map(function(x){return x.trim();}).filter(function(x){return hm(x)!==null;});saveR();if(ti.value&&c.times.length!==ti.value.split(',').filter(function(x){return x.trim();}).length)toast('Some times were invalid and were dropped','neg');};
  });
  var od=document.getElementById('rem-od-on');if(od)od.onchange=function(){S.overdue.on=od.checked;saveR();};
  var oa=document.getElementById('rem-od-after');if(oa)oa.onchange=function(){S.overdue.afterMin=Math.max(1,parseInt(oa.value,10)||10);saveR();};
  var oe=document.getElementById('rem-od-every');if(oe)oe.onchange=function(){S.overdue.everyMin=Math.max(5,parseInt(oe.value,10)||20);saveR();};
  var om=document.getElementById('rem-od-max');if(om)om.onchange=function(){S.overdue.maxPerDay=Math.max(1,parseInt(om.value,10)||3);saveR();};
  var po=document.getElementById('rem-plan-on');if(po)po.onchange=function(){S.plan.on=po.checked;saveR();};
  var pt=document.getElementById('rem-plan-time');if(pt)pt.onchange=function(){if(hm(pt.value)===null){pt.value=S.plan.time;toast('Enter a valid time','neg');return;}S.plan.time=pt.value;saveR();};
  var ro=document.getElementById('rem-rev-on');if(ro)ro.onchange=function(){S.review.on=ro.checked;saveR();};
  var rt=document.getElementById('rem-rev-time');if(rt)rt.onchange=function(){if(hm(rt.value)===null){rt.value=S.review.time;toast('Enter a valid time','neg');return;}S.review.time=rt.value;saveR();};
  var qo=document.getElementById('rem-q-on');if(qo)qo.onchange=function(){S.quiet.on=qo.checked;saveR();};
  var qf=document.getElementById('rem-q-from');if(qf)qf.onchange=function(){if(hm(qf.value)===null){qf.value=S.quiet.from;return;}S.quiet.from=qf.value;saveR();};
  var qt=document.getElementById('rem-q-to');if(qt)qt.onchange=function(){if(hm(qt.value)===null){qt.value=S.quiet.to;return;}S.quiet.to=qt.value;saveR();};
  var sm=document.getElementById('rem-snoozemin');if(sm)sm.onchange=function(){S.snoozeMin=Math.max(1,parseInt(sm.value,10)||10);saveR();};
  var mh=document.getElementById('rem-maxh');if(mh)mh.onchange=function(){S.maxPerHour=Math.max(1,parseInt(mh.value,10)||6);saveR();};
  var en=document.getElementById('rem-enable');if(en)en.onclick=enableRem;
  var rc=document.getElementById('rem-recheck');if(rc)rc.onclick=updatePermLine;
  var ts=document.getElementById('rem-test');if(ts)ts.onclick=fireTest;
}
function inject(){
  var v=document.getElementById('view');if(!v)return;
  var h1=v.querySelector('.head h1');if(!h1||h1.textContent!=='Settings')return;
  var card=null;
  v.querySelectorAll('.card').forEach(function(c){var h=c.querySelector('h2');if(h&&h.textContent==='Reminders'&&!c.querySelector('#rem-ui'))card=c;});
  if(!card)return;
  var ui=document.createElement('div');ui.id='rem-ui';ui.innerHTML=remUIHTML();
  card.appendChild(ui);bindRemUI();
}
function fixDayCard(){var view=document.getElementById('view');if(!view)return;var cards=view.querySelectorAll('.card');for(var i=0;i<cards.length;i++){var h=cards[i].querySelector('h2');if(h&&h.textContent==='Day & data'){var card=cards[i],ok=false;card.querySelectorAll('.l').forEach(function(x){if(x.textContent==='Export data')ok=true;});if(ok)return;var n=card.nextSibling;while(n&&n.nodeType===1&&n.classList&&n.classList.contains('setrow')){var nx=n.nextSibling;card.appendChild(n);n=nx;}return;}}}
try{new MutationObserver(function(){try{inject();fixDayCard();}catch(e){}}).observe(document.body,{childList:true,subtree:true});}catch(e){}
setTimeout(inject,300);
})();
