// Skriptlər də sayt kimi .env.local və .env fayllarını oxuyur (birinci tapılan dəyər qalır).
// "--turso" yazılanda internetdəki baza ilə işləyir: ünvanı və açarı .env.turso.local faylındadır.
export const turso = process.argv.includes("--turso");
for (const file of [...(turso ? [".env.turso.local"] : []), ".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // fayl yoxdur
  }
}
if (turso && !process.env.TURSO_DATABASE_URL) {
  console.error('Əvvəlcə ".env.turso.local" faylı yaradıb içinə TURSO_DATABASE_URL və TURSO_AUTH_TOKEN yazın.');
  process.exit(1);
}
