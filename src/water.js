export function wake(canvas, reduced) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const flecks = []
  let w, h, cells, old, surface, vx, vy, pixels, previous, frame, lastMove, lastTick

  function reset() {
    cancelAnimationFrame(frame)
    frame = previous = 0
    cells = Math.max(3, Math.max(innerWidth, innerHeight) / 430)
    w = canvas.width = Math.ceil(innerWidth / cells)
    h = canvas.height = Math.ceil(innerHeight / cells)
    old = new Float32Array(w*h)
    surface = new Float32Array(w*h)
    vx = new Float32Array(w*h)
    vy = new Float32Array(w*h)
    flecks.length = 0
    pixels = ctx.createImageData(w, h)
  }

  function render(now) {
    if (now - lastMove > 2400 || reduced.matches) return reset()
    frame = requestAnimationFrame(render)
    if (now - lastTick < 16) return
    lastTick = now
    const fade = Math.min(1, (2400 - now + lastMove) / 650)
    for (let y=1; y<h-1; y++) {
      for (let i=y*w+1, end=(y+1)*w-1; i<end; i++) {
        const p = surface[i]
        const lap = surface[i-1]+surface[i+1]+surface[i-w]+surface[i+w]-4*p
        const driftX = vx[i] *= .955
        const driftY = vy[i] *= .955
        const drift = Math.abs(driftX)*(surface[i-Math.sign(driftX)]-p)
                    + Math.abs(driftY)*(surface[i-w*Math.sign(driftY)]-p)
        old[i] = .977*p + .08*lap + .3*drift
        const density = Math.min(1, p)
        const sheen = Math.min(.65, 4*Math.abs(surface[i-1]-surface[i+1]+surface[i-w]-surface[i+w]))
        const j = i*4
        pixels.data[j] = 53+125*sheen
        pixels.data[j+1] = 100+94*sheen
        pixels.data[j+2] = 95+82*sheen
        pixels.data[j+3] = density*(95+90*sheen)*fade
      }
    }
    ;[surface, old] = [old, surface]
    ctx.putImageData(pixels, 0, 0)
    for (let n=flecks.length-1; n>=0; n--) {
      const f = flecks[n], age = (now-f.born)/1450
      if (age>=1 || f.x<1 || f.x>=w-1 || f.y<1 || f.y>=h-1) { flecks.splice(n,1); continue }
      const i = Math.floor(f.y)*w+Math.floor(f.x)
      f.x += vx[i]*1.8 + .15*Math.cos(f.phase+age*5)
      f.y += vy[i]*1.8 + .15*Math.sin(f.phase+age*5)
      const glint = .42+.58*Math.sin(f.phase+age*4)**2
      ctx.fillStyle = `rgba(182,222,207,${.7*(1-age)*glint})`
      ctx.fillRect(f.x,f.y,.64,.64)
    }
  }

  reset()
  window.addEventListener('resize', reset)
  reduced.addEventListener('change', reset)
  document.documentElement.addEventListener('pointerleave', () => { previous = null })
  window.addEventListener('pointermove', e => {
    if (!e.isPrimary || reduced.matches) return
    const x = e.clientX/cells, y = e.clientY/cells, now = performance.now()
    if (previous && now-lastMove < 180) {
      const dx = x-previous.x, dy = y-previous.y
      const distance = Math.hypot(dx, dy)
      const radius = Math.min(210, Math.max(98, innerWidth*.14))/cells
      const count = Math.max(1, Math.ceil(distance/(radius*.32)))
      const strength = 1-Math.exp(-distance/(count*radius)*2.5)
      for (let n=1; n<=count; n++) {
        const cx = previous.x+dx*n/count, cy = previous.y+dy*n/count
        if (distance>0) {
          const amount = distance/count*.8
          for (let k=0; k<Math.floor(amount+Math.random()) && flecks.length<500; k++) {
            const angle = Math.random()*2*Math.PI, r = radius*.72*Math.sqrt(Math.random())
            flecks.push({ x:cx+r*Math.cos(angle), y:cy+r*Math.sin(angle), phase:angle, born:now })
          }
        }
        for (let iy=Math.max(1, Math.floor(cy-radius)); iy<=Math.min(h-2,cy+radius); iy++) {
          const v = (iy-cy)/radius
          const curl = .14*Math.sin(v*4+cx*.024) + .08*Math.cos(cy*.035+v*7)
          for (let ix=Math.max(1, Math.floor(cx-radius*1.23)); ix<=Math.min(w-2,cx+radius*1.23); ix++) {
            const u = (ix-cx)/radius+curl
            const falloff = Math.max(0, 1-u*u-v*v)
            const i = iy*w+ix
            const pull = strength*falloff**2
            surface[i] += (1-surface[i])*pull
            vx[i] += pull*(dx/(distance||1)-v*.7-vx[i])
            vy[i] += pull*(dy/(distance||1)+u*.7-vy[i])
          }
        }
      }
      if (!frame) { lastTick = 0; frame = requestAnimationFrame(render) }
    }
    previous = {x, y}
    lastMove = now
  }, { passive: true })
}
