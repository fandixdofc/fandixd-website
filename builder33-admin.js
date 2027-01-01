"use strict";
window.FDXBUILDER32={mount({rpc,session,denied,onDenied}){
 const B=window.FDX32,$=id=>document.getElementById("b32-"+id),E=B.element;
 let page="",rev=0,rows=[],saved=[],published=[],previous=false,busy=false,epoch=0;
 const clone=v=>JSON.parse(JSON.stringify(v)),dirty=()=>JSON.stringify(rows)!==JSON.stringify(saved);
 const say=(s)=>{$("notice").textContent=s;};
 function button(label,fn){const n=E("button",label,"secondary");n.type="button";n.addEventListener("click",fn);return n;}
 function select(values,val,fn){const n=E("select");for(const [v,t] of Object.entries(values)){const o=E("option",t);o.value=v;n.append(o);}n.value=val;n.addEventListener("change",()=>fn(n.value));return n;}
 function field(label,control){const n=E("label",undefined,"b32-field");n.append(E("span",label),control);return n;}
 function input(label,val,max,update,multi=false){const n=E(multi?"textarea":"input");n.value=val;n.maxLength=max;n.addEventListener("input",()=>{update(n.value);refresh();});return field(label,n);}
 function refresh(){
  $("dirty").textContent=!page?"Pilih halaman.":dirty()?"Perubahan belum disimpan.":JSON.stringify(saved)!==JSON.stringify(published)?"Draft tersimpan, belum terbit.":"Draft sama dengan versi terbit.";
  $("save").disabled=!page||busy||!dirty()||!B.valid(page,rows);
  $("publish").disabled=!page||busy||dirty()||JSON.stringify(saved)===JSON.stringify(published);
  $("restore").disabled=!page||busy||!previous;
  $("reset").disabled=!page||busy;
  $("add").disabled=!page||busy||rows.filter(b=>b.kind!=="section").length>=12;
  $("preview").replaceChildren();
  if(page==="index")$("preview").append(E("div","Hero / Beranda · tetap","b32-fixed"));
  for(const b of rows){const n=b.kind==="section"?E("div",B.sections[b.id],"b32-fixed"):B.block(b,true);
   if(b.hidden){n.classList.add("b32-off");n.append(E("small","Disembunyikan"));}$("preview").append(n);}
  $("preview").append(E("div",page==="index"?"Kontak · tetap":"Konten asli tetap tersedia di atas blok","b32-fixed"));
 }
 function render(){
  $("list").replaceChildren();
  rows.forEach((b,i)=>{
   const card=E("article",undefined,"b32-card"),head=E("div",undefined,"b32-controls");
   head.append(E("strong",b.kind==="section"?B.sections[b.id]:B.labels[b.kind]),button("↑",()=>move(i,-1)),button("↓",()=>move(i,1)));
   head.children[1].disabled=i===0;head.children[2].disabled=i===rows.length-1;
   if(b.id!=="services")head.append(button(b.hidden?"Tampilkan":"Sembunyikan",()=>{b.hidden=!b.hidden;render();}));
   if(b.kind!=="section")head.append(button("Hapus",()=>{if(confirm("Hapus blok dari draft?")){rows.splice(i,1);render();}}));
   card.append(head);
   if(b.kind!=="section"){
    card.append(input("Judul",b.title,100,v=>b.title=v),input("Isi",b.body,1000,v=>b.body=v,true));
    if(b.kind==="image"){
     const opts=Object.fromEntries(B.assets.map(x=>[x,x.split("/").pop()]));if(!Object.hasOwn(opts,b.image))opts[b.image]="Gambar unggahan saat ini";
     card.append(field("Gambar",select(opts,b.image,v=>{b.image=v;refresh();})),button("Pilih dari Media Manager",()=>{const own=epoch,access=session().token;window.FDXMEDIA33.pick(v=>{if(own===epoch&&access===session().token&&rows.includes(b)&&B.imageUrl(v)){b.image=v;render();}});}));
    }
    card.append(field("Tujuan tombol",select(B.links,b.href,v=>{b.href=v;refresh();})),input("Teks tombol (jika dipakai)",b.cta,50,v=>b.cta=v));
   }
   $("list").append(card);
  });refresh();
 }
 function move(i,delta){if(busy||!rows[i+delta])return;[rows[i],rows[i+delta]]=[rows[i+delta],rows[i]];render();}
 async function call(action,nextPage=page,layout=rows){
  if(busy||!session().token)return;
  const access=session().token,e=++epoch;busy=true;$("page").disabled=true;$("list").inert=true;refresh();say("Memproses…");
  try{
   const r=await rpc("fandixd_builder32_admin",{p_page:nextPage,p_action:action,p_rev:rev,p_layout:layout},access);
   if(e!==epoch||session().token!==access)return;
   if(!r||!B.valid(nextPage,r.draft)||!B.valid(nextPage,r.published)||!Number.isSafeInteger(r.rev))throw Error("invalid_result");
   page=nextPage;rev=r.rev;rows=clone(r.draft);saved=clone(r.draft);published=clone(r.published);previous=r.can_restore===true;$("page").value=page;
   say(action==="publish"?"Tata letak diterbitkan. Buka website untuk melihat hasil.":action==="restore"?"Versi sebelumnya dipulihkan ke draft. Periksa, lalu terbitkan.":"Data berhasil dimuat/disimpan.");
  }catch(err){if(e!==epoch)return;if(denied(err)){onDenied(err);return;}say(err.code==="PGRST202"?"Database Upgrade 32 belum dipasang. Konten website lama tetap aman.":err.code==="40001"?"Versi berubah di sesi lain. Muat ulang halaman sebelum menyimpan.":"Permintaan gagal. Periksa koneksi atau coba kembali.");$("page").value=page;}
  finally{if(e===epoch){busy=false;$("page").disabled=false;$("list").inert=false;render();}}
 }
 $("page").append(...Object.entries(B.pages).map(([v,t])=>{const o=E("option",t);o.value=v;return o;}));
 $("page").addEventListener("change",()=>{const p=$("page").value;if(!p||busy||(dirty()&&!confirm("Buang perubahan draft lokal?"))){$("page").value=page;return;}call("get",p,[]);});
 $("reload").onclick=()=>{if(page&&(!dirty()||confirm("Buang perubahan lokal?")))call("get",page,[]);};
 $("save").onclick=()=>{if(B.valid(page,rows))call("save");};
 $("publish").onclick=()=>{if(!dirty()&&confirm("Terbitkan tata letak ini ke website publik?"))call("publish");};
 $("restore").onclick=()=>{if(confirm("Ganti draft dengan versi publikasi sebelumnya?"))call("restore");};
 $("reset").onclick=()=>{if(confirm("Kembalikan draft ke tata letak awal?")){rows=B.defaults(page);render();}};
 $("add").onclick=()=>{const kind=$("kind").value;if(!Object.hasOwn(B.labels,kind))return;rows.push({id:"custom-"+crypto.randomUUID(),kind,hidden:false,title:"Judul baru",body:"",image:kind==="image"?B.assets[0]:"",href:"",cta:""});render();};
 refresh();
 return {reset(){epoch++;busy=false;page="";rev=0;rows=[];saved=[];published=[];previous=false;$("page").value="";$("page").disabled=false;$("list").inert=false;say("");render();}};
}};
