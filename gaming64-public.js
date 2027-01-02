"use strict";
window.FDXGAMING64_PUBLIC=(()=>{
 const $=id=>document.getElementById("g64-"+id),el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e},money=n=>"Rp"+new Intl.NumberFormat("id-ID").format(n);
 let games=[],data=null,chooseGame,only=false,selected=new Set(),serverTime=0,received=0,ready=false,busy=false;
 const clock=()=>serverTime+Math.max(0,performance.now()-received);
 const button=(label,fn)=>{const b=el("button",label);b.type="button";b.onclick=fn;return b};
 function loadFavorites(){try{const a=JSON.parse(localStorage.getItem("fandixd-gaming64-favorites")||"[]");if(Array.isArray(a))selected=new Set(a.filter(v=>typeof v==="string").slice(0,10))}catch{}}
 function favorite(name){if(selected.has(name))selected.delete(name);else selected.add(name);try{localStorage.setItem("fandixd-gaming64-favorites",JSON.stringify([...selected]))}catch{}draw();}
 function gameCard(g,showFavorite=true){const meta=data?.games?.find(x=>x.name===g.name),c=el("article",null,"g64-card");c.append(el("strong",g.name),el("p",[g.unit,g.variants.length?g.variants.length+" paket tersedia":"Cek katalog mitra",meta?.popular?"Favorit member":meta?.featured?"Rekomendasi admin":""].filter(Boolean).join(" · "),"muted small"),button("Lihat nominal →",()=>chooseGame(g.name)));
 if(showFavorite){const b=button(selected.has(g.name)?"★ Favorit":"☆ Favorit",()=>favorite(g.name));b.setAttribute("aria-pressed",String(selected.has(g.name)));b.setAttribute("aria-label",(selected.has(g.name)?"Hapus favorit ":"Simpan favorit ")+g.name);c.append(b)}
 return c;}
 function draw(){if(!ready)return;const q=$("search").value.trim().toLowerCase(),metadata=new Map((data?.games||[]).map(x=>[x.name,x])),score=g=>(selected.has(g.name)?8:0)+(metadata.get(g.name)?.featured?4:0)+(metadata.get(g.name)?.popular?2:0)+(g.variants.length?1:0);
 const list=games.filter(g=>(!only||selected.has(g.name))&&g.name.toLowerCase().includes(q)).sort((a,b)=>score(b)-score(a));
 $("game-list").replaceChildren(...(list.length?list.map(g=>gameCard(g)):[el("p","Tidak ada game yang cocok.","muted")]));
 const rec=games.filter(g=>g.variants.length).sort((a,b)=>score(b)-score(a)).slice(0,3);
 $("recommended").replaceChildren(...(rec.length?rec.map(g=>gameCard(g,false)):[el("p","Rekomendasi menunggu katalog terbaru.","muted")]));
 sales();
 }
 function remaining(end){const seconds=Math.max(0,Math.ceil((Date.parse(end)-clock())/1000));return {seconds,text:[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,"0")).join(":")};}
 function sales(){const rows=(data?.sales||[]).filter(s=>remaining(s.ends_at).seconds>0&&games.some(g=>g.name===s.game&&g.variants.some(p=>p.id===s.variant&&p.price===s.price)));
 $("sales").replaceChildren(...(rows.length?rows.map(s=>{const c=el("article",null,"g64-card"),t=el("p",remaining(s.ends_at).text,"g64-time");t.dataset.end=s.ends_at;const b=button("Pilih paket promo →",()=>{if(remaining(s.ends_at).seconds<=0||!games.some(g=>g.name===s.game&&g.variants.some(p=>p.id===s.variant&&p.price===s.price))){sales();return}chooseGame(s.game,s.variant)});c.append(el("strong",s.game+" · "+s.label),el("p",money(s.price)+" (referensi mitra)"),t,b);return c}):[el("p","Belum ada flash sale yang aktif dan cocok dengan harga mitra terbaru.","muted")]));
 }
 function tick(){if(document.hidden)return;for(const t of $("sales").querySelectorAll("[data-end]")){const r=remaining(t.dataset.end);if(!r.seconds){sales();return}t.textContent=r.text}}
 async function refresh(){if(!ready||busy||document.hidden)return;busy=true;try{
  const cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error("config");
  const r=await fetch(base+"/rest/v1/rpc/fandixd_gaming64_public",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:"{}",cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error("rpc");
  const d=await r.json();if(!Array.isArray(d.games)||d.games.length>10||!Array.isArray(d.sales)||d.sales.length>100||!Number.isFinite(Date.parse(d.server_now)))throw Error("data");
  data={games:d.games.filter(x=>x&&typeof x.name==="string"),sales:d.sales.filter(s=>s&&typeof s.game==="string"&&typeof s.label==="string"&&/^\d{1,12}$/.test(s.variant)&&Number.isSafeInteger(s.price)&&s.price>0&&Number.isFinite(Date.parse(s.ends_at)))};serverTime=Date.parse(d.server_now);received=performance.now();$("status").textContent="";
 }catch{data=null;$("status").textContent="Promo dan rekomendasi admin belum dapat diperbarui. Katalog utama tetap tersedia."}finally{busy=false;draw()}}
 function mount(opts){if(!$("game-list"))return;chooseGame=opts.chooseGame;ready=true;loadFavorites();$("search").oninput=draw;$("only").onclick=()=>{only=!only;$("only").setAttribute("aria-pressed",String(only));draw()};setInterval(tick,1000);setInterval(refresh,60000);document.addEventListener("visibilitychange",()=>{if(!document.hidden){tick();refresh()}});refresh();}
 function sync(rows){games=rows;draw()}
 return{mount,sync};
})();
