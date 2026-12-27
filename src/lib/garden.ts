import { FISHES, getFish, getSeed, PLOTS, POND, WATER_DAYS } from '@/data/garden'
import type { FurnitureItem } from '@/types/pet'
import type { BuyResult, FurnitureSpot } from './petRoom'
import type { GardenState, Plot, ProgressData } from './progressStorage'

/*
 * 花園的規則：種子每天可以澆一次水，澆 3 天就長好，忘記澆也不會枯；
 * 魚買了就一直在，不會餓。只改資料，畫面在 components/pet。
 */
export const emptyGarden = (): GardenState => ({
  plots: PLOTS.map(() => null),
  fish: [],
})
export const isGrown = (p: Plot): boolean => p.water >= WATER_DAYS
/** 今天還可以澆水。只比是不是同一天：平板日期被調來調去也不會永遠不能澆 */
export const isThirsty = (p: Plot, today: string): boolean => !isGrown(p) && p.last !== today

/** 種下去（同時付星星）。還在長的不能換；長好的可以改種別的 */
export function plantSeed(data: ProgressData, index: number, seedId: string): BuyResult {
  const seed = getSeed(seedId)
  const garden = data.pet && (data.pet.garden ?? emptyGarden())
  const now = garden?.plots[index]
  if (!data.pet || !garden || !seed || !PLOTS[index] || (now && !isGrown(now))) return 'owned'
  if (data.wallet < seed.price) return 'short'
  data.wallet -= seed.price
  data.pet.garden = {
    ...garden,
    plots: garden.plots.map((p, i) => (i === index ? { seed: seedId, water: 0, last: '' } : p)),
  }
  return 'bought'
}

/** 澆水；今天澆過、已經長好、沒有種東西回傳 null，不然回傳澆完的樣子 */
export function waterPlot(data: ProgressData, index: number, today: string): Plot | null {
  const plot = data.pet?.garden?.plots[index]
  if (!plot || !isThirsty(plot, today)) return null
  plot.water++
  plot.last = today
  return plot
}

export function buyFish(data: ProgressData, id: string): BuyResult {
  const fish = getFish(id)
  const garden = data.pet && (data.pet.garden ?? emptyGarden())
  if (!data.pet || !garden || !fish || garden.fish.includes(id)) return 'owned'
  if (data.wallet < fish.price) return 'short'
  data.wallet -= fish.price
  data.pet.garden = { ...garden, fish: [...garden.fish, id] }
  return 'bought'
}

/** 第幾格花圃；不是花圃是 -1 */
export const plotIndex = (id: string): number => PLOTS.findIndex((p) => p.id === id)

/** 花園裡固定的東西，照現在的樣子。today 是 null（參觀別人的）就不提醒澆水 */
export function gardenSpots(
  garden: GardenState | undefined,
  today: string | null,
): FurnitureSpot[] {
  const spot = (item: FurnitureItem): FurnitureSpot => ({ item, x: item.x, y: item.y })
  const plots = PLOTS.map((base, i) => {
    const plot = garden?.plots[i]
    const seed = getSeed(plot?.seed)
    if (!plot || !seed) return spot(base)
    const { en, name, zy } = seed
    const dry = today !== null && isThirsty(plot, today)
    const look = `${seed.id} ${plot.water}${dry ? ' dry' : ''}`
    return spot({ ...base, art: 'plot', en, name, zy, look })
  })
  const fish = FISHES.filter((f) => garden?.fish.includes(f.id)).map((f) => f.id)
  return [...plots, spot({ ...POND, look: fish.join(' ') })]
}
