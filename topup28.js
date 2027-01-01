"use strict";
(() => {
const $=id=>document.getElementById(id);
const base="https://omnisaku.com/toko/fandixd", api="https://oysijcregfbujvdulaid.supabase.co/functions/v1/fandixd-omni-sync";
const money=n=>"Rp"+n.toLocaleString("id-ID");
const meta=[
 {name:"Mobile Legends",unit:"Diamond",theme:"ml"},
 {name:"Free Fire",unit:"Diamond",theme:"ff"},
 {name:"PUBG Mobile",unit:"UC",theme:"pubg"},
 {name:"Honor of Kings",unit:"Token",theme:"hok"},
 {name:"Genshin Impact",unit:"Genesis Crystal",theme:"gi"}
];
let games=meta.map(g=>({...g,groups:[]})),game,selected,fresh=false;
let buttons=[];
const nicknameApi="https://oysijcregfbujvdulaid.supabase.co/functions/v1/fandixd-nickname";
let nickContext="", nickRun=0, nickBusy=false;
const nickMessage=(text,state="")=>{const e=$("nick-result");e.textContent=text;e.dataset.state=state;};
function nickReset(){
 nickRun++;nickBusy=false;
 $("nick-check").disabled=!fresh||game?.name!=="Free Fire"||!selected;
 nickMessage(selected&&fresh?"Masukkan UID, lalu cek nickname.":"Pilih nominal untuk mulai pengecekan.");
}
function nickSync(){
 const supported=game?.name==="Free Fire";
 $("nick-panel").hidden=!supported;
 $("mobile-nick").hidden=!supported||!selected||!fresh;
 const context=supported&&fresh&&selected?selected.id:"";
 if(context!==nickContext){nickContext=context;nickReset();}
 $("nick-check").disabled=!context||nickBusy;
}
$("nick-target").addEventListener("input",nickReset);
async function nickRequest(body){
 const r=await fetch(nicknameApi,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",signal:AbortSignal.timeout(12000)});
 const data=await r.json();if(!r.ok)throw Error("unavailable");return data;
}
$("nick-check").addEventListener("click",async()=>{
 if(nickBusy||!selected||!fresh||game?.name!=="Free Fire")return;
 const target=$("nick-target").value.trim(),variant=selected.id;
 if(!/^\d{5,20}$/.test(target)){nickMessage("Masukkan UID berupa 5–20 angka.","warn");return;}
 const run=++nickRun;nickBusy=true;nickSync();nickMessage("Memeriksa nickname… tunggu hingga sekitar 1 menit.","waiting");
 const still=()=>run===nickRun&&fresh&&game?.name==="Free Fire"&&selected?.id===variant&&$("nick-target").value.trim()===target;
 const errors={offline:"Server pengecekan sedang offline. Coba nanti atau lanjut checkout.",limited:"Batas pengecekan tercapai. Coba nanti atau lanjut checkout.",busy:"Antrean sedang penuh. Coba beberapa saat lagi.",unavailable:"Paket atau layanan cek tidak tersedia. Pastikan UID di checkout."};
 try{
  const start=await nickRequest({action:"start",variant,target});
  if(!still())return;
  if(start.error){nickMessage(errors[start.error]||"Pengecekan belum tersedia.","warn");return;}
  if(typeof start.id!=="string")throw Error("response");
  const deadline=Date.now()+70000;
  while(Date.now()<deadline&&still()){
   await new Promise(r=>setTimeout(r,4500));if(!still())return;
   const state=await nickRequest({action:"status",id:start.id});if(!still())return;
   if(state.state==="queued"||state.state==="running")continue;
   if(state.state==="ok"&&typeof state.nickname==="string"&&state.nickname.length>0&&state.nickname.length<=100){nickMessage("Nickname: "+state.nickname,"ok");return;}
   nickMessage(state.state==="not_found"?"Akun tidak ditemukan. Periksa kembali UID.":state.state==="unsupported"?"Paket ini belum mendukung cek nickname.": "Pengecekan tidak selesai. Coba lagi atau lanjut ke checkout.","warn");return;
  }
  if(still())nickMessage("Pengecekan terlalu lama. Coba lagi nanti.","warn");
 }catch{if(still())nickMessage("Layanan cek sedang tidak tersedia. Checkout tetap dapat digunakan.","warn");}
 finally{if(run===nickRun){nickBusy=false;nickSync();}}
});
const decode=(g,region)=>g.groups.filter(([r])=>r===region).flatMap(([r,t])=>t.split("\n").map(row=>{
const [id,name,raw]=row.split("|"),price=Number(raw);if(!/^\d{1,12}$/.test(id)||!name||name.length>180||!Number.isSafeInteger(price)||price<1||price>1000000000)throw Error("catalog");return{id,name,price,region:r};}));
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;}
function summary(){
 nickSync();
 const c=$("checkout"),available=!!selected&&fresh;$("sum-game").textContent=game?.name||"—";$("sum-region").textContent=$("region").value||"—";$("sum-name").textContent=available?selected.name:"Pilih nominal";$("sum-price").textContent=available?money(selected.price):"—";
 c.classList.toggle("disabled",!available);c.setAttribute("aria-disabled",String(!available));$("mobile-bar").hidden=!available;
 if(available){c.href=base+"/beli/"+selected.id;$("mobile-checkout").href=c.href;$("mobile-price").textContent=money(selected.price);}else{c.removeAttribute("href");$("mobile-checkout").removeAttribute("href");}
}
function render(){
 const container=$("packages");container.replaceChildren();
 if(!fresh){$("count").textContent="Harga belum tersedia di website.";const a=el("a","Cek nominal & harga di katalog resmi →","primary");a.href=$("all-game").href;container.append(a);summary();return;}
 const q=$("query").value.trim().toLowerCase(),list=decode(game,$("region").value).filter(p=>p.name.toLowerCase().includes(q)).sort((a,b)=>$("sort").value==="desc"?b.price-a.price:a.price-b.price);
 if(selected&&!list.some(p=>p.id===selected.id))selected=null;
 $("count").textContent=list.length+" pilihan ditampilkan";
 for(const p of list){const b=el("button",undefined,"package");b.type="button";b.dataset.id=p.id;b.setAttribute("aria-pressed",String(selected?.id===p.id));b.append(el("strong",p.name),el("span",money(p.price)));b.addEventListener("click",()=>{selected=p;for(const item of container.children)item.setAttribute("aria-pressed",String(item.dataset.id===p.id));summary();});container.append(b);}
 if(!list.length)container.append(el("p","Tidak ada nominal yang cocok. Buka katalog lengkap untuk pilihan lain.","muted"));summary();
}
function choose(g){game=g;selected=null;$("nick-target").value="";nickContext="";nickReset();buttons.forEach(([x,b])=>b.setAttribute("aria-pressed",String(x===g)));$("query").value="";$("region").replaceChildren(...g.groups.map(([r])=>{const o=el("option",r);o.value=r;return o;}));$("region").disabled=!fresh||!g.groups.length;$("query").disabled=!fresh;$("sort").disabled=!fresh;$("package-title").textContent="Pilih nominal "+g.name;$("all-game").href=base+"?jenis=game&q="+encodeURIComponent(g.name);render();}
function build(preferred){$("games").replaceChildren();buttons=[];for(const g of games){const b=el("button",undefined,"game "+g.theme);b.type="button";b.dataset.monogram={ml:"ML",ff:"FF",pubg:"PUBG",hok:"HOK",gi:"GI"}[g.theme];b.append(el("strong",g.name),el("small",g.unit));b.addEventListener("click",()=>choose(g));buttons.push([g,b]);$("games").append(b);}choose(games.find(x=>x.name===preferred)||games[0]);}
function validate(data){if(data.fresh!==true||!Array.isArray(data.games)||data.games.length!==5||!Number.isFinite(Date.parse(data.synced_at))||Date.now()-Date.parse(data.synced_at)>8*3600000||Date.parse(data.synced_at)>Date.now()+300000)throw Error("stale");
 const seen=new Set();return meta.map(m=>{const got=data.games.find(g=>g.name===m.name);if(!got||!Array.isArray(got.groups)||got.groups.length>5||!got.groups.length)throw Error("format");
 const g={...m,groups:got.groups};let count=0;for(const pair of g.groups){if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=="string"||pair[0].length>50||typeof pair[1]!=="string"||pair[1].length>20000)throw Error("format");
 for(const p of decode(g,pair[0])){if(seen.has(p.id))throw Error("duplicate");seen.add(p.id);count++;}}
 if(count<1||count>30)throw Error("size");return g;});}
$("region").addEventListener("change",()=>{selected=null;render();});$("query").addEventListener("input",render);$("sort").addEventListener("change",render);build();
async function init(){
 const preference=game?.name;
 try{const r=await fetch(api,{method:"GET",cache:"no-store",signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error("http");const data=await r.json();const ready=validate(data);games=ready;fresh=true;
 $("price-date").textContent="Sinkron terakhir: "+new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(data.synced_at))+" WIB";
 $("error").hidden=true;
 // Open tabs must not keep displaying prices forever.
 const expires=Date.parse(data.synced_at)+8*3600000-Date.now();
 setTimeout(()=>{fresh=false;games=meta.map(m=>({...m,groups:[]}));$("price-date").textContent="Harga perlu diperbarui. Cek katalog resmi.";build(game?.name);},Math.max(0,expires));
 }catch{fresh=false;$("price-date").textContent="Harga belum tersinkronisasi. Gunakan katalog resmi."; $("error").hidden=false;}
 build(preference);
}
init();
})();
