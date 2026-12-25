import {smooth} from './geo.ts'

/** A dimmer on the street responds to the light on the pavement.
 * People, star visibility and service intervals still use solar time. */
export function lampLevel(sunHeight:number,overcast:number,rain:number,mist:number){
  const weather=Math.max(rain,overcast,mist*mist*.81)
  const dusk=1-smooth(-.096,.119+.193*weather,sunHeight)
  const daytime=.179*rain+.054*smooth(.32,1,mist)
  return dusk+(1-dusk)*daytime
}

/** Optical coefficients in the valley air. The clear molecular
 * component continues above a thinner, variable aerosol component.
 * Dry-season dust washes out in rain. Mist adds its own scattering.
 * All values are art-directed for the fictional 2057 city. */
export function valleyAir(day:number,h:number,wet:number,mist:number,cover:number){
  const dry=1-smooth(138,187,day)*(1-smooth(246,294,day))
  const inversion=(1-smooth(.115,.756,h))*(.45+.55*smooth(-.145,.065,h))
  const dust=(.53+.47*dry)*(1-.827*wet)
  return {
    warmth:inversion*(.577+.423*dust),
    scale:467+534*(1-inversion)-145*mist,
    haze:.000058+.000043*dust+.000112*inversion*dust+.00121*mist*mist+.00008*cover,
    molecular:.0000185+.000008*mist,
  }
}
