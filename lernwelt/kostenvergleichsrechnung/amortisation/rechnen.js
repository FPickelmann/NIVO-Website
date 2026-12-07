import { asCents, asEuro, asInteger, asNumber, parseNumber, yearQuantity } from "../kostenvergleich/daten.js?v=1";
import { accessKey, asYears, exerciseComplete, keyFor, models, profitsComplete, readProgress, saveProgress } from "./daten.js";

const byId = (id) => document.getElementById(id);
const dialog = byId("calculation");
const answer = byId("answer");
const hint = byId("hint");
const progress = readProgress();
const cells = [];
let active;

const positions = [
  ["Anschaffungskosten", (model) => asEuro(model.acquisition)],
  ["Nutzungsdauer", (model) => model.years + " Jahre"],
  ["Gewinn je Stück", (model) => asEuro(model.unitProfit)],
  ["Gewinn pro Jahr", "profit"],
  ["Gesamtkosten pro Jahr", (model) => asEuro(model.total), "grand-total"],
  ["Amortisationszeit", "payback", "amortisation-total"],
];

function element(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function message(node, text) {
  node.textContent = text;
  node.hidden = !text;
}

function renderTable() {
  const tbody = byId("comparison");
  for (const [title, value, className] of positions) {
    const row = element("tr", "", className);
    const heading = element("th", title);
    heading.scope = "row";
    row.append(heading);
    for (const model of models) {
      const cell = element("td");
      if (typeof value === "function") {
        cell.textContent = value(model);
      } else {
        const button = element("button", "", "cell-button");
        button.type = "button";
        const entry = { button, model, step: value, title };
        button.addEventListener("click", () => openCalculation(entry));
        cells.push(entry);
        cell.append(button);
      }
      row.append(cell);
    }
    tbody.append(row);
  }
  refreshTable();
}

function refreshTable() {
  const unlocked = profitsComplete(progress);
  for (const { button, model, step, title } of cells) {
    const done = progress.has(keyFor(model, step));
    button.disabled = step === "payback" && !unlocked;
    const value = step === "profit" ? asEuro(model.annualProfit) : asYears(model.yearsToPayback);
    button.textContent = done ? value : button.disabled ? "Zuerst Jahresgewinne berechnen" : "Berechnen";
    button.classList.toggle("done", done);
    button.setAttribute("aria-label", title + ", Angebot " + model.id + ": " + button.textContent);
  }
  const done = exerciseComplete(progress);
  byId("table-frame").classList.toggle("completed", done);
  byId("complete").hidden = !done;
  message(byId("progress"), done ? "Beide Amortisationszeiten sind richtig berechnet." :
    unlocked ? "Beide Jahresgewinne stimmen. Berechne jetzt die Amortisationszeiten." : "");
}

function showFormulaAndValues(model, step) {
  const formula = byId("formula-guide");
  const values = byId("values");
  const profit = step === "profit";
  formula.replaceChildren();
  if (profit) {
    formula.append(element("span", "Gewinn pro Jahr = Gewinn je Stück × Jahresmenge"));
  } else {
    const fraction = element("span", "", "formula-fraction");
    fraction.setAttribute("aria-label", "Anschaffungskosten geteilt durch die Summe aus Abschreibung, kalkulatorischen Zinsen und Gewinn pro Jahr");
    fraction.append(
      element("span", "Anschaffungskosten"),
      element("span", "Abschreibung p. a. + kalk. Zinsen p. a. + Gewinn p. a."),
    );
    formula.append(element("span", "Amortisationszeit ="), fraction);
  }

  const given = profit ? [
    ["Gewinn je Stück", asEuro(model.unitProfit)],
    ["Jahresmenge", asInteger(yearQuantity) + " Flaschen"],
  ] : [
    ["Anschaffungskosten", asEuro(model.acquisition)],
    ["Abschreibung pro Jahr", asEuro(model.depreciation)],
    ["Kalkulatorische Zinsen pro Jahr", asEuro(model.interest)],
    ["Gewinn pro Jahr", asEuro(model.annualProfit)],
  ];
  values.replaceChildren(...given.flatMap(([label, amount]) => [element("dt", label), element("dd", amount)]));
}

function openCalculation(entry) {
  active = entry;
  const { model, step, title } = entry;
  const profit = step === "profit";
  byId("calc-heading").textContent = title + " · Angebot " + model.id;
  byId("rounding").hidden = profit;
  byId("answer-label").textContent = profit ? "Gewinn pro Jahr" : "Amortisationszeit in Jahren";
  byId("unit").textContent = profit ? "€" : "Jahre";
  answer.value = progress.has(keyFor(model, step))
    ? asNumber(profit ? model.annualProfit / 100 : model.yearsToPayback)
    : "";
  answer.removeAttribute("aria-invalid");
  message(hint, "");
  showFormulaAndValues(model, step);
  dialog.showModal();
  answer.focus();
}

byId("calc-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const { model, step } = active;
  const profit = step === "profit";
  const valid = profit ? asCents(answer.value) === model.annualProfit : parseNumber(answer.value) === model.yearsToPayback;
  if (!valid) {
    answer.setAttribute("aria-invalid", "true");
    message(hint, !answer.value.trim() ? "Trage dein Ergebnis ein." : profit
      ? "Multipliziere den Gewinn je Stück mit der Jahresmenge."
      : "Teile die Anschaffungskosten durch die Summe der drei Jahresbeträge und runde auf zwei Nachkommastellen.");
    answer.focus();
    return;
  }
  progress.add(keyFor(model, step));
  saveProgress(progress);
  refreshTable();
  dialog.close();
  if (exerciseComplete(progress)) byId("next").focus();
  else active.button.focus();
});

byId("close").addEventListener("click", () => {
  dialog.close();
  active.button.focus();
});

function showExercise() {
  byId("gate").hidden = true;
  byId("exercise").hidden = false;
  byId("table-frame").focus();
}

byId("start").addEventListener("submit", (event) => {
  event.preventDefault();
  if (byId("word").value.trim().toLowerCase() !== "rechnung") {
    message(byId("start-message"), "Das Freigabewort stimmt noch nicht.");
    return;
  }
  sessionStorage.setItem(accessKey, "yes");
  showExercise();
});
byId("quantity").textContent = asInteger(yearQuantity);
renderTable();
if (sessionStorage.getItem(accessKey) === "yes") showExercise();
