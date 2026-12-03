// lookup.js
// Page script for index.html: look up any numbered UFC event and show its card.

import { NUMBERED_EVENTS } from "./events-index.js";
import { getEventNumber, getEvent } from "./api.js";

// page elements
const eventStatus = document.getElementById("event-status");
const eventName = document.getElementById("event-name");
const eventMeta = document.getElementById("event-meta");
const prevButton = document.getElementById("prev-btn");
const nextButton = document.getElementById("next-btn");
const jumpForm = document.getElementById("jump-form");
const jumpInput = document.getElementById("jump-input");
const jumpError = document.getElementById("jump-error");
const searchInput = document.getElementById("search-input");
const searchCount = document.getElementById("search-count");
const eventList = document.getElementById("event-list");
const fightList = document.getElementById("fight-list");
const errorBox = document.getElementById("error-box");
const retryButton = document.getElementById("retry-btn");
const countdown = document.getElementById("countdown");

// turn the [name, date] pairs into objects, oldest first
const events = [];
for (let i = 0; i < NUMBERED_EVENTS.length; i++) {
  events.push({
    number: getEventNumber(NUMBERED_EVENTS[i][0]),
    name: NUMBERED_EVENTS[i][0],
    date: NUMBERED_EVENTS[i][1]
  });
}

let currentIndex = 0;
let timer = null;   // the countdown's setInterval


// ---------- helpers ----------

function findIndexByNumber(number) {
  for (let i = 0; i < events.length; i++) {
    if (events[i].number === number) {
      return i;
    }
  }
  return -1;
}

// the next event that hasn't happened yet, or the newest one
function findNextEvent() {
  const today = new Date().toISOString().slice(0, 10);
  for (let i = 0; i < events.length; i++) {
    if (events[i].date >= today) {
      return i;
    }
  }
  return events.length - 1;
}

// winner first, e.g. "48-47, 48-47, 49-46"
function judgesText(winner, loser) {
  const cards = [];
  for (let i = 0; i < winner.judges.length; i++) {
    cards.push(winner.judges[i] + "-" + loser.judges[i]);
  }
  return cards.join(", ");
}

function resultText(bout) {
  if (!bout.finished) {
    return "not fought yet";
  }

  let winner = null;
  let loser = null;
  if (bout.fighters[0].winner) {
    winner = bout.fighters[0];
    loser = bout.fighters[1];
  } else if (bout.fighters[1].winner) {
    winner = bout.fighters[1];
    loser = bout.fighters[0];
  }

  if (winner === null) {
    return "no winner (draw or no contest)";
  }
  if (winner.judges.length > 0) {
    return winner.name + " wins on the judges' cards: " + judgesText(winner, loser);
  }
  return winner.name + " wins, ended round " + bout.round + " at " + bout.clock;
}

function fighterHtml(fighter) {
  let className = "fighter";
  if (fighter.winner) {
    className = "fighter winner";
  }
  return `
    <div class="${className}">
      <a class="fighter-name" href="fighter.html?id=${fighter.id}">${fighter.name}</a>
      <span class="small">${fighter.record}</span>
    </div>`;
}


// ---------- drawing ----------

function showEventList() {
  const text = searchInput.value.trim().toLowerCase();
  let html = "";
  let count = 0;

  // newest first
  for (let i = events.length - 1; i >= 0; i--) {
    const searchable = (events[i].name + " " + events[i].date).toLowerCase();
    if (searchable.includes(text)) {
      let className = "event-btn";
      if (i === currentIndex) {
        className = "event-btn current";
      }
      html += `<li><button type="button" class="${className}" data-index="${i}">
        ${events[i].name} <span class="small">${events[i].date.slice(0, 4)}</span>
      </button></li>`;
      count++;
    }
  }

  eventList.innerHTML = html;
  searchCount.textContent = count + " of " + events.length + " events";
}

// ---------- countdown ----------

function startCountdown(eventDate) {
  countdown.hidden = false;
  updateCountdown(eventDate);
  timer = setInterval(function () {
    updateCountdown(eventDate);
  }, 1000);
}

function stopCountdown() {
  clearInterval(timer);
  countdown.hidden = true;
}

function updateCountdown(eventDate) {
  let secondsLeft = Math.floor((eventDate - new Date()) / 1000);
  if (secondsLeft <= 0) {
    secondsLeft = 0;
    clearInterval(timer);
  }

  const days = Math.floor(secondsLeft / 86400);
  const hours = Math.floor(secondsLeft / 3600) % 24;
  const mins = Math.floor(secondsLeft / 60) % 60;
  const secs = secondsLeft % 60;

  document.getElementById("count-days").textContent = days;
  document.getElementById("count-hours").textContent = String(hours).padStart(2, "0");
  document.getElementById("count-mins").textContent = String(mins).padStart(2, "0");
  document.getElementById("count-secs").textContent = String(secs).padStart(2, "0");
}


function showCard(card) {
  const upcoming = card.date > new Date();
  if (upcoming) {
    startCountdown(card.date);
  }
  eventStatus.textContent = "UFC " + events[currentIndex].number + (upcoming ? " / upcoming" : " / results");
  eventName.textContent = card.name;
  eventMeta.textContent = card.date.toDateString();
  if (card.venue !== "") {
    eventMeta.textContent += " / " + card.venue;
  }

  if (card.bouts.length === 0) {
    fightList.innerHTML = "<li>No bouts announced yet.</li>";
    return;
  }

  let html = "";
  for (let i = 0; i < card.bouts.length; i++) {
    const bout = card.bouts[i];
    let className = "fight";
    let tag = "";
    if (i === 0) {
      className = "fight main-event";
      tag = `<span class="tag tag-main">main event</span>`;
    }

    html += `
      <li class="${className}">
        <p>${tag}<span class="tag">${bout.weightClass}</span></p>
        <div class="fighters">
          ${fighterHtml(bout.fighters[0])}
          <span class="vs">vs</span>
          ${fighterHtml(bout.fighters[1])}
        </div>
        <p class="fight-result">${resultText(bout)}</p>
      </li>`;
  }
  fightList.innerHTML = html;
}

async function loadEvent(index) {
  currentIndex = index;
  const chosen = events[index];

  eventStatus.textContent = "UFC " + chosen.number;
  eventName.textContent = chosen.name;
  eventMeta.textContent = "loading the card...";
  fightList.innerHTML = "";
  errorBox.hidden = true;
  stopCountdown();
  prevButton.disabled = index === 0;
  nextButton.disabled = index === events.length - 1;
  showEventList();

  try {
    const card = await getEvent(chosen.number, chosen.date);

    // if another event was picked while this one loaded, ignore this one
    if (index !== currentIndex) {
      return;
    }

    if (card === null) {
      eventMeta.textContent = "ESPN doesn't have a card for this event yet.";
    } else {
      showCard(card);
    }
  } catch (error) {
    eventMeta.textContent = "";
    errorBox.hidden = false;
  }
}


// ---------- event handlers ----------

// jump to a number, e.g. "200" or "UFC 200"
jumpForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const typed = jumpInput.value.toLowerCase().replace("ufc", "").trim();
  const index = findIndexByNumber(typed);

  if (typed === "") {
    jumpError.textContent = "Type an event number, like 200.";
  } else if (index === -1) {
    jumpError.textContent = "There's no UFC " + typed + ". It was cancelled or hasn't been announced.";
  } else {
    jumpError.textContent = "";
    jumpInput.value = "";
    loadEvent(index);
  }
});

// filter the list while typing
searchInput.addEventListener("input", showEventList);

// one listener handles every button in the list
eventList.addEventListener("click", function (event) {
  const button = event.target.closest(".event-btn");
  if (button) {
    loadEvent(Number(button.dataset.index));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

prevButton.addEventListener("click", function () {
  loadEvent(currentIndex - 1);
});

nextButton.addEventListener("click", function () {
  loadEvent(currentIndex + 1);
});

retryButton.addEventListener("click", function () {
  loadEvent(currentIndex);
});


// ---------- start ----------

// index.html?ufc=229 opens UFC 229 (the fighter page links here)
const asked = new URLSearchParams(window.location.search).get("ufc");
let startIndex = findIndexByNumber(asked);
if (startIndex === -1) {
  startIndex = findNextEvent();
}
loadEvent(startIndex);
