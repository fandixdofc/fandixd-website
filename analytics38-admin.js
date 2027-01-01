"use strict";
window.FDXANALYTICS38={mount({rpc,session,denied,onDenied}){
 const $=id=>document.getElementById("a38-"+id);
 const names={"index.html":"Beranda","topup.html":"Top Up Game","pricelist.html":"Daftar Harga","promo.html":"Promo","faq.html":"FAQ","kontak.html":"Kontak","panduan.html":"Panduan","ketentuan.html":"Syarat & Ketentuan","privasi.html":"Privasi","testimoni.html":"Contoh Layanan","cari.html":"Cari Layanan","order.html":"Order","order-otomatis.html":"Order Otomatis","status.html":"Cek Status","game-status.html":"Cek Top Up","pembayaran.html":"Pembayaran","page.html":"Halaman tambahan"};
 const nf=new Intl.NumberFormat("id-ID"),fmt=n=>nf.format(n),num=n=>Number.isSafeInteger(n)&&n>=0;
 let epoch=0,busy=false,loaded=false;
 function E(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
 function row(label,n){const x=E("div",null,"a38-row");x.append(E("span",label),E("strong",fmt(n)));return x;}
 function clear(){for(const id of ["today","month","views","order","topup","checkout"])$(id).textContent="—";for(const id of ["chart","pages","devices","daily"])$(id).replaceChildren();$("scale").textContent="";}
 function draw(d,days){
  if(!d||d.days!==days||!num(d.today)||!num(d.month)||!Array.isArray(d.daily)||d.daily.length!==days||!Array.isArray(d.pages)||d.pages.length>17||!d.totals||!d.devices)throw Error("invalid_report");
  const total=k=>d.totals[k]??0;
  if(!["view","order_click","topup_click","checkout_click"].every(k=>num(total(k)))||!d.daily.every(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&num(x.views))||!d.pages.every(x=>Object.hasOwn(names,x.page)&&num(x.views))||!["mobile","tablet","desktop"].every(k=>num(d.devices[k]??0)))throw Error("invalid_report");
  for(const [id,v] of Object.entries({today:d.today,month:d.month,views:total("view"),order:total("order_click"),topup:total("topup_click"),checkout:total("checkout_click")}))$(id).textContent=fmt(v);
  const max=Math.max(1,...d.daily.map(x=>x.views));$("scale").textContent="Skala: 0 – "+fmt(max)+" pageview/hari";
  $("chart").replaceChildren(...d.daily.map((x,i)=>{const c=E("div",null,"a38-column"),m=E("meter");m.min=0;m.max=max;m.value=x.views;m.title=x.date+": "+fmt(x.views);m.setAttribute("aria-label",m.title);c.append(m,E("small",i===0||i===days-1||i%Math.ceil(days/7)===0?x.date.slice(8):""));return c;}));
  $("daily").replaceChildren(...d.daily.map(x=>row(x.date,x.views)));
  $("pages").replaceChildren(...(d.pages.length?d.pages.map(x=>row(names[x.page],x.views)):[E("p","Belum ada kunjungan.","muted")]));
  $("devices").replaceChildren(...Object.entries({mobile:"HP",tablet:"Tablet",desktop:"Desktop"}).map(([k,v])=>row(v,d.devices[k]??0)));
 }
 async function load(){if(busy||!session().token)return;const own=++epoch,days=Number($("days").value);busy=true;$("reload").disabled=true;$("days").disabled=true;clear();$("status").textContent="Memuat statistik…";
 try{const d=await rpc("fandixd_analytics38_report",{p_days:days});if(own!==epoch)return;draw(d,days);loaded=true;$("status").textContent="Data sampai "+d.as_of+" WIB.";}
 catch(e){if(own!==epoch)return;clear();if(denied(e))onDenied(e);else $("status").textContent="Statistik belum dapat dimuat. Coba muat ulang.";}
 finally{if(own===epoch){busy=false;$("reload").disabled=false;$("days").disabled=false;}}}
 $("reload").onclick=load;$("days").onchange=load;document.querySelector('[data-tab="analytics"]').addEventListener("click",()=>{if(!loaded)load();});
 return {reset(){epoch++;busy=false;loaded=false;$("reload").disabled=false;$("days").disabled=false;$("days").value="30";clear();$("status").textContent="Pilih menu untuk memuat statistik.";}};
}};
