import { go } from '@lib/auth'
import { lastMonths, monthRange } from '@lib/month'
import { monthlyRanking } from '@lib/queries'

// Bu ay hələ reytinq yoxdursa, ötən ayın nəticəsi açılır.
export default async function Page({ searchParams }: { searchParams: Promise<{ ay?: string | string[] }> }) {
    const chosen = monthRange(String((await searchParams).ay))
    const [previous, current] = lastMonths(2)
    await go(`/reytinq/${(chosen ?? ((await monthlyRanking(current)).length || !(await monthlyRanking(previous)).length ? current : previous)).month}`)
}
