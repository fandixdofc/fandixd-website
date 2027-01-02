// Run with Node + Playwright + Chromium (PLAYWRIGHT_MODULE and CHROMIUM_PATH optional).
const { chromium }=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const root=process.env.FDX_TEST_ROOT||path.resolve(__dirname,"..");
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,"http://localhost").pathname;
  const file=path.resolve(root,"."+pathname);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  const mime={".html":"text/html",".js":"application/javascript",".css":"text/css",".webp":"image/webp"}[path.extname(file)]||"application/octet-stream";
  res.writeHead(200,{"Content-Type":mime});fs.createReadStream(file).pipe(res);
});
(async()=>{
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const base="http://127.0.0.1:"+server.address().port;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
  try{
    let checks=0;
    for(const size of [{width:320,height:568},{width:390,height:844},{width:1280,height:800}]){
      const page=await browser.newPage({viewport:size,reducedMotion:"reduce"});
      const errors=[];page.on("pageerror",e=>errors.push(e.message));
      await page.route("**/*",route=>route.request().url().startsWith(base)?route.continue():route.abort());
      await page.goto(base+"/index.html");await page.locator("#fdx-loading61").waitFor({state:"detached"});
      const open=page.getByRole("button",{name:"Buka asisten XD.AI"});await open.click();
      const dialog=page.getByRole("dialog",{name:"XD.AI"});await dialog.waitFor();
      const box=await dialog.boundingBox();assert(box.x>=0&&box.y>=0&&box.x+box.width<=size.width+1&&box.y+box.height<=size.height+1);
      const input=dialog.getByRole("textbox");assert(await input.isVisible());
      assert(await dialog.locator("img").evaluate(i=>i.complete&&i.naturalWidth===512));
      assert.equal(await dialog.locator("img").evaluate(i=>getComputedStyle(i).animationName),"none");
      await dialog.getByRole("button",{name:"Order",exact:true}).click();
      assert.match(await dialog.locator(".xd62-log").innerText(),/order/i);
      await input.fill("Bagaimana beli diamond MLBB?");await input.press("Enter");
      assert(await dialog.locator("a[href='topup.html']").count()>0);
      await input.fill("OTP 123456");await input.press("Enter");
      assert.match(await dialog.locator(".xd62-log").innerText(),/disembunyikan/);
      assert(!((await dialog.locator(".xd62-log").innerText()).includes("123456")));
      await input.fill("<img src=x onerror=alert(1)>");await input.press("Enter");
      assert.equal(await dialog.locator(".xd62-log img").count(),0);
      assert((await dialog.locator(".xd62-log").innerText()).includes("<img src=x onerror=alert(1)>"));
      await input.fill("Jelaskan teori relativitas");await input.press("Enter");
      assert(await dialog.locator("a[href='akun.html?chat=1']").count()>0);
      await dialog.getByRole("button",{name:"Hapus chat"}).click();
      assert.equal(await dialog.locator(".xd62-msg").count(),1);
      await page.keyboard.press("Escape");assert(!(await dialog.isVisible()));
      assert.equal(await open.getAttribute("aria-expanded"),"false");
      assert.equal(await open.evaluate(e=>document.activeElement===e),true);
      await open.click();await dialog.getByRole("button",{name:"Tutup XD.AI"}).click();assert(!(await dialog.isVisible()));
      assert(!errors.some(e=>/xd62|FDXAssistant51|xdai62/i.test(e)),errors.join(";"));
      checks+=13;await page.close();
    }
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.route("**/*",route=>route.request().url().startsWith(base)?route.continue():route.abort());
    for(const f of ["faq.html","kontak.html"]){await page.goto(base+"/"+f);await page.locator("#fdx-loading61").waitFor({state:"detached"});await page.getByRole("button",{name:"Buka asisten XD.AI"}).click();assert(await page.getByRole("dialog").isVisible());checks++;}
    await page.goto(base+"/asisten.html");await page.locator("#fdx-loading61").waitFor({state:"detached"});
    assert.equal(await page.title(),"XD.AI — AI Customer Service | FANDIXD");
    assert(await page.locator(".xd62-avatar").evaluate(i=>i.complete&&i.naturalWidth===512));
    await page.getByRole("button",{name:"Layanan",exact:true}).click();assert.match(await page.locator("#a51-messages").innerText(),/FANDIXD menyediakan/);
    assert.equal(await page.locator(".xd62-avatar").evaluate(i=>getComputedStyle(i).animationName),"xd62-react");
    await page.getByRole("button",{name:"Hapus chat"}).click();assert.equal(await page.locator("#a51-messages article").count(),1);checks+=5;
    console.log(JSON.stringify({checks,viewports:[320,390,1280],widgetPages:3,fullAssistant:"pass",privacy:"pass",xss:"pass",reducedMotion:"pass",focus:"pass"}));
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
