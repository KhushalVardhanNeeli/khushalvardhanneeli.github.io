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

