// scoring.js
// The 10-point must rules for the "judge it" page.
// No page elements in here, only the maths, so it is easy to test.

// every way a round can be scored on this card
export const SCORE_OPTIONS = [
  { label: "10-9 red", red: 10, blue: 9 },
  { label: "10-8 red", red: 10, blue: 8 },
  { label: "10-10", red: 10, blue: 10 },
  { label: "10-8 blue", red: 8, blue: 10 },
  { label: "10-9 blue", red: 9, blue: 10 }
];

// rounds is an array with one entry per round.
// each entry is an index into SCORE_OPTIONS, or null if not scored yet.
export function getTotals(rounds) {
  let red = 0;
  let blue = 0;
  let scored = 0;

  for (let i = 0; i < rounds.length; i++) {
    if (rounds[i] !== null) {
      red = red + SCORE_OPTIONS[rounds[i]].red;
      blue = blue + SCORE_OPTIONS[rounds[i]].blue;
      scored++;
    }
  }

  return { red: red, blue: blue, scored: scored };
}

export function getVerdict(totals, roundCount, redName, blueName) {
  if (totals.scored < roundCount) {
    return "scored " + totals.scored + " of " + roundCount + " rounds";
  }
  if (totals.red > totals.blue) {
    return redName + " wins " + totals.red + "-" + totals.blue + " on your card";
  }
  if (totals.blue > totals.red) {
    return blueName + " wins " + totals.blue + "-" + totals.red + " on your card";
  }
  return "draw, " + totals.red + "-" + totals.blue;
}

// checks the setup form. returns an error message, or "" if everything is fine
export function checkNames(redName, blueName) {
  if (redName === "" || blueName === "") {
    return "Enter a name for both corners.";
  }
  if (redName.toLowerCase() === blueName.toLowerCase()) {
    return "A fighter can't fight themselves. Use two different names.";
  }
  return "";
}
