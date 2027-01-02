"use strict";
(()=>{
  const $=id=>document.getElementById("a51-"+id);
  const model=window.FDXAssistant51;
  if(!model||typeof model.respond!=="function"){
    $("state").textContent="Asisten belum tersedia. Gunakan Live Chat admin.";
    return;
  }
  const log=$("messages"),input=$("input"),form=$("form");
  const create=(tag,text,cls)=>{
    const n=document.createElement(tag);
    if(text!==null)n.textContent=text;
    if(cls)n.className=cls;
    return n;
  };
  function add(user,text,urls=[]){
    const article=create("article",null,"a51-message");
    if(user)article.dataset.user="true";
    article.append(create("strong",user?"Anda":"XD.AI"),create("p",text));
    if(urls.length){
      const actions=create("div",null,"a51-links");
      for(const [label,path] of urls){
        const a=create("a",label+" ↗");
        // The response model returns only built-in, same-site routes.
        if(!/^[a-z-]+\.html(?:\?chat=1)?$/.test(path))continue;
        a.setAttribute("href",path);actions.append(a);
      }
      article.append(actions);
    }
    log.append(article);
    while(log.children.length>41)log.firstElementChild.remove();
    log.scrollTop=log.scrollHeight;
  }
  function ask(text){
    const q=text.trim();
    if(q.length===0||Array.from(q).length>500){$("state").textContent="Tulis pertanyaan 1–500 karakter.";window.FDXSfx?.play("warning");return;}
    let answer;
    try{answer=model.respond(q);}catch{
      $("state").textContent="Asisten sedang tidak tersedia. Gunakan Live Chat admin.";window.FDXSfx?.play("warning");return;
    }
    // Do not render or retain a question that looks like it contains private identifiers.
    const redact=answer.redact===true;
    add(true,redact?"[Pertanyaan disembunyikan untuk keamanan]":q);
    add(false,answer.answer,answer.links);window.FDXSfx?.play("answer");
    $("state").textContent="Siap membantu · otomatis";
    input.value="";
  }
  form.addEventListener("submit",e=>{e.preventDefault();ask(input.value);});
  for(const b of $("topics").querySelectorAll("button[data-question]")){
    b.addEventListener("click",()=>ask(b.dataset.question||""));
  }
  function reset(){
    log.replaceChildren();input.value="";
    add(false,"Halo! Aku XD.AI. Pilih topik atau tulis pertanyaan umum tentang FANDIXD.");
    $("state").textContent="Siap membantu · otomatis";
  }
  $("clear").addEventListener("click",()=>{reset();input.focus();});
  window.addEventListener("pagehide",reset);
  form.hidden=false;$("topics").hidden=false;$("clear").disabled=false;
  $("state").textContent="Siap membantu · otomatis";
})();

