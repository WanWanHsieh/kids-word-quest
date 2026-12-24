<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Gift } from '@/data/gifts'
import { getItem } from '@/data/petRoom'
import { burstFrom } from '@/composables/useBurst'
import { sfx } from '@/lib/sfx'
import ZhuyinText from '@/components/ZhuyinText.vue'
import ItemArt from './ItemArt.vue'

// 拆禮物：打開後看到卡片和禮物，按下面的按鈕才算收下（沒按就關掉網頁，下次還會在）
const props = defineProps<{ gift: Gift }>()
const emit = defineEmits<{ accept: [] }>()
const item = computed(() => getItem(props.gift.itemId))

const artEl = ref<HTMLElement>()
const okBtn = ref<HTMLButtonElement>()
onMounted(() => {
  sfx.win()
  burstFrom(artEl.value, 26)
  okBtn.value?.focus({ preventScroll: true })
})
</script>

<template>
  <div class="gift-mask" @pointerdown.prevent>
    <!-- 只有一個按鈕：Tab 留在這裡，不要跑到後面的小屋 -->
    <div
      class="gift card-frame"
      role="dialog"
      aria-modal="true"
      :aria-label="`${gift.title.text}${gift.message.text}${gift.sign?.text ?? ''}`"
      @keydown.tab.prevent
    >
      <div class="wine-bar"><ZhuyinText :text="gift.title.text" :zy="gift.title.zy" /></div>
      <div class="inside">
        <div ref="artEl" class="stage">
          <span class="rays" aria-hidden="true" />
          <ItemArt v-if="item" class="present" :item="item" />
        </div>
        <p class="msg mint">
          <ZhuyinText :text="gift.message.text" :zy="gift.message.zy" />
          <span v-if="gift.sign" class="sign">
            <ZhuyinText :text="gift.sign.text" :zy="gift.sign.zy" />
          </span>
        </p>
        <button ref="okBtn" class="btn btn-primary ok" type="button" @click="emit('accept')">
          <ZhuyinText
            v-if="item?.category === 'furniture'"
            text="擺進小屋"
            zy="ㄅㄞˇ ㄐㄧㄣˋ ㄒㄧㄠˇ ㄨ"
          />
          <ZhuyinText v-else text="收下禮物" zy="ㄕㄡ ㄒㄧㄚˋ ㄌㄧˇ ㄨˋ" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gift-mask {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: grid;
  grid-template-columns: minmax(0, 380px);
  place-content: center;
  padding: 18px;
  background: rgba(43, 27, 94, 0.45);
  animation: fade 0.2s ease-out;
}
.gift {
  width: 100%;
  max-width: 380px;
  animation: pop-in 0.35s var(--ease-pop);
}
.inside {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px 18px 20px;
}
.stage {
  position: relative;
  height: 270px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: var(--radius-card);
  background: var(--lavender-soft);
}
.rays {
  position: absolute;
  inset: -40%;
  background: repeating-conic-gradient(rgba(255, 255, 255, 0.5) 0 12deg, transparent 12deg 24deg);
  animation: spin 24s linear infinite;
}
.present {
  position: relative;
  width: 220px;
  height: 246px;
  --emoji: 150px;
}
.msg {
  margin: 0;
  padding: 10px 6px;
  font-size: 22px;
  text-align: center;
}
.sign {
  display: block;
  margin-top: 4px;
  font-size: 20px;
  color: var(--accent-red);
}
.ok {
  width: 100%;
  min-height: 68px;
  font-size: 26px;
}
@keyframes spin {
  to {
    transform: rotate(1turn);
  }
}
@keyframes fade {
  from {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .gift-mask,
  .gift,
  .rays {
    animation: none;
  }
}
</style>
