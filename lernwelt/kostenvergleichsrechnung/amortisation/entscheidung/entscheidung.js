import { asEuro, asNumber } from "../../kostenvergleich/daten.js?v=1";
import { asYears, exerciseComplete, models, readProgress } from "../daten.js";

function part(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

if (exerciseComplete(readProgress())) {
  document.getElementById("locked").hidden = true;
  document.getElementById("decision").hidden = false;
  const choices = document.getElementById("offers");
  const feedback = document.getElementById("feedback");
  const returnLink = document.getElementById("return");
  const preferred = models.reduce((best, model) => model.yearsToPayback < best.yearsToPayback ? model : best);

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
      part("small", "Amortisationszeit"),
      part("span", asYears(model.yearsToPayback), "offer-payback"),
    );
    button.addEventListener("click", () => {
      for (const option of choices.querySelectorAll("button")) {
        option.setAttribute("aria-pressed", String(option === button));
      }
      const correct = model.id === preferred.id;
      const other = models.find((offer) => offer.id !== model.id);
      feedback.className = correct ? "success" : "feedback";
      feedback.hidden = false;
      feedback.textContent = correct
        ? `Richtig. Angebot ${model.id} amortisiert sich nach ${asNumber(model.yearsToPayback)} Jahren und damit schneller als Angebot ${other.id} (${asYears(other.yearsToPayback)}).`
        : "Vergleiche die beiden Amortisationszeiten noch einmal. Bei welchem Angebot sind die Anschaffungskosten schneller wieder eingespielt?";
      returnLink.hidden = !correct;
    });
    choices.append(button);
  }
}
