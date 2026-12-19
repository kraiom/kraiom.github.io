import { wake } from './water.js'

const button = document.querySelector('.plush')
const image = button.querySelector('img')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
document.querySelector('#year').textContent = new Date().getFullYear()
wake(document.querySelector('.water'), reduced)
let pose = { x: 0, y: 0, press: 0 }
let draw = () => {
  const { x, y, press } = pose
  image.style.transform = `perspective(700px) rotateX(${x*.5}rad) rotateY(${y*.48}rad) scale(${1+press*.07}, ${1-press*.11})`
}
let drag
function update(x, y, press) {
  pose = { x, y, press }
  draw(pose, reduced.matches)
}
const clamp = (n, max) => Math.max(-max, Math.min(max, n))
button.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0) return
  drag = { x: e.clientX, y: e.clientY, yaw: pose.y, pitch: pose.x }
  button.setPointerCapture(e.pointerId)
  update(pose.x, pose.y, 1)
}
window.addEventListener('pointermove', e => {
  if (!e.isPrimary) return
  if (!drag && (e.pointerType !== 'mouse' || reduced.matches)) return
  const box = button.getBoundingClientRect()
  if (drag) update(clamp(drag.pitch + 2*(e.clientY-drag.y)/box.height, .75), clamp(drag.yaw + 4*(e.clientX-drag.x)/box.width, 1.5), 1)
  else update(.55*Math.tanh((e.clientY-box.top-box.height/2)/(innerHeight*.34)), .95*Math.tanh((e.clientX-box.left-box.width/2)/(innerWidth*.32)), 0)
})
button.onlostpointercapture = () => { drag = null; update(0, 0, 0) }
document.documentElement.onpointerleave = () => { if (!drag) update(0, 0, 0) }
button.onkeydown = e => {
  const axes = { ArrowLeft: [0,-.36], ArrowRight: [0,.36], ArrowUp: [-.28,0], ArrowDown: [.28,0] }
  if (axes[e.key]) { e.preventDefault(); update(...axes[e.key], 0) }
}
button.onkeyup = e => { if (e.key.startsWith('Arrow')) update(0, 0, 0) }
button.onclick = e => {
  if (e.detail !== 0) return
  update(0, 0, 1)
  setTimeout(() => update(0, 0, 0), 180)
}
button.onblur = () => update(0, 0, 0)

const canvas = document.createElement('canvas')
const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
if (gl) {
  import('./whale.js').then(async ({ loadWhale }) => {
    const paint = await loadWhale(canvas, gl, button)
    draw = paint
    draw(pose, true)
    button.append(canvas)
    button.classList.add('ready')
    canvas.addEventListener('webglcontextlost', () => { button.classList.remove('ready') })
  }).catch(() => button.classList.remove('ready'))
}
