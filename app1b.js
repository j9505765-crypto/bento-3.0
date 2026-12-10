function catColor(c){return CATCOLOR[c]||'#A85D43';}
function occursOn(t,iso){if(!t||t.status!=='active')return false;if(t.startDate&&iso<t.startDate)return false;var a=iso.split('-').map(Number),dow=new Date(a[0],a[1]-1,a[2]).getDay(),r=t.repeat||{type:'daily'};
if(r.type==='daily')return true;if(r.type==='weekdays')return dow>=1&&dow<=5;if(r.type==='weekends')return dow===0||dow===6;return (r.days||[]).indexOf(dow)>=0;}
function getOcc(t,iso,create){var k=t.id+'|'+iso;if(db.occ[k])return db.occ[k];if(!create)return null;var o={id:uid('occ'),targetId:t.id,date:iso,status:'pending',completedAt:null,missedAt:null};db.occ[k]=o;return o;}
function dayTargets(iso){return db.targets.filter(function(t){return occursOn(t,iso);});}
function txn(o){var prev=balance();var t={id:uid('tx'),targetId:o.targetId,occurrenceId:o.occurrenceId,type:o.type,amount:o.amount,description:o.description,date:o.date,createdAt:new Date().toISOString(),prevBalance:prev,newBalance:prev+o.amount};db.ledger.push(t);return t;}
function balance(){return db.settings.startingBalance+db.ledger.reduce(function(s,t){return s+t.amount;},0);}
function pulseBal(){var el=document.getElementById('sb-balance');if(!el)return;el.classList.remove('bal-pulse');void el.offsetWidth;el.classList.add('bal-pulse');}
function findTarget(id){var r=null;db.targets.forEach(function(t){if(t.id===id)r=t;});return r;}
function completeOcc(t,occ){if(occ.status==='completed')return false;occ.status='completed';occ.completedAt=new Date().toISOString();txn({targetId:t.id,occurrenceId:occ.id,type:'reward',amount:t.reward,description:'Completed: '+t.title,date:occ.date});save();return true;}
function undoOcc(t,occ){if(occ.status!=='completed')return false;var orig=null;for(var i=db.ledger.length-1;i>=0;i--){if(db.ledger[i].occurrenceId===occ.id&&db.ledger[i].type==='reward'){orig=db.ledger[i];break;}}
occ.status='pending';occ.completedAt=null;if(orig)txn({targetId:t.id,occurrenceId:occ.id,type:'reversal',amount:-orig.amount,description:'Undo completion: '+t.title,date:occ.date});save();return true;}
function missOcc(t,occ){if(occ.status==='missed')return false;var b=balance(),amt=-t.penalty;if(!db.settings.allowNegative&&b+amt<0)amt=-Math.max(0,b);occ.status='missed';occ.missedAt=new Date().toISOString();txn({targetId:t.id,occurrenceId:occ.id,type:'penalty',amount:amt,description:'Missed: '+t.title,date:occ.date});save();return true;}
function excuseOcc(occ){if(occ.status==='excused')return false;occ.status='excused';save();return true;}