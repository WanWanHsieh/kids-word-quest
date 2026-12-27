import { createRouter, createWebHashHistory } from 'vue-router'
import { getBooks } from '@/data/books'

// hash 路由：打包成靜態檔、加到主畫面離線開，都不需要伺服器設定
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'shelf',
      component: () => import('@/views/ShelfView.vue'),
      // 只有一本書時直接進地圖
      beforeEnter: () => {
        const books = getBooks()
        const only = books.length === 1 ? books[0] : undefined
        return only ? { name: 'map', params: { bookId: only.id } } : true
      },
    },
    {
      path: '/book/:bookId',
      name: 'map',
      component: () => import('@/views/MapView.vue'),
      props: true,
    },
    {
      path: '/book/:bookId/stickers',
      name: 'stickers',
      component: () => import('@/views/StickerView.vue'),
      props: true,
    },
    {
      path: '/book/:bookId/:unitId/learn',
      name: 'learn',
      component: () => import('@/views/LearnView.vue'),
      props: true,
    },
    {
      path: '/book/:bookId/:unitId/play/:gameId',
      name: 'play',
      component: () => import('@/views/PlayView.vue'),
      props: true,
    },
    {
      path: '/book/:bookId/:unitId/reward',
      name: 'reward',
      component: () => import('@/views/RewardView.vue'),
      props: true,
    },
    {
      path: '/book/:bookId/:unitId/challenge',
      name: 'challenge',
      component: () => import('@/views/ChallengeView.vue'),
      props: true,
    },
    {
      path: '/book/:bookId/:unitId/pairs',
      name: 'pairs',
      component: () => import('@/views/PairsView.vue'),
      props: true,
    },
    {
      // 魔王關：n 是第幾隻（從 1 起算）
      path: '/book/:bookId/boss/:n',
      name: 'boss',
      component: () => import('@/views/BossView.vue'),
      props: true,
    },
    {
      path: '/pet',
      name: 'pet',
      component: () => import('@/views/PetRoomView.vue'),
    },
    {
      // 參觀朋友的小屋：小屋的布置就寫在網址裡（lib/visit.ts）
      path: '/visit/:code',
      name: 'visit',
      component: () => import('@/views/VisitView.vue'),
      props: true,
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

export default router
