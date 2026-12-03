# Fight Week

An unofficial UFC fan site built for the DG8002 Website Project (solo).
Plain HTML, CSS, and JavaScript modules. No frameworks, no build step.

## Pages

| Page | File | What it does |
| --- | --- | --- |
| Fight Night | `index.html` | Loads the next UFC card from ESPN's public scoreboard feed, counts down to it, filters bouts by weight class, and loads results from past events. |
| Judge It | `scorecard.html` | Score a 3 or 5 round fight with the 10-point must system and get a verdict. |
| Make Weight | `weigh-in.html` | Enter a weight in lbs or kg and see which division it fits, how far under the limit it is, and the cut to the next division down. |

## Files

```
css/style.css      shared neo-brutalist styles
js/nav.js          menu button, dark mode, current page link (used on every page)
js/api.js          fetch + cleanup for the ESPN scoreboard feed
js/countdown.js    time-left maths for the countdown
js/fight-night.js  index.html page script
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

`https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard`
(optional `?dates=YYYYMMDD-YYYYMMDD`). No key needed. It is an unofficial feed,
so the page shows an error message with a retry button if it fails.

Not affiliated with the UFC or ESPN.
