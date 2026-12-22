// Saytın "əhval" dili: 0 razı üz (həll olunub), 1–5 isə narahatdan qəzəbliyə qədər.
export const MOODS = [1, 2, 3, 4, 5] as const;
export const DEFAULT_MOOD = 3;

export type Face = { color: string; mouth: string; brow: number; browY: number };

// Rənglər illüstrasiyadakı bənövşəyidən çəhrayıya keçir, razı üz isə ulduzların sarısıdır.
const COLORS = ["#FFC043", "#9AA0FA", "#B596F0", "#D486CE", "#EE73A2", "#FE5E7C"];
// Ağız: [kənarın x-i, kənarın y-i, əyrinin y-i]
const MOUTHS = [[25, 58, 86], [32, 66, 65], [30, 68, 59], [27, 69.5, 53], [24, 71, 46], [21, 72.5, 39]];

export function faceOf(level: number): Face {
  const i = Math.min(5, Math.max(0, Math.round(level)));
  const [x, y, c] = MOUTHS[i];
  return {
    color: COLORS[i],
    mouth: `M${x} ${y}C${x + 9} ${c} ${91 - x} ${c} ${100 - x} ${y}`,
    brow: [-3, -10, 5, 10, 14, 18][i],
    browY: [22, 25, 27, 28, 29, 30][i],
  };
}

/** Markanın əhvalı: həll olunan şikayətlərin payı nə qədər çoxdursa, üz bir o qədər razıdır. */
export const brandMood = (total: number, resolved: number) => (total ? 5 - Math.round((resolved / total) * 5) : 1);

/** Şikayətin kartda görünən üzü. */
export const complaintMood = (c: { status: string; mood: number }) => (c.status === "resolved" ? 0 : c.mood);
