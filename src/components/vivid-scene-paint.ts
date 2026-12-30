/**
 * 明艳国潮 · 千里江山 × 故宫 —— 纯 Canvas 2D 绘制函数（无外部图片）。
 * 约定：所有绘制函数都使用调用时的 ctx 变换；坐标单位以「设计像素」计，
 * 调用方通过 ctx.translate / ctx.scale 把画布映射到设计坐标。
 */
export type Rgb = [number, number, number]

export interface ScenePalette {
  /** 天空：上 / 中 / 下 */
  skyTop: Rgb; skyMid: Rgb; skyBottom: Rgb
  /** 日（月）光 */
  sunCore: Rgb; sunMid: Rgb; sunGlow: Rgb; sunHalo: Rgb; moon: boolean
  /** 远山：远 → 近（越远越淡由 alpha 控制） */
  mountFar: Rgb; mountMid: Rgb; mountNear: Rgb
  ridgeGold: Rgb
  /** 长城 */
  wallBody: Rgb; wallShade: Rgb; wallCap: Rgb; wallLine: Rgb
  /** 云 */
  cloudFill: Rgb; cloudLine: Rgb
  /** 水面 */
  waterTop: Rgb; waterMid: Rgb; waterBottom: Rgb; wave: Rgb; glint: Rgb
  /** 宫墙与瓦 */
  wall: Rgb; wallDeep: Rgb; wallLight: Rgb
  roof: Rgb; roofShade: Rgb; roofLight: Rgb
  /** 天坛蓝瓦 */
  templeRoof: Rgb; templeShade: Rgb; templeLight: Rgb
  /** 石与木 */
  stone: Rgb; stoneShade: Rgb; white: Rgb; tile: Rgb; tileShade: Rgb
  wood: Rgb; woodLight: Rgb; window: Rgb; windowLit: Rgb
  column: Rgb; columnShade: Rgb
  /** 点缀 */
  lantern: Rgb; lanternLight: Rgb; lanternTassel: Rgb
  crane: Rgb; craneTip: Rgb; craneCrown: Rgb
  plum: Rgb; blossom: Rgb; blossomDeep: Rgb; blossomHeart: Rgb; twig: Rgb
  koiA: Rgb; koiB: Rgb; koiPatch: Rgb; koiFin: Rgb
  /** 倒影 / 光晕 */
  reflect: Rgb; reflectAlt: Rgb; windowGlow: Rgb
  kind: Rgb
  grain: number
  night: boolean
}

const rgba = (c: Rgb, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
]

export function createRand(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

export interface VividGeometry {
  /** 画面基准：地平/水线 */
  baseY: number
  /** 山脊折线 */
  far: number[]
  mid: number[]
  near: number[]
  /** 长城城墙折线（位于中景山脊上） */
  wallPath: number[]
  wallTowers: { x: number; y: number }[]
  /** 建筑锚点（设计坐标） */
  jl: { x: number; y: number }
  tt: { x: number; y: number }
  hl: { x: number; y: number }
  bridge: { x: number; y: number }
  garden: { x: number; y: number }
  /** 灯笼挂点 */
  lanterns: { x: number; y: number; anchor: number; kind: 'palace' | 'tower' | 'pavilion'; scale: number }[]
  /** 发光窗格 */
  windows: { x: number; y: number; w: number; h: number; rot?: number }[]
  /** 枝叶：每根枝条的二次贝塞尔 + 花位 */
  branches: { x0: number; y0: number; cx: number; cy: number; x1: number; y1: number; thick: number }[]
  blossoms: { x: number; y: number; s: number; rot: number; kind: number }[]
  /** 远山点缀的松树 */
  pines: { x: number; y: number; s: number }[]
}

function ridgeFrom(rand: () => number, len: number, base: number, amp: number, peaks: number, sharpness: number, minY?: number) {
  const bumps = Array.from({ length: peaks }, () => ({
    c: 0.05 + rand() * 0.9,
    w: 0.07 + rand() * 0.1,
    h: 0.45 + rand() * 0.55,
  }))
  const ys: number[] = []
  const phase = rand() * 6
  for (let i = 0; i <= len; i++) {
    const t = i / len
    let v = 0
    for (const b of bumps) {
      const d = Math.abs(t - b.c) / b.w
      v = Math.max(v, Math.exp(-d * d * sharpness) * b.h)
    }
    v += Math.sin(t * 7.3 + phase) * 0.05 + Math.sin(t * 19 + phase * 1.7) * 0.02 + Math.sin(t * 37 + phase * 0.3) * 0.008
    ys.push(Math.max(minY ?? -Infinity, base - amp * v))
  }
  return ys
}

/** 城墙上缘按设计意图压成平滑曲线，再叠一点起伏（像城墙沿山脊蜿蜒） */
function wallFrom(rand: () => number, ys: number[], from: number, to: number) {
  const pts: number[] = []
  const k = rand() * 5
  for (let i = from; i <= to; i++) {
    const t = (i - from) / (to - from)
    // 三次贝塞尔：起点高 → 中段下探 → 终点回抬
    const p0 = ys[from]!, p3 = ys[to]!, p1 = ys[from]! + 30, p2 = ys[to]! + 18
    const u = 1 - t
    const ease = u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3
    pts.push(ease * 0.72 + ys[i]! * 0.28 + Math.sin(t * 9 + k) * 2.5)
  }
  return pts
}

function spread(from: number, to: number, n: number) {
  const out: number[] = []
  for (let i = 0; i < n; i++) out.push(from + ((to - from) * i) / (n - 1))
  return out
}

export function buildVividGeometry(w: number, h: number, seed = 2026): VividGeometry {
  const rand = createRand(seed)
  const L = 960
  const baseY = h * 0.665
  const far = ridgeFrom(rand, L, h * 0.54, h * 0.19, 5, 1.35, h * 0.06)
  const mid = ridgeFrom(rand, L, h * 0.63, h * 0.17, 6, 1.5, h * 0.2)
  const near = ridgeFrom(rand, L, h * 0.68, h * 0.07, 7, 1.4, h * 0.52)
  // 长城：右侧 400..960 的山脊段（落款题签下方，与建筑错开）
  const wallPath = wallFrom(rand, mid, 400, 959)
  const wallTowers = [0.14, 0.46, 0.8].map((t) => {
    const i = Math.min(wallPath.length - 1, Math.round(t * (wallPath.length - 1)))
    return { x: 400 + i, y: wallPath[i]! }
  })

  const jl = { x: 0.47 * w, y: baseY - 12 }
  const tt = { x: 0.715 * w, y: baseY - 30 }
  const hl = { x: 0.6 * w, y: baseY - 2 }
  const bridge = { x: 0.45 * w, y: baseY + 6 }
  const garden = { x: 0.905 * w, y: baseY + 8 }

  const lanterns: VividGeometry['lanterns'] = [
    { x: jl.x - 100, y: jl.y - 66, anchor: 0.06, kind: 'palace', scale: 1.05 },
    { x: jl.x + 100, y: jl.y - 66, anchor: 0.08, kind: 'palace', scale: 1.05 },
    { x: tt.x - 68, y: tt.y - 112, anchor: 0.07, kind: 'tower', scale: 0.85 },
    { x: tt.x + 68, y: tt.y - 112, anchor: 0.09, kind: 'tower', scale: 0.85 },
    { x: hl.x - 48, y: hl.y - 146, anchor: 0.08, kind: 'pavilion', scale: 0.78 },
    { x: hl.x + 48, y: hl.y - 146, anchor: 0.1, kind: 'pavilion', scale: 0.78 },
    { x: bridge.x - 18, y: bridge.y - 84, anchor: 0.085, kind: 'pavilion', scale: 0.62 },
    { x: bridge.x + 18, y: bridge.y - 84, anchor: 0.105, kind: 'pavilion', scale: 0.62 },
  ]

  // 发光窗格（仅夜读绘出暖光）
  const windows: VividGeometry['windows'] = [
    ...spread(jl.x - 76, jl.x + 76, 9).map((x) => ({ x, y: jl.y - 30, w: 11, h: 18 })),
    ...spread(jl.x - 76, jl.x + 76, 9).map((x) => ({ x, y: jl.y - 80, w: 11, h: 11 })),
    { x: tt.x - 6, y: tt.y - 28, w: 12, h: 18 },
    { x: tt.x + 14, y: tt.y - 28, w: 12, h: 18 },
    { x: tt.x - 4, y: tt.y - 60, w: 9, h: 10 },
    { x: tt.x + 12, y: tt.y - 60, w: 9, h: 10 },
    { x: hl.x - 20, y: hl.y - 54, w: 9, h: 12 },
    { x: hl.x + 11, y: hl.y - 54, w: 9, h: 12 },
    { x: hl.x - 16, y: hl.y - 92, w: 8, h: 10 },
    { x: hl.x + 8, y: hl.y - 92, w: 8, h: 10 },
  ]

  // 前景梅枝：左上 / 右下（从角落探入）
  const branchDefs = [
    { x0: -24, y0: -20, cx: 70, cy: 54, x1: 196, y1: 132, thick: 10 },
    { x0: 26, y0: 10, cx: 92, cy: 4, x1: 150, y1: 18, thick: 6 },
    { x0: 120, y0: 88, cx: 164, cy: 120, x1: 190, y1: 164, thick: 5 },
    { x0: w + 30, y0: h + 24, cx: w - 92, cy: h - 50, x1: w - 214, y1: h - 134, thick: 11 },
    { x0: w - 62, y0: h - 32, cx: w - 134, cy: h - 28, x1: w - 200, y1: h - 44, thick: 6 },
    { x0: w - 152, y0: h - 92, cx: w - 212, cy: h - 116, x1: w - 254, y1: h - 172, thick: 5 },
  ]
  const branches = branchDefs.map((b) => ({ ...b }))
  const blossoms: VividGeometry['blossoms'] = []
  for (const b of branches) {
    const count = Math.round(6 + b.thick * 0.6)
    for (let i = 0; i < count; i++) {
      const t = 0.16 + rand() * 0.84
      const x = (1 - t) * (1 - t) * b.x0 + 2 * (1 - t) * t * b.cx + t * t * b.x1
      const y = (1 - t) * (1 - t) * b.y0 + 2 * (1 - t) * t * b.cy + t * t * b.y1
      blossoms.push({
        x: x + (rand() - 0.5) * 24,
        y: y + (rand() - 0.5) * 20,
        s: 4.2 + rand() * 3.8,
        rot: rand() * Math.PI * 2,
        kind: rand() < 0.55 ? 0 : 1,
      })
    }
  }

  const pines: VividGeometry['pines'] = []
  for (let i = 0; i < 10; i++) {
    let idx = 40 + Math.round(rand() * (L - 80))
    // 避开城墙所在山脊段，避免与垛口重叠
    if (idx > 420 && idx < 940) idx = 40 + Math.round(rand() * 330)
    pines.push({ x: idx, y: far[idx]!, s: 0.7 + rand() * 0.5 + (i % 3) * 0.08 })
  }

  return { baseY, far, mid, near, wallPath, wallTowers, jl, tt, hl, bridge, garden, lanterns, windows, branches, blossoms, pines }
}

/* ============================================================
   天空 / 光晕 / 太阳月亮 / 云
   ============================================================ */

export function drawSky(ctx: CanvasRenderingContext2D, P: ScenePalette, w: number, h: number, t: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, rgba(P.skyTop, 1))
  g.addColorStop(0.42, rgba(P.skyMid, 1))
  g.addColorStop(0.7, rgba(P.skyBottom, 1))
  g.addColorStop(1, rgba(P.skyBottom, 1))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  // 晨光呼吸：右上暖光
  const tg = ctx.createRadialGradient(w * 0.75, h * 0.18, 0, w * 0.75, h * 0.18, Math.max(w, h) * 0.6)
  const a = P.night ? 0.35 : 0.5 + Math.sin(t * 0.5) * 0.03
  tg.addColorStop(0, rgba(P.sunGlow, a))
  tg.addColorStop(0.42, rgba(P.sunGlow, a * 0.36))
  tg.addColorStop(1, rgba(P.sunGlow, 0))
  ctx.fillStyle = tg
  ctx.fillRect(0, 0, w, h)
}

export function drawStars(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, stars: { x: number; y: number; r: number; phase: number }[]) {
  for (const st of stars) {
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.7 + st.phase))
    ctx.globalAlpha = tw
    ctx.fillStyle = 'rgba(240,235,214,.9)'
    ctx.beginPath()
    ctx.arc(st.x * w, st.y * h * 0.62, st.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

export function drawSun(ctx: CanvasRenderingContext2D, P: ScenePalette, x: number, y: number, r: number, t: number) {
  const breathe = 1 + Math.sin(t * 0.6) * 0.06
  // 外晕
  const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 6.4 * breathe)
  halo.addColorStop(0, rgba(P.sunGlow, P.night ? 0.34 : 0.46))
  halo.addColorStop(0.38, rgba(P.sunGlow, P.night ? 0.12 : 0.2))
  halo.addColorStop(1, rgba(P.sunGlow, 0))
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(x, y, r * 6.4 * breathe, 0, Math.PI * 2)
  ctx.fill()

  if (P.moon) {
    // 月晕细环
    ctx.strokeStyle = rgba(P.sunGlow, 0.28)
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(x, y, r * 1.55, 0, Math.PI * 2)
    ctx.stroke()
    const disc = ctx.createRadialGradient(x - r * 0.3, y - r * 0.32, r * 0.08, x, y, r * 1.08)
    disc.addColorStop(0, rgba(P.sunCore, 1))
    disc.addColorStop(0.6, rgba(P.sunMid, 1))
    disc.addColorStop(1, rgba(mix(P.sunMid, [16, 28, 70], 0.3), 1))
    ctx.fillStyle = disc
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    // 月海
    ctx.fillStyle = 'rgba(170,182,206,.2)'
    for (const [dx, dy, rr] of [[-0.34, -0.2, 0.3], [0.16, 0.1, 0.34], [-0.1, 0.32, 0.2], [0.34, -0.34, 0.14], [0.02, -0.5, 0.1]]) {
      ctx.beginPath()
      ctx.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2)
      ctx.fill()
    }
    return
  }

  // 金色日轮：外圈光边 + 圆盘 + 环线
  const disc = ctx.createRadialGradient(x - r * 0.28, y - r * 0.3, r * 0.06, x, y, r * 1.08)
  disc.addColorStop(0, rgba(P.sunCore, 1))
  disc.addColorStop(0.5, rgba(mix(P.sunCore, P.sunMid, 0.7), 1))
  disc.addColorStop(1, rgba(P.sunMid, 1))
  ctx.fillStyle = disc
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = rgba(P.sunHalo, 0.55)
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = rgba(P.sunHalo, 0.38)
  ctx.lineWidth = 1.2
  for (let i = 0; i < 2; i++) {
    ctx.beginPath()
    ctx.arc(x, y, r * (1.32 + i * 0.4) * (1 + Math.sin(t * 0.4 + i) * 0.014), 0, Math.PI * 2)
    ctx.stroke()
  }
}

export interface Cloud { x: number; y: number; s: number; speed: number; alpha: number }

/** 祥云：卷云纹样，白色填充 + 金线描边 */
export function drawCloud(ctx: CanvasRenderingContext2D, P: ScenePalette, c: Cloud, x: number, y: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(c.s, c.s)
  ctx.globalAlpha = c.alpha
  const lobes: [number, number, number][] = [[-54, 3, 19], [-32, -8, 25], [-4, -16, 31], [26, -9, 25], [50, 0, 19], [74, 7, 12], [88, 11, 7]]
  ctx.beginPath()
  ctx.moveTo(-78, 12)
  for (const [lx, ly, lr] of lobes) {
    ctx.moveTo(lx + lr, ly)
    ctx.arc(lx, ly, lr, 0, Math.PI * 2)
  }
  ctx.rect(-78, 4, 168, 10)
  ctx.fillStyle = rgba(P.cloudFill, P.night ? 0.1 : 0.58)
  ctx.fill()
  // 金线云头
  ctx.strokeStyle = rgba(P.cloudLine, P.night ? 0.34 : 0.7)
  ctx.lineWidth = 1.6
  ctx.lineCap = 'round'
  for (const [lx, ly, lr] of lobes) {
    ctx.beginPath()
    ctx.arc(lx, ly, lr, Math.PI * 1.06, Math.PI * 1.94)
    ctx.stroke()
  }
  // 卷尾
  ctx.beginPath()
  ctx.moveTo(-78, 14)
  ctx.bezierCurveTo(-38, 27, 10, 26, 46, 22)
  ctx.bezierCurveTo(64, 20, 72, 11, 63, 7)
  ctx.bezierCurveTo(55, 4, 46, 12, 53, 18)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-32, 6)
  ctx.bezierCurveTo(-20, -2, -8, -2, 2, 6)
  ctx.moveTo(16, 5)
  ctx.bezierCurveTo(26, 0, 36, 1, 44, 7)
  ctx.stroke()
  ctx.restore()
}

/* ============================================================
   青绿山水
   ============================================================ */

/** 青绿山：远淡近浓，山脊金线勾边，加细皴纹 */
export function drawMountain(ctx: CanvasRenderingContext2D, P: ScenePalette, ys: number[], base: number, color: Rgb, alphaTop: number, alphaBottom: number, gold: number, seeds: number[], _t: number) {
  const len = ys.length - 1
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-2, base + 2)
  for (let i = 0; i <= len; i++) ctx.lineTo(i, ys[i]!)
  ctx.lineTo(len + 2, base + 2)
  ctx.closePath()
  const minY = Math.min(...ys)
  const g = ctx.createLinearGradient(0, minY, 0, base)
  g.addColorStop(0, rgba(color, alphaTop))
  g.addColorStop(0.55, rgba(color, alphaBottom))
  g.addColorStop(1, rgba(mix(color, P.waterTop, 0.45), alphaBottom * 0.9))
  ctx.fillStyle = g
  ctx.fill()

  // 山体皴纹：沿山坡的短斜线
  ctx.clip()
  ctx.lineWidth = 1
  for (const seed of seeds) {
    const r = createRand(seed)
    ctx.beginPath()
    for (let k = 0; k < 14; k++) {
      const i = Math.floor((0.05 + r() * 0.9) * len)
      const x = i + r() * 20 - 10
      const y = ys[i]! + 8 + r() * 46
      const l = 8 + r() * 20
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + l * 0.5, y + 6 + r() * 4, x + l, y + 2 + r() * 8)
    }
    ctx.strokeStyle = rgba(mix(color, [8, 26, 36], 0.4), 0.14)
    ctx.stroke()
  }
  ctx.restore()

  // 金线勾边（千里江山图式）
  if (gold > 0) {
    ctx.save()
    ctx.beginPath()
    for (let i = 0; i <= len; i++) {
      if (i === 0) ctx.moveTo(i, ys[i]!)
      else ctx.lineTo(i, ys[i]!)
    }
    ctx.strokeStyle = rgba(P.ridgeGold, gold)
    ctx.lineWidth = 1.7
    ctx.lineJoin = 'round'
    ctx.stroke()
    ctx.restore()
  }
}

/** 远山上的小松：三两层塔状剪影 */
export function drawPines(ctx: CanvasRenderingContext2D, P: ScenePalette, far: number[], pines: VividGeometry['pines']) {
  ctx.save()
  for (const p of pines) {
    const y = far[Math.round(p.x)] ?? 0
    const s = p.s
    ctx.fillStyle = rgba(mix(P.mountNear, [20, 60, 50], 0.25), 0.95)
    // 树干
    ctx.fillRect(p.x - 1.2 * s, y - 13 * s, 2.4 * s, 14 * s)
    // 三层树冠
    for (let k = 0; k < 3; k++) {
      const w = (10 - k * 2.4) * s
      const yy = y - (9 + k * 7) * s
      ctx.beginPath()
      ctx.moveTo(p.x - w, yy)
      ctx.quadraticCurveTo(p.x - w * 0.4, yy - 6 * s, p.x - 2 * s, yy - 11 * s)
      ctx.lineTo(p.x, yy - 12 * s)
      ctx.lineTo(p.x + 2 * s, yy - 11 * s)
      ctx.quadraticCurveTo(p.x + w * 0.4, yy - 6 * s, p.x + w, yy)
      ctx.quadraticCurveTo(p.x, yy + 3 * s, p.x - w, yy)
      ctx.closePath()
      ctx.fill()
    }
  }
  ctx.restore()
}

/* ============================================================
   长城
   ============================================================ */

/** 依山脊蜿蜒的城墙 + 垛口 + 烽火台 */
export function drawWall(ctx: CanvasRenderingContext2D, P: ScenePalette, geo: VividGeometry, alpha: number) {
  const pts = geo.wallPath
  const n = pts.length
  const x0 = 400
  ctx.save()
  ctx.globalAlpha = alpha
  const top: number[] = []
  const bot: number[] = []
  for (let i = 0; i < n; i++) {
    top.push(pts[i]! - 11)
    bot.push(pts[i]! + 6 + Math.sin(i * 0.3) * 1.5)
  }
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    if (i === 0) ctx.moveTo(x0 + i, top[i]!)
    else ctx.lineTo(x0 + i, top[i]!)
  }
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(x0 + i, bot[i]!)
  ctx.closePath()
  const g = ctx.createLinearGradient(0, Math.min(...top), 0, Math.max(...bot) + 10)
  g.addColorStop(0, rgba(P.wallCap, 1))
  g.addColorStop(0.42, rgba(P.wallBody, 1))
  g.addColorStop(1, rgba(P.wallShade, 1))
  ctx.fillStyle = g
  ctx.fill()

  // 垛口
  ctx.fillStyle = rgba(P.wallCap, 1)
  for (let i = 0; i < n - 6; i += 7) {
    const x = x0 + i
    const y = top[i]!
    ctx.fillRect(x, y - 4, 3.4, 4.4)
    ctx.beginPath()
    ctx.arc(x + 1.7, y - 4, 1.7, Math.PI, 0)
    ctx.fill()
  }
  // 金边（上缘）
  ctx.strokeStyle = rgba(P.wallLine, 0.85)
  ctx.lineWidth = 1.1
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    if (i === 0) ctx.moveTo(x0 + i, top[i]!)
    else ctx.lineTo(x0 + i, top[i]!)
  }
  ctx.stroke()

  // 烽火台
  for (const tw of geo.wallTowers) {
    const x = tw.x
    const y = tw.y
    // 台身（上窄下宽）
    ctx.fillStyle = rgba(P.wallShade, 1)
    ctx.beginPath()
    ctx.moveTo(x - 9, y + 9)
    ctx.lineTo(x - 6, y - 26)
    ctx.lineTo(x + 6, y - 26)
    ctx.lineTo(x + 9, y + 9)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = rgba(P.wallBody, 1)
    ctx.beginPath()
    ctx.moveTo(x - 5, y + 6)
    ctx.lineTo(x - 6, y - 26)
    ctx.lineTo(x + 6, y - 26)
    ctx.lineTo(x + 4, y + 6)
    ctx.closePath()
    ctx.fill()
    // 台顶垛口
    ctx.fillStyle = rgba(P.wallCap, 1)
    for (let k = -6; k <= 6; k += 4) ctx.fillRect(x + k - 1.2, y - 31, 2.6, 5)
    // 小亭顶
    ctx.beginPath()
    ctx.moveTo(x - 11, y - 31)
    ctx.lineTo(x, y - 41)
    ctx.lineTo(x + 11, y - 31)
    ctx.closePath()
    ctx.fill()
    // 窗洞
    ctx.fillStyle = rgba(P.wallLine, 0.8)
    ctx.fillRect(x - 2.4, y - 20, 2.2, 5)
    ctx.fillRect(x + 1, y - 20, 2.2, 5)
    // 金线
    ctx.strokeStyle = rgba(P.wallLine, 0.9)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x - 11, y - 31)
    ctx.lineTo(x, y - 41)
    ctx.lineTo(x + 11, y - 31)
    ctx.stroke()
  }
  ctx.restore()
}

/* ============================================================
   建筑：通用部件
   ============================================================ */

/** 重檐歇山 / 攒尖屋顶（带飞檐翘角）：w 檐宽，h 屋顶高，flat 顶宽 */
function drawHipRoof(ctx: CanvasRenderingContext2D, P: ScenePalette, cx: number, y: number, w: number, h: number, flat: number, colors: { roof: Rgb; shade: Rgb; light: Rgb }, up = 1) {
  const lip = h * 0.16 * up
  const half = w / 2
  const ridgeHalf = flat / 2
  ctx.beginPath()
  ctx.moveTo(cx - half, y - lip)
  ctx.quadraticCurveTo(cx - half + w * 0.06, y - h * 0.62, cx - ridgeHalf, y - h)
  ctx.lineTo(cx + ridgeHalf, y - h)
  ctx.quadraticCurveTo(cx + half - w * 0.06, y - h * 0.62, cx + half, y - lip)
  ctx.quadraticCurveTo(cx + half * 0.5, y + h * 0.1, cx, y + h * 0.08)
  ctx.quadraticCurveTo(cx - half * 0.5, y + h * 0.1, cx - half, y - lip)
  ctx.closePath()
  const g = ctx.createLinearGradient(0, y - h, 0, y + h * 0.1)
  g.addColorStop(0, rgba(colors.light, 1))
  g.addColorStop(0.4, rgba(colors.roof, 1))
  g.addColorStop(1, rgba(colors.shade, 1))
  ctx.fillStyle = g
  ctx.fill()

  // 瓦垄
  ctx.save()
  ctx.clip()
  ctx.strokeStyle = rgba(colors.shade, 0.5)
  ctx.lineWidth = 1
  const cols = Math.max(6, Math.round(w / 9))
  for (let i = 1; i < cols; i++) {
    const k = i / cols
    const xb = cx - half + k * w
    const xt = cx - ridgeHalf + k * flat
    ctx.beginPath()
    ctx.moveTo(xt, y - h)
    ctx.quadraticCurveTo(xt + (xb - xt) * 0.35, y - h * 0.38, xb, y + h * 0.1)
    ctx.stroke()
  }
  // 顶部受光
  const lg = ctx.createLinearGradient(cx - half, 0, cx + half, 0)
  lg.addColorStop(0, rgba(colors.light, 0.3))
  lg.addColorStop(0.45, rgba(colors.light, 0.5))
  lg.addColorStop(1, rgba(colors.shade, 0.42))
  ctx.fillStyle = lg
  ctx.fillRect(cx - half, y - h, w, h * 1.1)
  ctx.restore()

  // 正脊
  ctx.strokeStyle = rgba(colors.light, 0.95)
  ctx.lineWidth = Math.max(1.4, h * 0.07)
  ctx.beginPath()
  ctx.moveTo(cx - ridgeHalf, y - h)
  ctx.lineTo(cx + ridgeHalf, y - h)
  ctx.stroke()

  // 檐口金线
  ctx.strokeStyle = rgba(P.ridgeGold, 0.95)
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(cx - half, y - lip)
  ctx.quadraticCurveTo(cx - half * 0.5, y + h * 0.1, cx, y + h * 0.08)
  ctx.quadraticCurveTo(cx + half * 0.5, y + h * 0.1, cx + half, y - lip)
  ctx.stroke()
  // 飞檐：向外的上挑尖角
  for (const dir of [-1, 1]) {
    ctx.fillStyle = rgba(colors.shade, 1)
    ctx.beginPath()
    ctx.moveTo(cx + dir * half, y - lip)
    ctx.quadraticCurveTo(cx + dir * (half + w * 0.05), y - lip - h * 0.12, cx + dir * (half + w * 0.11), y - lip - h * 0.44)
    ctx.quadraticCurveTo(cx + dir * (half + w * 0.04), y - lip + h * 0.05, cx + dir * (half - w * 0.02), y + h * 0.05)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = rgba(P.ridgeGold, 0.9)
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(cx + dir * half, y - lip)
    ctx.quadraticCurveTo(cx + dir * (half + w * 0.05), y - lip - h * 0.12, cx + dir * (half + w * 0.11), y - lip - h * 0.44)
    ctx.stroke()
  }
}

/** 檐下柱廊：红柱 + 门扇/窗格 + 檐下阴影 */
function drawColonnade(ctx: CanvasRenderingContext2D, P: ScenePalette, x: number, y: number, w: number, h: number, bays: number, lit: boolean) {
  ctx.fillStyle = rgba(P.wallDeep, 1)
  ctx.fillRect(x, y, w, h)
  const bayW = w / bays
  for (let i = 0; i < bays; i++) {
    const bx = x + i * bayW
    const wx = bx + bayW * 0.2
    const ww = bayW * 0.6
    const wy = y + h * 0.2
    const wh = h * 0.64
    ctx.fillStyle = lit ? rgba(P.windowLit, 0.92) : rgba(P.window, 1)
    ctx.fillRect(wx, wy, ww, wh)
    // 窗棂：竖三横二
    ctx.strokeStyle = rgba(P.wood, 0.85)
    ctx.lineWidth = 0.9
    ctx.beginPath()
    ctx.moveTo(wx + ww / 2, wy)
    ctx.lineTo(wx + ww / 2, wy + wh)
    ctx.moveTo(wx, wy + wh / 2)
    ctx.lineTo(wx + ww, wy + wh / 2)
    ctx.stroke()
    // 红柱
    ctx.fillStyle = rgba(P.column, 1)
    ctx.fillRect(bx - 1.6, y, 3.2, h)
    ctx.fillStyle = rgba(P.columnShade, 1)
    ctx.fillRect(bx + 0.4, y, 1.2, h)
  }
  // 檐下阴影
  ctx.fillStyle = 'rgba(26,14,8,.3)'
  ctx.fillRect(x, y, w, h * 0.16)
  // 额枋
  ctx.fillStyle = rgba(P.column, 1)
  ctx.fillRect(x - 2, y + h - 3, w + 4, 3)
}

/* ============================================================
   1. 故宫角楼 / 太和殿式建筑：重檐歇山、红墙、琉璃瓦、屋脊走兽
   ============================================================ */

export function drawPalace(ctx: CanvasRenderingContext2D, P: ScenePalette, cx: number, base: number, lit: boolean) {
  ctx.save()
  ctx.translate(cx, base)
  // 须弥座台基
  ctx.fillStyle = rgba(P.stone, 1)
  ctx.beginPath()
  ctx.moveTo(-106, 0)
  ctx.lineTo(-98, -12)
  ctx.lineTo(98, -12)
  ctx.lineTo(106, 0)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = rgba(P.stoneShade, 1)
  ctx.fillRect(-98, -12, 196, 3)
  ctx.fillStyle = rgba(P.stone, 1)
  ctx.fillRect(-90, -28, 180, 16)
  ctx.fillStyle = rgba(P.stoneShade, 1)
  ctx.fillRect(-90, -14, 180, 2)
  // 台阶
  ctx.fillStyle = rgba(P.stoneShade, 1)
  for (let i = 0; i < 4; i++) ctx.fillRect(-16 - i * 2, -10 + i * 2.5, 32 + i * 4, 2)

  // 下层殿身
  drawColonnade(ctx, P, -80, -74, 160, 46, 9, lit)
  // 下檐
  drawHipRoof(ctx, P, 0, -74, 200, 30, 124, { roof: P.roof, shade: P.roofShade, light: P.roofLight }, 1)

  // 上层屋身
  drawColonnade(ctx, P, -56, -118, 112, 22, 7, lit)
  // 上檐
  drawHipRoof(ctx, P, 0, -118, 142, 34, 58, { roof: P.roof, shade: P.roofShade, light: P.roofLight }, 1.1)

  // 正脊 + 鸱吻
  ctx.fillStyle = rgba(P.wallDeep, 1)
  ctx.fillRect(-29, -152, 58, 3.4)
  for (const dir of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(dir * 29, -152)
    ctx.quadraticCurveTo(dir * 37, -166, dir * 31, -172)
    ctx.quadraticCurveTo(dir * 25, -164, dir * 23, -152)
    ctx.closePath()
    ctx.fill()
  }
  // 屋脊走兽剪影
  ctx.fillStyle = rgba(P.ridgeGold, 1)
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = dir * (36 + i * 12)
      const y = -146 - i * 1.2
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + 2, y - 6, x + 5, y - 7)
      ctx.quadraticCurveTo(x + 3, y - 3, x + 4, y)
      ctx.closePath()
      ctx.fill()
    }
  }
  // 顶部小亭檐（角楼式）
  drawHipRoof(ctx, P, 0, -156, 24, 14, 5, { roof: P.roof, shade: P.roofShade, light: P.roofLight }, 1.2)
  // 宝顶
  ctx.fillStyle = rgba(P.ridgeGold, 1)
  ctx.beginPath()
  ctx.arc(0, -177, 3.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(-1.2, -175, 2.4, 7)

  // 两侧红墙
  ctx.fillStyle = rgba(P.wall, 1)
  ctx.fillRect(-98, -22, 9, 22)
  ctx.fillRect(89, -22, 9, 22)

  // 金色匾额
  ctx.fillStyle = rgba(P.ridgeGold, 1)
  ctx.fillRect(-11, -112, 22, 11)
  ctx.fillStyle = rgba(P.wallDeep, 1)
  ctx.fillRect(-8, -109.6, 16, 6.2)
  ctx.restore()
}

/* ============================================================
   2. 天坛祈年殿：三重檐圆形攒尖顶、蓝色琉璃瓦、鎏金宝顶
   ============================================================ */

export function drawTemple(ctx: CanvasRenderingContext2D, P: ScenePalette, cx: number, base: number, lit: boolean) {
  ctx.save()
  ctx.translate(cx, base)
  // 三层汉白玉圆台
  const tiers: [number, number][] = [[80, -8], [68, -20], [56, -32]]
  tiers.forEach(([half, top], i) => {
    ctx.fillStyle = rgba(P.stone, 1)
    ctx.fillRect(-half, top, half * 2, 12)
    ctx.fillStyle = rgba(P.stoneShade, 1)
    ctx.fillRect(-half - 2, top - 2, half * 2 + 4, 3.5)
    if (i === 0) {
      ctx.fillStyle = rgba(P.stoneShade, 1)
      for (let s = 0; s < 5; s++) ctx.fillRect(-22 - s * 3, -8 + s * 1.6, 44 + s * 6, 1.8)
    }
  })
  // 殿身
  drawColonnade(ctx, P, -38, -48, 76, 16, 6, lit)

  // 三重檐：自下而上逐渐收小
  const roofs: [number, number, number][] = [[122, 30, 42], [98, 28, 28], [76, 30, 8]]
  roofs.forEach(([w, h, top], i) => {
    const y = -48 - i * 26
    drawHipRoof(ctx, P, 0, y, w, h, top, { roof: P.templeRoof, shade: P.templeShade, light: P.templeLight }, 1.15)
    // 檐下蓝瓦圈
    ctx.fillStyle = rgba(P.templeShade, 1)
    ctx.fillRect(-w * 0.34, y - 8, w * 0.68, 7)
  })
  // 宝顶（鎏金）
  const topY = -48 - 2 * 26 - 30
  ctx.fillStyle = rgba(P.ridgeGold, 1)
  ctx.beginPath()
  ctx.moveTo(-8, topY + 2)
  ctx.quadraticCurveTo(-6, topY - 10, 0, topY - 14)
  ctx.quadraticCurveTo(6, topY - 10, 8, topY + 2)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0, topY - 18, 3.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(-1.4, topY - 16, 2.8, 6)
  ctx.strokeStyle = rgba(P.ridgeGold, 0.9)
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(-18, topY - 6)
  ctx.quadraticCurveTo(0, topY - 20, 18, topY - 6)
  ctx.stroke()
  ctx.restore()
}

/* ============================================================
   3. 黄鹤楼 / 滕王阁式多层楼阁：五层飞檐、攒尖顶
   ============================================================ */

export function drawPagoda(ctx: CanvasRenderingContext2D, P: ScenePalette, cx: number, base: number, lit: boolean) {
  ctx.save()
  ctx.translate(cx, base)
  // 台基
  ctx.fillStyle = rgba(P.stone, 1)
  ctx.fillRect(-46, -6, 92, 6)
  ctx.fillStyle = rgba(P.stoneShade, 1)
  ctx.fillRect(-48, -8, 96, 3)

  const levels = 5
  let y = -6
  for (let i = 0; i < levels; i++) {
    const w = 88 - i * 12
    const bodyH = 18
    drawColonnade(ctx, P, -w * 0.4, y - bodyH, w * 0.8, bodyH, 5, lit)
    drawHipRoof(ctx, P, 0, y - bodyH, w, 18, w * 0.42, { roof: P.roof, shade: P.roofShade, light: P.roofLight }, 1.25)
    // 平座栏杆
    ctx.fillStyle = rgba(P.wood, 1)
    ctx.fillRect(-w * 0.4, y - 1, w * 0.8, 2)
    y -= bodyH + 13
  }
  // 攒尖顶
  ctx.beginPath()
  ctx.moveTo(-24, y + 2)
  ctx.quadraticCurveTo(-10, y - 26, 0, y - 36)
  ctx.quadraticCurveTo(10, y - 26, 24, y + 2)
  ctx.closePath()
  ctx.fillStyle = rgba(P.roofShade, 1)
  ctx.fill()
  ctx.strokeStyle = rgba(P.ridgeGold, 0.95)
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(-24, y + 2)
  ctx.quadraticCurveTo(-10, y - 26, 0, y - 36)
  ctx.quadraticCurveTo(10, y - 26, 24, y + 2)
  ctx.stroke()
  // 宝顶
  ctx.fillStyle = rgba(P.ridgeGold, 1)
  ctx.beginPath()
  ctx.arc(0, y - 40, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(-1.2, y - 42, 2.4, 8)
  ctx.restore()
}

/* ============================================================
   4. 石拱桥 + 桥上小亭
   ============================================================ */

export function drawBridge(ctx: CanvasRenderingContext2D, P: ScenePalette, cx: number, base: number) {
  ctx.save()
  ctx.translate(cx, base)
  const half = 88
  // 桥体（拱）
  ctx.beginPath()
  ctx.moveTo(-half, 6)
  ctx.quadraticCurveTo(-half * 0.5, -48, 0, -48)
  ctx.quadraticCurveTo(half * 0.5, -48, half, 6)
  ctx.lineTo(half, 18)
  ctx.quadraticCurveTo(half * 0.5, -32, 0, -32)
  ctx.quadraticCurveTo(-half * 0.5, -32, -half, 18)
  ctx.closePath()
  ctx.fillStyle = rgba(P.stone, 1)
  ctx.fill()
  ctx.strokeStyle = rgba(P.stoneShade, 0.8)
  ctx.lineWidth = 1
  ctx.stroke()
  // 拱洞
  ctx.fillStyle = rgba(P.stoneShade, 0.9)
  ctx.beginPath()
  ctx.moveTo(-half * 0.72, 6)
  ctx.quadraticCurveTo(0, -42, half * 0.72, 6)
  ctx.lineTo(half * 0.62, 6)
  ctx.quadraticCurveTo(0, -28, -half * 0.62, 6)
  ctx.closePath()
  ctx.fill()
  // 桥栏
  ctx.strokeStyle = rgba(P.stoneShade, 0.9)
  ctx.lineWidth = 1.2
  for (let i = -4; i <= 4; i++) {
    const x = i * 18
    const y = -48 + Math.abs(i) * i * 0.62
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x, y - 7)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(-half + 4, -54)
  ctx.quadraticCurveTo(0, -58, half - 4, -54)
  ctx.stroke()
  // 桥上小亭
  drawHipRoof(ctx, P, 0, -62, 48, 20, 13, { roof: P.roof, shade: P.roofShade, light: P.roofLight }, 1.3)
  ctx.fillStyle = rgba(P.column, 1)
  ctx.fillRect(-14, -62, 3, 15)
  ctx.fillRect(11, -62, 3, 15)
  ctx.fillStyle = rgba(P.wood, 1)
  ctx.fillRect(-15, -49, 30, 2)
  ctx.restore()
}

/* ============================================================
   5. 苏州园林：粉墙黛瓦、马头墙、月洞门
   ============================================================ */

export function drawGarden(ctx: CanvasRenderingContext2D, P: ScenePalette, cx: number, base: number) {
  ctx.save()
  ctx.translate(cx, base)
  // 主墙：两端高低错落的马头墙
  ctx.fillStyle = rgba(P.white, 1)
  ctx.beginPath()
  ctx.moveTo(-64, 10)
  ctx.lineTo(-64, -44)
  ctx.lineTo(-52, -44)
  ctx.lineTo(-52, -60)
  ctx.lineTo(-30, -60)
  ctx.lineTo(-30, -44)
  ctx.lineTo(8, -44)
  ctx.lineTo(8, -50)
  ctx.lineTo(48, -50)
  ctx.lineTo(48, -40)
  ctx.lineTo(62, -40)
  ctx.lineTo(62, 10)
  ctx.closePath()
  ctx.fill()
  // 黛瓦压顶（每段墙头一道）
  ctx.fillStyle = rgba(P.tile, 1)
  ctx.fillRect(-66, -47, 14, 4)
  ctx.fillRect(-54, -64, 26, 4.5)
  ctx.fillRect(-32, -47, 42, 4)
  ctx.fillRect(6, -54, 44, 4.5)
  ctx.fillRect(46, -44, 18, 4.5)
  // 墙脚水渍
  ctx.fillStyle = rgba(P.stoneShade, 0.35)
  ctx.fillRect(-64, 5, 126, 5)
  // 墙面细纹
  ctx.strokeStyle = rgba(P.stoneShade, 0.3)
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-60, -6)
  ctx.lineTo(-52, -6)
  ctx.moveTo(-60, -22)
  ctx.lineTo(-50, -22)
  ctx.moveTo(36, -10)
  ctx.lineTo(58, -10)
  ctx.moveTo(40, -26)
  ctx.lineTo(58, -26)
  ctx.stroke()

  // 月洞门
  const mx = -12
  const my = -18
  ctx.fillStyle = rgba(P.tileShade, 0.94)
  ctx.beginPath()
  ctx.ellipse(mx, my, 19, 23, 0, 0, Math.PI * 2)
  ctx.fill()
  // 门内：园林的远山与竹影
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(mx, my, 14, 18, 0, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = rgba(P.mountNear, 0.95)
  ctx.beginPath()
  ctx.ellipse(mx, my + 10, 16, 14, 0, Math.PI, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = rgba(P.mountNear, 0.7)
  ctx.beginPath()
  ctx.ellipse(mx - 11, my + 12, 8, 12, -0.25, Math.PI, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  // 门框金边
  ctx.strokeStyle = rgba(P.stone, 1)
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.ellipse(mx, my, 19, 23, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = rgba(P.tile, 1)
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.ellipse(mx, my, 21.6, 25.6, 0, 0, Math.PI * 2)
  ctx.stroke()
  // 庭院小树（墙后探出）
  ctx.fillStyle = rgba(mix(P.mountNear, [20, 60, 50], 0.3), 0.95)
  ctx.beginPath()
  ctx.arc(34, -66, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(46, -60, 9, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = rgba(P.twig, 0.9)
  ctx.fillRect(32, -58, 3, 12)
  ctx.restore()
}

/* ============================================================
   水面：青绿渐变 + 金色波光
   ============================================================ */

export function drawWaterBase(ctx: CanvasRenderingContext2D, P: ScenePalette, w: number, h: number, baseY: number) {
  const g = ctx.createLinearGradient(0, baseY, 0, h)
  g.addColorStop(0, rgba(P.waterTop, 1))
  g.addColorStop(0.3, rgba(P.waterMid, 1))
  g.addColorStop(1, rgba(P.waterBottom, 1))
  ctx.fillStyle = g
  ctx.fillRect(0, baseY, w, h - baseY)
  // 水线高光
  ctx.fillStyle = rgba(P.glint, P.night ? 0.22 : 0.55)
  ctx.fillRect(0, baseY - 1.4, w, 1.8)
}

export function drawWaterLines(ctx: CanvasRenderingContext2D, P: ScenePalette, w: number, h: number, baseY: number, t: number, px: number) {
  ctx.save()
  ctx.lineCap = 'round'
  const rows = 8
  for (let r = 0; r < rows; r++) {
    const y = baseY + (h - baseY) * (0.08 + r * 0.12)
    const amp = 2.2 + r * 1.1
    const amp2 = amp * 1.4
    const shift = t * (0.012 + r * 0.005) + r * 0.17 - px * (0.04 + r * 0.015)
    ctx.strokeStyle = rgba(P.wave, (P.night ? 0.14 : 0.22) - r * 0.015)
    ctx.lineWidth = 1.1
    ctx.beginPath()
    const seg = 5
    for (let s = 0; s < seg; s++) {
      const x0 = (((s / seg + shift) % 1) + 1) % 1
      const x1 = Math.min(w, x0 * w + w / seg)
      const px0 = x0 * w
      ctx.moveTo(px0, y + Math.sin(t * 0.8 + s * 1.7 + r) * amp)
      ctx.quadraticCurveTo((px0 + x1) / 2, y + Math.sin(t * 0.8 + s * 1.7 + r + 1.2) * amp2, x1, y + Math.sin(t * 0.8 + (s + 1) * 1.7 + r) * amp)
    }
    ctx.stroke()
  }
  // 金色波光：闪烁短横线（静态底纹用固定相位，动态层另绘）
  for (let i = 0; i < 46; i++) {
    const k = Math.sin(i * 12.9898 + t * 0.9) * 43758.5453
    const fx = ((k - Math.floor(k)) + t * 0.004 * (1 + (i % 3))) % 1
    const x = (((fx + 1) % 1) * w) - px * 0.06
    const y = baseY + (h - baseY) * (0.06 + (i % 7) * 0.13 + 0.02 * Math.sin(i * 3.1 + t * 0.5))
    const len = 8 + (i % 5) * 5
    const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.3 + i * 1.7))
    ctx.strokeStyle = rgba(P.glint, (P.night ? 0.26 : 0.44) * tw)
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + len, y)
    ctx.stroke()
  }
  ctx.restore()
}

/* ============================================================
   点缀：灯笼 / 仙鹤 / 锦鲤 / 梅枝与花瓣 / 船
   ============================================================ */

export function drawLantern(ctx: CanvasRenderingContext2D, P: ScenePalette, x: number, y: number, s: number, _t: number, phase: number, lit: boolean) {
  const sway = Math.sin(_t * 0.9 + phase) * 0.07
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(sway)
  ctx.scale(s, s)
  // 吊绳
  ctx.strokeStyle = rgba(P.wallDeep, 0.9)
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, 14)
  ctx.stroke()
  // 夜间光晕
  if (lit) {
    const glow = ctx.createRadialGradient(0, 30, 2, 0, 30, 78)
    const a = 0.5 + Math.sin(_t * 1.6 + phase) * 0.08
    glow.addColorStop(0, rgba(P.lanternLight, a))
    glow.addColorStop(0.45, rgba(P.lanternLight, a * 0.34))
    glow.addColorStop(1, rgba(P.lanternLight, 0))
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(0, 30, 78, 0, Math.PI * 2)
    ctx.fill()
  }
  // 灯身
  const body = ctx.createLinearGradient(-14, 20, 14, 44)
  body.addColorStop(0, rgba(P.lanternLight, 1))
  body.addColorStop(0.45, rgba(P.lantern, 1))
  body.addColorStop(1, rgba(mix(P.lantern, [120, 30, 24], 0.35), 1))
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.ellipse(0, 30, 14, 17, 0, 0, Math.PI * 2)
  ctx.fill()
  // 灯骨
  ctx.strokeStyle = rgba(P.lanternTassel, 0.5)
  ctx.lineWidth = 0.9
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath()
    ctx.ellipse(0, 30, Math.abs(dx) || 0.5, 17, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  // 上下金口
  ctx.fillStyle = rgba(P.lanternTassel, 1)
  ctx.fillRect(-7, 12, 14, 4)
  ctx.fillRect(-8, 45, 16, 4)
  // 流苏
  ctx.strokeStyle = rgba(P.lanternTassel, 0.95)
  ctx.lineWidth = 1.2
  for (const dx of [-4, -1.5, 1.5, 4]) {
    ctx.beginPath()
    ctx.moveTo(dx, 49)
    ctx.lineTo(dx + Math.sin(_t * 2 + phase + dx) * 1.6, 63)
    ctx.stroke()
  }
  ctx.restore()
}

export interface Crane { x: number; y: number; dir: number; speed: number; phase: number; size: number; delay: number }

/** 仙鹤：白身、黑翼尖、丹顶、长颈长喙，翅膀扇动 */
export function drawCrane(ctx: CanvasRenderingContext2D, P: ScenePalette, c: Crane, t: number, dt: number, night: boolean) {
  c.x += c.dir * c.speed * dt
  const flap = Math.sin(t * 5.2 + c.phase)
  const bodyY = c.y + Math.sin(t * 1.3 + c.phase) * 6
  const s = c.size
  ctx.save()
  ctx.translate(c.x, bodyY)
  ctx.rotate(Math.sin(t * 1.3 + c.phase) * 0.04)
  ctx.scale(c.dir, 1)
  // 身体
  ctx.fillStyle = rgba(P.crane, night ? 0.94 : 0.98)
  ctx.beginPath()
  ctx.ellipse(0, 0, s * 1.6, s * 0.5, -0.08, 0, Math.PI * 2)
  ctx.fill()
  // 颈（S 形）
  ctx.strokeStyle = rgba(P.crane, 0.98)
  ctx.lineWidth = s * 0.3
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(s * 1.2, -s * 0.18)
  ctx.bezierCurveTo(s * 1.9, -s * 0.1, s * 2.2, -s * 0.55, s * 2.55, -s * 0.72)
  ctx.stroke()
  // 头
  ctx.fillStyle = rgba(P.crane, 1)
  ctx.beginPath()
  ctx.arc(s * 2.6, -s * 0.78, s * 0.26, 0, Math.PI * 2)
  ctx.fill()
  // 丹顶
  ctx.fillStyle = rgba(P.craneCrown, 1)
  ctx.beginPath()
  ctx.arc(s * 2.56, -s * 0.93, s * 0.16, 0, Math.PI * 2)
  ctx.fill()
  // 颈后黑羽
  ctx.fillStyle = rgba(P.craneTip, 0.85)
  ctx.beginPath()
  ctx.ellipse(s * 1.9, -s * 0.2, s * 0.18, s * 0.12, 0.5, 0, Math.PI * 2)
  ctx.fill()
  // 喙
  ctx.fillStyle = rgba(P.craneTip, 1)
  ctx.beginPath()
  ctx.moveTo(s * 2.8, -s * 0.82)
  ctx.lineTo(s * 3.38, -s * 0.62)
  ctx.lineTo(s * 2.78, -s * 0.66)
  ctx.closePath()
  ctx.fill()
  // 翼：前后两片，扇动
  const wingA = flap * 0.55
  for (const [depth, alpha] of [[0, 0.98], [1, 0.75]] as const) {
    ctx.save()
    ctx.translate(-s * 0.2 + depth * s * 0.45, -s * 0.08)
    ctx.rotate(wingA * (depth ? -1 : 1) * 0.85 - 0.22)
    ctx.fillStyle = rgba(mix(P.crane, P.craneTip, 0.12 * depth), alpha)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-s * 0.4, -s * 1.5, -s * 1.5, -s * 2.7, -s * 3.0, -s * 2.6)
    ctx.bezierCurveTo(-s * 2.1, -s * 1.5, -s * 1.2, -s * 0.45, -s * 0.2, s * 0.25)
    ctx.closePath()
    ctx.fill()
    // 翼尖黑羽
    ctx.fillStyle = rgba(P.craneTip, alpha * 0.92)
    ctx.beginPath()
    ctx.moveTo(-s * 2.0, -s * 2.6)
    ctx.bezierCurveTo(-s * 2.4, -s * 2.76, -s * 2.8, -s * 2.72, -s * 3.0, -s * 2.6)
    ctx.bezierCurveTo(-s * 2.7, -s * 2.44, -s * 2.4, -s * 2.24, -s * 2.08, -s * 2.1)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  // 尾羽
  ctx.strokeStyle = rgba(P.craneTip, 0.85)
  ctx.lineWidth = s * 0.18
  ctx.beginPath()
  ctx.moveTo(-s * 1.4, s * 0.18)
  ctx.lineTo(-s * 2.1, s * 0.52)
  ctx.stroke()
  ctx.restore()
}

export interface Koi { x: number; y: number; dir: number; speed: number; phase: number; size: number; color: number; bob: number }

export function drawKoi(ctx: CanvasRenderingContext2D, P: ScenePalette, k: Koi, t: number, dt: number) {
  k.x += k.dir * k.speed * dt
  const y = k.y + Math.sin(t * 1.2 + k.phase) * 4
  const body = k.color === 0 ? P.koiA : P.koiB
  ctx.save()
  ctx.translate(k.x, y)
  ctx.scale(k.dir, 1)
  const s = k.size
  ctx.globalAlpha = P.night ? 0.82 : 0.96
  // 尾
  const wig = Math.sin(t * 6 + k.phase) * 0.5
  ctx.fillStyle = rgba(mix(body, P.koiFin, 0.55), 0.9)
  ctx.beginPath()
  ctx.moveTo(-s * 1.3, 0)
  ctx.quadraticCurveTo(-s * 1.9, -s * 0.8 + wig * s * 0.6, -s * 2.3, -s * 0.55 + wig * s)
  ctx.quadraticCurveTo(-s * 1.9, -s * 0.1, -s * 2.2, s * 0.5 + wig * s)
  ctx.quadraticCurveTo(-s * 1.7, s * 0.5, -s * 1.3, s * 0.15)
  ctx.closePath()
  ctx.fill()
  // 身
  ctx.fillStyle = rgba(body, 1)
  ctx.beginPath()
  ctx.ellipse(0, 0, s * 1.45, s * 0.5, 0, 0, Math.PI * 2)
  ctx.fill()
  // 花斑
  ctx.fillStyle = rgba(P.koiPatch, 0.9)
  ctx.beginPath()
  ctx.ellipse(s * 0.35, -s * 0.12, s * 0.5, s * 0.26, -0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(-s * 0.45, s * 0.1, s * 0.36, s * 0.22, 0.15, 0, Math.PI * 2)
  ctx.fill()
  // 鳍
  ctx.strokeStyle = rgba(mix(body, P.koiFin, 0.6), 0.85)
  ctx.lineWidth = s * 0.16
  ctx.beginPath()
  ctx.moveTo(s * 0.1, -s * 0.4)
  ctx.lineTo(-s * 0.3, -s * 0.85 + wig * s * 0.3)
  ctx.moveTo(s * 0.1, s * 0.4)
  ctx.lineTo(-s * 0.3, s * 0.85 + wig * s * 0.3)
  ctx.stroke()
  // 眼
  ctx.fillStyle = 'rgba(20,20,20,.8)'
  ctx.beginPath()
  ctx.arc(s * 0.95, -s * 0.1, s * 0.09, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** 花瓣：五瓣梅花 / 桃花 */
export function drawBlossom(ctx: CanvasRenderingContext2D, P: ScenePalette, x: number, y: number, s: number, rot: number, kind: number, alpha = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.scale(s, s)
  ctx.globalAlpha = alpha
  ctx.fillStyle = rgba(kind === 0 ? P.blossom : P.blossomDeep, 0.96)
  for (let i = 0; i < 5; i++) {
    ctx.save()
    ctx.rotate((i / 5) * Math.PI * 2)
    ctx.beginPath()
    ctx.ellipse(0, -0.62, 0.44, 0.56, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = rgba(P.blossomHeart, 1)
  ctx.beginPath()
  ctx.arc(0, 0, 0.22, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function drawBranch(ctx: CanvasRenderingContext2D, P: ScenePalette, b: VividGeometry['branches'][number]) {
  ctx.save()
  ctx.strokeStyle = rgba(P.twig, 0.96)
  ctx.lineWidth = b.thick
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(b.x0, b.y0)
  ctx.quadraticCurveTo(b.cx, b.cy, b.x1, b.y1)
  ctx.stroke()
  // 枝干高光
  ctx.strokeStyle = rgba(mix(P.twig, P.blossom, 0.35), 0.45)
  ctx.lineWidth = Math.max(1, b.thick * 0.25)
  ctx.beginPath()
  ctx.moveTo(b.x0, b.y0 - b.thick * 0.2)
  ctx.quadraticCurveTo(b.cx, b.cy - b.thick * 0.3, b.x1, b.y1 - b.thick * 0.2)
  ctx.stroke()
  ctx.restore()
}

/** 乌篷船 / 帆船：小剪影，缓慢移动 */
export function drawBoat(ctx: CanvasRenderingContext2D, P: ScenePalette, x: number, y: number, s: number, kind: 'wupeng' | 'sail', t: number, night: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.sin(t * 0.8 + x * 0.01) * 0.03)
  ctx.scale(s, s)
  ctx.globalAlpha = night ? 0.82 : 0.92
  // 船身
  ctx.fillStyle = rgba(P.wood, 1)
  ctx.beginPath()
  ctx.moveTo(-26, 0)
  ctx.quadraticCurveTo(-28, 6, -20, 7)
  ctx.lineTo(20, 7)
  ctx.quadraticCurveTo(28, 6, 26, 0)
  ctx.quadraticCurveTo(10, 4, 0, 4)
  ctx.quadraticCurveTo(-10, 4, -26, 0)
  ctx.closePath()
  ctx.fill()
  if (kind === 'wupeng') {
    // 乌篷
    ctx.fillStyle = rgba(P.tile, 1)
    ctx.beginPath()
    ctx.moveTo(-12, 4)
    ctx.quadraticCurveTo(-10, -10, 2, -10)
    ctx.quadraticCurveTo(14, -10, 14, 4)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = rgba(P.ridgeGold, 0.6)
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(-12, 4)
    ctx.quadraticCurveTo(-10, -10, 2, -10)
    ctx.quadraticCurveTo(14, -10, 14, 4)
    ctx.stroke()
  } else {
    // 帆
    ctx.strokeStyle = rgba(P.wood, 1)
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(0, 4)
    ctx.lineTo(0, -30)
    ctx.stroke()
    ctx.fillStyle = rgba(P.white, 0.95)
    ctx.beginPath()
    ctx.moveTo(2, -30)
    ctx.quadraticCurveTo(16, -16, 14, 0)
    ctx.lineTo(2, 0)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = rgba(P.wallDeep, 0.7)
    ctx.lineWidth = 1
    ctx.stroke()
  }
  ctx.restore()
}
