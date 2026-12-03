// api.js
// Everything that talks to the ESPN scoreboard feed lives here.
// No API key is needed.
//   scoreboard?dates=YYYYMMDD-YYYYMMDD  -> the events in that date range, with every bout
//   scoreboard?dates=YYYY&limit=1       -> that year's calendar (and only one event, to keep it small)

const BASE_URL = "https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard";

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("ESPN answered with status " + response.status);
  }
  return await response.json();
}

// pulls the number out of an event name: "UFC 200: Tate vs. Nunes" -> "200".
// it's kept as text because of the two half events, UFC 17.5 and UFC 37.5.
// returns null for anything that isn't a numbered event (Fight Nights etc.)
export function getEventNumber(name) {
  const match = /^UFC (\d+(\.\d+)?)/.exec(name);
  if (match) {
    return match[1];
  }
  return null;
}

// turn a Date into the YYYYMMDD text ESPN expects (in UTC)
export function toEspnDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return year + month + day;
}

// ESPN files events under the US date, which can be a day off from UTC,
// so search from the day before to the day after
function getDateRange(dateText) {
  const start = new Date(dateText + "T00:00:00Z");
  start.setUTCDate(start.getUTCDate() - 1);
  const end = new Date(dateText + "T00:00:00Z");
  end.setUTCDate(end.getUTCDate() + 1);
  return toEspnDate(start) + "-" + toEspnDate(end);
}

// load one numbered event. dateText is "YYYY-MM-DD", number is "200".
// returns the raw ESPN event, or null if ESPN has nothing for it.
export async function getNumberedEvent(number, dateText) {
  const data = await getJson(BASE_URL + "?dates=" + getDateRange(dateText));
  const events = data.events || [];

  // a range can hold a Fight Night too, so match on the number
  for (let i = 0; i < events.length; i++) {
    if (getEventNumber(events[i].name) === number) {
      return events[i];
    }
  }
  return null;
}

// the numbered events in one year's calendar, as [name, "YYYY-MM-DD"] pairs
export async function getNumberedEventsForYear(year) {
  const data = await getJson(BASE_URL + "?dates=" + year + "&limit=1");
  const list = [];
  if (!data.leagues || !data.leagues[0] || !data.leagues[0].calendar) {
    return list;
  }

  const calendar = data.leagues[0].calendar;
  for (let i = 0; i < calendar.length; i++) {
    if (getEventNumber(calendar[i].label) !== null) {
      list.push([calendar[i].label, calendar[i].startDate.slice(0, 10)]);
    }
  }
  return list;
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

      // judges' totals, only there when the fight went to a decision
      const judges = [];
      if (person.linescores && person.linescores.length > 0 && person.linescores[0].linescores) {
        const cards = person.linescores[0].linescores;
        for (let k = 0; k < cards.length; k++) {
          judges.push(cards[k].value);
        }
      }

      fighters.push({
        name: person.athlete ? person.athlete.displayName : "TBA",
        record: record,
        winner: person.winner === true,
        order: person.order,
        judges: judges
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
