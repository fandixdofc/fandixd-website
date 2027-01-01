"use strict";
(async()=>{
 const cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 const allowed=["index.html","topup.html","pricelist.html","promo.html","faq.html","kontak.html","panduan.html","ketentuan.html","privasi.html","testimoni.html"];
 const path=location.pathname.split("/").pop()||"index.html";
 if(!allowed.includes(path)||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return;
 const valid=(v,n,min=0)=>typeof v==="string"&&v.trim().length>=min&&v.length<=n&&!/[\x00-\x1f\x7f]/.test(v);
 try{
  const q=new URLSearchParams({path:"eq."+path,stage:"eq.live",select:"title,description,share_title,share_description,image,noindex"});
  const r=await fetch(base+"/rest/v1/fandixd_seo37?"+q,{headers:{apikey:key},cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!r.ok)return;
  const [d]=await r.json();
  if(!d||!valid(d.title,100,1)||!valid(d.description,300,1)||!valid(d.share_title,100)||!valid(d.share_description,300)||!["assets/brand-logo.webp","assets/brand-banner.webp","assets/brand-character.webp"].includes(d.image)||typeof d.noindex!=="boolean")return;
  const meta=(selector,value)=>{const m=document.querySelector(selector);if(m)m.content=value;};
  document.title=d.title;meta('meta[name="description"]',d.description);
  meta('meta[property="og:title"]',d.share_title||d.title);meta('meta[property="og:description"]',d.share_description||d.description);
  meta('meta[property="og:image"]',new URL(d.image,location.href).href);
  if(d.noindex)meta('meta[name="robots"]',"noindex,follow");
 }catch{/* HTML defaults remain intact */}
})();
