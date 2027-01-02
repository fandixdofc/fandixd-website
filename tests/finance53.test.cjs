const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
class El{
 constructor(){this.value="";this.textContent="";this.hidden=false;this.disabled=false;this.children=[];this.handlers={};this.classList={toggle(){}}}
 addEventListener(k,v){this.handlers[k]=v} fire(k){return this.handlers[k]?.({preventDefault(){}})}
 append(...a){this.children.push(...a)} replaceChildren(...a){this.children=a;if(a[0]?.value)this.value=a[0].value}
 querySelectorAll(){return this.children.flatMap(el=>[...(el.tag==="button"?[el]:[]),...el.querySelectorAll()])}
}
const els={}, get=id=>els[id]??=new El(), tab=new El();
const document={getElementById:get,querySelector:()=>tab,createElement:tag=>Object.assign(new El(),{tag})};
const token="mock",id="11111111-1111-1111-1111-111111111111";let calls=[],failure=true,voided=false,added=false;
const ledger=()=>({count:added?1:0,rows:added?[{id,entry_date:"2027-01-01",direction:"income",category:"services",amount_idr:25000,method:"cash",description:"<img onerror=alert(1)>",reference:"",voided_at:voided?"2027-01-01":null,void_reason:"fix"}]:[],totals:{income:added&&!voided?25000:0,expense:0,net:added&&!voided?25000:0,active:added&&!voided?1:0,voided:voided?1:0},orders_reference:{paid_count:1,paid_nominal:50000,unpaid_count:0,unpaid_nominal:0}});
const ctx={window:{},document,Intl,Date,Number,Object,Array,Error,crypto:require("node:crypto").webcrypto,confirm:()=>true,prompt:()=>"fix"};
vm.runInNewContext(fs.readFileSync(__dirname+"/../finance53.js","utf8"),ctx);
const m=ctx.window.FDXFINANCE53.mount({rpc:async(n,b)=>{calls.push([n,b]);if(n==="list")return ledger();if(n==="add"){if(failure){failure=false;throw Error("network")}added=true;return{id,duplicate:false,voided:false}}if(n==="void"){voided=true;return{voided:true}}},session:()=>({token}),denied:()=>false,onDenied:()=>{}});
const $=id=>get("f53-"+id),tick=()=>new Promise(r=>setImmediate(r));
(async()=>{tab.fire("click");await tick();assert.equal(calls[0][0],"list");assert.match($("paid").textContent,/50/);$("amount").value="25000";$("desc").value="Test";$("add").fire("submit");await tick();assert.equal($("save").textContent,"Ulangi penyimpanan");assert.equal($("amount").disabled,true);const first=calls[1][1];$("add").fire("submit");await tick();assert.equal(calls[2][1].p_nonce,first.p_nonce);assert.match($("income").textContent,/25/);assert.equal($("save").textContent,"Simpan transaksi");const btn=$("list").querySelectorAll()[0];assert(btn);btn.fire("click");await tick();assert.match($("counts").textContent,/1 dibatalkan/);m.reset();assert.equal($("list").children.length,0);assert.equal($("net").textContent,"—");console.log("PASS: initial list, retry nonce, add, void, reset");})().catch(e=>{console.error(e);process.exitCode=1});