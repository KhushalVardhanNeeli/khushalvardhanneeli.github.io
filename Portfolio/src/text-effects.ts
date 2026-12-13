import { hover, springValue } from 'motion'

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
    const springs = slots.map(slot => {
      const letter = slot.querySelector<HTMLElement>('.letter')!
      const displacement = springValue<number>(0, { stiffness: 230, damping: 30 })
      displacement.on('change', value => {
        letter.style.transform = Math.abs(value) < .005 ? '' :
          `translateX(${value * 3}px) skewX(${value * 4}deg)`
      })
      return displacement
    })

    heading.addEventListener('pointermove', event => {
      if (!enabled() || event.pointerType === 'touch') return
      const radius = Math.min(155, heading.clientWidth * .28)
      slots.forEach((slot, index) => {
        const box = slot.getBoundingClientRect()
        const dx = box.left + box.width / 2 - event.clientX
        const dy = box.top + box.height / 2 - event.clientY
        const proximity = Math.max(0, 1 - Math.hypot(dx, dy) / radius)
        springs[index].set((dx < 0 ? -1 : 1) * proximity ** 2)
      })
    })
    const settle = () => springs.forEach(spring => spring.set(0))
    resetSprings = () => springs.forEach(spring => spring.jump(0))
    heading.addEventListener('pointerleave', settle)
    window.addEventListener('blur', settle)
  }

  const flip = new URLSearchParams(location.search).get('nav') === 'flip'
  const navLabels = flip ? 'nav a, ' : ''
  document.querySelectorAll<HTMLElement>(navLabels + '#place').forEach(label => {
    if (label.matches('a')) label.setAttribute('aria-label', label.textContent!)
    setRollText(label, label.textContent!)
  })
  hover(navLabels + '#motion, .location', label => {
    if (!enabled()) return
    label.classList.add('rolling')
    return () => label.classList.remove('rolling')
  })

  let frame = 0
  function clearScramble() {
    cancelAnimationFrame(frame)
    slots.forEach(slot => delete slot.dataset.glyph)
  }
  function resolveName() {
    // Use the same frame clock as the requestAnimationFrame timestamps below.
    const frameTime = document.timeline.currentTime
    const start = typeof frameTime === 'number' ? frameTime : performance.now()
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'
    let lastStep = -1
    function draw(now: number) {
      const elapsed = now - start
      if (!enabled() || elapsed >= 600) { clearScramble(); return }
      const step = Math.floor(elapsed / 45)
      if (step !== lastStep) {
        lastStep = step
        slots.forEach((slot, index) => {
          if (elapsed < 90 + index / (slots.length - 1) * 510) {
            slot.dataset.glyph = alphabet[(index * 7 + step * 11) % alphabet.length]
          } else delete slot.dataset.glyph
        })
      }
      frame = requestAnimationFrame(draw)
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

