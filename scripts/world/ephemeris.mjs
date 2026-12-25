// Build a local sky calendar. Runs only on content authoring machines.
// Stage two guard samples so the first and last hours can use cubic
// interpolation without wrapping between physically different nights.
import * as Astro from 'astronomy-engine'
import {gzipSync} from 'node:zlib'
import {writeFile} from 'node:fs/promises'
import {LAT,LON,radians} from '../../src/world/geo.ts'
import {HOURS,STRIDE} from '../../src/world/ephemeris.ts'

const time0=Date.UTC(2057,0,1,-3)
const site=new Astro.Observer(LAT,LON,2350)
const values=new Int16Array((HOURS+3)*STRIDE)
let offset=0
for(let i=-1;i<=HOURS+1;i++){
  const t=new Astro.AstroTime(new Date(time0+3600000*i))
  for(const body of [Astro.Body.Sun,Astro.Body.Moon]){
    const eq=Astro.Equator(body,t,site,true,true)
    const {azimuth,altitude}=Astro.Horizon(t,site,eq.ra,eq.dec)
    const az=azimuth*radians,el=altitude*radians,radial=Math.cos(el)
    values[offset++]=Math.round(32767*Math.sin(az)*radial)
    values[offset++]=Math.round(32767*Math.sin(el))
    values[offset++]=Math.round(-32767*Math.cos(az)*radial)
    const size=body===Astro.Body.Sun?695700:1737.4
    values[offset++]=Math.round(5000000*Math.asin(size/(eq.dist*Astro.KM_PER_AU)))
  }
  const lib=Astro.Libration(t)
  values[offset++]=Math.round(lib.elon*2048)
  values[offset++]=Math.round(lib.elat*2048)
  const rotation=(Astro.SiderealTime(t)*15+LON)*radians
  values[offset++]=Math.round(32767*Math.sin(rotation))
  values[offset++]=Math.round(32767*Math.cos(rotation))
}
if(values.length!==offset||values[3]<22000)throw new Error('Incorrect ephemeris format')
const data=gzipSync(values,{level:9})
await writeFile('public/world/addis-2057.bin.gz',data)
console.log('Jan 1 to Dec 31, Addis Ababa 2057',offset/STRIDE,'hourly records,',data.byteLength,'compressed bytes')

