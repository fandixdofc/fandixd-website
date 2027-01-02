// Nomor WhatsApp admin FANDIXD, format internasional tanpa tanda +
const ADMIN_WHATSAPP = "6281213958463";

const form = document.getElementById("orderForm");
form.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = document.getElementById("customerName").value.trim();
  const service = document.getElementById("service").value;
  const budget = document.getElementById("budget").value.trim() || "Belum ditentukan";
  const details = document.getElementById("details").value.trim();

  if (!name || !service || !details) {
    document.getElementById("formStatus").textContent = "Mohon lengkapi nama, layanan, dan detail kebutuhan.";window.FDXSfx?.play("warning");
    return;
  }

  const message = [
    "Halo FANDIXD! Saya ingin memesan layanan.",
    "",
    "Nama: " + name,
    "Layanan: " + service,
    "Estimasi budget: " + budget,
    "Detail kebutuhan: " + details,
    "",
    "Mohon info ketersediaan dan harga final. Terima kasih!"
  ].join("\n");

  const url = "https://wa.me/" + ADMIN_WHATSAPP + "?text=" + encodeURIComponent(message);
  window.location.href = url;
});
