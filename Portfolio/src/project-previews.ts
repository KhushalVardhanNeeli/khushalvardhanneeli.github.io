import type { Project } from './projects'
import { setImage, warmImage } from './images'

export function setupProjectPreviews(entries: Map<Project,HTMLAnchorElement>, enabled: () => boolean, view: () => string) {
  let timer = 0
  function stop() {
    clearInterval(timer)
    for (const [project,link] of entries) setImage(link.querySelector('img')!,project.thumbnail,view()==='grid'?960:240)
  }
  for (const [project,link] of entries) {
    const image = link.querySelector('img')!
    function preview() {
      stop()
      const alternate = project.alternate
      if (!alternate || !enabled() || view()!=='list') return
      warmImage(alternate,125*Math.min(devicePixelRatio,1.9))
      let showAlternate = false
      timer = window.setInterval(()=>{
        showAlternate = !showAlternate
        setImage(image,showAlternate?alternate:project.thumbnail,240)
      },650)
    }
    link.onpointerenter=preview
    link.onfocus=preview
    link.onpointerleave=stop
    link.onblur=stop
  }
  return stop
}
