"use strict";
window.FDXSEOADMIN37={mount({rpc,session,denied,onDenied}){
 const $=id=>document.getElementById("s37-"+id),D=window.FDXSEO37,fields=["title","description","share_title","share_description","image","noindex"];
 const pick=d=>Object.fromEntries(fields.map(k=>[k,d[k]]));
 const same=(a,b)=>!!a&&!!b&&fields.every(k=>a[k]===b[k]);
 let original=null,stamp=null,live=null,busy=false,loaded=false,epoch=0;
 function values(){return Object.fromEntries(fields.map(k=>[k,k==="noindex"?$(k).checked:$(k).value]));}
 function fill(d){for(const k of fields)if(k==="noindex")$(k).checked=d[k];else $(k).value=d[k];}
 function valid(d){return d.title.trim().length>0&&d.description.trim().length>0&&["title","description","share_title","share_description"].every(k=>d[k].length<=(k.includes("description")?300:100)&&!/[\x00-\x1f\x7f]/.test(d[k]))&&["assets/brand-logo.webp","assets/brand-banner.webp","assets/brand-character.webp"].includes(d.image);}
 function draw(){const d=values(),a=D[$("path").value];$("url").textContent=a.url;$("preview-title").textContent=d.title;$("preview-description").textContent=d.description;$("preview-share-title").textContent=d.share_title||d.title;$("preview-share-description").textContent=d.share_description||d.description;$("preview-image").src=d.image;
 $("fields").inert=busy||!loaded;$("path").disabled=busy;$("reload").disabled=busy;$("default").disabled=busy||!loaded;$("save").disabled=busy||!loaded||!valid(d)||same(d,original)&&!!stamp;$("publish").disabled=busy||!loaded||!stamp||!same(d,original)||same(d,live)||!valid(d);}
 function say(s){$("status").textContent=s;}
 async function req(method,params,data){const {token,base,key}=session();if(!token)throw Error("session");const headers={apikey:key,Authorization:"Bearer "+token,"Content-Type":"application/json"};if(method==="POST")headers.Prefer="resolution=merge-duplicates,return=representation";const q=new URLSearchParams(params);const r=await fetch(base+"/rest/v1/fandixd_seo37?"+q,{method,headers,body:data?JSON.stringify(data):undefined,cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(12000)});const result=await r.json();if(!r.ok){const e=Error("request");e.status=r.status;e.code=result?.code;throw e;}return result;}
 function error(e){if(denied(e))onDenied(e);else say("Permintaan gagal. Coba muat ulang.");}
 async function run(action){if(busy||!session().token)return;const own=++epoch,path=$("path").value;busy=true;draw();
 try{if(action==="load"){const rows=await req("GET",{path:"eq."+path,select:"*"});if(own!==epoch)return;const draft=rows.find(x=>x.stage==="draft"),pub=rows.find(x=>x.stage==="live");live=pub?pick(pub):null;original=draft?pick(draft):pick(pub||D[path]);stamp=draft?.updated_at||null;fill(original);loaded=true;say(stamp?(same(original,live)?"Metadata terbit.":"Draft tersimpan."):"Menggunakan default HTML.");}
 else if(action==="save"){const data=values();if(!valid(data))return;const [saved]=await req("POST",{on_conflict:"path,stage"},{path,stage:"draft",...data,updated_at:new Date().toISOString()});if(own!==epoch)return;original=pick(saved);stamp=saved.updated_at;say("Draft tersimpan. Belum mengubah metadata publik.");}
 else if(action==="publish"){const result=await rpc("fandixd_seo37_publish",{p_path:path,p_updated_at:stamp});if(own!==epoch)return;if(result!==true){say("Draft berubah. Muat ulang terlebih dahulu.");return;}live={...original};say("Metadata runtime diterbitkan.");}
 }catch(e){if(own===epoch)error(e);}finally{if(own===epoch){busy=false;draw();}}}
 for(const [k,d] of Object.entries(D)){const o=document.createElement("option");o.value=k;o.textContent=d.label;$("path").append(o);}
 for(const k of fields)$(k).addEventListener("input",draw);
 $("path").onchange=()=>{loaded=false;fill(D[$("path").value]);run("load");};
 $("reload").onclick=()=>run("load");$("default").onclick=()=>{fill(D[$("path").value]);draw();};$("save").onclick=()=>run("save");$("publish").onclick=()=>{if(confirm("Terbitkan metadata runtime?"))run("publish");};
 document.querySelector('[data-tab="seo"]').addEventListener("click",()=>{if(!loaded)run("load");});
 fill(D[$("path").value]);draw();
 return {reset(){epoch++;busy=false;loaded=false;original=null;stamp=null;live=null;$("path").value="index.html";fill(D["index.html"]);say("");draw();}};
}};
