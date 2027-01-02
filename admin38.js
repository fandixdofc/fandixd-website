"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const cfg = window.FANDIXD_ADMIN_CONFIG || {};
  const base = typeof cfg.supabaseUrl === "string" ? cfg.supabaseUrl.trim().replace(/\/$/, "") : "";
  const key = typeof cfg.publishableKey === "string" ? cfg.publishableKey.trim() : "";
  const configured = location.origin==="https://www.fandixd.kdns.fr" && /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base) && typeof key === "string" && /^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  const statuses = {pending_confirmation:"Menunggu konfirmasi",confirmed:"Dikonfirmasi",in_progress:"Dalam pengerjaan",review:"Review",completed:"Selesai",cancelled:"Dibatalkan"};
  const payments = {unpaid:"Belum dibayar",pending:"Menunggu pembayaran",paid:"Lunas",failed:"Gagal",expired:"Kedaluwarsa",refunded:"Dikembalikan"};
  const pageSize = 25;
  const vault=window.FDXSESSION.create("admin");
  let activeId="",until=0,refreshTimer=null,renewing=false;
  let token = "", epoch = 0, requestId = 0, offset = 0, count = 0, query = "", filter = "all", busy = false;
  const money = value => value == null ? "Menunggu penawaran" : new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(value);
  const fmtDate = value => { const d = new Date(value); return Number.isNaN(d.getTime()) ? "—" : new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(d) + " WIB"; };
  const el = (tag, value, cls) => {const n = document.createElement(tag); if(value != null)n.textContent = value; if(cls)n.className=cls;return n;};
  const msg = (value, error=false) => { $("message").textContent=value; $("message").classList.toggle("error",error); };
  const fill = select => { for(const [v,label] of Object.entries(statuses)){const op=el("option",label);op.value=v;select.append(op);} };
  fill($("filter"));
  // Upgrade 30: only render real values returned by the admin-only RPC.
  const tabs=[...document.querySelectorAll("[data-tab]")], screens=[...document.querySelectorAll("[data-screen]")];
  let adminRole="none",roleTimer=null,roleChecking=false;
  const roleTabs={finance:["finance53","report54"],product:["stock55"],transactions:["stafforders56"],support:["support"]};
  const roleNames={super:"Super Admin",finance:"Admin Keuangan",product:"Admin Produk",transactions:"Admin Transaksi",support:"Customer Support"};
  function canTab(name){return adminRole==="super"?name!=="stafforders56":(roleTabs[adminRole]||[]).includes(name);}
  function switchTab(name){
    if(!canTab(name))return;
    tabs.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tab===name)));
    screens.forEach(s=>{s.hidden=s.dataset.screen!==name;});
    if(name==="overview")void business60Refresh();
  }
  tabs.forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));
  function stopRoleWatch(){if(roleTimer!==null)clearInterval(roleTimer);roleTimer=null;roleChecking=false;}
  async function checkRole(){if(roleChecking||!token||document.hidden)return;if(!renewing&&until<=Date.now()+30000){void renew();return;}const t=token,own=epoch,role=adminRole;roleChecking=true;try{const d=await rpc("fandixd_staff56_role",{},t);if(own===epoch&&token===t&&d?.role!==role){reset();msg("Hak akses berubah. Silakan login kembali.",true);}}catch(e){if(own===epoch&&token===t&&denied(e))handle(e);}finally{if(own===epoch)roleChecking=false;}}
  function startRoleWatch(){stopRoleWatch();roleTimer=setInterval(checkRole,60000);}
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(token)void renew();else if(vault.read())void restore();}});
  function roleUi(role){adminRole=role;tabs.forEach(b=>b.hidden=!canTab(b.dataset.tab));screens.forEach(s=>s.hidden=true);$("staff56-role-label").textContent=roleNames[role]||"";document.querySelector(".n42-head-actions").hidden=role!=="super";}
  function clearOnboard(){$("staff56-onboard").hidden=true;$("staff56-own-id").value="";$("staff56-copy-status").textContent="";}
  $("staff56-copy-id").addEventListener("click",async()=>{const box=$("staff56-own-id");if(!box.value)return;try{await navigator.clipboard.writeText(box.value);$("staff56-copy-status").textContent="ID disalin.";}catch{box.select();$("staff56-copy-status").textContent="Salin ID yang dipilih secara manual.";}});
  let catalogRows=[];
  const services=[
    ["Database & Edge Functions","https://supabase.com/dashboard/project/oysijcregfbujvdulaid"],
    ["Repository website","https://github.com/fandixdofc/fandixd-website"],
    ["Deploy GitHub Pages","https://github.com/fandixdofc/fandixd-website/actions"],
    ["Pterodactyl / worker","https://nihilux.biz.id/server/8914ce10"],
    ["Omnisaku reseller","https://omnisaku.com/member?tab=reseller"],
    ["Digiflazz Buyer (integrasi lama)","https://member.digiflazz.com/"],
    ["Midtrans","https://dashboard.midtrans.com/"],
    ["WhatsApp Business","https://business.facebook.com/"],
    ["Telegram bot settings","https://t.me/BotFather"]
  ];
  function fixedLink(label,href){
    const a=el("a",label);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a;
  }
  for(const [name,url] of services){
    const card=el("article",null,"page-card");
    card.append(el("h3",name),fixedLink("Buka panel ↗",url));$("service-links").append(card);
  }
  const notifications42=window.FDXNOTIFICATIONS42.mount({switchTab});
  const health41=window.FDXHEALTH41.mount({base,onStatus:notifications42.update});
  function reset30(){
    health41.reset();
    notifications42.reset();
    catalogRows=[];
    for(const id of ["quick-catalog","quick-worker","game-count","game-state","worker-state","worker-usage"])$(id).textContent="—";
    for(const id of ["monitor-time","game-sync","game-error","game-results","worker-time"])$(id).textContent="";
    for(const id of ["payment-counts","sandbox-counts","game-rows"])$(id).replaceChildren();
    const first=el("option","Semua game");first.value="";$("game-filter").replaceChildren(first);$("game-search").value="";
    switchTab("overview");
  }
  const sandboxLabels={unpaid:"Belum dibayar",pending:"Menunggu",paid:"Lunas (simulasi)",failed:"Gagal",expired:"Kedaluwarsa",refund_review:"Review refund"};
  function drawCounts(id,counts,labels){
    if(!counts||typeof counts!=="object"||Array.isArray(counts))throw Error("invalid_counts");
    $(id).replaceChildren(...Object.entries(labels).map(([key,label])=>{
      const box=el("div"), val=counts[key]??0;
      box.append(el("span",label,"muted"),el("strong",Number.isSafeInteger(val)&&val>=0?String(val):"—"));return box;
    }));
  }
  function renderCatalog(){
    const search=$("game-search").value.trim().toLowerCase(), game=$("game-filter").value;
    const list=catalogRows.filter(r=>(!game||r.game===game)&&(!search||[r.game,r.region,r.name,r.id].some(v=>v.toLowerCase().includes(search))));
    $("game-results").textContent=list.length+" nominal ditemukan";
    $("game-rows").replaceChildren(...list.map(r=>{
      const tr=el("tr"),first=el("td",r.game);first.append(el("small",r.region));tr.append(first,el("td",r.name),el("td",money(r.price)));return tr;
    }));
  }
  $("game-search").addEventListener("input",renderCatalog);
  $("game-filter").addEventListener("change",renderCatalog);
  function render30(data){
    if(!data||typeof data!=="object")throw Error("invalid_monitor");
    drawCounts("payment-counts",data.payments,payments);
    drawCounts("sandbox-counts",data.sandbox,sandboxLabels);
    const c=data.catalog,w=data.worker;
    const state=!c?"Tidak tersedia":c.paused?"Dijeda":c.fresh?"Terbarui":"Cache kedaluwarsa / belum ada";
    $("quick-catalog").textContent=$("game-state").textContent=state;
    $("game-sync").textContent=c?"Sinkron terakhir: "+(c.synced_at?fmtDate(c.synced_at):"Belum ada")+" · Percobaan: "+(c.last_attempt?fmtDate(c.last_attempt):"Belum ada"):"Data katalog tidak tersedia.";
    // Error detail withheld from UI; no accidental credential or raw upstream exposure.
    $("game-error").textContent=c?.has_error?"Ada kesalahan sinkronisasi. Cek log Edge Function fandixd-omni-sync.":"";
    catalogRows=[];
    for(const g of (Array.isArray(c?.snapshot?.games)?c.snapshot.games:[])){
      if(typeof g?.name!=="string"||!Array.isArray(g.groups))continue;
      for(const group of g.groups){
        if(!Array.isArray(group)||typeof group[0]!=="string"||typeof group[1]!=="string")continue;
        for(const line of group[1].split("\n")){
          const bits=line.split("|"), price=Number(bits[2]);
          if(bits.length!==3||!/^\d{1,12}$/.test(bits[0])||!bits[1]||!Number.isSafeInteger(price)||price<=0||price>1000000000)continue;
          if(catalogRows.length>=5000)break;
          catalogRows.push({game:g.name,region:group[0],id:bits[0],name:bits[1],price});
        }
      }
    }
    // Stale rows remain viewable for monitoring only, no checkout button.
    $("game-count").textContent=c?String(catalogRows.length):"—";
    const selected=$("game-filter").value, first=el("option","Semua game");first.value="";
    $("game-filter").replaceChildren(first,...[...new Set(catalogRows.map(r=>r.game))].map(g=>{const op=el("option",g);op.value=g;return op;}));
    if([...$("game-filter").options].some(o=>o.value===selected))$("game-filter").value=selected;
    renderCatalog();
    const ws=!w?"Tidak tersedia":w.online?"Heartbeat aktif":w.heartbeat?"Heartbeat terputus":"Belum ada heartbeat";
    $("quick-worker").textContent=$("worker-state").textContent=ws;
    $("worker-usage").textContent=w&&Number.isSafeInteger(w.requests_today)?w.requests_today+" / "+w.limit_today:"—";
    $("worker-time").textContent=w?.heartbeat?"Heartbeat terakhir: "+fmtDate(w.heartbeat):"Belum ada data heartbeat.";
    $("monitor-time").textContent="Data diambil "+fmtDate(data.as_of)+". Tekan Muat ulang untuk memperbarui.";
    health41.render(data,catalogRows.length);
  }
  function monitorUnavailable(){
    health41.unavailable();
    catalogRows=[];for(const id of ["quick-catalog","quick-worker","game-count","game-state","worker-state","worker-usage"])$(id).textContent="—";
    for(const id of ["payment-counts","sandbox-counts","game-rows"])$(id).replaceChildren();
    for(const id of ["game-sync","game-error","game-results","worker-time"])$(id).textContent="";
    $("monitor-time").textContent="Monitoring belum tersedia. Pastikan SQL Upgrade 30 berhasil dijalankan, lalu muat ulang.";
    $("game-results").textContent="Data katalog tidak tersedia.";
    const first=el("option","Semua game");first.value="";$("game-filter").replaceChildren(first);
  }

  const setBusy = value => {busy=value;$("reload").disabled=value;$("prev").disabled=value||offset===0;$("next").disabled=value||offset+pageSize>=count;for(const b of document.querySelectorAll("#orders button,#orders input,#orders select,#packages button,#packages input,#export,#filters button,#filters input,#filters select"))b.disabled=value;};
  const reset = (purge=true) => {if(purge)vault.clear();clearTimeout(refreshTimer);refreshTimer=null;activeId="";until=0;renewing=false;stopRoleWatch();monitor57.reset();resetBusiness60();resetSecurity59();backup58?.reset();staff56.reset();roleUi("none");clearOnboard();stock55.reset();report54.reset();finance53.reset();crm52.reset();chat50.reset();transaction49.reset();review48.reset();invoice47.reset();referral46.reset();loyalty45.reset();rewards63?.reset();gaming64?.reset();wallet65?.reset();vouchers44.reset();customers44.reset();backup43.reset();analytics38.reset();seo37.reset();page36.reset();nav35.reset();theme34.reset();media33.reset();builder32.reset();cms31.reset();reset30();token="";epoch++;requestId++;offset=0;count=0;query="";filter="all";busy=false;$("orders").replaceChildren();$("packages").replaceChildren();$("audit").replaceChildren();$("quoted-total").textContent="—";$("unquoted").textContent="—";$("page").textContent="";$("result-info").textContent="";for(const s of ["total","pending","active","completed"])$(""+s).textContent="—";$("query").value="";$("filter").value="all";$("password").value="";$("email").value="";$("dashboard").hidden=true;$("logout").hidden=true;$("login").hidden=false;};
  async function api(path,body,access="") {
    if(access&&access===token&&until<=Date.now()+30000&&!path.startsWith("/auth/v1/")){const own=epoch,s=await vault.ensure();if(own!==epoch||!s||s.id!==activeId){const e=Error("session_changed");e.status=401;throw e;}token=s.access;until=s.until;access=s.access;arm();}
    const headers={"apikey":key,"Content-Type":"application/json"};
    if(access)headers.Authorization="Bearer "+access;
    const res=await fetch(base+path,{method:"POST",headers,body:JSON.stringify(body),cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(18000)});
    let data=null;try{data=await res.json();}catch{}
    if(!res.ok){const e=new Error("request_failed");e.status=res.status;e.code=data?.code;throw e;}
    return data;
  }
  const rpc=(name,body,access=token)=>api("/rest/v1/rpc/"+name,body,access);
  const cms31=window.FDXCMS31.mount({rpc,session:()=>({token,base,key}),denied,onDenied:handle});
  const builder32=window.FDXBUILDER32.mount({rpc,session:()=>({token,base,key}),denied,onDenied:handle});
  const media33=window.FDXMEDIA33.mount({rpc,session:()=>({token,base,key}),denied,onDenied:handle});
  const theme34=window.FDXTHEMEADMIN34.mount({rpc,session:()=>({token,base,key}),denied,onDenied:handle});
  const nav35=window.FDXNAVADMIN35.mount({rpc,session:()=>({token,base,key}),denied,onDenied:handle});
  const page36=window.FDXPAGEADMIN36.mount({rpc,session:()=>({token,base,key}),denied,onDenied:handle});
  const seo37=window.FDXSEOADMIN37.mount({rpc,session:()=>({token,base,key}),denied,onDenied:handle});
  const analytics38=window.FDXANALYTICS38.mount({rpc,session:()=>({token,base,key}),denied,onDenied:handle});
  const backup43=window.FDXBACKUP43.mount({rpc,session:()=>({token,base}),denied,onDenied:handle,onRestore:kind=>({cms:cms31,builder:builder32,theme:theme34,nav:nav35,page:page36})[kind]?.reset()});
  const backup58=window.FDXBACKUP58?.mount({rpc,session:()=>({token,base,role:adminRole}),denied,onDenied:handle});
  const monitor57=window.FDXMONITOR57.mount({rpc:(n,b,t)=>rpc("fandixd_monitor57_"+n,b,t),session:()=>({token,role:adminRole}),denied,onDenied:handle});
  const staff56=window.FDXSTAFF56.mount({rpc:(n,b,t)=>rpc("fandixd_staff56_"+n,b,t),session:()=>({token,role:adminRole}),denied,onDenied:handle,statuses,payments});
  const stock55=window.FDXSTOCK55.mount({rpc:(n,b,t)=>rpc("fandixd_stock55_"+n,b,t),session:()=>({token}),denied,onDenied:handle});
  const report54=window.FDXREPORT54.mount({rpc:(n,b,t)=>rpc("fandixd_report54_"+n,b,t),session:()=>({token}),denied,onDenied:handle});
  const finance53=window.FDXFINANCE53.mount({rpc:(n,b,t)=>rpc("fandixd_finance53_"+n,b,t),session:()=>({token}),denied,onDenied:handle});
  const crm52=window.FDXCRM52.mount({rpc:(n,b,t)=>rpc("fandixd_crm52_"+n,b,t),session:()=>({token}),denied,onDenied:handle,statuses,payments});
  const customers44=window.FDXCUSTOMERS44.mount({rpc,session:()=>({token}),denied,onDenied:handle,statuses,payments});
 const vouchers44=window.FDXVOUCHER44.mount({rpc,session:()=>({token}),denied,onDenied:handle});
 const loyalty45=window.FDXLOYALTY45.mount({rpc,session:()=>({token}),denied,onDenied:handle});
 const rewards63=window.FDXREWARDS63_ADMIN?.mount({rpc,session:()=>({token,role:adminRole}),denied,onDenied:handle});
 const gaming64=window.FDXGAMING64_ADMIN?.mount({rpc:(name,args,t)=>rpc("fandixd_gaming64_"+name,args,t),session:()=>({token,role:adminRole}),denied,onDenied:handle});
 const wallet65=window.FDXWALLET65?.mount({admin:true,rpc:(name,args,t)=>rpc("fandixd_wallet65_"+name,args,t),session:()=>({token,role:adminRole}),denied,onDenied:handle});
 const chat50=window.FDXCHAT50.mount({scope:"admin",rpc:(n,b,t)=>rpc("fandixd_chat50_"+n,b,t),session:()=>({token}),onDenied:handle});
 const transaction49=window.FDXTRANSACTION49.mount({scope:"admin",rpc:(n,b,t)=>rpc("fandixd_notify49_"+n,b,t),session:()=>({token}),onDenied:handle,onOpen:()=>switchTab("notifications")});
 $("na49-orders").addEventListener("click",()=>switchTab("orders"));
 $("n42-open").addEventListener("click",()=>transaction49.refresh());
 document.querySelector('[data-tab="notifications"]').addEventListener("click",()=>transaction49.refresh());
 const review48=window.FDXREVIEW48.mountAdmin({rpc:(n,b,t)=>rpc("fandixd_review48_"+n,b,t),session:()=>({token}),onDenied:handle});
 const invoice47=window.FDXINVOICE47.mount({fetchInvoice:(n,t)=>rpc("fandixd_invoice47_get",{p_order_number:n},t),session:()=>({token}),onDenied:handle});
 const referral46=window.FDXREFERRAL46_ADMIN.mount({rpc,session:()=>({token}),denied,onDenied:handle});
  function denied(e){return e.status===401||e.status===403||e.code==="42501"||e.code==="PGRST301";}
  function handle(e){if(denied(e)){reset();msg("Sesi berakhir atau akses admin dicabut. Silakan masuk kembali.",true);}else msg("Permintaan gagal. Coba muat ulang atau periksa koneksi.",true);}
  function drawOrder(o){
    const article=el("article",null,"order");
    const top=el("div",null,"order-top");
    const title=el("div");title.append(el("h3",o.order_number||"Pesanan tanpa nomor"),el("p",o.service_name));
    top.append(title,el("div",money(o.amount_idr),"amount"));article.append(top);
    article.append(el("p",fmtDate(o.created_at),"muted"));
    const tags=el("div",null,"tags");
    tags.append(el("span",statuses[o.order_status]||"Status tidak dikenal","tag"),el("span",payments[o.payment_status]||"Pembayaran tidak dikenal",o.payment_status==="paid"?"tag paid":"tag"));article.append(tags);
    const details=el("details");details.append(el("summary","Detail pelanggan"),el("p","Nama: "+o.customer_name),el("p","WhatsApp: "+o.customer_whatsapp),el("p","Kebutuhan: "+(o.details||"—"),"details"));article.append(details);
    const phone=String(o.customer_whatsapp||"").replace(/^\+/,"").replace(/^0/,"62");
    if (/^[1-9][0-9]{7,14}$/.test(phone)){
      const wa=el("a","Hubungi via WhatsApp","wa-link");
      wa.href="https://wa.me/"+phone+"?text="+encodeURIComponent("Halo, saya admin FANDIXD terkait pesanan "+(o.order_number||"Anda")+".");
      wa.target="_blank";wa.rel="noopener noreferrer";details.append(wa);
    }
    if(o.package_code===null && o.amount_idr===null && o.payment_status==="unpaid" && o.order_status==="pending_confirmation"){
      const quote=el("div",null,"change quote"), field=el("div"), input=el("input");
      input.type="number";input.min="1";input.max="1000000000";input.step="1";input.placeholder="Contoh: 75000";input.className="quote-input";input.id="quote-"+o.id;
      const qlabel=el("label","Penawaran custom (Rp)");qlabel.htmlFor=input.id;
      field.append(qlabel,input);const button=el("button","Simpan penawaran");
      quote.append(field,button);article.append(quote);
      button.addEventListener("click",()=>{const amount=Number(input.value);if(!validAmount(amount)){msg("Masukkan nominal rupiah bulat yang valid.",true);return;}
        if(!busy&&token&&confirm("Tetapkan penawaran "+money(amount)+"? Nominal tidak dapat diedit ulang melalui dashboard ini."))mutate("fandixd_admin_custom_quote",{p_id:o.id,p_amount:amount,p_expected_updated_at:o.updated_at},"Penawaran berhasil disimpan. Hubungi pelanggan untuk konfirmasi.");});
    }
    const change=el("div",null,"change"), group=el("div"), select=el("select");
    select.id="status-"+o.id;
    const label=el("label","Ubah status pengerjaan");label.htmlFor=select.id;fill(select);select.value=o.order_status;
    group.append(label,select);const save=el("button","Simpan status");save.type="button";change.append(group,save);article.append(change);
    save.addEventListener("click", async()=>{
      if(busy||!token||select.value===o.order_status)return;
      const next=select.value;
      if(!Object.hasOwn(statuses,next)||!window.confirm("Ubah status pesanan menjadi "+statuses[next]+"?"))return;
      const own=epoch;setBusy(true);msg("Menyimpan perubahan...");
      try{
        await rpc("fandixd_admin_update",{p_id:o.id,p_status:next,p_expected_updated_at:o.updated_at});
        if(own!==epoch)return;
        await load("Status pengerjaan berhasil diperbarui.");
      }catch(e){
        if(own!==epoch)return;
        if(e.code==="40001"||e.code==="P0002"){await load("Data telah berubah. Periksa status terbaru sebelum mengulang.");}
        else handle(e);
      }finally{if(own===epoch)setBusy(false);}
    });
    const invoiceButton=invoice47.button(o);if(invoiceButton)article.append(invoiceButton);
    return article;
  }
  const validAmount=n=>Number.isInteger(n)&&n>=1&&n<=1000000000;
  async function mutate(name,args,success){
    if(!token||busy)return;
    const own=epoch;setBusy(true);msg("Menyimpan perubahan...");
    try{await rpc(name,args);if(own===epoch)await load(success);}
    catch(e){if(own===epoch){if(e.code==="40001"||e.code==="P0002"||e.code==="22023")await load("Data berubah atau tidak memenuhi syarat. Periksa kembali.");else handle(e);}}
    finally{if(own===epoch)setBusy(false);}
  }
  function renderOverview(data){
    if(!Array.isArray(data?.packages)||!Array.isArray(data?.events))throw Error("invalid_overview");
    $("quoted-total").textContent=money(data.figures?.quoted_total??0);
    $("unquoted").textContent=String(data.figures?.unquoted??0);
    $("packages").replaceChildren();
    for(const p of data.packages){
      const card=el("article",null,"package-card");
      card.append(el("h3",p.name),el("p","Harga aktif: "+money(p.price_idr)+(p.active?"":" (nonaktif)")),el("p","Draft tersimpan: "+(p.draft_price==null?"Belum ada":money(p.draft_price)),"muted"));
      const controls=el("div",null,"change"),field=el("div"),input=el("input");input.type="number";input.min="1";input.max="1000000000";input.step="1";input.value=String(p.draft_price??p.price_idr);input.id="draft-"+p.code;
      const label=el("label","Draft harga baru (Rp)");label.htmlFor=input.id;field.append(label,input);const button=el("button","Simpan draft");controls.append(field,button);card.append(controls);$("packages").append(card);
      button.addEventListener("click",()=>{const amount=Number(input.value);if(!validAmount(amount)){msg("Masukkan nominal rupiah bulat yang valid.",true);return;}if(!busy&&token&&confirm("Simpan draft "+money(amount)+"? Harga aktif tidak berubah."))mutate("fandixd_admin_price_draft",{p_code:p.code,p_price:amount,p_expected_updated_at:p.draft_updated_at},"Draft harga tersimpan. Harga aktif belum berubah.");});
    }
    $("audit").replaceChildren();
    for(const a of data.events){
      const row=el("article",null,"audit-row"),statusEvent=a.action==="order_status";
      row.append(el("strong",({order_status:"Status pengerjaan",price_draft:"Draft harga",custom_quote:"Penawaran custom"})[a.action]||"Perubahan"),el("p",a.target),el("p",(statusEvent?statuses[a.old_value]||"—":a.old_value==null?"—":money(Number(a.old_value)))+" → "+(statusEvent?statuses[a.new_value]||"—":money(Number(a.new_value)))),el("time",fmtDate(a.created_at)));$("audit").append(row);
    }
    if(!data.events.length)$("audit").append(el("p","Belum ada aktivitas.","muted"));
  }
  // Quote every field and neutralize spreadsheet formulas, including whitespace prefixes.
  const csvCell=v=>{let text=String(v??"");if(/^[\s\u0000-\u001f]*[=+@-]/u.test(text)||/^[\t\r\n]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
  $("export").addEventListener("click",async()=>{
    if(!token||busy||!confirm("Unduh laporan sesuai filter saat ini? Simpan file secara pribadi."))return;
    const own=epoch;setBusy(true);msg("Menyiapkan CSV...");
    try{
      const rows=await rpc("fandixd_admin_pro_export",{p_query:query,p_filter:filter});
      if(own!==epoch)return;
      if(!Array.isArray(rows))throw Error("invalid_export");
      const lines=[["Nomor pesanan","Layanan","Nominal IDR","Status pengerjaan","Status pembayaran","Tanggal WIB"],...rows.map(o=>[o.order_number,o.service_name,o.amount_idr,statuses[o.order_status]||o.order_status,payments[o.payment_status]||o.payment_status,fmtDate(o.created_at)])].map(row=>row.map(csvCell).join(","));
      const url=URL.createObjectURL(new Blob(["\uFEFF"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"})),a=el("a");a.href=url;a.download="FANDIXD-laporan-pesanan-"+new Date().toISOString().slice(0,10)+".csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      msg("Laporan CSV diunduh: "+rows.length+" pesanan.");
    }catch(e){if(own===epoch){if(e.code==="54000")msg("Maksimal 1.000 pesanan. Persempit filter atau pencarian.",true);else handle(e);}}
    finally{if(own===epoch)setBusy(false);}
  });
  async function load(success=""){
    if(!token||adminRole!=="super")return;
    const own=epoch, id=++requestId;setBusy(true);msg("Mengambil data pesanan...");
    try{
      const [data,overview,monitor]=await Promise.all([rpc("fandixd_admin_pro_list",{p_query:query,p_filter:filter,p_offset:offset}),rpc("fandixd_admin_pro_overview",{}),rpc("fandixd_admin30_overview",{}).then(value=>({value})).catch(error=>({error}))]);
      if(own!==epoch||id!==requestId)return;
      if(!data||!Array.isArray(data.orders)||!Number.isFinite(Number(data.count)))throw Error("invalid_response");
      count=Number(data.count);
      renderOverview(overview);
      if(monitor.error && denied(monitor.error)){handle(monitor.error);return;}
      if(monitor.error)monitorUnavailable();else {try{render30(monitor.value);}catch{monitorUnavailable();}}
      if(offset>0&&offset>=count){offset=Math.max(0,Math.floor((count-1)/pageSize)*pageSize);return await load(success);}
      for(const s of ["total","pending","active","completed"])$(s).textContent=String(data.stats?.[s]??"—");
      $("orders").replaceChildren(...data.orders.map(drawOrder));
      if(!data.orders.length)$("orders").append(el("p","Belum ada pesanan yang sesuai.","muted"));
      $("result-info").textContent=count+" pesanan ditemukan";
      $("page").textContent="Halaman "+(Math.floor(offset/pageSize)+1)+" / "+Math.max(1,Math.ceil(count/pageSize));
      msg(success);
    }catch(e){if(own===epoch&&id===requestId){monitorUnavailable();$("orders").replaceChildren();$("packages").replaceChildren();$("audit").replaceChildren();$("quoted-total").textContent="—";$("unquoted").textContent="—";for(const s of ["total","pending","active","completed"])$(s).textContent="—";$("result-info").textContent="";$("page").textContent="";handle(e);}}
    finally{if(own===epoch&&id===requestId)setBusy(false);}
  }
  function arm(){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>void renew(),Math.max(1000,until-Date.now()-90000));}
  async function renew(){
    if(document.hidden||renewing||!token)return;renewing=true;const own=epoch,id=activeId;
    try{const s=await vault.ensure();if(own!==epoch)return;if(!s||s.id!==id){reset(false);msg("Sesi berakhir atau berubah. Silakan masuk kembali.",true);if(vault.read())void restore();return;}
      token=s.access;until=s.until;arm();await checkRole();}
    catch(e){if(own===epoch){if(Date.now()>=until){reset(false);msg("Koneksi terputus. Sesi akan dipulihkan otomatis.",true);refreshTimer=setTimeout(()=>void restore(),15000);}else{clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>void renew(),15000);}}}
    finally{if(own===epoch)renewing=false;}
  }
  async function activate(auth,saved,own){
    const t=auth?auth.access_token:saved?.access;if(typeof t!=="string")throw Error("invalid_session");
    const access=await rpc("fandixd_staff56_role",{},t);if(own!==epoch)return;
    if(!access||typeof access.id!=="string"||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(access.id)||!["super","finance","product","transactions","support","none"].includes(access.role))throw Error("invalid_role");
    if(access.role==="none"){vault.clear();$("staff56-own-id").value=access.id;$("staff56-onboard").hidden=false;msg("Akun belum memiliki izin staf.",true);api("/auth/v1/logout?scope=local",{},t).catch(()=>{});return;}
    const s=auth?vault.save(auth,$("remember-admin").checked):vault.read();if(!s||s.access!==t)throw Error("session_changed");
    token=t;activeId=s.id;until=s.until;arm();roleUi(access.role);startRoleWatch();
    $("email").value="";$("login").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;offset=0;
    if(access.role==="super"){switchTab("overview");transaction49.start();chat50.start();await load();}
    else{if(access.role==="support")chat50.start();const first=roleTabs[access.role][0];tabs.find(b=>b.dataset.tab===first)?.click();msg("Masuk sebagai "+roleNames[access.role]+".");}
  }
  async function restore(){if(!configured||token||$("login-button").disabled||!vault.read()||document.hidden)return;
    $("login-button").disabled=true;const own=++epoch;msg("Memulihkan sesi admin...");
    try{const s=await vault.ensure();if(own!==epoch)return;if(!s){reset(false);msg("Sesi berakhir. Silakan masuk kembali.",true);return;}await activate(null,s,own);}
    catch(e){if(own===epoch){const invalid=denied(e)||e.status===400;reset(invalid);msg(invalid?"Sesi atau akses admin sudah tidak berlaku. Silakan masuk kembali.":"Koneksi bermasalah. Sesi akan dipulihkan otomatis.",true);if(!invalid)refreshTimer=setTimeout(()=>void restore(),15000);}}
    finally{$("login-button").disabled=!configured;}
  }
  $("login-form").addEventListener("submit",async e=>{
    e.preventDefault();if(!configured||$("login-button").disabled)return;
    $("login-button").disabled=true;clearOnboard();msg("Memeriksa akun...");
    const own=++epoch;const email=$("email").value.trim(),password=$("password").value;$("password").value="";
    try{const auth=await api("/auth/v1/token?grant_type=password",{email,password});if(own!==epoch)return;await activate(auth,null,own);}
    catch(e){if(own===epoch){msg(e.status===400||e.status===401?"Email atau kata sandi tidak valid, atau akun belum aktif.":"Gagal masuk. Periksa koneksi dan konfigurasi.",true);}}
    finally{$("login-button").disabled=!configured;}
  });
  function resetSecurity59(){const report=$("s59-report");if(report)report.textContent="Belum diperiksa.";for(const id of ["s59-check","s59-others"]){const b=$(id);if(b)b.disabled=false;}}
  async function security59(revoke=false){
    if(!token||adminRole!=="super")return;
    if(revoke&&!window.confirm("Akhiri semua sesi lain akun ini? Perangkat ini tetap masuk. Akun pelanggan dengan email yang sama di perangkat lain juga dapat keluar."))return;
    const own=epoch,check=$("s59-check"),others=$("s59-others"),report=$("s59-report");if(!check||!others||!report)return;
    check.disabled=others.disabled=true;report.textContent="Memeriksa keamanan…";
    try{
      let d=await rpc("fandixd_security59_status",{});if(own!==epoch)return;
      if(revoke){await api("/auth/v1/logout?scope=others",{},token);if(own!==epoch)return;d=await rpc("fandixd_security59_status",{});if(own!==epoch)return;}
      if(!d||d.session_valid!==true||!Number.isInteger(d.public_tables)||!Number.isInteger(d.rls_enabled)||!Number.isInteger(d.active_session_records))throw Error("invalid_status");
      report.textContent=(revoke?"Permintaan keluar sesi lain dikonfirmasi server. ":"")+"Sesi ini valid. RLS aktif: "+d.rls_enabled+"/"+d.public_tables+" tabel publik. Catatan sesi akun: "+d.active_session_records+". Jumlah bukan jumlah perangkat fisik.";
    }catch(e){if(own===epoch){if(denied(e))handle(e);else report.textContent="Pemeriksaan belum berhasil. Coba kembali.";}
    }finally{if(own===epoch)check.disabled=others.disabled=false;}
  }
  let bms60Request=0;
  const bms60Keys=["orders","customers","income","expense","net","paid","pending","working","unpaid","low","support","reviews","attention","newcustomers","completed","stock","staff","backup","monitor"];
  const bms60Number=n=>Number.isSafeInteger(n)&&n>=0?new Intl.NumberFormat("id-ID").format(n):"—";
  const bms60Money=n=>Number.isSafeInteger(n)?new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n):"—";
  const bms60Time=t=>typeof t==="string"&&Number.isFinite(Date.parse(t))?new Date(t).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB":"Belum tersedia";
  function bms60Put(k,v){const e=$("bms60-"+k);if(e)e.textContent=v;}
  function bms60Clear(){for(const k of bms60Keys)bms60Put(k,"—");const body=$("bms60-daily");if(body){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.textContent="Belum dimuat";tr.append(td);body.replaceChildren(tr);}}
  function resetBusiness60(){bms60Request++;bms60Clear();bms60Put("status","Belum dimuat.");const p=$("bms60-period"),b=$("bms60-refresh");if(p){p.value="30";p.disabled=false;}if(b)b.disabled=false;}
  async function business60Refresh(){
    const panel=$("bms60-panel"),period=$("bms60-period"),btn=$("bms60-refresh");if(!panel||!period||!btn||!token||adminRole!=="super")return;
    const days=Number(period.value);if(![7,30,90].includes(days))return;
    const own=epoch,request=++bms60Request,live=()=>own===epoch&&request===bms60Request&&adminRole==="super"&&!!token;
    btn.disabled=true;period.disabled=true;bms60Clear();bms60Put("status","Memuat ringkasan bisnis…");
    try{
      const d=await rpc("fandixd_bms60_summary",{p_days:days});if(!live())return;
      if(!d||d.days!==days||!d.orders||!d.customers||!d.finance||!d.stock||!d.monitor||!Array.isArray(d.daily)||d.daily.length!==7)throw Error("invalid_summary");
      const n=bms60Number,m=bms60Money;
      const vals={orders:n(d.orders.new),customers:n(d.customers.total),income:m(d.finance.income),expense:m(d.finance.expense),net:Number.isSafeInteger(d.finance.income)&&Number.isSafeInteger(d.finance.expense)?m(d.finance.income-d.finance.expense):"—",paid:n(d.orders.paid_recorded),pending:n(d.orders.pending),working:n(d.orders.working),unpaid:n(d.orders.unpaid),low:Number.isSafeInteger(d.stock.low)&&Number.isSafeInteger(d.stock.empty)?n(d.stock.low+d.stock.empty):"—",support:n(d.support),reviews:n(d.reviews),attention:d.monitor.services>0?n(d.monitor.attention):"Belum ada data",newcustomers:n(d.customers.new),completed:n(d.orders.completed_now),stock:n(d.stock.active),staff:n(d.staff),backup:bms60Time(d.backup),monitor:bms60Time(d.monitor.latest)};
      for(const [k,v] of Object.entries(vals))bms60Put(k,v);
      const rows=d.daily.map(r=>{const tr=document.createElement("tr");for(const v of [r.date,n(r.orders),m(r.income),m(r.expense)]){const td=document.createElement("td");td.textContent=typeof v==="string"?v:"—";tr.append(td);}return tr;});$("bms60-daily").replaceChildren(...rows);
      bms60Put("status","Periode "+d.from+" hingga "+d.through+" · diperbarui "+bms60Time(d.as_of));
    }catch(e){if(live()){if(denied(e))handle(e);else bms60Put("status","Ringkasan belum tersedia. Coba muat ulang.");}}
    finally{if(live()){btn.disabled=false;period.disabled=false;}}
  }
  $("bms60-refresh")?.addEventListener("click",business60Refresh);
  $("bms60-period")?.addEventListener("change",business60Refresh);
  document.querySelectorAll("[data-bms60-go]").forEach(b=>b.addEventListener("click",()=>{const tab=b.dataset.bms60Go;if(canTab(tab))tabs.find(x=>x.dataset.tab===tab)?.click();}));
  $("s59-check")?.addEventListener("click",()=>security59(false));
  $("s59-others")?.addEventListener("click",()=>security59(true));
  $("logout").addEventListener("click",()=>{const access=token;reset();msg("Kamu telah keluar.");if(access)api("/auth/v1/logout?scope=local",{},access).catch(()=>msg("Sesi perangkat dihapus; logout server belum terkonfirmasi.",true));});
  window.addEventListener("online",()=>{if(token)void renew();else if(vault.read())void restore();});
  window.addEventListener("storage",e=>{if(e.key===vault.slot||e.key===null){const s=vault.read();if(token&&s?.id!==activeId){reset(false);msg("Sesi berubah pada tab lain.");}if(s){if(token)void renew();else void restore();}}});
  $("filters").addEventListener("submit",e=>{e.preventDefault();if(!token||busy)return;query=$("query").value.trim();filter=$("filter").value;offset=0;load();});
  $("reload").addEventListener("click",()=>{if(!busy)load();});
  $("prev").addEventListener("click",()=>{if(!busy&&offset>0){offset-=pageSize;load();}});
  $("next").addEventListener("click",()=>{if(!busy&&offset+pageSize<count){offset+=pageSize;load();}});
  // Clear sensitive DOM on navigation, including back-forward cache restores.
  window.addEventListener("pagehide",()=>reset(false));
  window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
  if(!configured){$("login-button").disabled=true;msg("Konfigurasi admin atau domain resmi belum sesuai.",true);}else void restore();
})();






