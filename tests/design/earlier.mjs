export const dirs=[[0,-1],[1,0],[0,1],[-1,0]]
export const cardinal=['北','东','南','西']
// The walk starts at the first waypoint, tracing horizontal and vertical segments.
function path(...points){
 const list=[]
 points.forEach(([x,y],i)=>{
   const [u,v]=points[(i+1)%points.length]
   if((x===u)===(y===v))throw Error('invalid segment')
   const dx=Math.sign(u-x),dy=Math.sign(v-y)
   for(;x!==u||y!==v;x+=dx,y+=dy)list.push([x,y])
 })
 return list
}
export function town(input){
 const m={...input,guards:input.guards??[],lights:input.lights??[]}
 m.w=m.grid[0].length;m.h=m.grid.length
 m.start=-1;m.exit=-1;m.seals=[];m.id=m.id??0
 for(let y=0;y<m.h;y++){
   if(m.grid[y].length!==m.w)throw Error('row '+y+' of '+m.name)
   for(let x=0;x<m.w;x++){
     const letter=m.grid[y][x],p=y*m.w+x
     if(!'#X~.=hSPEbDT'.includes(letter))throw Error('cell '+letter)
     if(letter==='S'){if(m.start>=0)throw Error('two starts');m.start=p}
     if(letter==='E'){if(m.exit>=0)throw Error('two exits');m.exit=p}
     if(letter==='P')m.seals.push(p)
   }
 }
 if(m.start<0||m.exit<0||!m.seals.length)throw Error('missing destinations')
 m.routes=m.guards.map((g,i)=>g.path.map(([x,y])=>{
   if(!'.=hPSbE'.includes(m.grid[y]?.[x]??'?'))throw Error(m.name+' blocked patrol '+i+' at '+x+','+y)
   return y*m.w+x
 }))
 m.mirrors=m.lights.map(([x,y,facing])=>{
   if(m.grid[y][x]!=='T')throw Error(m.name+' mirror must occupy T')
   return {p:y*m.w+x,dir:facing}
 })
 m.all=(1<<m.seals.length)-1
 return m
}
const specs=[
{
 name:'水门初更', sign:'壹', area:'外港', birds:2, limit:24,
 story:'红衣信使要赶最后一班渡船。先在西岸取驿印，再过桥去东岸水门。',
 tip:'青帘能躲远处的目光。守卫近身时先别出帘。',
 grid:[
 '##...~.##..',
 '....h~...E.',
 '.X...=...X.',
 '..##.~.X...',
 '...P.~..#h.',
 '.X...~.##..',
 '...h.=.....',
 '.S.X.~..X..',
 '.....~.#..#'
 ],
 guards:[{dir:0,path:path([4,3],[4,1],[4,6])},{dir:1,path:path([7,2],[8,2],[8,1],[6,1],[6,2])}]
},
{
 name:'青苔旧市',sign:'贰',area:'商埠',birds:3,limit:32,
 story:'旧市的桥上铺着会响的木板。到铜钮开闸，把两枚驿印送到北门。',
 tip:'纸燕声传五格，能绕过墙角。巡夜人到声源后还会原地找两拍。',
 grid:[
 '##...~...#..',
 '..b..~.#..E.',
 '.X.#.~..h...',
 '.....D.X##..',
 '.##..~...X..',
 '..P..~....P.',
 '.X..h~.X....',
 '.S...~==....',
 '..#..~....#.'
 ],
 guards:[{dir:0,path:path([4,4],[4,1],[4,5])},{dir:3,path:path([9,5],[6,5],[6,7],[9,7])},
 {dir:2,path:path([8,1],[8,2],[6,2],[6,3],[6,0],[8,0])}]
},
{
 name:'双镜书楼',sign:'叁',area:'内苑',birds:3,limit:34,
 story:'铜镜灯每拍转过直角。穿过书楼，沿水廊到两端取印，最后由东门离开。',
 tip:'红光的边缘也有危险。相邻两拍的视野都要算，等一拍有时更安全。',
 grid:[
 '..##...~.....',
 '.P...T.~..#E.',
 '.#.h...=..X..',
 '...X.#.~....#',
 '~~=~~~.~.T.h.',
 '..h....~..X..',
 '.##.X..=....P',
 '......X~.#...',
 '.S..#..~...#.',
 '....##.~.X...'
 ],
 guards:[{dir:3,path:path([4,2],[2,2],[2,1],[4,1])},{dir:2,path:path([5,5],[5,7],[3,7],[3,5])},{dir:0,path:path([11,5],[11,3],[11,6])}],
 lights:[[5,1,2],[9,4,0]]
},
{
 name:'潮落金关',sign:'肆',area:'内城',birds:4,limit:41,
 story:'三枚驿印散在金关两岸，水闸还锁着。过桥前先看清守卫和三盏铜镜灯。',
 tip:'疾行能省拍数，落地会惊动四格内的巡夜人。靠近拐角时试着放出纸燕。',
 grid:[
 '~~....##......',
 '~.P.#...~.#.E.',
 '...X..T.~.h...',
 '.#.....D=...X.',
 '..h.##..~.#...',
 '~~=~~~~~~.T.P.',
 '....h..P~..#..',
 '.X.T.#..D..h..',
 '...#...b~.#.#.',
 '.S...X..~.....',
 '...~....~..#..'
 ],
 guards:[{dir:3,path:path([4,3],[2,3],[2,1],[3,1],[3,0],[2,0],[2,3])},
  {dir:1,path:path([4,6],[7,6],[7,8],[6,8],[6,6],[4,6],[4,8])},
  {dir:2,path:path([9,2],[9,6],[9,1])},
  {dir:3,path:path([12,2],[11,2],[11,4],[13,4],[13,2])}],
 lights:[[6,2,3],[10,5,2],[3,7,0]]
}
]
export const towns=specs.map((s,id)=>town({...s,id}))
