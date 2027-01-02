"use strict";
window.FDXFINANCE53=(()=>{
 const labels={income:"Pemasukan",expense:"Pengeluaran",services:"Jasa",topup:"Top up",other_income:"Pendapatan lainnya",supplier:"Supplier",hosting:"Hosting & domain",marketing:"Promosi",tools:"Tools & software",refund:"Refund",operations:"Operasional",other_expense:"Pengeluaran lainnya",cash:"Tunai",bank:"Transfer bank",ewallet:"E-wallet",qris:"QRIS",other:"Lainnya"};
 const cats={income:["services","topup","other_income"],expense:["supplier","hosting","marketing","tools","refund","operations","other_expense"]};
 const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
 const day=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const validDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&s>="2000-01-01"&&s<="2100-12-31";
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 const uuid=s=>typeof s==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
 const validRow=r=>r&&uuid(r.id)&&validDate(r.entry_date)&&Object.hasOwn(cats,r.direction)&&cats[r.direction].includes(r.category)&&integer(r.amount_idr)&&r.amount_idr>0&&Object.hasOwn(labels,r.method)&&typeof r.description==="string";
 function mount({rpc,session,denied,onDenied}){
  const $=id=>document.getElementById("f53-"+id), E=(tag,s,cls)=>{const el=document.createElement(tag);if(s!==null)el.textContent=String(s);if(cls)el.className=cls;return el;};
  const entryFields=["date","kind","category","amount","method","ref","desc"], filterFields=["from","to","direction","state"];
  let epoch=0,busy=false,loaded=false,offset=0,total=0,filters=null,pending=null;
  const current=(e,t)=>e===epoch&&session().token===t;
  const say=(s,add=false)=>$(add?"add-status":"status").textContent=s;
  function controls(){
   for(const id of filterFields.concat(["filter","reload"]))$(id).disabled=busy;
   for(const id of entryFields)$(id).disabled=busy||!!pending;
   $("prev").disabled=busy||!loaded||offset===0;$("next").disabled=busy||!loaded||offset+25>=total;
   $("save").disabled=busy;$("save").textContent=pending?"Ulangi penyimpanan":"Simpan transaksi";
   $("discard").hidden=!pending;$("discard").disabled=busy;
   for(const b of $("list").querySelectorAll("button"))b.disabled=busy||!loaded;
  }
  function categories(){
   $("category").replaceChildren(...cats[$("kind").value].map(k=>{const o=E("option",labels[k]);o.value=k;return o;}));
  }
  function clearEntry(){
   pending=null;$("date").value=day();$("kind").value="income";categories();$("amount").value="";$("method").value="cash";$("ref").value=$("desc").value="";
  }
  function clearSummary(){
   loaded=false;total=0;$("list").replaceChildren();$("page").textContent="";
   for(const id of ["income","expense","net","paid","unpaid"])$(id).textContent="—";
   for(const id of ["counts","paid-count","unpaid-count"])$(id).textContent="";
  }
  function getFilters(){
   const p_from=$("from").value,p_to=$("to").value;
   if(!validDate(p_from)||!validDate(p_to)||p_from>p_to||p_to>day()||Date.parse(p_to)-Date.parse(p_from)>366*86400000)throw Error("filter");
   return {p_from,p_to,p_direction:$("direction").value,p_state:$("state").value};
  }
  function reset(){
   epoch++;busy=false;offset=0;clearSummary();const today=day();$("from").value=today.slice(0,8)+"01";$("to").value=today;
   for(const id of ["from","to","date"])$(id).max=today;
   $("direction").value=$("state").value="all";filters=null;clearEntry();say("");say("",true);controls();
  }
  async function run(job,{write=false}={}){
   const t=session().token;if(!t||busy)return;const e=++epoch;busy=true;controls();say("Memuat…",write);
   try{await job(e,t);}
   catch(err){if(current(e,t)){
    if(denied(err)){reset();onDenied(err);}
    else if(write){say("Penyimpanan belum terkonfirmasi. Jika menambah entri, ulangi dengan tombol yang sama agar tidak tercatat ganda. Muat ulang daftar untuk memastikan hasil.",true);}
    else{clearSummary();say("Data belum berhasil dimuat. Periksa koneksi dan coba lagi.");}
   }}finally{if(current(e,t)){busy=false;controls();}}
  }
  function row(r){
   const a=E("article",null,"f53-row"+(r.voided_at?" f53-row-void":""));
   const head=E("div",null,"f53-row-head");head.append(E("strong",labels[r.category]+" · "+(r.voided_at?"Dibatalkan":labels[r.direction])),E("strong",(r.direction==="income"?"+":"−")+money(r.amount_idr),r.direction==="income"?"f53-pos":"f53-neg"));
   a.append(head,E("p",r.entry_date+" WIB · "+labels[r.method]),E("p",r.description));
   if(r.reference)a.append(E("p","Referensi: "+r.reference));
   if(r.voided_at)a.append(E("p","Alasan pembatalan: "+r.void_reason));
   else{const b=E("button","Batalkan catatan","secondary");b.type="button";b.addEventListener("click",()=>voidEntry(r.id));a.append(b);}
   return a;
  }
  async function load(e,t){
   if(!filters)return;const d=await rpc("list",{...filters,p_offset:offset},t);if(!current(e,t))return;
   const a=d?.totals,o=d?.orders_reference;
   if(!integer(d?.count)||!Array.isArray(d.rows)||d.rows.length>25||!d.rows.every(validRow)||!a||!["income","expense","active","voided"].every(k=>integer(a[k]))||!Number.isSafeInteger(a.net)||a.net!==a.income-a.expense||!o||!["paid_count","paid_nominal","unpaid_count","unpaid_nominal"].every(k=>integer(o[k])))throw Error("invalid_list");
   total=d.count;loaded=true;for(const k of ["income","expense","net"])$(k).textContent=money(a[k]);
   $("net").classList.toggle("f53-neg",a.net<0);$("net").classList.toggle("f53-pos",a.net>=0);
   $("counts").textContent=a.active+" entri aktif · "+a.voided+" dibatalkan";
   for(const k of ["paid","unpaid"]){$(k).textContent=money(o[k+"_nominal"]);$(k+"-count").textContent=o[k+"_count"]+" pesanan";}
   $("list").replaceChildren(...d.rows.map(row));if(!d.rows.length)$("list").append(E("p","Belum ada transaksi sesuai filter.","muted"));
   $("page").textContent=(total?Math.min(offset+1,total):0)+"–"+Math.min(offset+d.rows.length,total)+" dari "+total;say("Data terbaru dimuat.");
  }
  function refresh(){
   if(busy)return;try{filters=getFilters();}catch{say("Pilih rentang tanggal yang valid (maksimal 366 hari).");return;}
   offset=0;clearSummary();void run(load);
  }
  function voidEntry(id){
   if(busy||!loaded||!uuid(id))return;const reason=prompt("Alasan pembatalan catatan ini (tidak membatalkan pembayaran asli):");
   if(reason===null)return;if(!reason.trim()||Array.from(reason.trim()).length>300){say("Isi alasan 1–300 karakter.");return;}
   if(!confirm("Batalkan catatan kas ini? Catatan dipertahankan dalam riwayat."))return;
   void run(async(e,t)=>{const r=await rpc("void",{p_id:id,p_reason:reason.trim()},t);if(!current(e,t))return;if(r?.voided!==true)throw Error("invalid_void");offset=0;clearSummary();await load(e,t);if(current(e,t))say("Catatan kas dibatalkan; pembayaran asli tidak diubah.");},{write:true});
  }
  $("kind").addEventListener("change",categories);
  $("filter-form").addEventListener("submit",e=>{e.preventDefault();refresh();});
  $("reload").addEventListener("click",refresh);
  for(const id of ["prev","next"])$(id).addEventListener("click",()=>{if(busy||!loaded)return;const next=offset+(id==="next"?25:-25);if(next<0||next>=total)return;offset=next;clearSummary();void run(load);});
  $("discard").addEventListener("click",()=>{if(busy||!pending||!confirm("Sudah periksa riwayat dan memastikan transaksi belum tercatat? Jangan membuat entri baru jika pencatatan sebelumnya sudah berhasil."))return;pending=null;controls();say("Percobaan dilepas. Periksa data sebelum menyimpan lagi.",true);});
  $("add").addEventListener("submit",ev=>{
   ev.preventDefault();if(busy)return;
   if(!pending){
    const date=$("date").value,kind=$("kind").value,category=$("category").value,amount=Number($("amount").value),method=$("method").value,ref=$("ref").value.trim(),description=$("desc").value.trim();
    if(!validDate(date)||date>day()||!cats[kind]?.includes(category)||!Number.isSafeInteger(amount)||amount<1||amount>1000000000000||!description||Array.from(description).length>300||Array.from(ref).length>100){say("Periksa tanggal, nominal, kategori, dan keterangan.",true);return;}
    if(!confirm("Catat "+labels[kind].toLowerCase()+" "+money(amount)+"? Pastikan uang benar-benar telah diterima/dikeluarkan dan belum dicatat."))return;
    pending={p_nonce:crypto.randomUUID(),p_date:date,p_direction:kind,p_category:category,p_amount:amount,p_method:method,p_reference:ref,p_description:description};
   }
   const payload=pending;
   void run(async(e,t)=>{const r=await rpc("add",payload,t);if(!current(e,t))return;if(!uuid(r?.id)||typeof r.duplicate!=="boolean"||typeof r.voided!=="boolean")throw Error("invalid_add");clearEntry();say(r.voided?"Entri sebelumnya sudah tercatat dan dibatalkan.":r.duplicate?"Entri sudah tercatat; tidak digandakan.":"Transaksi berhasil dicatat.",true);
    if(!filters||payload.p_date<filters.p_from||payload.p_date>filters.p_to){$("from").value=payload.p_date.slice(0,8)+"01";$("to").value=day();if(Date.parse(day())-Date.parse($("from").value)>366*86400000)$("to").value=payload.p_date;$("direction").value=$("state").value="all";filters=getFilters();}
    offset=0;clearSummary();try{await load(e,t);}catch(err){if(current(e,t)){if(denied(err)){reset();onDenied(err);}else say("Entri tersimpan. Muat ulang daftar untuk menampilkan data terbaru.");}}
   },{write:true});
  });
  document.querySelector('[data-tab="finance53"]').addEventListener("click",()=>{if(!busy&&!loaded)refresh();});
  reset();return{reset};
 }
 return {mount};
})();