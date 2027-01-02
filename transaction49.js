"use strict";
window.FDXTRANSACTION49=(()=>{
 const payments={unpaid:"Belum dibayar",pending:"Menunggu pembayaran",paid:"Lunas tercatat",failed:"Gagal",expired:"Kedaluwarsa",refunded:"Dikembalikan"};
 const orders={pending_confirmation:"Menunggu konfirmasi",confirmed:"Dikonfirmasi",in_progress:"Dalam pengerjaan",review:"Peninjauan",completed:"Selesai",cancelled:"Dibatalkan"};
 const kinds={snapshot:"Status awal transaksi",created:"Pesanan tercatat",linked:"Keterkaitan akun diperbarui",changed:"Transaksi diperbarui"};
 const E=(tag,value,cls)=>{const el=document.createElement(tag);if(value!==undefined&&value!==null)el.textContent=String(value);if(cls)el.className=cls;return el;};
 const int=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
 const bool=n=>typeof n==="boolean";
 const stamp=t=>new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(t))+" WIB";
 const money=n=>n===null?"Menunggu penawaran":new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
 const text=(s,min,max)=>typeof s==="string"&&Array.from(s.trim()).length>=min&&Array.from(s.trim()).length<=max;
 const denied=e=>e?.status===401||e?.status===403||e?.code==="42501"||e?.code==="PGRST301";
 function good(r){return r&&int(r.id,1)&&Object.hasOwn(kinds,r.kind)&&Object.hasOwn(payments,r.payment_status)&&Object.hasOwn(orders,r.order_status)&&bool(r.is_read)&&bool(r.payment_changed)&&bool(r.order_changed)&&bool(r.amount_changed)&&(r.amount_idr===null||int(r.amount_idr,1))&&(r.order_number===null||text(r.order_number,4,80))&&text(r.service_name,1,120)&&typeof r.occurred_at==="string"&&Number.isFinite(Date.parse(r.occurred_at));}
 function mount({scope,rpc,session,onDenied,onOpen}){
  const $=id=>document.getElementById((scope==="admin"?"na49":"nt49")+"-"+id);
  let epoch=0,timer=null,busy=false,loaded=false,before=null,more=false,next=null,unread=0,high=0,soundHigh=null;
  const badge=()=>{
   for(const id of ["badge","nav-count"]){const b=$(id);if(!b)continue;b.textContent=loaded?String(unread):"";b.hidden=!loaded||unread===0;}
   $("count").textContent=loaded?String(unread):"—";
   $("open").setAttribute("aria-label",loaded?"Notifikasi transaksi: "+unread+" belum dibaca":"Notifikasi transaksi");
  };
  function controls(){
   $("filter").disabled=busy;$("reload").disabled=busy;$("read-all").disabled=busy||!loaded||unread===0||high===0;
   $("more").hidden=!more;$("more").disabled=busy||!loaded||!more;
   $("latest").hidden=before===null;$("latest").disabled=busy;
   for(const b of $("list").querySelectorAll("button"))b.disabled=busy||!loaded;
   badge();
  }
  function reset(){epoch++;if(timer!==null){clearInterval(timer);timer=null;}busy=loaded=more=false;before=next=null;unread=high=0;soundHigh=null;$("filter").value="all";$("list").replaceChildren();$("message").textContent="";controls();}
  function access(){const s=session();if(!s.token)return null;if(s.until&&Date.now()>=s.until){reset();onDenied({status:401});return null;}return s.token;}
  const alive=(own,t)=>own===epoch&&session().token===t;
  function makeCard(r){
   if(!good(r))throw Error("invalid_notification");
   const c=E("article",null,"n49-item");c.dataset.read=String(r.is_read);
   const head=E("div",null,"n49-item-head");head.append(E("strong",r.is_read?"Dibaca":"Baru",r.is_read?"n49-dim":"n49-new"),E("span",stamp(r.occurred_at),"n49-dim"));c.append(head);
   let title=kinds[r.kind];
   if(r.kind==="changed"){const changes=[];if(r.payment_changed)changes.push("Pembayaran: "+payments[r.payment_status]);if(r.order_changed)changes.push("Pesanan: "+orders[r.order_status]);if(r.amount_changed)changes.push("Nominal diperbarui");if(changes.length)title=changes.join(" · ");}
   c.append(E("h3",title),E("p",(r.order_number||"Pesanan tanpa nomor")+" · "+r.service_name),E("p","Pembayaran: "+payments[r.payment_status]+" · Pengerjaan: "+orders[r.order_status],"n49-dim"),E("p","Nominal tercatat: "+money(r.amount_idr),"n49-dim"));
   if(r.kind==="snapshot")c.append(E("p","Status yang tercatat saat fitur notifikasi diaktifkan.","n49-dim"));
   if(!r.is_read){const b=E("button","Tandai dibaca","secondary");b.type="button";b.addEventListener("click",()=>{void mutate("mark_one",{p_event:r.id},"Notifikasi ditandai dibaca.");});c.append(b);}
   return c;
  }
  async function load(cursor=before,notice="",quiet=false){
   const t=access();if(!t||busy)return;
   const own=++epoch;busy=true;before=cursor;controls();if(!quiet||!loaded)$("message").textContent="Memuat notifikasi transaksi…";
   try{const d=await rpc("list",{p_scope:scope,p_unread_only:$("filter").value==="unread",p_before:cursor},t);
    if(!alive(own,t))return;if(!access())return;
    if(!d||!int(d.unread)||!int(d.high_water)||!Array.isArray(d.rows)||d.rows.length>21)throw Error("invalid_feed");
    const entries=d.rows.slice(0,20);if(entries.some((r,i)=>!good(r)||(i>0&&r.id>=entries[i-1].id)||(cursor!==null&&r.id>=cursor)||r.id>d.high_water))throw Error("invalid_rows");
    const cards=entries.map(makeCard);$("list").replaceChildren(...cards);loaded=true;unread=d.unread;high=d.high_water;more=d.rows.length===21;next=entries.at(-1)?.id??null;
    // Only server-validated, new customer payment changes; historical snapshots never sound.
    if(scope==="member"&&cursor===null){
      if(soundHigh!==null&&d.high_water>soundHigh){
        const changed=entries.filter(r=>r.id>soundHigh&&r.kind==="changed"&&r.payment_changed);
        if(changed.some(r=>r.payment_status==="paid")){window.FDXSfx?.play("success");window.FDXVisual2?.achievement("payment");}
        else if(changed.some(r=>r.payment_status==="failed"||r.payment_status==="expired"))window.FDXSfx?.play("warning");
      }
      soundHigh=Math.max(soundHigh??0,d.high_water);
    }
    $("message").textContent=notice||(cards.length?(before===null?"Notifikasi terbaru.":"Menampilkan riwayat lebih lama."):$("filter").value==="unread"?"Tidak ada notifikasi belum dibaca pada halaman ini.":"Belum ada notifikasi transaksi pada halaman ini.");
   }catch(e){if(alive(own,t)){if(denied(e)){reset();onDenied(e);return;}loaded=more=false;next=null;unread=high=0;$("list").replaceChildren();$("message").textContent="Notifikasi belum dapat dimuat. Coba muat ulang.";}}
   finally{if(alive(own,t)){busy=false;controls();}}
  }
  async function mutate(name,args,success){
   const t=access();if(!t||busy||!loaded)return;
   const own=++epoch;busy=true;controls();$("message").textContent="Menyimpan status baca…";let note=success;
   try{const d=await rpc(name,{p_scope:scope,...args},t);if(name==="mark_one"?d!==true:!int(d))throw Error("not_saved");}
   catch(e){if(!alive(own,t))return;if(denied(e)){reset();onDenied(e);return;}note="Status baca belum terkonfirmasi. Periksa hasil terbaru.";}
   finally{if(alive(own,t)){busy=false;controls();}}
   if(alive(own,t))await load(before,note);
  }
  function start(){reset();if(!session().token)return;timer=setInterval(()=>{if(!document.hidden)void load(before,"",true);},30000);if(!document.hidden)void load(null);}
  $("open").addEventListener("click",()=>{if(onOpen)onOpen();if(!busy)void load(null);});
  $("filter").addEventListener("change",()=>load(null));$("reload").addEventListener("click",()=>load(null));
  $("latest").addEventListener("click",()=>load(null));$("more").addEventListener("click",()=>{if(more&&next!==null)void load(next);});
  $("read-all").addEventListener("click",()=>{if(loaded&&unread>0&&high>0)void mutate("mark_all",{p_through:high},"Semua notifikasi hingga pembaruan terakhir ditandai dibaca.");});
  document.addEventListener("visibilitychange",()=>{if(timer!==null&&!document.hidden)void load(before);});
  reset();return {start,reset,refresh:()=>load(null)};
 }
 return {mount};
})();

