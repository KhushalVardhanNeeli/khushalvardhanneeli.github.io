import { gsap } from 'gsap'
import { createMotif, type FeaturedMotif } from './motif-art'
export type { FeaturedMotif } from './motif-art'
import { scrollEase } from './sections'

export function setupMotifs(host: HTMLElement, enabled: () => boolean) {
  const elements = new Map<FeaturedMotif,SVGSVGElement>()
  let active: SVGSVGElement | undefined
  let entered = false
  let fade: gsap.core.Tween | undefined
  let drawing: gsap.core.Timeline | undefined

  function motifFor(name: FeaturedMotif) {
    const existing = elements.get(name)
    if (existing) return existing
    const motif = createMotif(name)
    elements.set(name, motif)
    return motif
  }

  // Prepare offscreen geometry in separate idle callbacks so the first picker
  // click only updates the project and crossfades the selected SVG.
  for (const name of ['evaluator', 'mapping'] as const) {
    if ('requestIdleCallback' in window) requestIdleCallback(() => motifFor(name))
  }

  function settle() {
    drawing?.kill()
    drawing = undefined
    if (!active) return
    for (const line of active.querySelectorAll('[data-draw]')) {
      line.removeAttribute('stroke-dasharray')
      line.removeAttribute('stroke-dashoffset')
    }
    for (const part of active.querySelectorAll('[data-fill],[data-line-fade]')) part.removeAttribute('opacity')
    active.dataset.drawState = 'settled'
  }

  function draw() {
    if (!active || active.dataset.drawState) return
    if (!enabled()) {
      settle()
      return
    }
    const lines = Array.from(active.querySelectorAll('[data-draw]'))
    const fills = Array.from(active.querySelectorAll('[data-fill]'))
    const dashed = active.querySelector('[data-line-fade]')
    for (const line of lines) {
      line.setAttribute('stroke-dasharray', '1 1')
      line.setAttribute('stroke-dashoffset', '1')
    }
    for (const fill of fills) fill.setAttribute('opacity', '0')
    dashed?.setAttribute('opacity', '0')
    active.dataset.drawState = 'playing'
    drawing = gsap.timeline({ onComplete: settle })
    drawing.to(fills, { attr: { opacity: 1 }, duration: .58, stagger: { amount: .48 }, ease: 'none' }, .06)
      .to(lines, { attr: { 'stroke-dashoffset': 0 }, duration: .85, stagger: { amount: .25 }, ease: 'none' }, .07)
    if (dashed) drawing.to(dashed, { attr: { opacity: 1 }, duration: 1, ease: 'none' }, .07)
  }

  function keepOnlyActive() {
    fade?.kill()
    fade = undefined
    for (const element of [...host.children]) if (element !== active) element.remove()
    active?.style.removeProperty('opacity')
  }

  return {
    select(name: FeaturedMotif) {
      const motif = motifFor(name)
      if (motif === active) return
      const previous = active
      if (drawing) settle()
      fade?.kill()
      active = motif
      if (!host.contains(motif)) {
        if (previous && entered && enabled()) motif.style.opacity = '0'
        host.append(motif)
      }
      if (previous && entered && enabled()) {
        const layers = [...host.querySelectorAll<SVGSVGElement>('.feature-motif')].map(element => ({
          element, from: Number(element.style.opacity || 1), to: Number(element === motif),
        }))
        const mix = { value: 0 }
        fade = gsap.to(mix, {
          value: 1, duration: .6, ease: scrollEase, onComplete: keepOnlyActive,
          onUpdate: () => {
            for (const { element, from, to } of layers) {
              element.style.opacity = String(from + (to - from)*mix.value)
            }
          },
        })
      } else keepOnlyActive()
      if (entered) draw()
    },
    enter() {
      entered = true
      draw()
    },
    refreshMotion() {
      if (!enabled()) {
        if (entered) settle()
        keepOnlyActive()
      }
    },
  }
}
