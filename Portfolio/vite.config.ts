import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { build, defineConfig } from 'vite'
import { renderProjectMarkup } from './src/project-markup'

async function bundleScript(entry: string, name: string) {
  const result = await build({
    configFile: false,
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: { write: false, lib: { entry, name, formats: ['iife'] } },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!('output' in bundle)) throw new Error(`Missing ${name} script output`)
  const chunk = bundle.output.find(asset => asset.type === 'chunk')
  if (!chunk) throw new Error(`Missing ${name} script chunk`)
  return chunk.code
}

export default defineConfig(({command}) => {
  let siteScript: Promise<{fileName:string;source:string}> | undefined
  const runtime = () => siteScript ??= bundleScript('src/main.ts', 'Portfolio').then(source => ({
    fileName: `assets/portfolio-${createHash('sha256').update(source).digest('hex').slice(0, 12)}.js`,
    source,
  }))

  return {
    base: './',
    build: { assetsInlineLimit: 0 },
    plugins: [{
      name: 'portfolio-static-output',
      transformIndexHtml: {
        order: 'pre',
        async handler(html) {
          const siteUrl = new URL('./', process.env.PORTFOLIO_SITE_URL ?? 'https://khushalvardhanneeli.github.io/')
          const socialImage = new URL('media/social-preview-1200.webp', siteUrl)
          html = renderProjectMarkup(html).replaceAll('PORTFOLIO_SOCIAL_IMAGE', socialImage.href)
            .replaceAll('PORTFOLIO_CANONICAL', siteUrl.href)
          if (command !== 'build') return html

          const {fileName} = await runtime()
          // A classic script preserves the local file preview as well as HTTP hosting.
          // Download and start the interactive layer after the static page has painted.
          const boot = `<script>(()=>{const start=()=>{const script=document.createElement('script');script.src='./${fileName}';document.head.append(script)};requestAnimationFrame(()=>requestAnimationFrame(()=>window.requestIdleCallback?requestIdleCallback(start,{timeout:180}):setTimeout(start,0)))})();</script>`
          return html.replace('<script type="module" src="/src/main.ts"></script>', boot)
        },
      },
      async generateBundle() {
        this.emitFile({type:'asset', ...await runtime()})
        const game = await bundleScript('src/hazard-entry.ts', 'PortfolioHazard')
        this.emitFile({type:'asset',fileName:'assets/hazard-game.js',source:game})
        this.emitFile({type:'asset',fileName:'favicon.ico',source:readFileSync(new URL('./assets/favicon.ico',import.meta.url))})
        for (const name of ['Bricolage-OFL.txt', 'JetBrainsMono-OFL.txt', 'Khushal_Resume_Core.pdf']) {
          this.emitFile({type:'asset',fileName:`assets/${name}`,source:readFileSync(new URL(`./assets/${name}`,import.meta.url))})
        }
      },
    }, {
      name: 'portfolio-local-preview',
      apply: 'build',
      generateBundle: {
        order: 'post',
        handler(_options, bundle) {
          const html = bundle['index.html']
          if (html?.type !== 'asset' || typeof html.source !== 'string') throw new Error('Missing portfolio index')
          html.source = html.source
            .replace('rel="stylesheet" crossorigin', 'rel="stylesheet"')
            .replace(/<link rel="preload" href="([^"]+\.woff2)" as="font" type="font\/woff2" crossorigin>/,
              (_, href: string) => `<script>if(location.protocol!=='file:'){document.head.append(Object.assign(document.createElement('link'),{rel:'preload',href:${JSON.stringify(href)},as:'font',type:'font/woff2',crossOrigin:'anonymous'}))}</script>`)
        },
      },
    }],
  }
})
