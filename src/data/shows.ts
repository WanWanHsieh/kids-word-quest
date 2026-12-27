/*
 * 電視的卡通（2026-12-27，原創，全部用 SVG 畫）：角色一個一個出場，念出英文名字。
 * 新卡通：在這裡加一部，角色畫在 components/pet/media/ShowActor.vue、背景畫在 ShowStage.vue。
 */
export type ActorId =
  | 'fish'
  | 'crab'
  | 'octopus'
  | 'whale'
  | 'star'
  | 'moon'
  | 'rocket'
  | 'alien'
  | 'cow'
  | 'pig'
  | 'hen'
  | 'horse'
export interface Actor {
  id: ActorId
  en: string
  name: string
  zy: string
  /** 從畫面外哪裡進來、介紹完站在哪裡（畫面 320 × 200） */
  from: readonly [number, number]
  home: readonly [number, number]
  /** 介紹完多大 */
  size: number
  move: 'swim' | 'float' | 'hop'
}
export interface Show {
  id: 'ocean' | 'space' | 'farm'
  en: string
  name: string
  zy: string
  icon: string
  cast: readonly Actor[]
}

export const SHOWS: readonly Show[] = [
  {
    id: 'ocean',
    en: 'Under the sea',
    name: '海底',
    zy: 'ㄏㄞˇ ㄉㄧˇ',
    icon: '🐠',
    cast: [
      {
        id: 'fish',
        en: 'fish',
        name: '魚',
        zy: 'ㄩˊ',
        from: [-70, 60],
        home: [60, 100],
        size: 0.7,
        move: 'swim',
      },
      {
        id: 'crab',
        en: 'crab',
        name: '螃蟹',
        zy: 'ㄆㄤˊ ㄒㄧㄝˋ',
        from: [390, 150],
        home: [262, 148],
        size: 0.65,
        move: 'hop',
      },
      {
        id: 'octopus',
        en: 'octopus',
        name: '章魚',
        zy: 'ㄓㄤ ㄩˊ',
        from: [120, 270],
        home: [140, 132],
        size: 0.75,
        move: 'float',
      },
      {
        id: 'whale',
        en: 'whale',
        name: '鯨魚',
        zy: 'ㄐㄧㄥ ㄩˊ',
        from: [420, 50],
        home: [220, 62],
        size: 0.95,
        move: 'swim',
      },
    ],
  },
  {
    id: 'space',
    en: 'Space',
    name: '太空',
    zy: 'ㄊㄞˋ ㄎㄨㄥ',
    icon: '🚀',
    cast: [
      {
        id: 'star',
        en: 'star',
        name: '星星',
        zy: 'ㄒㄧㄥ ㄒㄧㄥ',
        from: [60, -70],
        home: [52, 52],
        size: 0.65,
        move: 'float',
      },
      {
        id: 'moon',
        en: 'moon',
        name: '月亮',
        zy: 'ㄩㄝˋ ㄌㄧㄤˋ',
        from: [390, 30],
        home: [262, 56],
        size: 0.85,
        move: 'float',
      },
      {
        id: 'rocket',
        en: 'rocket',
        name: '火箭',
        zy: 'ㄏㄨㄛˇ ㄐㄧㄢˋ',
        from: [100, 280],
        home: [156, 72],
        size: 0.75,
        move: 'float',
      },
      {
        id: 'alien',
        en: 'alien',
        name: '外星人',
        zy: 'ㄨㄞˋ ㄒㄧㄥ ㄖㄣˊ',
        from: [-70, 130],
        home: [92, 132],
        size: 0.75,
        move: 'hop',
      },
    ],
  },
  {
    id: 'farm',
    en: 'On the farm',
    name: '農場',
    zy: 'ㄋㄨㄥˊ ㄔㄤˇ',
    icon: '🐮',
    cast: [
      {
        id: 'cow',
        en: 'cow',
        name: '牛',
        zy: 'ㄋㄧㄡˊ',
        from: [-80, 110],
        home: [58, 118],
        size: 0.8,
        move: 'hop',
      },
      {
        id: 'pig',
        en: 'pig',
        name: '豬',
        zy: 'ㄓㄨ',
        from: [400, 120],
        home: [266, 126],
        size: 0.75,
        move: 'hop',
      },
      {
        id: 'hen',
        en: 'hen',
        name: '母雞',
        zy: 'ㄇㄨˇ ㄐㄧ',
        from: [160, 280],
        home: [130, 138],
        size: 0.6,
        move: 'hop',
      },
      {
        id: 'horse',
        en: 'horse',
        name: '馬',
        zy: 'ㄇㄚˇ',
        from: [410, 90],
        home: [196, 112],
        size: 0.9,
        move: 'hop',
      },
    ],
  },
]
