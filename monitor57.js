"use strict";
window.FDXMONITOR57={mount({rpc,session,denied,onDenied}){
const $=id=>document.getElementById(id),screen=document.querySelector('[data-screen="monitor57"]');
const names={database:"Database Supabase",catalog:"Sinkronisasi Omnisaku",worker:"Worker nickname (Pterodactyl)",website:"Website publik",catalog_api:"API katalog publik"};
const detail={database:"Eksekusi snapshot database",catalog:"Cache harga; batas kesegaran 8 jam",worker:"Heartbeat; batas 60 detik",website:"HTTP GET beranda",catalog_api:"HTTP GET endpoint katalog"};
const labels={healthy:"Normal",degraded:"Perlu perhatian",down:"Gangguan",unknown:"Belum diketahui",pending:"Menunggu hasil"};
const el=(tag,v,cls)=>{const n=document.createElement(tag);if(v!==null&&v!==undefined)n.textContent=String(v);if(cls)n.className=cls;return n;};
const fmt=v=>{if(!v)return "—";const d=new Date(v);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat("id-ID",{dateStyle:"short",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(d)+" WIB":"—";};
const code=v=>Number.isInteger(v)&&v>=100&&v<=599?String(v):"—";
const num=v=>Number.isSafeInteger(v)&&v>=0?String(v):"—";
let generation=0,busy=false,timer=null;
function clear(){for(const id of ["m57-cards","m57-alerts","m57-summary","m57-history"])$(id).replaceChildren();}
function reset(){generation++;busy=false;if(timer!==null)clearInterval(timer);timer=null;clear();$("m57-status").textContent="";$("m57-period").value="24";$("m57-refresh").disabled=false;}
function row(values){const tr=el("tr");tr.append(...values.map(v=>el("td",v)));return tr;}
function render(d){
if(!d||!Array.isArray(d.latest_services)||!Array.isArray(d.summary)||!Array.isArray(d.history)||typeof d.stale!=="boolean")throw Error("invalid_monitor");
clear();$("m57-status").textContent=d.stale?"Peringatan: snapshot belum ada atau lebih dari 35 menit. Periksa Supabase Cron.":"Snapshot terakhir: "+fmt(d.latest)+" · Diperbarui "+fmt(d.as_of);
const alerts=[];
if(d.stale)alerts.push("Jadwal monitoring terlambat atau belum berjalan.");
for(const [key,name] of Object.entries(names)){
 const x=d.latest_services.find(v=>v.service===key),state=d.stale?"unknown":Object.hasOwn(labels,x?.state)?x.state:"unknown";
 const card=el("article",null,"m57-card"),badge=el("strong",labels[state],"m57-state");badge.dataset.state=state;
 card.append(el("h3",name),badge,el("p",detail[key]),el("small","Teramati: "+fmt(x?.observed_at)+(key==="website"||key==="catalog_api"?" · HTTP "+code(x?.http_code):"")));
 $("m57-cards").append(card);if(state!=="healthy")alerts.push(name+": "+labels[state]+".");
}
$("m57-alerts").append(...(alerts.length?alerts:["Tidak ada peringatan pada snapshot terbaru."]).map(v=>el("li",v)));
for(const [key,name] of Object.entries(names)){const x=d.summary.find(v=>v.service===key);$("m57-summary").append(row([name,num(x?.healthy),num(x?.degraded),num(x?.down),num(x?.unknown)]));}
if(!d.history.length){const tr=el("tr"),td=el("td","Belum ada peringatan tercatat dalam periode ini.");td.colSpan=4;tr.append(td);$("m57-history").append(tr);}
else for(const x of d.history){if(Object.hasOwn(names,x.service)&&Object.hasOwn(labels,x.state))$("m57-history").append(row([fmt(x.sampled_at),names[x.service],labels[x.state],code(x.http_code)]));}
}
async function refresh(){const {token,role}=session();if(!token||role!=="super"||screen.hidden||document.hidden||busy)return;
const g=++generation;busy=true;$("m57-refresh").disabled=true;$("m57-status").textContent="Mengambil data monitoring…";
try{const d=await rpc("get",{p_hours:Number($("m57-period").value)},token);if(g===generation&&session().token===token&&session().role==="super")render(d);}
catch(e){if(g===generation&&session().token===token){clear();$("m57-status").textContent="Data monitoring tidak tersedia. Periksa koneksi dan Supabase.";if(denied(e))onDenied(e);}}
finally{if(g===generation){busy=false;$("m57-refresh").disabled=false;}}
}
function start(){if(timer===null)timer=setInterval(()=>{if(screen.hidden||!session().token){clearInterval(timer);timer=null;}else void refresh();},60000);void refresh();}
document.querySelector('[data-tab="monitor57"]').addEventListener("click",start);
$("m57-refresh").addEventListener("click",refresh);
$("m57-period").addEventListener("change",()=>{generation++;busy=false;void refresh();});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!screen.hidden&&session().role==="super")start();});
return {reset,refresh};
}};