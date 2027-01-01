"use strict";
window.FDXMEDIA33=(()=>{
 const E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 const uploaded=/^cms31\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.jpg$/;
 let picker=()=>{};
 function mount({rpc,session,denied,onDenied}){
  const assets=window.FDX_CMS31_MANIFEST.assets;
  const dialog=document.getElementById("m33-dialog"),root=document.getElementById("m33-root"),pickroot=document.getElementById("m33-picker");
  function url(v){return assets.includes(v)?v:uploaded.test(v)?session().base+"/storage/v1/object/public/fandixd-cms31/"+v.slice(6):null;}
  const button=(label,fn)=>{const b=E("button",label,"secondary");b.type="button";b.onclick=fn;return b;};
  let choose=null;
  function makeView(container,picking){
   const controls=E("div",null,"m33-controls"), search=E("input"), mode=E("select"), status=E("p",null,"muted"), list=E("div",null,"m33-grid"), nav=E("div",null,"m33-controls");
   search.type="search";search.placeholder="Cari nama gambar";search.maxLength=100;search.setAttribute("aria-label","Cari gambar");
   for(const [v,l] of [["uploaded","Unggahan aktif"],["static","Aset bawaan"],...(!picking?[["archive","Arsip"]]:[])]){const a=E("option",l);a.value=v;mode.append(a);}
   mode.setAttribute("aria-label","Jenis aset");
   status.setAttribute("role","status");status.setAttribute("aria-live","polite");
   let offset=0,epoch=0,busy=false,more=false,active=false;
   const loadBtn=button("Cari / muat ulang",()=>{offset=0;load();});
   const prev=button("Sebelumnya",()=>{offset=Math.max(0,offset-40);load();}),next=button("Berikutnya",()=>{offset+=40;load();});
   controls.append(search,mode,loadBtn);nav.append(prev,next);container.append(controls,status,list,nav);
   if(!picking){
    const up=E("input");up.type="file";up.accept="image/jpeg,image/png,image/webp";up.id="m33-upload";const name=E("label","Unggah gambar publik");name.htmlFor=up.id;
    const form=E("div",null,"m33-upload");form.append(name,up,E("p","JPG, PNG atau WebP; dikonversi ke JPEG maksimal 1 MB. Jangan unggah data pribadi.","muted"));container.prepend(form);
    up.onchange=async()=>{
     const file=up.files?.[0];up.value="";if(!file||busy||!session().token)return;
     if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12000000){status.textContent="Pilih JPG, PNG atau WebP maksimal 12 MB.";return;}
     if(!confirm("Unggah sebagai gambar publik? Pastikan Anda berhak menggunakan gambar ini."))return;
     const s=session(),id=++epoch;busy=true;buttons();status.textContent="Mengompres dan mengunggah…";let objectUrl="";
     try{
      objectUrl=URL.createObjectURL(file);const img=new Image();img.src=objectUrl;await img.decode();
      if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>50000000)throw Error("size");
      const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
      const blob=await new Promise(resolve=>c.toBlob(resolve,"image/jpeg",.85));if(!blob||blob.type!=="image/jpeg"||blob.size>1048576)throw Error("size");
      if(id!==epoch||s.token!==session().token)return;
      const res=await fetch(s.base+"/storage/v1/object/fandixd-cms31/"+crypto.randomUUID()+".jpg",{method:"POST",headers:{apikey:s.key,Authorization:"Bearer "+s.token,"Content-Type":"image/jpeg","x-upsert":"false"},body:blob,credentials:"omit",redirect:"error",signal:AbortSignal.timeout(30000)});
      if(id!==epoch||s.token!==session().token)return;
      if(!res.ok){const err=Error("upload");err.status=res.status;throw err;}
      busy=false;mode.value="uploaded";search.value="";offset=0;await load();
     }catch(e){if(id===epoch&&s.token===session().token){if(denied(e))onDenied(e);else status.textContent="Unggah gagal. Coba gambar lebih kecil atau periksa koneksi.";}}
     finally{if(objectUrl)URL.revokeObjectURL(objectUrl);if(id===epoch){busy=false;buttons();}}
    };
   }
   function buttons(){search.disabled=mode.disabled=loadBtn.disabled=busy;prev.disabled=busy||offset===0;next.disabled=busy||!more;list.inert=busy;if(!picking)document.getElementById("m33-upload").disabled=busy;}
   function card(v,label,archived=false,filename=null){
    const item=E("article",null,"m33-item"), im=E("img");im.src=url(v);im.alt=label||"Gambar FANDIXD";im.loading="lazy";
    item.append(im,E("strong",label||"Tanpa nama"),E("small",filename||v.split("/").pop()));
    if(picking){item.append(button("Pilih gambar",()=>{if(!choose||busy||!session().token)return;const fn=choose;choose=null;dialog.close();fn(v); }));}
    else{
     const a=E("a","Buka gambar","action-link");a.href=url(v);a.target="_blank";a.rel="noopener noreferrer";item.append(a);
     item.append(button("Salin referensi",async()=>{try{await navigator.clipboard.writeText(v);status.textContent="Referensi disalin.";}catch{status.textContent=v;}}));
     if(filename){const input=E("input");input.value=label;input.maxLength=100;input.placeholder="Nama gambar";input.setAttribute("aria-label","Nama gambar");item.append(input,button("Simpan nama",()=>update(filename,input.value,archived)),button(archived?"Pulihkan":"Arsipkan",()=>{if(confirm(archived?"Pulihkan gambar ke galeri?":"Arsipkan? Gambar yang sudah digunakan di website tetap tampil."))update(filename,input.value,!archived);}));}
    }
    list.append(item);
   }
   async function update(f,label,archived){
    if(busy||!session().token)return;const s=session(),id=++epoch;busy=true;buttons();status.textContent="Menyimpan…";
    try{if(await rpc("fandixd_media33_update",{p_filename:f,p_label:label,p_archived:archived},s.token)!==true)throw Error("invalid_response");
     if(id!==epoch||s.token!==session().token)return;busy=false;offset=0;await load();
    }catch(e){if(id===epoch&&s.token===session().token){if(denied(e))onDenied(e);else status.textContent="Gagal menyimpan. Coba kembali.";}}
    finally{if(id===epoch){busy=false;buttons();}}
   }
   async function load(){
    if(busy||!session().token)return;active=true;const s=session(),id=++epoch, q=search.value.trim(),m=mode.value;
    busy=true;more=false;list.replaceChildren();buttons();status.textContent="Memuat gambar…";
    try{
     if(m==="static"){const rows=assets.filter(x=>x.toLowerCase().includes(q.toLowerCase()));for(const v of rows)card(v,v.split("/").pop());status.textContent=rows.length+" aset bawaan.";return;}
     const rows=await rpc("fandixd_media33_list",{p_query:q,p_archived:m==="archive",p_offset:offset},s.token);
     if(id!==epoch||s.token!==session().token)return;if(!Array.isArray(rows))throw Error("invalid_response");
     more=rows.length>40;for(const r of rows.slice(0,40)){const v="cms31/"+r.filename;if(uploaded.test(v))card(v,String(r.label||""),r.archived===true,r.filename);}
     status.textContent=rows.length?"Menampilkan "+(offset+1)+"–"+(offset+Math.min(rows.length,40))+".":"Tidak ada gambar.";
    }catch(e){if(id===epoch&&s.token===session().token){if(denied(e))onDenied(e);else status.textContent="Gagal memuat. Pastikan SQL Upgrade 33 sudah dipasang.";}}
    finally{if(id===epoch){busy=false;buttons();}}
   }
   search.onkeydown=e=>{if(e.key==="Enter"){offset=0;load();}};
   mode.onchange=()=>{offset=0;load();};
   function reset(){epoch++;active=false;busy=false;offset=0;more=false;search.value="";mode.value="uploaded";list.replaceChildren();status.textContent="";buttons();}
   buttons();return {load,reset,open:()=>{if(!active)load();}};
  }
  const manager=makeView(root,false),pv=makeView(pickroot,true);
  document.querySelector('[data-tab="media"]').addEventListener("click",manager.open);
  dialog.addEventListener("close",()=>{choose=null;pv.reset();});
  document.getElementById("m33-close").onclick=()=>dialog.close();
  picker=fn=>{if(!session().token||dialog.open)return;choose=fn;pv.reset();dialog.showModal();pv.load();};
  return {reset(){choose=null;if(dialog.open)dialog.close();manager.reset();pv.reset();}};
 }
 return {mount,pick:fn=>picker(fn)};
})();
