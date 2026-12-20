import { ms } from './motion'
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
  let headerHeight=0
  let dragTop=0
  let dragScale=1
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
    const markerGap = parseFloat(getComputedStyle(ui).getPropertyValue('--marker-size'))
    const trackSize=track.clientHeight
    const viewport=root.clientHeight
    const shown=Math.max(1,trackSize-headerHeight)
    ui.style.setProperty('--shown-scale',String(shown/Math.max(1,trackSize)))
    thumbSize=Math.min(trackSize,Math.max(48,trackSize*viewport/(pageRange+viewport)))
    thumbTravel=trackSize-thumbSize
    thumb.style.height=thumbSize+'px'
    const pad = markerGap/2+2
    function stops(height:number) {
      const positions=markerProgress.map(progress=>pad+progress*Math.max(0,height-2*pad))
      for(let index=1;index<positions.length;index++){
        positions[index]=Math.max(positions[index],positions[index-1]+markerGap)
      }
      let limit=height-pad
      for(let index=positions.length-1;index>=0;index--){
        positions[index]=Math.min(positions[index],limit)
        limit=positions[index]-markerGap
      }
      return positions
    }
    const fullStops=stops(trackSize)
    markerStops=stops(shown).map((position,index)=>{
      buttons[index].style.top=fullStops[index]+'px'
      buttons[index].style.setProperty('--shown-shift',(headerHeight+position-fullStops[index])+'px')
      return position/shown
    })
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
    headerHeight=header.getBoundingClientRect().height
    ui.style.setProperty('--scrollbar-header',headerHeight+'px')
    layoutTrack()
  }

  function seek(event:PointerEvent){
    const offset=(event.clientY-dragTop)/dragScale-grabOffset
    if(thumbTravel) scrollTo(pageRange*Math.min(1,Math.max(0,offset/thumbTravel)),true)
  }

  track.addEventListener('pointerdown',event=>{
    if(event.button!==0 || pointer!==null) return
    const rect=track.getBoundingClientRect()
    dragTop=rect.top
    dragScale=rect.height/Math.max(1,track.clientHeight)
    const offset=(event.clientY-dragTop)/dragScale-thumbTop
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
    hideTimer=window.setTimeout(()=>{delete ui.dataset.scrolling},ms('marker'))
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
