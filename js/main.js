/* NEXOR STUDIO portfolio — motion layer.
 * GSAP 3.15 + ScrollTrigger + SplitText, Lenis 1.3 (desktop pointer only).
 * Rules: content readable without JS, reduced motion = no choreography, only visible videos play. */
(() => {
  const root = document.documentElement
  const mq = (q) => matchMedia(q)
  const REDUCE = mq('(prefers-reduced-motion: reduce)').matches
  const FINE = mq('(hover: hover) and (pointer: fine)').matches
  const SMALL = mq('(max-width: 760px)').matches
  const hasGSAP = typeof window.gsap !== 'undefined' && window.ScrollTrigger && window.SplitText

  /* ---------------- videos ---------------- */
  // Sources are attached only when a card gets near the viewport; phones get the 720p files.
  const videos = [...document.querySelectorAll('video[data-video]')]
  const sized = SMALL ? '-720' : ''
  const attach = (v) => {
    if (v.dataset.ready) return
    v.dataset.ready = '1'
    const k = v.dataset.video
    const webm = `<source src="media/${k}${sized}.webm" type='video/webm; codecs="vp9"'>`
    const mp4 = `<source src="media/${k}${sized}.mp4" type="video/mp4">`
    // H.264 first everywhere: hardware decode is the most reliable path (VP9 decode glitched on some hybrid GPUs)
    v.insertAdjacentHTML('beforeend', mp4 + webm)
    v.load()
  }
  const play = (v) => {
    if (REDUCE) return
    attach(v)
    const p = v.play()
    if (p && p.then) p.then(() => v.classList.add('is-playing')).catch(() => v.classList.remove('is-playing')) // autoplay blocked / Low Power Mode → poster stays
  }
  const pause = (v) => { if (!v.paused) v.pause() }
  videos.forEach((v) => {
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', '')
    v.addEventListener('playing', () => v.classList.add('is-playing'))
  })

  const afterLoad = (fn) => (document.readyState === 'complete' ? fn() : addEventListener('load', fn, { once: true }))
  if (!REDUCE && 'IntersectionObserver' in window) afterLoad(() => {
    // video fetches would delay the load event, so sources are attached only after it; then a screen ahead
    const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { attach(e.target); near.unobserve(e.target) } }), { rootMargin: '120% 0px' })
    videos.forEach((v) => near.observe(v))

    const ratios = new Map()
    let hovered = null
    const decide = () => {
      if (document.hidden) { videos.forEach(pause); return }
      // one preview at a time: the most visible card (desktop also plays the one under the pointer)
      let best = null, max = FINE ? 0.5 : 0.35
      ratios.forEach((r, v) => { if (r > max) { max = r; best = v } })
      videos.forEach((v) => (v === best || v === hovered ? play(v) : pause(v)))
    }
    const seen = new IntersectionObserver((es) => {
      es.forEach((e) => ratios.set(e.target, e.isIntersecting ? e.intersectionRatio : 0))
      decide()
    }, { threshold: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1] })
    videos.forEach((v) => seen.observe(v))
    document.addEventListener('visibilitychange', decide)

    // desktop hover: the card under the pointer plays even if it is not the most visible one
    if (FINE) document.querySelectorAll('.work__media').forEach((m) => {
      const v = m.querySelector('video')
      m.addEventListener('pointerenter', () => { hovered = v; decide() })
      m.addEventListener('pointerleave', () => { if (hovered === v) hovered = null; decide() })
    })
  })

  /* In-page anchors: Lenis when active, otherwise native smooth scroll; focus moves to the section */
  let lenis = null
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]')
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
    const id = a.getAttribute('href').slice(1)
    const el = id ? document.getElementById(id) : null
    if (!el) return
    e.preventDefault()
    const top = id === 'top'
    if (lenis) lenis.scrollTo(top ? 0 : el, { offset: top ? 0 : -16 })
    else top ? window.scrollTo({ top: 0, behavior: REDUCE ? 'auto' : 'smooth' }) : el.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' })
    history.replaceState(null, '', top ? location.pathname : '#' + id)
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
    el.focus({ preventScroll: true })
  })

  /* Shiny text — vanilla port of React Bits "Shiny Text" (reactbits.dev, MIT + Commons Clause):
   * a soft light band (silver -> white core -> faint lime edge) sweeps across the letters, then rests.
   * Paints only while sweeping, pauses off-screen / hidden tab, static under reduced motion. */
  const shiny = (el, { base, speed = 2.4, rest = 2.8, angle = 112, width = 30 } = {}) => {
    if (!el || REDUCE) return
    el.classList.add('shiny')
    const C = (h) => h.match(/\w\w/g).map((x) => parseInt(x, 16))
    const B = C(base), SILVER = C('d9dcde'), WHITE = C('ffffff'), LIME = C('c3ff03')
    const mix = (a, b, k) => 'rgb(' + a.map((v, i) => Math.round(Math.pow(Math.pow(v / 255, 2.2) * (1 - k) + Math.pow(b[i] / 255, 2.2) * k, 1 / 2.2) * 255)).join(',') + ')'
    const ease = (t) => 0.5 - Math.cos(Math.PI * t) / 2
    const paint = (pos) => {
      const w = width, f = (o) => (pos + o * w).toFixed(2) + '%'
      el.style.backgroundImage = `linear-gradient(${angle}deg, ${mix(B, B, 0)} 0%, ${mix(B, B, 0)} ${f(-1)}, ${mix(B, LIME, 0.5)} ${f(-0.6)}, ${mix(B, SILVER, 0.85)} ${f(-0.28)}, ${mix(B, WHITE, 1)} ${f(-0.06)}, ${mix(B, WHITE, 1)} ${f(0.06)}, ${mix(B, SILVER, 0.75)} ${f(0.3)}, ${mix(B, B, 0)} ${f(1)}, ${mix(B, B, 0)} 100%)`
    }
    let raf = 0, timer = 0, t0 = 0, visible = false
    const from = -width - 2, to = 100 + width + 2
    paint(from)
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / (speed * 1000))
      paint(from + (to - from) * ease(k))
      if (k < 1) raf = requestAnimationFrame(tick)
      else { raf = 0; timer = setTimeout(start, rest * 1000) }
    }
    const start = () => { timer = 0; if (!visible || document.hidden || raf) return; t0 = performance.now(); raf = requestAnimationFrame(tick) }
    const stop = () => { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = 0; paint(from) }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? (!raf && !timer && start()) : stop() }).observe(el)
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : visible && start()))
  }

  if (!hasGSAP) { root.classList.add('split-ready'); return }

  /* ---------------- GSAP setup ---------------- */
  const { gsap, ScrollTrigger, SplitText } = window
  gsap.registerPlugin(ScrollTrigger, SplitText)
  ScrollTrigger.config({ ignoreMobileResize: true })
  gsap.defaults({ ease: 'expo.out' })

  /* Lenis: desktop fine pointer only; phones and the Instagram in-app browser keep native scroll */
  if (!REDUCE && FINE && window.Lenis) {
    lenis = new window.Lenis({ autoRaf: false, lerp: 0.1 })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add((t) => lenis.raf(t * 1000))
    gsap.ticker.lagSmoothing(0)
    window.__lenis = lenis
  }

  const mm = gsap.matchMedia()
  const reveal = (el) => gsap.set(el, { visibility: 'visible' })

  document.fonts.ready.then(() => {
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)', touch: '(pointer: coarse)' }, (ctx) => {
      const { motion, touch } = ctx.conditions

      if (!motion) {
        document.querySelectorAll('[data-split]').forEach(reveal)
        root.classList.add('split-ready')
        return
      }

      /* Hero: lines rise out of masks, then the accent word un-blurs */
      const hero = document.querySelector('[data-split="hero"]')
      if (hero) {
        const lines = hero.querySelectorAll('.hero__line')
        const splits = [...lines].map((l) => SplitText.create(l, { type: 'chars', mask: 'chars', charsClass: 'nx-char' }))
        splits.forEach((s) => s.masks.forEach((m) => m.classList.add('nx-mask')))
        reveal(hero)
        const tl = gsap.timeline({ delay: 0.15 })
        tl.from(splits[0].chars, { yPercent: 118, duration: 1.25, stagger: 0.035 })
          .from(splits[1].chars, { yPercent: 118, duration: 1.35, stagger: 0.035 }, 0.18)
          .from(lines[1], { filter: 'blur(14px)', duration: 1.6, ease: 'power2.out', clearProps: 'filter' }, 0.18)
          .from('.hero__foot', { autoAlpha: 0, y: 18, duration: 1 }, 0.55)
          .from('.top', { autoAlpha: 0, y: -10, duration: 0.9 }, 0.3)
          .add(() => { splits.forEach((sp) => sp.revert()); shiny(hero.querySelector('.hero__accent'), { base: 'b7bab6' }) }, '+=0.1')
      }

      /* Project titles: one quiet word-by-word reveal when the card enters */
      document.querySelectorAll('[data-split="title"]').forEach((el) => {
        SplitText.create(el, {
          type: 'words', mask: 'words', autoSplit: true,
          onSplit(self) {
            self.masks.forEach((m) => m.classList.add('nx-mask'))
            reveal(el)
            return gsap.from(self.words, { yPercent: 110, duration: 1.1, stagger: 0.06, scrollTrigger: { trigger: el, start: 'top 90%', once: true } })
          },
        })
      })

      /* Contact heading: words, cinematic but short */
      const contact = document.querySelector('[data-split="contact"]')
      if (contact) {
        const sp = SplitText.create(contact, { type: 'words', mask: 'words' })
        sp.masks.forEach((m) => m.classList.add('nx-mask'))
        reveal(contact)
        gsap.from(sp.words, {
          yPercent: 115, duration: 1.2, stagger: 0.08,
          scrollTrigger: { trigger: contact, start: 'top 85%', once: true },
          onComplete: () => { sp.revert(); shiny(contact.querySelector('.contact__accent'), { base: 'c3ff03', speed: 2.8, rest: 3.6 }) },
        })
      }
      root.classList.add('split-ready')

      /* Cards: frame opens from a slightly tighter crop, body follows. Once, no scrub. */
      gsap.utils.toArray('[data-work]').forEach((work) => {
        const frame = work.querySelector('.work__frame')
        const body = work.querySelector('.work__body')
        const tl = gsap.timeline({ scrollTrigger: { trigger: work, start: 'top 82%', once: true } })
        if (touch) tl.from(frame, { clipPath: 'inset(6% 4% 6% 4% round 14px)', duration: 1.4, ease: 'expo.out', clearProps: 'clipPath' })
        else tl.from(frame, { y: 70, scale: 0.94, autoAlpha: 0, duration: 1.5, ease: 'expo.out', clearProps: 'transform' })
          .from(body.querySelectorAll('.work__num, p, .cta'), { autoAlpha: 0, y: 16, duration: 0.9, stagger: 0.07 }, 0.25)

        /* Gentle parallax of the footage inside its frame (half travel on touch) */
        const media = frame.querySelectorAll('.work__poster, .work__video')
        const amt = touch ? 2 : 3.5
        gsap.fromTo(media, { yPercent: -amt }, {
          yPercent: amt, ease: 'none',
          scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: touch ? true : 0.6 },
        })
      })

      /* Magnetic pills, fine pointer only */
      if (FINE) document.querySelectorAll('[data-magnetic]').forEach((el) => {
        const label = el.querySelector('span')
        const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' })
        const lx = gsap.quickTo(label, 'x', { duration: 0.7, ease: 'power3' }), ly = gsap.quickTo(label, 'y', { duration: 0.7, ease: 'power3' })
        const move = (e) => {
          const r = el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2)
          xTo(dx * 0.28); yTo(dy * 0.38); lx(dx * 0.12); ly(dy * 0.16)
        }
        const leave = () => { xTo(0); yTo(0); lx(0); ly(0) }
        el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
        return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
      })
    })
    ScrollTrigger.refresh()
  })

  addEventListener('load', () => ScrollTrigger.refresh())
  window.__motion = { gsap, ScrollTrigger, lenis: () => lenis }
})()
