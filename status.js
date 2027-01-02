"use strict";
const ADMIN_NUMBER = "6281213958463";
const form = document.querySelector("#status-form");
const reference = document.querySelector("#reference");
const details = document.querySelector("#details");
const error = document.querySelector("#error");
function buildMessage(code, description) {
  return [
    "Halo FANDIXD, saya ingin menanyakan status pesanan.",
    ...(code ? ["Nomor pesanan: " + code] : []),
    ...(description ? ["Detail pesanan: " + description] : []),
    "Mohon informasi perkembangan pesanan saya. Terima kasih."
  ].join("\n");
}
form.addEventListener("input", () => {
  if (reference.value.trim() || details.value.trim()) {
    error.hidden = true;
    reference.removeAttribute("aria-invalid");
    details.removeAttribute("aria-invalid");
  }
});
form.addEventListener("submit", event => {
  event.preventDefault();
  const code = reference.value.trim();
  const description = details.value.trim();
  if (!code && !description) {
    error.hidden = false;window.FDXSfx?.play("warning");
    reference.setAttribute("aria-invalid", "true");
    details.setAttribute("aria-invalid", "true");
    reference.focus();
    return;
  }
  error.hidden = true;
  window.location.href = "https://wa.me/" + ADMIN_NUMBER + "?text=" + encodeURIComponent(buildMessage(code, description));
});
