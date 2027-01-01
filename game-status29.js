(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const ref = $("reference"), result = $("ref-result");
  const key = "fandixd-game-tracker-note29";
  const show = s => { result.textContent = s; };
  const value = () => ref.value.trim().slice(0,120);
  $("ref-tool").hidden = false;
  try {
    const saved = localStorage.getItem(key);
    if (saved) { ref.value = saved.slice(0,120); show("Catatan terakhir dimuat dari perangkat ini."); }
  } catch {}
  $("copy").addEventListener("click", async () => {
    const text = value();
    if (!text) { show("Masukkan Ref ID terlebih dahulu."); ref.focus(); return; }
    try {
      await navigator.clipboard.writeText(text);
      show("Ref ID disalin. Tempelkan di halaman resmi Omnisaku.");
    } catch {
      ref.focus(); ref.select();
      show("Silakan salin Ref ID yang dipilih secara manual.");
    }
  });
  $("save").addEventListener("click", () => {
    if (!value()) { show("Masukkan Ref ID terlebih dahulu."); ref.focus(); return; }
    try { localStorage.setItem(key,value()); show("Catatan Ref ID disimpan di perangkat ini."); }
    catch { show("Penyimpanan perangkat tidak tersedia. Catatan tidak disimpan."); }
  });
  $("clear").addEventListener("click", () => {
    ref.value = "";
    try { localStorage.removeItem(key); show("Catatan Ref ID dihapus."); }
    catch { show("Kolom dikosongkan. Penyimpanan tidak dapat diakses; periksa pengaturan browser."); }
  });
})();
