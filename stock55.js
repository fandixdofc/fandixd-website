"use strict";
window.FDXSTOCK55=(()=>{
 const categories={license:"Lisensi",voucher:"Voucher digital",template:"Template",digital:"Produk digital",other:"Lainnya"};
 const states={available:"Tersedia",low:"Menipis",empty:"Habis",archived:"Diarsipkan"};
 const actions={create:"Produk ditambahkan",settings:"Pengaturan diubah",adjust:"Pergerakan stok"};
 const uuid=s=>typeof s==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
 const count=n=>Number.isSafeInteger(n)&&n>=0;
 const units=n=>count(n)&&n<=1000000;
 const sku=s=>typeof s==="string"&&/^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(s);
 const length=(s,max)=>typeof s==="string"&&s.trim().length>0&&Array.from(s.trim()).length<=max;
 const validCore=r=>r&&uuid(r.id)&&sku(r.sku)&&length(r.name,120)&&Object.hasOwn(categories,r.category)&&units(r.quantity)&&units(r.threshold)&&typeof r.active==="boolean"&&count(r.revision)&&r.revision>0;
 const state=r=>!r.active?"archived":r.quantity===0?"empty":r.quantity<=r.threshold?"low":"available";
 const validRow=r=>validCore(r)&&r.status===state(r);
 const dt=s=>typeof s==="string"&&Number.isFinite(Date.parse(s))?new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(s))+" WIB":"—";
 function mount({rpc,session,denied,onDenied}){
  const $=id=>document.getElementById("s55-"+id), E=(tag,s,cls)=>{const el=document.createElement(tag);if(s!==null)el.textContent=String(s);if(cls)el.className=cls;return el;};
  let epoch=0,busy=false,loaded=false,offset=0,total=0,filter="all",query="",selected=null,hOffset=0,hTotal=0,pending=null;
  const current=(e,t)=>e===epoch&&session().token===t;
  const say=(s,k="status")=>$(k).textContent=s;
  const ce=["sku","name","category","threshold","add"],se=["edit-name","edit-category","edit-threshold","edit-active","edit-reason","save"],me=["move","qty","reason","move-save"];
  function controls(){
   for(const k of ["query","filter","search","reload","close"])$(k).disabled=busy;
   for(const k of ce)$(k).disabled=busy||!!pending;
   for(const k of se)$(k).disabled=busy||!!pending||!selected;
   for(const k of me)$(k).disabled=busy||!!pending||!selected?.active;
   $("retry-box").hidden=!pending;$("retry").disabled=$("discard").disabled=busy||!pending;
   $("prev").disabled=busy||!loaded||offset===0;$("next").disabled=busy||!loaded||offset+25>=total;
   $("history-prev").disabled=busy||!selected||hOffset===0;$("history-next").disabled=busy||!selected||hOffset+25>=hTotal;
   for(const b of $("list").querySelectorAll("button"))b.disabled=busy||!loaded;
  }
  function options(k){$(k).replaceChildren(...Object.entries(categories).map(([v,label])=>{const o=E("option",label);o.value=v;return o;}));}
  function clearCreate(){$("sku").value=$("name").value="";$("category").value="license";$("threshold").value="5";}
  function close(){selected=null;hOffset=hTotal=0;$("detail").hidden=true;$("title").textContent=$("info").textContent="";$("edit-name").value=$("edit-threshold").value=$("edit-reason").value=$("qty").value=$("reason").value="";$("history").replaceChildren();say("","history-status");controls();}
  function clearList(){loaded=false;total=0;$("list").replaceChildren();$("page").textContent="";for(const k of ["total","available","low","empty","archived"])$(k).textContent="—";$("alert").hidden=true;$("alert").textContent="";}
  function reset(){epoch++;busy=false;pending=null;offset=0;query="";filter="all";$("query").value="";$("filter").value="all";clearList();clearCreate();close();say("");say("","write-status");controls();}
  async function run(job,k="status"){
   const t=session().token;if(!t||busy)return;const e=++epoch;busy=true;controls();say("Memuat…",k);
   try{await job(e,t);}catch(err){if(current(e,t)){if(denied(err)){reset();onDenied(err);}else if(k==="write-status"){say(pending?"Penyimpanan belum terkonfirmasi. Ulangi dengan tombol yang sama, atau periksa riwayat. Jangan membuat perubahan baru sebelum hasil dipastikan.":"Perubahan telah dikonfirmasi. Muat ulang daftar untuk mendapatkan data terbaru.",k);}else{if(k==="status")clearList();else{$("history").replaceChildren();hTotal=0;}say("Data belum berhasil dimuat. Coba lagi.",k);}}}
   finally{if(current(e,t)){busy=false;controls();}}
  }
  function card(r){const a=E("article",null,"s55-row"),info=E("div",null);info.append(E("h3",r.name),E("p",r.sku+" · "+categories[r.category]),E("strong",r.quantity+" unit · "+states[r.status],"s55-"+r.status),E("p","Batas menipis: "+r.threshold+" · Diperbarui "+dt(r.updated_at)));const b=E("button","Kelola","secondary");b.type="button";b.addEventListener("click",()=>open(r));a.append(info,b);return a;}
  async function loadList(e,t){
   const d=await rpc("list",{p_query:query,p_filter:filter,p_offset:offset},t);if(!current(e,t))return;
   if(!d||!count(d.count)||!Array.isArray(d.rows)||d.rows.length>25||!d.rows.every(validRow)||!["total","available","low","empty","archived"].every(k=>count(d.stats?.[k]))||d.stats.total!==d.stats.available+d.stats.low+d.stats.empty+d.stats.archived)throw Error("invalid_list");
   loaded=true;total=d.count;for(const k of ["total","available","low","empty","archived"])$(k).textContent=String(d.stats[k]);$("alert").hidden=!d.stats.low&&!d.stats.empty;$("alert").textContent=d.stats.low+" produk menipis · "+d.stats.empty+" produk habis. Periksa persediaan sebelum menyerahkan produk.";
   $("list").replaceChildren(...d.rows.map(card));if(!d.rows.length)$("list").append(E("p","Tidak ada produk sesuai filter.","muted"));$("page").textContent=(total?Math.min(offset+1,total):0)+"–"+Math.min(offset+d.rows.length,total)+" dari "+total;say("Inventaris terbaru dimuat.");
  }
  function refresh(){if(busy)return;close();offset=0;query=$("query").value.trim();filter=$("filter").value;clearList();void run(loadList);}
  function histRow(r){const a=E("article",null);a.append(E("strong",actions[r.action]),E("p",dt(r.created_at)+" · "+r.reason));
   const b=r.before_data,c=r.after_data;if(b){a.append(E("p","Stok "+b.quantity+" → "+c.quantity+" unit · Batas "+b.threshold+" → "+c.threshold+" · "+(b.active?"Aktif":"Diarsipkan")+" → "+(c.active?"Aktif":"Diarsipkan")));if(b.name!==c.name||b.category!==c.category)a.append(E("p",b.name+" ("+categories[b.category]+") → "+c.name+" ("+categories[c.category]+")"));}
   else a.append(E("p","Stok awal "+c.quantity+" unit · Batas menipis "+c.threshold));return a;
  }
  async function loadHistory(e,t){const id=selected?.id;if(!id)return;const d=await rpc("history",{p_id:id,p_offset:hOffset},t);if(!current(e,t)||selected?.id!==id)return;
   if(!d||!count(d.count)||!Array.isArray(d.rows)||d.rows.length>25||!d.rows.every(r=>r&&count(r.id)&&Object.hasOwn(actions,r.action)&&length(r.reason,200)&&validCore(r.after_data)&&r.after_data.id===id&&(r.before_data===null||validCore(r.before_data)&&r.before_data.id===id)))throw Error("invalid_history");
   hTotal=d.count;$("history").replaceChildren(...d.rows.map(histRow));if(!d.rows.length)$("history").append(E("p","Belum ada perubahan.","muted"));say((hTotal?hOffset+1:0)+"–"+Math.min(hOffset+d.rows.length,hTotal)+" dari "+hTotal,"history-status");
  }
  function open(r){if(busy||!loaded||!validRow(r))return;close();selected=r;$("title").textContent=r.name;$("info").textContent=r.sku+" · "+r.quantity+" unit · "+states[r.status];$("edit-name").value=r.name;$("edit-category").value=r.category;$("edit-threshold").value=String(r.threshold);$("edit-active").value=String(r.active);$("move").value="in";$("detail").hidden=false;void run(loadHistory,"history-status");}
  function base(action){return{p_nonce:crypto.randomUUID(),p_action:action,p_id:null,p_expected:0,p_sku:null,p_name:null,p_category:null,p_threshold:null,p_active:null,p_delta:0,p_reason:""};}
  function submit(p){if(busy||pending||!session().token)return;pending=p;retry();}
  function retry(){if(busy||!pending)return;const p=pending;void run(async(e,t)=>{const r=await rpc("apply",p,t);if(!current(e,t))return;
   if(r?.saved===false&&["sku_exists","revision_conflict"].includes(r.error)){pending=null;say(r.error==="sku_exists"?"SKU sudah digunakan. Gunakan SKU lain.":"Produk berubah di sesi lain. Buka kembali produk dan periksa stok terbaru.","write-status");close();offset=0;clearList();await loadList(e,t);return;}
   if(r?.saved!==true||typeof r.duplicate!=="boolean"||!uuid(r.id))throw Error("invalid_save");
   pending=null;if(p.p_action==="create"){clearCreate();$("create-box").open=false;}close();offset=0;clearList();say(r.duplicate?"Perubahan sudah tercatat, tidak digandakan.":"Perubahan stok berhasil disimpan.","write-status");await loadList(e,t);
  },"write-status");}
  $("create").addEventListener("submit",e=>{e.preventDefault();const code=$("sku").value.trim().toUpperCase(),name=$("name").value.trim(),cat=$("category").value,n=Number($("threshold").value);if(!sku(code)||!length(name,120)||!Object.hasOwn(categories,cat)||!units(n)||$("threshold").value===""){say("Periksa SKU, nama, kategori dan batas stok.","write-status");return;}if(!confirm("Tambahkan produk "+name+" dengan stok awal 0?"))return;submit({...base("create"),p_sku:code,p_name:name,p_category:cat,p_threshold:n,p_active:true,p_reason:"Produk baru"});});
  $("settings").addEventListener("submit",e=>{e.preventDefault();if(!selected||busy||pending)return;const name=$("edit-name").value.trim(),cat=$("edit-category").value,n=Number($("edit-threshold").value),active=$("edit-active").value==="true",reason=$("edit-reason").value.trim();if(!length(name,120)||!Object.hasOwn(categories,cat)||!units(n)||$("edit-threshold").value===""||!length(reason,200)){say("Periksa pengaturan dan alasan.","write-status");return;}if(!confirm("Simpan perubahan produk "+selected.sku+"?"))return;submit({...base("settings"),p_id:selected.id,p_expected:selected.revision,p_name:name,p_category:cat,p_threshold:n,p_active:active,p_reason:reason});});
  $("adjust").addEventListener("submit",e=>{e.preventDefault();if(!selected?.active||busy||pending)return;const qty=Number($("qty").value),delta=($("move").value==="out"?-1:1)*qty,reason=$("reason").value.trim();if(!units(qty)||qty===0||!units(selected.quantity+delta)||!length(reason,200)){say("Jumlah tidak valid, stok tidak boleh negatif atau lebih dari 1.000.000 unit.","write-status");return;}if(!confirm("Catat "+(delta>0?"stok masuk ":"stok keluar ")+qty+" unit? Stok menjadi "+(selected.quantity+delta)+"."))return;submit({...base("adjust"),p_id:selected.id,p_expected:selected.revision,p_delta:delta,p_reason:reason});});
  $("retry").addEventListener("click",retry);$("discard").addEventListener("click",()=>{if(busy||!pending||!confirm("Sudah periksa riwayat dan memastikan perubahan belum tercatat?"))return;pending=null;say("Percobaan dilepas. Periksa stok terbaru sebelum menyimpan ulang.","write-status");refresh();});
  $("filter-form").addEventListener("submit",e=>{e.preventDefault();refresh();});$("reload").addEventListener("click",refresh);$("close").addEventListener("click",()=>{if(!busy)close();});
  for(const k of ["prev","next"])$(k).addEventListener("click",()=>{if(busy||!loaded)return;const n=offset+(k==="next"?25:-25);if(n<0||n>=total)return;close();offset=n;clearList();void run(loadList);});
  for(const k of ["history-prev","history-next"])$(k).addEventListener("click",()=>{if(busy||!selected)return;const n=hOffset+(k==="history-next"?25:-25);if(n<0||n>=hTotal)return;hOffset=n;void run(loadHistory,"history-status");});
  document.querySelector('[data-tab="stock55"]').addEventListener("click",()=>{if(!busy)refresh();});
  options("category");options("edit-category");reset();return{reset};
 }
 return{mount,validRow};
})();