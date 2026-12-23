import { all, get } from "@lib/db";
import { fold, slugify } from "@lib/schema.mjs";
import type { MonthRange } from "@lib/month";
import type { RegionId } from "@lib/regions";
import type { Category, ReportReason, Status } from "@lib/site";

export type Complaint = {
  id: number;
  user_id: number;
  brand_id: number;
  category: Category;
  title: string;
  body: string;
  status: Status;
  hidden: number;
  created_at: number;
  mood: number;
  resolved_at: number | null;
  rating: number | null;
  author: string;
  brand: string;
  brand_slug: string;
  views: number;
  comments: number;
  supports: number;
  region: RegionId | null;
  brand_verified: number;
};

const SELECT = `
  SELECT * FROM (
    SELECT c.id, c.user_id, c.brand_id, c.category, c.title, c.body, c.search, c.status, c.hidden, c.created_at,
      c.mood, c.resolved_at, c.rating, c.region, u.name AS author, b.name AS brand, b.slug AS brand_slug,
      b.verified AS brand_verified,
      (SELECT COUNT(*) FROM views v WHERE v.complaint_id = c.id) AS views,
      (SELECT COUNT(*) FROM comments m WHERE m.complaint_id = c.id) AS comments,
      (SELECT COUNT(*) FROM supports s WHERE s.complaint_id = c.id) AS supports
    FROM complaints c JOIN users u ON u.id = c.user_id JOIN brands b ON b.id = c.brand_id
  )`;

const POPULAR = "views + comments * 3 + supports * 5 DESC, id DESC";
const ORDER: Record<string, string> = {
  meshur: POPULAR,
  // Həll olunan şikayətin sahibi artıq əsəbi deyil.
  esebi: `status = 'resolved', mood DESC, ${POPULAR}`,
};

export const PAGE_SIZE = 12;

export type Filter = { q?: string; category?: string; brand?: string; status?: string; region?: string; sort?: string; page?: number };

export const searchWords = (q: string) => fold(q).split(/\s+/).filter(Boolean).slice(0, 8);
export const contains = (word: string) => `%${word.replace(/[\\%_]/g, "\\$&")}%`;

export async function listComplaints(f: Filter) {
  const where = ["hidden = 0"];
  const params: string[] = [];
  for (const word of searchWords(f.q ?? "")) {
    where.push("search LIKE ? ESCAPE '\\'");
    params.push(contains(word));
  }
  if (f.category) where.push("category = ?"), params.push(f.category);
  if (f.brand) where.push("brand_slug = ?"), params.push(f.brand);
  if (f.region) where.push("region = ?"), params.push(f.region);
  if (f.status) where.push("status = ?"), params.push(f.status);

  const order = f.sort && Object.hasOwn(ORDER, f.sort) ? ORDER[f.sort] : "created_at DESC, id DESC";
  const from = `${SELECT} WHERE ${where.join(" AND ")}`;
  const total = (await get<{ n: number }>(`SELECT COUNT(*) AS n FROM (${from})`, ...params))!.n;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, f.page || 1), pages);
  const items = await all<Complaint>(
    `${from} ORDER BY ${order} LIMIT ? OFFSET ?`,
    ...params,
    PAGE_SIZE,
    (page - 1) * PAGE_SIZE
  );
  return { items, total, pages, page };
}

export const popularComplaints = (limit: number) =>
  all<Complaint>(`${SELECT} WHERE hidden = 0 ORDER BY ${POPULAR} LIMIT ?`, limit);

export const complaintById = (id: number) => get<Complaint>(`${SELECT} WHERE id = ?`, id);

export const complaintsByUser = (userId: number) =>
  all<Complaint>(`${SELECT} WHERE user_id = ? ORDER BY created_at DESC`, userId);

/** Eyni markanın, sonra eyni kateqoriyanın digər şikayətləri. */
export const relatedComplaints = (c: Complaint, limit: number) =>
  all<Complaint>(
    `${SELECT} WHERE hidden = 0 AND id <> ? AND (brand_id = ? OR category = ?) ORDER BY brand_id = ? DESC, ${POPULAR} LIMIT ?`,
    c.id, c.brand_id, c.category, c.brand_id, limit
  );

export type Suggestions = {
  brands: { name: string; slug: string; total: number }[];
  complaints: { id: number; title: string; brand: string; status: Status; mood: number }[];
};

/** Axtarış sahəsinə yazdıqca görünən təkliflər. */
export async function suggest(q: string): Promise<Suggestions> {
  const words = searchWords(q);
  if (!words.length) return { brands: [], complaints: [] };
  const params = words.map(contains);
  const matches = words.map(() => "search LIKE ? ESCAPE '\\'").join(" AND ");
  const [brands, complaints] = await Promise.all([
    all<Brand>(`${BRANDS} GROUP BY b.id HAVING total > 0 ORDER BY total DESC, b.name`),
    all<Suggestions["complaints"][number]>(
      `SELECT id, title, brand, status, mood FROM (${SELECT}) WHERE hidden = 0 AND ${matches} ORDER BY ${POPULAR} LIMIT 4`,
      ...params
    ),
  ]);
  return {
    brands: brands
      .filter((b) => words.every((w) => fold(b.name).includes(w)))
      .slice(0, 3)
      .map(({ name, slug, total }) => ({ name, slug, total })),
    complaints,
  };
}

export type Comment = { id: number; user_id: number; body: string; official: number; created_at: number; author: string };

export const commentsFor = (complaintId: number) =>
  all<Comment>(
    `SELECT m.id, m.user_id, m.body, m.official, m.created_at, u.name AS author
     FROM comments m JOIN users u ON u.id = m.user_id WHERE m.complaint_id = ? ORDER BY m.created_at, m.id`,
    complaintId
  );

export type Brand = {
  id: number;
  name: string;
  slug: string;
  category: Category;
  total: number;
  resolved: number;
  rating: number | null;
  verified: number;
  website: string | null;
  plan: "free" | "pro";
  plan_until: number | null;
};

const BRANDS = `
  SELECT b.id, b.name, b.slug, b.category, COUNT(c.id) AS total, COALESCE(SUM(c.status = 'resolved'), 0) AS resolved,
    AVG(c.rating) AS rating, b.verified, b.website, b.plan, b.plan_until
  FROM brands b LEFT JOIN complaints c ON c.brand_id = b.id AND c.hidden = 0`;

// Yalnız görünən şikayəti olan markalar göstərilir.
export const listBrands = (limit = 500) =>
  all<Brand>(`${BRANDS} GROUP BY b.id HAVING total > 0 ORDER BY total DESC, b.name LIMIT ?`, limit);

export const brandBySlug = (slug: string) => get<Brand>(`${BRANDS} WHERE b.slug = ? GROUP BY b.id`, slug);

/** Markanın ilk rəsmi cavabına qədər keçən orta vaxt (ms). */
export const brandReplyTime = async (brandId: number) =>
  (await get<{ ms: number | null }>(
    `SELECT AVG(reply - created_at) AS ms FROM (
       SELECT c.created_at, (SELECT MIN(m.created_at) FROM comments m WHERE m.complaint_id = c.id AND m.official = 1) AS reply
       FROM complaints c WHERE c.brand_id = ? AND c.hidden = 0)`,
    brandId
  ))!.ms;

export const allBrands = () => all<{ id: number; name: string }>("SELECT id, name FROM brands ORDER BY name");

export const userStats = async (userId: number) =>
  (await get<{ total: number; resolved: number; supports: number }>(
    `SELECT COUNT(*) AS total, COALESCE(SUM(status = 'resolved'), 0) AS resolved,
      (SELECT COUNT(*) FROM supports s JOIN complaints c ON c.id = s.complaint_id WHERE c.user_id = ?) AS supports
     FROM complaints WHERE user_id = ?`,
    userId, userId
  ))!;

export async function siteStats() {
  const day = Math.floor(Date.now() / 86400000);
  return (await get<{ users: number; resolved: number; visitors: number }>(
    `SELECT (SELECT COUNT(*) FROM users) AS users,
      (SELECT COUNT(*) FROM complaints WHERE status = 'resolved' AND hidden = 0) AS resolved,
      (SELECT COUNT(DISTINCT visitor) FROM visits WHERE day > ?) AS visitors`,
    day - 30
  ))!;
}

export const isPro = (b: { plan: string; plan_until: number | null }) => b.plan === "pro" && (!b.plan_until || b.plan_until > Date.now());

export const brandById = (id: number) => get<Brand>(`${BRANDS} WHERE b.id = ? GROUP BY b.id`, id);

export type Picture = { id: number; width: number; height: number };
export const imagesFor = (complaintId: number) =>
  all<Picture>("SELECT id, width, height FROM images WHERE complaint_id = ? ORDER BY id", complaintId);

export const followsBrand = async (userId: number, brandId: number) => !!(await get("SELECT 1 FROM follows WHERE user_id = ? AND brand_id = ?", userId, brandId));

export const followedBrands = (userId: number) =>
  all<Brand>(`${BRANDS} WHERE b.id IN (SELECT brand_id FROM follows WHERE user_id = ?) GROUP BY b.id ORDER BY b.name`, userId);

export type Notification = {
  id: number; kind: string; complaint_id: number | null; brand_id: number | null; actor: string; created_at: number; read_at: number | null;
  title: string | null; brand: string | null; brand_slug: string | null; invited: number;
};
export const notificationsFor = (userId: number) =>
  all<Notification>(
    `SELECT n.id, n.kind, n.complaint_id, n.brand_id, n.actor, n.created_at, n.read_at, c.title, b.name AS brand, b.slug AS brand_slug,
      EXISTS (SELECT 1 FROM brand_invites i WHERE n.kind = 'invite' AND i.user_id = n.user_id AND i.brand_id = n.brand_id) AS invited
     FROM notifications n LEFT JOIN complaints c ON c.id = n.complaint_id LEFT JOIN brands b ON b.id = COALESCE(n.brand_id, c.brand_id)
     WHERE n.user_id = ? ORDER BY n.created_at DESC, n.id DESC LIMIT 60`,
    userId
  );
export const unreadCount = async (userId: number) =>
  (await get<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL", userId))!.n;

/* ---------- Reytinq və xəritə ---------- */

/** Reytinqə düşmək üçün ay ərzində lazım olan ən az şikayət sayı. */
export const RANKING_MIN = 3;

export type Ranked = { name: string; slug: string; category: Category; verified: number; total: number; answered: number; resolved: number; ms: number };

/** Ay ərzində şikayətlərin ən azı yarısına cavab verən markalar, ən tez cavab verən birinci. */
export const monthlyRanking = ({ from, to }: MonthRange) =>
  all<Ranked>(
    `SELECT b.name, b.slug, b.category, b.verified, COUNT(*) AS total, COUNT(r.reply) AS answered,
       SUM(r.status = 'resolved') AS resolved, AVG(r.reply - r.created_at) AS ms
     FROM (SELECT c.brand_id, c.created_at, c.status,
             (SELECT MIN(m.created_at) FROM comments m WHERE m.complaint_id = c.id AND m.official = 1) AS reply
           FROM complaints c WHERE c.hidden = 0 AND c.created_at >= ? AND c.created_at < ?) r
     JOIN brands b ON b.id = r.brand_id
     GROUP BY b.id HAVING total >= ${RANKING_MIN} AND answered * 2 >= total ORDER BY ms, resolved DESC LIMIT 20`,
    from, to
  );

export const firstComplaintAt = async () => (await get<{ at: number | null }>("SELECT MIN(created_at) AS at FROM complaints WHERE hidden = 0"))!.at;

/** Hər rayonda hər kateqoriyadan neçə şikayət var. */
export const regionCounts = (category?: string) =>
  all<{ region: RegionId; category: Category; n: number }>(
    `SELECT region, category, COUNT(*) AS n FROM complaints WHERE hidden = 0 AND region IS NOT NULL ${category ? "AND category = ?" : ""}
     GROUP BY region, category ORDER BY n DESC`,
    ...(category ? [category] : [])
  );

/* ---------- Kabinet və admin ---------- */

/** Aylar üzrə yazılan və həll olunan şikayətlər. brandId verilməsə bütün sayt. */
export const monthlyCounts = (ranges: MonthRange[], brandId?: number) =>
  Promise.all(ranges.map(async ({ from, to, month }) => {
    const brand = brandId ? "AND brand_id = ?" : "";
    const count = async (column: string) =>
      (await get<{ n: number }>(`SELECT COUNT(*) AS n FROM complaints WHERE hidden = 0 AND ${column} >= ? AND ${column} < ? ${brand}`, from, to, ...(brandId ? [brandId] : [])))!.n;
    const [written, resolved] = await Promise.all([count("created_at"), count("resolved_at")]);
    return { month, written, resolved };
  }));

/** Cavab gözləyənlər, ən çox gözləyən birinci. */
export const waitingComplaints = (brandId: number) =>
  all<Complaint>(`${SELECT} WHERE hidden = 0 AND brand_id = ? AND status = 'open' ORDER BY created_at LIMIT 50`, brandId);

export const brandRegions = (brandId: number) =>
  all<{ region: RegionId; n: number }>(
    "SELECT region, COUNT(*) AS n FROM complaints WHERE hidden = 0 AND brand_id = ? AND region IS NOT NULL GROUP BY region ORDER BY n DESC LIMIT 6",
    brandId
  );

/** Eyni kateqoriyadakı digər markaların ortalaması. */
export const categoryAverage = async (category: string, brandId: number) =>
  (await get<{ share: number | null; rating: number | null; ms: number | null }>(
    `SELECT AVG(status = 'resolved') * 100 AS share, AVG(rating) AS rating, AVG(reply - created_at) AS ms FROM (
       SELECT c.status, c.rating, c.created_at,
         (SELECT MIN(m.created_at) FROM comments m WHERE m.complaint_id = c.id AND m.official = 1) AS reply
       FROM complaints c JOIN brands b ON b.id = c.brand_id WHERE c.hidden = 0 AND b.category = ? AND b.id <> ?)`,
    category, brandId
  ))!;

export const teamOf = (brandId: number) =>
  all<{ id: number; name: string; email: string; brand_owner: number }>(
    "SELECT id, name, email, brand_owner FROM users WHERE role = 'brand' AND brand_id = ? ORDER BY brand_owner DESC, name", brandId
  );
export const invitesOf = async (brandId: number) =>
  (await get<{ n: number }>("SELECT COUNT(*) AS n FROM brand_invites WHERE brand_id = ?", brandId))!.n;

export const adminStats = async () =>
  (await get<{ users: number; newUsers: number; complaints: number; waiting: number; reports: number; requests: number }>(
    `SELECT (SELECT COUNT(*) FROM users) AS users,
      (SELECT COUNT(*) FROM users WHERE created_at > ?) AS newUsers,
      (SELECT COUNT(*) FROM complaints) AS complaints,
      (SELECT COUNT(*) FROM complaints WHERE status = 'open' AND hidden = 0) AS waiting,
      (SELECT COUNT(DISTINCT complaint_id || '-' || COALESCE(comment_id, 0)) FROM reports WHERE handled_at IS NULL) AS reports,
      (SELECT COUNT(*) FROM brand_requests WHERE handled_at IS NULL) AS requests`,
    Date.now() - 7 * 86400000
  ))!;

export const categoryCounts = () =>
  all<{ category: Category; n: number }>("SELECT category, COUNT(*) AS n FROM complaints WHERE hidden = 0 GROUP BY category ORDER BY n DESC");

const ADMIN_PAGE = 25;
const offset = (page: number) => (Math.max(1, page || 1) - 1) * ADMIN_PAGE;
export const pagesOf = (total: number) => Math.max(1, Math.ceil(total / ADMIN_PAGE));

export async function adminComplaints({ q = "", status = "", page = 1 }) {
  const where = ["1"];
  const params: string[] = [];
  for (const word of searchWords(q)) where.push("search LIKE ? ESCAPE '\\'"), params.push(contains(word));
  if (status === "hidden") where.push("hidden = 1");
  else if (status) where.push("hidden = 0 AND status = ?"), params.push(status);
  const from = `${SELECT} WHERE ${where.join(" AND ")}`;
  const [count, items] = await Promise.all([
    get<{ n: number }>(`SELECT COUNT(*) AS n FROM (${from})`, ...params),
    all<Complaint>(`${from} ORDER BY created_at DESC LIMIT ${ADMIN_PAGE} OFFSET ?`, ...params, offset(page)),
  ]);
  return { total: count!.n, items };
}

export type AdminUser = {
  id: number; name: string; email: string; role: string; created_at: number; blocked_at: number | null;
  email_verified_at: number | null; brand: string | null; complaints: number;
};
export async function adminUsers({ q = "", role = "", page = 1, id = 0 }) {
  const names = [contains(q.trim().toLowerCase()), contains(q.trim()), contains(q.trim().toLowerCase())];
  // SQLite "Ə", "Ş" kimi hərfləri kiçiltmir, ona görə ad olduğu kimi də yoxlanılır.
  const where = `${id > 0 ? `u.id = ${Math.trunc(id)} AND ` : ""}(lower(u.name) LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\') ${
    role === "blocked" ? "AND u.blocked_at IS NOT NULL" : ["user", "brand", "admin"].includes(role) ? `AND u.role = '${role}'` : ""}`;
  const [count, items] = await Promise.all([
    get<{ n: number }>(`SELECT COUNT(*) AS n FROM users u WHERE ${where}`, ...names),
    all<AdminUser>(
      `SELECT u.id, u.name, u.email, u.role, u.created_at, u.blocked_at, u.email_verified_at, b.name AS brand,
        (SELECT COUNT(*) FROM complaints c WHERE c.user_id = u.id) AS complaints
       FROM users u LEFT JOIN brands b ON b.id = u.brand_id WHERE ${where} ORDER BY u.created_at DESC, u.id DESC LIMIT ${ADMIN_PAGE} OFFSET ?`,
      ...names, offset(page)
    ),
  ]);
  return { total: count!.n, items };
}

export async function adminBrands({ q = "", page = 1 }) {
  const like = contains(slugify(q));
  const [count, items] = await Promise.all([
    get<{ n: number }>("SELECT COUNT(*) AS n FROM brands WHERE slug LIKE ? ESCAPE '\\'", like),
    all<Brand>(`${BRANDS} WHERE b.slug LIKE ? ESCAPE '\\' GROUP BY b.id ORDER BY b.name LIMIT ${ADMIN_PAGE} OFFSET ?`, like, offset(page)),
  ]);
  return { total: count!.n, items };
}

export type ReportGroup = {
  complaint_id: number; comment_id: number | null; title: string; hidden: number; text: string; author: string; author_id: number;
  n: number; reasons: ReportReason[]; notes: string[]; latest: number;
};
/** Baxılmamış bildirişlər; eyni şikayət və ya şərh haqqında olanlar bir yerdə. */
export async function reportGroups(): Promise<ReportGroup[]> {
  const rows = await all<Omit<ReportGroup, "n" | "reasons" | "notes" | "latest"> & { reason: ReportReason; note: string; created_at: number }>(
    `SELECT r.complaint_id, r.comment_id, r.reason, r.note, r.created_at, c.title, c.hidden,
       COALESCE(m.body, c.body) AS text, u.name AS author, u.id AS author_id
     FROM reports r JOIN complaints c ON c.id = r.complaint_id LEFT JOIN comments m ON m.id = r.comment_id
     JOIN users u ON u.id = COALESCE(m.user_id, c.user_id) WHERE r.handled_at IS NULL ORDER BY r.created_at DESC LIMIT 500`
  );
  const groups = new Map<string, ReportGroup>();
  for (const { reason, note, created_at, ...row } of rows) {
    const key = `${row.complaint_id}-${row.comment_id}`;
    const group = groups.get(key) ?? { ...row, n: 0, reasons: [], notes: [], latest: created_at };
    group.n++;
    if (!group.reasons.includes(reason)) group.reasons.push(reason);
    if (note) group.notes.push(note);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.n - a.n || b.latest - a.latest);
}

export type BrandRequest = {
  id: number; kind: "rep" | "pro"; brand_name: string; category: Category; message: string; created_at: number;
  name: string; email: string; email_verified_at: number | null;
};
export const brandRequests = () =>
  all<BrandRequest>(
    `SELECT r.id, r.kind, r.brand_name, r.category, r.message, r.created_at, u.name, u.email, u.email_verified_at
     FROM brand_requests r JOIN users u ON u.id = r.user_id WHERE r.handled_at IS NULL ORDER BY r.created_at LIMIT 100`
  );
