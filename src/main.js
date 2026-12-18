import '@fontsource-variable/manrope'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import {updateCounter} from './counter/counter.js'
import data from '../data/data.json'
import {draw} from './scene/scene.js'
const $=s=>document.querySelector(s)
const start=Date.now()
const fmt=(n,d=0)=>n.toLocaleString('es-AR',{minimumFractionDigits:d,maximumFractionDigits:d})
const date=s=>new Date(s+'T12:00:00').toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'})
const {sdr,usd,balanceDate,rateDate}=data
const charges=[
 ['Cargo básico',404635718],
 ['Recargo por nivel de crédito',162831372],
 ['Recargo por duración',61061765]
]
const projected=charges.reduce((sum,[,amount])=>sum+amount,0)
const seconds=92*86400
const rate=projected*usd/seconds
const cutoff=Date.parse(data.capturedAt)
const capital=sdr*usd
const stamp=new Date(cutoff).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',dateStyle:'long',timeStyle:'medium'})
$('#detail').textContent='Al '+date(balanceDate)+', Argentina debía '+fmt(sdr)+' derechos especiales de giro (DEG). Es la unidad de cuenta del FMI, identificada como SDR en inglés.'
$('#conversion').textContent='El '+date(rateDate)+', cada DEG equivalía a US$ '+fmt(usd,6)+'.'
$('#capital').textContent=fmt(sdr)+' DEG × '+fmt(usd,6)+' US$/DEG ≈ US$ '+fmt(capital,2)
for(const [name,amount] of [...charges,['Total proyectado',projected]]){
 const label=document.createElement('dt'),value=document.createElement('dd')
 label.textContent=name
 value.textContent=fmt(amount)+' DEG'
 $('#charges').append(label,value)
}
$('#average').textContent=[
 fmt(projected)+' DEG × '+fmt(usd,6)+' US$/DEG ≈ US$ '+fmt(projected*usd,2),
 '92 × 86.400 = '+fmt(seconds)+' segundos',
 'US$ '+fmt(projected*usd,2)+' ÷ '+fmt(seconds)+' ≈ US$ '+fmt(rate,6)+' por segundo'
].join('\n')
$('#origin').textContent='La cifra central parte del capital en dólares. Sumamos el promedio por segundo multiplicado por el tiempo desde que registramos el saldo el '+stamp+' (hora argentina). Es la hora de consulta de esta web, no la del desembolso.'
$('#example').textContent='Ejemplo a los 60 segundos del registro\nUS$ '+fmt(capital,2)+' + (60 × US$ '+fmt(rate,6)+') ≈ US$ '+fmt(capital+60*rate)
$('#info').onclick=()=>{ $('dialog').showModal(); $('dialog').scrollTop=0 }
$('#close').onclick=()=>$('dialog').close()
$('dialog').onclick=e=>{if(e.target===$('dialog'))e.target.close()}
function tick(){
 const now=Date.now()
 const t=Math.max(0,now-start)/1000
 const elapsed=Math.max(0,now-cutoff)/1000
 $('#total').textContent=fmt(capital+elapsed*rate)
 updateCounter(t,fmt(t*rate))
}
tick()
setInterval(tick,100)
document.addEventListener("visibilitychange",tick)
const paused=matchMedia('(prefers-reduced-motion: reduce)').matches
try{draw($('#scene'),()=>paused)}catch(e){console.error(e)}
