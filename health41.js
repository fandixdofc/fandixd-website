"use strict";
(() => {
  const stamp = v => typeof v==="string" && Number.isFinite(Date.parse(v)) ? new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(v))+" WIB" : "Belum ada";
  const age = (v,now) => typeof v==="string" && Number.isFinite(Date.parse(v)) && Date.parse(v)<=now+60000 ? Math.max(0,now-Date.parse(v))/3600000 : null;
  const catalog = (c,now) => {
    if(!c || typeof c.fresh!=="boolean" || typeof c.paused!=="boolean") return ["idle","Data belum tersedia"];
    const hours=age(c.synced_at,now);
    if(c.paused) return ["bad","Dijeda"];
    if(c.has_error===true) return ["bad","Ada kesalahan"];
    if(!c.fresh || hours===null || hours>=8) return ["bad","Cache tidak segar"];
    if(hours>=6) return ["warn","Perlu diperiksa"];
    return ["ok","Terbarui"];
  };
  function mount({base}){
    const $=id=>document.getElementById("h41-"+id);
    const dash=document.getElementById("dashboard"), screen=document.querySelector('[data-screen="systems"]');
    let sequence=0, controller=null, timer=null, details=null, count=null;
    const put=(id,state,value,detail)=>{$(id).dataset.state=state;$(id).textContent=value;$(id+"-detail").textContent=detail;};
    const visible=()=>!dash.hidden&&!screen.hidden&&!document.hidden;
    function domain(){
      const https=location.protocol==="https:", online=navigator.onLine;
      put("domain",https&&online?"ok":"warn",!online?"Perangkat offline":https?"HTTPS aktif":"Tanpa HTTPS",location.hostname+" · "+(online?"Perangkat melaporkan online":"Periksa koneksi perangkat"));
    }
    function showAdmin(){
      if(!details)return;
      const c=details.catalog,w=details.worker,now=Date.now();
      const [state,label]=catalog(c,now);
      put("sync",state,label,c?"Sinkron: "+stamp(c.synced_at)+" · Percobaan: "+stamp(c.last_attempt)+" · "+count+" produk tersimpan. Data admin: "+stamp(details.as_of):"Data katalog belum tersedia.");
      const elapsed=age(details.as_of,now);
      const old=elapsed===null||elapsed>=5/60;
      const healthy=w?.online===true;
      put("worker",!w||old?"idle":healthy?"ok":"warn",!w?"Belum tersedia":old?"Data perlu dimuat ulang":healthy?"Heartbeat aktif":"Heartbeat tidak aktif","Heartbeat: "+stamp(w?.heartbeat)+" · Data admin: "+stamp(details.as_of));
    }
    function stop(){
      sequence++;controller?.abort();controller=null;clearInterval(timer);timer=null;$("refresh").disabled=false;
    }
    async function check(){
      if(!visible()||controller)return;
      domain();showAdmin();
      const n=++sequence, abort=new AbortController();controller=abort;$("refresh").disabled=true;
      put("public","idle","Memeriksa…","Mengambil data katalog publik.");
      const timeout=setTimeout(()=>abort.abort(),12000);
      try{
        if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base))throw Error("config");
        const res=await fetch(base+"/functions/v1/fandixd-omni-sync",{method:"GET",cache:"no-store",credentials:"omit",redirect:"error",signal:abort.signal});
        if(n!==sequence||!visible())return;
        if(!res.ok){put("public","bad","HTTP "+res.status,"Endpoint katalog menolak atau gagal merespons. Cek log Supabase.");return;}
        const d=await res.json();if(n!==sequence||!visible())return;
        if(!d||typeof d.fresh!=="boolean"||typeof d.paused!=="boolean"||!Number.isSafeInteger(d.count)||d.count<0||!Array.isArray(d.games))throw Error("format");
        const [state,label]=catalog(d,Date.now());
        put("public",state==="ok"&&d.count===0?"warn":state,state==="ok"&&d.count===0?"Katalog kosong":label,"HTTP "+res.status+" · "+d.count+" produk ditampilkan · "+stamp(d.synced_at));
      }catch(e){if(n===sequence&&visible())put("public","bad","Tidak dapat diperiksa",abort.signal.aborted?"Waktu tunggu habis.":"Koneksi gagal atau respons tidak sesuai. Periksa endpoint dan CORS.");}
      finally{
        clearTimeout(timeout);
        if(n===sequence){controller=null;$("refresh").disabled=false;if(visible())$("checked").textContent="Cek katalog terakhir: "+stamp(new Date().toISOString());}
      }
    }
    function reconcile(){
      if(!visible()){stop();return;}
      if(timer===null){check();timer=setInterval(check,60000);}
    }
    const obs=new MutationObserver(reconcile);obs.observe(dash,{attributes:true,attributeFilter:["hidden"]});obs.observe(screen,{attributes:true,attributeFilter:["hidden"]});
    document.addEventListener("visibilitychange",reconcile);
    window.addEventListener("online",()=>{if(visible())check();});
    window.addEventListener("offline",()=>{if(visible())domain();});
    $("refresh").addEventListener("click",check);
    return {
      render(data,n){details=data;count=n;showAdmin();},
      unavailable(){details=null;count=null;put("sync","idle","Data admin tidak tersedia","Muat ulang untuk memeriksa data admin.");put("worker","idle","Data admin tidak tersedia","Muat ulang untuk memeriksa heartbeat.");},
      reset(){stop();details=null;count=null;put("sync","idle","—","—");put("worker","idle","—","—");put("public","idle","Belum diperiksa","Buka menu ini untuk memeriksa endpoint.");put("domain","idle","—","—");$("checked").textContent="";}
    };
  }
  window.FDXHEALTH41={mount};
})();
