"""Play by the published controls. DOM attributes are observations only."""
from pathlib import Path
from functools import lru_cache
import sys,json,math,subprocess
directions=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft']
root=Path(__file__).resolve().parents[1]

def traces(kit=root):
    r=subprocess.run(['node','states.mjs'],cwd=kit/'tests',check=True,capture_output=True,timeout=25)
    return json.loads(r.stdout)
def state(t):
    return t.locator('#view').get_attribute('data-state')
def lint(t,key):
    width=t.evaluate('Math.max(0,document.documentElement.scrollWidth-innerWidth)')
    assert width==0,(key,width)
    errs=t.evaluate("""()=>Array.from(document.querySelectorAll('button,h1,h2,#tasks,#view,#ledger,#name,.tools,.briefhead,.threat,#keyline,.pulse,.hint,dialog[open],#story')).filter(el=>{
      let r=el.getBoundingClientRect()
      return r.width>0 && r.height>0 && (r.x<-.7||r.right>innerWidth+.7||(el.scrollWidth>el.clientWidth+1&&el.tagName!=='DIALOG'))
    }).map(e=>[e.tagName,e.id,e.clientWidth,e.scrollWidth])""")
    assert not errs,(key,errs)
    if t.viewport_size['width']>=866:
        rects=t.evaluate("""()=>['.mast','.cap','#view','#keyline','footer','.paper','.pulse','.actions'].map(selector=>{let r=document.querySelector(selector).getBoundingClientRect();return [r.top,r.bottom]})""")
        for i,j in [(0,1),(1,2),(2,3),(3,4),(0,5),(5,6),(6,7),(7,4)]:
            assert rects[i][1]<=rects[j][0]+.7,(key,i,j,rects)
    return True
def point(t,width,height,i,flat=False):
    r=t.locator('#view').bounding_box()
    assert r
    w,h=int(r['width']),int(r['height'])
    x,z=(i%width)-(width-1)*.5,i//width-(height-1)*.5
    if flat:
        unit=min(w/(width+.46),h/(height+.55))
        return r['x']+w*.5+unit*x,r['y']+h*.5+unit*z-.035*.46*unit
    ox,oy,oz=(.142,1.82,1.15) if w/h<1.18 else (.168,1.25,1.18)
    edge=math.hypot(ox,oz)
    vertical=oy/math.hypot(edge,oy)
    f=ox/edge;u=oz/edge
    unit=min(w/((width+.82)*u+(height+.85)*f+.31),h/(((width+.95)*f+(height+.98)*u)*vertical+1.65+.32))
    return (r['x']+w*.5+unit*(x*u-z*f),
            r['y']+h*.5+unit*(.08+(x*f+z*u)*vertical-.035*math.sqrt(1-vertical*vertical)))
def real(t,R,i,mobile=False,flat=False):
    em=R['moves'][i];s=R['states'][i]
    a=em['a'];loc=int(s.split('|')[1]);w=R['w']
    def button(n):t.locator('#'+n).tap() if mobile else t.locator('#'+n).click()
    if mobile:
        if a=='.':button('wait')
        else:
            if a.startswith('d'):button('rush')
            if a.startswith('f'):button('bird')
            target=em['path'][-1]if a[0]!='f'else int(a[1:])
            t.locator('#view').scroll_into_view_if_needed()
            t.touchscreen.tap(*point(t,w,R['h'],target,flat))
    elif a=='.':t.keyboard.press('Space')
    elif a.startswith('f'):
        t.keyboard.press('f')
        target=int(a[1:]);dx=target%w-loc%w;dy=target//w-loc//w
        for _ in range(abs(dx)):t.keyboard.press(directions[1 if dx>0 else 3])
        for _ in range(abs(dy)):t.keyboard.press(directions[2 if dy>0 else 0])
        t.keyboard.press('Enter')
    else:t.keyboard.press(('Shift+'if a[0]=='d'else '')+directions[int(a[1])])
    assert state(t)==R['states'][i+1],(R['id'],i,a,R['states'][i+1],state(t),t.locator('#feed').inner_text())
def perform(t,runs,mode='keyboard',keep=None,lintall=False,flat=False):
    assert t.locator('body').get_attribute('data-view')==('2D'if flat else '3D')
    touch=mode=='touch'
    for k,r in enumerate(runs):
        assert state(t)==r['states'][0]
        if keep:keep(t,f'{mode}-start-{k}')
        lint(t,(k,0))
        for i in range(len(r['moves'])):
            real(t,r,i,touch,flat)
            if lintall:lint(t,(k,i+1))
            if keep and i in [4,len(r['moves'])-3,len(r['moves'])-1]:
                keep(t,f'{mode}-s{k}-{i+1}')
        assert t.locator('#finish').is_visible()
        assert t.locator('#rating').inner_text().startswith('★★★')
        # Restore the final snapshot by playing the last input again, even after a win.
        if touch:t.locator('#revise').tap()
        else:t.keyboard.press('z')
        assert state(t)==r['states'][-2]
        real(t,r,len(r['moves'])-1,touch,flat)
        assert t.locator('#finish').is_visible()
        assert t.locator('#rating').inner_text().startswith('★★★')
        print(mode,'level',k+1,'commands',len(r['moves']),'stars 3 PASS',flush=True)
        if k!=len(runs)-1:
            if touch:t.locator('#travel').tap()
            else:t.keyboard.press('Enter')
    assert t.locator('#result').inner_text().startswith('四关')
    assert '12 / 12' in t.locator('#rating').inner_text()
    print('UI',mode,'four levels',sum(len(r['moves'])for r in runs),'beats PASS',flush=True)
