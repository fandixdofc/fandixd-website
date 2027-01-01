"use strict";
(async()=>{
 const B=window.FDX32,cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 const page=(location.pathname.split("/").pop()||"index.html").replace(/\.html$/,"");
 if(!B||!Object.hasOwn(B.pages,page)||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return;
 try{
  const r=await fetch(base+"/rest/v1/rpc/fandixd_builder32_public",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_page:page}),signal:AbortSignal.timeout(6000),cache:"no-store",credentials:"omit",redirect:"error"});
  if(!r.ok)return;
  const rows=await r.json();if(!B.valid(page,rows))return;
  const main=document.querySelector("main");if(!main)return;
  const anchor=page==="index"?document.getElementById("contact"):null;
  if(page==="index"&&(!anchor||anchor.parentNode!==main||Object.keys(B.sections).some(id=>document.getElementById(id)?.parentNode!==main)))return;
  const built=rows.map(b=>({b,node:b.kind==="section"?document.getElementById(b.id):B.block(b)}));
  for(const {b,node} of built){
   node.classList.toggle("fdx32-hidden",b.hidden);
   main.insertBefore(node,anchor);
   if(b.kind==="section"&&b.hidden){
    for(const a of document.querySelectorAll('a[href="#'+b.id+'"]')){
     if(a.classList.contains("scroll-cue"))a.href="#services";else a.classList.add("fdx32-hidden");
    }
   }
  }
 }catch{/* Original static site remains available if the builder is unavailable. */}
})();
