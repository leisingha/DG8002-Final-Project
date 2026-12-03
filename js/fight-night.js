// fight-night.js
// Page script for index.html. Loads a fight card from the ESPN feed,
// runs the countdown, and handles the event picker and weight filter.

import { setupNav } from "./nav.js";
import { getScoreboard, getDateRange, simplifyEvent } from "./api.js";
import { getTimeLeft, twoDigits } from "./countdown.js";

// page elements
const statusText = document.getElementById("event-status");
const eventName = document.getElementById("event-name");
const eventMeta = document.getElementById("event-meta");
const countdownBox = document.getElementById("countdown");
const pastSelect = document.getElementById("past-select");
const weightFilter = document.getElementById("weight-filter");
const cardCount = document.getElementById("card-count");
const fightList = document.getElementById("fight-list");
const errorBox = document.getElementById("error-box");
const errorText = document.getElementById("error-text");
const retryButton = document.getElementById("retry-btn");

// page state
let currentEvent = null;
let pastEvents = [];      // calendar entries for events that already happened
let timerId = null;
let lastRequest = { dates: "", name: "" };


// ---------- loading ----------

async function loadEvent(dates, wantedName) {
  lastRequest = { dates: dates, name: wantedName };
  errorBox.hidden = true;
  fightList.innerHTML = "";
  cardCount.textContent = "loading the card...";

  try {
    const data = await getScoreboard(dates);

    // the first load also gives us the season calendar for the picker
    if (pastEvents.length === 0 && data.leagues && data.leagues[0]) {
      fillPastEvents(data.leagues[0].calendar || []);
    }

    const event = pickEvent(data.events || [], wantedName);
    if (!event) {
      showError("No fight card was found for that date.");
      return;
    }

    currentEvent = simplifyEvent(event);
    renderHero();
    fillWeightFilter();
    renderFights();
  } catch (error) {
    showError("Couldn't load the fight card. Check your connection and try again. (" + error.message + ")");
  }
}

// a date range can return more than one event, so match by name if we can
function pickEvent(events, wantedName) {
  if (events.length === 0) {
    return null;
  }
  if (wantedName) {
    for (let i = 0; i < events.length; i++) {
      if (events[i].name === wantedName) {
        return events[i];
      }
    }
  }
  return events[0];
}

function showError(message) {
  clearInterval(timerId);
  errorText.textContent = message;
  errorBox.hidden = false;
  cardCount.textContent = "";
  statusText.textContent = "no signal";
  statusText.classList.remove("live");
  eventName.textContent = "card unavailable";
  eventMeta.textContent = "";
  countdownBox.hidden = true;
}


// ---------- the past events picker ----------

function fillPastEvents(calendar) {
  const now = Date.now();

  // newest first, and only events that have finished
  for (let i = calendar.length - 1; i >= 0; i--) {
    if (new Date(calendar[i].endDate).getTime() < now) {
      pastEvents.push(calendar[i]);
    }
  }

  for (let i = 0; i < pastEvents.length; i++) {
    const option = document.createElement("option");
    option.value = String(i);
    option.textContent = pastEvents[i].label;
    pastSelect.appendChild(option);
  }
}


// ---------- drawing the page ----------

function renderHero() {
  if (currentEvent.state === "pre") {
    statusText.textContent = "next event";
    statusText.classList.remove("live");
  } else if (currentEvent.state === "in") {
    statusText.textContent = "live now";
    statusText.classList.add("live");
  } else {
    statusText.textContent = "results";
    statusText.classList.remove("live");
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

  startCountdown();
}

function startCountdown() {
  clearInterval(timerId);

  if (currentEvent.state !== "pre") {
    countdownBox.hidden = true;
    return;
  }

  countdownBox.hidden = false;
  updateCountdown();
  timerId = setInterval(updateCountdown, 1000);
}

function updateCountdown() {
  const left = getTimeLeft(currentEvent.date);

  document.getElementById("count-days").textContent = left.days;
  document.getElementById("count-hours").textContent = twoDigits(left.hours);
  document.getElementById("count-mins").textContent = twoDigits(left.minutes);
  document.getElementById("count-secs").textContent = twoDigits(left.seconds);

  if (left.total === 0) {
    clearInterval(timerId);
    statusText.textContent = "fight night is here";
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

  // reset the list, keeping only the "all" option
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

function renderFights() {
  const filter = weightFilter.value;
  const bouts = currentEvent.bouts;
  let shown = 0;

  fightList.innerHTML = "";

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

  // tags across the top
  const tags = document.createElement("div");
  tags.className = "fight-tags";
  if (isMainEvent) {
    tags.appendChild(makeTag("main event", "tag tag-main"));
  }
  tags.appendChild(makeTag(bout.weightClass, "tag"));
  item.appendChild(tags);

  // the two fighters with "vs" in the middle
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

function getResultText(bout) {
  if (bout.state === "in") {
    return "in progress: round " + bout.round;
  }
  if (!bout.completed) {
    return bout.statusText.toLowerCase();
  }

  for (let i = 0; i < bout.fighters.length; i++) {
    if (bout.fighters[i].winner) {
      return bout.fighters[i].name + " wins / ended round " + bout.round + " at " + bout.clock;
    }
  }
  return "no winner listed (draw or no contest)";
}


// ---------- event handlers ----------

// weight class filter: redraw the list without fetching again
weightFilter.addEventListener("change", function () {
  if (currentEvent) {
    renderFights();
  }
});

// event picker: "" means the next event, anything else is an index into pastEvents
pastSelect.addEventListener("change", function () {
  const choice = pastSelect.value;
  if (choice === "") {
    loadEvent("", "");
  } else {
    const entry = pastEvents[Number(choice)];
    loadEvent(getDateRange(entry), entry.label);
  }
});

// retry repeats whatever the last request was
retryButton.addEventListener("click", function () {
  loadEvent(lastRequest.dates, lastRequest.name);
});


// ---------- start ----------

setupNav();
loadEvent("", "");
