// Independent oracle. Intersect closed boxes analytically. Obtain graph distances
// by min-plus matrix updates instead of sharing the game's line and flood algorithms.
import assert from 'node:assert/strict'
import {towns} from '../final/towns.mjs'
import {ray,spread,open,watches} from '../final/rules.mjs'

let lines=0,distances=0,cones=0
const axes=[[0,-1],[1,0],[0,1],[-1,0]]

function hits(x0,y0,x1,y1,cx,cy){
 let l=0,r=1
 for (const [p,q,c] of [[x0,x1,cx],[y0,y1,cy]]) {
   if (q===p) {if(p!==c)return false;continue}
   const a=(c-0.5-p)/(q-p),b=(c+0.5-p)/(q-p)
   l=Math.max(l,Math.min(a,b))
   r=Math.min(r,Math.max(a,b))
   if(r<l)return false
 }
 return true
}
for(const m of towns)for(const gate of [false,true]){
 const grid=m.grid.join(''),cells=Array.from(grid,(_,i)=>i)
 const x=p=>p%m.w, y=p=>Math.floor(p/m.w)
 const can=p=>'.=hSPEb'.includes(grid[p])||(gate&&grid[p]==='D')
 const occludes=p=>'#TX'.includes(grid[p])||(!gate&&grid[p]==='D')
 const walls=cells.filter(occludes),walk=cells.filter(can)
 for(const p of cells)assert.equal(open(m,p,gate),can(p))
 const d=cells.map(a=>cells.map(b=>a===b?0:can(a)&&can(b)&&Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b))===1?1:Infinity))
 for(const k of walk)for(const i of walk){
   if(!Number.isFinite(d[i][k]))continue
   for(const j of walk)d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j])
 }
 for(const a of cells)for(const r of [3,4,5,Infinity]){
   const f=spread(m,a,gate,r)
   for(const b of cells){
     const wanted=can(a)&&d[a][b]<=r&&Number.isFinite(d[a][b])?d[a][b]:-1
     distances++
     if(f[b]!==wanted)assert.fail('sound '+[m.id,gate,a,b,r,f[b],wanted])
   }
 }
 for(const a of [...walk,...m.mirrors.map(o=>o.p)])for(const b of cells){
   const valid=!walls.some(c=>c!==a&&hits(x(a),y(a),x(b),y(b),x(c),y(c)))
   lines++
   if(ray(m,a,b,gate)!==valid)assert.fail('ray '+[m.id,gate,a,b,valid])
   if(!can(b))continue
   const u=x(b)-x(a),v=y(b)-y(a)
   for(const [dir,[dx,dy]] of axes.entries()){
     const f=dx*u+dy*v,reach=grid[a]==='T'?4:3
     const wanted=valid&&f>=1&&f<=reach&&2*f*f>=u*u+v*v&&(grid[b]!=='h'||Math.abs(u)+Math.abs(v)<=1)
     cones++
     if(watches(m,{p:a,dir},b,gate,reach)!==wanted)assert.fail('cone '+[m.id,gate,a,b,dir,reach,wanted])
   }
 }
}
console.log('OK independent oracle · '+lines+' lines · '+cones+' fields of view · '+distances+' sound distances')
