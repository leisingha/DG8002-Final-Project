# Fight Week

An unofficial UFC fan site for the DG8002 Website Project (solo).
Plain HTML, CSS and JavaScript modules. No frameworks, no build step.

## Pages

| Page | File | What it does |
| --- | --- | --- |
| Events | `index.html` | Look up any numbered UFC event (UFC 1 onward) by number, by searching the list, or with previous / next. Shows the full fight card with results and judges' scores. `index.html?ufc=229` opens UFC 229. |
| Fighters | `fighter.html` | Search for a fighter by name and see their record, stats and full fight history. `fighter.html?id=3022677` opens that fighter. Fighter names on the event page link here. |

## Files

```
index.html          events page
fighter.html        fighters page
css/style.css       all the styles
js/api.js           every call to ESPN
js/events-index.js  list of every numbered UFC event and its date
js/lookup.js        script for index.html
js/fighter.js       script for fighter.html
images/octagon.svg  logo
```

## Running it locally

The scripts are ES modules, so they won't run if you open the HTML file straight
from your folder (`file://`). Use the VS Code Live Server extension, or run

```
python3 -m http.server 8000
```

and open http://localhost:8000.

## API

ESPN's public feeds on `https://site.web.api.espn.com/apis/`. No key needed.

- `site/v2/sports/mma/ufc/scoreboard?dates=YYYYMMDD-YYYYMMDD` gives the events in a date range with every bout. The page searches the day before to the day after an event's date and picks the event whose number matches.
- `common/v3/search?type=player&sport=mma&query=NAME` finds fighters.
- `common/v3/sports/mma/athletes/ID` gives a fighter's profile and fight history.

`events-index.js` was built from ESPN's season calendars (`scoreboard?dates=YYYY`) for 1993 to 2027.
UFC 151, 176 and 233 aren't in it because they were cancelled.

Not affiliated with the UFC or ESPN.
