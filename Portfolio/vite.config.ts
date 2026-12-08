import { build, defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'

export default defineConfig({
  base: './',
  plugins: [viteSingleFile({
    overrideConfig: { build: {
      assetsDir: '',
      cssCodeSplit: false,
      assetsInlineLimit: path => path.endsWith('.woff2'),
    } },
  }), {
    name: 'include-static-assets',
    transformIndexHtml(html) {
      const siteUrl = new URL('./', process.env.PORTFOLIO_SITE_URL ?? 'https://khushalvardhanneeli.github.io/')
      const image = new URL('assets/social-preview.jpg', siteUrl)
      return html.replaceAll('PORTFOLIO_SOCIAL_IMAGE', image.href)
        .replaceAll('PORTFOLIO_CANONICAL', siteUrl.href)
    },
    async generateBundle() {
      const result=await build({configFile:false,build:{write:false,lib:{
        entry:'src/hazard-entry.ts',name:'PortfolioHazard',formats:['iife'],
      }}})
      const bundle=Array.isArray(result)?result[0]:result
      if(!('output' in bundle)) throw new Error('Missing game bundle')
      this.emitFile({type:'asset',fileName:'assets/hazard-game.js',source:bundle.output[0].code})

      this.emitFile({type:'asset',fileName:'favicon.ico',source:readFileSync(new URL('./assets/favicon.ico',import.meta.url))})
      for (const name of ['Bricolage-OFL.txt', 'JetBrainsMono-OFL.txt', 'Khushal_Resume_Core.pdf', 'social-preview.jpg']) {
        this.emitFile({ type: 'asset', fileName: 'assets/' + name, source: readFileSync(new URL('./assets/' + name, import.meta.url)) })
      }
    }
  }]
})
