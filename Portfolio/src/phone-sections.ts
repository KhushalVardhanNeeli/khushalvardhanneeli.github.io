import { ms, ease, curve, frame as scheduleFrame, cancelFrame } from './motion'
import { black, white, blend, cssColor, readable, contrast, canvasInterpolator, type RGB } from './palette-math'

const roles = ['canvas','surface','text','muted','rule','hover','period'] as const
type Palette = Record<typeof roles[number],RGB>
type Section = { element: HTMLElement; name: string; top: number; palette: Palette }
const emptyPalette = Object.fromEntries(roles.map(role => [role,black])) as Palette

// Resolve the same scroll curve as desktop without importing Motion on touch.
let control: ReturnType<typeof curve> | undefined
const bezier = (t:number,a:number,b:number) => 3*(1-t)*t*((1-t)*a+t*b)+t*t*t
export function easeInOut(progress: number) {
  const [x1,y1,x2,y2] = control ??= curve('scroll')
  let low = 0
  let high = 1
  for (let i = 0; i < 12; i++) {
    const t = (low + high) / 2
    const x = bezier(t,x1,x2)
    if (x < progress) low = t
    else high = t
  }
  const t = (low + high) / 2
  return bezier(t,y1,y2)
}

function channels(value: string): RGB {
  const hex = value.trim().replace(/^#/, '')
  return [0,2,4].map(offset => parseInt(hex.slice(offset,offset + 2),16)) as RGB
}

export function setupPhoneSections(enabled: () => boolean, onEnter: (name: string) => void) {
  const root = document.documentElement
  const main = document.querySelector('main')!
  const header = document.querySelector('header')!
  const backdrop = document.querySelector<HTMLElement>('#site-backdrop')!
  const footer = document.querySelector('footer')!
  const phone = root.hasAttribute('data-phone')
  const rail = document.querySelector<HTMLElement>('.page-scroll-ui')!
  const sections: Section[] = [...main.querySelectorAll<HTMLElement>('[data-section]')].map(element => {
    const name = element.dataset.section!
    const family = name === 'hero' ? 'neutral' : name
    for (const role of roles) {
      element.style.setProperty('--' + role, 'var(--' + family + '-' + role + ', var(--accent))')
    }
    element.dataset.entrance = name === 'hero' ? 'settled' : 'waiting'
    return { element, name, top: 0, palette: emptyPalette }
  })
  const animations = new Map<Section,() => void>()
  const view = new Set<HTMLElement>()
  const exits = new IntersectionObserver(entries => {
    for (const entry of entries) if (!entry.isIntersecting) {
      const section = sections.find(item => item.element === entry.target)!
      animations.get(section)?.()
    }
  })
  let current: Section | undefined
  let destination: Section | undefined
  let palette: Palette | undefined
  let morphFrame = 0
  let scrollFrame = 0
  let previous = scrollY
  let down = 0
  let heroEnd = 0
  let pageEnd = 0
  let viewport = innerHeight

  function readPalettes() {
    const style = getComputedStyle(root)
    for (const section of sections) {
      const family = section.name === 'hero' ? 'neutral' : section.name
      section.palette = Object.fromEntries(roles.map(role =>
        [role,channels(style.getPropertyValue('--' + family + '-' + role) || style.getPropertyValue('--accent'))]
      )) as Palette
    }
  }

  function paint(next: Palette, settled: boolean) {
    palette = next
    const canvas = next.canvas
    backdrop.style.backgroundColor = cssColor(canvas)
    for (const {element,palette: source} of sections) {
      for (const role of ['text','muted','hover','period'] as const) {
        const ratio = contrast(source[role],canvas)
        let opacity = ratio >= (settled ? 4.5 : 3) ? 1 : 0
        if (!settled && ratio > 3 && ratio < 4.5) {
          const faded = Math.min(1,ratio - 3)
          opacity = contrast(blend(canvas,source[role],faded),canvas) >= 3 ? faded : 0
        }
        const token = '--ink-' + role
        const value = String(opacity)
        if (element.style.getPropertyValue(token) !== value) element.style.setProperty(token,value)
      }
    }
    const ink = cssColor(readable(next.text,canvas,4.55))
    header.style.setProperty('--text',ink)
    header.style.setProperty('--period',cssColor(readable(next.period,canvas,4.55)))
    const railInk = cssColor(contrast(black,canvas) > contrast(white,canvas) ? black : white)
    rail.style.color = railInk
    if (!phone) {
      rail.style.setProperty('--scrollbar-marker-ink',railInk)
      footer.style.setProperty('--footer-blend','normal')
      footer.style.setProperty('--footer-ink',ink)
    }
  }

  function select(section: Section, immediate = false) {
    if (current === section && !immediate) return
    current = section
    root.dataset.palette = section.name
    cancelFrame(morphFrame)
    morphFrame = 0
    if (!palette || !enabled() || immediate) {
      paint(section.palette,true)
      return
    }
    const from = palette
    const to = section.palette
    const color = canvasInterpolator(from.canvas,to.canvas)
    const start = performance.now()
    function frame(now: number) {
      const progress = Math.max(0,Math.min(1,(now - start) / ms('palette')))
      const eased = easeInOut(progress)
      const next = Object.fromEntries(roles.map(role => [role,blend(from[role],to[role],eased)])) as Palette
      next.canvas = color(eased)
      paint(progress === 1 ? to : next,progress === 1)
      morphFrame = progress < 1 ? scheduleFrame(frame) : 0
    }
    morphFrame = scheduleFrame(frame)
  }

  function reveal(section: Section) {
    const {element,name} = section
    if (element.dataset.entrance !== 'waiting' || !view.has(element)) return
    if (destination && destination !== section) return
    entrances?.unobserve(element)
    view.delete(element)
    onEnter(name)
    if (!enabled()) {
      element.dataset.entrance = 'settled'
      return
    }
    element.dataset.entrance = 'playing'
    const heading = element.querySelector('h2')!
    const animation = heading.animate(
      [{transform:'translateY(8px)'},{transform:'translateY(0)'}],
      {duration:ms('title'),easing:ease('out')},
    )
    const counter = element.querySelector<HTMLElement>('.section-number span')!
    const number = counter.textContent!
    const start = performance.now()
    counter.textContent = '00'
    let count = scheduleFrame(function draw(now) {
      const value = Math.floor(Number(number)*Math.min(1,(now-start)/ms('base')))
      const shown = String(value).padStart(2,'0')
      if (counter.textContent !== shown) counter.textContent = shown
      if (shown !== number) count = scheduleFrame(draw)
    })
    const finish = () => {
      exits.unobserve(element)
      cancelFrame(count)
      counter.textContent = number
      element.dataset.entrance = 'settled'
      animations.delete(section)
    }
    exits.observe(element)
    animations.set(section,() => { animation.cancel(); finish() })
    void animation.finished.then(finish,finish)
  }

  function sync(y: number, initial = false) {
    scrollFrame = 0
    const delta = y - previous
    previous = y
    if (phone) rail.style.setProperty('--page-progress',String(pageEnd ? Math.min(1,y/pageEnd) : 0))
    root.toggleAttribute('data-header-scrolled',y > 1)
    if (y < heroEnd || delta < 0) {
      down = 0
      root.removeAttribute('data-header-hidden')
    } else if (delta > 0) {
      down += delta
      if (down >= 8) root.setAttribute('data-header-hidden','')
    }
    if (destination) return
    const line = y + viewport*(delta < 0 ? .35 : .65)
    const section = sections.reduce((active, item) => item.top <= line ? item : active, sections[0])
    if (initial || !current || (delta < 0 ? section.top < current.top : section.top > current.top)) select(section,initial)
  }

  function measure() {
    const y = scrollY
    viewport = innerHeight
    pageEnd = Math.max(0,root.scrollHeight-root.clientHeight)
    for (const section of sections) section.top = section.element.getBoundingClientRect().top+y
    heroEnd = sections[0].element.offsetHeight
  }

  // The center band uses viewport height, including on short landscape phones.
  let entrances: IntersectionObserver | undefined
  function watchEntrances() {
    entrances?.disconnect()
    view.clear()
    const margin = -Math.round(innerHeight * .35) + 'px'
    entrances = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const element = entry.target as HTMLElement
        if (entry.isIntersecting) view.add(element)
        else view.delete(element)
        reveal(sections.find(item => item.element === element)!)
      }
    },{rootMargin: margin + ' 0px ' + margin + ' 0px'})
    for (const {element} of sections) if (element.dataset.entrance === 'waiting') entrances.observe(element)
  }
  watchEntrances()
  function queue() {
    if (scrollFrame) return
    scrollFrame = scheduleFrame(() => sync(scrollY),true)
  }
  window.addEventListener('scroll',queue,{passive:true})
  window.addEventListener('resize',() => { measure(); watchEntrances(); queue() })
  new ResizeObserver(measure).observe(main)
  readPalettes()
  measure()
  const restore = root.style.getPropertyValue('--initial-canvas').match(/--([a-z]+)-canvas/)?.[1]
  const initial = sections.find(section => section.name === restore)
  if (initial) {
    select(initial,true)
    sync(scrollY)
  } else sync(scrollY,true)

  return {
    targetTop(target: HTMLElement, precise = false) {
      if (target.id === 'home' || target === sections[0].element) return 0
      const margin = 85
      const section = sections.find(item => item.element === target)
      if (!section) return 0
      const end = precise ? root.scrollHeight-root.clientHeight : pageEnd
      const top = precise ? target.getBoundingClientRect().top+scrollY : section.top
      return Math.max(0,Math.min(end,Math.round(top-margin)))
    },
    positions: () => sections.map(({top}) => pageEnd ? Math.max(0,Math.min(1,(top-85)/pageEnd)) : 0),
    navigate(target: HTMLElement) {
      destination = sections.find(({element}) => element === target || (target.id === 'home' && element === sections[0].element))
      if (destination) select(destination)
    },
    arrive() {
      const section = destination
      destination = undefined
      if (section) reveal(section)
    },
    interrupt() {
      destination = undefined
      sync(scrollY,true)
      sections.forEach(reveal)
    },
    refreshTheme() {
      readPalettes()
      if (current) {
        const active = current
        current = undefined
        select(active,!morphFrame)
      }
    },
    refreshMotion() {
      if (enabled()) return
      animations.forEach(stop => stop())
      if (current) select(current,true)
    },
    morphing: () => morphFrame !== 0,
  }
}
