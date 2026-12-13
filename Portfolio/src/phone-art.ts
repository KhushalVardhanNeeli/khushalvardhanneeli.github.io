import { createMotif, type FeaturedMotif } from './motif-art'
import { setupSectionBackgrounds } from './section-backgrounds'

export function setupPhoneArt(enabled: () => boolean) {
  const backgrounds = setupSectionBackgrounds(enabled,true)
  const host = document.querySelector<HTMLElement>('.feature-motifs')!
  const drawn = new Set<FeaturedMotif>()
  let artwork: SVGSVGElement | undefined
  let pending: Animation[] = []
  let entered = false
  let crossfade: Animation[] = []

  function settle() {
    pending.forEach(animation => animation.cancel())
    pending = []
    if (!artwork) return
    for (const line of artwork.querySelectorAll('[data-draw]')) line.removeAttribute('stroke-dasharray')
    artwork.dataset.drawState = 'settled'
  }

  function draw(name: FeaturedMotif) {
    if (!artwork || !entered) return
    if (!enabled() || drawn.has(name)) {
      settle()
      return
    }
    drawn.add(name)
    artwork.dataset.drawState = 'playing'
    for (const line of artwork.querySelectorAll<SVGElement>('[data-draw]')) {
      line.setAttribute('stroke-dasharray','1 1')
      pending.push(line.animate([{strokeDashoffset:'1'},{strokeDashoffset:'0'}],{duration:1080,fill:'both'}))
    }
    for (const part of artwork.querySelectorAll('[data-fill],[data-line-fade]')) {
      pending.push(part.animate([{opacity:0},{opacity:1}],{duration:1000,fill:'both'}))
    }
    const playing = pending
    void Promise.all(playing.map(animation => animation.finished)).then(() => {
      if (pending === playing) settle()
    },() => {})
  }

  function keepSelected() {
    crossfade.forEach(animation => animation.cancel())
    crossfade = []
    for (const child of [...host.children]) if (child !== artwork) child.remove()
  }

  let selected: FeaturedMotif = 'hazard'
  function select(name: FeaturedMotif) {
    if (artwork && name === selected) return
    settle()
    keepSelected()
    const previous = artwork
    selected = name
    artwork = createMotif(name)
    if (previous && entered && enabled()) {
      host.append(artwork)
      const timing: KeyframeAnimationOptions = {duration:600,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'}
      crossfade = [
        previous.animate([{opacity:1},{opacity:0}],timing),
        artwork.animate([{opacity:0},{opacity:1}],timing),
      ]
      void crossfade[1].finished.then(keepSelected,() => {})
    } else host.replaceChildren(artwork)
    draw(name)
  }

  return {
    select,
    enter(name: string) {
      if (name === 'about') backgrounds.about.enter()
      if (name === 'contact') backgrounds.contact.enter()
      if (name === 'featured') {
        entered = true
        draw(selected)
      }
    },
    refresh() {
      backgrounds.about.refresh()
      backgrounds.contact.refresh()
      if (!enabled() && entered) { settle(); keepSelected() }
    },
  }
}
