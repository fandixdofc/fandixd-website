"use strict";
(()=>{
 const cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 const page=location.pathname.split("/").pop()||"index.html";
 const allowed=["index.html","topup.html","pricelist.html","promo.html","faq.html","kontak.html","panduan.html","ketentuan.html","privasi.html","testimoni.html","cari.html","order.html","order-otomatis.html","status.html","game-status.html","pembayaran.html","page.html"];
 if(!allowed.includes(page)||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return;
 const pref="fandixd_analytics_disabled",signalOff=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==="1"||window.doNotTrack==="1";
 function disabled(){try{return signalOff()||localStorage.getItem(pref)==="1";}catch{return true;}}
 function setChoice(off){try{if(off)localStorage.setItem(pref,"1");else localStorage.removeItem(pref);return true;}catch{return false;}}
 const ua=navigator.userAgent||"";
 const device=/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?"tablet":/Mobi|Android|iPhone|iPod/i.test(ua)?"mobile":"desktop";
 const last=new Map();
 function record(event){if(disabled())return;const now=Date.now();if(last.has(event)&&now-last.get(event)<2500)return;last.set(event,now);
  try{fetch(base+"/rest/v1/rpc/fandixd_analytics38_record",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_page:page,p_device:device,p_event:event}),keepalive:true,credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"}).catch(()=>{});}catch{}
 }
 function choice(){const btn=document.getElementById("a38-optout"),status=document.getElementById("a38-privacy-status");if(!btn||!status)return;
  function paint(){btn.textContent=disabled()?"Aktifkan statistik anonim":"Nonaktifkan statistik anonim";btn.disabled=signalOff();status.textContent=signalOff()?"Preferensi privasi browser dihormati: statistik dinonaktifkan.":disabled()?"Statistik dinonaktifkan untuk browser ini.":"Statistik anonim diaktifkan untuk browser ini.";}
  btn.addEventListener("click",()=>{if(setChoice(!disabled()))paint();else status.textContent="Preferensi tidak dapat disimpan; statistik tidak dikirim jika penyimpanan diblokir.";});paint();
 }
 choice();
 // No tracking of URL query strings, referrers, inputs, account/game IDs or user agent values.
 if(document.visibilityState==="prerender"){document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")record("view");},{once:true});}else record("view");
 document.addEventListener("click",e=>{if(!e.isTrusted||e.defaultPrevented)return;const a=e.target instanceof Element?e.target.closest("a[href]"):null;if(!a||a.getAttribute("aria-disabled")==="true")return;let url;try{url=new URL(a.href,location.href);}catch{return;}
  if(page==="topup.html"&&["checkout","mobile-checkout"].includes(a.id)&&url.origin==="https://omnisaku.com"&&/^\/toko\/fandixd\/beli\/\d{1,12}$/.test(url.pathname)){record("checkout_click");return;}
  if(url.origin!==location.origin)return;const root=new URL("./",location.href).pathname;if(!url.pathname.startsWith(root))return;const target=url.pathname.slice(root.length);if(target==="order.html"||target==="order-otomatis.html")record("order_click");else if(target==="topup.html")record("topup_click");
 },{capture:true,passive:true});
})();
