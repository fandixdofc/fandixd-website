"use strict";
(()=>{
  // Original, short, non-musical UI signals. No network, audio assets, microphone or account data.
  if(window.FDXSfx)return;
  const KEY="fandixd.sound.v2",LEGACY="fandixd.visual615.v1",START="fandixd.sound.startup.v2";
  const defaults={enabled:false,muted:false,volume:35};
  function normalize(s){return {enabled:s?.enabled===true,muted:s?.muted===true,volume:Number.isFinite(s?.volume)?Math.max(0,Math.min(100,Math.round(s.volume))):defaults.volume};}
  function initial(){try{const raw=localStorage.getItem(KEY);if(raw!==null)return normalize(JSON.parse(raw));return {...defaults,enabled:JSON.parse(localStorage.getItem(LEGACY)||"null")?.effects?.sound===true};}catch{return {...defaults};}}
  let settings=initial(),context=null,master=null,resuming=null,started=false,startupPending=false,version=0,lastHover=0;
  const listeners=new Set(),sources=new Set(),last=new Map();let ambientWanted=false,ambientSource=null,ambientFilter=null,ambientGain=null;
  const fine=matchMedia("(hover: hover) and (pointer: fine)");
  const home=location.pathname==="/"||location.pathname.endsWith("/index.html");
  const transaction=/^(akun|order|order-otomatis|status|pembayaran|game-status)\.html$/i.test(location.pathname.split("/").pop()||"");
  const presets=Object.freeze({
    startup:[["noise",0,.38,900,260,.08],["triangle",.06,.19,280,730,.08],["sine",.24,.20,900,1150,.08]],
    click:[["triangle",0,.055,690,410,.10]],
    hover:[["sine",0,.035,1040,800,.055]],
    open:[["noise",0,.16,560,1800,.1],["sine",.03,.13,350,720,.06]],
    activation:[["triangle",0,.13,480,950,.10],["sine",.12,.15,980,1420,.085]],
    answer:[["sine",0,.10,980,820,.10],["triangle",.095,.09,1240,1040,.065]],
    theme:[["noise",0,.18,1600,650,.075],["triangle",.035,.18,370,1120,.08]],
    close:[["noise",0,.14,1300,300,.075],["sine",.025,.10,650,250,.055]],
    success:[["sine",0,.14,590,590,.10],["sine",.13,.15,880,880,.10],["triangle",.27,.24,1320,1320,.08]],
    warning:[["triangle",0,.12,380,240,.085],["triangle",.15,.13,330,190,.085]]
  });
  const available=()=>!!(window.AudioContext||window.webkitAudioContext);
  const audible=()=>settings.enabled&&!settings.muted&&settings.volume>0&&!document.hidden;
  function setGain(){if(!master||!context)return;try{master.gain.cancelScheduledValues(context.currentTime);master.gain.setValueAtTime(audible()?settings.volume/100*.65:0,context.currentTime);}catch{}}
  function stopAmbient(){if(ambientSource){try{ambientSource.stop();ambientSource.disconnect();ambientFilter?.disconnect();ambientGain?.disconnect();}catch{}ambientSource=ambientFilter=ambientGain=null;}}
  function syncAmbient(){if(!ambientWanted||!audible()||transaction||context?.state!=="running"){stopAmbient();return;}if(ambientSource)return;
    try{const n=Math.ceil(context.sampleRate*3),buffer=context.createBuffer(1,n,context.sampleRate),samples=buffer.getChannelData(0);let smooth=0;for(let i=0;i<n;i++){smooth=(smooth+(Math.random()*2-1)*.025)/1.025;samples[i]=smooth*3;}const seam=Math.min(1024,n>>2);for(let i=0;i<seam;i++)samples[n-seam+i]=samples[n-seam+i]*(1-i/seam)+samples[0]*(i/seam);
      ambientSource=context.createBufferSource();ambientSource.buffer=buffer;ambientSource.loop=true;ambientFilter=context.createBiquadFilter();ambientFilter.type="lowpass";ambientFilter.frequency.value=350;ambientGain=context.createGain();ambientGain.gain.setValueAtTime(0,context.currentTime);ambientGain.gain.linearRampToValueAtTime(.12,context.currentTime+.6);ambientSource.connect(ambientFilter);ambientFilter.connect(ambientGain);ambientGain.connect(master);ambientSource.start();
    }catch{stopAmbient();}}
  function ambient(value,trusted=false){ambientWanted=value===true;if(!ambientWanted){stopAmbient();return;}if(trusted&&audible()){const result=unlock();Promise.resolve(result).then(ok=>{if(ok)syncAmbient();});}else syncAmbient();}
  function stop(){stopAmbient();version++;for(const source of sources){try{source.stop();}catch{}}sources.clear();last.clear();}
  function publish(save){if(save)try{localStorage.setItem(KEY,JSON.stringify(settings));}catch{}if(!audible())stop();setGain();syncAmbient();document.documentElement.dataset.fdxPremiumSound=String(settings.enabled&&!settings.muted&&settings.volume>0);for(const cb of listeners)try{cb({...settings});}catch{}}
  function update(patch){settings=normalize({...settings,...patch});publish(true);}
  // Resume only from a trusted browser gesture (touch, keyboard or click).
  function unlock(){
    if(!audible()||!available())return false;
    try{
      if(!context||context.state==="closed"){const AC=window.AudioContext||window.webkitAudioContext;context=new AC();master=context.createGain();master.connect(context.destination);setGain();}
      if(context.state==="running")return true;
      if(!resuming)resuming=Promise.resolve(context.resume()).then(()=>context.state==="running").catch(()=>false).finally(()=>{resuming=null;});
      return resuming;
    }catch{return false;}
  }
  function schedule(type){
    if(!audible()||context?.state!=="running"||!presets[type])return false;
    const now=performance.now(),gap=type==="hover"?250:type==="success"||type==="warning"?800:80;
    if(last.has(type)&&now-last.get(type)<gap)return false;
    // Keep hover/click from masking higher-priority feedback.
    if((type==="hover"||type==="click")&&[...last].some(([k,t])=>!["hover","click"].includes(k)&&now-t<350))return false;
    last.set(type,now);const t=context.currentTime+.01;
    try{for(const [wave,offset,duration,from,to,amp] of presets[type]){
      const start=t+offset,end=start+duration,gain=context.createGain();
      gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(amp*2.2,start+Math.min(.018,duration*.3));gain.gain.exponentialRampToValueAtTime(.0001,end);gain.connect(master);
      let source,filter;
      if(wave==="noise"){
        const size=Math.max(1,Math.ceil(context.sampleRate*duration)),buffer=context.createBuffer(1,size,context.sampleRate),data=buffer.getChannelData(0);
        for(let i=0;i<size;i++)data[i]=(Math.random()*2-1)*.6;
        source=context.createBufferSource();source.buffer=buffer;filter=context.createBiquadFilter();filter.type="bandpass";filter.Q.value=.7;filter.frequency.setValueAtTime(from,start);filter.frequency.exponentialRampToValueAtTime(to,end);source.connect(filter);filter.connect(gain);
      }else{source=context.createOscillator();source.type=wave;source.frequency.setValueAtTime(from,start);source.frequency.exponentialRampToValueAtTime(to,end);source.connect(gain);}
      sources.add(source);source.onended=()=>{sources.delete(source);try{source.disconnect();gain.disconnect();filter?.disconnect();}catch{}};source.start(start);source.stop(end+.005);
    }return true;}catch{return false;}
  }
  function play(type){if(!Object.hasOwn(presets,type)||!audible())return false;if(context?.state==="running")return schedule(type);if(resuming){const own=version;resuming.then(ok=>{if(ok&&own===version)schedule(type);});return true;}return false;}
  function startup(){
    if(started||startupPending||!home||!audible())return false;
    try{if(sessionStorage.getItem(START)){started=true;return false;}}catch{}
    const mark=()=>{started=true;try{sessionStorage.setItem(START,"1");}catch{}};
    if(context?.state==="running"){if(!schedule("startup"))return false;mark();return true;}
    if(resuming){startupPending=true;const own=version;resuming.then(ok=>{startupPending=false;if(ok&&own===version&&schedule("startup"))mark();});return true;}
    return false;
  }
  function gesture(e){if(!e.isTrusted||!audible())return false;const result=unlock();Promise.resolve(result).then(ok=>{if(ok)syncAmbient();});return startup();}
  const target=e=>e.target instanceof Element?e.target:null;
  document.addEventListener("click",e=>{
    if(!e.isTrusted)return;const el=target(e);if(!el)return;
    // Settings handle their own feedback; special XD.AI responses come from real handlers.
    if(el.closest(".fdx-sound-settings"))return;
    const wasStartup=gesture(e);
    if(el.closest(".fdx-fx-panel"))return;
    const action=el.closest("button:not(:disabled),a[href],summary,[role=button]");
    if(!action||action.matches("[aria-disabled=true],.disabled")||action.closest(".xd62-launch,.xd62-close,.xd62-topics,.a51-topics,.xd62-form,#a51-form"))return;
    if(action.matches("summary")){play(action.closest("details")?.open?"close":"open");return;}
    if(action.matches("#lightboxClose,.lightbox-close"))return;
    if(action.matches("#menuToggle,[aria-controls][aria-expanded]")||action.matches(".menu-toggle,.nav-toggle")){play(action.getAttribute("aria-expanded")==="true"?"close":"open");return;}
    if(action.matches(".poster-button")){play("open");return;}
    if(!wasStartup)play("click");
  },true);
  document.addEventListener("keydown",e=>{if(e.isTrusted&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&["Enter"," ","Escape","Tab"].includes(e.key))gesture(e);},true);
  document.addEventListener("pointerover",e=>{if(!e.isTrusted||!fine.matches||e.pointerType!=="mouse"||transaction||!audible())return;const el=target(e)?.closest("nav a,nav button,.nav a,.nav button,.fdx-fx-control summary");if(!el||(e.relatedTarget instanceof Node&&el.contains(e.relatedTarget))||performance.now()-lastHover<250)return;lastHover=performance.now();play("hover");},{passive:true});
  document.addEventListener("invalid",e=>{if(e.isTrusted)play("warning");},true);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();setGain();});
  window.addEventListener("pagehide",()=>{stop();if(context?.state==="running")try{context.suspend().catch(()=>{});}catch{}});
  window.addEventListener("storage",e=>{if(e.key===KEY||e.key===null){settings=initial();publish(false);}});
  function mount(container){
    if(!container||container.querySelector(".fdx-sound-settings"))return;
    const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
    const section=make("fieldset","fdx-sound-settings");section.append(make("legend",null,"Sound Effects"));
    const buttons=make("div","fdx-sound-buttons"),enable=make("button",null,"Suara interaksi"),mute=make("button",null,"Mute"),preview=make("button",null,"Tes suara");
    for(const b of [enable,mute,preview])b.type="button";
    const volume=make("input");volume.type="range";volume.min="0";volume.max="100";volume.step="5";volume.setAttribute("aria-label","Volume efek suara");
    const val=make("output","fdx-sound-value"),label=make("label","fdx-sound-volume");label.append(make("span",null,"Volume"),volume,val);
    const hint=make("p","fdx-sound-hint","Suara opsional. Startup pada sentuhan/klik pertama; hover hanya desktop. Tes suara bukan konfirmasi transaksi.");
    function sync(s){enable.setAttribute("aria-pressed",String(s.enabled));mute.setAttribute("aria-pressed",String(s.muted));mute.textContent=s.muted?"Unmute":"Mute";volume.value=String(s.volume);val.textContent=s.volume+"%";preview.disabled=!s.enabled||s.muted||s.volume===0||!available();enable.disabled=!available();mute.disabled=!available();volume.disabled=!available();if(!available())hint.textContent="Browser ini tidak mendukung Web Audio.";}
    enable.addEventListener("click",e=>{update({enabled:!settings.enabled});if(e.isTrusted&&settings.enabled){Promise.resolve(unlock()).then(ok=>{if(ok)syncAmbient();});if(!startup())play("activation");}});
    mute.addEventListener("click",e=>{update({muted:!settings.muted});if(e.isTrusted&&!settings.muted&&settings.enabled){Promise.resolve(unlock()).then(ok=>{if(ok)syncAmbient();});if(!startup())play("click");}});
    volume.addEventListener("input",()=>update({volume:Number(volume.value)}));
    volume.addEventListener("change",e=>{if(e.isTrusted&&audible()){unlock();if(!startup())play("click");}});
    preview.addEventListener("click",e=>{if(e.isTrusted){unlock();play("activation");}});
    buttons.append(enable,mute,preview);section.append(buttons,label,hint);container.append(section);listeners.add(sync);sync(settings);
  }
  window.FDXSfx=Object.freeze({play,mount,ambient,get:()=>({...settings}),reset:()=>{settings={...defaults};publish(true);},types:Object.freeze(Object.keys(presets))});
  publish(false);
  // Standalone assistant doesn't load the visual controller. Give it the same controls.
  if(document.querySelector(".a51")&&!document.querySelector('script[src*="visual615.js"]')){const spot=document.querySelector(".a51-side");if(spot)mount(spot);}
})();

