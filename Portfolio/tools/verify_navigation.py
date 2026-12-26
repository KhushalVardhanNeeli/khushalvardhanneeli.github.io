"""Browser assertions for the hazard-grid route navigation."""
import json
from PIL import Image, ImageChops

from verify_colors import capture


MONITOR = """() => {
  const root = document.documentElement;
  const agent = document.querySelector('.route-agent');
  const trail = document.querySelector('.route-trail');
  const history = window.navFrames = [];
  const observe = (now) => {
    const flight = agent.getAnimations()[0]?.effect;
    const frames = flight?.getKeyframes();
    if (frames || root.dataset.navigating !== undefined) {
      const matrix = getComputedStyle(agent).transform;
      history.push({
        now, y: scrollY, flight: flight?.getComputedTiming().progress,
        agent: matrix === 'none' ? null : new DOMMatrixReadOnly(matrix).m42 / agent.offsetHeight,
        route: frames?.map(frame => [frame.computedOffset, frame.transform]),
        timing: flight?.getTiming(),
      });
    }
    requestAnimationFrame(observe);
  };
  requestAnimationFrame(observe);
  window.navArrivals = [];
  new MutationObserver(changes => {
    for (const {target} of changes) {
      if (target.dataset.routeArrival === undefined) continue;
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const maximum = root.scrollHeight - root.clientHeight;
      const expected = target.dataset.section === 'hero' ? 0 :
        Math.min(maximum, Math.round(target.getBoundingClientRect().top + scrollY - margin));
      const pulse = target.querySelector('.section-number').getAnimations({subtree:true});
      const finalFlight = agent.getAnimations()[0]?.effect.getComputedTiming();
      const agentTransform = getComputedStyle(agent).transform;
      const agentPosition = agent.hidden || agentTransform === 'none' ? null :
        new DOMMatrixReadOnly(agentTransform).m42 / agent.offsetHeight;
      window.navArrivals.push({
        now: performance.now(), y: scrollY, expected,
        flight: finalFlight?.progress, agentPosition,
        id: target.dataset.section, pulses: pulse.map(a => a.effect.getTiming().duration),
        fade: trail.getAnimations().map(a => a.effect.getTiming().duration),
      });
    }
  }).observe(document.querySelector('main'), {subtree:true, attributes:true, attributeFilter:['data-route-arrival']});
}"""


def ready(page, url):
    page.goto(url, wait_until='load')
    page.wait_for_function("document.documentElement.dataset.motion && document.documentElement.dataset.scrollbarReady !== undefined")
    page.evaluate('document.fonts.ready')


def screenshot(page, path, clip=None):
    # The compositor capture avoids Playwright waiting for an active animation.
    capture(page, path)
    with Image.open(path) as source:
        image = source.convert('RGB')
    return image.crop(clip) if clip else image


def focus_contact(page, link):
    for _ in range(6):
        page.keyboard.press('Tab')
        if link.evaluate("link => link === document.activeElement"):
            return
    raise AssertionError('Keyboard could not reach Contact')


def verify_route(page):
    page.wait_for_function("navArrivals.some(arrival => arrival.id === 'contact')")
    frames, arrival = page.evaluate('[navFrames, navArrivals.at(-1)]')
    assert frames, 'Agent never appeared'
    flight = next(frame for frame in frames if frame.get('route'))
    assert len(flight['route']) == 6, flight
    assert flight['timing']['duration'] == 550 and flight['timing']['delay'] == 850, flight
    stops = [
        float(transform.removeprefix('translateY(').removesuffix('%)')) / 100
        for _, transform in flight['route']
    ]
    assert all(a < b for a, b in zip(stops, stops[1:])), stops
    assert all(abs(offset * 5 - round(offset * 5)) < .001 for offset, _ in flight['route']), flight
    traveling = [frame for frame in frames if 0 < frame.get('flight', 0) < 1 and frame['agent'] is not None]
    assert len(traveling) >= 5, traveling
    for frame in traveling:
        step = min(4, int(frame['flight'] * 5))
        between = frame['flight'] * 5 - step
        expected = stops[step] + (stops[step+1] - stops[step]) * between
        assert abs(frame['agent'] - expected) < .015, (frame, expected)
    assert abs(arrival['y'] - arrival['expected']) <= 2, arrival
    # Read the compositor's endpoint on the same DOM change that records the
    # scroll arrival. The preceding rAF can be dropped on a loaded runner.
    assert arrival['flight'] == 1, arrival
    assert abs(arrival['agentPosition'] - stops[-1]) < .006, (arrival, stops[-1])
    assert arrival['pulses'].count(220) == 2 and 600 in arrival['fade'], arrival
    assert page.locator('nav [href="#contact"]').get_attribute('aria-current') == 'location'
    if page.locator('html').get_attribute('data-phone') is None:
        assert page.locator('.page-scroll-markers button[aria-label="Contact"]').get_attribute('aria-current') == 'location'
    return arrival


def navigation(browser, url, width, height, theme, dest):
    evidence = {}
    for mode in ('mouse','keyboard','touch'):
        ctx = browser.new_context(viewport={'width':width,'height':height}, color_scheme=theme, has_touch=mode=='touch')
        page = ctx.new_page()
        ready(page, url)
        address = page.url
        link = page.locator('nav [href="#contact"]')
        page.wait_for_timeout(680)
        page.evaluate(MONITOR)
        if mode != 'touch':
            bounds = link.bounding_box()
            x,y = int(bounds['x']),int(bounds['y'])
            clip=(x-4,y+4,round(x+bounds['width']+4),round(y+bounds['height']-4))
            before = screenshot(page,dest/f'nav-{mode}-before.png',clip)
            if mode=='mouse':
                page.mouse.move(x+bounds['width']/2,y+bounds['height']/2)
            else:
                focus_contact(page,link)
            page.wait_for_function("getComputedStyle(document.querySelector('nav [href=\"#contact\"] .nav-brackets')).opacity === '1'")
            after = screenshot(page,dest/f'nav-{mode}-hover.png',clip)
            delta = ImageChops.difference(before,after)
            assert delta.crop((0,0,delta.width,6)).getbbox(), 'No bracket pixels above the link'
            colors = link.evaluate("""e => [getComputedStyle(e).color,
              getComputedStyle(e.querySelector('i')).borderTopColor,
              getComputedStyle(e.querySelector('.nav-brackets')).borderTopWidth]""")
            assert colors[0] == colors[1] == ('rgb(203, 62, 0)' if theme=='light' else 'rgb(255, 77, 0)'), colors
            if mode=='keyboard':
                assert colors[2]=='1px', colors
                page.keyboard.press('Enter')
            else:
                page.mouse.click(x+bounds['width']/2,y+bounds['height']/2)
        else:
            link.tap()
        page.wait_for_function("document.querySelector('nav [href=\"#contact\"]').hasAttribute('data-route-lock')")
        if mode=='mouse':
            screenshot(page,dest/'nav-click.png')
            page.wait_for_function("""() => {
              const p = document.querySelector('.route-agent').getAnimations()[0]?.effect.getComputedTiming().progress;
              return p > .29 && p < .82;
            }""")
            screenshot(page,dest/'nav-travel.png')
        evidence[mode] = verify_route(page)
        assert page.url == address
        assert page.evaluate('document.activeElement.id') == 'contact'
        assert page.locator('header a').evaluate_all("links => links.every(link => getComputedStyle(link, '::before').content === 'none')")
        if mode=='mouse':
            screenshot(page,dest/'nav-arrival.png')
            if width >= 768:
                assert page.locator('#contact h2').evaluate("heading => getComputedStyle(heading).cursor") == 'auto'
                assert page.locator('figcaption').evaluate("caption => getComputedStyle(caption).cursor") == 'auto'
                page.mouse.move(width / 2, 3)
                page.wait_for_function("document.querySelector('header').getBoundingClientRect().top >= -1")
        ctx.close()

    page = browser.new_page(viewport={'width':width,'height':height}, color_scheme=theme)
    ready(page,url)
    address = page.url
    page.evaluate(MONITOR)
    page.locator('nav [href="#contact"]').click()
    page.wait_for_function("""() => {
      const cursor = document.querySelector('.route-agent').getAnimations()[0]?.effect.getComputedTiming();
      return cursor?.progress > 0 && cursor.progress < .65;
    }""")
    about = page.locator('nav [href="#about"]').bounding_box()
    page.mouse.click(about['x'] + about['width']/2, about['y'] + about['height']/2)
    page.wait_for_function("navArrivals.some(a => a.id === 'about')")
    assert page.evaluate("navArrivals.map(a => a.id)") == ['about'], 'The interrupted route reached its original target'
    assert page.locator('nav [href="#about"]').get_attribute('aria-current') == 'location'
    if width >= 768:
        marker = page.locator('.page-scroll-markers [aria-label="Hero"]')
        track = page.locator('#page-scrollbar').bounding_box()
        page.mouse.move(track['x'] + 1,track['y'] + track['height']/2)
        marker.click()
        page.wait_for_function("navArrivals.at(-1)?.id === 'hero'")
        assert page.evaluate('scrollY') == 0
        assert page.evaluate('document.activeElement.id') == 'home'
        assert page.url == address
    # Opening the game during a running route must stop the agent and scroll.
    page.goto(url+'#featured')
    page.wait_for_function("document.documentElement.dataset.motion === 'on'")
    page.locator('#feature-next').click()
    page.locator('#open-feature').wait_for()
    page.evaluate("""() => {
      document.querySelector('nav [href="#contact"]').click();
      document.querySelector('#open-feature').click();
    }""")
    page.wait_for_selector('.play-board')
    assert page.locator('.route-agent').is_hidden()
    assert page.locator('.route-trail').is_hidden()
    assert page.evaluate("document.documentElement.dataset.navigating === undefined")
    locked = page.evaluate('scrollY')
    page.evaluate("""() => document.querySelector('nav [href="#about"]').click()""")
    page.wait_for_timeout(260)
    assert page.evaluate('scrollY') == locked, 'The modal allowed the page to scroll'
    page.keyboard.press('Escape')
    page.wait_for_function("document.activeElement.id === 'open-feature'")
    page.context.close()

    for mode in ('reduced', 'off'):
        page = browser.new_page(viewport={'width':width,'height':height}, color_scheme=theme,
                                reduced_motion='reduce' if mode=='reduced' else 'no-preference')
        ready(page,url)
        if mode=='off':
            page.locator('#motion').click()
            if width < 768:
                # On phones the switch is in Contact and scrolling down hides the header.
                page.evaluate('scrollTo(0,0)')
                page.wait_for_function("scrollY===0 && !document.documentElement.hasAttribute('data-header-hidden')")
        page.evaluate(MONITOR)
        page.locator('nav [href="#featured"]').click()
        assert page.locator('#featured[data-route-arrival]').count() == 1
        assert page.evaluate("Math.abs(document.querySelector('#featured').getBoundingClientRect().top - 85)") <= 2
        assert page.evaluate("navFrames.length === 0 && navArrivals.at(-1).pulses.length === 0")
        page.locator('#feature-next').click()
        page.locator('#open-feature').click()
        page.wait_for_selector('.play-board')
        page.evaluate("""() => {
          document.querySelector('nav [href="#contact"]').click();
          document.querySelector('.page-scroll-markers button:last-child')?.click();
        }""")
        assert page.locator('.route-agent').is_hidden()
        assert page.evaluate('navArrivals.length') == 1, 'The game accepted a navigation attempt'
        page.keyboard.press('Escape')
        page.wait_for_function("document.activeElement.id === 'open-feature'")
        page.context.close()

    page = browser.new_page(viewport={'width':width,'height':height},color_scheme=theme)
    ready(page,url+'?nav=flip')
    page.locator('nav [href="#about"]').hover()
    if width < 768:
        assert page.locator('nav [href="#about"] .roll-letter').count() == 0
    else:
        assert page.locator('nav [href="#about"] .roll-letter').count() == len('About')
        assert page.locator('nav [href="#about"] .nav-brackets').is_hidden()
    page.context.close()
    (dest/'nav-timings.json').write_text(json.dumps(evidence,indent=2),encoding='utf-8')


def navigation_performance(browser,url,width,height,theme):
    page=browser.new_page(viewport={'width':width,'height':height},color_scheme=theme,has_touch=width<768)
    ready(page,url)
    page.wait_for_timeout(1450)
    cdp=page.context.new_cdp_session(page)
    cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
    page.evaluate("""() => {
      window.navTasks = [];
      const observe = list => navTasks.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration})));
      window.navObserver = new PerformanceObserver(observe);
      navObserver.observe({type:'longtask'});
      window.navTestStart = performance.now();
    }""")
    link=page.locator('nav [href="#contact"]')
    if width<768:
        link.tap()
    else:
        link.click()
    page.locator('#contact[data-route-arrival]').wait_for(state='attached')
    page.wait_for_timeout(1250)
    long_tasks=page.evaluate('navTasks.filter(task=>task.start >= navTestStart && task.duration > 50)')
    page.context.close()
    assert not long_tasks, long_tasks
