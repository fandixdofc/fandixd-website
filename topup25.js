"use strict";
(() => {
const $=id=>document.getElementById(id);
const base="https://omnisaku.com/toko/fandixd";
const money=n=>"Rp"+n.toLocaleString("id-ID");
const decode=(g,region)=>g.groups.filter(([r])=>r===region).flatMap(([r,table])=>table.split("\n").map(row=>{const [id,name,raw]=row.split("|");const price=Number(raw);if(!/^\d+$/.test(id)||!name||!Number.isSafeInteger(price)||price<1)throw Error("catalog");return{id,name,price,region:r};}));
let game,selected;const buttons=[];
function element(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;}
function summary(){const c=$("checkout");$("sum-game").textContent=game?.name||"—";$("sum-region").textContent=$("region").value||"—";$("sum-name").textContent=selected?.name||"Pilih nominal";$("sum-price").textContent=selected?money(selected.price):"—";c.classList.toggle("disabled",!selected);c.setAttribute("aria-disabled",String(!selected));$("mobile-bar").hidden=!selected;if(selected){c.href=base+"/beli/"+selected.id;$("mobile-checkout").href=c.href;$("mobile-price").textContent=money(selected.price);}else{c.removeAttribute("href");$("mobile-checkout").removeAttribute("href");}}
function render(){
const list=decode(game,$("region").value),q=$("query").value.trim().toLowerCase();const visible=list.filter(p=>p.name.toLowerCase().includes(q)).sort((a,b)=>$("sort").value==="desc"?b.price-a.price:a.price-b.price);
if(selected&&!visible.some(p=>p.id===selected.id))selected=null;
$("count").textContent=visible.length+" pilihan ditampilkan";
$("packages").replaceChildren();
visible.forEach(p=>{const b=element("button",undefined,"package");b.type="button";b.dataset.id=p.id;b.setAttribute("aria-pressed",String(selected?.id===p.id));b.append(element("strong",p.name),element("span",money(p.price)));b.addEventListener("click",()=>{selected=p;for(const item of $("packages").children)item.setAttribute("aria-pressed",String(item.dataset.id===p.id));summary();});$("packages").append(b);});
if(!visible.length)$("packages").append(element("p","Tidak ada nominal yang cocok. Coba kata pencarian lain.","muted"));
summary();
}
function choose(g){game=g;selected=null;buttons.forEach(([item,b])=>b.setAttribute("aria-pressed",String(item===g)));$("query").value="";$("region").replaceChildren(...g.groups.map(([r])=>{const el=element("option",r);el.value=r;return el;}));$("package-title").textContent="Pilih nominal "+g.name;$("all-game").href=base+"?jenis=game&q="+encodeURIComponent(g.name);render();}
try {
const {checked,games}=FANDIXD_CATALOG;
const date=new Date(checked+"T00:00:00+07:00");if(!Number.isFinite(date.valueOf()))throw Error("date");
$("price-date").textContent="Harga referensi • diperiksa "+new Intl.DateTimeFormat("id-ID",{day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Jakarta"}).format(date);
for(const g of games){const b=element("button",undefined,"game "+g.theme);b.type="button";b.dataset.monogram={ml:"ML",ff:"FF",pubg:"PUBG",hok:"HOK",gi:"GI"}[g.theme];b.append(element("strong",g.name),element("small",g.unit));b.addEventListener("click",()=>choose(g));buttons.push([g,b]);$("games").append(b);}
$("region").addEventListener("change",()=>{selected=null;render();});$("query").addEventListener("input",render);$("sort").addEventListener("change",render);choose(games[0]);
} catch { $("error").hidden=false; $("checkout").removeAttribute("href");$("checkout").setAttribute("aria-disabled","true");$("checkout").classList.add("disabled"); }
})();
