import {Fabric,type Surface,metal,screen} from '../fabric.ts'
import {coachwork,type Body} from './coachwork.ts'
import {greenhouse,mirror,type House} from './glasshouse.ts'
import {commuter} from './commuter.ts'
import {trim,seq,blend,gasket,satin,chrome,groove,low,stop,amber,reflex,vents,plate} from './surface.ts'

const enamel:Surface=[10,0,0,4]
const ivory=metal(0xeae8dc,.349)
const bevel=metal(0x949da1,.78)
const lamp=metal(0xbabfc2,.846)

// A surviving boxy taxi converted to electric drive. The round headlamps,
// painted roof, chrome and small steel wheels belong to the earlier body.
// It uses no external maker mark or real registration.
export function classic(mid=false){
  const m=new Fabric()
  const box:Body={
    length:4.163,width:1.677,clearance:.175,radius:.306,corner:.135,
    axles:[-1.247,1.232],deck:x=>.927-.012*x-.034*(x*.481)**4,
    style:4,paint:enamel
  }
  const house:House={
    span:v=>[-1.287+.409*v,1.028-.43*v],edge:v=>.752-.098*v,
    y:(x,v)=>blend(box.deck(x)+.016,1.402-.028*x*x,v),
    frontBow:.091,rearBow:.069,finish:ivory,
    pillars:[0,.056,.147,.167,.484,.534,.865,.886,.957,1],
    slots:[-1,6,-2,6,-1,1,-2,6,-1]
  }
  if(mid){
    commuter(m,box,house)
    m.box(.022,1.416,0,.219,.116,.499,ivory)
    return m
  }
  const {side,end}=coachwork(m,box)
  const cab=greenhouse(m,house)
  m.box(.047,1.453,0,.206,.124,.523,ivory,0,true)
  m.box(.041,1.439,0,.229,.029,.553,satin)
  m.sign(.154,1.464,0,.457,.101,screen(21,.5),-Math.PI*.5)
  m.sign(-.058,1.464,0,.457,.101,screen(21,.5),Math.PI*.5)
  for(const k of [-1,1]){
    mirror(m,cab.side(k,.847,.138),k,chrome,.878)
    trim(m,seq(6,-.856,.863).map(x=>side(x,.269,k,.019)),.016,bevel,5)
    for(const v of [.731,.876]){
      trim(m,seq(15,-1.95,1.955).map(x=>side(x,v,k,.013)),v===.731?.025:.015,bevel,5)
    }
    for(const [i,x] of [-.961,-.113,.879].entries()){
      const foot=i===0?-.818:x+.028
      trim(m,seq(7).map(t=>side(blend(foot,x,t),blend(.246,box.deck(x),t),k,.009)),.009,groove)
      if(i===2)continue
      const p=side(x+.119,.78,k,.021)
      m.box(p[0],p[1],p[2],.151,.028,.036,chrome,0,true)
      m.rod([p[0]-.039,p[1]-.026,p[2]-k*.03],[p[0]-.039,p[1]-.026,p[2]+k*.005],.019,chrome,5,.019,true)
    }
    m.box(2.114,.301,k*.737,.152,.082,.104,groove,0,true)
    m.box(-2.114,.301,k*.737,.152,.082,.104,groove,0,true)
    // Three concentric rings surround the glass.
    const z=k*.606
    for(const [i,s] of [gasket,chrome,lamp,low].entries()){
      const x=2.082+i*.022
      const d=[.239,.216,.19,.117][i]
      m.rod([x,.638,z],[x+.028,.638,z],d,s,16,d-.014,true)
    }
    for(let j=0;j<4;j++){
      const v=(j-1.5)*.031
      m.rod([2.154,.577,z+v],[2.154,.701,z+v],.005,chrome)
    }
    m.box(2.099,.437,k*.626,.061,.084,.152,amber)
    m.box(-2.123,.487,k*.537,.092,.201,.357,chrome)
    m.box(-2.15,.508,k*.537,.068,.156,.336,reflex)
    for(let j=0;j<3;j++)m.box(-2.161,.541,k*(.438+.102*j),.063,.106,.081,[stop,low,amber][j])
    for(const x of [-1.424,1.597])trim(m,seq(4,x-.273,x+.279).map(u=>[u,box.deck(u)+.041,k*.564]),.008,gasket)
    m.rod([1.594,.935,k*.602],[1.622,.958,k*.634],.032,chrome)
    m.box(k*2.124,.294,0,.133,.106,1.56,bevel,0,true)
    m.box(k*2.143,.339,0,.133,.036,1.565,gasket)
    for(const s of [-1,1])m.box(k*2.139,.266,s*.429,.157,.194,.07,satin)
    plate(m,k,k*2.184,.224,true,.473)
  }
  m.box(2.104,.493,0,.061,.302,.994,gasket)
  m.box(2.114,.511,0,.07,.267,.907,vents)
  for(const y of seq(6,.528,.763))m.box(2.154,y,0,.034,.012,.949,chrome)
  m.box(2.171,.577,0,.018,.127,.081,metal(0x294670))
  m.box(-2.117,.734,0,.061,.031,1.439,chrome)
  return m
}
