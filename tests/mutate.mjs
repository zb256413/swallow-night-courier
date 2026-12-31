// Alter exactly one branch in memory. There is no disk write and no change to the reference.
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const root=new URL('.',import.meta.url)
const file=name=>readFileSync(new URL(name,root),'utf8')
const base=file('../final/rules.mjs').replace("'./towns.mjs'",JSON.stringify(new URL('../final/towns.mjs',root).href))
function attempt(src){
 const script=file('check.mjs').replace('../final/rules.mjs','data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
 const r=spawnSync(process.execPath,['--input-type=module','-'],{input:script,cwd:root,encoding:'utf8',timeout:12000})
 if(r.error)throw r.error
 const match=r.stderr.match(/FAILED ([^\r\n]+)/)
 if(r.status!==0&&(!match||!r.stderr.includes('AssertionError')))throw Error('Unexpected failure '+r.status)
 return match&&match[1]
}
assert.equal(attempt(base),null,'baseline must pass')
const faults=[
 ['corner','h===0 &&','false &&'],
 ['hearing edge','d<=sound.r','d<sound.r'],
 ['rush','dash?2:1','1'],
 ['los','>range','>=range'],
 ['bridge','r:3,type','r:4,type'],
 ['search time','else if(g.p===g.seek){g.seek=-1;g.watch=2}','else if(g.p===g.seek){g.seek=-1;g.watch=1}'],
 ['occupied','||occupied.has(to)',''],
 ['exposure','s.heat++;s.exposed++','s.heat+=res.seen.flatMap(x=>x.who).length;s.exposed++'],
 ['intermediate',"glance('before',p)","if(p===path.at(-1))glance('before',p)"],
 ['advance',"glance('after',s.p)",""],
 ['one step late','s.t>=m.limit','s.t>m.limit'],
 ['win first',"if(res.bump)s.phase='caught'","if(s.p===m.exit&&s.mask===m.all)s.phase='won';else if(res.bump)s.phase='caught'"],
 ['gate',"if(tile(m,p)==='b')gate=true",""],
 ['bird','if(sound?.type===','if(false&&sound?.type==='],
 ['undo','this.moves.pop();return true','return true']
]
for(const [id,needle,edit] of faults){
 assert.equal(base.split(needle).length,2,id)
 const found=attempt(base.replace(needle,edit))
 assert.ok(found,id+' escaped')
 console.log('detected '+id+' · '+found)
}
console.log('OK '+faults.length+'/'+faults.length+' deliberate faults detected by assertions')
