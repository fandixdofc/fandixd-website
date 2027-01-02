const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,"..");
class E{constructor(){this.children=[];this.textContent="";this.value="";this.hidden=false;this.attrs={};}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}setAttribute(k,v){this.attrs[k]=v}querySelectorAll(){return this.children.flatMap(c=>[...(c.tag==="button"?[c]:[]),...c.querySelectorAll()])}reset(){}reportValidity(){return true}addEventListener(name,fn){this[name]=fn}}
const map=new Map(),get=id=>{if(!map.has(id))map.set(id,new E());return map.get(id)},tab=new E();
let copied="",role="super",token="token",calls=[],d={platinum_min:1500,diamond_min:5000,bonus_points:0,revision:1};
const ctx={window:{},document:{getElementById:get,createElement:t=>Object.assign(new E(),{tag:t}),querySelector:()=>tab},navigator:{clipboard:{writeText:async v=>{copied=v}}},confirm:()=>true,Intl,Date};
for(const file of ["rewards63-member.js","rewards63-admin.js"])vm.runInNewContext(fs.readFileSync(path.join(root,file),"utf8"),ctx);
const member=ctx.window.FDXREWARDS63_MEMBER,base={...d,tier63:"Gold",earned:1000,order_points:975,referral_points:25,pending_links:1,qualified_links:1,vouchers:[{code:"QA-123",kind:"fixed",value:1000,min_amount:5000,expires_at:"2030-01-01"}]};
const flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
 for(const [earned,tier] of [[0,"Bronze"],[100,"Silver"],[500,"Gold"],[1500,"Platinum"],[5000,"Diamond"]]){member.render({...base,earned,tier63:tier});assert.equal(get("l45-tier").textContent,tier);assert.equal(get("r63-levels").children.filter(x=>x.attrs["aria-current"]==="true").length,1);}
 assert.equal(get("r63-progress").value,100);
 const card=get("r63-vouchers").children[0];await card.children[3].onclick();assert.equal(copied,"QA-123");assert.equal(card.children[4].href,"order-otomatis.html");
 member.render({...base,vouchers:[{...base.vouchers[0],code:"<script>"}]});assert.equal(get("r63-vouchers").children[0].textContent,"Belum ada voucher member yang aktif.");member.reset();assert.equal(get("r63-progress-box").hidden,true);
 const admin=ctx.window.FDXREWARDS63_ADMIN.mount({session:()=>({role,token}),denied:()=>false,onDenied:()=>assert.fail(),rpc:async(name,args)=>{calls.push([name,args]);if(name.endsWith("settings"))return d;if(name.endsWith("vouchers"))return [{code:"QA-123",kind:"fixed",value:1000,used_count:0,max_uses:10,active:true,published:false}];if(name.endsWith("save")){d={...d,bonus_points:args.p_bonus,revision:d.revision+1};return true;}if(name.endsWith("publish"))return true;throw Error(name)}});
 tab.click();await flush();assert.equal(get("r63-platinum").value,1500);assert.equal(get("r63-save").disabled,false);
 get("r63-diamond").value=1000;get("r63-admin-form").onsubmit({preventDefault(){}});assert.equal(calls.filter(c=>c[0].endsWith("save")).length,0);
 get("r63-diamond").value=5000;get("r63-referral").value=25;get("r63-admin-form").onsubmit({preventDefault(){}});await flush();await flush();assert.equal(calls.find(c=>c[0].endsWith("save"))[1].p_expected,1);
 get("r63-admin-vouchers").children[0].children[3].onclick();await flush();await flush();assert.equal(calls.find(c=>c[0].endsWith("publish"))[1].p_visible,true);
 role="staff";token="staff";admin.reset();const n=calls.length;tab.click();await flush();assert.equal(calls.length,n);assert.equal(get("r63-save").disabled,true);assert.equal(get("r63-admin-vouchers").children.length,0);
 console.log("PASS: all tiers, progress, voucher copy/filter, member reset, admin load/save/publish, invalid thresholds, staff guard");
})().catch(e=>{console.error(e);process.exit(1)});
