<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getBook } from '@/data/books'
import { useProgressStore } from '@/stores/progress'
import { useSpeech } from '@/composables/useSpeech'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import { countStickers, SHINY_STEPS, startPage, stickerPages, type Sticker } from '@/lib/stickers'
import { markSeen, newStickers } from '@/lib/stickerSeen'
import WordSticker from '@/components/WordSticker.vue'
import ZhuyinText from '@/components/ZhuyinText.vue'

const props = defineProps<{ bookId: string }>()
const router = useRouter()
const progress = useProgressStore()
const speech = useSpeech()

const book = computed(() => getBook(props.bookId))
const pages = computed(() =>
  book.value
    ? stickerPages(
        book.value,
        progress.recordsOf(book.value.id),
        progress.scheduleOf(book.value.id),
        progress.shinyOf(book.value.id),
      )
    : [],
)
const total = computed(() => countStickers(pages.value))
/** 上次打開之後才拿到、或才變閃亮的貼紙：標 NEW，點過就拿掉 */
const fresh = reactive(book.value ? newStickers(book.value.id, pages.value) : new Set<string>())
const freshPages = pages.value.map((p) => p.stickers.some((s) => fresh.has(s.word.id)))
/** 先翻到最後一頁有新貼紙的；沒有新的就翻到最後拿到的那頁 */
const at = ref(freshPages.includes(true) ? freshPages.lastIndexOf(true) : startPage(pages.value))
/** 這次翻過的頁 */
const visited = reactive(new Set([at.value]))
/** 前面／後面還有沒翻到的新貼紙：箭頭亮紅點 */
const moreBefore = computed(() => freshPages.some((on, i) => on && i < at.value && !visited.has(i)))
const moreAfter = computed(() => freshPages.some((on, i) => on && i > at.value && !visited.has(i)))
const page = computed(() => pages.value[at.value])
/** 翻頁方向，決定新的一頁從哪邊滑進來 */
const dir = ref<'next' | 'prev'>('next')

function turn(step: 1 | -1): void {
  const to = at.value + step
  if (!pages.value[to]) return
  sfx.tap()
  hint.value = false
  dir.value = step > 0 ? 'next' : 'prev'
  at.value = to
  visited.add(to)
}

// ── 點貼紙：放大並念英文；還沒拿到的提示要過關 ──
const open = ref<Sticker | null>(null)
const closeBtn = ref<HTMLButtonElement>()
let openFrom: HTMLElement | null = null
const hint = ref(false)
let hintTimer = 0

function tap(s: Sticker, ev: Event): void {
  if (!s.got) {
    sfx.lock()
    hint.value = true
    clearTimeout(hintTimer)
    hintTimer = window.setTimeout(() => (hint.value = false), 2600)
    return
  }
  sfx.pop()
  hint.value = false
  openFrom = ev.currentTarget as HTMLElement
  open.value = s
  fresh.delete(s.word.id)
  if (s.shiny) burstFrom(openFrom, 12)
  // 在點的當下就念：iPad 不讓網頁自己出聲
  void speech.speak(s.word.en)
  void nextTick(() => closeBtn.value?.focus({ preventScroll: true }))
}
function close(): void {
  speech.stop()
  open.value = null
  void nextTick(() => openFrom?.focus({ preventScroll: true }))
}

function back(): void {
  sfx.pop()
  void router.push({ name: 'map', params: { bookId: props.bookId } })
}
onMounted(() => {
  if (!book.value) void router.replace('/')
  // 打開就算看過了，地圖上的紅點會消失
  else markSeen(book.value.id, pages.value)
})
onBeforeUnmount(() => {
  clearTimeout(hintTimer)
  speech.stop()
})
</script>

<template>
  <section v-if="book && page" class="screen stickers bg-lav">
    <header class="hdr wine-bar" :inert="!!open">
      <button class="round-btn" aria-label="回地圖" @click="back">←</button>
      <span class="ttl"><ZhuyinText text="貼紙簿" zy="ㄊㄧㄝ ㄓˇ ㄅㄨˋ" /></span>
      <span class="stars-pill" :aria-label="`有 ${total.got} 張貼紙，全部 ${total.total} 張`">
        <b>{{ total.got }}</b
        ><small>/ {{ total.total }}</small>
      </span>
    </header>

    <div class="body col" :inert="!!open">
      <Transition :name="dir" mode="out-in">
        <div :key="page.unitId" class="page card-frame">
          <h2 class="tab" :aria-label="`第 ${page.label} 關`">
            <ZhuyinText text="第" zy="ㄉㄧˋ" /><b>{{ page.label }}</b
            ><ZhuyinText text="關" zy="ㄍㄨㄢ" />
          </h2>
          <ul class="grid">
            <li v-for="s in page.stickers" :key="s.word.id">
              <button
                class="slot"
                :class="{ empty: !s.got }"
                :aria-label="
                  s.got
                    ? `${s.word.en}${s.shiny ? '，閃亮貼紙' : ''}${fresh.has(s.word.id) ? '，新的' : ''}`
                    : '還沒拿到的貼紙'
                "
                @click="tap(s, $event)"
              >
                <span v-if="s.got" class="art">
                  <WordSticker :word="s.word" :shiny="s.shiny" />
                  <b v-if="fresh.has(s.word.id)" class="new" lang="en" aria-hidden="true">NEW</b>
                </span>
                <span v-else class="art hole" aria-hidden="true">?</span>
                <span class="en" lang="en" aria-hidden="true">{{ s.got ? s.word.en : '' }}</span>
              </button>
            </li>
          </ul>
        </div>
      </Transition>

      <Transition name="hint">
        <p v-if="hint" class="hint" role="status">
          <ZhuyinText text="過關就有貼紙！" zy="ㄍㄨㄛˋ ㄍㄨㄢ ㄐㄧㄡˋ ㄧㄡˇ ㄊㄧㄝ ㄓˇ" />
        </p>
      </Transition>

      <nav class="nav">
        <button
          class="round-btn"
          :aria-label="moreBefore ? '上一頁，前面有新貼紙' : '上一頁'"
          :disabled="at === 0"
          @click="turn(-1)"
        >
          ‹<i v-if="moreBefore" class="new-dot" aria-hidden="true" />
        </button>
        <span class="no" aria-live="polite" :aria-label="`第 ${at + 1} 頁，共 ${pages.length} 頁`">
          {{ at + 1 }} / {{ pages.length }}
        </span>
        <button
          class="round-btn"
          :aria-label="moreAfter ? '下一頁，後面有新貼紙' : '下一頁'"
          :disabled="at === pages.length - 1"
          @click="turn(1)"
        >
          ›<i v-if="moreAfter" class="new-dot" aria-hidden="true" />
        </button>
      </nav>
    </div>

    <div v-if="open" class="mask" @click.self="close" @keydown.esc="close">
      <div class="big card-frame" role="dialog" aria-modal="true" :aria-label="open.word.en">
        <WordSticker class="big-art" :word="open.word" :shiny="open.shiny" />
        <b class="big-en" lang="en">{{ open.word.en }}</b>
        <ZhuyinText class="big-zh" wrap :text="open.word.zh" :zy="open.word.zy" />
        <!-- 還要在複習島答對幾次才會閃亮 -->
        <p
          class="shine mint"
          :aria-label="
            open.shiny ? '閃亮貼紙' : `複習答對 ${open.practiced} 次，${SHINY_STEPS} 次就會閃亮`
          "
        >
          <ZhuyinText v-if="open.shiny" text="閃亮貼紙" zy="ㄕㄢˇ ㄌㄧㄤˋ ㄊㄧㄝ ㄓˇ" />
          <template v-else>
            <ZhuyinText text="複習" zy="ㄈㄨˋ ㄒㄧˊ" />
            <i
              v-for="k in SHINY_STEPS"
              :key="k"
              class="dot"
              :class="{ on: k <= open.practiced }"
              aria-hidden="true"
            />
            <span aria-hidden="true">✨</span>
          </template>
        </p>
        <div class="acts">
          <button class="btn btn-primary" @click="speech.speak(open.word.en)">
            <span aria-hidden="true">🔊</span
            ><ZhuyinText text="再聽一次" zy="ㄗㄞˋ ㄊㄧㄥ ㄧˊ ㄘˋ" />
          </button>
          <button ref="closeBtn" class="round-btn" aria-label="關閉" @click="close">✕</button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.stickers {
  padding-top: 0;
}
.hdr {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: calc(env(safe-area-inset-top) / var(--s, 1) + 12px) 14px 10px;
  z-index: 5;
}
.hdr .round-btn {
  width: 56px;
  height: 56px;
  font-size: 26px;
}
.hdr .ttl {
  flex: 1;
  font-size: 26px;
  text-align: center;
}
.stars-pill small {
  font-size: 18px;
}
.body {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 30px 18px 14px;
}
.page {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 10px 14px 14px;
}
.tab {
  display: flex;
  align-items: center;
  align-self: center;
  gap: 6px;
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 400;
}
.tab b {
  font-weight: 800;
  color: var(--plate-violet);
}
/* 兩欄，最後剩一張時放中間 */
.grid {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-rows: minmax(0, 1fr);
  gap: 8px;
}
.grid li:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}
.slot {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  container-type: size;
  transition: transform 0.15s var(--ease-pop);
}
.slot:active {
  transform: scale(0.95);
}
.art {
  flex: none;
  width: min(80cqw, 100cqh - 40px);
}
/* 貼紙稍微歪一點，像用手貼的 */
.grid li:nth-child(odd) .art {
  rotate: -3deg;
}
.grid li:nth-child(even) .art {
  rotate: 3deg;
}
.art {
  position: relative;
}
.new {
  position: absolute;
  top: -8px;
  left: -10px;
  z-index: 1;
  padding: 3px 11px;
  border: 3px solid #fff;
  border-radius: var(--radius-pill);
  background: #e5383b;
  color: #fff;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.2;
  rotate: -8deg;
  animation: pop-in 0.35s 0.2s var(--ease-pop) backwards;
}
.hole {
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border: 4px dashed var(--lavender);
  border-radius: 26%;
  font-size: 48px;
  font-weight: 800;
  color: var(--plate-violet);
}
.en {
  height: 28px;
  font-size: 22px;
  font-weight: 800;
  line-height: 28px;
  white-space: nowrap;
}
.nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 26px;
}
.nav .round-btn {
  position: relative;
  font-size: 38px;
}
.new-dot {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 20px;
  height: 20px;
  border: 3px solid #fff;
  border-radius: 50%;
  background: #e5383b;
}
.no {
  min-width: 90px;
  font-size: 24px;
  font-weight: 800;
  text-align: center;
}
.hint {
  position: absolute;
  left: 50%;
  bottom: 92px;
  translate: -50% 0;
  z-index: 6;
  margin: 0;
  padding: 6px 20px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  box-shadow: 0 0 0 4px var(--tooltip-border);
  font-size: 24px;
  white-space: nowrap;
}
.hint-enter-active,
.hint-leave-active {
  transition: opacity 0.2s;
}
.hint-enter-from,
.hint-leave-to {
  opacity: 0;
}
.next-enter-active,
.prev-enter-active {
  transition:
    transform 0.22s ease-out,
    opacity 0.22s;
}
.next-leave-active,
.prev-leave-active {
  transition:
    transform 0.12s ease-in,
    opacity 0.12s;
}
.next-enter-from,
.prev-leave-to {
  transform: translateX(50px);
  opacity: 0;
}
.next-leave-to,
.prev-enter-from {
  transform: translateX(-50px);
  opacity: 0;
}
.mask {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: grid;
  grid-template-columns: minmax(0, 360px);
  place-content: center;
  padding: 18px;
  background: rgba(43, 27, 94, 0.45);
  animation: fade-only 0.2s ease-out;
}
.big {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 28px 18px 20px;
  animation: pop-in 0.35s var(--ease-pop);
}
.big-art {
  width: 210px;
  margin-bottom: 8px;
}
.big-en {
  font-size: 36px;
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
}
.big-zh {
  text-align: center;
  font-size: 28px;
}
.shine {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 4px 18px;
  font-size: 22px;
}
.dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 3px solid var(--orange);
}
.dot.on {
  background: var(--orange);
}
.acts {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
}
.acts .btn {
  flex: 1;
  min-height: 64px;
  padding: 0 10px;
  font-size: 24px;
}
</style>
