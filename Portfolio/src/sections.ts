import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { cubicBezier } from 'motion'

gsap.registerPlugin(ScrollTrigger, SplitText)

export const scrollEase = cubicBezier(.22, 1, .36, 1)
const paletteEase = cubicBezier(.42, 0, .58, 1)
const paletteLine = .65
const colorNames = ['canvas', 'surface', 'text', 'muted', 'rule', 'hover', 'period'] as const
type RGB = [number, number, number]
type Palette = Record<typeof colorNames[number], RGB> & { grain: number }
type Entrance = {
  section: HTMLElement
  name: string
  body: HTMLElement[]
  counter: HTMLElement
  number: string
  timeline?: gsap.core.Timeline
  split?: SplitText
}

const white: RGB = [255, 255, 255]
const black: RGB = [0, 0, 0]
const weights = [.2126, .7152, .0722]
const rgb = (value: string) => gsap.utils.splitColor(value.trim()).slice(0, 3) as RGB
const blend = (a: RGB, b: RGB, progress: number) =>
  a.map((channel, index) => Math.round(channel + (b[index] - channel) * progress)) as RGB
const cssColor = (color: RGB) => 'rgb(' + color.join(', ') + ')'

function luminance(color: RGB) {
  return color.reduce((total, channel, index) => {
    const intensity = channel / 255
    const linear = intensity <= .04045 ? intensity / 12.92 : ((intensity + .055) / 1.055) ** 2.4
    return total + linear * weights[index]
  }, 0)
}

function readable(color: RGB, background: RGB, minimum: number): RGB {
  const backing = luminance(background)
  const contrast = (candidate: RGB) => {
    const foreground = luminance(candidate)
    return (Math.max(foreground, backing) + .05) / (Math.min(foreground, backing) + .05)
  }
  if (contrast(color) >= minimum) return color
  const target = contrast(black) > contrast(white) ? black : white
  for (let mix = .04; mix < 1; mix += .04) {
    const candidate = blend(color, target, mix)
    if (contrast(candidate) >= minimum) return candidate
  }
  return target
}

const contrast = (a:RGB,b:RGB) => {
  const x=luminance(a),y=luminance(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}

// Keep the ink fixed. If the shared color is too close to any of the section's
// ink colors, keep just enough of the section's own canvas behind its content.
function legibleCanvas(shared: RGB, section: Palette): RGB {
  const inks = [section.text, section.muted, section.hover, section.period]
  const isLegible = (canvas: RGB) => inks.every(ink => contrast(ink, canvas) >= 4.55)
  if (isLegible(shared)) return shared

  let low = 0
  let high = 1
  for (let index = 0; index < 8; index++) {
    const mix = (low + high) / 2
    const candidate = blend(shared, section.canvas, mix)
    if (isLegible(candidate)) high = mix
    else low = mix
  }
  return blend(shared, section.canvas, high)
}

// Canvas resolves the browser's OKLCH interpolation into the same sRGB gamut used
// for the contrast check and the dot renderer. Only a single pixel is read per frame.
const colorContext=document.createElement('canvas').getContext('2d',{willReadFrequently:true})!
function interpolateCanvas(from:RGB,to:RGB,progress:number):RGB{
  if(progress===0) return from
  if(progress===1) return to
  colorContext.fillStyle='color-mix(in oklch, '+cssColor(from)+' '+(100-100*progress)+'%, '+cssColor(to)+')'
  colorContext.fillRect(0,0,1,1)
  const [r,g,b]=colorContext.getImageData(0,0,1,1).data
  return [r,g,b]
}

function setupAboutPortrait(enabled: () => boolean) {
  const portrait = document.querySelector<HTMLImageElement>('.about-portrait')!
  let entered = false
  portrait.dataset.portraitMotion = 'waiting'

  function settle() {
    portrait.dataset.portraitMotion = 'settled'
  }

  portrait.addEventListener('animationend', event => {
    if (event.animationName === 'about-portrait-in') settle()
  })
  return {
    enter() {
      entered = true
      if (!enabled()) {
        settle()
        return
      }
      portrait.loading = 'eager'
      void portrait.decode().then(() => {
        if (portrait.dataset.portraitMotion !== 'waiting') return
        if (enabled()) portrait.dataset.portraitMotion = 'playing'
        else settle()
      }, settle)
    },
    refresh() {
      if (entered && !enabled()) settle()
    },
  }
}

function setupExperienceRows(enabled: () => boolean) {
  const rows = document.querySelectorAll<HTMLElement>('.experience-row')
  const observer = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio < .18) continue
      const row = target as HTMLElement
      row.dataset.rowMotion = enabled() ? 'playing' : 'settled'
      observer.unobserve(row)
    }
  },{ threshold: .18 })

  rows.forEach(row => {
    row.dataset.rowMotion = 'waiting'
    row.querySelector<HTMLElement>('.experience-detail')!.addEventListener('animationend', event => {
      if (event.animationName === 'experience-content-in') row.dataset.rowMotion = 'settled'
    })
    observer.observe(row)
  })
  return () => {
    if (enabled()) return
    rows.forEach(row => {
      if (row.dataset.rowMotion === 'playing') row.dataset.rowMotion = 'settled'
    })
  }
}

export function setupSections(
  enabled: () => boolean, tintDots: (color: string) => void, resolveHero: () => void,
  revealMotifs: Partial<Record<string, () => void>>,
) {
  const root = document.documentElement
  const backdrop = document.getElementById('site-backdrop')!
  const footer = document.querySelector('footer')!
  const scrollbar = document.querySelector('.page-scroll-ui')!
  const states: Entrance[] = Array.from(document.querySelectorAll<HTMLElement>('[data-section]'), section => {
    const family=section.dataset.section==='hero'?'neutral':section.dataset.section
    for(const token of colorNames){
      const fallback=token==='period'?', var(--accent)':''
      section.style.setProperty('--'+token,'var(--'+family+'-'+token+fallback+')')
    }
    const counter = section.querySelector<HTMLElement>('.section-number span')!
    section.dataset.entrance = 'waiting'
    return {
      section, counter, number: counter.textContent, name: section.dataset.section!,
      body: Array.from(section.querySelectorAll<HTMLElement>('[data-reveal-body]')),
    }
  })
  const aboutPortrait = setupAboutPortrait(enabled)
  const refreshExperienceMotion = setupExperienceRows(enabled)
  let ready = false
  let lastPaletteScroll = scrollY
  const guardPalettes=new Map<string,Palette>()
  let active: Entrance | undefined
  let palette: Palette | undefined
  let paletteTween: gsap.core.Tween | undefined

  function readPalette(name: string): Palette {
    const css = getComputedStyle(root)
    const family = name === 'hero' ? 'neutral' : name
    const colors = Object.fromEntries(colorNames.map(key => {
      const value = css.getPropertyValue('--' + family + '-' + key)
      return [key, rgb(value || css.getPropertyValue('--accent'))]
    })) as Record<typeof colorNames[number], RGB>
    return { ...colors, grain: Number(css.getPropertyValue('--' + family + '-grain')) }
  }

  function paintBackdrop(next: Palette) {
    // The blend sits in the space between sections. All copy lies beyond the
    // 72px edge on either side and keeps its own contrast as the page moves.
    const edge = 72
    const bounds = states.map(({ section }) => section.getBoundingClientRect())
    const box = footer.getBoundingClientRect()
    const markers = Array.from(scrollbar.querySelectorAll('button'), button => ({
      button, bounds: button.getBoundingClientRect(),
    }))
    const stops = states.flatMap((state, index) => {
      const { top, bottom } = bounds[index]
      const nearViewport = bottom >= -edge && top <= innerHeight + edge
      state.section.toggleAttribute('data-shared-backdrop', nearViewport)
      if (!nearViewport) return []
      const colors = guardPalettes.get(state.name) ?? readPalette(state.name)
      guardPalettes.set(state.name, colors)
      const color = legibleCanvas(next.canvas, colors)
      return [{ y: top + edge, color }, { y: bottom - edge, color }]
    })
    const sharedColor = cssColor(next.canvas)
    backdrop.style.backgroundImage = stops.some(({color}) => cssColor(color) !== sharedColor)
      ? 'linear-gradient(in srgb, ' + stops.map(({y,color}) => cssColor(color) + ' ' + y + 'px').join(', ') + ')'
      : ''

    function canvasAt(y: number) {
      const after = stops.findIndex(stop => stop.y >= y)
      const left = stops[after < 0 ? stops.length - 1 : Math.max(0, after - 1)]
      const right = stops[after]
      if (left && right && right.y > left.y) {
        return blend(left.color, right.color, (y - left.y) / (right.y - left.y))
      }
      return left?.color ?? next.canvas
    }

    for (const { button, bounds } of markers) {
      if (!bounds.height) continue
      const background = canvasAt(bounds.top + bounds.height / 2)
      const ink = contrast(black, background) >= contrast(white, background) ? '#000' : '#fff'
      button.style.setProperty('--scrollbar-marker-ink', ink)
    }
    const canvas = canvasAt(box.top + box.height / 2)
    const inverse = canvas.map(channel => 255 - channel) as RGB
    const blendFooter = contrast(inverse, canvas) >= 4.55
    root.style.setProperty('--footer-blend', blendFooter ? 'difference' : 'normal')
    root.style.setProperty('--footer-ink', blendFooter ? '#fff' : cssColor(readable(next.text, canvas, 4.55)))
    // Blending the canvas color over itself gives dark ink on saturated light sections.
    const blendPhoneDark = !blendFooter && contrast(black, canvas) >= 4.55
    root.style.setProperty('--phone-footer-blend', blendPhoneDark ? 'difference' : 'var(--footer-blend)')
    root.style.setProperty('--phone-footer-ink', blendPhoneDark ? cssColor(canvas) : 'var(--footer-ink)')
  }

  function paint(next: Palette) {
    palette = next
    for (const key of ['canvas', 'surface', 'rule'] as const) root.style.setProperty('--' + key, cssColor(next[key]))
    const ink = readable(next.text, next.canvas, 4.55)
    root.style.setProperty('--text', cssColor(ink))
    root.style.setProperty('--scrollbar-marker-ink', contrast(black, next.canvas) >= contrast(white, next.canvas) ? '#000' : '#fff')
    root.style.setProperty('--muted', cssColor(readable(next.muted, next.canvas, 4.5)))
    root.style.setProperty('--hover', cssColor(readable(next.hover, next.canvas, 4.55)))
    root.style.setProperty('--period', cssColor(readable(next.period, next.canvas, 4.55)))
    root.style.setProperty('--grain', String(next.grain))
    root.style.setProperty('--grain-tint', cssColor(next.rule))
    root.style.setProperty('--dots', cssColor(ink))
    paintBackdrop(next)
    tintDots(cssColor(ink))
  }

  function transition(name: string) {
    paletteTween?.kill()
    const from = palette
    const to = readPalette(name)
    if (!from || !enabled()) {
      paint(to)
      return
    }
    const progress = { value: 0 }
    const samples=Array.from({length:17},(_,i)=>interpolateCanvas(from.canvas,to.canvas,i/16))
    const darker=luminance(from.canvas)<luminance(to.canvas)?from.canvas:to.canvas
    const detour=samples.some(sample=>luminance(sample)>Math.max(luminance(from.canvas),luminance(to.canvas))+.015)
    paletteTween = gsap.to(progress, {
      value: 1, duration: 1.1, ease: paletteEase,
      onUpdate: () => {
        const colors = Object.fromEntries(colorNames.map(key =>
          [key, blend(from[key], to[key], progress.value)])) as Record<typeof colorNames[number], RGB>
        const t=progress.value
        colors.canvas=detour
          ? t<.5?interpolateCanvas(from.canvas,darker,t*2):interpolateCanvas(darker,to.canvas,(t-.5)*2)
          : interpolateCanvas(from.canvas,to.canvas,t)
        paint({ ...colors, grain: from.grain + (to.grain - from.grain) * progress.value })
      },
    })
  }

  function syncPalette(force = false) {
    const y=scrollY
    if(!force && active && y===lastPaletteScroll) return
    const upward=y<lastPaletteScroll
    lastPaletteScroll=y
    const line=innerHeight*(upward?1-paletteLine:paletteLine)
    const index=states.findIndex(({section})=>section.getBoundingClientRect().top>line)
    const candidate=states[index<0?states.length-1:Math.max(0,index-1)]
    const current=!active || force || (upward
      ? states.indexOf(candidate)<states.indexOf(active)
      : states.indexOf(candidate)>states.indexOf(active)) ? candidate : active
    if (force || current !== active) {
      active = current
      root.dataset.palette = current.name
      if (force) {
        paletteTween?.kill()
        paint(readPalette(current.name))
      } else transition(current.name)
    }
  }

  function finish(state: Entrance) {
    state.timeline?.kill()
    state.split?.revert()
    state.timeline = undefined
    state.split = undefined
    gsap.set(state.body, { clearProps: 'opacity,transform' })
    state.counter.textContent = state.number
    state.section.dataset.entrance = 'settled'
  }

  function reveal(state: Entrance) {
    if (!ready || state.section.dataset.entrance !== 'waiting') return
    const bounds = state.section.getBoundingClientRect()
    const visible = Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0)
    if (visible < Math.min(bounds.height, innerHeight) * .35 - 1) return
    revealMotifs[state.name]?.()
    if (state.name === 'about') aboutPortrait.enter()
    if (!enabled()) {
      finish(state)
      return
    }

    state.section.dataset.entrance = 'playing'
    const timeline = gsap.timeline({ defaults: { ease: scrollEase }, onComplete: () => finish(state) })
    state.timeline = timeline
    const count = { value: 0 }
    state.counter.textContent = '00'
    timeline.to(count, {
      value: Number(state.number), duration: 1.2, ease: 'none',
      onUpdate: () => { state.counter.textContent = String(Math.round(count.value)).padStart(2, '0') },
    }, 0)

    if (state.name === 'hero') resolveHero()
    else if (state.name !== 'about') {
      state.split = SplitText.create(state.section.querySelector('h2')!, { type: 'lines', mask: 'lines' })
      const offset = state.name === 'experience' ? { xPercent: -12 } : { yPercent: 76 }
      timeline.from(state.split.lines, { ...offset, duration: .54, stagger: .04 }, .06)
    }
    if (state.body.length && state.name !== 'about' && state.name !== 'experience') {
      timeline.from(state.body, { y: 8, duration: .44, stagger: .04 }, state.name === 'hero' ? .05 : .24)
    }
  }

  states.forEach(state => {
    const { section } = state
    ScrollTrigger.create({
      trigger: section, start: 'top 65%', end: 'bottom 65%',
      onToggle: () => syncPalette(), onRefresh: () => syncPalette(),
    })
    const threshold = () => Math.min(section.offsetHeight, innerHeight) * .35
    ScrollTrigger.create({
      trigger: section, start: () => 'top bottom-=' + threshold(), end: () => 'bottom top+=' + threshold(),
      onEnter: () => reveal(state), onEnterBack: () => reveal(state), onRefresh: () => reveal(state),
    })
    if (state.name === 'featured') section.addEventListener('click', event => {
      if (state.timeline && (event.target as HTMLElement).closest('#feature-prev,#feature-next')) finish(state)
    }, true)
  })

  const featured = states.find(({ name }) => name === 'featured')!.section
  const parallax = ScrollTrigger.create({
    trigger: featured, start: 'top bottom', end: 'bottom top',
    onUpdate: self => setParallax(self.progress),
  })
  function setParallax(progress: number) {
    featured.style.setProperty('--parallax', enabled() ? ((.5 - progress) * 30) + 'px' : '0px')
  }
  let previousScroll = Math.max(0, scrollY)
  let downwardTravel = 0
  function updateHeader() {
    const current = Math.max(0, scrollY)
    const delta = current - previousScroll
    const beyondHero = states[0].section.getBoundingClientRect().bottom <= 1
    previousScroll = current
    root.toggleAttribute('data-header-scrolled', current > 1)
    if (!beyondHero || delta < 0) {
      downwardTravel = 0
      root.removeAttribute('data-header-hidden')
    } else if (delta > 0) {
      downwardTravel += delta
      if (downwardTravel >= 8) root.setAttribute('data-header-hidden', '')
    }
  }
  window.addEventListener('scroll', () => {
    syncPalette()
    if (palette) paintBackdrop(palette)
    updateHeader()
  }, { passive: true })
  const refreshSections = new ResizeObserver(() => {
    ScrollTrigger.refresh()
    if (palette) paintBackdrop(palette)
    updateHeader()
  })
  refreshSections.observe(document.querySelector('main')!)
  scrollbar.addEventListener('transitionend', event => {
    if (event.target === scrollbar && palette) paintBackdrop(palette)
  })
  syncPalette()

  return {
    ready() {
      ready = true
      ScrollTrigger.refresh()
      states.forEach(reveal)
      updateHeader()
    },
    refreshTheme() { guardPalettes.clear();syncPalette(true) },
    refreshMotion() {
      aboutPortrait.refresh()
      refreshExperienceMotion()
      if (!enabled()) states.filter(state => state.timeline).forEach(finish)
      states.forEach(reveal)
      syncPalette(true)
      setParallax(parallax.progress)
    },
  }
}
