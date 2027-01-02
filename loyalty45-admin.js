"use strict";
window.FDXLOYALTY45=(()=>{function mount({rpc,session,denied,onDenied}){
 const $=id=>document.getElementById("la45-"+id),E=(t,v,c)=>{const e=document.createElement(t);if(v!=null)e.textContent=String(v);if(c)e.className=c;return e;},num=v=>new Intl.NumberFormat("id-ID").format(v),stamp=v=>Number.isFinite(Date.parse(v))?new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(v))+" WIB":"—";
 let epoch=0,busy=false,loaded=false,offset=0,more=false;
 function controls(){for(const id of ["title","description","points","create","reload","kind","more"])$(id).disabled=busy;$("more").hidden=!more;for(const b of $("list").querySelectorAll("button"))b.disabled=busy;}
 function reset(){epoch++;busy=loaded=more=false;offset=0;$("form").reset();$("kind").value="requests";$("list").replaceChildren();$("status").textContent="";controls();}
 const btn=(label,action)=>{const b=E("button",label,"secondary");b.type="button";b.onclick=action;return b;};
 function card(v,kind){
  const c=E("article",null,"la45-card");
  if(kind==="rewards"){c.append(E("h3",v.title),E("p",v.description||"—"),E("strong",num(v.points)+" poin"),E("p",v.active?"Aktif":"Nonaktif","muted"),btn(v.active?"Nonaktifkan":"Aktifkan",()=>{if(confirm((v.active?"Nonaktifkan ":"Aktifkan ")+v.title+"?"))mutate("admin_toggle",{p_id:v.id,p_active:!v.active},"Status reward diperbarui.");}));}
  else if(kind==="members"){c.append(E("h3",v.name),E("strong",(v.tier63||v.tier)+" · "+num(v.available)+" poin tersedia"),E("p","Terkumpul "+num(v.earned)+" · Ditahan "+num(v.pending)+" · Ditukar "+num(v.used)),E("p","Pesanan memenuhi syarat: "+num(v.eligible_orders)+" · Sejak "+stamp(v.since),"muted"));if(v.deficit)c.append(E("p","Kekurangan: "+num(v.deficit)+" poin","muted"));}
  else {const label={pending:"Menunggu admin",fulfilled:"Diselesaikan",rejected:"Ditolak"};c.append(E("h3",v.reward_title),E("strong",num(v.points)+" poin · "+(label[v.state]||"Tidak diketahui")),E("p","Member: "+(v.display_name||"Profil tidak tersedia")),E("p","Nomor: "+v.id),E("p",stamp(v.created_at),"muted"));
   if(v.state==="pending"){const row=E("div",null,"la45-actions");row.append(btn("Tandai selesai",()=>{if(confirm("Pastikan hadiah sudah diberikan untuk nomor permintaan ini. Tandai selesai dan gunakan poin?"))mutate("admin_decide",{p_id:v.id,p_state:"fulfilled"},"Permintaan diselesaikan.");}),btn("Tolak",()=>{if(confirm("Tolak permintaan dan lepaskan poin yang ditahan?"))mutate("admin_decide",{p_id:v.id,p_state:"rejected"},"Permintaan ditolak.");}));c.append(row);}}
  return c;
 }
 async function load(replace=true,notice=""){const token=session().token;if(!token||busy)return;const own=++epoch,kind=$("kind").value,start=replace?0:offset;busy=true;controls();$("status").textContent="Memuat data…";if(replace)$("list").replaceChildren();
  try{const rows=await rpc("fandixd_member45_admin_list",{p_kind:kind,p_offset:start},token);if(own!==epoch||token!==session().token)return;if(!Array.isArray(rows)||rows.length>51)throw Error("invalid");const cards=rows.slice(0,50).map(v=>card(v,kind));$("list").append(...cards);offset=start+cards.length;more=rows.length>50;loaded=true;$("status").textContent=notice||(offset?offset+" data dimuat.":"Belum ada data.");}
  catch(e){if(own===epoch&&token===session().token){if(denied(e))onDenied(e);else{if(replace){more=false;offset=0;}$("status").textContent="Gagal memuat data. Coba muat ulang.";}}}
  finally{if(own===epoch&&token===session().token){busy=false;controls();}}}
 async function mutate(fn,args,notice){const token=session().token;if(!token||busy)return;const own=++epoch;busy=true;controls();$("status").textContent="Menyimpan…";let ok=false;try{const r=await rpc("fandixd_member45_"+fn,args,token);if(own!==epoch||token!==session().token)return;if(r!==true)throw Error("invalid");ok=true;if(fn==="admin_create"){$("form").reset();$("kind").value="rewards";}}
  catch(e){if(own===epoch&&token===session().token){if(denied(e))onDenied(e);else $("status").textContent="Perubahan belum tersimpan. Periksa status permintaan atau kecukupan poin, lalu muat ulang.";}}
  finally{if(own===epoch&&token===session().token){busy=false;controls();}}
  if(ok&&own===epoch&&token===session().token)await load(true,notice);}
 $("form").onsubmit=e=>{e.preventDefault();if(busy||!$("form").reportValidity())return;const title=$("title").value.trim(),description=$("description").value.trim(),points=Number($("points").value);if(!title||title.length>100||description.length>300||!Number.isInteger(points)||points<1||points>100000000){$("status").textContent="Periksa nama, ketentuan, dan biaya poin.";return;}return mutate("admin_create",{p_title:title,p_description:description,p_points:points},"Reward dibuat dalam keadaan nonaktif.");};
 $("kind").onchange=()=>load();$("reload").onclick=()=>load();$("more").onclick=()=>load(false);document.querySelector('[data-tab="loyalty"]').addEventListener("click",()=>{if(!loaded)load();});reset();return{reset};
}return{mount};})();
