"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const code=fs.readFileSync(path.join(__dirname,"../wallet65.js"),"utf8");
class E{constructor(tag="div"){this.tag=tag;this.textContent="";this.children=[];this.hidden=false;this.disabled=false}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}addEventListener(k,v){this[k]=v}}
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}};
function fixture(admin=false){const elements=new Map(),tab=new E(),calls=[];let session={token:"tokenA",role:admin?"super":undefined},pending,denials=0;
 const document={createElement:t=>new E(t),getElementById:id=>{if(!elements.has(id))elements.set(id,new E());return elements.get(id)},querySelector:()=>tab};const ctx={window:{},document,Intl,Date,Number,Error};vm.runInNewContext(code,ctx);
 const api=ctx.window.FDXWALLET65.mount({rpc:(name,args,t)=>{calls.push({name,args,t});pending=deferred();return pending.promise},session:()=>session,onDenied:()=>{denials++;api.reset()},admin,denied:e=>[401,403].includes(e.status)});
 return{api,calls,tab,pending:()=>pending,get:id=>document.getElementById((admin?"w65a-":"w65m-")+id),session:s=>{session=s},denials:()=>denials};
}
const base={mode:"locked",currency:"IDR",deposit_enabled:false,payment_enabled:false,balance_idr:0,entries:[]},entry={id:"row",kind:"deposit",amount_idr:12500,balance_after:12500,created_at:"2027-01-02T12:00:00Z",source_ref:"<script>ignored</script>",user_id:"member-id"};
async function run(){
 const f=fixture();let req=f.api.load();assert.equal(f.calls[0].name,"member");assert.equal(f.calls[0].args.p_offset,0);f.pending().resolve(base);await req;assert.match(f.get("balance").textContent,/Rp.*0/);assert.equal(f.get("entries").children[0].textContent,"Belum ada mutasi saldo.");
 req=f.api.load();f.pending().resolve({...base,balance_idr:12500,entries:Array.from({length:21},(_,i)=>({...entry,id:String(i)}))});await req;assert.equal(f.get("entries").children.length,20);assert.equal(f.get("more").hidden,false);assert.equal(f.get("entries").children[0].children[0].children.length,2,"member never renders source refs");
 req=f.api.load(true);assert.equal(f.calls.at(-1).args.p_offset,20);f.pending().resolve({...base,entries:[entry]});await req;assert.equal(f.get("entries").children.length,21);assert.equal(f.get("more").hidden,true);
 req=f.api.load();f.api.reset();f.session({token:"tokenB"});f.pending().resolve({...base,balance_idr:9999});await req;assert.equal(f.get("balance").textContent,"—","stale response after logout");
 req=f.api.load();f.pending().resolve({...base,deposit_enabled:true});await req;assert.equal(f.get("balance").textContent,"—");assert.match(f.get("status").textContent,/belum dapat diverifikasi/);
 req=f.api.load();f.pending().reject({status:401});await req;assert.equal(f.denials(),1);assert.equal(f.get("entries").children.length,0);
 const a=fixture(true);a.session({token:"staff",role:"finance"});await a.api.load();assert.equal(a.calls.length,0);
 a.session({token:"admin",role:"super"});req=a.api.load();assert.equal(a.calls[0].name,"admin");a.pending().resolve({...base,balance_idr:12500,accounts:1,entries_count:1,reconciliation_mismatches:0,entries:[entry]});await req;assert.equal(a.get("reconcile").textContent,"Sesuai");assert.equal(a.get("entries").children[0].children[0].children[3].textContent,"Referensi: "+entry.source_ref);a.api.reset();assert.equal(a.get("balance").textContent,"—");assert.equal(a.get("entries").children.length,0);
 const html=fs.readFileSync(path.join(__dirname,"../akun.html"),"utf8");
 assert.match(html,/<button[^>]*disabled[^>]*>Deposit<\/button>/);assert.match(html,/<button[^>]*disabled[^>]*>Bayar dengan saldo<\/button>/);assert.match(html,/visual615\.css\?v=themefix2/);
 console.log("PASS: locked Wallet UI, pagination, verified balance, stale session reset, denied requests, admin role and escaped entries, disabled money actions, retained theme fix");
}
run().catch(e=>{console.error(e);process.exitCode=1});
