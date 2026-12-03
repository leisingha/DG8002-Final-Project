// lookup.js
// Page script for index.html ("event lookup").
// Look up any numbered UFC event by number or search, then load its card from ESPN.

import { setupNav } from "./nav.js";
import { NUMBERED_EVENTS } from "./events-index.js";
import { getEventNumber, getNumberedEvent, getNumberedEventsForYear, simplifyEvent } from "./api.js";
import { getTimeLeft, twoDigits } from "./countdown.js";

// page elements
const statusText = document.getElementById("event-status");
const eventName = document.getElementById("event-name");
const eventMeta = document.getElementById("event-meta");
const countdownBox = document.getElementById("countdown");
const prevButton = document.getElementById("prev-btn");
const nextButton = document.getElementById("next-btn");
const prevLabel = document.getElementById("prev-label");
const nextLabel = document.getElementById("next-label");
const jumpForm = document.getElementById("jump-form");
const jumpInput = document.getElementById("jump-input");
const jumpError = document.getElementById("jump-error");
const searchInput = document.getElementById("search-input");
const searchCount = document.getElementById("search-count");
const eventList = document.getElementById("event-list");
const weightFilter = document.getElementById("weight-filter");
const cardCount = document.getElementById("card-count");
const fightList = document.getElementById("fight-list");
const errorBox = document.getElementById("error-box");
const errorText = document.getElementById("error-text");
const retryButton = document.getElementById("retry-btn");

// page state
let events = [];          // every numbered event, oldest first: { number, name, date }
let currentIndex = -1;    // which event is on screen
let currentEvent = null;  // the loaded card, from simplifyEvent()
let timerId = null;
let requestCount = 0;     // used to ignore old answers when someone clicks quickly


// ---------- the event list ----------

function buildEvents(pairs) {
  const list = [];
  for (let i = 0; i < pairs.length; i++) {
    list.push({ number: getEventNumber(pairs[i][0]), name: pairs[i][0], date: pairs[i][1] });
  }
  list.sort(function (a, b) {
    return a.date < b.date ? -1 : 1;
  });
  return list;
}

function findIndexByNumber(number) {
  for (let i = 0; i < events.length; i++) {
    if (events[i].number === number) {
      return i;
    }
  }
  return -1;
}

// the first event that hasn't happened yet, or the last one if none are left
function getDefaultIndex() {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  for (let i = 0; i < events.length; i++) {
    if (events[i].date >= yesterday) {
      return i;
    }
  }
  return events.length - 1;
}

// "UFC 200: Tate vs. Nunes" -> "Tate vs. Nunes" (old events with no subtitle keep their name)
function getSubtitle(name) {
  const colon = name.indexOf(": ");
  if (colon === -1) {
    return "";
  }
  return name.slice(colon + 2);
}

function renderList() {
  const text = searchInput.value.trim().toLowerCase();
  let shown = 0;
  eventList.innerHTML = "";

  // newest first
  for (let i = events.length - 1; i >= 0; i--) {
    const searchable = (events[i].name + " " + events[i].date.slice(0, 4)).toLowerCase();
    if (text !== "" && !searchable.includes(text)) {
      continue;
    }

    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "event-btn";
    button.dataset.index = String(i);
    if (i === currentIndex) {
      button.setAttribute("aria-current", "true");
    }

    const num = document.createElement("span");
    num.className = "event-num";
    num.textContent = "UFC " + events[i].number;
    button.appendChild(num);

    const title = document.createElement("span");
    title.className = "event-title";
    title.textContent = getSubtitle(events[i].name);
    button.appendChild(title);

    const year = document.createElement("span");
    year.className = "event-year";
    year.textContent = events[i].date.slice(0, 4);
    button.appendChild(year);

    item.appendChild(button);
    eventList.appendChild(item);
    shown++;
  }

  if (text === "") {
    searchCount.textContent = events.length + " numbered events";
  } else if (shown === 0) {
    searchCount.textContent = "no events match \"" + searchInput.value.trim() + "\"";
  } else {
    searchCount.textContent = shown + " of " + events.length + " events match";
  }
}


// ---------- choosing an event ----------

// changing the address (#ufc-200) is what loads an event,
// so the back button and shared links both work
function goToEvent(index) {
  const hash = "#ufc-" + events[index].number;
  if (window.location.hash === hash) {
    loadEvent(index);
  } else {
    window.location.hash = hash;
  }
}

function readHash() {
  const match = /^#ufc-(\d+(\.\d+)?)$/.exec(window.location.hash);
  if (!match) {
    return -1;
  }
  return findIndexByNumber(match[1]);
}

function updateNavButtons() {
  if (currentIndex > 0) {
    prevButton.disabled = false;
    prevLabel.textContent = "UFC " + events[currentIndex - 1].number;
  } else {
    prevButton.disabled = true;
    prevLabel.textContent = "none";
  }

  if (currentIndex < events.length - 1) {
    nextButton.disabled = false;
    nextLabel.textContent = "UFC " + events[currentIndex + 1].number;
  } else {
    nextButton.disabled = true;
    nextLabel.textContent = "none";
  }
}


// ---------- loading a card ----------

async function loadEvent(index) {
  currentIndex = index;
  requestCount++;
  const thisRequest = requestCount;
  const chosen = events[index];

  // show what we already know straight away
  clearInterval(timerId);
  countdownBox.hidden = true;
  statusText.textContent = "UFC " + chosen.number + " / loading";
  statusText.classList.remove("live");
  eventName.textContent = chosen.name;
  eventMeta.textContent = "";
  errorBox.hidden = true;
  fightList.innerHTML = "";
  cardCount.textContent = "loading the card...";
  updateNavButtons();
  renderList();

  try {
    const raw = await getNumberedEvent(chosen.number, chosen.date);

    // someone picked another event while this one was loading
    if (thisRequest !== requestCount) {
      return;
    }

    if (raw === null) {
      currentEvent = null;
      statusText.textContent = "UFC " + chosen.number;
      eventMeta.textContent = formatDay(chosen.date);
      cardCount.textContent = "ESPN doesn't have a fight card for this event yet.";
      resetWeightFilter([]);
      return;
    }

    currentEvent = simplifyEvent(raw);
    renderHero(chosen.number);
    fillWeightFilter();
    renderFights();
  } catch (error) {
    if (thisRequest === requestCount) {
      showError("Couldn't load UFC " + chosen.number + ". Check your connection and try again. (" + error.message + ")");
    }
  }
}

function showError(message) {
  clearInterval(timerId);
  errorText.textContent = message;
  errorBox.hidden = false;
  cardCount.textContent = "";
  countdownBox.hidden = true;
  statusText.textContent = "no signal";
}


// ---------- drawing the page ----------

function formatDay(dateText) {
  const date = new Date(dateText + "T12:00:00Z");
  return date.toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function renderHero(number) {
  statusText.classList.remove("live");
  if (currentEvent.state === "pre") {
    statusText.textContent = "UFC " + number + " / upcoming";
  } else if (currentEvent.state === "in") {
    statusText.textContent = "UFC " + number + " / live now";
    statusText.classList.add("live");
  } else {
    statusText.textContent = "UFC " + number + " / results";
  }

  eventName.textContent = currentEvent.name;

  const dateText = currentEvent.date.toLocaleString("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short"
  });
  eventMeta.textContent = currentEvent.venue ? dateText + " / " + currentEvent.venue : dateText;

  if (currentEvent.state === "pre") {
    countdownBox.hidden = false;
    updateCountdown();
    timerId = setInterval(updateCountdown, 1000);
  }
}

function updateCountdown() {
  const left = getTimeLeft(currentEvent.date);

  document.getElementById("count-days").textContent = left.days;
  document.getElementById("count-hours").textContent = twoDigits(left.hours);
  document.getElementById("count-mins").textContent = twoDigits(left.minutes);
  document.getElementById("count-secs").textContent = twoDigits(left.seconds);

  if (left.total === 0) {
    clearInterval(timerId);
  }
}

function resetWeightFilter(classes) {
  weightFilter.innerHTML = "";
  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "all weight classes";
  weightFilter.appendChild(allOption);

  for (let i = 0; i < classes.length; i++) {
    const option = document.createElement("option");
    option.value = classes[i];
    option.textContent = classes[i];
    weightFilter.appendChild(option);
  }
}

function fillWeightFilter() {
  const classes = [];
  for (let i = 0; i < currentEvent.bouts.length; i++) {
    const weightClass = currentEvent.bouts[i].weightClass;
    if (!classes.includes(weightClass)) {
      classes.push(weightClass);
    }
  }
  classes.sort();
  resetWeightFilter(classes);
}

function renderFights() {
  const filter = weightFilter.value;
  const bouts = currentEvent.bouts;
  let shown = 0;

  fightList.innerHTML = "";

  if (bouts.length === 0) {
    cardCount.textContent = "no bouts announced yet";
    return;
  }

  for (let i = 0; i < bouts.length; i++) {
    if (filter !== "all" && bouts[i].weightClass !== filter) {
      continue;
    }
    // index 0 is the main event because the list was reversed in api.js
    fightList.appendChild(buildFight(bouts[i], i === 0));
    shown++;
  }

  if (shown === bouts.length) {
    cardCount.textContent = bouts.length + " bouts on the card";
  } else {
    cardCount.textContent = shown + " of " + bouts.length + " bouts shown";
  }
}

function buildFight(bout, isMainEvent) {
  const item = document.createElement("li");
  item.className = "fight";
  if (isMainEvent) {
    item.classList.add("main-event");
  }

  const tags = document.createElement("div");
  tags.className = "fight-tags";
  if (isMainEvent) {
    tags.appendChild(makeTag("main event", "tag tag-main"));
  }
  tags.appendChild(makeTag(bout.weightClass, "tag"));
  item.appendChild(tags);

  const row = document.createElement("div");
  row.className = "fighters";
  row.appendChild(buildFighter(bout.fighters[0]));

  const vs = document.createElement("span");
  vs.className = "vs";
  vs.textContent = "vs";
  row.appendChild(vs);

  row.appendChild(buildFighter(bout.fighters[1]));
  item.appendChild(row);

  const result = document.createElement("p");
  result.className = "fight-result";
  result.textContent = getResultText(bout);
  item.appendChild(result);

  return item;
}

function buildFighter(fighter) {
  const box = document.createElement("div");
  box.className = "fighter";

  if (!fighter) {
    fighter = { name: "TBA", record: "", winner: false };
  }
  if (fighter.winner) {
    box.classList.add("winner");
  }

  const name = document.createElement("span");
  name.className = "fighter-name";
  name.textContent = fighter.name;
  box.appendChild(name);

  const record = document.createElement("span");
  record.className = "fighter-record";
  record.textContent = fighter.record ? "record " + fighter.record : "";
  box.appendChild(record);

  return box;
}

function makeTag(text, className) {
  const tag = document.createElement("span");
  tag.className = className;
  tag.textContent = text;
  return tag;
}

// pairs up the judges' totals: winner first, e.g. "48-47, 48-47, 49-46"
function getJudgesText(first, second) {
  const cards = [];
  for (let i = 0; i < first.judges.length && i < second.judges.length; i++) {
    cards.push(first.judges[i] + "-" + second.judges[i]);
  }
  return cards.join(", ");
}

function getResultText(bout) {
  if (bout.state === "in") {
    return "in progress: round " + bout.round;
  }
  if (!bout.completed) {
    return bout.statusText.toLowerCase();
  }

  const a = bout.fighters[0];
  const b = bout.fighters[1];
  if (!a || !b) {
    return "result not listed";
  }

  let winner = null;
  let loser = null;
  if (a.winner) {
    winner = a;
    loser = b;
  } else if (b.winner) {
    winner = b;
    loser = a;
  }

  if (winner === null) {
    if (a.judges.length > 0) {
      return "no winner: judges scored it " + getJudgesText(a, b);
    }
    return "no winner listed (draw or no contest)";
  }

  if (winner.judges.length > 0 && loser.judges.length > 0) {
    return winner.name + " wins on the judges' cards: " + getJudgesText(winner, loser);
  }
  return winner.name + " wins / ended round " + bout.round + " at " + bout.clock;
}


// ---------- live update of the event list ----------

// the built-in list was made in Dec 2026. This asks ESPN for this year's and next
// year's calendars and adds any numbered event the list doesn't have yet.
async function addNewEvents() {
  const thisYear = new Date().getUTCFullYear();
  let added = 0;

  for (let year = thisYear; year <= thisYear + 1; year++) {
    try {
      const pairs = await getNumberedEventsForYear(year);
      for (let i = 0; i < pairs.length; i++) {
        const number = getEventNumber(pairs[i][0]);
        if (findIndexByNumber(number) === -1) {
          events.push({ number: number, name: pairs[i][0], date: pairs[i][1] });
          added++;
        }
      }
    } catch (error) {
      // not a big deal, the built-in list still works
      console.warn("Couldn't check ESPN's " + year + " calendar:", error.message);
    }
  }

  if (added > 0) {
    const shownNumber = currentIndex >= 0 ? events[currentIndex].number : null;
    events.sort(function (x, y) {
      return x.date < y.date ? -1 : 1;
    });
    if (shownNumber !== null) {
      currentIndex = findIndexByNumber(shownNumber);
    }
    updateNavButtons();
    renderList();
  }
}


// ---------- event handlers ----------

// jump straight to a number
jumpForm.addEventListener("submit", function (event) {
  event.preventDefault();

  // accept "200", "UFC 200" or "ufc200"
  const typed = jumpInput.value.trim().toLowerCase().replace("ufc", "").trim();

  if (typed === "") {
    jumpError.textContent = "Type an event number, like 200.";
    return;
  }
  if (!/^\d+(\.\d+)?$/.test(typed)) {
    jumpError.textContent = "That isn't a number. Try something like 229.";
    return;
  }

  const number = String(Number(typed));   // "0200" -> "200"
  const index = findIndexByNumber(number);
  if (index === -1) {
    jumpError.textContent = "There's no UFC " + number + " in the list. It was either cancelled or hasn't been announced.";
    return;
  }

  jumpError.textContent = "";
  jumpInput.value = "";
  goToEvent(index);
  document.getElementById("event-hero").scrollIntoView({ behavior: "smooth" });
});

jumpInput.addEventListener("input", function () {
  jumpError.textContent = "";
});

// filter the list as you type
searchInput.addEventListener("input", renderList);

// one click listener for every button in the list
eventList.addEventListener("click", function (event) {
  const button = event.target.closest(".event-btn");
  if (!button) {
    return;
  }
  goToEvent(Number(button.dataset.index));
  document.getElementById("event-hero").scrollIntoView({ behavior: "smooth" });
});

prevButton.addEventListener("click", function () {
  if (currentIndex > 0) {
    goToEvent(currentIndex - 1);
  }
});

nextButton.addEventListener("click", function () {
  if (currentIndex < events.length - 1) {
    goToEvent(currentIndex + 1);
  }
});

// back/forward buttons and shared links (#ufc-229)
window.addEventListener("hashchange", function () {
  const index = readHash();
  if (index !== -1) {
    loadEvent(index);
  }
});

weightFilter.addEventListener("change", function () {
  if (currentEvent) {
    renderFights();
  }
});

retryButton.addEventListener("click", function () {
  if (currentIndex >= 0) {
    loadEvent(currentIndex);
  }
});


// ---------- start ----------

setupNav();
events = buildEvents(NUMBERED_EVENTS);

let startIndex = readHash();
if (startIndex === -1) {
  startIndex = getDefaultIndex();
}
loadEvent(startIndex);
addNewEvents();
