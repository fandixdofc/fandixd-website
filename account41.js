"use strict";
(()=>{
 const $=id=>document.getElementById(id),cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
 const site="https://www.fandixd.kdns.fr/",vault=window.FDXSESSION.create("customer");
 const configured=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)&&location.origin===new URL(site).origin;
 let access="",until=0,busy=false,registration=false,epoch=0,timer=null,profileId="",historySeq=0,historyOffset=0,historyBusy=false,loyalBusy=false,loyalSeq=0,loyalIds=new Map();
 function msg(s,error=false){$("notice").textContent=s;$("notice").dataset.error=String(error);if(error)window.FDXSfx?.play("warning");}
 function controls(){for(const id of ["login-submit","login-tab","register-tab","logout"])$(id).disabled=busy||!configured;$("reg-submit").disabled=busy||!registration;$("edit-name").disabled=busy||!profileId;$("edit-submit").disabled=busy||!profileId;}
 function switchTo(reg){$("login").hidden=reg;$("register").hidden=!reg;$("login-tab").setAttribute("aria-pressed",String(!reg));$("register-tab").setAttribute("aria-pressed",String(reg));$("login-password").value="";$("reg-password").value="";$("reg-confirm").value="";}
 async function request(path,{method="GET",body,token="",prefer}={}){
  if(token&&token===access&&until<=Date.now()+30000){const own=epoch,s=await vault.ensure();if(own!==epoch||!s||s.id!==activeId){const e=Error("session_changed");e.status=401;throw e;}access=s.access;until=s.until;token=s.access;arm();}
  const headers={apikey:key};if(body!==undefined)headers["Content-Type"]="application/json";if(token)headers.Authorization="Bearer "+token;if(prefer)headers.Prefer=prefer;
  const res=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(16000)});
  let d=null;try{d=await res.json();}catch{}
  if(!res.ok){const e=Error("request_failed");e.code=d?.error_code||d?.code;e.status=res.status;throw e;}return d;
 }
 const gaming64=window.FDXGAMING64_MEMBER?.mount({rpc:(name,body,t)=>request("/rest/v1/rpc/fandixd_gaming64_"+name,{method:"POST",body,token:t}),session:()=>({token:access}),onDenied:expire});
 const wallet65=window.FDXWALLET65?.mount({rpc:(name,body,t)=>request("/rest/v1/rpc/fandixd_wallet65_"+name,{method:"POST",body,token:t}),session:()=>({token:access}),onDenied:expire});
 let activeId="",renewing=false;
 function clear(purge=true){if(purge)vault.clear();activeId="";renewing=false;epoch++;chat50.reset();transaction49.reset();review48.reset();invoice47.reset();referral46.reset();clearLoyalty();window.FDXVisual2?.resetMember();gaming64?.reset();wallet65?.reset();historySeq++;historyOffset=0;historyBusy=false;$("history-list").replaceChildren();$("history-message").textContent="";$("history-filter").value="";$("history-more").hidden=true;access="";until=0;clearTimeout(timer);$("member-name").textContent="";$("member-email").textContent="";profileId="";$("member-since").textContent="—";$("edit-name").value="";$("profile-status").textContent="";$("intro").hidden=false;document.body.classList.remove("signed-in");$("account").hidden=true;$("auth-card").hidden=false;busy=false;controls();}
 function expire(){if(access&&Date.now()>=until&&vault.read()){clear(false);msg("Memulihkan sesi…");void restore();return;}clear();msg("Sesi sudah berakhir. Silakan masuk kembali.",true);}
 function arm(){clearTimeout(timer);timer=setTimeout(()=>void renew(),Math.max(1000,until-Date.now()-90000));}
 async function renew(){
  if(document.hidden||renewing||!access)return;renewing=true;const own=epoch,id=activeId;
  try{const s=await vault.ensure();if(own!==epoch)return;if(!s||s.id!==id){clear(false);msg("Sesi berakhir atau berubah. Silakan masuk kembali.",true);if(vault.read())void restore();return;}access=s.access;until=s.until;arm();}
  catch{if(own===epoch){if(Date.now()>=until){clear(false);msg("Koneksi terputus. Sesi akan dipulihkan saat koneksi kembali.",true);timer=setTimeout(()=>void restore(),15000);}else{clearTimeout(timer);timer=setTimeout(()=>void renew(),15000);}}}
  finally{if(own===epoch)renewing=false;}
 }
 function validUser(u){return !!u&&typeof u.id==="string"&&/^[a-f0-9-]{36}$/i.test(u.id)&&typeof u.email==="string"&&!!u.email_confirmed_at&&u.is_anonymous!==true;}
 function safeName(v){return typeof v==="string"&&v.trim().length>0&&Array.from(v.trim()).length<=80&&!/[\x00-\x1f\x7f]/.test(v)?v.trim():"Pelanggan FANDIXD";}
 async function profile(u,t,own){
  const path="/rest/v1/fandixd_customer41_profiles?select=display_name,created_at&user_id=eq."+encodeURIComponent(u.id);
  let rows=await request(path,{token:t});if(own!==epoch)return;
  if(!Array.isArray(rows))throw Error("profile");
  if(!rows.length){await request("/rest/v1/fandixd_customer41_profiles?on_conflict=user_id",{method:"POST",token:t,prefer:"resolution=ignore-duplicates,return=minimal",body:{user_id:u.id,display_name:safeName(u.user_metadata?.display_name)}});if(own!==epoch)return;rows=await request(path,{token:t});}
  if(own!==epoch)return;if(!Array.isArray(rows)||rows.length!==1)throw Error("profile");const row=rows[0],name=safeName(row.display_name),created=Date.parse(row.created_at);profileId=u.id;$("member-name").textContent=name;$("edit-name").value=name;$("member-since").textContent=Number.isFinite(created)?new Intl.DateTimeFormat("id-ID",{dateStyle:"long",timeZone:"Asia/Jakarta"}).format(new Date(created)):"—";$("profile-status").textContent="Nama tersimpan di akun ini.";controls();
 }
 const paymentLabels={unpaid:"Belum dibayar",pending:"Menunggu pembayaran",paid:"Lunas",failed:"Gagal",expired:"Kedaluwarsa",refunded:"Dikembalikan"};
 const orderLabels={pending_confirmation:"Menunggu konfirmasi",confirmed:"Dikonfirmasi",in_progress:"Diproses",review:"Peninjauan",completed:"Selesai",cancelled:"Dibatalkan"};
 function node(tag,value,cls){const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n;}
 function transactionCard(r){
  if(!r||typeof r.order_number!=="string"||typeof r.service_name!=="string"||!Number.isFinite(Date.parse(r.created_at)))throw Error("invalid_history");
  const card=node("article",undefined,"history-item"),head=node("div",undefined,"history-row"),info=node("div"),payment=node("span",paymentLabels[r.payment_status]||"Status belum diketahui","history-status");
  payment.dataset.paid=String(r.payment_status==="paid");info.append(node("strong",r.service_name),node("small",r.order_number,"muted"));head.append(info,payment);card.append(head);
  const date=new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(r.created_at))+" WIB";
  const price=Number.isSafeInteger(r.amount_idr)&&r.amount_idr>0?new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(r.amount_idr):"Menunggu penawaran";
  const foot=node("div",undefined,"history-row history-foot");foot.append(node("span",date,"muted"),node("strong",price));card.append(foot,node("p","Pesanan: "+(orderLabels[r.order_status]||"Status belum diketahui"),"note"));if(typeof r.voucher44_code==="string"&&Number.isSafeInteger(r.voucher44_discount)&&r.voucher44_discount>0)card.append(node("p","Voucher "+r.voucher44_code+" · hemat "+new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(r.voucher44_discount),"note"));const invoiceButton=invoice47.button(r);if(invoiceButton)card.append(invoiceButton);const reviewButton=review48.button(r);if(reviewButton)card.append(reviewButton);return card;
 }
 async function loadHistory(reset=true){
  if(!access)return;if(Date.now()>=until){expire();return;}if(historyBusy&&!reset)return;
  const seq=++historySeq,owner=epoch,t=access;historyBusy=true;
  if(reset){historyOffset=0;$("history-list").replaceChildren();}$("history-more").hidden=true;$("history-refresh").disabled=true;$("history-message").textContent="Memuat transaksi…";
  let path="/rest/v1/fandixd_orders?select=order_number,service_name,amount_idr,order_status,payment_status,created_at,updated_at,voucher44_code,voucher44_original,voucher44_discount&order=created_at.desc,order_number.desc&limit=21&offset="+historyOffset;
  const filter=$("history-filter").value;if(Object.hasOwn(paymentLabels,filter))path+="&payment_status=eq."+encodeURIComponent(filter);
  try{const rows=await request(path,{token:t});if(seq!==historySeq||owner!==epoch)return;if(Date.now()>=until){expire();return;}if(!Array.isArray(rows)||rows.length>21)throw Error("history");
   const cards=rows.slice(0,20).map(transactionCard);$("history-list").append(...cards);historyOffset+=cards.length;
   $("history-message").textContent=historyOffset?historyOffset+" transaksi ditampilkan.":filter?"Tidak ada transaksi dengan status ini.":"Belum ada transaksi yang terhubung ke akun ini.";
   $("history-more").hidden=rows.length<=20;
  }catch(e){if(seq!==historySeq||owner!==epoch)return;if(e.status===401){expire();return;}$("history-message").textContent="Riwayat belum bisa dimuat. Tekan Muat ulang untuk mencoba lagi.";}
  finally{if(seq===historySeq&&owner===epoch){historyBusy=false;$("history-refresh").disabled=false;}}
 }
 $("history-refresh").onclick=()=>loadHistory();$("history-filter").onchange=()=>loadHistory();$("history-more").onclick=()=>loadHistory(false);
 const fmtPoints=n=>new Intl.NumberFormat("id-ID").format(n);
 function clearLoyalty(){window.FDXREWARDS63_MEMBER?.reset();loyalSeq++;loyalBusy=false;loyalIds.clear();for(const id of ["tier","available","earned","spent"])$("l45-"+id).textContent="—";$("l45-rewards").replaceChildren();$("l45-requests").replaceChildren();$("l45-status").textContent="";$("l45-deficit").hidden=true;$("l45-deficit").textContent="";$("l45-refresh").disabled=false;}
 function loyalControls(){const active=loyalBusy||!access;$("l45-refresh").disabled=active;for(const b of $("l45-rewards").querySelectorAll("button"))b.disabled=active||b.dataset.eligible!=="true";}
 function renderLoyalty(d){
  if(!d||!["Bronze","Silver","Gold"].includes(d.tier)||!["earned","available","pending","used","deficit"].every(k=>Number.isSafeInteger(d[k])&&d[k]>=0)||!Array.isArray(d.rewards)||!Array.isArray(d.requests))throw Error("loyalty");
  $("l45-tier").textContent=d.tier;$("l45-available").textContent=fmtPoints(d.available);$("l45-earned").textContent=fmtPoints(d.earned);$("l45-spent").textContent=fmtPoints(d.pending)+" / "+fmtPoints(d.used);$("l45-deficit").hidden=!d.deficit;$("l45-deficit").textContent=d.deficit?"Terdapat kekurangan "+fmtPoints(d.deficit)+" poin setelah koreksi transaksi. Penukaran baru menunggu poin mencukupi.":"";
  const rewards=d.rewards.map(r=>{const c=node("article",undefined,"l45-item");c.append(node("strong",r.title),node("p",r.description||"Hadiah member","muted"),node("p",fmtPoints(r.points)+" poin","l45-cost"));const b=node("button","Tukar poin","secondary");b.type="button";b.dataset.eligible=String(d.available>=r.points);b.onclick=()=>redeemLoyalty(r);c.append(b);return c;});
  $("l45-rewards").replaceChildren(...(rewards.length?rewards:[node("p","Belum ada reward aktif.","muted")]));
  const states={pending:"Menunggu admin",fulfilled:"Diselesaikan",rejected:"Ditolak · poin dilepas"};const requests=d.requests.map(r=>{const c=node("article",undefined,"l45-item");c.append(node("strong",r.reward_title),node("p",fmtPoints(r.points)+" poin · "+(states[r.state]||"Status tidak diketahui"),"muted"),node("p","Nomor permintaan: "+r.id,"note"));return c;});
  $("l45-requests").replaceChildren(...(requests.length?requests:[node("p","Belum ada penukaran reward.","muted")]));window.FDXREWARDS63_MEMBER?.render(d);window.FDXVisual2?.observeRewards(d);
 }
 async function loadLoyalty(notice=""){
  if(loyalBusy||!access||!profileId)return;if(Date.now()>=until){expire();return;}
  const seq=++loyalSeq,owner=epoch,t=access;loyalBusy=true;loyalControls();$("l45-status").textContent="Memuat program member…";
  try{const d=await request("/rest/v1/rpc/fandixd_member45_summary",{method:"POST",body:{},token:t});if(seq!==loyalSeq||owner!==epoch)return;if(Date.now()>=until){expire();return;}renderLoyalty(d);$("l45-status").textContent=notice;}
  catch(e){if(seq===loyalSeq&&owner===epoch){if(e.status===401){expire();return;}window.FDXREWARDS63_MEMBER?.reset();$("l45-status").textContent="Data member belum tersedia. Coba muat ulang.";$("l45-rewards").replaceChildren();$("l45-requests").replaceChildren();}}
  finally{if(seq===loyalSeq&&owner===epoch){loyalBusy=false;loyalControls();}}
 }
 async function redeemLoyalty(r){
  if(loyalBusy||!access||!profileId)return;if(Date.now()>=until){expire();return;}if(!window.confirm("Tukar "+fmtPoints(r.points)+" poin untuk "+r.title+"? Poin ditahan sampai admin memproses."))return;
  const seq=++loyalSeq,owner=epoch,t=access,req=loyalIds.get(r.id)||crypto.randomUUID();loyalIds.set(r.id,req);loyalBusy=true;loyalControls();$("l45-status").textContent="Mengirim permintaan…";let success=false;
  try{const d=await request("/rest/v1/rpc/fandixd_member45_redeem",{method:"POST",token:t,body:{p_reward:r.id,p_request:req}});if(seq!==loyalSeq||owner!==epoch)return;if(d!==true)throw Error("redeem");loyalIds.delete(r.id);success=true;window.FDXVisual2?.achievement("request");}
  catch(e){if(seq===loyalSeq&&owner===epoch){if(e.status===401){expire();return;}$("l45-status").textContent="Permintaan belum terkonfirmasi. Periksa poin atau muat ulang sebelum mencoba lagi.";}}
  finally{if(seq===loyalSeq&&owner===epoch){loyalBusy=false;loyalControls();}}
  if(success&&seq===loyalSeq&&owner===epoch)await loadLoyalty("Permintaan berhasil. Catat nomor permintaan dan hubungi admin.");
 }
 $("l45-refresh").onclick=()=>loadLoyalty();
 async function activate(t,exp,own,auth=null){
  const u=await request("/auth/v1/user",{token:t});if(own!==epoch)return;
  if(!validUser(u))throw Error("unverified");
  const admin=await request("/rest/v1/rpc/fandixd_admin_is_allowed",{method:"POST",token:t,body:{}});if(own!==epoch)return;
  if(admin!==false){if(admin===true)throw Error("admin_account");throw Error("permission_check");}
  if(!Number.isFinite(exp)||exp<=Date.now())throw Error("expired");
  const s=auth?vault.save(auth,$("remember-customer").checked):vault.read();if(!s||s.access!==t)throw Error("session_changed");activeId=s.id;access=t;until=exp;arm();
  $("member-name").textContent=safeName(u.user_metadata?.display_name);$("member-email").textContent=u.email;$("auth-card").hidden=true;$("account").hidden=false;$("intro").hidden=true;document.body.classList.add("signed-in");$("profile-status").textContent="Memuat profil…";msg("Berhasil masuk.");transaction49.start();chat50.start(new URLSearchParams(location.search).get("chat")==="1");void loadHistory();
  try{await profile(u,t,own);if(own===epoch){void loadLoyalty();void referral46.load();void gaming64?.load();void wallet65?.load();}}catch{if(own===epoch)$("profile-status").textContent="Profil belum dapat dimuat. Coba keluar dan masuk kembali.";}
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
  try{const a=await request("/auth/v1/token?grant_type=password",{method:"POST",body:{email,password}});if(own!==epoch)return;if(typeof a?.access_token!=="string"||!Number.isFinite(a.expires_in))throw Error("session");await activate(a.access_token,Date.now()+a.expires_in*1000,own,a);if(own===epoch)$("login-email").value="";}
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
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(access)void renew();else if(vault.read())void restore();}});
 window.addEventListener("online",()=>{if(access)void renew();else if(vault.read())void restore();});
 window.addEventListener("storage",e=>{if(e.key===vault.slot||e.key===null){const s=vault.read();if(access&&s?.id!==activeId){clear(false);msg("Sesi berubah pada tab lain.");}if(s){if(access)void renew();else void restore();}}});
 window.addEventListener("pagehide",()=>clear(false));
 window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
 async function init(){controls();const q=new URLSearchParams(location.search);if(q.has("konfirmasi")){msg(q.get("konfirmasi")==="gagal"?"Tautan konfirmasi gagal atau kedaluwarsa.":"Jika email telah terkonfirmasi, silakan masuk.");history.replaceState(null,"",location.pathname);}
  if(!configured){msg("Buka halaman akun melalui domain resmi FANDIXD.",true);return;}
  checkRegistration();await restore();
 }
 async function restore(){if(!configured||busy||access||!vault.read()||document.hidden)return;busy=true;controls();const own=++epoch;msg("Memulihkan sesi…");
  try{const saved=await vault.ensure();if(own!==epoch)return;if(!saved){clear(false);msg("Sesi berakhir. Silakan masuk kembali.",true);return;}await activate(saved.access,saved.until,own);}
  catch(e){if(own===epoch){const invalid=[400,401,403].includes(e.status)||["unverified","admin_account","expired"].includes(e.message);clear(invalid);msg(invalid?"Sesi tidak dapat dipulihkan. Silakan masuk kembali.":"Koneksi bermasalah. Sesi akan dipulihkan otomatis.",true);if(!invalid)timer=setTimeout(()=>void restore(),15000);}}
  finally{if(own===epoch){busy=false;controls();}}
 }
 const chat50=window.FDXCHAT50.mount({scope:"member",rpc:(n,b,t)=>request("/rest/v1/rpc/fandixd_chat50_"+n,{method:"POST",token:t,body:b}),session:()=>({token:access,until}),onDenied:expire});
 const transaction49=window.FDXTRANSACTION49.mount({scope:"member",rpc:(n,b,t)=>request("/rest/v1/rpc/fandixd_notify49_"+n,{method:"POST",token:t,body:b}),session:()=>({token:access,until}),onDenied:expire});
 const review48=window.FDXREVIEW48.mountMember({rpc:(n,b,t)=>request("/rest/v1/rpc/fandixd_review48_"+n,{method:"POST",token:t,body:b}),session:()=>({token:access,until}),onDenied:expire});
 const invoice47=window.FDXINVOICE47.mount({fetchInvoice:(n,t)=>request("/rest/v1/rpc/fandixd_invoice47_get",{method:"POST",token:t,body:{p_order_number:n}}),session:()=>({token:access,until}),onDenied:expire});
 const referral46=window.FDXREFERRAL46_MEMBER.mount({request,session:()=>({token:access,until,profileId}),onExpired:expire});
 init();
})();




