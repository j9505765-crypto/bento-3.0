var TXTYPE={opening:'Opening Balance',reward:'Habit Reward',recovery:'Recovery Reward',spend:'Entertainment Spend',penalty:'Target Penalty',acct:'Accountability Penalty',escalation:'Negative Mode Penalty',reversal:'Reversal',adjustment:'Adjustment'};
function txTypeLabel(x){return TXTYPE[x.type]||x.type;}
function txRowHTML(x){return '<div class="txrow" onclick="txDetail(\''+x.id+'\')"><span>'+esc(x.desc||txTypeLabel(x))+'</span><span class="w">'+fmtStamp(x.createdAt)+'</span><span class="am '+(x.amount>=0?'pos':'neg')+'">'+(x.amount>0?'+':'')+x.amount.toLocaleString()+'</span></div>';}
function txDetail(id){var x=null;db.ledger.forEach(function(t){if(t.id===id)x=t;});if(!x)return;
var t=x.targetId?findTarget(x.targetId):null;
modal('<h3>Transaction details</h3><div class="sub">'+esc(x.id)+'</div>'
+'<div class="statrow" style="flex-direction:column;gap:8px">'
+'<div class="stat"><div class="l">Type</div><div class="v" style="font-size:.9rem">'+txTypeLabel(x)+'</div></div>'
+'<div class="stat"><div class="l">Description</div><div class="v" style="font-size:.9rem">'+esc(x.desc||'—')+'</div></div>'
+(t?'<div class="stat"><div class="l">Target</div><div class="v" style="font-size:.9rem">'+esc(t.title)+'</div></div>':'')
+'<div class="stat"><div class="l">Date &amp; time</div><div class="v" style="font-size:.9rem">'+fmtStamp(x.createdAt)+'</div></div>'
+'<div class="stat"><div class="l">Amount</div><div class="v '+(x.amount>=0?'pos':'neg')+'">'+(x.amount>0?'+':'')+x.amount.toLocaleString()+' pts</div></div>'
+'<div class="stat"><div class="l">Balance after</div><div class="v" style="font-size:.9rem">'+x.balanceAfter.toLocaleString()+' pts</div></div>'
+'</div><div class="mrow"><button class="ghost" onclick="closeModal()">Close</button></div>');}
function ledgerTableHTML(limit){var q=ledgerQ.toLowerCase();
var rows=db.ledger.filter(function(x){
if(ledgerFilter==='earned'&&!(x.amount>0&&(x.type==='reward'||x.type==='recovery')))return false;
if(ledgerFilter==='spent'&&x.type!=='spend')return false;
if(ledgerFilter==='penalties'&&!(x.type==='penalty'||x.type==='acct'||x.type==='escalation'))return false;
if(ledgerFilter==='recovery'&&x.type!=='recovery')return false;
if(q&&!(String(x.desc).toLowerCase().indexOf(q)>=0||txTypeLabel(x).toLowerCase().indexOf(q)>=0))return false;return true;})
.slice(-limit).reverse();
var head='<tr><th>Date</th><th class="hide-m">Type</th><th>Description</th><th style="text-align:right">Amount</th><th style="text-align:right" class="hide-m">Balance</th></tr>';
var body=rows.map(function(x){return '<tr onclick="txDetail(\''+x.id+'\')" style="cursor:pointer"><td class="tym">'+fmtShort(x.date)+' '+fmtTime(p2(new Date(x.createdAt).getHours())+':'+p2(new Date(x.createdAt).getMinutes()))+'</td><td class="hide-m">'+txTypeLabel(x)+'</td><td>'+esc(x.desc||'—')+'</td><td style="text-align:right" class="'+(x.amount>=0?'pos':'neg')+'">'+(x.amount>0?'+':'')+x.amount.toLocaleString()+'</td><td style="text-align:right" class="hide-m">'+x.balanceAfter.toLocaleString()+'</td></tr>';}).join('');
return '<table class="ledger"><thead>'+head+'</thead><tbody>'+(body||'<tr><td colspan="5"><div class="empty">No transactions match.</div></td></tr>')+'</tbody></table>';}
function bankStats(){var st={earned:0,spent:0,pen:0,recovered:0,adj:0};
db.ledger.forEach(function(x){if(x.type==='reward')st.earned+=x.amount;else if(x.type==='recovery')st.recovered+=x.amount;else if(x.type==='spend')st.spent+=-x.amount;else if(x.type==='penalty'||x.type==='acct'||x.type==='escalation')st.pen+=-x.amount;else if(x.type==='adjustment'||x.type==='reversal')st.adj+=x.amount;});
return st;}
function bankHTML(){var b=balance(),s=bankStats(),ni=negInfo();
var n2=db.settings.neg;
var filters=[['all','All'],['earned','Earned'],['spent','Spent'],['penalties','Penalties'],['recovery','Recovery']].map(function(f){return '<button class="'+(ledgerFilter===f[0]?'on':'')+'" onclick="ledgerFilter=\''+f[0]+'\';render()">'+f[1]+'</button>';}).join('');
return '<div class="head"><div><h1>Point Bank</h1><div class="sub">Your internal productivity currency. Not real money.</div></div><div class="actions"><button onclick="go(\'recovery\')">Recovery Center</button><button class="ghost" onclick="negConfig()">Escalation settings</button></div></div>'
+(negOn()?'<div class="negbanner"><div><div class="l">Negative balance</div><div class="big">'+b.toLocaleString()+' pts</div></div><div><div class="l">Next penalty in</div><div class="cd" id="neg-cd">—</div></div><div><div class="l">Days in negative mode</div><b>'+ni.days+'</b></div><div><div class="l">Recovery progress</div><b>'+ni.progress+'%</b></div><div class="actions"><button class="small primary" onclick="go(\'recovery\')">Recover now</button></div></div>':'')
+'<div class="card"><h2>Available balance</h2><div class="scoregrid"><div class="bignum '+(b<0?'neg':'')+'">'+b.toLocaleString()+'</div><div class="statrow" style="margin:0"><div class="stat"><div class="v pos">+'+s.earned.toLocaleString()+'</div><div class="l">Earned lifetime</div></div><div class="stat"><div class="v neg">-'+s.spent.toLocaleString()+'</div><div class="l">Spent</div></div><div class="stat"><div class="v neg">-'+s.pen.toLocaleString()+'</div><div class="l">Penalties</div></div><div class="stat"><div class="v pos">+'+s.recovered.toLocaleString()+'</div><div class="l">Recovered</div></div></div></div></div>'
+(negOn()?'<div class="card mini"><h2>Debt recovery status</h2><div class="statrow"><div class="stat"><div class="v neg">'+(-balance()).toLocaleString()+'</div><div class="l">Current debt</div></div><div class="stat"><div class="v">-'+n2.amount+' / '+n2.intervalH+'h</div><div class="l">Recurring penalty</div></div><div class="stat"><div class="v">'+ni.escTotal.toLocaleString()+'</div><div class="l">Total escalation penalties</div></div><div class="stat"><div class="v pos">+'+ni.recovered.toLocaleString()+'</div><div class="l">Recovered so far</div></div><div class="stat"><div class="v">'+ni.required.toLocaleString()+'</div><div class="l">Required recovery</div></div></div><div class="prog"><i class="pos" style="width:'+ni.progress+'%"></i></div></div>':'')
+'<div class="card"><h2>Transaction ledger</h2><div class="filters" style="margin-bottom:8px">'+filters+'</div><input id="lq" placeholder="Search transactions…" value="'+esc(ledgerQ)+'" oninput="ledgerQ=this.value;renderLedger()" style="margin-bottom:10px"><div id="ledger-body">'+ledgerTableHTML(30)+'</div><div class="actions" style="margin-top:10px"><button class="small ghost" onclick="exportCSV()">Export CSV</button><span class="hint" style="margin:0">Append-only ledger. Every point movement is recorded with its balance after.</span></div></div>';}
function renderLedger(){var el=$('#ledger-body');if(el)el.innerHTML=ledgerTableHTML(30);}
function rewardsHTML(){var b=balance();
var cards=db.rewards.map(function(r){var used=db.purchases.filter(function(p){return p.rewardId===r.id&&p.date===today();}).length;
var left=r.dailyLimit?Math.max(0,r.dailyLimit-used):null;
return '<div class="rwcard"><div class="ic">'+r.icon+'</div><div class="nm">'+esc(r.name)+'</div><div class="ds">'+esc(r.desc||'')+'</div><div class="cost">'+r.cost.toLocaleString()+' pts <span style="font-size:.68rem;color:var(--tx3);font-weight:600">'+esc(r.duration||'')+'</span></div><div class="foot"><span class="lim">'+(left==null?'Unlimited today':left+' left today')+'</span><div class="actions"><button class="small ghost" onclick="rewardForm(\''+r.id+'\')">Edit</button><button class="small primary" onclick="buyReward(\''+r.id+'\')">Unlock</button></div></div></div>';}).join('');
return '<div class="head"><div><h1>Rewards &amp; Spending</h1><div class="sub">Spend earned points on discretionary enjoyment. Balance: <b style="color:var(--acc)">'+b.toLocaleString()+' pts</b></div></div><button class="primary" onclick="rewardForm()">+ New reward</button></div>'
+(db.settings.overdraft?'<div class="card mini" style="border-color:rgba(217,119,87,.4)"><div class="m" style="font-size:.78rem;color:var(--acc-b)">Overdraft is permitted: purchases may push the balance negative and can trigger Negative Balance Mode.</div></div>':'')
+'<div class="rwgrid">'+(cards||'<div class="card"><div class="empty">No rewards yet. Add your first one.</div></div>')+'</div>'
+(db.purchases.length?'<div class="card"><h2>Recent purchases</h2>'+db.purchases.slice(-6).reverse().map(function(p){return '<div class="txrow"><span>'+p.icon+' '+esc(p.name)+'</span><span class="w">'+fmtStamp(p.createdAt)+'</span><span class="am neg">-'+p.cost.toLocaleString()+'</span></div>';}).join('')+'</div>':'');}
function rewardForm(id){var r=id?db.rewards.filter(function(x){return x.id===id;})[0]:null;
modal('<h3>'+(r?'Edit reward':'New reward')+'</h3><div class="sub">Define what a point is worth to you.</div>'
+'<div class="grid2"><div><label for="rf-name">Name</label><input id="rf-name" value="'+esc(r?r.name:'')+'" placeholder="e.g. YouTube Session"></div>'
+'<div><label for="rf-icon">Icon (emoji)</label><input id="rf-icon" value="'+esc(r?r.icon:'⭐')+'"></div></div>'
+'<div class="grid2"><div><label for="rf-cost">Cost (points)</label><input id="rf-cost" type="number" min="1" value="'+(r?r.cost:50)+'"></div>'
+'<div><label for="rf-dur">Duration</label><input id="rf-dur" value="'+esc(r?r.duration||'':'')+'" placeholder="e.g. 60 minutes"></div></div>'
+'<label for="rf-desc">Description</label><input id="rf-desc" value="'+esc(r?r.desc||'':'')+'">'
+'<div class="grid2"><div><label for="rf-limit">Daily limit (0 = unlimited)</label><input id="rf-limit" type="number" min="0" value="'+(r?(r.dailyLimit||0):1)+'"></div></div>'
+'<div class="mrow">'+(r?'<button class="danger" onclick="rewardDelete(\''+r.id+'\')">Delete</button>':'')+'<button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="rewardSave(\''+(r?r.id:'')+'\')">'+(r?'Save':'Create')+'</button></div>');}
function rewardSave(id){var name=$('#rf-name').value.trim();if(!name){toast('A name is required','neg');return;}
var data={name:name,icon:$('#rf-icon').value.trim()||'⭐',cost:Math.max(1,parseInt($('#rf-cost').value,10)||50),duration:$('#rf-dur').value.trim(),desc:$('#rf-desc').value.trim(),dailyLimit:Math.max(0,parseInt($('#rf-limit').value,10)||0),category:'Entertainment'};
if(id){var r=db.rewards.filter(function(x){return x.id===id;})[0];Object.assign(r,data);}
else{data.id=uid('rw');db.rewards.push(data);}
save();closeModal();toast(id?'Reward updated':'Reward created','pos');render();}
function rewardDelete(id){db.rewards=db.rewards.filter(function(x){return x.id!==id;});save();closeModal();toast('Reward deleted');render();}
function buyReward(id){var r=null;db.rewards.forEach(function(x){if(x.id===id)r=x;});if(!r)return;
var b=balance(),used=db.purchases.filter(function(p){return p.rewardId===r.id&&p.date===today();}).length;
if(r.dailyLimit&&used>=r.dailyLimit){modal('<h3>Daily limit reached</h3><div class="sub">'+esc(r.name)+' is limited to '+r.dailyLimit+' purchase'+(r.dailyLimit===1?'':'s')+' per day. You have used '+used+' today.</div><div class="mrow"><button class="ghost" onclick="closeModal()">OK</button></div>');return;}
if(b<r.cost&&!db.settings.overdraft){modal('<h3>Insufficient points</h3><div class="sub">'+esc(r.name)+' costs <b>'+r.cost.toLocaleString()+' pts</b> but your balance is <b>'+b.toLocaleString()+' pts</b>. You need '+(r.cost-b).toLocaleString()+' more.<br><br>Earn points by completing targets, or visit the Recovery Center.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Close</button><button class="primary" onclick="closeModal();go(\'overview\')">Go earn points</button></div>');return;}
var after=b-r.cost;
modal('<h3>Confirm purchase</h3><div class="sub">'+r.icon+' '+esc(r.name)+(r.duration?' · '+esc(r.duration):'')+'</div>'
+'<div class="statrow"><div class="stat"><div class="v">'+b.toLocaleString()+'</div><div class="l">Current balance</div></div><div class="stat"><div class="v neg">-'+r.cost.toLocaleString()+'</div><div class="l">Cost</div></div><div class="stat"><div class="v '+(after<0?'neg':'')+'">'+after.toLocaleString()+'</div><div class="l">After purchase</div></div></div>'
+(after<0?'<div class="m" style="font-size:.76rem;color:var(--neg);margin-top:8px">This pushes your balance negative. Overdraft is enabled, so Negative Balance Mode rules apply.</div>':'')
+'<div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="confirmBuy(\''+r.id+'\')">Confirm purchase</button></div>');}
function confirmBuy(id){var r=null;db.rewards.forEach(function(x){if(x.id===id)r=x;});if(!r)return;
var pid=uid('pur');
var tx=addTx({type:'spend',amount:-r.cost,desc:'Spent on: '+r.name,key:'spend:'+pid,category:'Entertainment'});
if(!tx){toast('Purchase already recorded','neg');closeModal();render();return;}
db.purchases.push({id:pid,rewardId:r.id,name:r.name,icon:r.icon,cost:r.cost,date:today(),createdAt:new Date().toISOString()});
if(db.settings.neg.enabled&&db.settings.neg.confirmed&&negActive()&&!db.bank.negSince){db.bank.negSince=new Date().toISOString();db.bank.nextNegAt=Date.now()+db.settings.neg.intervalH*3600000;}
save();closeModal();toast('Purchased: '+r.name+' (−'+r.cost+' pts)','pos');processNeg();render();}
function recoveryProgress(a){var done=0;
if(a.type==='study'){db.study.sessions.forEach(function(s){if(s.date===today())done+=s.minutes;});}
if(a.type==='distance'||a.type==='steps'||a.type==='manual'){db.recovery.log.forEach(function(e){if(e.actId===a.id&&e.date===today())done+=e.value;});}
var tiersDone=0,next=null;
a.tiers.forEach(function(tier,i){if(done>=tier.req)tiersDone++;else if(!next)next=tier;});
return{done:done,next:next,nextLabel:next?next.label:a.tiers[a.tiers.length-1].label,pts:next?next.pts:a.tiers[a.tiers.length-1].pts,pct:Math.min(100,Math.round(done/(next?next.req:a.tiers[a.tiers.length-1].req)*100)),tiersDone:tiersDone};}
function recoveryHTML(){var ni=negInfo();
var cards=db.recovery.acts.map(function(a){var p=recoveryProgress(a);
var usedToday=db.recovery.log.filter(function(e){return e.actId===a.id&&e.date===today();}).length;
var left=a.dailyLimit?Math.max(0,a.dailyLimit-usedToday):'∞';
var body='';
if(a.type==='study'){var run=db.study.running;
body='<div class="timer" id="study-timer">'+(run?fmtHMS(Date.now()-new Date(run.startedAt).getTime()):'00h 00m 00s')+'</div><div class="m" style="font-size:.72rem;color:var(--tx3)">Today: '+p.done+' min tracked</div><div class="actions" style="margin-top:6px">'+(run?'<button class="small danger" onclick="stopStudy()">Stop timer</button>':'<button class="small" onclick="startStudy()">Start timer</button>')+'<button class="small primary" onclick="claimRecovery(\''+a.id+'\')">Claim</button></div>';
}else{body='<div class="actions" style="margin-top:6px"><button class="small primary" onclick="claimRecovery(\''+a.id+'\')">Claim</button></div>';}
return '<div class="rwcard"><div class="ic">'+a.icon+'</div><div class="nm">'+esc(a.name)+'</div><div class="ds">'+esc(a.desc||'')+'</div><div class="cost">+'+p.pts+' pts <span style="font-size:.68rem;color:var(--tx3);font-weight:600">for '+esc(p.nextLabel)+'</span></div><div class="prog"><i class="pos" style="width:'+p.pct+'%"></i></div><div class="lim">Daily limit left: '+left+'</div>'+body+'<div class="actions"><button class="small ghost" onclick="recoveryForm(\''+a.id+'\')">Edit</button></div></div>';}).join('');
var hist=db.recovery.log.slice(-12).reverse().map(function(e){var a=null;db.recovery.acts.forEach(function(x){if(x.id===e.actId)a=x;});
return '<div class="txrow"><span>'+((a&&a.icon)||'')+' '+esc(e.label||e.actName||'Recovery')+'</span><span class="w">'+fmtStamp(e.createdAt)+'</span><span class="am pos">+'+e.pts.toLocaleString()+'</span></div>';}).join('');
return '<div class="head"><div><h1>Recovery Center</h1><div class="sub">'+(negOn()?'You are in Negative Balance Mode. Earn your way back.':'Recovery activities earn real points any time.')+'</div></div>'+(db.settings.neg.enabled&&db.settings.neg.confirmed?'<button class="ghost" onclick="negConfig()">Escalation settings</button>':'')+'</div>'
+(negOn()?'<div class="negbanner"><div><div class="l">Debt</div><div class="big">'+(-balance()).toLocaleString()+' pts</div></div><div><div class="l">Next penalty in</div><div class="cd" id="neg-cd">—</div></div><div><div class="l">Recovered</div><b>'+ni.recovered.toLocaleString()+' / '+ni.required.toLocaleString()+'</b></div><div><div class="l">Progress</div><b>'+ni.progress+'%</b></div></div>':'')
+'<div class="rwgrid">'+(cards||'<div class="card"><div class="empty">No recovery activities yet. Add one here.</div></div>')+'</div>'
+(db.recovery.log.length?'<div class="card"><h2>Recovery history</h2>'+hist+'</div>':'');}
function startStudy(){if(db.study.running){toast('Timer already running','neg');return;}
db.study.running={startedAt:new Date().toISOString()};save();toast('Study timer started','pos');render();}
function stopStudy(){if(!db.study.running){return;}
var mins=Math.round((Date.now()-new Date(db.study.running.startedAt).getTime())/60000);
db.study.sessions.push({id:uid('ss'),date:today(),minutes:mins,startedAt:db.study.running.startedAt,endedAt:new Date().toISOString()});
db.study.running=null;save();toast('Study session recorded: '+mins+' min','pos');render();}
function claimRecovery(id){var a=null;db.recovery.acts.forEach(function(x){if(x.id===id)a=x;});if(!a)return;
var usedToday=db.recovery.log.filter(function(e){return e.actId===a.id&&e.date===today();}).length;
if(a.dailyLimit&&usedToday>=a.dailyLimit){modal('<h3>Daily limit reached</h3><div class="sub">'+esc(a.name)+' is limited to '+a.dailyLimit+' claim'+(a.dailyLimit===1?'':'s')+' per day.</div><div class="mrow"><button class="ghost" onclick="closeModal()">OK</button></div>');return;}
var p=recoveryProgress(a);
if(!p.next){modal('<h3>All tiers complete today</h3><div class="sub">You have claimed every tier of '+esc(a.name)+' for today. Come back tomorrow.</div><div class="mrow"><button class="ghost" onclick="closeModal()">OK</button></div>');return;}
if(a.type==='study'){var mins=p.done;
modal('<h3>Claim study recovery</h3><div class="sub">Tracked today: <b>'+mins+' min</b>. Tier: '+esc(p.next.label)+' (+'+p.next.pts+' pts).</div>'
+(mins<p.next.req?'<div class="m" style="font-size:.78rem;color:var(--neg)">Not enough tracked minutes yet. Keep the timer running.</div>':'')
+'<label for="cl-ev">Evidence note (optional)</label><input id="cl-ev" placeholder="What did you study?">'
+'<div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="confirmClaim(\''+a.id+'\','+mins+')" '+(mins<p.next.req?'disabled':'')+'>Confirm claim</button></div>');}
else{var unit=a.unit==='steps'?'steps':(a.unit||'units');
modal('<h3>Claim '+esc(a.name)+'</h3><div class="sub">Tier: '+esc(p.next.label)+' (+'+p.next.pts+' pts). Enter what you actually completed.</div>'
+'<label for="cl-val">'+(a.type==='manual'?'Confirm completion':'Completed '+unit+' today')+'</label><input id="cl-val" type="number" min="0" value="'+(a.type==='manual'?1:'')+'" placeholder="'+p.next.req+'">'
+(a.evidence?'<label for="cl-ev">Evidence (optional)</label><input id="cl-ev" placeholder="How can you verify this?">':'')
+'<div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="confirmClaim(\''+a.id+'\',document.getElementById(\'cl-val\').value)">Confirm claim</button></div>');}}
function confirmClaim(id,val){var a=null;db.recovery.acts.forEach(function(x){if(x.id===id)a=x;});if(!a)return;
val=parseFloat(val)||0;
var p=recoveryProgress(a);if(!p.next){closeModal();return;}
if(val<p.next.req){toast('Below the required effort for this tier','neg');return;}
var ev=($('#cl-ev')&&$('#cl-ev').value.trim())||'';
var eid=uid('rec');
var tx=addTx({type:'recovery',amount:p.next.pts,desc:'Recovery: '+a.name+' ('+p.next.label+')',key:'rec:'+a.id+':'+today()+':'+p.next.label,category:'Recovery'});
if(!tx){toast('Already claimed for today','neg');closeModal();render();return;}
db.recovery.log.push({id:eid,actId:a.id,actName:a.name,label:a.name+' ('+p.next.label+')',value:val,date:today(),createdAt:new Date().toISOString(),evidence:ev,pts:p.next.pts,balanceAfter:tx.balanceAfter});
save();closeModal();toast('+'+p.next.pts+' recovery points','pos');processNeg();render();}
function recoveryForm(id){var a=id?db.recovery.acts.filter(function(x){return x.id===id;})[0]:null;
modal('<h3>'+(a?'Edit recovery activity':'New recovery activity')+'</h3><div class="sub">Effort-based activities that earn points back.</div>'
+'<div class="grid2"><div><label for="ra-name">Name</label><input id="ra-name" value="'+esc(a?a.name:'')+'"></div>'
+'<div><label for="ra-icon">Icon</label><input id="ra-icon" value="'+esc(a?a.icon:'🌱')+'"></div></div>'
+'<div class="grid2"><div><label for="ra-pts">Points</label><input id="ra-pts" type="number" min="1" value="'+(a?a.tiers[0].pts:100)+'"></div>'
+'<div><label for="ra-req">Required effort</label><input id="ra-req" value="'+esc(a?a.tiers[0].label:'')+'" placeholder="e.g. 10,000 steps"></div></div>'
+'<div class="grid2"><div><label for="ra-type">Tracking</label><select id="ra-type"><option value="manual"'+(!a||a.type==='manual'?' selected':'')+'>Manual confirmation</option><option value="distance"'+(a&&a.type==='distance'?' selected':'')+'>Distance entered manually</option><option value="steps"'+(a&&a.type==='steps'?' selected':'')+'>Steps entered manually</option></select></div>'
+'<div><label for="ra-unit">Unit</label><input id="ra-unit" value="'+esc(a?a.unit||'':'')+'" placeholder="km / steps / session"></div></div>'
+'<div class="grid2"><div><label for="ra-limit">Daily limit</label><input id="ra-limit" type="number" min="1" value="'+(a?a.dailyLimit:1)+'"></div>'
+'<div style="align-self:end"><div class="setrow" style="border:none;padding:4px 0"><div class="info"><div class="l">Ask for evidence</div></div><input type="checkbox" id="ra-ev" style="max-width:20px"'+(a&&a.evidence?' checked':'')+'></div></div></div>'
+'<label for="ra-desc">Description</label><input id="ra-desc" value="'+esc(a?a.desc||'':'')+'">'
+'<div class="mrow">'+(a?'<button class="danger" onclick="recoveryDelete(\''+a.id+'\')">Delete</button>':'')+'<button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="recoverySave(\''+(a?a.id:'')+'\')">'+(a?'Save':'Create')+'</button></div>');}
function recoverySave(id){var name=$('#ra-name').value.trim();if(!name){toast('A name is required','neg');return;}
var data={name:name,icon:$('#ra-icon').value.trim()||'🌱',type:$('#ra-type').value,unit:$('#ra-unit').value.trim()||'units',desc:$('#ra-desc').value.trim(),dailyLimit:Math.max(1,parseInt($('#ra-limit').value,10)||1),evidence:$('#ra-ev').checked,
tiers:[{req:$('#ra-type').value==='manual'?1:(parseFloat($('#ra-req').value)||1),pts:Math.max(1,parseInt($('#ra-pts').value,10)||100),label:$('#ra-req').value.trim()||('1 '+($('#ra-unit').value.trim()||'unit'))}]};
if(data.type==='study')data.tiers=[{req:parseFloat($('#ra-req').value)||480,pts:data.tiers[0].pts,label:$('#ra-req').value.trim()||'8 hours'}];
if(id){var a=db.recovery.acts.filter(function(x){return x.id===id;})[0];Object.assign(a,data);}
else{data.id=uid('ra');db.recovery.acts.push(data);}
save();closeModal();toast(id?'Activity updated':'Activity created','pos');render();}
function recoveryDelete(id){db.recovery.acts=db.recovery.acts.filter(function(x){return x.id!==id;});save();closeModal();toast('Activity deleted');render();}
function negConfig(){var n=db.settings.neg;
modal('<h3>Negative balance escalation</h3><div class="sub">When the balance drops below zero, an extra penalty can be applied every '+(n.intervalH||24)+' hours until the debt is recovered. This is a serious accountability rule: read it fully before enabling.</div>'
+'<div class="setrow" style="border:none"><div class="info"><div class="l">Enable recurring penalty</div><div class="d">Applies −amount every interval while the balance is negative</div></div><input type="checkbox" id="ng-on" style="max-width:20px"'+(n.enabled?' checked':'')+'></div>'
+'<div class="grid2"><div><label for="ng-amt">Penalty per interval</label><input id="ng-amt" type="number" min="1" value="'+(n.amount||20)+'"></div>'
+'<div><label for="ng-int">Interval (hours)</label><input id="ng-int" type="number" min="1" value="'+(n.intervalH||24)+'"></div></div>'
+'<div class="m" style="font-size:.74rem;color:var(--tx3)">The first charge lands '+(n.intervalH||24)+' hours after negative mode begins. One charge per interval, recorded in the ledger, pausable any time.</div>'
+'<div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="negSave()">Save rules</button></div>');}
function negSave(){var on=$('#ng-on').checked,amt=Math.max(1,parseInt($('#ng-amt').value,10)||20),ih=Math.max(1,parseInt($('#ng-int').value,10)||24);
var n=db.settings.neg;
if(on&&!(n.enabled&&n.confirmed)){
modal('<h3>Confirm activation</h3><div class="sub">You are about to enable recurring penalties of <b>−'+amt+' pts every '+ih+' hours</b> while your balance is negative. The clock starts the moment your balance goes below zero, and the rule keeps charging until you recover the debt or switch it off here.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="danger" onclick="negConfirm('+amt+','+ih+')">I understand, enable it</button></div>');return;}
n.enabled=on;n.confirmed=n.enabled?n.confirmed:false;n.amount=amt;n.intervalH=ih;
if(!on){n.confirmed=false;}
save();closeModal();toast('Escalation rules saved','pos');processNeg();render();}
function negConfirm(amt,ih){var n=db.settings.neg;n.enabled=true;n.confirmed=true;n.amount=amt;n.intervalH=ih;
if(negActive()&&!db.bank.negSince){db.bank.negSince=new Date().toISOString();db.bank.nextNegAt=Date.now()+ih*3600000;}
save();closeModal();toast('Negative Balance Mode armed','pos');processNeg();render();}
