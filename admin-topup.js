"use strict";
(()=>{
 const $=id=>document.getElementById(id),cfg=window.FANDIXD_ADMIN_CONFIG||{};
 const base=typeof cfg.supabaseUrl==="string"?cfg.supabaseUrl.trim().replace(/\/$/,""):"";
 const key=typeof cfg.publishableKey==="string"?cfg.publishableKey.trim():"";
 const configured=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
 let token="",busy=false,epoch=0;
 const money=n=>n==null?"Belum ditetapkan":new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
 const msg=s=>{$("message").textContent=s;};
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 async function api(path,body,access=token){if(!configured)throw Error("config");const headers={apikey:key,"Content-Type":"application/json"};if(access)headers.Authorization="Bearer "+access;const r=await fetch(base+path,{method:"POST",headers,body:JSON.stringify(body),signal:AbortSignal.timeout(18000),redirect:"error"});const d=await r.json().catch(()=>null);if(!r.ok){const e=Error("api");e.status=r.status;e.code=d?.code;throw e;}return d;}
 const rpc=(name,body={})=>api("/rest/v1/rpc/"+name,body);
 function busyState(v){busy=v;for(const b of document.querySelectorAll("#dashboard button,#dashboard input,#login-form button"))b.disabled=v;}
 function reset(){epoch++;token="";$("dashboard").hidden=true;$("login").hidden=false;$("catalog").replaceChildren();$("orders").replaceChildren();$("password").value="";busyState(false);}
 function handle(e){if(e.status===401||e.status===403||e.code==="42501"){reset();msg("Sesi tidak valid atau bukan admin. Masuk kembali.");}else if(e.code==="23505")msg("Referensi pembayaran sudah pernah digunakan. Jangan konfirmasi dua kali.");else msg("Permintaan gagal atau data berubah. Muat ulang dan periksa kembali.");}
 async function mutate(name,args){if(busy||!token)return;const own=epoch;busyState(true);msg("Menyimpan...");try{await rpc(name,args);if(own!==epoch)return;await load();if(own===epoch)msg("Perubahan berhasil disimpan.");}catch(e){if(own===epoch)handle(e);}finally{if(own===epoch)busyState(false);}}
 function drawCatalog(p){
  const card=el("article",null,"admin-card");card.append(el("h3",p.game),el("p",p.nominal+" "+p.unit),el("p",p.sku,"note"));
  const label=el("label","Harga jual (Rp)"),input=el("input");input.type="number";input.min="1";input.max="1000000000";input.step="1";input.value=p.price_idr??"";label.append(input);
  const active=el("input");active.type="checkbox";active.checked=!!p.active;const a=el("label");a.append(active,document.createTextNode("Aktif di toko"));
  const b=el("button","Simpan harga","primary");b.addEventListener("click",()=>{const price=input.value.trim()===""?null:Number(input.value);if((price!==null&&(!Number.isInteger(price)||price<1||price>1000000000))||(active.checked&&price===null)){msg("Masukkan harga yang valid sebelum mengaktifkan produk.");return;}if(confirm("Simpan harga "+money(price)+" dan status "+(active.checked?"aktif":"nonaktif")+"?"))mutate("fandixd_topup_admin_price",{p_sku:p.sku,p_price:price,p_active:active.checked,p_expected_updated:p.updated_at});});card.append(label,a,b);return card;
 }
 function drawOrder(o){
  const card=el("article",null,"admin-card");card.append(el("h3",o.order_number),el("p",o.service_name),el("p",money(o.amount_idr)),el("p",o.payment_status+" · "+o.order_status,"note"));
  if(o.payment_status==="unpaid"&&["pending_confirmation","confirmed"].includes(o.order_status)){
   const label=el("label","Nominal dana masuk (Rp)"),amount=el("input");amount.type="number";amount.min="1";amount.step="1";label.append(amount);
   const rl=el("label","Referensi mutasi pembayaran"),ref=el("input");ref.maxLength=120;ref.placeholder="ID transaksi dari mutasi";rl.append(ref);
   const b=el("button","Konfirmasi pembayaran","primary");
   b.addEventListener("click",()=>{const n=Number(amount.value),r=ref.value.trim();if(n!==o.amount_idr||!Number.isInteger(n)||!/^[A-Za-z0-9._:/-]{4,120}$/.test(r)){msg("Nominal harus sama dan referensi mutasi valid.");return;}if(confirm("Saya sudah memeriksa dana masuk sebesar "+money(n)+" pada mutasi resmi, dan referensi ini belum dipakai. Konfirmasi?"))mutate("fandixd_topup_admin_payment",{p_id:o.id,p_amount:n,p_reference:r,p_expected_updated:o.updated_at});});
   card.append(label,rl,b);
  }return card;
 }
 async function load(){const own=epoch;const [c,o]=await Promise.all([rpc("fandixd_topup_admin_catalog"),rpc("fandixd_topup_admin_orders")]);if(own!==epoch)return;if(!Array.isArray(c)||!Array.isArray(o))throw Error("invalid");$("catalog").replaceChildren(...c.map(drawCatalog));$("orders").replaceChildren(...o.map(drawOrder));if(!o.length)$("orders").append(el("p","Belum ada transaksi."));}
 $("login-form").addEventListener("submit",async e=>{e.preventDefault();if(busy||!configured)return;const own=++epoch;busyState(true);msg("Memeriksa akses...");try{const d=await api("/auth/v1/token?grant_type=password",{email:$("email").value.trim(),password:$("password").value},"");if(own!==epoch)return;token=d.access_token;if(typeof token!=="string"||await rpc("fandixd_admin_is_allowed")!==true)throw Object.assign(Error("denied"),{status:403});if(own!==epoch)return;await load();if(own!==epoch)return;$("password").value="";$("login").hidden=true;$("dashboard").hidden=false;msg("Admin terhubung.");}catch(e){if(own===epoch){reset();msg("Gagal masuk. Periksa akun admin, konfigurasi dan migrasi database.");}}finally{if(own===epoch)busyState(false);}});
 $("reload").addEventListener("click",async()=>{if(!token||busy)return;const own=epoch;busyState(true);try{await load();if(own===epoch)msg("Data terbaru dimuat.");}catch(e){if(own===epoch)handle(e);}finally{if(own===epoch)busyState(false);}});
 $("logout").addEventListener("click",()=>{reset();msg("Keluar dari sesi lokal.");});
 if(!configured){msg("Konfigurasi admin belum tersedia. Gunakan admin-config.js yang sudah ada.");$("login-form").querySelector("button").disabled=true;}
})();
