"use strict";
window.FDXGAMING64_MEMBER=(()=>{
 const games=["Mobile Legends","Free Fire","PUBG Mobile","Honor of Kings","Genshin Impact","Roblox","Call of Duty Mobile","Valorant","Honkai: Star Rail","eFootball"];
 function mount({rpc,session,onDenied}){
  const $=id=>document.getElementById("g64m-"+id),el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e},fmt=n=>new Intl.NumberFormat("id-ID").format(n);
  let epoch=0,busy=false,offset=0,more=false,loaded=false;
  const btn=(label,action)=>{const b=el("button",label,"secondary");b.type="button";b.onclick=action;return b};
  function controls(){for(const id of ["refresh","more","save","ref","game"])$(id).disabled=busy||!session().token; $("more").hidden=!more;for(const id of ["favorites","notes"])for(const b of $(id).querySelectorAll("button"))b.disabled=busy||!session().token;}
  function reset(){epoch++;busy=false;offset=0;more=loaded=false;$("form").reset();for(const id of ["favorites","orders","notes"])$(id).replaceChildren();$("status").textContent="";controls();}
  function render(d,append){if(!Array.isArray(d?.favorites)||!Array.isArray(d?.orders)||d.orders.length>21||!Array.isArray(d?.notes)||d.notes.length>100)throw Error("data");
   if(!append){const fav=new Set(d.favorites);$("favorites").replaceChildren(...games.map(g=>{const b=btn((fav.has(g)?"★ ":"☆ ")+g,()=>mutate("favorite",{p_game:g,p_value:!fav.has(g)}));b.setAttribute("aria-pressed",String(fav.has(g)));return b}));
    $("notes").replaceChildren(...(d.notes.length?d.notes.map(n=>{const c=el("article",null,"g64-card");c.append(el("strong",n.game),el("p",n.reference),el("p","Catatan pribadi · belum terverifikasi","note"),btn("Hapus catatan",()=>{if(confirm("Hapus catatan invoice dari akun Anda?"))mutate("note",{p_reference:n.reference,p_game:null,p_delete:true})}));return c}):[el("p","Belum ada catatan invoice.","note")]));
   $("orders").replaceChildren();}
   const rows=d.orders.slice(0,20).map(o=>{const c=el("article",null,"g64-card");const statuses={paid:"Lunas",unpaid:"Belum dibayar",pending:"Menunggu",failed:"Gagal",expired:"Kedaluwarsa",refunded:"Dikembalikan"},orders={completed:"Selesai",cancelled:"Dibatalkan",pending_confirmation:"Menunggu konfirmasi",confirmed:"Dikonfirmasi",in_progress:"Diproses",review:"Ditinjau"};c.append(el("strong",o.service_name),el("p",o.order_number),el("p",(Number.isSafeInteger(o.amount_idr)?"Rp"+fmt(o.amount_idr):"—")+" · "+(statuses[o.payment_status]||"Status tidak diketahui")+" · "+(orders[o.order_status]||"Status tidak diketahui")),el("p",Number.isFinite(Date.parse(o.created_at))?new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeZone:"Asia/Jakarta"}).format(new Date(o.created_at)):"","note"));return c});
   $("orders").append(...rows);if(!append&&!rows.length)$("orders").append(el("p","Belum ada top up yang terhubung ke akun ini.","note"));offset=(append?offset:0)+rows.length;more=d.orders.length>20;
  }
  async function load(append=false,notice=""){const t=session().token;if(!t||busy)return;const own=++epoch,live=()=>own===epoch&&!!session().token;busy=true;controls();$("status").textContent="Memuat Gaming Hub…";
   try{const d=await rpc("member",{p_offset:append?offset:0},t);if(!live())return;render(d,append);loaded=true;$("status").textContent=notice;}catch(e){if(live()){if(e.status===401)onDenied();else $("status").textContent="Data belum tersedia. Muat ulang untuk mencoba lagi.";}}finally{if(live()){busy=false;controls()}}
  }
  async function mutate(name,args){const t=session().token;if(!t||busy||!loaded)return;const own=++epoch,live=()=>own===epoch&&!!session().token;busy=true;controls();$("status").textContent="Menyimpan…";let ok=false;
   try{ok=await rpc(name,args,t)===true;if(!ok)throw Error("result");if(live()&&name==="note")$("ref").value="";}catch(e){if(live()){if(e.status===401)onDenied();else $("status").textContent="Perubahan belum tersimpan. Periksa Ref ID atau batas 100 catatan.";}}finally{if(live()){busy=false;controls()}}if(ok&&live())await load(false,"Perubahan tersimpan.");
  }
  for(const game of games){const opt=el("option",game);opt.value=game;$("game").append(opt)}
  $("refresh").onclick=()=>load();$("more").onclick=()=>load(true);$("form").onsubmit=e=>{e.preventDefault();const ref=$("ref").value.trim();if(/^[A-Za-z0-9._-]{3,80}$/.test(ref)&&games.includes($("game").value))mutate("note",{p_reference:ref,p_game:$("game").value,p_delete:false});else $("status").textContent="Ref ID harus 3–80 karakter (huruf, angka, titik, garis atau underscore)."};reset();return{reset,load};
 }
 return{mount};
})();
