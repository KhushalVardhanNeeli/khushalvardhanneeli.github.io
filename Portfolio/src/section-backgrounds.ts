import { hazardRoute, hazardTerrain } from './hazard-board'

type Point = readonly [number, number]
type Frame = { elapsed: number; reveal: number; pointer: Point | undefined; still: boolean }
type Paint = (context: CanvasRenderingContext2D, frame: Frame) => void

const frameInterval = 1000 / 30
const entranceDuration = 1200
const terrainOpacity: Record<string, number> = { '#': .062, v: .045, w: .027 }
const scatter: readonly Point[] = [
  [18,81],[24,75],[26,66],[33,66],[38,58],[30,55],[40,48],[47,51],
  [48,42],[57,46],[57,34],[62,39],[65,26],[75,31],[84,22],[88,35],
]

function trace(points: readonly Point[]) {
  const path = new Path2D()
  path.moveTo(...points[0])
  points.slice(1).forEach(point => path.lineTo(...point))
  return path
}

function along(points: readonly Point[]) {
  const lengths = points.slice(1).map(([x,y], index) => Math.hypot(x - points[index][0], y - points[index][1]))
  const length = lengths.reduce((sum, distance) => sum + distance, 0)
  return (progress: number): Point => {
    let remaining = length * progress
    for (let index = 0; index < lengths.length; index++) {
      const section = lengths[index]
      if (remaining <= section) {
        const [x,y] = points[index]
        const [nextX,nextY] = points[index+1]
        return [x + (nextX-x) * remaining/section, y + (nextY-y) * remaining/section]
      }
      remaining -= section
    }
    return points[points.length - 1]
  }
}

function bezier([a,b,c,d]: readonly [Point,Point,Point,Point]) {
  return Array.from({ length: 33 }, (_, index): Point => {
    const t = index/32, u = 1-t
    const coordinate = (axis: 0 | 1) => u**3*a[axis] + 3*u*u*t*b[axis] + 3*u*t*t*c[axis] + t**3*d[axis]
    return [coordinate(0),coordinate(1)]
  })
}

const boardPath = trace(hazardRoute)
const boardWalker = along(hazardRoute)
const frontierPoints = [
  ...bezier([[14,84],[22,59],[28,40],[43,28]]),
  ...bezier([[43,28],[58,16],[69,18],[92,16]]).slice(1),
]
const frontierPath = trace(frontierPoints)
const frontierWalker = along(frontierPoints)
const axes = trace([[10,10],[10,90],[94,90]])
const axisTicks = new Path2D()
for (let tick = 20; tick <= 90; tick += 10) {
  axisTicks.moveTo(tick,89)
  axisTicks.lineTo(tick,91)
  axisTicks.moveTo(9,tick)
  axisTicks.lineTo(11,tick)
}
const boardLines = new Path2D()
for (let offset = 0; offset <= 100; offset += 10) {
  boardLines.moveTo(offset,0)
  boardLines.lineTo(offset,100)
  boardLines.moveTo(0,offset)
  boardLines.lineTo(100,offset)
}

function proximity(pointer: Point | undefined, x: number, y: number, radius: number) {
  return pointer ? Math.max(0, 1 - Math.hypot(pointer[0]-x,pointer[1]-y)/radius) : 0
}

function dot(context: CanvasRenderingContext2D, [x,y]: Point, radius: number, opacity: number) {
  context.globalAlpha = opacity
  context.beginPath()
  context.arc(x,y,radius,0,2*Math.PI)
  context.fill()
}

const paintGrid: Paint = (context, { elapsed, reveal, pointer, still }) => {
  if (reveal < 1) {
    context.beginPath()
    context.rect(0,0,100*reveal,100)
    context.clip()
  }
  hazardTerrain.forEach((row,y) => Array.from(row).forEach((terrain,x) => {
    const light = proximity(pointer,x*10+5,y*10+5,17)
    context.globalAlpha = (terrainOpacity[terrain] ?? 0) + .075 * light
    context.fillRect(x*10,y*10,10,10)
  }))
  context.lineWidth = .25
  context.globalAlpha = .16
  context.stroke(boardLines)
  context.lineWidth = .56
  context.globalAlpha = .17
  context.stroke(boardPath)
  const phase = elapsed % 20000 / 20000
  const opacity = still ? .32 : .37 * Math.min(1, phase/.045, (1-phase)/.06)
  const position = still ? .22 : phase
  context.lineWidth = .34
  context.globalAlpha = .22
  for (const [x,y] of [hazardRoute[0], hazardRoute[hazardRoute.length-1]]) {
    context.strokeRect(x-2,y-2,4,4)
  }
  if (!still) {
    for (let trail = 3; trail > 0; trail--) {
      dot(context,boardWalker(Math.max(0,position-trail*.012)),.42-trail*.065,opacity*(4-trail)/5)
    }
  }
  dot(context,boardWalker(position),.61,opacity)
}

const paintFrontier: Paint = (context, { elapsed, reveal, pointer, still }) => {
  // The canvas has a shared opacity cap so overlapping marks stay readable under white text.
  const curveReveal = Math.max(0,(reveal-.18)/.82)
  context.globalAlpha = .42 * Math.min(1,reveal*2.5)
  context.lineWidth = .25
  context.stroke(axes)
  context.stroke(axisTicks)
  context.globalAlpha = .7 * curveReveal
  context.lineWidth = .62
  context.stroke(frontierPath)
  scatter.forEach(([x,y],index) => {
    const driftX = still ? 0 : Math.sin(elapsed/4600+index*1.4)*1.1
    const driftY = still ? 0 : Math.cos(elapsed/5100+index*.9)*1.05
    const point: Point = [x+driftX,y+driftY]
    const bright = proximity(pointer,...point,15)
    const arrival = Math.max(0,Math.min(1,(reveal-.19-index*.025)*3))
    if (bright) dot(context,point,1.15+.55*bright,.34*bright*arrival)
    dot(context,point,.44+.35*bright,(.38+.45*bright)*arrival)
  })
  const phase = elapsed % 5400 / 5400
  const opacity = still ? .78 : .86 * Math.min(1, phase/.13, (1-phase)/.18)
  const point = frontierWalker(still ? .44 : phase)
  context.globalAlpha = .36 * opacity
  context.lineWidth = .25
  context.setLineDash([.75,1.1])
  context.beginPath()
  context.moveTo(point[0],90)
  context.lineTo(...point)
  context.lineTo(10,point[1])
  context.stroke()
  context.setLineDash([])
  dot(context,point,.7,opacity)
}

function setupBackground(canvas: HTMLCanvasElement, draw: Paint, enabled: () => boolean, getPointer: () => Point | undefined) {
  const context = canvas.getContext('2d')!
  const section = canvas.closest('section')!
  const ink = getComputedStyle(document.documentElement).getPropertyValue('--ice-blue').trim()
  let visible = false
  let entered = false
  let request = 0
  let lastFrame: number | undefined
  let elapsed = 0
  let revealTime = 0

  function paint(still: boolean) {
    const rect = canvas.getBoundingClientRect()
    const scale = Math.min(devicePixelRatio,2)
    const width = Math.max(1,Math.round(rect.width*scale)), height = Math.max(1,Math.round(rect.height*scale))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    context.clearRect(0,0,width,height)
    context.save()
    context.scale(width/100,height/100)
    context.fillStyle = context.strokeStyle = ink
    const reveal = still ? 1 : Math.min(revealTime/entranceDuration,1)
    const cursor = still ? undefined : getPointer()
    const pointer: Point | undefined = cursor && [
      (cursor[0]-rect.left)*100/rect.width, (cursor[1]-rect.top)*100/rect.height,
    ]
    draw(context,{ elapsed, reveal: 1-(1-reveal)**2, pointer, still })
    context.restore()
  }

  function animate(now: number) {
    request = 0
    if (!visible || !entered || document.hidden || !enabled()) return
    const step = lastFrame === undefined ? frameInterval : now-lastFrame
    if (step >= frameInterval-.04) {
      const activeTime = lastFrame === undefined ? 0 : step
      if (revealTime >= entranceDuration) elapsed += activeTime
      revealTime += activeTime
      paint(false)
      lastFrame = now
    }
    request = requestAnimationFrame(animate)
  }

  function refresh() {
    const inView = visible && !document.hidden
    if (inView && entered && enabled()) {
      if (!request) request = requestAnimationFrame(animate)
      return
    }
    if (request) cancelAnimationFrame(request)
    request = 0
    lastFrame = undefined
    if (inView && !enabled()) {
      if (entered) revealTime = entranceDuration
      paint(true)
    }
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio > 0
    refresh()
  }, { threshold: [0,.0001] }).observe(section)
  new ResizeObserver(refresh).observe(canvas)
  document.addEventListener('visibilitychange',refresh)

  return {
    enter() { entered = true; refresh() },
    refresh,
  }
}

export function setupSectionBackgrounds(enabled: () => boolean) {
  let pointer: Point | undefined
  window.addEventListener('pointermove',event => {
    if (event.pointerType !== 'touch') pointer = [event.clientX,event.clientY]
  },{ passive: true })
  document.documentElement.addEventListener('pointerleave',() => { pointer = undefined })
  window.addEventListener('blur',() => { pointer = undefined })

  return {
    about: setupBackground(document.querySelector<HTMLCanvasElement>('#about-motion')!,paintGrid,enabled,() => pointer),
    contact: setupBackground(document.querySelector<HTMLCanvasElement>('#contact-motion')!,paintFrontier,enabled,() => pointer),
  }
}
