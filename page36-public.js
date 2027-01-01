"use strict";
(async()=>{
 const P=window.FDXPAGE36,B=window.FDX32,cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 const title=document.getElementById("p36-title"),desc=document.getElementById("p36-description"),blocks=document.getElementById("p36-blocks");
 const slug=new URLSearchParams(location.search).get("p");
 function unavailable(msg){title.textContent=msg;desc.textContent="Kembali ke beranda untuk melihat layanan lainnya.";document.title="Halaman FANDIXD";}
 if(!P||!B||!P.slugOk(slug)){unavailable("Halaman tidak tersedia");return;}
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)){unavailable("Halaman belum tersedia");return;}
 try{
  const r=await fetch(base+"/rest/v1/rpc/fandixd_page36_public",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_slug:slug}),signal:AbortSignal.timeout(7000),cache:"no-store",credentials:"omit",redirect:"error"});
  if(!r.ok)throw Error("network");const d=await r.json();
  if(!d||!P.contentOk(d)||Object.keys(d).length!==3){unavailable("Halaman tidak tersedia");return;}
  const nodes=d.blocks.filter(b=>!b.hidden).map(b=>B.block(b));
  title.textContent=d.title;desc.textContent=d.description;desc.hidden=!d.description;blocks.replaceChildren(...nodes);
  document.title=d.title+" | FANDIXD";document.querySelector('meta[name="description"]').content=d.description||d.title;
 }catch{unavailable("Gagal memuat halaman");}
})();
