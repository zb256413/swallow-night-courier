// Small vertex-colour models. Everything is made from measurements in this module.
import * as T from './three/three.module.min.js'
const P=Math.PI,D=2*P,corner=new T.Vector3(),normal=new T.Vector3()
const mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:false,roughness:.86,metalness:.035,side:T.DoubleSide})
const candy=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const ico=new T.IcosahedronGeometry(1,0)
const sphere=new T.IcosahedronGeometry(1,1)
const cube=new T.BoxGeometry(1,1,1)
const unitUp=new T.Vector3(0,1,0)
const rot=new T.Quaternion()
const cache=new Map()
function lathe(r,k){
 const n=r+'_'+k
 if(!cache.has(n))cache.set(n,new T.CylinderGeometry(r,1,1,k,1,false))
 return cache.get(n)
}
export class Workshop {
 constructor(){this.v=[];this.n=[];this.c=[]}
 put(geo,x,y,z,w,h,d,color,angle=null){
   const a=geo.attributes.position,b=geo.attributes.normal
   const r=geo.index?.array, len=r?r.length:a.count,t=new T.Color(color)
   let q=null
   if(angle!=null)q=angle.isQuaternion?angle:rot.setFromEuler(new T.Euler(...angle))
   for(let i=0;i<len;i++){
      const j=r?r[i]:i
      corner.set(a.getX(j)*w,a.getY(j)*h,a.getZ(j)*d)
      normal.set(b.getX(j)/w,b.getY(j)/h,b.getZ(j)/d).normalize()
      if(q){corner.applyQuaternion(q);normal.applyQuaternion(q)}
      this.v.push(corner.x+x,corner.y+y,corner.z+z)
      this.n.push(normal.x,normal.y,normal.z)
      this.c.push(t.r,t.g,t.b)
   }
   return this
 }
 box(x,y,z,w,h,d,color,tilt){return this.put(cube,x,y,z,w,h,d,color,tilt)}
 ball(x,y,z,w,h,d,color,tilt,hi=false){return this.put(hi?sphere:ico,x,y,z,w,h,d,color,tilt)}
 post(x,y,z,r,h,color,k=10,ratio=1,tilt){return this.put(lathe(ratio,k),x,y,z,r,h,r,color,tilt)}
 bar(x,y,z,x1,y1,z1,r,color,k=6,s=1){
   const path=new T.Vector3(x1-x,y1-y,z1-z)
   const length=path.length()
   if(length<.00001)return this
   const q=new T.Quaternion().setFromUnitVectors(unitUp,path.normalize())
   return this.post((x+x1)/2,(y+y1)/2,(z+z1)/2,r,length,color,k,s,q)
 }
 triangle(a,b,c,t){
   const n=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).cross(new T.Vector3().subVectors(new T.Vector3(...c),new T.Vector3(...a))).normalize()
   const color=new T.Color(t)
   for(const p of [a,b,c]){this.v.push(...p);this.n.push(n.x,n.y,n.z);this.c.push(color.r,color.g,color.b)}
 }
 done(unlit=false){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.v,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
   g.computeBoundingSphere()
   return new T.Mesh(g,unlit?candy:mat)
 }
}
export function dice(seed){let s=seed>>>0;return ()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296}}
export const hues={lacquer:0xab4536,wood:0x9b452d,ink:0x16323d,roof:0x275366,stone:0x668587,glint:0xe5aa54,bone:0xffdea0}
const {lacquer,wood,ink,roof,stone,glint,bone}=hues
export function shed(a,b,x,z,tall,c,drift=0){
 const y=tall,w=.83
 a.box(x,.11,z,.91,.23,.92,0x374f58)
 a.box(x,y/2+.095,z,w,y,w,0xc99063)
 const posts=drift?0x71302b:0x783726
 for(let i of [-1,1]){
   for(let j of [-1,1]){
      a.post(x+i*.385,y/2+.12,z+j*.396,.046,y+.12,posts,8)
      a.post(x+i*.385,.24,z+j*.396,.052,.047,glint,8)
   }
   a.box(x+i*.415,y*.55+.11,z,.026,y*.62,.59,posts)
   a.box(x,y*.55+.11,z+i*.415,.59,y*.62,.026,posts)
   for(let k=-1;k<2;k++){
      b.box(x+i*.431,y*.55+.11,z+k*.18,.015,y*.46,.145,drift?0xffb348:0xffd482)
      b.box(x+k*.18,y*.55+.11,z+i*.431,.145,y*.46,.015,drift?0xffb348:0xffd482)
   }
   a.box(x,y*.50+.1,z+i*.445,.66,.017,.018,posts)
   a.box(x+i*.445,y*.50+.1,z,.018,.017,.66,posts)
 }
 eaves(a,x,y+.145,z,1.04,c)
}
export function eaves(a,x,y,z,w,c=roof){
 const slates=c===roof?0x3f6875:0x38605f
 a.box(x,y,z,w*.94,.064,w*.97,0x652c27)
 for(let k of [-1,1]){
   const roll=-k*.42
   a.box(x+k*w*.236,y+.131,z,w*.55,.062,w*1.005,c,[0,0,roll])
   a.box(x+k*w*.49,y+.055,z,w*.096,.049,w*1.022,slates,[0,0,k*.20])
   for(let j=-4;j<=4;j++){
      const u=z+j*w*.111
      a.bar(x,y+.264,u,x+k*w*.44,y+.055,u,.024,slates,6)
      a.bar(x+k*w*.44,y+.055,u,x+k*w*.52,y+.078,u,.024,slates,6)
   }
   for(let j of [-1,1]){
      const r=z+j*w*.496
      a.bar(x,y+.222,r,x+k*w*.41,y+.034,r,.022,0xdeb878)
      a.bar(x+k*w*.41,y+.034,r,x+k*w*.551,y+.126,r,.028,0xdeb878,6,.47)
   }
   a.bar(x,y+.26,z+k*w*.32,x,y+.38,z+k*w*.535,.038,slates,8,.75)
   a.ball(x,y+.386,z+k*w*.537,.054,.064,.054,glint)
 }
 a.bar(x,y+.266,z-w*.46,x,y+.266,z+w*.46,.046,slates,8)
}
export function maple(a,x,z,seed,kind=0,h=1){
 const rand=dice(456+seed*231)
 const col=kind?[0xc43539,0xef6437,0xff8c48,0xffb74b]:[0x0e6964,0x138679,0x28a674,0x75bd68]
 a.bar(x,0,z,x-.08,.61*h,z,.078,0x573527,7,.65)
 const tilt=rand()*D
 for(let i=0;i<5;i++){
    const q=i*D/5+tilt,f=i===0?.026:.155
    const X=x-.06+Math.cos(q)*f,Z=z+Math.sin(q)*f,Y=(i?.54+.26*rand():.94)*h
    a.bar(x-.06,.34*h,z,X,Y,Z,.033,0x744835,7,.4)
    a.ball(X,Y,Z,.23,.193,.22,col[0],[rand(),rand(),rand()],true)
    for(let j=0;j<5;j++){
       const u=q+j*D/5
       a.ball(X+.131*Math.cos(u),Y+.115+rand()*.12,Z+.121*Math.sin(u),.146,.128,.15,col[1+Math.floor(rand()*3)],[rand(),rand(),rand()])
    }
 }
}
export function lantern(a,b,x,y,z,r=.091){
 a.post(x,y,z,r*.89,r*2.1,0x6c3830,10)
 b.ball(x,y,z,r*1.03,r*1.31,r*1.03,0xff8653,null,true)
 for(let j of [-1,1]){
    a.post(x,y+j*r*.96,z,r*.77,r*.23,glint)
    b.post(x,y+j*r*.47,z,r*.96,r*.098,0xffcf84)
 }
 a.post(x,y-r*1.49,z,r*.16,r*.72,lacquer)
}
export function portico(a,b,x,z){
 for(let s of [-1,1]){
   a.box(x+.348*s,.45,z,.09,.84,.095,lacquer)
   a.box(x+.348*s,.137,z,.17,.27,.184,ink)
   a.box(x+.348*s,.29,z,.142,.061,.142,glint)
   a.box(x+.348*s,.566,z,.14,.045,.135,glint)
   lantern(a,b,x+.35*s,.52,z+.152,.071)
 }
 a.box(x,.85,z,.98,.09,.14,0xa64831)
 a.box(x,.70,z,.97,.058,.112,0xa64831)
 a.box(x,.76,z+.016,.242,.24,.124,glint)
 a.box(x,.76,z+.078,.19,.194,.024,ink)
 b.box(x,.76,z+.098,.113,.113,.017,0xffdc87,[0,0,Math.PI/4])
 a.box(x,.938,z,.838,.098,.218,ink)
 for(let i of [-1,1]){
    a.bar(x,.984,z,x+.364*i,1.001,z,.038,glint)
    a.bar(x+.354*i,.966,z,x+.523*i,1.057,z,.068,ink)
 }
}
export function cloak(hero=false,id=0){
 const a=new Workshop(),b=new Workshop()
 const cloth=hero?0xdf3c2b:0x235572,light=hero?0xff7349:0x437f91,dark=hero?0x9c2532:0x192d42
 const ink=0x152837
 for(let z of [-1,1]){
    a.ball(.125*z,.124,.012,.089,.155,.084,0x302739)
    a.ball(.125*z,.057,-.046,.099,.069,.151,ink,null,true)
    a.ball(.125*z,.187,.013,.084,.039,.088,0xdda057)
 }
 a.post(0,.297,0,.235,.241,dark,12,.64)
 a.post(0,.213,0,.245,.065,cloth,12,.91)
 a.post(0,.348,0,.203,.34,cloth,12,.87)
 a.post(0,.333,0,.218,.053,ink,14,.96)
 a.box(0,.339,-.208,.115,.07,.034,glint)
 a.ball(0,.565,0,.231,.242,.233,hero?0xffb36a:ink,null,true)
 for(const s of [-1,1]){
    a.bar(.17*s,.454,0,.256*s,.31,-.087,.084,light,10,.88)
    a.ball(.26*s,.286,-.092,.065,.081,.074,hero?0x5c3038:ink)
 }
 a.ball(0,.649,-.082,.184,.16,.179,ink,null,true)
 if(hero){
    a.ball(0,.686,.045,.279,.282,.27,cloth,null,true)
    a.ball(0,.676,-.11,.201,.183,.158,0xffb26b,null,true)
    a.ball(0,.65,-.181,.195,.122,.129,0x492734,null,true)
    b.box(0,.663,-.301,.156,.024,.025,0xffd693)
    a.post(.035,.909,.074,.065,.111,0x712539,8)
    a.ball(.043,.955,.103,.115,.114,.122,dark,null,true)
    a.bar(-.111,.894,.09,.111,.934,.077,.023,bone)
    a.post(0,.504,0,.241,.108,0xffcc75,12,.92)
    a.box(0,.356,.201,.303,.27,.154,0x6a452c,[.1,0,-.09])
    a.box(0,.401,.25,.284,.155,.104,0xf2bd76,[.1,0,-.09])
    a.box(0,.385,.316,.069,.077,.028,0xc12236,[0,0,.75])
    a.bar(-.207,.47,.196,.207,.47,.196,.067,0xe8ba72,10)
    a.bar(-.235,.47,.196,-.202,.47,.196,.072,0x70452b,10)
    a.bar(.235,.47,.196,.202,.47,.196,.072,0x70452b,10)
 }else{
    a.post(0,.53,0,.239,.077,0x102f43)
    a.post(0,.73,.012,.333,.075,dark,14,.92)
    a.post(0,.781,.012,.349,.147,0x39758a,14,.31)
    a.post(0,.72,.012,.35,.021,glint,14)
    a.post(0,.875,0,.068,.123,glint,10,.55)
    a.ball(0,.902,0,.048,.06,.048,0xd05531)
    b.box(0,.644,-.244,.176,.023,.028,0xffb554)
    a.bar(.239,.284,-.079,.308,.427,-.253,.017,glint)
    lantern(a,b,.309,.347,-.299,.089)
    for(let k=0;k<=id;k++){
      const x=(k-id/2)*.08
      b.ball(x,.842,.099,.021,.025,.022,0xffdc79)
    }
 }
 const group=new T.Group()
 group.add(a.done(),b.done(true))
 if(hero){
   const scarf=new Workshop()
   scarf.bar(-.002,.536,.188,-.17,.49,.38,.052,0xffdc83)
   scarf.bar(-.17,.49,.38,-.099,.39,.53,.045,0xf9843e,6,.48)
   scarf.bar(.027,.531,.194,.033,.458,.493,.045,0xff703b,5,.59)
   const ob=scarf.done();ob.name='Knot';group.add(ob)
 }
 return group
}
export function mirror(){
 const a=new Workshop(),b=new Workshop()
 a.post(0,.115,0,.32,.23,0x373d44,8,.84)
 a.post(0,.231,0,.247,.047,glint,8,.83)
 a.post(0,.441,0,.13,.389,0x964f36,8,.78)
 a.post(0,.595,0,.238,.104,0x293845,8)
 a.ball(0,.771,0,.27,.26,.24,glint,null,true)
 a.post(0,.978,0,.304,.187,0x3d6477,10,.32)
 b.post(0,.766,-.205,.165,.051,0xff9143,12,1,[P/2,0,0])
 b.box(0,.821,0,.046,.17,.699,0xff9442)
 return new T.Group().add(a.done(),b.done(true))
}
export function seal(){
 const a=new Workshop(),b=new Workshop()
 a.post(0,.12,0,.219,.056,glint,8)
 a.post(0,.078,0,.208,.097,ink,8)
 a.box(0,.222,0,.354,.172,.249,bone)
 a.box(.036,.212,0,.081,.192,.271,lacquer)
 a.box(.037,.322,0,.115,.024,.115,0xd44729,[0,.785,0])
 const stamp=b
 for(let i of [-1,1])for(let j of [-1,1])stamp.bar(i*.148,.647,0,0,.647+j*.17,0,.022,0xffdb76)
 stamp.box(0,.648,0,.129,.129,.1,0xffbd40,[0,0,P/4])
 const obj=new T.Group().add(a.done(),b.done(true))
 obj.children[1].name='Floating'
 return obj
}
