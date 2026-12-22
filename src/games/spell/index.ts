import type { GameDefinition } from '@/types/game'

export default {
  id: 'spell',
  name: '拼字挑戰',
  icon: '👑',
  minWords: 1,
  // 有圖和中文就能拼；沒有英文語音的裝置也能玩
  requiresSpeech: false,
  load: () => import('./SpellGame.vue'),
} satisfies GameDefinition
