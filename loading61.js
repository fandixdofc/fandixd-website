"use strict";
(()=>{
 // This overlay never interrupts requests, checkout, or navigation.
 if(!document.body||document.getElementById("fdx-loading61"))return;
 const start=performance.now(), reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 const make=(className,tag="div")=>{const e=document.createElement(tag);if(className)e.className=className;return e;};
 const root=make("");root.id="fdx-loading61";root.setAttribute("role","status");root.setAttribute("aria-live","polite");
 const card=make("fdx-loading61-card"),emblem=make("fdx-loading61-emblem"),logo=make("fdx-loading61-logo"),ring=make("fdx-loading61-ring"),track=make("fdx-loading61-track"),label=make("fdx-loading61-text","p");
 const img=make("","img");img.alt="";img.width=130;img.height=130;img.decoding="async";img.addEventListener("error",()=>img.remove(),{once:true});img.src="assets/brand-logo.webp";
 ring.setAttribute("aria-hidden","true");track.setAttribute("aria-hidden","true");label.textContent="Loading…";
 logo.append(img);emblem.append(logo,ring);card.append(emblem,label,track);root.append(card);
 let closed=false,hardTimer=0,softTimer=0;
 function remove(){if(closed)return;closed=true;clearTimeout(hardTimer);clearTimeout(softTimer);root.remove();}
 function finish(){if(closed)return;clearTimeout(softTimer);softTimer=setTimeout(()=>{if(closed)return;root.classList.add("fdx-loading61-exit");root.setAttribute("aria-hidden","true");setTimeout(remove,reduced?0:240);},Math.max(0,(reduced?0:440)-(performance.now()-start)));}
 // Deadline includes stalled images or scripts. Back/forward cache cannot retain the overlay.
 hardTimer=setTimeout(remove,3200);
 window.addEventListener("load",finish,{once:true});
 window.addEventListener("pageshow",e=>{if(e.persisted)remove();});
 window.addEventListener("pagehide",remove,{once:true});
 document.body.prepend(root);
 if(document.readyState==="complete")finish();
})();
