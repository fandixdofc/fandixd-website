"use strict";
window.FDXNAV35=(()=>{
 const registry=[["home","#home","Home","001",true],["topup","topup.html","Top Up Game","018",true],["game-status","game-status.html","Cek Top Up","019",true],["services","#services","Layanan","003",true],["pricelist","pricelist.html","Pricelist","006",true],["promo","promo.html","Promo","007",false],["order","order.html","Order","008",true],["order-auto","order-otomatis.html","Order Otomatis","009",true],["status","status.html","Cek Status","010",true],["payments","pembayaran.html","Pembayaran","011",true],["search","cari.html","Cari Layanan","004",false],["gallery","#gallery","Karya","005",false],["about","#about","Tentang","002",false],["guide","panduan.html","Cara Order","012",true],["reviews","testimoni.html","Testimoni","013",false],["faq","faq.html","FAQ","014",false],["terms","ketentuan.html","S&K","015",true],["privacy","privasi.html","Privasi","016",true],["contact","kontak.html","Kontak","017",true],["whatsapp","https://wa.me/6281213958463","Hubungi Kami","020",true]].map(([id,href,name,cms,required])=>({id,href,name,cms:"index:"+cms,required}));
 const byId=new Map(registry.map(x=>[x.id,x]));
 const defaults=()=>registry.map(x=>({id:x.id,label:"",hidden:false}));
 const valid=rows=>{
  if(!Array.isArray(rows)||rows.length!==registry.length)return false;
  const seen=new Set();
  for(const x of rows){
   if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).length!==3||!byId.has(x.id)||seen.has(x.id)||typeof x.hidden!=="boolean"||(x.hidden&&byId.get(x.id).required)||typeof x.label!=="string"||Array.from(x.label).length>40||x.label!==x.label.trim()||/[\x00-\x1f\x7f-\x9f]/.test(x.label))return false;
   seen.add(x.id);
  }
  return true;
 };
 const equal=(a,b)=>JSON.stringify(a.map(x=>[x.id,x.label,x.hidden]))===JSON.stringify(b.map(x=>[x.id,x.label,x.hidden]));
 return {registry,byId,defaults,valid,equal};
})();
