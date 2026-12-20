import { ms, ease, frame } from './motion'

type Rail = {
  positions: () => number[]
  highlight: (index?: number) => void
}
type ScrollRoute = (target: HTMLElement, top: number, duration: number, arrive: () => void) => void

export function setupNavigation(
  rail: Rail,
  enabled: () => boolean,
  scrollRoute: ScrollRoute,
  stopScroll: () => void,
  allowFlip = true,
) {
  const root = document.documentElement
  const STEP_MS = ms('step')
  const SNAP = ease('out')
  const sections = [...document.querySelectorAll<HTMLElement>('[data-section]')]
  const links = [...document.querySelectorAll<HTMLAnchorElement>('header a[href^="#"]')]
  const home = document.getElementById('home')!
  const agent = document.querySelector<HTMLElement>('.route-agent')!
  const trail = document.querySelector<HTMLElement>('.route-trail')!
  const flip = allowFlip && new URLSearchParams(location.search).get('nav') === 'flip'
  const paletteIndex = () => Math.max(0, sections.findIndex(section => section.dataset.section === root.dataset.palette))
  const indexOf = (target: HTMLElement) => target.id === 'home' ? 0 : sections.indexOf(target)
  const position = (fraction: number) => 'translateY(' + fraction * 100 + '%)'
  let active: { destination: number; source: HTMLElement; target: HTMLElement } | undefined
  let arrived: HTMLElement | undefined
  let effects: Animation[] = []

  function highlight(index = paletteIndex()) {
    rail.highlight(index)
    for (const link of links) {
      const sectionIndex = indexOf(document.querySelector<HTMLElement>(link.hash)!)
      if (sectionIndex === index || (index === 4 && sectionIndex === 3)) {
        link.setAttribute('aria-current', 'location')
      } else link.removeAttribute('aria-current')
    }
  }

  function animate(element: HTMLElement, frames: Keyframe[], timing: KeyframeAnimationOptions) {
    const animation = element.animate(frames, timing)
    effects.push(animation)
    return animation
  }

  function clear() {
    active?.source.removeAttribute('data-route-lock')
    active = undefined
    delete root.dataset.navigating
    agent.hidden = true
    trail.hidden = true
    effects.forEach(effect => effect.cancel())
    effects = []
    if (arrived) delete arrived.dataset.routeArrival
    arrived = undefined
  }

  function cancel() {
    if (active) stopScroll()
    clear()
    highlight()
  }

  function jump(target: HTMLElement, source: HTMLElement) {
    if (root.hasAttribute('data-game-open')) return
    const destination = indexOf(target)
    if (destination < 0) return
    // Read the destination before the lock, marker and palette change styles.
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
    const pageEnd = root.scrollHeight - root.clientHeight
    const top = destination === 0 ? 0 : Math.min(pageEnd, target.getBoundingClientRect().top + scrollY - margin)
    const start = active
      ? sections.reduce((index, section, current) => section.getBoundingClientRect().top <= innerHeight * .65 ? current : index, 0)
      : paletteIndex()
    clear()
    highlight(start)
    const route = { destination, source, target }
    active = route
    const stepCount = Math.abs(destination - start)
    const motion = enabled() && stepCount > 0
    const duration = motion ? ms('scene') + (stepCount - 1) * ms('crossing') : 0

    function arrive() {
      if (active !== route) return
      source.removeAttribute('data-route-lock')
      active = undefined
      delete root.dataset.navigating
      if (motion) {
        agent.getAnimations()[0]?.finish()
        frame(() => frame(() => {
          if (!active) agent.hidden = true
        }))
      }
      highlight(destination)
      arrived = sections[destination]
      arrived.dataset.routeArrival = ''
      if (motion) {
        animate(arrived.querySelector<HTMLElement>('.section-number')!, [
          { scale: 1.15 }, { scale: 1 },
        ], { duration: ms('arrive'), easing: SNAP, pseudoElement: '::before' })
        animate(arrived.querySelector<HTMLElement>('.section-number')!, [
          { scale: 1.15 }, { scale: 1 },
        ], { duration: ms('arrive'), easing: SNAP, pseudoElement: '::after' })
        const fade = animate(trail, [{ opacity: 1 }, { opacity: 0 }], { duration: ms('blend'), fill: 'forwards' })
        fade.onfinish = () => {
          trail.hidden = true
          effects.forEach(effect => effect.cancel())
          effects = []
        }
      }
      const focusTarget = destination === 0 ? home : target
      focusTarget.focus({ preventScroll: true })
    }

    if (motion) {
      root.dataset.navigating = ''
      source.dataset.routeLock = ''
      const corners = source.querySelector<HTMLElement>('.nav-brackets')
      const pulse = flip && source.matches('nav a') ? null : corners ?? source
      if (pulse) animate(pulse, [{ scale: 1 }, { scale: .96, offset: .5 }, { scale: 1 }], {
        duration: root.hasAttribute('data-touch') ? ms('tap') : ms('press'), easing: SNAP,
      })

      // The scroll's lead-in absorbs the difference between its duration and
      // the fixed 110 ms per crossing. The last step ends with the scroll.
      const positions = rail.positions()
      const direction = Math.sign(destination - start)
      const stops = Array.from({ length: stepCount + 1 }, (_, index) => positions[start + index * direction])
      const travel = stepCount * STEP_MS
      const timing: KeyframeAnimationOptions = { duration: travel, delay: duration - travel, fill: 'both' }
      const from = stops[0]
      agent.hidden = false
      trail.hidden = false
      animate(agent, stops.map(stop => ({ transform: position(stop) })), timing)
      animate(trail, stops.map(stop => ({
        transform: position(Math.min(from, stop)) + ' scaleY(' + Math.abs(stop - from) + ')',
      })), timing)
    }
    scrollRoute(target, Math.max(0, Math.round(top)), duration, arrive)
  }

  new MutationObserver(() => { if (!active) highlight() })
    .observe(root, { attributes: true, attributeFilter: ['data-palette'] })
  root.toggleAttribute('data-nav-flip', flip)
  for (const link of links) {
    const corners = document.createElement('span')
    corners.className = 'nav-brackets'
    corners.setAttribute('aria-hidden', 'true')
    for (let index = 0; index < 4; index++) corners.append(document.createElement('i'))
    link.append(corners)
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      if (root.hasAttribute('data-game-open')) return
      jump(document.querySelector<HTMLElement>(link.hash)!, link)
    })
  }
  document.querySelector('.skip-link')?.addEventListener('click', () => { if (active) cancel() })
  for (const type of ['wheel', 'touchmove', 'popstate']) {
    window.addEventListener(type, () => { if (active) cancel() }, { passive: true })
  }
  window.addEventListener('keydown', event => {
    if (!active || event.target instanceof HTMLButtonElement) return
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) cancel()
  })
  highlight()
  return { jump, cancel }
}
