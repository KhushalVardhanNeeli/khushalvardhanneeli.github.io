import { ms, seconds, curve, frame, cancelFrame } from './motion'
import { featuredAlt, featuredDescription, featuredGames, type FeaturedGame, projectAction, projects, type Project } from './projects'
import type { FeaturedMotif } from './motifs'
import {loadGame,prepareBoard} from './load-game'
import {makeImage,recoverImage,setImage,warmImage} from './images'

const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T

function gameLink(game: FeaturedGame, label: string) {
  const link = document.createElement('a')
  link.href = game.url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.setAttribute('aria-label', label + ' (opens in a new tab)')
  return link
}
type ProjectEffects = {
  animate?: typeof import('motion').animate
  previews?: (entries: Map<Project, HTMLAnchorElement>, enabled: () => boolean, view: () => string) => () => void
  singleImage?: boolean
}
export function setupProjects(enabled:()=>boolean,selectMotif:(name:FeaturedMotif)=>void,setGameOpen:(open:boolean)=>void,effects: ProjectEffects = {}){
  const {animate, previews, singleImage=false}=effects
  const catalog=byId('catalog'),filters=byId('filters'),detail=byId<HTMLDialogElement>('project-detail')
  let selected='All',view='list'
  const featured=featuredGames
  let featuredIndex=0
  let frameUpdate=0
  let cleanup:(()=>void)|undefined
  let opener:HTMLElement|null=null
  async function open(game:FeaturedGame,trigger:HTMLElement){
    if(detail.open) return
    opener=trigger
    const body=byId('detail-body')
    const sky=game.feature.motif==='sky'
    body.innerHTML='<h2 id="detail-title">'+game.title+'<span class="period">.</span></h2>'
    const host=document.createElement('div')
    const label=sky ? 'Open full game' : 'View repository'
    const source=gameLink(game,sky ? label+' for '+game.title : label)
    source.className='source-link';source.textContent=label+' ↗'
    if(sky){
      detail.classList.add('sky-overlay')
      const runner=document.createElement('iframe')
      runner.title=game.title+'. Tap or press Space to start and jump. Hold to jump higher.'
      runner.src=game.url+'?embed=1'
      const unavailable=()=>{
        if(!detail.open || !runner.isConnected) return
        const status=document.createElement('p')
        status.setAttribute('role','status')
        status.textContent='The game could not load here. Try opening the full game.'
        status.style.gridArea='board'
        runner.replaceWith(status)
        source.focus({preventScroll:true})
      }
      // An aborted navigation can leave the iframe without a load event.
      const deadline=window.setTimeout(unavailable,15_000)
      cleanup=()=>clearTimeout(deadline)
      runner.addEventListener('load',()=>{
        clearTimeout(deadline)
        if(!detail.open || !runner.isConnected) return
        // Both Pages sites share an origin. Keys inside a frame do not bubble to the dialog.
        const doc=runner.contentDocument
        const canvas=doc?.querySelector('canvas')
        if(!canvas) return unavailable()
        runner.contentWindow?.focus()
        canvas.focus({preventScroll:true})
        doc?.addEventListener('keydown',event=>{
          if(event.key==='Escape'){event.preventDefault();detail.close()}
          if(event.key==='Tab'){
            event.preventDefault()
            const next=event.shiftKey ? byId('detail-close') : source
            next.focus()
          }
        })
      })
      body.append(runner)
    }else{
      body.insertAdjacentHTML('beforeend','<p>'+game.sentence+'</p><p class="credit">'+game.credit+'</p>')
      host.className='playable'
      prepareBoard(host)
      body.append(host)
    }
    detail.classList.add('game-overlay')
    detail.setAttribute('aria-modal','true')
    setGameOpen(true)
    body.append(source)
    detail.setAttribute('aria-labelledby','detail-title')
    detail.inert=false
    detail.showModal();detail.scrollTop=0;byId('detail-close').focus()
    if(!sky){
      try{
        const mount=await loadGame()
        if(detail.open && host.isConnected){
          cleanup=mount(host)
          host.inert=false
          host.querySelector<HTMLElement>('.play-board')!.focus({preventScroll:true})
        }
      }catch(error){detail.close();throw error}
    }
  }
  detail.addEventListener('close',()=>{
    cleanup?.();cleanup=undefined
    detail.inert=true
    detail.removeAttribute('aria-labelledby')
    byId('detail-body').replaceChildren()
    if(detail.classList.contains('game-overlay')){
      detail.classList.remove('game-overlay','sky-overlay')
      detail.removeAttribute('aria-modal')
      setGameOpen(false)
    }
    opener?.focus({preventScroll:true})
  })
  detail.addEventListener('keydown',event=>{
    if(event.key!=='Tab' || !detail.classList.contains('game-overlay')) return
    const controls=detail.querySelectorAll<HTMLElement>('button,[tabindex="0"],a[href]')
    const first=controls[0],last=controls[controls.length-1]
    if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus()}
    if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus()}
  })
  byId('detail-close').onclick=()=>detail.close()
  detail.addEventListener('click',e=>{if(e.target===detail){const r=detail.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)detail.close()}})
  const section=byId('featured')
  const play=byId('open-feature'),fallback=byId('sky-link')
  function setAction(game:FeaturedGame){
    const linkOnly=game.feature.motif==='sky' && !section.hasAttribute('data-sky-hop-ready')
    section.querySelector('figcaption')!.textContent=singleImage && game.feature.motif==='sky' ? game.feature.legend.split(' / ')[1] : game.feature.legend
    fallback.hidden=!linkOnly
    play.hidden=linkOnly
    play.textContent=projectAction(game)
    play.onclick=linkOnly ? null : ()=>open(game,play)
  }
  const frontFrame=section.querySelector('.frame-front')!
  const backFrame=section.querySelector('.frame-back')!
  function updateFrame(frame: Element, media: Project['thumbnail'], alt: string, limit?: number) {
    const image=frame.querySelector('img')
    if(!image) { frame.append(makeImage(media,alt,limit));return }
    image.alt=alt
    setImage(image,media,limit,true)
  }
  function showFeature(index:number){
    featuredIndex=(index+featured.length)%featured.length
    const project=featured[featuredIndex],media=project.feature
    const period=document.createElement('span')
    period.className='period'
    period.textContent='.'
    byId('featured-title').replaceChildren(project.title,period)
    byId('featured-description').textContent=featuredDescription(project)
    setAction(project)
    cancelFrame(frameUpdate)
    const updateImages=()=>{
      const [backAlt,frontAlt]=featuredAlt(project)
      updateFrame(frontFrame,media.front,frontAlt)
      if (!singleImage) updateFrame(backFrame,media.back,backAlt,768)
    }
    if (enabled() && frontFrame.querySelector('img')) {
      // Let the title and incoming motif reach a frame before swapping the
      // already warmed images. Keep the current images through that frame.
      frameUpdate=frame(()=>{
        frameUpdate=frame(updateImages)
      })
    } else updateImages()
    byId('feature-count').textContent=(featuredIndex+1)+' / '+featured.length
    selectMotif(media.motif)
  }
  // Keep the initial static nodes intact. Swaps use the same project data.
  const first=featured[0]
  setAction(first)
  for(const [frame,name,limit] of [[frontFrame,first.feature.front,960],[backFrame,first.feature.back,768]] as const){
    if (singleImage && frame === backFrame) continue
    const image=frame.querySelector('img')!
    recoverImage(image)
    setImage(image,name,limit)
  }
  selectMotif(first.feature.motif)
  const nearFeatured = new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) return
    nearFeatured.disconnect()
    const ratio=Math.min(devicePixelRatio,2)
    const front=frontFrame.querySelector('img')!.clientWidth
    const back=singleImage ? 0 : backFrame.querySelector('img')!.clientWidth
    for(const project of featured.slice(1)){
      warmImage(project.feature.front,front*ratio)
      if (!singleImage) warmImage(project.feature.back,back*ratio)
    }
  },{rootMargin:'280px'})
  nearFeatured.observe(section)
  byId('feature-prev').onclick=()=>showFeature(featuredIndex-1)
  byId('feature-next').onclick=()=>showFeature(featuredIndex+1)
  const entries=new Map<Project,HTMLAnchorElement>()
  for(const project of projects){
    const link=catalog.querySelector<HTMLAnchorElement>('[data-id="'+project.id+'"]')!
    const image=link.querySelector('img')!
    recoverImage(image)
    setImage(image,project.thumbnail,240,'observe')
    link.addEventListener('blur',()=>{delete link.dataset.chipFocus})
    entries.set(project,link)
  }
  const stopPreview=previews?.(entries,enabled,()=>view)
  const animations=new Set<ReturnType<NonNullable<ProjectEffects['animate']>>>()
  function cancelTransitions(){
    for(const animation of animations)animation.cancel()
    animations.clear()
    catalog.querySelectorAll('.departing').forEach(el=>el.remove())
  }
  function change(nextTag:string,nextView:string){
    if(view!==nextView) window.getSelection()?.removeAllRanges()
    stopPreview?.();cancelTransitions()
    const old=new Map<HTMLElement,DOMRect>()
    const origin=animate && enabled() ? catalog.getBoundingClientRect() : undefined
    if (origin) for(const el of entries.values())if(!el.hidden)old.set(el,el.getBoundingClientRect())
    selected=nextTag;view=nextView;catalog.dataset.view=view
    let count=0
    for(const [p,link] of entries){
      link.hidden=selected!=='All'&&!p.tags.includes(selected)
      setImage(link.querySelector('img')!,p.thumbnail,view==='grid'?960:240,'observe')
      if(!link.hidden)count++
    }
    const transition={duration:seconds('item'),ease:curve('out')}
    const positions=new Map<HTMLElement,DOMRect>()
    if(origin) for(const el of entries.values()) if(!el.hidden) positions.set(el,el.getBoundingClientRect())
    const bottom = innerHeight
    const visible = (rect?: DOMRect) => rect && rect.bottom > 0 && rect.top < bottom
    if(animate && origin) for(const el of entries.values()){
      const before=old.get(el)
      if (!visible(before) && !visible(positions.get(el))) continue
      if(el.hidden && before){
        const ghost=el.cloneNode(true) as HTMLElement
        ghost.hidden=false;ghost.inert=true;ghost.classList.add('departing')
        Object.assign(ghost.style,{position:'absolute',top:(before.top-origin.top)+'px',left:(before.left-origin.left)+'px',width:before.width+'px',height:before.height+'px',pointerEvents:'none'})
        catalog.append(ghost)
        const exit=animate(ghost,{opacity:0},{duration:seconds('exit')})
        animations.add(exit);exit.then(()=>{ghost.remove();animations.delete(exit)})
      }else if(!el.hidden){
        const after=positions.get(el)!
        const x=before?before.x-after.x:0,y=before?before.y-after.y:8
        const enter=animate(el,{transform:['translate('+x+'px,'+y+'px)','none'],opacity:[before?1:0,1]},transition)
        animations.add(enter);enter.then(()=>animations.delete(enter))
      }
    }
    byId('project-count').textContent=count+' / '+projects.length+' projects'
    filters.querySelectorAll('button').forEach((button,index)=>{
      const active=button.textContent===selected
      button.setAttribute('aria-pressed',String(active))
      if(active) filters.style.setProperty('--selected-tag',String(index))
    })
    byId('views').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent!.toLowerCase()===view)))
  }
  for(const button of filters.querySelectorAll('button')){
    const tag=button.textContent!
    button.onclick=()=>{if(tag!==selected)change(tag,view)}
  }
  if(animate && enabled()){
    const entrance = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      entrance.disconnect()
      if (enabled()) filters.classList.add('filter-intro')
    })
    entrance.observe(filters)
    const finishIntro=()=>filters.classList.remove('filter-intro')
    filters.addEventListener('animationend',finishIntro,{once:true})
    filters.addEventListener('animationcancel',finishIntro,{once:true})
  }
  byId('views').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    const next=b.textContent!.toLowerCase();if(next!==view)change(selected,next)
  })
  let highlighted:HTMLAnchorElement|undefined
  let highlightTimer=0
  for(const chip of document.querySelectorAll<HTMLAnchorElement>('[data-project-chip]')){
    chip.addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
      const row=catalog.querySelector<HTMLAnchorElement>('[data-id="'+chip.dataset.projectChip+'"]')
      if(!row)return
      event.preventDefault()
      if(selected!=='All'||view!=='list'){
        change('All','list')
        cancelTransitions()
      }
      clearTimeout(highlightTimer)
      highlighted?.classList.remove('project-highlight')
      highlighted=row
      row.classList.add('project-highlight')
      row.dataset.chipFocus=''
      row.focus({preventScroll:true})
      row.scrollIntoView({block:'center',behavior:'instant'})
      highlightTimer=window.setTimeout(()=>row.classList.remove('project-highlight'),ms('highlight'))
    })
  }
  return ()=>{if(!enabled()){stopPreview?.();cancelTransitions()}}
}
