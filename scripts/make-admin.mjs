// npm run make-admin -- sizin@epoct.az           (əvvəlcə saytda qeydiyyatdan keçin)
// npm run make-admin -- sizin@epoct.az --turso   → internetdəki saytda
import "./env.mjs";
import { openDatabase } from "../lib/schema.mjs";

const email = (process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "").trim().toLowerCase();
const db = await openDatabase();
const { rowsAffected } = await db.execute({ sql: "UPDATE users SET role = 'admin', brand_id = NULL, brand_owner = 0 WHERE email = ?", args: [email] });
db.close();
console.log(rowsAffected ? `${email} indi admindir.` : "Bu e-poçt ilə istifadəçi tapılmadı. Əvvəlcə saytda qeydiyyatdan keçin.");
process.exitCode = rowsAffected ? 0 : 1;
