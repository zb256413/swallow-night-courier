// Only built-ins. The same input tree gives the same offline page, regardless of platform newlines.
import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
const dest=new URL('index.html',import.meta.url)
const load=name=>readFileSync(new URL('final/'+name,import.meta.url),'utf8').replace(/\r\n?/g,'\n')
const modules=['three/three.core.min.js','three/three.module.min.js','towns.mjs','rules.mjs','craft.mjs','isle.mjs','view.mjs','night.mjs']
const entries=modules.map(name=>[name,load(name)])
assert.ok(entries[1][1].includes('"./three.core.min.js"'))
const license=load('three/MIT.txt')
const style=load('river.css')
const icon=Buffer.from(load('seal.svg')).toString('base64')
const head='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' blob:; style-src \'unsafe-inline\'; img-src data:; font-src \'none\'; connect-src \'none\'; form-action \'none\'; base-uri \'none\'">'
const code=JSON.stringify(entries).replaceAll('<','\\u003c')
const js=[
 'const files='+code,
 'const paths=new Map()',
 'for(let [name,source] of files){',
 ' for(const [dep,url] of paths){',
 '   let request="./"+(name.startsWith("three/")?dep.slice(6):dep)',
 '   for(const q of ["\\x27","\\x22"])source=source.replaceAll(q+request+q,q+url+q)',
 ' }',
 ' paths.set(name,URL.createObjectURL(new Blob([source],{type:"text/javascript"})))',
 '}',
 'try{await import(paths.get("night.mjs"))}finally{for(const url of paths.values())URL.revokeObjectURL(url)}'
].join('\n')
const html=load('index.html')
 .replace('<link href="seal.svg" rel="icon"><link href="river.css" rel="stylesheet">',()=>head+'\n<link rel="icon" href="data:image/svg+xml;base64,'+icon+'">\n<style>'+style+'</style>')
 .replace('<script type="module" src="night.mjs"></script>',()=>'<script type="text/plain" id="three-license">\n'+license+'</script>\n<script type="module">\n'+js+'\n</script>')
assert.ok(html.includes(license)&&html.includes('URL.createObjectURL')&&!html.includes('src="night.mjs"'))
if(process.argv[2]==='--check'){
 const current=readFileSync(dest,'utf8').replace(/\r\n?/g,'\n')
 if(current!==html)throw Error('Offline entry differs from final. Run node bundle.mjs')
}else if(process.argv.length===2)writeFileSync(dest,html)
else throw Error('Use node bundle.mjs or node bundle.mjs --check')
console.log('OK offline single HTML · '+Buffer.byteLength(html)+' bytes · SHA256 '+createHash('sha256').update(html).digest('hex'))
