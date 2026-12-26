import { hazardRoute, hazardTerrain } from './hazard-board'

export type FeaturedMotif = 'sky' | 'hazard'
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
  const hasFill = 'fill' in attributes || /motif-(depth|surface)/.test(kind)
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

function sky(svg: SVGSVGElement) {
  svg.setAttribute('fill','none')
  const horizon = layer(svg)
  const peaks = 'M0 68H6V66H10V64H14V62H19V61H24V63H28V65H33V67H38V70H44V72H50V70H55V66H60V62H65V55'+
    'H70V47H75V42H81V46H86V51H91V55H97V59H104V54H110V48H116V42H122V36H128V30H134V35H139V40H144V45H149V50H154V54H160'
  path(horizon,peaks+'V100H0Z',{fill:'#4996EF','fill-opacity':.28})
  path(horizon,peaks,{stroke:'#4996EF','stroke-width':.55,'stroke-opacity':.75})
  const clouds = layer(svg)
  clouds.classList.add('sky-clouds')
  for (const [x,y] of [[-6,19],[63,23],[99,12],[144,23]]) {
    const cloud = 'M'+x+' '+y+'v-2h4v-2h4v-2h6v2h3v2h5v2Z'
    path(clouds,cloud,{fill:'#4996EF','fill-opacity':.4})
    path(clouds,cloud,{stroke:'#24D5C6','stroke-opacity':.65,'stroke-width':.38})
  }
  const forest = layer(svg)
  const trees = Array.from({length:28},(_,i)=>{
    const y = 74 + [3,0,-6,2,-2,4,-3][i%7]
    return 'M'+(i*6)+' '+y+'h2v4h2v4h2v4h2V94h-14V'+(y+8)+'h2v-4h2v-4h2Z'
  }).join('')
  path(forest,trees,{fill:'#101328','fill-opacity':.32})
  path(forest,'M0 91H160V100H0Z',{fill:'#302345','fill-opacity':.7})
  path(forest,'M0 91H160',{stroke:'#24D5C6','stroke-width':.8})
  const lantern = layer(svg)
  path(lantern,'M24 91v-6h1v-2h2v-2h3v2h2v2h1v6Z',{fill:'#101328'})
  path(lantern,'M25 90v-5h7v5Zm2-6v-1h3v1Z',{fill:'#24D5C6'})
  path(lantern,'M26 86h2v2h-2Zm3 0h2v2h-2Z',{fill:'#FFE055'})
}

const diagrams = { sky, hazard }

export function createMotif(name: FeaturedMotif) {
  const svg = svgNode('svg',{
    class:'feature-motif', viewBox:'0 0 160 100', preserveAspectRatio:'none',
    'data-motif':name, 'aria-hidden':'true',
  })
  diagrams[name](svg)
  return svg
}
