export type Search = Promise<Record<string, string | string[] | undefined>>;

/** Ünvandakı parametrlərin təmiz halı: həmişə mətn, ən çoxu 100 simvol. */
export async function readParams(search: Search) {
  const values = await search;
  const value = (key: string) => {
    const v = values[key];
    return ((Array.isArray(v) ? v[0] : v) ?? "").slice(0, 100);
  };
  return { value, page: Math.max(1, parseInt(value("page")) || 1) };
}

/** Boş olmayan filtrlərlə səhifə linki. */
export const pageHref = (path: string, filter: Record<string, string>) => (page: number) =>
  `${path}?${new URLSearchParams([...Object.entries(filter).filter(([, v]) => v), ["page", String(page)]])}`;
