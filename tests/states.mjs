// Print a trace of the public moves for comparison with keyboard and touch results.
import {towns} from '../final/towns.mjs'
import {Book,pack,grade} from '../final/rules.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const plans=JSON.parse(readFileSync(new URL('paths.json',import.meta.url),'utf8'))
const runs=plans.map((p,i)=>{
 const m=towns[i], b=new Book(m)
 const states=[pack(b.s)]
 const moves=p.moves.map(a=>{
    const r=b.go(a)
    assert.ok(r.ok,a)
    states.push(pack(b.s))
    return {a,path:r.path,heard:r.heard,gained:r.gained}
 })
 assert.equal(b.s.phase,'won')
 assert.equal(b.s.t,p.beats)
 assert.equal(b.s.exposed,p.seen)
 assert.equal(m.birds-b.s.bag,p.darts)
 assert.equal(grade(m,b.s),p.stars)
 return {id:i,w:m.w,h:m.h,states,moves}
})
console.log(JSON.stringify(runs))
