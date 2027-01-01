"use strict";
const $=id=>document.getElementById(id),cfg=window.FANDIXD_ORDER_CONFIG||{};
const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
const games=["Mobile Legends","Free Fire","PUBG Mobile","Honor of Kings","Genshin Impact"];
const statuses={pending_confirmation:"Menunggu konfirmasi",confirmed:"Dikonfirmasi",in_progress:"Diproses",review:"Review",completed:"Selesai",cancelled:"Dibatalkan"};
const payments={unpaid:"Belum dibayar",pending:"Menunggu pembayaran",paid:"Lunas",failed:"Gagal",expired:"Kedaluwarsa",refunded:"Dikembalikan"};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const numberPattern=/^FDX-[0-9]{8}-[A-F0-9]{16}$/;
const form=$("form"),btn=$("submit"),msg=$("message");
let base="",products=[],chosen=games[0],token="",widget=null,busy=false,done=false,requestId="",lastPayload="",restored=false,conflict=false;
try{const u=new URL(cfg.supabaseUrl);if(u.protocol==="https:"&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)&&u.pathname==="/"&&!u.username&&!u.password&&!u.port)base=u.origin;}catch{}
const key="fandixd:topup21:"+base;
const configured=!!base&&typeof cfg.turnstileSiteKey==="string"&&cfg.turnstileSiteKey.length>10&&!cfg.turnstileSiteKey.startsWith("YOUR");
function selected(){return products.find(p=>p.sku===$("product").value&&p.game===chosen);}
function update(){if($("discard-session"))$("discard-session").hidden=!requestId||done;btn.disabled=busy||done||restored||conflict||!token||!selected()||!configured;}
function sync(){
 const p=selected();$("server-field").hidden=!p?.requires_server;$("server").required=!!p?.requires_server;
 $("sum-game").textContent=chosen;$("sum-amount").textContent=p?p.nominal+" "+p.unit:"—";$("sum-price").textContent=p?money(p.price_idr):"—";update();
}
function options(){
 $("product").replaceChildren(new Option("Pilih nominal",""));
 for(const p of products.filter(p=>p.game===chosen))$("product").append(new Option(p.nominal+" "+p.unit+" — "+money(p.price_idr),p.sku));
 sync();
}
for(const [i,g] of games.entries()){
 const label=document.createElement("label");label.className="game";const input=document.createElement("input");input.type="radio";input.name="game";input.checked=i===0;
 const name=document.createElement("strong");name.textContent=g;label.append(input,name);$("games").append(label);
 input.addEventListener("change",()=>{chosen=g;$("player").value="";$("server").value="";options();});
}
$("product").addEventListener("change",sync);
async function api(data){
 const r=await fetch(base+"/functions/v1/fandixd-topup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(30000),redirect:"error"});
 const result=await r.json().catch(()=>({}));if(!r.ok){const e=Error(result.error||"Sistem tidak tersedia.");e.code=result.code;e.status=r.status;throw e;}return result;
}
async function catalog(){
 try{const data=await api({action:"catalog"});if(!Array.isArray(data.products))throw Error("invalid");
 products=data.products.filter(p=>p&&games.includes(p.game)&&/^[a-z0-9_-]{2,48}$/.test(p.sku)&&Number.isInteger(p.nominal)&&p.nominal>0&&Number.isInteger(p.price_idr)&&p.price_idr>0&&typeof p.requires_server==="boolean"&&["Diamond","UC","Token","Genesis Crystal","Weekly Diamond Pass"].includes(p.unit));
 $("catalog-message").textContent=products.length?"Pilih nominal dengan harga yang tercantum.":"Belum ada produk aktif. Hubungi admin.";options();
 }catch{$("catalog-message").textContent="Katalog belum tersedia. Muat ulang atau hubungi admin.";products=[];options();}
}
function remember(id){try{localStorage.setItem(key,id);return true;}catch{return false;}}
function recoverUI(){ $("recover").hidden=!requestId;update();}
function clearSession(){try{localStorage.removeItem(key);}catch{}requestId="";lastPayload="";restored=false;window.location.reload();}
function show(order){
 if(!order||!numberPattern.test(order.order_number)||!Number.isInteger(order.amount_idr)||order.amount_idr<1||typeof order.service_name!=="string")throw Error("Respons transaksi tidak valid.");
 done=true;restored=false;
 $("number").textContent=order.order_number;$("receipt-service").textContent=order.service_name;$("receipt-price").textContent=money(order.amount_idr);
 $("receipt-payment").textContent=payments[order.payment_status]||"Perlu diperiksa";$("receipt-status").textContent=statuses[order.order_status]||"Perlu diperiksa";
 $("contact").href="https://wa.me/6281213958463?text="+encodeURIComponent("Halo FANDIXD, saya ingin konfirmasi transaksi "+order.order_number+" senilai "+money(order.amount_idr)+".");
 $("checkout").hidden=true;$("receipt").hidden=false;update();
}
async function refresh(){
 if(!requestId||busy||conflict)return;busy=true;update();$("refresh").disabled=true;
 try{show(await api({action:"status",request_id:requestId}));$("copy-message").textContent="Status diperbarui.";}
 catch(e){if(done){$("copy-message").textContent="Status belum dapat diperbarui.";}else {msg.textContent=e.status===404?"Transaksi belum ditemukan. Jika baru mengirim, tunggu lalu cek lagi; jangan membuat transaksi ganda.":e.message;}}
 finally{busy=false;update();$("refresh").disabled=false;}
}
if(configured){
 try{const old=localStorage.getItem(key);if(uuid.test(old||"")){requestId=old;restored=true;recoverUI();refresh();}}catch{}
 catalog();
 window.fandixdTopupCaptcha=()=>{try{widget=window.turnstile.render("#captcha",{sitekey:cfg.turnstileSiteKey,action:"fandixd_order",size:"flexible",callback:t=>{token=t;update();},"expired-callback":()=>{token="";update();},"error-callback":()=>{token="";update();msg.textContent="Verifikasi gagal."}});}catch{msg.textContent="Verifikasi belum tersedia.";}};
 const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=fandixdTopupCaptcha&render=explicit";script.async=true;script.onerror=()=>{msg.textContent="Verifikasi belum dimuat.";};document.head.append(script);
}else $("catalog-message").textContent="Sistem belum dikonfigurasi.";
form.addEventListener("submit",async e=>{
 e.preventDefault();if(btn.disabled||!form.reportValidity())return;
 const p=selected();if(!p)return;
 const payload={action:"create",sku:p.sku,expected_price:p.price_idr,player:$("player").value.trim(),server:p.requires_server?$("server").value.trim():"",name:$("name").value.trim(),whatsapp:$("phone").value.trim().replace(/[\s()-]/g,"").replace(/^\+/,"").replace(/^0/,"62")};
 if(!/^[A-Za-z0-9._-]{1,48}$/.test(payload.player)||(p.requires_server&&!/^[A-Za-z0-9 ._-]{1,48}$/.test(payload.server))||!payload.name||!/^[1-9][0-9]{7,14}$/.test(payload.whatsapp)){msg.textContent="Periksa ID pemain, server, nama dan WhatsApp.";return;}
 const fingerprint=JSON.stringify(payload);
 if(requestId&&fingerprint!==lastPayload){msg.textContent="Data berubah. Cek transaksi sebelumnya sebelum membuat transaksi baru.";return;}
 if(!requestId){requestId=crypto.randomUUID();lastPayload=fingerprint;try{const old=localStorage.getItem(key);if(old&&old!==requestId){requestId=old;restored=true;recoverUI();msg.textContent="Ada sesi sebelumnya. Cek transaksi.";return;}}catch{}if(!remember(requestId)){msg.textContent="Penyimpanan browser tidak tersedia. Aktifkan penyimpanan sebelum melakukan transaksi.";requestId="";return;}}
 busy=true;update();recoverUI();msg.textContent="Membuat transaksi...";
 try{show(await api({...payload,request_id:requestId,captcha:token}));}
 catch(e){msg.textContent=e.message+" Cek transaksi sebelum mengulang.";if(e.code==="price_changed"){await catalog();}}
 finally{busy=false;token="";if(!done&&widget!==null)try{window.turnstile.reset(widget);}catch{}update();}
});
$("recover").addEventListener("click",refresh);
$("refresh").addEventListener("click",refresh);
$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("number").textContent);$("copy-message").textContent="Nomor disalin.";}catch{$("copy-message").textContent="Salin nomor secara manual.";}});
$("new-order").addEventListener("click",()=>{if(!busy&&confirm("Buat transaksi baru? Ini hanya menghapus sesi di browser, tidak membatalkan pesanan sebelumnya."))clearSession();});
const discard=document.createElement("button");discard.id="discard-session";discard.type="button";discard.className="secondary";discard.textContent="Lupakan sesi sebelumnya";$("recover").after(discard);
discard.addEventListener("click",()=>{if(!busy&&requestId&&confirm("Pastikan pesanan sebelumnya sudah diperiksa di admin. Melupakan sesi tidak membatalkan transaksi. Lanjut?"))clearSession();});
window.addEventListener("storage",e=>{if(e.key===key||e.key===null){conflict=true;update();msg.textContent="Sesi berubah di tab lain. Muat ulang halaman.";if(done)$("copy-message").textContent="Sesi berubah di tab lain. Muat ulang halaman.";}});
update();
