'use strict';
var $=function(s){return document.querySelector(s)};
var DBK='bento3-v3',DBOLD='bento3-v2';
var db=null;
var view='overview',dayDate=null,histMonth=null,dailyMode='list',ledgerFilter='all',ledgerQ='',reminded={},acctOpen=false;
function p2(n){return String(n).padStart(2,'0');}
function today(){var d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());}
function addDays(iso,n){var a=iso.split('-').map(Number),dt=new Date(a[0],a[1]-1,a[2]+n);return dt.getFullYear()+'-'+p2(dt.getMonth()+1)+'-'+p2(dt.getDate());}
var MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
var DOW=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function fmtNice(iso){var a=iso.split('-').map(Number);return DOW[new Date(a[0],a[1]-1,a[2]).getDay()]+', '+a[2]+' '+MON[a[1]-1];}
function fmtShort(iso){var a=iso.split('-').map(Number);return a[2]+' '+MON[a[1]-1].slice(0,3);}
function fmtTime(hm){if(!hm)return'';var a=hm.split(':').map(Number),h=a[0]%12||12;return h+':'+p2(a[1])+' '+(a[0]>=12?'PM':'AM');}
function fmtStamp(s){var d=new Date(s);return fmtShort(d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()))+', '+fmtTime(p2(d.getHours())+':'+p2(d.getMinutes()));}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function uid(p){return p+'_'+(db.seq++)+'_'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);}
function fmtHMS(ms){ms=Math.max(0,ms);var s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h+'h '+p2(m)+'m '+p2(s%60)+'s';}
function toast(msg,cls){var d=document.createElement('div');d.className='toast '+(cls||'');d.textContent=msg;$('#toast-root').appendChild(d);requestAnimationFrame(function(){d.classList.add('show');});setTimeout(function(){d.classList.remove('show');setTimeout(function(){d.remove();},300);},2800);}
function modal(html){var r=$('#modal-root');r.innerHTML='<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="modal" role="dialog" aria-modal="true">'+html+'</div></div>';var f=r.querySelector('input,select,textarea,button');if(f)setTimeout(function(){try{f.focus()}catch(e){}},30);}
function closeModal(){$('#modal-root').innerHTML='';}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeModal();});
var CATS=['Morning Routine','Health','Fitness','Learning','Work','Personal Growth','Sleep','Mindfulness','Other'];
var CATCOLOR={'Morning Routine':'#D97757','Health':'#8DBB91','Fitness':'#E58A68','Learning':'#B08D57','Work':'#A85D43','Personal Growth':'#9A8FB8','Sleep':'#6B7A8F','Mindfulness':'#7FA88F','Other':'#82796F'};
function catColor(c){return CATCOLOR[c]||'#A85D43';}
function defaultRewards(){return[
{id:'rw_yt',name:'YouTube Session',icon:'▶',cost:50,duration:'60 minutes',desc:'One hour of videos, earned first',category:'Entertainment',dailyLimit:3},
{id:'rw_movie',name:'Movie Night',icon:'🎬',cost:120,duration:'2 hours',desc:'A full film, guilt free',category:'Entertainment',dailyLimit:1},
{id:'rw_game',name:'Gaming Session',icon:'🎮',cost:80,duration:'90 minutes',desc:'Play after the day is done',category:'Entertainment',dailyLimit:2},
{id:'rw_episode',name:'One Episode',icon:'📺',cost:25,duration:'45 minutes',desc:'A single episode of a show',category:'Entertainment',dailyLimit:2}];}
function defaultRecovery(){return[
{id:'rec_study',name:'Focused Study',icon:'📚',type:'study',unit:'min',tiers:[{req:480,pts:200,label:'8 hours'},{req:600,pts:300,label:'10 hours'}],desc:'Deep focused study, tracked with the built-in timer',dailyLimit:2,evidence:false},
{id:'rec_walk',name:'Long Walk',icon:'🥾',type:'distance',unit:'km',tiers:[{req:12,pts:150,label:'12 km'},{req:20,pts:250,label:'20 km'}],desc:'Distance walked in a day, entered manually',dailyLimit:2,evidence:false},
{id:'rec_steps',name:'Step Count',icon:'👟',type:'steps',unit:'steps',tiers:[{req:10000,pts:100,label:'10,000 steps'},{req:20000,pts:200,label:'20,000 steps'},{req:30000,pts:300,label:'30,000 steps'}],desc:'Manual entry from any step counter, optional evidence',dailyLimit:1,evidence:true},
{id:'rec_ex',name:'Exercise Session',icon:'💪',type:'manual',unit:'session',tiers:[{req:1,pts:80,label:'45+ minute workout'}],desc:'A real workout, confirmed by you',dailyLimit:1,evidence:false}]}
function fresh(){return{v:3,
settings:{name:'',density:'comfortable',defaultReward:10,defaultPenalty:20,graceMinutes:15,autoPenalty:false,penaltiesNegative:true,overdraft:false,onboarded:false,notif:'default',
neg:{enabled:false,confirmed:false,amount:20,intervalH:24},
acct:{enabled:false,penalty:10000,allowNeg:true}},
targets:[],occ:{},ledger:[],seq:1,
bank:{negSince:null,nextNegAt:null},
rewards:[],purchases:[],
recovery:{acts:[],log:[]},
study:{sessions:[],running:null},
acctLog:[]};}
function lastBal(d){d=d||db;return d.ledger.length?d.ledger[d.ledger.length-1].balanceAfter:0;}
function upgradeV2(o){var d=fresh();
d.settings=Object.assign(d.settings,o.settings||{});
d.targets=o.targets||[];d.occ=o.occ||{};d.seq=o.seq||1;d.settings.onboarded=!!o.settings.onboarded;
var bal=Number(o.settings.startingBalance)||0,first=o.ledger&&o.ledger[0];
if(bal)d.ledger.push({id:uid('tx'),key:'opening',type:'opening',amount:bal,balanceAfter:bal,date:first?first.date:today(),createdAt:first?first.createdAt:new Date().toISOString(),desc:'Opening balance (carried over)',category:''});
(o.ledger||[]).forEach(function(t){var nt={id:t.id||uid('tx'),key:t.id?('legacy:'+t.id):null,type:t.type||'adjustment',amount:t.amount,targetId:t.targetId||null,occId:t.occurrenceId||null,date:t.date,createdAt:t.createdAt,desc:t.description||'',category:''};
nt.balanceAfter=lastBal(d)+nt.amount;d.ledger.push(nt);});
return d;}
function migrate(){var raw=null;
try{raw=JSON.parse(localStorage.getItem(DBK));}catch(e){raw=null;}
if(!(raw&&raw.v===3&&raw.targets)){var o=null;try{o=JSON.parse(localStorage.getItem(DBOLD));}catch(e){}
if(o&&o.targets&&o.settings)raw=upgradeV2(o);else raw=null;}
if(!raw)raw=fresh();
var f=fresh();
raw.settings=Object.assign({},f.settings,raw.settings||{});
raw.settings.neg=Object.assign({},f.settings.neg,(raw.settings&&raw.settings.neg)||{});
raw.settings.acct=Object.assign({},f.settings.acct,(raw.settings&&raw.settings.acct)||{});
raw.bank=Object.assign({negSince:null,nextNegAt:null},raw.bank||{});
raw.occ=raw.occ||{};raw.ledger=raw.ledger||[];raw.targets=raw.targets||[];raw.seq=raw.seq||1;
raw.purchases=raw.purchases||[];raw.acctLog=raw.acctLog||[];
raw.recovery=Object.assign({acts:[],log:[]},raw.recovery||{});
raw.study=Object.assign({sessions:[],running:null},raw.study||{});
if(!raw.rewards||!raw.rewards.length)raw.rewards=defaultRewards();
if(!raw.recovery.acts||!raw.recovery.acts.length)raw.recovery.acts=defaultRecovery();
return raw;}
function load(){db=migrate();}
function save(){try{localStorage.setItem(DBK,JSON.stringify(db));}catch(e){toast('Could not save data','neg');}}
function balance(){return lastBal();}
function addTx(o){
if(o.key&&db.ledger.some(function(t){return t.key===o.key;}))return null;
var tx={id:uid('tx'),key:o.key||null,type:o.type,amount:o.amount,balanceAfter:lastBal()+o.amount,
targetId:o.targetId||null,occId:o.occId||null,date:o.date||today(),createdAt:new Date().toISOString(),
desc:o.desc||'',category:o.category||''};
db.ledger.push(tx);return tx;}
function findTarget(id){var r=null;db.targets.forEach(function(t){if(t.id===id)r=t;});return r;}
function occursOn(t,iso){if(!t||t.status!=='active')return false;if(t.startDate&&iso<t.startDate)return false;var a=iso.split('-').map(Number),dow=new Date(a[0],a[1]-1,a[2]).getDay(),r=t.repeat||{type:'daily'};
if(r.type==='daily')return true;if(r.type==='weekdays')return dow>=1&&dow<=5;if(r.type==='weekends')return dow===0||dow===6;return(r.days||[]).indexOf(dow)>=0;}
function getOcc(t,iso,create){var k=t.id+'|'+iso;if(db.occ[k])return db.occ[k];if(!create)return null;var o={id:uid('occ'),targetId:t.id,date:iso,status:'pending',completedAt:null,missedAt:null};db.occ[k]=o;return o;}
function dayTargets(iso){return db.targets.filter(function(t){return occursOn(t,iso);});}
function deadlineFor(t,iso){var a=(t.time||'23:59').split(':').map(Number),g=(t.grace==null?db.settings.graceMinutes:t.grace);var d=new Date(iso+'T00:00:00');d.setHours(a[0],a[1]+g,0,0);return d;}
function isOverdue(t,iso){if(iso>today())return false;if(!t.time)return iso<today();return Date.now()>deadlineFor(t,iso).getTime();}
function autoCheck(iso){if(!db.settings.autoPenalty)return;dayTargets(iso).forEach(function(t){var o=getOcc(t,iso,true);if(o.status==='pending'&&isOverdue(t,iso))missOcc(t,o);});}
function dayStats(iso){var done=0,missed=0,excused=0,pending=0,eligible=0;
dayTargets(iso).forEach(function(t){var o=getOcc(t,iso,iso<=today());if(!o)return;if(o.status==='excused'){excused++;return;}eligible++;if(o.status==='completed')done++;else if(o.status==='missed')missed++;else pending++;});
var earned=0,pent=0;db.ledger.forEach(function(x){if(x.date!==iso||x.type==='opening')return;if(x.amount>0)earned+=x.amount;else pent+=x.amount;});
return{eligible:eligible,done:done,missed:missed,excused:excused,pending:pending,earned:earned,pent:pent,net:earned+pent,pct:eligible?Math.round(done/eligible*100):0};}
function completeOcc(t,occ){if(occ.status==='completed')return false;
var n=db.ledger.filter(function(x){return x.occId===occ.id&&x.type==='reward';}).length;
var tx=addTx({type:'reward',amount:t.reward,desc:'Completed: '+t.title,key:'reward:'+occ.id+':'+n,occId:occ.id,targetId:t.id,category:t.category,date:occ.date});
if(!tx)return false;occ.status='completed';occ.completedAt=new Date().toISOString();save();return true;}
function undoOcc(t,occ){if(occ.status!=='completed')return false;
var rev=db.ledger.filter(function(x){return x.occId===occ.id&&x.type==='reward';});
if(!rev.length)return false;var orig=rev[rev.length-1];
var n=db.ledger.filter(function(x){return x.occId===occ.id&&x.type==='reversal';}).length;
var tx=addTx({type:'reversal',amount:-orig.amount,desc:'Undo completion: '+t.title,key:'rev:'+occ.id+':'+n,occId:occ.id,targetId:t.id,date:occ.date});
if(!tx)return false;occ.status='pending';occ.completedAt=null;save();return true;}
function missOcc(t,occ){if(occ.status==='missed')return false;
var amt=-t.penalty;
if(!db.settings.penaltiesNegative){var b=balance();if(b+amt<0)amt=-Math.max(0,b);}
var n=db.ledger.filter(function(x){return x.occId===occ.id&&x.type==='penalty';}).length;
var tx=addTx({type:'penalty',amount:amt,desc:'Missed: '+t.title,key:'pen:'+occ.id+':'+n,occId:occ.id,targetId:t.id,category:t.category,date:occ.date});
if(!tx)return false;occ.status='missed';occ.missedAt=new Date().toISOString();save();return true;}
function excuseOcc(occ){if(occ.status==='excused')return false;occ.status='excused';save();return true;}
function negActive(){return balance()<0;}
function negOn(){return db.settings.neg.enabled&&db.settings.neg.confirmed&&negActive();}
function processNeg(){var n=db.settings.neg;
if(!n.enabled||!n.confirmed)return;
if(!negActive()){if(db.bank.negSince){db.bank.negSince=null;db.bank.nextNegAt=null;save();}return;}
if(!db.bank.negSince){db.bank.negSince=new Date().toISOString();db.bank.nextNegAt=Date.now()+n.intervalH*3600000;save();return;}
if(db.bank.nextNegAt&&Date.now()>=db.bank.nextNegAt){
var tx=addTx({type:'escalation',amount:-n.amount,desc:'Negative balance escalation ('+n.intervalH+'h rule)',category:'Accountability',key:'esc:'+db.bank.nextNegAt});
if(tx){db.bank.nextNegAt=Date.now()+n.intervalH*3600000;save();toast('Escalation penalty applied: -'+n.amount+' pts','neg');}}}
function negInfo(){var n=db.settings.neg,info={active:negOn(),since:db.bank.negSince,nextAt:db.bank.nextNegAt,debt:0,days:0,escTotal:0,recovered:0,required:0,progress:0};
if(!db.bank.negSince)return info;
info.debt=-balance();
info.days=Math.floor((Date.now()-new Date(db.bank.negSince).getTime())/86400000);
db.ledger.forEach(function(x){if(x.type==='escalation'&&x.amount<0)info.escTotal+=-x.amount;
if(x.createdAt>db.bank.negSince&&x.amount>0)info.recovered+=x.amount;});
info.required=info.debt+info.recovered;
info.progress=info.required>0?Math.min(100,Math.round(info.recovered/info.required*100)):0;
return info;}
