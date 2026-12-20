import { seconds, curve, frame } from './motion'
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { cubicBezier } from 'motion'
import { black, white, blend, cssColor, readable, contrast, canvasInterpolator, type RGB } from './palette-math'

gsap.registerPlugin(SplitText)

export const scrollEase = cubicBezier(...curve('out'))
const paletteEase = cubicBezier(...curve('scroll'))
const paletteLine = .65
const colorNames = ['canvas', 'surface', 'text', 'muted', 'rule', 'hover', 'period'] as const
type Palette = Record<typeof colorNames[number], RGB> & { grain: number }
type Entrance = {
  section: HTMLElement
  name: string
  body: HTMLElement[]
  counter: HTMLElement
  number: string
  timeline?: gsap.core.Timeline
  waitingForInk?: boolean
  splitWidth?: number
  split?: SplitText
}

const rgb = (value: string) => gsap.utils.splitColor(value.trim()).slice(0, 3) as RGB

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
  const header = document.querySelector('header')!
  const footer = document.querySelector('footer')!
  const scrollbar = document.querySelector<HTMLElement>('.page-scroll-ui')!
  const grainStyle = document.getElementById('site-grain')!.style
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
  let sectionGeometry: { top: number; height: number }[] = []
  function measureSections() {
    const y = scrollY
    sectionGeometry = states.map(({ section }) => {
      const { top, height } = section.getBoundingClientRect()
      return { top: top + y, height }
    })
  }
  measureSections()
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

  function paint(next: Palette, settled = false) {
    palette = next
    const canvas = next.canvas
    backdrop.style.backgroundColor = cssColor(canvas)
    // Each section owns its ink. Gate only ink that cannot be read on this frame.
    for (const state of states) {
      const colors = guardPalettes.get(state.name) ?? readPalette(state.name)
      guardPalettes.set(state.name, colors)
      for (const role of ['text', 'muted', 'hover', 'period'] as const) {
        const ratio = contrast(colors[role], canvas)
        const threshold = settled ? 4.5 : 3
        // Keep the composited ink above the contrast floor throughout the fade.
        let opacity = ratio >= threshold ? 1 : 0
        if (!settled && ratio > 3 && ratio < 4.5) {
          const faded = Math.min(1, ratio - 3)
          opacity = contrast(blend(canvas, colors[role], faded), canvas) >= 3 ? faded : 0
        }
        const token = '--ink-' + role
        const value = String(opacity)
        if (state.section.style.getPropertyValue(token) !== value) {
          state.section.style.setProperty(token, value)
        }
        if (role === 'text' && opacity && state.waitingForInk) {
          state.waitingForInk = false
          const pending = state.timeline
          frame(() => {
            if (state.timeline === pending) pending?.play()
          })
        }
      }
    }
    const ink = readable(next.text, canvas, 4.55)
    const inverse = canvas.map(channel => 255 - channel) as RGB
    const difference = contrast(inverse, canvas) >= 4.55
    footer.style.setProperty('--footer-blend', difference ? 'difference' : 'normal')
    footer.style.setProperty('--footer-ink', difference ? '#fff' : cssColor(ink))
    const phoneDark = !difference && contrast(black, canvas) >= 4.55
    footer.style.setProperty('--phone-footer-blend', phoneDark ? 'difference' : 'var(--footer-blend)')
    footer.style.setProperty('--phone-footer-ink', phoneDark ? cssColor(canvas) : 'var(--footer-ink)')
    // Scope each write to its consumer. An inherited token on :root would
    // invalidate the entire project index on every animation frame.
    header.style.setProperty('--text', cssColor(ink))
    header.style.setProperty('--hover', cssColor(readable(next.hover, canvas, 4.55)))
    header.style.setProperty('--period', cssColor(readable(next.period, canvas, 4.55)))
    scrollbar.style.setProperty('--text', cssColor(ink))
    scrollbar.style.setProperty('--scrollbar-marker-ink', contrast(black, canvas) >= contrast(white, canvas) ? '#000' : '#fff')
    grainStyle.opacity = String(next.grain)
    grainStyle.backgroundColor = cssColor(next.rule)
    tintDots(cssColor(ink))
  }

  function transition(name: string) {
    paletteTween?.kill()
    const from = palette
    const to = guardPalettes.get(name) ?? readPalette(name)
    if (!from || !enabled()) {
      paint(to, true)
      return
    }
    const sampleCanvas = canvasInterpolator(from.canvas,to.canvas)
    const progress = { value: 0 }
    paletteTween = gsap.to(progress, {
      value: 1, duration: seconds('palette'), ease: paletteEase,
      onUpdate: () => {
        const colors = Object.fromEntries(colorNames.map(key =>
          [key, blend(from[key], to[key], progress.value)])) as Record<typeof colorNames[number], RGB>
        const t=progress.value
        colors.canvas = sampleCanvas(t)
        paint({ ...colors, grain: from.grain + (to.grain - from.grain) * t }, t === 1)
      },
    })
  }

  let destination: Entrance | undefined
  function select(state: Entrance) {
    active = state
    root.dataset.palette = state.name
    transition(state.name)
  }
  // Programmatic journeys can cross several boundaries. Only their destination
  // owns the tween. User input immediately restores boundary tracking.
  function releaseDestination() {
    if (!destination) return
    destination = undefined
    frame(revealVisible)
  }
  for (const event of ['wheel', 'pointerdown', 'touchstart', 'keydown', 'popstate']) {
    window.addEventListener(event, releaseDestination, { passive: true })
  }
  function syncPalette(force = false, y = scrollY) {
    if(!force && active && y===lastPaletteScroll) return
    const upward=y<lastPaletteScroll
    lastPaletteScroll=y
    if (!force && destination && root.hasAttribute('data-navigating')) return
    const line=y+innerHeight*(upward?1-paletteLine:paletteLine)
    const index=sectionGeometry.findIndex(({top})=>top>line)
    const candidate=states[index<0?states.length-1:Math.max(0,index-1)]
    if (destination) {
      if (candidate === destination) releaseDestination()
      else if (!force) return
    }
    const current=!active || force || (upward
      ? states.indexOf(candidate)<states.indexOf(active)
      : states.indexOf(candidate)>states.indexOf(active)) ? candidate : active
    if (force || current !== active) {
      active = current
      root.dataset.palette = current.name
      if (force) {
        paletteTween?.kill()
        paint(readPalette(current.name), true)
      } else transition(current.name)
      // A direct jump can paint before IntersectionObserver delivers its
      // first entry. Supply the final artwork immediately in static mode.
      if (!enabled()) reveal(current,y)
    }
  }

  const exits = new IntersectionObserver(entries => {
    for (const entry of entries) if (!entry.isIntersecting) {
      const state = states.find(item => item.section === entry.target)!
      if (state.timeline) finish(state)
    }
  })
  function finish(state: Entrance) {
    exits.unobserve(state.section)
    state.timeline?.kill()
    state.split?.revert()
    state.timeline = undefined
    state.waitingForInk = false
    state.split = undefined
    for (const element of state.body) element.style.removeProperty('transform')
    if (state.counter.textContent !== state.number) state.counter.textContent = state.number
    state.section.dataset.entrance = 'settled'
  }

  function prepareTitle(state: Entrance) {
    const heading = state.section.querySelector('h2')
    if (!heading || !enabled() || state.name === 'about') return
    if (state.split && state.splitWidth === innerWidth && state.split.lines.every(line => heading.contains(line))) return
    // The Featured picker may replace a title before this section enters.
    if (state.split?.lines.some(line => heading.contains(line))) state.split.revert()
    state.split = SplitText.create(heading, { type:'lines', mask:'lines' })
    state.splitWidth = innerWidth
  }

  function revealVisible() {
    const y = scrollY
    for (const state of states) reveal(state,y)
  }
  function reveal(state: Entrance, y = scrollY) {
    if (!ready || root.hasAttribute('data-navigating') || state.section.dataset.entrance !== 'waiting') return
    const measured = sectionGeometry[states.indexOf(state)]
    const top = measured.top - y
    const visible = Math.min(top + measured.height, innerHeight) - Math.max(top, 0)
    if (visible < Math.min(measured.height, innerHeight) * .35 - 1) return
    entrances?.unobserve(state.section)
    revealMotifs[state.name]?.()
    if (state.name === 'about') aboutPortrait.enter()
    if (!enabled()) {
      finish(state)
      return
    }

    exits.observe(state.section)
    state.section.dataset.entrance = 'playing'
    const waitForInk = state.name === 'featured' && state.section.style.getPropertyValue('--ink-text') === '0'
    state.waitingForInk = waitForInk
    const timeline = gsap.timeline({
      paused: waitForInk, defaults: { ease: scrollEase }, onComplete: () => finish(state),
    })
    state.timeline = timeline
    const count = { value: 0 }
    const digits = state.counter.firstChild as Text
    digits.data = '00'
    timeline.to(count, {
      value: Number(state.number), duration: seconds('reveal'), ease: 'none',
      onUpdate: () => {
        const numeral = String(Math.floor(count.value)).padStart(2, '0')
        if (digits.data !== numeral) digits.data = numeral
      },
    }, 0)

    // Offsets are fixed. Avoid GSAP measuring each element's computed
    // transform during the same frame that changes the section palette.
    function slide(element: HTMLElement, offset: number, axis: 'X' | 'Y', unit: '%' | 'px', start: number, duration: number) {
      const position = { value: offset }
      const apply = () => { element.style.transform = 'translate' + axis + '(' + position.value + unit + ')' }
      apply()
      timeline.to(position, { value: 0, duration, onUpdate: apply }, start)
    }
    if (state.name === 'hero') resolveHero()
    else if (state.name !== 'about') {
      prepareTitle(state)
      const horizontal = state.name === 'experience'
      state.split!.lines.forEach((line, index) => {
        if (line instanceof HTMLElement) slide(line,horizontal ? -12 : 76,horizontal ? 'X' : 'Y','%',
          seconds('lead') + index*seconds('stagger'),seconds('title'))
      })
    }
    if (state.name !== 'about' && state.name !== 'experience') {
      const start = seconds(state.name === 'hero' ? 'hero-lead' : 'body-lead')
      state.body.forEach((element, index) => slide(element,8,'Y','px',start + index*seconds('stagger'),seconds('body')))
    }
  }

  let entrances: IntersectionObserver | undefined
  function watchEntrances() {
    entrances?.disconnect()
    const margin = -Math.round(innerHeight * .35) + 'px'
    entrances = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        const state = states.find(item => item.section === entry.target)!
        reveal(state)
      }
    }, {rootMargin:margin+' 0px '+margin+' 0px'})
    for (const state of states) if (state.section.dataset.entrance === 'waiting') entrances.observe(state.section)
  }
  const featured = states.find(({ name }) => name === 'featured')!
  featured.section.addEventListener('click', event => {
    if (featured.timeline && (event.target as HTMLElement).closest('#feature-prev,#feature-next')) finish(featured)
  }, true)
  const parallaxFrame = featured.section.querySelector<HTMLElement>('.frame-back')!
  const featuredIndex = states.indexOf(featured)
  function setParallax(y = scrollY) {
    const box = sectionGeometry[featuredIndex]
    const progress = Math.min(1,Math.max(0,(y + innerHeight - box.top)/(innerHeight + box.height)))
    const transform = enabled() ? 'translateY(' + ((.5 - progress) * 24) + 'px)' : ''
    if (parallaxFrame.style.transform !== transform) parallaxFrame.style.transform = transform
  }
  let previousScroll = Math.max(0, scrollY)
  let heroEnd = sectionGeometry[0].height
  let downwardTravel = 0
  function updateHeader(y = scrollY) {
    const current = Math.max(0, y)
    const delta = current - previousScroll
    const beyondHero = current >= heroEnd - 1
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
  const fineHover = matchMedia('(hover: hover) and (pointer: fine)')
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || event.clientY > 24 || !fineHover.matches || !root.hasAttribute('data-header-hidden')) return
    downwardTravel = 0
    root.removeAttribute('data-header-hidden')
  }, { passive: true })

  // Main resizes when a Featured title changes or the About text expands.
  // Reuse cached geometry during scrolling, including the rear image parallax.
  let layoutFrame = 0
  window.addEventListener('scroll', () => {
    const y = scrollY
    syncPalette(false,y)
    updateHeader(y)
    setParallax(y)
  }, { passive: true })
  const refreshSections = new ResizeObserver(() => {
    if (!ready || layoutFrame) return
    layoutFrame = frame(() => {
      layoutFrame = 0
      measureSections()
      heroEnd = sectionGeometry[0].height
      setParallax()
      syncPalette()
      updateHeader()
      revealVisible()
    })
  })
  states.forEach(({section}) => refreshSections.observe(section))
  window.addEventListener('resize',watchEntrances)
  return {
    navigate(target: HTMLElement | number) {
      destination = typeof target === 'number'
        ? (target === 0 ? states[0] : undefined)
        : states.find(state => state.section === target || state.section.contains(target))
          ?? (target.id === 'home' ? states[0] : undefined)
      if (destination && destination !== active) select(destination)
    },
    finishNavigation() {
      destination = undefined
      frame(revealVisible)
    },
    ready() {
      ready = true
      measureSections()
      watchEntrances()
      setParallax()
      revealVisible()
      // Compute line masks in idle time before scroll-triggered entrances.
      // Revalidate title contents and viewport width when they actually enter.
      document.fonts.ready.then(() => {
        const pending = states.filter(state => state.name !== 'hero' && state.name !== 'about')
        const prepareNext = () => {
          const state = pending.shift()
          if (state?.section.dataset.entrance === 'waiting') prepareTitle(state)
          if (pending.length) schedule()
        }
        const schedule = () => {
          if ('requestIdleCallback' in window) requestIdleCallback(prepareNext)
          else setTimeout(prepareNext, 32)
        }
        schedule()
      })
      updateHeader()
    },
    morphing() { return !!paletteTween?.isActive() },
    refreshTheme() {
      guardPalettes.clear()
      if (active && paletteTween?.isActive()) transition(active.name)
      else syncPalette(true)
    },
    refreshMotion() {
      aboutPortrait.refresh()
      refreshExperienceMotion()
      if (!enabled()) states.filter(state => state.timeline).forEach(finish)
      revealVisible()
      syncPalette(true)
      setParallax()
    },
  }
}
