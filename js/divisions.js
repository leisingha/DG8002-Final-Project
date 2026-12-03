// divisions.js
// UFC weight division limits in pounds, lightest first.
// Also the helpers that turn a weight into a division.

export const DIVISIONS = {
  men: [
    { name: "Flyweight", limit: 125 },
    { name: "Bantamweight", limit: 135 },
    { name: "Featherweight", limit: 145 },
    { name: "Lightweight", limit: 155 },
    { name: "Welterweight", limit: 170 },
    { name: "Middleweight", limit: 185 },
    { name: "Light Heavyweight", limit: 205 },
    { name: "Heavyweight", limit: 265 }
  ],
  women: [
    { name: "Strawweight", limit: 115 },
    { name: "Flyweight", limit: 125 },
    { name: "Bantamweight", limit: 135 },
    { name: "Featherweight", limit: 145 }
  ]
};

const LBS_PER_KG = 2.20462;

export function kgToLbs(kg) {
  return kg * LBS_PER_KG;
}

export function lbsToKg(lbs) {
  return lbs / LBS_PER_KG;
}

// rounds to one decimal place, e.g. 3.14159 -> 3.1
export function oneDecimal(number) {
  return Math.round(number * 10) / 10;
}

// returns the index of the lightest division the weight fits in,
// or -1 if the weight is over the heaviest limit
export function findDivision(weightLbs, list) {
  for (let i = 0; i < list.length; i++) {
    if (weightLbs <= list[i].limit) {
      return i;
    }
  }
  return -1;
}
