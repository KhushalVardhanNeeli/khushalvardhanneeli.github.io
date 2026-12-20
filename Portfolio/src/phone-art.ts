import { createMotif, type FeaturedMotif } from './motif-art'
import { ms, ease } from './motion'

export function setupPhoneArt(enabled: () => boolean) {
  const host = document.querySelector<HTMLElement>('.feature-motifs')!
  let active: SVGSVGElement | undefined
  let pending: Animation[] = []

  function settle() {
    pending.forEach(animation => animation.cancel())
    pending = []
    for (const child of [...host.children]) if (child !== active) child.remove()
    if (active) active.dataset.drawState = 'settled'
  }

  // Fade whole layers on touch. Avoid repainting every stroke on every frame.
  function select(name: FeaturedMotif) {
    if (active?.dataset.motif === name) return
    settle()
    const previous = active
    active = createMotif(name)
    host.append(active)
    if (!enabled()) return settle()
    active.dataset.drawState = 'playing'
    const timing = { duration: ms('base'), easing: ease('out') }
    if (previous) pending.push(previous.animate({opacity:[1,0]},timing))
    const incoming = active.animate({opacity:[0,1]},timing)
    pending.push(incoming)
    incoming.onfinish = () => { if (pending.includes(incoming)) settle() }
  }
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) settle()
  }).observe(host)
  return { select, settle }
}
