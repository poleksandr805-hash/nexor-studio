/*
 * Graphite silk background.
 * The fold pattern is adapted from the React Bits "Silk" component (https://reactbits.dev/backgrounds/silk,
 * MIT + Commons Clause), re-written as a single-pass WebGL1 shader without React/three.js so the
 * page stays light in Safari and the Instagram in-app browser.
 * - renders at reduced resolution and max 30 fps (the motion is slow anyway)
 * - pauses when the tab is hidden; reduced motion -> one static frame
 * - lime light is only a faint sheen on the crests
 */
(() => {
  const canvas = document.querySelector('[data-silk]')
  if (!canvas) return
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false })
  if (!gl) { document.documentElement.classList.add('no-silk'); return }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const coarse = matchMedia('(pointer: coarse)').matches

  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
  const fs = `precision highp float;
uniform vec2 uView;uniform float uTime;uniform vec2 uPointer;
const float e=2.71828182845904523536;
float noise(vec2 c){vec2 r=e*sin(e*c);return fract(r.x*r.y*(1.+c.x));}
vec2 rot(vec2 uv,float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c)*uv;}
float silk(vec2 vUv,float t){
  vec2 uv=rot(vUv*1.05,-0.32);
  vec2 tex=uv*1.05+vec2(0.6,0.15);
  tex.y+=0.03*sin(8.*tex.x-t);
  return .6+.4*sin(5.*(tex.x+tex.y+cos(3.*tex.x+5.*tex.y)+.02*t)+.35*sin(20.*(tex.x+tex.y-.1*t)));
}
void main(){
  vec2 vUv=gl_FragCoord.xy/uView;
  vec2 aspect=vec2(uView.x/uView.y,1.);
  vec2 q=vUv*aspect;
  float t=uTime;
  float pat=silk(q,t);
  vec2 st=vec2(1.5/uView.x,1.5/uView.y);
  float gx=silk(q+vec2(st.x,0.),t)-pat, gy=silk(q+vec2(0.,st.y),t)-pat;
  vec3 n=normalize(vec3(-gx*26.,-gy*26.,1.));
  vec3 L=normalize(vec3(-.55,.7,.85));
  float relief=1.+(dot(n,L)-L.z)*1.6;
  float k=clamp((pat-.2)/.8,0.,1.);
  vec3 graphite=vec3(.058,.061,.060);
  vec3 body=graphite*(.40+1.55*pow(k,1.7))*relief;
  float gloss=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),56.)*smoothstep(.4,.92,k);
  float crest=pow(k,9.);
  // lime is only a faint glint on the highest crests: near the pointer (desktop) and the upper-right zone
  vec2 pd=(vUv-uPointer)*aspect;
  float near=exp(-dot(pd,pd)*4.);
  float zone=smoothstep(1.1,.15,length((vUv-vec2(.86,.88))*aspect));
  vec3 lime=vec3(.765,1.,.012);
  vec3 col=body+vec3(.82,.84,.82)*gloss*.12+lime*(crest*.05+gloss*.06)*(.15+.85*max(zone,near));
  float vig=smoothstep(1.25,.25,length((vUv-.5)*vec2(1.,1.15)));
  col*=.62+.38*vig;
  col-=(noise(gl_FragCoord.xy)-.5)*.035;
  gl_FragColor=vec4(max(col,0.),1.);
}`
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null }
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs)
  const prog = gl.createProgram()
  if (!v || !f) { document.documentElement.classList.add('no-silk'); return }
  gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { document.documentElement.classList.add('no-silk'); return }
  gl.useProgram(prog)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const uView = gl.getUniformLocation(prog, 'uView'), uTime = gl.getUniformLocation(prog, 'uTime'), uPointer = gl.getUniformLocation(prog, 'uPointer')

  const scale = coarse ? 0.4 : 0.5
  let w = 0, h = 0
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2)
    // size from the layout viewport so the iOS URL bar collapsing doesn't force a resize every scroll
    const cw = canvas.clientWidth, ch = canvas.clientHeight
    const nw = Math.max(1, Math.round(cw * dpr * scale)), nh = Math.max(1, Math.round(ch * dpr * scale))
    if (nw === w && Math.abs(nh - h) < 4) return
    w = canvas.width = nw; h = canvas.height = nh
    gl.viewport(0, 0, w, h); gl.uniform2f(uView, w, h)
    if (!running) draw(start ? (performance.now() - start) / 1000 : 0)
  }
  const ptr = { x: 0.78, y: 0.72, tx: 0.78, ty: 0.72 }
  let raf = 0, running = false, last = 0, start = 0, flow = 0, lastT = 0, scrollingUntil = 0
  addEventListener('scroll', () => { scrollingUntil = performance.now() + 180 }, { passive: true })
  const draw = (t) => {
    ptr.x += (ptr.tx - ptr.x) * 0.04; ptr.y += (ptr.ty - ptr.y) * 0.04
    gl.uniform1f(uTime, t); gl.uniform2f(uPointer, ptr.x, ptr.y)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const loop = (now) => {
    raf = requestAnimationFrame(loop)
    // ~30 fps; while the page is being scrolled ~12 fps (slow fixed backdrop, frees the GPU for scrolling + video)
    if (now - last < (now < scrollingUntil ? 80 : 33)) return
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000); lastT = now
    last = now; flow += dt * 0.42
    draw(flow)
  }
  const play = () => { if (running || document.hidden || reduce.matches) return; running = true; lastT = 0; raf = requestAnimationFrame(loop) }
  const stop = () => { running = false; cancelAnimationFrame(raf) }

  addEventListener('resize', resize, { passive: true })
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()))
  reduce.addEventListener?.('change', () => (reduce.matches ? (stop(), draw(flow)) : play()))
  if (!coarse) addEventListener('pointermove', (e) => { ptr.tx = e.clientX / innerWidth; ptr.ty = 1 - e.clientY / innerHeight }, { passive: true })
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop() })
  canvas.addEventListener('webglcontextrestored', () => location.reload())

  start = performance.now()
  resize(); draw(4.0); flow = 4.0
  canvas.classList.add('is-ready')
  play()
  window.__silk = { get running() { return running } }
})()
