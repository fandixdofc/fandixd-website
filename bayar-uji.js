"use strict";
const cfg=window.FANDIXD_ORDER_CONFIG||{},$=id=>document.getElementById(id);
const form=$("test-form"),btn=$("create"),msg=$("message"),pkg=$("package");
const storeKey="fandixd:midtrans-sandbox:session:v2";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const numberPattern=/^FDX-SBX-[0-9]{8}-[A-F0-9]{16}$/;
const packages=["starter","creator","business"];
const terminal=["paid","failed","expired","refund_review"];
let token="",widget=null,busy=false,session=null,order=null,poll=null,checking=false,externalChange=false;
const pollDeadline=Date.now()+300000;
const money=n=>"Rp"+new Intl.NumberFormat("id-ID").format(n);
const labels={unpaid:"Belum dibayar (simulasi)",pending:"Menunggu pembayaran (simulasi)",paid:"Lunas (simulasi)",failed:"Gagal (simulasi)",expired:"Kedaluwarsa (simulasi)",refund_review:"Refund / perlu diperiksa (simulasi)"};
function note(text){$("storage-note").textContent=text;$("storage-note").hidden=!text;}
function valid(){
  try{const u=new URL(cfg.supabaseUrl);return u.protocol==="https:"&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)&&u.pathname==="/"&&typeof cfg.turnstileSiteKey==="string"&&cfg.turnstileSiteKey.length>10&&!cfg.turnstileSiteKey.startsWith("YOUR");}catch{return false;}
}
function project(){try{return new URL(cfg.supabaseUrl).origin;}catch{return "";}}
function safeUrl(s){try{const u=new URL(s);return u.protocol==="https:"&&u.hostname==="app.sandbox.midtrans.com"&&!u.port&&!u.username&&!u.password&&u.pathname.startsWith("/snap/")?u.href:null;}catch{return null;}}
function validSession(s){return !!s&&s.project===project()&&uuid.test(s.requestId)&&packages.includes(s.packageCode)&&(!s.orderNumber||numberPattern.test(s.orderNumber));}
function saveSession(){
  try{localStorage.setItem(storeKey,JSON.stringify(session));return true;}
  catch{note("Browser tidak mengizinkan penyimpanan. Jangan tutup halaman ini sebelum selesai.");return false;}
}
function restore(){
  try{
    const raw=localStorage.getItem(storeKey);
    if(!raw)return null;
    const s=JSON.parse(raw);
    if(validSession(s))return s;
    note("Sesi tersimpan tidak cocok atau tidak valid. Hapus sesi jika ingin memulai uji baru.");
    externalChange=true;$("forget").hidden=false;return null;
  }catch{note("Penyimpanan browser tidak dapat dibaca. Sesi lama tidak dapat dipulihkan.");return null;}
}
function update(){btn.disabled=busy||!token||externalChange||!!(session&&session.orderNumber);}
function setForget(){ $("forget").hidden=!session&&!externalChange; }
async function call(data){
  const r=await fetch(cfg.supabaseUrl.replace(/\/$/,"")+"/functions/v1/fandixd-payment-sandbox",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)});
  const out=await r.json().catch(()=>({}));if(!r.ok)throw new Error(out.error||"Server belum tersedia.");return out;
}
function stopPoll(){if(poll!==null){clearInterval(poll);poll=null;}}
function startPoll(){if(poll===null&&Date.now()<pollDeadline)poll=setInterval(()=>{if(Date.now()>=pollDeadline){stopPoll();return;}if(!document.hidden)check();},10000);}
function showPendingReceipt(){
  $("start-panel").hidden=true;$("receipt").hidden=false;
  $("number").textContent=session.orderNumber;
  $("service").textContent="—";$("amount").textContent="—";$("status").textContent="Memuat status terbaru...";
  $("pay").hidden=true;$("pay").removeAttribute("href");$("feedback").textContent="";
}
function show(data){
  if(typeof data.order_number!=="string"||!numberPattern.test(data.order_number)||!Number.isInteger(data.amount_idr)||data.amount_idr<=0||
    (session.orderNumber&&session.orderNumber!==data.order_number))throw new Error("Respons server tidak valid.");
  order=data;
  if(!session.orderNumber){session.orderNumber=data.order_number;saveSession();}
  $("start-panel").hidden=true;$("receipt").hidden=false;setForget();
  $("number").textContent=data.order_number;$("service").textContent=data.service_name;$("amount").textContent=money(data.amount_idr);
  $("status").textContent=labels[data.sandbox_status]||"Perlu diperiksa";
  const url=data.redirect_url?safeUrl(data.redirect_url):null;
  $("pay").hidden=!url;if(url)$("pay").href=url;else $("pay").removeAttribute("href");
  $("feedback").textContent=data.checkout_state==="uncertain"?"Checkout belum terkonfirmasi. Jangan membuat pembayaran ganda; periksa nomor ini di dashboard Midtrans.":data.checkout_state==="creating"?"Checkout sedang dibuat. Cek status lagi.":"Status diambil dari Supabase.";
  if(terminal.includes(data.sandbox_status))stopPoll();else startPoll();
}
async function check(){
  if(!session?.orderNumber||checking||externalChange||!valid())return;
  checking=true;$("refresh").disabled=true;
  try{show(await call({action:"status",order_number:session.orderNumber,request_id:session.requestId}));}
  catch{$("feedback").textContent="Status belum dapat diperbarui. Sesi tetap tersimpan; coba lagi. Jangan ulangi pembayaran.";}
  finally{checking=false;$("refresh").disabled=false;}
}
function loadCaptcha(){
  window.fandixdSandboxCaptcha=()=>{try{widget=window.turnstile.render("#captcha",{sitekey:cfg.turnstileSiteKey,action:"fandixd_payment_sandbox",size:"flexible",callback:t=>{token=t;update();},"expired-callback":()=>{token="";update();},"error-callback":()=>{token="";update();msg.textContent="Verifikasi keamanan gagal."}});}catch{msg.textContent="Verifikasi tidak tersedia.";}};
  const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=fandixdSandboxCaptcha&render=explicit";script.async=true;script.onerror=()=>{msg.textContent="Gagal memuat verifikasi.";};document.head.appendChild(script);
}
form.addEventListener("submit",async e=>{
  e.preventDefault();if(busy||!token||externalChange||session?.orderNumber||!valid()||!form.reportValidity())return;
  // Save the same id before making a request, even if the connection drops.
  if(!session){
    const existing=restore();
    if(externalChange){update();return;}
    if(existing){
      session=existing;
      if(session.orderNumber){showPendingReceipt();setForget();update();check();return;}
    }else session={project:project(),requestId:crypto.randomUUID(),packageCode:pkg.value,orderNumber:""};
    saveSession();
  }
  if(!validSession(session)){msg.textContent="Sesi tidak valid.";return;}
  pkg.value=session.packageCode;pkg.disabled=true;setForget();
  busy=true;update();msg.textContent="Membuat atau melanjutkan checkout uji...";
  try{show(await call({action:"start",package_code:session.packageCode,request_id:session.requestId,captcha:token}));}
  catch(err){msg.textContent=(err.name==="TimeoutError"?"Koneksi terputus.":err.message)+" Ulangi dengan paket yang sama; sesi tersimpan jika penyimpanan browser aktif.";}
  finally{busy=false;token="";if(!session.orderNumber&&widget!==null){try{window.turnstile.reset(widget);}catch{}}update();}
});
$("refresh").addEventListener("click",check);
$("forget").addEventListener("click",()=>{
  if(busy||checking)return;
  if(!window.confirm("Lupakan sesi pembayaran uji di browser ini? Ini tidak membatalkan transaksi Midtrans. Jika masih menunggu pembayaran, periksa dashboard Midtrans dahulu."))return;
  stopPoll();try{localStorage.removeItem(storeKey);}catch{note("Tidak dapat menghapus sesi. Periksa penyimpanan browser.");return;}
  window.location.reload();
});
window.addEventListener("storage",e=>{
  if(e.key===storeKey||e.key===null){externalChange=true;stopPoll();update();$("refresh").disabled=true;setForget();note("Sesi berubah di tab lain. Muat ulang halaman untuk menyelaraskannya.");}
});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&session?.orderNumber)check();});
if(!valid())msg.textContent="Konfigurasi order-config.js belum tersedia.";
else{
  session=restore();setForget();
  if(session?.orderNumber){showPendingReceipt();check();}
  else if(!externalChange){
    if(session){pkg.value=session.packageCode;pkg.disabled=true;btn.textContent="Lanjutkan pembayaran uji";msg.textContent="Sesi sebelumnya belum terkonfirmasi. Selesaikan verifikasi untuk melanjutkan tanpa membuat transaksi ganda.";}
    loadCaptcha();
  }
}
update();
