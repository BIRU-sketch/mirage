import {Fabric,type Draft,paint,metal,stone,tile,light,screen,pane,iron,pearl,slate,silver} from './fabric.ts'
import {railHeight,platformSlope,stationSign,type Stop} from '../transit.ts'
import type {Relief} from '../geo.ts'
const green=metal(0x117353,.31),blue=metal(0x1a577e,.43)
const concrete=stone(0xaca89a,.5)
const protective=pane(0x385256,3.75,2)
const tactile=paint(0xe9bc54)
const diode=light(0xbffff7,2.8,.19)

// The platform is centered on the paired track alignments. They retain
// their existing grades so carriage floors and platform lips agree.
export const platform=(stop:Stop,index:number,terrain:Relief):Draft=>(m,t,f)=>{
  const half=stop.width*.5
  const scheme=stop.dist[0]<0?blue:green
  const y=railHeight+.56
  const grade=platformSlope(stop,terrain)
  const edge=half+1.68,outer=edge+3.77
  m.box(0,y-1.62,0,59,.89,outer*2+.34,concrete,0,true)
  // Repeated shallow folded canopy over the two side platforms.
  for(const s of [-1,1]){
    const a=s>0?0:Math.PI
    const z=s*(edge+1.87)
    m.box(0,y-.77,z,59,.77,3.83,tile(0xc3b8a4,.7))
    m.box(0,y+.15,s*(outer-.15),47,2.12,.163,protective)
    m.box(0,y-.55,s*outer,59,1.49,.21,scheme)
    m.box(0,y+3.73,s*(edge+1.37),52,.254,5.69,metal(0xe1dcc9),0,true)
    t.box(0,y+3.51,s*(outer+.295),52,.43,.18,scheme,0,true)
    t.box(0,y+3.486,s*(outer+.396),52,.048,.053,diode)
    t.box(0,y+.016,s*(edge+.467),58.65,.025,.317,tactile)
    t.box(0,y+.014,s*edge,58.96,.053,.084,slate)
    t.box(0,y+1.121,s*outer,58.78,.084,.121,silver)
    for(let i=-4;i<=4;i++){
      const x=i*6
      t.box(x,y,s*(outer-.53),.265,3.74,.271,iron)
      t.rod([x,y+2.27,s*(outer-.53)],[x,y+3.74,s*(edge-.54)],.197,iron)
      t.box(x,y+3.231,s*(edge+1.63),4.14,.083,.12,pearl,0,true)
      for(let j=0;j<4;j++)f.box(x+j*1.25-1.8,y+.93,s*outer,.051,.21,.046,silver)
    }
    for(const x of [-16,1,18]){
      t.box(x,y+1.13,s*(outer-.337),4.27,1.12,.16,scheme,0,true)
      t.sign(x,y+1.21,s*(outer-.424),4.06,.98,screen(stationSign+index),a+Math.PI)
      f.box(x,y+.396,s*(outer-1.184),3.34,.122,.514,metal(0xa37741),0,true)
      for(const b of [-1.35,1.35])f.box(x+b,y,s*(outer-1.184),.221,.4,.467,slate)
    }
    m.sign(0,y+1.018,s*(outer+.13),7.33,1.86,screen(stationSign+index),a)
    // Lift and segmented access stairs outside the track envelope.
    const x=s*22,uz=s*(outer+1.327)
    m.box(x,-1,uz,4.423,y+4.79,2.79,protective)
    t.box(x,y+3.79,uz,4.66,.39,3.17,scheme)
    t.sign(x,y+1.04,uz+s*1.413,3.02,1.42,screen(40),a)
    for(let j=0;j<2;j++){
      const up=y*.5
      const z=s*(outer+1.62)
      const high=up*j
      const x0=-s*(12-j*9),x1=x0+s*7.6
      t.rod([x0,high-.27,z],[x1,high+up-.38,z],1.52,concrete)
      t.box(x1+.7*s,high+up-.37,z,1.5,.39,1.71,concrete,0,true)
      for(const side of [-.79,.79]){
        t.rod([x0,high+1.07,z+side],[x1,high+up+1.07,z+side],.085,silver)
        for(let k=0;k<=5;k++)f.box(x0+k*1.52*s,high+k*up*.2-.45,z+side,.065,1.52,.065,slate)
      }
      for(let k=0;k<25;k++)f.box(x0+s*.304*(k+.5),high+k*up/25-.41,z,.326,.59,1.71,concrete)
    }
    for(const dx of [-26,-8,8,26])m.box(dx,-1.61,s*(outer-.73),1.31,y+.48,1.09,concrete)
  }
  for(const layer of [m,t,f]){
    const v=layer.data
    for(let i=0;i<v.length;i+=12)v[i+1]+=v[i]*grade
  }
}
