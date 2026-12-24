import type { Book, Picture, Unit, Word } from '@/types/content'

/*
 * TEP/TEPI 02 單字書（100 字，Day 1～21，書上沒有 Day 11）。
 * 英文、中文、例句照課本；KK 由我們補（課本沒有印）。
 * 注音照課本照片標；Day 3 已由家長核對，其餘待核對（見 README「資料核對」）。
 */

const emoji = (char: string): Picture => ({ kind: 'emoji', char })
const color = (hex: string): Picture => ({ kind: 'color', hex })
const count = (n: number): Picture => ({ kind: 'count', n })
const weekday = (n: number): Picture => ({ kind: 'weekday', n })

type Extra = Pick<Word, 'alt' | 'note'>

function w(
  en: string,
  kk: string,
  zh: string,
  zy: string,
  ex: string,
  pic: Picture,
  extra: Extra = {},
): Word {
  return { id: en.toLowerCase().replace(/[^a-z]+/g, '-'), en, kk, zh, zy, ex, pic, ...extra }
}

const PLURAL: Extra = { note: '複數' }

function day(n: number, words: Word[]): Unit {
  return { id: `day-${n}`, label: String(n), words }
}

const tep02: Book = {
  id: 'tep02',
  title: 'TEP/TEPI 02',
  cover: '📗',
  units: [
    day(1, [
      w('one', 'wʌn', '一', 'ㄧ', "He's one.", count(1)),
      w('two', 'tu', '二', 'ㄦˋ', "She's two.", count(2)),
      w('three', 'θri', '三', 'ㄙㄢ', "I'm three.", count(3)),
      w('four', 'for', '四', 'ㄙˋ', "I'm four years old.", count(4)),
      w('five', 'faɪv', '五', 'ㄨˇ', "I'm not five.", count(5)),
    ]),
    day(2, [
      w('six', 'sɪks', '六', 'ㄌㄧㄡˋ', 'Is he six?', count(6)),
      w('seven', 'ˈsɛvən', '七', 'ㄑㄧ', 'Is she seven?', count(7)),
      w('eight', 'et', '八', 'ㄅㄚ', 'Is he eight?', count(8)),
      w('nine', 'naɪn', '九', 'ㄐㄧㄡˇ', 'Are you nine?', count(9)),
      w('ten', 'tɛn', '十', 'ㄕˊ', "He's ten years old.", count(10)),
    ]),
    day(3, [
      w('pencil case', 'ˈpɛnsḷ kes', '鉛筆盒', 'ㄑㄧㄢ ㄅㄧˇ ㄏㄜˊ', "It's a pencil case.", {
        kind: 'art',
        id: 'pencil-case',
      }),
      w('eraser', 'ɪˈresɚ', '橡皮擦', 'ㄒㄧㄤˋ ㄆㄧˊ ㄘㄚ', "It's an eraser.", {
        kind: 'art',
        id: 'eraser',
      }),
      w('bag', 'bæg', '包包', 'ㄅㄠ ㄅㄠ', "It's a bag.", emoji('🎒')),
      w('that', 'ðæt', '那個', 'ㄋㄚˋ ˙ㄍㄜ', "That's a wall.", emoji('👉')),
      w('door', 'dor', '門', 'ㄇㄣˊ', 'This is a door.', emoji('🚪')),
    ]),
    day(4, [
      w('red', 'rɛd', '紅色的', 'ㄏㄨㄥˊ ㄙㄜˋ ˙ㄉㄜ', 'The pencil is red.', color('#F2384A')),
      w('window', 'ˈwɪndo', '窗戶', 'ㄔㄨㄤ ㄏㄨˋ', "That's a window.", emoji('🪟')),
      w('clock', 'klɑk', '時鐘', 'ㄕˊ ㄓㄨㄥ', "It's a clock.", emoji('🕐')),
      w('this', 'ðɪs', '這個', 'ㄓㄜˋ ˙ㄍㄜ', 'This is a clock.', emoji('👇')),
      w('board', 'bord', '板子', 'ㄅㄢˇ ˙ㄗ', 'This is a board.', emoji('🟩')),
    ]),
    day(5, [
      w('black', 'blæk', '黑色的', 'ㄏㄟ ㄙㄜˋ ˙ㄉㄜ', 'Yes, it is black.', color('#2B2B2B')),
      w('wall', 'wɔl', '牆壁', 'ㄑㄧㄤˊ ㄅㄧˋ', 'That is a wall.', emoji('🧱')),
      w('mother', 'ˈmʌðɚ', '媽媽', 'ㄇㄚ ˙ㄇㄚ', "She's my mum.", emoji('👩'), { alt: 'mum' }),
      w('father', 'ˈfɑðɚ', '爸爸', 'ㄅㄚˋ ˙ㄅㄚ', "He's my dad.", emoji('👨'), { alt: 'dad' }),
      w('brother', 'ˈbrʌðɚ', '兄弟', 'ㄒㄩㄥ ㄉㄧˋ', "He's my brother.", emoji('👦')),
    ]),
    day(6, [
      w('blue', 'blu', '藍色的', 'ㄌㄢˊ ㄙㄜˋ ˙ㄉㄜ', "It's blue.", color('#2F7BF5')),
      w('sister', 'ˈsɪstɚ', '姐妹', 'ㄐㄧㄝˇ ㄇㄟˋ', "She's my sister.", emoji('👧')),
      w('grandmother', 'ˈgrændˌmʌðɚ', '祖母', 'ㄗㄨˇ ㄇㄨˇ', "She's my grandmother.", emoji('👵'), {
        alt: 'grandma',
      }),
      w('grandfather', 'ˈgrændˌfɑðɚ', '祖父', 'ㄗㄨˇ ㄈㄨˋ', "He's my grandfather.", emoji('👴'), {
        alt: 'grandpa',
      }),
      w(
        'pilots',
        'ˈpaɪləts',
        '飛行員',
        'ㄈㄟ ㄒㄧㄥˊ ㄩㄢˊ',
        "They're pilots.",
        emoji('🧑‍✈️'),
        PLURAL,
      ),
    ]),
    day(7, [
      w('orange', 'ˈɔrɪndʒ', '橘色', 'ㄐㄩˊ ㄙㄜˋ', 'Is it an orange pen?', color('#FF8A1F')),
      w('doctors', 'ˈdɑktɚz', '醫生', 'ㄧ ㄕㄥ', 'She is a doctor.', emoji('🧑‍⚕️'), PLURAL),
      w('nurses', 'ˈnɝsɪz', '護士', 'ㄏㄨˋ ㄕˋ', "They're nurses.", emoji('💉'), PLURAL),
      w(
        'firefighters',
        'ˈfaɪrˌfaɪtɚz',
        '消防員',
        'ㄒㄧㄠ ㄈㄤˊ ㄩㄢˊ',
        'You are a firefighter.',
        emoji('🧑‍🚒'),
        PLURAL,
      ),
      w(
        'police officers',
        'pəˈlis ˈɔfɪsɚz',
        '警察',
        'ㄐㄧㄥˇ ㄔㄚˊ',
        "They're police officers.",
        emoji('👮'),
        PLURAL,
      ),
    ]),
    day(8, [
      w('purple', 'ˈpɝpḷ', '紫色', 'ㄗˇ ㄙㄜˋ', "It's a purple book.", color('#8A3FFC')),
      w('sick', 'sɪk', '生病的', 'ㄕㄥ ㄅㄧㄥˋ ˙ㄉㄜ', 'Doctors help sick people.', emoji('🤒')),
      w('singers', 'ˈsɪŋɚz', '歌手', 'ㄍㄜ ㄕㄡˇ', 'She is a singer.', emoji('🧑‍🎤'), PLURAL),
      w(
        'bus drivers',
        'bʌs ˈdraɪvɚz',
        '公車司機',
        'ㄍㄨㄥ ㄔㄜ ㄙ ㄐㄧ',
        'He is a bus driver.',
        emoji('🚌'),
        PLURAL,
      ),
      w('chefs', 'ʃɛfs', '主廚', 'ㄓㄨˇ ㄔㄨˊ', 'They are chefs.', emoji('🧑‍🍳'), PLURAL),
    ]),
    day(9, [
      w('white', 'hwaɪt', '白色的', 'ㄅㄞˊ ㄙㄜˋ ˙ㄉㄜ', "It's my white bear.", color('#FFFFFF')),
      w(
        'tigers',
        'ˈtaɪgɚz',
        '老虎',
        'ㄌㄠˇ ㄏㄨˇ',
        'The tigers are in the zoo.',
        emoji('🐯'),
        PLURAL,
      ),
      w('monkeys', 'ˈmʌŋkɪz', '猴子', 'ㄏㄡˊ ˙ㄗ', 'Are they monkeys?', emoji('🐒'), PLURAL),
      w('lions', 'ˈlaɪənz', '獅子', 'ㄕ ˙ㄗ', "They're lions.", emoji('🦁'), PLURAL),
      w('bears', 'bɛrz', '熊', 'ㄒㄩㄥˊ', "They're bears.", emoji('🐻'), PLURAL),
    ]),
    day(10, [
      w('grey', 'gre', '灰色的', 'ㄏㄨㄟ ㄙㄜˋ ˙ㄉㄜ', "Where's the grey ball?", color('#9AA0A6'), {
        alt: 'gray',
        note: '英式／美式用法',
      }),
      w(
        'elephants',
        'ˈɛləfənts',
        '大象',
        'ㄉㄚˋ ㄒㄧㄤˋ',
        "They're elephants.",
        emoji('🐘'),
        PLURAL,
      ),
      w(
        'dolphins',
        'ˈdɑlfɪnz',
        '海豚',
        'ㄏㄞˇ ㄊㄨㄣˊ',
        'The dolphins are in the zoo.',
        emoji('🐬'),
        PLURAL,
      ),
      w('pandas', 'ˈpændəz', '熊貓', 'ㄒㄩㄥˊ ㄇㄠ', 'Pandas are cute.', emoji('🐼'), PLURAL),
      w(
        'crocodiles',
        'ˈkrɑkəˌdaɪlz',
        '鱷魚',
        'ㄜˋ ㄩˊ',
        "Crocodiles aren't cute.",
        emoji('🐊'),
        PLURAL,
      ),
    ]),
    day(12, [
      w('green', 'grin', '綠色的', 'ㄌㄩˋ ㄙㄜˋ ˙ㄉㄜ', "It's a green door.", color('#22B455')),
      w('zoo', 'zu', '動物園', 'ㄉㄨㄥˋ ㄨˋ ㄩㄢˊ', 'Is this a zoo?', emoji('🦒')),
      w('cars', 'kɑrz', '汽車', 'ㄑㄧˋ ㄔㄜ', "They're cars.", emoji('🚗'), PLURAL),
      w('bikes', 'baɪks', '腳踏車', 'ㄐㄧㄠˇ ㄊㄚˋ ㄔㄜ', "They're bikes.", emoji('🚲'), {
        alt: 'bicycles',
        note: '複數',
      }),
      w('planes', 'plenz', '飛機', 'ㄈㄟ ㄐㄧ', 'Are they planes?', emoji('✈️'), PLURAL),
    ]),
    day(13, [
      w('brown', 'braʊn', '棕色', 'ㄗㄨㄥ ㄙㄜˋ', "It's a brown box.", color('#8B5A2B')),
      w('buses', 'ˈbʌsɪz', '公車', 'ㄍㄨㄥ ㄔㄜ', "They're buses.", emoji('🚌'), PLURAL),
      w(
        'motorbikes',
        'ˈmotɚˌbaɪks',
        '摩托車',
        'ㄇㄛˊ ㄊㄨㄛ ㄔㄜ',
        "They're motorbikes.",
        emoji('🏍️'),
        {
          alt: 'motorcycles',
          note: '複數',
        },
      ),
      w('boats', 'bots', '船', 'ㄔㄨㄢˊ', 'Are they boats?', emoji('⛵'), PLURAL),
      w('taxis', 'ˈtæksɪz', '計程車', 'ㄐㄧˋ ㄔㄥˊ ㄔㄜ', 'Are they taxis?', emoji('🚕'), PLURAL),
    ]),
    day(14, [
      w(
        'pink',
        'pɪŋk',
        '粉紅色的',
        'ㄈㄣˇ ㄏㄨㄥˊ ㄙㄜˋ ˙ㄉㄜ',
        'The pink pig is under the table.',
        color('#FF7EB6'),
      ),
      w('trains', 'trenz', '火車', 'ㄏㄨㄛˇ ㄔㄜ', "They're trains.", emoji('🚆'), PLURAL),
      w('Monday', 'ˈmʌnde', '星期一', 'ㄒㄧㄥ ㄑㄧˊ ㄧ', 'Is today Monday?', weekday(1)),
      w('Tuesday', 'ˈtjuzde', '星期二', 'ㄒㄧㄥ ㄑㄧˊ ㄦˋ', 'Tomorrow is Tuesday.', weekday(2)),
      w('Wednesday', 'ˈwɛnzde', '星期三', 'ㄒㄧㄥ ㄑㄧˊ ㄙㄢ', 'Today is Wednesday.', weekday(3)),
    ]),
    day(15, [
      w(
        'yellow',
        'ˈjɛlo',
        '黃色的',
        'ㄏㄨㄤˊ ㄙㄜˋ ˙ㄉㄜ',
        'Is it a yellow banana?',
        color('#FFD21F'),
      ),
      w('Thursday', 'ˈθɝzde', '星期四', 'ㄒㄧㄥ ㄑㄧˊ ㄙˋ', 'Is today Thursday?', weekday(4)),
      w('Friday', 'ˈfraɪde', '星期五', 'ㄒㄧㄥ ㄑㄧˊ ㄨˇ', 'Tomorrow is Friday.', weekday(5)),
      w(
        'Saturday',
        'ˈsætɚde',
        '星期六',
        'ㄒㄧㄥ ㄑㄧˊ ㄌㄧㄡˋ',
        'Is tomorrow Saturday?',
        weekday(6),
      ),
      w('Sunday', 'ˈsʌnde', '星期天', 'ㄒㄧㄥ ㄑㄧˊ ㄊㄧㄢ', 'Today is Sunday.', weekday(7)),
    ]),
    day(16, [
      w('cat', 'kæt', '貓', 'ㄇㄠ', "It's a cat.", emoji('🐱')),
      w('today', 'təˈde', '今天', 'ㄐㄧㄣ ㄊㄧㄢ', 'Today is Monday.', emoji('📆')),
      w('tomorrow', 'təˈmɑro', '明天', 'ㄇㄧㄥˊ ㄊㄧㄢ', 'What day is tomorrow?', emoji('🌅')),
      w('eleven', 'ɪˈlɛvən', '十一', 'ㄕˊ ㄧ', "It's eleven o'clock.", count(11)),
      w('twelve', 'twɛlv', '十二', 'ㄕˊ ㄦˋ', "It's twelve o'clock.", count(12)),
    ]),
    day(17, [
      w('dog', 'dɔg', '狗', 'ㄍㄡˇ', "It's a dog.", emoji('🐶')),
      w('thirteen', 'θɝˈtin', '十三', 'ㄕˊ ㄙㄢ', "He's thirteen.", count(13)),
      w('fifteen', 'fɪfˈtin', '十五', 'ㄕˊ ㄨˇ', 'Is she fifteen?', count(15)),
      w('twenty', 'ˈtwɛntɪ', '二十', 'ㄦˋ ㄕˊ', 'Felix is twenty.', count(20)),
      w('happy', 'ˈhæpɪ', '快樂', 'ㄎㄨㄞˋ ㄌㄜˋ', "They're happy.", emoji('😊')),
    ]),
    day(18, [
      w('balloon', 'bəˈlun', '氣球', 'ㄑㄧˋ ㄑㄧㄡˊ', 'Do you want a balloon?', emoji('🎈')),
      w(
        'teddy bear',
        'ˈtɛdɪ bɛr',
        '泰迪熊',
        'ㄊㄞˋ ㄉㄧˊ ㄒㄩㄥˊ',
        'I want a teddy bear.',
        emoji('🧸'),
      ),
      w(
        'skipping rope',
        'ˈskɪpɪŋ rop',
        '跳繩',
        'ㄊㄧㄠˋ ㄕㄥˊ',
        'Do you have a skipping rope?',
        emoji('🪢'),
        { alt: 'jump rope', note: '英式／美式用法' },
      ),
      w('scooter', 'ˈskutɚ', '滑板車', 'ㄏㄨㄚˊ ㄅㄢˇ ㄔㄜ', 'She has a scooter.', emoji('🛴')),
      w('yo-yo', 'ˈjoˌjo', '溜溜球', 'ㄌㄧㄡ ㄌㄧㄡ ㄑㄧㄡˊ', 'Do you want a yo-yo?', emoji('🪀')),
    ]),
    day(19, [
      w('sad', 'sæd', '難過的', 'ㄋㄢˊ ㄍㄨㄛˋ ˙ㄉㄜ', "I'm sad.", emoji('😢')),
      w(
        'comic book',
        'ˈkɑmɪk bʊk',
        '漫畫書',
        'ㄇㄢˋ ㄏㄨㄚˋ ㄕㄨ',
        'You have a comic book.',
        emoji('📖'),
      ),
      w('computer', 'kəmˈpjutɚ', '電腦', 'ㄉㄧㄢˋ ㄋㄠˇ', 'Jim has a computer.', emoji('💻')),
      w('toy car', 'tɔɪ kɑr', '玩具車', 'ㄨㄢˊ ㄐㄩˋ ㄔㄜ', 'Do you want a toy car?', emoji('🏎️')),
      w('TV', 'ˈtiˈvi', '電視', 'ㄉㄧㄢˋ ㄕˋ', 'They have a TV.', emoji('📺')),
    ]),
    day(20, [
      w('hot', 'hɑt', '熱的', 'ㄖㄜˋ ˙ㄉㄜ', "They're hot.", emoji('🥵')),
      w('kite', 'kaɪt', '風箏', 'ㄈㄥ ㄓㄥ', 'Do you have a kite?', emoji('🪁')),
      w('puzzle', 'ˈpʌzḷ', '拼圖', 'ㄆㄧㄣ ㄊㄨˊ', 'I want a puzzle.', emoji('🧩')),
      w('phone', 'fon', '手機', 'ㄕㄡˇ ㄐㄧ', 'You have a phone.', emoji('📱')),
      w('doll', 'dɑl', '娃娃', 'ㄨㄚˊ ˙ㄨㄚ', 'This is a doll.', emoji('🪆')),
    ]),
    day(21, [
      w('cold', 'kold', '冷的', 'ㄌㄥˇ ˙ㄉㄜ', "I'm cold.", emoji('🥶')),
      w('bird', 'bɝd', '鳥', 'ㄋㄧㄠˇ', "It's a bird.", emoji('🐦')),
      w('thirsty', 'ˈθɝstɪ', '口渴的', 'ㄎㄡˇ ㄎㄜˇ ˙ㄉㄜ', "I'm thirsty.", emoji('🥤')),
      w('chicken', 'ˈtʃɪkɪn', '雞肉', 'ㄐㄧ ㄖㄡˋ', "It's a chicken.", emoji('🍗')),
      w('old', 'old', '老的', 'ㄌㄠˇ ˙ㄉㄜ', "He's old.", emoji('🧓')),
    ]),
  ],
}

export default tep02
