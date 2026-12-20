// Read the shared CSS timing scale once, after the active stylesheet loads.
const values = new Map<string,string>()
function token(name: string) {
  if (!values.size) {
    const style = getComputedStyle(document.documentElement)
    for (const property of style) {
      if (property.startsWith('--dur-') || property.startsWith('--ease-')) {
        values.set(property.slice(2),style.getPropertyValue(property).trim())
      }
    }
  }
  const value = values.get(name)
  if (!value) throw new Error('Missing motion token '+name)
  return value
}
// Vite can shorten 1100ms to 1.1s in production.
const durations = new Map<string,number>()
export function ms(name: string) {
  if (!durations.has(name)) {
    const value = token('dur-'+name)
    durations.set(name,parseFloat(value) * (value.endsWith('ms') ? 1 : 1000))
  }
  return durations.get(name)!
}
export const seconds = (name: string) => ms(name)/1000
export const ease = (name: string) => token('ease-'+name)
export function curve(name: string) {
  return ease(name).replace('cubic-bezier(','').slice(0,-1).split(',').map(Number) as [number,number,number,number]
}

// One queue for script-driven frames. The full build supplies its existing
// GSAP ticker. Touch uses a native frame only while there is work to do.
type Tick = () => void
let ticker: {add(callback: Tick, once: boolean, prioritize: boolean): unknown; remove(callback: Tick): unknown} | undefined
let listening = false
let nativeFrame = 0
let next = 0
const input = new Map<number,FrameRequestCallback>()
const jobs = new Map<number,FrameRequestCallback>()

function sleep() {
  if (listening) ticker!.remove(flush)
  listening = false
  if (nativeFrame) cancelAnimationFrame(nativeFrame)
  nativeFrame = 0
}

function flush() {
  nativeFrame = 0
  const now = performance.now()
  const last = next
  // Read/advance scroll before palette and canvas writes can dirty styles.
  for (const queue of [input,jobs]) {
    for (const [id,job] of queue) {
      if (id > last) break
      queue.delete(id)
      job(now)
    }
  }
  if (!jobs.size && !input.size) sleep()
  else wake()
}

function wake() {
  if ((!jobs.size && !input.size) || document.hidden || listening || nativeFrame) return
  if (ticker) {
    listening = true
    // Waking a sleeping GSAP ticker may invoke listeners synchronously.
    // Let callers store their cancellation handles before the first tick.
    queueMicrotask(() => {
      if (listening) ticker!.add(flush,false,true)
    })
  } else nativeFrame = requestAnimationFrame(flush)
}

export function useTicker(driver: NonNullable<typeof ticker>) {
  sleep()
  ticker = driver
  wake()
}

export function frame(callback: FrameRequestCallback, priority = false) {
  const id = ++next
  const queue = priority ? input : jobs
  queue.set(id,callback)
  wake()
  return id
}

export function cancelFrame(id: number) {
  jobs.delete(id)
  input.delete(id)
  if (!jobs.size && !input.size) sleep()
}

document.addEventListener('visibilitychange', () => document.hidden ? sleep() : wake())
