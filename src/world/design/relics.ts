import {Fabric,TAU,metal,silver,brass,paint,type Vec} from './fabric.ts'
import {gold,teak,marble} from './regency.ts'

const bronze=metal(0x92613b,.631),jade=metal(0x245347,.421)
const ruby=metal(0x931c34,.31),onyx=paint(0x191411),enamel=metal(0x3671a1,.43)

/** Small speculative diplomatic gifts, drafted at table scale. */
export function heirloom(m:Fabric,x:number,y:number,z:number,index:number,scale=1){
  const k=m.data.length
  m.cylinder(0,0,0,.177,.021,12,teak)
  m.cylinder(0,.021,0,.163,.016,12,brass)
  m.cylinder(0,.037,0,.16,.029,12,onyx)
  if(index===0||index===3){
    const tall=index===0
    m.lathe(0,0,[[.103,.066],[.099,.105],[.071,.113],[.133,.169],[.153,.281],[.068,.369],
      [.049,.409],[.073,.455],[.062,.459],[.05,.398]],13,tall?jade:enamel)
    for(const [r,h] of [[.101,.097],[.14,.177],[.148,.286],[.071,.448]]){
      m.ring(0,h,0,r+.009,.018,.018,12,gold)
    }
    for(let j=0;j<9;j++){
      const a=TAU*j/9
      m.rod([.134*Math.sin(a),.194,.134*Math.cos(a)],[.156*Math.sin(a),.276,.156*Math.cos(a)],.047,brass,4,.008)
    }
    if(!tall){
      m.dome(0,.459,0,.079,.046,gold,8,3)
      m.cylinder(0,.496,0,.021,.023,7,brass)
    }
  }else if(index===1){
    // Table-sized obelisk with recessed imitation doors.
    m.box(0,.066,0,.223,.039,.197,bronze)
    m.box(0,.105,0,.168,.026,.149,brass)
    m.rod([0,.131,0],[0,.518,0],.169,marble,4,.113,true)
    m.dome(0,.518,0,.052,.041,bronze,8,3)
    for(let j=0;j<6;j++){
      const h=.173+j*.057
      for(const side of [-1,1])m.box(0,h,(.059-j*.0027)*side,.054,.035,.014,j?bronze:onyx)
    }
  }else if(index===2){
    m.cylinder(0,.066,0,.151,.062,13,gold)
    m.dome(0,.125,0,.139,.173,ruby,13,6)
    for(let j=0;j<7;j++){
      const a=TAU*j/7
      const point=(r:number,h:number):Vec=>[r*Math.cos(a),h,r*Math.sin(a)]
      m.rod(point(.132,.121),point(.126,.237),.041,gold,4,.028)
      m.rod(point(.126,.237),point(.006,.326),.036,brass,4,.024)
      m.rod(point(.152,.096),point(.16,.098),.034,j%2?ruby:jade,5,.034,true)
    }
    m.cylinder(0,.313,0,.03,.054,6,brass)
    m.box(0,.351,0,.015,.103,.022,gold)
    m.box(0,.415,0,.074,.016,.023,gold)
  }else if(index===4){
    m.lathe(0,0,[[.119,.067],[.119,.103],[.029,.154],[.043,.229],[.133,.261],[.164,.352],
      [.163,.407],[.148,.408],[.145,.357],[.109,.288],[.001,.272]],13,silver)
    m.ring(0,.396,0,.171,.023,.021,13,gold)
    for(const s of [-1,1]){
      m.rod([s*.133,.253,0],[s*.203,.31,0],.024,gold)
      m.rod([s*.203,.31,0],[s*.15,.392,0],.024,brass)
    }
  }else if(index===5){
    m.box(0,.066,0,.26,.047,.169,marble)
    m.box(0,.113,0,.132,.124,.111,gold)
    m.rod([0,.37,-.041],[0,.37,.036],.359,bronze,14,.362,true)
    m.rod([0,.37,.032],[0,.37,.059],.293,enamel,14,.293,true)
    for(let j=0;j<8;j++){
      const a=j*TAU/8
      m.rod([0,.37,.071],[.131*Math.sin(a),.37+.131*Math.cos(a),.067],.039,gold,4,.003)
    }
  }else{
    m.lathe(0,0,[[.092,.066],[.093,.086],[.059,.113],[.106,.176],[.163,.209],[.153,.227],
      [.082,.201],[.001,.173]],12,bronze)
    m.ring(0,.215,0,.162,.027,.024,12,gold)
    m.dome(0,.227,0,.141,.108,jade,11,4)
    m.cylinder(0,.311,0,.023,.077,6,brass)
    m.dome(0,.373,0,.044,.039,ruby,7,3,true)
  }
  m.place(x,y,z,0,scale,k)
}
