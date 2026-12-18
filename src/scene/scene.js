import {interaction} from './grab.js'
import {createBundles} from './bundles.js'
import * as T from 'three'
import frontURL from '../assets/bills/front.webp'
import backURL from '../assets/bills/back.webp'

// A continuous solid with subtly layered edges. The two faces use separate UVs.
function makeEdge(){
 const c=document.createElement('canvas')
 c.width=c.height=64
 const ctx=c.getContext('2d')
 ctx.fillStyle='#ede1bf'
 ctx.fillRect(0,0,64,64)
 ctx.fillStyle='#a49672'
 for(let i=7;i<64;i+=8)ctx.fillRect(0,i,64,2)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return map
}
function banknote(front,back,edge){
 const width=3,height=9/7,thickness=.055,radius=.035
 const segments=16,arc=4,columns=segments+2*arc
 const geo=new T.BoxGeometry(width,height,thickness,columns,3,1)
 const {position:pos,uv,normal}=geo.attributes
 // Reserve four columns on each side for a quarter-circle at each corner.
 for(let i=0;i<pos.count;i++){
  const column=Math.round(Math.abs(pos.getX(i))*columns/width)
  const angle=Math.max(0,column-segments/2)*Math.PI/(2*arc)
  const x=Math.sign(pos.getX(i))*((width/2-radius)*Math.min(1,column*2/segments)+radius*Math.sin(angle))
  const y=pos.getY(i)*(1-2*radius*(1-Math.cos(angle))/height)
  pos.setXY(i,x,y)
  if(Math.abs(normal.getZ(i))>.5){
   uv.setXY(i,.5+normal.getZ(i)*x/width,.5+y/height)
  }else{
   uv.setY(i,pos.getZ(i)/thickness+.5)
  }
 }
 const material=map=>new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.74})
 const rim=material(edge)
 const materials=[rim,material(front),material(back)]
 const m=new T.Mesh(geo,[rim,rim,rim,rim,materials[1],materials[2]])
 return {m,materials,base:pos.array.slice()}
}
const flameShader=`
varying vec2 v;
uniform float time,aspect;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 a=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+1.),u.x),u.y);
}
float turbulence(vec2 p){
 float f=0.,a=.52;
 for(int i=0;i<5;i++){
  f+=a*noise(p);
  p=mat2(1.93,.61,-.61,1.93)*p+13.1;
  a*=.5;
 }
 return f;
}
void main(){
 float y=v.y;
 vec2 p=vec2(v.x*aspect*10.,y*5.);
 float t=time*1.65;
 float h=turbulence(p*vec2(.7,.8)-vec2(.2*t,t));
 p.x+=1.8*(h-.5)+.25*sin(p.y*3.-t);
 float f=turbulence(p*vec2(2.2,1.35)-vec2(0.,t*1.9));
 float g=turbulence(p*vec2(4.,2.)-vec2(t*.2,t*2.8));
 float heat=.68*h+.55*f+.28*g-y*(.97+.5*sin(3.14159*v.x));
 float a=smoothstep(.13,.48,heat);
 vec3 col=mix(vec3(.57,.018,.002),vec3(1.,.17,.007),smoothstep(.21,.46,heat));
 col=mix(col,vec3(1.,.61,.025),smoothstep(.46,.64,heat));
 col=mix(col,vec3(1.,.97,.67),smoothstep(.62,.93,heat));
 gl_FragColor=vec4(col,a*(1.-smoothstep(.73,1.,y)));
}`
export function draw(el,paused){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 el.append(renderer.domElement)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,100)
 cam.position.z=30
 const light=new T.DirectionalLight(0xffecc9,2)
 light.position.set(-3,5,8)
 scene.add(light,new T.HemisphereLight(0xfff9ef,0xffbd8a,2.05))
 const uniforms={time:{value:0},aspect:{value:1}}
 const fire=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.x,position.y*.52-.48,0.,1.);}',
  fragmentShader:flameShader
 }))
 fire.renderOrder=100;scene.add(fire)
 let seed=485
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const loader=new T.TextureLoader()
 const [front,back]=[frontURL,backURL].map(url=>{
  const tex=loader.load(url,()=>{dirty=true})
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  return tex
 })
 const bundles=createBundles(scene,front)
 const foreground=new T.Mesh(fire.geometry,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.x,position.y*.178-.822,0.,1.);}',
  fragmentShader:flameShader.replace('v.x*aspect*10.', 'v.x*aspect*19.+43.')
 }))
 foreground.renderOrder=120;scene.add(foreground)
 const edge=makeEdge()
 const notes=Array.from({length:54},(_,i)=>{
  const note=banknote(front,back,edge)
  scene.add(note.m)
  return {...note,x:(i*.61803)%1,phase:rand(),speed:.092+rand()*.083,depth:rand(),angle:rand()*6.28}
 })
 const grab=interaction(renderer.domElement,cam,notes,flameShader)
 const sparks=new T.BufferGeometry()
 const points=new T.BufferAttribute(new Float32Array(3*230),3)
 sparks.setAttribute('position',points)
 const embers=new T.Points(sparks,new T.PointsMaterial({size:.034,color:0xff923d,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 embers.frustumCulled=false;scene.add(embers)
 let w,t=0,dirty=true,last=performance.now(),startY,limit
 function layout(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight)
  w=16*innerWidth/innerHeight
  uniforms.aspect.value=w/16
  bundles.layout(w)
  Object.assign(cam,{left:-w/2,right:w/2,top:8,bottom:-8});cam.updateProjectionMatrix()
  const bounds=document.querySelector('main').getBoundingClientRect()
  startY=bounds.top/innerHeight
  limit=bounds.bottom/innerHeight
  dirty=true
 }
 layout();window.addEventListener('resize',layout)
 document.fonts.ready.then(layout)
 const smooth=T.MathUtils.smoothstep
 renderer.setAnimationLoop(now=>{
  const dt=Math.min((now-last)/1000,.08);last=now
  if(paused()&&!dirty&&!grab.active()){grab.hover();return}
  dirty=false
  if(!paused())t+=dt
  uniforms.time.value=t
  bundles.update(t)
  grab.step(dt)
  notes.forEach(({m,materials,base,x,phase,speed,depth,angle},i)=>{
   m.visible=!!front.image&&!!back.image&&i<Math.min(54,20+w*1.4)
   if(!m.visible)return
   const a=angle+t*(1.5+speed*5)
   const moving=grab.move(notes[i],dt,t)
   if(!m.visible)return
   const y=moving ? .5-m.position.y/16:((phase+t*speed)%1)*1.32-.16
   const u=x+.052*Math.sin(a*.8)+.023*Math.sin(a*1.4)
   if(!moving)m.position.set((u-.5)*w,8-16*y,depth*6)
   if(!moving)m.rotation.set(.78*Math.sin(a*.82)+.23, .76*Math.cos(a*.58)+(i%3===1?Math.PI:0)+.2*Math.sin(angle)+Math.PI*smooth(Math.sin(a*.45),.66,.99), .66*Math.sin(a*.73)+angle%1-.5,'ZXY')
   const scale=(.32+1.14*depth*depth)*Math.min(1,w/10)
   m.scale.setScalar(scale)
   const geo=m.geometry,p=geo.attributes.position
   const {burn,side}=notes[i]
   for(let k=0;k<p.count;k++){
    const px=p.getX(k)
    const rim=burn?Math.exp(-Math.abs(.5+side*px/3-burn)*21):0
    const curl=rim*(.08+.025*Math.sin(p.getY(k)*9+a))
    p.setZ(k,curl+base[3*k+2]+.045*Math.sin(2*px+a)+.05*px*p.getY(k)*Math.cos(a))
   }
   p.needsUpdate=true;geo.computeVertexNormals()
   const mask=smooth(y,startY-.15,startY-.015)*(1-smooth(y,limit,limit+.135))*(1-smooth(Math.abs(u-.5),.38,.49))
   for(const mat of materials){
    mat.opacity=moving?1:(.69+.31*depth)*(1-.95*mask)*(1-smooth(y,.78,.96))
    mat.emissive.setRGB(1,.14,.006).multiplyScalar(smooth(y,.59,.91)*1.6)
   }
  })
  for(let i=0;i<points.count;i++){
   const p=(i*.38197+t*(.14+.013*(i%11)))%1
   points.setXYZ(i,((i*.754877)%1-.5)*w+.3*Math.sin(i+t*2+p*5),-8+p*(4+i%8),2)
  }
  points.needsUpdate=true
  renderer.render(scene,cam)
  grab.hover()
 })
}
