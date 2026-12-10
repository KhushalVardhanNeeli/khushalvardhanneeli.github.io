import { gsap } from 'gsap'
import { hazardRoute, hazardTerrain } from './hazard-board'
import { scrollEase } from './sections'

export type FeaturedMotif = 'hazard' | 'evaluator' | 'mapping'
type Point = readonly [number, number]
const svgNamespace = 'http://www.w3.org/2000/svg'

function svgNode<K extends keyof SVGElementTagNameMap>(
  tag: K, attributes: Record<string, string | number>,
) {
  const node = document.createElementNS(svgNamespace, tag)
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value))
  return node
}

function layer(svg: SVGSVGElement) {
  const group = svgNode('g', {})
  svg.append(group)
  return group
}

function path(parent: SVGElement, d: string, attributes: Record<string, string | number>) {
  const kind = String(attributes.class)
  const hasFill = /motif-(depth|surface|contour)/.test(kind)
  const draw: Record<string, string | number> = kind === 'motif-cell' ? {} :
    'stroke-dasharray' in attributes ? { 'data-line-fade': '' } :
    hasFill ? { 'data-fill': '' } : { 'data-draw': '', pathLength: 1 }
  parent.append(svgNode('path', { d, ...attributes, ...draw }))
}

const coordinates = (points: readonly Point[]) => points.map(([x,y]) => x + ' ' + y).join('L')

function reticle(parent: SVGElement, x: number, y: number) {
  path(parent, 'M'+(x-5)+' '+y+'h3m4 0h3M'+x+' '+(y-5)+'v3m0 4v3', {
    class: 'motif-route', 'stroke-width': .46,
  })
}

function hazard(svg: SVGSVGElement) {
  const heights = Array.from(hazardTerrain[0], (_, column) =>
    hazardTerrain.filter(row => row[column] !== '.').length)
  const ground = layer(svg)
  const shelf = heights.map((height, index) => 'H'+(index*16)+'V'+(81-height*3-index*2)).join('')
  path(ground, 'M0 81'+shelf+'H160V101H0Z', { class: 'motif-depth' })

  const board = layer(svg)
  const project = (x: number, y: number): Point => [53+x*.97+y*.10, 16-x*.085+y*.76]
  const corners = (x: number,y: number,size: number): Point[] =>
    [project(x,y),project(x+size,y),project(x+size,y+size),project(x,y+size)]
  path(board,'M'+coordinates(corners(0,0,100))+'Z',{ class:'motif-surface' })
  const tiles = svgNode('g', { 'data-fill': '' })
  board.append(tiles)
  hazardTerrain.forEach((row, y) => Array.from(row).forEach((tile, x) => {
    if (tile !== '.') path(tiles,'M'+coordinates(corners(x*10,y*10,10))+'Z',{
      class:'motif-cell', 'fill-opacity':tile === '#' ? .20 : tile === 'v' ? .13 : .07,
    })
  }))
  const grid = Array.from({ length: 11 }, (_,index) => index*10).map(offset =>
    'M'+coordinates([project(offset,0),project(offset,100)])+
    'M'+coordinates([project(0,offset),project(100,offset)]),
  ).join('')
  path(board,grid,{ class:'motif-wire', 'stroke-width':.26 })

  const route = layer(svg)
  const points = hazardRoute.map(([x,y]) => project(x,y))
  path(route,'M'+coordinates(points),{ class:'motif-route', 'stroke-width':.72 })
  reticle(route,...points[0])
  reticle(route,...points[points.length-1])
}

function evaluator(svg: SVGSVGElement) {
  const ground = layer(svg)
  path(ground,'M0 88Q32 96 68 66T160 31V101H0Z',{ class:'motif-depth' })
  const contours = layer(svg)
  for (let level = 5; level >= 0; level--) {
    const radius = 19+level*12
    const points = Array.from({ length: 49 },(_,index): Point => {
      const angle = index/48*Math.PI*2
      const distance = radius*(1+.14*Math.cos(3*angle)+.07*Math.sin(angle+level/5))
      return [+(108+Math.cos(angle)*distance).toFixed(1),+(50+Math.sin(angle)*distance*.53).toFixed(1)]
    })
    path(contours,'M'+coordinates(points)+'Z',{
      class:level % 2 === 1 ? 'motif-wire motif-contour' : 'motif-wire',
      'stroke-width':level === 5 ? .55 : .26,
    })
  }
  const sites = layer(svg)
  const footprints = [[54,69,-18],[77,44,18],[112,29,-12],[137,44,24],[124,74,-14]]
  footprints.forEach(([x,y,angle],index)=>{
    sites.append(svgNode('rect',{
      x:x-5,y:y-4,width:10,height:8,transform:'rotate('+angle+' '+x+' '+y+')',
      class:index === 0 ? 'motif-selected' : 'motif-footprint', 'data-fill':'',
    }))
  })
  reticle(sites,54,69)
  const rank = svgNode('text',{ x:62,y:68,'font-size':3.3,class:'motif-rank','data-fill':'' })
  rank.textContent = '01'
  sites.append(rank)
}

function mapping(svg: SVGSVGElement) {
  const depth = layer(svg)
  path(depth,'M0 80L44 88 65 76 107 77 130 54 160 61V101H0Z',{ class:'motif-depth' })
  const contours = layer(svg)
  for (let offset = 0; offset < 54; offset += 9) {
    path(contours,'M0 '+(60+offset)+'L30 '+(51+offset)+' 55 '+(57+offset)+
      ' 86 '+(32+offset)+' 111 '+(38+offset)+' 160 '+(14+offset),{
      class:offset % 18 === 0 ? 'motif-wire' : 'motif-footprint', 'stroke-width':.48,
    })
  }
  const track = layer(svg)
  path(track,'M28 77L132 26',{ class:'motif-route', 'stroke-width':.57, 'stroke-dasharray':'1.2 1.55' })
  reticle(track,28,77)
  reticle(track,132,26)
}

const diagrams = { hazard,evaluator,mapping }

function createMotif(name: FeaturedMotif) {
  const svg = svgNode('svg',{
    class:'feature-motif', viewBox:'0 0 160 100', preserveAspectRatio:'none',
    'data-motif':name, 'aria-hidden':'true',
  })
  diagrams[name](svg)
  return svg
}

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
