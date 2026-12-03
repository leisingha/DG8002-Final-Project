# Fight Week

An unofficial UFC fan site built for the DG8002 Website Project (solo).
Plain HTML, CSS, and JavaScript modules. No frameworks, no build step.

## Pages

| Page | File | What it does |
| --- | --- | --- |
| Event Lookup | `index.html` | Look up any numbered UFC event (UFC 1 onward) by number, search, or prev/next. Loads the full card from ESPN with results and judges' scores, counts down to upcoming events, filters by weight class. Links like `index.html#ufc-200` open that event. |
| Judge It | `scorecard.html` | Score a 3 or 5 round fight with the 10-point must system and get a verdict. |
| Make Weight | `weigh-in.html` | Enter a weight in lbs or kg and see which division it fits, how far under the limit it is, and the cut to the next division down. |

## Files

```
css/style.css      shared neo-brutalist styles
js/nav.js          menu button, dark mode, current page link (used on every page)
js/api.js          fetch + cleanup for the ESPN scoreboard feed
js/events-index.js every numbered event and its date (built from ESPN's calendars)
js/countdown.js    time-left maths for the countdown
js/lookup.js       index.html page script
js/scoring.js      10-point must maths
js/scorecard.js    scorecard.html page script
js/divisions.js    division limits and unit conversion
js/weigh-in.js     weigh-in.html page script
images/octagon.svg logo
```

## Running it locally

The scripts are ES modules, so opening the HTML file straight from your folder
(`file://`) will not run them. Use a local server instead, for example the
VS Code Live Server extension, or:

```
python3 -m http.server 8000
```

then open http://localhost:8000.

## API

`https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard`, no key needed.

- `?dates=YYYYMMDD-YYYYMMDD` returns the events in that range with every bout. The lookup searches the day before to the day after an event's date and picks the event whose number matches.
- `?dates=YYYY&limit=1` returns that year's calendar. `events-index.js` was built from these for 1993 to 2027, and the page checks this year and next year on load to add any newer numbered events.

ESPN has no UFC 151, 176 or 233 (cancelled events). It is an unofficial feed,
so the page shows an error message with a retry button if it fails.

Not affiliated with the UFC or ESPN.
