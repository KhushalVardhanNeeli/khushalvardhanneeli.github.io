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
  await afterPaint()
  const { ScrollTrigger } = await import('gsap/ScrollTrigger')
  const { setupDots } = await import('./dots')
  const { setupSectionBackgrounds } = await import('./section-backgrounds')
  // Lenis only animates explicit navigation on touch devices. Their gestures stay native.
  const scroll=new Lenis({autoRaf:false,smoothWheel:false,syncTouch:false})
  const backgrounds=setupSectionBackgrounds(enabled)
  const dots=setupDots(element<HTMLCanvasElement>('dots'),enabled)
  await afterPaint()
  const { setupMotifs } = await import('./motifs')
  const { animate, cubicBezier, hover } = await import('motion')
  const routeEase = cubicBezier(.42, 0, .58, 1)
  const { setupProjectPreviews } = await import('./project-previews')
  const motifs=setupMotifs(document.querySelector<HTMLElement>('.feature-motifs')!,enabled)
  const refreshProjects=setupProjects(enabled,motifs.select,open=>{
    gameOpen=open
    root.toggleAttribute('data-game-open',open)
    if(open) {
      navigation.cancel()
      scroll.stop()
    } else scroll.start()
    gsap.globalTimeline.paused(open)
    dots.setPaused(open)
    backgrounds.about.refresh()
    backgrounds.contact.refresh()
  },{animate,previews:setupProjectPreviews})
  const motionButton=element<HTMLButtonElement>('motion')
  await afterPaint()
  const { setupTextEffects, setRollText } = await import('./text-effects')
  const effects=setupTextEffects(enabled)
  await afterPaint()
  const { setupSections } = await import('./sections')
  const sections=setupSections(enabled,dots.setColor,effects.resolveName,{
    featured:motifs.enter,about:backgrounds.about.enter,contact:backgrounds.contact.enter,
  })
  const advanceScroll=(seconds:number)=>scroll.raf(seconds*1000)
  gsap.ticker.lagSmoothing(0)
  scroll.on('scroll',ScrollTrigger.update)
  const rail=setupPageScrollbar((target, immediate)=>{
    navigation.cancel()
    scroll.scrollTo(target,{immediate})
  },(section,button)=>navigation.jump(section,button))
  const navigation=setupNavigation(rail,enabled,(target,top,duration,arrive)=>{
    // The normal resize observer already measures stable pages. Refresh only
    // if the destination extends past its most recent measurement.
    if (top>scroll.limit) scroll.resize()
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
  },()=>{
    scroll.stop()
    scroll.start()
  })
  const portrait = document.querySelector<HTMLImageElement>('.about-portrait')!
  recoverImage(portrait)
  setImage(portrait, 'about-portrait', 640)

  const finishBioResize=setupReadMore(enabled)
  const applyTheme=setupTheme(enabled,sections.refreshTheme,sections.morphing)

  function applyMotion(){
    root.dataset.motion=enabled()?'on':'off'
    setRollText(motionButton, 'Animations: '+root.dataset.motion)
    motionButton.setAttribute('aria-pressed',String(enabled()))
    motionButton.disabled=reduce.matches
    refreshProjects()
    motifs.refreshMotion()
    backgrounds.about.refresh()
    backgrounds.contact.refresh()
    if(enabled()) gsap.ticker.add(advanceScroll)
    else{
      navigation.cancel()
      scroll.scrollTo(window.scrollY,{immediate:true})
      gsap.ticker.remove(advanceScroll)
    }
    if(!enabled()){
      finishBioResize()
      effects.reset()
    }
    sections.refreshMotion()
    dots.refresh()
  }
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
  hover('[data-copy-email]',button=>{
    if(!enabled()) return
    const icon=button.querySelector('svg')!
    animate(icon,{scale:1.12},{type:'spring',bounce:0,duration:.4})
    return ()=>{animate(icon,{scale:1},{duration:enabled()?.4:0})}
  })
  setupEmailCopy()
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
  function tick(){setRollText(element('clock'),formatter.format(new Date()));setTimeout(tick,1000-Date.now()%1000)}
  tick()
}

void startPortfolio()
