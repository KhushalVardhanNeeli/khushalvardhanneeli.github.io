import { setupProjects } from './project-index'
import { recoverImage, setImage } from './images'
import { setupReadMore, setupEmailCopy, setupTheme } from './content-controls'
import { easeInOut, setupPhoneSections } from './phone-sections'
import { setupNavigation } from './navigation'
import type { FeaturedMotif } from './motif-art'
import type { setupPhoneArt } from './phone-art'

function startPhone() {
  const root = document.documentElement
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const motion = document.querySelector<HTMLButtonElement>('#motion')!
  document.querySelector('#contact')!.append(document.querySelector('footer')!)
  let animations = true
  try { animations = localStorage.getItem('kvn-motion') !== 'off' } catch { /* Storage is optional. */ }
  let gameOpen = false
  const enabled = () => animations && !reduce.matches && !gameOpen
  let art: ReturnType<typeof setupPhoneArt> | undefined
  let loading = false
  let selected: FeaturedMotif = 'hazard'
  const entered = new Set<string>()

  async function loadArt() {
    if (loading) return
    loading = true
    try {
      if ((import.meta as ImportMeta & {env:{DEV:boolean}}).env.DEV) {
        art = (await import('./phone-art')).setupPhoneArt(enabled)
      } else {
        const src = root.dataset.phoneArt!
        await new Promise<void>((resolve,reject) => {
          const script = document.createElement('script')
          script.src = src
          script.onload = () => { script.remove(); resolve() }
          script.onerror = () => { script.remove(); reject(new Error('Phone artwork load failed')) }
          document.head.append(script)
        })
        const layer = (globalThis as unknown as {PortfolioPhoneArt: {setupPhoneArt: typeof setupPhoneArt}}).PortfolioPhoneArt
        art = layer.setupPhoneArt(enabled)
      }
      art.select(selected)
      entered.forEach(name => art?.enter(name))
      art.refresh()
    } catch (error) {
      loading = false
      console.error(error)
    }
  }

  const sections = setupPhoneSections(enabled,name => {
    entered.add(name)
    if (art) art.enter(name)
    else if (name === 'about' || name === 'featured' || name === 'contact') void loadArt()
  })
  const approach = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.intersectionRatio>0)) return
    approach.disconnect()
    void loadArt()
  })
  document.querySelectorAll('#about,#featured,#contact').forEach(section => approach.observe(section))

  let routeFrame = 0
  function stopRoute() {
    cancelAnimationFrame(routeFrame)
    routeFrame = 0
    sections.interrupt()
  }

  const navigation = setupNavigation({positions:sections.positions,highlight:()=>{}},enabled,
    (target,top,duration,arrive) => {
      cancelAnimationFrame(routeFrame)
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
        if (t < 1) routeFrame = requestAnimationFrame(frame)
        else complete()
      }
      routeFrame = requestAnimationFrame(frame)
    },stopRoute,false)

  const refreshProjects = setupProjects(enabled,name => {
    selected = name
    art?.select(name)
  },open => {
    gameOpen = open
    root.toggleAttribute('data-game-open',open)
    if (open) navigation.cancel()
    sections.refreshMotion()
    art?.refresh()
  },{singleImage:true})

  const portrait = document.querySelector<HTMLImageElement>('.about-portrait')!
  recoverImage(portrait)
  setImage(portrait,'about-portrait',640)
  const finishBio = setupReadMore(enabled)
  const applyTheme = setupTheme(enabled,sections.refreshTheme,sections.morphing)
  setupEmailCopy()
  function applyMotion() {
    root.dataset.motion = enabled() ? 'on' : 'off'
    motion.textContent = 'Animations: ' + root.dataset.motion
    motion.setAttribute('aria-pressed',String(enabled()))
    motion.disabled = reduce.matches
    if (!enabled()) {
      navigation.cancel()
      finishBio()
    }
    sections.refreshMotion()
    refreshProjects()
    art?.refresh()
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

const style = (globalThis as typeof globalThis & {portfolioStyleReady?: Promise<void>}).portfolioStyleReady
void (style ?? Promise.resolve()).then(startPhone)
