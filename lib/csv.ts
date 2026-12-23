/** Excel üçün CSV. "=", "+" kimi simvolla başlayan mətn düstur kimi işə düşməsin. */
export function toCsv(rows: (string | number | null)[][]) {
  const cell = (value: string | number | null) => {
    const text = typeof value === "string" ? value.replace(/^[=+\-@\t\r]/, "'$&") : String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };
  return `\ufeff${rows.map((row) => row.map(cell).join(";")).join("\r\n")}\r\n`;
}
