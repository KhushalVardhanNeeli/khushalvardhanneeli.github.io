import { gsap } from 'gsap'
import { hazardRoute, hazardTerrain } from './hazard-board'
import { scrollEase } from './sections'

export type FeaturedMotif = 'hazard' | 'evaluator' | 'mapping'
const svgNamespace = 'http://www.w3.org/2000/svg'

function svgNode<K extends keyof SVGElementTagNameMap>(
  tag: K, attributes: Record<string, string | number>,
) {
  const node = document.createElementNS(svgNamespace, tag)
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value))
  return node
}

function line(parent: SVGElement, d: string, width = .32) {
  const path = svgNode('path', { d, 'stroke-width': width, 'data-draw': '' })
  parent.append(path)
  return path
}

function crosshair(parent: SVGElement, x: number, y: number, size: number) {
  line(parent, `M${x-size} ${y}H${x-2}m4 0H${x+size}M${x} ${y-size}V${y-2}m0 4V${y+size}`, .55)
}

function hazard(parent: SVGElement) {
  const fillByTerrain: Record<string, number> = { '#': .94, v: .55, w: .27 }
  hazardTerrain.forEach((row, y) => Array.from(row).forEach((tile, x) => {
    const fill = fillByTerrain[tile]
    if (fill) parent.append(svgNode('rect', {
      x: x * 10, y: y * 10, width: 10, height: 10, stroke: 'none', fill: 'currentColor',
      'fill-opacity': fill, 'data-reveal': '',
    }))
  }))
  const grid = Array.from({ length: 11 }, (_, index) => index * 10)
    .map(offset => `M${offset} 0V100M0 ${offset}H100`).join('')
  line(parent, grid)
  line(parent, 'M' + hazardRoute.map(([x,y]) => `${x} ${y}`).join('L'), 1.22).setAttribute('data-route', '')
}

function evaluator(parent: SVGElement) {
  // Nested outlines represent the relative-depth surface scored by the evaluator.
  const contour = svgNode('g', { opacity: .65 })
  parent.append(contour)
  for (let level = 0; level < 8; level++) {
    const radius = 15 + level * 5.5
    const points = Array.from({ length: 65 }, (_, index) => {
      const phase = index / 64 * Math.PI * 2
      const distance = radius * (1 + .18 * Math.cos(3 * phase) - .1 * Math.sin(5 * phase + level / 9))
      return `${(51 + Math.cos(phase) * distance).toFixed(1)} ${(50 + Math.sin(phase) * distance * .82).toFixed(1)}`
    })
    line(contour, 'M' + points.join('L') + 'Z')
  }

  const footprints = [[25,24,-16], [43,31,16], [60,21,27], [66,49,-12], [31,64,23], [80,71,12]]
  footprints.forEach(([x,y,angle], index) => {
    const selected = index === 0
    parent.append(svgNode('rect', {
      x: x - 5, y: y - 5, width: 10, height: 10, transform: `rotate(${angle} ${x} ${y})`,
      fill: selected ? 'currentColor' : 'none', 'fill-opacity': .32,
      'stroke-width': selected ? 1 : .62, 'data-reveal': '',
    }))
  })
  crosshair(parent, 25, 24, 10)
  const rank = svgNode('text', { x: 13, y: 16, fill: 'currentColor', stroke: 'none', 'font-size': 4, 'data-reveal': '' })
  rank.textContent = '01'
  parent.append(rank)
}

function mapping(parent: SVGElement) {
  const bank = svgNode('g', { opacity: .8 })
  parent.append(bank)
  for (let offset = -20; offset <= 31; offset += 4.25) {
    line(bank, `M-5 ${30+offset}C12 ${5+offset} 29 ${42+offset} 49 ${26+offset}S74 ${13+offset} 104 ${32+offset}`)
    line(bank, `M-5 ${72+offset}C19 ${89+offset} 35 ${48+offset} 54 ${67+offset}S87 ${89+offset} 106 ${66+offset}`)
  }
  // Separate short segments keep the route dashed as it is drawn in.
  const dx = 64, dy = -59
  const segments = Array.from({ length: 22 }, (_, index) => {
    const start = index / 22, end = start + .025
    return `M${12 + start * dx} ${76 + start * dy}L${12 + end * dx} ${76 + end * dy}`
  })
  segments.forEach(dash => line(parent, dash, .68))
  crosshair(parent, 76, 17, 11)
  line(parent, 'M8 76h8m-4-4v8', .58)
}

const diagrams = { hazard, evaluator, mapping }

function createMotif(name: FeaturedMotif) {
  const motif = svgNode('svg', { class: 'feature-motif', viewBox: '0 0 100 100', 'data-motif': name, 'aria-hidden': 'true' })
  const artwork = svgNode('g', { class: 'motif-art', fill: 'none', stroke: 'currentColor' })
  diagrams[name](artwork)
  motif.append(artwork)
  return motif
}

export function setupMotifs(host: HTMLElement, enabled: () => boolean) {
  const seen = new Set<SVGSVGElement>()
  const elements = new Map<FeaturedMotif, SVGSVGElement>()
  let active: SVGSVGElement | undefined
  let entered = false
  let fade: gsap.core.Timeline | undefined
  let drawing: { timeline: gsap.core.Timeline; motif: SVGSVGElement } | undefined

  function stopDrawing() {
    if (!drawing) return
    const { timeline, motif } = drawing
    timeline.kill()
    drawing = undefined
    for (const path of motif.querySelectorAll<SVGElement>('[data-draw]')) {
      path.style.removeProperty('stroke-dasharray')
      path.style.removeProperty('stroke-dashoffset')
    }
    for (const part of motif.querySelectorAll<SVGElement>('[data-reveal]')) part.style.removeProperty('opacity')
    motif.dataset.drawState = 'settled'
  }

  function draw(motif: SVGSVGElement) {
    if (seen.has(motif)) return
    seen.add(motif)
    if (!enabled()) {
      motif.dataset.drawState = 'settled'
      return
    }
    motif.dataset.drawState = 'playing'
    const timeline = gsap.timeline({ defaults: { ease: scrollEase }, onComplete: stopDrawing })
    drawing = { timeline, motif }
    const paths = [...motif.querySelectorAll<SVGGeometryElement>('[data-draw]')]
    for (const path of paths) {
      const length = Math.max(1, path.getTotalLength()) + 1
      gsap.set(path, { strokeDasharray: `${length} ${length}`, strokeDashoffset: length })
    }
    const route = paths.find(path => path.hasAttribute('data-route'))
    timeline.to(paths.filter(path => path !== route), { strokeDashoffset: 0, duration: .88, stagger: { amount: .28 } }, 0)
    if (route) timeline.to(route, { strokeDashoffset: 0, duration: .79 }, .35)
    const tiles = motif.querySelectorAll('[data-reveal]')
    if (tiles.length) timeline.from(tiles, { opacity: 0, duration: .42, stagger: { amount: .51 } }, .06)
  }

  function keepOnlyActive() {
    fade?.kill()
    fade = undefined
    for (const motif of [...host.children]) if (motif !== active) motif.remove()
    active?.style.removeProperty('opacity')
  }

  return {
    select(name: FeaturedMotif) {
      const motif = elements.get(name) ?? createMotif(name)
      elements.set(name, motif)
      if (motif === active) return
      const previous = active
      stopDrawing()
      fade?.kill()
      active = motif
      if (!host.contains(motif)) {
        if (previous && entered && enabled()) gsap.set(motif, { opacity: 0 })
        host.append(motif)
      }
      if (previous && entered && enabled()) {
        const outgoing = [...host.children].filter(element => element !== motif)
        fade = gsap.timeline({ defaults: { duration: .6, ease: scrollEase }, onComplete: keepOnlyActive })
        fade.to(outgoing, { opacity: 0 }, 0).to(motif, { opacity: 1 }, 0)
      } else keepOnlyActive()
      if (entered) draw(motif)
    },
    enter() {
      entered = true
      if (active) draw(active)
    },
    refreshMotion() {
      if (!enabled()) {
        stopDrawing()
        keepOnlyActive()
      }
    },
  }
}
