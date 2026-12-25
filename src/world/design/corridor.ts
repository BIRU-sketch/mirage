import {isEntrance} from '../doorways.ts'
import type {Relief} from '../geo.ts'
import {keyAt,Network,Way,positionAlong,deck,type Route} from '../network.ts'
import type {Row,Lot} from '../courts.ts'
import {forecourt,apron} from './courts.ts'
import type {Edges} from '../edges.ts'
import {boundaries} from './boundaries.ts'
import {promenade} from './promenade.ts'
import {random} from '../movement.ts'
import {sidewalk} from '../streets.ts'
import {marketZone} from '../trades.ts'
import {Fabric,type Surface,type Vec,light,metal,paint,screen,stone,pane,slate,iron,brass} from './fabric.ts'

const basalt=stone(0x595550),concrete=stone(0xb9b3a6),galv=metal(0x938e81)
const pole=metal(0x343d40,.33),lightBox=light(0xffe4ab,6,.044)
const cable=metal(0x2a3031,.12),cool=light(0xb1fff5,3.1,.08)
const wood=stone(0x66472c),yellow=paint(0xe4ac48),leaf=paint(0x445f32)
const signs=[16,17,19,20,27,31,39,41,42,43]
function lamp(modern:boolean,banner:number=-1){
  const m=new Fabric()
  const h=modern?10.25:7.46
  m.rod([0,-.25,0],[0,h,0],modern?.28:.21,modern?pole:galv,5,.122)
  m.box(0,-.05,0,.457,.54,.46,basalt)
  m.rod([0,h-1.39,0],[0,h+.11,-1.514],.21,galv,4,.125)
  m.box(0,h-.04,-1.83,.448,.228,1.45,pole)
  m.box(0,h-.064,-1.947,.398,.057,1.063,lightBox,0,true)
  if(modern){
    m.box(0,h+.258,-1.363,1.35,.074,2.11,pane(0x153645,4))
    m.box(0,3.73,0,.293,.41,.26,brass)
    m.box(0,4.187,0,.218,.13,.254,cool)
    m.rod([0,5.11,0],[0,5.44,1.092],.102,galv)
    m.box(0,5.326,1.09,.251,.074,.68,lightBox,0,true)
    if(banner>=0){
      m.box(0,5.69,.733,.061,1.91,1.18,iron)
      for(const side of [-1,1]){
        m.sign(side*.039,6.718,.733,1.143,.716,screen(banner),-side*Math.PI*.5)
        const a=side*.046
        for(let j=-2;j<=2;j++)m.rod([a,6.01,.712+j*.20],[a,6.42,.754+j*.20],.083,j%2?brass:cool,4,.026)
      }
    }
  }
  return m
}
const smart=lamp(true),simple=lamp(false)
const flags=signs.map(s=>lamp(true,s))
function basket(){
  const m=new Fabric()
  m.box(0,.055,0,3.55,.432,.92,concrete,0,true)
  m.box(0,.199,0,3.68,.08,1.055,basalt)
  m.box(0,.488,0,3.291,.041,.764,wood)
  for(let i=0;i<5;i++)m.dome((i-2)*.606,.59,0,.438,.219+random(i+7)*.173,leaf,5,2,true,.86)
  return m
}
const planter=basket()
const rail=metal(0x7d8b89)
const utility=new Fabric()
utility.rod([0,-.43,0],[0,6.97,0],.223,wood,5,.158)
utility.box(0,6.414,0,.168,.119,1.245,galv)
utility.box(.195,2.86,0,.249,.51,.383,slate)
utility.rod([0,4.79,0],[0,5.632,-1.46],.076,galv)
utility.box(0,5.551,-1.46,.346,.105,.83,iron)
utility.box(0,5.48,-1.46,.318,.079,.75,light(0xffc484,3.5,.044),0,true)
for(const side of [-1,1])utility.rod([0,6.48,.52*side],[0,6.734,.52*side],.108,iron)
function equipment(m:Fabric,route:Route,index:number,terrain:Relief,id:number,net:Network){
  const k=route.kind
  if(k===Way.Path||k===Way.Rail||k>=Way.Water||route.length<12)return
  const isTrain=k===Way.Tram
  const major=k>=Way.Collector&&!isTrain
  const local=k<Way.Collector
  const seed=random(index*713)
  if(local&&(k===Way.Service||route.length<39||seed<.416&&!marketZone(route.points[0],route.points[1])))return
  if(route.flags&8)return
  const spacing=isTrain?33:major?38:30
  const turn=Math.cos(index)>0?1:-1
  const sides=isTrain?[1]:k>=4?[-1,1]:[turn]
  const w=route.width/2
  for(const side of sides){
    const off=side*(w+(isTrain?-.084:major?Math.min(.42,sidewalk(route)*.5):.47))
    const begin=major?Math.min(route.length*.5,19):local?6:3
    for(let d=begin,j=0;d<route.length-3;d+=spacing,j++){
      const p=positionAlong(route,d,off)
      if(keyAt(p.x,p.z)!==id)continue
      if(!isTrain&&!(route.flags&1)&&net.space.distance(p.x,p.z,route)<.34)continue
      const angle=Math.atan2(p.dz,p.dx)
      const y=terrain.at(p.x,p.z)+deck(route,d)
      const pitch=angle+(side<0?Math.PI:0)
      if(isTrain){
        m.rod([p.x,y-.03,p.z],[p.x,y+5.79,p.z],.163,iron)
        const c=positionAlong(route,d)
        m.rod([p.x,y+5.316,p.z],[c.x,y+5.326,c.z],.084,rail)
        m.rod([c.x,y+4.9,c.z],[c.x,y+5.326,c.z],.036,cable)
        if(d+spacing<route.length){
          const next=positionAlong(route,d+spacing)
          m.rod([c.x,y+4.924,c.z],[next.x,terrain.at(next.x,next.z)+deck(route,d+spacing)+4.924,next.z],.044,cable)
        }
      }else if(local){
        if(isEntrance(p.x,p.z))continue
        m.copy(utility,p.x,y,p.z,pitch)
        if(d+spacing>=route.length)continue
        const b=positionAlong(route,d+spacing,off)
        if(net.space.distance(b.x,b.z,route)<.34||isEntrance(b.x,b.z))continue
        const h=terrain.at(b.x,b.z)
        for(const offset of [-.513,.513]){
          const link=(t:number):Vec=>[p.x+(b.x-p.x)*t-p.dz*offset,y+6.705+(h-y)*t-1.984*t*(1-t),p.z+(b.z-p.z)*t+p.dx*offset]
          let a=link(0)
          for(let n=1;n<=4;n++){
            const end=link(n*.25)
            m.rod(a,end,.032,cable,3)
            a=end
          }
        }
      }else{
        const modern=k>3||seed>.53
        const style=modern?(j%3===1?flags[(j+index)%flags.length]:smart):simple
        if(!isEntrance(p.x,p.z))m.copy(style,p.x,y,p.z,pitch)
        if(k===Way.Arterial&&route.width>8.4&&d+13<route.length&&random(index+j)>.423){
          const a=positionAlong(route,d+9,side*(w+3.278))
          if(net.space.distance(a.x,a.z,route)>1.88&&!isEntrance(a.x,a.z))
            m.copy(planter,a.x,terrain.at(a.x,a.z)+.09,a.z,Math.atan2(a.dz,a.dx))
        }
      }
    }
  }
}

function signal(phase:number){
  const m=new Fabric()
  m.box(0,-.15,0,.387,.51,.387,basalt)
  m.rod([0,0,0],[0,6.61,0],.176,pole,6,.124)
  m.rod([0,6.53,0],[0,6.53,-3.3],.129,pole)
  for(const [off,h] of [[-.28,2.203],[-3,5.03]]){
    m.box(0,h,off,.383,1.38,.526,iron,0,true)
    for(let i=0;i<3;i++){
      const s:Surface=[10,[0xff3020,0xffb632,0x3cee8d][i],i,phase]
      const mid=h+1.117-.411*i
      m.rod([-.195,mid,off],[-.224,mid,off],.332,s,8,.325,true)
      m.box(-.263,mid+.164,off,.209,.032,.427,pole)
    }
  }
  m.box(0,.461,0,.196,.171,.196,yellow)
  return m
}
const signals=[signal(0),signal(1)]

/** A second ring of small streaming cells, built in the transport worker.
 * Only the local tile owns each object, including at street boundaries. */
export function corridor(net:Network,terrain:Relief,nodes:number[][],id:number,rows:Row[]=[],lots:Lot[]=[],edges?:Edges){
  const m=new Fabric()
  if(edges)boundaries(m,terrain,edges,id)
  for(const lot of lots)apron(m,terrain,lot)
  for(const row of rows)forecourt(m,terrain,row)
  if(id===keyAt(-134,-3700)||id===keyAt(-63,-3579))promenade(m,terrain,id)
  const done=new Set<number>()
  for(const {index,i} of net.tiles[id]){
    const r=net.routes[index]
    if(!done.has(index)){
      done.add(index)
      equipment(m,r,index,terrain,id,net)
    }
    if(r.kind!==Way.Tram)continue
    const p=r.points
    const begin=p[i+2],length=p[i+5]-begin
    if(length<.33)continue
    const n=Math.ceil(length/14)
    for(let j=0;j<n;j++){
      const a=begin+j*length/n,b=begin+(j+1)*length/n
      for(const side of [1,-1]){
        const start=positionAlong(r,a,side*1.705),end=positionAlong(r,b,side*1.705)
        const y=terrain.at(start.x,start.z)+8.35,h=terrain.at(end.x,end.z)+8.35
        m.rod([start.x,y+.853,start.z],[end.x,h+.853,end.z],.094,rail)
        m.rod([start.x,y-.23,start.z],[start.x,y+.867,start.z],.14,rail)
      }
    }
  }
  for(const [x,z] of nodes){
    if(keyAt(x,z)!==id)continue
    const route=net.closest(x,z,12,Way.Local,Way.Highway)
    if(!route)continue
    const {dx,dz}=route
    const side=route.route.width*.5+.526
    const phase=Number(Math.abs(dx)>Math.abs(dz))
    const a=Math.atan2(dz,dx)
    const offset=route.route.flags&2?[1]:[-1,1]
    for(const k of offset){
      const u=x-k*(dx*3.084+dz*side),v=z+k*(dx*side-dz*3.084)
      if(!isEntrance(u,v))m.copy(signals[phase],u,terrain.at(u,v),v,k>0?a:a+Math.PI)
    }
  }
  return m.packet()
}
