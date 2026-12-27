import type { MapThemeId } from '@/types/content'

/**
 * 魔王的顏色：一個地圖主題一種造型，同一本書的 4 隻換顏色和配件。
 * 造型畫在 components/boss/BossBody.vue，立體娃娃在 pet/room3d/bossDoll.ts（用第 4 隻的顏色）
 */
export const BOSS_COLORS: Record<MapThemeId, readonly [string, string, string, string]> = {
  meadow: ['#8ccf6c', '#f2c14e', '#f09f72', '#5fbf9f'],
  ocean: ['#6fb9ef', '#f58fa8', '#a58bea', '#46b9bd'],
  snow: ['#cfe4fa', '#dccff8', '#f7cfe0', '#a4c6f2'],
  candy: ['#ff9ecb', '#ffb57a', '#a9dc8a', '#c79bf2'],
  space: ['#9b86ea', '#5fc3d8', '#f08fb8', '#f3c256'],
}
/** 第 n 隻的顏色；超過 4 隻就從頭輪 */
export const bossColor = (theme: MapThemeId, n: number): string => BOSS_COLORS[theme][n % 4]!
/** 娃娃是第 4 隻（戴皇冠的） */
export const DOLL_RANK = 3
