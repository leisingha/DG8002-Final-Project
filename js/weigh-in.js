// weigh-in.js
// Page script for weigh-in.html ("make weight").

import { setupNav } from "./nav.js";
import { DIVISIONS, kgToLbs, lbsToKg, oneDecimal, findDivision } from "./divisions.js";

// page elements
const form = document.getElementById("weigh-form");
const weightInput = document.getElementById("weight-input");
const groupSelect = document.getElementById("division-group");
const errorText = document.getElementById("weigh-error");
const resultBox = document.getElementById("weigh-result");
const tableRows = document.getElementById("division-rows");
const tableCaption = document.getElementById("division-caption");

const MAX_WEIGHT_LBS = 600;   // anything above this is almost certainly a typo


// ---------- helpers ----------

function getUnit() {
  return form.querySelector("input[name='unit']:checked").value;
}

// show a weight in the unit the user picked
function showWeight(lbs, unit) {
  if (unit === "kg") {
    return oneDecimal(lbsToKg(lbs)) + " kg";
  }
  return oneDecimal(lbs) + " lbs";
}


// ---------- drawing ----------

// matchIndex is the row to highlight, or -1 for none
function renderTable(matchIndex) {
  const list = DIVISIONS[groupSelect.value];
  tableRows.innerHTML = "";
  tableCaption.textContent = groupSelect.value === "men" ? "men's divisions" : "women's divisions";

  for (let i = 0; i < list.length; i++) {
    const row = document.createElement("tr");
    if (i === matchIndex) {
      row.className = "is-match";
    }

    const name = document.createElement("td");
    name.textContent = list[i].name;
    row.appendChild(name);

    const lbs = document.createElement("td");
    lbs.textContent = list[i].limit;
    row.appendChild(lbs);

    const kg = document.createElement("td");
    kg.textContent = oneDecimal(lbsToKg(list[i].limit));
    row.appendChild(kg);

    tableRows.appendChild(row);
  }
}

function showResult(weightLbs) {
  const unit = getUnit();
  const list = DIVISIONS[groupSelect.value];
  const index = findDivision(weightLbs, list);

  resultBox.innerHTML = "";
  resultBox.hidden = false;

  const heading = document.createElement("h3");
  const line1 = document.createElement("p");
  const line2 = document.createElement("p");

  if (index === -1) {
    const heaviest = list[list.length - 1];
    resultBox.classList.add("over");
    heading.textContent = "no division";
    line1.textContent = "That's " + showWeight(weightLbs - heaviest.limit, unit) +
      " over the " + heaviest.name + " limit of " + showWeight(heaviest.limit, unit) + ".";
    line2.textContent = "Time to cut some weight.";
  } else {
    const division = list[index];
    const under = division.limit - weightLbs;
    resultBox.classList.remove("over");
    heading.textContent = division.name;

    // unit conversions can leave tiny leftovers like 0.02, so treat those as zero
    if (under < 0.05) {
      line1.textContent = "Right on the " + showWeight(division.limit, unit) + " limit. Don't drink that water.";
    } else {
      line1.textContent = showWeight(under, unit) + " under the " + showWeight(division.limit, unit) + " limit.";
    }

    // how much to lose to drop one division
    if (index > 0) {
      const lower = list[index - 1];
      line2.textContent = "Cutting to " + lower.name + " means losing " +
        showWeight(weightLbs - lower.limit, unit) + ".";
    } else {
      line2.textContent = "This is the lightest division. Nowhere lower to cut to.";
    }
  }

  resultBox.appendChild(heading);
  resultBox.appendChild(line1);
  resultBox.appendChild(line2);
  renderTable(index);
}

// checks the input. returns the weight in lbs, or null after showing an error
function readWeight() {
  const raw = weightInput.value.trim();
  const value = Number(raw);

  if (raw === "" || isNaN(value)) {
    errorText.textContent = "Enter a weight as a number.";
    return null;
  }
  if (value <= 0) {
    errorText.textContent = "Weight has to be more than 0.";
    return null;
  }

  let lbs = value;
  if (getUnit() === "kg") {
    lbs = kgToLbs(value);
  }

  if (lbs > MAX_WEIGHT_LBS) {
    errorText.textContent = "That's over " + showWeight(MAX_WEIGHT_LBS, getUnit()) + ". Check for a typo.";
    return null;
  }

  errorText.textContent = "";
  return lbs;
}

function hideResult() {
  resultBox.hidden = true;
  resultBox.innerHTML = "";
  renderTable(-1);
}


// ---------- event handlers ----------

// weigh in
form.addEventListener("submit", function (event) {
  event.preventDefault();
  const lbs = readWeight();
  if (lbs === null) {
    hideResult();
    weightInput.focus();
    return;
  }
  showResult(lbs);
});

// switching men's/women's redraws the table, and the result if there is one
groupSelect.addEventListener("change", function () {
  if (resultBox.hidden) {
    renderTable(-1);
  } else {
    const lbs = readWeight();
    if (lbs !== null) {
      showResult(lbs);
    }
  }
});

// switching lbs/kg converts the number in the box so the weight stays the same
const unitRadios = form.querySelectorAll("input[name='unit']");
for (let i = 0; i < unitRadios.length; i++) {
  unitRadios[i].addEventListener("change", function () {
    const value = Number(weightInput.value);
    if (weightInput.value.trim() !== "" && !isNaN(value) && value > 0) {
      if (getUnit() === "kg") {
        weightInput.value = oneDecimal(lbsToKg(value));
      } else {
        weightInput.value = oneDecimal(kgToLbs(value));
      }
    }
    if (!resultBox.hidden) {
      const lbs = readWeight();
      if (lbs !== null) {
        showResult(lbs);
      }
    }
  });
}

// typing clears an old error message
weightInput.addEventListener("input", function () {
  errorText.textContent = "";
});


// ---------- start ----------

setupNav();
renderTable(-1);
