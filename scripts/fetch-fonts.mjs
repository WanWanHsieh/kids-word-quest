// 下載網站用到的字型（只含用到的字，檔案小、離線也能用）。
// 新增書或文案後重跑：node scripts/fetch-fonts.mjs
// 字型：Huninn 粉圓（中文、注音）、Nunito（英數），都是 SIL Open Font License。
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const OUT = 'src/assets/fonts'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? walk(p) : /\.(vue|ts|html)$/.test(n) ? [p] : []
  })
}

// 掃描所有中文、注音、全形標點
const chars = new Set()
for (const f of [...walk('src'), 'index.html']) {
  for (const ch of readFileSync(f, 'utf8')) {
    if (/[\u3000-\u303f\u3100-\u312f\u02c7\u02ca\u02cb\u02d9\u4e00-\u9fff\uff00-\uffef]/u.test(ch))
      chars.add(ch)
  }
}
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')
const cjk = [...chars].sort().join('')

async function get(family, text, file) {
  const url = `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}&display=swap`
  const css = await (await fetch(url, { headers: { 'User-Agent': UA } })).text()
  // 網址太長時 Google 會忽略 text，改回整套字型切成很多片；這時要把字分成更多批
  const faces = (css.match(/@font-face/g) ?? []).length
  if (faces !== 1) throw new Error(`${file}：Google 回了 ${faces} 個 @font-face，請把 CHUNK 調小`)
  const src = css.match(/url\((https:[^)]+)\)/)?.[1]
  if (!src) throw new Error(`沒拿到 ${family} 的字型網址：\n${css}`)
  const buf = Buffer.from(await (await fetch(src)).arrayBuffer())
  writeFileSync(join(OUT, file), buf)
  console.log(`${file}: ${(buf.length / 1024).toFixed(1)} KB`)
}

// 中文分批下載（一批太多字網址會太長）；每個檔案都要在 src/styles/base.css 有一個 @font-face
const CHUNK = 450
const all = [...cjk]
const css = readFileSync('src/styles/base.css', 'utf8')
for (let i = 0; i * CHUNK < all.length; i++) {
  const file = i === 0 ? 'huninn-subset.woff2' : `huninn-subset-${i + 1}.woff2`
  if (!css.includes(file)) throw new Error(`src/styles/base.css 少了 ${file} 的 @font-face`)
  const text = all.slice(i * CHUNK, (i + 1) * CHUNK).join('') + (i === 0 ? ascii : '')
  await get('Huninn', text, file)
}
await get('Nunito:wght@800', ascii, 'nunito-800.woff2')
await get('Nunito:wght@600', ascii, 'nunito-600.woff2')
console.log(`中文與注音共 ${chars.size} 字`)
