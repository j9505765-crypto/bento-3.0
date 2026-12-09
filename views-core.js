var ICONS={
overview:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
daily:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
targets:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
bank:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/></svg>',
rewards:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-2 0-4-1-4-2.5S10 3 12 8Zm0 0c2 0 4-1 4-2.5S14 3 12 8Z"/></svg>',
recovery:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.6-9.3-9A5.4 5.4 0 0 1 12 6.5 5.4 5.4 0 0 1 21.3 12C19 16.4 12 21 12 21Z"/></svg>',
history:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>',
analytics:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><rect x="5" y="12" width="3.5" height="7" rx="1"/><rect x="10.5" y="7" width="3.5" height="12" rx="1"/><rect x="16" y="3" width="3.5" height="16" rx="1"/></svg>',
settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>'};
var NAV=[['overview','Overview'],['daily','Daily Tracker'],['targets','My Targets'],['bank','Point Bank'],['rewards','Rewards'],['recovery','Recovery Center'],['history','History'],['analytics','Analytics'],['settings','Settings']];
function buildNav(){var sb='';NAV.forEach(function(n){var dot=(n[0]==='bank'&&negActive())?'<span class="dot" title="Negative balance"></span>':'';
sb+='<button class="navbtn'+(view===n[0]?' active':'')+'" onclick="go(\''+n[0]+'\')">'+ICONS[n[0]]+n[1]+dot+'</button>';});
$('#sb-nav').innerHTML=sb;
var b=balance(),s=dayStats(today());
$('#sb-balance').textContent=b.toLocaleString();
$('#pill-amt').textContent=b.toLocaleString();
$('#ah-date').textContent=fmtNice(today());
$('#ah-score').innerHTML='Today <b class="'+(s.net>0?'pos':s.net<0?'neg':'')+'">'+(s.net>0?'+':'')+s.net+' pts</b> · '+s.done+'/'+s.eligible+' done';
$('#sb-user').textContent=db.settings.name?('Profile: '+db.settings.name):'Local profile';}
function go(v){view=v;closeDrawer();processNeg();render();}
function toggleDrawer(){document.body.classList.toggle('drawer-open');}
function closeDrawer(){document.body.classList.remove('drawer-open');}
function render(){document.body.classList.toggle('dense',db.settings.density==='compact');buildNav();
processNeg();var v=$('#view');
if(!db.settings.onboarded){v.innerHTML='<div class="welcome"><div class="wcard"><h1>Take control of your day with Bento <span>3.0</span></h1><p>Build commitments. Earn points. Spend them on what you enjoy.<br>Your targets, your rules, your economy.</p><div class="wbtns"><button class="primary" onclick="startEmpty()">Create My First Target</button><button onclick="loadSamples()">Explore Demo</button></div><div class="hint">Everything is stored locally in your browser. No account needed.</div></div></div>';return;}
if(view==='overview')v.innerHTML=dashboardHTML();
else if(view==='daily')v.innerHTML=dailyHTML();
else if(view==='targets')v.innerHTML=targetsHTML();
else if(view==='bank')v.innerHTML=bankHTML();
else if(view==='rewards')v.innerHTML=rewardsHTML();
else if(view==='recovery')v.innerHTML=recoveryHTML();
else if(view==='history')v.innerHTML=historyHTML();
else if(view==='analytics')v.innerHTML=analyticsHTML();
else if(view==='settings')v.innerHTML=settingsHTML();
window.scrollTo(0,0);}
function startEmpty(){db.settings.onboarded=true;save();openTargetModal();}
function loadSamples(){var samples=[{title:'Wake up at 6:00 AM',description:'Start the day on time',category:'Morning Routine',time:'06:00',reward:20,penalty:20},{title:'Exercise for 30 minutes',description:'Any workout counts',category:'Fitness',time:'07:30',reward:15,penalty:10},{title:'Read for 20 minutes',description:'Books or learning material',category:'Learning',time:'21:00',reward:10,penalty:5},{title:'Sleep before 11:00 PM',description:'Lights out on time',category:'Sleep',time:'23:00',reward:20,penalty:15}];
samples.forEach(function(s){s.id=uid('target');s.repeat={type:'daily',days:[]};s.grace=db.settings.graceMinutes;s.startDate=today();s.notes='';s.status='active';s.createdAt=new Date().toISOString();db.targets.push(s);});
db.settings.onboarded=true;save();closeModal();toast('Sample targets loaded. They are yours to edit or delete.','pos');render();}
function ring(pct){var r=22,c=2*Math.PI*r,off=c*(1-pct/100);return '<svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="Progress '+pct+'%"><circle cx="32" cy="32" r="'+r+'" stroke="#39332D" stroke-width="5" fill="none"/><circle cx="32" cy="32" r="'+r+'" stroke="#D97757" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="'+c+'" stroke-dashoffset="'+off+'" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" fill="#F5F0E8" font-size="12" font-weight="600">'+pct+'%</text></svg>';}
function greeting(){var h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening';}
function statusBadge(t,iso,occ){var st=occ?occ.status:'scheduled';var overdue=occ&&occ.status==='pending'&&isOverdue(t,iso);
var cls=st==='completed'?'completed':st==='missed'?'missed':st==='excused'?'excused':st==='paused'?'paused':overdue?'overdue':st==='scheduled'?'scheduled':'pending';
var label=st==='completed'?'Completed':st==='missed'?'Missed':st==='excused'?'Excused':st==='paused'?'Paused':st==='scheduled'?'Scheduled':overdue?'Deadline passed':'Pending';
return '<span class="badge '+cls+'">'+label+'</span>';}
function targetRowHTML(t,iso,occ,manage){var st=occ?occ.status:'scheduled';var overdue=occ&&occ.status==='pending'&&isOverdue(t,iso);
var meta='<span class="up">+'+t.reward+'</span> / <span class="dn">-'+t.penalty+'</span>'+(t.time?' · '+fmtTime(t.time):'')+(t.category?' · '+esc(t.category):'');
var act='';
if(!occ){act='<button class="small ghost" disabled>Scheduled</button>';
}else if(st==='completed'){act='<button class="small ghost" onclick="askUndo(\''+t.id+'\',\''+iso+'\')">Undo</button>';
}else if(st==='missed'){act='<span style="font-size:.7rem;color:var(--tx3)">Penalty applied</span>';
}else if(st==='excused'){act='<button class="small ghost" onclick="askReopen(\''+t.id+'\',\''+iso+'\')">Reopen</button>';
}else{act='<button class="small primary" onclick="askComplete(\''+t.id+'\',\''+iso+'\')">Complete</button>'+(overdue?'<button class="small danger" onclick="askMiss(\''+t.id+'\',\''+iso+'\')">Miss</button>':'')+'<button class="small ghost" onclick="askExcuse(\''+t.id+'\',\''+iso+'\')">Excuse</button>';}
var chip='<div class="chip" style="background:'+catColor(t.category)+'">'+esc((t.title||'?').charAt(0).toUpperCase())+'</div>';
var manageBtns=manage?'<button class="small ghost" onclick="openTargetModal(\''+t.id+'\')">Edit</button>':'';
return '<div class="trow">'+chip+'<div class="tinfo"><div class="n">'+esc(t.title)+'</div><div class="m">'+meta+'</div></div>'+statusBadge(t,iso,occ)+'<div class="actions">'+act+manageBtns+'</div></div>';}
function dashboardHTML(){autoCheck(today());var s=dayStats(today());
function graceEnd(t){if(!t.time)return'';var a=t.time.split(':').map(Number),g=(t.grace==null?db.settings.graceMinutes:t.grace);return 'grace until '+fmtTime(p2(Math.floor((a[0]*60+a[1]+g)/60)%24)+':'+p2((a[1]+g)%60));}
var list=dayTargets(today()).map(function(t){return targetRowHTML(t,today(),getOcc(t,today(),true),false);}).join('');
var upc=dayTargets(today()).filter(function(t){var o=getOcc(t,today(),true);return o&&o.status==='pending';}).sort(function(a,b){return (a.time||'23:59')<(b.time||'23:59')?-1:1;}).slice(0,3);
var upch=upc.map(function(t){return '<div class="trow"><div class="tinfo"><div class="n">'+esc(t.title)+'</div><div class="m">'+(t.time?fmtTime(t.time)+' · '+graceEnd(t):'Anytime')+'</div></div><span class="badge pending">Pending</span></div>';}).join('');
var rec=db.recovery.acts.slice(0,3).map(function(a){var p=recoveryProgress(a);return '<div class="trow"><div class="tinfo"><div class="n">'+a.icon+' '+esc(a.name)+'</div><div class="m">Next: '+esc(p.nextLabel)+' → +'+p.pts+'</div><div class="prog"><i style="width:'+p.pct+'%"></i></div></div><button class="small" onclick="claimRecovery(\''+a.id+'\')">Claim</button></div>';}).join('');
var rws=db.rewards.slice(0,3).map(function(r){return '<div class="trow"><div class="tinfo"><div class="n">'+r.icon+' '+esc(r.name)+'</div><div class="m">'+esc(r.duration||'')+'</div></div><span style="font-weight:800;color:var(--acc)">'+r.cost+' pts</span><button class="small primary" onclick="buyReward(\''+r.id+'\')">Unlock</button></div>';}).join('');
var txs=db.ledger.slice(-6).reverse().map(txRowHTML).join('');
return '<div class="head"><div><h1>'+greeting()+(db.settings.name?', '+esc(db.settings.name):'')+'</h1><div class="sub">'+fmtNice(today())+' · your day at a glance</div></div><div class="actions"><button class="primary" onclick="openTargetModal()">+ Add Target</button></div></div>'
+(negOn()?'<div class="negbanner"><div><div class="l">Negative balance</div><div class="big">'+balance().toLocaleString()+' pts</div></div><div><div class="l">Next escalation penalty</div><div class="cd" id="neg-cd">—</div></div><div><div class="l">Recovery progress</div><b>'+negInfo().progress+'%</b></div><div class="actions"><button class="small" onclick="go(\'recovery\')">Recovery Center</button><button class="small ghost" onclick="go(\'bank\')">View bank</button></div></div>':'')
+'<div class="ovgrid"><div class="ovcol"><div class="card"><h2>Today&rsquo;s targets <span class="lk" onclick="go(\'daily\')">Open tracker →</span></h2>'+(list||'<div class="empty">Nothing scheduled today.</div>')+'</div>'
+'<div class="card"><h2>Recent transactions <span class="lk" onclick="go(\'bank\')">Point Bank →</span></h2>'+(txs||'<div class="empty">No transactions yet.</div>')+'</div></div>'
+'<div class="ovcol"><div class="card mini"><div class="scoregrid"><div><div class="l" style="font-size:.62rem;color:var(--tx3);text-transform:uppercase;letter-spacing:1px">Available balance</div><div class="bignum '+(balance()<0?'neg':'')+'">'+balance().toLocaleString()+'</div><div class="statrow"><div class="stat"><div class="v pos">+'+s.earned+'</div><div class="l">Earned today</div></div><div class="stat"><div class="v neg">'+s.pent+'</div><div class="l">Penalties</div></div></div></div>'+ring(s.pct)+'</div><div class="actions" style="margin-top:10px"><button class="small" onclick="go(\'bank\')">Point Bank</button><button class="small" onclick="go(\'rewards\')">Rewards</button></div></div>'
+'<div class="card mini"><h2>Upcoming commitments</h2>'+(upch||'<div class="empty">Nothing pending right now.</div>')+'</div>'
+'<div class="card mini"><h2>Quick recovery <span class="lk" onclick="go(\'recovery\')">All →</span></h2>'+(rec||'<div class="empty">No recovery activities defined.</div>')+'</div>'
+'<div class="card mini"><h2>Rewards available <span class="lk" onclick="go(\'rewards\')">All →</span></h2>'+(rws||'<div class="empty">No rewards defined yet.</div>')+'</div></div></div>'
+'<div class="card"><h2>Today&rsquo;s summary</h2><div class="statrow"><div class="stat"><div class="v">'+s.done+'</div><div class="l">Completed</div></div><div class="stat"><div class="v">'+s.pending+'</div><div class="l">Pending</div></div><div class="stat"><div class="v">'+s.missed+'</div><div class="l">Missed</div></div><div class="stat"><div class="v">'+s.excused+'</div><div class="l">Excused</div></div><div class="stat"><div class="v '+((s.net)>0?'pos':s.net<0?'neg':'')+'">'+(s.net>0?'+':'')+s.net+'</div><div class="l">Net points</div></div><div class="stat"><div class="v">'+s.pct+'%</div><div class="l">Completion</div></div></div></div>';}
function dailyHTML(){autoCheck(dayDate);var s=dayStats(dayDate);
var groups={Morning:[],Afternoon:[],Evening:[],Night:[]};
dayTargets(dayDate).forEach(function(t){var h=parseInt((t.time||'12:00').split(':')[0],10);var g=h<12?'Morning':h<17?'Afternoon':h<21?'Evening':'Night';groups[g].push(t);});
var body='';
['Morning','Afternoon','Evening','Night'].forEach(function(g){if(!groups[g].length)return;body+='<div class="grp">'+g+'</div>';groups[g].forEach(function(t){body+=targetRowHTML(t,dayDate,dayDate<=today()?getOcc(t,dayDate,true):null,false);});});
if(!body)body='<div class="empty">No targets scheduled for this day.</div>';
var txs=db.ledger.filter(function(x){return x.date===dayDate;}).sort(function(a,b){return a.createdAt<b.createdAt?1:-1;}).map(txRowHTML).join('');
var acct=acctSectionHTML();
return '<div class="head"><div><h1>Daily Tracker</h1><div class="sub">'+fmtNice(dayDate)+(dayDate===today()?' · today':'')+'</div></div></div>'
+'<div class="dayhead"><div class="dnav"><button class="small" onclick="dayShift(-1)">← Prev</button><input type="date" id="day-pick" value="'+dayDate+'" max="'+today()+'" style="max-width:150px" onchange="setDay(this.value)"><button class="small" onclick="dayShift(1)" '+(dayDate>=today()?'disabled':'')+'>Next →</button></div><div class="filters" style="margin:0"><button class="'+(dailyMode==='list'?'on':'')+'" onclick="dailyMode=\'list\';render()">List</button><button class="'+(dailyMode==='timeline'?'on':'')+'" onclick="dailyMode=\'timeline\';render()">Timeline</button></div></div>'
+'<div class="card mini"><div class="statrow" style="margin:0"><div class="stat"><div class="v '+(s.net>0?'pos':s.net<0?'neg':'')+'">'+(s.net>0?'+':'')+s.net+'</div><div class="l">Net</div></div><div class="stat"><div class="v pos">+'+s.earned+'</div><div class="l">Earned</div></div><div class="stat"><div class="v neg">'+s.pent+'</div><div class="l">Penalties</div></div><div class="stat"><div class="v">'+s.done+'/'+s.eligible+'</div><div class="l">Done</div></div><div class="stat"><div class="v">'+s.pending+'</div><div class="l">Pending</div></div><div class="stat"><div class="v">'+s.missed+'</div><div class="l">Missed</div></div><div class="stat"><div class="v">'+s.pct+'%</div><div class="l">Completion</div></div></div></div>'
+(dailyMode==='timeline'?'<div class="card"><h2>Timeline</h2>'+body+'</div>':'<div class="card">'+body+'</div>')
+acct
+'<div class="card"><h2>Transactions for this day</h2>'+(txs||'<div class="empty">No transactions on this day.</div>')+'</div>';}
function dayShift(n){var nd=addDays(dayDate,n);if(nd>today())return;dayDate=nd;render();}
function setDay(v){if(!v)return;if(v>today()){toast('Cannot view future days','neg');return;}dayDate=v;render();}
function targetsHTML(){var rows='';db.targets.forEach(function(t){rows+='<div class="card mini"><div style="margin-bottom:8px">'+targetRowHTML(t,today(),getOcc(t,today(),t.status==='active'),true)+'</div><div class="actions"><button class="small" onclick="openTargetModal(\''+t.id+'\')">Edit</button>'+(t.status==='active'?'<button class="small ghost" onclick="pauseTarget(\''+t.id+'\')">Pause</button>':'<button class="small ghost" onclick="resumeTarget(\''+t.id+'\')">Resume</button>')+'<button class="small danger" onclick="askDelete(\''+t.id+'\')">Delete</button></div></div>';});
return '<div class="head"><div><h1>My Targets</h1><div class="sub">'+db.targets.length+' target'+(db.targets.length===1?'':'s')+' · '+db.targets.filter(function(t){return t.status==='active';}).length+' active</div></div><button class="primary" onclick="openTargetModal()">+ Add Target</button></div>'+(rows||'<div class="card"><div class="empty">No targets yet. Create your first commitment.</div></div>');}
