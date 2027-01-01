"use strict";
(async()=>{
 const P=window.FDXPAGE36,cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 const nav=document.getElementById("nav");
 if(!P||!nav||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return;
 try{
  const r=await fetch(base+"/rest/v1/rpc/fandixd_page36_menu",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:"{}",signal:AbortSignal.timeout(6000),cache:"no-store",credentials:"omit",redirect:"error"});
  if(!r.ok)return;const rows=await r.json();if(!Array.isArray(rows)||rows.length>60)return;
  const seen=new Set(),links=[];
  for(const d of rows){
   if(!d||!P.slugOk(d.slug)||seen.has(d.slug)||typeof d.label!=="string"||!d.label.trim()||Array.from(d.label).length>40)return;
   seen.add(d.slug);const a=document.createElement("a");a.href=P.url(d.slug);a.textContent=d.label;a.dataset.page36=d.slug;links.push(a);
  }
  function place(){
   const anchor=nav.querySelector("a.nav-cta");
   if(!anchor)return;
   // A second pass after Navigation Manager reorders the original links.
   for(const a of links)nav.insertBefore(a,anchor);
  }
  document.addEventListener("fandixd:nav35-ready",place);place();
 }catch{/* Existing site navigation is unaffected. */}
})();
