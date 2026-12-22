import type { Component } from 'vue'
import type { ArtId } from '@/types/content'
import PencilCaseArt from './PencilCaseArt.vue'
import EraserArt from './EraserArt.vue'

// ★新增手寫插圖＝加一個 .vue，在 types/content.ts 的 ArtId 加代號，再在這裡登記
export const artRegistry: Record<ArtId, Component> = {
  'pencil-case': PencilCaseArt,
  eraser: EraserArt,
}
