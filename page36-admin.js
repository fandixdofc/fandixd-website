"use strict";
window.FDXPAGEADMIN36={mount({rpc,session,denied,onDenied}){
 const P=window.FDXPAGE36,B=window.FDX32,$=id=>document.getElementById("p36-"+id),E=B.element;
 const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>!!a&&!!b&&P.canonical(a)===P.canonical(b);
 let state=null,data=null,list=[],busy=false,epoch=0,loaded=false;
 const dirty=()=>!!state&&!same(data,state.draft),say=s=>{$("notice").textContent=s;};
 function button(t,fn){const b=E("button",t,"secondary");b.type="button";b.onclick=fn;return b;}
 function label(t,n){const x=E("label",undefined,"p36-field");x.append(E("span",t),n);return x;}
 function select(values,val,fn){const n=E("select");for(const [v,t] of Object.entries(values)){const o=E("option",t);o.value=v;n.append(o);}n.value=val;n.onchange=()=>fn(n.value);return n;}
 function input(t,val,max,fn,multi=false){const n=E(multi?"textarea":"input");n.value=val;n.maxLength=max;n.oninput=()=>{fn(n.value);refresh();};return label(t,n);}
 function refresh(){
  const active=!!state&&!busy&&!!session().token,edit=active&&!state.archived,valid=!!data&&P.valid(data);
  $("list").inert=busy;$("create-controls").inert=busy;$("fields").inert=!edit;$("blocks").inert=!edit;
  $("refresh").disabled=busy;$("create").disabled=busy;
  $("save").disabled=!edit||!dirty()||!valid;
  $("publish").disabled=!edit||dirty()||same(state.draft,state.published)||!valid;
  $("restore").disabled=!edit||!state.can_restore;
  $("unpublish").disabled=!edit||!state.published||dirty();
  $("archive").disabled=!edit||dirty();
  $("unarchive").disabled=!active||!state.archived;
  $("add").disabled=!edit||!data||data.blocks.length>=12;
  $("status").textContent=!state?"Pilih halaman atau buat halaman baru.":state.archived?"Halaman diarsipkan. Pulihkan agar dapat diedit.":dirty()?"Perubahan belum disimpan.":same(state.draft,state.published)?"Draft sama dengan versi terbit.":state.published?"Draft tersimpan, belum terbit.":"Halaman belum terbit.";
  $("valid").textContent=data&&!valid?"Periksa judul, nama menu, nomor urut, atau isian blok.":"";
  $("preview").replaceChildren();
  if(data){$("preview").append(E("h2",data.title||"Judul halaman"),E("p",data.description||"","muted"));for(const b of data.blocks){if(b.hidden){$("preview").append(E("p","Blok disembunyikan","muted"));continue;}if(B.valid("promo",[b]))$("preview").append(B.block(b,true));else $("preview").append(E("p","Lengkapi isian blok untuk pratinjau.","muted"));}}
  $("editor").hidden=!state;
 }
 function drawList(){
  $("list").replaceChildren();
  if(!list.length){$("list").append(E("p","Belum ada halaman tambahan.","muted"));return;}
  for(const p of list){if(!P.slugOk(p.slug))continue;const card=E("article",undefined,"p36-listitem"),b=button("Edit",()=>{if(!dirty()||confirm("Buang perubahan halaman yang belum disimpan?"))call("get",p.slug);});
   card.append(E("strong",p.title||p.slug),E("small",p.slug+" · "+(p.archived?"Arsip":p.live?"Terbit":"Draft")),b);$("list").append(card);}
 }
 function move(i,d){if(!data?.blocks[i+d]||busy)return;[data.blocks[i],data.blocks[i+d]]=[data.blocks[i+d],data.blocks[i]];drawBlocks();}
 function drawBlocks(){
  $("blocks").replaceChildren();
  if(!data)return;
  data.blocks.forEach((b,i)=>{
   const card=E("article",undefined,"p36-card"),bar=E("div",undefined,"p36-buttons"),up=button("↑",()=>move(i,-1)),down=button("↓",()=>move(i,1));up.disabled=i===0;down.disabled=i===data.blocks.length-1;
   bar.append(E("strong",B.labels[b.kind]),up,down,button(b.hidden?"Tampilkan":"Sembunyikan",()=>{b.hidden=!b.hidden;drawBlocks();}),button("Hapus blok",()=>{if(confirm("Hapus blok dari draft?")){data.blocks.splice(i,1);drawBlocks();}}));card.append(bar,input("Judul blok",b.title,100,v=>b.title=v),input("Isi blok",b.body,1000,v=>b.body=v,true));
   if(b.kind==="image"){
    const opts=Object.fromEntries(B.assets.map(x=>[x,x.split("/").pop()]));if(!Object.hasOwn(opts,b.image))opts[b.image]="Gambar unggahan";
    card.append(label("Gambar",select(opts,b.image,v=>{b.image=v;refresh();})),button("Pilih dari Media Manager",()=>{const own=epoch,s=session().token;window.FDXMEDIA33.pick(v=>{if(own===epoch&&s===session().token&&data?.blocks.includes(b)&&B.imageUrl(v)){b.image=v;drawBlocks();}});}));
   }
   card.append(label("Tujuan tombol",select(B.links,b.href,v=>{b.href=v;refresh();})),input("Nama tombol",b.cta,50,v=>b.cta=v));
   $("blocks").append(card);
  });refresh();
 }
 function drawEditor(){
  if(!state){refresh();return;}
  $("slug-view").textContent=P.url(state.slug);$("link").href=P.url(state.slug);$("link").hidden=!state.published||state.archived;
  for(const k of ["title","description","menu_label","menu_order"])$(k).value=data[k];$("show_menu").checked=data.show_menu;
  drawBlocks();
 }
 async function listPages(s,own){
  const r=await rpc("fandixd_page36_list",{},s.token);
  if(own!==epoch||s.token!==session().token)return;
  if(!Array.isArray(r)||r.length>60)throw Error("invalid_list");
  list=r;loaded=true;drawList();
 }
 async function loadList(){
  if(busy||!session().token)return;
  const s=session(),own=++epoch;busy=true;refresh();say("Memuat daftar…");
  try{await listPages(s,own);if(own===epoch)say("Daftar halaman dimuat.");}
  catch(e){if(own===epoch){if(denied(e))onDenied(e);else say("Gagal memuat daftar. Periksa koneksi.");}}
  finally{if(own===epoch){busy=false;refresh();}}
 }
 async function call(action,slug=state?.slug,body=data){
  if(busy||!session().token||!P.slugOk(slug))return;
  const s=session(),own=++epoch;busy=true;refresh();say("Memproses…");
  try{
   const r=await rpc("fandixd_page36_admin",{p_slug:slug,p_action:action,p_rev:action==="create"?0:state?.rev??0,p_data:action==="save"||action==="create"?body:{}},s.token);
   if(own!==epoch||s.token!==session().token)return;
   if(!r||r.slug!==slug||!P.valid(r.draft)||(r.published!==null&&!P.valid(r.published))||!Number.isSafeInteger(r.rev)||typeof r.archived!=="boolean")throw Error("invalid_response");
   state=r;data=clone(r.draft);drawEditor();
   if(action==="create"){$("new-title").value="";$("new-slug").value="";delete $("new-slug").dataset.manual;}
   try{await listPages(s,own);}catch{if(own===epoch)say("Pengaturan berhasil, daftar perlu dimuat ulang.");}
   if(own!==epoch||s.token!==session().token)return;
   const success={create:"Halaman dibuat sebagai draft.",save:"Draft tersimpan.",publish:"Halaman diterbitkan. Buka tautan publik untuk melihat.",unpublish:"Halaman dinonaktifkan, konten draft tetap ada.",archive:"Halaman masuk arsip.",unarchive:"Halaman dipulihkan sebagai draft.",restore:"Versi terbit sebelumnya dipulihkan ke draft.",get:"Halaman dimuat."};
   say(success[action]||"Berhasil.");
  }catch(e){if(own!==epoch)return;if(denied(e)){onDenied(e);return;}say(e.code==="23505"?"Alamat halaman sudah digunakan. Pilih slug lain.":e.code==="40001"?"Versi berubah. Muat ulang halaman dari daftar.":e.code==="22023"?"Data tidak valid, halaman diarsipkan, atau batas 60 halaman tercapai.":"Permintaan gagal. Periksa koneksi.");}
  finally{if(own===epoch){busy=false;refresh();}}
 }
 for(const k of ["title","description","menu_label","menu_order"])$(k).addEventListener("input",()=>{if(!data||busy||state.archived)return;data[k]=k==="menu_order"?Number($(k).value):$(k).value;refresh();});
 $("show_menu").onchange=()=>{if(data){data.show_menu=$("show_menu").checked;refresh();}};
 $("add").onclick=()=>{if(!data||data.blocks.length>=12||busy)return;const kind=$("kind").value;if(!Object.hasOwn(B.labels,kind))return;data.blocks.push({id:"custom-"+crypto.randomUUID(),kind,hidden:false,title:"Judul baru",body:"",image:kind==="image"?B.assets[0]:"",href:"",cta:""});drawBlocks();};
 $("new-title").oninput=()=>{if(!$("new-slug").dataset.manual)$("new-slug").value=$("new-title").value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40).replace(/-$/,"");};
 $("new-slug").oninput=()=>{$("new-slug").dataset.manual="1";};
 $("create").onclick=()=>{const title=$("new-title").value.trim(),slug=$("new-slug").value.trim(),d=P.defaults(title);if(!P.slugOk(slug)||!P.valid(d)){say("Isi judul dan alamat 1–40 karakter: huruf kecil, angka, dan tanda hubung.");return;}if(dirty()&&!confirm("Buang perubahan halaman saat ini?"))return;call("create",slug,d);};
 $("refresh").onclick=loadList;
 $("save").onclick=()=>{if(dirty()&&P.valid(data))call("save");};
 $("publish").onclick=()=>{if(!dirty()&&confirm("Terbitkan halaman ke publik?"))call("publish");};
 $("unpublish").onclick=()=>{if(confirm("Nonaktifkan halaman publik dan hilangkan dari menu?"))call("unpublish");};
 $("archive").onclick=()=>{if(confirm("Arsipkan halaman? Halaman publik dan menu akan hilang, draft tetap tersimpan."))call("archive");};
 $("unarchive").onclick=()=>call("unarchive");
 $("restore").onclick=()=>{if(confirm("Ganti draft dengan versi public sebelumnya?"))call("restore");};
 $("reload-page").onclick=()=>{if(state&&(!dirty()||confirm("Buang perubahan lokal?")))call("get",state.slug);};
 document.querySelector('[data-tab="pages"]').addEventListener("click",()=>{if(!loaded)loadList();});
 refresh();
 return {reset(){epoch++;state=null;data=null;list=[];busy=false;loaded=false;$("new-title").value="";$("new-slug").value="";delete $("new-slug").dataset.manual;$("blocks").replaceChildren();$("list").replaceChildren();say("");refresh();}};
}};
