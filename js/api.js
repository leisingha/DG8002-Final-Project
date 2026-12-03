// api.js
// All the calls to ESPN's public MMA feeds. No API key is needed.

const SCOREBOARD_URL = "https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard";
const SEARCH_URL = "https://site.api.espn.com/apis/common/v3/search";
const FIGHTER_URL = "https://site.web.api.espn.com/apis/common/v3/sports/mma/athletes/";


async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("ESPN answered with status " + response.status);
  }
  return await response.json();
}


// "UFC 200: Tate vs. Nunes" -> "200". Returns null for events without a number.
// Kept as text because of UFC 17.5 and UFC 37.5.
export function getEventNumber(name) {
  const match = /^UFC (\d+(\.\d+)?)/.exec(name);
  if (match) {
    return match[1];
  }
  return null;
}


// Date -> "YYYYMMDD", the format ESPN wants
function toEspnDate(date) {
  return date.toISOString().slice(0, 10).replaceAll("-", "");
}


// ---------- events ----------

// Loads one numbered event. dateText looks like "2016-07-10".
// ESPN files events under the US date, so we search the day before to the day after.
// Returns the event, or null if ESPN doesn't have it.
export async function getEvent(number, dateText) {
  const day = new Date(dateText);
  const before = new Date(day.getTime() - 24 * 60 * 60 * 1000);
  const after = new Date(day.getTime() + 24 * 60 * 60 * 1000);

  const data = await getJson(SCOREBOARD_URL + "?dates=" + toEspnDate(before) + "-" + toEspnDate(after));

  // the range can include a Fight Night too, so match on the number
  for (let i = 0; i < data.events.length; i++) {
    if (getEventNumber(data.events[i].name) === number) {
      return cleanEvent(data.events[i]);
    }
  }
  return null;
}

// ESPN sends a lot of data. Keep only what the page shows.
function cleanEvent(event) {
  const bouts = [];

  for (let i = 0; i < event.competitions.length; i++) {
    const comp = event.competitions[i];
    const fighters = [];

    for (let j = 0; j < comp.competitors.length; j++) {
      const person = comp.competitors[j];

      // judges' scores only exist when the fight went to a decision
      const judges = [];
      if (person.linescores && person.linescores[0] && person.linescores[0].linescores) {
        const cards = person.linescores[0].linescores;
        for (let k = 0; k < cards.length; k++) {
          judges.push(cards[k].value);
        }
      }

      fighters.push({
        id: person.id,
        name: person.athlete ? person.athlete.displayName : "TBA",
        record: person.records && person.records.length > 0 ? person.records[0].summary : "",
        winner: person.winner === true,
        judges: judges
      });
    }

    bouts.push({
      weightClass: comp.type ? comp.type.abbreviation : "",
      finished: comp.status.type.completed,
      round: comp.status.period,
      clock: comp.status.displayClock,
      fighters: fighters
    });
  }

  // ESPN lists the main event last. We want it first.
  bouts.reverse();

  let venue = "";
  if (event.competitions.length > 0 && event.competitions[0].venue) {
    venue = event.competitions[0].venue.fullName;
  }

  return {
    name: event.name,
    date: new Date(event.date),
    venue: venue,
    bouts: bouts
  };
}


// ---------- fighters ----------

// Search fighters by name. Returns a list of { id, name }.
export async function searchFighters(text) {
  const data = await getJson(SEARCH_URL + "?type=player&sport=mma&limit=15&query=" + encodeURIComponent(text));
  const results = [];
  for (let i = 0; i < data.items.length; i++) {
    results.push({ id: data.items[i].id, name: data.items[i].displayName });
  }
  return results;
}

// Load one fighter's profile and fight history.
export async function getFighter(id) {
  const data = await getJson(FIGHTER_URL + id);
  const a = data.athlete;

  // the record lives in a list of stats, e.g. "wins-losses-draws" = "22-7-0"
  let record = "-";
  let koRecord = "-";
  let subRecord = "-";
  if (a.statsSummary) {
    const stats = a.statsSummary.statistics;
    for (let i = 0; i < stats.length; i++) {
      if (stats[i].name === "wins-losses-draws") {
        record = stats[i].displayValue;
      } else if (stats[i].name === "tkos-tkoLosses") {
        koRecord = stats[i].displayValue;
      } else if (stats[i].name === "submissions-submissionLosses") {
        subRecord = stats[i].displayValue;
      }
    }
  }

  // fight history: data.events is a list of keys, data.eventsMap has the details
  const fights = [];
  const keys = data.events || [];
  for (let i = 0; i < keys.length; i++) {
    const fight = data.eventsMap[keys[i]];
    fights.push({
      date: fight.gameDate.slice(0, 10),
      event: fight.name,
      opponent: fight.opponent.displayName,
      opponentId: fight.opponent.id,
      result: fight.gameResult || "-",
      method: fight.status && fight.status.result ? fight.status.result.displayName : "-",
      round: fight.status ? fight.status.period : "-",
      clock: fight.status ? fight.status.displayClock : "-"
    });
  }

  return {
    name: a.displayName,
    nickname: a.nickname || "",
    record: record,
    koRecord: koRecord,
    subRecord: subRecord,
    division: a.weightClass ? a.weightClass.text : "-",
    age: a.age || "-",
    height: a.displayHeight || "-",
    weight: a.displayWeight || "-",
    reach: a.displayReach || "-",
    stance: a.stance ? a.stance.text : "-",
    style: a.displayFightingStyle || "-",
    country: a.citizenship || "-",
    team: a.association ? a.association.name : "-",
    fights: fights
  };
}
