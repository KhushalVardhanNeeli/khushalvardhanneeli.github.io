import './page-scrollbar.css'

export function setupPageScrollbar(scrollTo:(target:number|HTMLElement, immediate?:boolean)=>void){
  const root=document.documentElement
  const track=document.querySelector<HTMLElement>('#page-scrollbar')!
  const ui=track.parentElement!
  const thumb=track.querySelector<HTMLElement>('.page-scroll-thumb')!
  const markers=ui.querySelector<HTMLElement>('.page-scroll-markers')!
  const header=document.querySelector('header')!
  const creditBar=document.getElementById('credit-bar')!
  const sections=[...document.querySelectorAll<HTMLElement>('[data-section]')]
  const names=['Hero','About','Experience','Featured','Work','Contact']
  const buttons=sections.map((section,index)=>{
    const button=document.createElement('button')
    button.className='mono'
    button.type='button'
    button.textContent=String(index+1).padStart(2,'0')
    button.setAttribute('aria-label',names[index])
    button.addEventListener('click',()=>scrollTo(index===0?0:section))
    markers.append(button)
    return button
  })
  let pageRange=0
  let markerProgress:number[]=[]
  let thumbTravel=0
  let thumbSize=0
  let thumbTop=0
  let pointer:number|null=null
  let grabOffset=0
  let hideTimer=0
  let creditVisible=false

  function update(){
    const progress=pageRange?Math.min(1,Math.max(0,window.scrollY/pageRange)):0
    thumbTop=thumbTravel*progress
    thumb.style.transform='translateY('+thumbTop+'px)'
    ui.style.setProperty('--page-progress',String(progress))
    track.setAttribute('aria-valuenow',String(Math.round(progress*100)))
  }

  function highlight(){
    sections.forEach((section,index)=>{
      if(section.dataset.section===root.dataset.palette) buttons[index].setAttribute('aria-current','location')
      else buttons[index].removeAttribute('aria-current')
    })
  }

  function layoutTrack(){
    const trackSize=track.clientHeight
    const viewport=root.clientHeight
    thumbSize=Math.min(trackSize,Math.max(48,trackSize*viewport/(pageRange+viewport)))
    thumbTravel=trackSize-thumbSize
    thumb.style.height=thumbSize+'px'
    const creditTop=creditBar.getBoundingClientRect().top
    const markerSize=trackSize-Math.max(0,viewport-creditTop)
    const markerGap=24
    const positions=markerProgress.map(progress=>14+progress*Math.max(0,markerSize-28))
    for(let index=1;index<positions.length;index++){
      positions[index]=Math.max(positions[index],positions[index-1]+markerGap)
    }
    let limit=markerSize-14
    for(let index=positions.length-1;index>=0;index--){
      const position=Math.min(positions[index],limit)
      buttons[index].style.top=position+'px'
      limit=position-markerGap
    }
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
    const nextCreditVisible=creditBar.getBoundingClientRect().top<root.clientHeight
    if (nextCreditVisible || creditVisible) layoutTrack()
    else update()
    creditVisible=nextCreditVisible
    ui.dataset.scrolling=''
    clearTimeout(hideTimer)
    hideTimer=window.setTimeout(()=>{delete ui.dataset.scrolling},750)
  },{passive:true})
  new ResizeObserver(measurePage).observe(document.querySelector('main')!)
  new ResizeObserver(measureHeader).observe(header)
  new ResizeObserver(layoutTrack).observe(track)
  new MutationObserver(highlight).observe(root,{attributes:true,attributeFilter:['data-palette']})
  window.addEventListener('resize',measurePage)
  measureHeader()
  root.dataset.scrollbarReady=''
  measurePage()
  highlight()
}
