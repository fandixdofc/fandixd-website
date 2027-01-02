"use strict";
window.FDXCHAT50=(()=>{
 const states={open:"Terbuka",resolved:"Selesai"};
 const int=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
 const uuid=s=>typeof s==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
 const date=s=>typeof s==="string"&&Number.isFinite(Date.parse(s));
 const txt=(s,min,max)=>typeof s==="string"&&Array.from(s.trim()).length>=min&&Array.from(s.trim()).length<=max;
 const stamp=s=>new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(s))+" WIB";
 const E=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined&&value!==null)n.textContent=String(value);if(cls)n.className=cls;return n;};
 const denied=e=>e?.status===401||e?.status===403||e?.code==="42501"||e?.code==="PGRST301";
 const goodThread=r=>r&&uuid(r.id)&&Object.hasOwn(states,r.state)&&txt(r.display_name,1,120)&&date(r.updated_at)&&int(r.last_id,1)&&int(r.unread)&&typeof r.preview==="string"&&Array.from(r.preview).length<=160;
 const goodMessage=r=>r&&int(r.id,1)&&["member","admin"].includes(r.sender_role)&&txt(r.body,1,2000)&&date(r.created_at);
 function mount({scope,rpc,session,onDenied}){
  const admin=scope==="admin",prefix=admin?"ca50":"cm50",$=id=>document.getElementById(prefix+"-"+id);
  let epoch=0,timer=null,busy=false,ready=false,loadedInbox=false,unread=0,selected=null,thread=null,before=null,older=null,hasOlder=false,offset=0,moreInbox=false,tick=0,inboxSignature="",messageSignature="",pending=null;
  const active=()=>!document.hidden&&(admin?!$("panel").hidden&&!!selected:$("dialog").open);
  function access(){const s=session();if(!s.token)return null;if(s.until&&Date.now()>=s.until){reset();onDenied({status:401});return null;}return s.token;}
  const alive=(own,t)=>own===epoch&&session().token===t;
  function badge(){
   $("badge").hidden=!loadedInbox||unread===0;$("badge").textContent=loadedInbox?String(unread):"";
   $("open").setAttribute("aria-label",loadedInbox?"Live Chat: "+unread+" pesan belum dibaca":"Live Chat");
   if(admin)$("count").textContent=loadedInbox?String(unread):"—";
  }
  function canSend(){return ready&&(!admin||(thread&&thread.state==="open"));}
  function controls(){
   badge();$("reload").disabled=busy;$("send").disabled=busy||!canSend();$("body").disabled=!canSend();
   $("older").hidden=!hasOlder;$("older").disabled=busy||!ready;$("latest").hidden=before===null;$("latest").disabled=busy;
   $("read").hidden=!thread||thread.unread===0||before!==null;$("read").disabled=busy||!ready;
   if(admin){$("filter").disabled=busy;$("inbox-reload").disabled=busy;$("inbox-prev").hidden=offset===0;$("inbox-prev").disabled=busy;$("inbox-next").hidden=!moreInbox;$("inbox-next").disabled=busy;$("resolve").hidden=!thread||thread.state!=="open";$("resolve").disabled=busy||!ready;
    for(const b of $("threads").querySelectorAll("button"))b.disabled=busy;}
  }
  function clearThread(){
   selected=null;thread=null;ready=false;before=older=null;hasOlder=false;pending=null;messageSignature="";
   $("messages").replaceChildren();$("body").value="";$("title").textContent=admin?"Pilih percakapan":"FANDIXD Support";$("state").textContent="";$("message").textContent="";
   if(admin)$("chat").hidden=true;controls();
  }
  function reset(){
   epoch++;if(timer!==null){clearInterval(timer);timer=null;}busy=loadedInbox=moreInbox=false;unread=offset=tick=0;inboxSignature="";clearThread();
   if(admin){$("filter").value="all";$("threads").replaceChildren();$("inbox-message").textContent="";}
   else if($("dialog").open)$("dialog").close();
   controls();
  }
  function nearBottom(){const e=$("messages");return e.scrollHeight-e.scrollTop-e.clientHeight<65;}
  function renderThread(d,cursor){
   if(d===null){if(admin)throw Error("thread_missing");thread=null;selected=null;ready=true;before=older=null;hasOlder=false;messageSignature="";$("messages").replaceChildren(E("p","Belum ada percakapan. Kirim pesan pertama untuk menghubungi admin.","c50-empty"));$("state").textContent="Belum dimulai";$("title").textContent="FANDIXD Support";return false;}
   if(!goodThread(d?.thread)||!Array.isArray(d.rows)||d.rows.length>51||(selected&&selected!==d.thread.id))throw Error("invalid_thread");
   const values=d.rows.slice(0,50);if(!values.length||(cursor===null&&values[0].id!==d.thread.last_id)||values.some((r,i)=>!goodMessage(r)||(i>0&&r.id>=values[i-1].id)||(cursor!==null&&r.id>=cursor)||r.id>d.thread.last_id))throw Error("invalid_messages");
   const bottom=messageSignature===""||nearBottom(),priorBefore=before;
   thread=d.thread;selected=thread.id;ready=true;before=cursor;older=values.at(-1)?.id??null;hasOlder=d.rows.length===51;
   $("title").textContent=admin?thread.display_name+" · "+thread.id.slice(-8):"FANDIXD Support";
   $("state").textContent=states[thread.state]+(thread.state==="resolved"&&!admin?" — kirim pesan baru untuk membuka kembali":"");
   const sig=values.map(r=>r.id).join(",");
   if(sig!==messageSignature){
    const cards=[...values].reverse().map(r=>{const card=E("article",null,"c50-message");card.dataset.mine=String(r.sender_role===scope);card.append(E("div",r.sender_role==="admin"?"Admin FANDIXD":admin?"Pelanggan":"Anda","c50-sender"),E("p",r.body,"c50-text"),E("small",stamp(r.created_at),"c50-time"));return card;});
    $("messages").replaceChildren(...cards);messageSignature=sig;
    if(cursor===null&&(bottom||priorBefore!==null))$("messages").scrollTop=$("messages").scrollHeight;
    else if(cursor!==null)$("messages").scrollTop=0;
   }
   return cursor===null&&(bottom||priorBefore!==null);
  }
  function renderInbox(d){
   if(!d||!int(d.unread_total)||!Array.isArray(d.rows)||d.rows.length>21||d.rows.some(r=>!goodThread(r)))throw Error("invalid_inbox");
   loadedInbox=true;unread=d.unread_total;
   if(!admin)return;
   moreInbox=d.rows.length===21;const rows=d.rows.slice(0,20),sig=JSON.stringify(rows)+":"+(selected||"");
   if(sig!==inboxSignature){
    const cards=rows.map(r=>{const b=E("button",null,"c50-thread secondary");b.type="button";b.setAttribute("aria-pressed",String(selected===r.id));
     const top=E("span",null,"c50-thread-top");top.append(E("strong",r.display_name),E("small",states[r.state]));b.append(top,E("span",r.preview,"c50-preview"),E("small",stamp(r.updated_at)+" · "+r.id.slice(-8),"c50-time"));if(r.unread)b.append(E("span",r.unread+" belum dibaca","c50-new"));
     b.addEventListener("click",()=>selectThread(r.id));return b;});
    $("threads").replaceChildren(...cards);inboxSignature=sig;
   }
   $("inbox-message").textContent=rows.length?"Menampilkan "+(offset+1)+"–"+(offset+rows.length)+" percakapan.":"Belum ada percakapan pada filter ini.";
  }
  async function fetchInbox(own,t){
   const d=await rpc("inbox",{p_scope:scope,p_state:admin?$("filter").value:"all",p_offset:admin?offset:0},t);if(alive(own,t))renderInbox(d);
  }
  async function fetchView(own,t,cursor=before,autoRead=true){
   const id=selected,d=await rpc("view",{p_scope:scope,p_thread:id,p_before:cursor},t);
   if(!alive(own,t)||!active()||selected!==id)return;
   const atBottom=renderThread(d,cursor);
   if(!admin){loadedInbox=true;unread=thread?.unread||0;}
   if(autoRead&&atBottom&&thread?.unread>0&&active()){
    try{const ok=await rpc("read",{p_scope:scope,p_thread:thread.id,p_through:thread.last_id},t);
     if(alive(own,t)&&active()&&ok===true){if(!admin)unread=0;thread.unread=0;if(admin)await fetchInbox(own,t);}}
    catch(e){if(denied(e))throw e;/* Keep unread counter until a retry. */}
   }
  }
  async function run(job,where="message",notice=""){
   const t=access();if(!t||busy)return;
   const own=++epoch;busy=true;controls();if(notice)$(where).textContent=notice;
   try{await job(own,t);}
   catch(e){if(alive(own,t)){if(denied(e)){reset();onDenied(e);return;}
    if(where==="inbox-message"){loadedInbox=false;inboxSignature="";$("threads").replaceChildren();}else{ready=false;}
    $(where).textContent="Permintaan belum terkonfirmasi. Muat ulang untuk memeriksa status terbaru.";}}
   finally{if(alive(own,t)){busy=false;controls();}}
  }
  const refresh=()=>run(async(own,t)=>{await fetchView(own,t,before);if(alive(own,t))$("message").textContent="";},"message");
  const inbox=()=>run((own,t)=>fetchInbox(own,t),admin?"inbox-message":"message");
  function selectThread(id){
   if(!admin||!uuid(id)||busy||!access())return;
   if(selected===id){void refresh();return;}
   if($("body").value.trim()&&!confirm("Pindah percakapan dan buang draf yang belum dikirim?"))return;
   clearThread();selected=id;$("chat").hidden=false;$("message").textContent="Memuat percakapan…";void refresh();
  }
  function openMember(){if(admin||!access())return;if(!$("dialog").open)$("dialog").showModal();before=null;messageSignature="";ready=false;controls();$("message").textContent="Memuat percakapan…";void refresh();}
  function start(autoOpen=false){
   reset();if(!session().token)return;
   timer=setInterval(()=>{if(document.hidden||busy)return;tick++;if(active()){
     if(admin&&tick%3===0){void run(async(own,t)=>{await fetchInbox(own,t);if(alive(own,t)&&active())await fetchView(own,t);},"inbox-message");}
     else void refresh();
    }else if(tick%3===0||admin&&!$("panel").hidden)void inbox();
   },5000);
   if(!admin&&autoOpen)openMember();else if(!document.hidden)void inbox();
  }
  $("form").addEventListener("submit",e=>{
   e.preventDefault();if(busy||!canSend()||!active())return;const body=$("body").value.trim();if(!txt(body,1,2000)){$("message").textContent="Tulis pesan 1–2.000 karakter.";return;}
   const id=selected;if(!pending||pending.body!==body||(pending.thread!==id&&(admin||pending.thread!==null)))pending={body,thread:id,nonce:crypto.randomUUID()};
   const request=pending;void run(async(own,t)=>{
    const d=await rpc("send",{p_scope:scope,p_thread:id,p_nonce:request.nonce,p_body:body},t);
    if(!alive(own,t))return;if(!d||!uuid(d.thread_id)||!int(d.message_id,1)||(id&&id!==d.thread_id))throw Error("invalid_send");
    selected=d.thread_id;pending=null;if($("body").value.trim()===body)$("body").value="";before=null;
    await fetchView(own,t,null);if(alive(own,t)){if(admin)await fetchInbox(own,t);$("message").textContent="Pesan terkirim.";}
   },"message","Mengirim pesan…");
  });
  $("reload").addEventListener("click",()=>{before=null;void refresh();});
  $("older").addEventListener("click",()=>{if(hasOlder&&older!==null)void run((own,t)=>fetchView(own,t,older,false),"message","Memuat pesan sebelumnya…");});
  $("latest").addEventListener("click",()=>{before=null;void refresh();});
  $("read").addEventListener("click",()=>{if(!thread||!ready||busy||before!==null)return;const id=thread.id,last=thread.last_id;void run(async(own,t)=>{if(await rpc("read",{p_scope:scope,p_thread:id,p_through:last},t)!==true)throw Error("read_failed");if(alive(own,t)){await fetchView(own,t,null,false);if(admin)await fetchInbox(own,t);$("message").textContent="Pesan ditandai dibaca.";}},"message");});
  document.addEventListener("visibilitychange",()=>{if(timer===null||document.hidden)return;if(active())void refresh();else void inbox();});
  if(admin){
   $("open").addEventListener("click",()=>{if(active())void refresh();else void inbox();});
   $("filter").addEventListener("change",()=>{offset=0;void inbox();});$("inbox-reload").addEventListener("click",()=>{offset=0;void inbox();});
   $("inbox-prev").addEventListener("click",()=>{if(!busy&&offset>0){offset=Math.max(0,offset-20);void inbox();}});$("inbox-next").addEventListener("click",()=>{if(!busy&&moreInbox){offset+=20;void inbox();}});
   $("resolve").addEventListener("click",()=>{if(busy||!ready||thread?.state!=="open"||!confirm("Tandai percakapan selesai? Pelanggan bisa membuka kembali dengan mengirim pesan."))return;const id=thread.id,last=thread.last_id;void run(async(own,t)=>{const ok=await rpc("resolve",{p_thread:id,p_expected_last:last},t);if(!alive(own,t))return;await fetchView(own,t,null);await fetchInbox(own,t);if(alive(own,t))$("message").textContent=ok===true?"Percakapan ditandai selesai.":"Ada pesan baru. Periksa sebelum menandai selesai.";});});
  }else{
   $("open").addEventListener("click",openMember);$("quick").addEventListener("click",e=>{e.preventDefault();openMember();});$("close").addEventListener("click",()=>{$("dialog").close();});
  }
  window.addEventListener("pagehide",reset);reset();return{start,reset};
 }
 return {mount};
})();
