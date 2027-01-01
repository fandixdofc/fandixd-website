"use strict";
const games=[
  {name:"Mobile Legends",unit:"Diamond",server:true},
  {name:"Free Fire",unit:"Diamond",server:false},
  {name:"PUBG Mobile",unit:"UC",server:false},
  {name:"Honor of Kings",unit:"Token",server:false},
  {name:"Genshin Impact",unit:"Genesis Crystal",server:true}
];
const cfg=window.FANDIXD_ORDER_CONFIG||{},$=id=>document.getElementById(id);
let chosen=0,token="",widget=null,busy=false,done=false,requestId="",lastPayload="";
const form=$("form"),btn=$("submit"),msg=$("message");
const numberPattern=/^FDX-[0-9]{8}-[A-F0-9]{16}$/;
function ready(){try{const u=new URL(cfg.supabaseUrl);return u.protocol==="https:"&&/^[a-z0-9]+\.supabase\.co$/.test(u.hostname)&&u.pathname==="/"&&!u.username&&!u.password&&!u.port&&typeof cfg.turnstileSiteKey==="string"&&cfg.turnstileSiteKey.length>10&&!cfg.turnstileSiteKey.startsWith("YOUR");}catch{return false;}}
function update(){btn.disabled=busy||done||!token||!ready();}
function show(){
  const g=games[chosen];$("server-field").hidden=!g.server;$("server").required=g.server;
  $("amount-label").textContent="Jumlah "+g.unit;
  $("sum-game").textContent=g.name;
  $("sum-amount").textContent=$("amount").value?$("amount").value+" "+g.unit:"—";
}
games.forEach((g,i)=>{
  const label=document.createElement("label");label.className="game";
  const input=document.createElement("input");input.type="radio";input.name="game";input.value=String(i);input.checked=i===0;
  input.addEventListener("change",()=>{chosen=i;$("player").value="";$("server").value="";$("amount").value="";show();});
  const name=document.createElement("strong");name.textContent=g.name;
  const unit=document.createElement("small");unit.textContent=g.unit;
  label.append(input,name,unit);$("games").append(label);
});
$("amount").addEventListener("input",show);show();
if(ready()){
  window.fandixdTopupCaptcha=()=>{
    try{widget=window.turnstile.render("#captcha",{sitekey:cfg.turnstileSiteKey,action:"fandixd_order",size:"flexible",callback:t=>{token=t;update();},"expired-callback":()=>{token="";update();},"error-callback":()=>{token="";update();msg.textContent="Verifikasi gagal. Coba muat ulang."}});}
    catch{msg.textContent="Verifikasi belum tersedia.";}
  };
  const script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=fandixdTopupCaptcha&render=explicit";script.async=true;script.onerror=()=>{msg.textContent="Verifikasi gagal dimuat. Coba muat ulang.";};document.head.append(script);
}else msg.textContent="Pengajuan belum tersedia. Hubungi admin.";
form.addEventListener("submit",async e=>{
  e.preventDefault();if(busy||done||!token||!ready()||!form.reportValidity())return;
  const g=games[chosen],player=$("player").value.trim(),server=$("server").value.trim(),amount=Number($("amount").value),name=$("name").value.trim(),phone=$("phone").value.trim();
  let normalized=phone.replace(/[\s()-]/g,"").replace(/^\+/,"").replace(/^0/,"62");
  if(!/^[A-Za-z0-9._-]{1,48}$/.test(player)||g.server&&!/^[A-Za-z0-9 ._-]{1,48}$/.test(server)||!Number.isInteger(amount)||amount<1||amount>1000000||!name||!/^[0-9]{8,15}$/.test(normalized)){msg.textContent="Periksa kembali ID pemain, server, jumlah dan nomor WhatsApp.";return;}
  const payload={name,whatsapp:normalized,package_code:"custom",service:"Top Up Game — "+g.name,details:"Game: "+g.name+"\nID pemain: "+player+(g.server?"\nZone/Server: "+server:"")+"\nJumlah: "+amount+" "+g.unit+"\nMetode: konfirmasi admin (harga belum ditetapkan)"};
  const fingerprint=JSON.stringify(payload);
  if(fingerprint!==lastPayload||!requestId){requestId=crypto.randomUUID();lastPayload=fingerprint;}
  busy=true;update();msg.textContent="Mengajukan pesanan...";
  try{
    const res=await fetch(cfg.supabaseUrl.replace(/\/$/,"")+"/functions/v1/create-fandixd-order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,request_id:requestId,captcha:token}),signal:AbortSignal.timeout(30000)});
    const data=await res.json().catch(()=>({}));
    if(!res.ok||typeof data.order_number!=="string"||!numberPattern.test(data.order_number))throw new Error(res.status===429?"Batas pesanan tercapai. Coba lagi nanti.":"Pengajuan belum terkonfirmasi. Ulangi dengan data yang sama tanpa memuat ulang.");
    done=true;
    $("number").textContent=data.order_number;$("receipt-service").textContent=payload.service;
    $("contact").href="https://wa.me/6281213958463?text="+encodeURIComponent("Halo FANDIXD, saya ingin konfirmasi harga top up pesanan "+data.order_number+".");
    $("checkout").hidden=true;$("receipt").hidden=false;form.reset();$("receipt").scrollIntoView({block:"start",behavior:"smooth"});
  }catch(err){msg.textContent=err.name==="TimeoutError"?"Koneksi terputus. Ulangi dengan data yang sama tanpa memuat ulang.":err.message||"Koneksi gagal.";}
  finally{busy=false;token="";if(!done&&widget!==null)try{window.turnstile.reset(widget);}catch{}update();}
});
$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("number").textContent);$("copy-message").textContent="Nomor pesanan disalin.";}catch{$("copy-message").textContent="Salin nomor pesanan secara manual.";}});
