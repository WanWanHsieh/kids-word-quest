import { computed, type MaybeRefOrGetter, toValue } from 'vue'
import { useRouter } from 'vue-router'
import { getBook } from '@/data/books'
import { gamesForUnit } from '@/games'
import { useSessionStore } from '@/stores/session'
import { useSpeech } from './useSpeech'

/** 取得路由上的書與單元，並提供「這一關的下一步」導覽 */
export function useUnit(bookId: MaybeRefOrGetter<string>, unitId: MaybeRefOrGetter<string>) {
  const router = useRouter()
  const session = useSessionStore()
  const speech = useSpeech()

  const book = computed(() => getBook(toValue(bookId)))
  const unitIndex = computed(
    () => book.value?.units.findIndex((u) => u.id === toValue(unitId)) ?? -1,
  )
  const unit = computed(() => book.value?.units[unitIndex.value])

  /** 直接打開網址（沒從地圖進來）時，補建這一關的遊玩順序 */
  async function ensureSession(): Promise<void> {
    const b = book.value
    const u = unit.value
    if (!b || !u || (session.bookId === b.id && session.unitId === u.id)) return
    await speech.ready()
    const games = gamesForUnit(u, { speechAvailable: speech.status.value === 'available' })
    session.start(
      b.id,
      u.id,
      games.map((g) => g.id),
    )
  }

  function goGameOrReward(gameId: string | undefined): void {
    const params = { bookId: toValue(bookId), unitId: toValue(unitId) }
    if (gameId) void router.push({ name: 'play', params: { ...params, gameId } })
    else void router.push({ name: 'reward', params })
  }

  function goMap(query: Record<string, string> = {}): void {
    void router.push({ name: 'map', params: { bookId: toValue(bookId) }, query })
  }

  return { book, unit, unitIndex, session, ensureSession, goGameOrReward, goMap }
}
