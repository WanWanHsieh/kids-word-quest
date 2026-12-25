import type { Book } from '@/types/content'
import { validateBook } from '@/lib/validateBook'
import tep02 from './tep02'
import tep03 from './tep03'
import tep04 from './tep04'
import tep05 from './tep05'
import tep06 from './tep06'

// ★新增一本書＝在 data/books/ 加一個檔案，再在這裡加一行 import 與一個項目（順序即書架順序）
const bookEntries: Book[] = [tep02, tep03, tep04, tep05, tep06]

/** 驗證每本書；有問題的書不上架（開發時在主控台列出原因），不影響其他書 */
export function buildBooks(entries: readonly Book[]): readonly Book[] {
  const ids = new Set<string>()
  return entries.filter((book) => {
    const errors = validateBook(book)
    if (ids.has(book.id)) errors.push(`[${book.id}] 書的 id 重複`)
    if (errors.length > 0) {
      if (import.meta.env.DEV) errors.forEach((e) => console.error(e))
      return false
    }
    ids.add(book.id)
    return true
  })
}

const books = buildBooks(bookEntries)

export function getBooks(): readonly Book[] {
  return books
}

export function getBook(id: string): Book | undefined {
  return books.find((b) => b.id === id)
}
