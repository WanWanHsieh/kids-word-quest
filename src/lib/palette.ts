/** 學習卡和選項卡的底色，依順序輪流用 */
export const CARD_COLORS = ['#FFC2DE', '#BFE6FF', '#FFE19A', '#B8F5D0', '#DCCBFF'] as const

export function cardColor(index: number): string {
  return CARD_COLORS[((index % CARD_COLORS.length) + CARD_COLORS.length) % CARD_COLORS.length]!
}
