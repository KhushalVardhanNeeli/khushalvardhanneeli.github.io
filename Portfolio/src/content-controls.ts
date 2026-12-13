const element=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T

export function setupReadMore(enabled:()=>boolean){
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

  return finishBioResize
}

export function setupTheme(enabled:()=>boolean,refreshTheme:()=>void,morphing:()=>boolean){
  const root=document.documentElement
  const dark=matchMedia('(prefers-color-scheme: dark)')
  const themeButton=element<HTMLButtonElement>('theme')
  let theme:string|null=null
  try{theme=localStorage.getItem('kvn-theme')}catch{/* Storage can be blocked. */}
  function applyTheme(){
    root.dataset.theme=theme || (dark.matches?'dark':'light')
    const isDark=root.dataset.theme==='dark'
    themeButton.setAttribute('aria-pressed',String(isDark))
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content=isDark?'#0A0A0A':'#F6F4EC'
    }
    refreshTheme()
  }
  let themeTransition: ViewTransition | undefined
  let themeFade: Animation | undefined
  themeButton.onclick=async ()=>{
    const current = theme ?? root.dataset.theme
    const next = current === 'dark' ? 'light' : 'dark'
    theme = next
    try{localStorage.setItem('kvn-theme',next)}catch{/* The current session still works. */}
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
    const scope = morphing() ? document.querySelector('header')! : document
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
  dark.addEventListener('change',applyTheme)
  return applyTheme
}

export function setupEmailCopy(){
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
}
