import {towns,cardinal} from './towns.mjs'
import {Book,tile,pack,next,lengthTo,grade} from './rules.mjs'
import {buildView} from './view.mjs'

const $=id=>document.getElementById(id)
const view=$('view'),manual=$('manual'),finish=$('finish')
const keys={arrowup:0,w:0,arrowright:1,d:1,arrowdown:2,s:2,arrowleft:3,a:3}
const defaultMode=matchMedia('(prefers-reduced-motion: reduce)').matches
let armed='',reduced=defaultMode,show=false,world,book,m,index=0,actionMode='step',choice=-1,status='',loaded=false,record=[0,0,0,0],storage=true
const slot='night-post.v1'
try{
 const raw=JSON.parse(localStorage.getItem(slot))
 if(Array.isArray(raw)&&raw.length===4&&raw.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=3&&(!i||!n||raw[i-1]>0)))record=raw
}catch{storage=false}
const html=(p,x)=>{if(p.innerHTML!==x)p.innerHTML=x}
function actLabel(q){
 if(q[0]==='f')return '掷纸燕'
 if(q==='.')return '等待'
 return (q[0]==='d'?'疾行':'静步')+'向'+cardinal[Number(q[1])]
}
function explain(r){
 if(!r?.ok)return r?.why??''
 const note=[]
 if(r.bump)note.push('撞上巡卫 G'+r.bump)
 if(r.seen.length)note.push('被 '+[...new Set(r.seen.flatMap(a=>a.who))].join('、')+' 看见')
 if(r.gained.length)note.push('取得驿印')
 if(r.unlocked)note.push('水闸已开')
 if(r.sound)note.push('声传'+r.sound.r+'格'+(r.heard.length?'，引动 '+r.heard.map(i=>'G'+i).join('、'):'，无人听见'))
 if(r.missing)note.push('驿印尚未齐全')
 return note.join(' · ')
}
function icon(id){return '<svg class="ic" aria-hidden="true"><use href="#i'+id+'"/></svg>'}
function feedback(text,alert=false){
 $('feed').textContent=text
 $('feed').classList.toggle('warn',alert)
}
function addTask(name,label,value,done){
 return '<p'+(done?' class="done"':'')+'>'+icon(name)+'<span>'+label+'</span><b>'+value+'</b></p>'
}
function nav(){
 $('chapters').replaceChildren()
 towns.forEach((t,k)=>{
    const el=document.createElement('button')
    el.innerHTML='<b>'+t.sign+'</b><span>'+t.name+'</span>'
    el.title=t.name+(record[k]?'　'+record[k]+' 枚星印':'')
    el.disabled=k>0&&record[k-1]===0
    el.className=record[k]&&index!==k?'win':''
    el.setAttribute('aria-label',el.title)
    if(k===index)el.setAttribute('aria-current','step')
    if(k)$('chapters').append(document.createElement('i'))
    el.onclick=()=>{if(index!==k)load(k)}
    $('chapters').append(el)
 })
}
function hud(){
 const s=book.s,got=m.seals.filter((_,j)=>s.mask&(1<<j)).length
 document.body.dataset.stage=m.id
 view.dataset.state=pack(s)
 view.dataset.moves=book.moves.join(' ')
 view.dataset.phase=s.phase
 view.dataset.mode=actionMode
 $('legend-zone').textContent=m.mirrors.length?'巡卫':'警戒区'
 $('legend-mirror').hidden=!m.mirrors.length
 $('letter').textContent='第'+m.sign+'站 · '+m.area
 $('clock').textContent=s.t+' / '+m.limit+' 拍'
 $('name').textContent=m.name
 $('story').textContent=m.story
 html($('tasks'),addTask('mark','取回驿印',got+' / '+m.seals.length,s.mask===m.all)+
       (m.grid.some(r=>r.includes('D'))?addTask('lock','踩钮开闸',s.gate?'已开启':'待开启',s.gate):'')+
       addTask('gate','抵达水门',s.phase==='won'?'已送达':s.mask===m.all?'可出关':'待送达',s.phase==='won'))
 $('left').textContent='还剩 '+(m.limit-s.t)+' 拍'
 $('heat').textContent=['隐蔽中','引起注意','即将暴露','暴露'][Math.min(3,s.heat)]
 $('heat').parentElement.dataset.heat=s.heat
 Array.from($('eyes').children).forEach((e,k)=>e.classList.toggle('on',k<s.heat))
 $('undo').disabled=book.moves.length===0
 $('undo').title='撤回上一拍　剩余记录 '+book.moves.length
 const mark=$('bird').querySelector('b')??$('bird').insertBefore(document.createElement('b'),$('bird').lastElementChild)
 mark.textContent='×'+s.bag
 $('bird').disabled=s.bag<1
 $('bird').setAttribute('aria-label','纸燕 '+s.bag+' 只')
 $('read').setAttribute('aria-pressed',String(show))
 $('still').setAttribute('aria-pressed',String(reduced))
 $('still').title=reduced?'恢复动态效果':'减少动画'
 $('safe').textContent=(world.mode==='3D'?'Three.js 立体水城':'当前浏览器未启用 WebGL 2，已切换平面舆图')+' · '+(storage?'只在本机记住通关星印。':'本次会话内可完成全部关卡。')
 for(let k of ['step','rush','bird'])$(k).setAttribute('aria-pressed',String(actionMode===k))
 const tiny = innerWidth<=865
 $('hint').textContent=(tiny&&show)?'标记已开。轻点目标预览，再点同格执行。':actionMode==='bird'?(tiny?'点金色小圈投纸燕，再点纸燕取消。':'点落点，或方向键选格、Enter 投出、Esc 取消。'):
  actionMode==='rush'?(tiny?'点两格外的箭头疾行。':'按方向键疾行两格，或点金色箭头。'):
  tiny?'点浅色小箭头移动，点信使等待。':'方向键或 WASD 移动　·　Shift 疾行　·　空格等待'
}
function at(p){
 const s=book.s
 if(p<0)return ''
 if(actionMode==='bird')return 'f'+p
 if(p===s.p)return '.'
 const d=[0,1,2,3].find(q=>p===(actionMode==='rush'?next(m,next(m,s.p,q),q):next(m,s.p,q)))
 return d==null?'':(actionMode==='rush'?'d':'w')+d
}
function draw(instant=false){
 const a=at(choice)
 const r=a?book.peek(a):null
 if(r?.ok){
   const text=explain(r)
   const signal=r.bump?'路线被拦':r.state.phase==='seen'?'行迹将满':r.state.phase==='late'?'时间将尽':r.state.phase==='won'?'可送达':r.seen.length?'行迹 +1':'安全'
   feedback('预览 · '+actLabel(a)+'　'+signal+(text?'。'+text:''),Boolean(r.bump)||r.seen.length>0)
 }else if(r?.why)feedback(r.why,true)
 else if(choice>=0&&tile(m,choice)==='h')feedback('青帘可以躲开远处视线。守卫贴身时仍会看见你。')
 else if(choice>=0&&tile(m,choice)==='D'&&!book.s.gate)feedback('水闸挡路，先踩下铜钮。')
 else feedback(status,book.s.heat>0)
 world.update(book.s,actionMode,choice,r,show,instant)
}
function ui(instant=false){hud();draw(instant)}
function mode(k){
 armed=''
 if(k==='bird'&&!book.s.bag){feedback('纸燕已用完，试试让响板引开守卫。');return}
 actionMode=actionMode===k?'step':k;choice=-1
 status=actionMode==='rush'?'疾行两格。一拍跨过两格，落地的声音会传四格。':actionMode==='bird'?'选一个亮圈落纸燕。声音沿通路走五格，可以绕过墙角。':m.tip
 if(actionMode==='bird'){
   choice=-1
 }
 ui()
}
function load(n){
   if(finish.open)finish.close()
   armed='';index=n;m=towns[n];book=new Book(m)
   choice=-1;actionMode='step'
   status=index===0?'你是红衣信使。先往北走，绕到金色驿印旁。白色箭头标出可以静步的方向。':m.tip
   world.field(m)
   nav();ui(true)
   loaded=true
}
function end(){
 const s=book.s,done=s.phase==='won',stars=grade(m,s)
 if(done){
   record[index]=Math.max(stars,record[index])
   try{localStorage.setItem(slot,JSON.stringify(record))}catch{storage=false}
   nav()
 }
 $('sign').textContent=m.name+'　·　第'+m.sign+'站'
 const last=index===towns.length-1
 $('result').textContent=done?(last?'四关夜渡，信已送达':'驿印送达'):({caught:'撞见巡夜人',seen:'行迹已满',late:'错过了渡船'})[s.phase]
 $('caption').textContent=done?'用了 '+s.t+' 拍，暴露 '+s.exposed+' 拍，投出 '+(m.birds-s.bag)+' 只纸燕。':({caught:'看清守卫下一步会落在哪一格。',seen:'安全度过一拍，行迹会减一。',late:'利用疾行穿过空巷，一拍走两格。'})[s.phase]
 $('rating').textContent=done?'★'.repeat(stars)+'☆'.repeat(3-stars)+(last?'　四站最佳合计 '+record.reduce((a,b)=>a+b,0)+' / 12':'　未暴露和少用纸燕各奖励一枚。'):'可以撤回前一步，再换一种走法。'
 $('travel').hidden=!done
 $('travel').querySelector('span').textContent=last?'再走一程':'下一站'
 $('revise').hidden=false
 finish.showModal()
 $(done?'travel':'revise').focus({preventScroll:true})
}
function go(a){
 const s=book.s
 armed=''
 if(!a||s.phase!=='play')return
 const r=book.go(a)
 if(!r.ok){feedback(r.why,true);return}
 const state=r.state
 if(state.p===m.exit&&state.mask!==m.all)r.missing=true
 const note=explain(r)
 status=note||(s.heat?'已避开视线，行迹减少一格。':state.mask===m.all?'驿印已齐。现在去亮起的水门。':
   tile(m,state.p)==='h'?'藏在青帘下。贴身的守卫仍能发现你。':m.tip)
 choice=-1
 actionMode='step'
 ui()
 if(state.phase!=='play')end()
}
function undo(){
 armed=''
 if(!book.undo())return
 if(finish.open)finish.close()
 status='已撤回一拍。巡线、闸门、纸燕和行迹都恢复了。'
 actionMode='step';choice=-1;ui(true)
}
function reset(){
 armed=''
 if(finish.open)finish.close()
 book.restart();choice=-1;actionMode='step';status='重回出发点。'+m.tip
 ui(true)
}
function markers(){show=!show;armed='';choice=-1;ui()}
function setStill(){
 reduced=!reduced
 world.motion(reduced);ui(true)
}
function pointer(e){return world.find(e.clientX,e.clientY)}
view.addEventListener('pointermove',e=>{
 if(!loaded||finish.open||manual.open||e.pointerType==='touch')return
 const k=pointer(e)
 if(choice!==k){choice=k;draw()}
})
view.addEventListener('pointerleave',e=>{
 if(loaded&&e.pointerType!=='touch'&&choice>=0){choice=-1;draw()}
})
view.addEventListener('click',e=>{
 if(!loaded||finish.open||manual.open)return
 const k=pointer(e),a=at(k)
 if(show&&e.pointerType==='touch'&&a&&armed!==a){
    armed=a;choice=k;draw()
    $('hint').textContent='再点同一格执行，或点眼睛关闭预览。'
    return
 }
 if(a)go(a)
 else feedback(actionMode==='rush'?'请选择直线两格外的金色箭头。':'请点旁边的浅色箭头。远处格子需要逐步接近。')
})
for(let k of ['step','rush','bird'])$(k).onclick=()=>mode(k)
$('guide').onclick=()=>manual.showModal()
$('undo').onclick=undo;$('revise').onclick=undo;$('wait').onclick=()=>go('.')
$('still').onclick=setStill;$('read').onclick=markers
$('reset').onclick=reset;$('again').onclick=reset;$('travel').onclick=()=>load((index+1)%towns.length)
finish.addEventListener('cancel',e=>{e.preventDefault();if(book.s.phase!=='won')undo()})
document.addEventListener('keydown',e=>{
 if(!loaded||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||manual.open)return
 const k=e.key.toLowerCase()
 if(finish.open){
    if(k==='z'){e.preventDefault();undo()}
    if(k==='r'){e.preventDefault();reset()}
    return
 }
 const d=keys[k]
 if(d==null&&!['1','2','f','h','v',' ','escape','z','r','enter'].includes(k))return
 if(k==='enter'&&actionMode!=='bird')return
 e.preventDefault()
 if(e.repeat)return
 if(d!=null){
   if(actionMode==='bird'){
      const candidate=next(m,choice<0?book.s.p:choice,d)
      if(candidate>=0&&lengthTo(m,book.s.p,candidate)<=4){choice=candidate;draw()}
      return
   }
   go((e.shiftKey||actionMode==='rush'?'d':'w')+d)
 }else if(k==='enter'){if(choice>=0)go('f'+choice)}
 else if(k==='h')manual.showModal()
 else if(k==='v')markers()
 else if(k==='1'||k==='escape')mode('step')
 else if(k==='2')mode('rush')
 else if(k==='f')mode('bird')
 else if(k===' ')go('.')
 else if(k==='z')undo()
 else if(k==='r')reset()
})
window.addEventListener('resize',()=>{if(loaded)hud()})
world=buildView(view,reduced)
document.body.dataset.view=world.mode
load(0)
document.body.dataset.ready='1'
