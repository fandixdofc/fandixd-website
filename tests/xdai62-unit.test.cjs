const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=process.env.FDX_TEST_ROOT||path.resolve(__dirname,"..");
const model=require(path.join(root,"assistant51-model.js"));
class Element{
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.attrs={};this.events={};this.value="";this.open=false;this.classList={add(){},remove(){}};this._text="";}
  set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(n=>n.textContent).join("");}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
  replaceChildren(){this.children=[];this._text="";}get firstElementChild(){return this.children[0];}
  remove(){this.parent.children.splice(this.parent.children.indexOf(this),1);}
  setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,f){this.events[k]=f;}
  focus(){this.focused=true;}showModal(){this.open=true;}close(){this.open=false;this.events.close();}
}
const body=new Element("body"),pageEvents={};
const sandbox={window:{FDXAssistant51:model,addEventListener:(k,f)=>pageEvents[k]=f},document:{body,createElement:t=>new Element(t),getElementById:()=>null},HTMLDialogElement:Element,
fetch(){assert.fail("Unexpected network");},localStorage:{setItem(){assert.fail("Unexpected storage");}},sessionStorage:{setItem(){assert.fail("Unexpected storage");}}};
vm.runInNewContext(fs.readFileSync(path.join(root,"xdai62.js"),"utf8"),sandbox);
const [launch,dialog]=body.children;assert.equal(launch.attrs["aria-expanded"],"false");
launch.events.click();assert.equal(dialog.open,true);assert.equal(launch.attrs["aria-expanded"],"true");
const [head,log,controls]=dialog.children,[topics,form,status,actions]=controls.children,[input]=form.children;
function send(q){input.value=q;form.events.submit({preventDefault(){}});}
function links(){return log.children.flatMap(n=>n.children.flatMap(x=>x.children)).filter(x=>x.tag==="a").map(x=>x.href);}
for(const b of topics.children)b.events.click();assert(links().includes("topup.html"));assert(links().includes("akun.html"));
send("OTP 123456");assert(log.textContent.includes("disembunyikan"));assert(!log.textContent.includes("123456"));
send("sample@example.com");assert(!log.textContent.includes("sample@example.com"));
send("<img src=x onerror=alert(1)>");assert(log.textContent.includes("<img src=x onerror=alert(1)>"));assert(log.children.every(n=>n.tag==="article"));
send("Jelaskan teori relativitas");assert(links().includes("akun.html?chat=1"));assert(links().every(x=>/^[a-z-]+\.html(?:\?chat=1)?$/.test(x)));
send("x".repeat(501));assert(status.textContent.includes("500"));
for(let i=0;i<30;i++)send("halo");assert(log.children.length<=41);
actions.children[0].events.click();assert.equal(log.children.length,1);assert.equal(input.value,"");assert(input.focused);
head.children[1].events.click();assert(!dialog.open);assert(launch.focused);assert.equal(launch.attrs["aria-expanded"],"false");
launch.events.click();send("halo");pageEvents.pagehide();assert(!dialog.open);assert.equal(log.children.length,1);
console.log("XD.AI widget: 5 quick topics, privacy, XSS literal, route allowlist, fallback, length, history bound, clear, close, focus, pagehide — PASS");
