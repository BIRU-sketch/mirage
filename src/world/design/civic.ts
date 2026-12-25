import {type Draft,type Vec,type XZ,at,circle,Fabric,metal,stone,paint,light,screen,tile,grass,ivory,iron,silver,slate,pearl,amber} from "./fabric.ts"
import type {Relief} from '../geo.ts'

const lamp=light(0xfff2d9,7,.08)
const lime=grass(0x526830)
const granite=tile(0xb7ac9e,1.35)
const basalt=stone(0x474741,.38)


// Cross-sections of OSM 151431279 and its inner arc against the pedestrian
// apron (151431280). The outer edge follows the slope above the square.
const meskel:XZ[][]=[
  [[-16,-3443],[-58,-3430]], [[-12,-3437],[-45,-3395]],
  [[18,-3402],[-8,-3366]], [[51,-3379],[29,-3331]],
  [[70,-3368],[57,-3310]], [[98,-3354],[83,-3295]],
  [[121,-3345],[114,-3277]], [[158,-3335],[152,-3262]],
  [[183,-3332],[183,-3257]], [[207,-3333],[212,-3256]],
  [[229,-3337],[247,-3267]], [[242,-3342],[277,-3281]],
  [[265,-3359],[306,-3302]], [[275,-3369],[322,-3310]],
]
export const square=(terrain:Relief):Draft=>(m,t,f)=>{
  const point=(i:number,q:number,extra=0):Vec=>{
    const [[x,z],[u,v]]=meskel[i]
    const a=x+(u-x)*q,b=z+(v-z)*q
    const y=terrain.at(x,z)*(1-q)+terrain.at(u,v)*q
    return [a,Math.max(terrain.at(a,b)+.26,y+q*3.6+.32)+extra,b]
  }
  const paving=tile(0xc3ac96,2.08),walk=tile(0xc2b79f,1.2)
  const edge=stone(0xc7bba7)
  const white=paint(0xeadecb)
  const cols=meskel.length-1
  for(let i=0;i<cols;i++){
    for(let j=0;j<17;j++){
      const u=j/17,v=(j+1)/17
      const from=point(i,u),to=point(i+1,u)
      const top=point(i,v),end=point(i+1,v)
      // The proscenium faces north. Treads look up and risers north.
      const height=Math.min(.49,.58*(top[1]-from[1]))
      const low=point(i,v,-height),right=point(i+1,v,-height)
      m.quad(from,low,right,to,j%6===0?walk:j===16?edge:grass(j%2===0?0x627535:0x506d2d))
      m.quad(low,top,end,right,edge)
      if(j===0){m.quad(point(i,0,-2),from,to,point(i+1,0,-2),edge)}
      if(j===16)m.quad(point(i+1,1,-7),end,top,point(i,1,-7),basalt)
      t.rod([from[0],from[1]+.11,from[2]],[top[0],top[1]+.11,top[2]],1.95,white)
      if(i%2===1)f.rod([from[0],from[1]+.91,from[2]],[top[0],top[1]+.91,top[2]],.113,silver)
      if(j%4===0)t.rod([from[0],from[1]+.28,from[2]],[to[0],to[1]+.28,to[2]],.23,pearl)
    }
    const [x,y,z]=point(i,.93),[u,h,v]=point(i+1,.93)
    const a=Math.atan2(v-z,u-x)
    const width=Math.max(7,Math.hypot(u-x,v-z)-2.4)
    if(i>0&&i<cols-1){
      // Individual displays face the centre of the square.
      const l=(x+u)/2,r=(z+v)/2,py=Math.max(y,h)
      for(const k of [-.32,.32])t.box(l+Math.cos(a)*width*k,py-2,r+Math.sin(a)*width*k,.62,7,.6,slate)
      m.box(l,py+3.4,r,width,6.1,1.3,iron,a,true)
      t.sign(l+Math.sin(a)*.69,py+3.6,r-Math.cos(a)*.69,width-.38,5.74,screen([13,7,42,9,41,43,7,8,13,42,7,43,9][i]),a+Math.PI)
    }
    if(i%3===1){
      m.rod([x,y-1,z],[x,y+23,z],.85,iron,7,.45)
      m.box(x,y+22,z,5.5,2.68,.98,lamp,a)
    }
  }
  // Subdivide the irregular fan for a pavement that follows the terrain.
  const outline:XZ[]=[...meskel.map(r=>r[0]),[286,-3384],[295,-3395],[246,-3404],[135,-3421],[49,-3433]]
  const center:XZ=[150,-3386]
  const vertex=(a:XZ,s:number):Vec=>{
    const x=center[0]+s*(a[0]-center[0]),z=center[1]+s*(a[1]-center[1])
    return [x,terrain.at(x,z)+.285,z]
  }
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length]
    for(let j=0;j<12;j++){
      const p=vertex(a,j/12),q=vertex(a,(j+1)/12)
      const r=vertex(b,(j+1)/12),s=vertex(b,j/12)
      if(j===0)m.triangle(p,q,r,paving)
      else m.quad(p,q,r,s,i%3===1?tile(0xc2b19f,2.1):paving)
    }
  }
  for(let i=0;i<9;i++){
    const x=52+i*20,z=-3423+i*2.66,y=terrain.at(x,z)+.24
    t.cylinder(x,y,z,.12,6.15,6,iron)
    t.box(x,y+6,z,.62,.33,.62,lamp)
  }
  // Leave the ceremonial axis clear. Place lighting along the edge of
  // the seating apron and on both sides of the market tables.
  for(const [x,z] of [[35,-3394],[63,-3381],[79,-3372],[111,-3359],[151,-3347],
    [189,-3346],[230,-3349],[263,-3369],[72,-3399],[99,-3396],[219,-3368],[243,-3373]]){
    const y=terrain.at(x,z)
    t.cylinder(x,y-.21,z,.221,.85,7,granite)
    t.cylinder(x,y+.57,z,.098,5.35,6,iron)
    t.cylinder(x,y+5.51,z,.623,.109,10,iron)
    t.cylinder(x,y+5.612,z,.525,.325,10,light(0xffdaa1,4.9,.08))
    t.cylinder(x,y+5.914,z,.688,.105,10,iron)
  }
  for(const x of [101,108,115]){
    const z=-3390+.16*(x-108),y=terrain.at(x,z)
    t.cylinder(x,y,z,1.7,1.11,14,granite)
    t.cylinder(x,y+1,z,.19,14.6,8,silver)
    t.flag(x,y+13.2,z,3.72)
  }
}


