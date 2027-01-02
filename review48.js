"use strict";
window.FDXREVIEW48=(()=>{
 const states={pending:"Menunggu moderasi",published:"Dipublikasikan",rejected:"Tidak dipublikasikan",withdrawn:"Ditarik pelanggan"};
 const E=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined&&value!==null)n.textContent=String(value);if(cls)n.className=cls;return n;};
 const validText=(s,min,max)=>typeof s==="string"&&Array.from(s).length>=min&&Array.from(s).length<=max;
 const rating=n=>Number.isInteger(n)&&n>=1&&n<=5;
 const body=s=>validText(s,10,1000);
 const number=s=>validText(s,4,80);
 const revision=n=>Number.isSafeInteger(n)&&n>0;
 const date=s=>typeof s==="string"&&Number.isFinite(Date.parse(s));
 const stamp=s=>new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeZone:"Asia/Jakarta"}).format(new Date(s));
 const denied=e=>e?.status===401||e?.status===403||e?.code==="42501"||e?.code==="PGRST301";
 const validReview=r=>r&&rating(r.rating)&&body(r.body)&&Object.hasOwn(states,r.state)&&revision(r.revision)&&date(r.updated_at)&&(r.state==="rejected"?validText(r.reason,3,240):r.reason===null);
 const uuid=s=>typeof s==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
 const stars=n=>"★".repeat(n)+"☆".repeat(5-n)+" · "+n+"/5";
 function mountMember({rpc,session,onDenied}){
  const $=id=>document.getElementById("rm48-"+id),dialog=$("dialog");
  let epoch=0,current="",data=null,busy=false;
  function controls(){
   $("reload").disabled=busy||!current;const edit=busy||!data?.eligible;
   for(const k of ["rating","body","consent","submit"])$(k).disabled=edit;
   $("withdraw").disabled=busy||!data?.review||data.review.state==="withdrawn";
  }
  function wipe(){data=null;$("content").hidden=true;$("form").hidden=true;$("withdraw").hidden=true;$("state").textContent="";$("reason").textContent="";$("hint").textContent="";$("rating").value="";$("body").value="";$("consent").checked=false;controls();}
  function reset(){epoch++;current="";busy=false;wipe();$("number").textContent="";$("message").textContent="";if(dialog.open)dialog.close();}
  function alive(own,t){return own===epoch&&dialog.open&&session().token===t;}
  function available(){const s=session();if(!s.token)return null;if(s.until&&Date.now()>=s.until){reset();onDenied({status:401});return null;}return s.token;}
  function render(d){
   if(!d||typeof d.eligible!=="boolean"||(d.review!==null&&!validReview(d.review)))throw Error("invalid_review");
   data=d;const r=d.review;
   $("state").textContent=r?states[r.state]+(r.state==="published"&&!d.eligible?" — tidak tampil publik karena transaksi tidak memenuhi syarat":""):"Belum ada ulasan";
   $("reason").textContent=r?.reason?"Catatan moderasi: "+r.reason:"";
   $("hint").textContent=d.eligible?""+(r&&r.state!=="withdrawn"?"Mengubah ulasan akan mengirimnya kembali untuk moderasi.":"Satu ulasan per pesanan. Ulasan akan ditinjau sebelum dipublikasikan."):"Ulasan hanya tersedia untuk pesanan milikmu yang lunas dan selesai, bukan transaksi simulasi.";
   $("form").hidden=!d.eligible;$("withdraw").hidden=!r||r.state==="withdrawn";$("rating").value=r?String(r.rating):"";$("body").value=r?r.body:"";$("consent").checked=false;$("submit").textContent=r&&r.state!=="withdrawn"?"Kirim perubahan":"Kirim ulasan";$("content").hidden=false;
  }
  async function load(notice=""){
   const t=available(),n=current;if(!t||!n||busy||!dialog.open)return;
   const own=++epoch;busy=true;wipe();$("message").textContent="Memuat status ulasan…";controls();
   try{const d=await rpc("member_get",{p_order_number:n},t);if(!alive(own,t))return;if(!available())return;
    if(d===null){$("message").textContent="Pesanan tidak tersedia untuk akun ini.";return;}render(d);$("message").textContent=notice;
   }catch(e){if(alive(own,t)){if(denied(e)){reset();onDenied(e);return;}$("message").textContent="Ulasan tidak dapat dimuat. Coba muat ulang.";}}
   finally{if(alive(own,t)){busy=false;controls();}}
  }
  async function mutate(name,payload,success){
   const t=available();if(!t||busy||!dialog.open||!data)return;
   const own=++epoch;busy=true;controls();$("message").textContent="Menyimpan…";let notice=success;
   try{if(await rpc(name,payload,t)!==true)throw Error("not_saved");}
   catch(e){if(!alive(own,t))return;if(denied(e)){reset();onDenied(e);return;}notice="Perubahan belum terkonfirmasi. Periksa status terbaru sebelum mencoba lagi.";}
   finally{if(alive(own,t)){busy=false;controls();}}
   if(alive(own,t))await load(notice);
  }
  function open(n){if(!number(n)||!available())return;reset();current=n;$("number").textContent=n;dialog.showModal();void load();}
  function button(o){if(!number(o?.order_number))return null;const b=E("button","Ulasan","secondary rv48-open");b.type="button";b.addEventListener("click",()=>open(o.order_number));return b;}
  $("form").addEventListener("submit",e=>{e.preventDefault();const r=Number($("rating").value),s=$("body").value.trim();if(busy||!data?.eligible||!rating(r)||!body(s)||!$("consent").checked){$("message").textContent="Pilih rating 1–5, tulis ulasan 10–1.000 karakter, dan setujui publikasi anonim.";return;}
   void mutate("member_save",{p_order_number:current,p_rating:r,p_body:s,p_revision:data.review?.revision||0,p_consent:true},"Ulasan dikirim. Menunggu moderasi admin.");});
  $("withdraw").addEventListener("click",()=>{if(busy||!data?.review||data.review.state==="withdrawn")return;if(confirm("Tarik ulasan ini? Ulasan tidak lagi tampil pada halaman publik."))void mutate("member_withdraw",{p_order_number:current,p_revision:data.review.revision},"Ulasan berhasil ditarik.");});
  $("reload").addEventListener("click",()=>load());$("close").addEventListener("click",reset);
  dialog.addEventListener("cancel",e=>{e.preventDefault();reset();});
  dialog.addEventListener("close",()=>{if(!dialog.open){epoch++;current="";busy=false;wipe();$("number").textContent="";$("message").textContent="";}});
  window.addEventListener("pagehide",reset);reset();return {button,reset};
 }
 function mountAdmin({rpc,session,onDenied}){
  const $=id=>document.getElementById("ra48-"+id);
  let epoch=0,busy=false,loaded=false,offset=0,more=false;
  function controls(){for(const k of ["filter","reload"])$(k).disabled=busy;$("more").hidden=!more;$("more").disabled=busy||!loaded;for(const n of $("list").querySelectorAll("button,input"))n.disabled=busy||!loaded;}
  function reset(){epoch++;busy=loaded=more=false;offset=0;$("filter").value="pending";$("list").replaceChildren();$("message").textContent="";controls();}
  function alive(own,t){return own===epoch&&session().token===t;}
  function card(r){
   if(!validReview(r)||!uuid(r.order_id)||!number(r.order_number)||!validText(r.service_name,1,120)||typeof r.eligible!=="boolean")throw Error("invalid_row");
   const el=E("article",null,"rv48-admin-card");
   el.append(E("h3",r.service_name),E("p",r.order_number+" · "+stamp(r.updated_at),"muted"),E("strong",stars(r.rating),"rv48-stars"),E("p",r.body,"rv48-body"),E("p",states[r.state]+(r.eligible?" · Transaksi terverifikasi":" · Transaksi tidak memenuhi syarat"),"muted"));
   if(r.reason)el.append(E("p","Catatan: "+r.reason,"muted"));
   if(r.state==="pending"||r.state==="published"){
    const box=E("div",null,"rv48-moderate");
    if(r.state==="pending"&&r.eligible){const b=E("button","Publikasikan");b.type="button";b.addEventListener("click",()=>{if(!busy&&loaded&&confirm("Publikasikan ulasan ini secara anonim ke halaman Testimoni?"))void moderate(r,"publish",null);});box.append(b);}
    const label=E("label","Alasan penolakan / penyembunyian");const input=E("input");input.type="text";input.maxLength=240;input.placeholder="Alasan yang dapat dibaca pelanggan";label.append(input);
    const b=E("button",r.state==="published"?"Sembunyikan ulasan":"Tolak ulasan","secondary");b.type="button";b.addEventListener("click",()=>{const s=input.value.trim();if(busy||!loaded)return;if(!validText(s,3,240)){$("message").textContent="Masukkan alasan 3–240 karakter.";input.focus();return;}if(confirm("Ulasan ini tidak akan tampil publik. Lanjutkan?"))void moderate(r,"reject",s);});box.append(label,b);el.append(box);
   }
   return el;
  }
  async function load(replace=true,notice=""){
   const t=session().token;if(!t||busy)return;
   const own=++epoch,start=replace?0:offset;busy=true;if(replace){loaded=false;more=false;$("list").replaceChildren();}controls();$("message").textContent="Memuat ulasan…";
   try{const d=await rpc("admin_list",{p_state:$("filter").value,p_offset:start},t);if(!alive(own,t))return;if(!Array.isArray(d)||d.length>26)throw Error("invalid_list");
    const cards=d.slice(0,25).map(card);$("list").append(...cards);offset=start+cards.length;loaded=true;more=d.length===26;$("message").textContent=notice||(offset?offset+" ulasan ditampilkan.":"Belum ada ulasan pada filter ini.");
   }catch(e){if(alive(own,t)){if(denied(e)){onDenied(e);return;}loaded=false;more=false;$("message").textContent="Gagal memuat. Muat ulang untuk melanjutkan.";}}
   finally{if(alive(own,t)){busy=false;controls();}}
  }
  async function moderate(r,action,reason){
   const t=session().token;if(!t||busy||!loaded)return;const own=++epoch;busy=true;controls();$("message").textContent="Menyimpan moderasi…";let notice=action==="publish"?"Ulasan dipublikasikan.":"Ulasan tidak dipublikasikan.";
   try{if(await rpc("admin_moderate",{p_order:r.order_id,p_revision:r.revision,p_action:action,p_reason:reason},t)!==true)throw Error("not_saved");}
   catch(e){if(!alive(own,t))return;if(denied(e)){onDenied(e);return;}notice="Perubahan belum terkonfirmasi. Periksa status terbaru.";}
   finally{if(alive(own,t)){busy=false;controls();}}
   if(alive(own,t))await load(true,notice);
  }
  $("filter").addEventListener("change",()=>load());$("reload").addEventListener("click",()=>load());$("more").addEventListener("click",()=>load(false));
  document.querySelector('[data-tab="reviews"]').addEventListener("click",()=>load());
  reset();return {reset};
 }
 function mountPublic({fetchFeed}){
  const $=id=>document.getElementById("rp48-"+id);
  let seq=0,busy=false,offset=0,more=false;
  function controls(){$("more").hidden=!more;$("more").disabled=busy;$("reload").disabled=busy;}
  function card(r){if(!r||!rating(r.rating)||!body(r.body)||!date(r.published_at))throw Error("invalid_review");const c=E("article",null,"rv48-public-card");c.append(E("div",stars(r.rating),"rv48-stars"),E("h3","Pelanggan terverifikasi"),E("p",r.body,"rv48-body"),E("small",stamp(r.published_at),"rv48-date"));return c;}
  async function load(replace=true){
   if(busy)return;const own=++seq,start=replace?0:offset;busy=true;if(replace){more=false;$("list").replaceChildren();$("summary").textContent="";}controls();$("message").textContent="Memuat ulasan terverifikasi…";
   try{const d=await fetchFeed(start);if(own!==seq)return;if(!d||!Number.isSafeInteger(d.total)||d.total<0||(d.total===0?d.average!==null:typeof d.average!=="number"||d.average<1||d.average>5)||!Array.isArray(d.rows)||d.rows.length>13)throw Error("invalid_feed");
    const cards=d.rows.slice(0,12).map(card);$("list").append(...cards);offset=start+cards.length;more=d.rows.length===13;
    $("summary").textContent=d.total?new Intl.NumberFormat("id-ID",{minimumFractionDigits:1,maximumFractionDigits:1}).format(d.average)+" / 5 · "+new Intl.NumberFormat("id-ID").format(d.total)+" ulasan terverifikasi":"Belum ada ulasan terverifikasi.";
    $("message").textContent=d.total?"":"Pelanggan dengan transaksi yang lunas dan selesai dapat mengirim ulasan melalui akun FANDIXD.";
   }catch(e){if(own===seq){$("list").replaceChildren();$("summary").textContent="";offset=0;more=false;$("message").textContent="Ulasan belum dapat dimuat. Coba muat ulang.";}}
   finally{if(own===seq){busy=false;controls();}}
  }
  $("more").addEventListener("click",()=>load(false));$("reload").addEventListener("click",()=>load());void load();return {load};
 }
 return {mountMember,mountAdmin,mountPublic};
})();
(()=>{
 if(!document.getElementById("rp48-public"))return;
 const cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 window.FDXREVIEW48.mountPublic({fetchFeed:async offset=>{
  if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error("configuration");
  const r=await fetch(base+"/rest/v1/rpc/fandixd_review48_public_feed",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_offset:offset}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error("request_failed");return r.json();
 }});
})();
