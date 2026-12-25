import {liftSpec} from './design/circulation.ts'
import {SiteFrame} from './siteFrame.ts'

export const abrehot=new SiteFrame(270.31,-5566.03,-89.88)
export const bookFloor=223.52,readingPitch=5.55
export const libraryHeight=27.74
export const libraryCar=liftSpec(abrehot,0,-16.96,0,[0,1,2,3].map(j=>bookFloor+.018+j*readingPitch),'Abrehot',2.76,2.54,2.694)
export function libraryCourt(x:number,z:number){
  if(Math.abs(x-270)>82||Math.abs(z+5566)>64)return false
  const u=abrehot.u(x,z),v=abrehot.v(x,z)
  return u>-34.38&&u<34.6&&v> -33.12&&v<52.21
}

export const libraryWalks=[
  abrehot.path([[1.83,50.3],[1.74,36.8],[1.74,29],[.44,24.25],[.48,17.63],[.52,10.46],[3.76,6.17],[7.29,3.75],[8.78,1.93]]),
  abrehot.path([[-33.69,38.9],[-17,39.32],[-9.42,39.27],[-.38,39.23],[12.57,39.26],[26.53,39.33],[32.63,39.15]]),
  abrehot.path([[10.06,3.23],[6.42,6.99],[2.14,9.15],[-2.74,9.13],[-6.59,6.86],[-9.2,3.38],[-9.83,-1.51]]),
  abrehot.path([[-1.29,22.16],[-1.31,24.72],[-3.42,28.05],[-4.45,33.52],[-6.8,37.29],[-15.98,40.25],[-24,40.26]]),
]
export function libraryLevel(x:number,z:number,ground:number){
  if(!libraryCourt(x,z))return -Infinity
  const v=abrehot.v(x,z)
  if(v<32.21)return bookFloor+.016
  if(v<35.17)return bookFloor-.021-.154*Math.min(8,Math.ceil((v-32.2)/.371))
  return Math.max(ground+.211,bookFloor-1.25)
}

export type ReadingBay={x:number,y:number,z:number,a:number,id:number}
export const readingBays:ReadingBay[]=[]
for(let j=0;j<4;j++){
  for(const s of [-1,1])for(let i=0;i<4;i++)
    readingBays.push({x:s*20.4,y:j*readingPitch,z:-10.5+i*6.37,a:s*Math.PI/2,id:readingBays.length+16321})
}
export const chairs=[-.99,0,.99]
export const chairGap=1.06
export const readingSeats=readingBays.flatMap(bay=>chairs.flatMap((offset,i)=>[-1,1].map(side=>{
  const c=Math.cos(bay.a),s=Math.sin(bay.a)
  const [x,z]=abrehot.at(bay.x+c*offset-s*chairGap*side,bay.z+s*offset+c*chairGap*side)
  const phi=bay.a+abrehot.a
  return {x,z,y:bookFloor+bay.y+.024,dx:Math.sin(phi)*side,dz:-Math.cos(phi)*side,id:bay.id*113+i*7+side}
})))
