"""Optional real-browser regression. Requires Python Playwright and offline Chromium.
Uses fresh contexts. Neither an account, a user profile nor a network service is used.
Run from the kit root. Set CHROME_BIN if using a separate local Chromium executable.
"""
import argparse, contextlib, os, platform, sys, importlib.metadata
from pathlib import Path
from playwright.sync_api import sync_playwright
from controls import traces, perform, lint, point, state, real

kit=Path(__file__).resolve().parents[1]
sizes=[(320,680),(360,780),(375,812),(390,844),(412,915),(540,770),(768,1024),
       (844,390),(865,715),(866,615),(899,655),(992,695),(1024,768),
       (1194,834),(1280,720),(1366,768),(1440,900),(1536,864),(1920,1080)]
features="""(()=>{
Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage unavailable')}})
const proto=HTMLCanvasElement.prototype,fn=proto.getContext
proto.getContext=function(kind,...args){return kind==='webgl2'?null:fn.call(this,kind,...args)}
})()"""
@contextlib.contextmanager
def sample(browser,w=1440,h=900,touch=False,flat=False,still=True):
    errors=[];remote=[]
    ctx=browser.new_context(viewport=dict(width=w,height=h),offline=True,has_touch=touch,is_mobile=touch,
        locale='zh-CN',reduced_motion='reduce'if still else 'no-preference')
    try:
        entry=(kit/'index.html').as_uri()
        def permit(route):
            url=route.request.url
            if url==entry or url.startswith(('data:','blob:')):route.continue_()
            else:remote.append(url[:125]);route.abort()
        ctx.route('**/*',permit)
        if flat:ctx.add_init_script(features)
        t=ctx.new_page()
        t.on('pageerror',lambda e:errors.append(str(e)[:192]))
        t.on('console',lambda m:errors.append(m.text[:130])if m.type=='error'else None)
        t.set_default_timeout(12000)
        t.goto(entry)
        t.locator('body[data-ready="1"]').wait_for(timeout=25000)
        assert t.locator('#still').get_attribute('aria-pressed')==str(still).lower()
        if flat:assert '本次会话' in t.locator('#safe').inner_text()
        yield t
        assert not errors and not remote,(errors,remote)
    finally:ctx.close()

def layouts(b):
    with sample(b,still=False) as t:
        original=state(t)
        t.wait_for_timeout(475)
        assert state(t)==original
        t.locator('#still').click()
        for w,h in sizes:
            t.set_viewport_size(dict(width=w,height=h))
            t.wait_for_timeout(100)
            lint(t,(w,h))
            t.keyboard.press('h')
            assert t.locator('#manual').is_visible()
            lint(t,('manual',w,h))
            t.keyboard.press('ArrowRight')
            assert state(t)==original
            t.keyboard.press('Escape')
            assert not t.locator('#manual').is_visible()
            assert t.locator('#view').bounding_box()['width']>=274
        print('OK responsive playfield + manual ·',len(sizes),'viewports')
def failures(b):
    with sample(b,w=1280,h=720)as t:
        k=t.keyboard.press;fresh=state(t)
        for a in ['Shift+ArrowRight','f','Enter','Escape','z']:
            k(a);assert state(t)==fresh
        for phase,actions in [
           ('caught',['d','Shift+ArrowUp','Shift+ArrowRight','Shift+ArrowUp']),
           ('seen',['d','Shift+ArrowUp','Shift+ArrowRight','w','s']),
           ('late',['Space']*24)]:
            for a in actions:
                old=state(t);k(a)
            assert state(t).split('|')[8]==phase,(phase,state(t))
            assert t.locator('#finish').is_visible()
            assert not t.locator('#travel').is_visible()
            locked=state(t)
            k('ArrowLeft');assert state(t)==locked
            k('z');assert state(t)==old
            k(actions[-1]);assert state(t)==locked
            t.locator('#again').click()
            assert state(t)==fresh
        print('OK blocked actions, caught, seen, late, undo, replay, reset')
def previews(b,r):
    with sample(b,390,844,True) as t:
        t.locator('#read').tap()
        for i in range(2):
            if i:t.locator('#rush').tap()
            t.locator('#view').scroll_into_view_if_needed()
            p=point(t,r['w'],r['h'],r['moves'][i]['path'][-1])
            t.touchscreen.tap(*p)
            assert state(t)==r['states'][i]
            assert '预览' in t.locator('#feed').inner_text()
            t.touchscreen.tap(*p)
            assert state(t)==r['states'][i+1]
        t.locator('#undo').tap()
        assert state(t)==r['states'][1]
        t.locator('#reset').tap()
        assert state(t)==r['states'][0]
        print('OK touch preview, confirm, undo, reset')

def run():
    ap=argparse.ArgumentParser()
    ap.add_argument('case',nargs='?',choices=['layout','edge','keyboard','touch','flat','all'],default='all')
    s=ap.parse_args().case
    if not __debug__:raise SystemExit('Python assertions must be enabled.')
    print('Python',platform.python_version(),'Playwright',importlib.metadata.version('playwright'),platform.system(),platform.machine(),flush=True)
    runs=traces()
    with sync_playwright()as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN')or None,headless=True,chromium_sandbox=True,
            args=['--disable-background-networking','--disable-component-update','--disable-breakpad',
            '--disable-sync','--disable-extensions','--disable-crash-reporter','--no-first-run',
            '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        try:
            print('Chromium',b.version,'offline',flush=True)
            if s in ('all','layout'):layouts(b)
            if s in ('all','edge'):failures(b);previews(b,runs[0])
            for label in ('keyboard','touch','flat'):
                if s not in ('all',label):continue
                touch=label!='keyboard';flat=label=='flat'
                w,h=(375,812)if flat else (390,844)if touch else (1440,900)
                with sample(b,w,h,touch,flat)as t:
                    print('Case',label,w,h,flush=True)
                    perform(t,runs,'touch' if touch else 'keyboard',lintall=True,flat=flat)
                    t.locator('#travel').tap() if touch else t.keyboard.press('Enter')
                    assert state(t)==runs[0]['states'][0]
        finally:b.close()
    print('OK',s)
if __name__=='__main__':run()
