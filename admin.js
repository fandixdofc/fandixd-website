"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const cfg = window.FANDIXD_ADMIN_CONFIG || {};
  const base = typeof cfg.supabaseUrl === "string" ? cfg.supabaseUrl.trim().replace(/\/$/, "") : "";
  const key = typeof cfg.publishableKey === "string" ? cfg.publishableKey.trim() : "";
  const configured = /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base) && typeof key === "string" && /^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  const statuses = {pending_confirmation:"Menunggu konfirmasi",confirmed:"Dikonfirmasi",in_progress:"Dalam pengerjaan",review:"Review",completed:"Selesai",cancelled:"Dibatalkan"};
  const payments = {unpaid:"Belum dibayar",pending:"Menunggu pembayaran",paid:"Lunas",failed:"Gagal",expired:"Kedaluwarsa",refunded:"Dikembalikan"};
  const pageSize = 25;
  let token = "", epoch = 0, requestId = 0, offset = 0, count = 0, query = "", filter = "all", busy = false;
  const money = value => value == null ? "Menunggu penawaran" : new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(value);
  const fmtDate = value => { const d = new Date(value); return Number.isNaN(d.getTime()) ? "—" : new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(d) + " WIB"; };
  const el = (tag, value, cls) => {const n = document.createElement(tag); if(value != null)n.textContent = value; if(cls)n.className=cls;return n;};
  const msg = (value, error=false) => { $("message").textContent=value; $("message").classList.toggle("error",error); };
  const fill = select => { for(const [v,label] of Object.entries(statuses)){const op=el("option",label);op.value=v;select.append(op);} };
  fill($("filter"));
  const setBusy = value => {busy=value;$("reload").disabled=value;$("prev").disabled=value||offset===0;$("next").disabled=value||offset+pageSize>=count;for(const b of document.querySelectorAll("#orders button,#orders input,#orders select,#packages button,#packages input,#export,#filters button,#filters input,#filters select"))b.disabled=value;};
  const reset = () => {token="";epoch++;requestId++;offset=0;count=0;query="";filter="all";busy=false;$("orders").replaceChildren();$("packages").replaceChildren();$("audit").replaceChildren();$("quoted-total").textContent="—";$("unquoted").textContent="—";$("page").textContent="";$("result-info").textContent="";for(const s of ["total","pending","active","completed"])$(""+s).textContent="—";$("query").value="";$("filter").value="all";$("password").value="";$("email").value="";$("dashboard").hidden=true;$("logout").hidden=true;$("login").hidden=false;};
  async function api(path,body,access="") {
    const headers={"apikey":key,"Content-Type":"application/json"};
    if(access)headers.Authorization="Bearer "+access;
    const res=await fetch(base+path,{method:"POST",headers,body:JSON.stringify(body),cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(18000)});
    let data=null;try{data=await res.json();}catch{}
    if(!res.ok){const e=new Error("request_failed");e.status=res.status;e.code=data?.code;throw e;}
    return data;
  }
  const rpc=(name,body,access=token)=>api("/rest/v1/rpc/"+name,body,access);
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
    if(!token)return;
    const own=epoch, id=++requestId;setBusy(true);msg("Mengambil data pesanan...");
    try{
      const [data,overview]=await Promise.all([rpc("fandixd_admin_pro_list",{p_query:query,p_filter:filter,p_offset:offset}),rpc("fandixd_admin_pro_overview",{})]);
      if(own!==epoch||id!==requestId)return;
      if(!data||!Array.isArray(data.orders)||!Number.isFinite(Number(data.count)))throw Error("invalid_response");
      count=Number(data.count);
      renderOverview(overview);
      if(offset>0&&offset>=count){offset=Math.max(0,Math.floor((count-1)/pageSize)*pageSize);return await load(success);}
      for(const s of ["total","pending","active","completed"])$(s).textContent=String(data.stats?.[s]??"—");
      $("orders").replaceChildren(...data.orders.map(drawOrder));
      if(!data.orders.length)$("orders").append(el("p","Belum ada pesanan yang sesuai.","muted"));
      $("result-info").textContent=count+" pesanan ditemukan";
      $("page").textContent="Halaman "+(Math.floor(offset/pageSize)+1)+" / "+Math.max(1,Math.ceil(count/pageSize));
      msg(success);
    }catch(e){if(own===epoch&&id===requestId){$("orders").replaceChildren();$("packages").replaceChildren();$("audit").replaceChildren();$("quoted-total").textContent="—";$("unquoted").textContent="—";for(const s of ["total","pending","active","completed"])$(s).textContent="—";$("result-info").textContent="";$("page").textContent="";handle(e);}}
    finally{if(own===epoch&&id===requestId)setBusy(false);}
  }
  $("login-form").addEventListener("submit",async e=>{
    e.preventDefault();if(!configured||$("login-button").disabled)return;
    $("login-button").disabled=true;msg("Memeriksa akun...");
    const own=++epoch;const email=$("email").value.trim(),password=$("password").value;
    $("password").value="";
    try{
      const auth=await api("/auth/v1/token?grant_type=password",{email,password});
      if(own!==epoch)return;
      if(typeof auth?.access_token!=="string")throw Error("invalid_session");
      const allowed=await rpc("fandixd_admin_is_allowed",{},auth.access_token);
      if(own!==epoch)return;
      if(allowed!==true){msg("Akun ini tidak memiliki izin admin.",true);return;}
      token=auth.access_token;
      $("email").value="";$("login").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;offset=0;
      await load();
    }catch(e){if(own===epoch){msg(e.status===400||e.status===401?"Email atau kata sandi tidak valid, atau akun belum aktif.":"Gagal masuk. Periksa koneksi dan konfigurasi.",true);}}
    finally{$("login-button").disabled=!configured;}
  });
  $("logout").addEventListener("click",()=>{const access=token;reset();msg("Kamu telah keluar.");if(access)api("/auth/v1/logout?scope=local",{},access).catch(()=>{});});
  $("filters").addEventListener("submit",e=>{e.preventDefault();if(!token||busy)return;query=$("query").value.trim();filter=$("filter").value;offset=0;load();});
  $("reload").addEventListener("click",()=>{if(!busy)load();});
  $("prev").addEventListener("click",()=>{if(!busy&&offset>0){offset-=pageSize;load();}});
  $("next").addEventListener("click",()=>{if(!busy&&offset+pageSize<count){offset+=pageSize;load();}});
  // Clear sensitive DOM on navigation, including back-forward cache restores.
  window.addEventListener("pagehide",reset);
  window.addEventListener("pageshow", e=>{if(e.persisted){reset();msg("Masuk kembali untuk melihat pesanan.");}});
  if(!configured){$("login-button").disabled=true;msg("Konfigurasi admin belum lengkap. Isi publishable key di admin-config.js.",true);}
})();
