import type { GameDefinition } from '@/types/game'

export default {
  id: 'listen-pick',
  name: '聽音選圖',
  icon: '🎧',
  minWords: 3,
  requiresSpeech: true,
  load: () => import('./ListenPickGame.vue'),
} satisfies GameDefinition
