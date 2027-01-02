"use strict";
window.FDXWALLET65=(()=>{
 const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
 const date=v=>new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(v))+" WIB";
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 const node=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=String(value);if(cls)n.className=cls;return n;};
 function mount({rpc,session,onDenied,admin=false,denied=e=>e.status===401}){
  const $=id=>document.getElementById((admin?"w65a-":"w65m-")+id);
  if(!$("refresh"))return null;
  let epoch=0,offset=0,busy=false,more=false,loaded=false;
  const allowed=()=>!!session().token&&(!admin||session().role==="super");
  function controls(){$("refresh").disabled=busy||!allowed();$("more").disabled=busy||!allowed();$("more").hidden=!more;}
  function clearData(){offset=0;more=loaded=false;$("balance").textContent="—";$("entries").replaceChildren();if(admin)for(const k of ["accounts","count","reconcile"])$(k).textContent="—";}
  function reset(){epoch++;busy=false;clearData();$("status").textContent="";controls();}
  function validate(d){if(d?.mode!=="locked"||d.deposit_enabled!==false||d.payment_enabled!==false||!integer(d.balance_idr)||!Array.isArray(d.entries)||d.entries.length>21||(!admin&&d.currency!=="IDR"))throw Error("wallet_data");
   if(admin&&![d.accounts,d.entries_count,d.reconciliation_mismatches].every(integer))throw Error("wallet_totals");
   for(const e of d.entries){if(!e||!["deposit","payment"].includes(e.kind)||!integer(e.amount_idr)||e.amount_idr===0||!integer(e.balance_after)||!Number.isFinite(Date.parse(e.created_at))||typeof e.id!=="string"||(admin&&(typeof e.user_id!=="string"||typeof e.source_ref!=="string")))throw Error("wallet_entry");}
  }
  function render(d,append){validate(d);$("balance").textContent=money(d.balance_idr);
   if(admin){$("accounts").textContent=String(d.accounts);$("count").textContent=String(d.entries_count);$("reconcile").textContent=d.reconciliation_mismatches===0?"Sesuai":String(d.reconciliation_mismatches)+" selisih · perlu audit";}
   if(!append)$("entries").replaceChildren();
   const rows=d.entries.slice(0,20).map(e=>{const card=node("article",null,"w65-row"),info=node("div"),value=node("div",null,"w65-value");info.append(node("strong",e.kind==="deposit"?"Deposit":"Pembayaran saldo"),node("small",date(e.created_at)));if(admin){info.append(node("small","ID akun: "+e.user_id),node("small","Referensi: "+e.source_ref));}
    value.append(node("strong",(e.kind==="deposit"?"+":"−")+money(e.amount_idr),e.kind==="deposit"?"w65-credit":"w65-debit"),node("small","Saldo setelah: "+money(e.balance_after)));card.append(info,value);return card});
   $("entries").append(...rows);if(!append&&!rows.length)$("entries").append(node("p","Belum ada mutasi saldo.","w65-muted"));
   more=d.entries.length>20;offset=(append?offset:0)+rows.length;loaded=true;
  }
  async function load(append=false){if(!allowed()||busy||append&&!more)return;const own=++epoch,t=session().token,live=()=>own===epoch&&allowed();busy=true;controls();$("status").textContent="Memuat Wallet…";
   try{const d=await rpc(admin?"admin":"member",{p_offset:append?offset:0},t);if(!live())return;render(d,append);$("status").textContent="Data diperbarui. Deposit dan pembayaran saldo belum aktif.";}
   catch(e){if(live()){clearData();if(denied(e)){onDenied(e);return;}$("status").textContent="Data Wallet belum dapat diverifikasi. Muat ulang untuk mencoba lagi.";}}
   finally{if(live()){busy=false;controls();}}
  }
  $("refresh").onclick=()=>load();$("more").onclick=()=>load(true);
  if(admin)document.querySelector('[data-tab="wallet65"]')?.addEventListener("click",()=>{if(!loaded)void load()});
  reset();return{load,reset};
 }
 return{mount};
})();
