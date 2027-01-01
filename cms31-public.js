(() => {
 "use strict";
 const cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return;
 const page=(location.pathname.split("/").pop()||"index.html").replace(/\.html$/,"");
 if(!/^[a-z][a-z0-9-]{0,40}$/.test(page))return;
 const imageUrl=s=>/^assets\/(0[1-9]-[a-z-]+|10-[a-z-]+|brand-(banner|character|logo))\.webp$/.test(s)?s:/^cms31\/[a-f0-9-]{36}\.jpg$/.test(s)?base+"/storage/v1/object/public/fandixd-cms31/"+s.slice(6):null;
 const validLink=(s,old)=>{try{return /^https:\/\/(www\.)?(instagram\.com|t\.me|github\.com)\/[A-Za-z0-9_.-]+\/?$/.test(s)&&new URL(s).hostname.replace(/^www\./,"")===new URL(old).hostname.replace(/^www\./,"");}catch{return false;}};
 function apply(values){
  if(!values||typeof values!=="object"||Array.isArray(values))return;
  const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_COMMENT);let comment;
  while((comment=walk.nextNode())){
   if(!comment.data.startsWith("cms31:"))continue;
   const k=comment.data.slice(6),text=comment.nextSibling,v=values[k];
   if(typeof v!=="string"||v.length>2500||!v.trim()||text?.nodeType!==Node.TEXT_NODE)continue;
   const old=text.nodeValue;text.nodeValue=(old.match(/^\s*/)?.[0]||"")+v+(old.match(/\s*$/)?.[0]||"");
  }
  document.querySelectorAll("[data-cms31-image]").forEach(img=>{
   const v=values[img.dataset.cms31Image];if(typeof v!=="string")return;
   const url=imageUrl(v);if(!url)return;
   img.src=url;const poster=img.closest(".poster-button");if(poster)poster.dataset.image=url;
  });
  document.querySelectorAll("[data-cms31-link]").forEach(a=>{
   const v=values[a.dataset.cms31Link];if(typeof v!=="string"||!validLink(v,a.href))return;
   a.href=v;
   if(a.closest(".contact-links")){const b=a.querySelector("b");if(b)b.textContent=(new URL(v).hostname.includes("github")?"github.com/":"@")+new URL(v).pathname.replace(/^\/|\/$/g,"")+" ↗";}
  });
  document.dispatchEvent(new Event("fandixd:cms31-ready"));
 }
 async function run(){
  try{
   const r=await fetch(base+"/rest/v1/rpc/fandixd_cms31_public",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_page:page}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(7000)});
   if(!r.ok)return;const data=await r.json();apply(data.values);
  }catch{/* Static original content remains visible when offline or DB not ready. */}
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run,{once:true});else run();
})();
