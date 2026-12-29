"""Audit the production links with and without JavaScript, including project dialogs."""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from urllib.parse import urljoin, urlsplit

from playwright.sync_api import sync_playwright

from verify_colors import Quiet, SITE


def audit(page, state):
    errors = []
    for link in page.locator('a[href]').all():
        href = link.get_attribute('href')
        destination = urlsplit(urljoin(page.url, href))
        site = urlsplit(page.url)
        external = destination.scheme in ('http', 'https') and (
            destination.netloc != site.netloc or destination.path == '/bug-hop/' or destination.path.lower().endswith('.pdf')
        )
        target = link.get_attribute('target')
        rel = set((link.get_attribute('rel') or '').lower().split())
        label = link.get_attribute('aria-label') or link.text_content().strip()
        print(f'{state}: {href} | {target or "same tab"} | {label}', flush=True)
        if external:
            if target != '_blank' or not {'noopener', 'noreferrer'} <= rel:
                errors.append(f'{state}: {href} is missing new-tab attributes')
            if not label.endswith('(opens in a new tab)'):
                errors.append(f'{state}: {href} is missing the accessible new-tab suffix')
        elif target == '_blank':
            errors.append(f'{state}: {href} opens an internal link in a new tab')
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url')
    args = parser.parse_args()
    server = None
    url = args.url
    if not url:
        assert (SITE / 'dist' / 'index.html').exists(), 'Build the portfolio first with pnpm build'
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=SITE / 'dist'))
        Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/'
    try:
        errors = []
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel='chrome')
            page = browser.new_page(reduced_motion='reduce')
            page.goto(url)
            page.wait_for_function("document.documentElement.dataset.motion === 'off'")
            assert page.locator('#catalog a').count() > 0, 'Missing Work links'
            errors += audit(page, 'page')
            assert page.locator('#featured-title').text_content() == 'Bug Hop.'
            assert page.locator('#catalog [data-id="lantern"]').get_attribute('href') == 'https://khushalvardhanneeli.github.io/bug-hop/'
            assert page.locator('iframe').count() == 0
            total = int(page.locator('#feature-count').text_content().split('/')[-1])
            for index in range(total):
                if page.locator('#sky-link').is_visible():
                    assert index == 0 and page.locator('#sky-link a').get_attribute('href') == 'https://khushalvardhanneeli.github.io/bug-hop/'
                else:
                    page.locator('#open-feature').click()
                    assert page.locator('#project-detail[open] .source-link').count() == 1
                    errors += audit(page, f'project dialog {index + 1}')
                    page.locator('#detail-close').click()
                if index + 1 < total:
                    page.locator('#feature-next').click()
            page = browser.new_page(java_script_enabled=False)
            page.goto(url)
            assert page.locator('noscript a').count() == 4, 'Missing fallback links'
            errors += audit(page, 'JavaScript disabled')
            page.goto(urljoin(url, '404.html'))
            errors += audit(page, '404')
        assert not errors, '\n'.join(errors)
        return 0
    finally:
        if server:
            server.shutdown()


if __name__ == '__main__':
    raise SystemExit(main())
