import { offers, yearQuantity, unitRates, variableCosts, fixedCosts, rows, computed, sessionKeys, asCents, asEuro, asInteger, asNumber, annualCosts, parseNumber } from "./daten.js?v=1";

const byId = (id) => document.getElementById(id);
const exercise = byId("exercise");
const dialog = byId("calculation");
const costs = byId("costs");
const calcForm = byId("calc-form");
const required = new Set(offers.flatMap((offer) => computed.map((key) => offer.id + ":" + key)));
const checked = new Set(JSON.parse(sessionStorage.getItem(sessionKeys.checked) || "[]").filter((cell) => required.has(cell)));
const amountsByOffer = Object.fromEntries(offers.map((offer) => [offer.id, annualCosts(offer)]));
const cells = new Map();
let active;

function message(el, text) {
  el.textContent = text;
  el.hidden = !text;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function dependencies(key) {
  if (key === "variableSum") return unitRates;
  if (key === "fixedSum") return ["depreciation", "interest"];
  if (key === "total") return ["variableSum", "fixedSum"];
  return [];
}

function canCalculate(offer, key) {
  return dependencies(key).every((part) => checked.has(offer.id + ":" + part));
}

function visibleGiven(offer, key) {
  if (key === "years") return asInteger(offer.years) + " Jahre";
  if (key === "quantity") return asInteger(yearQuantity) + " Stück";
  if (key === "rate") return asNumber(offer.rate) + " %";
  if (key === "method") return "linear";
  return asEuro(offer[key]);
}

function sumParts(key) {
  if (key === "variableSum") return variableCosts;
  if (key === "fixedSum") return fixedCosts;
  return ["variableSum", "fixedSum"];
}

function equation(offer, key) {
  if (unitRates.includes(key)) return asEuro(offer[key]) + " je Stück · " + asInteger(yearQuantity) + " Stück";
  if (key === "depreciation") return asEuro(offer.acquisition) + " ÷ " + asInteger(offer.years) + " Jahre";
  if (key === "interest") return asEuro(offer.acquisition) + " · " + asNumber(offer.rate) + " % ÷ 2";
  return sumParts(key).map((part) => asEuro(amountsByOffer[offer.id][part])).join(" + ");
}

function renderTable() {
  let group = "";
  for (const row of rows) {
    if (row.section) group = row.key;
    const className = row.section ? "group " + group : [row.key === "total" ? "" : group, row.className].filter(Boolean).join(" ");
    const tr = element("tr", "", className);
    const heading = element("th", row.label);
    heading.scope = "row";
    tr.append(heading);
    if (row.section) heading.colSpan = 3;
    else for (const offer of offers) {
      const td = element("td");
      if (computed.includes(row.key)) {
        const button = element("button", "", "cell-button");
        button.type = "button";
        button.addEventListener("click", () => openCalculation(offer, row, button));
        td.append(button);
        cells.set(offer.id + ":" + row.key, { button, row, offer });
      } else {
        td.textContent = visibleGiven(offer, row.key);
      }
      tr.append(td);
    }
    costs.append(tr);
  }
  refreshTable();
}

function refreshTable() {
  for (const [id, { button, row, offer }] of cells) {
    const done = checked.has(id);
    button.classList.toggle("done", done);
    button.setAttribute("aria-label", row.label + ", Angebot " + offer.id + (done ? ", berechnet: " + asEuro(amountsByOffer[offer.id][row.key]) : ", berechnen"));
    if (done) {
      button.replaceChildren(
        element("span", equation(offer, row.key) + " =", "equation"),
        element("span", asEuro(amountsByOffer[offer.id][row.key]), "amount"),
      );
    } else {
      const label = canCalculate(offer, row.key) ? "Berechnen" : "Zwischenwerte zuerst";
      const given = unitRates.includes(row.key) ? element("span", asEuro(offer[row.key]) + " je Stück", "amount") : null;
      button.replaceChildren(...(given ? [given, element("span", label)] : [element("span", label)]));
    }
  }
  const done = checked.size === required.size;
  byId("table-frame").classList.toggle("completed", done);
  byId("complete").hidden = !done;
}

function inputField(label, placeholder, unit, expected, whole, parse, hintText) {
  const wrapper = element("label", "", "inline-input");
  const input = element("input");
  input.type = "text";
  input.inputMode = whole ? "numeric" : "decimal";
  input.placeholder = placeholder;
  input.autocomplete = "off";
  const suffix = element("span", unit);
  suffix.setAttribute("aria-hidden", "true");
  wrapper.append(element("span", label, "sr-only"), input, suffix);
  active.fields.push({ input, expected, parse, hintText });
  return wrapper;
}

const formulaGuides = {
  depreciation: {
    title: "Lineare Abschreibung pro Jahr",
    numerator: "Anschaffungskosten",
    denominator: "Nutzungsdauer in Jahren",
  },
  interest: {
    title: "Kalkulatorische Zinsen pro Jahr",
    numerator: "AK · Zinssatz",
    denominator: "2 · 100",
  },
};

function showFormulaGuide(key) {
  const box = byId("formula-guide");
  const guide = formulaGuides[key];
  box.replaceChildren();
  box.hidden = !guide;
  if (!guide) return;
  const fraction = element("span", "", "formula-fraction");
  fraction.append(element("span", guide.numerator), element("span", guide.denominator));
  box.append(element("span", guide.title + " ="), fraction);
}

function openCalculation(offer, row, button) {
  const key = row.key;
  message(byId("table-message"), "");
  if (!canCalculate(offer, key)) {
    message(byId("table-message"), "Berechne zuerst die zugehörigen Zwischenwerte für Angebot " + offer.id + ".");
    return;
  }
  active = { offer, key, button, fields: [] };
  byId("calc-heading").textContent = row.label + " · Angebot " + offer.id;
  showFormulaGuide(key);
  const formula = byId("formula");
  const term = (text) => element("span", text, "term");
  const operator = (text) => element("span", text);
  formula.replaceChildren();
  if (unitRates.includes(key)) {
    formula.append(term(asEuro(offer[key]) + " je Stück"), operator("·"), inputField("Verpackungsmenge pro Jahr in Stück", "00", "Stück", yearQuantity, true, (v) => parseNumber(v, true), "Prüfe die geplante Verpackungsmenge pro Jahr."));
  } else if (key === "depreciation") {
    formula.append(term(asEuro(offer.acquisition)), operator("÷"), inputField("Nutzungsdauer in Jahren", "00", "Jahre", offer.years, true, (v) => parseNumber(v, true), "Setze die Nutzungsdauer in Jahren ein."));
  } else if (key === "interest") {
    formula.append(term(asEuro(offer.acquisition)), operator("·"), inputField("Kalkulatorischer Zinssatz in Prozent", "00,00", "%", offer.rate, false, parseNumber, "Setze den kalkulatorischen Zinssatz aus der Tabelle ein."), operator("÷"), term("2"));
  } else {
    for (const [index, part] of sumParts(key).entries()) {
      if (index) formula.append(operator("+"));
      formula.append(term(asEuro(amountsByOffer[offer.id][part])));
    }
  }
  formula.append(operator("="), inputField("Jahresbetrag in Euro", "00,00", "€", amountsByOffer[offer.id][key], false, asCents, "Prüfe deinen berechneten Jahresbetrag."));
  if (checked.has(offer.id + ":" + key)) {
    for (const field of active.fields) field.input.value = field.parse === asCents ? asNumber(field.expected / 100) : String(field.expected);
  }
  message(byId("hint"), "");
  dialog.showModal();
  active.fields[0].input.focus();
}

calcForm.addEventListener("submit", (event) => {
  event.preventDefault();
  let firstWrong;
  for (const field of active.fields) {
    const valid = field.parse(field.input.value) === field.expected;
    field.input.setAttribute("aria-invalid", String(!valid));
    if (!valid && !firstWrong) firstWrong = field;
  }
  if (firstWrong) {
    message(byId("hint"), firstWrong.input.value.trim() ? firstWrong.hintText : "Fülle bitte alle Eingabefelder aus.");
    firstWrong.input.focus();
    return;
  }
  const wasComplete = checked.size === required.size;
  checked.add(active.offer.id + ":" + active.key);
  sessionStorage.setItem(sessionKeys.checked, JSON.stringify([...checked]));
  dialog.close();
  refreshTable();
  if (!wasComplete && checked.size === required.size) byId("complete-heading").focus();
  else active.button.focus();
});

byId("close").addEventListener("click", () => dialog.close());
function showExercise() {
  byId("gate").hidden = true;
  exercise.hidden = false;
  byId("table-frame").focus();
}
byId("start").addEventListener("submit", (event) => {
  event.preventDefault();
  if (byId("word").value.trim().toLowerCase() !== "kosten") {
    message(byId("start-message"), "Das Freigabewort stimmt noch nicht.");
    return;
  }
  sessionStorage.setItem(sessionKeys.start, "yes");
  showExercise();
});
byId("finish").addEventListener("submit", (event) => {
  event.preventDefault();
  if (checked.size !== required.size || byId("next-word").value.trim().toLowerCase() !== "vergleich") {
    message(byId("finish-message"), "Das Freigabewort stimmt noch nicht.");
    return;
  }
  sessionStorage.setItem(sessionKeys.decision, "yes");
  location.assign("entscheidung/");
});
renderTable();
if (sessionStorage.getItem(sessionKeys.start) === "yes") showExercise();
