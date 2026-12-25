import {Fabric,metal,paint,brass,stone,ivory,timber,screen,TAU,type Surface,type Vec} from './fabric.ts'
import {caption,barrier,canvas,mahogany,vitrine} from './exhibition.ts'
import {decor,mesob,rug,walnut,cushion} from './furnishings.ts'
import {bronze,dark,soft,counter} from './offices.ts'

const cloth=paint(0x82282a),velvet=decor(2,.543,0xfff1f2)
const bone=stone(0xefe4ca)
const cedar=timber(0x945633,true)

/** Raised seating with carved timber, brocade and bronze studs.
 * Interpretation of ceremonial furniture on the history floor. */
export function ceremonialSeat(m:Fabric,x:number,y:number,z:number,a=0){
  const from=m.data.length
  m.box(0,0,0,1.762,.193,1.596,mahogany)
  m.box(0,.173,0,1.851,.074,1.662,bronze)
  m.box(0,.245,0,1.807,.082,1.602,walnut)
  m.box(0,.329,.456,1.533,.109,.691,mahogany)
  m.box(0,.317,-.19,1.329,.687,.978,mahogany)
  for(let j=-3;j<=3;j++){
    m.box(j*.176,.538,.307,.117,.314,.038,cedar)
    m.box(j*.176,.637,.338,.068,.068,.016,brass,.14)
  }
  m.box(0,.967,-.232,1.417,.096,1.076,bronze)
  cushion(m,0,1.058,-.212,1.213,.171,.976,cloth,.061)
  m.box(0,.983,-.644,1.329,1.429,.162,walnut)
  m.box(0,1.195,-.549,1.045,1.127,.095,cloth)
  m.sign(0,1.226,-.496,.963,1.045,decor(15))
  for(const s of [-1,1]){
    const u=.668*s
    m.box(u,1.058,-.218,.196,.392,.916,mahogany)
    m.box(u,1.403,-.181,.228,.094,.973,bronze)
    for(const v of [.306,-.649]){
      const h=v<0?2.593:1.55
      m.cylinder(u,.323,v,.102,h-.323,8,cedar)
      for(let i=.473;i<h;i+=.346)m.ring(u,i,v,.119,.06,.052,8,bronze)
      m.dome(u,h,v,.127,.129,brass,9,4,true)
    }
    for(let j=0;j<13;j++)m.dome(s*.56,1.105+j*.098,-.457,.027,.028,brass,6,2,true)
  }
  m.box(0,2.337,-.627,1.537,.136,.215,bronze)
  for(let j=-4;j<=4;j++){
    const h=2.701-.249*Math.abs(j/4)
    m.box(j*.128,2.437,-.649,.122,h-2.418,.162,mahogany)
    m.dome(j*.128,h,-.649,.065,.08,brass,6,3,true)
  }
  m.place(x,y,z,a,1,from)
}

function vessel(m:Fabric,x:number,y:number,z:number,r:number,h:number,surface:Surface){
  const start=m.data.length
  m.lathe(0,0,[[.073,0],[.88,.011],[1,h*.386],[.83,h*.627],[.451,h*.736],[.36,h],[.415,h*1.041],[.317,h*1.056],[.303,h*.826]],11,surface)
  m.ring(0,h*.598,0,.879,.097,.05,11,bronze)
  m.place(x,y,z,0,r,start)
}

export function history(m:Fabric){
  rug(m,0,.026,-.311,6.894,7.168,0)
  m.box(0,.038,-1.948,5.654,.135,2.124,mahogany)
  m.box(0,.162,-1.948,5.685,.067,2.162,cloth)
  ceremonialSeat(m,-1.473,.227,-2.051,.035)
  ceremonialSeat(m,1.473,.227,-2.051,-.035)
  caption(m,0,.224,-.944,.871,146)
  barrier(m,-3.105,-.306,3.105,-.306)
  barrier(m,-3.105,-.313,-3.105,-2.987)
  barrier(m,3.105,-.313,3.105,-2.987)
  for(const s of [-1,1]){
    const k=m.data.length
    m.box(0,0,0,.923,.228,.937,mahogany)
    m.box(0,.192,0,.83,.948,.837,cedar)
    m.box(0,1.11,0,.922,.071,.946,bronze)
    m.box(0,1.174,0,.891,1.278,.163,ivory)
    m.sign(0,1.179,.085,.89,1.277,decor(28))
    m.box(0,.557,.444,.6,.34,.117,bronze)
    caption(m,0,.632,.509,.263)
    m.place(s*2.513,.028,2.43,-s*.221,1,k)
  }
  // Portrait alcove, bronze insignia, and archaeological side displays.
  for(let j=0;j<3;j++){
    const x=-6.781+j*4.517
    vitrine(m,x,.019,-9.452,3.94,1.183,2.49,.573,mahogany,bone)
    for(let k=-2;k<=2;k++){
      const u=x+k*.684
      vessel(m,u,.632,-9.429,.254+.036*Math.sin(j*5+k*8),2.84+.754*Math.cos(k*3+j),k%2?bronze:stone(j%2?0x985a36:0xcbb085))
      caption(m,u,.29,-8.842,.271)
    }
  }
  counter(m,5.834,.021,7.103,3.312,.042,walnut,bone)
  m.box(8.073,.064,6.39,.886,2.663,.129,mahogany)
  for(const [i,slot] of [145,146,147,148].entries())m.sign(8.073,1.457+i*.236,6.459,.797,.201,screen(slot,.139))
  vitrine(m,-6.194,.029,7.38,4.412,1.139,2.332,.487,mahogany,bone)
  for(let i=-2;i<=2;i++)vessel(m,-6.194+.786*i,.546,7.389,.204,3.54+.476*i,metal(0xbc8946,.65))
}

export function paintingRoom(m:Fabric){
  // One original painting per bay. The stair and the central void are kept open.
  const linear:[number,number,number,number,number,number][]=[
    [-7.916,-10.458,2.22,2.09,9,0],[-4.41,-10.458,2.487,2.216,10,0],
    [-.217,-10.458,3.572,2.813,8,0],[4.221,-10.458,2.642,2.619,6,0],
    [10.626,-4.692,2.573,2.032,4,Math.PI/2],[10.626,-.483,2.843,2.334,7,Math.PI/2],
    [10.626,3.763,2.401,2.623,5,Math.PI/2],[10.626,7.58,2.783,2.297,11,Math.PI/2],
    [-7.528,10.432,3.437,2.497,2,Math.PI],[-2.598,10.432,2.149,2.328,1,Math.PI],
    [1.99,10.432,1.786,2.322,0,Math.PI],[6.877,10.432,2.479,2.468,3,Math.PI],
  ]
  for(const [x,z,w,h,i,a] of linear)canvas(m,x,1.769-h*.5,z,w,h,i,a,i<6?mahogany:dark)
  for(const s of [-1,1]){
    m.box(0,.026,6.615*s,4.112,.387,.653,walnut)
    m.box(0,.418,6.615*s,4.148,.081,.709,cloth)
    const x=-8.415,z=s>0?7.661:-7.392
    m.box(x,.021,z,.82,.828,.82,ivory)
    for(let j=0;j<9;j++){
      const h=.984+j*.129
      m.box(x+.11*Math.sin(j),h,z,.665,.127,.365,j%3?bronze:walnut,j*.317,true)
    }
  }
}

function costume(m:Fabric,x:number,y:number,z:number,i:number){
  const start=m.data.length
  const mat=i%3===0?cloth:i%3===1?bone:velvet
  m.cylinder(0,0,0,.256,.052,9,bronze)
  m.cylinder(0,.045,0,.032,1.659,6,brass)
  m.lathe(0,0,[[.164,.303],[.389,.304],[.367,.417],[.296,.711],[.247,1.069],[.199,1.162],[.29,1.413],[.317,1.565],[.079,1.662],[.074,1.699]],13,mat,.724)
  for(let j=0;j<2;j++)m.ring(0,.316+j*.044,0,.398-j*.009,.022,.029,13,j%2?mahogany:brass,brass,.287-j*.003)
  for(const s of [-1,1]){
    const end:Vec=[.413*s,.932,.087]
    m.rod([.22*s,1.517,0],end,.221,mat,8,.146,true)
    m.rod([.408*s,.987,.08],end,.166,bronze,8,.159)
    m.rod([.163*s,1.6,.131],[0,1.317,.202],.039,bronze)
    m.rod([.07*s,1.286,.199],[.047*s,.406,.274],.037,bronze)
  }
  m.ring(0,1.142,0,.23,.063,.069,10,bronze,bronze,.167)
  m.place(x,y,z,0,1,start)
}
export function culture(m:Fabric){
  vitrine(m,-1.519,.024,-9.238,13.287,1.391,2.872,.381,mahogany,bone)
  for(let i=0;i<7;i++){
    costume(m,-7.026+i*1.85,.427,-9.231,i)
    caption(m,-7.026+i*1.85,.145,-8.527,.251)
  }
  for(const s of [-1,1]){
    const u=4.648*s
    vitrine(m,u,.023,8.963,6.892,1.418,2.363,.453,mahogany,bone)
    for(let j=0;j<5;j++){
      const x=u+(j-2)*1.285
      if((j+(s>0?1:0))%2)mesob(m,x,.514,8.96)
      else vessel(m,x,.523,8.96,.23+.046*Math.cos(j*3),2.71,mahogany)
      caption(m,x,.183,8.244,.248,undefined,Math.PI)
    }
  }
  // Hand loom, stretched warp, shuttle and a partially woven cotton panel.
  const start=m.data.length
  m.box(0,0,0,3.21,.167,3.931,walnut)
  for(const s of [-1,1]){
    for(const t of [-1,1])m.box(s*1.117,.167,1.39*t,.094,2.039,.104,cedar)
    m.box(s*1.117,1.98,0,.126,.112,2.931,walnut)
    m.box(0,2.058,s*1.379,2.382,.16,.141,walnut)
    m.rod([-1.18,.845,1.341*s],[1.178,.845,1.341*s],.14,walnut,8)
    m.rod([1.101*s,2.023,0],[1.101*s,.942,.447],.062,brass)
  }
  for(let i=-19;i<=19;i++)m.box(i*.043,.864,0,.015,.012,2.641,i%6?bone:bronze)
  m.box(0,.929,.704,1.829,.037,1.36,decor(1,.681))
  m.box(0,.392,1.403,1.832,.561,.038,decor(1,.681))
  m.box(.381,.976,.296,.564,.052,.089,bronze,.114)
  m.place(7.466,.02,.357,Math.PI/2,1,start)
}
