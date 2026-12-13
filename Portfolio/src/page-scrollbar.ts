export function setupPageScrollbar(scrollTo:(target:number, immediate?:boolean)=>void, navigate:(section:HTMLElement,button:HTMLButtonElement)=>void){
  const root=document.documentElement
  const track=document.querySelector<HTMLElement>('#page-scrollbar')!
  const ui=track.parentElement!
  const thumb=track.querySelector<HTMLElement>('.page-scroll-thumb')!
  const markers=ui.querySelector<HTMLElement>('.page-scroll-markers')!
  const header=document.querySelector('header')!
  const sections=[...document.querySelectorAll<HTMLElement>('[data-section]')]
  const phone=matchMedia('(max-width: 767px)')
  const names=['Hero','About','Experience','Featured','Work','Contact']
  const buttons=sections.map((section,index)=>{
    const button=document.createElement('button')
    button.className='mono'
    button.type='button'
    button.textContent=String(index+1).padStart(2,'0')
    button.setAttribute('aria-label',names[index])
    button.addEventListener('click',()=>navigate(section,button))
    markers.append(button)
    return button
  })
  let pageRange=0
  let markerProgress:number[]=[]
  let markerStops:number[]=[]
  let thumbTravel=0
  let thumbSize=0
  let thumbTop=0
  let pointer:number|null=null
  let grabOffset=0
  let hideTimer=0

  function update(){
    const progress=pageRange?Math.min(1,Math.max(0,window.scrollY/pageRange)):0
    thumbTop=thumbTravel*progress
    thumb.style.transform='translateY('+thumbTop+'px)'
    ui.style.setProperty('--page-progress',String(progress))
    track.setAttribute('aria-valuenow',String(Math.round(progress*100)))
  }

  function highlight(current=sections.findIndex(section=>section.dataset.section===root.dataset.palette)){
    buttons.forEach((button,index)=>{
      if(index===current) buttons[index].setAttribute('aria-current','location')
      else buttons[index].removeAttribute('aria-current')
    })
  }

  function layoutTrack(){
    const trackSize=track.clientHeight
    const viewport=root.clientHeight
    thumbSize=Math.min(trackSize,Math.max(48,trackSize*viewport/(pageRange+viewport)))
    thumbTravel=trackSize-thumbSize
    thumb.style.height=thumbSize+'px'
    const markerGap=24
    const positions=markerProgress.map(progress=>14+progress*Math.max(0,trackSize-28))
    for(let index=1;index<positions.length;index++){
      positions[index]=Math.max(positions[index],positions[index-1]+markerGap)
    }
    let limit=trackSize-14
    for(let index=positions.length-1;index>=0;index--){
      const position=Math.min(positions[index],limit)
      buttons[index].style.top=position+'px'
      positions[index]=position/Math.max(1,trackSize)
      limit=position-markerGap
    }
    markerStops=positions
    update()
  }

  function measurePage(){
    pageRange=Math.max(0,root.scrollHeight-root.clientHeight)
    markerProgress=sections.map(section=>{
      const margin=parseFloat(getComputedStyle(section).scrollMarginTop)||0
      const top=section.getBoundingClientRect().top+scrollY-margin
      return pageRange?Math.min(1,Math.max(0,top/pageRange)):0
    })
    layoutTrack()
  }

  function measureHeader(){
    ui.style.setProperty('--scrollbar-header',header.getBoundingClientRect().height+'px')
  }

  function seek(event:PointerEvent){
    const offset=event.clientY-track.getBoundingClientRect().top-grabOffset
    if(thumbTravel) scrollTo(pageRange*Math.min(1,Math.max(0,offset/thumbTravel)),true)
  }

  track.addEventListener('pointerdown',event=>{
    if(event.button!==0 || pointer!==null) return
    const offset=event.clientY-track.getBoundingClientRect().top-thumbTop
    const onThumb=offset>=0 && offset<=thumbSize
    pointer=event.pointerId
    grabOffset=onThumb?offset:thumbSize/2
    track.setPointerCapture(pointer)
    track.focus({preventScroll:true})
    ui.dataset.dragging=''
    if(!onThumb) seek(event)
  })
  track.addEventListener('pointermove',event=>{if(event.pointerId===pointer) seek(event)})
  function endDrag(event:PointerEvent){
    if(event.pointerId!==pointer) return
    pointer=null
    delete ui.dataset.dragging
  }
  track.addEventListener('pointerup',endDrag)
  track.addEventListener('pointercancel',endDrag)
  track.addEventListener('lostpointercapture',endDrag)
  track.addEventListener('keydown',event=>{
    const page=root.clientHeight*.9
    const destinations:Record<string,number>={
      ArrowUp:scrollY-40,ArrowDown:scrollY+40,PageUp:scrollY-page,
      PageDown:scrollY+page,Home:0,End:pageRange,
    }
    const destination=destinations[event.key]
    if(typeof destination!=='number') return
    event.preventDefault()
    scrollTo(Math.min(pageRange,Math.max(0,destination)),true)
  })
  window.addEventListener('scroll',()=>{
    update()
    ui.dataset.scrolling=''
    clearTimeout(hideTimer)
    hideTimer=window.setTimeout(()=>{delete ui.dataset.scrolling},750)
  },{passive:true})
  new ResizeObserver(measurePage).observe(document.querySelector('main')!)
  new ResizeObserver(measureHeader).observe(header)
  new ResizeObserver(layoutTrack).observe(track)
  window.addEventListener('resize',measurePage)
  measureHeader()
  root.dataset.scrollbarReady=''
  measurePage()
  highlight()
  return {highlight,positions:()=>phone.matches?markerProgress:markerStops}
}
