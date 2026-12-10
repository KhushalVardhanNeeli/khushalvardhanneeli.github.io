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
  const group = svgNode('g', { 'data-rise': '' })
  svg.append(group)
  return group
}

function path(parent: SVGElement, d: string, attributes: Record<string, string | number>) {
  parent.append(svgNode('path', { d, ...attributes }))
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
  hazardTerrain.forEach((row, y) => Array.from(row).forEach((tile, x) => {
    if (tile !== '.') path(board,'M'+coordinates(corners(x*10,y*10,10))+'Z',{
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
      class:index === 0 ? 'motif-selected' : 'motif-footprint',
    }))
  })
  reticle(sites,54,69)
  const rank = svgNode('text',{ x:62,y:68,'font-size':3.3,class:'motif-rank' })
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
  let fade: gsap.core.Timeline | undefined
  let rise: gsap.core.Timeline | undefined

  function settle() {
    rise?.kill()
    rise = undefined
    if (!active) return
    for (const layer of active.querySelectorAll<SVGGElement>('[data-rise]')) {
      layer.removeAttribute('transform')
      layer.style.removeProperty('opacity')
    }
    active.dataset.drawState = 'settled'
  }

  function spring() {
    if (!active || active.dataset.drawState) return
    if (!enabled()) {
      settle()
      return
    }
    const layers = active.querySelectorAll('[data-rise]')
    active.dataset.drawState = 'playing'
    rise = gsap.timeline({ onComplete:settle })
    // All layers translate in SVG user units. Writing the known matrix directly
    // avoids measuring every layer's bounding box on the first Featured frame.
    layers.forEach((layer, index) => {
      const pos = { y:39 }
      layer.setAttribute('transform','translate(0 39)')
      rise!.to(pos,{
        y:0, duration:.94, ease:'back.out(1.16)',
        onUpdate:()=>layer.setAttribute('transform','translate(0 '+pos.y+')'),
      },index*.085)
    })
    rise.fromTo(layers,{ opacity:0 },{ opacity:1,duration:.42,ease:scrollEase,stagger:.085 },0)
  }

  function keepOnlyActive() {
    fade?.kill()
    fade = undefined
    for (const element of [...host.children]) if (element !== active) element.remove()
    active?.style.removeProperty('opacity')
  }

  return {
    select(name: FeaturedMotif) {
      const motif = elements.get(name) ?? createMotif(name)
      elements.set(name,motif)
      if (motif === active) return
      const previous = active
      if (rise) settle()
      fade?.kill()
      active = motif
      if (!host.contains(motif)) {
        if (previous && entered && enabled()) gsap.set(motif,{ opacity:0 })
        host.append(motif)
      }
      if (previous && entered && enabled()) {
        const outgoing = [...host.children].filter(element => element !== motif)
        fade = gsap.timeline({ defaults:{ duration:.6,ease:scrollEase }, onComplete:keepOnlyActive })
        fade.to(outgoing,{ opacity:0 },0).to(motif,{ opacity:1 },0)
      } else keepOnlyActive()
      if (entered) spring()
    },
    enter() {
      entered = true
      spring()
    },
    refreshMotion() {
      if (!enabled()) {
        if (entered) settle()
        keepOnlyActive()
      }
    },
  }
}
