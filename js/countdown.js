// countdown.js
// Works out how long is left until a date. Used by the fight night page.

export function getTimeLeft(targetDate) {
  const total = targetDate.getTime() - Date.now();

  if (total <= 0) {
    return { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const seconds = Math.floor(total / 1000) % 60;
  const minutes = Math.floor(total / 1000 / 60) % 60;
  const hours = Math.floor(total / 1000 / 60 / 60) % 24;
  const days = Math.floor(total / 1000 / 60 / 60 / 24);

  return { total: total, days: days, hours: hours, minutes: minutes, seconds: seconds };
}

// adds a leading zero so 7 shows as 07
export function twoDigits(number) {
  return String(number).padStart(2, "0");
}
