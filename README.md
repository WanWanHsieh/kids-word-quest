# 單字冒險島 kids-word-quest

給 6 歲小朋友背課本英文單字的遊戲網站。關卡地圖 → 學習卡（圖、英文發音、中文加注音、例句）→ 小遊戲 → 過關獎勵。純前端，進度存在裝置本機。

## 功能（v0.1）
- 關卡地圖：20 關，過關點亮下一關，吉祥物「啵啵」會走到下一關。
- 學習卡：大圖、點一下念英文（美式）、中文加注音、例句可聽、KK 音標可展開；左右滑換卡。
- 聽音選圖：聽發音選出對的圖，答錯不扣分。
- 拼字挑戰：看圖和中文，把字母拼回單字，💡 可提示。
- 過關獎勵：獎牌、3 顆星、彩紙。
- 支援「減少動畫」系統設定。
- 畫面撐滿螢幕、平板等比放大；地圖右上有全螢幕按鈕。
- 離線版（PWA）：可加到主畫面，第一次連網打開後，斷網也能玩。只在 HTTPS 網址（或 localhost）生效；區網 http 開的不會離線。

## 怎麼跑
```bash
npm install
npm run dev          # 開發
npm test             # 單元測試
npm run type-check   # 型別檢查
npm run lint:check   # 程式風格檢查
npm run build        # 打包到 dist/（含離線用的 sw.js）
npx vite preview     # 在 localhost 跑打包後的版本，可測離線
```

## 擴充
| 要加什麼 | 動哪裡 |
|---|---|
| 一本新書 | `src/data/books/<id>.ts`，登記到 `src/data/books/index.ts` |
| 一種新玩法 | `src/games/<id>/`，登記到 `src/games/index.ts` |
| 手寫插圖 | `src/components/art/`，登記到 `src/components/art/index.ts` |

書的資料在登記時會自動檢查（id 重複、缺欄位、注音組數和漢字數不符），有問題的書不會上架。

## 資料核對
- 英文、中文、例句照課本 TEP/TEPI 02。
- KK 音標課本沒有印，是另外補的。
- 注音：Day 3 已由家長核對，其餘照課本照片標，待核對。

## 技術
Vue 3、TypeScript、Vite、Pinia、vue-router、Vitest。發音用瀏覽器 Web Speech API，音效用 Web Audio 合成。
