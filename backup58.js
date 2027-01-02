"use strict";
window.FDXBACKUP58=(()=>{
 const keys=["packages","orders","topup_payments","vouchers","finance","stock_products","stock_events","cms","builder","theme","nav","pages"];
 const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
 const max=4194304, project="oysijcregfbujvdulaid";
 function download(data,name){const blob=new Blob([JSON.stringify(data)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function verify(e){if(!obj(e)||typeof e.payload!=="string"||!(/^[a-f0-9]{64}$/).test(e.checksum))throw Error("format");const raw=new TextEncoder().encode(e.payload);if(!raw.length||raw.length>max)throw Error("size");const sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",raw)),x=>x.toString(16).padStart(2,"0")).join("");if(sha!==e.checksum)throw Error("checksum");const d=JSON.parse(e.payload);if(!obj(d)||d.format!=="FANDIXD-backup-58"||d.project!==project||typeof d.created_at!=="string"||!Number.isFinite(Date.parse(d.created_at))||!obj(d.tables)||Object.keys(d.tables).length!==keys.length||!keys.every(k=>Array.isArray(d.tables[k])&&d.tables[k].every(obj)))throw Error("structure");return d;}
 function mount({rpc,session,denied,onDenied}){
  const $=id=>document.getElementById("b58-"+id);if(!$("panel"))return {reset(){}};
  let busy=false,epoch=0,verified=null;
  const say=t=>{$("status").textContent=t;};
  function controls(){["create","refresh","download","check","file","convert"].forEach(k=>$(k).disabled=busy||(["download","check"].includes(k)&&!$("list").value)||(k==="convert"&&!verified));$("list").disabled=busy;}
  function clear(){verified=null;$("report").textContent="";}
  function reset(){epoch++;busy=false;clear();$("list").replaceChildren(new Option("Muat daftar cadangan",""));$("file").value="";say("");controls();}
  function start(){const s=session();if(busy||!s.token||s.role!=="super")return null;busy=true;const j={token:s.token,epoch:++epoch,base:s.base};controls();return j;}
  function guard(j){if(j.epoch!==epoch||session().token!==j.token||session().role!=="super")throw Error("session");}
  async function run(fn){const j=start();if(!j)return;try{await fn(j);}catch(e){if(j.epoch===epoch){if(denied(e))onDenied(e);else say("Operasi gagal. Periksa koneksi, format, ukuran, atau tunggu satu menit sebelum membuat backup baru.");}}finally{if(j.epoch===epoch){busy=false;controls();}}}
  async function list(j){const r=await rpc("fandixd_backup58_list",{},j.token);guard(j);if(!Array.isArray(r))throw Error("list");$("list").replaceChildren(new Option("Pilih cadangan",""));r.forEach(x=>{if(typeof x.id!=="string")return;$("list").append(new Option(new Date(x.created_at).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB · "+(x.source==="daily"?"Harian":"Manual")+" · "+Math.ceil(x.bytes/1024)+" KB",x.id));});say(r.length+" cadangan tersedia.");}
  function report(d){verified=d;$("report").textContent="Integritas SHA-256 cocok · "+new Date(d.created_at).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB\n"+keys.map(k=>k+": "+d.tables[k].length+" baris").join("\n")+"\nTidak ada perubahan pada database aktif.";}
  async function get(j){const id=$("list").value;if(!id)throw Error("select");const e=await rpc("fandixd_backup58_download",{p_id:id},j.token);guard(j);const d=await verify(e);guard(j);return {e,d};}
  $("refresh").onclick=()=>run(list);
  $("create").onclick=()=>run(async j=>{say("Membuat snapshot…");const id=await rpc("fandixd_backup58_create",{},j.token);guard(j);await list(j);$("list").value=id;say("Snapshot berhasil dibuat.");});
  $("list").onchange=()=>{clear();controls();};
  $("check").onclick=()=>run(async j=>{clear();const {d}=await get(j);report(d);say("Pratinjau pemulihan tersedia.");});
  $("download").onclick=()=>run(async j=>{const {e,d}=await get(j);download(e,"FANDIXD-backup-58-"+new Date(d.created_at).toISOString().replace(/[:.]/g,"-")+".json");say("File privat diunduh. Simpan secara aman.");});
  $("file").onchange=()=>run(async j=>{clear();const f=$("file").files[0];if(!f||f.size>10*1024*1024)throw Error("size");const d=await verify(JSON.parse(await f.text()));guard(j);report(d);say("File lolos pemeriksaan kerusakan. Asal file tidak dijamin oleh checksum.");});
  $("convert").onclick=()=>run(async j=>{if(!verified)return;const d=verified,items=[];for(const [k,kind,field] of [["cms","cms","page"],["builder","builder","page"],["theme","theme","id"],["nav","nav","id"],["pages","page","slug"]])for(const row of d.tables[k]){if(k==="pages"&&row.archived||row.draft==null)continue;const id=(k==="theme"||k==="nav")?"global":row[field];if(typeof id==="string")items.push({kind,id,value:row.draft});}const out={format:"FANDIXD-backup-43",project:j.base,source:"draft",created_at:d.created_at,items};if(!items.length||items.length>90||new Blob([JSON.stringify(out)]).size>2*1024*1024)throw Error("size");guard(j);download(out,"FANDIXD-restore-draft-43.json");say("File draft diunduh. Impor di Restore ke draft di bawah, periksa per bagian.");});
  reset();return {reset};
 }
 return {mount};
})();