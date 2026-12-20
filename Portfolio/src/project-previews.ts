import { ms } from './motion'
import type { Project } from './projects'
import { setImage, warmImage } from './images'

export function setupProjectPreviews(entries: Map<Project,HTMLAnchorElement>, enabled: () => boolean, view: () => string) {
  let timer = 0
  let active: HTMLElement | undefined
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.target === active && !entry.isIntersecting)) stop()
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
  function stop() {
    if (!active) return
    clearTimeout(timer)
    observer.disconnect()
    active = undefined
    for (const [project,link] of entries) setImage(link.querySelector('img')!,project.thumbnail,view()==='grid'?960:240)
  }
  for (const [project,link] of entries) {
    const image = link.querySelector('img')!
    function preview() {
      stop()
      const alternate = project.alternate
      if (!alternate || !enabled() || view()!=='list') return
      warmImage(alternate,125*Math.min(devicePixelRatio,1.9))
      active = link
      observer.observe(link)
      timer = window.setTimeout(()=>{
        if (!enabled() || document.hidden) return stop()
        setImage(image,alternate,240)
        timer = window.setTimeout(stop,ms('preview'))
      },ms('preview'))
    }
    link.onpointerenter=preview
    link.onfocus=preview
    link.onpointerleave=stop
    link.onblur=stop
  }
  return stop
}
