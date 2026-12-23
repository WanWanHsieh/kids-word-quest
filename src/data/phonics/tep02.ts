// TEP/TEPI 02 的自然發音拆法（key 是單字 id）。格式見 parse.ts。
// 還沒標的字不會顯示發音格；不照規則念的字標 'sight'。
export const tep02Phonics: Record<string, string> = {
  // Day 1
  one: 'sight',
  two: 'sight',
  three: 'th:th r:r ee:ee',
  four: 'f:f our:or',
  five: 'f:f i:eye v:v e:-',
  // Day 2
  six: 's:s i:ih x:ks',
  seven: 's:s e:eh v:v e:schwa n:n',
  eight: 'eigh:ay t:t',
  nine: 'n:n i:eye n:n e:-',
  ten: 't:t e:eh n:n',
  // Day 3
  'pencil-case': 'p:p e:eh n:n cil:sl | c:k a:ay s:s e:-',
  eraser: 'e:ih r:r a:ay s:s er:er',
  bag: 'b:b a:ae g:g',
  that: 'th:dh a:ae t:t',
  door: 'd:d oor:or',
  // Day 4（先標好的幾個）
  red: 'r:r e:eh d:d',
  window: 'w:w i:ih n:n d:d ow:oh',
  clock: 'c:k l:l o:ah ck:k',
  this: 'th:dh i:ih s:s',
  board: 'b:b oar:or d:d',
  black: 'b:b l:l a:ae ck:k',
  wall: 'w:w a:aw ll:l',
}
