import { setupProjects } from './project-index'
import { recoverImage, setImage } from './images'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { animate, hover } from 'motion'
import { setupTextEffects, setRollText } from './text-effects'
import { setupDots } from './dots'
import { scrollEase, setupSections } from './sections'
import { setupMotifs } from './motifs'
import { setupPageScrollbar } from './page-scrollbar'
import { setupSectionBackgrounds } from './section-backgrounds'

const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

async function startPortfolio() {
  const root=document.documentElement
  const element=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T
  const dark=matchMedia('(prefers-color-scheme: dark)')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const mouse=matchMedia('(hover: hover) and (pointer: fine)')
  function read(key:string){try{return localStorage.getItem('kvn-'+key)}catch{return null}}
  function save(key:string,value:string){try{localStorage.setItem('kvn-'+key,value)}catch{/* The current session still works. */}}
  let theme=read('theme')
  let animations=read('motion')!=='off'
  let gameOpen=false
  const enabled=()=>animations && !reduce.matches && !gameOpen
  const scroll=mouse.matches ? new Lenis({autoRaf:false,smoothWheel:false,syncTouch:false}) : undefined
  const backgrounds=setupSectionBackgrounds(enabled)
  const dots=setupDots(element<HTMLCanvasElement>('dots'),enabled)
  await nextFrame()
  const motifs=setupMotifs(document.querySelector<HTMLElement>('.feature-motifs')!,enabled)
  const refreshProjects=setupProjects(enabled,motifs.select,open=>{
    gameOpen=open
    root.toggleAttribute('data-game-open',open)
    if(open) scroll?.stop()
    else scroll?.start()
    gsap.globalTimeline.paused(open)
    dots.setPaused(open)
    backgrounds.about.refresh()
    backgrounds.contact.refresh()
  })
  const themeButton=element<HTMLButtonElement>('theme')
  const motionButton=element<HTMLButtonElement>('motion')
  const effects=setupTextEffects(enabled)
  await nextFrame()
  const sections=setupSections(enabled,dots.setColor,effects.resolveName,{
    featured:motifs.enter,about:backgrounds.about.enter,contact:backgrounds.contact.enter,
  })
  const advanceScroll=(seconds:number)=>scroll?.raf(seconds*1000)
  gsap.ticker.lagSmoothing(0)
  scroll?.on('scroll',ScrollTrigger.update)
  function scrollPage(target:number|HTMLElement,immediate=false){
    if (!immediate) sections.navigate(target)
    if (!scroll) {
      const behavior=immediate||!enabled()?'instant':'smooth'
      if (typeof target==='number') window.scrollTo({top:target,behavior})
      else target.scrollIntoView({behavior})
      return
    }
    if (target instanceof HTMLElement) scroll.resize()
    scroll.scrollTo(target,{immediate:immediate||!enabled(),duration:.5,easing:scrollEase})
  }
  setupPageScrollbar(scrollPage)
  const portrait = document.querySelector<HTMLImageElement>('.about-portrait')!
  recoverImage(portrait)
  setImage(portrait, 'about-portrait', 640)

  const phone = matchMedia('(max-width: 767px)')
  const content = element('home')
  const footer = document.querySelector('footer')!
  const creditBar = element('credit-bar')
  let footerLift = 0
  function positionFixedLabels(){
    const visibleHeight = Math.max(0, root.clientHeight - creditBar.getBoundingClientRect().top)
    const lift = visibleHeight > 0 ? -(visibleHeight + 16) : 0
    const clearance = phone.matches
      ? footer.getBoundingClientRect().top + lift - footerLift - content.getBoundingClientRect().top
      : null
    if (lift !== footerLift) {
      footer.style.setProperty('--footer-lift', lift + 'px')
      footerLift = lift
    }
    root.toggleAttribute('data-credit-visible',visibleHeight > 0)
    if (clearance !== null) content.style.setProperty('--phone-content-end', Math.max(0, clearance) + 'px')
  }
  // Keep the native scroll area while reserving the fixed labels' touch area.
  window.addEventListener('scroll', positionFixedLabels, { passive: true })
  window.addEventListener('resize', positionFixedLabels)
  const footerLayout = new ResizeObserver(positionFixedLabels)
  footerLayout.observe(content)
  footerLayout.observe(creditBar)
  positionFixedLabels()

  const readMore=element<HTMLButtonElement>('read-more')
  const bio=element('about-bio')
  const extraSentences=bio.querySelectorAll<HTMLElement>('.about-extra')
  let bioResize:Animation|undefined

  function finishBioResize(){
    bioResize?.cancel()
    bioResize=undefined
    delete bio.dataset.resizing
  }

  readMore.addEventListener('click',()=>{
    const expanded=readMore.getAttribute('aria-expanded')==='false'
    const currentHeight=bio.getBoundingClientRect().height
    finishBioResize()
    for(const sentence of extraSentences) sentence.hidden=!expanded
    readMore.setAttribute('aria-expanded',String(expanded))
    readMore.textContent=expanded?'READ LESS -':'READ MORE +'
    if(!enabled()) return

    const nextHeight=bio.getBoundingClientRect().height
    bio.dataset.resizing=''
    bioResize=bio.animate(
      {height:[currentHeight+'px',nextHeight+'px']},
      {duration:450,easing:'cubic-bezier(.22,1,.36,1)'},
    )
    bioResize.onfinish=finishBioResize
  })

  function applyTheme(){
    root.dataset.theme=theme || (dark.matches?'dark':'light')
    themeButton.setAttribute('aria-pressed',String(root.dataset.theme==='dark'))
    sections.refreshTheme()
  }
  function applyMotion(){
    root.dataset.motion=enabled()?'on':'off'
    setRollText(motionButton, 'Animations: '+root.dataset.motion)
    motionButton.setAttribute('aria-pressed',String(enabled()))
    motionButton.disabled=reduce.matches
    refreshProjects()
    motifs.refreshMotion()
    backgrounds.about.refresh()
    backgrounds.contact.refresh()
    if(enabled() && scroll) gsap.ticker.add(advanceScroll)
    else{
      scrollPage(window.scrollY,true)
      gsap.ticker.remove(advanceScroll)
    }
    if(!enabled()){
      finishBioResize()
      effects.reset()
    }
    sections.refreshMotion()
    dots.refresh()
  }
  let themeTransition: ViewTransition | undefined
  let themeFade: Animation | undefined
  themeButton.onclick=async ()=>{
    const current = theme ?? root.dataset.theme
    const next = current === 'dark' ? 'light' : 'dark'
    theme = next
    save('theme', next)
    if (themeTransition) {
      themeTransition.skipTransition()
      applyTheme()
      return
    }
    themeFade?.cancel()
    if (!enabled()) {
      applyTheme()
      return
    }

    // A scroll morph already owns the full viewport. Scope the concurrent
    // circular reveal to the header so its snapshot cannot freeze the page.
    const scope = sections.morphing() ? document.querySelector('header')! : document
    const transitionHost = scope as { startViewTransition?: Document['startViewTransition'] }
    if (scope !== document && !transitionHost.startViewTransition) {
      applyTheme()
      return
    }
    if (!document.startViewTransition) {
      const fadeOut = document.body.animate({opacity:[1,0]}, {duration:100,fill:'forwards'})
      themeFade = fadeOut
      if (!await fadeOut.finished.then(()=>true,()=>false)) return
      applyTheme()
      themeFade = document.body.animate({opacity:[0,1]}, {duration:100})
      fadeOut.cancel()
      return
    }

    const bounds = themeButton.getBoundingClientRect()
    const x = bounds.left + bounds.width / 2
    const y = bounds.top + bounds.height / 2
    const radius = Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))
    const center = `at ${x}px ${y}px`
    root.dataset.themeReveal = ''
    const reveal = transitionHost.startViewTransition!(applyTheme)
    themeTransition = reveal
    reveal.ready.then(()=>{
      if (themeTransition !== reveal) return
      const host = scope instanceof HTMLElement ? scope : root
      host.animate({clipPath:[`circle(0px ${center})`,`circle(${radius}px ${center})`]},
        {duration:650,easing:'ease-in-out',pseudoElement:'::view-transition-new(root)'})
    }).catch(()=>{})
    reveal.finished.finally(()=>{
      if (themeTransition !== reveal) return
      themeTransition = undefined
      delete root.dataset.themeReveal
    }).catch(()=>{})
  }
  motionButton.onclick=()=>{animations=!animations;save('motion',animations?'on':'off');applyMotion()}
  dark.addEventListener('change',applyTheme)
  reduce.addEventListener('change',applyMotion)
  await nextFrame()
  applyTheme();applyMotion()
  sections.ready()
  document.querySelector('main')!.addEventListener('focusin',event=>{
    const focused=event.target as HTMLElement
    if(!focused.matches(':focus-visible') || focused.matches('[data-section],#home'))return
    const bounds=focused.getBoundingClientRect()
    const clearance=parseFloat(getComputedStyle(root).getPropertyValue('--footer-clearance'))
    if(bounds.bottom>innerHeight-clearance && bounds.top<innerHeight){
      focused.scrollIntoView({block:'center',behavior:'instant'})
    }
  })
  for(const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]:not([data-project-chip])')){
    link.onclick=event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return
      const target=document.querySelector<HTMLElement>(link.hash)!
      event.preventDefault()
      if(location.hash!==link.hash) history.pushState(null,'',link.hash)
      scrollPage(target)
      target.focus({preventScroll:true})
    }
  }
  hover('[data-copy-email]',button=>{
    if(!enabled()) return
    const icon=button.querySelector('svg')!
    animate(icon,{scale:1.12},{type:'spring',bounce:0,duration:.4})
    return ()=>{animate(icon,{scale:1},{duration:enabled()?.4:0})}
  })
  const email=document.querySelector<HTMLElement>('#contact .email > span')!.textContent!
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-copy-email]')){
    const notice=button.parentElement!.querySelector<HTMLElement>('[data-copy-status]')!
    let noticeTimer=0
    button.onclick=async()=>{
      let copied=false
      try{await navigator.clipboard.writeText(email);copied=true}catch{
        const field=document.createElement('textarea')
        field.value=email;field.style.position='fixed';field.style.opacity='0'
        document.body.append(field);field.select()
        try{copied=document.execCommand('copy')}catch{copied=false}finally{field.remove();button.focus({preventScroll:true})}
      }
      notice.textContent=copied?'Email copied':'Select the address to copy'
      clearTimeout(noticeTimer)
      noticeTimer=window.setTimeout(()=>{notice.textContent=''},2400)
    }
  }
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
  function tick(){setRollText(element('clock'),formatter.format(new Date()));setTimeout(tick,1000-Date.now()%1000)}
  tick()
}

void startPortfolio()
