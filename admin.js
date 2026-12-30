"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const cfg = window.FANDIXD_ADMIN_CONFIG || {};
  const base = typeof cfg.supabaseUrl === "string" ? cfg.supabaseUrl.replace(/\/$/, "") : "";
  const key = cfg.publishableKey;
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
  const setBusy = value => {busy=value;$("reload").disabled=value;$("prev").disabled=value||offset===0;$("next").disabled=value||offset+pageSize>=count;for(const b of $("orders").querySelectorAll("button,select"))b.disabled=value;};
  const reset = () => {token="";epoch++;requestId++;offset=0;count=0;query="";filter="all";busy=false;$("orders").replaceChildren();$("page").textContent="";$("result-info").textContent="";for(const s of ["total","pending","active","completed"])$(""+s).textContent="—";$("query").value="";$("filter").value="all";$("password").value="";$("email").value="";$("dashboard").hidden=true;$("logout").hidden=true;$("login").hidden=false;};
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
  async function load(success=""){
    if(!token)return;
    const own=epoch, id=++requestId;setBusy(true);msg("Mengambil data pesanan...");
    try{
      const data=await rpc("fandixd_admin_list",{p_query:query,p_filter:filter,p_offset:offset});
      if(own!==epoch||id!==requestId)return;
      if(!data||!Array.isArray(data.orders)||!Number.isFinite(Number(data.count)))throw Error("invalid_response");
      count=Number(data.count);
      if(offset>0&&offset>=count){offset=Math.max(0,Math.floor((count-1)/pageSize)*pageSize);return await load(success);}
      for(const s of ["total","pending","active","completed"])$(s).textContent=String(data.stats?.[s]??"—");
      $("orders").replaceChildren(...data.orders.map(drawOrder));
      if(!data.orders.length)$("orders").append(el("p","Belum ada pesanan yang sesuai.","muted"));
      $("result-info").textContent=count+" pesanan ditemukan";
      $("page").textContent="Halaman "+(Math.floor(offset/pageSize)+1)+" / "+Math.max(1,Math.ceil(count/pageSize));
      msg(success);
    }catch(e){if(own===epoch&&id===requestId){$("orders").replaceChildren();for(const s of ["total","pending","active","completed"])$(s).textContent="—";$("result-info").textContent="";$("page").textContent="";handle(e);}}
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
