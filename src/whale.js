import * as T from 'three'

async function geometry() {
  const response = await fetch('/plush.mesh')
  if (!response.ok) throw new Error('Mesh unavailable')
  const data = await response.arrayBuffer()
  const [count, indices] = new Uint32Array(data, 0, 2)
  const xyz = Float32Array.from(new Int16Array(data, 8, count*3), n => n/128)
  const uv = new Float32Array(count*2)
  for (let i=0; i<count; i++) {
    uv[2*i] = .5 + xyz[3*i]/400
    uv[2*i+1] = .5 + xyz[3*i+1]/400
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(data, 8+count*6, indices), 1))
  geo.computeVertexNormals()
  return geo
}

export async function loadWhale(canvas, context, button) {
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.5), 3))
  const loader = new T.TextureLoader()
  const [geo, map, bumpMap, fibre] = await Promise.all([geometry(), loader.loadAsync('/panels.webp'), loader.loadAsync('/pile.webp'), loader.loadAsync('/fibre.png')])
  map.anisotropy = bumpMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  fibre.wrapS = fibre.wrapT = T.RepeatWrapping
  fibre.anisotropy = map.anisotropy
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(geo, new T.MeshPhysicalMaterial({ map, bumpMap, bumpScale: .4, roughness: 1, sheen: .65, sheenRoughness: .9, sheenColor: 0xe3d9c1 }))
  mesh.material.onBeforeCompile = shader => {
    shader.uniforms.fibre = { value: fibre }
    const varyings = 'varying vec3 fabricPoint; varying vec3 fabricNormal;\n'
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      fabricPoint = position / 86.0;
      fabricNormal = normal;
    `)
    shader.fragmentShader = varyings + 'uniform sampler2D fibre;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        vec3 weight = pow(abs(fabricNormal), vec3(4.0));
        weight /= max(dot(weight, vec3(1.0)), 0.0001);
        float pile = dot(weight, vec3(texture2D(fibre, fabricPoint.yz).r,
                                      texture2D(fibre, fabricPoint.zx).r,
                                      texture2D(fibre, fabricPoint.xy).r)) - 0.5;
        diffuseColor.rgb *= 1.0 + 0.75 * pile;
      `).replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        normal = perturbNormalArb(-vViewPosition, normal, 0.25 * vec2(dFdx(pile), dFdy(pile)), faceDirection);
      `)
  }
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-200, 200, 200, -200, 1, 1200)
  camera.position.z = 600
  scene.add(mesh, new T.HemisphereLight(0xfff6e7, 0x99afa8, 1.6))
  function lamp(color, intensity, x, y, z) {
    const lamp = new T.DirectionalLight(color, intensity)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
  lamp(0xfff6e9, 2.1, -3, 4, 4)
  lamp(0xd6e7e0, 1.5, 3, 2, -2)
  const render = () => renderer.render(scene, camera)
  function fit() { renderer.setSize(button.clientWidth, button.clientWidth, false); render() }
  new ResizeObserver(fit).observe(button)
  fit()
  let frame = 0, pressure = 0, target
  function tick() {
    const ease = n => Math.abs(n) < .001 ? n : .2*n
    mesh.rotation.x += ease(target.x - mesh.rotation.x)
    mesh.rotation.y += ease(target.y - mesh.rotation.y)
    pressure += ease(target.press - pressure)
    mesh.scale.set(1+.065*pressure, 1-.12*pressure, 1+.075*pressure)
    render()
    frame = mesh.rotation.x !== target.x || mesh.rotation.y !== target.y || pressure !== target.press ? requestAnimationFrame(tick) : 0
  }
  return (pose, instant) => {
    target = pose
    if (instant) { mesh.rotation.set(pose.x, pose.y, 0); pressure = pose.press }
    if (!frame) tick()
  }
}
