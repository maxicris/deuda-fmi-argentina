import * as T from 'three'
import {ignite,debris} from './combustion.js'

export function interaction(canvas,cam,notes,flameShader){
 const ray=new T.Raycaster(),mouse=new T.Vector2()
 const byMesh=new Map(notes.map(n=>[n.m,n]))
 const sparks=debris(notes[0].m.parent)
 let held=null,id,lastX,lastY,over=false,alive=false
 const offset=new T.Vector3(),anchor=new T.Vector3()
 function locate(e){
  const rect=canvas.getBoundingClientRect()
  mouse.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
 }
 function hit(){
  ray.setFromCamera(mouse,cam)
  const targets=notes.filter(n=>n.m.visible&&n.materials[0].opacity>.1&&n.m.position.y>-5.6).map(n=>n.m)
  for(const contact of ray.intersectObjects(targets,false)){
   const n=byMesh.get(contact.object)
   const point=n.m.worldToLocal(contact.point)
   if(!n.burn||.5+point.x*n.side/3>=n.burn){
    offset.copy(point).multiplyScalar(n.m.scale.x)
    return n
   }
  }
 }
 function release(e){
  if(!held||e.pointerId!=null&&e.pointerId!==id)return
  held.m.renderOrder=0
  held=null
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
  canvas.style.cursor='default'
 }
 canvas.addEventListener('pointerdown',e=>{
  if(held||e.button!==0)return
  locate(e)
  held=hit()
  if(!held)return
  e.preventDefault()
  id=e.pointerId
  canvas.setPointerCapture(id)
  canvas.style.cursor='grabbing'
  lastX=e.clientX;lastY=e.clientY

  const m=held.m
  held.drag={x:m.position.x,y:m.position.y,v:0,tilt:0,dx:0}
  if(!held.target)held.side=offset.x<0?-1:1
  // Width in CSS pixels measured flat, independent of spin and pixel density.
  held.width=3*m.scale.x*canvas.clientWidth/(cam.right-cam.left)
  m.renderOrder=125
 })
 function sample(e){
  const dx=e.clientX-lastX,dy=e.clientY-lastY
  const pixels=Math.hypot(dx,dy)
  if(!pixels)return
  if(!held.effect)ignite(held,flameShader)
  held.target=Math.min(1,(held.target||0)+pixels/(3*held.width))
  held.drag.dx+=dx
  lastX=e.clientX;lastY=e.clientY
 }
 function track(e){
  if(held&&e.pointerId!==id)return
  locate(e);over=true
  if(!held)return
  for(const point of e.getCoalescedEvents?.()||[])sample(point)
  sample(e)
 }
 canvas.addEventListener('pointermove',track)
 canvas.addEventListener('pointerup',track)
 canvas.addEventListener('pointerleave',()=>over=false)
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release)
 window.addEventListener('blur',release)
 return {
  active:()=>alive||held||notes.some(n=>n.drag),
  step(dt){alive=sparks.step(dt)},
  hover(){
   if(over&&!held)canvas.style.cursor=hit()?'grab':'default'
  },
  move(n,dt,t){
   const d=n.drag,m=n.m
   if(!d)return false
   if(n!==held){
    d.v=Math.min(d.v+dt*7,4)
    d.y-=d.v*dt
    d.x+=.6*Math.sin(t*3+n.angle)*dt
   }
   d.tilt=T.MathUtils.clamp(d.tilt*Math.exp(-dt*9)-d.dx*.006,-.36,.36)
   if(n===held){
    m.rotation.z+= (d.tilt-m.rotation.z)*Math.min(1,dt*5)
    m.rotation.x*=Math.exp(-dt*4)
    m.rotation.y+=(Math.round(m.rotation.y/Math.PI)*Math.PI-m.rotation.y)*Math.min(1,dt*4)
    anchor.copy(offset)
    // Keep the grip on the remaining paper when the fire reaches the pointer.
    const minX=((n.burn||0)*3-1.5)*m.scale.x
    anchor.x=n.side*Math.max(n.side*anchor.x,minX)
    anchor.applyQuaternion(m.quaternion)
    d.x=mouse.x*cam.right-anchor.x
    d.y=mouse.y*8-anchor.y
   }else m.rotation.z+=dt*.75
   m.position.set(d.x,d.y,n===held?7:n.depth*6)
   if(n.target){
    const before=n.burn||0
    // Limit visual jumps on fast flicks without adding any time-based burn.
    n.burn=Math.min(n.target,before+dt*2)
    n.effect(n.burn,dt,d.dx)
    if(n.burn>before)sparks.emit(n,before,n.burn)
   }
   d.dx=0
   if(n.burn>=1||n!==held&&d.y< -10){
    if(n===held)release({})
    n.target=n.burn=0;n.effect?.(0,0,0);n.drag=null
    n.phase=1-(t*n.speed)%1
    m.visible=false
   }
   return true
  }
 }
}
