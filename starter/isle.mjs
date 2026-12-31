import * as T from './three/three.module.min.js'
import {Workshop,dice,shed,maple,lantern,portico,hues} from './craft.mjs'
import {tile,xy,cell} from './rules.mjs'

const PI=Math.PI
export function makeIsland(m){
 const root=new T.Group(),d=new Workshop(),b=new Workshop(),a=new Workshop(),gates=new Workshop(),lights=[]
 const random=dice(2097+m.id*79)
 const w=m.w,h=m.h,M=(w-1)/2,N=(h-1)/2
 const {ink,roof,wood,lacquer,bone,glint}=hues
 const teal=m.id%2?0x366766:roof
 const ocean=[0x0e3d53,0x0b4350,0x163952,0x133f4b][m.id]
 const stones=[[0x426977,0x446c77,0x4f7081,0x487685,0x527781],[0x94887b,0x8c8f86,0x9b8b7d,0x9a9082,0x95998b],
  [0x6c8795,0x869ba7,0x77929f,0x6d8893,0x7b8a96],[0x8d7972,0x967e73,0x8c8580,0x9d8d78,0x848782]][m.id]
 d.box(M,-.56,N,w+.59,.55,h+.62,0x172e3a)
 d.box(M,-.79,N,w+.42,.095,h+.45,0x974829)
 d.box(M,-.64,N,w+.72,.068,h+.72,0xe2aa5c)
 d.box(M,-.47,N,w+.7,.29,h+.72,0x29414a)
 d.box(M,-.29,N,w+.49,.184,h+.51,ocean)
 d.box(M,-.164,N,w-.012,.035,h-.012,ocean)
 // The raised bank holds small sheets of blue lacquer under the two bridges.
 for(let j of [-1,1]){
  for(let z of [N+j*(h/2+.18)]){
    d.box(M,-.207,z,w+.67,.264,.267,0x8c5f41)
    d.box(M,-.072,z,w+.7,.032,.105,0xe0ad61)
    d.box(M,-.067,z,w+.45,.044,.046,0x543636)
    for(let x=-.2;x<=w+.05;x+=1.1)d.box(x,-.059,z,.074,.037,.143,glint)
  }
  for(let x of [M+j*(w/2+.18)]){
    d.box(x,-.197,N,.258,.243,h+.61,0x885336)
    d.box(x,-.071,N,.113,.034,h+.66,0xe0a951)
    d.box(x,-.064,N,.046,.044,h+.44,0x4b3333)
  }
 }
 for(let i of [-1,1])for(let j of [-1,1]){
    const x=M+i*(w/2+.184),z=N+j*(h/2+.184)
    d.box(x,-.206,z,.41,.46,.41,0x3a4e58)
    d.box(x,.051,z,.375,.055,.375,glint)
    d.post(x,.131,z,.132,.137,ink,8,.72)
    d.post(x,.385,z,.057,.54,lacquer,8)
    d.post(x,.59,z,.088,.108,glint,8)
    lantern(d,b,x,.805,z,.145);lights.push([x,.805,z,1.24])
    d.post(x,1.022,z,.211,.119,roof,8,.33)
    d.ball(x,1.094,z,.056,.063,.056,glint)
    for(let k=1;k<=4;k++){
       d.box(x-i*.061*k,-.303,z+j*.216,.031*k,.065,.017,glint)
       d.box(x+i*.216,-.303,z-j*.061*k,.017,.065,.031*k,glint)
    }
 }
 const isSolid=(x,y)=>'X#'.includes(tile(m,cell(m,x,y)))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=cell(m,x,y),c=tile(m,p)
    const hue=stones[Math.floor(random()*stones.length)]
    if(c==='~'){
      d.box(x,-.158,y,.996,.032,.996,ocean)
      for(let k=0;k<13;k++){
        let v=x-.407+random()*.82,e=y-.45+random()*.90
        const material=[0x25556c,0x2b5867,0x338095,0x5fa5a3,0xa1c7bc][k%5]
        a.box(v,-.126,e,.061+random()*.135,.011,.011+random()*.018,material)
      }
      if(random()>.5){
         for(let i=0;i<4;i++){
           const q=x+random()*.34-.2,r=y+random()*.39-.2
           d.post(q,-.127+i*.005,r,.075+random()*.052,.015,i%2?0x326653:0x58935c,9)
           if(i===2)d.ball(q,-.055,r,.047,.068,.052,0xff8683)
         }
      }
      continue
    }
    if(c==='='){
       const left=tile(m,cell(m,x-1,y))==='~'
       for(let q of [-1,1]){
          const a=left?q*.397:0,z=left?0:q*.397
          for(let j of [-1,1]){
             const i=x+a+(left?0:.38*j),k=y+z+(left?.38*j:0)
             d.post(i,.119,k,.031,.256,wood,7)
             d.post(i,.254,k,.038,.035,glint,7)
          }
          d.box(x+a,.184,y+z,left?.036:.796,.042,left?.796:.036,lacquer)
       }
       for(let j=-2;j<=2;j++){
          d.box(x,-.041,y+j*.195,.991,.108,.181,j%2?0xbf8047:0xdd9c58)
          for(let i of [-1,1])a.box(x+i*.355,.026,y+j*.195,.04,.012,.034,0x77452c)
       }
       continue
    }
    d.box(x,-.148,y,.998,.232,.998,0x152e3c)
    d.box(x,-.057,y,.968,.109,.971,hue)
    d.box(x,-.016,y,.948,.043,.947,hue)
    const shift=.1+random()*.19
    for(let j of [-1,1]){
       d.box(x-.08*j,.008,y+j*.357,.158,.005,.012,0x4e6972)
       d.box(x+.33*j,.009,y+j*shift,.054,.005,.014,0x405d68)
    }
    for(let [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
       if(isSolid(x+i,y+j)){
         d.box(x+i*.445,.010,y+j*.445,j?.967:.094,.006,j?.096:.964,0x344956)
       }
    }
    if(c==='#'){
       if((x+y*3+m.id)%6===2||y===h-1&&x%3){
          d.box(x,.056,y,.86,.17,.83,0x35454d)
          d.box(x,.128,y,.779,.056,.725,0x506459)
          maple(d,x,y,x+31*y,(x+y)%2,.79)
       }else{
          const height=Math.max(.37,.796-.19*y/h+random()*.135)
          shed(d,b,x,y,height,random()>.44?teal:0x274453,(x+y)%2)
          if(y<h-1&&!isSolid(x,y+1))lights.push([x,height*.66,y+.458,.78])
       }
    }
    if(c==='X'){
       d.box(x,.08,y,.91,.19,.91,ink)
       d.box(x,.283,y,.786,.369,.779,0x634534)
       for(let j of [-1,1]){
          d.box(x+j*.258,.307,y,.06,.415,.804,0xdd9856)
          d.box(x,.322,y+j*.279,.806,.398,.061,0xe7b576)
       }
       d.box(x,.526,y,.83,.036,.818,0xaf714b)
       d.box(x,.565,y,.56,.042,.56,0x643d34,[0,.785,0])
       d.box(x,.589,y,.26,.039,.26,0xd6a45c,[0,.785,0])
       d.box(x,.626,y,.122,.046,.121,0x975c35)
    }
    if(c==='h'){
       d.box(x,.013,y,.884,.018,.86,0x226967)
       for(let j=-2;j<3;j++){
          const v=x+j*.187,off=random()*.096
          d.bar(v,.034,y-.337,v+off*.4,.393+off,y-.394,.026,0x277a5d)
          d.ball(v+.061,.334+off,y-.327,.139,.055,.072,0x79bf7c,[0,0,.51])
          d.ball(v-.045,.296+off,y-.344,.117,.045,.062,0x409660,[0,0,-.48])
       }
       for(let s of [-1,1])for(let j=-1;j<=1;j++){
          d.ball(x+.37*s,.122,y+j*.22,.094,.17,.156,0x3e9e76,[.51,0,-.27*s])
       }
       a.bar(x-.174,.04,y+.177,x+.111,.04,y-.102,.026,0x9aebbf)
       a.ball(x-.047,.04,y+.016,.143,.032,.064,0x8de4b1,[0,-.72,0])
       a.ball(x+.053,.04,y+.137,.119,.031,.057,0x8de4b1,[0,.51,0])
    }
    if(c==='S'){
       d.box(x,.015,y,.849,.025,.842,0x28565d)
       for(let s of [-1,1])for(let j of [-1,1]){
          a.box(x+s*.33,.03,y+j*.273,.032,.017,.159,0xe8b46a)
          a.box(x+s*.269,.03,y+j*.341,.151,.017,.03,0xe8b46a)
       }
    }
    if(c==='E'){
       d.box(x,.017,y,.967,.035,.933,0x365653)
       for(let j=-1;j<=1;j++)d.box(x,.041,y+j*.21,.601,.044,.162,0x9e6f4a)
       portico(d,b,x,y-.198)
       lights.push([x,.45,y,.82])
    }
    if(c==='P'){
       d.box(x,.027,y,.761,.041,.762,0x536265)
       for(let i of [-1,1])for(let j of [-1,1]){
          d.box(x+i*.314,.061,y+j*.246,.043,.037,.154,glint)
          d.box(x+i*.236,.061,y+j*.32,.174,.037,.04,glint)
       }
    }
    if(c==='D'){
       for(let j of [-1,1]){
          d.box(x,.31,y+.429*j,.149,.58,.111,ink)
          d.box(x,.619,y+.429*j,.155,.117,.155,glint)
       }
       for(let j=-2;j<=2;j++)gates.post(x,.289,y+j*.153,.038,.576,0xc0a170,8)
       gates.box(x,.549,y,.097,.098,.864,lacquer)
       gates.box(x,.367,y,.189,.225,.225,glint,[.785,0,0])
    }
    if(c==='b'){
       d.post(x,.049,y,.35,.069,0x2c4346,8)
       d.post(x,.11,y,.298,.066,0xc29c5d,8)
       d.post(x,.158,y,.216,.096,0x806649,8)
       a.box(x,.218,y,.235,.044,.235,0xffb756,[0,.785,0])
    }
 }
 // A moored sampan settles in a stretch of water between two walkways.
 for(let p=0;p<m.w*m.h;p++){
    const [x,z]=xy(m,p)
    if(tile(m,p)!=='~'||tile(m,p+m.w)!=='~'||tile(m,p-m.w)!=='~'||z<2||z>h-2)continue
    d.ball(x,-.017,z,.252,.133,.716,0xa94d2a,null,true)
    d.box(x,.036,z,.363,.053,.93,0xd78b48)
    for(let q of [-1,1]){
       d.bar(x+.184*q,.095,z-.411,x+.187*q,.095,z+.37,.035,0x7a3d2f)
       d.bar(x+.187*q,.095,z+.37,x,.175,z+.682,.032,glint)
       d.bar(x+.187*q,.095,z-.411,x,.155,z-.685,.033,glint)
    }
    for(let i=-1;i<=1;i++){
       d.ball(x,.09,z+.093*i-.112,.223,.201,.11,i?0x3b4850:0x293c49)
    }
    d.bar(x+.155,.09,z+.314,x+.177,.52,z+.351,.014,glint)
    lantern(d,b,x+.121,.443,z+.36,.076);lights.push([x+.121,.443,z+.36,.71])
    d.bar(x+.375,.07,z-.51,x-.29,.33,z+.165,.017,0x965b35)
    break
 }
 for(const j of [-1,1]){
    for(let k=1;k<Math.floor(h/3);k++){
       const x=M+j*(w/2+.123),z=1.17+2.88*(k-1)
       d.box(x,.022,z,.259,.22,.326,0x764331)
       d.box(x,.151,z,.31,.053,.344,glint)
       d.post(x,.31,z,.046,.34,0x96533a)
       d.post(x,.419,z,.075,.081,glint)
    }
    for(let k=0;k<Math.ceil(w/2);k++){
       const x=.6+k*1.77,z=N+j*(h/2+.364)
       if(x>=w)break
       d.box(x,-.42,z,1.57,.194,.04,ink)
       d.box(x,-.425,z+j*.024,1.36,.009,.029,0xc48940)
       d.box(x,-.42,z+j*.047,.136,.136,.053,glint,[0,0,.785])
       d.box(x,-.42,z+j*.061,.076,.076,.05,0x583633,[0,0,.785])
    }
 }
 const low=gates.done()
 root.add(d.done(),a.done(true),b.done(true),low)
 return {root,lights,low}
}
