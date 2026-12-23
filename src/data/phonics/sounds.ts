// 自然發音的音表。
// kk：卡片上顯示的音標（跟課本一樣用 KK）。
// say：給瀏覽器語音念的近似拼法。瀏覽器語音沒辦法單獨念一個音素，
// 只能用拼法湊（例如 /k/ 念 "kuh"），所以子音後面會帶一點「ㄜ」的尾音。
// 要調整哪個音聽起來比較像，只改 say。
export const SOUNDS = {
  // 子音
  b: { kk: 'b', say: 'buh' },
  d: { kk: 'd', say: 'duh' },
  f: { kk: 'f', say: 'fff' },
  g: { kk: 'g', say: 'guh' },
  h: { kk: 'h', say: 'huh' },
  k: { kk: 'k', say: 'kuh' },
  l: { kk: 'l', say: 'lll' },
  m: { kk: 'm', say: 'mmm' },
  n: { kk: 'n', say: 'nnn' },
  p: { kk: 'p', say: 'puh' },
  r: { kk: 'r', say: 'rrr' },
  s: { kk: 's', say: 'sss' },
  t: { kk: 't', say: 'tuh' },
  v: { kk: 'v', say: 'vvv' },
  w: { kk: 'w', say: 'wuh' },
  z: { kk: 'z', say: 'zzz' },
  ks: { kk: 'ks', say: 'ks' },
  th: { kk: 'θ', say: 'thh' },
  dh: { kk: 'ð', say: 'thuh' },
  sh: { kk: 'ʃ', say: 'shh' },
  ch: { kk: 'tʃ', say: 'chuh' },
  j: { kk: 'dʒ', say: 'juh' },
  // 短母音
  ae: { kk: 'æ', say: 'aah' },
  eh: { kk: 'ɛ', say: 'eh' },
  ih: { kk: 'ɪ', say: 'ih' },
  ah: { kk: 'ɑ', say: 'ah' },
  uh: { kk: 'ʌ', say: 'uh' },
  schwa: { kk: 'ə', say: 'uh' },
  // 長母音、其他母音
  ay: { kk: 'e', say: 'ay' },
  ee: { kk: 'i', say: 'ee' },
  eye: { kk: 'aɪ', say: 'eye' },
  oh: { kk: 'o', say: 'oh' },
  oo: { kk: 'u', say: 'oo' },
  aw: { kk: 'ɔ', say: 'aw' },
  ow: { kk: 'aʊ', say: 'ow' },
  // 帶 r 的母音
  er: { kk: 'ɚ', say: 'er' },
  ur: { kk: 'ɝ', say: 'er' },
  ar: { kk: 'ɑr', say: 'are' },
  or: { kk: 'or', say: 'or' },
  // 整個音節
  sl: { kk: 'sḷ', say: 'sul' },
} as const satisfies Record<string, { kk: string; say: string }>
