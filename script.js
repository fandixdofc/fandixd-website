const toggle=document.getElementById('menuToggle');
const nav=document.getElementById('nav');
toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');}));
document.getElementById('year').textContent=new Date().getFullYear();
const progress=document.getElementById('pageProgress');
const updateProgress=()=>{const max=document.documentElement.scrollHeight-innerHeight;progress.style.width=(max>0?scrollY/max*100:0)+'%';};
addEventListener('scroll',updateProgress,{passive:true});updateProgress();
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
// Rotating headline word
const words=['DESIGN','EDITING','DIGITAL','INNOVATION'];let wi=0;const typed=document.getElementById('typedWord');
setInterval(()=>{wi=(wi+1)%words.length;typed.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:420});typed.textContent=words[wi];},1900);
// Poster lightbox
const lightbox=document.getElementById('lightbox'),lightboxImage=document.getElementById('lightboxImage'),lightboxTitle=document.getElementById('lightboxTitle');
document.querySelectorAll('.poster-button').forEach(button=>button.addEventListener('click',()=>{lightboxImage.src=button.dataset.image;lightboxTitle.textContent=button.dataset.title;lightbox.classList.add('open');lightbox.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';}));
function closeLightbox(){lightbox.classList.remove('open');lightbox.setAttribute('aria-hidden','true');document.body.style.overflow='';}
document.getElementById('lightboxClose').addEventListener('click',closeLightbox);lightbox.addEventListener('click',e=>{if(e.target===lightbox)closeLightbox();});addEventListener('keydown',e=>{if(e.key==='Escape')closeLightbox();});
// Subtle pointer tilt on larger screens
if(matchMedia('(hover:hover) and (pointer:fine)').matches){document.querySelectorAll('.service-card').forEach(card=>{card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform=`translateY(-5px) rotateX(${-y*3}deg) rotateY(${x*3}deg)`;});card.addEventListener('pointerleave',()=>card.style.transform='');});}
// Lightweight animated star particles
const canvas=document.getElementById('particles'),ctx=canvas.getContext('2d');let particles=[];let cw=0,ch=0;
function resize(){const dpr=Math.min(devicePixelRatio||1,2);cw=innerWidth;ch=innerHeight;canvas.width=cw*dpr;canvas.height=ch*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);particles=Array.from({length:Math.min(75,Math.floor(cw/18))},()=>({x:Math.random()*cw,y:Math.random()*ch,r:Math.random()*1.5+.35,v:Math.random()*.28+.08,a:Math.random()*.5+.15}));}
function draw(){ctx.clearRect(0,0,cw,ch);for(const p of particles){p.y-=p.v;if(p.y<0){p.y=ch;p.x=Math.random()*cw;}ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=`rgba(53,190,255,${p.a})`;ctx.shadowBlur=8;ctx.shadowColor='#168fff';ctx.fill();}requestAnimationFrame(draw);}
resize();draw();addEventListener('resize',resize,{passive:true});

// Portfolio category filters
const portfolioFilters=document.querySelectorAll('.portfolio-filter');
const portfolioItems=document.querySelectorAll('.portfolio-item');
portfolioFilters.forEach(button=>button.addEventListener('click',()=>{
  const filter=button.dataset.filter;
  portfolioFilters.forEach(item=>item.classList.toggle('active',item===button));
  portfolioItems.forEach(item=>{
    const show=filter==='all'||item.dataset.category===filter;
    item.classList.toggle('is-hidden',!show);
  });
}));
