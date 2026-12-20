import { responsiveAssets } from './responsive-assets'

export type AssetName = keyof typeof responsiveAssets

type ImageSource = { name: AssetName; limit: number; width: number }
const assets = new WeakMap<HTMLImageElement, ImageSource>()
const file = (name: AssetName, width: number) => new URL(`media/${name}-${width}.webp`, document.baseURI).href
const responsive = new ResizeObserver(entries => {
  for (const {target, contentRect} of entries) {
    const image = target as HTMLImageElement
    const source = assets.get(image)
    if (source) fitImage(image, source, contentRect.width)
  }
})

function fitImage(image: HTMLImageElement, source: ImageSource, width: number) {
  const display = Math.floor(width)
  if (!display || source.width === display || image.dataset.retry) return
  source.width = display
  const widths = responsiveAssets[source.name].widths
  const limit = Math.min(source.limit, display * 2)
  const candidates = widths.filter(candidate => candidate <= limit)
  if (!candidates.length) candidates.push(widths[0])
  image.sizes = display + 'px'
  image.srcset = candidates.map(candidate => `${file(source.name, candidate)} ${candidate}w`).join(', ')
  image.src = file(source.name, candidates.find(candidate => candidate >= display) ?? candidates.at(-1)!)
}

export function recoverImage(image: HTMLImageElement) {
  function retry() {
    const failed = image.currentSrc || image.getAttribute('src')
    if (!failed) return
    image.removeAttribute('srcset')
    if (image.dataset.retry) {
      image.removeAttribute('src')
      return
    }
    image.dataset.retry = 'true'
    const url = new URL(failed, document.baseURI)
    url.searchParams.set('retry', '1')
    image.src = url.href
  }
  image.addEventListener('error', retry)
  if (image.complete && !image.naturalWidth) retry()
}

export function setImage(image: HTMLImageElement, name: AssetName, limit = 960, stableSlot: boolean | 'observe' = false) {
  const previous = assets.get(image)
  if (previous?.name === name && previous.limit === limit) return
  // Work changes many card widths in one pass. Let ResizeObserver batch
  // those measurements instead of forcing layout after each thumbnail.
  if (stableSlot === 'observe' && previous?.name === name) {
    previous.limit = limit
    previous.width = 0
    responsive.unobserve(image)
    responsive.observe(image)
    return
  }
  const source = { name, limit, width: 0 }
  assets.set(image, source)
  const media = responsiveAssets[name]
  image.width = media.width
  image.height = media.height
  if (image.closest('.frame-front')) image.style.setProperty('--image-ratio',media.width+'/'+media.height)
  image.style.setProperty('--image-placeholder', media.color)
  const channels = media.color.slice(1).match(/../g)!.map(channel => {
    const intensity = parseInt(channel, 16) / 255
    return intensity <= .04045 ? intensity / 12.92 : ((intensity + .055) / 1.055) ** 2.4
  })
  const lightness = channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722
  image.style.setProperty('--image-ink', lightness >= .179 ? '#000' : '#fff')
  delete image.dataset.retry
  responsive.observe(image)
  // Featured slots keep their width when their images change. The observer
  // still corrects the candidates if a concurrent resize changes the slot.
  if (image.isConnected && stableSlot !== 'observe') {
    const width = stableSlot && previous?.width ? previous.width : image.clientWidth
    fitImage(image, source, width)
  }
}

export function makeImage(name: AssetName, alt: string, limit?: number) {
  const image = new Image()
  image.loading = 'lazy'
  image.decoding = 'async'
  image.draggable = false
  image.alt = alt
  recoverImage(image)
  setImage(image, name, limit)
  return image
}

export function warmImage(name: AssetName, width: number) {
  const candidates = responsiveAssets[name].widths
  const candidate = [...candidates].reverse().find(size => size <= width) ?? candidates[0]
  const image = new Image()
  image.fetchPriority = 'low'
  image.src = file(name, candidate)
}

export function forgetImage(image: HTMLImageElement) {
  responsive.unobserve(image)
}
