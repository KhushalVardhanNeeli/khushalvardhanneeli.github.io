import { ms, frame, cancelFrame } from './motion'
import { hazardRoute, hazardTerrain } from './hazard-board'

type Point = readonly [number, number]
type Frame = { elapsed: number; reveal: number; pointer: Point | undefined; still: boolean }
type Paint = (context: CanvasRenderingContext2D, frame: Frame) => void

const frameInterval = 1000 / 30

const terrainOpacity: Record<string, number> = { '#': .12, v: .10, w: .08 }
const clamp = (value: number) => Math.min(1,Math.max(0,value))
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
const boardRouteLength = hazardRoute.slice(1).reduce((length,[x,y],index) =>
  length + Math.hypot(x-hazardRoute[index][0],y-hazardRoute[index][1]),0)
const boardCells = hazardTerrain.flatMap((row,y) => Array.from(row,(terrain,x) => ({
  x:x*10,y:y*10,arrival:(x+y)/18,opacity:terrainOpacity[terrain] ?? 0,
})))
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
  // The reveal expands from the corner where this board's recorded path starts.
  for (const cell of boardCells) {
    const arrival = clamp((reveal - cell.arrival*.48)/.24)
    const light = proximity(pointer,cell.x+5,cell.y+5,17)
    const pulse = 4*arrival*(1-arrival)
    context.globalAlpha = arrival*(cell.opacity+.13*light)
    if (context.globalAlpha > 0) context.fillRect(cell.x,cell.y,10,10)
    if (pulse > 0) {
      context.globalAlpha = .28*pulse
      context.lineWidth = .27
      context.strokeRect(cell.x+.55,cell.y+.55,8.9,8.9)
    }
  }

  context.lineWidth = .22
  context.globalAlpha = .14*clamp((reveal-.24)/.36)
  context.stroke(boardLines)
  const route = clamp((reveal-.20)/.73)
  context.lineJoin = 'miter'
  context.lineWidth = .62
  context.globalAlpha = .27
  context.setLineDash([boardRouteLength,boardRouteLength])
  context.lineDashOffset = boardRouteLength*(1-route)
  context.stroke(boardPath)
  context.setLineDash([])
  context.lineDashOffset = 0

  const start = hazardRoute[0]
  const finish = hazardRoute[hazardRoute.length-1]
  context.globalAlpha = .42*clamp(reveal*5)
  context.strokeRect(start[0]-2.2,start[1]-2.2,4.4,4.4)
  context.globalAlpha = .42*clamp((route-.88)/.12)
  context.strokeRect(finish[0]-2.2,finish[1]-2.2,4.4,4.4)
  if (reveal < 1 && route === 0) return

  const phase = elapsed % ms('walker') / ms('walker')
  const position = still ? .22 : reveal < 1 ? route : phase
  const opacity = still || reveal < 1 ? .45 : .48*Math.min(1,phase/.025,(1-phase)/.035)
  dot(context,boardWalker(position),.62,opacity)
}

const paintFrontier: Paint = (context, { elapsed, reveal: progress, pointer, still }) => {
  const reveal = 1-(1-progress)**2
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
  const phase = elapsed % ms('frontier') / ms('frontier')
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

function setupBackground(canvas: HTMLCanvasElement, draw: Paint, enabled: () => boolean, getPointer: () => Point | undefined, once: boolean) {
  const context = canvas.getContext('2d')!
  const section = canvas.closest('section')!
  const ink = getComputedStyle(document.documentElement).getPropertyValue('--ice-blue').trim()
  let visible = false
  let entered = false
  let request = 0
  let lastFrame: number | undefined
  let elapsed = 0
  let revealTime = 0
  let lastPaintWasStill = false
  let width = 0
  let height = 0
  const entranceDuration = ms('reveal')
  const maxScale = once || matchMedia('(pointer: coarse)').matches ? 1.5 : 2

  // The drawing is anchored to the page. Read its box only when layout
  // changes, never after another animation has written styles in this frame.
  let left = 0, top = 0, scroll = scrollY
  if (!once) {
    const geometry = new ResizeObserver(() => {
      const box = canvas.getBoundingClientRect()
      left = box.left
      top = box.top + scrollY
    })
    geometry.observe(canvas)
    geometry.observe(section)
    geometry.observe(document.querySelector('main')!)
    window.addEventListener('scroll', () => { scroll = scrollY }, { passive: true })
  }

  function paint(still: boolean) {
    if (!width || !height) return
    const resized = canvas.width !== width || canvas.height !== height
    if (still && lastPaintWasStill && !resized) return
    lastPaintWasStill = still
    if (resized) {
      canvas.width = width
      canvas.height = height
    }
    context.clearRect(0,0,width,height)
    context.save()
    context.scale(width/100,height/100)
    context.fillStyle = context.strokeStyle = ink
    const reveal = still ? 1 : Math.min(revealTime/entranceDuration,1)
    const cursor = still ? undefined : getPointer()
    let pointer: Point | undefined
    if (cursor) {
      const scale = Math.min(devicePixelRatio,maxScale)
      pointer = [(cursor[0]-left)*100*scale/width,(cursor[1]+scroll-top)*100*scale/height]
    }
    draw(context,{ elapsed, reveal, pointer, still })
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
    if (once && revealTime >= entranceDuration) {
      paint(true)
      return
    }
    request = frame(animate)
  }

  function refresh() {
    const inView = visible && !document.hidden
    if (inView && once && revealTime >= entranceDuration) {
      paint(true)
      return
    }
    if (inView && entered && enabled()) {
      if (!request) request = frame(animate)
      return
    }
    if (request) cancelFrame(request)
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
  new ResizeObserver(([entry]) => {
    const scale = Math.min(devicePixelRatio,maxScale)
    width = Math.round(entry.contentRect.width*scale)
    height = Math.round(entry.contentRect.height*scale)
    refresh()
  }).observe(canvas)
  document.addEventListener('visibilitychange',refresh)

  return {
    enter() {
      entered = true
      // A direct desktop jump already passed the section visibility test.
      // Supply the static frame even if the canvas observer fires a frame later.
      if (!once && !enabled() && !document.hidden) {
        revealTime = entranceDuration
        paint(true)
      }
      refresh()
    },
    refresh() {
      // A preference change can arrive between a jump and observer delivery.
      // Sample once on that action so the previous moving frame never lingers.
      if (entered && !enabled() && !document.hidden) {
        const box = section.getBoundingClientRect()
        visible = box.top < innerHeight && box.bottom > 0
      }
      refresh()
    },
  }
}

export function setupSectionBackgrounds(enabled: () => boolean, once = false) {
  let pointer: Point | undefined
  if (!once && matchMedia('(hover: hover) and (pointer: fine)').matches) window.addEventListener('pointermove',event => {
    if (event.pointerType !== 'touch') pointer = [event.clientX,event.clientY]
  },{ passive: true })
  document.documentElement.addEventListener('pointerleave',() => { pointer = undefined })
  window.addEventListener('blur',() => { pointer = undefined })

  return {
    about: setupBackground(document.querySelector<HTMLCanvasElement>('#about-motion')!,paintGrid,enabled,() => pointer,once),
    contact: setupBackground(document.querySelector<HTMLCanvasElement>('#contact-motion')!,paintFrontier,enabled,() => pointer,once),
  }
}
