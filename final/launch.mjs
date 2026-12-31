// Offline preview for a single folder. Only link ordinary game files.
import { createServer } from 'node:http'
import { readFile, realpath, readdir } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root=await realpath(fileURLToPath(new URL('.',import.meta.url)))
const port=Number(process.argv[2]??4138)
if(!Number.isSafeInteger(port) || port<0 || port>65535) throw RangeError('expected a port number')
const mime={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.txt':'text/plain'}
const allow=new Map()
for(const d of ['', 'three']){
  const dir=join(root,d)
  if(await realpath(dir)!==dir) throw Error('unpack the whole folder')
  for(const f of await readdir(dir,{withFileTypes:true})){
    if(!f.isFile() || !/^[a-zA-Z0-9_.-]+$/.test(f.name) || f.name==='launch.mjs' || !mime[extname(f.name)])continue
    const name=join(dir,f.name)
    if(await realpath(name)!==name)continue
    allow.set((d?'/three/':'/')+f.name,name)
  }
}
const server=createServer(async(req,res)=>{
  const reject=code=>{res.writeHead(code);res.end()}
  if(req.headers.host!=='127.0.0.1:'+server.address().port)return reject(403)
  if(!['GET','HEAD'].includes(req.method))return reject(405)
  const path=req.url.split('?')[0]
  const file=allow.get(path==='/'?'/index.html':path)
  if(!file)return reject(404)
  try{
    const bytes=await readFile(file)
    res.writeHead(200,{'Content-Type':mime[extname(file)]+'; charset=utf-8','Cache-Control':'no-store','Content-Length':bytes.length,
    'Content-Security-Policy':"default-src 'none'; script-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'})
    res.end(req.method==='HEAD'?undefined:bytes)
  }catch{reject(404)}
})
server.on('error',e=>{console.error(e.code,'try node launch.mjs 0');process.exitCode=1})
server.listen(port,'127.0.0.1',()=>console.log('Night post  http://127.0.0.1:'+server.address().port+'/   Ctrl+C to stop'))
