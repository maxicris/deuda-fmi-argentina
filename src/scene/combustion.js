import * as T from 'three'

// A fixed, uneven boundary. Only the light flickers when the pointer rests.
const edgeGLSL=`
float cut(float y,float b){
 float rag=.019*sin(y*12.)+.009*sin(y*34.)+.005*sin(y*84.)+.003*sin(y*173.);
 return b+rag*min(1.,min(b,1.-b)*20.);
}`
export function ignite(note,source){
 const progress={value:0},clock={value:0},direction={value:1}
 for(const mat of note.materials){
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{progress,clock,direction})
   shader.vertexShader='varying vec2 paper;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    paper=position.xy;
   `)
   shader.fragmentShader='uniform float progress,clock,direction; varying vec2 paper;\n'+edgeGLSL+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(progress>0.){
     float edge=.5+paper.x*direction/3.-cut(paper.y,progress);
     if(edge<0.) discard;
     float flicker=.74+.19*sin(19.*clock+paper.y*24.)+.07*sin(37.*clock-paper.y*73.);
     float grain=fract(sin(dot(floor(paper*120.),vec2(12.9898,78.233)))*43758.54);
     float d=edge+grain*.007;
     outgoingLight*=.025+.975*smoothstep(.017,.084,d);
     outgoingLight+=vec3(1.,.115,.004)*flicker*exp(-d*49.)*1.9;
     outgoingLight+=vec3(5.,1.75,.16)*flicker*(1.-smoothstep(.003,.015,d));
    }
    #include <opaque_fragment>
   `)
  }
  mat.needsUpdate=true
 }
 const energy={value:0},lean={value:0}
 const uniforms={time:clock,aspect:{value:.48},energy,lean}
 // Overlapping, camera-facing tongues rooted along the cut, even on the reverse.
 const geo=new T.PlaneGeometry(1,1)
 const fire=new T.InstancedMesh(geo,new T.ShaderMaterial({
  uniforms,transparent:true,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 v;varying float seed;
  void main(){v=uv;seed=float(gl_InstanceID);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:'varying float seed;uniform float energy,lean;\n'+source
   .replace('v.x*aspect*10.', 'v.x*aspect*10.+seed*7.3')
   .replace('float t=time*1.65;', 'float t=time*(2.2+.07*seed);')
   .replace('gl_FragColor=vec4(col,a*',`
    float core=abs(v.x-.5+lean*y+.14*(h-.5)+.1*y*sin(t*3.+seed));
    float taper=1.-smoothstep(.025,.44,core+y*.28);
    float fade=smoothstep(0.,.13,y)*(.62+.38*energy);
    gl_FragColor=vec4(col,taper*fade*a*`)
 }),9)
 fire.renderOrder=130;fire.frustumCulled=false
 note.m.parent.add(fire)
 const pose=new T.Object3D()
 note.effect=(b,dt,dx)=>{
  const delta=Math.max(0,b-progress.value)
  energy.value=Math.min(1,energy.value*Math.exp(-dt*5)+delta*9)
  lean.value=T.MathUtils.clamp(lean.value*Math.exp(-dt*9)+dx*.008,-.47,.47)
  progress.value=b;direction.value=note.side;clock.value+=dt
  fire.visible=b>0&&b<1
  if(!fire.visible)return
  const m=note.m,s=m.scale.x
  for(let i=0;i<9;i++){
   const y=(i-4)*.15
   const rag=.019*Math.sin(y*12)+.009*Math.sin(y*34)+.005*Math.sin(y*84)+.003*Math.sin(y*173)
   const x=3*(b-.5+rag*Math.min(1,b*20,(1-b)*20))*note.side
   const height=s*(.64+energy.value*1.52)*(.95+.18*Math.sin(clock.value*12+i*4)+.15*Math.sin(i*19))
   pose.position.set(x,y,0).multiplyScalar(s).applyQuaternion(m.quaternion).add(m.position)
   pose.position.y+=height*.39
   pose.scale.set(s*(.53+energy.value*.58),height,1)
   pose.updateMatrix()
   fire.setMatrixAt(i,pose.matrix)
  }
  fire.instanceMatrix.needsUpdate=true
 }
}

// Shared pool lets the last sparks fade after the note has disappeared.
export function debris(scene){
 const count=300,geo=new T.BufferGeometry()
 const attr=(key,size)=>{
  const a=new T.BufferAttribute(new Float32Array(count*size),size)
  geo.setAttribute(key,a);return a
 }
 const p=attr('position',3),life=attr('life',1),type=attr('kind',1)
 const particles=new T.Points(geo,new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  vertexShader:`attribute float life,kind; varying float l,k;
  void main(){l=life;k=kind;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_PointSize=(3.+kind*4.)*sqrt(max(0.,life));}`,
  fragmentShader:`varying float l,k;
  void main(){
   vec2 xy=gl_PointCoord-.5;
   if(l<=0.||length(xy)>.49)discard;
   vec3 c=mix(vec3(1.,.18,.01),vec3(1.,.94,.38),l);
   if(k>.78)c=mix(vec3(.12,.07,.05),c,smoothstep(.65,1.,l));
   gl_FragColor=vec4(c,smoothstep(0.,.32,l)*(1.-smoothstep(.14,.5,length(xy))));
  }`
 }))
 particles.frustumCulled=false;particles.renderOrder=132;scene.add(particles)
 const pool=Array.from({length:count},()=>new T.Vector3())
 let next=0
 return {
  emit(n,from,to){
   const total=to>=1?42:Math.ceil((to-from)*85)
   for(let i=0;i<total;i++){
    const j=next++%count,m=n.m,r=Math.random()
    pool[j].set((from+(to-from)*Math.random()-.5)*3*n.side,(Math.random()-.5)*1.27,0)
     .multiplyScalar(m.scale.x).applyQuaternion(m.quaternion).add(m.position)
    p.setXYZ(j,...pool[j].toArray())
    type.setX(j,r);life.setX(j,1)
    pool[j].set((Math.random()-.5)*2.4,.6+Math.random()*2.5,0)
   }
  },
  step(dt){
   let active=false
   for(let i=0;i<count;i++){
    const l=life.getX(i)
    if(l<=0)continue
    active=true
    const v=pool[i]
    v.y+=dt*(type.getX(i)>.78?-5:1.6)
    p.setXY(i,p.getX(i)+(v.x+Math.sin(i+l*7)*.4)*dt,p.getY(i)+v.y*dt)
    life.setX(i,Math.max(0,l-dt*(1.2+.5*Math.sin(i))))
   }
   particles.visible=active
   if(active)p.needsUpdate=type.needsUpdate=life.needsUpdate=true
   return active
  }
 }
}
