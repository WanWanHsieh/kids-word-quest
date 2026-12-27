<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FurnitureItem, RoomDef, ShopItem } from '@/types/pet'
import type { Word } from '@/types/content'
import type { DialogLine } from '@/components/BoboDialog.vue'
import { GIFT_ITEM_ID, getItem, getPet, PET_LINES, PET_NAMES } from '@/data/petRoom'
import { previewLook, type Spot } from '@/lib/petRoom'
import { useProgressStore } from '@/stores/progress'
import { getBooks } from '@/data/books'
import { useSpeech } from '@/composables/useSpeech'
import { pickSentence } from '@/lib/petSentence'
import { asWord, iconOf, petWords } from '@/lib/petWords'
import { buildPetQuiz, buildSentenceQuiz, type PetAsk } from '@/lib/petQuiz'
import type { Round } from '@/games/listen-pick/rounds'
import { gardenSpots, isGrown, isThirsty, plotIndex } from '@/lib/garden'
import { pendingGift } from '@/lib/gifts'
import { dayKey } from '@/lib/review'
import { QUIZ_GOAL } from '@/lib/daily'
import { sfx } from '@/lib/sfx'
import { loadMapMode } from '@/lib/mapPref'
import ZhuyinText from '@/components/ZhuyinText.vue'
import PetHatch from '@/components/pet/PetHatch.vue'
import PetRoomScene from '@/components/pet/PetRoomScene.vue'
import PetShop from '@/components/pet/PetShop.vue'
import PetBag from '@/components/pet/PetBag.vue'
import RoomTabs from '@/components/pet/RoomTabs.vue'
import InviteCard from '@/components/pet/InviteCard.vue'
import GiftCard from '@/components/pet/GiftCard.vue'
import PetQuiz from '@/components/pet/PetQuiz.vue'
import GardenPanel from '@/components/pet/garden/GardenPanel.vue'
import MediaPanel from '@/components/pet/media/MediaPanel.vue'

// 立體小屋（分開下載，選「平面」的人不用載）；裝置不支援或載不到就用平面小屋。
// 要不要立體跟地圖用同一個設定
const use3d = ref(loadMapMode() === '3d')
const PetRoom3D = defineAsyncComponent({
  loader: () => import('@/components/pet/PetRoom3D.vue'),
  onError: (_err, _retry, fail) => {
    use3d.value = false
    fail()
  },
})

const route = useRoute()
const router = useRouter()
const progress = useProgressStore()

const pet = computed(() => progress.data.pet)
const kind = computed(() => getPet(pet.value?.kind))
/** 預設名字有注音；自己打的名字沒有注音，直接顯示 */
const nameZy = computed(() => PET_NAMES.find((n) => n.text === pet.value?.name)?.zy ?? '')

const selected = ref<ShopItem | undefined>()
/** 目前畫面中間在房間的哪裡（房間寬度 %）：試擺、新買的家具放這附近 */
const viewX = ref(50)
/** 試擺中的家具被拖到哪裡（換選別的就作廢）；買下時就放在這裡 */
const trySpot = ref<{ id: string; x: number; y: number } | null>(null)
watch(selected, () => (trySpot.value = null))
const at = computed<Spot>(() => {
  const t = trySpot.value
  return t && t.id === selected.value?.id ? { x: t.x, y: t.y } : { x: viewX.value }
})
const look = computed(() => (pet.value ? previewLook(pet.value, selected.value, at.value) : null))
/** 擺出來的家具，加上正在試擺的那件，都可以拖 */
const movable = computed(() => {
  const ids = pet.value?.furniture.map((f) => f.id) ?? []
  const s = selected.value
  return s?.category === 'furniture' && !ids.includes(s.id) ? [...ids, s.id] : ids
})
function onPlace(id: string, x: number, y: number): void {
  if (pet.value?.furniture.some((f) => f.id === id)) progress.placeFurniture(id, x, y)
  else trySpot.value = { id, x, y }
}

// 商店和包包平常收起來，房間才大；點按鈕從下面滑上來
const drawer = ref<'shop' | 'bag' | null>(null)
function openDrawer(which: 'shop' | 'bag'): void {
  sfx.tap()
  // 房間會變矮，句子泡泡太大會擋住
  if (sentence.value) {
    clearTimeout(timer)
    speech.stop()
    hush()
  }
  drawer.value = which
}
function closeDrawer(): void {
  sfx.tap()
  drawer.value = null
  selected.value = undefined
}

// ── 收禮物：日期到了小屋會出現禮物盒，點開看到卡片，收下就擺進小屋 ──
/** 平板常常開著隔天才回來，或開著跨過半夜：回到畫面時、每分鐘都重看一次今天是哪天 */
const today = ref(dayKey())
function refreshDay(): void {
  if (!document.hidden) today.value = dayKey()
}
let dayTimer = 0
onMounted(() => {
  document.addEventListener('visibilitychange', refreshDay)
  dayTimer = window.setInterval(refreshDay, 60_000)
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', refreshDay)
  clearInterval(dayTimer)
})
const gift = computed(() => pendingGift(progress.data, today.value))
const giftOpen = ref(false)
function acceptGift(): void {
  if (gift.value) progress.acceptGift(gift.value, { x: viewX.value })
  giftOpen.value = false
  say()
}

// ── 邀請參觀：把小屋做成連結傳給朋友（不用家長密碼，2026-12-26 使用者決定）──
const inviting = ref(false)
function openInvite(): void {
  sfx.tap()
  clearTimeout(timer)
  speech.stop()
  hush()
  inviting.value = true
}

function back(): void {
  sfx.tap()
  if (router.options.history.state.back) router.back()
  else void router.push('/')
}

function onHatched(k: string, name: string): void {
  progress.hatch(k, name, getItem(GIFT_ITEM_ID))
  say()
}

// 點寵物：跳一下，說一個學過的英文單字（畫面有圖和中文）。
// 每說 3 個字，用其中一個字說一句課本句子，再輪流「用剛剛的字考考你」和「說一句中文」
//（2026-12-25 使用者決定）
const speech = useSpeech()
const WORDS_PER_LINE = 3
const hop = ref(false)
const saying = ref<DialogLine | null>(null)
const word = ref<Word | null>(null)
/** word 用課本句子說 */
const sentence = ref(false)
const SENTENCE_MS = 6500
/** 這一輪還沒說的字；說完再洗一次牌 */
let deck: Word[] = []
let taps = 0
let lastWordId = ''
function nextWord(): Word | null {
  if (deck.length === 0) {
    deck = petWords(getBooks(), progress.data)
    // 新的一輪不要馬上重複剛說的字
    if (deck.length > 1 && deck[0]?.id === lastWordId) deck.push(deck.shift()!)
  }
  const w = deck.shift() ?? null
  lastWordId = w?.id ?? ''
  return w
}
let lineAt = 0
let timer = 0
function react(line: DialogLine | null, w: Word | null, ms: number): void {
  sfx.pop()
  hop.value = false
  requestAnimationFrame(() => (hop.value = true))
  saying.value = line
  word.value = w
  sentence.value = false
  clearTimeout(timer)
  timer = window.setTimeout(hush, ms)
}
function hush(): void {
  saying.value = null
  word.value = null
  sentence.value = false
  hop.value = false
}
const NAME_MS = 2600
/** 換房間：寵物跟著過去，念房間的英文 */
function enter(r: RoomDef): void {
  if (!progress.enterRoom(r.id)) return
  react(null, asWord(`room-${r.id}`, r, r.icon), NAME_MS)
  void speech.speak(r.en)
}
// ── 電視放卡通、音響放歌（2026-12-27 使用者要求）：點一下打開面板，再點一次關掉 ──
const media = ref<{ id: string; kind: 'tv' | 'stereo' } | null>(null)
/** 卡通或歌正在播 */
const airing = ref(false)
const singing = computed(() => airing.value && media.value?.kind === 'stereo')
function closeMedia(): void {
  speech.stop()
  media.value = null
  airing.value = false
}
function mediaSay(text: string): void {
  // 不要跟寵物的泡泡混在一起
  clearTimeout(timer)
  hush()
  if (text) void speech.speak(text)
  else speech.stop()
}
// ── 花園（2026-12-27 使用者要求）：點花圃種種子、澆水，點魚池餵魚 ──
const fixtures = computed(() =>
  look.value?.room === 'garden' ? gardenSpots(look.value.garden, today.value) : [],
)
/** 打開的面板：第幾格花圃，或魚池 */
const plotOpen = ref<number | 'pond' | null>(null)
const feeding = ref(false)
/** 植物剛長好，寵物跳舞 */
const cheering = ref(false)
let feedTimer = 0
let cheerTimer = 0
function closeGarden(): void {
  speech.stop()
  plotOpen.value = null
}
function feed(): void {
  sfx.pop()
  feeding.value = true
  clearTimeout(feedTimer)
  feedTimer = window.setTimeout(() => (feeding.value = false), 3600)
}
const TOMORROW: DialogLine = { text: '明天再澆水', zy: 'ㄇㄧㄥˊ ㄊㄧㄢ ㄗㄞˋ ㄐㄧㄠ ㄕㄨㄟˇ' }
const GROWN: DialogLine = { text: '長好了！', zy: 'ㄓㄤˇ ㄏㄠˇ ˙ㄌㄜ' }
function tapGarden(item: FurnitureItem): void {
  refreshDay()
  void speech.speak(item.en)
  if (item.id === 'pond') {
    if (!drawer.value) plotOpen.value = 'pond'
    if (pet.value?.garden?.fish.length) feed()
    return bubble(null, item)
  }
  const i = plotIndex(item.id)
  const plot = pet.value?.garden?.plots[i]
  if (plot && !isGrown(plot)) {
    plotOpen.value = null
    if (!isThirsty(plot, today.value)) return bubble(TOMORROW, item)
    const after = progress.water(i, today.value)
    if (!after || !isGrown(after)) return bubble(null, item)
    sfx.win()
    cheering.value = true
    clearTimeout(cheerTimer)
    cheerTimer = window.setTimeout(() => (cheering.value = false), 2600)
    return bubble(GROWN, item)
  }
  if (!drawer.value) plotOpen.value = plotOpen.value === i ? null : i
  bubble(null, item)
}
/** 泡泡顯示一句中文，或這樣東西的名字 */
function bubble(line: DialogLine | null, item: FurnitureItem): void {
  sentence.value = false
  saying.value = line
  word.value = line ? null : asWord(item.id, item, iconOf(item))
  clearTimeout(timer)
  timer = window.setTimeout(hush, NAME_MS)
}
/** 點家具：念它的英文。寵物忙著走過去，不用跳；考考你時不念，才不會跟題目混在一起 */
function nameIt(item: FurnitureItem): void {
  if (quiz.value) return
  if (media.value?.id === item.id) return closeMedia()
  if (airing.value) return // 正在播：不要插嘴
  media.value = null
  if (item.fixed) return tapGarden(item)
  plotOpen.value = null
  if ((item.art === 'tv' || item.art === 'stereo') && !drawer.value) {
    media.value = { id: item.id, kind: item.art }
  }
  bubble(null, item)
  void speech.speak(item.en)
}
/** 用剛聽過的字說一句課本句子；沒有句子、或商店包包開著（房間變小，泡泡會擋住）回傳 false */
function saySentence(): boolean {
  const w = drawer.value ? null : pickSentence(heard)
  if (!w) return false
  saidId = w.id
  react(null, w, SENTENCE_MS)
  sentence.value = true
  void speech.speak(w.ex)
  return true
}
/** 點句子泡泡：再聽一次，泡泡重新計時 */
function hearAgain(): void {
  if (!word.value || !sentence.value) return
  clearTimeout(timer)
  // 答對句子題也會顯示句子：時間到要收掉整個考考你
  timer = window.setTimeout(quiz.value ? closeQuiz : hush, SENTENCE_MS)
  void speech.speak(word.value.ex)
}
/** 說一句中文 */
function say(): void {
  speech.stop()
  react(PET_LINES[lineAt++ % PET_LINES.length] ?? null, null, 2200)
}

// ── 寵物考考你 ──
const quiz = ref<Round | null>(null)
/** 有面板打開：寬螢幕時面板放右邊 */
const panelOpen = computed(
  () => !!(drawer.value || quiz.value || media.value || plotOpen.value !== null),
)
/** 答對了：泡泡換成「答對了」，寵物跳舞 */
const dancing = ref(false)
/** 剛剛說過、還沒考的字 */
let heard: Word[] = []
let quizTurn = true
/** 單字題和句子題輪流 */
let sentenceNext = false
/** 剛剛說過句子的字，句子題不馬上考它 */
let saidId: string | null = null
/** 這一題是句子題 */
const bySentence = ref(false)
/** 句子題選錯了：給看英文句子 */
const hint = ref(false)
const asking = computed<PetAsk | null>(() => {
  if (!quiz.value || dancing.value) return null
  const { en, ex } = quiz.value.answer
  return bySentence.value
    ? { kind: 'sentence', text: hint.value ? ex : null }
    : { kind: 'word', en }
})
const RIGHT: DialogLine = { text: '答對了！', zy: 'ㄉㄚˊ ㄉㄨㄟˋ ˙ㄌㄜ' }
function ask(): void {
  if (!quiz.value || dancing.value) return
  const { en, ex } = quiz.value.answer
  void speech.speak(bySentence.value ? ex : `Can you find ${en}?`)
}
/** 輪到出題就出一題；這次出不了題（字不夠、商店或包包開著）回傳 false */
function startQuiz(): boolean {
  const words = heard
  heard = []
  if (!quizTurn || drawer.value) {
    quizTurn = true
    return false
  }
  // 沒有適合的句子就先考單字，下次再考句子
  const bySent = sentenceNext ? buildSentenceQuiz(words, saidId) : null
  const round = bySent ?? buildPetQuiz(words)
  if (!round) return false
  bySentence.value = bySent !== null
  sentenceNext = bySent === null
  hint.value = false
  quizTurn = false
  react(null, null, 700)
  quiz.value = round
  ask()
  return true
}
// 從「今日任務」進來：點一下寵物就出題，答對 3 題為止（平常要先聽字、聽句子才輪到考）
const COME: DialogLine = { text: '點我！', zy: 'ㄉㄧㄢˇ ㄨㄛˇ' }
const TASK_DONE: DialogLine = { text: '任務完成！', zy: 'ㄖㄣˋ ㄨˋ ㄨㄢˊ ㄔㄥˊ' }
const onTask = ref(false)
onMounted(() => {
  onTask.value = route.query.quiz === '1' && !!pet.value && progress.today().quiz < QUIZ_GOAL
  if (onTask.value) saying.value = COME
})
function taskQuiz(): boolean {
  heard = [nextWord(), nextWord(), nextWord()].filter((w) => w !== null)
  quizTurn = true
  return startQuiz()
}

function onWrong(): void {
  hint.value = true
  ask()
}
function onCorrect(): void {
  if (!quiz.value) return
  const { answer } = quiz.value
  if (!dancing.value) progress.noteQuiz()
  dancing.value = true
  clearTimeout(timer)
  // 句子題：泡泡換成整句＋中文，多留一點時間看
  if (bySentence.value) {
    word.value = answer
    sentence.value = true
  }
  void speech.speak(`Yes! ${bySentence.value ? answer.ex : `${answer.en}!`}`)
  timer = window.setTimeout(closeQuiz, bySentence.value ? 5000 : 3000)
}
function closeQuiz(): void {
  clearTimeout(timer)
  speech.stop()
  quiz.value = null
  dancing.value = false
  hush()
  if (!onTask.value) return
  // 還沒答完：叫小孩再點一下（要點了才能出聲）
  onTask.value = progress.today().quiz < QUIZ_GOAL
  if (onTask.value) saying.value = COME
  else react(TASK_DONE, null, 2600)
}

function tapPet(): void {
  // 正在考試：點寵物是再聽一次題目
  if (quiz.value) return ask()
  // 看電視、聽音樂、選種子：只跳一下，不說話
  if (media.value || plotOpen.value !== null) return react(null, null, 700)
  if (onTask.value && !drawer.value && taskQuiz()) return
  const turn = taps++ % (WORDS_PER_LINE + 2)
  if (turn === WORDS_PER_LINE) {
    if (saySentence()) return
    taps++ // 這次沒有句子，直接換下一種
  }
  const w = turn < WORDS_PER_LINE ? nextWord() : null
  // 還沒過關、沒有學過的字：照舊說中文
  if (!w) {
    if (!startQuiz()) say()
    return
  }
  heard.push(w)
  react(null, w, 3200)
  // 要在點的當下就念：iPad 不讓網頁自己出聲
  void speech.speak(w.en)
}
onBeforeUnmount(() => {
  clearTimeout(timer)
  clearTimeout(feedTimer)
  clearTimeout(cheerTimer)
  speech.stop()
})
</script>

<template>
  <section class="screen pet-room bg-lav">
    <header class="hdr wine-bar">
      <button class="round-btn" aria-label="回地圖" @click="back">←</button>
      <span class="ttl">
        <template v-if="pet && kind">
          <ZhuyinText :text="pet.name" :zy="nameZy" /><ZhuyinText
            text="的小屋"
            zy="˙ㄉㄜ ㄒㄧㄠˇ ㄨ"
          />
        </template>
        <ZhuyinText v-else text="寵物小屋" zy="ㄔㄨㄥˇ ㄨˋ ㄒㄧㄠˇ ㄨ" />
      </span>
      <span class="stars-pill" :aria-label="`可以用的星星 ${progress.data.wallet} 顆`">
        <span aria-hidden="true">⭐</span><b>{{ progress.data.wallet }}</b>
      </span>
    </header>

    <PetHatch v-if="!pet || !kind" @done="onHatched" />

    <div v-else-if="look" class="body col room-col" :class="{ split: panelOpen }">
      <component
        :is="use3d ? PetRoom3D : PetRoomScene"
        :key="use3d ? '3d' : look.room"
        class="scene"
        :kind="kind"
        :look="look"
        :hop="hop"
        :saying="dancing && !sentence ? RIGHT : saying"
        :word="word"
        :asking="asking"
        :sentence="sentence"
        :dancing="dancing || singing || cheering"
        :on="airing ? media?.id : feeding ? 'pond' : null"
        :fixtures="fixtures"
        :movable="movable"
        @tap-pet="tapPet"
        @hear="hearAgain"
        @place="onPlace"
        @view="viewX = $event"
        @name="nameIt"
        @unsupported="use3d = false"
      />
      <div v-if="drawer" class="drawer side">
        <button
          class="round-btn close"
          type="button"
          :aria-label="drawer === 'shop' ? '關掉商店' : '關掉包包'"
          @click="closeDrawer"
        >
          ✕
        </button>
        <PetBag v-if="drawer === 'bag'" class="shop-panel" :at="at" />
        <PetShop v-else v-model:selected="selected" class="shop-panel" :at="at" />
      </div>
      <PetQuiz
        v-else-if="quiz"
        class="side"
        :round="quiz"
        @ask="ask"
        @wrong="onWrong"
        @correct="onCorrect"
        @close="closeQuiz"
      />
      <MediaPanel
        v-else-if="media"
        class="side"
        :key="media.id"
        :kind="media.kind"
        @playing="airing = $event"
        @say="mediaSay"
        @close="closeMedia"
      />
      <GardenPanel
        v-else-if="plotOpen !== null"
        class="side"
        :key="plotOpen"
        :plot="plotOpen === 'pond' ? null : plotOpen"
        @say="mediaSay"
        @planted="closeGarden"
        @feed="feed"
        @close="closeGarden"
      />
      <template v-else>
        <!-- 寵物說話時先藏起來，不要擋到泡泡 -->
        <button v-if="!saying && !word" class="invite-btn" type="button" @click="openInvite">
          <span aria-hidden="true">💌</span
          ><ZhuyinText text="邀請參觀" zy="ㄧㄠ ㄑㄧㄥˇ ㄘㄢ ㄍㄨㄢ" />
        </button>
        <button
          v-if="gift"
          class="gift-box"
          type="button"
          aria-label="你有禮物，點一下打開"
          @click="giftOpen = true"
        >
          <svg viewBox="0 0 100 104" aria-hidden="true">
            <ellipse cx="50" cy="98" rx="42" ry="5" fill="#2b1b5e" opacity=".16" />
            <rect x="12" y="44" width="76" height="52" rx="9" fill="#e85a68" />
            <rect x="12" y="44" width="76" height="16" fill="#3a2a4a" opacity=".12" />
            <rect x="42" y="44" width="16" height="52" fill="#f8d048" />
            <g class="lid">
              <path d="M50 28C36 4 14 6 18 20C21 30 38 31 50 28Z" fill="#f8d048" />
              <path d="M50 28C64 4 86 6 82 20C79 30 62 31 50 28Z" fill="#f8d048" />
              <path d="M46 26C36 14 26 13 26 19C27 25 38 27 46 26Z" fill="#e0a820" />
              <path d="M54 26C64 14 74 13 74 19C73 25 62 27 54 26Z" fill="#e0a820" />
              <rect x="6" y="28" width="88" height="20" rx="8" fill="#f27684" />
              <rect x="41" y="28" width="18" height="20" fill="#ffe078" />
              <rect x="12" y="31" width="24" height="5" rx="2.5" fill="#fff" opacity=".5" />
            </g>
          </svg>
          <span class="gift-tag"><ZhuyinText text="禮物" zy="ㄌㄧˇ ㄨˋ" /></span>
        </button>
        <div class="bottom">
          <div class="things">
            <button class="btn btn-secondary shop-btn" type="button" @click="openDrawer('bag')">
              <span aria-hidden="true">🎒</span><ZhuyinText text="包包" zy="ㄅㄠ ㄅㄠ" />
            </button>
            <button class="btn btn-primary shop-btn" type="button" @click="openDrawer('shop')">
              <span aria-hidden="true">🛍️</span><ZhuyinText text="商店" zy="ㄕㄤ ㄉㄧㄢˋ" />
            </button>
          </div>
          <RoomTabs :room="look.room" @enter="enter" />
        </div>
      </template>
    </div>
    <InviteCard v-if="pet && kind && inviting" :pet="pet" :kind="kind" @close="inviting = false" />
    <GiftCard v-if="gift && giftOpen" :gift="gift" @accept="acceptGift" />
  </section>
</template>

<style scoped>
.pet-room {
  padding-top: 0;
}
.hdr {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: calc(env(safe-area-inset-top) / var(--s, 1) + 12px) 14px 10px;
  z-index: 5;
}
.hdr .stars-pill {
  height: 44px;
  padding: 0 12px;
  font-size: 22px;
}
.hdr .round-btn {
  width: 56px;
  height: 56px;
  font-size: 26px;
}
.ttl {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 22px;
  text-align: center;
}
.body {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 22px 14px 12px;
}
.scene {
  flex: 1;
  min-height: 200px;
}
.invite-btn {
  position: absolute;
  top: 36px;
  left: 28px;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 50px;
  padding: 0 14px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  border: 3px solid var(--surface-hi);
  box-shadow: 0 0 0 3px var(--dialog-border);
  color: var(--text);
  font-size: 18px;
}
.gift-box {
  position: absolute;
  left: 26px;
  bottom: 172px;
  z-index: 4;
  width: 104px;
  animation: gift-shake 2.2s ease-in-out infinite;
  transform-origin: 50% 100%;
}
.gift-box svg {
  display: block;
  width: 100%;
  overflow: visible;
}
.gift-box .lid {
  animation: gift-lid 2.2s ease-in-out infinite;
}
.gift-tag {
  position: absolute;
  left: 50%;
  bottom: 100%;
  transform: translateX(-50%);
  padding: 0 14px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  border: 2px solid var(--surface-hi);
  box-shadow: 0 0 0 3px var(--dialog-border);
  font-size: 20px;
  white-space: nowrap;
}
@keyframes gift-shake {
  0%,
  50%,
  100% {
    transform: rotate(0);
  }
  58%,
  74% {
    transform: rotate(-7deg);
  }
  66%,
  82% {
    transform: rotate(7deg);
  }
}
@keyframes gift-lid {
  0%,
  55%,
  95%,
  100% {
    transform: translateY(0);
  }
  72% {
    transform: translateY(-7px);
  }
}
.drawer {
  position: relative;
  flex: none;
  height: 56%;
  display: flex;
  flex-direction: column;
  animation: drawer-up 0.28s var(--ease-pop);
}
.shop-panel {
  flex: 1;
  min-height: 0;
}
.close {
  position: absolute;
  top: -22px;
  right: 6px;
  z-index: 3;
  width: 48px;
  height: 48px;
  font-size: 22px;
}
.shop-btn {
  flex: 1;
  min-height: 60px;
  padding: 0 12px;
  gap: 6px;
  font-size: 22px;
}
.bottom {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.things {
  display: flex;
  gap: 10px;
  width: 100%;
  max-width: 420px;
}
@keyframes drawer-up {
  from {
    transform: translateY(40%);
    opacity: 0;
  }
}
/* 寬螢幕：面板放右邊，房間才不會被壓扁；手機還是上下排 */
@container (min-width: 800px) {
  .body.split {
    flex-direction: row;
    align-items: center;
    max-width: calc((100cqh - 130px) * 2.4 + 450px);
  }
  .body.split > .scene {
    align-self: stretch;
    min-width: 0;
  }
  .body.split > .side {
    flex: none;
    width: 430px;
    max-height: 100%;
  }
  .body.split > .drawer {
    height: 100%;
  }
  /* 電視的螢幕會撐滿面板，要給高度 */
  .body.split > .tv {
    height: 400px;
  }
}
/* 手機橫拿：高度不夠上下排，按鈕也放右邊 */
@container (min-width: 560px) and (max-height: 520px) {
  .body,
  .body.split {
    flex-direction: row;
    align-items: center;
    max-width: calc((100cqh - 112px) * 2.4 + 360px);
  }
  .body > .scene {
    align-self: stretch;
    min-width: 0;
    min-height: 0;
  }
  .body > .bottom {
    width: 345px;
  }
  .body.split > .side {
    flex: none;
    width: 340px;
    max-height: 100%;
  }
  .body.split > .drawer,
  .body.split > .tv {
    height: 100%;
  }
  .gift-box {
    bottom: 24px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .drawer,
  .gift-box,
  .gift-box .lid {
    animation: none;
  }
}
</style>
