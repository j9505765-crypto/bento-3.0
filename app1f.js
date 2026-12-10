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