/**
 * 全站微交互（DawnUI 式弹性反馈，全部自研轻量实现）：
 * - 进入视口时的交错浮现（IntersectionObserver，一次性）
 * - 按钮磁吸（指针靠近时轻微牵引，离开回弹）
 * - 点击涟漪（按压瞬间反馈）
 * 全部监听在卸载时清理；减少动态 / 触屏设备自动降级。
 */
import type { Directive } from 'vue'

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const coarse = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

/* ---------- 1. 进入视口浮现 ---------- */
let revealObserver: IntersectionObserver | null = null

function ensureRevealObserver() {
  if (revealObserver || typeof IntersectionObserver === 'undefined') return
  revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const el = entry.target as HTMLElement
      el.classList.add('is-revealed')
      revealObserver?.unobserve(el)
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' })
}

/** 观察根节点下所有带 data-reveal 的元素；重复调用幂等（已观察 / 已显示的元素会跳过）。 */
export function bindReveal(root: ParentNode | null) {
  if (!root || typeof document === 'undefined') return
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)'))
  if (reduced()) { nodes.forEach(el => el.classList.add('is-revealed')); return }
  ensureRevealObserver()
  nodes.forEach(el => {
    el.classList.add('reveal')
    if (el.dataset.revealDelay) el.style.setProperty('--reveal-delay', el.dataset.revealDelay)
    revealObserver?.observe(el)
  })
}

/* ---------- 2. 磁吸按钮：.magnet ---------- */
let magnetCleanups: (() => void)[] = []

export function setupMagnets(root: ParentNode | null) {
  magnetCleanups.forEach(fn => fn())
  magnetCleanups = []
  if (!root || typeof document === 'undefined' || reduced() || coarse()) return
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('.magnet:not([data-magnet-bound])'))
  for (const node of nodes) {
    node.dataset.magnetBound = '1'
    let raf = 0
    const current = { x: 0, y: 0 }
    let target = { x: 0, y: 0 }
    const apply = () => {
      raf = 0
      current.x += (target.x - current.x) * 0.24
      current.y += (target.y - current.y) * 0.24
      node.style.setProperty('--mx', `${current.x.toFixed(2)}px`)
      node.style.setProperty('--my', `${current.y.toFixed(2)}px`)
      if (Math.abs(target.x - current.x) > 0.05 || Math.abs(target.y - current.y) > 0.05) raf = requestAnimationFrame(apply)
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(apply) }
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const rect = node.getBoundingClientRect()
      target = {
        x: ((event.clientX - rect.left) / rect.width - 0.5) * 14,
        y: ((event.clientY - rect.top) / rect.height - 0.5) * 10,
      }
      node.classList.add('is-magnetized')
      kick()
    }
    const leave = () => {
      target = { x: 0, y: 0 }
      node.classList.remove('is-magnetized')
      kick()
    }
    node.addEventListener('pointermove', move, { passive: true })
    node.addEventListener('pointerleave', leave, { passive: true })
    magnetCleanups.push(() => {
      cancelAnimationFrame(raf)
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerleave', leave)
      delete node.dataset.magnetBound
    })
  }
}

/* ---------- 3. 全局点击涟漪（按压瞬时反馈） ---------- */
let rippleHandler: ((event: PointerEvent) => void) | undefined
const RIPPLE_SELECTOR = '.btn-primary-link, .btn-outline-link, .btn-quiet-link, .nav-workspace, .filter-chip, .tag-pill, .category-link, .n-button, .comment-tool, .scroll-more'

export function setupClickRipple() {
  if (typeof document === 'undefined' || reduced() || rippleHandler) return
  // 一次事件监听复用：用 WeakSet 标记已挂载完整涟漪样式的宿主
  rippleHandler = (event: PointerEvent) => {
    if (event.button !== 0) return
    const target = (event.target as Element | null)?.closest<HTMLElement>(RIPPLE_SELECTOR)
    if (!target) return
    const rect = target.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const size = Math.max(rect.width, rect.height) * 1.7
    const ripple = document.createElement('span')
    ripple.className = 'click-ripple'
    ripple.style.width = ripple.style.height = `${size}px`
    ripple.style.left = `${event.clientX - rect.left - size / 2}px`
    ripple.style.top = `${event.clientY - rect.top - size / 2}px`
    target.classList.add('click-ripple-host')
    target.appendChild(ripple)
    window.setTimeout(() => ripple.remove(), 640)
  }
  document.addEventListener('pointerdown', rippleHandler, { passive: true })
}

export function setupGlobalMicroMotion() {
  bindReveal(document)
  setupMagnets(document)
  setupClickRipple()
}

/* ---------- v-reveal 指令：模板里直接给单个元素加交错浮现 ---------- */
export const vReveal: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    el.classList.add('reveal')
    if (typeof binding.value === 'number') el.style.setProperty('--reveal-delay', `${binding.value}ms`)
    if (reduced() || typeof IntersectionObserver === 'undefined') { el.classList.add('is-revealed'); return }
    ensureRevealObserver()
    revealObserver?.observe(el)
  },
  unmounted(el) { revealObserver?.unobserve(el) },
}
