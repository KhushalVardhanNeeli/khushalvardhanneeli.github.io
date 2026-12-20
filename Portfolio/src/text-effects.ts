import { ms, frame as scheduleFrame, cancelFrame } from './motion'
import { hover } from 'motion'

// Updating digits in place lets the clock keep ticking during a label flip.
export function setRollText(element: HTMLElement, text: string) {
  if (element.children.length !== text.length) {
    const letters = Array.from(text, (character, index) => {
      const letter = document.createElement('span')
      letter.className = 'roll-letter'
      letter.style.setProperty('--order', String(index))
      letter.style.whiteSpace = 'pre'
      letter.textContent = character
      return letter
    })
    element.replaceChildren(...letters)
  } else {
    Array.from(element.children).forEach((letter, index) => {
      const character = letter.firstChild
      if (character?.nodeType === Node.TEXT_NODE && character.nodeValue !== text[index]) {
        character.nodeValue = text[index]
      }
    })
  }
}

export function setupTextEffects(enabled: () => boolean) {
  const heading = document.querySelector('h1')!
  const slots = Array.from(heading.querySelectorAll<HTMLElement>('.slot'))
  let resetSprings: (() => void) | undefined
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const springs = slots.map(slot => ({
      letter:slot.querySelector<HTMLElement>('.letter')!, x:0, v:0, target:0,
    }))
    let springFrame = 0
    let previous = 0
    // Exact damped spring solution for the original stiffness 230 and damping 30.
    const damping = 30 / 2
    const frequency = Math.sqrt(230 - damping ** 2)
    function step(now:number) {
      const dt = Math.max(0,now-previous)/1000
      previous = now
      springFrame = 0
      const decay = Math.exp(-damping*dt)
      const cos = Math.cos(frequency*dt)
      const sin = Math.sin(frequency*dt)
      let moving = false
      for (const point of springs) {
        if (point.x === point.target && !point.v) continue
        const a = point.x - point.target
        const b = (point.v + damping*a)/frequency
        const delta = decay*(a*cos + b*sin)
        point.x = point.target + delta
        point.v = decay*frequency*(b*cos - a*sin) - damping*delta
        if (Math.abs(delta) < .001 && Math.abs(point.v) < .01) {
          point.x = point.target
          point.v = 0
        } else moving = true
        point.letter.style.transform = Math.abs(point.x) < .005 ? '' :
          `translateX(${point.x * 3}px) skewX(${point.x * 4}deg)`
      }
      if (moving) springFrame = scheduleFrame(step)
    }
    function wake() {
      if (springFrame) return
      previous = performance.now()
      springFrame = scheduleFrame(step)
    }
    let centers: {x:number;y:number}[] | undefined
    let radius = 0
    const invalidate = () => { centers = undefined }
    new ResizeObserver(invalidate).observe(heading)
    window.addEventListener('resize', invalidate)
    heading.addEventListener('pointermove', event => {
      if (!enabled() || event.pointerType === 'touch') return
      if (!centers) {
        radius = Math.min(155, heading.clientWidth * .28)
        centers = slots.map(slot => {
          const box = slot.getBoundingClientRect()
          return {x:box.left + box.width/2 + scrollX, y:box.top + box.height/2 + scrollY}
        })
      }
      centers.forEach(({x,y}, index) => {
        const dx = x - event.pageX
        const dy = y - event.pageY
        const proximity = Math.max(0, 1 - Math.hypot(dx, dy) / radius)
        springs[index].target = (dx < 0 ? -1 : 1) * proximity ** 2
      })
      wake()
    })
    const settle = () => {
      for (const point of springs) point.target = 0
      if (enabled()) wake()
    }
    resetSprings = () => {
      cancelFrame(springFrame)
      springFrame = 0
      for (const point of springs) {
        point.x = point.v = point.target = 0
        point.letter.style.transform = ''
      }
    }
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) { resetSprings?.(); clearScramble() }
    }).observe(heading)
    heading.addEventListener('pointerleave', settle)
    window.addEventListener('blur', settle)
  }

  const flip = new URLSearchParams(location.search).get('nav') === 'flip'
  const navLabels = flip ? 'nav a, ' : ''
  document.querySelectorAll<HTMLElement>(navLabels + '#place').forEach(label => {
    if (label.matches('a')) label.setAttribute('aria-label', label.textContent!)
    setRollText(label, label.textContent!)
  })
  hover(navLabels + '#motion', label => {
    if (!enabled()) return
    label.classList.add('rolling')
    return () => label.classList.remove('rolling')
  })

  document.querySelectorAll<HTMLElement>(navLabels + '#motion').forEach(label => {
    label.addEventListener('focus', () => {
      if (enabled() && label.matches(':focus-visible')) label.classList.add('rolling')
    })
    label.addEventListener('blur', () => label.classList.remove('rolling'))
  })

  let frame = 0
  function clearScramble() {
    cancelFrame(frame)
    slots.forEach(slot => delete slot.dataset.glyph)
  }
  function resolveName() {
    const start = performance.now()
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'
    let lastStep = -1
    function draw(now: number) {
      const elapsed = now - start
      if (!enabled() || elapsed >= ms('scramble')) { clearScramble(); return }
      const step = Math.floor(elapsed / ms('glyph'))
      if (step !== lastStep) {
        lastStep = step
        slots.forEach((slot, index) => {
          if (elapsed < ms('resolve') + index / (slots.length - 1) * (ms('scramble') - ms('resolve'))) {
            slot.dataset.glyph = alphabet[(index * 7 + step * 11) % alphabet.length]
          } else delete slot.dataset.glyph
        })
      }
      frame = scheduleFrame(draw)
    }
    draw(start)
  }
  function reset() {
    clearScramble()
    resetSprings?.()
    document.querySelectorAll('.rolling').forEach(label => label.classList.remove('rolling'))
  }
  return { resolveName, reset }
}

