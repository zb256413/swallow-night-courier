// Grid primitives are provided to all developers. Play rules are the assignment.
export function xy(m,p){return [p%m.w,Math.floor(p/m.w)]}
export function cell(m,x,y){return x<0||y<0||x>=m.w||y>=m.h?-1:y*m.w+x}
export function tile(m,p){return p<0||p>=m.w*m.h?'!':m.grid[Math.floor(p/m.w)][p%m.w]}
// Interface suggestion. No internal state shape is required.
export function initial(m){
  return {stage:m.id,p:m.start,t:0}
}
export function step(m,old,command){
  // TODO Validate a complete command before committing it. Keep input intact.
  return {ok:false,state:old,why:'待开发'}
}
export function preview(m,state){
  // TODO Return the current warning layer for presentation.
  return []
}
