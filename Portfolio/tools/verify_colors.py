"""Pixel regression for the production build. Install playwright, Pillow and Chrome first."""
from concurrent.futures import ThreadPoolExecutor
import base64
import argparse
import functools
import html
import http.server
import io
import itertools
import json
import math
import threading
import subprocess
import shutil
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parents[1]
NAMES = ['hero', 'about', 'experience', 'featured', 'projects', 'contact']
SPEC = dict(light=['f6f4ec','ff4d00','c1d7ed','0f7c3d','0a0a0a','3a5dae'],
            dark=['0a0a0a','ff4d00','c1d7ed','0a5a2b','0a0a0a','34539c'])
# Keep the actual section boxes and pseudo backgrounds painted. Suppress foreground
# content only for the pixel exposure. Layout and computed ink colors are preserved.
DEBUG = """html[data-color-check] :is(header,footer,.page-scroll-ui,#credit-bar,#dots,
[data-section] > *),html[data-color-check] body::before {visibility:hidden!important}
html[data-color-check] [data-section]:focus-visible {outline-color:transparent!important}
html[data-color-check] [data-section] * {visibility:hidden!important}"""
INK = """() => {
  window.colorCheckIds ??= new WeakMap();
  window.colorCheckSeq ??= 0;
  return Array.from(document.querySelectorAll('[data-section] *'))
    .filter(e=>Array.from(e.childNodes).some(n=>n.nodeType===3 && n.textContent.trim()))
    .map(e=>{
      if(!colorCheckIds.has(e)) colorCheckIds.set(e,++window.colorCheckSeq);
      return [colorCheckIds.get(e),getComputedStyle(e).color];
    });
}"""

@functools.lru_cache(maxsize=8192)
def lab(rgb):
    r,g,b = [(v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for v in rgb]
    l=(.4122214708*r+.5363325363*g+.0514459929*b)**(1/3)
    m=(.2119034982*r+.6806995451*g+.1073969566*b)**(1/3)
    s=(.0883024619*r+.2817188376*g+.6299787005*b)**(1/3)
    return (.2104542553*l+.793617785*m-.0040720468*s,
            1.9779984951*l-2.428592205*m+.4505937099*s,
            .0259040371*l+.7827717662*m-.808675766*s)

def capture(page, path):
    # Capture the compositor viewport directly. A document-coordinate clip can
    # drift away from the viewport between commands during a native key scroll.
    if not hasattr(page, '_color_cdp'):
        page._color_cdp=page.context.new_cdp_session(page)
    data=base64.b64decode(page._color_cdp.send('Page.captureScreenshot',{'captureBeyondViewport':False})['data'])
    path.write_bytes(data)
    img=Image.open(io.BytesIO(data)).convert('RGB')
    w,h=img.size
    colors={img.getpixel((int(w*(x+.5)/5),int(h*(y+.5)/30))) for x in range(5) for y in range(30)}
    delta=max((100*math.dist(lab(a),lab(b)) for a,b in itertools.combinations(colors,2)),default=0)
    return img.getpixel((w//2,h//2)),round(delta,3)

def run(page,url,out,theme,w,h):
    page.clock.install()
    page.goto(url)
    page.wait_for_function("document.documentElement.dataset.palette && document.documentElement.dataset.motion")
    page.evaluate('document.fonts.ready')
    page.add_style_tag(content=DEBUG)
    page.evaluate("document.documentElement.dataset.colorCheck=''")
    page.clock.pause_at(page.evaluate('new Date(Date.now()+500).toISOString()'))
    rows=[]
    for src,dst in [(i,i+1) for i in range(5)]+[(i,i-1) for i in range(5,0,-1)]:
        name=f'{w}x{h}-{theme}-{NAMES[src]}-{NAMES[dst]}'
        path=out/name
        path.mkdir(parents=True,exist_ok=True)
        def move(y):
            page.evaluate("y=>{scrollTo(0,y);dispatchEvent(new Event('scroll'))}",y)
        top=page.locator('[data-section]').nth(max(src,dst)).evaluate('e=>e.getBoundingClientRect().top+scrollY')
        line=h*(.65 if src<dst else .35)
        sign=1 if dst>src else -1
        # Approach from the middle of the source to establish the hysteresis direction.
        move(page.locator('[data-section]').nth(src).evaluate('e=>scrollY+e.getBoundingClientRect().top'))
        page.clock.run_for(1500)
        move(round(top-line-sign*5))
        page.clock.run_for(1400)
        before=page.evaluate(INK)
        move(round(top-line+sign*5))
        errors=[]
        pixels=[]
        previous=None
        age=0
        for t in sorted(set(range(0,1101,50))|{275,825,1200}):
            if t>age: page.clock.run_for(t-age)
            age=t
            if t%50==0:
                rgb=page.evaluate("getComputedStyle(document.querySelector('#site-backdrop')).backgroundColor.match(/\\d+/g).slice(0,3).map(Number)")
                light=lab(tuple(rgb))[0]
                if previous is not None and abs(light-previous)>.08: errors.append(f'lightness step at {t}ms')
                previous=light
                current=dict(page.evaluate(INK))
                if any(k in current and current[k]!=v for k,v in before): errors.append(f'ink changed at {t}ms')
                before=list((dict(before)|current).items())
            if t in (0,275,550,825,1200):
                pct={0:0,275:25,550:50,825:75,1200:100}[t]
                color,delta=capture(page,path/f'{pct}.png')
                pixels.append(color)
                if delta>=1: errors.append(f'{pct}% spatial delta {delta}')
        for index,section in ((0,src),(-1,dst)):
            expected=tuple(bytes.fromhex(SPEC[theme][section]))
            if pixels[index]!=expected: errors.append(f'{NAMES[section]} endpoint {pixels[index]} expected {expected}')
        chroma=lambda c: math.hypot(*lab(c)[1:])
        if chroma(pixels[2])+1e-6<min(chroma(pixels[0]),chroma(pixels[-1])): errors.append('midpoint chroma')
        rows.append(dict(case=name,pixels=pixels,errors=errors))
        print(name,errors or 'PASS',flush=True)
    return rows

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--url')
    parser.add_argument('--build',action='store_true',help='Build the checked-out source before testing locally.')
    parser.add_argument('--no-build',dest='build',action='store_false',help='Use the existing production build.')
    parser.add_argument('--out',type=Path,default=SITE/'screenshots'/'color-check')
    parser.add_argument('--modes-only',action='store_true')
    parser.set_defaults(build=False)
    args=parser.parse_args()
    if args.build and not args.url:
        subprocess.run([shutil.which('pnpm') or 'pnpm','build'],cwd=SITE,check=True)
    args.out.mkdir(parents=True,exist_ok=True)
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=SITE/'dist'))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    rows=[]
    url=args.url or f'http://127.0.0.1:{server.server_port}'
    def verify_case(case):
        w,h,theme=case
        with sync_playwright() as p:
            browser=p.chromium.launch(channel='chrome',args=['--hide-scrollbars'])
            from color_modes import check_modes
            check_modes(browser,url,args.out,theme,w,h,DEBUG,capture,SPEC,NAMES)
            print(f'{w}x{h}-{theme} input modes PASS',flush=True)
            if args.modes_only: return []
            page=browser.new_page(viewport=dict(width=w,height=h),color_scheme=theme)
            return run(page,url,args.out,theme,w,h)
    cases=[(w,h,theme) for w,h in [(390,844),(1440,900)] for theme in ('light','dark')]
    with ThreadPoolExecutor(max_workers=2) as pool:
        for result in pool.map(verify_case,cases):
            rows+=result
            (args.out/'results.json').write_text(json.dumps(rows,indent=2))
    if rows:
        gallery=['<!doctype html><meta charset="utf-8"><title>Section color captures</title>',
                 '<style>body{font:16px system-ui;margin:2rem}figure{display:inline-block;width:18%;margin:.4%}img{width:100%;border:1px solid #888}h2{font-size:16px}</style>']
        for row in rows:
            name=html.escape(row['case'])
            gallery.append(f'<h2>{name}</h2>')
            for pct in (0,25,50,75,100):
                src=f'{name}/{pct}.png'
                gallery.append(f'<figure><a href="{src}"><img alt="{name} at {pct} percent" src="{src}"></a><figcaption>{pct}%</figcaption></figure>')
        (args.out/'index.html').write_text(''.join(gallery),encoding='utf-8')
    server.shutdown()
    return int(any(row['errors'] for row in rows))
if __name__=='__main__': raise SystemExit(main())
