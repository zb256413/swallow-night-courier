import * as T from './three/three.module.min.js'
import {makeIsland} from './isle.mjs'
import {cloak,seal,mirror} from './craft.mjs'
import {cell,xy,zone,tile,next,spread,options} from './rules.mjs'
const TAU=Math.PI*2
const tmp=new T.Vector3(),pt=new T.Vector2()
const el=(k,params)=>Object.assign(document.createElement(k),params)
const offset=new T.Vector3(.168,1.25,1.18).normalize()
function spotTexture(){
 const c=el('canvas',{width:64,height:64}),a=c.getContext('2d')
 const g=a.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'#fff');g.addColorStop(.32,'rgba(255,255,255,.62)');g.addColorStop(.66,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)')
 a.fillStyle=g;a.fillRect(0,0,64,64)
 return new T.CanvasTexture(c)
}
function shortAngle(a,b){let t=(b-a+Math.PI)%TAU;return a- Math.PI+(t<0?t+TAU:t)}
export function buildView(node,reduce){
 const surface=node.querySelector('canvas'),overlay=node.querySelector('.marks')
 const pen=overlay.getContext('2d')
 let renderer=null,scene=new T.Scene(),mode='3D',cam=new T.OrthographicCamera(-8,8,7,-7,.1,120)
 const gl=surface.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:true})
 if(gl){
   renderer=new T.WebGLRenderer({canvas:surface,context:gl,alpha:true,antialias:true,powerPreference:'low-power'})
   renderer.outputColorSpace=T.SRGBColorSpace
   renderer.setClearColor(0,0)
   renderer.shadowMap.enabled=true
   renderer.shadowMap.type=T.PCFShadowMap
 }else mode='2D'
 let sizeX=0,sizeY=0,density=1,unit=48,ground,body,postmen=[],sentries=[],coins=[],m,s,previous=null,animStart=0,phase='walk',sel=-1,action,show=false,reduced=reduce
 const glowtex=spotTexture()
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.035)
 const shine=new T.SpriteMaterial({map:glowtex,depthWrite:false,blending:T.AdditiveBlending,color:0xff8418,opacity:.65})
 const shineFloor=new T.MeshBasicMaterial({map:glowtex,blending:T.AdditiveBlending,transparent:true,color:0xe48632,opacity:.68,depthWrite:false})
 const contact=new T.MeshBasicMaterial({map:glowtex,transparent:true,color:0x091927,depthWrite:false,opacity:.90})
 const disc=new T.PlaneGeometry(1,1)
 function drop(root,k){
   const sh=new T.Mesh(disc,contact);sh.rotation.x=-Math.PI/2;sh.position.set(.034,.048,.07);sh.scale.setScalar(k);root.add(sh)
 }
 const lit=new T.HemisphereLight(0xafd7ff,0x386077,1.77)
 const sun=new T.DirectionalLight(0xffdca4,2.72)
 const fill=new T.DirectionalLight(0x7cd4ff,.89)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,far:50,near:.5})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.016
 fill.position.set(3.5,2,-7)
 scene.add(lit,sun,sun.target,fill)
 const center=new T.Vector3()
 let prior=0,need=true,anim=0,inkMap,active=[]
 function mapTo(x,y,height=0){
   if(!renderer)return [sizeX*.5+(x-center.x)*unit,sizeY*.50+(y-center.z)*unit-height*.46*unit]
   tmp.set(x,height,y).project(cam)
   return [(tmp.x+1)*sizeX*.5,(1-tmp.y)*sizeY*.5]
 }
 function project(p,h=.035,dx=0,dy=0){
   const [x,y]=xy(m,p)
   return mapTo(x+dx,y+dy,h)
 }
 function position(ob,p,h=0){
   const [x,y]=xy(m,p);ob.position.set(x,h,y)
 }
 function remove(){
   if(!body)return
   body.traverse(o=>{if(o.isMesh&&o.geometry!==disc)o.geometry.dispose()})
   scene.remove(body)
 }
 const danger=new T.Group()
 scene.add(danger)
 const red=new T.MeshBasicMaterial({color:0xff5237,transparent:true,opacity:.61,depthWrite:false})
 const orange=new T.MeshBasicMaterial({color:0xffb642,transparent:true,opacity:.65,depthWrite:false})
 function setDanger(){
   if(!renderer)return
   danger.clear()
   for(const [p,who]of inkMap){
     const mark=new T.Mesh(disc,who.some(x=>x[0]==='T')?orange:red)
     mark.rotation.x=-Math.PI/2;position(mark,p,.066);mark.scale.setScalar(.916);danger.add(mark)
   }
 }
 function field(game){
   remove()
   m=game
   center.set((m.w-1)*.5,0,(m.h-1)*.5)
   cam.position.copy(center).addScaledVector(offset,37);cam.lookAt(center)
   cam.updateMatrixWorld()
   sun.target.position.copy(center);sun.position.copy(center).add(new T.Vector3(-5.6,9,3.27))
   postmen=[];sentries=[];coins=[]
   if(renderer){
     ground=makeIsland(m);body=ground.root;scene.add(body)
     for(const [x,y,z,r]of ground.lights){
       const o=new T.Sprite(shine)
       o.position.set(x,y,z);o.scale.set(r,r,1);body.add(o)
     }
     postmen.push(cloak(true))
     for(let i in m.guards)postmen.push(cloak(false,+i))
     for(let a of postmen){drop(a,1.05);body.add(a)}
     for(let o of m.mirrors){const sentry=mirror();position(sentry,o.p);sentries.push(sentry);body.add(sentry)}
     for(let p of m.seals){
        const stamp=seal();position(stamp,p,.065);drop(stamp,.91);coins.push(stamp);body.add(stamp)
        const halo=new T.Sprite(shine);halo.position.y=.65;halo.scale.setScalar(1.19);stamp.add(halo)
     }
     const halo=new T.Sprite(shine);position(halo,m.exit,.62);halo.scale.set(1.47,1,1);body.add(halo)
     for(let [x,y,z,a] of ground.lights){
        if(y>.76)continue
        const mark=new T.Mesh(disc,shineFloor)
        mark.rotation.x=-Math.PI*.5;mark.position.set(x,.036,z+.19);mark.scale.setScalar(1.84*a)
        body.add(mark)
     }
     body.traverse(o=>{
        if(!o.isMesh||o.geometry===disc||!o.material.isMeshStandardMaterial)return
        o.castShadow=o.receiveShadow=true
     })
   }
   previous=null;s=null;sel=-1;action=null;show=false
   fit()
 }
 function fit(){
   const r=node.getBoundingClientRect()
   if(!r.width||!r.height)return
   sizeX=Math.floor(r.width);sizeY=Math.floor(r.height)
   density=Math.min(1.75,devicePixelRatio||1)
   if(renderer){
     renderer.setPixelRatio(density);renderer.setSize(sizeX,sizeY,false)
     offset.set(...(sizeX/sizeY<1.18?[.142,1.82,1.15]:[.168,1.25,1.18])).normalize()
     cam.position.copy(center).addScaledVector(offset,37);cam.lookAt(center);cam.updateMatrixWorld()
     const horiz=offset.x/Math.hypot(offset.z,offset.x),along=Math.sqrt(1-horiz*horiz)
     const w=(m.w+.82)*along+(m.h+.85)*horiz
     const h=((m.w+.95)*horiz+(m.h+.98)*along)*offset.y+1.65
     unit=Math.min(sizeX/(w+.31),sizeY/(h+.32))
     cam.left=-sizeX/(2*unit);cam.right=-cam.left;cam.top=sizeY/(2*unit)+.08;cam.bottom=-sizeY/(2*unit)+.08
     cam.updateProjectionMatrix()
   }else unit=Math.min(sizeX/(m.w+.46),sizeY/(m.h+.55))
   overlay.width=Math.round(sizeX*density);overlay.height=Math.round(sizeY*density)
   pen.setTransform(density,0,0,density,0,0)
   need=true
   if(s)paint(performance.now())
 }
 function find(x,y){
   const r=node.getBoundingClientRect()
   const localX=x-r.left,localY=y-r.top
   if(!renderer)return cell(m,Math.round(center.x+(localX-sizeX*.5)/unit),Math.round(center.z+(localY-sizeY*.5)/unit))
   pt.set(2*localX/sizeX-1,1-2*localY/sizeY)
   ray.setFromCamera(pt,cam)
   if(!ray.ray.intersectPlane(plane,tmp))return -1
   return cell(m,Math.round(tmp.x),Math.round(tmp.z))
 }
 function update(world,modeName,target,preview,reveal=false,instant=false){
   if(!m)return
   if(s!==world){
     previous=instant?null:s
     s=world;inkMap=zone(m,s);setDanger()
     animStart=performance.now();anim=previous&&!reduced?208:0
     need=true
   }
   phase=modeName;sel=target;action=preview;show=reveal
   active=options(m,s).filter(a=>phase==='bird'?a[0]==='f':a[0]===(phase==='rush'?'d':'w'))
       .map(a=>a[0]==='f'?Number(a.slice(1)):phase==='rush'?next(m,next(m,s.p,+a[1]),+a[1]):next(m,s.p,+a[1]))
   if(renderer&&need)paint(performance.now())
   else marks(anim?Math.max(0,1-(performance.now()-animStart)/anim):0)
 }
 function paint(time){
   if(!s||!m||!sizeX)return
   const q=anim?Math.min(1,Math.max(0,(time-animStart)/anim)):1
   const u=q*q*(3-2*q)
   if(renderer){
     const run=reduced?0:time*.00214
     ground.low.visible=!s.gate
     for(let i=0;i<postmen.length;i++){
        const obj=postmen[i],g=i?s.guards[i-1]:s,f=i?g.dir:g.face
        let [x,z]=xy(m,g.p),angle=-Math.PI*f/2,h=.018
        if(previous&&u<1){
           const old=i?previous.guards[i-1]:previous
           const [ox,oz]=xy(m,old.p),a=-Math.PI/2*(i?old.dir:old.face)
           if(x!==ox||z!==oz)h+=.135*Math.sin(q*Math.PI)
           x=ox+(x-ox)*u;z=oz+(z-oz)*u
           angle=a+(shortAngle(a,angle)-a)*u
        }
        obj.position.set(x,h,z);obj.rotation.y=angle
        obj.scale.y=1+.015*Math.sin(run+i)
        if(!i)obj.children[2].rotation.z=.12*Math.sin(2*run)
     }
     for(let i=0;i<coins.length;i++){
        const ob=coins[i];ob.visible=!(s.mask&(1<<i))
        ob.children[1].position.y=.03*Math.sin(run+i)
        ob.children[1].rotation.y=.28*Math.sin(run+i)+.20
     }
     for(let i=0;i<sentries.length;i++)sentries[i].rotation.y=-Math.PI/2*(s.mirrors[i].dir-(previous&&u<1?1-u:0))
     renderer.render(scene,cam)
   }
   marks(1-u);prior=time;need=false
   if(q===1){anim=0;previous=null}
 }
 function poly(points,fill,stroke,width=1){
    pen.beginPath();points.forEach(([x,y],i)=>i===0?pen.moveTo(x,y):pen.lineTo(x,y));pen.closePath()
    if(fill){pen.fillStyle=fill;pen.fill()}
    if(stroke){pen.lineWidth=width;pen.strokeStyle=stroke;pen.stroke()}
 }
 function rect(p,r,fill,stroke=null,w=1){
    poly([[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,y])=>project(p,.033,x,y)),fill,stroke,w)
 }
 function oval(x,y,r,c,fill=true,width=1,aspect=1){
   pen.beginPath();pen.ellipse(x,y,r,r*aspect,0,0,TAU)
   if(fill){pen.fillStyle=c;pen.fill()}
   else{pen.lineWidth=width;pen.strokeStyle=c;pen.stroke()}
 }
 function tag(x,y,txt,cl,bg,large=false){
   const size=Math.max(10,Math.min(large?16:13,unit*(large?.28:.236)))
   pen.font='bold '+size+'px "Microsoft YaHei",system-ui,sans-serif';pen.textAlign='center';pen.textBaseline='middle'
   const w=pen.measureText(txt).width+size*.74
   x=Math.min(sizeX-w*.5-1,Math.max(w*.5+1,x));y=Math.max(size*.8,y)
   if(bg){pen.fillStyle=bg;pen.beginPath();pen.roundRect(x-w/2,y-size*.69,w,size*1.36,size*.29);pen.fill()}
   pen.fillStyle=cl;pen.fillText(txt,x,y+.15)
 }
 function cone(o,q,lamp=false){
   const d=o.dir,dx=[0,1,0,-1][d],dz=[-1,0,1,0][d]
   const qh=lamp?.86:.57
   const points=[[.665,0],[.36,.173],[.403,0],[.36,-.173]].map(([k,j])=>project(o.p,qh,k*dx-j*dz,k*dz+j*dx))
   poly(points,lamp?'#ffca62':'#fff3d2','#74402a',1.2)
   if(show||o.seek>=0||o.watch){
     const [x,y]=project(o.p,1.20)
     tag(x,y-.075*unit,show?(lamp?'T':'G')+q:o.watch?'查':'听','#fff2ca','#82372b')
   }
 }
 function flat(){
   for(let p=0;p<m.w*m.h;p++){
     const c=tile(m,p),[x,y]=project(p)
     const bg={'#':'#1d434a','~':'#1f5871','X':'#745240','=':'#95734b','h':'#146456',D:s.gate?'#a08c63':'#5f4342',P:'#ae8044',E:'#91503a',T:'#834627'}
     rect(p,.486,bg[c]||'#648281')
     const txt=({'#':'舍','~':'≈','X':'×','=':'响',h:'帘',D:s.gate?'开':'闸',P:s.mask&(1<<m.seals.indexOf(p))?'':'印',E:'门',T:'镜',b:'钮'})[c]
     if(txt)tag(x,y,txt,'#fff2cf')
   }
 }
 function marks(remain){
   if(!s)return
   const u=unit
   pen.clearRect(0,0,sizeX,sizeY)
   pen.lineJoin='round';pen.lineCap='round'
   if(!renderer)flat()
   const sound=action?.sound
   if(sound){
      const field=spread(m,sound.p,action.state.gate,sound.r)
      for(let p=0;p<field.length;p++)if(field[p]>=0)rect(p,.404,'#f4c95a25','#ffdd8aa8',.9)
   }
   for(const [p,who] of inkMap){
      const stand=tile(m,p)==='P'||p===m.exit
      const tint=who.some(k=>k[0]==='T')?'#ffb3339e':'#fb5b4096'
      const occupied=p===s.p||s.guards.some(o=>o.p===p)
      rect(p,.453,renderer||stand||occupied?null:tint,renderer?null:'#ffc18c94',1)
      if(stand||occupied)rect(p,.467,null,'#ff7350',2)
      const [x,y]=project(p,.06,.302,.31)
      if(!occupied&&!show)oval(x,y,Math.max(1.4,.042*u),'#ffe6bf')
      if(!occupied&&show&&sel===p)tag(x,y,who.join(' '),'#ffe2be','#812a2c')
   }
   for(let p of active){
      const [x,y]=project(p)
      if(phase==='bird'){oval(x,y,.079*u,'#ffdd8f',false,1.39,.84);continue}
      const dx=Math.sign(p%m.w-s.p%m.w),dy=Math.sign(Math.floor(p/m.w)-Math.floor(s.p/m.w))
      if(!s.guards.some(o=>o.p===p)){
        const coords=[[.137,0],[-.088,.139],[-.04,0],[-.088,-.139]]
        const off=tile(m,p)==='P'?.24:dy===-1?-.215:0
        poly(coords.map(([a,b])=>project(p,.088,(a-off)*dx-b*dy,(a-off)*dy+b*dx)),phase==='rush'?'#ffdd8f':'#fff9e9','#173431a1',1.08)
      }
   }
   if(action?.ok){
      const danger=action.bump||action.seen.length>0
      for(let i of (phase==='bird'&&sound?[sound.p]:action.path)){
        rect(i,.449,null,danger?'#ffb28a':'#ebffc4',2.3)
      }
      if(show)for(let g of action.state.guards){
        const [x,y]=project(g.p)
        oval(x,y,u*.155,'#ffeaac',false,1.8,.80)
      }
   }
   if(sel>=0&&sel<m.w*m.h)rect(sel,.485,null,'#fff6cf',1.5)
   if(!renderer){
     for(let g of s.guards){const [x,y]=project(g.p);oval(x,y,u*.308,'#112635');oval(x,y,u*.204,'#e8a057')}
     const [x,y]=project(s.p);oval(x,y,u*.34,'#f4c684');oval(x,y,u*.273,'#ba281b')
   }
   for(const [i,g]of s.guards.entries())cone(g,i+1)
   for(const [i,g]of s.mirrors.entries())cone(g,i+1,true)
   let [cx,cy]=project(s.p,1.30)
   if(remain&&previous){
      const [a,b]=project(previous.p,1.30)
      cx+=(a-cx)*remain;cy+=(b-cy)*remain
   }
   const rad=Math.max(3.7,u*.089)
   const [ox,oy]=project(s.p)
   if(!remain)oval(ox,oy,u*.403,'#ffe496',false,Math.min(2.6,u*.06),.735)
   cx-=u*.172
   poly([[cx-rad,cy-rad*.44],[cx+rad,cy-rad*.44],[cx,cy+rad*.75]],'#fff6b4','#a12d22',1.4)
   if(!remainingSeal()){
      const [x,y]=project(m.exit,1.39,0,-.14)
      tag(x,y,'出关','#14352d','#a5f1c6')
   }
   if(show){
     for(let i=0;i<m.seals.length;i++)if(!(s.mask&(1<<i))){const [x,y]=project(m.seals[i],1.18);tag(x,y,'驿印','#282b31','#ffdd8f')}
     for(let i=0;i<m.w*m.h;i++){
       const k=tile(m,i)
       if('bDE'.includes(k)&&i!==s.p&&!(k==='E'&&!remainingSeal())){
         const [x,y]=project(i,k==='E'?1.37:.65)
         tag(x,y,k==='E'?'水门':k==='b'?'铜钮':s.gate?'已开':'闸','#142b32','#f2d393')
       }
     }
   }
 }
 function remainingSeal(){return s.mask!==m.all}
 let loop=0
 function drawFrame(t){
    if(!document.hidden&&(need||anim||(!reduced&&t-prior>=100)))paint(t)
    if(!reduced||anim||need)loop=requestAnimationFrame(drawFrame)
    else loop=0
 }
 const resize=new ResizeObserver(()=>fit());resize.observe(node)
 function motion(slow){reduced=slow;if(!loop)loop=requestAnimationFrame(drawFrame)}
 return {field,find,mode,fit,project,motion,unit:()=>unit,
        update(...args){update(...args);if(!loop&&(!reduced||anim))loop=requestAnimationFrame(drawFrame)}}
}
