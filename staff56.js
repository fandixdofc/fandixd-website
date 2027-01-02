"use strict";
window.FDXSTAFF56=(()=>{
 const roles={finance:"Admin Keuangan",product:"Admin Produk",transactions:"Admin Transaksi",support:"Customer Support"};
 const uuid=s=>typeof s==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 const len=(s,n)=>typeof s==="string"&&Array.from(s.trim()).length>=1&&Array.from(s.trim()).length<=n;
 const validGrant=r=>r&&uuid(r.user_id)&&len(r.label,80)&&Object.hasOwn(roles,r.role)&&typeof r.active==="boolean"&&count(r.revision)&&r.revision>0;
 const dt=s=>typeof s==="string"&&Number.isFinite(Date.parse(s))?new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(s))+" WIB":"—";
 const money=n=>n===null?"Belum ditetapkan":new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
 const next={confirmed:"in_progress",in_progress:"review",review:"completed"};
 function mount({rpc,session,denied,onDenied,statuses,payments}){
  const $=id=>document.getElementById("s56-"+id), E=(t,s,c)=>{const el=document.createElement(t);if(s!==null)el.textContent=String(s);if(c)el.className=c;return el;};
  let epoch=0,busy=false,offset=0,total=0,selected=null,oOffset=0,oTotal=0,query="",loaded=false,oLoaded=false;
  const current=(e,t,role)=>e===epoch&&session().token===t&&session().role===role;
  const say=(s,orders=false)=>$(orders?"orders-status":"status").textContent=s;
  function controls(){
   for(const k of ["reload","label","role","save","cancel","orders-query","orders-search","orders-reload"])$(k).disabled=busy;
   $("uid").disabled=busy||!!selected;$("active").disabled=busy||!selected;
   $("prev").disabled=busy||!loaded||offset===0;$("next").disabled=busy||!loaded||offset+25>=total;
   $("orders-prev").disabled=busy||!oLoaded||oOffset===0;$("orders-next").disabled=busy||!oLoaded||oOffset+25>=oTotal;
   for(const k of ["list","orders-list"])for(const b of $(k).querySelectorAll("button"))b.disabled=busy||(k==="list"?!loaded:!oLoaded);
  }
  function clearForm(){selected=null;$("uid").value=$("label").value="";$("role").value="finance";$("active").value="true";$("cancel").hidden=true;$("form-title").textContent="Berikan akses staf";controls();}
  function clearList(orders=false){if(orders){oLoaded=false;oTotal=0;$("orders-list").replaceChildren();$("orders-page").textContent="";}else{loaded=false;total=0;$("list").replaceChildren();$("audit").replaceChildren();$("page").textContent="";}}
  function reset(){epoch++;busy=false;offset=oOffset=0;query="";$("orders-query").value="";clearList();clearList(true);clearForm();say("");say("",true);controls();}
  async function run(role,job,write=false){
   const s=session(),t=s.token;if(!t||s.role!==role||busy)return;const e=++epoch,orders=role==="transactions";busy=true;controls();say("Memuat…",orders);
   try{await job(e,t,role);}catch(err){if(current(e,t,role)){
    if(denied(err)){reset();onDenied(err);}
    else{clearList(orders);if(!orders)clearForm();say(write?"Perubahan belum terkonfirmasi. Muat ulang daftar, periksa status sebelum mencoba lagi.":"Data belum berhasil dimuat. Coba lagi.",orders);}
   }}finally{if(current(e,t,role)){busy=false;controls();}}
  }
  function card(r){const a=E("article",null,"s56-row"),info=E("div",null);info.append(E("h3",r.label),E("p",roles[r.role]+" · "+(r.active?"Aktif":"Dicabut")),E("p","ID: "+r.user_id),E("p","Diperbarui "+dt(r.updated_at)));const b=E("button","Kelola akses","secondary");b.type="button";b.addEventListener("click",()=>edit(r));a.append(info,b);return a;}
  function audit(r){const a=E("article",null,"s56-row"),b=r.before_data,c=r.after_data,info=E("div",null);info.append(E("h3",c.label),E("p",(b?roles[b.role]+" ("+(b.active?"Aktif":"Dicabut")+")":"Belum memiliki akses")+" → "+roles[c.role]+" ("+(c.active?"Aktif":"Dicabut")+")"),E("p",dt(r.at)));a.append(info);return a;}
  async function load(e,t,role){
   const d=await rpc("list",{p_offset:offset},t);if(!current(e,t,role))return;
   if(!d||!count(d.count)||!Array.isArray(d.rows)||d.rows.length>25||!d.rows.every(validGrant)||!Array.isArray(d.audit)||d.audit.length>25||!d.audit.every(r=>r&&validGrant(r.after_data)&&(r.before_data===null||validGrant(r.before_data))))throw Error("invalid_list");
   loaded=true;total=d.count;$("list").replaceChildren(...d.rows.map(card));if(!d.rows.length)$("list").append(E("p","Belum ada akun staf. Super Admin yang lama tetap aktif.","muted"));$("audit").replaceChildren(...d.audit.map(audit));if(!d.audit.length)$("audit").append(E("p","Belum ada perubahan hak akses.","muted"));
   $("page").textContent=(total?Math.min(offset+1,total):0)+"–"+Math.min(offset+d.rows.length,total)+" dari "+total;say("Data akses terbaru dimuat.");
  }
  function edit(r){if(busy||!loaded||!validGrant(r)||session().role!=="super")return;selected=r;$("uid").value=r.user_id;$("label").value=r.label;$("role").value=r.role;$("active").value=String(r.active);$("cancel").hidden=false;$("form-title").textContent="Ubah / cabut akses staf";controls();}
  function refresh(){if(busy)return;clearForm();offset=0;clearList();void run("super",load);}
  $("form").addEventListener("submit",e=>{
    e.preventDefault();if(busy||session().role!=="super")return;const user=$("uid").value.trim(),label=$("label").value.trim(),role=$("role").value,active=$("active").value==="true",expected=selected?.revision??0;
    if(!uuid(user)||!len(label,80)||!Object.hasOwn(roles,role)||(!selected&&!active)){say("Isi ID akun yang valid, nama dan peran.");return;}
    if(!confirm((active?"Berikan akses "+roles[role]:"Cabut akses staf")+" untuk "+label+"? Pastikan ID akun benar. Perubahan berlaku pada permintaan berikutnya."))return;
    void run("super",async(e,t,r)=>{const d=await rpc("assign",{p_user:user,p_label:label,p_role:role,p_active:active,p_expected:expected},t);if(!current(e,t,r))return;
     if(d?.saved===false){clearForm();offset=0;clearList();await load(e,t,r);if(current(e,t,r))say("Data berubah di sesi lain atau akun sudah tercatat. Periksa daftar terbaru.");return;}
     if(d?.saved!==true||!count(d.revision))throw Error("invalid_save");clearForm();offset=0;clearList();await load(e,t,r);if(current(e,t,r))say(active?"Hak akses tersimpan. Staf dapat login ulang.":"Akses staf dicabut.");
    },true);
  });
  $("cancel").addEventListener("click",()=>{if(!busy)clearForm();});$("reload").addEventListener("click",refresh);
  for(const k of ["prev","next"])$(k).addEventListener("click",()=>{if(busy||!loaded)return;const n=offset+(k==="next"?25:-25);if(n<0||n>=total)return;clearForm();offset=n;clearList();void run("super",load);});
  const validOrder=o=>o&&uuid(o.id)&&typeof o.service_name==="string"&&Object.hasOwn(statuses,o.order_status)&&Object.hasOwn(payments,o.payment_status)&&(o.amount_idr===null||count(o.amount_idr))&&typeof o.updated_at==="string"&&Number.isFinite(Date.parse(o.updated_at));
  function orderCard(o){
   const a=E("article",null,"s56-row"),d=E("div",null);d.append(E("h3",o.order_number||"Tanpa nomor"),E("p",o.service_name+" · "+money(o.amount_idr)),E("p",statuses[o.order_status]+" · "+payments[o.payment_status]),E("p",dt(o.created_at)));a.append(d);
   if(o.payment_status==="paid"&&Object.hasOwn(next,o.order_status)){const b=E("button","Lanjut ke "+statuses[next[o.order_status]],"secondary");b.type="button";b.addEventListener("click",()=>advance(o));a.append(b);}return a;
  }
  async function loadOrders(e,t,r){const d=await rpc("orders",{p_query:query,p_offset:oOffset},t);if(!current(e,t,r))return;
   if(!d||!count(d.count)||!Array.isArray(d.rows)||d.rows.length>25||!d.rows.every(validOrder))throw Error("invalid_orders");
   oLoaded=true;oTotal=d.count;$("orders-list").replaceChildren(...d.rows.map(orderCard));if(!d.rows.length)$("orders-list").append(E("p","Tidak ada pesanan sesuai filter.","muted"));$("orders-page").textContent=(oTotal?Math.min(oOffset+1,oTotal):0)+"–"+Math.min(oOffset+d.rows.length,oTotal)+" dari "+oTotal;say("Pesanan terbaru dimuat.",true);
  }
  function refreshOrders(){if(busy)return;query=$("orders-query").value.trim();oOffset=0;clearList(true);void run("transactions",loadOrders);}
  function advance(o){if(busy||!oLoaded||!validOrder(o)||o.payment_status!=="paid"||!Object.hasOwn(next,o.order_status))return;
   if(!confirm("Konfirmasi bahwa pengerjaan pesanan telah mencapai "+statuses[next[o.order_status]]+"?"))return;
   void run("transactions",async(e,t,r)=>{const d=await rpc("advance_order",{p_id:o.id,p_expected:o.updated_at,p_expected_status:o.order_status},t);if(!current(e,t,r))return;if(d?.saved!==false&&(d?.saved!==true||d.status!==next[o.order_status]))throw Error("invalid_response");oOffset=0;clearList(true);await loadOrders(e,t,r);if(current(e,t,r))say(d.saved?"Status pengerjaan diperbarui.":"Data telah berubah; periksa status terbaru.",true);},true);
  }
  $("orders-form").addEventListener("submit",e=>{e.preventDefault();refreshOrders();});$("orders-reload").addEventListener("click",refreshOrders);
  for(const k of ["prev","next"])$("orders-"+k).addEventListener("click",()=>{if(busy||!oLoaded)return;const n=oOffset+(k==="next"?25:-25);if(n<0||n>=oTotal)return;oOffset=n;clearList(true);void run("transactions",loadOrders);});
  document.querySelector('[data-tab="staff56"]').addEventListener("click",refresh);
  document.querySelector('[data-tab="stafforders56"]').addEventListener("click",refreshOrders);
  reset();return{reset};
 }
 return{mount,validGrant};
})();