import {hazardTerrain} from './hazard-board'
const steps:Record<string,[number,number]>={Up:[-1,0],Left:[0,-1],Down:[1,0],Right:[0,1]}
export function mountHazard(host:HTMLElement){
  host.innerHTML='<p>Reach the bottom-right corner with four lives. Walk one cell or jump two. Water and volcanoes cost a life. Walls block both moves.</p><canvas width="600" height="600" class="play-board" role="img" tabindex="0" aria-label="Hazard board. Use the arrow keys to move."></canvas><div class="play-controls"><button class="jump" aria-pressed="false">Jump</button>'+Object.keys(steps).map(key=>'<button data-step="'+key+'">'+key+'</button>').join('')+'<button class="reset">Reset</button></div><p class="game-state" role="status"></p>'
  const ctx=host.querySelector('canvas')!.getContext('2d')!
  const colors:Record<string,string>={'.':'#50e635',w:'#7397a4',v:'#ee7a48','#':'#4a4e4f'}
  function tile(r:number,c:number,player:boolean){
    const x=c*60,y=r*60
    ctx.fillStyle=colors[hazardTerrain[r][c]]
    ctx.fillRect(x+1,y+1,58,58)
    ctx.fillStyle='#10130f'
    if(player){ctx.beginPath();ctx.arc(x+30,y+30,12,0,Math.PI*2);ctx.fill()}
    else if(r===9 && c===9){ctx.font='44px sans-serif';ctx.fillText('×',x+16,y+44)}
  }
  for(let r=0;r<10;r++) for(let c=0;c<10;c++) tile(r,c,false)
  let previous=-1
  let row=0,col=0,lives=4,turns=0,time=0,jump=false,finished=false
  const jumpButton=host.querySelector<HTMLButtonElement>('.jump')!
  function paint(message=''){
    if(previous!==row*10+col){
      if(previous>=0) tile(Math.floor(previous/10),previous%10,false)
      tile(row,col,true)
      previous=row*10+col
    }
    host.querySelector('.game-state')!.textContent=[message,'Row '+(row+1)+', column '+(col+1),lives+' lives',turns+' turns','Time '+time].filter(Boolean).join(' · ')
    jumpButton.setAttribute('aria-pressed',String(jump))
  }
  function move(key:string){
    if(finished)return
    const [dy,dx]=steps[key]
    const nr=row+dy*(jump?2:1),nc=col+dx*(jump?2:1)
    if(jump && hazardTerrain[row+dy]?.[col+dx]==='#'){paint('Wall blocks the jump');return}
    turns++
    const terrain=hazardTerrain[nr]?.[nc]
    if(!terrain || terrain==='#'){paint('Blocked');return}
    row=nr;col=nc;time+=jump?3:2
    if(terrain==='w'||terrain==='v') lives--
    finished=lives===0 || (row===9&&col===9)
    paint(lives===0?'Out of lives':finished?'Exit reached':terrain==='w'?'Water':terrain==='v'?'Volcano':'')
  }
  const dialog=host.closest('dialog')!
  dialog.onkeydown=e=>{const key=e.key.replace('Arrow','');if(key in steps){e.preventDefault();move(key)}}
  host.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(b=>b.onclick=()=>move(b.dataset.step!))
  jumpButton.onclick=()=>{jump=!jump;paint()}
  host.querySelector<HTMLButtonElement>('.reset')!.onclick=()=>{row=col=turns=time=0;lives=4;jump=finished=false;paint()}
  paint()
  return ()=>{dialog.onkeydown=null;host.querySelectorAll('button').forEach(b=>b.onclick=null)}
}
