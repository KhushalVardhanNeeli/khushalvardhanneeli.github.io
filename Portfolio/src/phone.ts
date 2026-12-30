import { frame as scheduleFrame, cancelFrame } from './motion'
import { afterPaint, layoutReady } from './startup'
import { recoverImage, setImage } from './images'
import { setupReadMore, setupEmailCopy, setupTheme } from './content-controls'
import { easeInOut, setupPhoneSections } from './phone-sections'
import { setupNavigation } from './navigation'
import type { FeaturedMotif } from './motif-art'
import type { setupPhoneArt } from './phone-art'

async function startPhone() {
  const root = document.documentElement
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const motion = document.querySelector<HTMLButtonElement>('#motion')!
  const phone = root.hasAttribute('data-phone')
  if (phone) document.querySelector('#contact')!.append(document.querySelector('footer')!)
  let animations = true
  try { animations = localStorage.getItem('kvn-motion') !== 'off' } catch { /* Storage is optional. */ }
  let gameOpen = false
  const enabled = () => animations && !reduce.matches && !gameOpen
  let art: ReturnType<typeof setupPhoneArt> | undefined
  let selected: FeaturedMotif = 'sky'
  let backgrounds: ReturnType<typeof import('./section-backgrounds').setupSectionBackgrounds> | undefined
  const entered = new Set<string>()
  let loadingArt = false
  let loadingBackgrounds = false

  async function prepare(name: string) {
    if (name === 'featured' && !loadingArt) {
      loadingArt = true
      art = (await import('./phone-art')).setupPhoneArt(enabled)
      if (entered.has(name)) art.select(selected)
    } else if ((name === 'about' || name === 'contact') && !loadingBackgrounds) {
      loadingBackgrounds = true
      backgrounds = (await import('./section-backgrounds')).setupSectionBackgrounds(enabled,true)
      if (entered.has('about')) backgrounds.about.enter()
      if (entered.has('contact')) backgrounds.contact.enter()
    }
  }

  const sections = setupPhoneSections(enabled,name => {
    entered.add(name)
    if (name === 'featured' && art) art.select(selected)
    else if ((name === 'about' || name === 'contact') && backgrounds) backgrounds[name].enter()
    else void prepare(name)
  })
  const approach = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      approach.unobserve(entry.target)
      void prepare(entry.target.id)
    }
  }, {rootMargin:'-1px 0px'})
  document.querySelectorAll('#about,#featured,#contact').forEach(section => approach.observe(section))

  function refreshArt() {
    backgrounds?.about.refresh()
    backgrounds?.contact.refresh()
    if (!enabled()) art?.settle()
  }

  let routeFrame = 0
  function stopRoute() {
    cancelFrame(routeFrame)
    routeFrame = 0
    sections.interrupt()
  }

  // Wide touch screens retain the desktop rail and layout without the pointer libraries.
  const rail = phone ? {positions:sections.positions,highlight:()=>{}} :
    (await import('./page-scrollbar')).setupPageScrollbar(top => {
      navigation.cancel()
      scrollTo(0,top)
    }, (section,button) => navigation.jump(section,button))
  const navigation = setupNavigation(rail,enabled,
    (target,top,duration,arrive) => {
      cancelFrame(routeFrame)
      sections.navigate(target)
      function complete() {
        routeFrame = 0
        arrive()
        sections.arrive()
      }
      if (!duration) {
        scrollTo(0,top)
        complete()
        return
      }
      const from = scrollY
      const start = performance.now()
      function frame(now: number) {
        const t = Math.max(0,Math.min(1,(now - start)/duration))
        // Responsive media above the destination can settle while crossing it.
        const end = sections.targetTop(target,t === 1)
        scrollTo(0,t === 1 ? end : from + (end - from)*easeInOut(t))
        if (t < 1) routeFrame = scheduleFrame(frame,true)
        else complete()
      }
      routeFrame = scheduleFrame(frame,true)
    },stopRoute,false)

  await afterPaint()
  const { setupProjects } = await import('./project-index')
  const refreshProjects = setupProjects(enabled,name => {
    selected = name
    if (entered.has('featured')) art?.select(name)
  },open => {
    gameOpen = open
    root.toggleAttribute('data-game-open',open)
    applyMotion()
  },{singleImage:phone})

  const games = document.getElementById('featured')!
  let start: Touch | undefined
  games.addEventListener('touchstart', event => {
    start = event.touches.length === 1 && !(event.target as Element).closest('button,a')
      ? event.touches[0] : undefined
  }, {passive:true})
  games.addEventListener('touchcancel', () => { start = undefined })
  games.addEventListener('touchend', event => {
    const from = start
    start = undefined
    if (!from || event.touches.length) return
    const end = event.changedTouches[0]
    const dx = end.clientX - from.clientX
    if (Math.abs(dx) >= 44 && Math.abs(dx) > 2 * Math.abs(end.clientY - from.clientY)) {
      document.getElementById(dx < 0 ? 'feature-next' : 'feature-prev')!.click()
    }
  }, {passive:true})

  const portrait = document.querySelector<HTMLImageElement>('.about-portrait')!
  recoverImage(portrait)
  setImage(portrait,'about-portrait',640)
  const finishBio = setupReadMore(enabled)
  const {applyTheme,settle} = setupTheme(enabled,sections.refreshTheme,sections.morphing)
  setupEmailCopy()
  function applyMotion() {
    root.dataset.motion = enabled() ? 'on' : 'off'
    motion.textContent = 'Animations: ' + root.dataset.motion
    motion.setAttribute('aria-pressed',String(enabled()))
    motion.disabled = reduce.matches
    if (!enabled()) {
      navigation.cancel()
      finishBio()
      settle()
    }
    sections.refreshMotion()
    refreshProjects()
    refreshArt()
  }
  motion.onclick = () => {
    animations = !animations
    try { localStorage.setItem('kvn-motion',animations?'on':'off') } catch { /* Storage is optional. */ }
    applyMotion()
  }
  reduce.addEventListener('change',applyMotion)

  const clock = document.querySelector<HTMLTimeElement>('#clock')!
  const formatter = new Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',
  })
  let clockTimer = 0
  let clockVisible = false
  function tick() {
    clearTimeout(clockTimer)
    clock.textContent = formatter.format(new Date())
    if (clockVisible && !document.hidden) clockTimer = window.setTimeout(tick,1000-Date.now()%1000)
  }
  new IntersectionObserver(([entry]) => {
    clockVisible = entry.isIntersecting
    tick()
  }).observe(clock)
  document.addEventListener('visibilitychange',tick)
  tick()

  applyTheme()
  root.dataset.scrollbarReady = ''
  applyMotion()
}

void Promise.resolve(layoutReady()).then(startPhone)
