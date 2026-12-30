<script setup lang="ts">
/**
 * 动态水墨长卷：首屏全幅 Canvas 山水。
 * - 多层远山 / 中景 / 近岸缓慢漂移；云雾、墨点萤火、飞鸟、月晕（日晕）呼吸光。
 * - 鼠标视差：各层位移幅度不同；点击处墨晕、涟漪扩散。
 * - 夜读（data-theme=night）切换为夜空月色版；减少动态时只画一帧静态画面。
 * - 移动端减半粒子、取消鼠标视差；页面不可见 / 离屏时暂停；组件卸载清理全部监听。
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { themeState } from '@/lib/theme'

type Rgb = [number, number, number]
interface Palette {
  skyTop: Rgb; skyMid: Rgb; skyBottom: Rgb
  orbCore: Rgb; orbGlow: Rgb; orbRing: Rgb
  far: Rgb; mid: Rgb; near: Rgb; shore: Rgb
  mist: Rgb
  bird: Rgb
  firefly: Rgb; cinnabar: Rgb
  ink: Rgb
  grain: number
  night: number
}

const PAPER: Palette = {
  skyTop: [244, 238, 225], skyMid: [241, 233, 216], skyBottom: [238, 228, 208],
  orbCore: [236, 190, 140], orbGlow: [236, 190, 140], orbRing: [185, 151, 91],
  far: [100, 130, 122], mid: [58, 92, 84], near: [34, 58, 53], shore: [128, 148, 136],
  mist: [255, 250, 240],
  bird: [48, 72, 66],
  firefly: [216, 186, 126], cinnabar: [176, 58, 46],
  ink: [34, 48, 42],
  grain: .05,
  night: 0,
}

const NIGHT: Palette = {
  skyTop: [12, 19, 17], skyMid: [17, 26, 23], skyBottom: [21, 32, 28],
  orbCore: [236, 228, 200], orbGlow: [190, 208, 196], orbRing: [201, 168, 110],
  far: [58, 90, 84], mid: [38, 64, 58], near: [20, 37, 33], shore: [60, 88, 80],
  mist: [160, 186, 176],
  bird: [196, 184, 150],
  firefly: [232, 204, 132], cinnabar: [224, 124, 106],
  ink: [236, 229, 212],
  grain: .035,
  night: 1,
}

const rgba = (c: Rgb, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

interface Ridge { n: number; ys: number[] }
interface RidgeStrip { ridge: Ridge; tileWidth: number }
interface Firefly { x: number; y: number; r: number; speed: number; phase: number; drift: number; color: number }
interface Bird { speed: number; phase: number; size: number; delay: number; lane: number }
interface Ripple { x: number; y: number; age: number; life: number; maxR: number; kind: 'ink' | 'ring' }
interface Star { x: number; y: number; r: number; phase: number }
interface Cloud { x: number; y: number; w: number; speed: number; alpha: number }

const SPRITE_SIZE = 128
const FIREFLY_TINTS = 2

const host = ref<HTMLDivElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
let raf = 0
let cleanup: (() => void) | undefined

function tintSprite(sprite: HTMLCanvasElement, color: Rgb) {
  const tinted = document.createElement('canvas')
  tinted.width = sprite.width
  tinted.height = sprite.height
  const g = tinted.getContext('2d')
  if (!g) return tinted
  g.drawImage(sprite, 0, 0)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = `rgb(${color[0]},${color[1]},${color[2]})`
  g.fillRect(0, 0, tinted.width, tinted.height)
  return tinted
}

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
  let palette = night ? NIGHT : PAPER

  let w = 0, h = 0, dpr = 1
  let inView = true
  let time = 0
  let last = 0
  // 指针视差（-1..1），带缓动；触屏设备与减少动态时恒为 0
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }

  // 几何缓存：尺寸变化时重算
  let ridges: { far: RidgeStrip[]; mid: RidgeStrip[]; near: RidgeStrip; shore: RidgeStrip[]; water: RidgeStrip[] } | null = null
  let fireflies: Firefly[] = []
  let birds: Bird[] = []
  let stars: Star[] = []
  let clouds: Cloud[] = []
  let ripples: Ripple[] = []
  let grainPattern: CanvasPattern | null = null

  // 精灵缓存（尺寸变化时重建）：云雾 / 光晕 / 日晕光环
  let mistSprite: HTMLCanvasElement | null = null
  let glowSprite: HTMLCanvasElement | null = null
  let haloSprites: HTMLCanvasElement[] = []
  const fireflySprites: HTMLCanvasElement[][] = []

  function makeSprite(paint: (g: CanvasRenderingContext2D) => void) {
    const sprite = document.createElement('canvas')
    sprite.width = SPRITE_SIZE; sprite.height = SPRITE_SIZE
    const g = sprite.getContext('2d')
    if (g) paint(g)
    return sprite
  }

  function buildSprites() {
    const c = SPRITE_SIZE / 2
    mistSprite = tintSprite(makeSprite((g) => {
      const grad = g.createRadialGradient(c, c, 0, c, c, c)
      grad.addColorStop(0, 'rgba(255,255,255,.75)')
      grad.addColorStop(.45, 'rgba(255,255,255,.35)')
      grad.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = grad
      g.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE)
    }), palette.mist)
    glowSprite = tintSprite(makeSprite((g) => {
      const grad = g.createRadialGradient(c, c, 0, c, c, c)
      grad.addColorStop(0, 'rgba(255,255,255,.9)')
      grad.addColorStop(.32, 'rgba(255,255,255,.4)')
      grad.addColorStop(.68, 'rgba(255,255,255,.1)')
      grad.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = grad
      g.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE)
    }), palette.orbGlow)
    haloSprites = [0, 1, 2, 3].map((step): HTMLCanvasElement => {
      const core = makeSprite((g) => {
        const grad = g.createRadialGradient(c, c, c * step * .22, c, c, c * (step * .22 + .5))
        grad.addColorStop(0, night ? 'rgba(248,240,214,.98)' : 'rgba(250,226,192,.96)')
        grad.addColorStop(.62, night ? 'rgba(232,224,196,.9)' : 'rgba(236,190,140,.88)')
        grad.addColorStop(1, night ? 'rgba(232,224,196,0)' : 'rgba(236,190,140,0)')
        g.fillStyle = grad
        g.beginPath()
        g.arc(c, c, c * (step * .22 + .5), 0, Math.PI * 2)
        g.fill()
      })
      // 裁剪到圆形外沿，形成可缩放的圆盘
      const disc = document.createElement('canvas')
      disc.width = SPRITE_SIZE; disc.height = SPRITE_SIZE
      const dg = disc.getContext('2d')
      if (dg) {
        dg.drawImage(core, 0, 0)
        dg.globalCompositeOperation = 'destination-in'
        dg.beginPath()
        dg.arc(c, c, c * .62, 0, Math.PI * 2)
        dg.fillStyle = '#000'
        dg.fill()
      }
      return disc
    })
    fireflySprites.length = 0
    const alphas = [.35, .55, .8, 1]
    for (let tint = 0; tint < FIREFLY_TINTS; tint++) {
      const base = tint === 0 ? palette.firefly : palette.cinnabar
      const steps = alphas.map((alpha) => makeSprite((g) => {
        const grad = g.createRadialGradient(c, c, 0, c, c, c)
        grad.addColorStop(0, `rgba(255,255,255,${alpha})`)
        grad.addColorStop(.28, `rgba(255,255,255,${alpha * .45})`)
        grad.addColorStop(1, 'rgba(255,255,255,0)')
        g.fillStyle = grad
        g.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE)
      }))
      fireflySprites.push(steps.map((sprite) => tintSprite(sprite, base)))
    }
  }

  // 程序化山脊：若干峰包叠加，首尾自然回落，便于无缝横向平移
  function buildRidge(seed: number, baseY: number, amp: number, peaks: number, sharpness = 1.4, points = 120): Ridge {
    let s = seed % 2147483647
    if (s <= 0) s += 2147483646
    const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    // 一组宽窄不一的峰包
    const bumps = Array.from({ length: peaks }, () => ({
      c: .1 + rand() * .8,
      w: .1 + rand() * .16,
      h: .4 + rand() * .6,
    }))
    const ys: number[] = []
    for (let i = 0; i <= points; i++) {
      const t = i / points
      const edge = Math.min(1, t / .12) * Math.min(1, (1 - t) / .12)
      const soften = edge * edge * (3 - 2 * edge) * .75 + .25
      let v = 0
      for (const b of bumps) {
        const d = Math.abs(t - b.c) / b.w
        const ridgeVal = Math.exp(-Math.pow(d, 2) * sharpness) * b.h
        v = Math.max(v, ridgeVal)
      }
      // 长波起伏 + 细碎皴纹
      v += Math.sin(t * 7.3 + seed) * .06 + Math.sin(t * 19 + seed * 1.7) * .022 + Math.sin(t * 37 + seed * .3) * .008
      ys.push(baseY - amp * v * soften)
    }
    return { n: points, ys }
  }

  function buildGeometry() {
    const stripOf = (ridge: Ridge, tileWidth: number): RidgeStrip => ({ ridge, tileWidth })
    ridges = {
      far: [
        stripOf(buildRidge(11, h * .60, h * .20, 7, 1.5), w * 1.5),
        stripOf(buildRidge(29, h * .66, h * .15, 6, 1.3), w * 1.7),
      ],
      mid: [
        stripOf(buildRidge(47, h * .72, h * .18, 6, 1.6), w * 1.9),
        stripOf(buildRidge(71, h * .77, h * .13, 7, 1.4), w * 2.0),
      ],
      near: stripOf(buildRidge(97, h * .86, h * .12, 5, 1.7), w * 2.2),
      shore: [stripOf(buildRidge(131, h * .975, h * .03, 4, 1.2, 110), w * 2.3)],
      water: [stripOf(buildRidge(163, h * .905, h * .012, 5, 1.1, 100), w * 2.2)],
    }
    // 粒子数量：桌面 1×，触屏减半，避免低端设备过载
    const count = Math.round(46 * (coarse.matches ? .5 : 1))
    fireflies = Array.from({ length: count }, (_, i) => ({
      x: Math.random(),
      y: .3 + Math.random() * .66,
      r: .55 + Math.random() * 1.5,
      speed: .012 + Math.random() * .03,
      phase: Math.random() * Math.PI * 2,
      drift: .006 + Math.random() * .012,
      color: i % 9 === 0 ? 1 : 0,
    }))
    birds = Array.from({ length: coarse.matches ? 3 : 6 }, (_, i) => ({
      speed: .03 + Math.random() * .02,
      phase: Math.random() * Math.PI * 2,
      size: 5 + Math.random() * 5,
      delay: i * 1.7 + Math.random() * 1.5,
      lane: i,
    }))
    stars = Array.from({ length: coarse.matches ? 34 : 70 }, () => ({
      x: Math.random(),
      y: Math.random() * .5,
      r: .4 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
    }))
    clouds = Array.from({ length: 6 }, () => ({
      x: Math.random(),
      y: .38 + Math.random() * .34,
      w: .2 + Math.random() * .2,
      speed: .0035 + Math.random() * .0045,
      alpha: .1 + Math.random() * .1,
    }))
  }

  function buildGrain() {
    const tile = document.createElement('canvas')
    tile.width = 160; tile.height = 160
    const g = tile.getContext('2d')
    if (!g) { grainPattern = null; return }
    const image = g.createImageData(160, 160)
    for (let i = 0; i < image.data.length; i += 4) {
      const v = 90 + Math.random() * 165
      image.data[i] = v; image.data[i + 1] = v; image.data[i + 2] = v
      image.data[i + 3] = Math.random() * 34
    }
    g.putImageData(image, 0, 0)
    grainPattern = ctx.createPattern(tile, 'repeat')
  }

  function resize() {
    const rect = container.getBoundingClientRect()
    w = Math.max(1, Math.round(rect.width))
    h = Math.max(1, Math.round(rect.height))
    dpr = Math.min(window.devicePixelRatio || 1, coarse.matches ? 1.3 : 1.75)
    if (reduced.matches) dpr = Math.min(dpr, 1.25)
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
    cv.style.width = `${w}px`
    cv.style.height = `${h}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    buildSprites()
    buildGeometry()
    drawFrame(0)
  }

  const orb = () => ({ x: w * .74, y: h * .3, r: Math.min(w, h) * .08 })

  function drawSky(t: number) {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, rgba(palette.skyTop, 1))
    g.addColorStop(.55, rgba(palette.skyMid, 1))
    g.addColorStop(1, rgba(palette.skyBottom, 1))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)

    // 夜读：繁星闪烁
    if (palette.night > 0) {
      ctx.fillStyle = rgba([236, 229, 212], .36)
      for (const star of stars) {
        const twinkle = .35 + .65 * Math.abs(Math.sin(t * .7 + star.phase))
        ctx.globalAlpha = twinkle
        ctx.beginPath()
        ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    // 月晕 / 日晕呼吸光
    const o = orb()
    const breathe = 1 + Math.sin(t * .55) * .06
    if (glowSprite) {
      const size = o.r * 14 * breathe
      ctx.drawImage(glowSprite, o.x - size / 2, o.y - size / 2, size, size)
    }
    // 晕圈细线
    for (let i = 0; i < 2; i++) {
      ctx.beginPath()
      ctx.arc(o.x, o.y, o.r * (1.7 + i * .58) * (1 + Math.sin(t * .35 + i) * .012), 0, Math.PI * 2)
      ctx.strokeStyle = rgba(palette.orbRing, (night ? .22 : .3) - i * .09)
      ctx.lineWidth = 1
      ctx.stroke()
    }
    // 日 / 月圆盘（低分辨率逐步绘制精灵，表现模糊边缘）
    const disc = Math.max(1, Math.min(3, Math.round(o.r / 46)))
    const sprite = haloSprites[disc]
    if (sprite) {
      const size = o.r * 2.9 * (1 + Math.sin(t * .8 + 1) * .015)
      ctx.drawImage(sprite, o.x - size / 2, o.y - size / 2, size, size)
    }
  }

  /** 以横向平铺的条带绘制一层山：无缝循环，可做缓慢水平漂移与层级视差。 */
  function drawMountain(strip: RidgeStrip, scroll: number, alphaTop: number, alphaBottom: number, parallax: number, t: number) {
    const ridge = strip.ridge
    if (!ridge.ys.length) return
    const tile = strip.tileWidth
    const n = ridge.n
    const offset = (((scroll * tile + parallax * 36) % tile) + tile) % tile
    const startX = -offset
    let minY = Infinity
    for (const y of ridge.ys) if (y < minY) minY = y

    const tracePath = (lift = 0, wobble = 0) => {
      ctx.beginPath()
      ctx.moveTo(startX - 2, h)
      for (let i = 0; i <= n; i++) {
        const x = startX + (i / n) * tile
        const y = ridge.ys[i]! + lift + (wobble ? Math.sin(i * .16 + t * .3) * wobble : 0)
        ctx.lineTo(x, y)
      }
      ctx.lineTo(startX + tile + 2, h)
      ctx.closePath()
    }

    // 山体：自上而下淡出，配合留白
    const grad = ctx.createLinearGradient(0, minY, 0, h)
    grad.addColorStop(0, rgba(palette.far, alphaTop))
    grad.addColorStop(.5, rgba(palette.mid, alphaBottom * .72))
    grad.addColorStop(1, rgba(palette.mid, 0))
    ctx.fillStyle = grad
    tracePath()
    ctx.fill()

    // 山脊线：淡墨勾勒，轻微起伏
    ctx.beginPath()
    for (let i = 0; i <= n; i++) {
      const x = startX + (i / n) * tile
      const y = ridge.ys[i]! + Math.sin(i * .16 + t * .3) * .8
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = rgba(palette.mid, .32)
    ctx.lineWidth = 1
    ctx.stroke()
  }

  function drawMist(t: number, yBase: number, band: number, parallax: number, scaleFactor: number) {
    if (!mistSprite) return
    for (const c of clouds) {
      const cx = (((c.x + t * c.speed) % 1) + 1) % 1
      const px = (cx * 1.5 - .25 - parallax * .08) * w
      const py = yBase + (c.y - .5) * band * .6
      const cw = c.w * w * scaleFactor
      const ch = cw * (band / Math.max(1, w) + .12)
      ctx.globalAlpha = c.alpha * (night ? .8 : 1) * 1.6
      ctx.drawImage(mistSprite, px - cw / 2, py - ch / 2, cw, ch)
    }
    ctx.globalAlpha = 1
  }

  function drawClouds(t: number) {
    // 传统祥云：细线勾勒，缓慢漂移
    ctx.save()
    ctx.lineWidth = 1
    ctx.strokeStyle = rgba(palette.orbRing, night ? .16 : .3)
    for (let k = 0; k < 4; k++) {
      const cx = (((.12 + k * .26 + t * (.004 + k * .0012)) % 1.2) - .1) * w
      const cy = (.14 + (k % 2) * .07 + (k === 3 ? .05 : 0)) * h
      const s = (0.5 + (k % 3) * .16) * Math.min(w, h) / 700
      ctx.save()
      ctx.translate(cx, cy)
      ctx.scale(s * 1.6, s)
      ctx.beginPath()
      ctx.moveTo(-90, 0)
      ctx.bezierCurveTo(-70, -22, -40, -20, -34, -4)
      ctx.bezierCurveTo(-22, -30, 16, -32, 26, -6)
      ctx.bezierCurveTo(38, -22, 66, -18, 70, -2)
      ctx.bezierCurveTo(86, 0, 96, 6, 104, 10)
      ctx.bezierCurveTo(70, 4, 20, 8, -18, 6)
      ctx.bezierCurveTo(-44, 12, -72, 10, -90, 0)
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  }

  function drawWater(t: number, parallax: number) {
    const baseY = h * .84
    const g = ctx.createLinearGradient(0, baseY, 0, h)
    g.addColorStop(0, rgba(palette.mist, 0))
    g.addColorStop(.4, rgba(palette.mist, night ? .1 : .4))
    g.addColorStop(1, rgba(palette.mist, night ? .05 : .22))
    ctx.fillStyle = g
    ctx.fillRect(0, baseY, w, h - baseY)

    // 远山倒影：横向拉伸的淡墨条带
    if (ridges) {
      ctx.save()
      ridges.mid.forEach((strip, r) => {
        const ridge = strip.ridge
        const tile = strip.tileWidth
        const offset = (((t * .004 * tile + r * 220 - parallax * 30) % tile) + tile) % tile
        const startX = -offset
        ctx.beginPath()
        ctx.moveTo(startX - 2, h)
        for (let i = 0; i <= ridge.n; i++) {
          const x = startX + (i / ridge.n) * tile
          ctx.lineTo(x, h * .84 + (h * .84 - ridge.ys[i]!) * .3)
        }
        ctx.lineTo(startX + tile + 2, h)
        ctx.closePath()
        ctx.fillStyle = rgba(palette.mid, night ? .2 : .12)
        ctx.fill()
      })
      ctx.restore()
    }

    // 水波线：多条短弧线，视差 + 波动
    ctx.save()
    ctx.lineWidth = .9
    ctx.lineCap = 'round'
    for (let r = 0; r < 5; r++) {
      const y = baseY + (h - baseY) * (.2 + r * .16)
      const amp = 2 + r * .9
      const shift = t * (.012 + r * .006) - parallax * (.05 + r * .02)
      ctx.strokeStyle = rgba(palette.mid, (night ? .24 : .32) - r * .03)
      ctx.beginPath()
      const seg = 6
      for (let s = 0; s < seg; s++) {
        const x0 = (((s / seg + shift) % 1) + 1) % 1
        const x1 = Math.min(w, x0 * w + w / seg)
        const px0 = x0 * w
        ctx.moveTo(px0, y + Math.sin(t * .8 + s * 1.7 + r) * amp)
        ctx.quadraticCurveTo((px0 + x1) / 2, y + Math.sin(t * .8 + s * 1.7 + r + 1.2) * amp * 1.6, x1, y + Math.sin(t * .8 + (s + 1) * 1.7 + r) * amp)
      }
      ctx.stroke()
    }
    ctx.restore()
  }

  function drawFireflies(t: number, parallax: number) {
    for (const f of fireflies) {
      const x = (((f.x + t * f.speed * .06 + Math.sin(t * .4 + f.phase) * f.drift) % 1) + 1) % 1
      const y = f.y + Math.sin(t * .5 + f.phase * 1.3) * .015
      const px = x * w - parallax * 8
      const py = y * h
      const flicker = .35 + .65 * Math.abs(Math.sin(t * 1.6 + f.phase))
      const step = Math.min(3, Math.floor(flicker * 4))
      const sprite = fireflySprites[f.color]?.[step]
      if (!sprite) continue
      const size = f.r * 10
      ctx.drawImage(sprite, px - size / 2, py - size / 2, size, size)
      ctx.fillStyle = rgba(f.color ? palette.cinnabar : palette.firefly, .85 * flicker)
      ctx.beginPath()
      ctx.arc(px, py, f.r * .7, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  function drawBirds(t: number) {
    const cycle = 30
    ctx.save()
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    for (const b of birds) {
      const local = ((t + b.delay) % cycle) / cycle
      if (local > .62) continue
      const p = local / .62
      const startX = w * .46 + b.lane * 26
      const x = startX + p * w * 1.02 + pointer.x * 10
      const y = h * (.2 + (b.lane % 3) * .035) + Math.sin(p * 5.2) * 26 - p * 30 + pointer.y * 12 + Math.sin(t * 1.1 + b.phase) * 5
      const flap = Math.sin(t * 7 + b.phase) * .9
      const size = b.size * (1 - p * .25)
      const alpha = Math.min(1, p * 8) * Math.min(1, (1 - p) * 6) * (night ? .68 : .55)
      ctx.strokeStyle = rgba(palette.bird, alpha)
      ctx.fillStyle = rgba(palette.bird, alpha)
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(x - size * 1.8, y - flap * size * .55)
      ctx.quadraticCurveTo(x - size * .7, y - size * .55, x, y + size * .05)
      ctx.quadraticCurveTo(x + size * .7, y - size * .55, x + size * 1.8, y - flap * size * .55)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(x, y + size * .05, size * .24, size * .16, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  function drawRipples(dt: number) {
    if (!ripples.length) return
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]!
      r.age += dt
      const p = r.age / r.life
      if (p >= 1) { ripples.splice(i, 1); continue }
      const ease = 1 - (1 - p) ** 3
      const radius = r.maxR * ease
      const fade = 1 - p
      if (r.kind === 'ink') {
        const grad = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, radius)
        grad.addColorStop(0, rgba(palette.ink, .26 * fade))
        grad.addColorStop(.55, rgba(palette.ink, .12 * fade))
        grad.addColorStop(1, rgba(palette.ink, 0))
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.ellipse(r.x, r.y, radius, radius * .72, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = rgba(palette.ink, .36 * fade)
      ctx.lineWidth = 1.2 * fade + .4
      ctx.beginPath()
      ctx.ellipse(r.x, r.y, radius * 1.12, radius * .8, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeStyle = rgba(palette.ink, .2 * fade)
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.ellipse(r.x, r.y, radius * .7, radius * .5, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  function drawGrain() {
    if (!grainPattern || palette.grain <= 0) return
    ctx.save()
    ctx.globalAlpha = palette.grain
    ctx.fillStyle = grainPattern
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }

  function drawFrame(dt: number) {
    if (!ridges) return
    const t = time
    const px = pointer.x
    drawSky(t)
    drawClouds(t)
    // 远景（视差最小）→ 中景 → 水面 → 近景 → 水岸
    drawMountain(ridges.far[0]!, t * .0035, .32, .24, px * .25, t)
    drawMist(t, h * .62, .22, px * .3, 1)
    drawMountain(ridges.far[1]!, t * .0055, .3, .22, px * .45, t)
    drawMist(t, h * .72, .16, px * .55, 1.15)
    drawMountain(ridges.mid[0]!, t * .0085, .5, .38, px * .75, t)
    drawMountain(ridges.mid[1]!, t * .0115, .58, .46, px * 1.05, t)
    drawWater(t, px * 1.2)
    drawMountain(ridges.near, t * .016, night ? .92 : .86, .8, px * 1.4, t)
    drawMountain(ridges.shore[0]!, t * .022, night ? .95 : .9, .85, px * 1.7, t)
    drawBirds(t)
    drawFireflies(t, px)
    drawRipples(dt)
    drawGrain()
  }

  function frame(now: number) {
    raf = 0
    if (!inView || document.hidden) return
    const dt = Math.min((now - last) / 1000 || 0, .05)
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

  // 指针视差（仅精确指针设备且未开启减少动态）
  const onMove = (event: PointerEvent) => {
    if (coarse.matches || reduced.matches || event.pointerType === 'touch' || document.hidden) return
    const rect = container.getBoundingClientRect()
    pointer.tx = ((event.clientX - rect.left) / rect.width - .5) * 2
    pointer.ty = ((event.clientY - rect.top) / rect.height - .5) * 2
  }
  const onLeave = () => { pointer.tx = 0; pointer.ty = 0 }
  const onClick = (event: MouseEvent) => {
    const rect = container.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const maxR = Math.min(w, h) * (coarse.matches ? .32 : .42)
    ripples.push({ x, y, age: 0, life: reduced.matches ? 1.2 : 1.9, maxR, kind: 'ink' })
    ripples.push({ x, y, age: 0, life: reduced.matches ? .9 : 1.3, maxR: maxR * .7, kind: 'ring' })
    if (ripples.length > 14) ripples.splice(0, ripples.length - 14)
  }

  const onVisibility = () => { if (document.hidden) stop(); else start() }
  const onReducedChange = () => {
    if (reduced.matches) { stop(); pointer.x = 0; pointer.y = 0; pointer.tx = 0; pointer.ty = 0; time = 0; drawFrame(0) }
    else start()
  }
  let rebuildTimer = 0
  watch(themeState.isNight, (isNight) => {
    night = isNight
    palette = night ? NIGHT : PAPER
    buildSprites()
    buildGrain()
    drawFrame(0)
    start()
  })

  const resizeObserver = new ResizeObserver(() => {
    clearTimeout(rebuildTimer)
    rebuildTimer = window.setTimeout(resize, 100)
  })
  const intersection = new IntersectionObserver(([entry]) => {
    inView = !!entry?.isIntersecting
    if (inView) start(); else stop()
  }, { threshold: 0 })

  if (coarse.matches) container.classList.add('ink-scroll--coarse')
  buildSprites()
  buildGrain()
  resize()
  resizeObserver.observe(container)
  intersection.observe(container)
  window.addEventListener('pointermove', onMove, { passive: true })
  container.addEventListener('pointerleave', onLeave, { passive: true })
  container.addEventListener('click', onClick, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  reduced.addEventListener('change', onReducedChange)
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
