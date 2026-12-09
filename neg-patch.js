'use strict';
// Pause control for the Negative Balance Mode escalation.
function negDisable(){var n=db.settings.neg;if(!n.enabled){toast('Escalation is not active','pos');return;}
modal('<h3>Pause negative-balance escalation?</h3><div class="sub">The recurring penalty stops now and stays off until you re-enable it in Settings. Your current debt and ledger history are untouched.</div><div class="mrow"><button class="ghost" onclick="closeModal()">Cancel</button><button class="danger" onclick="negDisableConfirm()">Pause it</button></div>');}
function negDisableConfirm(){var n=db.settings.neg;n.enabled=false;db.bank.negSince=null;db.bank.nextNegAt=null;save();closeModal();toast('Escalation paused','pos');processNeg();render();}
function injectNegPause(){var bs=document.querySelectorAll('.negbanner');for(var i=0;i<bs.length;i++){var acts=bs[i].querySelector('.actions');if(!acts){acts=document.createElement('div');acts.className='actions';bs[i].appendChild(acts);}if(!acts.querySelector('[data-negpause]')){var bt=document.createElement('button');bt.className='small ghost';bt.setAttribute('data-negpause','1');bt.setAttribute('onclick','negDisable()');bt.textContent='Pause escalation';acts.appendChild(bt);}}}
(function(){var base=render;render=function(){base();injectNegPause();};})();
