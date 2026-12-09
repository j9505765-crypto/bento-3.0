function acctSectionHTML(){if(!db.settings.acct.enabled)return'';
var rec=db.acctLog.filter(function(e){return e.date===dayDate;})[0];
var state=rec?(rec.result==='clear'?'<span class="badge completed">Day marked clear</span>':'<span class="badge missed">Lapse recorded</span>'):'<span class="badge scheduled">Not recorded</span>';
return '<div class="card mini"><h2>Personal Accountability <button class="lk" onclick="acctHistory()">History</button></h2><div class="actions">'+state+'<button class="small" onclick="acctRecord()">Record today</button></div><div class="hint">Private section. Not shown anywhere else in the app.</div></div>';}
function acctRecord(){var a=db.settings.acct;
modal('<h3>Record today honestly</h3><div class="sub">Only you will see this. A lapse applies a one-time penalty of −'+a.penalty.toLocaleString()+' pts for today.'+(a.allowNeg?'':' Penalties cannot push the balance negative.')+'</div>'
+'<div class="mrow"><button class="primary" onclick="acctSet(\'clear\')">Day was successful</button><button class="danger" onclick="acctSet(\'lapse\')">Record a lapse</button><button class="ghost" onclick="closeModal()">Cancel</button></div>');}
function acctSet(result){var a=db.settings.acct;
if(db.acctLog.some(function(e){return e.date===dayDate;})){toast('Today is already recorded','neg');closeModal();return;}
db.acctLog.push({id:uid('acct'),date:dayDate,result:result,createdAt:new Date().toISOString()});
if(result==='lapse'){
var amt=-a.penalty;
if(!a.allowNeg){var b=balance();if(b+amt<0)amt=-Math.max(0,b);}
var tx=addTx({type:'acct',amount:amt,desc:'Accountability penalty',key:'acct:'+dayDate,category:'Personal'});
if(tx&&db.settings.neg.enabled&&db.settings.neg.confirmed&&negActive()&&!db.bank.negSince){db.bank.negSince=new Date().toISOString();db.bank.nextNegAt=Date.now()+db.settings.neg.intervalH*3600000;}}
save();closeModal();toast(result==='clear'?'Recorded. Proud of you.':'Recorded honestly. Penalty applied.','pos');processNeg();render();}
function acctHistory(){var rows=db.acctLog.slice().reverse().map(function(e){return '<div class="txrow"><span>'+fmtShort(e.date)+'</span><span>'+(e.result==='clear'?'Clear':'Lapse')+'</span><span class="actions"><button class="small danger" onclick="acctDelete(\''+e.id+'\')">Delete</button></span></div>';}).join('');
modal('<h3>Private accountability history</h3><div class="sub">Delete any record; a deleted lapse leaves a reversal in the ledger to keep the balance honest.</div>'+(rows||'<div class="empty">No records yet.</div>')+'<div class="mrow"><button class="ghost" onclick="closeModal()">Close</button></div>');}
function acctDelete(id){var e=null;db.acctLog=db.acctLog.filter(function(x){if(x.id===id)e=x;return x.id!==id;});
if(e&&e.result==='lapse'){var tx=db.ledger.filter(function(x){return x.key==='acct:'+e.date&&x.type==='acct';})[0];
if(tx&&!db.ledger.some(function(x){return x.key==='rev:'+tx.id;})){addTx({type:'reversal',amount:-tx.amount,desc:'Accountability record deleted (reversal)',key:'rev:'+tx.id,category:'Personal'});}}
save();closeModal();toast('Record deleted');processNeg();render();}
function historyHTML(){if(!histMonth)histMonth=today().slice(0,7);
var y=parseInt(histMonth.split('-')[0],10),m=parseInt(histMonth.split('-')[1],10);
var first=new Date(y,m-1,1),startDow=first.getDay(),dim=new Date(y,m,0).getDate();
var cells='';for(var i=0;i<startDow;i++)cells+='<div class="day blank"></div>';
for(var d=1;d<=dim;d++){var iso=y+'-'+p2(m)+'-'+p2(d);var future=iso>today();var s=future?null:dayStats(iso);
cells+='<div class="day'+(dayDate===iso?' sel':'')+'" onclick="'+(future?'':'openDay(\''+iso+'\')')+'" '+(future?'style="opacity:.35;cursor:default"':'')+'><div class="d">'+d+'</div>'+(future?'':(s.eligible?'<div class="net '+(s.net>0?'pos':s.net<0?'neg':'')+'">'+(s.net>0?'+':'')+s.net+'</div><div style="font-size:.58rem">'+s.done+'✓ '+s.missed+'×</div>':'<div style="font-size:.58rem;color:var(--tx3)">—</div>'))+'</div>';}
var ledgerMini=db.ledger.slice(-10).reverse().map(txRowHTML).join('');
return '<div class="head"><div><h1>History</h1><div class="sub">'+MON[m-1]+' '+y+'</div></div><div class="dnav"><button class="small" onclick="monthShift(-1)">←</button><button class="small" onclick="monthShift(1)">→</button></div></div>'
+'<div class="card"><div class="cal"><div class="dow">Su</div><div class="dow">Mo</div><div class="dow">Tu</div><div class="dow">We</div><div class="dow">Th</div><div class="dow">Fr</div><div class="dow">Sa</div>'+cells+'</div><div class="legend"><span><i style="background:var(--pos)"></i>Positive day</span><span><i style="background:var(--neg)"></i>Negative day</span><span><i style="background:var(--acc)"></i>Selected</span></div></div>'
+'<div class="card"><h2>Latest transactions <span class="lk" onclick="go(\'bank\')">Full ledger →</span></h2>'+(ledgerMini||'<div class="empty">Nothing yet.</div>')+'</div>';}
function monthShift(n){var y=parseInt(histMonth.split('-')[0],10),m=parseInt(histMonth.split('-')[1],10)+n;if(m<1){m=12;y--;}if(m>12){m=1;y++;}histMonth=y+'-'+p2(m);render();}
function openDay(iso){dayDate=iso;go('daily');}
function lastN(n){var out=[],i;for(i=n-1;i>=0;i--)out.push(addDays(today(),-i));return out;}
function streaks(){var q=0,longest=0,cur=0,prev=null;var dates=Object.keys(db.occ).map(function(k){return db.occ[k].date;}).filter(function(v,i,a){return a.indexOf(v)===i;}).sort();
var isGood=function(iso){var os=Object.keys(db.occ).map(function(k){return db.occ[k];}).filter(function(o){return o.date===iso&&o.status!=='excused';});if(!os.length)return false;return os.every(function(o){return o.status==='completed';});};
var i=dates.length-1;while(i>=0&&isGood(dates[i])){q++;i--;}
dates.forEach(function(d){if(prev&&addDays(prev,1)!==d)cur=0;if(isGood(d)){cur++;if(cur>longest)longest=cur;}else{cur=0;}prev=d;});
return{current:q,longest:longest};}
function rates(n){var days=lastN(n),done=0,el=0,seen=false;
days.forEach(function(iso){var os=Object.keys(db.occ).map(function(k){return db.occ[k];}).filter(function(o){return o.date===iso&&o.status!=='excused';});if(os.length)seen=true;os.forEach(function(o){el++;if(o.status==='completed')done++;});});
return seen&&el?Math.round(done/el*100):null;}
function analyticsHTML(){var st=streaks(),r7=rates(7),r30=rates(30),s=bankStats();
var byT={};Object.keys(db.occ).forEach(function(k){var o=db.occ[k],t=findTarget(o.targetId);if(!t)return;if(!byT[t.id])byT[t.id]={t:t,done:0,missed:0};if(o.status==='completed')byT[t.id].done++;if(o.status==='missed')byT[t.id].missed++;});
var best=null,worst=null;Object.keys(byT).forEach(function(id){var e=byT[id],tot=e.done+e.missed;if(!tot)return;var rate=e.done/tot;if(!best||rate>best.rate||(rate===best.rate&&tot>e.tot))best={t:e.t,rate:rate,tot:tot};if(!worst||rate<worst.rate||(rate===worst.rate&&tot>worst.tot))worst={t:e.t,rate:rate,tot:tot};});
var days=lastN(14),bars='',max=1;var nets=days.map(function(iso){var n=0;db.ledger.forEach(function(x){if(x.date===iso&&x.type!=='opening')n+=x.amount;});return n;});nets.forEach(function(v){if(Math.abs(v)>max)max=Math.abs(v);});
var hasChart=nets.some(function(v){return v!==0;});
nets.forEach(function(v,i){var h=Math.abs(v)/max*60,x=8+i*(100/14),y=v>=0?70-h:70;bars+='<rect x="'+x+'%" y="'+y+'" width="4.5%" height="'+Math.max(2,h)+'" rx="2" fill="'+(v>0?'#8DBB91':v<0?'#D97970':'#39332D')+'"/>';});
var chart=hasChart?'<svg viewBox="0 0 100 80" preserveAspectRatio="none" style="width:100%;height:140px"><line x1="0" y1="70" x2="100" y2="70" stroke="#39332D" stroke-width="0.4"/>'+bars+'</svg><div class="legend" style="justify-content:space-between"><span>'+fmtShort(days[0])+'</span><span>'+fmtShort(days[13])+'</span></div>':'<div class="empty">No point activity in the last 14 days yet.</div>';
var kpi='<div class="angrid"><div class="kpi"><div class="v">'+st.current+'</div><div class="l">Current streak</div></div><div class="kpi"><div class="v">'+st.longest+'</div><div class="l">Longest streak</div></div><div class="kpi"><div class="v">'+(r7==null?'—':r7+'%')+'</div><div class="l">7-day completion</div></div><div class="kpi"><div class="v">'+(r30==null?'—':r30+'%')+'</div><div class="l">30-day completion</div></div><div class="kpi"><div class="v pos">+'+s.earned.toLocaleString()+'</div><div class="l">Lifetime earned</div></div><div class="kpi"><div class="v neg">'+s.pen.toLocaleString()+'</div><div class="l">Total penalties</div></div></div>';
var per='';if(best)per+='<div class="card mini"><h2>Most consistent</h2>'+esc(best.t.title)+' ('+Math.round(best.rate*100)+'% of '+best.tot+')</div>';
if(worst&&(!best||worst.t.id!==best.t.id))per+='<div class="card mini"><h2>Most frequently missed</h2>'+esc(worst.t.title)+' ('+Math.round(worst.rate*100)+'% of '+worst.tot+')</div>';
return '<div class="head"><div><h1>Analytics</h1><div class="sub">Calculated only from days you actually tracked</div></div></div>'+kpi+'<div class="card"><h2>Daily net points, last 14 days</h2>'+chart+'</div>'+per;}
function settingsHTML(){var s=db.settings;
return '<div class="head"><div><h1>Settings</h1><div class="sub">Every setting here changes how the app works</div></div></div>'
+'<div class="card"><h2>Profile</h2><div class="grid2"><div><label for="st-name">Display name</label><input id="st-name" value="'+esc(s.name)+'" placeholder="Your name"></div><div><label for="st-density">Density</label><select id="st-density"><option value="comfortable"'+(s.density!=='compact'?' selected':'')+'>Comfortable</option><option value="compact"'+(s.density==='compact'?' selected':'')+'>Compact</option></select></div></div></div>'
+'<div class="card"><h2>Targets &amp; points</h2><div class="grid2"><div><label for="st-df">Default reward</label><input id="st-df" type="number" min="1" value="'+s.defaultReward+'"></div><div><label for="st-dp">Default penalty</label><input id="st-dp" type="number" min="1" value="'+s.defaultPenalty+'"></div><div><label for="st-grace">Default grace period (minutes)</label><input id="st-grace" type="number" min="0" max="720" value="'+s.graceMinutes+'"></div><div style="align-self:end"><div class="setrow" style="border:none;padding:4px 0"><div class="info"><div class="l">Target penalties may create a negative balance</div></div><input type="checkbox" id="st-pneg" style="max-width:20px"'+(s.penaltiesNegative?' checked':'')+'></div></div><div style="align-self:end"><div class="setrow" style="border:none;padding:4px 0"><div class="info"><div class="l">Reward purchases may use overdraft</div><div class="d">When off, a purchase without enough points is refused</div></div><input type="checkbox" id="st-od" style="max-width:20px"'+(s.overdraft?' checked':'')+'></div></div><div style="align-self:end"><div class="setrow" style="border:none;padding:4px 0"><div class="info"><div class="l">Automatic penalties after grace</div><div class="d">Off by default: misses are applied only after your confirmation</div></div><input type="checkbox" id="st-auto" style="max-width:20px"'+(s.autoPenalty?' checked':'')+'></div></div></div></div>'
+'<div class="card"><h2>Negative Balance Mode</h2><div class="setrow"><div class="info"><div class="l">Recurring escalation penalty</div><div class="d">Currently: '+(s.neg.enabled&&s.neg.confirmed?('−'+s.neg.amount+' pts every '+s.neg.intervalH+' h while negative'):'disabled')+'. '+(negOn()?'Active now.':'Arms when the balance first goes negative.')+'</div></div><button class="small" onclick="negConfig()">Configure</button></div></div>'
+'<div class="card"><h2>Personal Accountability</h2><div class="setrow"><div class="info"><div class="l">Enable daily accountability target</div><div class="d">Discreet, private, stored only in this browser. Shown nowhere else.</div></div><input type="checkbox" id="st-acct" style="max-width:20px"'+(s.acct.enabled?' checked':'')+'></div>'
+'<div class="setrow"><div class="info"><div class="l">Lapse penalty</div><div class="d">Applied once per day, only when you record it</div></div><input id="st-acct-pen" type="number" min="1" value="'+s.acct.penalty+'"></div>'
+'<div class="setrow"><div class="info"><div class="l">Large penalty may create a negative balance</div><div class="d">When on, a lapse can trigger Negative Balance Mode</div></div><input type="checkbox" id="st-acct-neg" style="max-width:20px"'+(s.acct.allowNeg?' checked':'')+'></div></div>'
+'<div class="card"><h2>Reminders</h2><div class="setrow"><div class="info"><div class="l">Browser notifications</div><div class="d" id="notif-status">Status: '+(s.notif==='granted'?'enabled':s.notif==='denied'?'blocked by the browser':'not enabled')+'. Reminders fire while the app is open.</div></div><button class="small" onclick="enableNotifs()">Enable</button></div></div>'
+'<div class="card"><h2>Data</h2><div class="setrow"><div class="info"><div class="l">Export backup</div><div class="d">Full JSON backup of everything, ledger included</div></div><button class="small" onclick="exportJSON()">Export JSON</button></div>'
+'<div class="setrow"><div class="info"><div class="l">Export ledger</div><div class="d">Every transaction as CSV</div></div><button class="small" onclick="exportCSV()">Export CSV</button></div>'
+'<div class="setrow"><div class="info"><div class="l">Restore backup</div><div class="d">Replaces current data with a Bento backup file</div></div><input type="file" id="import-file" accept="application/json" style="max-width:210px" onchange="importData(this)"></div>'
+'<div class="setrow"><div class="info"><div class="l">Reset demo data</div><div class="d">Clears tracking and reloads sample targets</div></div><button class="small" onclick="askResetDemo()">Reset demo</button></div>'
+'<div class="setrow"><div class="info"><div class="l">Clear all personal data</div><div class="d">Deletes every target, transaction and record. Cannot be undone.</div></div><button class="small danger" onclick="askClearAll()">Clear all data</button></div></div>'
+'<div class="mrow" style="justify-content:flex-start"><button class="primary" onclick="saveSettings()">Save settings</button></div>';}
function saveSettings(){var s=db.settings;var v=function(id){return $(id).value;};
s.name=v('#st-name').trim();s.density=v('#st-density');
s.defaultReward=Math.max(1,parseInt(v('#st-df'),10)||10);s.defaultPenalty=Math.max(1,parseInt(v('#st-dp'),10)||20);
s.graceMinutes=Math.max(0,parseInt(v('#st-grace'),10)||0);
s.penaltiesNegative=$('#st-pneg').checked;s.overdraft=$('#st-od').checked;s.autoPenalty=$('#st-auto').checked;
s.acct.enabled=$('#st-acct').checked;s.acct.penalty=Math.max(1,parseInt(v('#st-acct-pen'),10)||10000);s.acct.allowNeg=$('#st-acct-neg').checked;
save();toast('Settings saved','pos');render();}
function exportJSON(){var blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'});dl(blob,'bento3-backup-'+today()+'.json');toast('Backup downloaded','pos');}
function exportCSV(){var rows=[['id','date','createdAt','type','description','category','amount','balanceAfter','key']];
db.ledger.forEach(function(x){rows.push([x.id,x.date,x.createdAt,x.type,'"'+String(x.desc||'').replace(/"/g,'""')+'"',x.category,x.amount,x.balanceAfter,x.key||'']);});
dl(new Blob([rows.map(function(r){return r.join(',');}).join('\n')],{type:'text/csv'}),'bento3-ledger-'+today()+'.csv');toast('Ledger CSV downloaded','pos');}
function dl(blob,name){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},400);}
function importData(input){var f=input.files[0];if(!f)return;var r=new FileReader();
r.onload=function(){try{var d=JSON.parse(r.result);if(!d||d.v!==3||!d.targets)throw new Error('bad');
d.settings=Object.assign(fresh().settings,d.settings);d.settings.neg=Object.assign(fresh().settings.neg,d.settings.neg||{});d.settings.acct=Object.assign(fresh().settings.acct,d.settings.acct||{});
d.occ=d.occ||{};d.ledger=d.ledger||[];d.seq=d.seq||1;d.purchases=d.purchases||[];d.acctLog=d.acctLog||[];
d.recovery=Object.assign({acts:[],log:[]},d.recovery||{});d.study=Object.assign({sessions:[],running:null},d.study||{});
if(!d.rewards||!d.rewards.length)d.rewards=defaultRewards();if(!d.recovery.acts.length)d.recovery.acts=defaultRecovery();
db=d;save();toast('Backup restored','pos');processNeg();render();}catch(e){toast('That file is not a valid Bento 3.0 backup','neg');}};
r.readAsText(f);input.value='';}
function askResetDemo(){modal('<h3>Reset demo data?</h3><div class="sub">Tracking is cleared and the sample targets are reloaded.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="danger" onclick="closeModal();resetDemo()">Reset</button></div>');}
function resetDemo(){var name=db.settings.name;db=fresh();db.settings.name=name;loadSamples();}
function askClearAll(){modal('<h3>Clear all data?</h3><div class="sub">Every target, occurrence, transaction, purchase and private record will be permanently deleted. This cannot be undone.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="danger" onclick="clearAll()">Delete everything</button></div>');}
function clearAll(){db=fresh();db.settings.onboarded=true;save();closeModal();toast('All data cleared');render();}
function openTargetModal(id){var t=id?findTarget(id):null;var s=db.settings;
var cats=CATS.map(function(c){return '<option'+((t?t.category:'')===c?' selected':'')+'>'+c+'</option>';}).join('');
var rep=t?t.repeat.type:'daily';
var days=(t&&t.repeat.days)||[];var dchk=[1,2,3,4,5,6,0].map(function(d){return '<label style="display:inline-flex;align-items:center;gap:5px;margin:0 8px 0 0;font-weight:600"><input type="checkbox" class="rep-day" value="'+d+'" style="width:auto"'+(days.indexOf(d)>=0?' checked':'')+'>'+DOW[d].slice(0,3)+'</label>';}).join('');
modal('<h3>'+(t?'Edit target':'New target')+'</h3><div class="sub">'+(t?'Changes apply to future occurrences. Past records are preserved.':'Define a commitment and its points.')+'</div>'
+'<label for="tf-title">Title</label><input id="tf-title" value="'+esc(t?t.title:'')+'" placeholder="e.g. Wake up at 6:00 AM">'
+'<label for="tf-desc">Description (optional)</label><input id="tf-desc" value="'+esc(t?t.description||'':'')+'">'
+'<div class="grid2"><div><label for="tf-cat">Category</label><select id="tf-cat" onchange="tfCatOther(this)">'+cats+'<option value="__custom"'+(t&&CATS.indexOf(t.category)<0?' selected':'')+'>Custom…</option></select></div>'
+'<div><label for="tf-time">Scheduled time</label><input id="tf-time" type="time" value="'+(t?t.time||'':'06:00')+'"></div></div>'
+'<div id="tf-cat-other" style="display:'+(t&&CATS.indexOf(t.category)<0?'block':'none')+'"><label for="tf-catv">Custom category</label><input id="tf-catv" value="'+esc(t&&CATS.indexOf(t.category)<0?t.category:'')+'"></div>'
+'<div class="grid2"><div><label for="tf-reward">Reward points</label><input id="tf-reward" type="number" min="1" value="'+(t?t.reward:s.defaultReward)+'"></div><div><label for="tf-penalty">Penalty points</label><input id="tf-penalty" type="number" min="1" value="'+(t?t.penalty:s.defaultPenalty)+'"></div></div>'
+'<div class="grid2"><div><label for="tf-grace">Grace period (minutes)</label><input id="tf-grace" type="number" min="0" max="720" value="'+(t&&t.grace!=null?t.grace:s.graceMinutes)+'"></div><div><label for="tf-start">Active from</label><input id="tf-start" type="date" value="'+(t?t.startDate||today():today())+'"></div></div>'
+'<label for="tf-rep">Repeat</label><select id="tf-rep" onchange="tfRepUI(this)"><option value="daily"'+(rep==='daily'?' selected':'')+'>Every day</option><option value="weekdays"'+(rep==='weekdays'?' selected':'')+'>Weekdays</option><option value="weekends"'+(rep==='weekends'?' selected':'')+'>Weekends</option><option value="custom"'+(rep==='custom'?' selected':'')+'>Selected weekdays</option></select>'
+'<div id="tf-days" style="display:'+(rep==='custom'?'block':'none')+';margin-top:6px">'+dchk+'</div>'
+'<div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="saveTargetForm(\''+(t?t.id:'')+'\')">'+(t?'Save changes':'Create target')+'</button></div>');}
function tfCatOther(sel){$('#tf-cat-other').style.display=sel.value==='__custom'?'block':'none';}
function tfRepUI(sel){$('#tf-days').style.display=sel.value==='custom'?'block':'none';}
function saveTargetForm(id){var title=$('#tf-title').value.trim();if(!title){toast('A title is required','neg');return;}
var rep=$('#tf-rep').value;var days=[];document.querySelectorAll('.rep-day').forEach(function(c){if(c.checked)days.push(parseInt(c.value,10));});
if(rep==='custom'&&!days.length){toast('Pick at least one weekday','neg');return;}
var cat=$('#tf-cat').value==='__custom'?($('#tf-catv').value.trim()||'Other'):$('#tf-cat').value;
var data={title:title,description:$('#tf-desc').value.trim(),category:cat,time:$('#tf-time').value||'',repeat:{type:rep,days:days},reward:Math.max(1,parseInt($('#tf-reward').value,10)||db.settings.defaultReward),penalty:Math.max(1,parseInt($('#tf-penalty').value,10)||db.settings.defaultPenalty),grace:Math.max(0,parseInt($('#tf-grace').value,10)||0),startDate:$('#tf-start').value||today()};
if(id){var t=findTarget(id);Object.assign(t,data);save();closeModal();toast('Target updated','pos');}
else{data.id=uid('target');data.status='active';data.createdAt=new Date().toISOString();db.targets.push(data);save();closeModal();toast('Target created','pos');}
render();}
function askDelete(id){var t=findTarget(id);modal('<h3>Delete target?</h3><div class="sub">"'+esc(t.title)+'" will be removed. Its past records and ledger entries are kept.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="danger" onclick="delTarget(\''+id+'\')">Delete</button></div>');}
function delTarget(id){db.targets=db.targets.filter(function(t){return t.id!==id;});save();closeModal();toast('Target deleted');render();}
function pauseTarget(id){findTarget(id).status='paused';save();toast('Target paused','pos');render();}
function resumeTarget(id){findTarget(id).status='active';save();toast('Target resumed','pos');render();}
function askComplete(id,iso){var t=findTarget(id);modal('<h3>Did you complete this?</h3><div class="sub">'+esc(t.title)+'</div><div class="statrow"><div class="stat"><div class="v pos">+'+t.reward+'</div><div class="l">Reward</div></div></div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="doComplete(\''+id+'\',\''+iso+'\')">Confirm completion</button></div>');}
function doComplete(id,iso){var t=findTarget(id),o=getOcc(t,iso,true);closeModal();if(completeOcc(t,o)){toast('+'+t.reward+' points earned','pos');processNeg();render();}}
function askUndo(id,iso){var t=findTarget(id);modal('<h3>Undo completion?</h3><div class="sub">The reward will be reversed and the target returns to pending. History is kept.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="danger" onclick="doUndo(\''+id+'\',\''+iso+'\')">Undo</button></div>');}
function doUndo(id,iso){var t=findTarget(id),o=getOcc(t,iso,false);closeModal();if(o&&undoOcc(t,o)){toast('Completion reversed');processNeg();render();}}
function askMiss(id,iso){var t=findTarget(id);modal('<h3>Confirm missed target</h3><div class="sub">'+esc(t.title)+'</div><div class="statrow"><div class="stat"><div class="v neg">-'+t.penalty+'</div><div class="l">Penalty</div></div></div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="ghost" onclick="closeModal();askExcuse(\''+id+'\',\''+iso+'\')">Excuse instead</button><button class="danger" onclick="doMiss(\''+id+'\',\''+iso+'\')">Confirm miss</button></div>');}
function doMiss(id,iso){var t=findTarget(id),o=getOcc(t,iso,true);closeModal();if(missOcc(t,o)){toast('-'+t.penalty+' points deducted','neg');processNeg();render();}}
function askExcuse(id,iso){var t=findTarget(id);modal('<h3>Excuse this target?</h3><div class="sub">'+esc(t.title)+' earns nothing and loses nothing, and stays in history.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="doExcuse(\''+id+'\',\''+iso+'\')">Mark excused</button></div>');}
function doExcuse(id,iso){var t=findTarget(id),o=getOcc(t,iso,true);closeModal();if(excuseOcc(o)){toast('Marked excused');render();}}
function askReopen(id,iso){var t=findTarget(id);modal('<h3>Reopen target?</h3><div class="sub">'+esc(t.title)+' returns to pending for '+fmtShort(iso)+'.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="doReopen(\''+id+'\',\''+iso+'\')">Reopen</button></div>');}
function doReopen(id,iso){var t=findTarget(id),o=getOcc(t,iso,false);closeModal();if(o){o.status='pending';save();render();}}
function enableNotifs(){if(!('Notification' in window)){toast('This browser does not support notifications','neg');return;}
Notification.requestPermission().then(function(p){db.settings.notif=p;save();render();if(p==='granted'){toast('Reminders enabled','pos');startReminderLoop();}else{toast('Notifications '+(p==='denied'?'blocked':'dismissed'),'neg');}});}
function startReminderLoop(){if(!('Notification' in window)||Notification.permission!=='granted')return;
setInterval(function(){var iso=today();dayTargets(iso).forEach(function(t){if(!t.time)return;var o=getOcc(t,iso,true);if(o.status!=='pending')return;var key=t.id+'|'+iso;if(reminded[key])return;if(Date.now()>=new Date(iso+'T'+t.time+':00').getTime()-15*60000){reminded[key]=true;try{new Notification('Bento 3.0',{body:t.title+' is due at '+fmtTime(t.time)});}catch(e){}}});},60000);}
function tickCountdown(){var el=$('#neg-cd');if(!el||!db.bank.nextNegAt)return;el.textContent=fmtHMS(db.bank.nextNegAt-Date.now());}
load();
dayDate=today();
function boot(){document.body.classList.toggle('dense',db.settings.density==='compact');
processNeg();
render();
setInterval(tickCountdown,1000);
if(db.settings.notif==='granted')startReminderLoop();
if(db.ledger.length===0){addTx({type:'opening',amount:0,desc:'Account opened',key:'welcome'});save();render();}}
boot();
