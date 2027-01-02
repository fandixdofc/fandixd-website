"use strict";
(() => {
  const sources={public:"Katalog pelanggan",sync:"Sinkronisasi Omnisaku",worker:"Worker nickname",domain:"Domain & koneksi"};
  const stamp=t=>new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(t))+" WIB";
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
  function mount({switchTab}){
    const $=id=>document.getElementById("n42-"+id),dash=document.getElementById("dashboard");
    let entries=[],open=new Map(),seen=new Set(),checked=new Set();
    function render(){
      const unread=entries.filter(x=>!x.read).length;
      $("unread").textContent=String(unread);$("active").textContent=String([...open.values()].filter(x=>x.level==="bad"||x.level==="warn").length);
      for(const id of ["badge","nav-count"]){$(id).textContent=String(unread);$(id).hidden=unread===0;}
      $("open").setAttribute("aria-label","Notifikasi: "+unread+" belum dibaca");
      $("read-all").disabled=unread===0;
      const filter=$("filter").value;
      const rows=entries.filter(x=>filter==="unread"?!x.read:filter==="active"?x.active:true);
      $("list").replaceChildren();
      $("status").textContent=checked.size?"Sumber yang telah memberi hasil: "+checked.size+" dari 4.":"Menunggu hasil pemeriksaan sistem.";
      if(!rows.length){$("list").append(el("p",entries.length?"Tidak ada notifikasi pada filter ini.":checked.size?"Belum ada peringatan yang terdeteksi dari hasil pemeriksaan.":"Belum ada hasil pemeriksaan.","n42-empty"));return;}
      for(const x of rows){
        const item=el("article",null,"n42-item");item.dataset.level=x.level;
        const top=el("div",null,"n42-item-head");
        top.append(el("span",x.level==="ok"?"Pulih":x.level==="idle"?"Belum diverifikasi":x.level==="bad"?"Gangguan":"Peringatan","n42-level"),el("span",x.read?"Dibaca":"Belum dibaca"));
        item.append(top,el("h3",sources[x.source]+": "+x.label),el("p",x.detail),el("p","Terdeteksi: "+stamp(x.first)+" · Diperbarui: "+stamp(x.last)));
        if(!x.read){const b=el("button","Tandai dibaca","secondary");b.type="button";b.addEventListener("click",()=>{x.read=true;render();});item.append(b);}
        $("list").append(item);
      }
    }
    function update(source,level,label,detail){
      if(dash.hidden||!Object.hasOwn(sources,source))return;
      const old=open.get(source),now=Date.now();
      if(level==="idle"){
        if(old&&old.level!=="idle"){old.level="idle";old.detail="Hasil sebelumnya belum dapat diverifikasi. Muat ulang untuk memeriksa kembali.";old.last=now;render();}
        return;
      }
      checked.add(source);
      if(level==="ok"){
        if(old){old.level="ok";old.active=false;old.label="Kondisi kembali normal";old.detail=detail;old.last=now;old.read=false;open.delete(source);entries=entries.filter(x=>x!==old);entries.unshift(old);}
        if(old||!seen.has(source)){seen.add(source);render();}return;
      }
      if(level!=="warn"&&level!=="bad")return;
      seen.add(source);
      if(old){
        const changed=old.level!==level||old.label!==label;
        old.level=level;old.label=label;old.detail=detail;old.last=now;
        if(changed){old.read=false;entries=entries.filter(x=>x!==old);entries.unshift(old);}
        render();return;
      }
      const entry={source,level,label,detail,first:now,last:now,read:false,active:true};
      open.set(source,entry);entries.unshift(entry);
      if(entries.length>50){for(let i=entries.length-1;i>=0;i--){if(!entries[i].active){entries.splice(i,1);break;}}}
      render();
    }
    $("open").addEventListener("click",()=>switchTab("notifications"));
    $("system").addEventListener("click",()=>switchTab("systems"));
    $("filter").addEventListener("change",render);
    $("read-all").addEventListener("click",()=>{entries.forEach(x=>x.read=true);render();});
    function reset(){entries=[];open.clear();seen.clear();checked.clear();$("filter").value="all";render();}
    reset();return {update,reset};
  }
  window.FDXNOTIFICATIONS42={mount};
})();