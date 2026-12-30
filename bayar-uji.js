"use strict";
const cfg=window.FANDIXD_ORDER_CONFIG||{},$=id=>document.getElementById(id);
const form=$("test-form"),btn=$("create"),msg=$("message"),pkg=$("package");
let token="",widget=null,busy=false,requestId="",requestPkg="",order=null,poll=null,checking=false,started=false,locked=false;
const money=n=>"Rp"+new Intl.NumberFormat("id-ID").format(n);
const labels={unpaid:"Belum dibayar (simulasi)",pending:"Menunggu pembayaran (simulasi)",paid:"Lunas (simulasi)",failed:"Gagal (simulasi)",expired:"Kedaluwarsa (simulasi)",refund_review:"Refund / perlu diperiksa (simulasi)"};
function update(){btn.disabled=busy||!token||locked||started;}
function valid(){try{const u=new URL(cfg.supabaseUrl);return u.protocol==="https:"&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)&&u.pathname==="/"&&typeof cfg.turnstileSiteKey==="string"&&cfg.turnstileSiteKey.length>10&&!cfg.turnstileSiteKey.startsWith("YOUR");}catch{return false;}}
function safeUrl(s){try{const u=new URL(s);return u.protocol==="https:"&&u.hostname==="app.sandbox.midtrans.com"&&!u.port&&!u.username&&!u.password&&u.pathname.startsWith("/snap/")?u.href:null;}catch{return null;}}
async function call(data){
  const r=await fetch(cfg.supabaseUrl.replace(/\/$/,"")+"/functions/v1/fandixd-payment-sandbox",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(30000)});
  const out=await r.json().catch(()=>({}));if(!r.ok)throw new Error(out.error||"Server belum tersedia.");return out;
}
if(!valid())msg.textContent="Konfigurasi order-config.js belum tersedia.";
else{
  window.fandixdSandboxCaptcha=()=>{try{widget=window.turnstile.render("#captcha",{sitekey:cfg.turnstileSiteKey,action:"fandixd_payment_sandbox",size:"flexible",callback:t=>{token=t;update();},"expired-callback":()=>{token="";update();},"error-callback":()=>{token="";update();msg.textContent="Verifikasi keamanan gagal."}});}catch{msg.textContent="Verifikasi tidak tersedia.";}};
  const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=fandixdSandboxCaptcha&render=explicit";script.async=true;script.onerror=()=>{msg.textContent="Gagal memuat verifikasi.";};document.head.appendChild(script);
}
function show(data){
  if(typeof data.order_number!=="string"||!Number.isInteger(data.amount_idr))throw new Error("Respons server tidak valid.");
  order=data;$("start-panel").hidden=true;$("receipt").hidden=false;
  $("number").textContent=data.order_number;$("service").textContent=data.service_name;$("amount").textContent=money(data.amount_idr);$("status").textContent=labels[data.sandbox_status]||"Perlu diperiksa";
  const url=data.redirect_url?safeUrl(data.redirect_url):null;
  $("pay").hidden=!url;if(url)$("pay").href=url;else $("pay").removeAttribute("href");
  $("feedback").textContent=data.checkout_state==="uncertain"?"Checkout belum terkonfirmasi. Jangan membuat pembayaran ganda; periksa nomor ini di dashboard Midtrans.":data.checkout_state==="creating"?"Checkout sedang dibuat. Cek status lagi.":"";
  if(["paid","failed","expired","refund_review"].includes(data.sandbox_status)){clearInterval(poll);poll=null;}
}
async function check(){
  if(!order||checking)return;
  checking=true;$("refresh").disabled=true;
  try{show(await call({action:"status",order_number:order.order_number,request_id:requestId}));}
  catch{$("feedback").textContent="Status belum tersedia. Coba lagi.";}
  finally{checking=false;$("refresh").disabled=false;}
}
form.addEventListener("submit",async e=>{
  e.preventDefault();if(busy||!token||locked||started||!valid()||!form.reportValidity())return;
  if(!requestId||requestPkg!==pkg.value){requestId=crypto.randomUUID();requestPkg=pkg.value;}
  busy=true;update();pkg.disabled=true;msg.textContent="Membuat checkout uji...";
  try{show(await call({action:"start",package_code:requestPkg,request_id:requestId,captcha:token}));started=true;
    if(!["paid","failed","expired","refund_review"].includes(order.sandbox_status)){poll=setInterval(check,10000);setTimeout(()=>{clearInterval(poll);poll=null;},300000);}
  }catch(err){msg.textContent=(err.name==="TimeoutError"?"Koneksi terputus.":err.message)+" Ulangi paket yang sama tanpa memuat ulang halaman.";}
  finally{busy=false;token="";if(!started&&widget!==null){try{window.turnstile.reset(widget);}catch{}}update();}
});
$("refresh").addEventListener("click",check);
