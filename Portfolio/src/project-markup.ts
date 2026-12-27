import { featuredAlt, featuredDescription, featuredGames, projectAction, projectTags, projects } from './projects'
import { responsiveAssets } from './responsive-assets'

type Media = keyof typeof responsiveAssets

const entities: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}
const escape = (value: string) => value.replace(/[&<>"']/g, char => entities[char])

function image(name: Media, alt: string, sizes: string, limit: number, reserve = false) {
  const asset = responsiveAssets[name]
  const ratio = reserve ? '--image-ratio:' + asset.width + '/' + asset.height + ';' : ''
  // The runner is near the left edge of the wide gameplay capture.
  const focus = name === 'sky-run' && !reserve ? 'object-position:left center;' : ''
  const source = (width: number) => './media/' + name + '-' + width + '.webp'
  const widths = asset.widths.filter(width => width <= limit)
  if (!widths.length) widths.push(asset.widths[0])
  const candidates = widths.map(width => source(width) + ' ' + width + 'w').join(', ')
  return '<img src="' + source(widths[0]) + '" srcset="' + candidates + '" sizes="' + sizes +
    '" width="' + asset.width + '" height="' + asset.height + '" alt="' + escape(alt) +
    '" loading="lazy" decoding="async" draggable="false" style="' + ratio + focus + '--image-placeholder:' + asset.color + '">'
}

export function renderProjectMarkup(html: string) {
  const project = featuredGames[0]
  const media = project.feature
  const [backAlt, frontAlt] = featuredAlt(project)
  const rows = projects.map((entry, index) =>
    '<a class="project" data-id="' + escape(entry.id) + '" href="' + escape(entry.repo) +
    '" target="_blank" rel="noopener noreferrer">' +
    '<span class="number mono">' + String(index + 1).padStart(2, '0') + '</span>' +
    '<span class="project-title">' + escape(entry.title) + '</span>' +
    '<span class="project-tags mono">' + escape(entry.tags.join(' / ')) + '</span>' +
    '<span class="year mono">' + entry.year + '</span>' +
    image(entry.thumbnail, '', '125px', 240) + '<span class="link-tab-note"> (opens in a new tab)</span></a>'
  )
  const tags = projectTags.map((tag, index) =>
    '<button type="button" aria-pressed="' + (index === 0) + '">' + escape(tag) + '</button>'
  )
  const content: Record<string, string> = {
    'featured-title': escape(project.title) + '<span class="period">.</span>',
    'featured-description': escape(featuredDescription(project)),
    'sky-link': '<a class="feature-action" href="' + escape(project.url) +
      '" target="_blank" rel="noopener noreferrer" aria-label="Play ' + escape(project.title) + ' (opens in a new tab)">Play ↗</a>',
    'featured-action': escape(projectAction(project)),
    'featured-count': '1 / ' + featuredGames.length,
    'featured-caption': escape(media.legend),
    'featured-front': image(media.front, frontAlt, '(max-width: 530px) 68vw, (max-width: 800px) 380px, min(36vw, 416px)', 960, true),
    'featured-back': image(media.back, backAlt, '(max-width: 530px) 48vw, (max-width: 800px) 280px, min(26vw, 326px)', 768),
    'work-filters': tags.join(''),
    'work-count': projects.length + ' / ' + projects.length + ' projects',
    'work-rows': rows.join('\n'),
  }
  return html.replace(/<!-- portfolio:([\w-]+) -->/g, (marker, name: string) => {
    if (!(name in content)) throw new Error('Unknown project template slot: ' + marker)
    return content[name]
  })
}
