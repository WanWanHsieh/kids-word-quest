import type { DialogLine } from '@/components/BoboDialog.vue'

/**
 * 寵物小屋會收到的禮物。之後要送生日、過年禮物，只要在這裡加一筆。
 * 到了 from 那天（平板的日期）小屋就會出現禮物盒；每份只能領一次、不會過期。
 * id 會存進進度，送出去之後不要改；所有中文都要附注音。
 */
export interface Gift {
  id: string
  /** 哪一天開始可以領（YYYY-MM-DD） */
  from: string
  /** 送什麼：SHOP 裡的 id */
  itemId: string
  /** 卡片標題和內容 */
  title: DialogLine
  message: DialogLine
  /** 署名：誰送的（可以不寫） */
  sign?: DialogLine
}

export const GIFTS: readonly Gift[] = [
  {
    id: 'xmas-2026',
    from: '2026-12-25',
    itemId: 'furn-xmas-tree',
    title: { text: '聖誕快樂！', zy: 'ㄕㄥˋ ㄉㄢˋ ㄎㄨㄞˋ ㄌㄜˋ' },
    message: { text: '送你一棵聖誕樹', zy: 'ㄙㄨㄥˋ ㄋㄧˇ ㄧˋ ㄎㄜ ㄕㄥˋ ㄉㄢˋ ㄕㄨˋ' },
    sign: { text: '聖誕老公公送的', zy: 'ㄕㄥˋ ㄉㄢˋ ㄌㄠˇ ㄍㄨㄥ ˙ㄍㄨㄥ ㄙㄨㄥˋ ˙ㄉㄜ' },
  },
]

/** 家長模式「送禮物」的卡片文字（2026-12-26）。id 會存進進度，不要改；第一個是預設 */
export const GIFT_NOTES: readonly (DialogLine & { id: string })[] = [
  { id: 'great', text: '你好棒！', zy: 'ㄋㄧˇ ㄏㄠˇ ㄅㄤˋ' },
  { id: 'birthday', text: '生日快樂！', zy: 'ㄕㄥ ㄖˋ ㄎㄨㄞˋ ㄌㄜˋ' },
  { id: 'new-year', text: '新年快樂！', zy: 'ㄒㄧㄣ ㄋㄧㄢˊ ㄎㄨㄞˋ ㄌㄜˋ' },
  { id: 'gift', text: '送你禮物', zy: 'ㄙㄨㄥˋ ㄋㄧˇ ㄌㄧˇ ㄨˋ' },
]

/** 誰送的；不寫的話存 null。卡片上會接「送的」 */
export const GIFT_SENDERS: readonly (DialogLine & { id: string })[] = [
  { id: 'mom', text: '媽媽', zy: 'ㄇㄚ ˙ㄇㄚ' },
  { id: 'dad', text: '爸爸', zy: 'ㄅㄚˋ ˙ㄅㄚ' },
  { id: 'parents', text: '爸爸媽媽', zy: 'ㄅㄚˋ ˙ㄅㄚ ㄇㄚ ˙ㄇㄚ' },
]
