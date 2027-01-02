"use strict";
window.FDXINVOICE47=(()=>{
 const payment={unpaid:"Belum dibayar",pending:"Menunggu pembayaran",paid:"Lunas",failed:"Gagal",expired:"Kedaluwarsa",refunded:"Dikembalikan"};
 const orders={pending_confirmation:"Menunggu konfirmasi",confirmed:"Dikonfirmasi",in_progress:"Dalam pengerjaan",review:"Peninjauan",completed:"Selesai",cancelled:"Dibatalkan"};
 const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
 const stamp=v=>new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(v))+" WIB";
 const validDate=v=>typeof v==="string"&&Number.isFinite(Date.parse(v));
 const validText=(v,min,max)=>typeof v==="string"&&Array.from(v).length>=min&&Array.from(v).length<=max;
 const validNumber=n=>Number.isSafeInteger(n)&&n>0;
 const validOrder=n=>validText(n,4,80);
 function valid(d,n){
  return d&&d.order_number===n&&d.invoice_number==="INV-"+n&&validText(d.customer_name,1,120)&&validText(d.service_name,1,120)&&d.currency==="IDR"&&validNumber(d.total_idr)&&validNumber(d.original_idr)&&Number.isSafeInteger(d.discount_idr)&&d.discount_idr>=0&&d.original_idr-d.discount_idr===d.total_idr&&(d.discount_idr?validText(d.voucher_code,1,32):d.voucher_code===null)&&Object.hasOwn(payment,d.payment_status)&&Object.hasOwn(orders,d.order_status)&&validDate(d.order_created_at)&&validDate(d.as_of)&&validDate(d.updated_at)&&(d.payment_status==="paid"?validDate(d.paid_at):d.paid_at===null);
 }
 function mount({fetchInvoice,session,onDenied}){
  const $=id=>document.getElementById("i47-"+id),dialog=$("dialog");
  let seq=0,current="",data=null,busy=false;
  const fields=["number","order","created","customer","service","subtotal","voucher","discount","total","payment","order-status","paid-at","as-of","note"];
  function controls(){ $("print").disabled=busy||!data; $("refresh").disabled=busy||!current; }
  function wipe(){data=null;for(const f of fields)$(f).textContent="";$("content").hidden=true;$("discount-row").hidden=true;$("paid-row").hidden=true;$("payment").dataset.state="";controls();}
  function reset(){seq++;current="";busy=false;wipe();$("message").textContent="";if(dialog.open)dialog.close();}
  function render(d){
   $("number").textContent=d.invoice_number;$("order").textContent=d.order_number;$("created").textContent=stamp(d.order_created_at);$("customer").textContent=d.customer_name;
   $("service").textContent=d.service_name;$("subtotal").textContent=money(d.original_idr);$("total").textContent=money(d.total_idr);
   $("discount-row").hidden=!d.discount_idr;$("voucher").textContent=d.discount_idr?"Diskon voucher "+d.voucher_code:"";$("discount").textContent=d.discount_idr?"−"+money(d.discount_idr):"";
   $("payment").textContent=payment[d.payment_status];$("payment").dataset.state=d.payment_status;$("order-status").textContent=orders[d.order_status];
   $("paid-row").hidden=d.payment_status!=="paid";$("paid-at").textContent=d.payment_status==="paid"?stamp(d.paid_at):"";
   $("as-of").textContent=stamp(d.as_of);
   $("note").textContent=d.payment_status==="refunded"?"Pembayaran telah ditandai dikembalikan. Total adalah nilai pesanan asli, bukan tagihan aktif atau bukti pembayaran."
     :d.order_status==="cancelled"?"Pesanan dibatalkan. Total adalah nilai pesanan tercatat; hubungi admin jika ada pertanyaan pembayaran."
     :d.payment_status==="paid"?"Pembayaran tercatat lunas pada sistem FANDIXD.":"Invoice ini bukan bukti pembayaran. Status pembayaran mengikuti data FANDIXD.";
   $("content").hidden=false;
  }
  async function load({print=false}={}){
   const s=session(),n=current;if(!s.token||!n||busy||!dialog.open)return;
   if(s.until&&Date.now()>=s.until){reset();onDenied({status:401});return;}
   const own=++seq;busy=true;wipe();$("message").textContent="Memuat invoice terbaru…";controls();
   try{const d=await fetchInvoice(n,s.token);if(seq!==own||current!==n||session().token!==s.token||!dialog.open)return;
    if(s.until&&Date.now()>=s.until){reset();onDenied({status:401});return;}
    if(d===null){$("message").textContent="Invoice belum tersedia untuk pesanan ini.";return;}
    if(!valid(d,n))throw Error("invalid_invoice");
    data=d;render(d);$("message").textContent="";
   }catch(e){if(seq===own&&dialog.open){if(e.status===401||e.status===403||e.code==="42501"){reset();onDenied(e);return;}
    $("message").textContent="Invoice tidak dapat dimuat. Coba muat ulang.";}
   }finally{if(seq===own){busy=false;controls();}}
   if(print&&seq===own&&data&&dialog.open&&session().token===s.token)window.print();
  }
  function open(n){if(!validOrder(n)||!session().token)return;reset();current=n;dialog.showModal();void load();}
  function button(o){if(!o||!validOrder(o.order_number)||!validNumber(o.amount_idr))return null;
   const b=document.createElement("button");b.className="secondary i47-open";b.type="button";b.textContent="Lihat invoice";b.addEventListener("click",()=>open(o.order_number));return b;}
  $("close").addEventListener("click",reset);$("refresh").addEventListener("click",()=>load());$("print").addEventListener("click",()=>load({print:true}));
  dialog.addEventListener("cancel",e=>{e.preventDefault();reset();});
  dialog.addEventListener("close",()=>{if(!dialog.open){seq++;current="";busy=false;wipe();$("message").textContent="";}});
  window.addEventListener("pagehide",reset);
  reset();return{button,reset};
 }
 return{mount};
})();
