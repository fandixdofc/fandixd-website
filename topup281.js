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
 {name:"Genshin Impact",unit:"Genesis Crystal",theme:"gi"},
 {"name":"Roblox","unit":"Robux","theme":"rb","mono":"RBX","query":"Roblox Via Username","optional":true},
 {"name":"Call of Duty Mobile","unit":"CP","theme":"cod","mono":"COD","optional":true},
 {"name":"Valorant","unit":"VP","theme":"val","mono":"VP","optional":true},
 {"name":"Honkai: Star Rail","unit":"Oneiric Shard","theme":"hsr","mono":"HSR","query":"Honkai Star Rail","optional":true},
 {"name":"eFootball","unit":"Coins","theme":"ef","mono":"EF","optional":true}
];
let games=meta.map(g=>({...g,groups:[]})),game,selected,fresh=false;
let buttons=[];
const nicknameApi="https://oysijcregfbujvdulaid.supabase.co/functions/v1/fandixd-nickname-v2";
let nickContext="",nickRun=0,nickBusy=false,nickSchema=null,nickUnsupported=false;
const targetRe=/^[A-Za-z0-9#._-]{1,64}$/,zoneRe=/^[A-Za-z0-9._-]{1,32}$/;
const nickMessage=(text,state="")=>{const e=$("nick-result");e.textContent=text;e.dataset.state=state;if(state==="warn")window.FDXSfx?.play("warning");};
function resetFields(){
 nickRun++;nickBusy=false;nickSchema=null;nickUnsupported=false;
 for(const id of ["nick-target","nick-target-select","nick-zone","nick-zone-select"])$(id).value="";
 $("nick-fields").hidden=true;$("nick-zone-wrap").hidden=true;
 nickMessage(selected&&fresh?"Siapkan pengecekan untuk nominal ini.":"Pilih nominal untuk mulai pengecekan.");
}
function nickSync(){
 $("nick-panel").hidden=!fresh||!game||!game.groups.length||!!game.optional;
 $("mobile-nick").hidden=!selected||!fresh||!!game?.optional;
 $("summary-nick").hidden=!selected||!fresh||!!game?.optional;
 const context=fresh&&selected?selected.id:"";
 if(context!==nickContext){nickContext=context;resetFields();}
 $("nick-heading").textContent="Cek nickname "+(game?.name||"game");
 $("nick-prepare").hidden=!!nickSchema;
 $("nick-prepare").disabled=!context||nickBusy||nickUnsupported;
 $("nick-check").disabled=!context||!nickSchema||nickBusy;
}
function resetOnInput(){
 nickRun++;nickBusy=false;
 if(nickSchema)nickMessage("Periksa ID dan server, lalu cek nickname.");
 nickSync();
}
for(const id of ["nick-target","nick-target-select","nick-zone","nick-zone-select"])$(id).addEventListener(id.endsWith("select")?"change":"input",resetOnInput);
function validField(f,re){
 return f&&typeof f.label==="string"&&f.label.length>0&&f.label.length<=80&&Array.isArray(f.options)&&f.options.length<=40&&f.options.every(o=>o&&typeof o.value==="string"&&re.test(o.value)&&typeof o.label==="string"&&o.label.length<=80);
}
function validSchema(s){return s&&typeof s.version==="string"&&/^[a-f0-9]{64}$/.test(s.version)&&validField(s.target,targetRe)&&(s.zone===null||validField(s.zone,zoneRe)&&typeof s.zone.required==="boolean");}
function configureField(prefix,field){
 const input=$(prefix),select=$(prefix+"-select"),label=$(prefix+"-label");
 label.textContent=field.label+(field.required===false?" (opsional)":"");
 const hasOptions=field.options.length>0;input.hidden=hasOptions;select.hidden=!hasOptions;
 label.htmlFor=hasOptions?prefix+"-select":prefix;
 input.value="";input.placeholder="Masukkan "+field.label;
 select.replaceChildren();const placeholder=el("option","Pilih "+field.label);placeholder.value="";select.append(placeholder);
 for(const o of field.options){const option=el("option",o.label);option.value=o.value;select.append(option);}
 select.value="";
}
function showSchema(s){nickSchema=s;configureField("nick-target",s.target);$("nick-zone-wrap").hidden=!s.zone;if(s.zone)configureField("nick-zone",s.zone);$("nick-fields").hidden=false;nickSync();}
const valueOf=prefix=>($(prefix).hidden?$(prefix+"-select"):$(prefix)).value.trim();
const isValid=(v,f,re,required)=>(!v&&!required)||(re.test(v)&&(!f.options.length||f.options.some(o=>o.value===v)));
async function nickRequest(body){
 const r=await fetch(nicknameApi,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",signal:AbortSignal.timeout(12000)});
 const data=await r.json();if(!r.ok)throw Error("unavailable");return data;
}
const errors={offline:"Server pengecekan offline. Checkout tetap tersedia.",limited:"Batas pengecekan tercapai. Coba lagi nanti.",busy:"Antrean penuh. Coba beberapa saat lagi.",unavailable:"Layanan cek belum tersedia. Periksa akun di checkout.",invalid_input:"Isian tidak valid. Periksa ID dan server.",not_found:"Akun tidak ditemukan. Periksa ID dan server.",unsupported:"Paket ini tidak mendukung cek nickname melalui API.",changed:"Format paket berubah. Siapkan pengecekan ulang.",expired:"Waktu pengecekan habis. Coba lagi."};
async function runJob(body,still){
 const start=await nickRequest(body);
 if(!still())return null;
 if(start.error)return {state:start.error};
 if(typeof start.id!=="string")throw Error("response");
 const deadline=Date.now()+70000;
 while(Date.now()<deadline&&still()){
  await new Promise(r=>setTimeout(r,4500));if(!still())return null;
  const state=await nickRequest({action:"status",id:start.id});if(!still())return null;
  if(state.state==="queued"||state.state==="running")continue;
  return state;
 }
 return still()?{state:"expired"}:null;
}
$("nick-prepare").addEventListener("click",async()=>{
 if(nickBusy||!selected||!fresh||nickUnsupported)return;
 const variant=selected.id,run=++nickRun;nickBusy=true;nickSync();
 nickMessage("Mengambil format pengecekan paket… tunggu sekitar 15–60 detik.","waiting");
 const still=()=>run===nickRun&&fresh&&selected?.id===variant;
 try{
  const state=await runJob({action:"describe",variant},still);if(!state||!still())return;
  if(state.state==="ready"&&validSchema(state.result)){showSchema(state.result);nickMessage("Masukkan ID akun, lalu cek nickname.");return;}
  if(state.state==="unsupported")nickUnsupported=true;
  nickMessage(errors[state.state]||"Format pengecekan belum tersedia.","warn");
 }catch{if(still())nickMessage("Layanan cek belum tersedia. Checkout tetap dapat digunakan.","warn");}
 finally{if(run===nickRun){nickBusy=false;nickSync();}}
});
$("nick-check").addEventListener("click",async()=>{
 if(nickBusy||!selected||!fresh||!nickSchema)return;
 const variant=selected.id,s=nickSchema,target=valueOf("nick-target"),zone=s.zone?valueOf("nick-zone"):"";
 if(!isValid(target,s.target,targetRe,true)||s.zone&&!isValid(zone,s.zone,zoneRe,s.zone.required)){nickMessage("Periksa ID dan server sesuai format paket.","warn");return;}
 const run=++nickRun;nickBusy=true;nickSync();nickMessage("Memeriksa nickname… tunggu sekitar 15–60 detik.","waiting");
 const still=()=>run===nickRun&&fresh&&selected?.id===variant&&nickSchema===s&&valueOf("nick-target")===target&&(!s.zone||valueOf("nick-zone")===zone);
 try{
  const state=await runJob({action:"start",variant,target,zone:zone||null,version:s.version},still);if(!state||!still())return;
  if(state.state==="ok"&&typeof state.result?.nickname==="string"&&state.result.nickname.length>0&&state.result.nickname.length<=100){nickMessage("Nickname: "+state.result.nickname,"ok");return;}
  if(state.state==="changed"){resetFields();nickMessage(errors.changed,"warn");nickSync();return;}
  nickMessage(errors[state.state]||"Pengecekan tidak selesai. Checkout tetap tersedia.","warn");
 }catch{if(still())nickMessage("Layanan cek belum tersedia. Checkout tetap dapat digunakan.","warn");}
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
 if(!fresh||!game.groups.length){$("count").textContent=fresh?"Paket belum tersinkronisasi. Cek ketersediaan di mitra.":"Harga belum tersedia di website.";const a=el("a","Cek nominal & harga di katalog resmi →","primary");a.href=$("all-game").href;container.append(a);summary();return;}
 const q=$("query").value.trim().toLowerCase(),list=decode(game,$("region").value).filter(p=>p.name.toLowerCase().includes(q)).sort((a,b)=>$("sort").value==="desc"?b.price-a.price:a.price-b.price);
 if(selected&&!list.some(p=>p.id===selected.id))selected=null;
 $("count").textContent=list.length+" pilihan ditampilkan";
 for(const p of list){const b=el("button",undefined,"package");b.type="button";b.dataset.id=p.id;b.setAttribute("aria-pressed",String(selected?.id===p.id));b.append(el("strong",p.name),el("span",money(p.price)));b.addEventListener("click",()=>{selected=p;for(const item of container.children)item.setAttribute("aria-pressed",String(item.dataset.id===p.id));summary();});container.append(b);}
 if(!list.length)container.append(el("p","Tidak ada nominal yang cocok. Buka katalog lengkap untuk pilihan lain.","muted"));summary();
}
function choose(g){game=g;selected=null;nickContext="";resetFields();buttons.forEach(([x,b])=>b.setAttribute("aria-pressed",String(x===g)));$("query").value="";$("region").replaceChildren(...g.groups.map(([r])=>{const o=el("option",r);o.value=r;return o;}));$("region").disabled=!fresh||!g.groups.length;$("query").disabled=!fresh||!g.groups.length;$("sort").disabled=!fresh||!g.groups.length;$("package-title").textContent="Pilih nominal "+g.name;$("all-game").href=base+"?jenis=game&q="+encodeURIComponent(g.query||g.name);render();}
function build(preferred){$("games").replaceChildren();buttons=[];for(const g of games){const b=el("button",undefined,"game "+g.theme);b.type="button";b.dataset.monogram=g.mono||{ml:"ML",ff:"FF",pubg:"PUBG",hok:"HOK",gi:"GI"}[g.theme];if(g.optional)b.classList.add("game-extra");b.append(el("strong",g.name),el("small",g.unit+(g.optional&&fresh&&!g.groups.length?" · Cek mitra":"")));b.addEventListener("click",()=>choose(g));buttons.push([g,b]);$("games").append(b);}choose(games.find(x=>x.name===preferred)||games[0]);window.FDXGAMING64_PUBLIC?.sync(games.map(g=>({name:g.name,unit:g.unit,variants:fresh?g.groups.flatMap(([r])=>decode(g,r)):[]})));}
function validate(data){if(data.fresh!==true||!Array.isArray(data.games)||data.games.length<5||data.games.length>meta.length||!Number.isFinite(Date.parse(data.synced_at))||Date.now()-Date.parse(data.synced_at)>8*3600000||Date.parse(data.synced_at)>Date.now()+300000)throw Error("stale");
 const names=new Set(data.games.map(g=>g?.name));if(names.size!==data.games.length||data.games.some(g=>!meta.some(m=>m.name===g?.name)))throw Error("format");
 const seen=new Set();return meta.map(m=>{const got=data.games.find(g=>g.name===m.name);if(!got&&m.optional)return {...m,groups:[]};if(!got||!Array.isArray(got.groups)||got.groups.length>5||!got.groups.length)throw Error("format");
 const g={...m,groups:got.groups};let count=0;for(const pair of g.groups){if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=="string"||pair[0].length>50||typeof pair[1]!=="string"||pair[1].length>20000)throw Error("format");
 for(const p of decode(g,pair[0])){if(seen.has(p.id))throw Error("duplicate");seen.add(p.id);count++;}}
 if(count<1||count>30)throw Error("size");return g;});}
window.FDXGAMING64_PUBLIC?.mount({chooseGame(name,variant){const g=games.find(x=>x.name===name);if(!g)return;choose(g);if(variant&&fresh){const p=g.groups.flatMap(([r])=>decode(g,r)).find(x=>x.id===variant);if(p){$("region").value=p.region;selected=p;render();}}$("game-title").scrollIntoView({block:"start",behavior:"auto"});}});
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

