import {gradeVictory} from './victory.ts'
import {gradeMunicipality} from './municipal.ts'
import {gradeCongress} from './unionCampus.ts'
import {gradeScience} from './sciencePark.ts'
import {gradePalace} from './jubilee.ts'
import {gradeFields} from './sportPark.ts'
import {smooth,clamp,type Relief} from './geo.ts'

// Local earthworks inside the park, in metres above the simulation datum.
// The base elevation raster resolves a small number of samples across a
// flight of stairs. Sculpt that raster once before sharing with workers.
// Analytic treads below are used for foot and camera contact.
export const parkZ=-4929
export const lakeY=169.46
export const seats=23
export const steps=36
export const upperDeck=193.8
export const stage=170.06

export function grade(terrain:Relief){
  gradeFields(terrain)
  gradePalace(terrain)
  gradeScience(terrain)
  gradeCongress(terrain)
  gradeMunicipality(terrain)
  gradeVictory(terrain)
  for(let z=-5120;z<=-4736;z+=32){
    const v=z-parkZ
    for(let x=-288;x<=160;x+=32){
      const index=(z/32+768)*1537+x/32+768
      const old=terrain.samples[index]
      // A level basin along the Bantyiketu corridor, then stepped
      // seating below a public esplanade on the eastern bank.
      const r=Math.hypot(x-60,v)
      const terrace=upperDeck-Math.max(0,r-30)*.135
      const lawn=clamp((x+155)/85,0,1)*6.86+lakeY
      const h=x< -85?lawn:Math.max(lawn,terrace)
      const k=(1-smooth(104,163,Math.abs(v)))*smooth(-279,-238,x)*(1-smooth(87,155,x))
      terrain.samples[index]=old+(h-1.17-old-(x>=-96&&x<=0?1.12:0))*k
    }
  }
}

export function gardenGround(x:number,z:number){
  if(x< -248||x>96||z < -5042||z> -4816)return -Infinity
  const u=z-parkZ
  const r=Math.hypot(60-x,u)
  if(x<60&&r<=131&&Math.abs(u)<r*.674){
    const k=clamp(Math.floor((131-r)/2.8),0,steps-1)
    return upperDeck-(steps-1-k)*.438
  }
  if(r<=32)return upperDeck+.1
  if(x>=-144&&x< -94){
    const s=Math.hypot(x+339,u)
    if(Math.abs(u)<s*.274&&s>=201&&s<=242)return stage+(Math.floor((s-201)/(41/seats))+1)*.274
  }
  if(x< -131&&((x+144)/14)**2+(u/34)**2<1)return stage+.36
  return lakeY
}

// Keep mapped canopy in the ravine. Hand-placed trees mark the borders
// of these walkable festival grounds.
export function reservedGarden(x:number,z:number){
  return x>-241&&x<118&&z>parkZ-126&&z<parkZ+126
}

