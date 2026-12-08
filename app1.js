'use strict';
var $=function(s){return document.querySelector(s)};
var DB='bento3-v2';
var db=load();
var view='dashboard',dayDate=today(),histMonth=null,dailyMode='list',histFilter='all',reminded={};

function fresh(){return{settings:{name:'',defaultReward:10,defaultPenalty:20,startingBalance:0,allowNegative:true,graceMinutes:15,autoPenalty:false,density:'comfortable',onboarded:false,notif:'default'},targets:[],ledger:[],occ:{},seq:1};}
function load(){try{var d=JSON.parse(localStorage.getItem(DB));if(d&&d.targets){d.settings=Object.assign(fresh().settings,d.settings||{});d.occ=d.occ||{};d.ledger=d.ledger||[];d.targets=d.targets||[];d.seq=d.seq||1;return d;}}catch(e){}return fresh();}
function save(){try{localStorage.setItem(DB,JSON.stringify(db));}catch(e){toast('Could not save data','neg');}}
function uid(p){return p+'_'+(db.seq++)+'_'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);}
function p2(n){return String(n).padStart(2,'0');}
function today(){var d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());}
function addDays(iso,n){var a=iso.split('-').map(Number),dt=new Date(a[0],a[1]-1,a[2]+n);return dt.getFullYear()+'-'+p2(dt.getMonth()+1)+'-'+p2(dt.getDate());}
var MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
var DOW=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function fmtNice(iso){var a=iso.split('-').map(Number);return DOW[new Date(a[0],a[1]-1,a[2]).getDay()]+', '+a[2]+' '+MON[a[1]-1]+' '+a[0];}
function fmtShort(iso){var a=iso.split('-').map(Number);return a[2]+' '+MON[a[1]-1].slice(0,3);}
function fmtTime(hm){if(!hm)return'';var a=hm.split(':').map(Number),h=a[0]%12||12;return h+':'+p2(a[1])+' '+(a[0]>=12?'PM':'AM');}
function fmtStamp(s){var d=new Date(s);return fmtShort(d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()))+', '+fmtTime(p2(d.getHours())+':'+p2(d.getMinutes()));}
var CATS=['Morning Routine','Health','Fitness','Learning','Work','Personal Growth','Sleep','Mindfulness','Other'];
var CATCOLOR={'Morning Routine':'#D97757','Health':'#8DBB91','Fitness':'#E58A68','Learning':'#B08D57','Work':'#A85D43','Personal Growth':'#9A8FB8','Sleep':'#6B7A8F','Mindfulness':'#7FA88F','Other':'#82796F'};
function catColor(c){return CATCOLOR[c]||'#A85D43';}
function occursOn(t,iso){if(!t||t.status!=='active')return false;if(t.startDate&&iso<t.startDate)return false;var a=iso.split('-').map(Number),dow=new Date(a[0],a[1]-1,a[2]).getDay(),r=t.repeat||{type:'daily'};
if(r.type==='daily')return true;if(r.type==='weekdays')return dow>=1&&dow<=5;if(r.type==='weekends')return dow===0||dow===6;return (r.days||[]).indexOf(dow)>=0;}
function getOcc(t,iso,create){var k=t.id+'|'+iso;if(db.occ[k])return db.occ[k];if(!create)return null;var o={id:uid('occ'),targetId:t.id,date:iso,status:'pending',completedAt:null,missedAt:null};db.occ[k]=o;return o;}
function dayTargets(iso){return db.targets.filter(function(t){return occursOn(t,iso);});}
function txn(o){var t={id:uid('tx'),targetId:o.targetId,occurrenceId:o.occurrenceId,type:o.type,amount:o.amount,description:o.description,date:o.date,createdAt:new Date().toISOString()};db.ledger.push(t);return t;}
function balance(){return db.settings.startingBalance+db.ledger.reduce(function(s,t){return s+t.amount;},0);}
function findTarget(id){var r=null;db.targets.forEach(function(t){if(t.id===id)r=t;});return r;}
function completeOcc(t,occ){if(occ.status==='completed')return false;occ.status='completed';occ.completedAt=new Date().toISOString();txn({targetId:t.id,occurrenceId:occ.id,type:'reward',amount:t.reward,description:'Completed: '+t.title,date:occ.date});save();return true;}
function undoOcc(t,occ){if(occ.status!=='completed')return false;var orig=null;for(var i=db.ledger.length-1;i>=0;i--){if(db.ledger[i].occurrenceId===occ.id&&db.ledger[i].type==='reward'){orig=db.ledger[i];break;}}
occ.status='pending';occ.completedAt=null;if(orig)txn({targetId:t.id,occurrenceId:occ.id,type:'reversal',amount:-orig.amount,description:'Undo completion: '+t.title,date:occ.date});save();return true;}
function missOcc(t,occ){if(occ.status==='missed')return false;var b=balance(),amt=-t.penalty;if(!db.settings.allowNegative&&b+amt<0)amt=-Math.max(0,b);occ.status='missed';occ.missedAt=new Date().toISOString();txn({targetId:t.id,occurrenceId:occ.id,type:'penalty',amount:amt,description:'Missed: '+t.title,date:occ.date});save();return true;}
function excuseOcc(occ){if(occ.status==='excused')return false;occ.status='excused';save();return true;}
function deadlineFor(t,iso){var a=(t.time||'23:59').split(':').map(Number),g=(t.grace==null?db.settings.graceMinutes:t.grace);var d=new Date(iso+'T00:00:00');d.setHours(a[0],a[1]+g,0,0);return d;}
function isOverdue(t,iso){if(iso>today())return false;if(!t.time)return iso<today();return Date.now()>deadlineFor(t,iso).getTime();}
function autoCheck(iso){if(!db.settings.autoPenalty)return;dayTargets(iso).forEach(function(t){var o=getOcc(t,iso,true);if(o.status==='pending'&&isOverdue(t,iso))missOcc(t,o);});}
function dayStats(iso){var done=0,missed=0,excused=0,pending=0,eligible=0;
dayTargets(iso).forEach(function(t){var o=getOcc(t,iso,iso<=today());if(!o)return;if(o.status==='excused'){excused++;return;}eligible++;if(o.status==='completed')done++;else if(o.status==='missed')missed++;else pending++;});
var earned=0,pent=0;db.ledger.forEach(function(x){if(x.date!==iso)return;if(x.amount>0)earned+=x.amount;else pent+=x.amount;});
return{eligible:eligible,done:done,missed:missed,excused:excused,pending:pending,earned:earned,pent:pent,net:earned+pent,pct:eligible?Math.round(done/eligible*100):0};}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function toast(msg,cls){var d=document.createElement('div');d.className='toast '+(cls||'');d.textContent=msg;$('#toast-root').appendChild(d);requestAnimationFrame(function(){d.classList.add('show');});setTimeout(function(){d.classList.remove('show');setTimeout(function(){d.remove();},300);},2600);}
function modal(html){var r=$('#modal-root');r.innerHTML='<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal" role="dialog" aria-modal="true">'+html+'</div></div>';var f=r.querySelector('input,select,textarea,button');if(f)setTimeout(function(){try{f.focus()}catch(e){}},30);}
function closeModal(){$('#modal-root').innerHTML='';}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeModal();});
var ICONS={dashboard:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',targets:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',daily:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',history:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>',analytics:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><rect x="5" y="12" width="3.5" height="7" rx="1"/><rect x="10.5" y="7" width="3.5" height="12" rx="1"/><rect x="16" y="3" width="3.5" height="16" rx="1"/></svg>',settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>'};
var NAV=[['dashboard','Dashboard'],['targets','My Targets'],['daily','Daily Tracking'],['history','History'],['analytics','Analytics'],['settings','Settings']];
function buildNav(){var sb='';NAV.forEach(function(n){sb+='<button class="navbtn'+(view===n[0]?' active':'')+'" onclick="go(\''+n[0]+'\')">'+ICONS[n[0]]+n[1]+'</button>';});$('#sb-nav').innerHTML=sb;
var bn='';NAV.forEach(function(n){bn+='<button class="'+(view===n[0]?'active':'')+'" onclick="go(\''+n[0]+'\')">'+ICONS[n[0]]+n[1].split(' ')[0]+'</button>';});$('#bottomnav').innerHTML=bn;
$('#sb-balance').textContent=balance().toLocaleString();$('#sb-user').textContent=db.settings.name?('Profile: '+db.settings.name):'Local profile';}
function go(v){view=v;autoCheck(today());render();}
function render(){document.body.classList.toggle('dense',db.settings.density==='compact');buildNav();var v=$('#view');
if(!db.settings.onboarded){v.innerHTML='<div class="welcome"><div class="wcard"><h1>Take control of your day with Bento <span>3.0</span></h1><p>Build commitments. Earn points. Become consistent.<br>Your targets, your rules, your score.</p><div class="wbtns"><button class="primary" onclick="startEmpty()">Create My First Target</button><button onclick="loadSamples()">Explore Demo</button></div><div class="hint">Everything is stored locally in your browser. No account needed.</div></div></div>';return;}
if(view==='dashboard')v.innerHTML=dashboardHTML();
else if(view==='targets')v.innerHTML=targetsHTML();
else if(view==='daily')v.innerHTML=dailyHTML();
else if(view==='history')v.innerHTML=historyHTML();
else if(view==='analytics')v.innerHTML=analyticsHTML();
else if(view==='settings')v.innerHTML=settingsHTML();
window.scrollTo(0,0);}
function startEmpty(){db.settings.onboarded=true;save();openTargetModal();}
function ring(pct){var r=26,c=2*Math.PI*r,off=c*(1-pct/100);return '<svg width="74" height="74" viewBox="0 0 74 74" role="img" aria-label="Progress '+pct+'%"><circle cx="37" cy="37" r="'+r+'" stroke="#39332D" stroke-width="6" fill="none"/><circle cx="37" cy="37" r="'+r+'" stroke="#D97757" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="'+c+'" stroke-dashoffset="'+off+'" transform="rotate(-90 37 37)"/><text x="37" y="42" text-anchor="middle" fill="#F5F0E8" font-size="14" font-weight="600">'+pct+'%</text></svg>';}
function greeting(){var h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening';}
function statusBadge(t,iso,occ){var st=occ?occ.status:'scheduled';var overdue=occ&&occ.status==='pending'&&isOverdue(t,iso);
var cls=st==='completed'?'completed':st==='missed'?'missed':st==='excused'?'excused':st==='paused'?'paused':overdue?'overdue':st==='scheduled'?'scheduled':'pending';
var label=st==='completed'?'Completed':st==='missed'?'Missed':st==='excused'?'Excused':st==='paused'?'Paused':st==='scheduled'?'Scheduled':overdue?'Deadline passed':'Pending';
return '<span class="badge '+cls+'">'+label+'</span>';}
function targetRowHTML(t,iso,occ,manage){var st=occ?occ.status:'scheduled';var overdue=occ&&occ.status==='pending'&&isOverdue(t,iso);
var meta='<span class="up">+'+t.reward+'</span> / <span class="dn">-'+t.penalty+'</span>'+(t.time?' &middot; '+fmtTime(t.time):'')+(t.category?' &middot; '+esc(t.category):'');
var desc=t.description?'<div class="m">'+esc(t.description)+'</div>':'';
var act='';
if(!occ){act='<button class="small ghost" disabled>Scheduled</button>';}
else if(st==='completed'){act='<button class="small ghost" onclick="askUndo(\''+t.id+'\',\''+iso+'\')">Undo</button>';}
else if(st==='missed'){act='<span class="m" style="font-size:.78rem;color:var(--tx3)">'+(occ.missedAt?'Penalty applied '+fmtStamp(occ.missedAt):'')+'</span>';}
else if(st==='excused'){act='<button class="small ghost" onclick="askReopen(\''+t.id+'\',\''+iso+'\')">Reopen</button>';}
else{act='<button class="small primary" onclick="askComplete(\''+t.id+'\',\''+iso+'\')">Complete</button>'+(overdue?'<button class="small danger" onclick="askMiss(\''+t.id+'\',\''+iso+'\')">Confirm miss</button>':'')+'<button class="small ghost" onclick="askExcuse(\''+t.id+'\',\''+iso+'\')">Excuse</button>';}
var chip='<div class="chip" style="background:'+catColor(t.category)+'">'+esc((t.title||'?').charAt(0).toUpperCase())+'</div>';
var manageBtns=manage?'<button class="small ghost" onclick="openTargetModal(\''+t.id+'\')">Edit</button>':'';
return '<div class="trow">'+chip+'<div class="tinfo"><div class="n">'+esc(t.title)+'</div><div class="m">'+meta+'</div>'+desc+'</div>'+statusBadge(t,iso,occ)+(occ&&occ.completedAt?'<span class="w" style="font-size:.72rem;color:var(--tx3)">'+fmtStamp(occ.completedAt)+'</span>':'')+'<div class="actions">'+act+manageBtns+'</div></div>';}
function dashboardHTML(){autoCheck(today());var s=dayStats(today());
var list=dayTargets(today()).map(function(t){return targetRowHTML(t,today(),getOcc(t,today(),true),false);}).join('');
var qa='<div class="qa"><button class="primary" onclick="openTargetModal()">Add Target</button><button onclick="go(\'daily\')">Review Today</button><button onclick="go(\'history\')">View History</button><button onclick="go(\'analytics\')">Analytics</button></div>';
return '<div class="head"><div><h1>'+greeting()+(db.settings.name?', '+esc(db.settings.name):'')+'</h1><div class="sub">'+fmtNice(today())+'</div></div><div class="actions"><button class="primary" onclick="openTargetModal()">+ Add Target</button><button class="ghost" onclick="go(\'settings\')">Settings</button></div></div>'
+'<div class="card"><h2>Today&rsquo;s score</h2><div class="scoregrid"><div><div class="bignum '+(s.net>0?'pos':s.net<0?'neg':'')+'">'+(s.net>0?'+':'')+s.net+'</div><div class="statrow"><div class="stat"><div class="v pos">+'+s.earned+'</div><div class="l">Earned</div></div><div class="stat"><div class="v neg">'+s.pent+'</div><div class="l">Penalties</div></div><div class="stat"><div class="v">'+s.done+' / '+s.eligible+'</div><div class="l">Completed</div></div></div></div><div>'+ring(s.pct)+'</div></div></div>'
+'<div class="card"><h2>Total balance</h2><div style="font-size:1.9rem;font-weight:800;color:var(--acc)">'+balance().toLocaleString()+'<span style="font-size:.85rem;color:var(--tx3);font-weight:600"> points</span></div><div class="m" style="font-size:.78rem;color:var(--tx3);margin-top:4px">Lifetime balance, calculated from the full ledger</div></div>'
+'<div class="card"><h2>Today&rsquo;s targets</h2>'+(list||'<div class="empty">No targets scheduled today. Add one to get started.</div>')+'</div>'
+'<div class="card"><h2>Quick actions</h2>'+qa+'</div>';}
