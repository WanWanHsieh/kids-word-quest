<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { ItemCategory, ShopItem } from '@/types/pet'
import { CATEGORIES, getItem, SHOP } from '@/data/petRoom'
import { GIFT_NOTES, GIFT_SENDERS } from '@/data/gifts'
import { sendState } from '@/lib/gifts'
import { useProgressStore } from '@/stores/progress'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import ItemArt from '@/components/pet/ItemArt.vue'

// 家長送禮物（2026-12-26）：挑商品 → 選卡片 → 送出；不花星星，孩子到寵物小屋拆
const emit = defineEmits<{ back: [] }>()
const progress = useProgressStore()

type Step = 'pick' | 'card' | 'sent'
const step = ref<Step>('pick')
const tab = ref<ItemCategory>('hat')
const picked = ref<ShopItem | null>(null)
const note = ref(GIFT_NOTES[0]!.id)
const from = ref<string | null>(GIFT_SENDERS[0]!.id)
/** 剛送出一份：清單上面多一句「送出去了」 */
const justSent = ref(false)

const state = (it: ShopItem) => sendState(progress.data, it)
const items = computed(() =>
  SHOP.filter((i) => i.category === tab.value && !i.giftOnly && state(i) !== 'no'),
)
const waiting = computed(() =>
  progress.data.parcels.map((p) => getItem(p.itemId)).filter((i): i is ShopItem => !!i),
)

// 換步驟時按鈕會換掉，焦點移到新畫面，也從最上面看起
const root = ref<HTMLElement | null>(null)
const focusFirst = () => root.value?.querySelector<HTMLElement>('button')?.focus()
onMounted(focusFirst)
watch(step, () => nextTick(focusFirst))

function pickTab(c: ItemCategory): void {
  sfx.tap()
  tab.value = c
  picked.value = null
}
function pick(it: ShopItem): void {
  if (state(it) !== 'ok') {
    sfx.lock()
    return
  }
  sfx.pop()
  picked.value = picked.value?.id === it.id ? null : it
}
function go(to: Step): void {
  sfx.tap()
  justSent.value = false
  step.value = to
}
function send(): void {
  const it = picked.value
  if (!it) return
  if (!progress.sendGift({ itemId: it.id, note: note.value, from: from.value })) {
    sfx.lock()
    return
  }
  sfx.ok()
  picked.value = null
  justSent.value = true
  step.value = 'sent'
}
function takeBack(it: ShopItem): void {
  sfx.tap()
  progress.takeBackGift(it.id)
  justSent.value = false
  // 按鈕跟著那一列不見了，焦點不要掉到外面
  if (waiting.value.length) void nextTick(focusFirst)
  else step.value = 'pick'
}
function leave(): void {
  sfx.tap()
  emit('back')
}
</script>

<template>
  <div class="wine-bar"><ZhuyinText text="送禮物" zy="ㄙㄨㄥˋ ㄌㄧˇ ㄨˋ" /></div>
  <div ref="root" class="body">
    <!-- 1 挑商品 -->
    <template v-if="step === 'pick'">
      <div class="tabs" role="tablist">
        <button
          v-for="c in CATEGORIES"
          :key="c.id"
          class="tab"
          :class="{ on: tab === c.id }"
          role="tab"
          :aria-selected="tab === c.id"
          @click="pickTab(c.id)"
        >
          <ZhuyinText :text="c.name" :zy="c.zy" />
        </button>
      </div>
      <div :key="tab" class="grid">
        <button
          v-for="it in items"
          :key="it.id"
          class="tile"
          :class="{ on: picked?.id === it.id, off: state(it) !== 'ok' }"
          :aria-pressed="picked?.id === it.id"
          :aria-disabled="state(it) !== 'ok'"
          :aria-label="`${it.name}${state(it) === 'owned' ? '，有了' : state(it) === 'sent' ? '，送了還沒拆' : ''}`"
          @click="pick(it)"
        >
          <span class="art"><ItemArt class="ico" :item="it" /></span>
          <span class="name" :class="{ long: it.name.length > 3, longer: it.name.length > 4 }"
            ><ZhuyinText :text="it.name" :zy="it.zy"
          /></span>
          <span v-if="state(it) === 'owned'" class="tag"
            ><ZhuyinText text="有了" zy="ㄧㄡˇ ˙ㄌㄜ"
          /></span>
          <span v-else-if="state(it) === 'sent'" class="tag"
            ><ZhuyinText text="送了" zy="ㄙㄨㄥˋ ˙ㄌㄜ"
          /></span>
          <span v-if="picked?.id === it.id" class="chk" aria-hidden="true">✓</span>
        </button>
      </div>
      <button class="btn btn-primary" :disabled="!picked" @click="go('card')">
        <ZhuyinText text="下一步" zy="ㄒㄧㄚˋ ㄧˊ ㄅㄨˋ" />
      </button>
      <button v-if="waiting.length" class="btn btn-secondary" @click="go('sent')">
        <ZhuyinText :text="`還沒拆 ${waiting.length} 份`" zy="ㄏㄞˊ ㄇㄟˊ ㄔㄞ ㄈㄣˋ" />
      </button>
    </template>

    <!-- 2 選卡片 -->
    <template v-else-if="step === 'card' && picked">
      <div class="chosen mint">
        <ItemArt class="big" :item="picked" />
        <ZhuyinText :text="picked.name" :zy="picked.zy" />
      </div>
      <p class="ask"><ZhuyinText text="寫什麼" zy="ㄒㄧㄝˇ ㄕㄣˊ ˙ㄇㄜ" /></p>
      <div class="opts" role="radiogroup" aria-label="寫什麼">
        <button
          v-for="n in GIFT_NOTES"
          :key="n.id"
          class="opt"
          :class="{ on: note === n.id }"
          role="radio"
          :aria-checked="note === n.id"
          @click="(sfx.tap(), (note = n.id))"
        >
          <ZhuyinText :text="n.text" :zy="n.zy" />
        </button>
      </div>
      <p class="ask"><ZhuyinText text="誰送的" zy="ㄕㄟˊ ㄙㄨㄥˋ ˙ㄉㄜ" /></p>
      <div class="opts" role="radiogroup" aria-label="誰送的">
        <button
          v-for="s in [...GIFT_SENDERS, { id: null, text: '不寫', zy: 'ㄅㄨˋ ㄒㄧㄝˇ' }]"
          :key="s.id ?? 'none'"
          class="opt"
          :class="{ on: from === s.id }"
          role="radio"
          :aria-checked="from === s.id"
          @click="(sfx.tap(), (from = s.id))"
        >
          <ZhuyinText :text="s.text" :zy="s.zy" />
        </button>
      </div>
      <button class="btn btn-primary" @click="send">
        <span aria-hidden="true">🎁</span><ZhuyinText text="送出" zy="ㄙㄨㄥˋ ㄔㄨ" />
      </button>
      <button class="btn btn-secondary" @click="go('pick')">
        <ZhuyinText text="上一步" zy="ㄕㄤˋ ㄧˊ ㄅㄨˋ" />
      </button>
    </template>

    <!-- 3 送出了，還沒拆的清單 -->
    <template v-else>
      <p v-if="justSent" class="ask" role="status">
        <ZhuyinText text="送出去了！" zy="ㄙㄨㄥˋ ㄔㄨ ㄑㄩˋ ˙ㄌㄜ" />
      </p>
      <p class="tip">
        <ZhuyinText
          v-if="progress.data.pet"
          text="打開寵物小屋就能拆"
          zy="ㄉㄚˇ ㄎㄞ ㄔㄨㄥˇ ㄨˋ ㄒㄧㄠˇ ㄨ ㄐㄧㄡˋ ㄋㄥˊ ㄔㄞ"
        />
        <ZhuyinText v-else text="孵蛋之後才能拆" zy="ㄈㄨ ㄉㄢˋ ㄓ ㄏㄡˋ ㄘㄞˊ ㄋㄥˊ ㄔㄞ" />
      </p>
      <ul class="list">
        <li v-for="it in waiting" :key="it.id" class="row">
          <ItemArt class="ico" :item="it" />
          <span class="row-name"><ZhuyinText :text="it.name" :zy="it.zy" /></span>
          <button class="undo" :aria-label="`收回${it.name}`" @click="takeBack(it)">
            <ZhuyinText text="收回" zy="ㄕㄡ ㄏㄨㄟˊ" />
          </button>
        </li>
      </ul>
      <button class="btn btn-primary" @click="go('pick')">
        <ZhuyinText text="再送一份" zy="ㄗㄞˋ ㄙㄨㄥˋ ㄧˊ ㄈㄣˋ" />
      </button>
    </template>

    <button v-if="step !== 'card'" class="btn btn-secondary" @click="leave">
      <ZhuyinText text="返回" zy="ㄈㄢˇ ㄏㄨㄟˊ" />
    </button>
  </div>
</template>

<style scoped>
/* 版面跟家長模式一樣；商品格子跟寵物小屋的商店一樣 */
.wine-bar {
  font-size: 24px;
  padding: 0 12px;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 14px 18px;
}
.body .btn {
  width: 100%;
  font-size: 22px;
  min-height: 58px;
}
.btn[disabled] {
  opacity: 0.5;
}
.tabs {
  display: flex;
  gap: 4px;
  padding: 5px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
}
.tab {
  flex: 1;
  min-width: 0;
  height: 50px;
  border-radius: var(--radius-pill);
  font-size: 18px;
  color: var(--text);
}
.tab.on {
  background: var(--orange);
  box-shadow: inset 0 0 0 3px var(--surface-hi);
}
.grid {
  height: 42cqh;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-content: start;
  gap: 10px;
  padding: 10px 8px 8px;
}
.tile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 8px 4px 10px;
  border-radius: 22px;
  background: var(--surface-2);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.06);
  color: var(--text);
}
.tile.on {
  background: var(--sun);
  box-shadow:
    0 0 0 4px var(--surface-hi),
    0 0 0 7px var(--tooltip-border);
}
.tile.off .art,
.tile.off .name {
  opacity: 0.45;
}
.art {
  height: 52px;
  display: grid;
  place-items: center;
}
.ico {
  width: 64px;
  height: 46px;
}
.name {
  font-size: 18px;
}
.name.long {
  font-size: 13px;
}
.name.longer {
  font-size: 10.5px;
}
.tag {
  padding: 0 10px;
  border-radius: var(--radius-pill);
  background: var(--surface-mint);
  font-size: 17px;
  line-height: 1.3;
}
.chk {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--leaf);
  font-size: 18px;
  line-height: 30px;
  text-align: center;
}
.chosen {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 10px;
  font-size: 24px;
}
.big {
  width: 104px;
  height: 80px;
  --emoji: 60px;
}
.ask,
.tip {
  margin: 0;
  text-align: center;
  font-size: 24px;
  --zy-size: 0.45em;
}
.tip {
  font-size: 19px;
}
.opts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding: 0 4px;
}
.opt {
  min-height: 50px;
  border-radius: 16px;
  background: var(--surface);
  box-shadow: inset 0 0 0 3px var(--line);
  font-size: 16.5px;
  color: var(--text);
  --zy-size: 0.45em;
}
/* 選中：紫底白字＋白框，跟每天上限的選法一樣 */
.opt.on {
  background: var(--menu-violet-deep);
  color: #fff;
  box-shadow:
    0 0 0 3px var(--surface-hi),
    0 0 0 6px var(--menu-violet-deep);
}
.list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 40cqh;
  overflow-y: auto;
}
.row {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 16px;
  background: var(--surface-2);
}
.row-name {
  flex: 1;
  min-width: 0;
  font-size: 18px;
}
.undo {
  flex: none;
  min-height: 48px;
  padding: 0 14px;
  border-radius: 14px;
  background: var(--peach);
  font-size: 19px;
  color: var(--text);
  --zy-size: 0.45em;
}
</style>
