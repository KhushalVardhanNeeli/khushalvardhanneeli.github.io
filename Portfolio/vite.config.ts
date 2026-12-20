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

async function bundleBrowserModules() {
  const result = await build({
    configFile: false,
    base: './',
    build: {
      write: false,
      modulePreload: false,
      rollupOptions: {
        input: { portfolio: 'src/main.ts', phone: 'src/phone.ts' },
        output: {
          entryFileNames: 'assets/[name]-[hash].js',
          chunkFileNames: 'assets/[name]-[hash].js',
        },
      },
    },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!('output' in bundle)) throw new Error('Missing portfolio browser modules')
  const chunks = bundle.output.flatMap(item => item.type === 'chunk'
    ? [{ fileName: item.fileName, source: item.code, entry: item.isEntry ? item.name : undefined }]
    : [{ fileName: item.fileName, source: item.source, entry: undefined }])
  const desktop = chunks.find(item => item.entry === 'portfolio')
  const phone = chunks.find(item => item.entry === 'phone')
  if (!desktop || !phone) throw new Error('Missing portfolio browser entry')
  return { chunks, desktop, phone }
}

const phoneMedia = '(width < 768px), (height < 500px) and (any-pointer: coarse)'

function styles(desktop: string, phone: string) {
  const loader = '<script>(()=>{const phone=document.documentElement.hasAttribute("data-phone");' +
    'const link=document.createElement("link");link.rel="stylesheet";' +
    'link.href=phone?' + JSON.stringify(phone) + ':' + JSON.stringify(desktop) + ';' +
    'if(!phone)link.setAttribute("blocking","render");' +
    'globalThis.portfolioStyleReady=new Promise(resolve=>{link.onload=resolve;link.onerror=()=>{' +
    'if(phone&&!link.dataset.fallback){link.dataset.fallback="";link.href=' + JSON.stringify(desktop) + ';}else resolve();}});' +
    'document.head.append(link)})();</script>'
  return loader + '<noscript><link rel="stylesheet" href="' + desktop + '"></noscript>'
}

async function buildPhoneStyles() {
  const result = await build({
    configFile: false,
    base: './',
    build: {write:false, assetsInlineLimit:0, rollupOptions:{input:'src/phone.css'}},
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!('output' in bundle)) throw new Error('Missing phone stylesheet')
  return bundle.output.filter(item => item.type === 'asset')
}

export default defineConfig(({command}) => {
  function asset(entry: string, name: string, prefix: string) {
    return bundleScript(entry,name).then(source => ({
      fileName: 'assets/' + prefix + '-' + createHash('sha256').update(source).digest('hex').slice(0,12) + '.js',
      source,
    }))
  }
  let scripts: Promise<Awaited<ReturnType<typeof asset>>[]> | undefined
  const runtime = () => scripts ??= Promise.all([
    asset('src/main.ts','Portfolio','file-desktop'),
    asset('src/phone.ts','PortfolioPhone','file-phone'),
  ])
  let modules: ReturnType<typeof bundleBrowserModules> | undefined
  const browserModules = () => modules ??= bundleBrowserModules()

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
          if (command !== 'build') {
            return html.replace('<link rel="stylesheet" href="/src/portfolio.css">', styles('/src/portfolio.css','/src/phone.css'))
          }

          const [[desktopFile, phoneFile], { desktop, phone }] = await Promise.all([runtime(), browserModules()])
          // Classic scripts keep the same preview behavior when opened from disk.
          const boot = '<script>(()=>{const phone=document.documentElement.matches("[data-phone],[data-touch]"),file=location.protocol==="file:";' +
            'const start=()=>{const script=document.createElement("script");' +
            'if(!file)script.type="module";script.src=phone?(file?' + JSON.stringify('./' + phoneFile.fileName) + ':' + JSON.stringify('./' + phone.fileName) + '):(file?' +
            JSON.stringify('./' + desktopFile.fileName) + ':' + JSON.stringify('./' + desktop.fileName) + ');document.head.append(script)};' +
            'if(phone)start();else requestAnimationFrame(()=>requestAnimationFrame(start))})();</script>'
          return html.replace('<script type="module" src="/src/start.ts"></script>', boot)
        },
      },
      async generateBundle() {
        for (const script of await runtime()) this.emitFile({type:'asset', ...script})
        const { chunks } = await browserModules()
        for (const {fileName,source} of chunks) this.emitFile({type:'asset',fileName,source})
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
        async handler(_options, bundle) {
          const html = bundle['index.html']
          if (html?.type !== 'asset' || typeof html.source !== 'string') throw new Error('Missing portfolio index')
          const assets = await buildPhoneStyles()
          for (const asset of assets) {
            if (!bundle[asset.fileName]) this.emitFile({type:'asset',fileName:asset.fileName,source:asset.source})
          }
          const stylesheet = assets.find(asset => asset.fileName.endsWith('.css'))
          const display = assets.find(asset => asset.fileName.includes('bricolage-site'))
          const mono = assets.find(asset => asset.fileName.includes('jetbrains-mono-web'))
          if (!stylesheet || !display || !mono) throw new Error('Missing phone CSS assets')
          const critical = readFileSync(new URL('./src/phone-critical.css',import.meta.url),'utf8')
            .replace('PHONE_DISPLAY_FONT','./' + display.fileName)
            .replace('PHONE_MONO_FONT','./' + mono.fileName)
          html.source = html.source
            .replace(/<link rel="stylesheet"(?: crossorigin)? href="([^"]+)">/, (_link, desktop: string) =>
              '<style media="' + phoneMedia + '">' + critical + '</style>' +
              styles(desktop,'./' + stylesheet.fileName))
            .replace(/<link rel="preload" href="([^"]+\.woff2)" as="font" type="font\/woff2" crossorigin>/,
              (_, href: string) => `<script>if(location.protocol!=='file:'){document.head.append(Object.assign(document.createElement('link'),{rel:'preload',href:${JSON.stringify(href)},as:'font',type:'font/woff2',crossOrigin:'anonymous'}))}</script>`)
        },
      },
    }],
  }
})
