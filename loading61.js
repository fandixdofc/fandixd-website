"use strict";
(()=>{
 // This overlay never interrupts requests, checkout, or navigation.
 if(!document.body||document.getElementById("fdx-loading61"))return;
 const start=performance.now(), reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 let cinematic=false;
 try{const page=location.pathname.split('/').pop();const pref=JSON.parse(localStorage.getItem('fandixd.visual615.v1')||'null');const fine=matchMedia('(hover: hover) and (pointer: fine)').matches;
 if((page===''||page==='index.html')&&!reduced&&fine&&!matchMedia('(max-width: 760px)').matches&&!navigator.connection?.saveData&&!(navigator.deviceMemory&&navigator.deviceMemory<=2)&&!(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)&&(pref?.mode==='ultra'||!pref?.mode||pref.mode==='auto')&&pref?.effects?.intro!==false&&!sessionStorage.getItem('fandixd.premium.intro.v1')){cinematic=true;sessionStorage.setItem('fandixd.premium.intro.v1','1');}}catch{}

 const make=(className,tag="div")=>{const e=document.createElement(tag);if(className)e.className=className;return e;};
 const root=make("");root.id="fdx-loading61";
 try{const v=JSON.parse(localStorage.getItem("fandixd.visual2.v1")||"null"),p=JSON.parse(localStorage.getItem("fandixd.visual615.v1")||"null");if(!reduced&&v?.effects?.loading!==false&&p?.mode!=="lite"&&!navigator.connection?.saveData&&!(navigator.deviceMemory&&navigator.deviceMemory<=2))root.classList.add("fdx-v2-loading");}catch{}root.setAttribute("role","status");root.setAttribute("aria-live","polite");
 const card=make("fdx-loading61-card"),emblem=make("fdx-loading61-emblem"),logo=make("fdx-loading61-logo"),ring=make("fdx-loading61-ring"),track=make("fdx-loading61-track"),label=make("fdx-loading61-text","p");
 const img=make("","img");img.alt="";img.width=130;img.height=130;img.decoding="async";img.addEventListener("error",()=>img.remove(),{once:true});img.src="assets/brand-logo.webp";
 ring.setAttribute("aria-hidden","true");track.setAttribute("aria-hidden","true");label.textContent="Loading…";
 logo.append(img);emblem.append(logo,ring);card.append(emblem,label,track);root.append(card);
 if(cinematic){root.classList.add('fdx-premium-intro');label.textContent='FANDIXD DIGITAL CREATIVE';const subtitle=make('fdx-premium-intro-sub','p');subtitle.textContent='CREATE WITHOUT LIMITS';const skip=make('fdx-premium-intro-skip','button');skip.type='button';skip.textContent='Lewati intro';skip.addEventListener('click',()=>remove());card.append(subtitle,skip);}
 let closed=false,hardTimer=0,softTimer=0;
 function remove(){if(closed)return;closed=true;clearTimeout(hardTimer);clearTimeout(softTimer);root.remove();}
 function finish(){if(closed)return;clearTimeout(softTimer);softTimer=setTimeout(()=>{if(closed)return;root.classList.add("fdx-loading61-exit");root.setAttribute("aria-hidden","true");setTimeout(remove,reduced?0:240);},Math.max(0,(reduced?0:cinematic?740:440)-(performance.now()-start)));}
 // Deadline includes stalled images or scripts. Back/forward cache cannot retain the overlay.
 hardTimer=setTimeout(remove,cinematic?1100:3200);
 window.addEventListener("load",finish,{once:true});
 window.addEventListener("pageshow",e=>{if(e.persisted)remove();});
 window.addEventListener("pagehide",remove,{once:true});
 document.body.prepend(root);
 if(document.readyState==="complete")finish();
})();

