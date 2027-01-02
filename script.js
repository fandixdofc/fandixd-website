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
setInterval(()=>{if(document.hidden||document.documentElement.dataset.fdxFxMode==='lite'||matchMedia('(prefers-reduced-motion:reduce)').matches)return;wi=(wi+1)%words.length;typed.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:420});typed.textContent=words[wi];},1900);
// Poster lightbox
const lightbox=document.getElementById('lightbox'),lightboxImage=document.getElementById('lightboxImage'),lightboxTitle=document.getElementById('lightboxTitle');
document.querySelectorAll('.poster-button').forEach(button=>button.addEventListener('click',()=>{lightboxImage.src=button.dataset.image;lightboxTitle.textContent=button.dataset.title;lightbox.classList.add('open');lightbox.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';}));
function closeLightbox(){if(lightbox.classList.contains('open'))window.FDXSfx?.play('close');lightbox.classList.remove('open');lightbox.setAttribute('aria-hidden','true');document.body.style.overflow='';}
document.getElementById('lightboxClose').addEventListener('click',closeLightbox);lightbox.addEventListener('click',e=>{if(e.target===lightbox)closeLightbox();});addEventListener('keydown',e=>{if(e.key==='Escape')closeLightbox();});
// Card tilt and particles are now handled once by visual615.js.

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
