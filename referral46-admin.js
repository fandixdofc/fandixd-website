"use strict";
window.FDXREFERRAL46_ADMIN=(()=>{
 function mount({rpc,session,denied,onDenied}){
  const $=id=>document.getElementById("ra46-"+id);
  const E=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=String(value);if(cls)n.className=cls;return n;};
  const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
  const stamp=s=>Number.isFinite(Date.parse(s))?new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(s))+" WIB":"—";
  const validRate=n=>Number.isInteger(n)&&n>=1&&n<=20;
  const validMoney=n=>Number.isSafeInteger(n)&&n>0;
  const isId=s=>typeof s==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
  const labels={waiting:"Menunggu transaksi",eligible:"Memenuhi syarat",recorded:"Dicatat sudah dibayar",review:"Perlu review"};
  let epoch=0,busy=false,loaded=false,offset=0,more=false,settings=null;
  function controls(){
   for(const k of ["enabled","rate","save"])$(k).disabled=busy||!settings||!loaded;
   $("reload").disabled=busy;$("more").disabled=busy||!loaded;$("more").hidden=!more;
   for(const n of $("list").querySelectorAll("input,button"))n.disabled=busy||!loaded;
  }
  function reset(){
   epoch++;busy=loaded=more=false;offset=0;settings=null;$("form").reset();
   $("current").textContent="";$("list").replaceChildren();$("status").textContent="";controls();
  }
  function card(v){
   if(!v||!isId(v.id)||!Object.hasOwn(labels,v.state)||!validRate(v.rate))throw Error("invalid_row");
   const c=E("article",null,"la45-card");c.append(E("h3",v.referrer_name||"Profil pengundang tidak tersedia"));
   c.append(E("strong",labels[v.state]),E("p","Tarif atribusi: "+v.rate+"% · "+stamp(v.bound_at),"muted"));
   if(v.order_number)c.append(E("p","Pesanan: "+v.order_number));
   if(validMoney(v.order_amount))c.append(E("p","Nilai pesanan: "+money(v.order_amount)));
   if(validMoney(v.commission))c.append(E("p","Komisi: "+money(v.commission)));
   if(v.recorded_at)c.append(E("p","Dicatat: "+stamp(v.recorded_at),"muted"));
   if(v.reference)c.append(E("p","Referensi: "+v.reference,"muted"));
   if(v.state==="review")c.append(E("p","Data pesanan berubah setelah pembayaran komisi dicatat. Tinjau pembayaran/refund secara manual. Jangan bayar ulang.","ra46-review"));
   if(v.state==="eligible"&&isId(v.order_id)&&validMoney(v.commission)){
    const f=E("form",null,"ra46-record");
    const label=E("label","Referensi pencairan eksternal");const input=E("input");input.required=true;input.maxLength=100;input.placeholder="Nomor bukti pencairan";input.autocomplete="off";label.append(input);
    const b=E("button","Catat sudah dibayar","secondary");b.type="submit";f.append(label,b);c.append(f);
    f.onsubmit=e=>{e.preventDefault();const reference=input.value.trim();if(busy||!loaded||!reference||reference.length>100)return;
     if(confirm("Pastikan pencairan "+money(v.commission)+" sudah benar-benar dilakukan di luar website. Catat pembayaran ini?"))void mutate("admin_record",{p_link:v.id,p_order:v.order_id,p_commission:v.commission,p_reference:reference},"Pembayaran komisi tercatat.");};
   }
   return c;
  }
  async function load(replace=true,notice=""){
   const t=session().token;if(!t||busy)return;
   const own=++epoch,start=replace?0:offset;busy=true;controls();$("status").textContent="Memuat data referral…";
   if(replace){$("list").replaceChildren();settings=null;loaded=false;controls();}
   try{
    const d=await rpc("fandixd_referral46_admin_list",{p_offset:start},t);
    if(own!==epoch||session().token!==t)return;
    if(!d||typeof d.settings?.enabled!=="boolean"||!validRate(d.settings.rate)||!Array.isArray(d.rows)||d.rows.length>51)throw Error("invalid");
    const cards=d.rows.slice(0,50).map(card);
    settings=d.settings;$("enabled").value=String(settings.enabled);$("rate").value=String(settings.rate);
    $("current").textContent="Status tersimpan: "+(settings.enabled?"aktif":"nonaktif")+" · "+settings.rate+"%.";
    $("list").append(...cards);loaded=true;offset=start+cards.length;more=d.rows.length===51;
    $("status").textContent=notice||(offset?offset+" atribusi ditampilkan.":"Belum ada atribusi referral.");
   }catch(e){if(own===epoch&&session().token===t){if(denied(e))onDenied(e);else{loaded=false;more=false;settings=null;$("current").textContent="Status belum dapat diverifikasi.";$("status").textContent="Gagal memuat. Muat ulang sebelum membuat perubahan.";}}}
   finally{if(own===epoch&&session().token===t){busy=false;controls();}}
  }
  async function mutate(name,args,notice){
   const t=session().token;if(!t||busy||!loaded)return;const own=++epoch;busy=true;controls();$("status").textContent="Menyimpan…";
   try{const ok=await rpc("fandixd_referral46_"+name,args,t);if(own!==epoch||session().token!==t)return;if(ok!==true)throw Error("not_saved");}
   catch(e){if(own===epoch&&session().token===t){if(denied(e)){onDenied(e);return;}notice="Perubahan belum terkonfirmasi. Periksa status yang dimuat ulang sebelum mencoba lagi.";}}
   finally{if(own===epoch&&session().token===t){busy=false;controls();}}
   if(own===epoch&&session().token===t)await load(true,notice);
  }
  $("form").onsubmit=e=>{e.preventDefault();if(!settings||!loaded||busy||!$("form").reportValidity())return;
   const rate=Number($("rate").value),enabled=$("enabled").value==="true";if(!validRate(rate))return;
   if(rate===settings.rate&&enabled===settings.enabled){$("status").textContent="Tidak ada perubahan.";return;}
   if(confirm("Simpan konfigurasi "+(enabled?"aktif":"nonaktif")+" dengan tarif "+rate+"%? Tarif atribusi lama tidak berubah."))void mutate("admin_config",{p_enabled:enabled,p_rate:rate},"Konfigurasi referral tersimpan.");
  };
  $("reload").onclick=()=>load();$("more").onclick=()=>load(false);
  document.querySelector('[data-tab="referral"]').addEventListener("click",()=>{if(!loaded)void load();});
  reset();return {reset};
 }
 return {mount};
})();
