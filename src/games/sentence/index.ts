import type { GameDefinition } from '@/types/game'

export default {
  id: 'sentence',
  name: '句子排排看',
  icon: '💬',
  minWords: 1,
  // 要聽句子才知道排什麼
  requiresSpeech: true,
  // 複習島只複習單字
  skipReview: true,
  load: () => import('./SentenceGame.vue'),
} satisfies GameDefinition
