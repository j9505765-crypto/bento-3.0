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