"use strict";
window.FDXSESSION=(()=>{
 const origin="https://www.fandixd.kdns.fr";
 function create(scope){
  if(!["customer","admin"].includes(scope))throw Error("invalid_scope");
  const slot="fandixd-session-v2-"+scope,legacy="fandixd-customer41-session",cfg=window.FANDIXD_ADMIN_CONFIG||{},base=String(cfg.supabaseUrl||"").replace(/\/$/,""),key=String(cfg.publishableKey||"");
  const enabled=location.origin===origin&&/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  let memory=null,flight=null;
  const valid=s=>s&&typeof s.access==="string"&&s.access.length>20&&typeof s.refresh==="string"&&s.refresh.length>0&&Number.isFinite(s.until)&&typeof s.id==="string";
  function get(store){try{const s=JSON.parse(window[store].getItem(slot)||"null");return valid(s)?s:null;}catch{return null;}}
  function remove(store,k=slot){try{window[store].removeItem(k);}catch{}}
  function read(){if(!enabled)return null;return memory||get("sessionStorage")||get("localStorage");}
  function put(s,store){try{window[store].setItem(slot,JSON.stringify(s));memory=null;return true;}catch{memory=s;return false;}}
  function parse(a,id){if(typeof a?.access_token!=="string"||typeof a?.refresh_token!=="string"||!Number.isFinite(a.expires_in)||a.expires_in<=0||a.expires_in>86400)throw Error("invalid_session");return {id,access:a.access_token,refresh:a.refresh_token,until:Date.now()+a.expires_in*1000};}
  function save(a,remember=true){if(!enabled)throw Error("invalid_origin");const s=parse(a,crypto.randomUUID());remove("localStorage");remove("sessionStorage");if(scope==="customer")remove("sessionStorage",legacy);put(s,remember&&navigator.locks?"localStorage":"sessionStorage");return s;}
  function clear(){const old=read();remove("localStorage");remove("sessionStorage");if(scope==="customer")remove("sessionStorage",legacy);memory=null;return old;}
  async function call(path,body,access){const res=await fetch(base+path,{method:"POST",headers:{apikey:key,"Content-Type":"application/json",...(access?{Authorization:"Bearer "+access}:{})},body:JSON.stringify(body),cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(16000)});let d=null;try{d=await res.json();}catch{}if(!res.ok){const e=Error("auth_request");e.status=res.status;e.code=d?.error_code||d?.code;throw e;}return d;}
  async function refresh(expected,min){
   const s=read();if(!s||s.id!==expected)return null;
   if(s.until>Date.now()+min)return s;
   const persistent=get("localStorage")?.id===s.id,store=persistent?"localStorage":"sessionStorage";
   let a;try{a=await call("/auth/v1/token?grant_type=refresh_token",{refresh_token:s.refresh});}
   catch(e){const cur=read();if(cur?.id===s.id&&cur.refresh!==s.refresh)return cur;if(cur?.id===s.id&&[400,401,403].includes(e.status)){clear();return null;}throw e;}
   const next=parse(a,s.id),cur=read();
   if(!cur||cur.id!==s.id){try{await call("/auth/v1/logout?scope=local",{},next.access);}catch{}return null;}
   if(cur.refresh!==s.refresh)return cur;
   put(next,store);return next;
  }
  async function ensure(min=90000){const s=read();if(!s)return null;if(s.until>Date.now()+min)return s;if(flight)return flight;
   flight=(navigator.locks?navigator.locks.request(slot,()=>refresh(s.id,min)):refresh(s.id,min)).finally(()=>{flight=null;});return flight;
  }
  return {enabled,slot,read,save,clear,ensure};
 }
 return {create};
})();