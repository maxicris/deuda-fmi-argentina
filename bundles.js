import * as T from 'three'

export function createBundles(scene,front){
 const paper=document.createElement('canvas')
 paper.width=512;paper.height=128
 const c=paper.getContext('2d')
 for(let i=0;i<128;i++){
  c.fillStyle='hsl(42 27% '+(38+Math.random()*48)+'%)'
  c.fillRect(0,i,512,1)
 }
 const edges=new T.CanvasTexture(paper)
 edges.colorSpace=T.SRGBColorSpace
 const material=props=>new T.MeshStandardMaterial({transparent:true,roughness:.92,...props})
 const edge=material({map:edges}),face=material({map:front})
 const strap=material({color:0xffe8ad}),stripe=material({color:0xaf6028})
 const box=new T.BoxGeometry(3,.27,9/7)
 const band=new T.BoxGeometry(.44,.282,1.30)
 const trim=new T.BoxGeometry(.036,.286,1.306)
 const sides=[edge,edge,face,edge,edge,edge]
 function pile(n,angle){
  const stack=new T.Group()
  stack.rotation.x=.58
  for(let j=0;j<n;j++){
   const roll=new T.Group()
   roll.position.set(.09*Math.cos(5*j),-.285*j,0)
   roll.rotation.y=angle+.17*Math.sin(4*j)
   for(const [geometry,mat,x] of [[box,sides,0],[band,strap,.32],[trim,stripe,.16],[trim,stripe,.48]]){
    const mesh=new T.Mesh(geometry,mat)
    mesh.position.x=x
    mesh.renderOrder=110
    roll.add(mesh)
   }
   stack.add(roll)
  }
  scene.add(stack)
  return stack
 }
 const stacks=[pile(6,-.36),pile(4,.29),pile(3,-.14),pile(5,.36),pile(5,-.28),pile(3,.19)]
 return {
  layout(w){
   const narrow=w<17||innerWidth<760
   const scale=Math.min(1.56,w/(narrow?8.5:17))
   stacks.forEach((s,i)=>{
    const side=i<3?-1:1,k=i%3
    s.visible=!narrow||k!==2
    const offset=narrow?[.398,.206]:[.445,.315,.425]
    const height=narrow?[3.42,2.85]:[2.86,1.88,1.04]
    s.scale.setScalar(scale)
    s.position.set(side*w*offset[k],-8+height[k]+.22*Math.cos(i*3),9+k*4)
   })
  },
  update(t){
   const glow=.19+.06*Math.sin(6*t)+.03*Math.sin(13*t)
   for(const mat of [face,edge,strap,stripe])mat.emissive.setRGB(glow,.18*glow,.012*glow)
  }
 }
}
