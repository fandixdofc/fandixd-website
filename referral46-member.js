"use strict";
window.FDXREFERRAL46_MEMBER=(()=>{
 function mount({request,session,onExpired}){
  const $=id=>document.getElementById("r46-"+id);
  const number=n=>new Intl.NumberFormat("id-ID").format(n);
  const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
  const validCode=c=>typeof c==="string"&&/^FDX[A-F0-9]{20}$/.test(c);
  const validAmount=n=>Number.isSafeInteger(n)&&n>=0;
  let seq=0,busy=false,data=null;
  function controls(){
   const active=!!session().token&&!!session().profileId&&!busy;
   $("reload").disabled=!active;
   $("copy").disabled=!active||!data?.enabled;
   $("bind-code").disabled=!active||!data?.can_bind;
   $("bind-submit").disabled=!active||!data?.can_bind;
  }
  function reset(){
   seq++;busy=false;data=null;
   for(const k of ["rate","invited","pending","recorded"])$(""+k).textContent="—";
   $("program").textContent="";$("review").hidden=true;$("review").textContent="";
   $("share").hidden=true;$("code").value="";$("bind").hidden=true;$("bind-code").value="";
   $("status").textContent="";controls();$("reload").disabled=true;
  }
  function render(d){
   if(!d||typeof d.enabled!=="boolean"||typeof d.can_bind!=="boolean"||typeof d.bound!=="boolean"||
      !Number.isInteger(d.rate)||d.rate<1||d.rate>20||!validCode(d.code)||
      !["invited","eligible","pending_idr","recorded_idr","review_count"].every(k=>validAmount(d[k])))throw Error("invalid_summary");
   data=d;
   $("program").textContent=d.enabled?"Program referral aktif.": "Program referral belum aktif. Ringkasan komisi tercatat tetap dapat dilihat.";
   $("rate").textContent=d.rate+"%";$("invited").textContent=number(d.invited);
   $("pending").textContent=money(d.pending_idr);$("recorded").textContent=money(d.recorded_idr);
   $("share").hidden=!d.enabled;$("code").value=d.enabled?d.code:"";
   $("bind").hidden=!d.can_bind;
   $("review").hidden=!d.review_count;$("review").textContent=d.review_count?number(d.review_count)+" komisi perlu peninjauan admin, misalnya setelah koreksi pembayaran atau pesanan.":"";
   if(d.bound)$("program").textContent+=" Kode undangan sudah terhubung ke akun ini.";
   else if(d.enabled&&!d.can_bind)$("program").textContent+=" Akun ini tidak lagi memenuhi syarat untuk memasukkan kode undangan.";
  }
  const call=(name,args,t)=>request("/rest/v1/rpc/fandixd_referral46_"+name,{method:"POST",body:args,token:t});
  async function load(notice=""){
   const s=session();if(!s.token||!s.profileId||busy)return;
   if(Date.now()>=s.until){onExpired();return;}
   const own=++seq;busy=true;controls();$("status").textContent="Memuat referral…";
   try{const d=await call("summary",{},s.token);if(own!==seq||session().token!==s.token)return;
    if(Date.now()>=s.until){onExpired();return;}render(d);$("status").textContent=notice;
   }catch(e){if(own===seq&&session().token===s.token){if(e.status===401){onExpired();return;}reset();$("status").textContent="Data referral belum tersedia. Coba muat ulang.";}
   }finally{if(own===seq){busy=false;controls();}else controls();}
  }
  $("reload").onclick=()=>load();
  $("copy").onclick=async()=>{
   if(busy||!data?.enabled||!session().token)return;const own=seq,code=data.code;
   try{await navigator.clipboard.writeText(code);if(own===seq)$("status").textContent="Kode referral disalin.";}
   catch{if(own===seq){$("code").focus();$("code").select();$("status").textContent="Salin kode yang dipilih secara manual.";}}
  };
  $("bind").onsubmit=async e=>{
   e.preventDefault();const s=session(),code=$("bind-code").value.trim().toUpperCase();
   if(busy||!s.token||!s.profileId||!data?.can_bind)return;
   if(Date.now()>=s.until){onExpired();return;}
   if(!validCode(code)||code===data.code){$("status").textContent="Masukkan kode FANDIXD yang valid dan bukan kode milik sendiri.";return;}
   if(!confirm("Hubungkan kode undangan ini? Kode hanya dapat dihubungkan sekali dan tidak dapat diubah."))return;
   const own=++seq;busy=true;controls();$("status").textContent="Menghubungkan kode…";
   let notice="Kode belum terkonfirmasi. Periksa status dan syarat referral sebelum mencoba lagi.";
   try{const ok=await call("bind",{p_code:code},s.token);if(own!==seq||session().token!==s.token)return;
    if(ok===true){$("bind-code").value="";notice="Kode undangan berhasil dihubungkan.";}
   }catch(err){if(own===seq&&err.status===401){onExpired();return;}}
   finally{if(own===seq){busy=false;controls();}}
   if(own===seq&&session().token===s.token)await load(notice);
  };
  reset();return {load,reset};
 }
 return {mount};
})();
