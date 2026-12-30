
import type { FeaturedMotif } from './motifs'
import type { AssetName } from './images'













const github='https://github.com/KhushalVardhanNeeli/'

export interface Project {

  id:string; title:string; year:number; tags:string[]; sentence:string; credit:string

  repo:string; thumbnail:AssetName; caption:string

  alternate?:AssetName

}

export const projects:Project[]=[

  {id:'hazard',title:'Hazard Grid Pathfinding',year:2026,tags:['Academics','Simulation','Interactive'],

   sentence:'The solver weighs travel time, turns and lives left to pick a route across the grid.',

   credit:'Team project for CS F407.',

   repo:github+'Hazard_Grid_Pathfinding',thumbnail:'hazard-route',alternate:'hazard-board',

   caption:'The recorded route across the 10 × 10 board, with updated terrain colours.'},

  {id:'mapping',title:'Drone landing-zone mapping',year:2026,tags:['Vision','Robotics','Academics'],

   sentence:'Maps terrain and depth to find a safe spot for a package near a target pixel.',

   credit:'Team project for CS F407.',

   repo:github+'Drone_Landing_Zone_Mapping',thumbnail:'mapping',caption:'Testing which way the package fits on safe ground.'},

  {id:'evaluator',title:'Drone landing-zone evaluator',year:2026,tags:['Vision','Robotics','Academics'],

   sentence:'Ranks landing spots in an aerial photo by distance and ground roughness, with terrain penalties set for each mission.',

   credit:'CS F407 Artificial Intelligence, Assignment II.',

   repo:github+'Drone_Landing_Zone_Evaluator',thumbnail:'evaluator-analysis',alternate:'evaluator',caption:'Terrain, depth and possible landing spots in the same aerial photo.'},

  {id:'funds',title:'Mutual fund analytics',year:2026,tags:['Finance','Simulation'],

   sentence:'See what each mutual fund holds and compare its returns and risk with other funds.',

   credit:'Bluestock analytics capstone.',

   repo:github+'Mutual_Fund_Analytics',thumbnail:'funds',alternate:'fund-nav',caption:'The efficient frontier shows how expected returns vary with portfolio risk.'},

  {id:'nifty',title:'Nifty 100 analytics',year:2026,tags:['Finance'],

   sentence:'Compare financial ratios for Nifty 100 companies in the same sector using a dashboard or Python API.',

   credit:'Financial analytics toolkit.',

   repo:github+'Nifty_100_Analytics',thumbnail:'nifty',caption:'ABB’s total assets from December 2012 to March 2024, using its balance sheets.'},

  {id:'lantern',title:'Bug Hop',year:2026,tags:['Game','Interactive'],
   sentence:'Run through an alpine forest. Hold a jump to catch a firefly above the lava.',
   credit:'Built with JavaScript and HTML5 Canvas.',
   repo:'https://khushalvardhanneeli.github.io/bug-hop/',thumbnail:'sky-run',alternate:'sky-title',
   caption:'Bug Hop title screen with a glowing bug on a forest trail.'}

]


export const projectTags = ['All', ...new Set(projects.flatMap(project => project.tags))]

export type FeaturedGame = Pick<Project, 'title' | 'sentence' | 'credit'> & {
  url: string
  tags?: string[]
  feature: {front: AssetName; back: AssetName; legend: string; motif: FeaturedMotif}
}

export const featuredGames: FeaturedGame[] = [
  {
    title: 'Bug Hop',
    sentence: 'Jump over lava and duck under low flyers. How many fireflies can you catch along the way?',
    tags: ['Game', 'Interactive', 'Pixel art', 'Canvas', 'JavaScript'],
    credit: '',
    url: 'https://khushalvardhanneeli.github.io/bug-hop/',
    feature: {front:'sky-run', back:'sky-title', legend:'Alpine forest / Title screen', motif:'sky'},
  },
  {
    title: 'Hazard Grid',
    sentence: 'Can you cross the grid in fewer turns? A jump takes you farther but costs more time.',
    credit: 'Team project for CS F407.',
    url: github+'Hazard_Grid_Pathfinding',
    feature: {front:'hazard-route', back:'hazard-board', legend:'Starting board / Sample route', motif:'hazard'},
  },
]
export const featuredDescription = (game: FeaturedGame) => [game.sentence, game.credit].filter(Boolean).join(' ')
export const featuredAlt = (game: FeaturedGame) => game.feature.motif === 'sky'
  ? [game.title + ' title screen', game.title + ' title screen with a glowing bug beneath snowy peaks']
  : ['Hazard Grid with walls, water and volcanoes', 'A route across Hazard Grid from the top left to the bottom right']
export const projectAction = (game: FeaturedGame) => game.feature.motif === 'sky' ? 'Play' : 'Play the grid'
