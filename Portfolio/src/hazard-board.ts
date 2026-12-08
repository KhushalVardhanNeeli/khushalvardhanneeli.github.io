// Terrain sampled from src/ground_truth_trajectory.png in the public project.
export const hazardTerrain=['.#wwww..#w','..w.w#vwwv','..w.#...vw','.wv.#w...w','.vv..wv.wv','.wwv.vv.wv','.....#.w.#','.v.w..v...','.v..w..wv.','.w#.w...w.']
// Recorded centerline from hazard-route.png, measured on a 100-unit board.
export const hazardRoute: readonly (readonly [number, number])[] = [
  [5,5],[5,65],[35,65],[35,75],[45,75],[45,65],[35,85],[45,85],
  [55,75],[55,85],[65,85],[65,75],[85,75],[85,85],[95,85],[95,95],
]
