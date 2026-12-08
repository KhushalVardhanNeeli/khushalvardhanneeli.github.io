
import type { FeaturedMotif } from './motifs'

import board from '../assets/projects/hazard-board.png'

import route from '../assets/projects/hazard-route.png'

import mapping from '../assets/projects/mapping.svg'
import terrain from '../assets/projects/mapping-terrain.svg'
import footprint from '../assets/projects/mapping-footprint.svg'

import evaluator from '../assets/projects/evaluator.svg'

import funds from '../assets/projects/funds.png'

import analysis from '../assets/projects/evaluator-analysis.png'

import mask from '../assets/projects/evaluator-mask.webp'

import site from '../assets/projects/evaluator-site.webp'

import nav from '../assets/projects/fund-nav.png'

import nifty from '../assets/projects/nifty.svg'



const github='https://github.com/KhushalVardhanNeeli/'

export interface Project {

  id:string; title:string; year:number; tags:string[]; sentence:string; credit:string

  repo:string; thumbnail:string; caption:string

  feature?:{front:string; back:string; legend:string; order:number; motif:FeaturedMotif}; alternate?:string; playable?:boolean

}

export const projects:Project[]=[

  {id:'hazard',title:'Hazard Grid Pathfinding',year:2026,tags:['Academics','Simulation','Interactive'],

   sentence:'Finds a route across a hazard grid by weighing travel time, turns and remaining lives.',

   credit:'CS F407 team coursework.',

   repo:github+'hazard-grid-pathfinding',thumbnail:route,alternate:board,

   feature:{front:route,back:board,legend:'Initial terrain / recorded route',order:1,motif:'hazard'},

   caption:'Recorded trajectory on the project’s 10 × 10 board, with terrain colors adapted.',playable:true},

  {id:'mapping',title:'Drone landing-zone mapping',year:2026,tags:['Vision','Robotics','Academics'],

   sentence:'Maps terrain and relative depth to find a landing footprint near a target pixel.',

   credit:'CS F407 team coursework.',

   repo:github+'drone-landing-zone-mapping',thumbnail:mapping,caption:'Schematic of the safe-terrain mask and rotated footprint search.',
   feature:{front:footprint,back:terrain,legend:'Terrain mask and target / footprint search schematic',order:3,motif:'mapping'}},

  {id:'evaluator',title:'Drone landing-zone evaluator',year:2026,tags:['Vision','Robotics','Academics'],

   sentence:'Ranks candidate footprints in an aerial image using distance, roughness and mission-specific terrain penalties.',

   credit:'CS F407 Artificial Intelligence, Assignment II.',

   repo:github+'drone-landing-zone-evaluator',thumbnail:analysis,alternate:evaluator,
   feature:{front:site,back:mask,legend:'Terrain labels / proposed landing site',order:2,motif:'evaluator'},caption:'The evaluator’s published terrain, depth and landing-footprint analysis.'},

  {id:'funds',title:'Mutual fund analytics',year:2026,tags:['Finance','Simulation'],

   sentence:'Compares fund holdings, returns and risk in a dashboard built from a shared database.',

   credit:'Bluestock analytics capstone.',

   repo:github+'mutual-fund-analytics',thumbnail:funds,alternate:nav,caption:'Efficient frontier chart from the capstone’s portfolio analysis.'},

  {id:'nifty',title:'Nifty 100 analytics',year:2026,tags:['Finance'],

   sentence:'Compares company statements and sector peers through a dashboard and Python API.',

   credit:'Financial analytics toolkit.',

   repo:github+'nifty100-analytics',thumbnail:nifty,caption:'ABB total assets, charted from the repository’s balance-sheet workbook, December 2012 to March 2024.'}

]

