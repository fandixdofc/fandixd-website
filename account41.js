"use strict";
(()=>{
 const $=id=>document.getElementById(id),cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 const site="https://www.fandixd.kdns.fr/",slot="fandixd-customer41-session";
 const configured=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)&&location.origin===new URL(site).origin;
 let access="",until=0,busy=false,registration=false,epoch=0,timer=null,profileId="";
 function msg(s,error=false){$("notice").textContent=s;$("notice").dataset.error=String(error);}
 function controls(){for(const id of ["login-submit","login-tab","register-tab","logout"])$(id).disabled=busy||!configured;$("reg-submit").disabled=busy||!registration;$("edit-name").disabled=busy||!profileId;$("edit-submit").disabled=busy||!profileId;}
 function switchTo(reg){$("login").hidden=reg;$("register").hidden=!reg;$("login-tab").setAttribute("aria-pressed",String(!reg));$("register-tab").setAttribute("aria-pressed",String(reg));$("login-password").value="";$("reg-password").value="";$("reg-confirm").value="";}
 async function request(path,{method="GET",body,token="",prefer}={}){
  const headers={apikey:key};if(body!==undefined)headers["Content-Type"]="application/json";if(token)headers.Authorization="Bearer "+token;if(prefer)headers.Prefer=prefer;
  const res=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(16000)});
  let d=null;try{d=await res.json();}catch{}
  if(!res.ok){const e=Error("request_failed");e.code=d?.error_code||d?.code;e.status=res.status;throw e;}return d;
 }
 function erase(){try{sessionStorage.removeItem(slot);}catch{}}
 function clear(){epoch++;access="";until=0;clearTimeout(timer);erase();$("member-name").textContent="";$("member-email").textContent="";profileId="";$("member-since").textContent="—";$("edit-name").value="";$("profile-status").textContent="";$("intro").hidden=false;document.body.classList.remove("signed-in");$("account").hidden=true;$("auth-card").hidden=false;busy=false;controls();}
 function save(){try{sessionStorage.setItem(slot,JSON.stringify({access,until}));}catch{}}
 function expire(){clear();msg("Sesi sudah berakhir. Silakan masuk kembali.",true);}
 function arm(){clearTimeout(timer);timer=setTimeout(expire,Math.max(0,until-Date.now()));}
 function validUser(u){return !!u&&typeof u.id==="string"&&/^[a-f0-9-]{36}$/i.test(u.id)&&typeof u.email==="string"&&!!u.email_confirmed_at&&u.is_anonymous!==true;}
 function safeName(v){return typeof v==="string"&&v.trim().length>0&&Array.from(v.trim()).length<=80&&!/[\x00-\x1f\x7f]/.test(v)?v.trim():"Pelanggan FANDIXD";}
 async function profile(u,t,own){
  const path="/rest/v1/fandixd_customer41_profiles?select=display_name,created_at&user_id=eq."+encodeURIComponent(u.id);
  let rows=await request(path,{token:t});if(own!==epoch)return;
  if(!Array.isArray(rows))throw Error("profile");
  if(!rows.length){await request("/rest/v1/fandixd_customer41_profiles?on_conflict=user_id",{method:"POST",token:t,prefer:"resolution=ignore-duplicates,return=minimal",body:{user_id:u.id,display_name:safeName(u.user_metadata?.display_name)}});if(own!==epoch)return;rows=await request(path,{token:t});}
  if(own!==epoch)return;if(!Array.isArray(rows)||rows.length!==1)throw Error("profile");const row=rows[0],name=safeName(row.display_name),created=Date.parse(row.created_at);profileId=u.id;$("member-name").textContent=name;$("edit-name").value=name;$("member-since").textContent=Number.isFinite(created)?new Intl.DateTimeFormat("id-ID",{dateStyle:"long",timeZone:"Asia/Jakarta"}).format(new Date(created)):"—";$("profile-status").textContent="Nama tersimpan di akun ini.";controls();
 }
 async function activate(t,exp,own){
  const u=await request("/auth/v1/user",{token:t});if(own!==epoch)return;
  if(!validUser(u))throw Error("unverified");
  const admin=await request("/rest/v1/rpc/fandixd_admin_is_allowed",{method:"POST",token:t,body:{}});if(own!==epoch)return;
  if(admin!==false){if(admin===true)throw Error("admin_account");throw Error("permission_check");}
  if(!Number.isFinite(exp)||exp<=Date.now())throw Error("expired");
  access=t;until=Math.min(exp,Date.now()+3600000);save();arm();
  $("member-name").textContent=safeName(u.user_metadata?.display_name);$("member-email").textContent=u.email;$("auth-card").hidden=true;$("account").hidden=false;$("intro").hidden=true;document.body.classList.add("signed-in");$("profile-status").textContent="Memuat profil…";msg("Berhasil masuk.");
  try{await profile(u,t,own);}catch{if(own===epoch)$("profile-status").textContent="Profil belum dapat dimuat. Coba keluar dan masuk kembali.";}
 }
 function error(e){
  const c=e.code;
  if(e.message==="admin_account")return "Akun admin menggunakan Admin Center, bukan halaman pelanggan.";
  if(e.message==="unverified"||c==="email_not_confirmed")return "Email belum terverifikasi. Periksa kotak masuk dan spam.";
  if(e.status===429)return "Terlalu banyak percobaan. Tunggu beberapa saat sebelum mencoba kembali.";
  if(c==="over_email_send_rate_limit")return "Batas pengiriman email tercapai. Coba lagi nanti.";
  if(c==="captcha_failed")return "Pemeriksaan anti-bot diperlukan. Hubungi admin untuk bantuan.";
  if(c==="signup_disabled")return "Pendaftaran belum diaktifkan.";
  if(c==="email_address_not_authorized"||c==="unexpected_failure")return "Email belum dapat dikirim. Hubungi admin untuk memeriksa konfigurasi email.";
  if(c==="weak_password")return "Kata sandi belum memenuhi persyaratan keamanan.";
  return "Permintaan gagal. Periksa email, kata sandi, atau koneksi dan coba kembali.";
 }
 async function checkRegistration(){
  if(!configured){$("reg-ready").textContent="Buka domain resmi FANDIXD.";return;}
  try{const settings=await request("/auth/v1/settings");registration=settings?.external?.email===true&&settings.disable_signup===false&&settings.mailer_autoconfirm===false;$("reg-ready").textContent=registration?"Setelah mendaftar, periksa email untuk konfirmasi.":"Pendaftaran belum tersedia. Admin harus mengaktifkan signup dan konfirmasi email.";}catch{$("reg-ready").textContent="Status pendaftaran belum dapat diperiksa. Muat ulang halaman.";}controls();
 }
 async function challenge(){
  const b=crypto.getRandomValues(new Uint8Array(32));const s=Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));return btoa(String.fromCharCode(...hash)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
 }
 $("login-tab").onclick=()=>{switchTo(false);msg("");};$("register-tab").onclick=()=>{switchTo(true);msg("");};
 $("login").onsubmit=async e=>{e.preventDefault();if(busy||!configured)return;busy=true;controls();const own=++epoch,email=$("login-email").value.trim(),password=$("login-password").value;$("login-password").value="";msg("Memeriksa akun…");
  try{const a=await request("/auth/v1/token?grant_type=password",{method:"POST",body:{email,password}});if(own!==epoch)return;if(typeof a?.access_token!=="string"||!Number.isFinite(a.expires_in))throw Error("session");await activate(a.access_token,Date.now()+a.expires_in*1000,own);if(own===epoch)$("login-email").value="";}
  catch(e){if(own===epoch){clear();msg(error(e),true);}}finally{if(own===epoch){busy=false;controls();}}};
 $("register").onsubmit=async e=>{e.preventDefault();if(busy||!registration)return;const display_name=$("reg-name").value.trim(),email=$("reg-email").value.trim(),password=$("reg-password").value,confirm=$("reg-confirm").value;if(safeName(display_name)!==display_name||password.length<12||password!==confirm){msg("Periksa nama dan ulangi kata sandi yang sama (minimal 12 karakter).",true);return;}busy=true;controls();const own=++epoch;$("reg-password").value="";$("reg-confirm").value="";msg("Mengirim permintaan pendaftaran…");
  try{const ch=await challenge();if(own!==epoch)return;const r=await request("/auth/v1/signup?redirect_to="+encodeURIComponent(site),{method:"POST",body:{email,password,data:{display_name},code_challenge:ch,code_challenge_method:"s256"}});if(own!==epoch)return;
   if(r?.access_token){registration=false;$("reg-ready").textContent="Konfirmasi email perlu diaktifkan oleh admin.";try{await request("/auth/v1/logout?scope=local",{method:"POST",token:r.access_token});}catch{}throw Error("confirmation_required");}
   $("reg-name").value="";$("reg-email").value="";switchTo(false);$("login-email").value=email;msg("Jika pendaftaran diterima, tautan konfirmasi dikirim ke email. Buka tautan, lalu masuk dengan kata sandi.");
  }catch(e){if(own===epoch)msg(e.message==="confirmation_required"?"Konfigurasi konfirmasi email tidak aman. Hubungi admin.":error(e),true);}finally{if(own===epoch){busy=false;controls();}}};
 $("profile-edit").onsubmit=async e=>{
  e.preventDefault();if(busy||!profileId||!access)return;if(Date.now()>=until){expire();return;}
  const name=$("edit-name").value.trim();if(!name||safeName(name)!==name){$("profile-status").textContent="Masukkan nama yang valid (1–80 karakter).";return;}
  const own=epoch,id=profileId,t=access;busy=true;controls();$("profile-status").textContent="Menyimpan nama…";
  try{const rows=await request("/rest/v1/fandixd_customer41_profiles?user_id=eq."+encodeURIComponent(id)+"&select=display_name",{method:"PATCH",token:t,prefer:"return=representation",body:{display_name:name}});
   if(own!==epoch)return;if(Date.now()>=until){expire();return;}if(!Array.isArray(rows)||rows.length!==1||rows[0].display_name!==name)throw Error("profile");
   $("member-name").textContent=name;$("edit-name").value=name;$("profile-status").textContent="Nama berhasil disimpan.";
  }catch(e){if(own===epoch){if(e.status===401){expire();return;}$("profile-status").textContent="Nama belum tersimpan. Periksa koneksi lalu coba lagi.";}}finally{if(own===epoch){busy=false;controls();}}
 };
 $("logout").onclick=async()=>{const old=access;clear();msg("Kamu telah keluar dari perangkat ini.");if(old)try{await request("/auth/v1/logout?scope=local",{method:"POST",token:old});}catch{msg("Sesi perangkat dibersihkan. Server logout tidak dapat dipastikan.",true);}};
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&access&&Date.now()>=until)expire();});
 window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
 async function init(){controls();const q=new URLSearchParams(location.search);if(q.has("konfirmasi")){msg(q.get("konfirmasi")==="gagal"?"Tautan konfirmasi gagal atau kedaluwarsa.":"Jika email telah terkonfirmasi, silakan masuk.");history.replaceState(null,"",location.pathname);}
  if(!configured){msg("Buka halaman akun melalui domain resmi FANDIXD.",true);return;}
  checkRegistration();let saved;try{saved=JSON.parse(sessionStorage.getItem(slot)||"null");}catch{erase();}
  if(!saved)return;if(typeof saved.access!=="string"||!Number.isFinite(saved.until)||saved.until<=Date.now()){erase();return;}
  busy=true;controls();const own=++epoch;try{await activate(saved.access,saved.until,own);}catch(e){if(own===epoch){clear();msg("Sesi tidak dapat dipulihkan. Silakan masuk kembali.",true);}}finally{if(own===epoch){busy=false;controls();}}
 }
 init();
})();