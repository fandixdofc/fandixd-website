"use strict";
window.FDXCUSTOMERS44=(()=>{
 const PAGE=25,MAX=250;
 function normalizePhone(v){
  if(typeof v!=="string"||v.length>40||!/^[+\d\s().-]+$/.test(v.trim()))return null;
  let n=v.trim().replace(/[\s().-]/g,"").replace(/^\+/,"");
  if(/^08\d+$/.test(n))n="62"+n.slice(1);
  if(/^8\d{8,12}$/.test(n))return null; // An absent country code is ambiguous.
  return /^[1-9][0-9]{7,14}$/.test(n)?n:null;
 }
 const amount=v=>(typeof v==="number"||typeof v==="string"&&/^\d+$/.test(v))&&Number.isSafeInteger(Number(v))&&Number(v)>=0&&Number(v)<=1000000000?Number(v):null;
 const date=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))?Date.parse(v):0;
 const money=v=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(v);
 const stamp=v=>date(v)?new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(v))+" WIB":"—";
 const str=(v,max=120)=>typeof v==="string"?v.slice(0,max):"";
 function sanitize(row){
  if(!row||typeof row.id!=="string"||!row.id||typeof row.created_at!=="string")return null;
  // Do not retain order details, user IDs beyond the order identity, or any extra response fields.
  return {id:row.id,phone:normalizePhone(row.customer_whatsapp),name:str(row.customer_name),number:str(row.order_number),service:str(row.service_name),amount:amount(row.amount_idr),orderStatus:str(row.order_status,50),paymentStatus:str(row.payment_status,50),createdAt:row.created_at};
 }
 function group(rows){
  const map=new Map();let invalid=0;
  for(const r of rows){if(!r.phone){invalid++;continue;}let x=map.get(r.phone);
   if(!x){x={phone:r.phone,name:r.name||"Nama belum tercatat",orders:[],paid:0,last:r.createdAt};map.set(r.phone,x);}
   if(date(r.createdAt)>date(x.last)){x.last=r.createdAt;if(r.name)x.name=r.name;}
   x.orders.push(r);if(r.paymentStatus==="paid"&&r.amount!==null)x.paid+=r.amount;
  }
  const customers=[...map.values()].sort((a,b)=>date(b.last)-date(a.last));
  customers.forEach(x=>x.orders.sort((a,b)=>date(b.createdAt)-date(a.createdAt)));
  return {customers,invalid};
 }
 function match(c,q){
  if(!q)return true;const lower=q.toLowerCase();const digits=q.replace(/[\s+().-]/g,"");
  return (digits&&/^\d+$/.test(digits)&&(c.phone.includes(digits)||(/^0/.test(digits)&&c.phone.includes("62"+digits.slice(1)))))||c.orders.some(r=>[r.name,r.number,r.service].some(v=>v.toLowerCase().includes(lower)));
 }
 function mount({rpc,session,denied,onDenied,statuses,payments}){
  const $=id=>document.getElementById("c44-"+id),E=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=String(t);if(cls)n.className=cls;return n;};
  let rows=[],count=0,offset=0,busy=false,loaded=false,epoch=0;
  const say=(s)=>{$("status").textContent=s;};
  const fmt=(k,dict)=>Object.hasOwn(dict,k)?dict[k]:"Tidak diketahui";
  function card(c){
   const item=E("article",null,"c44-card"),head=E("div",null,"c44-head"),name=E("div");
   name.append(E("h3",c.name),E("p","WhatsApp: +"+c.phone.slice(0,2)+" ••••• "+c.phone.slice(-4)));
   head.append(name,E("span",c.orders.length>1?"Berulang":"1 pesanan","c44-chip"));item.append(head);
   const stats=E("div",null,"c44-values");
   for(const [lab,val] of [["Pesanan dimuat",c.orders.length],["Nominal berstatus lunas",money(c.paid)],["Pesanan terakhir",stamp(c.last)]]){const d=E("div");d.append(E("span",lab),E("strong",val));stats.append(d);}item.append(stats);
   const detail=E("details");detail.append(E("summary","Lihat kontak dan riwayat ("+c.orders.length+")"),E("p","Nomor: +"+c.phone));
   const a=E("a","Hubungi WhatsApp","c44-contact");a.href="https://wa.me/"+c.phone;a.target="_blank";a.rel="noopener noreferrer";detail.append(a);
   for(const r of c.orders){const d=E("div",null,"c44-history");d.append(E("strong",(r.number||"Tanpa nomor")+" · "+(r.service||"Layanan")),E("p",stamp(r.createdAt)+" · "+(r.amount===null?"Belum ada nominal":money(r.amount))),E("p",fmt(r.orderStatus,statuses)+" · "+fmt(r.paymentStatus,payments)));if(r.name&&r.name!==c.name)d.append(E("p","Nama pada pesanan: "+r.name));detail.append(d);}
   item.append(detail);return item;
  }
  function controls(){
   $("reload").disabled=busy;$("more").disabled=busy||offset>=Math.min(count,MAX);$("more").hidden=!loaded||offset>=Math.min(count,MAX);$("search").disabled=!loaded;$("filter").disabled=!loaded;
  }
  function render(){
   if(!loaded){controls();return;}
   const {customers,invalid}=group(rows),q=$("search").value.trim(),f=$("filter").value;
   $("total").textContent=customers.length;$("repeat").textContent=customers.filter(c=>c.orders.length>1).length;$("orders").textContent=rows.length;
   const matched=customers.filter(c=>match(c,q)&&(f==="all"||(f==="repeat"?c.orders.length>1:c.orders.length===1)));
   $("scope").textContent=rows.length+" pesanan unik dimuat dari "+count+" pesanan saat permintaan terakhir. "+matched.length+" kontak sesuai filter. "+invalid+" pesanan tanpa nomor valid. Maksimum "+MAX+" pesanan terbaru; riwayat dan nominal hanya berdasarkan data ini.";
   $("list").replaceChildren(...matched.map(card));if(!matched.length)$("list").append(E("p",customers.length?"Tidak ada pelanggan sesuai pencarian.":"Belum ada pelanggan dengan nomor valid.","c44-empty"));controls();
  }
  function reset(){
   epoch++;rows=[];count=offset=0;busy=loaded=false;$("search").value="";$("filter").value="all";for(const id of ["total","repeat","orders"])$(id).textContent="—";$("scope").textContent="";$("list").replaceChildren();say("");controls();
  }
  async function load(replace){
   const access=session().token;if(!access||busy)return;const own=++epoch;busy=true;controls();say("Memuat data pelanggan…");
   const start=replace?0:offset;
   try{
    const r=await rpc("fandixd_admin_pro_list",{p_query:"",p_filter:"all",p_offset:start},access);
    if(own!==epoch||access!==session().token)return;
    if(!r||!Array.isArray(r.orders)||r.orders.length>PAGE||!Number.isSafeInteger(Number(r.count))||Number(r.count)<0)throw Error("invalid_response");
    const clean=r.orders.map(sanitize);if(clean.some(x=>!x))throw Error("invalid_order");
    const byId=new Map((replace?[]:rows).map(x=>[x.id,x]));for(const x of clean)byId.set(x.id,x);
    rows=[...byId.values()].slice(0,MAX);count=Number(r.count);offset=start+r.orders.length;loaded=true;
    if(r.orders.length===0)offset=Math.min(count,MAX);
    say("Data berhasil dimuat.");render();
   }catch(e){if(own===epoch&&access===session().token){if(denied(e))onDenied(e);else say("Gagal memuat pelanggan. Coba muat ulang.");}}
   finally{if(own===epoch&&access===session().token){busy=false;controls();}}
  }
  $("reload").onclick=()=>load(true);$("more").onclick=()=>load(false);$("search").oninput=render;$("filter").onchange=render;
  document.querySelector('[data-tab="customers"]').addEventListener("click",()=>{if(!loaded)load(true);});
  reset();return {reset};
 }
 return {mount,normalizePhone,sanitize,group,match};
})();