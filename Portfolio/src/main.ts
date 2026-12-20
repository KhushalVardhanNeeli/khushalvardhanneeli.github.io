import { seconds, curve, useTicker, frame, cancelFrame } from './motion'
import { setupReadMore, setupEmailCopy, setupTheme } from './content-controls'
import { setupProjects } from './project-index'
import { recoverImage, setImage } from './images'
import Lenis from 'lenis'
import { setupPageScrollbar } from './page-scrollbar'
import { setupNavigation } from './navigation'
import { afterPaint, layoutReady } from './startup'

async function startPortfolio() {
  const root=document.documentElement
  const element=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  function read(key:string){try{return localStorage.getItem('kvn-'+key)}catch{return null}}
  function save(key:string,value:string){try{localStorage.setItem('kvn-'+key,value)}catch{/* The current session still works. */}}
  let animations=read('motion')!=='off'
  let gameOpen=false
  const enabled=()=>animations && !reduce.matches && !gameOpen
  await layoutReady()
  const { gsap } = await import('gsap')
  useTicker(gsap.ticker)
  await afterPaint()
  const { setupDots } = await import('./dots')
  const { setupSectionBackgrounds } = await import('./section-backgrounds')
  // Only explicit jumps use Lenis. Wheel and touch scrolling stay native.
  const scroll=new Lenis({autoRaf:false,smoothWheel:false,syncTouch:false})
  const backgrounds=setupSectionBackgrounds(enabled)
  const dots=setupDots(element<HTMLCanvasElement>('dots'),enabled)
  await afterPaint()
  const { setupMotifs } = await import('./motifs')
  const { animate, cubicBezier, hover } = await import('motion')
  const routeEase = cubicBezier(...curve('scroll'))
  const { setupProjectPreviews } = await import('./project-previews')
  const motifs=setupMotifs(document.querySelector<HTMLElement>('.feature-motifs')!,enabled)
  function changeGame(open:boolean){
    gameOpen=open
    root.toggleAttribute('data-game-open',open)
    if(open) {
      navigation.cancel()
      scroll.stop()
    } else scroll.start()
    dots.setPaused(open)
    applyMotion()
  }
  const motionButton=element<HTMLButtonElement>('motion')
  await afterPaint()
  const { setupTextEffects, setRollText } = await import('./text-effects')
  const effects=setupTextEffects(enabled)
  await afterPaint()
  const { setupSections } = await import('./sections')
  const sections=setupSections(enabled,dots.setColor,effects.resolveName,{
    featured:motifs.enter,about:backgrounds.about.enter,contact:backgrounds.contact.enter,
  })
  let scrollFrame = 0
  function advanceScroll(now: number) {
    scrollFrame = 0
    scroll.raf(now)
    if (scroll.isScrolling === 'smooth') scrollFrame = frame(advanceScroll,true)
  }
  gsap.ticker.lagSmoothing(0)
  document.addEventListener('visibilitychange',()=>{
    gsap.globalTimeline.paused(document.hidden)
    if (document.hidden) {
      effects.reset()
      copyFeedback(false)
      settle()
    }
  })
  const rail=setupPageScrollbar((target, immediate)=>{
    navigation.cancel()
    scroll.scrollTo(target,{immediate})
  },(section,button)=>navigation.jump(section,button))
  const navigation=setupNavigation(rail,enabled,(target,top,duration,arrive)=>{
    // The normal resize observer already measures stable pages. Refresh only
    // if the destination extends past its most recent measurement.
    if (top>scroll.limit) scroll.resize()
    cancelFrame(scrollFrame)
    scroll.raf(performance.now())
    sections.navigate(target)
    scroll.scrollTo(top,{
      immediate: duration===0,
      duration: duration/1000,
      easing: routeEase,
      onComplete: () => {
        arrive()
        sections.finishNavigation()
      },
    })
    if (duration) scrollFrame = frame(advanceScroll,true)
  },()=>{
    cancelFrame(scrollFrame)
    scroll.stop()
    scroll.start()
  })
  const portrait = document.querySelector<HTMLImageElement>('.about-portrait')!
  recoverImage(portrait)
  setImage(portrait, 'about-portrait', 640)

  const finishBioResize=setupReadMore(enabled)
  const {applyTheme,settle}=setupTheme(enabled,sections.refreshTheme,sections.morphing)

  const copy = document.querySelector<HTMLElement>('[data-copy-email]')!
  let copyMotion: ReturnType<typeof animate> | undefined
  function copyFeedback(active:boolean) {
    copyMotion?.cancel()
    const icon=copy.querySelector('svg')!
    if (!enabled() || document.hidden) {
      icon.style.removeProperty('transform')
      return
    }
    copyMotion=animate(icon,{scale:active?1.12:1},{type:'spring',bounce:0,duration:seconds('copy')})
  }
  copy.addEventListener('focus',()=>{if(copy.matches(':focus-visible')) copyFeedback(true)})
  copy.addEventListener('blur',()=>copyFeedback(false))
  hover(copy,()=>{
    if(!enabled()) return
    copyFeedback(true)
    return ()=>copyFeedback(false)
  })

  function applyMotion(){
    root.dataset.motion=enabled()?'on':'off'
    setRollText(motionButton, 'Animations: '+root.dataset.motion)
    motionButton.setAttribute('aria-pressed',String(enabled()))
    motionButton.disabled=reduce.matches
    refreshProjects()
    motifs.refreshMotion()
    backgrounds.about.refresh()
    backgrounds.contact.refresh()
    if(!enabled()){
      navigation.cancel()
      scroll.scrollTo(window.scrollY,{immediate:true})
      cancelFrame(scrollFrame)
      finishBioResize()
      effects.reset()
      settle()
      copyFeedback(false)
    }
    sections.refreshMotion()
    dots.refresh()
  }
  const refreshProjects=setupProjects(enabled,motifs.select,changeGame,{animate,previews:setupProjectPreviews})
  motionButton.onclick=()=>{animations=!animations;save('motion',animations?'on':'off');applyMotion()}
  reduce.addEventListener('change',applyMotion)
  await afterPaint()
  applyTheme();applyMotion()
  await afterPaint()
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
  setupEmailCopy()
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
  let clockTimer=0
  function tick(){
    clearTimeout(clockTimer)
    if(document.hidden) return
    setRollText(element('clock'),formatter.format(new Date()))
    clockTimer=window.setTimeout(tick,1000-Date.now()%1000)
  }
  document.addEventListener('visibilitychange',tick)
  tick()
}

void startPortfolio()
