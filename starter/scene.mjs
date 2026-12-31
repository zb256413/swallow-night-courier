import * as T from './three/three.module.min.js'
import {makeIsland} from './isle.mjs'
import {cloak,mirror,seal} from './craft.mjs'
import {towns} from './towns.mjs'
import {xy,initial} from './rules.mjs'
const $=key=>document.querySelector(key)
const canvas=$('canvas'),scene=new T.Scene()
const cam=new T.OrthographicCamera(-8,8,7,-7,.1,120)
const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
const renderer=context?new T.WebGLRenderer({context,canvas,alpha:true,antialias:true}):null
const light=new T.DirectionalLight(0xffe6bf,2.2)
light.position.set(-4,11,3)
scene.add(light,new T.HemisphereLight(0xb8e1ff,0x637985,1.8))
let map,root
function show(){
 if(!renderer){
   canvas.hidden=true;canvas.style.display='none'
   $('pre').hidden=false;$('pre').textContent=map.grid.map(row=>row.split('').join(' ')).join('\n')
   return
 }
 const w=canvas.clientWidth,h=canvas.clientHeight
 const r=w/h,side=Math.max((map.w+2.1)/r,(map.h+1.6)*.85)*(r>1.3?.578:.535)
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(w,h,false)
 Object.assign(cam,{top:side,bottom:-side,left:-r*side,right:r*side})
 const center=new T.Vector3((map.w-1)/2,0,(map.h-1)/2)
 cam.position.copy(center).add(new T.Vector3(2.4,25,17));cam.lookAt(center)
 cam.updateProjectionMatrix()
 renderer.render(scene,cam)
}
function select(m){
 map=m
 const state=initial(m)
 for(const node of $('nav').children)node.setAttribute('aria-pressed',String(Number(node.value)===m.id))
 $('#meta').textContent=m.w+' × '+m.h+' 格　·　'+m.limit+' 拍　·　'+m.guards.length+' 名巡卫'
 if(renderer){
   if(root){
     scene.remove(root)
     root.traverse(node=>{if(node.isMesh)node.geometry.dispose()})
   }
   root=makeIsland(m).root
   scene.add(root)
   const add=(object,p,d=0)=>{
     const [x,z]=xy(m,p)
     object.position.set(x,.04,z);object.rotation.y=-Math.PI*.5*d
     root.add(object)
   }
   add(cloak(true),state.p,1)
   m.guards.forEach((g,i)=>add(cloak(false,i),m.routes[i][0],g.dir))
   m.mirrors.forEach(v=>add(mirror(),v.p,v.dir))
   m.seals.forEach(p=>add(seal(),p))
 }
 show()
}
for(const m of towns){
 const button=document.createElement('button')
 button.value=m.id;button.textContent=m.name
 button.onclick=()=>select(m)
 $('nav').append(button)
}
window.addEventListener('resize',show)
select(towns[0])
document.body.dataset.ready='1'
