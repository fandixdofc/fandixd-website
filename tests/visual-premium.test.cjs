// Node-only controller and loader regression; run: node tests/visual-premium.test.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.FDX_TEST_ROOT||path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'visual615.js'),'utf8'),loader=fs.readFileSync(path.join(root,'loading61.js'),'utf8');
function fixture({width=1280,reduce=false,saveData=false,pathname='/index.html',stored=null,session=false,hardware=8}={}){
 const events={},globalEvents={},rafs=new Map(),calls=[],timers=new Map();let serial=0,saved=stored,seen=session;
 const css={setProperty(){},removeProperty(){}};
 class El{
  constructor(tag){this.tag=tag;this.children=[];this.className='';this.dataset={};this.attrs={};this.events={};this.style=Object.create(css);this.classList={contains:c=>this.className.split(' ').includes(c),add:c=>{if(!this.classList.contains(c))this.className+=(this.className?' ':'')+c;},remove:c=>{this.className=this.className.split(' ').filter(x=>x!==c).join(' ');}};}
  set textContent(v){this._text=String(v);this.children=[];}get textContent(){return (this._text||'')+this.children.map(x=>x instanceof El?x.textContent:String(x)).join('');}
  append(...n){this.children.push(...n);for(const x of n)if(x instanceof El)x.parent=this;}prepend(...n){this.children.unshift(...n);for(const x of n)if(x instanceof El)x.parent=this;}
  setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k]??null;}addEventListener(k,f){this.events[k]=f;}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}closest(){return null;}contains(){return false;}matches(){return false;}querySelectorAll(){return [];}
  getContext(){return {clearRect(){},setTransform(){},beginPath(){},arc(){calls.push('particle')},fill(){},fillRect(){calls.push('trail')},fillText(){calls.push('glyph')}};}
 }
 const doc={documentElement:new El('html'),body:new El('body'),hidden:false,readyState:'complete',getElementById:()=>null,createElement:t=>new El(t),createTextNode:t=>t,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:(k,f)=>events[k]=f};
 const matchMedia=q=>({matches:q.includes('reduced-motion')?reduce:q.includes('max-width')?width<=760:q.includes('pointer: fine'),addEventListener(){}});
 const localStorage={getItem:()=>saved,setItem:(k,v)=>{saved=v}};
 const sessionStorage={getItem:()=>seen?'1':null,setItem:()=>{seen=true}};
 let createdAudio=0;class AudioContext{constructor(){createdAudio++;this.state='running';this.currentTime=0;this.destination={}}createOscillator(){return {frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},start(){calls.push('sound')},stop(){}}}createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}}
 const context={document:doc,window:{matchMedia,AudioContext,addEventListener:(k,f)=>globalEvents[k]=f},location:{pathname},navigator:{connection:{saveData},deviceMemory:8,hardwareConcurrency:hardware},matchMedia,localStorage,sessionStorage,innerWidth:width,innerHeight:800,devicePixelRatio:2,Element:El,Node:El,performance:{now:()=>1000},getComputedStyle:()=>({getPropertyValue:()=>''}),requestAnimationFrame:f=>{rafs.set(++serial,f);return serial;},cancelAnimationFrame:i=>rafs.delete(i),setTimeout:(f,ms)=>{timers.set(++serial,{f,ms});return serial},clearTimeout:i=>timers.delete(i),addEventListener:(k,f)=>globalEvents[k]=f};
 const find=(n,t)=>{if(n instanceof El){if(n.textContent===t&&n.events.click)return n;for(const c of n.children){const r=find(c,t);if(r)return r;}}};
 return {context,doc,events,globalEvents,rafs,calls,timers,run:s=>vm.runInNewContext(s,context),click:t=>{const n=find(doc.body,t);assert(n,t);n.events.click();},find:t=>find(doc.body,t),draw:()=>{const [id,cb]=rafs.entries().next().value;rafs.delete(id);cb(1000);},saved:()=>JSON.parse(saved),audio:()=>createdAudio};
}
let f=fixture();f.run(source);const data=f.doc.documentElement.dataset;
assert.equal(data.fdxFxMode,'ultra');assert.equal(data.fdxPremium,'ultra');assert.equal(data.fdxPremiumSound,'false');assert.equal(f.audio(),0);
f.draw();assert(f.calls.includes('glyph')&&f.calls.includes('trail'));
f.click('Cyber Rain');assert.equal(data.fdxPremiumRain,'false');f.calls.length=0;f.draw();assert(f.calls.includes('particle')&&!f.calls.includes('glyph'));
for(const t of ['Ramadan','Kemerdekaan','Natal','Tahun Baru']){f.click(t);assert.equal(f.saved().theme,({Ramadan:'ramadan',Kemerdekaan:'merdeka',Natal:'natal','Tahun Baru':'tahunbaru'})[t]);}
f.click('Suara interaksi');assert.equal(f.audio(),1);assert(f.calls.includes('sound'));f.click('Suara interaksi');assert.equal(data.fdxPremiumSound,'false');
f.click('Lite');assert.equal(data.fdxPremium,'off');assert.equal(f.rafs.size,0);f.click('Ultra');assert.equal(data.fdxPremium,'ultra');
f.doc.hidden=true;f.events.visibilitychange();assert.equal(data.fdxPremium,'off');assert.equal(f.rafs.size,0);f.doc.hidden=false;f.events.visibilitychange();assert.equal(data.fdxPremium,'ultra');
f.click('Kembalikan pengaturan');assert.equal(f.saved().theme,'default');assert.equal(f.saved().effects.sound,false);assert.equal(f.saved().mode,'auto');
for(const [options,expected] of [[{width:390},'standard'],[{width:390,stored:'{"mode":"ultra","theme":"default"}'},'standard'],[{reduce:true},'off'],[{saveData:true},'off'],[{pathname:'/akun.html'},'off'],[{pathname:'/pembayaran.html'},'off']]){const e=fixture(options);e.run(source);assert.equal(e.doc.documentElement.dataset.fdxPremium,expected,JSON.stringify(options));assert.equal(e.audio(),0);}
const old=fixture({stored:'{"mode":"standard","theme":"purple"}'});old.run(source);assert.equal(old.doc.documentElement.dataset.fdxFxTheme,'purple');assert.equal(old.doc.documentElement.dataset.fdxPremiumSound,'false');
const intro=fixture();intro.run(loader);assert(intro.doc.body.children[0].classList.contains('fdx-premium-intro'));assert([...intro.timers.values()].some(x=>x.ms===1100));intro.click('Lewati intro');assert.equal(intro.doc.body.children.length,0);
for(const opts of [{width:390},{reduce:true},{saveData:true},{session:true},{pathname:'/order.html'},{stored:'{"mode":"lite","theme":"default"}'},{stored:'{"mode":"ultra","theme":"default","effects":{"intro":false}}'}]){const e=fixture(opts);e.run(loader);assert(!e.doc.body.children[0].classList.contains('fdx-premium-intro'),JSON.stringify(opts));}
console.log('PASS: canvas rain/particles, 4 seasonal themes, sound opt-in, Lite, hidden tab, mobile Ultra cap, reduced motion, transaction guard, legacy preferences, reset and cinematic skip/guards');
