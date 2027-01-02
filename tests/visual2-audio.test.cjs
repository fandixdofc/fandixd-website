// Node controller test; Web Audio nodes are mocked, no audio output or network.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'..','sfx62.js'),'utf8');
function fixture({mobile=false,legacy=false,stored=null,home=true}={}){
 let clock=2000,audios=0,stops=0,starts=[],gains=[],session=new Map(),store=new Map(),events={},wevents={};
 if(legacy)store.set('fandixd.visual615.v1','{"effects":{"sound":true}}');
 if(stored)store.set('fandixd.sound.v2',JSON.stringify(stored));
 class Element{
   constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.events={};this.classes='';this.value='';}
   append(...n){this.children.push(...n);}
   addEventListener(k,f){this.events[k]=f;}setAttribute(k,v){this.attrs[k]=v;}
   getAttribute(k){return this.attrs[k]??null;}querySelector(){return null;}
   closest(s){if(this.kind==='menu'&&s.includes('nav a'))return this;if(this.kind==='button'&&s.includes('button:not'))return this;return null;}
   matches(){return false;}contains(){return false;}
 }
 const param=arr=>({setValueAtTime(v){arr.push(v)},linearRampToValueAtTime(v){arr.push(v)},exponentialRampToValueAtTime(v){arr.push(v)},cancelScheduledValues(){}});
 class AudioContext{
   constructor(){audios++;this.sampleRate=1000;this.currentTime=0;this.state='running';this.destination={}}
   createGain(){const vals=[];gains.push(vals);return {gain:param(vals),connect(){},disconnect(){}}}
   createOscillator(){const vals=[];return {frequency:param(vals),type:'sine',connect(){},disconnect(){},start(){starts.push(['osc',this.type,vals.slice()])},stop(){stops++;}}}
   createBuffer(n,s){return {getChannelData:()=>new Float32Array(s)}}createBufferSource(){return {connect(){},disconnect(){},start(){starts.push(['noise'])},stop(){stops++}}}
   createBiquadFilter(){return {frequency:param([]),Q:{value:0},connect(){},disconnect(){}}}
   suspend(){this.state='suspended';return Promise.resolve()}resume(){this.state='running';return Promise.resolve()}
 }
 const document={hidden:false,documentElement:{dataset:{}},querySelector:()=>null,createElement:t=>new Element(t),addEventListener:(k,f)=>events[k]=f};
 const window={AudioContext,addEventListener:(k,f)=>wevents[k]=f};
 const storage=map=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)});
 vm.runInNewContext(code,{window,document,Element,Node:Element,location:{pathname:home?'/index.html':'/akun.html'},matchMedia:()=>({matches:!mobile}),localStorage:storage(store),sessionStorage:storage(session),performance:{now:()=>clock},Float32Array,Math,Promise});
 const api=window.FDXSfx,container=new Element('div');api.mount(container);let fields=container.children[0],buttons=fields.children[1].children,range=fields.children[2].children[1];
 const action=new Element('button');action.kind='button';const menu=new Element('a');menu.kind='menu';
 const click=(el=action,trusted=true)=>events.click({isTrusted:trusted,target:el});
 return {api,document,events,wevents,click,action,menu,buttons,range,advance:(n=1000)=>clock+=n,starts:()=>starts.slice(),count:()=>starts.length,created:()=>audios,stopCount:()=>stops,gains,store,session};
}
(async()=>{
 const f=fixture({stored:{enabled:true,muted:false,volume:35}});f.api.ambient(true);assert.equal(f.created(),0);assert.equal(f.count(),0);
 f.click();await Promise.resolve();await Promise.resolve();assert.equal(f.created(),1);const after=f.count();assert(after>0);
 f.api.ambient(true);assert.equal(f.count(),after,"ambient must not create duplicate loops");
 const stops=f.stopCount();f.buttons[1].events.click({isTrusted:true});assert(f.stopCount()>stops);assert.equal(f.gains[0].at(-1),0);
 f.api.ambient(true);assert.equal(f.count(),after);f.buttons[1].events.click({isTrusted:true});await Promise.resolve();await Promise.resolve();assert(f.count()>after);
 const z=f.stopCount();f.document.hidden=true;f.events.visibilitychange();assert(f.stopCount()>z);
 const a=fixture({home:false,stored:{enabled:true,volume:35}});a.api.ambient(true);a.click();await Promise.resolve();const n=a.count();a.api.ambient(true);assert.equal(a.count(),n,"ambient blocked in transaction page");
 console.log("PASS: ambient requires trusted unlock, one loop, master mute/volume, hidden/tab and transaction guards");
})().catch(e=>{console.error(e);process.exit(1)});
