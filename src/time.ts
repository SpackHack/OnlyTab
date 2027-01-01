export interface TimeWindow {
  from: string; // "HH:MM"
  to: string; // "HH:MM"
}

export function parseTime(value: string): number | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value);

  if (match === null) {
    return null;
  }

  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

export function isWithinWindow(
  nowMinutes: number,
  fromMinutes: number,
  toMinutes: number,
): boolean {
  if (fromMinutes === toMinutes) {
    // degenerate window, treat as no restriction
    return true;
  }

  if (fromMinutes < toMinutes) {
    return nowMinutes >= fromMinutes && nowMinutes < toMinutes;
  }

  // window spans midnight, e.g. 22:00 - 06:00
  return nowMinutes >= fromMinutes || nowMinutes < toMinutes;
}

export function isAllowedAt(
  timeWindow: TimeWindow | undefined,
  date: Date,
): boolean {
  if (timeWindow === undefined) {
    return true;
  }

  const from = parseTime(timeWindow.from);
  const to = parseTime(timeWindow.to);

  if (from === null || to === null) {
    // invalid stored data, fail open instead of locking the user out
    return true;
  }

  const nowMinutes = date.getHours() * 60 + date.getMinutes();

  return isWithinWindow(nowMinutes, from, to);
}
