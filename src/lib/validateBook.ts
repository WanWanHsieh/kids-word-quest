import { REVIEW_UNIT_ID } from './review'
import type { Book } from '@/types/content'
import { countHan } from './zhuyin'

/** 檢查書的資料；回傳錯誤訊息清單，空陣列代表沒問題 */
export function validateBook(book: Book): string[] {
  const errors: string[] = []
  const at = (where: string, msg: string) => errors.push(`[${book.id}] ${where}：${msg}`)

  if (!book.id) at('書', '缺少 id')
  if (book.units.length === 0) at('書', '沒有任何單元')

  const unitIds = new Set<string>()
  const wordIds = new Set<string>()
  for (const unit of book.units) {
    if (unitIds.has(unit.id)) at(unit.id, '單元 id 重複')
    if (unit.id === REVIEW_UNIT_ID) at(unit.id, '單元 id 不能用 review（複習島用掉了）')
    unitIds.add(unit.id)
    if (unit.words.length === 0) at(unit.id, '單元沒有單字')
    const pics = new Set<string>()

    for (const word of unit.words) {
      const where = `${unit.id}/${word.id}`
      if (wordIds.has(word.id)) at(where, '單字 id 重複')
      wordIds.add(word.id)
      for (const key of ['en', 'kk', 'zh', 'ex'] as const) {
        if (!word[key].trim()) at(where, `缺少 ${key}`)
      }
      const han = countHan(word.zh)
      const groups = word.zy.trim() ? word.zy.trim().split(/\s+/).length : 0
      if (han !== groups) at(where, `注音組數 ${groups} 與漢字數 ${han} 不符`)
      if (word.exZh) {
        const need = countHan(word.exZh.zh)
        const got = word.exZh.zy.trim() ? word.exZh.zy.trim().split(/\s+/).length : 0
        if (need === 0) at(where, '例句翻譯沒有中文')
        if (need !== got) at(where, `例句翻譯的注音組數 ${got} 與漢字數 ${need} 不符`)
      }
      const pic = word.pic
      if (pic.kind === 'count' && !(Number.isInteger(pic.n) && pic.n >= 0 && pic.n <= 20)) {
        at(where, `數字圖 ${pic.n} 要是 0～20 的整數`)
      }
      if (pic.kind === 'numeral' && !(Number.isInteger(pic.n) && pic.n > 20 && pic.n <= 9999)) {
        at(where, `大數字圖 ${pic.n} 要是 21～9999 的整數`)
      }
      if (pic.kind === 'weekday' && !(Number.isInteger(pic.n) && pic.n >= 1 && pic.n <= 7)) {
        at(where, `星期圖 ${pic.n} 要是 1～7`)
      }
      if (pic.kind === 'month' && !(Number.isInteger(pic.n) && pic.n >= 1 && pic.n <= 12)) {
        at(where, `月份圖 ${pic.n} 要是 1～12`)
      }
      if (pic.kind === 'ordinal' && !(Number.isInteger(pic.n) && pic.n >= 1 && pic.n <= 5)) {
        at(where, `獎牌圖 ${pic.n} 要是 1～5`)
      }
      const picKey = JSON.stringify(pic)
      if (pics.has(picKey)) at(where, '同一關有兩個字用同一張圖，選圖遊戲會分不出來')
      pics.add(picKey)
    }
  }
  return errors
}
