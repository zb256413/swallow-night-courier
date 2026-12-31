// Verify the delivered bytes. Rebuilding a modified game deliberately changes its digest.
import assert from 'node:assert/strict'
import {readFileSync,realpathSync} from 'node:fs'
import {dirname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const here=realpathSync(dirname(fileURLToPath(import.meta.url))+'/..')
const list=readFileSync(resolve(here,'SHA256SUMS.txt'),'utf8').trimEnd().split(/\r?\n/)
const names=new Set()
for(const line of list){
 const m=/^([0-9a-f]{64})  ([a-zA-Z0-9._/-]+)$/.exec(line)
 assert.ok(m,'bad digest row')
 const [,digest,name]=m
 assert(!name.split('/').some(item=>['','..','.'].includes(item)))
 assert(!names.has(name))
 names.add(name)
 const f=resolve(here,name)
 assert(f.startsWith(here+sep)&&realpathSync(f)===f)
 const value=createHash('sha256').update(readFileSync(f)).digest('hex')
 assert.equal(digest,value,name)
}
for(const name of ['brief.md','index.html','final/rules.mjs','starter/BRIEF.md','tests/check.mjs','rights.md','evidence/verified.txt'])assert.ok(names.has(name),name)
for(const part of ['towns.mjs','craft.mjs','isle.mjs','seal.svg','launch.mjs','three/three.core.min.js','three/three.module.min.js','three/MIT.txt']){
 assert.deepEqual(readFileSync(resolve(here,'starter',part)),readFileSync(resolve(here,'final',part)),part)
}
assert.deepEqual(readFileSync(resolve(here,'brief.md')),readFileSync(resolve(here,'starter/BRIEF.md')))
console.log('OK SHA-256 · '+names.size+' files · shared materials identical')
