"use strict";
const cfg=window.FANDIXD_ORDER_CONFIG || {};
const $=id=>document.getElementById(id);
const form=$("order-form"), submit=$("submit"), msg=$("message"), pkg=$("package");
const prices={starter:25000,creator:50000,business:175000};
const names={starter:"Starter Package",creator:"Creator Package",business:"Business Package",custom:"Layanan lain"};
const rupiah=n=>"Rp"+new Intl.NumberFormat("id-ID").format(n);
let widget=null,token="",busy=false,done=false,requestId="",lastPayload="",lastAccount="";
const vault=window.FDXSESSION.create("customer");
function getSession(){return vault.read();}
const orderMode=$("order-mode");
function accountHint(){const s=getSession();$("account-hint").textContent=orderMode.value==="account"?s?"Pesanan akan terhubung setelah akun diverifikasi server.":"Sesi berakhir. Masuk kembali sebelum memesan.":"Pesanan tamu tidak akan masuk riwayat akun.";}
function syncAccount(initial=false){const has=!!getSession();$("order-account").hidden=!has;$("order-account-login").hidden=has;if(initial&&has)orderMode.value="account";if(!has)orderMode.value="guest";accountHint();voucherField();}
syncAccount(true);window.addEventListener("storage",e=>{if(e.key===vault.slot||e.key===null){if(!busy)syncAccount();}});
orderMode.addEventListener("change",()=>{accountHint();voucherField();});function voucherField(){const allowed=orderMode.value==="account"&&["starter","creator","business"].includes(pkg.value);$("voucher-field").hidden=!allowed;if(!allowed)$("voucher-code").value="";}

function updateButton(){submit.disabled=busy||done||!token;}
function hint(){
  const code=pkg.value, custom=code==="custom";
  $("custom-field").hidden=!custom;$("service").required=custom;$("details").required=custom;
  $("selected").textContent=names[code]||"Belum memilih paket.";
  $("estimate").textContent=prices[code]?rupiah(prices[code]):custom?"Menunggu penawaran":"—";
}
pkg.addEventListener("change",()=>{hint();voucherField();});hint();voucherField();
function validConfig(){
  try{
    const u=new URL(cfg.supabaseUrl);
    return u.protocol==="https:"&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)&&u.pathname==="/"&&
      typeof cfg.turnstileSiteKey==="string"&&cfg.turnstileSiteKey.length>10&&!cfg.turnstileSiteKey.startsWith("YOUR");
  }catch{return false;}
}
if(!validConfig())msg.textContent="Sistem order otomatis belum diaktifkan oleh admin. Gunakan order WhatsApp.";
else {
  window.fandixdCaptchaReady=()=>{
    try{
      widget=window.turnstile.render("#captcha",{
        sitekey:cfg.turnstileSiteKey,action:"fandixd_order",size:"flexible",
        callback:t=>{token=t;updateButton();},
        "expired-callback":()=>{token="";updateButton();},
        "error-callback":()=>{token="";updateButton();msg.textContent="Verifikasi belum tersedia. Muat ulang halaman.";}
      });
    }catch{msg.textContent="Verifikasi belum tersedia. Muat ulang halaman.";}
  };
  const loader=document.createElement("script");
  loader.src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=fandixdCaptchaReady&render=explicit";
  loader.async=true;loader.onerror=()=>{msg.textContent="Verifikasi gagal dimuat. Coba muat ulang.";};
  document.head.appendChild(loader);
}
form.addEventListener("submit",async e=>{
  e.preventDefault();if(busy||done||!token||!validConfig()||!form.reportValidity())return;
  const payload={name:$("name").value.trim(),whatsapp:$("whatsapp").value.trim(),package_code:pkg.value,
    service:pkg.value==="custom"?$("service").value.trim():"",details:$("details").value.trim(),voucher_code:$("voucher-code").value.trim().toUpperCase()};
  const account=orderMode.value==="account";let session=null;if(account){busy=true;updateButton();try{session=await vault.ensure();}catch{msg.textContent="Koneksi akun bermasalah. Coba lagi tanpa mengubah data.";return;}finally{busy=false;updateButton();}if(!session){msg.textContent="Sesi akun berakhir. Masuk kembali sebelum membuat pesanan.";accountHint();return;}}if(!token){msg.textContent="Verifikasi sudah kedaluwarsa. Silakan verifikasi ulang.";return;}const accountToken=session?.access||"";if(payload.voucher_code&&(!account||!(/^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(payload.voucher_code)))){msg.textContent="Gunakan kode 3–32 karakter (huruf, angka, - atau _), dengan akun pelanggan.";return;}const fingerprint=JSON.stringify(payload);
  if(fingerprint!==lastPayload||lastAccount!==(session?.id||"guest")||!requestId){requestId=crypto.randomUUID();lastPayload=fingerprint;lastAccount=session?.id||"guest";}
  busy=true;updateButton();msg.textContent="Sedang membuat pesanan...";
  try{
    const res=await fetch(cfg.supabaseUrl.replace(/\/$/,"")+"/functions/v1/create-fandixd-order",{
      method:"POST",headers:{"Content-Type":"application/json",...(accountToken?{Authorization:"Bearer "+accountToken}:{})},
      body:JSON.stringify({...payload,request_id:requestId,captcha:token}),
      signal:AbortSignal.timeout(50000)
    });
    const data=await res.json().catch(()=>({}));
    if(!res.ok||typeof data.order_number!=="string")throw new Error(data.error||"Pesanan belum terkonfirmasi. Ulangi dengan data yang sama.");
    done=true; $("receipt-account").textContent=data.account_linked===true?"Pesanan tersimpan di riwayat akun.":account?"Pesanan dibuat, tetapi tautan akun belum terkonfirmasi. Simpan nomor pesanan.":"Pesanan tamu. Simpan nomor pesanan."; $("receipt-history").hidden=data.account_linked!==true;
    $("number").textContent=data.order_number;$("receipt-service").textContent=data.service_name||"—";
    const discount=Number.isSafeInteger(data.discount_idr)&&data.discount_idr>0&&typeof data.voucher_code==="string";$("voucher-receipt-label").hidden=$("voucher-receipt-value").hidden=!discount;if(discount)$("voucher-receipt-value").textContent=data.voucher_code+" · hemat "+rupiah(data.discount_idr)+" dari "+rupiah(data.original_amount_idr);
    $("receipt-total").textContent=Number.isInteger(data.amount_idr)?rupiah(data.amount_idr):"Menunggu penawaran admin";
    $("receipt-payment").textContent=data.payment_status==="paid"?"Lunas":data.payment_status==="unpaid"?"Belum dibayar":"Konfirmasi admin";
    $("contact").href="https://wa.me/6281213958463?text="+encodeURIComponent("Halo FANDIXD, saya ingin konfirmasi pesanan "+data.order_number+".");
    $("form-panel").hidden=true;document.querySelector(".summary").hidden=true;$("receipt").hidden=false;if(data.payment_status==="paid")window.FDXSfx?.play("success");else window.FDXSfx?.play("answer");
    form.reset();msg.textContent="";
  }catch(err){window.FDXSfx?.play("warning");msg.textContent=err.name==="TimeoutError"?"Koneksi terputus. Ulangi dengan data yang sama tanpa memuat ulang halaman.":err.message||"Koneksi bermasalah. Ulangi dengan data yang sama.";}
  finally{busy=false;token="";if(!done&&widget!==null){try{window.turnstile.reset(widget);}catch{}}updateButton();}
});
$("copy").addEventListener("click",async()=>{
  try{await navigator.clipboard.writeText($("number").textContent);$("copy-message").textContent="Nomor berhasil disalin.";}
  catch{$("copy-message").textContent="Silakan salin nomor secara manual.";}
});
