import {Fabric,paint,stone,brass,metal,screen,TAU,type Vec} from './fabric.ts'
import {vitrine,barrier,caption} from './exhibition.ts'
import {heirloom} from './relics.ts'
import {cherry,teak,gold,blue,cream,garnet,marble,opal,carpet,statePainting,partition} from './regency.ts'
import {chairOfState,lacquer,bouquet} from './heirloom.ts'
import {hangingSign,spot,dark} from './offices.ts'
import {terraceDoor} from '../centenary.ts'

const pi=Math.PI
const green=paint(0x154f43),red=paint(0xa62932),enamel=metal(0x385894,.291)
const casework=stone(0x36393e)


function orders(m:Fabric,x:number,z:number,n:number){
  const k=m.data.length
  vitrine(m,0,.021,0,4.738,1.481,2.397,.537,casework,cream)
  m.box(0,.57,-.166,4.627,1.793,.117,blue)
  for(let j=-4;j<=4;j++){
    const u=.475*j
    const ribbon=[red,enamel,gold,green][(j+n+8)%4]
    for(const s of [-1,1])m.rod([u+s*.127,2.016,-.061],[u,1.34,-.067],.097,ribbon,4)
    m.rod([u,1.212,-.1],[u,1.212,.017],.269,brass,12,.267,true)
    m.rod([u,1.212,.014],[u,1.212,.042],.141,ribbon,9,.142,true)
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      m.rod([u+.076*Math.sin(a),1.212+.076*Math.cos(a),.033],
        [u+.173*Math.sin(a),1.212+.173*Math.cos(a),.03],.044,gold,4,.008)
    }
    caption(m,u,.751,-.097,.191)
  }
  // A ceremonial key on a small marble support.
  m.box(0,.586,.367,1.754,.111,.417,marble)
  m.ring(-.59,.703,.361,.176,.049,.053,13,gold)
  m.box(.128,.705,.362,1.196,.065,.067,gold)
  for(let i=0;i<5;i++)m.box(.457+i*.067,.704,.443,.034,.061,.119-.022*(i%3),brass)
  m.place(x,0,z,0,1,k)
}

export function lowerExhibits(m:Fabric,h:number){
  m.box(55.831,0,-17.031,28.588,h,.213,cream)
  m.box(41.698,0,-23.853,.192,h,13.927,cream)
  m.box(70.019,0,-23.853,.191,h,13.891,cream)
  for(const side of [-1,1]){
    const px=terraceDoor+side*7.837
    m.box(px,0,-30.568,12.531,h,.213,cream)
    for(let j=-1;j<=1;j++)m.sign(px+j*3.347,.674,-30.443,1.767,1.512,[5,0xffffff,-34,-1])
    for(let j=0;j<2;j++){
      m.box(px,h-.081,-26.431+j*5.33,9.754,.044,.108,opal,0,true)
    }
    const from=m.data.length
    orders(m,0,0,side)
    m.place(terraceDoor+side*3.112,0,-19.083,pi,1,from)
    lacquer(m,terraceDoor+side*6.14,.021,-28.789,4.474,.778,.837)
    for(let j=-2;j<=2;j++)heirloom(m,px-side*1.691+j*.748,.8,-28.799,j+2,1)
  }
  m.box(terraceDoor,1.854,-17.171,2.247,.539,.126,dark)
  m.sign(terraceDoor,1.872,-17.243,2.191,.504,screen(204,.516),pi)
  carpet(m,55.92,-24.274,7.877,5.278)
  for(let j=0;j<4;j++)spot(m,terraceDoor,h,-29.325+j*3.336)
}

export function traditions(m:Fabric,h:number){
  // Four themes from the Palace Museum collection. Medals and city
  // keys have a dedicated low gallery reached via the northern stair.
  hangingSign(m,35.444,h-1.497,3.942,h,3.143,202,pi/2)
  for(let j=0;j<4;j++){
    const x=39.482+j*8.692
    m.box(x,h-.531,4.746,.442,.532,17.186,marble,0,true)
    for(const s of [-1,1])m.box(x,h-.552,4.746+s*5.181,.203,.054,5.481,opal,0,true)
    hangingSign(m,x,3.511,7.767,h,2.466,203+j,pi)
  }
  for(let i=0;i<2;i++){
    const x=39.468+i*8.692
    carpet(m,x,9.956,7.649,5.716)
    m.box(x,.041,10.7,6.458,.218,3.433,teak)
    if(i===0){
      for(let j=-1;j<=1;j++)chairOfState(m,x+j*1.439,.26,11.228,pi,true,j?blue:garnet)
      for(const s of [-1,1])m.box(x+s*2.769,.26,11.238,.551,.889,.593,marble)
    }else{
      const start=m.data.length
      orders(m,0,0,1)
      m.place(x,.248,10.612,pi,1,start)
    }
    barrier(m,x-3.581,8.117,x+3.581,8.117)
    barrier(m,x-3.581,8.117,x-3.581,12.863)
    barrier(m,x+3.581,8.117,x+3.581,12.863)
  }
  for(let i=0;i<2;i++)for(let j=-1;j<=1;j++){
    const x=56.857+i*8.692+j*2.231
    vitrine(m,x,.019,10.089,1.859,1.847,2.537,.763,casework,marble)
    heirloom(m,x,.809,10.089,i*3+j+1,2.4)
    caption(m,x,.375,9.151,.491,undefined,pi)
  }
  partition(m,54.587,-3.537,30.985,h,0,3.491,1.302)
  for(let i=0;i<5;i++){
    const x=37.889+i*6.943
    if(i!==0)statePainting(m,x,1.338,-3.448,2.483,2.366,[8,13,12,14,15][i],0,gold,true)
    vitrine(m,x,.02,-.596,4.371,1.967,1.543,.776,casework,marble,false)
    for(let j=-2;j<=2;j++)heirloom(m,x+j*.759,.824,-.613,Math.abs(j+i)%7,1.04)
    spot(m,x,h,.618,.176)
  }
  for(let j=0;j<4;j++)spot(m,76.28,h,1.367+j*2.245)
  lacquer(m,79.598,.019,4.27,7.34,.864,.744,pi/2)
  for(let j=-1;j<=1;j++){
    statePainting(m,81.14,1.527,4.213+j*3.053,2.823,2.541,13+j,pi/2)
    bouquet(m,79.63,.896,4.213+j*3.04,.233,11)
  }
}
