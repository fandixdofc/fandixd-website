"use strict";
window.FDXBACKUP43=(()=>{
 const M=window.FDX_CMS31_MANIFEST,B=window.FDX32,T=window.FDXTHEME34,N=window.FDXNAV35,P=window.FDXPAGE36;
 const kinds=["cms","builder","theme","nav","page"],format="FANDIXD-backup-43";
 const maxBytes=2*1024*1024,maxItems=90;
 const own=(o,k)=>Object.hasOwn(o,k),obj=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
 const label=(k,id)=>({cms:"CMS · "+(M.pages[id]?.label||id),builder:"Visual Builder · "+(B.pages[id]||id),theme:"Tema",nav:"Navigasi",page:"Halaman tambahan · "+id})[k];
 function cmsValid(id,v){
  if(!own(M.pages,id)||!obj(v))return false;
  const fields=new Map(M.pages[id].fields.map(f=>[f.key,f]));
  return Object.entries(v).every(([k,val])=>{
   const f=fields.get(k);
   if(!f||typeof val!=="string"||Array.from(val).length>f.max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(val))return false;
   if(f.kind==="image")return M.assets.includes(val)||/^cms31\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.jpg$/.test(val);
   if(f.kind==="link"){try{return new URL(val).protocol==="https:";}catch{return false;}}
   return f.kind==="text";
  });
 }
 function valid(k,id,v){
  if(typeof id!=="string"||!kinds.includes(k))return false;
  if(k==="cms")return cmsValid(id,v);
  if(k==="builder")return B.valid(id,v);
  if(k==="theme")return id==="global"&&T.valid(v);
  if(k==="nav")return id==="global"&&N.valid(v);
  return P.slugOk(id)&&P.valid(v);
 }
 const canonical=v=>JSON.stringify(v,(_,x)=>obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
 function validateFile(d,base){
  if(!obj(d)||Object.keys(d).length!==5||d.format!==format||d.project!==base||!["draft","published"].includes(d.source)||typeof d.created_at!=="string"||!Number.isFinite(Date.parse(d.created_at))||!Array.isArray(d.items)||!d.items.length||d.items.length>maxItems)throw Error("invalid_backup");
  const seen=new Set();
  for(const x of d.items){if(!obj(x)||Object.keys(x).length!==3||!valid(x.kind,x.id,x.value))throw Error("invalid_item");const key=x.kind+":"+x.id;if(seen.has(key))throw Error("duplicate");seen.add(key);}
  return d;
 }
 function args(k,id,action,rev=0,value){
  switch(k){
   case "cms":return action==="get"?["fandixd_cms31_admin_get",{p_page:id}]:["fandixd_cms31_save",{p_page:id,p_values:value,p_rev:rev}];
   case "builder":return ["fandixd_builder32_admin",{p_page:id,p_action:action,p_rev:rev,p_layout:action==="save"?value:[]}];
   case "theme":return ["fandixd_theme34_admin",{p_action:action,p_rev:rev,p_theme:action==="save"?value:{}}];
   case "nav":return ["fandixd_nav35_admin",{p_action:action,p_rev:rev,p_layout:action==="save"?value:[]}];
   case "page":return ["fandixd_page36_admin",{p_slug:id,p_action:action,p_rev:rev,p_data:action==="save"?value:{}}];
   default:throw Error("invalid_kind");
  }
 }
 function mount({rpc,session,denied,onDenied,onRestore}){
  const $=id=>document.getElementById("b43-"+id),groups=[...document.querySelectorAll("[data-b43-group]")];
  let busy=false,epoch=0,file=null,preview=null;
  const say=(t,error=false)=>{$("status").textContent=t;$("status").dataset.error=String(error);};
  const selected=()=>/^\d+$/.test($("item").value)?file?.items[Number($("item").value)]||null:null;
  const validSession=(s,own)=>own===epoch&&!!s.token&&session().token===s.token;
  function controls(){
   $("export").disabled=busy||!groups.some(x=>x.checked);$("source").disabled=busy;groups.forEach(x=>x.disabled=busy);
   $("file").disabled=busy;$("item").disabled=busy||!file;$("preview").disabled=busy||!selected();$("restore").disabled=busy||!preview||preview.same;$("rollback").disabled=busy||!preview;
  }
  function clearPreview(){preview=null;$("compare").hidden=true;$("current").textContent="";$("incoming").textContent="";$("diff").textContent="";}
  function reset(){epoch++;busy=false;file=null;clearPreview();$("file").value="";$("meta").textContent="";$("item").replaceChildren(new Option("Pilih file terlebih dahulu",""));$("source").value="draft";groups.forEach(x=>x.checked=true);say("");controls();}
  function start(){if(busy||!session().token)return null;busy=true;const s=session(),own=++epoch;controls();return {s,own};}
  function alive(job){return validSession(job.s,job.own);}
  function guard(job){if(!alive(job))throw Error("session_changed");}
  function done(job){if(alive(job)){busy=false;controls();}}
  function error(e,job,msg){if(!alive(job))return;if(denied(e)){onDenied(e);return;}say(e.code==="40001"?"Revisi berubah sejak pratinjau. Bandingkan ulang; draft tidak ditimpa.":msg,true);}
  function makeFile(base,source,items){return {format,project:base,source,created_at:new Date().toISOString(),items};}
  function download(d,suffix){
   const data=JSON.stringify(d,null,2),blob=new Blob([data],{type:"application/json"});if(blob.size>maxBytes)throw Error("too_large");
   const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="FANDIXD-backup-"+suffix+"-"+new Date().toISOString().replace(/[:.]/g,"-")+".json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function get(job,k,id){
   guard(job);const [name,p]=args(k,id,"get");const r=await rpc(name,p,job.s.token);guard(job);
   if(!r||!Number.isSafeInteger(r.rev)||r.rev<0||!valid(k,id,r.draft)||!(k==="page"&&r.published===null)&&!valid(k,id,r.published)||k==="page"&&(r.slug!==id||typeof r.archived!=="boolean"))throw Error("invalid_response");
   return r;
  }
  async function exportFile(){
   const job=start();if(!job)return;const source=$("source").value,chosen=groups.filter(x=>x.checked).map(x=>x.dataset.b43Group);
   try{
    const tasks=[];for(const k of chosen){if(k==="cms")Object.keys(M.pages).forEach(id=>tasks.push([k,id]));if(k==="builder")Object.keys(B.pages).forEach(id=>tasks.push([k,id]));if(k==="theme"||k==="nav")tasks.push([k,"global"]);if(k==="page"){
      const list=await rpc("fandixd_page36_list",{},job.s.token);guard(job);if(!Array.isArray(list)||list.length>60||list.some(x=>!P.slugOk(x.slug)||typeof x.archived!=="boolean"))throw Error("invalid_list");list.filter(x=>!x.archived).forEach(x=>tasks.push([k,x.slug]));
    }}
    if(!tasks.length||tasks.length>maxItems)throw Error("invalid_tasks");
    const items=[];let skipped=0;
    for(let i=0;i<tasks.length;i++){
     const [kind,id]=tasks[i];say("Membaca "+(i+1)+"/"+tasks.length+": "+label(kind,id));const r=await get(job,kind,id);if(kind==="page"&&(r.archived||r[source]===null)){skipped++;continue;}items.push({kind,id,value:r[source]});
    }
    guard(job);const d=validateFile(makeFile(job.s.base,source,items),job.s.base);download(d,source);say("Backup diunduh: "+items.length+" bagian."+ (skipped?" "+skipped+" halaman arsip/belum terbit dilewati.":""));
   }catch(e){error(e,job,"Backup gagal. Tidak ada file parsial yang dibuat. Periksa koneksi, pilihan bagian, atau ukuran file.");}finally{done(job);}
  }
  async function loadFile(){
   const f=$("file").files?.[0];const job=start();if(!job)return;file=null;clearPreview();$("item").replaceChildren(new Option("Pilih bagian",""));$("meta").textContent="";
   try{if(!f||!f.size||f.size>maxBytes)throw Error("size");const raw=await f.text();guard(job);file=validateFile(JSON.parse(raw),job.s.base);
    file.items.forEach((x,i)=>$("item").append(new Option(label(x.kind,x.id),String(i))));
    $("item").value="";$("meta").textContent="Backup "+file.source+" · "+new Date(file.created_at).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB · "+file.items.length+" bagian";say("File valid. Pilih satu bagian untuk dibandingkan.");
   }catch(e){if(alive(job)){file=null;$("file").value="";error(e,job,"File tidak valid, bukan proyek ini, versi tidak cocok, atau melebihi 2 MB.");}}finally{done(job);}
  }
  async function compare(){
   const item=selected();if(!item)return;const job=start();if(!job)return;clearPreview();controls();say("Membaca draft terbaru…");
   try{const r=await get(job,item.kind,item.id);if(item.kind==="page"&&r.archived)throw Error("archived");
    preview={item,rev:r.rev,current:r.draft,same:canonical(r.draft)===canonical(item.value)};
    $("current").textContent=JSON.stringify(r.draft,null,2);$("incoming").textContent=JSON.stringify(item.value,null,2);$("diff").textContent=preview.same?"Isi identik. Tidak perlu dipulihkan.":"Draft berbeda · revisi saat ini "+r.rev+". Periksa isi sebelum memulihkan.";$("compare").hidden=false;say("Perbandingan siap.");
   }catch(e){error(e,job,"Tidak dapat membaca draft. Halaman mungkin hilang/diarsipkan atau koneksi gagal.");}finally{done(job);}
  }
  async function restore(){
   const p=preview;if(!p||p.same||busy||!session().token)return;
   if(!confirm("Ganti draft "+label(p.item.kind,p.item.id)+"? Perubahan lokal yang belum disimpan pada editor terkait akan dibuang. Versi publik tidak berubah."))return;
   const job=start();if(!job)return;say("Memulihkan draft…");
   try{guard(job);const {kind,id,value}=p.item;const [name,params]=args(kind,id,"save",p.rev,value);const r=await rpc(name,params,job.s.token);guard(job);
    if(!r||!Number.isSafeInteger(r.rev)||!valid(kind,id,r.draft)||canonical(r.draft)!==canonical(value))throw Error("invalid_response");
    onRestore(kind);clearPreview();say("Draft berhasil dipulihkan: "+label(kind,id)+". Buka editor terkait dan muat ulang sebelum meninjau atau menerbitkan.");
   }catch(e){if(alive(job)){clearPreview();error(e,job,"Pemulihan tidak dapat dikonfirmasi. Bandingkan ulang sebelum mencoba lagi; jangan langsung terbitkan.");}}finally{done(job);}
  }
  $("export").onclick=exportFile;$("file").onchange=loadFile;$("item").onchange=()=>{clearPreview();controls();};$("preview").onclick=compare;$("restore").onclick=restore;
  $("rollback").onclick=()=>{if(preview&&!busy&&session().token){try{const {kind,id}=preview.item;download(makeFile(session().base,"draft",[{kind,id,value:preview.current}]),"sebelum-restore");say("Cadangan draft sebelum restore diunduh.");}catch{say("Unduhan gagal.",true);}}};
  groups.forEach(x=>x.onchange=controls);reset();return {reset};
 }
 return {mount,validateFile,args};
})();