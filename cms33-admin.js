window.FDXCMS31 = (() => {
 "use strict";
 const manifest=window.FDX_CMS31_MANIFEST;
 const $=id=>document.getElementById(id);
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;if(cls)n.className=cls;return n;};
 const fmt=v=>v?new Date(v).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB":"Belum pernah";
 function mount({rpc,session,denied,onDenied}){
  let page="",state=null,changes={},busy=false,generation=0;
  const info=$("cms31-info"), fields=$("cms31-fields"), history=$("cms31-history"), picker=$("cms31-page");
  const msg=(s,error=false)=>{info.textContent=s;info.classList.toggle("cms-error",error);};
  for(const [id,p] of Object.entries(manifest.pages)){const o=el("option",p.label);o.value=id;picker.append(o);}
  const equal=(a,b)=>{const ka=Object.keys(a).sort(),kb=Object.keys(b).sort();return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&a[k]===b[k]);};
  const dirty=()=>state&&!equal(changes,state.draft);
  function updateButtons(){
   const enabled=!!state&&!busy&&!!session().token;
   $("cms31-save").disabled=!enabled||!dirty();
   $("cms31-publish").disabled=!enabled||dirty()||equal(state.draft,state.published);
   $("cms31-reload").disabled=busy||!page;
   picker.disabled=busy;
   $("cms31-filter").disabled=busy||!state;
   fields.querySelectorAll("input,textarea,select,button").forEach(n=>n.disabled=busy);
   history.querySelectorAll("button").forEach(n=>n.disabled=busy);
   $("cms31-dirty").textContent=dirty()?"Ada perubahan belum disimpan":state&&!equal(state.draft,state.published)?"Draft tersimpan, belum terbit":state?"Tidak ada draft tertunda":"";
  }
  function setValue(f,v){if(v===f.default)delete changes[f.key];else changes[f.key]=v;updateButtons();}
  function imageUrl(v,s){if(manifest.assets.includes(v))return v;if(/^cms31\/[a-f0-9-]{36}\.jpg$/.test(v))return s.base+"/storage/v1/object/public/fandixd-cms31/"+v.slice(6);return null;}
  function draw(){
   fields.replaceChildren();history.replaceChildren();
   if(!state){updateButtons();return;}
   $("cms31-published").textContent="Terakhir terbit: "+fmt(state.published_at);
   const q=$("cms31-filter").value.trim().toLowerCase();
   let group="";
   for(const f of manifest.pages[page].fields){
    const val=changes[f.key]??f.default;
    if(q&&![f.label,f.group,val].some(x=>x.toLowerCase().includes(q)))continue;
    if(group!==f.group){group=f.group;fields.append(el("h3",group,"cms31-group"));}
    const card=el("article",null,"cms31-field"),label=el("label",f.kind==="image"?f.label:f.label);
    label.htmlFor="cms31-"+f.key;
    const published=state.published[f.key]??f.default;
    card.append(label,el("p","Terbit: "+published,"cms31-original"));
    if(f.kind==="image"){
     const preview=el("img");preview.alt=f.label;preview.loading="lazy";const initial=imageUrl(val,session());if(initial)preview.src=initial;
     const select=el("select"),current=el("option",val.startsWith("cms31/")?"Gambar unggahan saat ini":val);current.value=val;select.append(current);
     for(const src of manifest.assets.filter(x=>x!==val)){const o=el("option",src.split("/")[1]);o.value=src;select.append(o);}
     select.id=label.htmlFor;select.addEventListener("change",()=>{setValue(f,select.value);preview.src=imageUrl(select.value,session());});
     const upload=el("input");upload.type="file";upload.accept="image/jpeg,image/png,image/webp";upload.setAttribute("aria-label","Unggah gambar "+f.label);
     const note=el("p","Unggah JPG, PNG, atau WebP. Gambar dikonversi ke JPEG, maksimum 1 MB. Hanya materi publik.","muted note");
     upload.addEventListener("change",()=>{const file=upload.files?.[0];if(!file)return;uploadFile(f,file);});
     const media=el("button","Pilih dari Media Manager","secondary");media.type="button";media.onclick=()=>{const own=generation,access=session().token;window.FDXMEDIA33.pick(v=>{if(own===generation&&access===session().token&&state&&imageUrl(v,session())){setValue(f,v);draw();}});};
     card.append(preview,select,media,upload,note);
    }else{
     const input=el(f.kind==="link"?"input":"textarea");input.id=label.htmlFor;input.value=val;input.maxLength=f.max;
     if(f.kind==="link"){input.type="url";input.inputMode="url";}else input.rows=val.length>150?4:2;
     const preview=el("p",val,"cms31-preview");
     input.addEventListener("input",()=>{setValue(f,input.value);preview.textContent=input.value;});
     card.append(input,preview);
    }
    const reset=el("button","Kembalikan bawaan","secondary");reset.type="button";reset.addEventListener("click",()=>{delete changes[f.key];draw();});
    card.append(reset);fields.append(card);
   }
   if(!fields.children.length)fields.append(el("p","Tidak ada field yang cocok.","muted"));
   if(Array.isArray(state.history))for(const h of state.history){
    const row=el("div",null,"cms31-history-row"), b=el("button","Pulihkan ke draft","secondary");b.type="button";
    b.addEventListener("click",()=>{if(confirm("Pulihkan konten yang terbit sebelum "+fmt(h.created_at)+" sebagai draft? Draft saat ini akan diganti."))act("restore",{p_page:page,p_history:h.id,p_rev:state.rev},"Versi lama dimuat sebagai draft. Terbitkan jika sudah sesuai.");});
    row.append(el("span","Versi sebelum "+fmt(h.created_at)),b);history.append(row);
   }
   if(!history.children.length)history.append(el("p","Belum ada riwayat publikasi.","muted"));
   updateButtons();
  }
  function reset(){
   generation++;page="";state=null;changes={};busy=false;picker.value="";$("cms31-filter").value="";$("cms31-published").textContent="";$("cms31-view").hidden=true;fields.replaceChildren();history.replaceChildren();msg("Pilih halaman untuk mulai mengedit.");updateButtons();
  }
  function error(e){if(denied(e)){onDenied(e);return;}msg(e?.code==="40001"?"Versi sudah berubah dari perangkat lain. Muat ulang halaman sebelum menyimpan.":e?.code==="22023"?"Isi belum valid. Periksa field kosong, panjang, atau alamat gambar/tautan.":"Tidak berhasil. Periksa koneksi dan pastikan SQL Upgrade 31 sudah terpasang.",true);}
  async function act(kind,args,success){
   if(busy||!session().token)return;
   const own=++generation,auth=session().token;busy=true;updateButtons();msg("Memproses...");
   try{
    const data=await rpc("fandixd_cms31_"+kind,args,auth);
    if(own!==generation||auth!==session().token)return;
    if(!data||typeof data.rev!=="number"||!data.draft||!data.published)throw Error("invalid_response");
    state=data;changes={...data.draft};draw();msg(success);
   }catch(e){if(own===generation&&auth===session().token)error(e);}
   finally{if(own===generation){busy=false;updateButtons();}}
  }
  async function uploadFile(f,file){
   if(busy||!state||!session().token)return;
   if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12000000){msg("Pilih gambar JPG, PNG, atau WebP maksimum 12 MB.",true);return;}
   if(!confirm("Gambar akan diunggah ke penyimpanan publik. Pastikan tidak berisi data pribadi atau materi tanpa izin."))return;
   const own=++generation,s=session();busy=true;updateButtons();msg("Mengompres dan mengunggah gambar...");
   let objectUrl="";
   try{
    objectUrl=URL.createObjectURL(file);const img=new Image();img.src=objectUrl;await img.decode();
    if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>50000000)throw Error("image_size");
    const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.85));
    if(!blob||blob.type!=="image/jpeg"||blob.size>1048576)throw Error("image_size");
    if(own!==generation||s.token!==session().token)return;
    const filename=crypto.randomUUID()+".jpg";
    const r=await fetch(s.base+"/storage/v1/object/fandixd-cms31/"+filename,{method:"POST",headers:{apikey:s.key,Authorization:"Bearer "+s.token,"Content-Type":"image/jpeg","x-upsert":"false"},body:blob,credentials:"omit",redirect:"error",signal:AbortSignal.timeout(30000)});
    if(own!==generation||s.token!==session().token)return;
    if(!r.ok){const e=Error("upload");e.status=r.status;throw e;}
    setValue(f,"cms31/"+filename);draw();msg("Gambar diunggah. Simpan draft lalu terbitkan untuk mengganti gambar di website.");
   }catch(e){if(own===generation&&s.token===session().token){if(denied(e))onDenied(e);else msg("Unggah gagal. Coba gambar lebih kecil atau periksa akses penyimpanan.",true);}}
   finally{if(objectUrl)URL.revokeObjectURL(objectUrl);if(own===generation){busy=false;updateButtons();}}
  }
  picker.addEventListener("change",()=>{
   const next=picker.value;if(dirty()&&!confirm("Buang perubahan yang belum disimpan?")){picker.value=page;return;}
   page=next;state=null;changes={};$("cms31-filter").value="";$("cms31-published").textContent="";draw();
   $("cms31-view").hidden=!page;if(page){$("cms31-view").href=manifest.pages[page].file;act("admin_get",{p_page:page},"Konten dimuat.");}
  });
  $("cms31-filter").addEventListener("input",draw);
  $("cms31-reload").addEventListener("click",()=>{if(dirty()&&!confirm("Buang perubahan yang belum disimpan?"))return;act("admin_get",{p_page:page},"Konten dimuat ulang.");});
  $("cms31-save").addEventListener("click",()=>{if(dirty())act("save",{p_page:page,p_values:changes,p_rev:state.rev},"Draft tersimpan. Periksa lalu tekan Terbitkan.");});
  $("cms31-publish").addEventListener("click",()=>{if(state&&!dirty()&&!equal(state.draft,state.published)&&confirm("Terbitkan draft halaman "+manifest.pages[page].label+" untuk semua pengunjung?"))act("publish",{p_page:page,p_rev:state.rev},"Konten diterbitkan. Buka atau refresh halaman publik.");});
  reset();
  return {reset};
 }
 return {mount};
})();
