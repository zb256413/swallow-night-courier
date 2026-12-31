// One intentional action = one beat. No DOM, renderer, timers, hidden random draws or network.
import {dirs} from './towns.mjs'
export function xy(m,p){return [p%m.w,Math.floor(p/m.w)]}
export function cell(m,x,y){return x<0||y<0||x>=m.w||y>=m.h?-1:y*m.w+x}
export function tile(m,p){return p<0||p>=m.w*m.h?'!':m.grid[Math.floor(p/m.w)][p%m.w]}
export const lengthTo=(m,a,b)=>Math.abs(a%m.w-b%m.w)+Math.abs(Math.floor(a/m.w)-Math.floor(b/m.w))
export function next(m,p,d){
 if(!Number.isInteger(d)||d<0||d>3)return -1
 const [x,y]=xy(m,p);return cell(m,x+dirs[d][0],y+dirs[d][1])
}
export function open(m,p,gate){
 const t=tile(m,p)
 return t==='D'?gate:!'#X~T!'.includes(t)
}
export function screen(m,p,gate){
 const t=tile(m,p)
 return t==='D'?!gate:'#XT!'.includes(t)
}
// Supercover: exact integer comparisons, including both side cells at each vertex crossing.
export function ray(m,a,b,gate){
 if(a<0||b<0||a>=m.w*m.h||b>=m.w*m.h)return false
 let [x,y]=xy(m,a)
 const [u,v]=xy(m,b)
 const dx=Math.abs(u-x),dy=Math.abs(v-y),sx=Math.sign(u-x),sy=Math.sign(v-y)
 let i=0,j=0
 while(i<dx||j<dy){
    const h=(2*i+1)*dy-(2*j+1)*dx
    if(h===0 && (screen(m,cell(m,x+sx,y),gate)||screen(m,cell(m,x,y+sy),gate)))return false
    if(h<=0){x+=sx;i++}
    if(h>=0){y+=sy;j++}
    if(screen(m,cell(m,x,y),gate))return false
 }
 return true
}
export function watches(m,o,p,gate,range=3){
 const [x,y]=xy(m,o.p),[a,b]=xy(m,p),[vx,vy]=dirs[o.dir]
 const f=(a-x)*vx+(b-y)*vy
 if(f<1||f>range||Math.abs((a-x)*vy-(b-y)*vx)>f)return false
 if(tile(m,p)==='h'&&Math.abs(x-a)+Math.abs(y-b)>1)return false
 return ray(m,o.p,p,gate)
}
export function eyes(m,s,p){
 const seen=[]
 for(let i=0;i<s.guards.length;i++)if(watches(m,s.guards[i],p,s.gate))seen.push('G'+(i+1))
 for(let i=0;i<s.mirrors.length;i++)if(watches(m,s.mirrors[i],p,s.gate,4))seen.push('T'+(i+1))
 return seen
}
export function zone(m,s){
 const map=new Map()
 for(let p=0;p<m.w*m.h;p++)if(open(m,p,s.gate)){
    const tagged=eyes(m,s,p)
    if(tagged.length)map.set(p,tagged)
 }
 return map
}
// Flood from the sound, along the walkable grid. A sight line is never used to test hearing.
export function spread(m,target,gate,budget=Infinity){
 const d=new Int16Array(m.w*m.h).fill(-1)
 if(!open(m,target,gate))return d
 d[target]=0
 const q=[target]
 for(let i=0;i<q.length;i++){
   const v=q[i]
   if(d[v]>=budget)continue
   for(let k=0;k<4;k++){
     const z=next(m,v,k)
     if(z>=0&&d[z]===-1&&open(m,z,gate)){d[z]=d[v]+1;q.push(z)}
   }
 }
 return d
}
export const start=m=>({
 t:0,p:m.start,face:1,bag:m.birds,gate:false,mask:0,heat:0,exposed:0,phase:'play',
 guards:m.guards.map((g,i)=>({p:m.routes[i][0],dir:g.dir,idx:0,seek:-1,watch:0,back:false})),
 mirrors:m.mirrors.map(a=>({...a}))
})
export function pack(s){
 return [s.t,s.p,s.face,s.bag,+s.gate,s.mask,s.heat,s.exposed,s.phase,
    ...s.guards.map(g=>[g.p,g.dir,g.idx,g.seek,g.watch,+g.back].join(':')),
    ...s.mirrors.map(g=>g.dir)].join('|')
}
function copy(s){return {...s,guards:s.guards.map(a=>({...a})),mirrors:s.mirrors.map(a=>({...a}))}}
function near(m,a,b){
 for(let d=0;d<4;d++)if(next(m,a,d)===b)return d
 return -1
}
function advance(m,s,sound,result){
 const maps=new Map()
 const dist=target=>{
   if(!maps.has(target))maps.set(target,spread(m,target,s.gate))
   return maps.get(target)
 }
 const occupied=new Set(s.guards.map(g=>g.p))
 for(let i=0;i<s.guards.length;i++){
   const g=s.guards[i],route=m.routes[i],home=route[g.idx]
   if(sound){
     const d=dist(sound.p)[g.p]
     if(d>=0&&d<=sound.r){
        g.seek=sound.p;g.watch=0;g.back=false;result.heard.push(i+1)
        if(g.p===g.seek){g.seek=-1;g.watch=2;continue}
     }
   }
   if(g.watch>0){
     g.dir=(g.dir+1)&3
     if(--g.watch===0)g.back=g.p!==home
     continue
   }
   if(g.back&&g.p===home)g.back=false
   const hunt=g.seek>=0||g.back, target=g.seek>=0?g.seek:g.back?home:route[(g.idx+1)%route.length]
   let to=target
   if(hunt && g.p!==target){
      const field=dist(target)
      to=-1
      for(let d=0;d<4;d++){
         const c=next(m,g.p,d)
         if(c>=0&&field[c]>=0&&field[c]===field[g.p]-1){to=c;break}
      }
   }
   if(to<0||occupied.has(to)||!open(m,to,s.gate))continue
   const d=near(m,g.p,to)
   if(d<0)throw Error('nonadjacent watch route')
   occupied.delete(g.p)
   g.dir=d;g.p=to
   occupied.add(to)
   if(!hunt)g.idx=(g.idx+1)%route.length
   else if(g.p===g.seek){g.seek=-1;g.watch=2}
   else if(g.p===home&&g.back)g.back=false
 }
 for(let o of s.mirrors)o.dir=(o.dir+1)&3
}
export function check(m,s,action){
 if(s.phase!=='play')return {why:'这一站的行程已经结束'}
 if(!action || typeof action!=='string')return {why:'请选择一个行动'}
 if(action==='.')return {path:[s.p]}
 if(/^f(0|[1-9]\d*)$/.test(action)){
   const target=Number(action.slice(1))
   if(s.bag<=0)return {why:'纸燕已用完'}
   if(!Number.isSafeInteger(target)||target>=m.w*m.h||!open(m,target,s.gate))return {why:'纸燕需要落在通路上'}
   const r=lengthTo(m,s.p,target)
   if(!r||r>4)return {why:'纸燕只能投向一至四格内'}
   if(!ray(m,s.p,target,s.gate))return {why:'墙角挡住了纸燕'}
   return {path:[s.p],sound:{p:target,r:5,type:'bird'}}
 }
 if(!/^[wd][0-3]$/.test(action))return {why:'没有这个行动'}
 const dir=Number(action[1]),dash=action[0]==='d'
 let gate=s.gate,p=s.p
 const path=[]
 for(let j=0;j<(dash?2:1);j++){
    p=next(m,p,dir)
    if(!open(m,p,gate)){
       const reason={'D':'闸门未开，先踩铜钮','~':'前方是水面','!':'已到地图边缘','T':'铜镜台不能攀爬'}
       return {why:reason[tile(m,p)]??(j?'疾行的第二格被挡住了':'前方有遮挡')}
    }
    path.push(p)
    if(tile(m,p)==='b')gate=true
 }
 const sound=dash?{p,r:4,type:'rush'}:tile(m,p)==='='?{p,r:3,type:'bridge'}:null
 return {path,sound,dir}
}
export function take(m,old,action){
 const plan=check(m,old,action)
 if(plan.why)return {ok:false,why:plan.why,state:old}
 const {path,sound,dir}=plan,s=copy(old)
 const res={ok:true,state:s,path,sound:sound??null,heard:[],seen:[],bump:0,gained:[],unlocked:false}
 const glance=(phase,p)=>{
   const who=eyes(m,s,p)
   if(who.length)res.seen.push({phase,p,who})
 }
 const catchAt=p=>s.guards.findIndex(g=>g.p===p)+1
 s.t++
 if(sound?.type==='bird')s.bag--
 if(dir!==undefined)s.face=dir
 for(let p of path){
   s.p=p
   if((res.bump=catchAt(p)))break
   const k=m.seals.indexOf(p)
   if(k>=0&&!(s.mask&(1<<k))){s.mask|=1<<k;res.gained.push(k)}
   if(tile(m,p)==='b'&&!s.gate){s.gate=true;res.unlocked=true}
   glance('before',p)
 }
 if(!res.bump){
    advance(m,s,sound,res)
    res.bump=catchAt(s.p)
    glance('after',s.p)
 }
 if(res.seen.length){s.heat++;s.exposed++}
 else s.heat=Math.max(0,s.heat-1)
 if(res.bump)s.phase='caught'
 else if(s.heat>=3)s.phase='seen'
 else if(s.p===m.exit&&s.mask===m.all)s.phase='won'
 else if(s.t>=m.limit)s.phase='late'
 return res
}
export function grade(m,s){
 return s.phase==='won'?1+Number(s.exposed===0)+Number(m.birds-s.bag<=1):0
}
export function options(m,s){
 const l=['w0','w1','w2','w3','d0','d1','d2','d3','.']
 if(s.bag)for(let p=0;p<m.w*m.h;p++)if(lengthTo(m,p,s.p)<=4)l.push('f'+p)
 return l.filter(a=>!check(m,s,a).why)
}
export function replay(m,actions){
 let s=start(m)
 for(let i=0;i<actions.length;i++){
    const r=take(m,s,actions[i])
    if(!r.ok)throw Error('blocked action '+i+' '+actions[i]+' '+r.why)
    s=r.state
 }
 return s
}
export class Book {
 constructor(m){this.m=m;this.restart()}
 get s(){return this.pages[this.pages.length-1].state}
 get last(){return this.pages[this.pages.length-1]}
 peek(a){return take(this.m,this.s,a)}
 go(a){
   const r=this.peek(a)
   if(r.ok){this.pages.push(r);this.moves.push(a)}
   return r
 }
 undo(){
   if(this.pages.length<2)return false
   this.pages.pop();this.moves.pop();return true
 }
 restart(){this.moves=[];this.pages=[{state:start(this.m),seen:[],heard:[],path:[],gained:[],ok:true}]}
}
