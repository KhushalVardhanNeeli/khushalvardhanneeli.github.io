type Mount=typeof import('./hazard').mountHazard
let pending:Promise<Mount>|undefined
async function load():Promise<Mount>{
  if((import.meta as ImportMeta & {env:{DEV:boolean}}).env.DEV) return (await import('./hazard')).mountHazard
  const url=new URL('./assets/hazard-game.js',document.baseURI).href
  if(location.protocol==='file:'){
    await new Promise<void>((resolve,reject)=>{
      const script=document.createElement('script')
      script.src=url
      script.onload=()=>{script.remove();resolve()}
      script.onerror=()=>{script.remove();reject(new Error('Game load failed'))}
      document.head.append(script)
    })
  }else await import(/* @vite-ignore */ url)
  return (globalThis as typeof globalThis & {mountPortfolioHazard:Mount}).mountPortfolioHazard
}
export function loadGame(){
  return pending??=load().catch(error=>{pending=undefined;throw error})
}


// Size the modal on its first paint, even while the game module is in flight.
export function prepareBoard(host: HTMLElement) {
  host.inert = true
  host.innerHTML='<p>Start with four lives. Walk one cell or jump two to reach the bottom right. Water and volcanoes cost a life. Walls block both moves.</p><canvas width="600" height="600" class="play-board" role="img" tabindex="0" aria-label="Hazard Grid board. Use the arrow keys to move."></canvas><div class="play-controls"><button class="jump" aria-pressed="false">Jump</button>'+['Up','Left','Down','Right'].map(key=>'<button data-step="'+key+'">'+key+'</button>').join('')+'<button class="reset">Reset</button></div><p class="game-state" role="status">Row 1, column 1 · 4 lives · 0 turns · Time 0</p>'
}
