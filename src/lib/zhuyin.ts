/** 一個中文字與它的注音，拆成畫面要的三部分 */
export interface ZhuyinCell {
  ch: string
  /** 沒有注音（標點、英文）時為 null */
  bpmf: { light: boolean; symbols: string[]; tone: string } | null
}

const HAN = /\p{Script=Han}/u
const TONES = /[ˊˇˋ]$/

export function isHan(ch: string): boolean {
  return HAN.test(ch)
}

/** 數一段文字有幾個漢字（注音組數應與它相同） */
export function countHan(text: string): number {
  return [...text].filter(isHan).length
}

/** 拆一組注音：輕聲點（開頭 ˙）、聲調（結尾 ˊˇˋ）、其餘符號由上而下 */
export function parseSyllable(zy: string): NonNullable<ZhuyinCell['bpmf']> {
  const light = zy.startsWith('˙')
  const tone = zy.match(TONES)?.[0] ?? ''
  const symbols = [...zy.replace(/^˙/, '').replace(TONES, '')]
  return { light, symbols, tone }
}

/** 文字與注音字串（空白分隔、一個漢字一組）對齊成格子；標點不吃注音 */
export function toCells(text: string, zy: string): ZhuyinCell[] {
  const groups = zy.trim() ? zy.trim().split(/\s+/) : []
  let k = 0
  return [...text].map((ch) => {
    if (!isHan(ch)) return { ch, bpmf: null }
    const g = groups[k++]
    return { ch, bpmf: g ? parseSyllable(g) : null }
  })
}
