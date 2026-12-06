const terms = [
  { id: "energy", label: "Energiekosten je Stück", answer: "variable" },
  { id: "interest", label: "Kalkulatorische Zinsen", answer: "fixed" },
  { id: "labor", label: "Personalkosten je Stück", answer: "variable" },
  { id: "insurance", label: "Versicherung", answer: "fixed" },
  { id: "material", label: "Materialkosten je Stück", answer: "variable" },
  { id: "purchase", label: "Anschaffungskosten", answer: "unassigned" },
  { id: "depreciation", label: "Lineare Abschreibung", answer: "fixed" },
  { id: "repairs", label: "Reparaturkosten", answer: "variable" },
  { id: "maintenance", label: "Wartung", answer: "fixed" },
];

const requiredPlacements = terms.filter((term) => term.answer !== "unassigned").length;
const placements = new Map();
const cards = new Map();
const queue = document.querySelector("#queue");
const progress = document.querySelector("#progress");
const submit = document.querySelector("#submit");
const result = document.querySelector("#result");
const score = document.querySelector("#score");
let selected = null;
let submitted = false;

function select(id) {
  selected = id;
  for (const [cardId, card] of cards) {
    card.setAttribute("aria-pressed", String(cardId === id));
  }
}

function updateProgress() {
  progress.textContent = placements.size > requiredPlacements
    ? "Lege eine Karte in die Kartenablage zurück."
    : placements.size + " von " + requiredPlacements + " zugeordnet";
  submit.disabled = placements.size !== requiredPlacements || submitted;
}

function place(id, zone) {
  if (submitted || !cards.has(id)) return;
  const card = cards.get(id);
  if (zone.dataset.zone === "unassigned") {
    placements.delete(id);
  } else {
    placements.set(id, zone.dataset.zone);
  }
  zone.querySelector(".cards").append(card);
  select(null);
  updateProgress();
  card.focus({ preventScroll: true });
}

for (const term of terms) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "card";
  card.draggable = true;
  card.textContent = term.label;
  card.setAttribute("aria-pressed", "false");
  card.addEventListener("click", () => select(selected === term.id ? null : term.id));
  card.addEventListener("dragstart", (event) => {
    event.dataTransfer.setData("text/plain", term.id);
    event.dataTransfer.effectAllowed = "move";
    select(term.id);
  });
  card.addEventListener("dragend", () => {
    document.querySelectorAll(".is-target").forEach((zone) => zone.classList.remove("is-target"));
  });
  cards.set(term.id, card);
  queue.append(card);
}

for (const zone of document.querySelectorAll(".zone")) {
  zone.addEventListener("click", (event) => {
    if (selected && !event.target.closest(".card")) place(selected, zone);
  });
  zone.addEventListener("dragover", (event) => {
    if (submitted) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    zone.classList.add("is-target");
  });
  zone.addEventListener("dragleave", (event) => {
    if (!zone.contains(event.relatedTarget)) zone.classList.remove("is-target");
  });
  zone.addEventListener("drop", (event) => {
    event.preventDefault();
    zone.classList.remove("is-target");
    place(event.dataTransfer.getData("text/plain"), zone);
  });
}

submit.addEventListener("click", () => {
  if (submitted || placements.size !== requiredPlacements) return;
  submitted = true;
  const correct = terms.filter((term) => (placements.get(term.id) ?? "unassigned") === term.answer).length;
  for (const card of cards.values()) {
    card.disabled = true;
    card.draggable = false;
  }
  for (const button of document.querySelectorAll(".zone-button")) button.disabled = true;
  select(null);
  updateProgress();
  score.textContent = correct + " richtig · " + (terms.length - correct) + " falsch";
  result.hidden = false;
  score.focus();
});

updateProgress();
