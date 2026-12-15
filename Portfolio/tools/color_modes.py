"""Exercise real browser input with the pixel sampler used by the boundary matrix."""
import time

def check_modes(browser,url,out,theme,w,h,debug,capture,spec,names):
    page=browser.new_page(viewport=dict(width=w,height=h),color_scheme=theme,has_touch=True)
    page.add_init_script("""window.paletteFrames=[];window.paintFrames=[];
      function observe(){const root=document.documentElement, bg=document.querySelector('#site-backdrop');
        if(bg){const color=getComputedStyle(bg).backgroundColor, name=root.dataset.palette;
          if(name && paletteFrames.at(-1)!==name)paletteFrames.push(name);
          if(paintFrames.at(-1)!==color)paintFrames.push(color);}
        requestAnimationFrame(observe)}requestAnimationFrame(observe)""")
    path=out/f'modes-{w}-{theme}'
    path.mkdir(exist_ok=True)
    cdp=page.context.new_cdp_session(page)
    def ready():
        page.wait_for_function("document.documentElement.dataset.motion && document.documentElement.dataset.palette")
        page.add_style_tag(content=debug)
    def expose(name):
        page.evaluate("document.documentElement.dataset.colorCheck=''")
        try:
            rgb,delta=capture(page,path/f'{name}.png')
            assert delta<1,(name,delta)
            return rgb
        finally:
            if not name.startswith('theme-'): page.evaluate("delete document.documentElement.dataset.colorCheck")
    def check(name,section,scheme=None):
        rgb=expose(name)
        assert rgb==tuple(bytes.fromhex(spec[scheme or theme][names.index(section)])),(name,rgb,section)
    def settle(): page.wait_for_timeout(1450)
    def start():
        page.goto('about:blank')
        page.goto(url.split('#')[0])
        ready()
        page.evaluate("scrollTo(0,0)")
        page.wait_for_timeout(100)
    def samples(name):
        start_time=time.monotonic()
        for i,t in enumerate((0,.275,.550,.825,1.25)):
            page.wait_for_timeout(max(0,(start_time+t-time.monotonic())*1000))
            expose(f'{name}-{i}')
    def position():
        page.evaluate("scrollTo(0,document.querySelector('#about').offsetTop-innerHeight*.65-18)")
        page.wait_for_timeout(100)
    try:
        for mode in ('wheel-slow','wheel-fast','PageDown','Space','touch','reverse','resize','theme'):
            start()
            position()
            if mode.startswith('wheel'):
                for _ in range(4 if mode=='wheel-slow' else 1):
                    page.mouse.wheel(0,22 if mode=='wheel-slow' else 420)
                    page.wait_for_timeout(18)
            elif mode in ('PageDown','Space'): page.keyboard.press(mode)
            elif mode=='touch':
                for event,y in [('touchStart',520),('touchMove',470),('touchMove',410),('touchMove',360),('touchEnd',0)]:
                    cdp.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':[{'x':150,'y':y}] if y else []})
                    page.wait_for_timeout(65)
            else:
                page.mouse.wheel(0,135)
                page.wait_for_timeout(240)
                if mode=='reverse': page.mouse.wheel(0,-600)
                if mode=='resize': page.set_viewport_size(dict(width=w-10,height=h-30))
                if mode=='theme':
                    # Both View Transition snapshots must record the debug exposure.
                    page.evaluate("document.documentElement.dataset.colorCheck=''")
                    page.locator('#theme').evaluate('e=>e.click()')
            samples(mode)
            page.wait_for_timeout(250)
            check(mode+'-end','hero' if mode=='reverse' else 'about')
            if mode=='resize': page.set_viewport_size(dict(width=w,height=h))
            if mode=='theme': page.evaluate("localStorage.removeItem('kvn-theme')")
        start()
        address = page.url
        page.locator('nav [href="#contact"]').click()
        samples('nav')
        check('nav-end','contact')
        assert page.evaluate('paletteFrames')==['hero','contact'],page.evaluate('paletteFrames')
        assert page.url == address
        page.go_back(wait_until='commit')
        assert page.url == 'about:blank'
        page.go_forward(wait_until='commit')
        ready()
        settle()
        assert page.url == address
        check('history-forward','contact')
        start()
        if w>=768:
            track=page.locator('#page-scrollbar').bounding_box()
            thumb=page.locator('.page-scroll-thumb').bounding_box()
            x=track['x']+track['width']/2
            page.mouse.move(x,thumb['y']+thumb['height']/2)
            page.mouse.down()
            page.mouse.move(x,track['y']+track['height']-1,steps=10)
            page.mouse.up()
            samples('drag')
            check('drag-end','contact')
            page.mouse.move(x,track['y']+track['height']/2)
            page.locator('.page-scroll-markers [aria-label="About"]').click(force=True)
            samples('marker')
            check('marker-end','about')
        else:
            assert not page.locator('#page-scrollbar').is_visible()
        for anchor,section in [('about','about'),('experience','experience'),('featured','featured'),('work','projects'),('contact','contact')]:
            page.goto('about:blank')
            page.goto(url.rstrip('/')+'/#'+anchor)
            ready()
            settle()
            check('anchor-'+anchor,section)
            expected='rgb(%d, %d, %d)'%tuple(bytes.fromhex(spec[theme][names.index(section)]))
            assert page.evaluate('paintFrames')==[expected],(anchor,page.evaluate('paintFrames'))
        page.evaluate("scrollTo(0,scrollY+document.querySelector('#experience').getBoundingClientRect().top)")
        settle()
        page.reload()
        ready()
        settle()
        check('reload','experience')
        assert len(page.evaluate('paintFrames'))==1,('reload',page.evaluate('paintFrames'))
    finally: page.context.close()
