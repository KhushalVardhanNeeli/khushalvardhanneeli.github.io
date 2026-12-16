type Point = { x: number; y: number }
type Displacement = Point & { vx: number; vy: number; brightness: number }

const spacing = 20
const origin = 10
const radius = 142
const radiusSquared = radius ** 2
const ambientFrameInterval = 1000 / 30
const clearance = 14

export function setupDots(canvas: HTMLCanvasElement, motionEnabled: () => boolean) {
  const ctx = canvas.getContext('2d')!
  const sections = [...document.querySelectorAll<HTMLElement>('[data-dots]')]
  const coarse = matchMedia('(pointer: coarse)')
  const offsets = new Map<string, Displacement>()
  let pointer: Point | undefined
  let width = 0
  let height = 0
  let frame = 0
  let previous = 0
  let drawn = false
  let visible = true
  let color = '#0a0a0a'

  let paused=false
  function schedule() {
    if (!paused && !frame && (visible || drawn) && !document.hidden) frame = requestAnimationFrame(draw)
  }

  function draw(now: number) {
    frame = 0
    const moving = motionEnabled()
    const ambient = moving && coarse.matches
    // The slow touch drift doesn't need to repaint at the display refresh rate.
    if (ambient && previous && now - previous < ambientFrameInterval - .5) {
      schedule()
      return
    }
    const strips = sections.map(section => {
      const bounds = section.getBoundingClientRect()
      const work = section.dataset.section === 'projects'
      return { top: Math.max(0,bounds.top), bottom: Math.min(height,bounds.bottom), size: work ? 1 : 1.3 }
    }).filter(strip => strip.top < strip.bottom)
    if (drawn) ctx.clearRect(0, 0, width, height)
    drawn = strips.length > 0
    if (!drawn) {
      offsets.clear()
      previous = 0
      return
    }
    const xScroll = window.scrollX
    const yScroll = window.scrollY
    const cursor = pointer
    const mouse = moving && !ambient && cursor &&
      strips.some(strip => cursor.y >= strip.top && cursor.y < strip.bottom) ? cursor : undefined
    const target = ambient
      ? { x: xScroll + width * (.58 + .22 * Math.sin(now / 5100)),
          y: yScroll + height * (.52 + .21 * Math.cos(now / 6900)) }
      : mouse && { x: mouse.x + xScroll, y: mouse.y + yScroll }

    const dt = Math.min(48, now - previous || 16) / 1000
    const decay = Math.exp(-24 * dt)
    previous = now
    if (!moving) offsets.clear()
    const active = new Set<string>()
    const reactive: { x: number; y: number; size: number; brightness: number }[] = []
    const firstX = Math.floor((xScroll - origin) / spacing) * spacing + origin
    const firstY = Math.floor((yScroll - origin) / spacing) * spacing + origin

    ctx.save()
    ctx.beginPath()
    for (const { top, bottom } of strips) ctx.rect(0, top, width, bottom - top)
    ctx.clip()
    ctx.fillStyle = color
    ctx.globalAlpha = .125
    ctx.beginPath()
    for (let y = firstY; y < yScroll + height + spacing; y += spacing) {
      const strip = strips.find(strip => y - yScroll >= strip.top && y - yScroll < strip.bottom)
      if (!strip) continue
      for (let x = firstX; x < xScroll + width + spacing; x += spacing) {
        const dx = target ? x - target.x : 0
        const dy = target ? y - target.y : 0
        const squared = target ? dx * dx + dy * dy : radiusSquared
        const distance = squared < radiusSquared ? Math.sqrt(squared) : radius
        const influence = 1 - distance / radius
        const key = x + ',' + y
        let point = offsets.get(key)
        if (influence && !point) {
          point = { x: 0, y: 0, vx: 0, vy: 0, brightness: 0 }
          offsets.set(key, point)
        }
        if (!point) {
          ctx.moveTo(x - xScroll + strip.size, y - yScroll)
          ctx.arc(x - xScroll, y - yScroll, strip.size, 0, 2 * Math.PI)
          continue
        }

        const push = (ambient ? 5 : 18) * influence ** 2
        const targetX = push * (distance ? dx / distance : 1)
        const targetY = distance ? push * dy / distance : 0
        // Critically damped spring, evaluated at the elapsed frame time.
        const fromX = point.x - targetX
        const fromY = point.y - targetY
        const speedX = point.vx + 24 * fromX
        const speedY = point.vy + 24 * fromY
        point.x = targetX + (fromX + speedX * dt) * decay
        point.y = targetY + (fromY + speedY * dt) * decay
        point.vx = (point.vx - 24 * speedX * dt) * decay
        point.vy = (point.vy - 24 * speedY * dt) * decay
        point.brightness += ((ambient ? .16 : .42) * influence - point.brightness) * (1 - decay)
        if (influence || Math.abs(point.x) + Math.abs(point.y) > .04 || point.brightness > .002) active.add(key)
        const drawX = x + point.x - xScroll
        const drawY = y + point.y - yScroll
        if (!mouse || Math.hypot(drawX - mouse.x, drawY - mouse.y) >= clearance) {
          reactive.push({ x: drawX, y: drawY, size: strip.size, brightness: point.brightness })
        }
      }
    }
    ctx.fill()
    for (const dot of reactive) {
      ctx.globalAlpha = .125 + dot.brightness
      ctx.beginPath()
      ctx.arc(dot.x, dot.y, dot.size + dot.brightness, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.restore()

    let settling = false
    for (const [key, offset] of offsets) {
      if (!active.has(key)) offsets.delete(key)
      else settling ||= Math.abs(offset.vx) + Math.abs(offset.vy) > .16
    }
    // A stationary pointer needs several frames to settle, then the page can idle.
    if (ambient || settling || now - lastInput < 450) schedule()
  }

  let lastInput = 0
  function wake() {
    lastInput = motionEnabled() && (pointer || offsets.size) ? performance.now() : 0
    schedule()
  }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    const ratio = Math.min(devicePixelRatio, coarse.matches ? 1.5 : 2)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    wake()
  }

  if (!coarse.matches) window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return
    pointer = { x: event.clientX, y: event.clientY }
    wake()
  }, { passive: true })
  function leave() { pointer = undefined; wake() }
  document.documentElement.addEventListener('pointerleave', leave)
  window.addEventListener('pointerout', event => { if (!event.relatedTarget) leave() })
  window.addEventListener('pointercancel', leave)
  window.addEventListener('blur', leave)
  window.addEventListener('scroll', wake, { passive: true })
  window.addEventListener('resize', resize)
  coarse.addEventListener('change', wake)
  document.addEventListener('visibilitychange', wake)
  const intersecting = new Set<Element>()
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) intersecting.add(entry.target)
      else intersecting.delete(entry.target)
    }
    visible = intersecting.size > 0
    wake()
  })
  sections.forEach(section => visibility.observe(section))
  resize()
  return {
    setColor(next: string) {
      if (color === next) return
      color = next
      schedule()
    },
    setPaused(value:boolean){paused=value;if(paused){cancelAnimationFrame(frame);frame=0}else leave()},
    refresh: wake,
  }
}
