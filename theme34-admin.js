"use strict";
window.FDXTHEMEADMIN34={mount({rpc,session,denied,onDenied}){
 const T=window.FDXTHEME34,$=id=>document.getElementById("t34-"+id),clone=x=>({...x});
 let state=null,theme=clone(T.defaults),busy=false,epoch=0;
 const same=(a,b)=>T.canonical(a)===T.canonical(b),dirty=()=>!!state&&!same(theme,state.draft);
 const say=s=>{$("notice").textContent=s;};
 function refresh(){
  const valid=T.valid(theme),enabled=!!state&&!busy&&!!session().token;
  $("save").disabled=!enabled||!dirty()||!valid;
  $("publish").disabled=!enabled||dirty()||same(state.draft,state.published);
  $("restore").disabled=!enabled||!state.can_restore;
  $("reload").disabled=busy;
  $("controls").inert=!enabled;
  $("status").textContent=!state?"Pilih Muat ulang untuk memulai.":dirty()?"Perubahan belum disimpan.":same(state.draft,state.published)?"Draft sama dengan tema terbit.":"Draft tersimpan, belum terbit.";
  $("contrast").textContent=valid?"Kontras aksen: "+T.ratio(theme).toFixed(2)+":1 — lulus.":"Warna belum memenuhi kontras minimum 4,5:1 atau latar terlalu terang. Pilih warna lebih gelap atau aksen lebih terang.";
  $("contrast").classList.toggle("t34-warn",!valid);
  if(valid){T.style($("preview"),theme);$("preview").classList.toggle("t34-original",!theme.enabled);}
  $("preview-note").textContent=theme.enabled?"Pratinjau contoh komponen — bukan halaman penuh.":"Tema asli website akan digunakan; contoh hanya ilustrasi.";
  $("published").textContent=state?("Tema terbit: "+(state.published.enabled?"Tema kustom":"Tema asli")+(state.published_at?" · "+new Date(state.published_at).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB":"")):"";
 }
 function sync(){for(const k of ["bg","surface","accent","font","radius"])$(k).value=theme[k];$("enabled").checked=theme.enabled;refresh();}
 async function call(action){
  if(busy||!session().token)return;
  const s=session(),own=++epoch;busy=true;refresh();say("Memproses…");
  try{
   const r=await rpc("fandixd_theme34_admin",{p_action:action,p_rev:state?.rev??0,p_theme:action==="save"?theme:{}},s.token);
   if(own!==epoch||session().token!==s.token)return;
   if(!r||!T.valid(r.draft)||!T.valid(r.published)||!Number.isSafeInteger(r.rev))throw Error("invalid_response");
   state=r;theme=clone(r.draft);sync();
   say(action==="publish"?"Tema diterbitkan. Refresh halaman publik untuk melihatnya.":action==="restore"?"Tema sebelumnya dimuat sebagai draft. Periksa lalu terbitkan.":action==="save"?"Draft disimpan. Tekan Terbitkan jika siap.":"Pengaturan dimuat.");
  }catch(e){if(own!==epoch)return;if(denied(e)){onDenied(e);return;}say(e.code==="40001"?"Versi berubah dari sesi lain. Muat ulang.":e.code==="PGRST202"?"Database Theme Manager belum dipasang.":"Permintaan gagal. Periksa koneksi atau nilai warna.");}
  finally{if(own===epoch){busy=false;refresh();}}
 }
 for(const k of ["bg","surface","accent","font","radius"])$(k).addEventListener("input",()=>{if(!state||busy)return;theme[k]=$(k).value;theme.enabled=true;$("enabled").checked=true;refresh();});
 $("enabled").addEventListener("change",()=>{theme.enabled=$("enabled").checked;refresh();});
 for(const b of document.querySelectorAll("[data-t34-preset]"))b.addEventListener("click",()=>{if(state&&!busy&&Object.hasOwn(T.presets,b.dataset.t34Preset)){theme=clone(T.presets[b.dataset.t34Preset]);sync();}});
 $("reload").onclick=()=>{if(!dirty()||confirm("Buang perubahan yang belum disimpan?"))call("get");};
 $("save").onclick=()=>{if(dirty()&&T.valid(theme))call("save");};
 $("publish").onclick=()=>{if(state&&!dirty()&&confirm("Terbitkan tema ini ke seluruh halaman publik?"))call("publish");};
 $("restore").onclick=()=>{if(state&&confirm("Pulihkan tema terbit sebelumnya ke draft?"))call("restore");};
 document.querySelector('[data-tab="theme"]').addEventListener("click",()=>{if(!state)call("get");});
 refresh();
 return {reset(){epoch++;state=null;theme=clone(T.defaults);busy=false;say("");sync();}};
}};
