"use strict";
window.FDXNAVADMIN35={mount({rpc,session,denied,onDenied}){
 const N=window.FDXNAV35,$=id=>document.getElementById("n35-"+id),E=(tag,t,c)=>{const e=document.createElement(tag);if(t!=null)e.textContent=t;if(c)e.className=c;return e;};
 const clone=x=>x.map(v=>({...v}));
 let state=null,rows=N.defaults(),busy=false,epoch=0,labels={},builderHidden=new Set();
 const dirty=()=>!!state&&!N.equal(rows,state.draft);
 const say=s=>{$("notice").textContent=s;};
 function button(t,fn,title){const b=E("button",t,"secondary");b.type="button";b.onclick=fn;if(title)b.setAttribute("aria-label",title);return b;}
 function visibleLabel(r){const m=N.byId.get(r.id);return r.label||labels[m.cms]||m.name;}
 function refresh(){
  const enabled=!!state&&!busy&&!!session().token;
  $("save").disabled=!enabled||!dirty()||!N.valid(rows);
  $("publish").disabled=!enabled||dirty()||N.equal(state.draft,state.published);
  $("restore").disabled=!enabled||!state.can_restore;
  $("reset").disabled=!enabled;$("reload").disabled=busy;
  $("list").inert=!enabled;
  $("status").textContent=!state?"Muat pengaturan menu terlebih dahulu.":dirty()?"Perubahan belum disimpan.":N.equal(state.draft,state.published)?"Draft sama dengan menu terbit.":"Draft tersimpan, belum terbit.";
  $("published").textContent=state&&state.published_at?"Terakhir terbit: "+new Date(state.published_at).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+" WIB":"";
  $("preview").replaceChildren();
  for(const r of rows)if(!r.hidden&&!builderHidden.has(r.id))$("preview").append(E("span",visibleLabel(r),r.id==="topup"?"n35-game":""));
  $("count").textContent=rows.filter(r=>!r.hidden&&!builderHidden.has(r.id)).length+" dari "+rows.length+" menu ditampilkan";
 }
 function move(i,to){if(!state||busy||!Number.isInteger(to)||to<0||to>=rows.length||i===to)return;const [r]=rows.splice(i,1);rows.splice(to,0,r);draw();}
 function draw(){
  $("list").replaceChildren();
  rows.forEach((r,i)=>{
   const m=N.byId.get(r.id),card=E("article",null,"n35-card"),head=E("div",null,"n35-head"),name=E("strong",(i+1)+". "+m.name);
   const badge=E("span",m.required?"Wajib":r.hidden?"Tersembunyi":builderHidden.has(r.id)?"Tersembunyi (Builder)":"Tampil","n35-badge");
   head.append(name,badge);card.append(head,E("p",m.href.startsWith("https:")?"Kontak WhatsApp (tetap)":m.href,"n35-url"));
   const lab=E("label","Nama menu (kosong = nama dari CMS)"),input=E("input");input.type="text";input.maxLength=40;input.value=r.label;input.placeholder=labels[m.cms]||m.name;input.setAttribute("aria-label","Nama menu "+m.name);lab.append(input);
   input.addEventListener("input",()=>{r.label=input.value.trim();refresh();});card.append(lab);
   const actions=E("div",null,"n35-actions"),up=button("↑",()=>move(i,i-1),"Naikkan "+m.name),down=button("↓",()=>move(i,i+1),"Turunkan "+m.name),pos=E("select");up.disabled=i===0;down.disabled=i===rows.length-1;
   pos.setAttribute("aria-label","Pindahkan "+m.name+" ke posisi");for(let j=0;j<rows.length;j++){const op=E("option","Posisi "+(j+1));op.value=j;pos.append(op);}pos.value=i;pos.onchange=()=>move(i,Number(pos.value));
   actions.append(up,down,pos);
   if(!m.required)actions.append(button(r.hidden?"Tampilkan":"Sembunyikan",()=>{r.hidden=!r.hidden;draw();}));
   card.append(actions);$("list").append(card);
  });refresh();
 }
 async function call(action){
  if(busy||!session().token)return;
  const s=session(),own=++epoch;busy=true;refresh();say("Memproses…");
  try{
   const r=await rpc("fandixd_nav35_admin",{p_action:action,p_rev:state?.rev??0,p_layout:action==="save"?rows:[]},s.token);
   if(own!==epoch||session().token!==s.token)return;
   if(!r||!N.valid(r.draft)||!N.valid(r.published)||!Number.isSafeInteger(r.rev))throw Error("invalid_response");
   state=r;rows=clone(r.draft);
   if(action==="get"){
    const [cms,builder]=await Promise.allSettled([rpc("fandixd_cms31_public",{p_page:"index"},s.token),rpc("fandixd_builder32_public",{p_page:"index"},s.token)]);
    if(own!==epoch||s.token!==session().token)return;
    labels={};for(const m of N.registry){const v=cms.status==="fulfilled"?cms.value?.values?.[m.cms]:null;if(typeof v==="string"&&v.trim()&&v.length<=100)labels[m.cms]=v;}
    builderHidden=new Set(builder.status==="fulfilled"&&Array.isArray(builder.value)?builder.value.filter(x=>x.kind==="section"&&x.hidden===true&&["about","gallery"].includes(x.id)).map(x=>x.id):[]);
   }
   if(own!==epoch||s.token!==session().token)return;
   draw();say(action==="publish"?"Menu diterbitkan. Refresh beranda untuk melihat hasil.":action==="restore"?"Versi menu sebelumnya dimuat sebagai draft.":action==="save"?"Draft tersimpan. Terbitkan jika sudah sesuai.":"Menu dimuat.");
  }catch(e){if(own!==epoch)return;if(denied(e)){onDenied(e);return;}say(e.code==="40001"?"Versi sudah berubah. Muat ulang sebelum menyimpan.":e.code==="PGRST202"?"Database Navigation Manager belum dipasang.":"Permintaan gagal. Periksa koneksi.");}
  finally{if(own===epoch){busy=false;refresh();}}
 }
 $("reload").onclick=()=>{if(!dirty()||confirm("Buang perubahan yang belum disimpan?"))call("get");};
 $("reset").onclick=()=>{if(state&&confirm("Kembalikan urutan dan nama menu bawaan ke draft?")){rows=N.defaults();draw();}};
 $("save").onclick=()=>{if(dirty()&&N.valid(rows))call("save");};
 $("publish").onclick=()=>{if(state&&!dirty()&&confirm("Terbitkan menu baru ke beranda FANDIXD?"))call("publish");};
 $("restore").onclick=()=>{if(state&&confirm("Pulihkan menu terbit sebelumnya ke draft?"))call("restore");};
 document.querySelector('[data-tab="navigation"]').addEventListener("click",()=>{if(!state)call("get");});
 draw();return {reset(){epoch++;state=null;rows=N.defaults();labels={};builderHidden=new Set();busy=false;say("");draw();}};
}};
