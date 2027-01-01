"use strict";
(async()=>{
 const N=window.FDXNAV35,cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 const nav=document.getElementById("nav");
 if(!N||!nav||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return;
 const anchors=new Map();
 for(const item of N.registry){
  const a=[...nav.children].filter(x=>x.matches("a[href]")&&x.getAttribute("href")===item.href);
  if(a.length!==1)return;anchors.set(item.id,a[0]);
 }
 if(anchors.size!==nav.children.length)return;
 function refreshControls(){document.dispatchEvent(new Event("fandixd:nav35-ready"));}
 try{
  const r=await fetch(base+"/rest/v1/rpc/fandixd_nav35_public",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:"{}",signal:AbortSignal.timeout(6000),cache:"no-store",credentials:"omit",redirect:"error"});
  if(!r.ok)return;const rows=await r.json();if(!N.valid(rows))return;
  function applyLabels(){
   for(const row of rows){
    if(!row.label)continue;
    const a=anchors.get(row.id),comment=[...a.childNodes].find(n=>n.nodeType===Node.COMMENT_NODE&&n.data==="cms31:"+N.byId.get(row.id).cms);
    const text=comment?.nextSibling;
    if(text?.nodeType===Node.TEXT_NODE)text.nodeValue=row.label+(row.id==="whatsapp"?" ":"");
   }
   refreshControls();
  }
  // Keep original anchors, destination, CMS markers, event handlers and builder visibility.
  for(const row of rows){const a=anchors.get(row.id);a.classList.toggle("fdx35-hidden",row.hidden);nav.append(a);}
  document.addEventListener("fandixd:cms31-ready",applyLabels);
  applyLabels();
 }catch{/* Original nav remains functional when settings fail to load. */}
})();
