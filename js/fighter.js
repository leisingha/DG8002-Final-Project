// fighter.js
// Page script for fighter.html: search for a fighter and show their profile.

import { searchFighters, getFighter, getEventNumber } from "./api.js";

// page elements
const searchForm = document.getElementById("search-form");
const nameInput = document.getElementById("name-input");
const searchMessage = document.getElementById("search-message");
const results = document.getElementById("results");
const profile = document.getElementById("profile");
const historySection = document.getElementById("history");


// ---------- search ----------

searchForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  const text = nameInput.value.trim();

  if (text.length < 2) {
    searchMessage.textContent = "Type at least 2 letters.";
    results.innerHTML = "";
    return;
  }

  searchMessage.textContent = "searching...";
  results.innerHTML = "";

  try {
    const fighters = await searchFighters(text);
    if (fighters.length === 0) {
      searchMessage.textContent = "No fighters found for \"" + text + "\".";
      return;
    }

    searchMessage.textContent = fighters.length + " found";
    let html = "";
    for (let i = 0; i < fighters.length; i++) {
      html += `<li><a class="result-link" href="fighter.html?id=${fighters[i].id}">${fighters[i].name}</a></li>`;
    }
    results.innerHTML = html;
  } catch (error) {
    searchMessage.textContent = "Couldn't reach ESPN. Try again.";
  }
});


// ---------- profile ----------

function showProfile(fighter) {
  document.title = "Fight Week | " + fighter.name;
  document.getElementById("nickname").textContent = fighter.nickname ? "\"" + fighter.nickname + "\"" : "fighter";
  document.getElementById("fighter-name").textContent = fighter.name;
  document.getElementById("fighter-record").textContent = fighter.record;

  // label / value pairs for the stats table
  const stats = [
    ["division", fighter.division],
    ["wins / losses by KO", fighter.koRecord],
    ["wins / losses by submission", fighter.subRecord],
    ["age", fighter.age],
    ["height", fighter.height],
    ["weight", fighter.weight],
    ["reach", fighter.reach],
    ["stance", fighter.stance],
    ["style", fighter.style],
    ["country", fighter.country],
    ["team", fighter.team]
  ];

  let html = "";
  for (let i = 0; i < stats.length; i++) {
    html += `<tr><th>${stats[i][0]}</th><td>${stats[i][1]}</td></tr>`;
  }
  document.getElementById("stats-body").innerHTML = html;
  profile.hidden = false;
}

function showHistory(fights) {
  let html = "";

  for (let i = 0; i < fights.length; i++) {
    const fight = fights[i];

    // numbered UFC events link to that event's card
    let eventCell = fight.event;
    const number = getEventNumber(fight.event);
    if (number !== null) {
      eventCell = `<a href="index.html?ufc=${number}">${fight.event}</a>`;
    }

    html += `
      <tr>
        <td>${fight.date}</td>
        <td class="result result-${fight.result}">${fight.result}</td>
        <td><a href="fighter.html?id=${fight.opponentId}">${fight.opponent}</a></td>
        <td>${fight.method}, R${fight.round} ${fight.clock}</td>
        <td>${eventCell}</td>
      </tr>`;
  }

  if (fights.length === 0) {
    html = `<tr><td colspan="5">No fights on record.</td></tr>`;
  }

  document.getElementById("history-body").innerHTML = html;
  historySection.hidden = false;
}

async function loadFighter(id) {
  searchMessage.textContent = "loading fighter...";
  try {
    const fighter = await getFighter(id);
    searchMessage.textContent = "";
    showProfile(fighter);
    showHistory(fighter.fights);
  } catch (error) {
    searchMessage.textContent = "Couldn't load that fighter. Try searching again.";
  }
}


// ---------- start ----------

// fighter.html?id=3022677 opens that fighter (the event cards link here)
const id = new URLSearchParams(window.location.search).get("id");
if (id) {
  loadFighter(id);
}
