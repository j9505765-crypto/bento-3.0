'use strict';
var $=function(s){return document.querySelector(s)};
var DB='bento3-v2';
var db=load();
var view='dashboard',dayDate=today(),histMonth=null,dailyMode='list',histFilter='all',reminded={};

function fresh(){return{settings:{name:'',defaultReward:10,defaultPenalty:20,startingBalance:0,allowNegative:true,graceMinutes:15,autoPenalty:false,density:'comfortable',onboarded:false,notif:'default'},targets:[],ledger:[],occ:{},seq:1};}
function load(){try{var d=JSON.parse(localStorage.getItem(DB));if(d&&d.targets){d.settings=Object.assign(fresh().settings,d.settings||{});d.occ=d.occ||{};d.ledger=d.ledger||[];d.targets=d.targets||[];d.seq=d.seq||1;return d;}}catch(e){}return fresh();}
function save(){try{localStorage.setItem(DB,JSON.stringify(db));}catch(e){toast('Could not save data','neg');}}
function uid(p){return p+'_'+(db.seq++)+'_'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);}
function p2(n){return String(n).padStart(2,'0');}
function today(){var d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());}
function addDays(iso,n){var a=iso.split('-').map(Number),dt=new Date(a[0],a[1]-1,a[2]+n);return dt.getFullYear()+'-'+p2(dt.getMonth()+1)+'-'+p2(dt.getDate());}
var MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
var DOW=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function fmtNice(iso){var a=iso.split('-').map(Number);return DOW[new Date(a[0],a[1]-1,a[2]).getDay()]+', '+a[2]+' '+MON[a[1]-1]+' '+a[0];}
function fmtShort(iso){var a=iso.split('-').map(Number);return a[2]+' '+MON[a[1]-1].slice(0,3);}
function fmtTime(hm){if(!hm)return'';var a=hm.split(':').map(Number),h=a[0]%12||12;return h+':'+p2(a[1])+' '+(a[0]>=12?'PM':'AM');}
function fmtStamp(s){var d=new Date(s);return fmtShort(d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()))+', '+fmtTime(p2(d.getHours())+':'+p2(d.getMinutes()));}
var CATS=['Morning Routine','Health','Fitness','Learning','Work','Personal Growth','Sleep','Mindfulness','Other'];
var CATCOLOR={'Morning Routine':'#D97757','Health':'#8DBB91','Fitness':'#E58A68','Learning':'#B08D57','Work':'#A85D43','Personal Growth':'#9A8FB8','Sleep':'#6B7A8F','Mindfulness':'#7FA88F','Other':'#82796F'};