"use strict";
window.FDX32=(()=>{
 const pages={index:"Beranda",cari:"Cari layanan",faq:"FAQ",promo:"Promo",testimoni:"Testimoni",kontak:"Kontak",panduan:"Panduan",pricelist:"Pricelist"};
 const sections={about:"Tentang",services:"Layanan (wajib)",gallery:"Karya",why:"Keunggulan"};
 const assets=["01-video-editing","02-photo-editing","03-graphic-design","04-social-media","05-digital-services","06-website-development","07-tools-utilities","08-premium-package","09-custom-request","10-digital-consultation","brand-banner","brand-character","brand-logo"].map(x=>"assets/"+x+".webp");
 const links={"":"Tanpa tombol","index.html":"Beranda","cari.html":"Cari layanan","pricelist.html":"Pricelist","promo.html":"Promo","topup.html":"Top Up Game","kontak.html":"Kontak","panduan.html":"Panduan","faq.html":"FAQ"};
 const imageRef=/^cms31\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.jpg$/;
 const imageUrl=v=>{if(assets.includes(v))return v;const base=String(window.FANDIXD_ADMIN_CONFIG?.supabaseUrl||"").replace(/\/$/,"");return imageRef.test(v)&&/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base)?base+"/storage/v1/object/public/fandixd-cms31/"+v.slice(6):null;};
 const labels={text:"Teks",banner:"Pengumuman",image:"Gambar"};
 const defaults=page=>page==="index"?Object.keys(sections).map(id=>({id,kind:"section",hidden:false})): [];
 const isText=(x,max)=>typeof x==="string"&&Array.from(x).length<=max;
 function valid(page,rows){
  if(!Object.hasOwn(pages,page)||!Array.isArray(rows)||rows.length>16)return false;
  const ids=new Set();let custom=0;
  for(const b of rows){
   if(!b||typeof b!=="object"||Array.isArray(b)||typeof b.hidden!=="boolean"||typeof b.id!=="string"||ids.has(b.id))return false;
   ids.add(b.id);
   if(b.kind==="section"){
    if(page!=="index"||!Object.hasOwn(sections,b.id)||(b.id==="services"&&b.hidden)||Object.keys(b).length!==3)return false;
   }else{
    if(++custom>12||!/^custom-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(b.id)||!Object.hasOwn(labels,b.kind)||Object.keys(b).length!==8||!isText(b.title,100)||!isText(b.body,1000)||!isText(b.cta,50)||!Object.hasOwn(links,b.href)||!(b.href?b.cta.trim():"true")||!(b.kind==="image"?(typeof b.image==="string"&&(assets.includes(b.image)||imageRef.test(b.image))):b.image===""))return false;
   }
  }
  return page!=="index"||Object.keys(sections).every(x=>ids.has(x));
 }
 function element(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
 function block(b,preview=false){
  const s=element("section",undefined,"fdx32-block fdx32-"+b.kind);s.id=preview?"preview-"+b.id:b.id;
  if(b.kind==="image"){const im=element("img");im.src=imageUrl(b.image);im.alt=b.title||"Ilustrasi FANDIXD";im.loading="lazy";s.append(im);}
  const d=element("div",undefined,"fdx32-copy");
  if(b.title)d.append(element("h2",b.title));if(b.body)d.append(element("p",b.body));
  if(b.href){const a=element(preview?"span":"a",b.cta,"fdx32-cta");if(!preview)a.href=b.href;d.append(a);}
  s.append(d);return s;
 }
 return {pages,sections,assets,links,labels,defaults,valid,element,block,imageUrl};
})();
