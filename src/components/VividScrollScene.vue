<script setup lang="ts">
/**
 * 明艳国潮 · 千里江山 × 故宫 —— 首页首屏全幅 Canvas 长卷（全原创绘制，无外部图片）。
 *
 * 画面分层：青空/夜空 → 日月光晕 → 祥云 → 青绿远山 + 山脊长城 → 建筑群（故宫殿宇 / 祈年殿 /
 * 多层楼阁 / 石拱桥小亭 / 园林白墙月洞门）→ 水面（波光、锦鲤、乌篷船、帆船）→ 前景梅枝、
 * 飘落花瓣 → 仙鹤、灯笼。
 *
 * 坐标：以 960 宽「设计像素」为基准，按视口等比铺满（不足 640 高则补足，下缘裁切）；
 * 底图四周各留一条擦除带，任何视差位移都不会露出空白。
 *
 * 性能：静态底图离屏缓存，每帧只做少量合成与动态元素；rAF 驱动，页面不可见 / 离屏暂停；
 * 触屏减粒子、限 DPR；prefers-reduced-motion 只绘一帧静态画面；卸载清理全部监听。
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { themeState } from '@/lib/theme'
import {
  buildVividGeometry, createRand, drawBlossom, drawBoat, drawBranch, drawBridge, drawCloud, drawCrane, drawGarden,
  drawKoi, drawLantern, drawMountain, drawPagoda, drawPalace, drawPines, drawSky, drawStars, drawSun, drawTemple,
  drawWall, drawWaterBase, drawWaterLines,
  type Crane, type Koi, type Rgb, type ScenePalette, type VividGeometry,
} from './vivid-scene-paint'

const DAY: ScenePalette = {
  skyTop: [64, 160, 214], skyMid: [138, 204, 236], skyBottom: [226, 243, 248],
  sunCore: [255, 248, 214], sunMid: [251, 206, 92], sunGlow: [255, 196, 96], sunHalo: [226, 160, 20],
  moon: false,
  mountFar: [156, 200, 222], mountMid: [34, 130, 164], mountNear: [28, 128, 112],
  ridgeGold: [212, 160, 23],
  wallBody: [226, 178, 92], wallShade: [158, 112, 52], wallCap: [244, 210, 130], wallLine: [255, 230, 156],
  cloudFill: [255, 255, 255], cloudLine: [212, 160, 23],
  waterTop: [86, 196, 184], waterMid: [40, 148, 156], waterBottom: [20, 102, 122],
  wave: [255, 255, 255], glint: [255, 228, 132],
  wall: [196, 54, 40], wallDeep: [140, 36, 30], wallLight: [232, 96, 68],
  roof: [214, 160, 22], roofShade: [158, 106, 24], roofLight: [248, 214, 90],
  templeRoof: [40, 96, 148], templeShade: [24, 62, 104], templeLight: [96, 156, 198],
  stone: [242, 236, 220], stoneShade: [188, 176, 154], white: [252, 248, 240], tile: [58, 68, 78], tileShade: [38, 46, 56],
  wood: [128, 58, 38], woodLight: [172, 92, 56], window: [58, 84, 96], windowLit: [236, 150, 52],
  column: [196, 54, 40], columnShade: [140, 36, 30],
  lantern: [214, 58, 40], lanternLight: [255, 130, 64], lanternTassel: [236, 170, 20],
  crane: [255, 255, 255], craneTip: [36, 40, 48], craneCrown: [214, 56, 44],
  plum: [150, 84, 52], blossom: [255, 200, 214], blossomDeep: [246, 136, 160], blossomHeart: [236, 170, 22], twig: [88, 46, 34],
  koiA: [238, 88, 38], koiB: [248, 242, 232], koiPatch: [196, 48, 32], koiFin: [255, 190, 130],
  reflect: [110, 140, 150], reflectAlt: [212, 160, 23], windowGlow: [255, 196, 90],
  kind: [40, 120, 140],
  grain: 0.045,
  night: false,
}

const NIGHT: ScenePalette = {
  skyTop: [8, 18, 50], skyMid: [18, 36, 86], skyBottom: [40, 74, 126],
  sunCore: [252, 246, 222], sunMid: [232, 231, 208], sunGlow: [140, 170, 220], sunHalo: [212, 200, 160],
  moon: true,
  mountFar: [32, 54, 96], mountMid: [24, 74, 104], mountNear: [18, 72, 80],
  ridgeGold: [214, 180, 96],
  wallBody: [66, 74, 116], wallShade: [42, 48, 84], wallCap: [92, 100, 138], wallLine: [214, 180, 96],
  cloudFill: [130, 152, 200], cloudLine: [196, 180, 132],
  waterTop: [24, 58, 92], waterMid: [16, 42, 76], waterBottom: [8, 20, 44],
  wave: [170, 200, 230], glint: [246, 206, 120],
  wall: [116, 34, 44], wallDeep: [76, 22, 34], wallLight: [148, 56, 54],
  roof: [178, 132, 38], roofShade: [118, 86, 28], roofLight: [216, 170, 72],
  templeRoof: [34, 72, 128], templeShade: [20, 44, 88], templeLight: [72, 116, 172],
  stone: [130, 126, 136], stoneShade: [82, 82, 100], white: [176, 176, 190], tile: [48, 54, 72], tileShade: [28, 32, 46],
  wood: [86, 46, 44], woodLight: [118, 68, 58], window: [30, 38, 58], windowLit: [246, 160, 58],
  column: [152, 44, 48], columnShade: [104, 30, 38],
  lantern: [232, 92, 50], lanternLight: [255, 178, 96], lanternTassel: [246, 196, 84],
  crane: [236, 236, 228], craneTip: [22, 26, 42], craneCrown: [226, 90, 64],
  plum: [108, 76, 96], blossom: [238, 208, 220], blossomDeep: [214, 138, 170], blossomHeart: [214, 180, 96], twig: [56, 42, 58],
  koiA: [240, 128, 74], koiB: [218, 214, 206], koiPatch: [206, 78, 56], koiFin: [246, 176, 116],
  reflect: [40, 80, 110], reflectAlt: [196, 160, 80], windowGlow: [255, 186, 84],
  kind: [150, 190, 220],
  grain: 0.03,
  night: true,
}

interface Ripple { x: number; y: number; age: number; life: number; maxR: number; kind: 'glow' | 'ring' | 'ring2' }
interface Petal { x: number; y: number; vx: number; vy: number; rot: number; vr: number; s: number; kind: number; sway: number; phase: number }
interface Star { x: number; y: number; r: number; phase: number }

const VW = 960
/** 设计最小高度：宽屏时保证天地水比例（超出部分裁掉下缘） */
const MIN_VH = 640
/** 底图四周擦除带宽度（设计像素），远大于最大视差位移 */
const BAND = 50
const PAD = 90

const host = ref<HTMLDivElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
let cleanup: (() => void) | undefined

onMounted(() => {
  const hostEl = host.value
  const canvasEl = canvas.value
  if (!hostEl || !canvasEl) return
  const container: HTMLDivElement = hostEl
  const cv: HTMLCanvasElement = canvasEl
  const raw = cv.getContext('2d', { alpha: false })
  if (!raw) return
  const ctx: CanvasRenderingContext2D = raw

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const coarse = window.matchMedia('(pointer: coarse)')
  let night = themeState.isNight.value
  let palette: ScenePalette = night ? NIGHT : DAY

  let w = 0, h = 0, dpr = 1, vh = MIN_VH, s = 1
  let inView = true
  let time = 0
  let last = 0
  let raf = 0
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }

  let geo: VividGeometry | null = null
  const cloudDefs = [
    { y: 0.1, s: 0.72, speed: 0.004, alpha: 0.55, span: 1.35 },
    { y: 0.05, s: 1.05, speed: 0.0028, alpha: 0.46, span: 1.55 },
    { y: 0.17, s: 0.82, speed: 0.0036, alpha: 0.5, span: 1.45 },
    { y: 0.27, s: 0.6, speed: 0.0048, alpha: 0.36, span: 1.3 },
    { y: 0.3, s: 0.9, speed: 0.0032, alpha: 0.42, span: 1.6 },
  ]
  const bandDefs = [
    { y: 0.425, s: 1.35, speed: 0.0022, alpha: 0.2, span: 1.5 },
    { y: 0.465, s: 1.15, speed: 0.0026, alpha: 0.18, span: 1.7 },
  ]
  let stars: Star[] = []
  let petals: Petal[] = []
  let kois: Koi[] = []
  let cranes: Crane[] = []
  let ripples: Ripple[] = []
  let grainPattern: CanvasPattern | null = null
  let backCanvas: HTMLCanvasElement | null = null
  let backKey = ''

  const rgba = (c: Rgb, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

  function buildGeometry() {
    geo = buildVividGeometry(VW, vh, 2026)
    const rand = createRand(77)
    stars = Array.from({ length: coarse.matches ? 36 : 84 }, () => ({
      x: rand(), y: rand() * 0.56, r: 0.4 + rand() * 1.25, phase: rand() * Math.PI * 2,
    }))
    petals = []
    const petalCount = reduced.matches ? 0 : coarse.matches ? 9 : 24
    for (let i = 0; i < petalCount; i++) {
      petals.push({
        x: -PAD + rand() * (VW + PAD * 2), y: rand() * (vh + 120) - 120,
        vx: -5 - rand() * 9, vy: 14 + rand() * 16,
        rot: rand() * Math.PI * 2, vr: (rand() - 0.5) * 1.6,
        s: 3.0 + rand() * 3.0, kind: rand() < 0.5 ? 0 : 1,
        sway: 0.4 + rand() * 1.0, phase: rand() * Math.PI * 2,
      })
    }
    kois = []
    const koiCount = coarse.matches ? 2 : 4
    for (let i = 0; i < koiCount; i++) {
      kois.push({
        x: 160 + rand() * 640, y: geo.baseY + 36 + rand() * Math.max(0, Math.min(vh, 720) - geo.baseY - 80),
        dir: rand() < 0.5 ? 1 : -1, speed: 9 + rand() * 14, phase: rand() * Math.PI * 2,
        size: 9 + rand() * 5, color: i % 2, bob: rand() * 10,
      })
    }
    cranes = Array.from({ length: coarse.matches ? 2 : 4 }, (_, i) => ({
      x: -90 + rand() * (VW + 180), y: 92 + rand() * 150, dir: i % 2 === 0 ? 1 : -1, speed: 22 + rand() * 14,
      phase: rand() * Math.PI * 2, size: 8 + rand() * 3, delay: 0,
    }))
  }

  function resize() {
    const rect = container.getBoundingClientRect()
    w = Math.max(1, Math.round(rect.width))
    h = Math.max(1, Math.round(rect.height))
    dpr = Math.min(window.devicePixelRatio || 1, coarse.matches ? 1.35 : 1.8)
    if (reduced.matches) dpr = Math.min(dpr, 1.4)
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
    cv.style.width = `${w}px`
    cv.style.height = `${h}px`
    s = w / VW
    vh = Math.max(MIN_VH, h / s)
    buildGeometry()
    buildGrain()
    buildBackdrop()
    drawFrame(0)
  }

  function buildGrain() {
    const size = 160
    const tile = document.createElement('canvas')
    tile.width = size; tile.height = size
    const g = tile.getContext('2d')
    if (!g) { grainPattern = null; return }
    const img = g.createImageData(size, size)
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 110 + Math.random() * 120
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v
      img.data[i + 3] = Math.random() * 32
    }
    g.putImageData(img, 0, 0)
    grainPattern = ctx.createPattern(tile, 'repeat')
  }

  /** 静态底图（含四周擦除带）：只在尺寸 / 主题变化时重建 */
  function buildBackdrop() {
    if (!geo) return
    const key = `${w}x${h}:${palette.night ? 'n' : 'd'}`
    if (backKey === key && backCanvas) return
    backKey = key
    const c = document.createElement('canvas')
    c.width = Math.round((VW + PAD * 2) * dpr)
    c.height = Math.round((vh + PAD * 2) * dpr)
    const g = c.getContext('2d')
    if (!g) return
    const P = palette
    g.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr)

    // 1) 天空（整幅铺满缓存）
    drawSky(g, P, VW + PAD * 2, vh + PAD * 2, 0)
    eraseBands(g)
    // 2) 远山（淡）→ 小松 → 中景山 → 长城 → 近山
    drawMountain(g, P, geo.far, vh, P.mountFar, P.night ? 0.86 : 0.9, 0.78, 0.5, [3, 7], 0)
    drawPines(g, P, geo.far, geo.pines)
    drawMountain(g, P, geo.mid, vh, P.mountMid, 0.97, 0.9, 0.72, [11, 17], 0)
    drawWall(g, P, geo, 1)
    drawMountain(g, P, geo.near, vh, P.mountNear, 0.97, 0.92, 0.5, [23, 31], 0)
    // 3) 水面底色
    drawWaterBase(g, P, VW + PAD * 2, vh + PAD, geo.baseY)
    // 4) 水中明暗色块（建筑倒影意象）
    for (const [cx, width, color, height] of [
      [geo.jl.x, 190, P.wall, 96], [geo.tt.x, 120, P.templeRoof, 90], [geo.hl.x, 84, P.roof, 84], [geo.bridge.x, 180, P.stone, 46],
    ] as [number, number, Rgb, number][]) {
      const grad = g.createLinearGradient(0, geo.baseY, 0, geo.baseY + height)
      grad.addColorStop(0, rgba(color, P.night ? 0.22 : 0.16))
      grad.addColorStop(1, rgba(color, 0))
      g.fillStyle = grad
      g.fillRect(cx - width / 2, geo.baseY, width, height)
    }
    // 5) 建筑群（自远而近）
    drawGarden(g, P, geo.garden.x, geo.garden.y)
    drawPagoda(g, P, geo.hl.x, geo.hl.y, true)
    drawPalace(g, P, geo.jl.x, geo.jl.y, true)
    drawTemple(g, P, geo.tt.x, geo.tt.y, true)
    drawBridge(g, P, geo.bridge.x, geo.bridge.y)
    // 6) 水面波纹（静态底纹）
    drawWaterLines(g, P, VW + PAD * 2, vh + PAD, geo.baseY, 0, 0)
    // 7) 前景梅枝 + 花簇
    for (const b of geo.branches) drawBranch(g, P, b)
    for (const bl of geo.blossoms) drawBlossom(g, P, bl.x, bl.y, bl.s / 6, bl.rot, bl.kind)
    // 8) 夜读：窗格暖光
    if (P.night) {
      for (const win of geo.windows) {
        const glow = g.createRadialGradient(win.x, win.y, 0, win.x, win.y, 22)
        glow.addColorStop(0, rgba(P.windowGlow, 0.55))
        glow.addColorStop(1, rgba(P.windowGlow, 0))
        g.fillStyle = glow
        g.beginPath()
        g.arc(win.x, win.y, 22, 0, Math.PI * 2)
        g.fill()
      }
    }
    // 9) 四周擦除带
    eraseBands(g)
    backCanvas = c
  }

  /** 擦除底图四周的 BAND 宽条带（视差后的区域由动态层补画） */
  function eraseBands(g: CanvasRenderingContext2D) {
    g.save()
    g.fillStyle = '#000'
    g.fillRect(-PAD, -PAD, VW + PAD * 2, BAND)
    g.fillRect(-PAD, vh + BAND - 1, VW + PAD * 2, PAD + BAND)
    g.fillRect(-PAD, -PAD, BAND, vh + PAD * 2)
    g.fillRect(VW + BAND - 1, -PAD, PAD + BAND, vh + PAD * 2)
    g.restore()
  }

  function drawFrame(dt: number) {
    if (!geo || !backCanvas) return
    const P = palette
    const t = time
    const px = pointer.x
    const py = pointer.y
    /** 视差系数（屏幕像素） */
    const K = 14
    const preScale = 1.1
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'

    // 静态底图：整张铺在屏幕上，底图内 (PAD, PAD) 对齐视口 (0,0)
    ctx.drawImage(backCanvas, -PAD * s, -PAD * s, (VW + PAD * 2) * s, (vh + PAD * 2) * s)

    /** 进入设计坐标：以视口中心为锚点缩放，并叠加视差 / 预放大 */
    const enter = (kx: number, ky = kx, pscale = 1) => {
      const vx = w / 2 - (VW * s * pscale) / 2 + px * kx
      const vy = h / 2 - (vh * s * pscale) / 2 + py * ky
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.translate(vx, vy)
      ctx.scale(s * pscale, s * pscale)
    }

    /** 动态层的四周补图（仅当该层被预放大时） */
    const patchEdges = () => {
      ctx.save()
      // 天空补边
      drawSky(ctx, P, VW + 240, vh + 240, t)
      ctx.restore()
    }

    // 星空（夜读，屏幕坐标）
    if (P.night) {
      ctx.save()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawStars(ctx, w, h, t, stars)
      ctx.restore()
    }

    // 太阳 / 月亮（呼吸光晕）
    enter(K * 0.5)
    drawSun(ctx, P, VW * 0.745, vh * 0.2, vh * 0.058, t)

    // 祥云漂移（远层）
    enter(K * 0.6)
    for (const c of cloudDefs) {
      const x = (((t * c.speed) % 1) + 1) % 1 * (VW * c.span + 200) - 100
      drawCloud(ctx, P, { x: 0, y: 0, s: c.s, speed: 0, alpha: c.alpha * (P.night ? 0.9 : 1) }, x, c.y * vh + Math.sin(t * 0.2 + c.y * 30) * 4)
    }
    // 山间云带（中景）
    enter(K * 0.8)
    for (const c of bandDefs) {
      const x = (((t * c.speed + c.y) % 1) + 1) % 1 * (VW * c.span + 260) - 130
      drawCloud(ctx, P, { x: 0, y: 0, s: c.s, speed: 0, alpha: c.alpha * (P.night ? 0.75 : 1) }, x, c.y * vh)
    }

    // 城墙流光：沿城墙的金色虚线缓缓推进
    enter(K * 0.9)
    ctx.save()
    ctx.strokeStyle = rgba(P.wallLine, P.night ? 0.4 : 0.5)
    ctx.lineWidth = 1.2
    ctx.setLineDash([16, 26])
    ctx.lineDashOffset = -t * 14
    ctx.beginPath()
    geo.wallPath.forEach((y, i) => {
      const x = 400 + i
      if (i === 0) ctx.moveTo(x, y - 12.6)
      else ctx.lineTo(x, y - 12.6)
    })
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()


    // 水面波光闪烁
    enter(K * 1.1)
    ctx.save()
    for (let i = 0; i < 46; i++) {
      const fx = (Math.sin(i * 12.9898) * 43758.5453) % 1
      const x = ((fx + 1) % 1) * VW + Math.sin(t * 0.2 + i) * 6
      const y = geo.baseY + (vh - geo.baseY) * (0.04 + (i % 8) * 0.115 + 0.02 * Math.sin(i * 3.1 + t * 0.5))
      const len = 7 + (i % 5) * 5
      const tw = 0.2 + 0.8 * Math.abs(Math.sin(t * 1.4 + i * 1.7))
      ctx.strokeStyle = rgba(P.glint, (P.night ? 0.26 : 0.5) * tw)
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + len, y)
      ctx.stroke()
    }
    ctx.restore()

    // 乌篷船 / 帆船（沿水面缓慢漂移）
    enter(K * 1.1)
    const boatSpan = VW + 140
    const bx1 = ((-20 + ((t * 4.2) % boatSpan)) + boatSpan) % boatSpan - 70
    const bx2 = ((-20 + ((VW - (t * 3.0 + 120) % boatSpan) + boatSpan * 2) % boatSpan)) - 70
    drawBoat(ctx, P, bx1, geo.baseY + 34, 1.0, 'wupeng', t, P.night)
    drawBoat(ctx, P, bx2, geo.baseY + 60, 0.92, 'sail', t * 0.8, P.night)

    // 锦鲤 + 水面涟漪
    enter(K * 1.1)
    for (const k of kois) {
      if (k.dir > 0 && k.x > VW + 70) k.x = -70
      if (k.dir < 0 && k.x < -70) k.x = VW + 70
      const ring = 0.5 + 0.5 * Math.sin(t * 0.8 + k.phase)
      ctx.strokeStyle = rgba(P.wave, (P.night ? 0.14 : 0.22) * ring)
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.ellipse(k.x, k.y + Math.sin(t * 1.2 + k.phase) * 4 + 6, k.size * 2.4 + ring * 8, k.size * 0.7 + ring * 2, 0, 0, Math.PI * 2)
      ctx.stroke()
      drawKoi(ctx, P, k, t, dt)
    }

    // 仙鹤（空中）
    enter(K * 1.2)
    for (const c of cranes) {
      if (c.dir > 0 && c.x > VW + 150) { c.x = -130; c.y = 92 + Math.random() * 150 }
      if (c.dir < 0 && c.x < -150) { c.x = VW + 130; c.y = 92 + Math.random() * 150 }
      drawCrane(ctx, P, c, t, dt, P.night)
    }

    // 灯笼（檐角，轻轻摇曳；夜读发光）
    enter(K * preScale, K * preScale, preScale)
    for (const l of geo.lanterns) {
      const swing = Math.sin(t * 0.9 + l.anchor * 20) * 0.06
      ctx.save()
      ctx.translate(l.x, l.y)
      ctx.rotate(swing)
      ctx.translate(-l.x, -l.y)
      drawLantern(ctx, P, l.x, l.y, l.scale, t, l.anchor * 20, P.night)
      ctx.restore()
    }

    // 飘落花瓣（前景，视差最大）
    enter(K * 1.55, K * 1.3)
    for (const p of petals) {
      p.x += (p.vx + Math.sin(t * 0.9 + p.phase) * 8) * dt
      p.y += p.vy * dt
      p.rot += p.vr * dt
      if (p.y > vh + 30) { p.y = -30 - Math.random() * 60; p.x = -PAD + Math.random() * (VW + PAD * 2) }
      if (p.x < -PAD - 30) p.x = VW + PAD + 30
      drawBlossom(ctx, P, p.x + Math.sin(t * 1.4 + p.phase) * p.sway * 6, p.y, p.s / 6, p.rot, p.kind, P.night ? 0.85 : 0.95)
    }

    // 点击涟漪 / 金色光晕（屏幕坐标）
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    for (const r of ripples) {
      r.age += dt
      const p = r.age / r.life
      if (p >= 1) continue
      const ease = 1 - (1 - p) ** 3
      const rad = r.maxR * ease
      const fade = 1 - p
      if (r.kind === 'glow') {
        const grad = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, rad)
        grad.addColorStop(0, rgba(P.lanternLight, 0.34 * fade))
        grad.addColorStop(0.55, rgba(P.sunHalo, 0.16 * fade))
        grad.addColorStop(1, rgba(P.sunHalo, 0))
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.strokeStyle = rgba(r.kind === 'ring' ? P.glint : P.sunHalo, (r.kind === 'ring' ? 0.62 : 0.36) * fade)
        ctx.lineWidth = r.kind === 'ring' ? 1.6 * fade + 0.4 : 1
        ctx.beginPath()
        ctx.ellipse(r.x, r.y, rad * (r.kind === 'ring' ? 1.15 : 0.8), rad * 0.72, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    if (ripples.length) ripples = ripples.filter((r) => r.age < r.life)

    // 颗粒质感
    if (grainPattern && P.grain > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.save()
      ctx.globalAlpha = P.grain
      ctx.fillStyle = grainPattern
      ctx.fillRect(0, 0, w, h)
      ctx.restore()
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function frame(now: number) {
    raf = 0
    if (!inView || document.hidden) return
    const dt = Math.min((now - last) / 1000 || 0, 0.05)
    last = now
    time += dt
    const ease = 1 - Math.exp(-4.5 * dt)
    pointer.x += (pointer.tx - pointer.x) * ease
    pointer.y += (pointer.ty - pointer.y) * ease
    drawFrame(dt)
    raf = requestAnimationFrame(frame)
  }

  function start() {
    cancelAnimationFrame(raf)
    raf = 0
    if (reduced.matches || !inView || document.hidden) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
  function stop() { cancelAnimationFrame(raf); raf = 0 }

  const onMove = (event: PointerEvent) => {
    if (coarse.matches || reduced.matches || event.pointerType === 'touch' || document.hidden) return
    const rect = container.getBoundingClientRect()
    pointer.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2
    pointer.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2
  }
  const onLeave = () => { pointer.tx = 0; pointer.ty = 0 }
  const onClick = (event: MouseEvent) => {
    const rect = container.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const maxR = Math.min(w, h) * (coarse.matches ? 0.3 : 0.4)
    ripples.push({ x, y, age: 0, life: reduced.matches ? 1 : 1.6, maxR, kind: 'glow' })
    ripples.push({ x, y, age: 0, life: reduced.matches ? 0.8 : 1.2, maxR: maxR * 0.82, kind: 'ring' })
    ripples.push({ x, y, age: 0.1, life: reduced.matches ? 1 : 1.5, maxR: maxR * 0.55, kind: 'ring2' })
    if (ripples.length > 18) ripples.splice(0, ripples.length - 18)
    if (reduced.matches) drawFrame(0.016)
  }
  const onVisibility = () => { if (document.hidden) stop(); else start() }
  const onReducedChange = () => {
    if (reduced.matches) { stop(); pointer.x = 0; pointer.y = 0; pointer.tx = 0; pointer.ty = 0; drawFrame(0) }
    else start()
  }
  const onCoarseChange = () => {
    container.classList.toggle('ink-scroll--coarse', coarse.matches)
  }

  watch(themeState.isNight, (isNight) => {
    night = isNight
    palette = night ? NIGHT : DAY
    buildBackdrop()
    drawFrame(0)
    start()
  })

  let rebuildTimer = 0
  const resizeObserver = new ResizeObserver(() => {
    clearTimeout(rebuildTimer)
    rebuildTimer = window.setTimeout(resize, 100)
  })
  const intersection = new IntersectionObserver(([entry]) => {
    inView = !!entry?.isIntersecting
    if (inView) start(); else stop()
  }, { threshold: 0 })

  if (coarse.matches) container.classList.add('ink-scroll--coarse')
  resize()
  resizeObserver.observe(container)
  intersection.observe(container)
  window.addEventListener('pointermove', onMove, { passive: true })
  container.addEventListener('pointerleave', onLeave, { passive: true })
  container.addEventListener('click', onClick, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  reduced.addEventListener('change', onReducedChange)
  coarse.addEventListener('change', onCoarseChange)
  start()

  cleanup = () => {
    stop()
    clearTimeout(rebuildTimer)
    resizeObserver.disconnect()
    intersection.disconnect()
    window.removeEventListener('pointermove', onMove)
    container.removeEventListener('pointerleave', onLeave)
    container.removeEventListener('click', onClick)
    document.removeEventListener('visibilitychange', onVisibility)
    reduced.removeEventListener('change', onReducedChange)
    coarse.removeEventListener('change', onCoarseChange)
    ripples = []
  }
})

onBeforeUnmount(() => {
  cleanup?.()
  cleanup = undefined
})
</script>

<template>
  <div ref="host" class="ink-scroll" aria-hidden="true">
    <canvas ref="canvas" class="ink-scroll__canvas"></canvas>
  </div>
</template>
