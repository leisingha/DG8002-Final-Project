// scorecard.js
// Page script for scorecard.html ("judge it").

import { setupNav } from "./nav.js";
import { SCORE_OPTIONS, getTotals, getVerdict, checkNames } from "./scoring.js";

// page elements
const setupForm = document.getElementById("setup-form");
const redInput = document.getElementById("red-name");
const blueInput = document.getElementById("blue-name");
const setupError = document.getElementById("setup-error");
const scoreSection = document.getElementById("score-section");
const boutTitle = document.getElementById("bout-title");
const redHead = document.getElementById("red-head");
const blueHead = document.getElementById("blue-head");
const roundRows = document.getElementById("round-rows");
const redTotal = document.getElementById("red-total");
const blueTotal = document.getElementById("blue-total");
const verdict = document.getElementById("verdict");
const resetButton = document.getElementById("reset-btn");
const newFightButton = document.getElementById("new-fight-btn");

// page state
let redName = "";
let blueName = "";
let rounds = [];   // one entry per round: an index into SCORE_OPTIONS, or null


// ---------- drawing ----------

function buildRounds() {
  roundRows.innerHTML = "";

  for (let i = 0; i < rounds.length; i++) {
    const row = document.createElement("tr");

    const roundCell = document.createElement("th");
    roundCell.scope = "row";
    roundCell.textContent = "R" + (i + 1);
    row.appendChild(roundCell);

    const redCell = document.createElement("td");
    redCell.id = "red-r" + (i + 1);
    redCell.textContent = "-";
    row.appendChild(redCell);

    const blueCell = document.createElement("td");
    blueCell.id = "blue-r" + (i + 1);
    blueCell.textContent = "-";
    row.appendChild(blueCell);

    // one button per scoring option
    const optionCell = document.createElement("td");
    const group = document.createElement("div");
    group.className = "score-options";
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "score round " + (i + 1));

    for (let j = 0; j < SCORE_OPTIONS.length; j++) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "score-btn";
      button.textContent = SCORE_OPTIONS[j].label;
      button.setAttribute("aria-pressed", "false");
      // the click handler reads these to know which round and option this is
      button.dataset.round = String(i);
      button.dataset.option = String(j);
      group.appendChild(button);
    }

    optionCell.appendChild(group);
    row.appendChild(optionCell);
    roundRows.appendChild(row);
  }
}

function updateScores() {
  for (let i = 0; i < rounds.length; i++) {
    const redCell = document.getElementById("red-r" + (i + 1));
    const blueCell = document.getElementById("blue-r" + (i + 1));

    if (rounds[i] === null) {
      redCell.textContent = "-";
      blueCell.textContent = "-";
    } else {
      redCell.textContent = SCORE_OPTIONS[rounds[i]].red;
      blueCell.textContent = SCORE_OPTIONS[rounds[i]].blue;
    }
  }

  // highlight the chosen button in each round
  const buttons = roundRows.querySelectorAll(".score-btn");
  for (let i = 0; i < buttons.length; i++) {
    const round = Number(buttons[i].dataset.round);
    const option = Number(buttons[i].dataset.option);
    const isChosen = rounds[round] === option;
    buttons[i].setAttribute("aria-pressed", String(isChosen));
  }

  const totals = getTotals(rounds);
  redTotal.textContent = totals.red;
  blueTotal.textContent = totals.blue;

  verdict.textContent = getVerdict(totals, rounds.length, redName, blueName);
  if (totals.scored === rounds.length) {
    verdict.classList.add("final");
  } else {
    verdict.classList.remove("final");
  }
}


// ---------- event handlers ----------

// start scoring: check the names, then build the table
setupForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const red = redInput.value.trim();
  const blue = blueInput.value.trim();
  const message = checkNames(red, blue);

  if (message !== "") {
    setupError.textContent = message;
    if (red === "") {
      redInput.focus();
    } else {
      blueInput.focus();
    }
    return;
  }

  setupError.textContent = "";
  redName = red;
  blueName = blue;

  const roundCount = Number(setupForm.querySelector("input[name='rounds']:checked").value);
  rounds = [];
  for (let i = 0; i < roundCount; i++) {
    rounds.push(null);
  }

  boutTitle.textContent = redName + " vs " + blueName;
  redHead.textContent = redName;
  blueHead.textContent = blueName;

  buildRounds();
  updateScores();
  scoreSection.hidden = false;
  scoreSection.scrollIntoView({ behavior: "smooth" });
});

// typing in a name box clears the old error
redInput.addEventListener("input", function () {
  setupError.textContent = "";
});
blueInput.addEventListener("input", function () {
  setupError.textContent = "";
});

// one click listener on the table body handles every score button
roundRows.addEventListener("click", function (event) {
  const button = event.target.closest(".score-btn");
  if (!button) {
    return;
  }
  const round = Number(button.dataset.round);
  const option = Number(button.dataset.option);

  // clicking the chosen option again un-scores the round
  if (rounds[round] === option) {
    rounds[round] = null;
  } else {
    rounds[round] = option;
  }
  updateScores();
});

// clear scores but keep the same fighters
resetButton.addEventListener("click", function () {
  for (let i = 0; i < rounds.length; i++) {
    rounds[i] = null;
  }
  updateScores();
});

// start over with new fighters
newFightButton.addEventListener("click", function () {
  rounds = [];
  scoreSection.hidden = true;
  setupForm.reset();
  setupError.textContent = "";
  redInput.focus();
});


// ---------- start ----------

setupNav();
