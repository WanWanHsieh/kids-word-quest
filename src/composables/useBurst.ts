import { toScreenPx } from './useFrame'

/** 在畫面某一點噴出星星（減少動畫時不噴） */
const SET = ['⭐', '✨', '💖', '🌟', '💛']

function reduced(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function burstAt(x: number, y: number, n = 16): void {
  if (reduced() || typeof document === 'undefined') return
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div')
    el.className = 'fx-particle'
    el.textContent = SET[i % SET.length] ?? '⭐'
    const a = Math.random() * Math.PI * 2
    const d = toScreenPx(70 + Math.random() * 110)
    el.style.left = `${x}px`
    el.style.top = `${y}px`
    el.style.setProperty('--dx', `${Math.cos(a) * d}px`)
    el.style.setProperty('--dy', `${Math.sin(a) * d - toScreenPx(40)}px`)
    el.style.setProperty('--r', `${(Math.random() - 0.5) * 600}deg`)
    document.body.appendChild(el)
    setTimeout(() => el.remove(), 1100)
  }
}

export function burstFrom(el: Element | null | undefined, n = 16): void {
  if (!el) return
  const r = el.getBoundingClientRect()
  burstAt(r.left + r.width / 2, r.top + r.height / 2, n)
}

export { reduced as prefersReducedMotion }
