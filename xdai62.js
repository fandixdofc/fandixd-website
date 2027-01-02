"use strict";
(()=>{
  const model=window.FDXAssistant51;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const avatar=()=>{const image=el("img","xd62-avatar");image.src="assets/xdai62.webp";image.alt="";image.width=64;image.height=64;image.decoding="async";return image;};
  const react=image=>{image.classList.remove("xd62-react");void image.offsetWidth;image.classList.add("xd62-react");};
  // Existing full-screen assistant retains all its handlers and model.
  const full=document.getElementById("a51-messages");
  if(full){
    const image=document.querySelector(".xd62-identity .xd62-avatar");
    if(image&&"MutationObserver" in window)new MutationObserver(records=>{
      if(records.some(r=>r.addedNodes.length))react(image);
    }).observe(full,{childList:true});
    return;
  }
  // No access to customer data, authentication, analytics, or network APIs.
  if(!model||typeof model.respond!=="function"||typeof HTMLDialogElement==="undefined"||!HTMLDialogElement.prototype.showModal)return;
  const launch=el("button","xd62-launch");launch.type="button";launch.setAttribute("aria-haspopup","dialog");launch.setAttribute("aria-controls","xd62-dialog");launch.setAttribute("aria-expanded","false");launch.setAttribute("aria-label","Buka asisten XD.AI");
  const label=el("span",null,"XD.AI");label.append(el("small",null,"Butuh bantuan?"));launch.append(avatar(),label);
  const dialog=el("dialog","xd62-dialog");dialog.id="xd62-dialog";dialog.setAttribute("aria-labelledby","xd62-title");
  const head=el("header","xd62-head"),identity=el("div","xd62-identity"),image=avatar(),name=el("div"),title=el("h2",null,"XD.AI");title.id="xd62-title";name.append(title,el("p",null,"Asisten FANDIXD · otomatis"));identity.append(image,name);
  const button=(text,cls)=>{const b=el("button",cls,text);b.type="button";return b;};
  const close=button("×","xd62-close");close.setAttribute("aria-label","Tutup XD.AI");head.append(identity,close);
  const log=el("div","xd62-log");log.setAttribute("role","log");log.setAttribute("aria-label","Percakapan XD.AI");log.setAttribute("aria-live","polite");log.setAttribute("aria-relevant","additions");log.tabIndex=0;
  const controls=el("div","xd62-controls"),topics=el("div","xd62-topics"),status=el("p","xd62-status");status.setAttribute("role","status");
  const form=el("form","xd62-form"),input=el("input");input.type="text";input.maxLength=500;input.required=true;input.autocomplete="off";input.placeholder="Tulis pertanyaan…";input.setAttribute("aria-label","Pertanyaan untuk XD.AI (maksimal 500 karakter)");
  const send=button("Kirim");send.type="submit";form.append(input,send);
  const actions=el("div","xd62-actions"),clear=button("Hapus chat");
  const link=(text,href)=>{const a=el("a",null,text);a.href=href;return a;};
  actions.append(clear,link("Halaman penuh ↗","asisten.html"),link("Live Chat admin ↗","akun.html?chat=1"));
  const allowed=/^[a-z-]+\.html(?:\?chat=1)?$/;
  function add(user,text,links=[]){
    const msg=el("article","xd62-msg");if(user)msg.dataset.user="true";
    msg.append(el("strong",null,user?"Anda":"XD.AI"),el("p",null,text));
    if(links.length){const refs=el("div","xd62-links");for(const [label,path] of links){if(allowed.test(path))refs.append(link(label+" ↗",path));}msg.append(refs);}
    log.append(msg);while(log.children.length>41)log.firstElementChild.remove();log.scrollTop=log.scrollHeight;
  }
  function reset(){log.replaceChildren();input.value="";status.textContent="Siap membantu";add(false,"Halo! Aku XD.AI, asisten FANDIXD. Tanyakan layanan, order, harga, akun atau top up. Apa yang bisa kubantu?");}
  function ask(value){
    const q=value.trim();if(!q||Array.from(q).length>500){status.textContent="Tulis pertanyaan 1–500 karakter.";window.FDXSfx?.play("warning");return;}
    try{const answer=model.respond(q);add(true,answer.redact?"[Pertanyaan disembunyikan untuk keamanan]":q);add(false,answer.answer,answer.links);input.value="";status.textContent="Siap membantu";react(image);window.FDXSfx?.play("answer");}
    catch{status.textContent="Asisten belum tersedia. Gunakan Live Chat admin.";window.FDXSfx?.play("warning");}
  }
  for(const [name,q] of [["Layanan","Layanan apa saja?"],["Harga","Berapa harga jasa?"],["Order","Bagaimana cara order?"],["Top up","Cara top up game?"],["Akun","Cara daftar akun?"]]){
    const b=button(name);b.addEventListener("click",()=>ask(q));topics.append(b);
  }
  form.addEventListener("submit",e=>{e.preventDefault();ask(input.value);});
  clear.addEventListener("click",()=>{reset();input.focus();});
  controls.append(topics,form,status,actions,el("p","xd62-note","Asisten otomatis non-generatif. Chat diproses di browser, tidak disimpan atau dikirim. Jangan masukkan data rahasia."));
  dialog.append(head,log,controls);
  launch.addEventListener("click",()=>{if(!dialog.open){dialog.showModal();launch.setAttribute("aria-expanded","true");close.focus();react(image);window.FDXSfx?.play("activation");}});
  close.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>{launch.setAttribute("aria-expanded","false");launch.focus();window.FDXSfx?.play("close");});
  window.addEventListener("pagehide",()=>{reset();if(dialog.open)dialog.close();});
  reset();document.body.append(launch,dialog);
})();
