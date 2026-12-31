import {towns as current} from '../../final/towns.mjs'
import {towns as original} from './earlier.mjs'
const towns=process.argv.includes('earlier')?original:current
import {xy,open,tile,check,take,start,pack,replay,grade,spread,options,lengthTo,zone} from '../../final/rules.mjs'
import assert from 'node:assert/strict'
const action=['w0','w1','w2','w3','d0','d1','d2','d3','.']
const quiet=process.argv.includes('quiet')
const gentle=process.argv.includes('slow')
const nB=Number(process.argv[3]??0)
const width=Number(process.argv[4]??200)
function solve(m){
 const lower=new Map()
 function reach(p){if(!lower.has(p))lower.set(p,spread(m,p,true))
    return lower.get(p)}
 const memo=new Map()
 function h(p,k){
    const key=p*16+k
    if(memo.has(key))return memo.get(key)
    let a=500
    if(!k)a=reach(m.exit)[p]
    else for(const [j,v] of m.seals.entries())if(k&(1<<j))a=Math.min(a,reach(v)[p]+h(v,k^(1<<j)))
    memo.set(key,a);return a
 }
 const first=start(m)
 assert(!zone(m,first).has(m.start),'start exposed '+m.name)
 const bound=h(first.p,m.all)
 console.log('START',m.id,bound,m.limit,zone(m,first).size)
 let beam=[{s:first,actions:[],rank:0}]
 for(let t=1;t<=m.limit;t++){
    const acc=new Map()
    for(const {s,actions}of beam){
       let list=action
       if(nB&&s.bag>m.birds-nB)list=options(m,s)
       for(const a of list){
          if(gentle&&a[0]==='d')continue
          const r=take(m,s,a)
          if(!r.ok||(r.seen.length&&quiet))continue
          const z=r.state
          if(a[0]==='f'&&!r.heard.length)continue
          const moves=actions.concat([a])
          if(z.phase==='won'){
             assert.equal(pack(z),pack(replay(m,moves)))
             return {id:m.id,moves,beats:t,seen:z.exposed,darts:m.birds-z.bag,stars:grade(m,z)}
          }
          if(z.phase!=='play')continue
          const k=[z.p,z.gate,z.mask,...z.guards.flatMap(g=>[g.p,g.dir,g.idx,g.watch,g.seek,g.back]),...z.mirrors.map(a=>a.dir)].join('/')
          const dist=h(z.p,m.all^z.mask)
          if(dist>2*(m.limit-t))continue
          const rank=dist*1.7+z.exposed*3+z.heat*1.3+(m.birds-z.bag)*.65-(z.gate?6.8:0)
          if(!acc.has(k)||acc.get(k).rank>rank)acc.set(k,{s:z,actions:moves,rank})
       }
    }
    beam=[...acc.values()].sort((u,v)=>u.rank-v.rank).slice(0,width)
    if(process.argv.includes('report') && beam.length){
      const stats=new Map()
      for(let {s} of beam){
        const d=h(s.p,m.all^s.mask)
        if((stats.get(s.mask)??999)>d)stats.set(s.mask,d)
      }
      if((t%4)===1||t===m.limit)console.log(t,beam.length,[...stats.entries()].flat().join('/'),beam[0].actions.join(' '))
    }
    if(!beam.length)break
 }
 return null
}
const res=[]
for(let m of towns){
 if(['0','1','2','3'].includes(process.argv[2])&&m.id!==Number(process.argv[2]))continue
 const x=solve(m);console.log(JSON.stringify(x));res.push(x)
}
