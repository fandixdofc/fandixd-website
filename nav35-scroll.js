/* FANDIXD 29 — keep all original links and their existing event listeners */
(() => {
  "use strict";
  const header = document.querySelector("header.header#top");
  const nav = document.getElementById("nav");
  const toggle = document.getElementById("menuToggle");
  if (!header || !nav || !toggle || nav.parentElement !== header || toggle.parentElement !== header || header.classList.contains("fdx-nav27")) return;
  const links = [...nav.children];
  if (links.length < 18 || !links.every(a => a.matches("a[href]"))) return;
  const priority = [
    "#home", "topup.html", "game-status.html", "#services", "pricelist.html", "promo.html",
    "order.html", "order-otomatis.html", "status.html", "pembayaran.html", "cari.html",
    "#gallery", "#about", "panduan.html", "testimoni.html", "faq.html",
    "ketentuan.html", "privasi.html", "kontak.html"
  ];
  const rank = a => {
    const i = priority.indexOf(a.getAttribute("href"));
    return i < 0 ? priority.length : i;
  };
  // Reorder the real anchors, never replace their destinations or contents.
  links.sort((a, b) => rank(a) - rank(b)).forEach(a => nav.append(a));
  links.find(a => a.getAttribute("href") === "topup.html")?.classList.add("fdx-game");
  nav.setAttribute("aria-label", "Menu utama FANDIXD");
  const controls = document.createElement("div");
  controls.className = "fdx-menu-controls";
  function makeButton(label, symbol) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = symbol;
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-controls", "nav");
    button.title = label;
    controls.append(button);
    return button;
  }
  const previous = makeButton("Geser menu ke kiri", "‹");
  const next = makeButton("Geser menu ke kanan", "›");
  header.append(controls);
  header.classList.add("fdx-nav27");
  const motion = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  function update() {
    previous.disabled = nav.scrollLeft <= 2;
    next.disabled = nav.scrollLeft + nav.clientWidth >= nav.scrollWidth - 2;
  }
  function move(direction) {
    nav.scrollBy({left: direction * Math.max(130, Math.floor(nav.clientWidth * .75)), behavior: motion()});
  }
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  nav.addEventListener("scroll", update, {passive:true});
  window.addEventListener("resize", update);
  document.addEventListener("fandixd:nav35-ready",()=>requestAnimationFrame(update));
  if("MutationObserver" in window)new MutationObserver(()=>requestAnimationFrame(update)).observe(nav,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["class"]});
  if ("ResizeObserver" in window) new ResizeObserver(update).observe(nav);
  function active() {
    const hash = location.hash || "#home";
    links.forEach(a => {
      if (a.getAttribute("href") === hash) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  }
  window.addEventListener("hashchange", active);
  active();
  requestAnimationFrame(update);
  if (document.fonts?.ready) document.fonts.ready.then(update);
})();
