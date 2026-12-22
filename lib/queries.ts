import { all, get } from "@lib/db";
import { fold } from "@lib/schema.mjs";
import type { Category, Status } from "@lib/site";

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
};

const SELECT = `
  SELECT * FROM (
    SELECT c.id, c.user_id, c.brand_id, c.category, c.title, c.body, c.search, c.status, c.hidden, c.created_at,
      c.mood, c.resolved_at, c.rating, u.name AS author, b.name AS brand, b.slug AS brand_slug,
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

export type Filter = { q?: string; category?: string; brand?: string; status?: string; sort?: string; page?: number };

const searchWords = (q: string) => fold(q).split(/\s+/).filter(Boolean).slice(0, 8);
const contains = (word: string) => `%${word.replace(/[\\%_]/g, "\\$&")}%`;

export function listComplaints(f: Filter) {
  const where = ["hidden = 0"];
  const params: string[] = [];
  for (const word of searchWords(f.q ?? "")) {
    where.push("search LIKE ? ESCAPE '\\'");
    params.push(contains(word));
  }
  if (f.category) where.push("category = ?"), params.push(f.category);
  if (f.brand) where.push("brand_slug = ?"), params.push(f.brand);
  if (f.status) where.push("status = ?"), params.push(f.status);

  const order = f.sort && Object.hasOwn(ORDER, f.sort) ? ORDER[f.sort] : "created_at DESC, id DESC";
  const from = `${SELECT} WHERE ${where.join(" AND ")}`;
  const total = get<{ n: number }>(`SELECT COUNT(*) AS n FROM (${from})`, ...params)!.n;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, f.page || 1), pages);
  const items = all<Complaint>(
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
export function suggest(q: string): Suggestions {
  const words = searchWords(q);
  if (!words.length) return { brands: [], complaints: [] };
  const params = words.map(contains);
  const matches = words.map(() => "search LIKE ? ESCAPE '\\'").join(" AND ");
  return {
    brands: all<Brand>(`${BRANDS} GROUP BY b.id HAVING total > 0 ORDER BY total DESC, b.name`)
      .filter((b) => words.every((w) => fold(b.name).includes(w)))
      .slice(0, 3)
      .map(({ name, slug, total }) => ({ name, slug, total })),
    complaints: all(
      `SELECT id, title, brand, status, mood FROM (${SELECT}) WHERE hidden = 0 AND ${matches} ORDER BY ${POPULAR} LIMIT 4`,
      ...params
    ),
  };
}

export const recentForAdmin = () => all<Complaint>(`${SELECT} ORDER BY created_at DESC LIMIT 100`);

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
};

const BRANDS = `
  SELECT b.id, b.name, b.slug, b.category, COUNT(c.id) AS total, COALESCE(SUM(c.status = 'resolved'), 0) AS resolved,
    AVG(c.rating) AS rating
  FROM brands b LEFT JOIN complaints c ON c.brand_id = b.id AND c.hidden = 0`;

// Yalnız görünən şikayəti olan markalar göstərilir.
export const listBrands = (limit = 500) =>
  all<Brand>(`${BRANDS} GROUP BY b.id HAVING total > 0 ORDER BY total DESC, b.name LIMIT ?`, limit);

export const brandBySlug = (slug: string) => get<Brand>(`${BRANDS} WHERE b.slug = ? GROUP BY b.id`, slug);

/** Markanın ilk rəsmi cavabına qədər keçən orta vaxt (ms). */
export const brandReplyTime = (brandId: number) =>
  get<{ ms: number | null }>(
    `SELECT AVG(reply - created_at) AS ms FROM (
       SELECT c.created_at, (SELECT MIN(m.created_at) FROM comments m WHERE m.complaint_id = c.id AND m.official = 1) AS reply
       FROM complaints c WHERE c.brand_id = ? AND c.hidden = 0)`,
    brandId
  )!.ms;

export const allBrands = () => all<{ id: number; name: string }>("SELECT id, name FROM brands ORDER BY name");

export const userStats = (userId: number) =>
  get<{ total: number; resolved: number; supports: number }>(
    `SELECT COUNT(*) AS total, COALESCE(SUM(status = 'resolved'), 0) AS resolved,
      (SELECT COUNT(*) FROM supports s JOIN complaints c ON c.id = s.complaint_id WHERE c.user_id = ?) AS supports
     FROM complaints WHERE user_id = ?`,
    userId, userId
  )!;

export function siteStats() {
  const day = Math.floor(Date.now() / 86400000);
  return get<{ users: number; resolved: number; visitors: number }>(
    `SELECT (SELECT COUNT(*) FROM users) AS users,
      (SELECT COUNT(*) FROM complaints WHERE status = 'resolved' AND hidden = 0) AS resolved,
      (SELECT COUNT(DISTINCT visitor) FROM visits WHERE day > ?) AS visitors`,
    day - 30
  )!;
}
