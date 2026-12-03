// api.js
// Everything that talks to the ESPN scoreboard feed lives here.
// No API key is needed. With no date it returns the next (or current) event.

const BASE_URL = "https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard";

// fetch the scoreboard. dates is optional, e.g. "20260124-20260125"
export async function getScoreboard(dates) {
  let url = BASE_URL;
  if (dates) {
    url = url + "?dates=" + dates;
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("ESPN answered with status " + response.status);
  }
  return await response.json();
}

// turn a Date into the YYYYMMDD text ESPN expects (in UTC)
export function toEspnDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return year + month + day;
}

// calendar entries are in UTC, but ESPN files events under the US date.
// starting the range a day early makes sure the event is inside it.
export function getDateRange(calendarEntry) {
  const start = new Date(calendarEntry.startDate);
  start.setUTCDate(start.getUTCDate() - 1);
  const end = new Date(calendarEntry.endDate);
  return toEspnDate(start) + "-" + toEspnDate(end);
}

// ESPN sends a lot of data. This pulls out only what the page shows.
export function simplifyEvent(event) {
  const bouts = [];
  const competitions = event.competitions || [];

  for (let i = 0; i < competitions.length; i++) {
    const comp = competitions[i];
    const fighters = [];

    for (let j = 0; j < comp.competitors.length; j++) {
      const person = comp.competitors[j];
      let record = "";
      if (person.records && person.records.length > 0) {
        record = person.records[0].summary;
      }
      fighters.push({
        name: person.athlete ? person.athlete.displayName : "TBA",
        record: record,
        winner: person.winner === true,
        order: person.order
      });
    }

    // keep the same corner order every time
    fighters.sort(function (a, b) {
      return a.order - b.order;
    });

    bouts.push({
      weightClass: comp.type && comp.type.abbreviation ? comp.type.abbreviation : "Catchweight",
      state: comp.status.type.state,          // "pre", "in" or "post"
      completed: comp.status.type.completed,
      statusText: comp.status.type.description,
      round: comp.status.period,
      clock: comp.status.displayClock,
      fighters: fighters
    });
  }

  // ESPN lists the main event last. The page shows it first.
  bouts.reverse();

  let venue = "";
  const firstComp = competitions[0];
  if (firstComp && firstComp.venue) {
    venue = firstComp.venue.fullName || "";
    if (firstComp.venue.address && firstComp.venue.address.city) {
      venue = venue + ", " + firstComp.venue.address.city;
    }
  }

  return {
    name: event.name,
    date: new Date(event.date),
    state: getEventState(bouts, new Date(event.date)),
    venue: venue,
    bouts: bouts
  };
}

// work out the state of the whole event from its bouts.
// a bout that got cancelled can stay "scheduled" forever, so an event that
// started more than 12 hours ago with some results counts as finished.
function getEventState(bouts, eventDate) {
  let finished = 0;
  for (let i = 0; i < bouts.length; i++) {
    if (bouts[i].state === "in") {
      return "in";
    }
    if (bouts[i].completed) {
      finished++;
    }
  }

  if (finished === 0) {
    return "pre";
  }
  if (finished === bouts.length) {
    return "post";
  }

  const twelveHours = 12 * 60 * 60 * 1000;
  if (Date.now() - eventDate.getTime() > twelveHours) {
    return "post";
  }
  return "in";
}
