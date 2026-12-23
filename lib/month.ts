// Aylar Bakı vaxtı ilə hesablanır (UTC+4, yay vaxtı yoxdur).
const OFFSET = 4 * 60 * 60 * 1000;

export type MonthRange = { month: string; from: number; to: number };

const range = (year: number, index: number): MonthRange => {
  const start = new Date(Date.UTC(year, index, 1));
  return {
    month: start.toISOString().slice(0, 7),
    from: start.getTime() - OFFSET,
    to: Date.UTC(year, index + 1, 1) - OFFSET,
  };
};

/** "2026-12" → həmin ayın başlanğıcı və sonu. Düzgün deyilsə undefined. */
export function monthRange(value: string): MonthRange | undefined {
  const match = /^(20\d\d)-(0[1-9]|1[0-2])$/.exec(value);
  return match ? range(Number(match[1]), Number(match[2]) - 1) : undefined;
}

/** Son n ay, köhnədən yeniyə. */
export function lastMonths(count: number, now = Date.now()): MonthRange[] {
  const today = new Date(now + OFFSET);
  return Array.from({ length: count }, (_, i) => range(today.getUTCFullYear(), today.getUTCMonth() - count + 1 + i));
}
