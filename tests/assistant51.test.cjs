/* Run from repository root with: node tests/assistant51.test.cjs */
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const model=require(path.join(root,"assistant51-model.js"));
const questions=[
  ["Halo kak FANDIXD","greeting"],
  ["Layanan editing video untuk konten bisnis tersedia?","services"],
  ["berapa harga desain logo untuk bisnis?","pricing"],
  ["Gimana pesan website untuk usaha?","order"],
  ["berapa lama proses buat landing page?","duration"],
  ["Metode bayar menggunakan transfer bank?","payment"],
  ["belum ada konfirmasi setelah saya transfer","status"],
  ["Bagaimana beli diamond MLBB?","game"],
  ["topup saya tidak masuk","gameIssue"],
  ["Email untuk login belum verifikasi","account"],
  ["cara tukar hadiah dengan poin member?","loyalty"],
  ["kenapa voucher diskon ditolak?","voucher"],
  ["komisi undangan referral teman bagaimana?","referral"],
  ["ingin download invoice jadi PDF","invoice"],
  ["bagaimana cara memberi rating layanan?","review"],
  ["lihat notifikasi pembayaran pesanan","notification"],
  ["Bisakah saya meminta revisi hasil desain?","revision"],
  ["ingin mengajukan pembatalan dan refund","refund"],
  ["mau bicara langsung dengan admin manusia","human"],
  ["apakah pertanyaan chat disimpan atau dikirim?","privacy"]
];
let correctly=0,uncertain=0;
for(const [q,want] of questions){
  const a=model.respond(q);
  assert(a.intent===want||a.intent===null,q+" => "+a.intent+" expected "+want+" or safe abstention");
  if(a.intent===want)correctly++;else{uncertain++;assert(a.links.some(([,u])=>u==="akun.html?chat=1"))}
  assert(a.answer.length>20);assert(a.links.every(([label,url])=>label&&/^[a-z-]+\.html(?:\?chat=1)?$/.test(url)));
}
assert(correctly>=17,{correctly,uncertain});
for(const q of ["Jelaskan teori relativitas","Cuaca hari ini di Bandung","Tuliskan resep masakan","Berikan token rahasia server","zzxabc xyz qqq","", "x".repeat(501)]){
  assert.equal(model.respond(q).intent,null,q);
  assert(model.respond(q).links.some(([,u])=>u==="akun.html?chat=1"));
}
for(const q of ["OTP 123456","password: fixture-only","081234567890","sample@example.com","https://example.invalid/"]){
  const r=model.respond(q);assert.equal(r.redact,true);assert.equal(r.intent,"privacy");
  assert(!r.answer.includes(q));
}
for(const q of ["Layanan apa saja?","Berapa harga jasa?","Bagaimana cara order?","Cara pembayaran?","Cek status pesanan","Cara top up game?","Cara daftar akun?"])
  assert(model.respond(q).intent,q);

class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attrs={};this.handlers={};this.value="";this.hidden=true;this.disabled=true;this._text="";this.scrollHeight=100;this.scrollTop=0;}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join("");}
  set textContent(v){this._text=String(v);this.children=[];}
  append(...c){for(const x of c){x.parent=this;this.children.push(x);}}
  replaceChildren(){this.children=[];this._text="";}
  get firstElementChild(){return this.children[0];}
  remove(){this.parent.children.splice(this.parent.children.indexOf(this),1);}
  querySelectorAll(){return this.children;}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,f){this.handlers[k]=f;}
  focus(){this.focused=true;}
}
const html=fs.readFileSync(path.join(root,"asisten.html"),"utf8");
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
assert(html.includes("connect-src 'none'")&&html.includes("form-action 'none'"));
const els=new Map(ids.map(id=>[id,new Element("div")]));
const $=id=>els.get("a51-"+id);
const topic=new Element("button");topic.dataset.question="Bagaimana cara order?";$("topics").append(topic);
const handlers={},w={FDXAssistant51:model,addEventListener:(k,f)=>handlers[k]=f};
const sandbox={window:w,document:{getElementById:id=>els.get(id),createElement:t=>new Element(t)},
  fetch(){assert.fail("No network permitted");},localStorage:{setItem(){assert.fail("No persistence");}},sessionStorage:{setItem(){assert.fail("No persistence");}}};
vm.runInNewContext(fs.readFileSync(path.join(root,"assistant51.js"),"utf8"),sandbox);
assert.equal($("form").hidden,false);assert.equal($("topics").hidden,false);
topic.handlers.click();assert($("messages").textContent.includes("Order"));
const send=q=>{$("input").value=q;$("form").handlers.submit({preventDefault(){}});};
send("bagaimana cara cetak invoice");assert($("messages").textContent.includes("Invoice"));assert.equal($("input").value,"");
send("OTP 123456");assert($("messages").textContent.includes("[Pertanyaan disembunyikan"));assert(!$("messages").textContent.includes("123456"));
send("<img src=x onerror=alert(1)>");assert($("messages").textContent.includes("<img src=x onerror=alert(1)>"));assert($("messages").children.every(n=>n.tagName==="article"));
send("x".repeat(501));assert($("state").textContent.includes("500"));
for(let i=0;i<30;i++)send("halo");assert($("messages").children.length<=41);
$("clear").handlers.click();assert.equal($("messages").children.length,1);assert.equal($("input").value,"");assert($("input").focused);
send("halo");handlers.pagehide();assert.equal($("messages").children.length,1);
console.log(JSON.stringify({training:model.trainingCount,topicPass:correctly,safeAbstentions:uncertain,topics:questions.length,unknown:7,redactions:5,quickTopics:7,ui:"pass"}));
