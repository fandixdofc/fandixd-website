"use strict";
window.FDXREWARDS63_MEMBER=(()=>{
 const $=id=>document.getElementById(id),fmt=n=>new Intl.NumberFormat("id-ID").format(n),valid=n=>Number.isSafeInteger(n)&&n>=0;
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
 function reset(){const box=$("r63-progress-box");if(!box)return;box.hidden=true;for(const id of ["r63-next","r63-breakdown","r63-bonus"])$(id).textContent="";$("r63-levels").replaceChildren();$("r63-progress").value=0;$("r63-vouchers").replaceChildren(el("p","Muat data member untuk melihat voucher.","note"));}
 function render(d){if(!$("r63-progress-box"))return;reset();
  if(!d||!["Bronze","Silver","Gold","Platinum","Diamond"].includes(d.tier63)||!["earned","order_points","referral_points","pending_links","qualified_links","bonus_points","platinum_min","diamond_min"].every(k=>valid(d[k]))||d.platinum_min<=500||d.diamond_min<=d.platinum_min)return;
  const levels=[["Bronze",0],["Silver",100],["Gold",500],["Platinum",d.platinum_min],["Diamond",d.diamond_min]];
  const i=levels.reduce((last,l,j)=>d.earned>=l[1]?j:last,0),curr=levels[i],next=levels[i+1];
  $("l45-tier").textContent=curr[0];$("r63-progress-box").hidden=false;
  $("r63-next").textContent=next?fmt(next[1]-d.earned)+" poin lagi menuju "+next[0]:"Anda telah mencapai level Diamond.";
  $("r63-progress").value=next?Math.max(0,Math.min(100,100*(d.earned-curr[1])/(next[1]-curr[1]))):100;
  $("r63-levels").replaceChildren(...levels.map(([name,min],j)=>{const a=el("div",null,"r63-level");a.setAttribute("aria-current",String(j===i));a.append(el("strong",name),el("small",fmt(min)+"+"));return a}));
  $("r63-breakdown").textContent="Poin jasa: "+fmt(d.order_points)+" · Bonus referral: "+fmt(d.referral_points)+" · Referral memenuhi syarat: "+fmt(d.qualified_links)+" · Menunggu: "+fmt(d.pending_links);
  $("r63-bonus").textContent=d.bonus_points?"Bonus "+fmt(d.bonus_points)+" poin untuk referral baru yang memenuhi syarat.":"Bonus referral untuk atribusi baru belum aktif. Komisi referral tetap mengikuti program referral.";
  const rows=Array.isArray(d.vouchers)?d.vouchers.slice(0,100):[];
  const cards=rows.filter(v=>v&&/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(v.code)&&["fixed","percent"].includes(v.kind)&&valid(v.value)&&valid(v.min_amount)&&Number.isFinite(Date.parse(v.expires_at))).map(v=>{
   const c=el("article",null,"l45-item");const code=el("strong",v.code,"r63-voucher-code");c.append(code,el("p",v.kind==="percent"?"Diskon "+fmt(v.value)+"%":"Diskon Rp"+fmt(v.value)),el("p","Minimum Rp"+fmt(v.min_amount)+" · Berlaku sampai "+new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(v.expires_at))+" WIB","muted"));
   const b=el("button","Salin kode","secondary");b.type="button";b.onclick=async()=>{try{await navigator.clipboard.writeText(v.code);b.textContent="Tersalin";}catch{b.textContent="Salin manual kode di atas";}};const link=el("a","Gunakan saat pemesanan");link.href="order-otomatis.html";c.append(b,link);return c;
  });$("r63-vouchers").replaceChildren(...(cards.length?cards:[el("p","Belum ada voucher member yang aktif.","muted")]));
 }
 return{render,reset};
})();
