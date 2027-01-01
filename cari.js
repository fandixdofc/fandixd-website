"use strict";
const input = document.querySelector("#search");
const clear = document.querySelector("#clear");
const reset = document.querySelector("#reset");
const filters = [...document.querySelectorAll("[data-filter]")];
const cards = [...document.querySelectorAll(".service")];
const count = document.querySelector("#count");
const empty = document.querySelector("#empty");
let category = "all";
function normalize(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
const records = cards.map(card => ({
  card,
  category: card.dataset.category,
  text: normalize(card.textContent + " " + card.dataset.keywords)
}));
function render() {
  const words = normalize(input.value).split(/\s+/).filter(Boolean);
  let total = 0;
  for (const record of records) {
    const matches = (category === "all" || record.category === category) &&
      words.every(word => normalize(record.card.textContent + " " + record.card.dataset.keywords).includes(word));
    record.card.hidden = !matches;
    if (matches) total++;
  }
  count.textContent = total + " layanan ditemukan";
  empty.hidden = total !== 0;
  clear.hidden = input.value.length === 0;
  filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.filter === category)));
}
input.addEventListener("input", render);
filters.forEach(button => button.addEventListener("click", () => {
  category = button.dataset.filter;
  render();
}));
clear.addEventListener("click", () => {
  input.value = "";
  render();
  input.focus();
});
reset.addEventListener("click", () => {
  input.value = "";
  category = "all";
  render();
  input.focus();
});
render();


document.addEventListener("fandixd:cms31-ready",render);
