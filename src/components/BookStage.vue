<script setup lang="ts">
import type { Mesh, WebGLRenderer } from 'three'
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })
const host = ref<HTMLDivElement | null>(null)
let renderer: WebGLRenderer | undefined
let observer: ResizeObserver | undefined
let visibilityObserver: IntersectionObserver | undefined
let frame = 0
let cleanup: (() => void) | undefined

onMounted(async () => {
  const container = host.value
  if (!container) return
  const THREE = await import('three')
  if (!host.value) return

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const coarsePointer = window.matchMedia('(pointer: coarse)')
  const pointer = new THREE.Vector2()
  const pointerTarget = new THREE.Vector2()
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(props.compact ? 42 : 38, 1, 0.1, 100)
  camera.position.set(0, 0.12, props.compact ? 8.4 : 7.7)

  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !coarsePointer.matches, powerPreference: 'high-performance' })
  } catch {
    container.classList.add('book-stage--fallback')
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarsePointer.matches ? 1.15 : 1.5))
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.className = 'book-stage__canvas'
  renderer.domElement.setAttribute('aria-hidden', 'true')
  container.appendChild(renderer.domElement)

  scene.add(new THREE.HemisphereLight(0xfffbf2, 0x7d675d, 2.25))
  const keyLight = new THREE.DirectionalLight(0xffffff, 3.6)
  keyLight.position.set(-3, 4, 5)
  scene.add(keyLight)
  const warmLight = new THREE.PointLight(0xd7795a, 2.2, 11)
  warmLight.position.set(3.2, 0.6, 3.8)
  scene.add(warmLight)

  const sceneGroup = new THREE.Group()
  scene.add(sceneGroup)
  const book = new THREE.Group()
  book.position.set(props.compact ? 1.6 : 1.25, props.compact ? -0.1 : 0.02, 0)
  book.rotation.set(-0.055, -0.035, -0.025)
  sceneGroup.add(book)

  const pageMaterial = new THREE.MeshStandardMaterial({ color: 0xfff9ef, roughness: 0.86, metalness: 0, side: THREE.DoubleSide })
  const pageShadowMaterial = new THREE.MeshStandardMaterial({ color: 0xd7cbbb, roughness: 1, side: THREE.DoubleSide })
  const coverMaterial = new THREE.MeshStandardMaterial({ color: 0x304943, roughness: 0.78, metalness: 0.025 })
  const threadMaterial = new THREE.MeshStandardMaterial({ color: 0xc86c4e, roughness: 0.62, metalness: 0.04 })
  const inkMaterial = new THREE.LineBasicMaterial({ color: 0x60706b, transparent: true, opacity: 0.3 })

  const createPageGeometry = (side: number) => {
    const geometry = new THREE.PlaneGeometry(2.08, 2.82, 20, 24)
    const position = geometry.attributes.position
    for (let index = 0; index < position.count; index += 1) {
      const x = position.getX(index)
      const y = position.getY(index)
      const outer = Math.abs(x) / 1.04
      const centerLift = Math.max(0, 1 - Math.abs(y) / 1.41)
      position.setZ(index, outer * outer * 0.09 + centerLift * 0.018)
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.translate(side * 1.045, 0, 0)
    return geometry
  }

  const leftPage = new THREE.Mesh(createPageGeometry(-1), pageMaterial)
  const rightPage = new THREE.Mesh(createPageGeometry(1), pageMaterial.clone())
  leftPage.rotation.y = -0.025
  rightPage.rotation.y = 0.025
  book.add(leftPage, rightPage)

  for (const side of [-1, 1]) {
    for (let layer = 1; layer <= 4; layer += 1) {
      const sheet = new THREE.Mesh(createPageGeometry(side), pageShadowMaterial)
      sheet.position.set(side * layer * 0.012, -layer * 0.012, -0.035 - layer * 0.018)
      sheet.rotation.y = side * 0.025
      book.add(sheet)
    }
    const cover = new THREE.Mesh(new THREE.BoxGeometry(2.18, 2.94, 0.075), coverMaterial)
    cover.position.set(side * 1.09, -0.055, -0.14)
    cover.rotation.y = side * 0.025
    book.add(cover)
  }

  const createRules = (side: number) => {
    const points: number[] = []
    for (let row = 0; row < 8; row += 1) {
      const y = 0.92 - row * 0.22
      const start = side < 0 ? -1.78 : 0.32
      const end = side < 0 ? -0.32 : 1.78
      points.push(start, y, 0.115, end, y, 0.115)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    return new THREE.LineSegments(geometry, inkMaterial)
  }
  book.add(createRules(-1), createRules(1))

  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.38, 0.14),
    new THREE.Vector3(-0.085, -1.03, 0.18),
    new THREE.Vector3(0.085, -0.68, 0.18),
    new THREE.Vector3(-0.085, -0.32, 0.18),
    new THREE.Vector3(0.085, 0.04, 0.18),
    new THREE.Vector3(-0.085, 0.4, 0.18),
    new THREE.Vector3(0.085, 0.76, 0.18),
    new THREE.Vector3(-0.085, 1.1, 0.18),
    new THREE.Vector3(0, 1.41, 0.14),
  ])
  book.add(new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 72, 0.024, 6, false), threadMaterial))

  const bookmark = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.06, 0.018), threadMaterial)
  bookmark.position.set(1.56, -0.92, 0.16)
  bookmark.rotation.z = -0.055
  book.add(bookmark)

  const seal = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 8, 36), threadMaterial)
  seal.position.set(-1.35, -0.6, 0.16)
  book.add(seal)

  const orbitGroup = new THREE.Group()
  orbitGroup.position.copy(book.position)
  sceneGroup.add(orbitGroup)

  // 一方砚台压在书页前景：书承载内容，砚承载“砚知”的品牌记忆。
  const inkstone = new THREE.Group()
  inkstone.position.set(-1.18, -1.08, 0.34)
  inkstone.rotation.z = -0.14
  sceneGroup.add(inkstone)

  const stoneMaterial = new THREE.MeshStandardMaterial({ color: 0x233a38, roughness: 0.92, metalness: 0.03 })
  const inkPoolMaterial = new THREE.MeshStandardMaterial({ color: 0x071312, roughness: 0.2, metalness: 0.18 })
  const inkstoneBody = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.17, 16, 64), stoneMaterial)
  inkstoneBody.scale.set(1.45, 0.78, 0.72)
  inkstone.add(inkstoneBody)
  const inkPool = new THREE.Mesh(new THREE.CircleGeometry(0.58, 64), inkPoolMaterial)
  inkPool.position.z = 0.035
  inkPool.scale.set(1.38, 0.72, 1)
  inkstone.add(inkPool)

  const rippleMaterial = new THREE.MeshBasicMaterial({ color: 0x72948c, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
  const inkRipple = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.135, 48), rippleMaterial)
  inkRipple.position.z = 0.052
  inkRipple.scale.y = 0.72
  inkstone.add(inkRipple)

  const brush = new THREE.Group()
  brush.position.set(-0.15, 0.24, 0.2)
  brush.rotation.z = -0.86
  const brushHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.62, 12), threadMaterial)
  const brushTip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.34, 14), inkPoolMaterial)
  brushTip.position.y = -0.96
  brush.add(brushHandle, brushTip)
  inkstone.add(brush)
  ;[
    { radiusX: 2.95, radiusY: 1.55, rotation: 0.2, opacity: 0.2 },
    { radiusX: 3.35, radiusY: 1.9, rotation: -0.34, opacity: 0.1 },
  ].forEach(({ radiusX, radiusY, rotation, opacity }) => {
    const curve = new THREE.EllipseCurve(0, 0, radiusX, radiusY, 0, Math.PI * 2, false, 0)
    const points = curve.getPoints(96).map((point) => new THREE.Vector3(point.x, point.y, -0.7))
    const material = new THREE.LineBasicMaterial({ color: 0xc86c4e, transparent: true, opacity })
    const orbit = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), material)
    orbit.rotation.z = rotation
    orbitGroup.add(orbit)
  })

  const particleCount = coarsePointer.matches ? (props.compact ? 220 : 420) : (props.compact ? 420 : 960)
  const particlePositions = new Float32Array(particleCount * 3)
  const particleColors = new Float32Array(particleCount * 3)
  const rust = new THREE.Color(0xc86c4e)
  const green = new THREE.Color(0x38534d)
  for (let index = 0; index < particleCount; index += 1) {
    const stride = index * 3
    const radius = 1.5 + Math.pow(Math.random(), 0.64) * 5.2
    const angle = Math.random() * Math.PI * 2
    particlePositions[stride] = Math.cos(angle) * radius + (props.compact ? 1.2 : 0.7)
    particlePositions[stride + 1] = Math.sin(angle) * radius * 0.55 + (Math.random() - 0.5) * 0.7
    particlePositions[stride + 2] = -2.8 + Math.random() * 3.4
    const color = Math.random() > 0.74 ? rust : green
    particleColors[stride] = color.r
    particleColors[stride + 1] = color.g
    particleColors[stride + 2] = color.b
  }
  const particleGeometry = new THREE.BufferGeometry()
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3))
  particleGeometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3))
  const particleMaterial = new THREE.PointsMaterial({
    size: coarsePointer.matches ? 0.024 : 0.032,
    transparent: true,
    opacity: props.compact ? 0.32 : 0.5,
    depthWrite: false,
    sizeAttenuation: true,
    vertexColors: true,
  })
  const particles = new THREE.Points(particleGeometry, particleMaterial)
  sceneGroup.add(particles)

  let inView = true
  const resize = () => {
    const rect = container.getBoundingClientRect()
    camera.aspect = Math.max(1, rect.width) / Math.max(1, rect.height)
    camera.updateProjectionMatrix()
    renderer?.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false)
    const narrow = rect.width < 760
    book.position.x = props.compact ? (narrow ? 0.8 : 1.65) : (narrow ? 0.65 : 1.28)
    book.scale.setScalar(props.compact ? (narrow ? 0.78 : 0.88) : (narrow ? 0.82 : 1))
    orbitGroup.position.copy(book.position)
    orbitGroup.scale.copy(book.scale)
  }
  const pointerMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect()
    pointerTarget.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
    pointerTarget.y = -((event.clientY - rect.top) / rect.height - 0.5) * 2
  }
  const pointerLeave = () => pointerTarget.set(0, 0)

  const render = (time = 0) => {
    pointer.lerp(pointerTarget, reduced.matches ? 0.03 : 0.055)
    book.rotation.x = -0.055 + pointer.y * 0.065
    book.rotation.y = -0.035 + pointer.x * 0.095
    book.rotation.z = -0.025 - pointer.x * 0.018
    book.position.y = (props.compact ? -0.1 : 0.02) + (reduced.matches ? 0 : Math.sin(time * 0.00072) * 0.035)
    rightPage.rotation.y = 0.025 + (reduced.matches ? 0 : Math.sin(time * 0.00105) * 0.018)
    particles.rotation.z = time * 0.000012
    particles.rotation.y = pointer.x * 0.018
    orbitGroup.rotation.z = reduced.matches ? 0 : Math.sin(time * 0.00018) * 0.08
    inkstone.rotation.x = pointer.y * 0.045
    inkstone.rotation.y = pointer.x * 0.055
    const ripplePhase = reduced.matches ? 0.55 : 0.5 + Math.sin(time * 0.0015) * 0.22
    inkRipple.scale.set(1 + ripplePhase, (1 + ripplePhase) * 0.72, 1)
    rippleMaterial.opacity = reduced.matches ? 0.22 : 0.22 + Math.sin(time * 0.0015) * 0.12
    camera.position.x += (pointer.x * 0.18 - camera.position.x) * 0.035
    camera.position.y += (0.12 + pointer.y * 0.12 - camera.position.y) * 0.035
    camera.lookAt(props.compact ? 0.65 : 0.45, 0, 0)
    renderer?.render(scene, camera)
    if (!reduced.matches && inView && document.visibilityState === 'visible') frame = requestAnimationFrame(render)
  }
  const restart = () => {
    cancelAnimationFrame(frame)
    if (!reduced.matches && inView && document.visibilityState === 'visible') frame = requestAnimationFrame(render)
    else render()
  }

  observer = new ResizeObserver(() => { resize(); render() })
  observer.observe(container)
  visibilityObserver = new IntersectionObserver(([entry]) => {
    inView = entry?.isIntersecting ?? true
    restart()
  }, { rootMargin: '120px' })
  visibilityObserver.observe(container)
  container.addEventListener('pointermove', pointerMove, { passive: true })
  container.addEventListener('pointerleave', pointerLeave, { passive: true })
  document.addEventListener('visibilitychange', restart)
  reduced.addEventListener('change', restart)
  cleanup = () => {
    container.removeEventListener('pointermove', pointerMove)
    container.removeEventListener('pointerleave', pointerLeave)
    document.removeEventListener('visibilitychange', restart)
    reduced.removeEventListener('change', restart)
    scene.traverse((object) => {
      const mesh = object as Mesh
      mesh.geometry?.dispose()
      if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose())
      else mesh.material?.dispose()
    })
  }

  resize()
  render()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
  visibilityObserver?.disconnect()
  cleanup?.()
  if (renderer) {
    renderer.renderLists.dispose()
    renderer.dispose()
    renderer.domElement.remove()
  }
  renderer = undefined
})
</script>

<template><div ref="host" class="book-stage" aria-hidden="true" /></template>
