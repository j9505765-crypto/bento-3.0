/* Bento 3.0 — reminder service worker: shows notifications on behalf of the open app. */
self.addEventListener('install',function(e){self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim());});
self.addEventListener('message',function(e){
  var d=e.data||{};
  if(d.type==='rem-notify'){
    try{self.registration.showNotification(d.title||'Bento 3.0',{body:d.body||'',tag:d.tag||('bento-'+Date.now()),renotify:true});}catch(err){}
  }
});
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){var c=cs[i];if('focus' in c){try{c.focus();}catch(err){}return;} }
    return self.clients.openWindow(self.registration.scope);
  }));
});
