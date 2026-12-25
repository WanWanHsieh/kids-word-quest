import type { GameDefinition } from '@/types/game'
import type { Unit } from '@/types/content'
import listenPick from './listen-pick'
import spell from './spell'
import sentence from './sentence'
import { REVIEW_UNIT_ID } from '@/lib/review'

// ★新增玩法＝新增 games/<id>/ 資料夾，再在這裡加一行 import 與一個項目（順序即一關內的遊玩順序）
const gameEntries: GameDefinition[] = [listenPick, spell, sentence]

export function buildGames(entries: readonly GameDefinition[]): readonly GameDefinition[] {
  const ids = new Set<string>()
  return entries.filter((g) => {
    const ok = Boolean(g.id) && !ids.has(g.id) && g.minWords > 0
    if (!ok && import.meta.env.DEV) console.error(`玩法登記有問題：${g.id || '(沒有 id)'}`)
    if (ok) ids.add(g.id)
    return ok
  })
}

const games = buildGames(gameEntries)

export function getGames(): readonly GameDefinition[] {
  return games
}

export function getGame(id: string): GameDefinition | undefined {
  return games.find((g) => g.id === id)
}

/**
 * 這個單元要玩哪些玩法：單元有指定就照指定，否則用全部；
 * 單字數不夠、需要語音但裝置沒有英文語音、或複習島不玩的玩法會被排除。
 */
export function gamesForUnit(
  unit: Unit,
  opts: { speechAvailable: boolean },
  all: readonly GameDefinition[] = games,
): GameDefinition[] {
  const wanted = unit.games ? all.filter((g) => unit.games?.includes(g.id)) : [...all]
  return wanted.filter(
    (g) =>
      unit.words.length + (unit.extras?.length ?? 0) >= g.minWords &&
      (!g.requiresSpeech || opts.speechAvailable) &&
      !(g.skipReview && unit.id === REVIEW_UNIT_ID),
  )
}
