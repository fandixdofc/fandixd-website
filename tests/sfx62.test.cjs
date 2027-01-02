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
const f=fixture();assert.equal(f.api.get().enabled,false);assert.equal(f.api.get().volume,35);f.click();assert.equal(f.created(),0);
assert.equal(f.api.play('success'),false);f.buttons[0].events.click({isTrusted:false});assert.equal(f.created(),0);f.click(f.action,false);assert.equal(f.created(),0);
f.click();assert.equal(f.created(),1);assert(f.session.has('fandixd.sound.startup.v2'));assert.equal(f.api.types.length,10);
const signatures=[];
for(const type of f.api.types){f.advance();const n=f.count();assert.equal(f.api.play(type),true,type);assert(f.count()>n,type);signatures.push(JSON.stringify(f.starts().slice(n)));}
assert.equal(new Set(signatures).size,10,'distinct sound patterns');
f.advance();const prev=f.count();f.events.pointerover({isTrusted:true,target:f.menu,pointerType:'mouse',relatedTarget:null});assert(f.count()>prev);
f.range.value='80';f.range.events.input();assert.equal(f.api.get().volume,80);assert(Math.abs(f.gains[0].at(-1)-.52)<.001);
f.buttons[1].events.click({isTrusted:true});assert.equal(f.api.get().muted,true);assert.equal(f.gains[0].at(-1),0);assert.equal(f.api.play('answer'),false);
f.advance();f.buttons[1].events.click({isTrusted:true});assert.equal(f.api.get().muted,false);f.range.value='0';f.range.events.input();assert.equal(f.api.play('click'),false);
f.range.value='45';f.range.events.input();f.advance();f.document.hidden=true;f.events.visibilitychange();assert.equal(f.api.play('warning'),false);f.document.hidden=false;f.events.visibilitychange();f.api.reset();assert.equal(f.api.get().enabled,false);assert.equal(f.api.get().volume,35);
const phone=fixture({mobile:true,legacy:true});assert.equal(phone.api.get().enabled,true);phone.click();assert.equal(phone.created(),1);phone.advance();const before=phone.count();phone.events.pointerover({isTrusted:true,target:phone.menu,pointerType:'touch'});assert.equal(phone.count(),before);phone.click();assert(phone.count()>before);
const account=fixture({home:false,stored:{enabled:true,volume:35}});account.click();assert.equal(account.session.size,0);account.advance();assert(account.api.play('success'));
console.log(JSON.stringify({presets:10,distinct:10,autoplayGuard:'pass',mobileTouch:'pass',hoverDesktopOnly:'pass',volume:'pass',mute:'pass',legacyMigration:'pass',hiddenTab:'pass',transactionAudio:'pass'}));
