<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getBook, getBooks } from '@/data/books'
import { gamesForUnit } from '@/games'
import { useProgressStore, unitStates } from '@/stores/progress'
import { useSessionStore } from '@/stores/session'
import { useParentStore } from '@/stores/parent'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import { MAP_LOOKS, themeOf } from '@/lib/mapThemes'
import { bossPoint, decorations, mapHeight, nodePoint, smoothPath } from '@/lib/mapLayout'
import BoboMascot from '@/components/BoboMascot.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'
import FullscreenButton from '@/components/FullscreenButton.vue'
import PetAvatar from '@/components/pet/PetAvatar.vue'
import { getItem, getOutfits, getPet } from '@/data/petRoom'
import { buildReviewUnit, dayKey, REVIEW_UNIT_ID, reviewCount as countReview } from '@/lib/review'
import { loadLastBackup, needsBackup } from '@/lib/backup'
import { stickerPages } from '@/lib/stickers'
import { newStickers as findNewStickers } from '@/lib/stickerSeen'
import { loadMapMode, saveMapMode, type MapMode } from '@/lib/mapPref'
import SettingsPanel from '@/components/SettingsPanel.vue'
import BossSpot from '@/components/boss/BossSpot.vue'
import { mapBosses } from '@/lib/boss'
import DailyPanel from '@/components/DailyPanel.vue'
import { boxReady, canClaim } from '@/lib/daily'
import type { TaskId } from '@/lib/progressStorage'

/** 3D 小島另外載入（three.js 比較大）；載入失敗或裝置不支援就用原本的平面地圖 */
const loadMap3D = () => import('@/components/map/Map3D.vue')
const Map3D = defineAsyncComponent({
  loader: loadMap3D,
  onError: (_err, _retry, fail) => {
    use3d.value = false
    fail()
  },
})
const use3d = ref(loadMapMode() === '3d')
/** 大人在設定裡換立體／平面；開不起來自動換成平面時不記住，下次再試 */
function setMapMode(mode: MapMode): void {
  use3d.value = mode === '3d'
  saveMapMode(mode)
}
const map3d = ref<{ focusOn: (i: number, smooth: boolean) => void } | null>(null)

const props = defineProps<{ bookId: string }>()
const route = useRoute()
const router = useRouter()
const progress = useProgressStore()
const session = useSessionStore()
const parent = useParentStore()
/** 家長模式：今天新關卡過到上限了（下一關顯示 🌙，明天再來） */
// 平板整晚停在地圖：每分鐘看一次日期，換日 🌙 就會自己拿掉
const todayKey = ref(dayKey())
const dayTimer = window.setInterval(() => (todayKey.value = dayKey()), 60_000)
const restToday = computed(() => !parent.canStartNew(todayKey.value))
const restHint = ref(false)
let restTimer = 0
const speech = useSpeech()

const book = computed(() => getBook(props.bookId))
/** 有兩本以上才需要換書 */
const manyBooks = getBooks().length > 1
const shortTitle = computed(() => book.value?.title.split(' ').at(-1) ?? '')
const units = computed(() => book.value?.units ?? [])
const states = computed(() =>
  book.value ? unitStates(book.value, progress.recordsOf(book.value.id)) : [],
)
/** 困難拼字挑戰全對過的關卡 */
const crowned = computed(() => {
  const recs = book.value ? progress.recordsOf(book.value.id) : {}
  return units.value.map((u) => recs[u.id]?.crown === true)
})
const currentIndex = computed(() => {
  const i = states.value.indexOf('current')
  return i >= 0 ? i : units.value.length - 1
})

// 孵過蛋：地圖上換成自己的寵物在冒險（點牠進小屋）；還沒孵蛋是啵啵
const myPet = computed(() => getPet(progress.data.pet?.kind))
const myHat = computed(() => {
  const it = getItem(progress.data.pet?.hat)
  return it?.category === 'hat' ? it : undefined
})
const myOutfits = computed(() => getOutfits(progress.data.pet?.outfits ?? []))
// 複習島：數字是今天要複習幾個字（答錯的＋排程到期的）。一次最多複習 REVIEW_SIZE 個，
// 數字也最多顯示這麼多，免得看到很大的數字有壓力（2026-12-23 使用者決定）
const reviewCount = computed(() =>
  book.value
    ? countReview(book.value, progress.recordsOf(book.value.id), progress.scheduleOf(book.value.id))
    : 0,
)
// 設定（音效、備份、還原）；超過 7 天沒備份，設定按鈕上有提醒
const settingsOpen = ref(false)
const backupDue = ref(needsBackup(loadLastBackup()))
function refreshBackup(): void {
  backupDue.value = needsBackup(loadLastBackup())
}
function openSettings(): void {
  sfx.pop()
  settingsOpen.value = true
}
const settingsBtn = ref<HTMLButtonElement | null>(null)
function closeSettings(): void {
  settingsOpen.value = false
  refreshBackup()
  progress.today()
  // 可能剛還原了紀錄：吉祥物和捲動位置跟著新的目前關卡
  mascotAt.value = currentIndex.value
  void nextTick(() => focus(currentIndex.value, false))
  settingsBtn.value?.focus()
}

/** 沒有要複習的字時，按鈕上方冒一個小提示 */
const reviewHint = ref(false)
let hintTimer = 0
async function goReview(ev?: Event): Promise<void> {
  const b = book.value
  const today = dayKey()
  const unit = b && buildReviewUnit(b, progress.recordsOf(b.id), progress.scheduleOf(b.id), today)
  if (!b) return
  session.reviewDay = today
  if (!unit) {
    sfx.lock()
    reviewHint.value = true
    clearTimeout(hintTimer)
    hintTimer = window.setTimeout(() => (reviewHint.value = false), 2600)
    return
  }
  sfx.pop()
  if (ev) burstFrom(ev.currentTarget as Element, 10)
  await speech.ready()
  const games = gamesForUnit(unit, { speechAvailable: speech.status.value === 'available' })
  session.start(
    b.id,
    unit.id,
    games.map((g) => g.id),
  )
  timers.push(
    window.setTimeout(
      () => router.push({ name: 'learn', params: { bookId: b.id, unitId: REVIEW_UNIT_ID } }),
      350,
    ),
  )
}

// 今日任務：進地圖、換日、還原備份時出今天的任務（computed 裡不能改資料）
const dailyOpen = ref(false)
watch(todayKey, () => progress.today(), { immediate: true })
const dailyDone = computed(() => progress.data.daily?.done.length ?? 0)
/** 有星星或寶箱可以拿 */
const dailyPrize = computed(() => {
  const d = progress.data.daily
  return !!d && (boxReady(d) || d.tasks.some((t) => canClaim(d, t)))
})
const dailyBtn = ref<HTMLButtonElement | null>(null)
function openDaily(): void {
  sfx.pop()
  todayKey.value = dayKey()
  progress.today()
  dailyOpen.value = true
}
function closeDaily(): void {
  dailyOpen.value = false
  dailyBtn.value?.focus()
}
/** 點還沒做的任務：直接帶去玩 */
function goTask(task: TaskId): void {
  dailyOpen.value = false
  if (task === 'quiz') {
    sfx.pop()
    void router.push({ name: 'pet', query: { quiz: '1' } })
    return
  }
  if (task === 'review' && reviewCount.value > 0) {
    void goReview()
    return
  }
  sfx.pop()
  // 這本書沒有要複習的字：拼字大挑戰也算。打開最近過的那一關讓小孩選
  const done = states.value.lastIndexOf('done')
  const current = states.value.indexOf('current')
  const at = task === 'play' && current >= 0 && parent.canStartNew() ? current : done
  // 這本書還沒過關，要複習的字在別本：去書架（那裡會標「待複習」）
  if (at < 0) return void router.push({ name: 'shelf' })
  focus(at, true)
  if (states.value[at] === 'done') choiceAt.value = at
  else void startUnit(at)
}

// 貼紙簿紅點：有還沒看過的貼紙（新拿到的、剛變閃亮的）；打開貼紙簿就消失
const newStickers = computed(() => {
  const b = book.value
  if (!b) return false
  const pages = stickerPages(
    b,
    progress.recordsOf(b.id),
    progress.scheduleOf(b.id),
    progress.shinyOf(b.id),
  )
  return findNewStickers(b.id, pages).size > 0
})
function goStickers(): void {
  sfx.pop()
  void router.push({ name: 'stickers', params: { bookId: props.bookId } })
}

function goShelf(): void {
  sfx.pop()
  void router.push({ name: 'shelf' })
}
function goPetRoom(): void {
  sfx.pop()
  void router.push({ name: 'pet' })
}

// 版面：寬度跟著容器
const scroller = ref<HTMLElement | null>(null)
const width = ref(400)
const height = computed(() => mapHeight(units.value.length))
const points = computed(() =>
  units.value.map((_, i) => nodePoint(i, width.value, units.value.length)),
)
const roadAll = computed(() => smoothPath(points.value))
const roadDone = computed(() =>
  smoothPath(points.value.slice(0, Math.max(currentIndex.value + 1, 1))),
)
/** 每本書的地圖主題不一樣 */
const theme = computed(() => themeOf(book.value))
const look = computed(() => MAP_LOOKS[theme.value])
const bosses = computed(() =>
  book.value
    ? mapBosses(book.value, progress.recordsOf(book.value.id), progress.data.bosses[book.value.id])
    : [],
)
const bossPoints = computed(() =>
  bosses.value.map((b) => bossPoint(b.after, width.value, units.value.length)),
)
/** 魔王站的地方不放裝飾 */
const decos = computed(() =>
  decorations(height.value, look.value.decos).filter(
    (d) =>
      !bossPoints.value.some(
        (p) => Math.abs(p.y - d.top - 20) < 80 && p.x < width.value / 2 === d.leftPct < 50,
      ),
  ),
)
function goBoss(rank: number, ev: Event): void {
  sfx.pop()
  burstFrom(ev.currentTarget as Element | null, 10)
  void router.push({ name: 'boss', params: { bookId: props.bookId, n: String(rank + 1) } })
}

// 吉祥物位置；剛過關時從上一關走過來
const walkFrom = Number(route.query.walk)
const willWalk =
  route.query.walk !== undefined &&
  Number.isInteger(walkFrom) &&
  walkFrom >= 0 &&
  walkFrom < currentIndex.value
const mascotAt = ref(willWalk ? walkFrom : currentIndex.value)
const walking = ref(false)
const popIndex = ref(-1)
const mascotPos = computed(() => {
  const p = points.value[mascotAt.value] ?? { x: 0, y: 0 }
  // 站在下一關的反方向，才不會擋住下一關
  const next = points.value[mascotAt.value + 1]
  let standRight = next ? next.x < p.x : p.x < width.value / 2
  // 角色寬度：寵物 96、啵啵 90；靠邊那側放不下就站另一側，最後再夾在畫面裡
  const w = myPet.value ? 96 : 90
  const rightX = p.x + 52
  const leftX = p.x - 52 - w
  if (standRight && rightX + w > width.value - 4) standRight = false
  else if (!standRight && leftX < 4) standRight = true
  const left = Math.min(width.value - w - 4, Math.max(4, standRight ? rightX : leftX))
  return { left, top: p.y - 80, flip: standRight }
})

function focus(i: number, smooth: boolean): void {
  if (use3d.value) {
    map3d.value?.focusOn(i, smooth)
    return
  }
  const el = scroller.value
  const p = points.value[i]
  if (!el || !p) return
  el.scrollTo({ top: p.y - el.clientHeight / 2, behavior: smooth ? 'smooth' : 'auto' })
}

let ro: ResizeObserver | null = null
const timers: number[] = []
let alive = true
// 平面地圖出現時才量寬度（可能是 3D 開不起來才換過來的）
watch(scroller, (el) => {
  ro?.disconnect()
  if (!el) return
  width.value = el.clientWidth
  ro = new ResizeObserver(() => (width.value = el.clientWidth))
  ro.observe(el)
  void nextTick(() => focus(mascotAt.value, false))
})
onMounted(async () => {
  if (!book.value) {
    void router.replace('/')
    return
  }
  await nextTick()
  if (willWalk) {
    // 等小島載好再走，才看得到寵物跳過去（最多等 4 秒）
    if (use3d.value) {
      await Promise.race([
        loadMap3D().catch(() => undefined),
        new Promise((done) => timers.push(window.setTimeout(done, 4000))),
      ])
      if (!alive) return
    }
    focus(walkFrom, false)
    timers.push(
      window.setTimeout(() => {
        walking.value = true
        mascotAt.value = currentIndex.value
        focus(currentIndex.value, true)
        sfx.tap()
      }, 900),
      window.setTimeout(() => {
        walking.value = false
        popIndex.value = currentIndex.value
        sfx.ok()
        burstFrom(document.querySelector('.node.current'), 14)
        router.replace({ query: {} })
      }, 2700),
    )
  } else {
    focus(currentIndex.value, false)
  }
})
onBeforeUnmount(() => {
  alive = false
  clearTimeout(hintTimer)
  clearTimeout(restTimer)
  clearInterval(dayTimer)
  ro?.disconnect()
  timers.forEach((t) => clearTimeout(t))
})

const shaking = ref(-1)
async function tapNode(i: number, ev: Event): Promise<void> {
  const unit = units.value[i]
  const b = book.value
  if (!unit || !b) return
  if (states.value[i] === 'locked') {
    sfx.lock()
    shaking.value = -1
    await nextTick()
    shaking.value = i
    return
  }
  if (states.value[i] === 'current' && !parent.canStartNew()) {
    sfx.lock()
    restHint.value = true
    clearTimeout(restTimer)
    restTimer = window.setTimeout(() => (restHint.value = false), 3200)
    return
  }
  sfx.pop()
  burstFrom(ev.currentTarget as Element, 10)
  // 過關的格子：問要再玩一次、拼字大挑戰還是翻牌配對
  if (states.value[i] === 'done') {
    choiceFrom = ev.currentTarget as HTMLElement
    choiceAt.value = i
    void nextTick(() => choiceEl.value?.querySelector<HTMLElement>('.choice-btn')?.focus())
    return
  }
  await startUnit(i)
}

/** 過關格子跳出的選單：第幾關（-1 是沒打開） */
const choiceAt = ref(-1)
const choiceUnit = computed(() => units.value[choiceAt.value])
const pairedAt = computed(
  () => !!book.value && !!progress.recordsOf(book.value.id)[choiceUnit.value?.id ?? '']?.paired,
)
const choiceEl = ref<HTMLElement | null>(null)
/** 關掉選單時焦點回到點的那一格 */
let choiceFrom: HTMLElement | null = null
function closeChoice(): void {
  choiceAt.value = -1
}
function cancelChoice(): void {
  closeChoice()
  choiceFrom?.focus()
}
async function replay(): Promise<void> {
  const i = choiceAt.value
  sfx.pop()
  closeChoice()
  await startUnit(i)
}
function goExtra(name: 'challenge' | 'pairs'): void {
  const u = choiceUnit.value
  const b = book.value
  if (!u || !b) return
  sfx.pop()
  closeChoice()
  void router.push({ name, params: { bookId: b.id, unitId: u.id } })
}

async function startUnit(i: number): Promise<void> {
  const unit = units.value[i]
  const b = book.value
  if (!unit || !b) return
  await speech.ready()
  const games = gamesForUnit(unit, { speechAvailable: speech.status.value === 'available' })
  session.start(
    b.id,
    unit.id,
    games.map((g) => g.id),
  )
  timers.push(
    window.setTimeout(
      () => router.push({ name: 'learn', params: { bookId: b.id, unitId: unit.id } }),
      350,
    ),
  )
}
</script>

<template>
  <section v-if="book" class="screen map bg-lav">
    <header class="hdr wine-bar">
      <span class="hdr-title"
        ><ZhuyinText text="單字冒險島" zy="ㄉㄢ ㄗˋ ㄇㄠˋ ㄒㄧㄢˇ ㄉㄠˇ"
      /></span>
      <!-- 跟寵物小屋一樣顯示「可以用的星星」，換畫面數字才不會跳（2026-12-23 使用者決定） -->
      <span class="stars-pill" :aria-label="`可以用的星星 ${progress.data.wallet} 顆`">
        <span aria-hidden="true">⭐</span><b>{{ progress.data.wallet }}</b>
      </span>
    </header>

    <div class="violet-bar viol">
      <!-- 書名就是換書的按鈕；只放編號，手機上才放得下 -->
      <button
        v-if="manyBooks"
        class="book-btn"
        :aria-label="`${book.title}，換一本書`"
        @click="goShelf"
      >
        <span aria-hidden="true">{{ book.cover }}</span> {{ shortTitle }}
        <span class="caret" aria-hidden="true">▾</span>
      </button>
      <span v-else class="ttl"
        ><span aria-hidden="true">{{ book.cover }}</span> {{ book.title }}</span
      >
      <span v-if="manyBooks" class="gap" />
      <button class="round-btn" aria-label="寵物小屋" @click="goPetRoom">🏠</button>
      <FullscreenButton />
      <button
        ref="settingsBtn"
        class="round-btn settings-btn"
        :aria-label="backupDue ? '設定，該備份紀錄了' : '設定'"
        @click="openSettings"
      >
        ⚙️<b v-if="backupDue" class="dot" aria-hidden="true">!</b>
      </button>
    </div>
    <SettingsPanel
      v-if="settingsOpen"
      :map-mode="use3d ? '3d' : 'flat'"
      @close="closeSettings"
      @backed-up="refreshBackup"
      @map-mode="setMapMode"
    />

    <!-- 複習島：一直浮在地圖左下角；數字是還要複習幾個字，沒有字時點了會提示 -->
    <button
      class="review-btn"
      :aria-label="
        reviewCount > 0 ? `複習島，還有 ${reviewCount} 個字要複習` : '複習島，還沒有要複習的字'
      "
      @click="goReview"
    >
      <span class="isle" aria-hidden="true">🏝️</span>
      <ZhuyinText text="複習島" zy="ㄈㄨˋ ㄒㄧˊ ㄉㄠˇ" />
      <b v-if="reviewCount > 0" class="count" aria-hidden="true">{{ reviewCount }}</b>
    </button>
    <!-- 今日任務：在貼紙簿上面，只放圖示才不會蓋到關卡；有星星可以拿時亮紅點 -->
    <button
      v-if="progress.data.daily"
      ref="dailyBtn"
      class="review-btn daily-btn"
      :aria-label="`今日任務，做完 ${dailyDone} 件，一共 ${progress.data.daily.tasks.length} 件${dailyPrize ? '，有星星可以拿' : ''}`"
      @click="openDaily"
    >
      <span class="isle" aria-hidden="true">📅</span>
      <b class="tally" aria-hidden="true">{{ dailyDone }}/{{ progress.data.daily.tasks.length }}</b>
      <i v-if="dailyPrize" class="new-dot" aria-hidden="true" />
    </button>
    <DailyPanel v-if="dailyOpen" @close="closeDaily" @go="goTask" />
    <!-- 貼紙簿：浮在地圖右下角；只放圖示，手機上才不會蓋到複習島 -->
    <button
      class="review-btn sticker-btn"
      :aria-label="newStickers ? '貼紙簿，有新貼紙' : '貼紙簿'"
      @click="goStickers"
    >
      <span class="isle" aria-hidden="true">📔</span>
      <i v-if="newStickers" class="new-dot" aria-hidden="true" />
    </button>
    <Transition name="hint">
      <p v-if="restHint" class="review-hint rest-hint" role="status">
        <span class="line"
          ><span aria-hidden="true">🌙 </span
          ><ZhuyinText
            text="今天的冒險完成了，"
            zy="ㄐㄧㄣ ㄊㄧㄢ ˙ㄉㄜ ㄇㄠˋ ㄒㄧㄢˇ ㄨㄢˊ ㄔㄥˊ ˙ㄌㄜ"
        /></span>
        <span class="line"><ZhuyinText text="明天再來！" zy="ㄇㄧㄥˊ ㄊㄧㄢ ㄗㄞˋ ㄌㄞˊ" /></span>
      </p>
    </Transition>
    <Transition name="hint">
      <p v-if="reviewHint" class="review-hint" role="status">
        <ZhuyinText text="還沒有要複習的字" zy="ㄏㄞˊ ㄇㄟˊ ㄧㄡˇ ㄧㄠˋ ㄈㄨˋ ㄒㄧˊ ˙ㄉㄜ ㄗˋ" />
      </p>
    </Transition>

    <!-- 過關的格子：再玩一次、拼字大挑戰（全部拼對多拿 1 顆星）、翻牌配對（第一次多拿 1 顆星） -->
    <Transition name="hint">
      <div
        v-if="choiceUnit"
        class="choice-mask"
        @click.self="cancelChoice"
        @keydown.esc="cancelChoice"
      >
        <div
          ref="choiceEl"
          class="choice card-frame"
          role="dialog"
          aria-modal="true"
          :aria-label="`第 ${choiceUnit.label} 關`"
        >
          <div class="wine-bar choice-title">
            {{ choiceUnit.label }}
            <span aria-hidden="true">⭐⭐⭐<template v-if="crowned[choiceAt]">👑</template></span>
          </div>
          <div class="choice-btns">
            <button class="btn choice-btn" @click="replay">
              <span aria-hidden="true">🔁</span>
              <ZhuyinText text="再玩一次" zy="ㄗㄞˋ ㄨㄢˊ ㄧˊ ㄘˋ" />
            </button>
            <button class="btn btn-primary choice-btn" @click="goExtra('challenge')">
              <span aria-hidden="true">🔥</span>
              <ZhuyinText text="拼字大挑戰" zy="ㄆㄧㄣ ㄗˋ ㄉㄚˋ ㄊㄧㄠˇ ㄓㄢˋ" />
              <b v-if="!crowned[choiceAt]" class="plus1" aria-label="多拿 1 顆星">⭐+1</b>
            </button>
            <button class="btn choice-btn" @click="goExtra('pairs')">
              <span aria-hidden="true">🃏</span>
              <ZhuyinText text="翻牌配對" zy="ㄈㄢ ㄆㄞˊ ㄆㄟˋ ㄉㄨㄟˋ" />
              <b v-if="!pairedAt" class="plus1" aria-label="多拿 1 顆星">⭐+1</b>
            </button>
          </div>
          <button class="round-btn choice-close" aria-label="關掉" @click="cancelChoice">✕</button>
        </div>
      </div>
    </Transition>

    <Map3D
      v-if="use3d"
      :key="book.id"
      ref="map3d"
      :theme="theme"
      :units="units"
      :states="states"
      :crowned="crowned"
      :mascot-at="mascotAt"
      :walking="walking"
      :shaking="shaking"
      :pop-index="popIndex"
      :rest="restToday"
      :bosses="bosses"
      @tap="tapNode"
      @boss="goBoss"
      @unsupported="use3d = false"
    >
      <button
        v-if="myPet"
        class="map-pet"
        :class="{ walking }"
        :aria-label="`${progress.data.pet?.name || '寵物'}，去寵物小屋`"
        @click="goPetRoom"
      >
        <span class="pet-body">
          <PetAvatar :pet="myPet" :hat="myHat" :outfits="myOutfits" />
        </span>
      </button>
      <BoboMascot v-else :mood="walking ? 'walk' : 'idle'" />
    </Map3D>
    <div
      v-else
      ref="scroller"
      class="scroll"
      :style="{
        '--ground': look.ground,
        '--fade': look.fade,
        '--road': look.road,
        '--dash': look.dash,
      }"
    >
      <div class="inner" :style="{ height: `${height}px` }">
        <svg class="road" :width="width" :height="height" aria-hidden="true">
          <path :d="roadAll" class="road-edge" />
          <path :d="roadAll" class="road-base" />
          <path :d="roadAll" class="road-dash" />
          <path :d="roadDone" class="road-done" />
        </svg>

        <span
          v-for="(d, k) in decos"
          :key="`d${k}`"
          class="decor"
          :style="{ left: `${d.leftPct}%`, top: `${d.top}px`, animationDelay: `${d.delay}s` }"
          aria-hidden="true"
          >{{ d.char }}</span
        >
        <span
          v-for="k in 4"
          :key="`c${k}`"
          class="cloud no-motion-hide"
          :style="{ top: `${80 + (k - 1) * 430}px`, animationDelay: `${-k * 5}s` }"
          aria-hidden="true"
          >{{ look.cloud }}</span
        >

        <button
          v-for="(u, i) in units"
          :key="u.id"
          class="node"
          :class="[
            states[i],
            {
              pop: popIndex === i,
              shake: shaking === i,
              rest: states[i] === 'current' && restToday,
            },
          ]"
          :style="{ left: `${points[i]?.x}px`, top: `${points[i]?.y}px` }"
          :aria-label="`第 ${u.label} 關${states[i] === 'locked' ? '，還沒打開' : ''}${crowned[i] ? '，拿到皇冠' : ''}`"
          @click="tapNode(i, $event)"
          @animationend="shaking === i && (shaking = -1)"
        >
          <template v-if="states[i] === 'locked'">
            <span aria-hidden="true">🔒</span><span class="lock-label">{{ u.label }}</span>
          </template>
          <template v-else>
            {{ u.label }}
            <span v-if="states[i] === 'current' && restToday" class="moon" aria-hidden="true"
              >🌙</span
            >
            <template v-if="states[i] === 'done'">
              <span class="chk" aria-hidden="true">✓</span>
              <span class="badge" aria-hidden="true"
                >⭐⭐⭐<template v-if="crowned[i]">👑</template></span
              >
            </template>
          </template>
        </button>

        <BossSpot
          v-for="(b, k) in bosses"
          :key="`boss-${b.rank}`"
          class="flat-boss"
          :theme="theme"
          :rank="b.rank"
          :beaten="b.beaten"
          :style="{ left: `${bossPoints[k]!.x}px`, top: `${bossPoints[k]!.y}px` }"
          @click="goBoss(b.rank, $event)"
        />
        <button
          v-if="myPet"
          class="map-mascot map-pet"
          :class="{ walking }"
          :style="{ left: `${mascotPos.left}px`, top: `${mascotPos.top}px` }"
          :aria-label="`${progress.data.pet?.name || '寵物'}，去寵物小屋`"
          @click="goPetRoom"
        >
          <span class="pet-body" :class="{ flip: mascotPos.flip }">
            <PetAvatar :pet="myPet" :hat="myHat" :outfits="myOutfits" />
          </span>
        </button>
        <BoboMascot
          v-else
          class="map-mascot"
          :mood="walking ? 'walk' : 'idle'"
          :flip="mascotPos.flip"
          :style="{ left: `${mascotPos.left}px`, top: `${mascotPos.top}px` }"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.map {
  padding-top: 0;
  /* 地圖一路鋪到最底，Home 橫條的留白改留在地圖捲動區裡 */
  padding-bottom: 0;
}
.hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: calc(env(safe-area-inset-top) / var(--s, 1) + 14px) 18px 12px;
  font-size: clamp(20px, 5.4cqw, 26px);
  white-space: nowrap;
  z-index: 11;
}
.hdr .stars-pill {
  flex: none;
}
.viol {
  gap: 6px;
  margin: 22px 16px 0;
  padding: 0 8px 0 22px;
  z-index: 10;
}
.review-btn {
  position: absolute;
  left: 14px;
  bottom: calc(env(safe-area-inset-bottom) / var(--s, 1) + 18px);
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 68px;
  padding: 0 14px 0 10px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow:
    0 0 0 4px var(--menu-violet-deep),
    0 6px 0 4px rgba(0, 0, 0, 0.12);
  font-size: 24px;
  color: var(--text);
  transition: transform 0.15s var(--ease-pop);
}
/* 今日任務：黃色圓鈕，下緣掛著做了幾件 */
.daily-btn {
  left: auto;
  right: 18px;
  bottom: calc(env(safe-area-inset-bottom) / var(--s, 1) + 112px);
  width: 64px;
  min-height: 64px;
  padding: 0 0 8px;
  justify-content: center;
  background: var(--sun);
}
.daily-btn .isle {
  font-size: 30px;
}
.tally {
  position: absolute;
  left: 50%;
  bottom: -9px;
  transform: translateX(-50%);
  padding: 0 9px;
  border-radius: var(--radius-pill);
  background: var(--menu-violet-deep);
  color: #fff;
  font-size: 15px;
  line-height: 22px;
}
.sticker-btn {
  left: auto;
  right: 14px;
  width: 72px;
  min-height: 72px;
  padding: 0;
  justify-content: center;
}
.new-dot {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #e5383b;
  box-shadow: 0 0 0 3px var(--surface);
}
.review-btn:active {
  transform: translateY(3px);
}
.settings-btn {
  position: relative;
}
/* 該備份了：白底紅框的驚嘆號（不只靠顏色） */
.settings-btn .dot {
  position: absolute;
  top: -4px;
  right: -4px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--surface);
  box-shadow: 0 0 0 3px var(--wine);
  color: var(--wine);
  font-size: 17px;
  font-weight: 800;
  line-height: 24px;
  text-align: center;
}
.choice-mask {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(88, 88, 88, 0.35);
}
.choice {
  position: relative;
  width: 100%;
  max-width: 340px;
}
.choice-title {
  font-size: 26px;
  text-align: center;
}
.choice-btns {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 18px 20px;
}
.choice-btn {
  display: flex;
  width: 100%;
  min-height: 64px;
  padding: 0 12px;
  gap: 6px;
  font-size: min(24px, 5.3cqw);
  --zy-size: 0.45em;
}
.choice-btn:not(.btn-primary) {
  background: var(--surface-hi);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.1);
}
.plus1 {
  padding: 0 8px;
  border-radius: var(--radius-pill);
  background: var(--surface-hi);
  color: var(--text);
  font-size: 16px;
}
.choice-close {
  position: absolute;
  top: -18px;
  right: -12px;
}
.rest-hint {
  right: 14px;
  padding: 8px 18px;
  border-radius: 24px;
  text-align: center;
}
.rest-hint .line {
  display: block;
}
/* 今天到上限：下一關掛一個深藍圓底的月亮 */
.moon {
  position: absolute;
  z-index: 1;
  top: -20px;
  right: -20px;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #3b3f7a;
  box-shadow: 0 0 0 3px var(--surface-hi);
  font-size: 26px;
  line-height: 1;
}
.review-hint {
  position: absolute;
  left: 14px;
  bottom: calc(env(safe-area-inset-bottom) / var(--s, 1) + 100px);
  z-index: 21;
  margin: 0;
  padding: 6px 18px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: 0 0 0 4px var(--menu-violet-deep);
  font-size: 22px;
  color: var(--text);
  white-space: nowrap;
}
.hint-enter-active,
.hint-leave-active {
  transition:
    opacity 0.25s,
    transform 0.25s var(--ease-pop);
}
.hint-enter-from,
.hint-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
@media (prefers-reduced-motion: reduce) {
  .hint-enter-active,
  .hint-leave-active {
    transition: none;
  }
}
.review-btn .isle {
  font-size: 34px;
  line-height: 1;
}
/* 還要複習幾個字：紫底白字 */
.review-btn .count {
  min-width: 34px;
  height: 34px;
  padding: 0 8px;
  border-radius: var(--radius-pill);
  background: var(--menu-violet-deep);
  color: #fff;
  font-size: 20px;
  font-weight: 800;
  line-height: 34px;
  text-align: center;
}
.gap {
  flex: 1;
}
.book-btn {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 14px 0 10px;
  margin-left: -12px;
  border-radius: var(--radius-pill);
  background: var(--menu-tab);
  color: #fff;
  font-size: 22px;
  font-weight: 800;
  white-space: nowrap;
}
.caret {
  font-size: 18px;
}
/* 很窄的手機：複習島的數字不要被貼紙簿蓋住 */
@container (max-width: 340px) {
  .review-btn {
    padding-right: 8px;
    gap: 4px;
    font-size: 19px;
  }
}
@container (max-width: 420px) {
  .hdr {
    padding-inline: 14px;
    gap: 8px;
  }
  .hdr-title {
    font-size: 18px;
  }
  .viol {
    margin-inline: 10px;
  }
  .viol .round-btn {
    width: 54px;
    height: 54px;
    font-size: 26px;
  }
}
.viol .ttl {
  text-align: left;
  font-size: 20px;
  font-weight: 800;
  overflow: hidden;
  text-overflow: ellipsis;
}
.scroll {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
  margin-top: 12px;
  padding-bottom: calc(env(safe-area-inset-bottom) / var(--s, 1) + 16px);
  background: var(--ground);
}
.inner {
  position: relative;
  width: 100%;
  background:
    radial-gradient(rgba(255, 255, 255, 0.18) 4px, transparent 4.5px) 0 0 / 34px 34px,
    radial-gradient(rgba(255, 255, 255, 0.18) 4px, transparent 4.5px) 17px 17px / 34px 34px,
    linear-gradient(to top, var(--ground) 0, var(--fade));
}
.road {
  position: absolute;
  inset: 0;
  pointer-events: none;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.road-edge {
  stroke: var(--surface-hi);
  stroke-opacity: 0.8;
  stroke-width: 40;
}
.road-base {
  stroke: var(--road);
  stroke-width: 30;
}
.road-dash {
  stroke: var(--dash);
  stroke-width: 5;
  stroke-dasharray: 2 14;
}
.road-done {
  stroke: var(--sun);
  stroke-width: 12;
}
.decor {
  position: absolute;
  font-size: 38px;
  animation: sway 3s ease-in-out infinite;
  transform-origin: 50% 100%;
  pointer-events: none;
}
.cloud {
  position: absolute;
  font-size: 64px;
  opacity: 0.9;
  animation: drift 18s linear infinite;
  pointer-events: none;
}
@keyframes sway {
  0%,
  100% {
    transform: rotate(-6deg);
  }
  50% {
    transform: rotate(6deg);
  }
}
@keyframes drift {
  from {
    transform: translateX(-120px);
  }
  to {
    transform: translateX(620px);
  }
}
/* 關卡：灰白圓角方塊；現在這關是 sun 黃 + 白框 + 橘框，鎖住的是灰框 */
.node {
  position: absolute;
  width: 76px;
  height: 76px;
  margin: -38px 0 0 -38px;
  border-radius: var(--radius-card);
  background: var(--surface-2);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.1);
  color: var(--text);
  font-size: 34px;
  font-weight: 800;
  display: grid;
  place-items: center;
  z-index: 3;
}
.node.done .chk {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--leaf);
  color: var(--text);
  font-size: 18px;
  line-height: 30px;
  text-align: center;
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.12);
}
.node.current {
  background: var(--sun);
  box-shadow:
    0 0 0 6px var(--surface-hi),
    0 0 0 9px var(--tooltip-border);
  width: 92px;
  height: 92px;
  margin: -46px 0 0 -46px;
  border-radius: 28px;
  font-size: 44px;
  animation: pulse 1.2s ease-in-out infinite;
  z-index: 6;
}
.node.current::before {
  content: '';
  position: absolute;
  inset: -16px;
  border-radius: 40px;
  border: 4px solid var(--surface-hi);
  opacity: 0.8;
  animation: ring 1.2s ease-out infinite;
}
.node.locked {
  background: var(--surface-2);
  box-shadow: inset 0 0 0 3px var(--line);
  font-size: 28px;
}
.node.pop {
  animation: unlock-pop 0.9s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.node.shake {
  animation: shake 0.45s;
}
.badge {
  position: absolute;
  bottom: -20px;
  font-size: 18px;
  letter-spacing: -2px;
  white-space: nowrap;
}
.lock-label {
  position: absolute;
  bottom: -30px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  font-size: 18px;
  line-height: 1.4;
  color: var(--text);
}
.flat-boss {
  position: absolute;
  z-index: 5;
  width: 88px;
  height: 94px;
  margin: -47px 0 0 -44px;
}
.map-mascot {
  position: absolute;
  z-index: 4;
  transition:
    left 1.6s ease-in-out,
    top 1.6s ease-in-out;
  pointer-events: none;
}
.map-pet {
  width: 96px;
  height: 102px;
  pointer-events: auto;
}
.pet-body {
  display: block;
  width: 100%;
  height: 100%;
  transform-origin: 50% 100%;
}
.pet-body :deep(.pet) {
  width: 100%;
  height: 100%;
}
.pet-body.flip {
  transform: scaleX(-1);
}
.map-pet.walking .pet-body {
  animation: pet-waddle 0.45s ease-in-out infinite alternate;
}
.map-pet.walking .pet-body.flip {
  animation-name: pet-waddle-flip;
}
@keyframes pet-waddle {
  from {
    transform: rotate(-5deg);
  }
  to {
    transform: rotate(5deg) translateY(-4px);
  }
}
@keyframes pet-waddle-flip {
  from {
    transform: scaleX(-1) rotate(-5deg);
  }
  to {
    transform: scaleX(-1) rotate(5deg) translateY(-4px);
  }
}
@keyframes ring {
  from {
    transform: scale(0.9);
    opacity: 0.9;
  }
  to {
    transform: scale(1.2);
    opacity: 0;
  }
}
@keyframes unlock-pop {
  0% {
    transform: scale(0.4) rotate(-30deg);
  }
  60% {
    transform: scale(1.3) rotate(10deg);
  }
  100% {
    transform: scale(1);
  }
}
</style>
