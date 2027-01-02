const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,".."),read=n=>fs.readFileSync(path.join(root,n),"utf8"),pause=()=>new Promise(r=>setImmediate(r));
class E{
 constructor(tag="div"){this.tag=tag;this.children=[];this.handlers={};this.value="";this.checked=false;this.hidden=false;this.disabled=false;this._text="";}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join("");}
 append(...x){this.children.push(...x);}replaceChildren(...x){this._text="";this.children=x;}
 querySelectorAll(t){return this.children.flatMap(c=>[...(c.tag===t?[c]:[]),...c.querySelectorAll(t)]);}
 addEventListener(k,f){this.handlers[k]=f;}
}
(async()=>{
 const ids=[...read("admin30.html").matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,new Set(ids).size);
 const els=new Map(ids.map(id=>[id,new E()])),tab=new E("button"),$=id=>{assert(els.has("crm52-"+id),id);return els.get("crm52-"+id);};
 const w={},uid="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222",ts="2027-01-02T00:00:00Z";
 let token="admin",denied=0,rev=0,vip=false,followup=null,notes=[],stale=false,delay=null,fail=false,requests=[];
 const row=()=>({id:uid,display_name:"<img src=x onerror=alert(1)>",created_at:ts,segment:vip?"vip":"new",orders:1,paid:0,paid_idr:0,followup,chat_state:"open"});
 const backend=async(n,b,t)=>{assert.equal(t,"admin");requests.push({n,b});if(fail)throw {status:403};if(delay)await delay;
  if(n==="list")return {count:26,stats:{total:26,new:25,active:0,loyal:0,vip:1,followup:0},rows:[row()]};
  if(n==="detail"){assert.equal(b.p_customer,uid);return {customer:{...row(),email:"qa@example.invalid",vip,revision:rev},orders:[{order_number:"QA-1",service_name:"Service",amount_idr:1000,order_status:"completed",payment_status:"unpaid",created_at:ts}],chat:Array.from({length:b.p_chat?1:21},()=>({sender_role:"member",body:"Chat fixture",created_at:ts})),notes};}
  if(n==="save"){if(stale)return {saved:false,revision:rev+1};assert.equal(b.p_revision,rev);assert.equal(b.p_customer,uid);vip=b.p_vip;followup=b.p_followup;rev++;if(b.p_note)notes.unshift({body:b.p_note,created_at:ts});return {saved:true,revision:rev};}
  assert.fail(n);
 };
 vm.runInNewContext(read("crm52.js"),{window:w,document:{getElementById:id=>els.get(id),createElement:t=>new E(t),querySelector:s=>{assert.equal(s,'[data-tab="crm52"]');return tab;}},Intl,Date,confirm:()=>true});
 const api=w.FDXCRM52.mount({rpc:backend,session:()=>({token}),denied:e=>e.status===403,onDenied:()=>denied++,statuses:{completed:"Selesai"},payments:{unpaid:"Belum dibayar"}});
 const click=e=>e.handlers.click(),submit=e=>e.handlers.submit({preventDefault(){}});
 click(tab);await pause();assert.equal($("total").textContent,"26");assert($("list").textContent.includes("<img"));assert.equal($("next").disabled,false);
 click($("list").querySelectorAll("button")[0]);await pause();assert.equal($("detail").hidden,false);assert($("info").textContent.includes("qa@example.invalid"));assert($("orders").textContent.includes("QA-1"));assert($("chat").textContent.includes("Chat fixture"));
 click($("chat-next"));await pause();assert.equal(requests.at(-1).b.p_chat,20);assert.equal($("chat-prev").disabled,false);
 $("vip").checked=true;$("followup").value="2027-01-03";$("note").value="Note <b> fixture";submit($("save-form"));await pause();assert.equal(rev,1);assert($("notes").textContent.includes("Note <b> fixture"));assert($("detail-status").textContent.includes("tersimpan"));assert.equal($("vip").checked,true);
 stale=true;$("note").value="stale draft";submit($("save-form"));await pause();assert.equal($("save").disabled,true);assert($("detail-status").textContent.includes("Data berubah"));assert.equal($("note").value,"stale draft");assert.equal(notes.length,1);
 $("query").value="query";$("filter").value="vip";submit($("search-form"));await pause();assert.equal(requests.at(-1).b.p_filter,"vip");assert.equal(requests.at(-1).b.p_query,"query");
 click($("next"));await pause();assert.equal(requests.at(-1).b.p_offset,25);
 let release;delay=new Promise(r=>release=r);click($("reload"));api.reset();token="";release();await pause();assert.equal($("list").children.length,0);assert.equal($("detail").hidden,true);assert.equal($("info").textContent,"");
 token="admin";delay=null;fail=true;click(tab);await pause();assert.equal(denied,1);assert.equal($("list").children.length,0);
 console.log("PASS CRM list/search/filter/pagination, profile/linked history, save, conflict protection, literal render, logout and denied access");
})().catch(e=>{console.error(e);process.exit(1)});
