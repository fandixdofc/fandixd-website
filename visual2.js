"use strict";
(()=>{
 if(window.FDXVisual2)return;
 const root=document.documentElement,KEY="fandixd.visual2.v1",reduce=matchMedia("(prefers-reduced-motion: reduce)"),fine=matchMedia("(hover:hover) and (pointer:fine)"),mobile=matchMedia("(max-width:760px)");
 const page=location.pathname.split("/").pop()||"index.html",sensitive=/^(akun|order|order-otomatis|pembayaran|status|game-status|topup)\.html$/i.test(page);
 const labels={hero:"Hologram 3D",mascot:"XD.AI hidup",cards:"Kartu 3D",city:"Cyber City",nav:"Navigasi hologram",achievement:"Achievement",ripple:"Neon Ripple",magnetic:"Magnetic Button",burst:"Partikel sukses",glitch:"Cyber Glitch",aurora:"Aurora",transition:"Transisi halaman",qr:"Bingkai pembayaran",banner:"Banner game",island:"Notifikasi kapsul",galaxy:"Galaxy interaktif",scrollbar:"Scrollbar neon",rgb:"Adaptive RGB",loading:"Loading premium",ambient:"Ambient Sound"};
 const defaults=Object.fromEntries(Object.keys(labels).map(k=>[k,k!=="ambient"]));
 function read(){try{const obj=JSON.parse(localStorage.getItem(KEY)||"null"),effects={...defaults};for(const k of Object.keys(defaults))if(typeof obj?.effects?.[k]==="boolean")effects[k]=obj.effects[k];return effects}catch{return {...defaults}}}
 let pref=read(),tier=null,rewards=new Map(),timer=0,frame=0,pointer=null,magnet=null,scene=null,hero=null,notice=null,noticeTimer=0,burstTimer=0,burstNode=null;
 const $=(s,el=document)=>el.querySelector(s),el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
 const limited=()=>!!(navigator.connection?.saveData||(navigator.deviceMemory&&navigator.deviceMemory<=2));
 function mode(){if(reduce.matches||limited()||root.dataset.fdxFxMode==="lite")return "lite";return root.dataset.fdxFxMode==="ultra"&&!mobile.matches&&fine.matches?"ultra":"balanced"}
 const heavy=()=>mode()==="ultra"&&!sensitive&&!document.hidden;
 function allows(k){return pref[k]===true&&mode()!=="lite"&&!document.hidden&&!(k==="cards"&&sensitive);}
 const sceneAllowed=k=>allows(k)&&!sensitive;
 const nodePanel=$(".fdx-fx-panel");
 const section=el("fieldset","fdx-v2-settings"),legend=el("legend",null,"Visual Experience 2.0"),grid=el("div","fdx-fx-options"),note=el("p","fdx-fx-hint");
 const toggles=[];
 for(const [k,label] of Object.entries(labels)){const b=el("button",null,label);b.type="button";b.addEventListener("click",e=>{pref[k]=!pref[k];save();sync(k==="ambient"&&e.isTrusted);});grid.append(b);toggles.push([k,b]);}
 section.append(legend,grid,note);if(nodePanel){const reset=$(".fdx-fx-reset",nodePanel);if(reset)nodePanel.insertBefore(section,reset);else nodePanel.append(section)}
 function save(){try{localStorage.setItem(KEY,JSON.stringify({effects:pref}))}catch{}}
 function reset(){pref={...defaults};save();sync();}
 function removeMagnet(){if(magnet){magnet.classList.remove("fdx-v2-magnetic");magnet.style.removeProperty("--v2-mx");magnet.style.removeProperty("--v2-my");magnet=null}}
 function clearPointer(){if(frame)cancelAnimationFrame(frame);frame=0;pointer=null;removeMagnet();if(scene){scene.style.removeProperty("--v2-x");scene.style.removeProperty("--v2-y")}}
 function clearNotice(){clearTimeout(noticeTimer);noticeTimer=0;notice?.remove();notice=null;clearTimeout(burstTimer);burstTimer=0;burstNode?.remove();burstNode=null}
 function sync(trusted=false){
  const m=mode();root.dataset.fdxV2Mode=m;root.dataset.fdxV2Protected=String(sensitive);root.dataset.fdxV2Visible=String(!document.hidden);root.dataset.fdxV2Day=String(new Date().getHours()>=6&&new Date().getHours()<18);
  for(const [k,b] of toggles){b.setAttribute("aria-pressed",String(pref[k]));root.dataset["fdxV2"+k[0].toUpperCase()+k.slice(1)]=String(pref[k]);}
  note.textContent=m==="lite"?"Lite: animasi, ambient dan efek berat dihentikan; preferensi tetap tersimpan.":sensitive?"Area transaksi: efek latar, parallax dan audio ambient dibatasi. Notifikasi hanya berdasarkan pembaruan terverifikasi.":m==="balanced"?"Balanced (Standard): efek ringan, tanpa gerakan pointer 3D berat.":"Ultra: efek lengkap pada perangkat yang mendukung. Ambient mengikuti pengaturan suara dan mute.";
  if(!heavy()||!allows("magnetic"))clearPointer();if(!allows("cards"))document.querySelectorAll(".fdx-fx-tilt").forEach(x=>{x.classList.remove("fdx-fx-tilt");x.style.removeProperty("--fx-rx");x.style.removeProperty("--fx-ry")});
  if(!allows("achievement"))clearNotice();else{if(!allows("island")){clearTimeout(noticeTimer);notice?.remove();notice=null;}if(!allows("burst")){clearTimeout(burstTimer);burstNode?.remove();burstNode=null;}}
  window.FDXSfx?.ambient?.(sceneAllowed("ambient"),trusted);
 }
 // Original site artwork stays intact; only one lightweight decorative CSS scene.
 hero=$(".hero-visual");
 if(hero){scene=el("div","fdx-v2-scene");scene.setAttribute("aria-hidden","true");const sky=el("span","fdx-v2-sky"),city=el("span","fdx-v2-city"),portal=el("span","fdx-v2-portal"),galaxy=el("span","fdx-v2-galaxy");
  const heights=[25,48,31,67,43,78,53,36,72,42,59,29,47,25];for(const h of heights){const b=el("i");b.style.setProperty("--v2-h",h+"%");city.append(b)}
  for(let i=0;i<3;i++)portal.append(el("i"));scene.append(sky,galaxy,city,portal);hero.prepend(scene);
 }
 // Wrap only existing mascot images: preserve image, alt, existing click handlers and response class.
 for(const image of document.querySelectorAll(".xd62-avatar")){if(image.parentElement?.classList.contains("fdx-v2-avatar-shell"))continue;const shell=el("span","fdx-v2-avatar-shell");image.before(shell);shell.append(image);const eyes=el("span","fdx-v2-eyes");eyes.setAttribute("aria-hidden","true");eyes.append(el("i"),el("i"));shell.append(eyes)}
 function pointerFrame(){frame=0;if(!pointer||!heavy())return;const {x,y,target}=pointer;
  if(scene&&hero&&(allows("hero")||allows("city")||allows("galaxy"))){const r=hero.getBoundingClientRect();const dx=Math.max(-1,Math.min(1,(x-r.left-r.width/2)/(r.width/2||1))),dy=Math.max(-1,Math.min(1,(y-r.top-r.height/2)/(r.height/2||1)));scene.style.setProperty("--v2-x",(dx*12).toFixed(1)+"px");scene.style.setProperty("--v2-y",(dy*9).toFixed(1)+"px")}
  const next=allows("magnetic")?target.closest(".hero-actions a.btn,.hero-actions button"):null;if(next!==magnet){removeMagnet();magnet=next;}
  if(magnet&&!magnet.matches(":disabled,.disabled,[aria-disabled=true]")){const r=magnet.getBoundingClientRect();magnet.style.setProperty("--v2-mx",Math.max(-5,Math.min(5,(x-r.left-r.width/2)*.12))+"px");magnet.style.setProperty("--v2-my",Math.max(-4,Math.min(4,(y-r.top-r.height/2)*.12))+"px");magnet.classList.add("fdx-v2-magnetic")}
 }
 document.addEventListener("pointermove",e=>{if(!heavy()||e.pointerType!=="mouse"||!(e.target instanceof Element)||e.target.closest("input,select,textarea,dialog,.fdx-fx-control")){if(magnet)removeMagnet();return}if(!scene&&!allows("magnetic"))return;pointer={x:e.clientX,y:e.clientY,target:e.target};if(!frame)frame=requestAnimationFrame(pointerFrame)},{passive:true});
 document.addEventListener("pointerout",e=>{if(!e.relatedTarget)clearPointer();else if(magnet&&e.relatedTarget instanceof Node&&!magnet.contains(e.relatedTarget))removeMagnet()},{passive:true});
 // Ripple never creates a clickable layer. One ephemeral particle node at once.
 let ripple=null,rippleTimer=0;
 function clearRipple(){clearTimeout(rippleTimer);ripple?.remove();ripple=null}
 document.addEventListener("pointerdown",e=>{if(!allows("ripple")||!(e.target instanceof Element))return;const target=e.target.closest("a[href],button:not(:disabled),summary");if(!target||target.matches(".disabled,[aria-disabled=true]")||target.closest("input,select,textarea,dialog,.fdx-fx-control"))return;clearRipple();ripple=el("span","fdx-v2-ripple");ripple.setAttribute("aria-hidden","true");ripple.style.left=e.clientX+"px";ripple.style.top=e.clientY+"px";document.body.append(ripple);rippleTimer=setTimeout(clearRipple,420)},{passive:true});
 const achievements={payment:["Pembayaran tercatat lunas","Status dari pembaruan transaksi terverifikasi."],request:["Permintaan reward diterima","Poin ditahan sambil menunggu penukaran diproses."],reward:["Reward diselesaikan","Status penukaran dikonfirmasi oleh server."],level:["Level membership meningkat","Level diperbarui dari data poin akun." ]};
 function achievement(type,level){
  if(!Object.hasOwn(achievements,type)||!allows("achievement"))return false;
  const [title,desc]=achievements[type];const host=type==="payment"?$("#nt49-message")?.parentElement:$("#l45-status")?.parentElement;if(!host)return false;
  clearNotice();if(allows("island")){
   notice=el("div","fdx-v2-island");notice.setAttribute("role","status");notice.append(el("strong",null,type==="level"&&["Silver","Gold","Platinum","Diamond"].includes(level)?title+" · "+level:title),el("span",null,desc));const close=el("button","fdx-v2-dismiss","×");close.type="button";close.setAttribute("aria-label","Tutup notifikasi");close.onclick=clearNotice;notice.append(close);host.append(notice);noticeTimer=setTimeout(clearNotice,6500);
  }
  if(allows("burst")){burstNode=el("span","fdx-v2-burst");burstNode.setAttribute("aria-hidden","true");const amount=mode()==="ultra"?12:6;for(let i=0;i<amount;i++){const p=el("i");const angle=i/amount*Math.PI*2;p.style.setProperty("--v2-bx",Math.round(Math.cos(angle)*70)+"px");p.style.setProperty("--v2-by",Math.round(Math.sin(angle)*45)+"px");burstNode.append(p)}host.append(burstNode);burstTimer=setTimeout(()=>{burstNode?.remove();burstNode=null},750)}
  return true;
 }
 const ranks=["Bronze","Silver","Gold","Platinum","Diamond"];
 function observeRewards(d){const next=ranks.indexOf(d?.tier63||d?.tier);if(next<0||!Array.isArray(d?.requests))return;const entries=d.requests.filter(r=>r&&typeof r.id==="string"&&["pending","fulfilled","rejected"].includes(r.state));if(tier!==null&&next>tier)achievement("level",ranks[next]);else if(tier!==null&&entries.some(r=>r.state==="fulfilled"&&rewards.get(r.id)==="pending"))achievement("reward");tier=next;rewards=new Map(entries.map(r=>[r.id,r.state]));}
 function resetMember(){tier=null;rewards.clear();clearNotice();}
 // Periodic time-of-day changes and no background work in hidden tabs.
 function schedule(){clearTimeout(timer);if(!document.hidden)timer=setTimeout(()=>{sync();schedule()},60000)}
 document.addEventListener("visibilitychange",()=>{if(document.hidden){clearPointer();clearNotice();clearRipple()}sync();schedule()});window.addEventListener("pagehide",()=>{clearTimeout(timer);clearPointer();clearNotice();clearRipple();window.FDXSfx?.ambient?.(false)});window.addEventListener("pageshow",()=>{sync();schedule()});
 for(const q of [reduce,fine,mobile])q.addEventListener?.("change",()=>{clearPointer();sync()});
 window.addEventListener("storage",e=>{if(e.key===KEY||e.key===null){pref=read();sync()}});
 window.FDXVisual2=Object.freeze({allows,reset,sync,observeRewards,resetMember,achievement,get:()=>({...pref})});sync();schedule();
})();
