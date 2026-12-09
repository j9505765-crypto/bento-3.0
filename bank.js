'use strict';
/* ---- Bento 3.0 bank layer (additive): original UI, layout and data stay untouched ---- */
if(!db.v2ext||db.v2ext<2){
  db.v2ext=2;
  db.rewards=db.rewards||[];
  db.rec=db.rec||[];
  db.bank=Object.assign({negSince:null,nextNegAt:null},db.bank||{});
  db.settings.neg=Object.assign({enabled:false,confirmed:false,amount:20,intervalH:24},db.settings.neg||{});
  db.settings.acct=Object.assign({enabled:false,penalty:10000},db.settings.acct||{});
  if(!db.rewards.length){
    db.rewards=[
      {id:uid('rw'),name:'YouTube time',cost:50,note:'60 minutes'},
      {id:uid('rw'),name:'Movie night',cost:120,note:'2 hours'},
      {id:uid('rw'),name:'Gaming session',cost:80,note:'90 minutes'},
      {id:uid('rw'),name:'One episode',cost:25,note:'45 minutes'}
    ];
  }
  if(!db.rec.length){
    db.rec=[
      {id:uid('rc'),name:'Deep study session',unit:'45 min block',target:8,points:200,progress:0,cycle:0},
      {id:uid('rc'),name:'Long walk',unit:'km',target:12,points:150,progress:0,cycle:0},
      {id:uid('rc'),name:'Step goal',unit:'2,000 steps',target:5,points:100,progress:0,cycle:0}
    ];
  }
  save();
}
/* performance: balance and day stats are memoized per render frame, cleared on every save */
var _balCache=null,_statCache={};
var _saveBase=save;
save=function(){_saveBase();_balCache=null;_statCache={};};
var _balanceBase=balance;
balance=function(){if(_balCache==null)_balCache=_balanceBase();return _balCache;};
var _dayStatsBase=dayStats;
dayStats=function(iso){if(!_statCache[iso])_statCache[iso]=_dayStatsBase(iso);return _statCache[iso];};
/* ledger writes with an idempotency key so no penalty, claim or redemption can ever double-post */
var _txnBase=txn;
function txnK(o,key){
  if(key){for(var i=0;i<db.ledger.length;i++){if(db.ledger[i].key===key)return null;}}
  var t=_txnBase(o);if(key)t.key=key;return t;
}
function bankStats(){var e=0,s=0,p=0,r=0,adj=0;
  db.ledger.forEach(function(x){
    if(x.type==='adjustment'){adj+=x.amount;return;}
    if(x.amount>0){if(x.type==='recovery')r+=x.amount;else e+=x.amount;}
    else{if(x.type==='spend')s+=x.amount;else p+=x.amount;}
  });
  return {earned:e,spent:s,pen:p,rec:r,adj:adj};
}
/* negative-balance escalation: one penalty per interval, timestamped, persisted, pauseable */
function negArmed(){var n=db.settings.neg;return !!(n.enabled&&n.confirmed);}
function negOn(){return negArmed()&&balance()<0;}
function negDebt(){var b=balance();return b<0?-b:0;}
function negDays(){if(!db.bank.negSince)return 0;return Math.floor((Date.now()-new Date(db.bank.negSince).getTime())/86400000);}
function negEscTotal(){var t=0;db.ledger.forEach(function(x){if(x.type==='penalty'&&String(x.description).indexOf('Negative balance escalation')===0)t-=x.amount;});return t;}
function negRecoveredSince(){if(!db.bank.negSince)return 0;var since=new Date(db.bank.negSince).getTime(),r=0;
  db.ledger.forEach(function(x){if(x.amount>0&&(x.type==='recovery'||x.type==='reward')&&new Date(x.createdAt).getTime()>=since)r+=x.amount;});return r;}
function negStartDebt(){return negDebt()+negEscTotal();}
function negProgress(){var need=negStartDebt();if(need<=0)return 100;return Math.min(100,Math.round(negRecoveredSince()/need*100));}
function processNeg(){var n=db.settings.neg;
  if(!n.enabled||!n.confirmed)return;
  if(balance()>=0){if(db.bank.negSince||db.bank.nextNegAt){db.bank.negSince=null;db.bank.nextNegAt=null;save();}return;}
  if(!db.bank.negSince){db.bank.negSince=new Date().toISOString();db.bank.nextNegAt=Date.now()+n.intervalH*3600000;save();return;}
  if(db.bank.nextNegAt&&Date.now()>=db.bank.nextNegAt){
    var t=txnK({type:'penalty',amount:-n.amount,description:'Negative balance escalation ('+n.intervalH+'h rule)',date:today()},'esc:'+db.bank.nextNegAt);
    if(t){db.bank.nextNegAt=Date.now()+n.intervalH*3600000;save();toast('Negative balance escalation: -'+n.amount+' points','neg');}
  }
}
function negTick(){var el=document.getElementById('neg-cd');
  if(el){
    if(!negArmed()||!db.bank.nextNegAt||balance()>=0){el.textContent='—';}
    else{var ms=db.bank.nextNegAt-Date.now();if(ms<0)ms=0;
      el.textContent=Math.floor(ms/3600000)+'h '+p2(Math.floor(ms%3600000/60000))+'m '+p2(Math.floor(ms%60000/1000))+'s';}
  }
  processNeg();
}
setInterval(negTick,1000);
/* navigation: Bank opens from the balance pill and sidebar; the bottom nav keeps its original six items */
var _buildNavBase=buildNav;
buildNav=function(){_buildNavBase();
  var sb=$('#sb-nav');
  if(sb&&!document.getElementById('sb-bank')){
    var b=document.createElement('button');b.id='sb-bank';b.className='navbtn';
    b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>Bento Bank';
    b.setAttribute('onclick',"go('bank')");
    sb.appendChild(b);
  }
  if(view==='bank'&&sb){var kids=sb.children;for(var i=0;i<kids.length;i++){kids[i].classList.remove('active');}var bk=document.getElementById('sb-bank');if(bk)bk.classList.add('active');}
  var sbb=document.getElementById('sb-balance');
  if(sbb&&!sbb._bankClick){sbb._bankClick=1;sbb.style.cursor='pointer';sbb.setAttribute('onclick',"go('bank')");sbb.setAttribute('title','Open Bento Bank');}
  var tb=document.querySelector('.topbar');
  if(tb&&!document.getElementById('top-bal')){
    var pill=document.createElement('button');pill.id='top-bal';pill.className='small';pill.setAttribute('onclick',"go('bank')");
    var addBtn=tb.querySelector('button');if(addBtn)tb.insertBefore(pill,addBtn);else tb.appendChild(pill);
  }
  var pill=document.getElementById('top-bal');
  if(pill){var bb=balance();pill.innerHTML='Bank <b class="'+(bb<0?'neg':'')+'">'+(bb<0?'-':'')+Math.abs(bb).toLocaleString()+'</b>';}
};
var _renderBase=render;
render=function(){_renderBase();
  if(view==='bank'&&db.settings.onboarded){$('#view').innerHTML=bankHTML();window.scrollTo(0,0);}};
var _goBase=go;
go=function(v){processNeg();_goBase(v);};
/* settings: two new cards inserted above the original Save button */
var _settingsBase=settingsHTML;
settingsHTML=function(){var h=_settingsBase();var n=db.settings.neg,a=db.settings.acct;
  var extra='<div class="card"><h2>Bento Bank penalties</h2>'
  +'<div class="setrow"><div class="info"><div class="l">Negative balance escalation</div><div class="d">While the balance is below zero, an extra penalty is applied every interval until the debt is recovered. You can pause it any time in Bento Bank.</div></div><input type="checkbox" id="st-neg-on" style="max-width:20px"'+(n.enabled?' checked':'')+'></div>'
  +'<div class="setrow"><div class="info"><div class="l">Escalation penalty per interval</div></div><input id="st-neg-amt" type="number" min="1" value="'+n.amount+'" style="max-width:90px"></div>'
  +'<div class="setrow"><div class="info"><div class="l">Interval (hours)</div></div><input id="st-neg-int" type="number" min="1" value="'+n.intervalH+'" style="max-width:90px"></div>'
  +'</div>'
  +'<div class="card"><h2>Personal accountability</h2>'
  +'<div class="setrow"><div class="info"><div class="l">Daily accountability check</div><div class="d">A private, honest daily record. A lapse applies a one-time penalty, once per day, written to the ledger. The control lives in Bento Bank.</div></div><input type="checkbox" id="st-acct" style="max-width:20px"'+(a.enabled?' checked':'')+'></div>'
  +'<div class="setrow"><div class="info"><div class="l">Accountability penalty</div></div><input id="st-acct-amt" type="number" min="1" value="'+a.penalty+'" style="max-width:110px"></div>'
  +'</div>';
  var idx=h.indexOf('<div class="mrow" style="justify-content:flex-start"');
  if(idx<0)return h+extra;
  return h.slice(0,idx)+extra+h.slice(idx);
};
var _saveSettingsBase=saveSettings;
saveSettings=function(){_saveSettingsBase();
  var n=db.settings.neg,a=db.settings.acct;
  var wasArmed=n.enabled&&n.confirmed;
  n.enabled=!!($('#st-neg-on')&&$('#st-neg-on').checked);
  n.amount=Math.max(1,parseInt($('#st-neg-amt')?$('#st-neg-amt').value:'20',10)||20);
  n.intervalH=Math.max(1,parseInt($('#st-neg-int')?$('#st-neg-int').value:'24',10)||24);
  a.enabled=!!($('#st-acct')&&$('#st-acct').checked);
  a.penalty=Math.max(1,parseInt($('#st-acct-amt')?$('#st-acct-amt').value:'10000',10)||10000);
  save();
  if(n.enabled&&!wasArmed){openNegConfirm(n.amount,n.intervalH);}
  if(negArmed())processNeg();
  render();
};
function openNegConfirm(amt,intH){modal('<h3>Confirm activation</h3><div class="sub">You are about to enable recurring penalties of <b>-'+amt+' points every '+intH+' hours</b> while your balance is negative. The clock starts the moment your balance drops below zero, and the rule keeps charging until you recover the debt or pause it in Bento Bank.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="danger" onclick="confirmNeg()">I understand, enable it</button></div>');}
function confirmNeg(){closeModal();db.settings.neg.confirmed=true;save();processNeg();toast('Negative balance escalation armed','pos');render();}
function askNegPause(){modal('<h3>Pause negative-balance escalation?</h3><div class="sub">Recurring penalties stop. Your debt, ledger and history stay exactly as they are, and you can re-enable escalation in Settings.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Keep it on</button><button class="danger" onclick="doNegPause()">Pause it</button></div>');}
function doNegPause(){closeModal();db.settings.neg.enabled=false;save();toast('Escalation paused','pos');render();}
/* bank view */
var bankFilter='all',bankLedgerQ='';
function findReward(id){var r=null;db.rewards.forEach(function(x){if(x.id===id)r=x;});return r;}
function findRec(id){var r=null;db.rec.forEach(function(x){if(x.id===id)r=x;});return r;}
function recCard(){var rows='';
  db.rec.forEach(function(a){var pct=a.target?Math.min(100,Math.round(a.progress/a.target*100)):0;
    rows+='<div class="rew"><div class="tinfo"><div class="n">'+esc(a.name)+'</div><div class="m">'+a.progress+' / '+a.target+' '+esc(a.unit)+' &middot; +'+a.points+' points on completion</div><div class="pbar"><i style="width:'+pct+'%"></i></div></div>'
    +'<div class="actions"><button class="small ghost" onclick="recLog(\''+a.id+'\',1)">+1 '+esc(a.unit)+'</button>'
    +(a.progress>=a.target?'<button class="small primary" onclick="recClaim(\''+a.id+'\')">Claim +'+a.points+'</button>':'')+'</div></div>';});
  return '<div class="card" id="rec-card"><h2>Debt recovery</h2><div class="m" style="font-size:.8rem;color:var(--tx3);margin-bottom:10px">Real effort earns points back. Each activity pays out when its own target is complete, once per cycle.</div>'
  +(rows||'<div class="empty">No recovery activities yet.</div>')
  +'<div class="actions" style="margin-top:10px"><button class="small" onclick="openRecModal()">+ Add recovery activity</button></div></div>';
}
function recLog(id,n){var a=findRec(id);if(!a)return;a.progress=Math.min(a.target,a.progress+n);save();render();}
function recClaim(id){var a=findRec(id);if(!a)return;if(a.progress<a.target){toast('Not complete yet','neg');return;}
  var t=txnK({type:'recovery',amount:a.points,description:'Recovery: '+a.name,date:today()},'rec:'+a.id+':'+(a.cycle||0));
  if(!t){toast('Already claimed for this cycle','neg');return;}
  a.cycle=(a.cycle||0)+1;a.progress=0;save();toast('+'+a.points+' recovery points','pos');render();}
function openRecModal(){modal('<h3>New recovery activity</h3><label for="rc-name">Name</label><input id="rc-name" placeholder="e.g. Deep study session"><div class="grid2"><div><label for="rc-unit">Progress unit</label><input id="rc-unit" placeholder="e.g. 45 min block"></div><div><label for="rc-target">Target count</label><input id="rc-target" type="number" min="1" value="4"></div></div><label for="rc-points">Points on completion</label><input id="rc-points" type="number" min="1" value="100"><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="saveRec()">Add activity</button></div>');}
function saveRec(){var name=$('#rc-name').value.trim();if(!name){toast('A name is required','neg');return;}
  var target=Math.max(1,parseInt($('#rc-target').value,10)||1),points=Math.max(1,parseInt($('#rc-points').value,10)||1);
  db.rec.push({id:uid('rc'),name:name,unit:$('#rc-unit').value.trim()||'unit',target:target,points:points,progress:0,cycle:0});
  save();closeModal();toast('Recovery activity added','pos');render();}
function askRedeem(id){var r=findReward(id);if(!r)return;var b=balance();
  if(b<r.cost){toast('Not enough points: need '+(r.cost-b)+' more','neg');return;}
  modal('<h3>Redeem reward?</h3><div class="sub">'+esc(r.name)+' for <b>'+r.cost+' points</b>'+(r.note?' ('+esc(r.note)+')':'')+'. Balance after: '+(b-r.cost).toLocaleString()+' points.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="doRedeem(\''+id+'\')">Redeem</button></div>');}
function doRedeem(id){var r=findReward(id);if(!r)return;var slot=Math.floor(Date.now()/5000);
  var t=txnK({type:'spend',amount:-r.cost,description:'Redeemed: '+r.name,date:today()},'spend:'+r.id+':'+slot);
  closeModal();if(!t){toast('Already redeemed just now','neg');return;}
  save();toast('Redeemed: '+r.name,'pos');render();}
function openRewardModal(){modal('<h3>New reward</h3><label for="rw-name">Reward name</label><input id="rw-name" placeholder="e.g. YouTube time"><div class="grid2"><div><label for="rw-cost">Cost in points</label><input id="rw-cost" type="number" min="1" value="50"></div><div><label for="rw-note">Note (optional)</label><input id="rw-note" placeholder="e.g. 60 minutes"></div></div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="primary" onclick="saveReward()">Add reward</button></div>');}
function saveReward(){var name=$('#rw-name').value.trim();if(!name){toast('A name is required','neg');return;}
  db.rewards.push({id:uid('rw'),name:name,cost:Math.max(1,parseInt($('#rw-cost').value,10)||50),note:$('#rw-note').value.trim()});
  save();closeModal();toast('Reward added','pos');render();}
function askDelReward(id){var r=findReward(id);modal('<h3>Delete reward?</h3><div class="sub">'+esc(r.name)+' will be removed from the marketplace. Past redemptions stay in the ledger.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="danger" onclick="doDelReward(\''+id+'\')">Delete</button></div>');}
function doDelReward(id){db.rewards=db.rewards.filter(function(x){return x.id!==id;});save();closeModal();toast('Reward deleted');render();}
function askAcct(){var p=db.settings.acct.penalty;
  modal('<h3>Record today honestly</h3><div class="sub">Only you will see this. A lapse applies a one-time penalty of -'+p.toLocaleString()+' points for today. It can be recorded once per day.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Day was successful</button><button class="danger" onclick="doAcct()">Record a lapse</button></div>');}
function doAcct(){var p=db.settings.acct.penalty;
  var t=txnK({type:'penalty',amount:-p,description:'Accountability penalty (self-reported)',date:today()},'acct:'+today());
  closeModal();if(!t){toast('Already recorded today','neg');return;}
  save();toast('Recorded honestly. Penalty applied.','neg');render();}
function bankHTML(){var b=balance(),st=bankStats(),n=db.settings.neg,a=db.settings.acct,neg=b<0;
  var banner='';
  if(neg){
    var armed=negArmed();
    banner='<div class="negbanner"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:baseline"><span class="big neg">'+(-b).toLocaleString()+' pts</span><span style="font-size:.8rem;color:var(--tx2)">Negative balance</span></div>'
    +'<div class="nb2"><span>Next penalty in <b id="neg-cd">—</b></span><span>Days negative: '+negDays()+'</span><span>Recovered: '+negProgress()+'%</span></div>'
    +'<div class="actions" style="margin-top:10px"><button class="small primary" onclick="scrollToRec()">Recover now</button>'
    +(armed?'<button class="small ghost" onclick="askNegPause()">Pause escalation</button>':'<button class="small ghost" onclick="go(\'settings\')">Turn on escalation</button>')+'</div></div>';
  }
  var rewrows='';
  db.rewards.forEach(function(r){var can=b>=r.cost;
    rewrows+='<div class="rew"><div class="tinfo"><div class="n">'+esc(r.name)+'</div><div class="m">'+r.cost+' points'+(r.note?' &middot; '+esc(r.note):'')+'</div></div>'
    +'<div class="actions"><button class="small '+(can?'primary':'ghost')+'" '+(can?'onclick="askRedeem(\''+r.id+'\')"':'disabled')+'>'+(can?'Redeem':'Locked')+'</button><button class="small ghost" onclick="askDelReward(\''+r.id+'\')">Delete</button></div></div>';});
  var filters=[['all','All'],['earned','Earned'],['spend','Spent'],['penalty','Penalties'],['recovery','Recovery'],['adjustment','Adjustments']].map(function(f){return '<button class="'+(bankFilter===f[0]?'on':'')+'" onclick="bankFilter=\''+f[0]+'\';render()">'+f[1]+'</button>';}).join('');
  var led=db.ledger.slice().sort(function(x,y){return x.createdAt<y.createdAt?1:-1;});
  if(bankFilter!=='all')led=led.filter(function(x){return x.type===bankFilter;});
  if(bankLedgerQ){var q=bankLedgerQ.toLowerCase();led=led.filter(function(x){return String(x.description).toLowerCase().indexOf(q)>=0;});}
  var shown=led.slice(0,60),ledh='';
  shown.forEach(function(x){ledh+='<div class="txrow"><span>'+esc(x.description)+'</span><span class="w">'+fmtStamp(x.createdAt)+'</span><span class="'+(x.amount>=0?'pos':'neg')+'">'+(x.amount>0?'+':'')+x.amount.toLocaleString()+'</span></div>';});
  var acctCard='';
  if(a.enabled){var done=false;for(var i=0;i<db.ledger.length;i++){if(db.ledger[i].key==='acct:'+today()){done=true;break;}}
    acctCard='<div class="card"><h2>Personal accountability — today</h2>'
    +(done?'<div class="empty">Recorded for today. See you tomorrow.</div>'
    :'<div class="m" style="font-size:.85rem;color:var(--tx2);margin-bottom:10px">One honest record per day. A lapse costs '+a.penalty.toLocaleString()+' points.</div><div class="actions"><button class="small danger" onclick="askAcct()">Record a lapse</button></div>')
    +'</div>';}
  return '<div class="head"><div><h1>Bento Bank</h1><div class="sub">Your internal currency. Points in, rewards out.</div></div></div>'
  +banner
  +'<div class="card"><h2>Available balance</h2><div style="font-size:2rem;font-weight:800;color:'+(neg?'var(--neg)':'var(--acc)')+'">'+b.toLocaleString()+'<span style="font-size:.85rem;color:var(--tx3);font-weight:600"> points</span></div>'
  +'<div class="statrow" style="margin-top:12px"><div class="stat"><div class="v pos">+'+st.earned.toLocaleString()+'</div><div class="l">Earned</div></div><div class="stat"><div class="v">'+st.spent.toLocaleString()+'</div><div class="l">Spent</div></div><div class="stat"><div class="v neg">'+st.pen.toLocaleString()+'</div><div class="l">Penalties</div></div><div class="stat"><div class="v pos">+'+st.rec.toLocaleString()+'</div><div class="l">Recovered</div></div><div class="stat"><div class="v">'+st.adj.toLocaleString()+'</div><div class="l">Adjustments</div></div></div></div>'
  +acctCard
  +recCard()
  +'<div class="card"><h2>Rewards marketplace</h2>'+(rewrows||'<div class="empty">No rewards yet.</div>')+'<div class="actions" style="margin-top:10px"><button class="small" onclick="openRewardModal()">+ Add reward</button></div></div>'
  +'<div class="card"><h2>Full ledger</h2><div class="filters" style="margin:0 0 10px">'+filters+'</div><input id="bank-q" value="'+esc(bankLedgerQ)+'" placeholder="Search the ledger" style="margin-bottom:10px" onchange="bankLedgerQ=this.value;render()">'
  +(ledh||'<div class="empty">Nothing here yet.</div>')
  +(led.length>60?'<div class="hint">Showing the 60 most recent of '+led.length+' entries. Export for the full history.</div>':'')
  +'<div class="actions" style="margin-top:10px"><button class="small" onclick="exportCSV()">Export CSV</button><button class="small ghost" onclick="openAdjust()">Manual adjustment</button></div></div>';
}
function scrollToRec(){var el=document.getElementById('rec-card');if(el)el.scrollIntoView({behavior:'smooth'});}
processNeg();
buildNav();
