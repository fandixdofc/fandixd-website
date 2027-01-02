"use strict";
window.FDXREPORT54=(()=>{
 const labels={services:"Jasa",topup:"Top up",other_income:"Pendapatan lainnya",supplier:"Supplier",hosting:"Hosting & domain",marketing:"Promosi",tools:"Tools & software",refund:"Refund",operations:"Operasional",other_expense:"Pengeluaran lainnya"};
 const cats={income:["services","topup","other_income"],expense:["supplier","hosting","marketing","tools","refund","operations","other_expense"]};
 const groups={day:"Harian",week:"Mingguan",month:"Bulanan",year:"Tahunan"};
 const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
 const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const dayms=86400000, iso=n=>new Date(n).toISOString().slice(0,10);
 const validDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&iso(Date.parse(s))===s&&s>="2000-01-01"&&s<="2100-12-31";
 const nonneg=n=>Number.isSafeInteger(n)&&n>=0;
 const totals=a=>a&&nonneg(a.income)&&nonneg(a.expense)&&nonneg(a.entries)&&Number.isSafeInteger(a.net)&&a.net===a.income-a.expense;
 const total=(rows,k)=>rows.reduce((a,r)=>a+r[k],0);
 const validData=(d,p)=>{
  if(!d||d.from!==p.p_from||d.to!==p.p_to||d.group!==p.p_group||!totals(d.totals)||!Array.isArray(d.series)||d.series.length<1||d.series.length>367||!Array.isArray(d.categories)||d.categories.length>10)return false;
  if(!d.series.every((r,i)=>totals(r)&&validDate(r.period_start)&&validDate(r.period_end)&&r.period_start<=r.period_end&&r.period_start>=d.from&&r.period_end<=d.to&&(!i?r.period_start===d.from:Date.parse(r.period_start)===Date.parse(d.series[i-1].period_end)+dayms))||d.series.at(-1).period_end!==d.to)return false;
  if(!["income","expense","entries","net"].every(k=>total(d.series,k)===d.totals[k]))return false;
  if(!d.categories.every(r=>r&&Object.hasOwn(cats,r.direction)&&cats[r.direction].includes(r.category)&&nonneg(r.amount)&&r.amount>0&&nonneg(r.entries)&&r.entries>0)||new Set(d.categories.map(r=>r.category)).size!==d.categories.length)return false;
  return ["income","expense"].every(k=>total(d.categories.filter(r=>r.direction===k),"amount")===d.totals[k])&&total(d.categories,"entries")===d.totals.entries;
 };
 function csv(d){
  // Values are server-validated dates, finite integer amounts and fixed category labels; no descriptions or user-supplied strings.
  const rows=[["FANDIXD - Laporan kas (bukan laba akuntansi)"],["Mulai",d.from,"Sampai",d.to,"Kelompok",groups[d.group]],["Pemasukan (IDR)","Pengeluaran (IDR)","Surplus / defisit kas (IDR)","Transaksi aktif"],[d.totals.income,d.totals.expense,d.totals.net,d.totals.entries],[],["Mulai","Sampai","Pemasukan (IDR)","Pengeluaran (IDR)","Surplus / defisit (IDR)","Transaksi aktif"],...d.series.map(r=>[r.period_start,r.period_end,r.income,r.expense,r.net,r.entries]),[],["Jenis","Kategori","Nominal (IDR)","Transaksi aktif"],...d.categories.map(r=>[r.direction==="income"?"Pemasukan":"Pengeluaran",labels[r.category],r.amount,r.entries])];
  return "\ufeff"+rows.map(row=>row.map(v=>typeof v==="number"?String(v):'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n")+"\r\n";
 }
 function mount({rpc,session,denied,onDenied}){
  const $=id=>document.getElementById("r54-"+id), E=(tag,s,cls)=>{const el=document.createElement(tag);if(s!==null)el.textContent=String(s);if(cls)el.className=cls;return el;};
  let epoch=0,busy=false,data=null;
  const current=(e,t)=>e===epoch&&session().token===t;
  const say=s=>$("status").textContent=s;
  function controls(){for(const k of ["preset","from","to","group","load"])$(k).disabled=busy;$("export").disabled=busy||!data;}
  function clear(){data=null;$("result").hidden=true;for(const k of ["income","expense","net","count"])$(k).textContent="—";for(const k of ["chart","categories","rows"])$(k).replaceChildren();$("period").textContent=$("chart-note").textContent="";controls();}
  function preset(){
   const t=today(),p=$("preset").value;$("from").max=$("to").max=t;
   if(p==="custom")return;
   let f=t,g="day";
   if(p==="week"){const n=Date.parse(t);const dow=(new Date(n).getUTCDay()+6)%7;f=iso(n-dow*dayms);}
   if(p==="month")f=t.slice(0,8)+"01";
   if(p==="year"){f=t.slice(0,4)+"-01-01";g="month";}
   if(p==="years"){f=String(Math.max(2000,Number(t.slice(0,4))-4))+"-01-01";g="year";}
   $("from").value=f;$("to").value=t;$("group").value=g;
  }
  function reset(){epoch++;busy=false;$("preset").value="month";preset();clear();say("");}
  function params(){const p_from=$("from").value,p_to=$("to").value,p_group=$("group").value,span=(Date.parse(p_to)-Date.parse(p_from))/dayms;
   if(!validDate(p_from)||!validDate(p_to)||p_to>today()||span<0||span>1830||!Object.hasOwn(groups,p_group)||(p_group==="day"&&span>366))throw Error("invalid_period");
   return{p_from,p_to,p_group};
  }
  const period=r=>r.period_start===r.period_end?r.period_start:r.period_start+" — "+r.period_end;
  function bar(n,max,kind){const line=E("div",null,"r54-bar");const p=E("progress",null,kind==="income"?"r54-in":"r54-out");p.max=Math.max(1,max);p.value=n;p.setAttribute("aria-label",(kind==="income"?"Pemasukan ":"Pengeluaran ")+money(n));line.append(p,E("span",money(n)));return line;}
  function render(d){
   data=d;$("period").textContent=d.from+" — "+d.to+" WIB · "+groups[d.group];
   for(const k of ["income","expense","net"])$(k).textContent=money(d.totals[k]);$("count").textContent=String(d.totals.entries);
   $("net").classList.toggle("r54-out",d.totals.net<0);$("net").classList.toggle("r54-in",d.totals.net>=0);
   const recent=d.series.slice(-12),max=Math.max(1,...recent.flatMap(r=>[r.income,r.expense]));
   $("chart-note").textContent=d.series.length>12?"12 periode terakhir dari "+d.series.length+"; tabel berisi seluruh periode.":"Seluruh periode pilihan.";
   $("chart").replaceChildren(...recent.map(r=>{const el=E("div",null,"r54-chart-row");el.append(E("p",period(r)),bar(r.income,max,"income"),bar(r.expense,max,"expense"));return el;}));
   $("categories").replaceChildren(...d.categories.map(r=>{const el=E("div",null,"r54-cat");el.append(E("strong",labels[r.category]),E("p",(r.direction==="income"?"Pemasukan":"Pengeluaran")+" · "+r.entries+" transaksi"),bar(r.amount,d.totals[r.direction],r.direction));return el;}));
   if(!d.categories.length)$("categories").append(E("p","Belum ada kategori berisi transaksi.","muted"));
   $("rows").replaceChildren(...d.series.map(r=>{const row=E("tr",null);for(const val of [period(r),money(r.income),money(r.expense),money(r.net),r.entries])row.append(E("td",val));return row;}));
   $("result").hidden=false;say(d.totals.entries?"Laporan terbaru dimuat.":"Belum ada transaksi kas aktif pada periode ini.");
  }
  async function load(){
   if(busy||!session().token)return;let p;try{p=params();}catch{clear();say("Pilih tanggal valid. Maksimal 5 tahun (harian maksimal 366 hari selisih).");return;}
   const t=session().token,e=++epoch;busy=true;clear();say("Memuat laporan…");
   try{const d=await rpc("get",p,t);if(!current(e,t))return;if(!validData(d,p))throw Error("invalid_report");render(d);}
   catch(err){if(current(e,t)){clear();if(denied(err)){reset();onDenied(err);}else say("Laporan belum berhasil dimuat. Coba kembali.");}}
   finally{if(current(e,t)){busy=false;controls();}}
  }
  $("preset").addEventListener("change",()=>{preset();clear();say("Tampilkan laporan untuk periode baru.");});
  for(const k of ["from","to","group"])$(k).addEventListener("change",()=>{$("preset").value="custom";clear();say("Tampilkan laporan untuk pilihan baru.");});
  $("form").addEventListener("submit",e=>{e.preventDefault();void load();});
  $("export").addEventListener("click",()=>{if(busy||!data||!session().token)return;const url=URL.createObjectURL(new Blob([csv(data)],{type:"text/csv;charset=utf-8"}));const a=E("a",null);a.href=url;a.download="FANDIXD-Laporan-Kas-"+data.from+"-"+data.to+".csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  document.querySelector('[data-tab="report54"]').addEventListener("click",()=>{if(!busy)void load();});
  reset();return{reset};
 }
 return {mount,validData,csv};
})();