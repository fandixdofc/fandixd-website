"use strict";
window.FDXREWARDS63_ADMIN=(()=>{
 function mount({rpc,session,denied,onDenied}){
  const $=id=>document.getElementById("r63-"+id),el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e},fmt=n=>new Intl.NumberFormat("id-ID").format(n),int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  let epoch=0,busy=false,revision=null,offset=0,more=false,loaded=false;
  const allowed=()=>session().role==="super"&&!!session().token;
  function controls(){for(const id of ["platinum","diamond","referral","save"])$(id).disabled=busy||revision===null||!allowed();$("reload").disabled=busy||!allowed();$("more").hidden=!more;$("more").disabled=busy||!allowed();for(const b of $("admin-vouchers").querySelectorAll("button"))b.disabled=busy||!allowed();}
  function reset(){epoch++;busy=loaded=more=false;revision=null;offset=0;$("admin-form").reset();$("admin-vouchers").replaceChildren();$("admin-status").textContent="";controls();}
  function config(d){if(!d||!int(d.platinum_min,501,1e8)||!int(d.diamond_min,d.platinum_min+1,1e8)||!int(d.bonus_points,0,10000)||!int(d.revision,1,2147483647))throw Error("settings");revision=d.revision;$("platinum").value=d.platinum_min;$("diamond").value=d.diamond_min;$("referral").value=d.bonus_points;}
  function card(v){if(!v||typeof v.code!=="string"||!["percent","fixed"].includes(v.kind)||typeof v.published!=="boolean")throw Error("voucher");
   const c=el("article",null,"la45-card");c.append(el("h3",v.code,"r63-voucher-code"),el("p",(v.kind==="percent"?fmt(v.value)+"%":"Rp"+fmt(v.value))+" · "+(v.active?"Aktif":"Nonaktif")+" · "+fmt(v.used_count)+"/"+fmt(v.max_uses)+" terpakai"),el("p",v.published?"Dipublikasikan ke member":"Privat / tidak dipublikasikan","muted"));
   const b=el("button",v.published?"Sembunyikan dari member":"Publikasikan ke member","secondary");b.type="button";b.onclick=()=>{if(confirm(v.published?"Sembunyikan voucher ini dari katalog member?":"Publikasikan kode voucher ini kepada semua member terverifikasi?"))mutate("admin_publish",{p_code:v.code,p_visible:!v.published},"Publikasi voucher diperbarui.");};c.append(b);return c;
  }
  async function load(append=false,notice=""){if(!allowed()||busy)return;const t=session().token,own=++epoch,live=()=>own===epoch&&allowed();busy=true;controls();$("admin-status").textContent="Memuat…";
   try{const start=append?offset:0;const [d,rows]=await Promise.all([append?null:rpc("fandixd_rewards63_admin_settings",{},t),rpc("fandixd_rewards63_admin_vouchers",{p_offset:start},t)]);if(!live())return;if(!Array.isArray(rows)||rows.length>51)throw Error("rows");const cards=rows.slice(0,50).map(card);if(!append){config(d);$("admin-vouchers").replaceChildren();}$("admin-vouchers").append(...cards);offset=start+cards.length;more=rows.length>50;loaded=true;$("admin-status").textContent=notice||(offset?offset+" voucher dimuat.":"Belum ada voucher.");
   }catch(e){if(live()){if(denied(e))onDenied(e);else{$("admin-status").textContent="Data belum dapat dimuat. Coba muat ulang.";if(!append)revision=null;}}}finally{if(live()){busy=false;controls();}}
  }
  async function mutate(name,args,notice){if(!allowed()||busy||revision===null)return;const t=session().token,own=++epoch,live=()=>own===epoch&&allowed();busy=true;controls();$("admin-status").textContent="Menyimpan…";let reload=false;
   try{const result=await rpc("fandixd_rewards63_"+name,args,t);if(!live())return;if(result!==true){notice="Konfigurasi sudah berubah. Data terbaru dimuat; ulangi perubahan jika diperlukan.";}reload=true;}
   catch(e){if(live()){if(denied(e))onDenied(e);else{$("admin-status").textContent="Perubahan belum tersimpan. Pastikan voucher aktif dan belum habis, atau muat ulang.";}}}finally{if(live()){busy=false;controls();}}
   if(reload&&live())await load(false,notice);
  }
  $("admin-form").onsubmit=e=>{e.preventDefault();if(!allowed()||busy||revision===null||!$("admin-form").reportValidity())return;const p=Number($("platinum").value),d=Number($("diamond").value),b=Number($("referral").value);if(!int(p,501,1e8)||!int(d,p+1,1e8)||!int(b,0,10000)){$("admin-status").textContent="Diamond harus lebih tinggi dari Platinum; periksa bonus.";return;}if(confirm("Simpan ambang level dan bonus "+fmt(b)+" poin untuk atribusi referral baru?"))mutate("admin_save",{p_platinum:p,p_diamond:d,p_bonus:b,p_expected:revision},"Konfigurasi tersimpan.");};
  $("reload").onclick=()=>load();$("more").onclick=()=>load(true);document.querySelector('[data-tab="loyalty"]').addEventListener("click",()=>{if(!loaded)load();});reset();return{reset};
 }
 return{mount};
})();
