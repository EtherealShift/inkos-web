<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Mesh, Texture, WebGLRenderer, ShaderMaterial } from 'three'
const props = withDefaults(defineProps<{ active?: boolean }>(), { active: true })
const host = ref<HTMLElement | null>(null)
const ready = ref(false)
let disposed = false
let renderer: WebGLRenderer | undefined
let cleanup: (() => void) | undefined
let restart: (() => void) | undefined
let frame = 0
watch(() => props.active, () => restart?.())
onMounted(async () => {
  const container = host.value!
  const THREE = await import('three').catch(() => null)
  if (!THREE) return
  if (disposed) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const coarse = matchMedia('(pointer: coarse)').matches
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !coarse, powerPreference: 'low-power' }) }
  catch { return } // The vector painting remains visible without WebGL.
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.25 : 1.6))
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 60)
  camera.position.set(0, 0, 13)
  const textures: Texture[] = []
  const planes: Mesh[] = []
  let waterMaterial: ShaderMaterial | undefined
  let contextAvailable = true
  const loader = new THREE.TextureLoader()
  const layers = [
    { url: '/art/pond-distance.svg', z: -2.2, scale: 1.19 },
    { url: '/art/lotus-back.svg', z: -.8, scale: 1.07 },
    { url: '/art/lotus-front.svg', z: .65, scale: .95 },
  ]
  let inView = true, time = 0, previous = 0
  const target = new THREE.Vector2(), pointer = new THREE.Vector2(), zero = new THREE.Vector2()
  const render = (stamp = 0) => {
    frame = 0
    if (!contextAvailable) return
    const dt = Math.min((stamp - previous) / 1000 || 0, .05)
    previous = stamp
    if (!reduced.matches && props.active) time += dt
    pointer.lerp(reduced.matches ? zero : target, 1 - Math.exp(-4 * dt))
    camera.position.x = pointer.x * .48
    camera.position.y = pointer.y * .25
    camera.lookAt(0, 0, 0)
    planes.forEach((plane, i) => {
      plane.rotation.z = reduced.matches ? 0 : Math.sin(time * .32 + i) * .008
      plane.rotation.y = reduced.matches ? 0 : Math.sin(time * .23 + i) * .012
    })
    if (waterMaterial) waterMaterial.uniforms.uTime!.value = reduced.matches ? 0 : time
    scene.children.forEach(object => {
      if (object.userData.mist) object.position.x = Math.sin(time * .1 + object.userData.phase) * .9
    })
    renderer?.render(scene, camera)
    if (props.active && !reduced.matches && inView && !document.hidden) frame = requestAnimationFrame(render)
  }
  restart = () => { cancelAnimationFrame(frame); previous = performance.now(); render(previous) }
  const resize = () => {
    const { width, height } = container.getBoundingClientRect()
    renderer?.setSize(Math.max(width, 1), Math.max(height, 1), false)
    camera.aspect = Math.max(width, 1) / Math.max(height, 1)
    camera.position.z = camera.aspect < 1 ? 13 / camera.aspect : 13
    camera.updateProjectionMatrix()
    restart?.()
  }
  const move = (event: PointerEvent) => {
    if (coarse || reduced.matches) return
    const bounds = container.getBoundingClientRect()
    target.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2)
  }
  const leave = () => target.set(0, 0)
  const contextLost = (event: Event) => { event.preventDefault(); contextAvailable = false; ready.value = false; cancelAnimationFrame(frame) }
  const contextRestored = () => { contextAvailable = true; ready.value = true; restart?.() }
  const resizeObserver = new ResizeObserver(resize)
  const visibilityObserver = new IntersectionObserver(([entry]) => { inView = !!entry?.isIntersecting; restart?.() })
  resizeObserver.observe(container)
  visibilityObserver.observe(container)
  container.addEventListener('pointermove', move, { passive: true })
  container.addEventListener('pointerleave', leave)
  renderer.domElement.addEventListener('webglcontextlost', contextLost)
  renderer.domElement.addEventListener('webglcontextrestored', contextRestored)
  document.addEventListener('visibilitychange', restart)
  reduced.addEventListener('change', restart)
  cleanup = () => {
    resizeObserver.disconnect(); visibilityObserver.disconnect()
    container.removeEventListener('pointermove', move)
    container.removeEventListener('pointerleave', leave)
    document.removeEventListener('visibilitychange', restart!)
    reduced.removeEventListener('change', restart!)
    renderer?.domElement.removeEventListener('webglcontextlost', contextLost)
    renderer?.domElement.removeEventListener('webglcontextrestored', contextRestored)
    scene.traverse(object => {
      const mesh = object as Mesh
      mesh.geometry?.dispose()
      if (Array.isArray(mesh.material)) mesh.material.forEach(material => material.dispose())
      else mesh.material?.dispose()
    })
    textures.forEach(texture => texture.dispose())
  }
  try {
    for (const [index, layer] of layers.entries()) {
      const texture = await loader.loadAsync(layer.url)
      if (disposed) { texture.dispose(); return }
      texture.colorSpace = THREE.SRGBColorSpace
      textures.push(texture)
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(10 * layer.scale, 8 * layer.scale), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }))
      plane.position.z = layer.z; plane.renderOrder = index * 10
      planes.push(plane); scene.add(plane)
    }
    waterMaterial = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vUv; uniform float uTime;
        void main() {
          vec2 p = (vUv - vec2(.52, .46)) * vec2(1., 3.6);
          float radius = length(p);
          float wave = sin(radius * 62. - uTime * .8 + sin(p.x * 8.) * .5);
          float line = smoothstep(.92, 1., wave);
          float edge = (1. - smoothstep(.1, .55, radius)) * smoothstep(.03, .15, radius);
          gl_FragColor = vec4(.21, .42, .35, line * edge * .18);
        }`,
    })
    const water = new THREE.Mesh(new THREE.PlaneGeometry(11, 5), waterMaterial)
    water.position.set(0, -1.8, .8); water.renderOrder = 22; scene.add(water)
    const mistCanvas = document.createElement('canvas')
    mistCanvas.width = 512; mistCanvas.height = 512
    const ctx = mistCanvas.getContext('2d')!
    const gradient = ctx.createRadialGradient(256, 256, 0, 256, 256, 250)
    gradient.addColorStop(0, 'rgba(247,248,243,.76)')
    gradient.addColorStop(.45, 'rgba(247,248,243,.4)')
    gradient.addColorStop(1, 'rgba(247,248,243,0)')
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 512, 512)
    const mistTexture = new THREE.CanvasTexture(mistCanvas)
    mistTexture.colorSpace = THREE.SRGBColorSpace; textures.push(mistTexture)
    for (let i = 0; i < 3; i++) {
      const mist = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.5), new THREE.MeshBasicMaterial({ map: mistTexture, transparent: true, opacity: .48, depthWrite: false }))
      mist.position.set(0, -1.3 + i * 1.1, i === 0 ? 1 : -.4)
      mist.renderOrder = i === 0 ? 30 : 15
      mist.userData = { mist: true, phase: i * 2 }; scene.add(mist)
    }
    ready.value = true; resize()
  } catch {
    cleanup?.(); cleanup = undefined; cancelAnimationFrame(frame)
    renderer?.dispose(); renderer?.domElement.remove(); renderer = undefined
  }
})
onBeforeUnmount(() => {
  disposed = true; cancelAnimationFrame(frame); cleanup?.()
  renderer?.dispose(); renderer?.domElement.remove()
})
</script>
<template>
  <div ref="host" class="pond-scene" :class="{ 'pond-scene--ready': ready }" aria-hidden="true">
    <div class="pond-scene__fallback">
      <img src="/art/pond-distance.svg" alt="" />
      <img src="/art/lotus-back.svg" alt="" />
      <img src="/art/lotus-front.svg" alt="" />
    </div>
  </div>
</template>
