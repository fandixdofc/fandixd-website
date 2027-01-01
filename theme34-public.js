"use strict";
(async()=>{
 const T=window.FDXTHEME34,cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 if(!T||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return;
 try{
  const r=await fetch(base+"/rest/v1/rpc/fandixd_theme34_public",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:"{}",signal:AbortSignal.timeout(5000),cache:"no-store",credentials:"omit",redirect:"error"});
  if(!r.ok)return;const t=await r.json();if(!T.valid(t)||!t.enabled)return;
  const el=document.documentElement,page=(location.pathname.split("/").pop()||"index.html").replace(/\.html$/,"");
  if(!T.style(el,t))return;
  el.classList.add("fdx34-active",["order","order-otomatis","pembayaran","status","topup","game-status"].includes(page)?"fdx34-transaction":"fdx34-info");
  if(page==="index")el.classList.add("fdx34-home");
  if(page==="topup")el.classList.add("fdx34-topup");
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=t.bg;
 }catch{/* Keep original branded style whenever the theme cannot be loaded. */}
})();
