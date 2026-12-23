import { getFormatter } from "next-intl/server";
import { lastMonths } from "@lib/month";
import { monthlyCounts } from "@lib/queries";

/** Qrafik üçün son ayların sayları və ay adları. */
export async function monthChartData(months: number, brandId?: number) {
  const format = await getFormatter();
  return (await monthlyCounts(lastMonths(months), brandId)).map((m) => {
    const day = new Date(`${m.month}-15T00:00:00Z`);
    return {
      ...m,
      short: format.dateTime(day, { month: "short" }).replace(".", ""),
      long: format.dateTime(day, { month: "long", year: "numeric" }),
    };
  });
}
