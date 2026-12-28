"""Verify motion in a production portfolio build using Chromium and compositor captures."""
import argparse
import base64
import functools
import json
import math
import re
import shutil
import subprocess
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

import http.server

from verify_colors import Quiet, SITE, SPEC
from verify_navigation import navigation, navigation_performance

PROJECTS = ('sky', 'hazard')
# The independent reference is the recorded Hazard Grid centerline in the portfolio brief assets.
ROUTE = [(5,5),(5,65),(35,65),(35,75),(45,75),(45,65),(35,85),(45,85),
         (55,75),(55,85),(65,85),(65,75),(85,75),(85,85),(95,85),(95,95)]
OBSERVE = """() => {
  const calls = {};
  window.motionCheck = {calls, entries:{}};
  for (const name of ['clearRect','arc']) {
    const original = CanvasRenderingContext2D.prototype[name];
    CanvasRenderingContext2D.prototype[name] = function(...args) {
      const id = this.canvas.id;
      if (id === 'about-motion' || id === 'contact-motion') {
        const frames = calls[id] ??= [];
        if (name === 'clearRect') frames.push({time:performance.now(),dots:[]});
        else frames.at(-1)?.dots.push([...args.slice(0,3),this.globalAlpha]);
      }
      return original.apply(this,args);
    };
  }
  new MutationObserver(records => {
    for (const record of records) {
      const section = record.target.dataset.section;
      if (section && record.oldValue === 'waiting') {
        const entries = motionCheck.entries[section] ??= [];
        entries.push(record.target.dataset.entrance);
      }
    }
  }).observe(document,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['data-entrance']});
}"""
ISOLATE = """
#site-grain,header,footer,#dots,.page-scroll-ui,
[data-section] > :not(.section-art,.feature-motifs) { visibility:hidden!important }
[data-section]:focus-visible { outline-color: transparent!important }
"""


def nearest(point):
    choices = []
    distance = 0
    for start, finish in zip(ROUTE, ROUTE[1:]):
        dx,dy = finish[0]-start[0],finish[1]-start[1]
        length = math.hypot(dx,dy)
        t = max(0,min(1,((point[0]-start[0])*dx+(point[1]-start[1])*dy)/length**2))
        choices.append((math.dist(point[:2], (start[0]+dx*t,start[1]+dy*t)),distance+t*length))
        distance += length
    error, progress = min(choices)
    return error, progress/distance


def pixels(path, background):
    image = Image.open(path).convert('RGB')
    difference = ImageChops.difference(image,Image.new('RGB',image.size,background)).convert('L')
    return sum(difference.histogram()[3:])


def capture(page, out, name):
    path = out/f'{name}.png'
    if not hasattr(page,'_motion_cdp'):
        page._motion_cdp=page.context.new_cdp_session(page)
    data=page._motion_cdp.send('Page.captureScreenshot',{'captureBeyondViewport':False})
    path.write_bytes(base64.b64decode(data['data']))
    return path


def go(page, name):
    page.locator('[data-section=hero]' if name=='hero' else '#'+name).evaluate("e=>{window.scrollTo(0,scrollY+e.getBoundingClientRect().top);dispatchEvent(new Event('scroll'))}")


def ready(page, url):
    page.goto(url, wait_until='load')
    page.wait_for_function("document.documentElement.dataset.motion && document.documentElement.dataset.palette")
    page.evaluate('document.fonts.ready')
    assert page.locator('html').get_attribute('data-color-check') is None, 'color debug flag is on'


def setup(browser, url, w, h, theme, reduced=False):
    page = browser.new_page(viewport={'width':w,'height':h}, color_scheme=theme,
                            reduced_motion='reduce' if reduced else 'no-preference', has_touch=w<768)
    page.add_init_script("("+OBSERVE+")()")
    page.clock.install()
    ready(page,url)
    page.clock.pause_at(page.evaluate('new Date(Date.now()+80).toISOString()'))
    return page


def frames(page, name):
    return page.evaluate("id=>motionCheck.calls[id]??[]", name+'-motion')


def last_dot(page, name):
    return frames(page,name)[-1]['dots'][-1]


def vector(page):
    return page.locator('.feature-motif').evaluate_all("""nodes=>nodes.map(e=>({
      name:e.dataset.motif,opacity:Number(getComputedStyle(e).opacity),
      visible:getComputedStyle(e).visibility==='visible'}))""")


def about(page, out, background):
    go(page,'about')
    page.clock.run_for(5000)
    canvas = page.locator('#about-motion')
    assert canvas.is_visible() and min(canvas.evaluate('e=>[e.width,e.height]'))>1, 'About canvas is hidden or empty'
    capture(page,out,'about-page')
    page.add_style_tag(content=ISOLATE)
    first = capture(page,out,'about-0')
    before = frames(page,'about')
    assert before and before[-1]['dots'], 'About has no drawn frames'
    dot = before[-1]['dots'][-1]
    page.clock.run_for(2000)
    capture(page,out,'about-2000')
    after = frames(page,'about')
    assert len(after)>len(before) and len(after)-len(before)<=61, 'About exceeds the 30 fps cap or does not draw'
    p,q = nearest(dot),nearest(after[-1]['dots'][-1])
    assert p[0]<.1 and q[0]<.1 and .085<q[1]-p[1]<.115, (p,q,'About dot did not follow the route')
    page.clock.run_for(18000)
    capture(page,out,'about-20000')
    loop = nearest(last_dot(page,'about'))
    assert loop[0]<.1 and abs(loop[1]-p[1])<.015, (p,loop,'About loop is not 20 seconds')
    rgb = Image.open(first).convert('RGB')
    x,y = canvas.bounding_box()['x'],canvas.bounding_box()['y']
    bounds=canvas.bounding_box()
    ink = (193,215,237)
    for col,row in ((.15,.05),(.25,.05),(.25,.35)):
        cell = rgb.getpixel((round(x+bounds['width']*col),round(y+bounds['height']*row)))
        effective = math.dist(cell,background)/math.dist(ink,background)
        # An 8-bit canvas can quantize an 8% blend by one channel level.
        assert .076<=effective<=.144, (cell,effective,'About cells outside the 8–14% ice-blue blend')
    assert pixels(first,background)>100, 'About pattern is absent from rendered pixels'
    go(page,'hero')
    page.clock.run_for(1600)
    stationary = len(frames(page,'about'))
    page.clock.run_for(2000)
    assert len(frames(page,'about'))==stationary, 'About draws offscreen'
    go(page,'about')
    page.clock.run_for(1500)
    page.locator('#motion').evaluate('e=>e.click()')
    still = capture(page,out,'about-off')
    page.clock.run_for(1250)
    assert ImageChops.difference(Image.open(still),Image.open(capture(page,out,'about-off-later'))).getbbox() is None, 'About moves with Animations off'


def start_featured(page):
    go(page,'featured')
    for _ in range(30):
        page.clock.run_for(16)
        if page.locator('#featured').get_attribute('data-entrance')=='playing':
            return
    raise AssertionError('Featured did not enter at its visibility threshold')


def same_image(left,right):
    return ImageChops.difference(Image.open(left).convert('RGB'),Image.open(right).convert('RGB')).getbbox() is None


def drawing(page, out, background, project):
    for _ in range(PROJECTS.index(project)):
        page.locator('#feature-next').evaluate('e=>e.click()')
    page.add_style_tag(content=ISOLATE+'#site-backdrop{background:rgb'+str(background)+'!important}')
    start_featured(page)
    previous=0
    counts, motion, coverage = [], [], []
    heading=page.locator('#featured h2')
    for elapsed in (0,300,600,1000,1500,2500):
        page.clock.run_for(elapsed-previous)
        previous=elapsed
        counts.append(int(page.locator('#featured .section-number span').text_content()))
        motion.append(heading.evaluate(
            "e=>Array.from(e.querySelectorAll('div')).some(n=>getComputedStyle(n).transform!=='none')"))
        capture(page,out,f'{project}-draw-{elapsed}')
        # Exclude filled terrain for the line coverage measurement. Otherwise
        # a dark filled region can register every pixel before its lines are drawn.
        if elapsed<=1000:
            style=page.add_style_tag(content='.feature-motif [data-fill]{visibility:hidden!important}')
            coverage.append(pixels(capture(page,out,f'{project}-strokes-{elapsed}'),background))
            style.evaluate('e=>e.remove()')
    assert coverage[0]<coverage[1]<coverage[2]<coverage[3], (project,coverage,'Motif strokes did not draw in')
    assert coverage[-1]>100 and same_image(out/f'{project}-draw-1500.png',out/f'{project}-draw-2500.png'), (project,'Motif is absent or does not settle')
    assert len(set(counts))>=3 and counts[0]<counts[-1]==4, (project,counts,'Featured counter did not count up')
    assert any(motion[:4]) and not motion[-1], (project,motion,'Featured title did not resolve')


def featured(page, out, background):
    page.add_style_tag(content=ISOLATE+'#site-backdrop{background:rgb'+str(background)+'!important}')
    start_featured(page)
    page.clock.run_for(1650)
    settled_images=[capture(page,out,'sky-settled')]
    for project in PROJECTS[1:]:
        page.locator('#feature-next').evaluate('e=>e.click()')
        previous=0
        exposures=[]
        for elapsed in (0,150,300,600,1250):
            page.clock.run_for(elapsed-previous)
            previous=elapsed
            exposures.append(capture(page,out,f'{project}-blend-{elapsed}'))
            motifs=vector(page)
            if elapsed in (150,300):
                assert len(motifs)==2 and all(0<e['opacity']<1 and e['visible'] for e in motifs), (project,elapsed,motifs)
            if elapsed==600:
                assert all(e['opacity']>=.95 if e['name']==project else e['opacity']<=.05 for e in motifs), (project,elapsed,motifs)
        assert vector(page)==[{'name':project,'opacity':1,'visible':True}], (project,vector(page))
        for intermediate in exposures[1:3]:
            assert all(not same_image(intermediate,frame) for frame in (settled_images[-1],exposures[-1]))
        settled_images.append(exposures[-1])
    for i,left in enumerate(settled_images):
        for right in settled_images[i+1:]:
            assert not same_image(left,right), 'Featured motifs are identical'
    page.locator('#feature-prev').evaluate('e=>e.click()')
    page.clock.run_for(300)
    page.locator('#feature-next').evaluate('e=>e.click()')
    page.clock.run_for(650)
    assert vector(page)==[{'name':'hazard','opacity':1,'visible':True}], 'Interrupted motif switch left multiple layers'
    page.locator('#motion').evaluate('e=>e.click()')
    page.locator('#feature-next').evaluate('e=>e.click()')
    assert vector(page)==[{'name':'sky','opacity':1,'visible':True}], 'Featured transition played with Animations off'


def on_frontier(point):
    controls = (((14,84),(22,59),(28,40),(43,28)),((43,28),(58,16),(69,18),(92,16)))
    for segment in controls:
        for k in range(201):
            t=k/200
            u=1-t
            weights=(u**3,3*u*u*t,3*u*t*t,t**3)
            reference=tuple(sum(weight*coord for weight,coord in zip(weights,axis)) for axis in zip(*segment))
            if math.dist(point[:2],reference)<.4:
                return True
    return False

def contact(page, out):
    go(page,'contact')
    page.clock.run_for(2800)
    page.add_style_tag(content=ISOLATE)
    capture(page,out,'contact-0')
    a = frames(page,'contact')[-1]['dots']
    page.clock.run_for(2000)
    capture(page,out,'contact-2000')
    b = frames(page,'contact')[-1]['dots']
    assert len(a)>=17 and len(b)>=17, 'Contact scatter/curve dots are absent'
    assert all(0<math.dist(x[:2],y[:2])<3 for x,y in zip(a[:-1],b[:-1])), 'Contact scatter does not drift gently'
    assert b[-1][0]>a[-1][0]+5 and b[-1][1]<a[-1][1] and all(on_frontier(point) for point in (a[-1],b[-1])), 'Contact point does not travel up the curve'
    go(page,'hero')
    page.clock.run_for(1600)
    n=len(frames(page,'contact'))
    page.clock.run_for(1000)
    assert len(frames(page,'contact'))==n, 'Contact draws offscreen'


def reduced(page, out):
    for name in ('about','contact'):
        go(page,name)
        page.clock.run_for(450)
        canvas = page.locator('#'+name+'-motion')
        a = canvas.evaluate('e=>e.toDataURL()')
        n = len(frames(page,name))
        page.clock.run_for(1300)
        assert n and len(frames(page,name))==n and canvas.evaluate('e=>e.toDataURL()')==a, (name,'reduced motion canvas is not still')
    go(page,'featured')
    page.clock.run_for(250)
    for i, name in enumerate(PROJECTS):
        if i: page.locator('#feature-next').evaluate('e=>e.click()')
        assert vector(page)==[{'name':name,'opacity':1,'visible':True}], (name,'reduced motion has a transitional motif state')
        assert page.locator('#featured .section-number span').text_content()=='04'
        assert page.locator('.feature-motif [data-draw][stroke-dashoffset],.feature-motif [data-fill][opacity],.feature-motif [data-line-fade][opacity]').count()==0
        capture(page,out,'reduced-'+name)
    assert not any('playing' in x for x in page.evaluate('Object.values(motionCheck.entries)')), 'Entrance animation played under reduced motion'


def phone_art(browser, url, width, height, theme, dest, reduced=False):
    page = browser.new_page(viewport={'width':width,'height':height}, color_scheme=theme,
                            has_touch=True, reduced_motion='reduce' if reduced else 'no-preference')
    requests = []
    page.on('request',lambda request: requests.append(request.url))
    page.add_init_script("("+OBSERVE+")()")
    try:
        ready(page,url)
        assert page.locator('html').get_attribute('data-phone') is not None
        assert page.locator('.hero-shell .slot[data-glyph]').count()==0, 'Phone played the name scramble'
        assert page.locator('#dots').is_hidden(), 'Phone initialized the desktop dot canvas'
        assert not any(re.search(r'/assets/portfolio-[\w-]+\.js',request) for request in requests), requests
        assert not page.locator('#page-scrollbar').is_visible(), 'Phone uses the desktop scrollbar'
        assert page.locator('#contact footer').count()==1, 'Phone controls are outside Contact'
        assert page.locator('#contact footer').evaluate("footer=>getComputedStyle(footer).position")!='fixed'
        if theme=='light':
            assert page.locator('#contact footer').evaluate("footer=>getComputedStyle(footer).opacity")=='0', 'Contact controls appear over the cream backdrop'
        assert page.locator('#clock .roll-letter').count()==0, 'Phone clock rolls its digits'
        assert page.locator('nav').evaluate("e=>parseFloat(getComputedStyle(e).columnGap)")>=16
        assert page.locator('main').evaluate("e=>e.scrollWidth<=document.documentElement.clientWidth"), 'Phone page scrolls horizontally'
        page.keyboard.press('Tab')
        assert page.locator(':focus').text_content()=='Skip to content'
        assert page.locator('.skip-link').bounding_box()['y']>=0
        page.keyboard.press('Enter')
        page.wait_for_function("document.activeElement===document.querySelector('main')")
        for name in ('hero','projects'):
            go(page,name)
            page.wait_for_function("name=>document.documentElement.dataset.palette===name",arg=name)
            dot_style=page.locator('[data-section='+name+']').evaluate("e=>getComputedStyle(e,'::before').backgroundImage")
            assert dot_style.startswith('url("data:image/svg+xml'), (name,dot_style)
        for name in ('about','contact'):
            go(page,name)
            canvas = page.locator('#'+name+'-motion')
            page.wait_for_function("id=>(motionCheck.calls[id]??[]).some(frame=>frame.dots.length)",arg=name+'-motion')
            first = canvas.evaluate('e=>e.toDataURL()')
            page.wait_for_timeout(1550)
            drawn = frames(page,name)
            assert len(drawn)>= (1 if reduced else 8), (name,len(drawn),'Phone entrance did not draw')
            assert drawn[-1]['dots'], (name,'Phone entrance settled with a blank canvas')
            image = canvas.evaluate('e=>e.toDataURL()')
            if not reduced:
                assert first!=image, (name,'Entrance did not change the painted canvas')
            page.wait_for_timeout(1100)
            assert len(frames(page,name))==len(drawn) and canvas.evaluate('e=>e.toDataURL()')==image, (name,'Phone canvas kept animating after it settled')
            capture(page,dest,'phone-'+name+('-reduced' if reduced else ''))
        go(page,'featured')
        assert page.locator('.frame-back').is_hidden()
        front = page.locator('.frame-front img')
        page.wait_for_function("document.querySelector('.frame-front img').complete && document.querySelector('.frame-front img').naturalWidth")
        assert front.evaluate("""img=>Math.abs(img.clientWidth/img.clientHeight-img.naturalWidth/img.naturalHeight)<.03""")
        for index,name in enumerate(PROJECTS):
            if index:
                page.locator('#feature-next').evaluate('e=>e.click()')
            art=page.locator('[data-motif='+name+']')
            if not reduced and index:
                art.wait_for()
                assert art.get_attribute('data-draw-state') in ('playing','settled')
            page.locator('[data-motif='+name+'][data-draw-state=settled]').wait_for()
            before=art.inner_html()
            page.wait_for_timeout(450)
            assert art.inner_html()==before and art.evaluate('svg=>!svg.getAnimations({subtree:true}).length'), (name,'Phone motif kept animating')
            capture(page,dest,'phone-'+name+('-reduced' if reduced else ''))
        go(page,'projects')
        assert page.locator('#filters').evaluate("""filters=>{
            const rows = new Set([...filters.querySelectorAll('button')].map(e=>e.getBoundingClientRect().top));
            const catalog=document.querySelector('#catalog').getBoundingClientRect();
            const area=document.querySelector('.index-layout').getBoundingClientRect();
            return (innerWidth>=768 || rows.size>1) && Math.abs(catalog.width-area.width)<1 &&
                filters.getBoundingClientRect().bottom<catalog.top;
        }"""), 'Phone filters do not flow above a full-width list'
        if reduced:
            assert not any('playing' in x for x in page.evaluate('Object.values(motionCheck.entries)')), 'Phone entrance played under reduced motion'
    finally:
        page.context.close()


def historical(page, out):
    # Use the browser's own scroll and intersection delivery on older builds.
    page.clock.resume()
    go(page,'about')
    page.wait_for_function("(motionCheck.calls['about-motion']??[]).length>20")
    capture(page,out,'historical-about')
    assert page.locator('#about-motion').is_visible(), 'About canvas is hidden'
    go(page,'featured')
    page.wait_for_function("document.querySelector('#featured').dataset.entrance==='playing'")
    assert int(page.locator('#featured .section-number span').text_content())<4, 'Featured counter did not start'
    page.wait_for_function("getComputedStyle(document.querySelector('.feature-motif')).visibility==='visible'")
    drawing = page.locator('.feature-motif path').evaluate_all(
        "paths=>paths.some(path=>parseFloat(getComputedStyle(path).strokeDashoffset)>0)")
    capture(page,out,'historical-featured')
    page.wait_for_function("document.querySelector('#featured').dataset.entrance==='settled'")
    page.locator('#feature-next').evaluate('e=>e.click()')
    page.wait_for_function("""Array.from(document.querySelectorAll('.feature-motif')).length===2 &&
      Array.from(document.querySelectorAll('.feature-motif')).every(e=>{
        const opacity=Number(getComputedStyle(e).opacity);
        return opacity>0 && opacity<1;
      })""")
    assert drawing, 'Featured entrance replaces path drawing with a whole-layer translation'


def input_modes(browser, url, w, h, theme):
    page = browser.new_page(viewport={'width':w,'height':h}, color_scheme=theme, has_touch=True)
    page.add_init_script('('+OBSERVE+')()')
    page.set_default_timeout(6000)
    cdp = page.context.new_cdp_session(page)
    root = url.split('#')[0].rstrip('/')+'/'
    def entered(name):
        page.wait_for_function("""name=>motionCheck.entries[name]?.includes('playing') &&
          document.querySelector('[data-section='+name+']').dataset.entrance==='settled'""",arg=name)
        assert page.evaluate("name=>motionCheck.entries[name]",name)==['playing'],(name,page.evaluate('motionCheck.entries'))
    def start():
        page.goto('about:blank')
        ready(page,root)
    def pending(name):
        page.locator('#'+name).evaluate("""e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-innerHeight*.65-44)""")
        page.wait_for_timeout(90)
        assert page.locator('#'+name).get_attribute('data-entrance')=='waiting'
    def swipe():
        for phase,y in [('touchStart',560),('touchMove',500),('touchMove',440),('touchMove',380),('touchEnd',0)]:
            cdp.send('Input.dispatchTouchEvent',{'type':phase,'touchPoints':[{'x':150,'y':y}] if y else []})
            page.wait_for_timeout(65)
    try:
        for anchor,name in [('about','about'),('experience','experience'),('featured','featured'),('work','projects'),('contact','contact')]:
            page.goto('about:blank')
            ready(page,root+'#'+anchor)
            entered(name)
        for name in ('about','featured'):
            for mode in ('slow wheel','fast flick','PageDown','Space','touch','nav link','reload','drag','marker'):
                if mode in ('drag','marker') and w<768:
                    continue
                try:
                    start()
                    if mode in ('slow wheel','fast flick','PageDown','Space','touch'):
                        pending(name)
                        if mode=='touch': swipe()
                        elif mode in ('PageDown','Space'): page.keyboard.press(mode)
                        else:
                            for _ in range(4 if mode=='slow wheel' else 1):
                                page.mouse.wheel(0,22 if mode=='slow wheel' else 415)
                                page.wait_for_timeout(22)
                    elif mode=='nav link':
                        page.locator(f'nav [href="#{name}"]').click()
                    elif mode=='reload':
                        go(page,name)
                        entered(name)
                        page.reload()
                        page.wait_for_function("document.documentElement.dataset.motion && document.documentElement.dataset.palette")
                    elif mode=='drag':
                        track=page.locator('#page-scrollbar').bounding_box()
                        thumb=page.locator('.page-scroll-thumb').bounding_box()
                        fraction=page.locator('#'+name).evaluate("e=>(e.getBoundingClientRect().top+scrollY)/(document.documentElement.scrollHeight-innerHeight)")
                        x=track['x']+track['width']/2
                        page.mouse.move(x,thumb['y']+thumb['height']/2)
                        page.mouse.down()
                        page.mouse.move(x,track['y']+thumb['height']/2+fraction*(track['height']-thumb['height']),steps=6)
                        page.mouse.up()
                    else:
                        track=page.locator('#page-scrollbar').bounding_box()
                        page.mouse.move(track['x']+track['width']/2,track['height']/2)
                        label = 'Games' if name == 'featured' else name.title()
                        page.locator(f'.page-scroll-markers [aria-label="{label}"]').click(force=True)
                    entered(name)
                    go(page,'hero')
                    page.wait_for_timeout(100)
                    go(page,name)
                    page.wait_for_timeout(180)
                    assert page.locator('#'+name).get_attribute('data-entrance')=='settled'
                    assert page.evaluate("name=>motionCheck.entries[name]",name)==['playing']
                except Exception as exc:
                    raise AssertionError(f'{name} via {mode}: {exc}') from exc
    finally:
        page.context.close()



def verify_case(case, url, out, history, modes):
    w,h,theme = case
    dest=out/f'{w}x{h}-{theme}'
    dest.mkdir(parents=True,exist_ok=True)
    errors={}
    checks = [('history',historical,False)] if history else [
        ('about',lambda p,d:about(p,d,tuple(bytes.fromhex(SPEC[theme][1]))),False),
        ('featured',lambda p,d:featured(p,d,tuple(bytes.fromhex(SPEC[theme][3]))),False),
        ('contact',contact,False),('reduced',reduced,True)]
    if not history and w>=768:
        background=tuple(bytes.fromhex(SPEC[theme][3]))
        checks.extend((name+' draw',functools.partial(drawing,background=background,project=name),False) for name in PROJECTS)
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome')
        if w < 768 and not history:
            checks = []
            for reduced_motion in (False,True):
                name='phone reduced' if reduced_motion else 'phone settled effects'
                try:
                    phone_art(browser,url,w,h,theme,dest,reduced_motion)
                except Exception as exc:
                    errors[name]=str(exc)
                print(f'{dest.name} {name}: {errors.get(name,"PASS")}',flush=True)
        for name, check, reduced_motion in checks:
            page=None
            try:
                page=setup(browser,url,w,h,theme,reduced_motion)
                check(page,dest)
            except Exception as exc:
                errors[name]=str(exc)
            finally:
                if page: page.context.close()
            print(f'{dest.name} {name}: {errors.get(name,"PASS")}',flush=True)
        if modes and not history:
            try:
                input_modes(browser,url,w,h,theme)
            except Exception as exc:
                errors['input modes']=str(exc)
            print(f'{dest.name} input modes: {errors.get("input modes","PASS")}',flush=True)
        if modes and not history:
            try:
                navigation(browser,url,w,h,theme,dest)
            except Exception as exc:
                errors['navigation']=str(exc)
            print(f'{dest.name} navigation: {errors.get("navigation","PASS")}',flush=True)
        browser.close()
    return {'case':dest.name,'errors':errors}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url')
    parser.add_argument('--dist',type=Path,default=SITE/'dist')
    parser.add_argument('--build',action='store_true')
    parser.add_argument('--no-build',dest='build',action='store_false',help='Use the existing production build.')
    parser.add_argument('--effects-only',action='store_true',help='Skip physical input and anchor traversal checks.')
    parser.add_argument('--history',action='store_true',help='Probe the reported behavior for git bisect.')
    parser.add_argument('--out',type=Path,default=SITE/'screenshots'/'motion-check')
    parser.set_defaults(build=False)
    args=parser.parse_args()
    if args.build and not args.url and args.dist == SITE/'dist':
        subprocess.run([shutil.which('pnpm') or 'pnpm','build'],cwd=SITE,check=True)
    if not args.url:
        dist = args.dist.resolve()
        assert (dist/'index.html').is_file(), 'No production build'
        enabled = re.compile(r'<[^>]+\sdata-color-check(?:\s|=|>)|dataset\.colorCheck\s*=|setAttribute\([\'"]data-color-check')
        assert not any(enabled.search(f.read_text(encoding='utf-8')) for f in dist.rglob('*') if f.suffix in ('.js','.html')), 'Color debug exposure enabled in dist'
        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=dist))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}'
    else:
        server=None
        url=args.url
    args.out.mkdir(parents=True,exist_ok=True)
    cases = [(1440,900,'light')] if args.history else [(w,h,t) for w,h in ((390,844),(1440,900)) for t in ('light','dark')]
    try:
        with ThreadPoolExecutor(max_workers=2) as pool:
            rows=list(pool.map(lambda case:verify_case(case,url,args.out,args.history,not args.effects_only),cases))
        if not (args.effects_only or args.history):
            with sync_playwright() as p:
                browser=p.chromium.launch(channel='chrome')
                for (w,h,theme), row in zip(cases,rows):
                    try:
                        navigation_performance(browser,url,w,h,theme)
                    except Exception as exc:
                        row['errors']['navigation 4x CPU']=str(exc)
                    print(f"{row['case']} navigation 4x CPU: {row['errors'].get('navigation 4x CPU','PASS')}",flush=True)
        (args.out/'results.json').write_text(json.dumps(rows,indent=2),encoding='utf-8')
        return int(any(row['errors'] for row in rows))
    finally:
        if server: server.shutdown()


if __name__=='__main__':
    raise SystemExit(main())
