import {
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Mesh,
  Object3D,
  Shape,
  Vector2,
  type Material,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// 3D 地圖和 3D 寵物小屋共用的積木

export type Triple = [number, number, number]

export function starGeometry(): BufferGeometry {
  const s = new Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const q = i % 2 ? 0.5 : 1
    if (i) s.lineTo(Math.sin(a) * q, Math.cos(a) * q)
    else s.moveTo(Math.sin(a) * q, Math.cos(a) * q)
  }
  s.closePath()
  const g = new ExtrudeGeometry(s, {
    depth: 0.25,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 2,
  })
  g.center()
  return g
}

/** 圓角的圓盤 */
export function puck(
  radius: number,
  y0: number,
  y1: number,
  round: number,
  seg: number,
): BufferGeometry {
  const pts = [new Vector2(0, y0), new Vector2(radius - round, y0)]
  for (let i = 0; i <= 6; i++) {
    const a = ((i / 6) * Math.PI) / 2
    pts.push(new Vector2(radius - round + round * Math.cos(a), y1 - round + round * Math.sin(a)))
  }
  pts.push(new Vector2(0, y1))
  return new LatheGeometry(pts, seg)
}

/** 收集不會動的零件，最後合併成一個模型 */
export class Builder {
  private parts: BufferGeometry[] = []
  private dummy = new Object3D()

  add(geo: BufferGeometry, color: string, pos: Triple, scale: Triple = [1, 1, 1], rot?: Triple) {
    const g = geo.clone()
    if (!g.index) {
      g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i))
    }
    g.deleteAttribute('uv')
    this.dummy.position.set(...pos)
    this.dummy.scale.set(...scale)
    // YXZ：先傾斜再轉方向，繞一圈擺的葉子、燈泡比較好算
    this.dummy.rotation.set(...(rot ?? [0, 0, 0]), 'YXZ')
    this.dummy.updateMatrix()
    g.applyMatrix4(this.dummy.matrix)
    const c = new Color(color)
    const n = g.getAttribute('position').count
    const rgb = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) c.toArray(rgb, i * 3)
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
    this.parts.push(g)
  }

  build(material: Material): Mesh {
    const mesh = new Mesh(mergeGeometries(this.parts), material)
    this.parts.forEach((g) => g.dispose())
    this.parts = []
    return mesh
  }
}
