import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/*
 * 3D 房間的牆壁和地板花紋：每種背景一組，代號是 data/petRoom.ts 的背景 id。
 * 新背景沒有畫在這裡時，先用預設房間的樣子。
 */
type Ctx = CanvasRenderingContext2D
interface Pattern {
  /** 一格花紋是幾個單位長度 */
  size: [number, number]
  draw: (x: Ctx) => void
}
export interface RoomLook {
  wall: Pattern
  floor: Pattern
  /** 踢腳板 */
  trim: string
  /** 戶外：牆邊有籬笆 */
  fence?: true
}
/** 花紋畫布的邊長 */
const PX = 256

function fill(x: Ctx, color: string): void {
  x.fillStyle = color
  x.fillRect(0, 0, PX, PX)
}
function dot(x: Ctx, color: string, cx: number, cy: number, r: number, ry = r): void {
  x.fillStyle = color
  x.beginPath()
  x.ellipse(cx, cy, r, ry, 0, 0, Math.PI * 2)
  x.fill()
}
const dots =
  (base: string, spot: string) =>
  (x: Ctx): void => {
    fill(x, base)
    dot(x, spot, 64, 64, 20)
    dot(x, spot, 192, 192, 20)
  }
const planks =
  (base: string, line: string) =>
  (x: Ctx): void => {
    fill(x, base)
    x.fillStyle = line
    for (let i = 0; i < 4; i++) {
      x.fillRect(i * 64, 0, 3, PX)
      x.fillRect(i * 64, (i * 97 + 20) % PX, 64, 3)
    }
  }

const DEFAULT_LOOK: RoomLook = {
  wall: { size: [1.1, 1.1], draw: dots('#e4d6fa', '#f1e8fd') },
  floor: { size: [2.6, 2.6], draw: planks('#e8c8a0', '#d9b48a') },
  trim: '#fffaf4',
}

const LOOKS: Record<string, RoomLook> = {
  // 房間還沒換背景時的樣子（room- 加房間 id；客廳用 DEFAULT_LOOK）
  'room-bedroom': {
    wall: { size: [1.1, 1.1], draw: dots('#cfe3f8', '#e6f1fd') },
    floor: { size: [2.6, 2.6], draw: planks('#f0d2c6', '#e2bcae') },
    trim: '#ffffff',
  },
  'room-kitchen': {
    wall: {
      size: [1.3, 1.3],
      draw(x) {
        fill(x, '#fff8e4')
        x.fillStyle = '#fcf0cc'
        x.fillRect(0, 0, 64, PX)
        x.fillRect(128, 0, 64, PX)
      },
    },
    floor: {
      size: [1.6, 1.6],
      draw(x) {
        fill(x, '#fffdf8')
        x.fillStyle = '#cfe6da'
        x.fillRect(0, 0, 128, 128)
        x.fillRect(128, 128, 128, 128)
      },
    },
    trim: '#ffffff',
  },
  'room-bathroom': {
    wall: {
      size: [1.2, 1.2],
      draw(x) {
        fill(x, '#f4fdfd')
        x.fillStyle = '#c4ebee'
        for (const a of [6, 134]) for (const b of [6, 134]) x.fillRect(a, b, 116, 116)
      },
    },
    floor: {
      size: [1.2, 1.2],
      draw(x) {
        fill(x, '#f6fcff')
        x.fillStyle = '#a9d6ea'
        x.fillRect(0, 0, 128, 128)
        x.fillRect(128, 128, 128, 128)
      },
    },
    trim: '#ffffff',
  },
  'room-garden': {
    wall: {
      size: [6, 5.7],
      draw(x) {
        const g = x.createLinearGradient(0, 0, 0, PX)
        g.addColorStop(0, '#8fd6f6')
        g.addColorStop(1, '#dcf5fd')
        x.fillStyle = g
        x.fillRect(0, 0, PX, PX)
        for (const [a, b, s] of [
          [60, 112, 1],
          [186, 138, 0.8],
        ] as const) {
          dot(x, '#ffffff', a, b, 32 * s, 9 * s)
          dot(x, '#ffffff', a - 10 * s, b - 8 * s, 12 * s)
          dot(x, '#ffffff', a + 10 * s, b - 6 * s, 10 * s)
        }
        const hills = (color: string, y: number, high: number, turn: number): void => {
          x.fillStyle = color
          x.beginPath()
          x.moveTo(0, PX)
          for (let i = 0; i <= PX; i += 4) {
            x.lineTo(i, y - Math.sin((i / PX) * Math.PI * 4 + turn) * high)
          }
          x.lineTo(PX, PX)
          x.fill()
        }
        hills('#bfe08a', 196, 12, 0)
        hills('#a9d272', 212, 8, 2)
      },
    },
    floor: {
      size: [2, 2],
      draw(x) {
        fill(x, '#a8cc58')
        x.strokeStyle = '#bcdc72'
        x.lineWidth = 5
        x.lineCap = 'round'
        for (let i = 0; i < 9; i++) {
          const a = (i * 83 + 20) % 236
          const b = (i * 57 + 30) % 226
          x.beginPath()
          x.moveTo(a, b)
          x.lineTo(a + 7, b + 14)
          x.lineTo(a + 14, b)
          x.stroke()
        }
      },
    },
    trim: '#9cc04c',
    fence: true,
  },
  'bg-grass': {
    wall: { size: [1.1, 1.1], draw: dots('#dcefb0', '#eaf7cc') },
    floor: {
      size: [2, 2],
      draw(x) {
        fill(x, '#a8cc58')
        x.fillStyle = '#9cc04c'
        x.fillRect(0, 0, 128, PX)
        x.strokeStyle = '#c0dd78'
        x.lineWidth = 5
        x.lineCap = 'round'
        for (let i = 0; i < 9; i++) {
          const a = (i * 83 + 20) % 236
          const b = (i * 57 + 30) % 226
          x.beginPath()
          x.moveTo(a, b)
          x.lineTo(a + 7, b + 14)
          x.lineTo(a + 14, b)
          x.stroke()
        }
        for (const [a, b, c] of [
          [58, 70, '#ffffff'],
          [190, 180, '#ffd0e4'],
        ] as const) {
          for (let i = 0; i < 5; i++) {
            const q = (i / 5) * Math.PI * 2
            dot(x, c, a + Math.cos(q) * 8, b + Math.sin(q) * 8, 6)
          }
          dot(x, '#f8d830', a, b, 5)
        }
      },
    },
    trim: '#fff8e0',
  },
  'bg-sky': {
    wall: {
      size: [3.4, 3.7],
      draw(x) {
        const g = x.createLinearGradient(0, 0, 0, PX)
        g.addColorStop(0, '#a8e4f8')
        g.addColorStop(1, '#d8f4fc')
        x.fillStyle = g
        x.fillRect(0, 0, PX, PX)
        for (const [a, b, s] of [
          [70, 66, 1],
          [186, 140, 0.8],
        ] as const) {
          dot(x, '#ffffff', a, b, 34 * s, 13 * s)
          dot(x, '#ffffff', a - 12 * s, b - 9 * s, 14 * s)
          dot(x, '#ffffff', a + 11 * s, b - 6 * s, 12 * s)
        }
      },
    },
    floor: { size: [2.6, 2.6], draw: planks('#f4f2ee', '#e0dcd6') },
    trim: '#ffffff',
  },
  'bg-candy': {
    wall: {
      size: [1.3, 1.3],
      draw(x) {
        fill(x, '#fff4f8')
        x.fillStyle = '#fde0ec'
        x.fillRect(0, 0, 64, PX)
        x.fillRect(128, 0, 64, PX)
      },
    },
    floor: {
      size: [1.6, 1.6],
      draw(x) {
        fill(x, '#fffafc')
        x.fillStyle = '#f8c8dc'
        x.fillRect(0, 0, 128, 128)
        x.fillRect(128, 128, 128, 128)
      },
    },
    trim: '#ffffff',
  },
  'bg-stars': {
    wall: {
      size: [3, 3.7],
      draw(x) {
        const g = x.createLinearGradient(0, 0, 0, PX)
        g.addColorStop(0, '#4c3c8c')
        g.addColorStop(1, '#7656d0')
        x.fillStyle = g
        x.fillRect(0, 0, PX, PX)
        for (let i = 0; i < 26; i++) {
          dot(x, '#ffffff', (i * 73 + 11) % PX, (i * 41 + 17) % 246, i % 3 ? 2 : 3)
        }
        x.fillStyle = '#f8e028'
        for (const [a, b, r] of [
          [52, 58, 11],
          [196, 96, 9],
          [116, 170, 8],
        ] as const) {
          x.beginPath()
          for (let i = 0; i < 10; i++) {
            const q = (i * Math.PI) / 5
            const s = i % 2 ? r * 0.5 : r
            x.lineTo(a + Math.sin(q) * s, b - Math.cos(q) * s)
          }
          x.fill()
        }
      },
    },
    floor: { size: [2.6, 2.6], draw: planks('#6a58b4', '#5a4a9e') },
    trim: '#a894e8',
  },
}

export const lookOf = (id: string | null | undefined): RoomLook => (id && LOOKS[id]) || DEFAULT_LOOK

/** 把花紋鋪滿 w × h 的平面 */
export function patternTexture(p: Pattern, w: number, h: number): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = PX
  const x = c.getContext('2d')
  if (x) p.draw(x)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(w / p.size[0], h / p.size[1])
  t.anisotropy = 8
  return t
}
