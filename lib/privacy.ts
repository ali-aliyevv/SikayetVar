// Şikayət hamıya açıqdır, ona görə mətndəki şəxsi məlumat tapılır və bir kliklə gizlədilir.
export type PrivateKind = "card" | "iban" | "phone" | "email" | "fin";
export type PrivateMatch = { kind: PrivateKind; value: string; start: number; end: number };

const EDGE = "(?<![\\p{L}\\p{N}])";
const END = "(?![\\p{L}\\p{N}])";
const RULES: [PrivateKind, RegExp][] = [
  ["email", /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu],
  ["iban", new RegExp(`${EDGE}AZ\\d{2} ?[A-Z]{4}(?: ?[A-Z0-9]{4}){5}${END}`, "gu")],
  ["card", new RegExp(`${EDGE}\\d(?:[ -]?\\d){12,18}${END}`, "gu")],
  ["phone", new RegExp(`(?<![\\p{L}\\p{N}+])(?:\\+?994|0)[ -]?\\(?\\d{2}\\)?(?:[ -]?\\d){7}${END}`, "gu")],
  // FİN 7 simvoldur: böyük hərflər və rəqəmlər qarışıq.
  ["fin", new RegExp(`${EDGE}(?=[A-Z0-9]*\\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{7}${END}`, "gu")],
];

/** Kart nömrəsinin yoxlama rəqəmi (Luhn). Təsadüfi uzun rəqəmlər kart sayılmasın. */
export function isCardNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19 || /^(\d)\1+$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2) d = d > 4 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return sum % 10 === 0;
}

export function findPrivate(text: string): PrivateMatch[] {
  const found: PrivateMatch[] = [];
  for (const [kind, rule] of RULES) {
    for (const m of text.matchAll(rule)) {
      const start = m.index;
      const end = start + m[0].length;
      if (kind === "card" && !isCardNumber(m[0])) continue;
      if (found.some((f) => start < f.end && end > f.start)) continue;
      found.push({ kind, value: m[0], start, end });
    }
  }
  return found.sort((a, b) => a.start - b.start);
}

/** İlk iki simvol qalır, qalan hərf və rəqəmlər nöqtə ilə əvəz olunur. */
export function maskPrivate(text: string) {
  let result = "";
  let last = 0;
  for (const m of findPrivate(text)) {
    let kept = 0;
    result += text.slice(last, m.start) + m.value.replace(/[\p{L}\p{N}]/gu, (c) => (kept++ < 2 ? c : "•"));
    last = m.end;
  }
  return result + text.slice(last);
}
