"use strict";
window.FDXCRM52=(()=>{
 const segments={new:"Baru",active:"Aktif",loyal:"Loyal",vip:"VIP"};
 const uuid=s=>typeof s==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 const date=s=>s==null?"—":new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(s))+" WIB";
 const money=n=>n==null?"Belum ditetapkan":new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
 const validDay=s=>s===null||typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s);
 const validRow=r=>r&&uuid(r.id)&&typeof r.display_name==="string"&&Object.hasOwn(segments,r.segment)&&count(r.orders)&&count(r.paid)&&count(r.paid_idr)&&validDay(r.followup);
 function mount({rpc,session,denied,onDenied,statuses,payments}){
  const $=id=>document.getElementById("crm52-"+id), E=(t,s,cls)=>{const n=document.createElement(t);if(s!==null)n.textContent=String(s);if(cls)n.className=cls;return n;};
  const kinds=["orders","chat","notes"];
  let epoch=0,busy=false,loaded=false,offset=0,total=0,query="",filter="all",selected=null,customer=null,more={},pages={orders:0,chat:0,notes:0};
  const current=(e,t)=>e===epoch&&session().token===t;
  const say=(s,detail=false)=>$(detail?"detail-status":"status").textContent=s;
  const dirty=()=>$("note").value.trim()!==""||!!customer&&($("vip").checked!==customer.vip||$("followup").value!==(customer.followup||""));
  const discard=()=>!dirty()||confirm("Buang perubahan CRM yang belum disimpan?");
  function controls(){
   for(const id of ["reload","query","filter","close"])$(id).disabled=busy;
   $("prev").disabled=busy||offset===0;$("next").disabled=busy||offset+25>=total;
   $("save").disabled=busy||!customer;$("vip").disabled=busy||!customer;$("followup").disabled=busy||!customer;$("note").disabled=busy||!customer;
   for(const k of kinds){$(k+"-prev").disabled=busy||!customer||pages[k]===0;$(k+"-next").disabled=busy||!customer||!more[k];}
   for(const b of $("list").querySelectorAll("button"))b.disabled=busy;
  }
  function close(){
   selected=customer=null;pages={orders:0,chat:0,notes:0};more={};$("detail").hidden=true;$("name").textContent=$("info").textContent=$("summary").textContent="";$("vip").checked=false;$("followup").value=$("note").value="";say("",true);
   for(const k of kinds)$(k).replaceChildren();controls();
  }
  function reset(){
   epoch++;busy=loaded=false;offset=total=0;query="";filter="all";$("query").value="";$("filter").value="all";$("list").replaceChildren();$("page").textContent="";
   for(const id of ["total","new","active","loyal","vip-count","followup-count"])$(id).textContent="—";say("");close();
  }
  async function run(job,detail=false){
   const t=session().token;if(!t||busy)return;const e=++epoch;busy=true;controls();say("Memuat…",detail);
   try{await job(e,t);}catch(err){if(current(e,t)){if(denied(err)){reset();onDenied(err);}else{if(detail){customer=null;}say("Permintaan belum terkonfirmasi. Muat ulang dan periksa data sebelum menyimpan ulang.",detail);}}}
   finally{if(current(e,t)){busy=false;controls();}}
  }
  function card(r){
   const el=E("article",null,"crm52-card"),head=E("div",null);
   head.append(E("h3",r.display_name),E("p",segments[r.segment]+" · "+r.orders+" pesanan · "+r.paid+" lunas"),E("p","Nominal lunas: "+money(r.paid_idr)+" · Follow-up: "+(r.followup||"—")),E("p","Live Chat: "+(r.chat_state==="open"?"Terbuka":r.chat_state==="resolved"?"Selesai":"Belum ada")));
   const b=E("button","Lihat profil","secondary");b.type="button";b.addEventListener("click",()=>open(r.id));el.append(head,b);return el;
  }
  async function loadList(e,t){
   const d=await rpc("list",{p_query:query,p_filter:filter,p_offset:offset},t);if(!current(e,t))return;
   if(!d||!count(d.count)||!Array.isArray(d.rows)||d.rows.length>25||!d.rows.every(validRow)||!["total","new","active","loyal","vip","followup"].every(k=>count(d.stats?.[k])))throw Error("invalid_list");
   loaded=true;total=d.count;for(const k of ["total","new","active","loyal","vip","followup"])$(k==="vip"||k==="followup"?k+"-count":k).textContent=String(d.stats[k]);
   $("list").replaceChildren(...d.rows.map(card));if(!d.rows.length)$("list").append(E("p","Tidak ada pelanggan sesuai filter.","muted"));$("page").textContent=(total?Math.min(offset+1,total):0)+"–"+Math.min(offset+d.rows.length,total)+" dari "+total;say("Data terbaru dimuat.");
  }
  function renderHistory(k,arr){
   more[k]=arr.length>20;const rows=arr.slice(0,20).map(x=>{
    const a=E("article",null,"crm52-row");
    if(k==="orders")a.append(E("strong",x.order_number+" · "+x.service_name),E("p",money(x.amount_idr)+" · "+(statuses[x.order_status]||"Status tidak diketahui")+" · "+(payments[x.payment_status]||"Status tidak diketahui")),E("p",date(x.created_at)));
    else a.append(E("strong",k==="notes"?"Catatan admin":x.sender_role==="admin"?"Admin":"Pelanggan"),E("p",x.body),E("p",date(x.created_at)));
    return a;
   });$(k).replaceChildren(...rows);if(!rows.length)$(k).append(E("p","Belum ada data.","muted"));
  }
  async function loadDetail(e,t){
   const id=selected,d=await rpc("detail",{p_customer:id,p_orders:pages.orders,p_chat:pages.chat,p_notes:pages.notes},t);if(!current(e,t)||id!==selected)return;
   const r=d?.customer;
   if(!validRow(r)||r.id!==id||!count(r.revision)||typeof r.vip!=="boolean"||typeof r.email!=="string"||!kinds.every(k=>Array.isArray(d[k])&&d[k].length<=21))throw Error("invalid_detail");
   customer=r;$("name").textContent=r.display_name;$("info").textContent=r.email+" · Terdaftar "+date(r.created_at);$("summary").textContent=segments[r.segment]+" · "+r.orders+" pesanan · "+money(r.paid_idr)+" nominal lunas";$("vip").checked=r.vip;$("followup").value=r.followup||"";$("note").value="";
   for(const k of kinds)renderHistory(k,d[k]);$("detail").hidden=false;say("Detail terbaru dimuat.",true);
  }
  function open(id){if(busy||!uuid(id)||!discard())return;close();selected=id;$("detail").hidden=false;void run(loadDetail,true);}
  function refresh(){if(busy||!discard())return;close();offset=0;query=$("query").value.trim();filter=$("filter").value;void run(loadList);}
  $("search-form").addEventListener("submit",e=>{e.preventDefault();refresh();});$("reload").addEventListener("click",refresh);
  $("prev").addEventListener("click",()=>{if(!busy&&offset>0&&discard()){close();offset=Math.max(0,offset-25);void run(loadList);}});
  $("next").addEventListener("click",()=>{if(!busy&&offset+25<total&&discard()){close();offset+=25;void run(loadList);}});
  $("close").addEventListener("click",()=>{if(!busy&&discard())close();});
  for(const k of kinds)for(const dir of ["prev","next"])$(k+"-"+dir).addEventListener("click",()=>{if(!busy&&customer&&discard()){pages[k]=Math.max(0,pages[k]+(dir==="next"?20:-20));void run(loadDetail,true);}});
  $("save-form").addEventListener("submit",e=>{
   e.preventDefault();if(busy||!customer||!dirty())return;
   const note=$("note").value.trim(),followup=$("followup").value||null,vip=$("vip").checked,revision=customer.revision,id=selected;
   if(Array.from(note).length>1000||!validDay(followup)){say("Periksa tanggal dan panjang catatan.",true);return;}
   void run(async(e,t)=>{
    const r=await rpc("save",{p_customer:id,p_revision:revision,p_vip:vip,p_followup:followup,p_note:note},t);
    if(!current(e,t))return;
    if(r?.saved===false){customer=null;say("Data berubah di sesi lain atau penyimpanan sebelumnya telah berhasil. Buka ulang profil sebelum mengubah lagi.",true);return;}
    if(r?.saved!==true||!count(r.revision))throw Error("invalid_save");
    pages.notes=0;await loadDetail(e,t);if(!current(e,t))return;await loadList(e,t);if(current(e,t))say("CRM tersimpan.",true);
   },true);
  });
  document.querySelector('[data-tab="crm52"]').addEventListener("click",()=>{if(!loaded&&!busy)void run(loadList);});
  reset();return{reset};
 }
 return {mount};
})();
