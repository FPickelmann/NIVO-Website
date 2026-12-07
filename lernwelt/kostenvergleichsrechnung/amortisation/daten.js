import { annualCosts, asNumber, offers, yearQuantity } from "../kostenvergleich/daten.js?v=1";

const profitPerUnit = { A: 24, B: 18 };

export const models = offers.map((offer) => {
  const { depreciation, interest, total } = annualCosts(offer);
  const unitProfit = profitPerUnit[offer.id];
  const annualProfit = unitProfit * yearQuantity;
  const yearsToPayback = Math.round(100 * offer.acquisition / (depreciation + interest + annualProfit)) / 100;
  return { ...offer, depreciation, interest, total, unitProfit, annualProfit, yearsToPayback };
});

export const keyFor = (model, step) => model.id + ":" + step;
const progressKey = "nivo-amortisation-v1-progress";
export const accessKey = "nivo-amortisation-v1-access";
export const asYears = (value) => asNumber(value) + " Jahre";

export function readProgress() {
  try {
    const saved = new Set(JSON.parse(sessionStorage.getItem(progressKey) || "[]"));
    return new Set(models.flatMap((model) =>
      ["profit", "payback"].map((step) => keyFor(model, step)).filter((key) => saved.has(key))
    ));
  } catch {
    return new Set();
  }
}

export function saveProgress(progress) {
  sessionStorage.setItem(progressKey, JSON.stringify([...progress]));
}

export function profitsComplete(progress) {
  return models.every((model) => progress.has(keyFor(model, "profit")));
}

export function exerciseComplete(progress) {
  return profitsComplete(progress) && models.every((model) => progress.has(keyFor(model, "payback")));
}
