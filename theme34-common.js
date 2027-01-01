"use strict";
window.FDXTHEME34=(()=>{
 const fonts={original:null,system:'system-ui,-apple-system,"Segoe UI",sans-serif',arial:'Arial,sans-serif',serif:'Georgia,"Times New Roman",serif',mono:'"Courier New",monospace'};
 const radii={original:null,sharp:"4px",soft:"14px",round:"24px"};
 const defaults={enabled:false,bg:"#080e19",surface:"#111d2d",accent:"#5ee4ff",font:"original",radius:"original"};
 const presets={
  original:{...defaults},
  ocean:{enabled:true,bg:"#080e19",surface:"#111d2d",accent:"#5ee4ff",font:"system",radius:"soft"},
  violet:{enabled:true,bg:"#150b22",surface:"#261b3c",accent:"#d6b3ff",font:"system",radius:"round"},
  emerald:{enabled:true,bg:"#071711",surface:"#102b23",accent:"#63f0b5",font:"system",radius:"soft"},
  crimson:{enabled:true,bg:"#190a12",surface:"#321921",accent:"#ff9aa9",font:"system",radius:"sharp"},
  amber:{enabled:true,bg:"#171109",surface:"#2b2114",accent:"#ffd28a",font:"system",radius:"soft"}
 };
 function luma(hex){return [1,3,5].map((i,n)=>{const c=parseInt(hex.slice(i,i+2),16)/255;return [0.2126,0.7152,0.0722][n]*(c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4));}).reduce((a,b)=>a+b,0);}
 function ratio(t){return (luma(t.accent)+.05)/(Math.max(luma(t.bg),luma(t.surface),luma("#07111d"))+.05);}
 function valid(t){return !!t&&typeof t==="object"&&!Array.isArray(t)&&Object.keys(t).length===6&&typeof t.enabled==="boolean"&&["bg","surface","accent"].every(k=>typeof t[k]==="string"&&/^#[0-9a-f]{6}$/i.test(t[k]))&&Object.hasOwn(fonts,t.font)&&typeof t.font==="string"&&Object.hasOwn(radii,t.radius)&&typeof t.radius==="string"&&luma(t.bg)<=.10&&luma(t.surface)<=.10&&ratio(t)>=4.5;}
 const canonical=t=>JSON.stringify([t.enabled,t.bg.toLowerCase(),t.surface.toLowerCase(),t.accent.toLowerCase(),t.font,t.radius]);
 function style(el,t){
  if(!valid(t))return false;
  for(const [k,v] of Object.entries({bg:t.bg,surface:t.surface,accent:t.accent,font:fonts[t.font],radius:radii[t.radius]})){if(v)el.style.setProperty("--fdx34-"+k,v);else el.style.removeProperty("--fdx34-"+k);}
  el.classList.toggle("fdx34-font",!!fonts[t.font]);el.classList.toggle("fdx34-radius",!!radii[t.radius]);return true;
 }
 return {defaults,presets,fonts,radii,luma,ratio,valid,canonical,style};
})();
