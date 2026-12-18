import './counter.css'
const meter=document.querySelector('#mechanical')
const digits=document.querySelector('#digits')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let last='',lastTick=-1
function flip(value){
 if(last===value)return
 const fresh=value.length!==last.length
 if(fresh){
  digits.replaceChildren(...Array.from(value,c=>{
   const tile=document.createElement('span')
   if(c==='.')tile.className='dot'
   else tile.className='tile'
   return tile
  }))
  meter.style.setProperty('--count',Math.max(3,value.replaceAll('.','').length))
 }
 Array.from(digits.children).forEach((tile,i)=>{
  if(!fresh&&value[i]===last[i])return
  tile.textContent=value[i]
  if(!fresh&&!reduced.matches&&value[i]!=='.'){
   const flap=document.createElement('span')
   flap.className='flap'
   flap.textContent=last[i]
   tile.append(flap)
   flap.animate([{transform:'rotateX(0deg)'},{transform:'rotateX(-92deg)',filter:'brightness(.25)'}],{duration:115,easing:'ease-in'}).onfinish=()=>flap.remove()
   const lower=flap.cloneNode()
   lower.textContent=value[i]
   lower.className='lower'
   tile.append(lower)
   lower.animate([{transform:'rotateX(88deg)',filter:'brightness(.4)'},{transform:'rotateX(0deg)'}],{delay:110,duration:135,easing:'ease-out',fill:'both'}).onfinish=()=>lower.remove()
  }
 })
 last=value
}
export function updateCounter(t,value){
 const seconds=Math.floor(t)
 const clock=seconds.toLocaleString('es-AR')
 const unit=seconds===1?'segundo':'segundos'
 const time=document.querySelector('#time')
 if(time.dateTime!=='PT'+seconds+'S'){
  time.textContent=clock+' '+unit
  time.dateTime='PT'+seconds+'S'
 }
 if(Math.floor(t*3)!==lastTick){
  lastTick=Math.floor(t*3)
  meter.setAttribute('aria-label','Intereses estimados de US$ '+value+' en '+clock+' '+unit)
  flip(value)
 }
}
