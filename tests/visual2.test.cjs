const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"..","visual2.js"),"utf8");
function fixture({pathname="/index.html",width=1280,reduced=false,saveData=false,mode="ultra",stored=null}={}){
 let seq=0,storage=stored,events={},globals={},timers=new Map(),frames=new Map(),audio=[];
 class E{
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.attrs={};this.events={};this.className="";this._text="";this.style={vals:{},setProperty:(k,v)=>this.style.vals[k]=v,removeProperty:k=>delete this.style.vals[k]};this.classList={contains:k=>this.className.split(" ").includes(k),add:k=>this.className+=" "+k,remove:k=>this.className=this.className.split(" ").filter(x=>x!==k).join(" ")}}
  set textContent(t){this._text=t}get textContent(){return this._text+this.children.map(c=>c.textContent).join("")}
  append(...nodes){for(const n of nodes){n.remove();this.children.push(n);n.parentElement=this}}
  prepend(...nodes){for(const n of nodes.reverse()){n.remove();this.children.unshift(n);n.parentElement=this}}
  before(n){const p=this.parentElement;if(p){p.children.splice(p.children.indexOf(this),0,n);n.parentElement=p}}
  remove(){if(this.parentElement){this.parentElement.children=this.parentElement.children.filter(c=>c!==this);this.parentElement=null}}
  insertBefore(n,ref){this.children.splice(this.children.indexOf(ref),0,n);n.parentElement=this}
  setAttribute(k,v){this.attrs[k]=v}addEventListener(k,v){this.events[k]=v}
  closest(s){return s.includes(".hero-actions")&&this.tag==="a"?this:null}
  matches(){return false}contains(n){return n===this||this.children.includes(n)}getBoundingClientRect(){return{left:0,top:0,width:400,height:300}}
  querySelector(s){return s===".fdx-fx-reset"?this.children.find(x=>x.className===s.slice(1))||null:null}
 }
 const root=new E("html"),body=new E("body"),panel=new E("div"),hero=new E("div"),reset=new E("button"),host=new E("section"),message=new E("p"),mascot=new E("img");root.dataset.fdxFxMode=mode;reset.className="fdx-fx-reset";panel.append(reset);host.append(message);body.append(panel,hero,host,mascot);
 const docs={documentElement:root,body,hidden:false,querySelector:s=>({".fdx-fx-panel":panel,".hero-visual":pathname==="/index.html"?hero:null,"#nt49-message":message,"#l45-status":message}[s]||null),querySelectorAll:s=>s===".xd62-avatar"?[mascot]:[],createElement:t=>new E(t),addEventListener:(k,f)=>events[k]=f};
 const win={FDXSfx:{ambient:(v,t)=>audio.push([v,t])},addEventListener:(k,f)=>globals[k]=f},ctx={window:win,document:docs,location:{pathname},navigator:{deviceMemory:8,connection:{saveData}},matchMedia:q=>({matches:q.includes("reduced-motion")?reduced:q.includes("max-width")?width<=760:width>760,addEventListener(){}}),localStorage:{getItem:()=>storage,setItem:(_,v)=>storage=v},Element:E,Node:E,Date,Math,requestAnimationFrame:f=>{frames.set(++seq,f);return seq},cancelAnimationFrame:i=>frames.delete(i),setTimeout:(f,ms)=>{timers.set(++seq,{f,ms});return seq},clearTimeout:i=>timers.delete(i)};
 vm.runInNewContext(source,ctx);
 const controls=panel.children.find(x=>x.className==="fdx-v2-settings"),buttons=controls.children[1].children;
 return {api:win.FDXVisual2,root,body,hero,host,mascot,buttons,frames,audio,docs,events,globals,timers,click:(n,trusted=true)=>buttons.find(b=>b.textContent===n).events.click({isTrusted:trusted}),getSaved:()=>JSON.parse(storage),E};
}
const f=fixture();assert.equal(f.root.dataset.fdxV2Mode,"ultra");assert.equal(f.buttons.length,20);assert.equal(f.api.get().ambient,false);assert.equal(f.hero.children[0].children.length,4);assert.equal(f.mascot.parentElement.className,"fdx-v2-avatar-shell");
f.click("Ambient Sound");assert.deepEqual(f.audio.at(-1),[true,true]);f.click("Hologram 3D");assert.equal(f.api.get().hero,false);assert.equal(f.getSaved().effects.hero,false);f.api.reset();assert.equal(f.api.get().hero,true);assert.equal(f.api.get().ambient,false);
let link=new f.E("a");f.events.pointermove({pointerType:"mouse",target:link,clientX:300,clientY:200});assert.equal(f.frames.size,1);let cb=[...f.frames.values()][0];cb();assert(link.className.includes("fdx-v2-magnetic"));
f.docs.hidden=true;f.events.visibilitychange();assert.equal(f.root.dataset.fdxV2Visible,"false");assert.equal(f.api.allows("hero"),false);assert.equal(f.audio.at(-1)[0],false);
for(const opt of [{width:390},{mode:"standard"}]){const x=fixture(opt);assert.equal(x.root.dataset.fdxV2Mode,"balanced");x.events.pointermove({pointerType:"mouse",target:new x.E("a"),clientX:10,clientY:10});assert.equal(x.frames.size,0)}
for(const opt of [{reduced:true},{saveData:true},{mode:"lite"}]){const x=fixture(opt);assert.equal(x.root.dataset.fdxV2Mode,"lite");x.click("Ambient Sound");assert.equal(x.audio.at(-1)[0],false);assert.equal(x.api.achievement("payment"),false);}
const a=fixture({pathname:"/akun.html"});assert.equal(a.root.dataset.fdxV2Protected,"true");a.click("Ambient Sound");assert.equal(a.audio.at(-1)[0],false);assert.equal(a.api.allows("cards"),false);
const req={id:"example",state:"pending"};a.api.observeRewards({tier63:"Gold",requests:[req]});assert.equal(a.host.children.length,1,"baseline no false achievement");
a.api.observeRewards({tier63:"Platinum",requests:[req]});assert(a.host.textContent.includes("Platinum"));assert.equal(a.host.children.filter(x=>x.className==="fdx-v2-burst").length,1);
a.api.resetMember();assert.equal(a.host.children.length,1);a.api.observeRewards({tier63:"Platinum",requests:[req]});a.api.observeRewards({tier63:"Platinum",requests:[{...req,state:"fulfilled"}]});assert(a.host.textContent.includes("Reward diselesaikan"));
a.api.resetMember();assert.equal(a.api.achievement("fake"),false);assert.equal(a.api.achievement("request"),true);assert(a.host.textContent.includes("Poin ditahan"));
a.click("Notifikasi kapsul");assert(!a.host.textContent.includes("Poin ditahan"));assert.equal(a.api.achievement("payment"),true);assert.equal(a.host.children.filter(x=>x.className==="fdx-v2-burst").length,1);
console.log("PASS: 20 toggles, persistence/reset, hero/mascot, pointer cap, desktop/mobile/Lite/reduced-motion/Save-Data/hidden/checkout guards, genuine membership transitions and independent island/burst");
