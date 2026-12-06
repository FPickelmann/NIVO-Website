import { offers, sessionKeys, annualCosts, asCents, asEuro } from "../daten.js?v=1";

const byId = (id) => document.getElementById(id);
const models = offers.map((offer) => ({ ...offer, total: annualCosts(offer).total }));
const [cheaper, dearer] = [...models].sort((a, b) => a.total - b.total);
const difference = dearer.total - cheaper.total;
let selected;

function part(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function showDecision() {
  byId("locked").hidden = true;
  byId("decision").hidden = false;
  const choices = byId("offers");
  for (const model of models) {
    const button = part("button", "", "offer");
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    const picture = part("span", "", "machine machine-" + model.id.toLowerCase());
    picture.setAttribute("aria-hidden", "true");
    button.append(
      part("strong", "Angebot " + model.id),
      picture,
      part("small", "Anschaffungskosten"),
      part("span", asEuro(model.acquisition)),
      part("small", "Gesamtkosten pro Jahr"),
      part("span", asEuro(model.total), "offer-total"),
    );
    button.addEventListener("click", () => {
      selected = model;
      for (const choice of choices.querySelectorAll("button")) choice.setAttribute("aria-pressed", String(choice === button));
      byId("reason-message").hidden = true;
      byId("reason").hidden = false;
      byId("success").hidden = true;
    });
    choices.append(button);
  }

  byId("reason-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const amount = byId("difference");
    const word = byId("word-choice");
    const feedback = byId("reason-message");
    const success = byId("success");
    const wrongOffer = selected?.id !== cheaper.id;
    const wrongAmount = asCents(amount.value) !== difference;
    const wrongWord = word.value.trim().toLowerCase() !== "weniger";
    amount.setAttribute("aria-invalid", String(wrongAmount));
    word.setAttribute("aria-invalid", String(wrongWord));
    if (wrongOffer || wrongAmount || wrongWord) {
      success.hidden = true;
      feedback.textContent = wrongOffer
        ? "Vergleiche die jährlichen Gesamtkosten beider Angebote und prüfe deine Auswahl."
        : wrongAmount
          ? "Berechne den Unterschied zwischen den beiden jährlichen Gesamtkosten."
          : "Prüfe, welches Vergleichswort zu dem gewählten Angebot passt.";
      feedback.hidden = false;
      if (!wrongOffer) (wrongAmount ? amount : word).focus();
      return;
    }
    feedback.hidden = true;
    success.textContent = "Gut begründet! Deine Kostenvergleichsrechnung zeigt, dass Angebot " + cheaper.id + " pro Jahr " + asEuro(difference) + " weniger Gesamtkosten verursacht als Angebot " + dearer.id + ".";
    success.hidden = false;
    success.focus();
  });
}

byId("direct-gate").addEventListener("submit", (event) => {
  event.preventDefault();
  if (byId("direct-word").value.trim().toLowerCase() !== "vergleich") {
    const feedback = byId("direct-message");
    feedback.textContent = "Das Freigabewort stimmt noch nicht.";
    feedback.hidden = false;
    return;
  }
  sessionStorage.setItem(sessionKeys.decision, "yes");
  showDecision();
});

if (sessionStorage.getItem(sessionKeys.decision) === "yes") showDecision();
