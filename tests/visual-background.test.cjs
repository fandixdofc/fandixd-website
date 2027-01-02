"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=process.env.FDX_SITE_ROOT||path.resolve(__dirname,"..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const pages=fs.readdirSync(root).filter(f=>f.endsWith(".html")&&/visual615\.css\?/.test(read(f)));
assert.ok(pages.length>=19,"All public effect-enabled pages should be covered");
const fx=read("visual615.css");
assert.doesNotMatch(fx,/html\.fdx-fx\s+body\s*\{[^}]*\bbackground(?:-image|-color)?\s*:/i,"Effects must never replace the body's original background");
for(const file of pages)assert.match(read(file),/visual615\.css\?v=themefix2/);
console.log("PASS: background preservation rule and cache version ("+pages.length+" pages)");
if(process.argv.includes("--browser"))(async()=>{
 const {chromium}=require("playwright");
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium",headless:true,args:["--no-sandbox"]});
 try{
  for(const width of [390,1366]){
   const page=await browser.newPage({viewport:{width,height:844}});
   for(const file of pages){
    const html=read(file);
    const links=[...html.matchAll(/<link\b[^>]*href="([^"?]+\.css)(?:\?[^"]*)?"[^>]*>/gi)].map(m=>m[1]).filter(x=>!x.includes("://"));
    const inline=[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]);
    await page.setContent("<!DOCTYPE html><html><head>"+links.map(f=>"<style>"+read(f)+"</style>").join("")+inline.map(s=>"<style>"+s+"</style>").join("")+"</head><body><header>FANDIXD</header><main>Content</main><div class='fdx-premium-wallpaper'></div></body></html>");
    const result=await page.evaluate(()=>{
      const root=document.documentElement;
      const snapshot=()=>{const c=getComputedStyle(document.body);return [c.backgroundColor,c.backgroundImage]};
      const results=[];
      for(const themed of [false,true]){
       root.className=themed?"fdx34-active":"";
       root.style.setProperty("--fdx34-bg","#080e19");
       root.style.setProperty("--fdx34-accent","#51dcff");
       root.style.setProperty("--fdx34-surface","#142031");
       const baseline=snapshot();
       for(const mode of ["lite","standard","ultra"]){
        root.classList.add("fdx-fx");
        root.dataset.fdxFxMode=mode;root.dataset.fdxPremium=mode;
        root.dataset.fdxPremiumWallpaper="true";root.dataset.fdxV2Mode=mode==="standard"?"balanced":mode;
        root.dataset.fdxV2Protected="false";root.dataset.fdxV2Aurora="true";
        results.push({themed,mode,baseline,actual:snapshot()});
       }
      }
      return results;
    });
    for(const r of result)assert.deepEqual(r.actual,r.baseline,file+" / "+width+" / "+r.mode+" / theme="+r.themed);
   }
   await page.close();
  }
  console.log("PASS: Chromium computed background unchanged across "+pages.length+" pages, 2 widths, 3 modes, original/admin theme (228 combinations)");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
