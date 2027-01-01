"use strict";
window.FDXPAGE36=(()=>{
 const B=window.FDX32;
 const slugOk=s=>typeof s==="string"&&s.length<=40&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)&&!["admin","index","topup","order","status","api","page"].includes(s);
 const str=(x,max)=>typeof x==="string"&&Array.from(x).length<=max;
 const contentOk=d=>!!d&&typeof d==="object"&&!Array.isArray(d)&&str(d.title,100)&&!!d.title.trim()&&str(d.description,300)&&B.valid("promo",d.blocks);
 const valid=d=>contentOk(d)&&Object.keys(d).length===6&&typeof d.show_menu==="boolean"&&str(d.menu_label,40)&&!/[\x00-\x1f\x7f-\x9f]/.test(d.menu_label)&&(!d.show_menu||!!d.menu_label.trim())&&Number.isInteger(d.menu_order)&&d.menu_order>=1&&d.menu_order<=999;
 const defaults=title=>({title,description:"",show_menu:false,menu_label:Array.from(title).slice(0,40).join(""),menu_order:100,blocks:[]});
 const canonical=d=>JSON.stringify([d.title,d.description,d.show_menu,d.menu_label,d.menu_order,d.blocks.map(b=>[b.id,b.kind,b.hidden,b.title,b.body,b.image,b.href,b.cta])]);
 const url=slug=>slugOk(slug)?"page.html?p="+encodeURIComponent(slug):null;
 return {slugOk,contentOk,valid,defaults,canonical,url};
})();
