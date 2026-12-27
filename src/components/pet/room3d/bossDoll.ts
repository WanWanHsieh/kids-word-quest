import { ConeGeometry, TorusGeometry } from 'three'
import type { MapThemeId } from '@/types/content'
import { BOSS_COLORS, DOLL_RANK } from '@/data/bosses'
import type { Kit } from './furniture'

const HALF = Math.PI / 2

/** 魔王娃娃（立體）：長相照平面版 components/boss/BossBody.vue 的第 4 隻 */
export const bossDoll = (theme: MapThemeId) => (k: Kit) => {
  const c = BOSS_COLORS[theme][DOLL_RANK]
  const ink = '#3a2a4a'
  k.orb(c, [0, 0.4, 0], [0.36, 0.36, 0.3])
  k.orb('#fff6fa', [0, 0.27, 0.15], [0.21, 0.16, 0.16])
  for (const s of [-1, 1]) {
    k.orb(c, [s * 0.15, 0.07, 0.1], [0.11, 0.07, 0.13])
    k.orb(c, [s * 0.35, 0.3, 0.06], [0.06, 0.1, 0.06], [0, 0, s * 0.5])
    k.orb(ink, [s * 0.125, 0.47, 0.268], [0.05, 0.055, 0.03])
    k.orb('#ffffff', [s * 0.125 + 0.018, 0.495, 0.293], 0.015)
    k.box(0.12, 0.024, 0.02, 0.01, ink, [s * 0.135, 0.565, 0.262], [-0.4, 0, s * 0.3])
    k.orb('#ff9fb4', [s * 0.22, 0.385, 0.232], [0.05, 0.032, 0.02], [0, s * 0.6, 0])
    if (theme === 'space') {
      k.rod(c, [s * 0.2, 0.8, 0], 0.02, 0.24, [0, 0, -s * 0.4])
      k.orb('#ffe45e', [s * 0.25, 0.92, 0], 0.055)
    } else {
      k.shape(new ConeGeometry(0.075, 0.22, 14), '#fff1d0', [s * 0.24, 0.75, 0], undefined, [
        0,
        0,
        -s * 0.35,
      ])
    }
    if (theme === 'meadow') {
      k.orb('#6fb84e', [s * 0.4, 0.66, -0.02], [0.16, 0.075, 0.03], [0, 0, s * 0.5])
    } else if (theme === 'ocean') {
      k.orb(c, [s * 0.4, 0.48, -0.02], [0.1, 0.12, 0.03], [0, 0, -s * 0.5])
      k.orb(c, [s * 0.27, 0.07, 0], [0.09, 0.07, 0.1])
    } else if (theme === 'candy') {
      k.shape(
        new ConeGeometry(0.14, 0.17, 16),
        '#fff3b8',
        [s * 0.41, 0.46, -0.02],
        [1, 1, 0.5],
        [0, 0, s * HALF],
      )
    }
  }
  if (theme === 'snow') {
    // 一圈蓬蓬的毛
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      k.orb(c, [Math.cos(a) * 0.31, 0.4 + Math.sin(a) * 0.3, -0.03], 0.1)
    }
  } else if (theme === 'space') {
    k.shape(
      new TorusGeometry(0.42, 0.025, 8, 40),
      '#c8a8f8',
      [0, 0.24, 0],
      [1, 0.85, 1],
      [HALF - 0.12, 0, 0],
    )
  }
  k.shape(new TorusGeometry(0.055, 0.012, 6, 14, Math.PI), ink, [0, 0.405, 0.29], undefined, [
    0,
    0,
    Math.PI,
  ])
  k.shape(new ConeGeometry(0.018, 0.045, 8), '#ffffff', [0.035, 0.345, 0.3], undefined, [
    Math.PI,
    0,
    0,
  ])
  // 皇冠
  k.rod('#f0a820', [0, 0.765, 0], 0.14, 0.06)
  k.rod('#ffd23e', [0, 0.8, 0], 0.13, 0.07, undefined, 0.145)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    k.shape(new ConeGeometry(0.045, 0.1, 8), '#ffd23e', [
      Math.sin(a) * 0.115,
      0.87,
      Math.cos(a) * 0.115,
    ])
  }
  k.orb('#e0566e', [0, 0.8, 0.14], 0.026)
}
