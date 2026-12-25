// Integrated path lengths through three stratified layers, in kilometres.
// A square-root encoding concentrates samples at low altitudes and near
// the horizon. A is visibility of outer space along the sunlight ray.
import {gzipSync} from 'node:zlib'
import {writeFile} from 'node:fs/promises'

const earth=6371,top=earth+100
const width=256,height=112,count=176
const result=new Uint8Array(width*height*4)
let index=0
for(let row=0;row<height;row++){
  const initial=100*(row/(height-1))**2
  const r=earth+initial
  for(let col=0;col<width;col++){
    const c=(2*col/(width-1))-1
    const mu=c*Math.abs(c),p=mu*r
    if(mu<0&&r*r-p*p<earth*earth){index+=4;continue}
    const far=Math.sqrt(top*top-r*r+p*p)-p
    let ray=0,mie=0,ozone=0
    for(let j=0;j<count;j++){
      const f=(j+.5)/count,t=far*f*f
      const h=Math.sqrt(r*r+(2*p+t)*t)-earth
      const dt=2*f*far/count
      ray+=dt*Math.exp(-h*.125)
      mie+=dt*Math.exp(-h/1.2)
      ozone+=dt*Math.max(0,1-Math.abs(h-25)/15)
    }
    for(const v of [ray/768,mie/288,ozone/1152])result[index++]=Math.min(255,Math.round(255*Math.sqrt(v)))
    result[index++]=255
  }
}
const raw=gzipSync(result,{level:9})
await writeFile('public/world/columns.bin.gz',raw)
console.log(width+' × '+height+' optical column table',raw.byteLength,'bytes')

