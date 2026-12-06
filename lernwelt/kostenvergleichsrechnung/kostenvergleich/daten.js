export const yearQuantity = 120000;
export const offers = [
  { id: "A", acquisition: 11200000, years: 8, rate: 5, personnel: 10, material: 20, energy: 2, repairs: 240000, otherFixed: 520000 },
  { id: "B", acquisition: 9600000, years: 8, rate: 5, personnel: 14, material: 23, energy: 3, repairs: 300000, otherFixed: 460000 },
];
export const unitRates = ["personnel", "material", "energy"];
export const variableCosts = [...unitRates, "repairs"];
export const fixedCosts = ["depreciation", "interest", "otherFixed"];
export const rows = [
  { key: "acquisition", label: "Anschaffungskosten" },
  { key: "years", label: "Nutzungsdauer" },
  { key: "quantity", label: "Verpackungsmenge pro Jahr" },
  { key: "variable", label: "Variable Kosten pro Jahr", section: true },
  { key: "personnel", label: "Personalkosten" },
  { key: "material", label: "Materialkosten" },
  { key: "energy", label: "Energiekosten" },
  { key: "repairs", label: "Sonstige variable Kosten (Reparaturen)" },
  { key: "variableSum", label: "Summe variable Kosten pro Jahr", className: "variable-sum" },
  { key: "fixed", label: "Fixe Kosten pro Jahr", section: true },
  { key: "method", label: "Abschreibungsverfahren" },
  { key: "rate", label: "Kalkulatorischer Zinssatz pro Jahr" },
  { key: "depreciation", label: "Lineare Abschreibung" },
  { key: "interest", label: "Kalkulatorische Zinsen" },
  { key: "otherFixed", label: "Sonstige fixe Kosten (Versicherung, Wartung)" },
  { key: "fixedSum", label: "Summe fixe Kosten pro Jahr", className: "fixed-sum" },
  { key: "total", label: "Gesamtkosten pro Jahr", className: "grand-total" },
];
export const computed = [...unitRates, "variableSum", "depreciation", "interest", "fixedSum", "total"];
export const sessionKeys = { start: "nivo-kvr-kosten-v1", checked: "nivo-kvr-felder-v1", decision: "nivo-kvr-vergleich-v1" };

const decimal = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const integer = new Intl.NumberFormat("de-DE");
export const asNumber = (n) => decimal.format(n);
export const asInteger = (n) => integer.format(n);
export const asEuro = (cents) => asNumber(cents / 100) + " €";

export function parseNumber(value, whole = false) {
  const cleaned = value.trim().replace(/\s/g, "");
  const normal = cleaned.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(cleaned)
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const format = whole ? /^\d+$/ : /^\d+(?:\.\d{1,2})?$/;
  if (!format.test(normal) || (cleaned.includes(",") && !/^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}$/.test(cleaned))) return null;
  const number = Number(normal);
  return Number.isSafeInteger(whole ? number : Math.round(number * 100)) ? number : null;
}

export function asCents(value) {
  const amount = parseNumber(value);
  return amount === null ? null : Math.round(amount * 100);
}

export function annualCosts(offer) {
  const amounts = Object.fromEntries(unitRates.map((key) => [key, offer[key] * yearQuantity]));
  amounts.repairs = offer.repairs;
  amounts.depreciation = Math.round(offer.acquisition / offer.years);
  amounts.interest = Math.round(offer.acquisition * offer.rate / 200);
  amounts.otherFixed = offer.otherFixed;
  amounts.variableSum = variableCosts.reduce((sum, key) => sum + amounts[key], 0);
  amounts.fixedSum = fixedCosts.reduce((sum, key) => sum + amounts[key], 0);
  amounts.total = amounts.variableSum + amounts.fixedSum;
  return amounts;
}
