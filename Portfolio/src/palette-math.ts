export type RGB = [number, number, number]

export const white: RGB = [255, 255, 255]
export const black: RGB = [0, 0, 0]
const linear = Array.from({length:256}, (_, channel) => {
  const intensity = channel / 255
  return intensity <= .04045 ? intensity / 12.92 : ((intensity + .055) / 1.055) ** 2.4
})
export const blend = (a: RGB, b: RGB, progress: number) =>
  a.map((channel, index) => Math.round(channel + (b[index] - channel) * progress)) as RGB
export const cssColor = (color: RGB) => 'rgb(' + color.join(', ') + ')'

function luminance([red, green, blue]: RGB) {
  return linear[red] * .2126 + linear[green] * .7152 + linear[blue] * .0722
}

export function readable(color: RGB, background: RGB, minimum: number): RGB {
  const backing = luminance(background)
  const contrast = (candidate: RGB) => {
    const foreground = luminance(candidate)
    return (Math.max(foreground, backing) + .05) / (Math.min(foreground, backing) + .05)
  }
  if (contrast(color) >= minimum) return color
  const target = contrast(black) > contrast(white) ? black : white
  for (let mix = .04; mix < 1; mix += .04) {
    const candidate = blend(color, target, mix)
    if (contrast(candidate) >= minimum) return candidate
  }
  return target
}

export const contrast = (a:RGB,b:RGB) => {
  const x=luminance(a),y=luminance(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}

// Interpolate in cylindrical OKLab, keeping neutral endpoints on the other
// endpoint's hue. Reducing chroma at the gamut edge preserves lightness and hue.
function perceptual([red, green, blue]: RGB) {
  const r = linear[red], g = linear[green], b = linear[blue]
  const l = Math.cbrt(.4122214708*r + .5363325363*g + .0514459929*b)
  const m = Math.cbrt(.2119034982*r + .6806995451*g + .1073969566*b)
  const s = Math.cbrt(.0883024619*r + .2817188376*g + .6299787005*b)
  const a = 1.9779984951*l - 2.428592205*m + .4505937099*s
  const axis = .0259040371*l + .7827717662*m - .808675766*s
  return { light:.2104542553*l + .793617785*m - .0040720468*s,
    chroma:Math.hypot(a,axis), hue:Math.atan2(axis,a) }
}

export function canvasInterpolator(from: RGB, to: RGB) {
  const start = perceptual(from), end = perceptual(to)
  if (start.chroma < .00001) start.hue = end.hue
  if (end.chroma < .00001) end.hue = start.hue
  const arc = Math.atan2(Math.sin(end.hue-start.hue),Math.cos(end.hue-start.hue))
  return (t: number): RGB => {
    if (t === 0) return from
    if (t === 1) return to
    const light = start.light + (end.light-start.light)*t
    const hue = start.hue + arc*t
    const x = Math.cos(hue), y = Math.sin(hue)
    const channels = (chroma: number): RGB => {
      const a = x*chroma, b = y*chroma
      const l = (light+.3963377774*a+.2158037573*b)**3
      const m = (light-.1055613458*a-.0638541728*b)**3
      const s = (light-.0894841775*a-1.291485548*b)**3
      return [4.0767416621*l-3.3077115913*m+.2309699292*s,
        -1.2684380046*l+2.6097574011*m-.3413193965*s,
        -.0041960863*l-.7034186147*m+1.707614701*s]
    }
    let high = start.chroma + (end.chroma-start.chroma)*t
    let result = channels(high)
    if (result.some(n=>n<0 || n>1)) {
      let low = 0
      for (let i=0;i<12;i++) {
        const middle = (low+high)/2
        if (channels(middle).every(n=>n>=0 && n<=1)) low=middle
        else high=middle
      }
      result=channels(low)
    }
    return result.map(n=>Math.round(255*(n<=.0031308?12.92*n:1.055*n**(1/2.4)-.055))) as RGB
  }
}
