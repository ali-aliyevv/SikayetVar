// Skriptlər də sayt kimi .env.local və .env fayllarını oxuyur (birinci tapılan dəyər qalır).
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // fayl yoxdur
  }
}
