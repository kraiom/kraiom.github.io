import * as THREE from 'three'
import './style.css'

const stage = document.querySelector('#whale-stage')
document.querySelector('#year').textContent = new Date().getFullYear()

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  try {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.65
    stage.append(renderer.domElement)
    stage.classList.add('has-webgl')

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
    camera.position.set(0, 0, 10)
    scene.add(new THREE.HemisphereLight(0xe8e9ff, 0x546091, 2.5))
    const key = new THREE.DirectionalLight(0xffe5d6, 3.5)
    key.position.set(-4, 6, 7)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0x9caeff, 3)
    rim.position.set(4, 2, -5)
    scene.add(rim)

    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const context = canvas.getContext('2d')
    const pixels = context.createImageData(256, 256)
    let seed = 2815
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      const shade = 115 + (seed % 105)
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = shade
      pixels.data[i + 3] = 255
    }
    context.putImageData(pixels, 0, 0)
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(3, 2)
    const plush = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.97, bumpMap: texture, bumpScale: 0.018 })
    const blue = plush(0x8da5f2)
    const cream = plush(0xffe9d8)
    const coral = plush(0xffa899)
    const pink = plush(0xf1a5be)
    const dark = new THREE.MeshStandardMaterial({ color: 0x172341, roughness: 0.28 })
    const shine = new THREE.MeshBasicMaterial({ color: 0xffffff })
    const seam = new THREE.MeshStandardMaterial({ color: 0xe7d6e8, roughness: 1 })
    const sphere = new THREE.SphereGeometry(1, 48, 32)
    const whale = new THREE.Group()
    scene.add(whale)

    function oval(material, position, scale, rotation = 0) {
      const mesh = new THREE.Mesh(sphere, material)
      mesh.position.set(...position)
      mesh.scale.set(...scale)
      mesh.rotation.z = rotation
      whale.add(mesh)
      return mesh
    }

    function paddedShape(points, material, depth = 0.12) {
      const shape = new THREE.Shape()
      shape.moveTo(...points[0])
      for (const segment of points.slice(1)) shape.bezierCurveTo(...segment)
      const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.09, bevelSegments: 4, curveSegments: 18
      }), material)
      whale.add(mesh)
      return mesh
    }

    function stitchedLine(points, material, radius = 0.014) {
      const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)))
      const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, radius, 6, false), material)
      whale.add(line)
    }

    oval(pink, [0.55, -0.7, -0.4], [0.85, 0.28, 0.4], -0.7)
    oval(blue, [2.05, 0.38, -0.1], [0.68, 0.3, 0.38], 0.48)
    paddedShape([[2.18, 0.47], [2.61, 0.7, 2.72, 1.17, 2.78, 1.58], [3.23, 1.27, 3.32, 0.9, 3.03, 0.62], [3.45, 0.99, 3.76, 0.82, 3.85, 0.43], [3.51, 0.16, 2.8, 0.14, 2.18, 0.47]], pink, 0.2).position.z = -0.2
    paddedShape([[0.56, 0.7], [0.62, 1.12, 0.93, 1.38, 1.29, 1.45], [1.29, 1.08, 1.16, 0.81, 0.96, 0.62], [0.82, 0.58, 0.68, 0.61, 0.56, 0.7]], coral, 0.14).position.z = -0.3
    oval(blue, [0, 0, 0], [2.05, 1.13, 0.98], -0.06)
    oval(cream, [-0.07, -0.53, 0.26], [1.76, 0.67, 0.79], 0.04)
    paddedShape([[-0.3, -0.4], [-0.54, -0.82, -0.92, -1.22, -1.45, -1.49], [-1.34, -0.9, -1.14, -0.48, -0.73, -0.3], [-0.52, -0.28, -0.4, -0.32, -0.3, -0.4]], coral, 0.2).position.z = 0.92
    stitchedLine([[-0.48, -0.44, 1.25], [-0.67, -0.65, 1.19], [-0.89, -0.94, 1.1], [-1.12, -1.22, 0.99]], seam, 0.012)
    oval(dark, [-1.23, 0.2, 0.84], [0.095, 0.12, 0.055])
    oval(shine, [-1.255, 0.25, 0.89], [0.029, 0.035, 0.015])
    oval(pink, [-1.52, -0.09, 0.81], [0.18, 0.095, 0.03])
    stitchedLine([[-1.86, -0.31, 0.43], [-1.68, -0.38, 0.63], [-1.49, -0.32, 0.77]], dark, 0.014)
    oval(dark, [-0.48, 1.07, 0.15], [0.1, 0.015, 0.045])

    let width = 0
    let height = 0
    function resize() {
      const bounds = stage.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.position.z = width < 550 ? 12.8 : width < 850 ? 11.2 : 10
      camera.updateProjectionMatrix()
    }
    new ResizeObserver(resize).observe(stage)
    resize()

    let targetX = -0.12
    let targetY = -0.22
    let dragging = false
    let lastX = 0
    let lastY = 0
    stage.addEventListener('pointerdown', (event) => {
      dragging = true
      lastX = event.clientX
      lastY = event.clientY
      stage.setPointerCapture(event.pointerId)
    })
    stage.addEventListener('pointerup', () => { dragging = false })
    stage.addEventListener('pointercancel', () => { dragging = false })
    stage.addEventListener('pointermove', (event) => {
      if (dragging) {
        targetY = THREE.MathUtils.clamp(targetY + (event.clientX - lastX) * 0.006, -0.9, 0.9)
        targetX = THREE.MathUtils.clamp(targetX + (event.clientY - lastY) * 0.004, -0.4, 0.4)
        lastX = event.clientX
        lastY = event.clientY
      } else if (event.pointerType === 'mouse') {
        const bounds = stage.getBoundingClientRect()
        targetY = -0.22 + ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.65
        targetX = -0.12 + ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.28
      }
    })
    const clock = new THREE.Clock()
    function frame() {
      requestAnimationFrame(frame)
      if (document.hidden || !width || !height) return
      const time = clock.getElapsedTime()
      whale.rotation.y = THREE.MathUtils.lerp(whale.rotation.y, targetY, 0.055)
      whale.rotation.x = THREE.MathUtils.lerp(whale.rotation.x, targetX, 0.055)
      whale.rotation.z = Math.sin(time * 0.7) * 0.035 - 0.06
      whale.position.y = Math.sin(time * 0.8) * 0.09
      renderer.render(scene, camera)
    }
    frame()
  } catch (error) {
    stage.querySelector('canvas')?.remove()
    stage.classList.remove('has-webgl')
    console.warn('3D preview unavailable; showing illustrated whale.', error)
  }
}
