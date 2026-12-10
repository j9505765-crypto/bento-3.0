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