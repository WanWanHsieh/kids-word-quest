<script setup lang="ts">
import { computed, ref } from 'vue'
import { isHan } from '@/lib/zhuyin'
import { sfx } from '@/lib/sfx'
import ZhuyinText from './ZhuyinText.vue'
import { useBuddy } from '@/composables/useBuddy'

// 啵啵的對話框：紫色名牌、紅色關鍵字（用 ‹ › 框起來）、多句時右下角有「下一句」三角形
export interface DialogLine {
  text: string
  /** 每個漢字一組注音，空白分隔（同 ZhuyinText） */
  zy: string
}

const props = defineProps<{ lines: readonly DialogLine[] }>()
/** 名牌：孵出寵物後是寵物的名字 */
const buddyName = useBuddy().name

const at = ref(0)
const hasNext = computed(() => props.lines.length > 1)
const line = computed(() => props.lines[at.value % Math.max(props.lines.length, 1)])

interface Segment {
  text: string
  zy: string
  key: boolean
}

/** 把「‹出發›！」切成「出發（紅字）」和「！」，注音依漢字數分配給各段 */
const segments = computed<Segment[]>(() => {
  const l = line.value
  if (!l) return []
  const groups = l.zy.trim() ? l.zy.trim().split(/\s+/) : []
  const out: Segment[] = []
  let k = 0
  let key = false
  let buf = ''
  const flush = (): void => {
    if (!buf) return
    const n = [...buf].filter(isHan).length
    out.push({ text: buf, zy: groups.slice(k, k + n).join(' '), key })
    k += n
    buf = ''
  }
  for (const ch of l.text) {
    if (ch === '‹') {
      flush()
      key = true
    } else if (ch === '›') {
      flush()
      key = false
    } else buf += ch
  }
  flush()
  return out
})

function next(): void {
  sfx.tap()
  at.value = (at.value + 1) % props.lines.length
}
</script>

<template>
  <div class="dialog" :class="{ 'no-next': !hasNext }">
    <span class="plate"><ZhuyinText :text="buddyName.text" :zy="buddyName.zy" /></span>
    <span class="dtext" aria-live="polite">
      <ZhuyinText
        v-for="(s, i) in segments"
        :key="i"
        :class="{ key: s.key }"
        :text="s.text"
        :zy="s.zy"
      />
    </span>
    <button v-if="hasNext" class="next" type="button" aria-label="下一句" @click="next">
      <i />
    </button>
    <div v-if="$slots.mascot" class="dlg-mascot"><slot name="mascot" /></div>
  </div>
</template>

<style scoped>
.dialog {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 118px;
  padding: 26px 70px 18px 26px;
  background: var(--surface);
  border: 2px solid var(--surface-hi);
  border-radius: var(--radius-dialog);
  box-shadow:
    0 0 0 4px var(--dialog-border),
    0 8px 0 4px rgba(0, 0, 0, 0.06);
  font-size: 28px;
  line-height: 1.4;
  color: var(--text);
  /* 對話框本身不擋操作，只有「下一句」可以點 */
  pointer-events: none;
}
.dialog.no-next {
  padding-right: 26px;
}
.plate {
  position: absolute;
  left: 24px;
  top: -24px;
  padding: 2px 20px;
  border-radius: var(--radius-pill);
  background: var(--plate-violet);
  color: #fff;
  font-size: 20px;
  line-height: 1.3;
  white-space: nowrap;
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.12);
  --zy-size: 0.55em;
}
.plate :deep(.bpmf) {
  line-height: 1.3;
}
.dtext {
  min-width: 0;
}
.key {
  color: var(--accent-red);
}
.next {
  position: absolute;
  right: 4px;
  bottom: 2px;
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  pointer-events: auto;
}
.next i {
  display: block;
  width: 0;
  height: 0;
  border: 11px solid transparent;
  border-top: 15px solid var(--orange);
  border-bottom: 0;
  animation: next-hop 1s ease-in-out infinite;
}
.dlg-mascot {
  position: absolute;
  right: 22px;
  bottom: calc(100% - 4px);
  line-height: 0;
}
@keyframes next-hop {
  0%,
  100% {
    transform: translateY(-4px);
  }
  50% {
    transform: translateY(4px);
  }
}
</style>
