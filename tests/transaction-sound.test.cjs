const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','transaction49.js'),'utf8');
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.value='all';this.attrs={};this.dataset={};this.events={};}
 append(...n){this.children.push(...n);}replaceChildren(...n){this.children=n;}querySelectorAll(){return []}
 setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,f){this.events[k]=f;}
}
const at='2027-01-02T01:00:00Z';
const row=(id,status='paid',kind='changed',payment_changed=true)=>({id,kind,payment_status:status,order_status:'completed',is_read:false,payment_changed,order_changed:false,amount_changed:false,amount_idr:1000,order_number:'TEST-FIXTURE',service_name:'Fixture',occurred_at:at});
async function check(scope){
 const els=new Map(),sounds=[],get=id=>{if(!els.has(id))els.set(id,new El());return els.get(id);};
 const document={getElementById:get,createElement:t=>new El(t),hidden:false,addEventListener(){}};
 const window={FDXSfx:{play:t=>sounds.push(t)}};
 vm.runInNewContext(source,{document,window,setInterval:()=>1,clearInterval(){},Intl,Date});
 let rows=[row(1)];const api=window.FDXTRANSACTION49.mount({scope,rpc:async()=>({unread:rows.length,high_water:rows[0].id,rows}),session:()=>({token:'fixture',until:Date.now()+60000}),onDenied:()=>assert.fail('unexpected denial')});
 await api.refresh();assert.deepEqual(sounds,[],'initial history is quiet');
 rows=[row(2,'pending'),...rows];await api.refresh();assert.deepEqual(sounds,[],'pending must not sound');
 rows=[row(3,'paid','snapshot'),...rows];await api.refresh();assert.deepEqual(sounds,[],'snapshot must not sound');
 rows=[row(4,'paid','changed',false),...rows];await api.refresh();assert.deepEqual(sounds,[],'unrelated update must not sound');
 rows=[row(5,'paid'),...rows];await api.refresh();assert.deepEqual(sounds,scope==='member'?['success']:[]);
 await api.refresh();assert.deepEqual(sounds,scope==='member'?['success']:[],'no repeat');
 rows=[row(6,'failed'),...rows];await api.refresh();assert.deepEqual(sounds,scope==='member'?['success','warning']:[]);
 api.reset();await api.refresh();assert.deepEqual(sounds,scope==='member'?['success','warning']:[],'fresh session baseline');
}
(async()=>{await check('member');await check('admin');console.log('PASS: verified paid + failed changes, initial/history/pending/snapshot/no payment change/repeat silent; admin unaffected')})().catch(e=>{console.error(e);process.exitCode=1});
