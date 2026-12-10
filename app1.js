'use strict';
var $=function(s){return document.querySelector(s)};
var DB='bento3-v2';
var db=load();
var view='dashboard',dayDate=today(),histMonth=null,dailyMode='list',histFilter='all',reminded={};
var ICONS={dashboard:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',targets:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',daily:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',history:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>',analytics:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><rect x="5" y="12" width="3.5" height="7" rx="1"/><rect x="10.5" y="7" width="3.5" height="12" rx="1"/><rect x="16" y="3" width="3.5" height="16" rx="1"/></svg>',settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>'};
var NAV=[['dashboard','Dashboard'],['targets','My Targets'],['daily','Daily Tracking'],['analytics','Analytics'],['settings','Settings']];
function buildNav(){var sb='';NAV.forEach(function(n){sb+='<button class="navbtn'+(view===n[0]?' active':'')+'" onclick="go(\''+n[0]+'\')">'+ICONS[n[0]]+n[1]+'</button>';});$('#sb-nav').innerHTML=sb;
var bn='';NAV.forEach(function(n){bn+='<button class="'+(view===n[0]?'active':'')+'" onclick="go(\''+n[0]+'\')">'+ICONS[n[0]]+n[1].split(' ')[0]+'</button>';});$('#bottomnav').innerHTML=bn;}
function go(v){view=v;render();}
function render(){document.body.classList.toggle('dense',db.settings.density==='compact');buildNav();var v=$('#view');
if(view==='dashboard')v.innerHTML=dashboardHTML();
else if(view==='targets')v.innerHTML=targetsHTML();
else if(view==='daily')v.innerHTML=dailyHTML();
else if(view==='history')v.innerHTML=historyHTML();
else if(view==='analytics')v.innerHTML=analyticsHTML();
else if(view==='settings')v.innerHTML=settingsHTML();
if(view==='analytics')drawCharts();
}
var qa='<div class="qa"><button class="primary" onclick="openTargetModal()">Add Target</button><button onclick="go(\'daily\')">Review Today</button><button onclick="go(\'analytics\')">Analytics</button></div>';