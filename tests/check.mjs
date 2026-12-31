// Tests operate through the public rule interface. Fixtures below are deliberately small.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {towns,town} from '../final/towns.mjs'
import {Book,check,take,replay,start,pack,grade,options,ray,eyes,spread,watches,zone} from '../final/rules.mjs'

const paths=JSON.parse(readFileSync(new URL('paths.json',import.meta.url),'utf8'))
let suites=0
function test(title,f){
 try{f()}catch(e){console.error('FAILED '+title);throw e}
 ++suites
}
const eq=assert.deepStrictEqual
const make=(grid,guards=[],limit=20,lights=[])=>town({grid,guards,birds:2,lights,limit})
const g=(a,b,dir=0)=>({dir,path:[a,b]})
function run(m,s,command){
 const snapshot=structuredClone(s),r=take(m,s,command)
 assert.ok(r.ok,'unexpected rejection '+command+' '+r.why)
 eq(s,snapshot)
 return r
}
function reject(m,s,acts){
 for(const a of acts){
   const snapshot=structuredClone(s),r=take(m,s,a)
   eq(r.ok,false);eq(r.state,snapshot);eq(snapshot,s);assert.ok(r.why)
 }
}
test('R01 four maps',()=>{
 eq(towns.map(m=>[m.w,m.h,m.seals.length,m.birds,m.limit,m.guards.length,m.mirrors.length]),[
   [11,9,1,2,24,2,0],[12,9,2,3,32,3,0],[13,10,2,3,42,3,2],[14,11,3,4,50,4,3]])
 for(const m of towns){
  eq(new Set(start(m).guards.map(a=>a.p)).size,m.guards.length)
  for(const path of m.guards.map(a=>a.path))for(const [i,[x,y]] of path.entries()){
    const [u,v]=path[(i+1)%path.length]
    eq(Math.abs(x-u)+Math.abs(y-v),1)
  }
 }
})
test('R02 cardinal directions and stillness',()=>{
 const m=make(['P..','.S.','..E']),s=start(m)
 eq(['w0','w1','w2','w3','.'].map(a=>run(m,s,a).state.p),[1,5,7,3,4])
 eq(run(m,s,'.').state.t,1)
 eq(s,start(m))
})
test('R03 all or nothing',()=>{
 for(const block of ['~','X','D','#','T']){
  const m=make(['SP'+block+'E']),s=start(m)
  reject(m,s,['d1','f2','f3','d0','d2','d3','w0','w2','w3',null,'',22,'f01','w4','f-2','f0','f9999999999999999999','f1.5','d01'].filter(a=>!(block==='~'&&a==='f3')))
  const r=run(m,s,'w1')
  eq(r.state.mask,1);eq(r.state.t,1)
  reject(m,r.state,['w1','d1','d3'])
 }
 const m=make(['Sb#PE'])
 reject(m,start(m),['d1'])
 eq(start(m).gate,false)
})
test('R04 sound sources and range',()=>{
 const m=make(['S==..PE']),s=start(m)
 eq(run(m,s,'w1').sound,{p:1,r:3,type:'bridge'})
 eq(run(m,s,'d1').sound,{p:2,r:4,type:'rush'})
 eq(run(m,run(m,s,'w1').state,'.').sound,null)
 eq(run(m,run(m,s,'d1').state,'w1').sound,null)
 const r=run(m,s,'f4')
 eq(r.sound,{p:4,r:5,type:'bird'});eq([r.state.bag,r.state.p,r.state.t],[1,0,1])
 eq(run(m,r.state,'.').sound,null)
 reject(m,s,['f0','f5','f6'])
 reject(m,run(m,r.state,'f1').state,['f2'])
})
test('R04 paper glides over water but never lands on it',()=>{
 const m=make(['S~PE']),s=start(m)
 reject(m,s,['f1','d1','w1'])
 eq(run(m,s,'f2').state.bag,1)
 eq(spread(m,2,false)[0],-1)
})
test('R05 sound takes a bend, threshold inclusive',()=>{
 const m=make(['S.#..PE','..#....','.......'],[g([4,0],[5,0]),g([3,0],[3,1])])
 // From (1,2) the path via (3,2) reaches (3,0) in 4 steps and (4,0) in 5.
 eq([...spread(m,15,false)].slice(3,5),[4,5])
 eq(run(m,start(m),'f15').heard,[1,2])
 eq(run(m,start(m),'f8').heard,[2])
 eq(eyes(m,start(m),m.start),[])
})
test('R05 shortest path tie, do not swap or stack',()=>{
 const m=make(['SP..E','.....','.....'],[g([2,2],[3,2])])
 eq(run(m,start(m),'f1').state.guards[0].p,7)
 const n=make(['SP..E','.....'],[g([1,1],[2,1]),g([2,1],[1,1])])
 eq(run(n,start(n),'.').state.guards,start(n).guards)
 const o=make(['SP..E','.....'],[g([1,1],[2,1]),g([3,1],[2,1])])
 eq(run(o,start(o),'.').state.guards.map(x=>x.p),[7,8])
})
test('R06 investigate, turn twice, return, resume',()=>{
 const m=make(['S..PE','.....','.....'],[g([3,2],[4,2])])
 let s=start(m)
 const frames=['f8','.','.','.','.'].map(a=>{
  s=run(m,s,a).state
  const {p,dir,idx,watch,back}=s.guards[0]
  return [p,dir,idx,watch,back]
 })
 eq(frames,[[8,0,0,2,false],[8,1,0,1,false],[8,2,0,0,true],[13,2,0,0,false],[14,1,1,0,false]])
})
test('R06 redirect watch and return',()=>{
 const m=make(['S..PE','.....','.....'],[g([3,2],[4,2])])
 for(const prefix of [['f8'],['f8','.','.']]){
   const a=run(m,replay(m,prefix),'f6').state.guards[0]
   eq([a.p,a.seek,a.idx,a.watch,a.back],[7,6,0,0,false])
 }
 const r=run(m,start(m),'f8')
 eq(r.heard,[1])
 eq(run(m,r.state,'f8').state.guards[0].watch,2)
})
test('R07 corners, closed gates and curtains',()=>{
 const m=make(['S#..E','..h..','D..hP'])
 eq(ray(m,0,6,false),false)
 eq(ray(m,6,0,false),false)
 eq(ray(m,0,10,false),false)
 eq(ray(m,0,10,true),true)
 eq(watches(m,{p:5,dir:1},7,false),false)
 eq(watches(m,{p:6,dir:1},7,false),true)
 eq(watches(m,{p:6,dir:1},8,false),true)
 eq(watches(m,{p:6,dir:3},8,false),false)
 eq(watches(m,{p:6,dir:1},12,false),true)
})
test('R07 towers change aim, boundaries matter',()=>{
 const m=make(['T...SE','....P.'],[],20,[[0,0,1]])
 const s=start(m)
 eq(eyes(m,s,4),['T1']);eq(eyes(m,s,5),[])
 eq(zone(m,s).get(4),['T1'])
 const r=run(m,s,'.')
 eq([r.state.mirrors[0].dir,r.state.heat,r.seen[0].phase],[2,1,'before'])
 eq(run(m,r.state,'.').state.heat,0)
 eq(replay(m,['.','.','.','.']).mirrors[0].dir,1)
})
test('R08 multiple eyes, one mark; three marks ends run',()=>{
 const m=make(['.T...','TS.T.','.T.PE'],[],20,[[1,0,2],[0,1,1],[3,1,3],[1,2,0]])
 const r=run(m,start(m),'.')
 eq([r.seen[0].who.length,r.state.heat,r.state.exposed],[4,1,1])
 const p=make(['.T...','TS.T.','.T.PE'],[],20,[[1,0,2],[0,1,0],[3,1,1],[1,2,1]])
 const s=replay(p,['.','.','.'])
 eq([s.heat,s.exposed,s.phase],[3,3,'seen'])
 reject(p,s,['.','w0','f1'])
})
test('R08 before and after, including intermediate tile',()=>{
 const m=make(['.T..','S.PE'],[],20,[[1,0,2]])
 const r=run(m,start(m),'d1')
 eq(r.seen[0],{phase:'before',p:5,who:['T1']});eq(r.state.heat,1)
 const n=make(['T.SPE'],[],20,[[0,0,0]])
 eq(run(n,start(n),'.').seen,[{phase:'after',p:2,who:['T1']}])
})
test('R08 guard contact in either direction',()=>{
 const m=make(['S.PE'],[g([1,0],[0,0],3)],1)
 for(const a of ['w1','d1','.']){
   const r=run(m,start(m),a)
   eq([r.bump,r.state.mask,r.state.phase,r.state.p],[1,0,'caught',a==='.'?0:1])
   reject(m,r.state,['.'])
 }
})
test('R09 gate, repeated seal, order and deadline',()=>{
 const m=make(['SbDPPE'],[],3)
 const r=run(m,start(m),'d1')
 eq([r.unlocked,r.state.gate,r.state.p],[true,true,2])
 eq(run(m,r.state,'d1').gained,[0,1])
 const won=replay(m,['d1','d1','w1'])
 eq([won.t,won.phase,grade(m,won)],[3,'won',3])
 reject(m,won,['.','w3'])
 eq(replay(m,['.','d1','d1']).phase,'late')
 const n=make(['SEP.'])
 eq(replay(n,['w1']).phase,'play')
 eq(run(n,replay(n,['d1','w1']),'w3').gained,[])
 eq(replay(n,['d1','w3']).phase,'won')
})
test('R09 seen or caught beats delivery on deadline',()=>{
 const m=make(['SPET'],[],1,[[3,0,3]])
 eq(run(m,{...start(m),heat:2},'d1').state.phase,'seen')
 const n=make(['SPE.'],[g([3,0],[2,0],3)],1)
 eq(run(n,start(n),'d1').state.phase,'caught')
})
test('R10 ratings and terminal undo',()=>{
 const m=make(['SPE'])
 for(const [phase,exposed,bag,stars] of [['won',0,2,3],['won',1,1,2],['won',0,0,2],['won',1,0,1],['late',0,2,0]]){
   eq(grade(m,{phase,exposed,bag}),stars)
 }
 const b=new Book(m)
 eq(b.undo(),false);eq(b.go('d3').ok,false);eq(b.moves,[])
 b.go('d1');eq(b.s.phase,'won');eq(b.undo(),true);eq(b.s,start(m))
 b.go('f1');b.restart();eq(b.s,start(m));eq(b.moves,[])
})
let probes=0,beats=0
for (const [i,m] of towns.entries())test('R10–R12 complete route, reverse and deterministic replay '+(i+1),()=>{
 const b=new Book(m),before=[],p=paths[i]
 eq(p.id,i);eq(p.moves.length,[13,20,37,45][i])
 for(const a of p.moves){
    const s=structuredClone(b.s)
    before.push(s)
    for(const choice of options(m,b.s)){
      const r=b.peek(choice)
      eq(r.ok,true)
      eq(r.state.t,s.t+1)
      const cells=r.state.guards.map(g=>g.p)
      eq(new Set(cells).size,cells.length)
      eq(b.s,s)
      probes++
    }
    const preview=b.peek(a)
    eq(b.s,s);eq(b.go(a),preview)
    eq(b.s.phase,b.s.t===p.moves.length?'won':'play')
    eq(b.s.exposed,0)
    beats++
 }
 eq(b.s.p,m.exit);eq(b.s.mask,m.all);eq(b.s.bag,m.birds-1);eq(grade(m,b.s),3)
 eq(b.s,replay(m,p.moves))
 eq(pack(b.s),pack(replay(m,p.moves)))
 for(const s of before.reverse()){eq(b.undo(),true);eq(b.s,s)}
 eq(b.moves,[]);eq(b.undo(),false)
})
console.log('OK '+suites+' rule groups · '+beats+' forward · '+beats+' undo · '+probes+' legal previews')
