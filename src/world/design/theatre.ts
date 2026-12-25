import {theatreGround,theatreWalks,stationGround,stationWalks} from '../churchill.ts'
import {
  Fabric,type Draft,type XZ,type Vec,stone,tile,pane,iron,slate,metal,brass,screen,
  light,grass,paint,rectangle,rounded,circle,TAU,
} from './fabric.ts'
import type {Relief} from '../geo.ts'
import {palm,rosette} from './planting.ts'
import {drape,fence,path} from './landscape.ts'

const basalt=stone(0x645e56),marble=stone(0xc9c2b1),plaster=stone(0xbeb4a4)
const pale=stone(0xe2d9c2),dark=metal(0x2d393a,.26),bronze=metal(0x8a6948)
const paving=tile(0x948779,.49),teal=metal(0x63958f,.24),lamp=light(0xffd29a,2.1)
const grille=metal(0x41494b,.17),atrium=pane(0x15272a,4.86,3)
const pi=Math.PI
const roof=metal(0x8e4635,.28),rose=metal(0xb26147,.25)
const finishes=[0x89af98,0x8bafc4,0xe8bb6f,0xd99290,0xc7c86e,0xe4cea8].map(x=>stone(x))
const mosaic=[
  [1,0,3,1,5,0,1,0,0,1,2,0,1],
  [2,3,4,1,0,2,2,4,3,1,4,3,4],
  [0,5,5,2,1,3,5,4,2,2,0,1,3],
]

function hippedRoof(m:Fabric,t:Fabric,x:number,y:number,z:number,w:number,d:number,rise:number){
  const a=w*.5,b=d*.5,c=Math.max(0,a-b*.825)
  const P:Vec=[x-a,y,z-b],Q:Vec=[x+a,y,z-b],R:Vec=[x+a,y,z+b],S:Vec=[x-a,y,z+b]
  const L:Vec=[x-c,y+rise,z],H:Vec=[x+c,y+rise,z]
  m.quad(P,L,H,Q,roof);m.quad(S,R,H,L,roof)
  m.triangle(P,S,L,roof);m.triangle(Q,H,R,roof)
  for(const [u,v] of [[P,L],[S,L],[Q,H],[R,H],[L,H]])t.rod(u,v,.244,rose,5)
  if(c>2)for(let j=Math.ceil(-a+.5);j<a;j+=1.31){
    const k=Math.min(1,(a-Math.abs(j))/(a-c))
    for(const s of [-1,1])t.rod([x+j,y,z+s*b],[x+j,y+rise*k,z+s*b*(1-k)],.041,rose,4)
  }
}

// Local +X faces Churchill Avenue. The stage house is at the other end
// of the hall, behind the long elevation of coloured infill panels.
export const nationalTheatre:Draft=(m,t,f)=>{
  m.box(-2.498,-3,0,71.33,8.64,30.13,stone(0x928775,.49))
  m.box(34.922,-3,0,4.196,8.648,30.132,marble)
  m.box(4.497,5.639,0,71.8,13.251,29.93,plaster)
  m.box(-29.2,-2,2.079,22.59,27.02,26.54,plaster)
  m.box(0,18.888,0,81.3,1.844,30.91,basalt)
  m.box(-29.2,24.989,2.079,23.106,.31,27.09,dark)
  hippedRoof(m,t,-29.2,25.29,2.079,23.28,27.18,3.3)
  hippedRoof(m,t,9.97,20.72,0,51.93,26.082,2.33)
  m.box(10.17,20.61,0,52.09,.167,26.184,basalt)
  for(let i=0;i<3;i++){
    const y=20.75+i*1.44
    t.box(-40.558,y,2,.154,.089,26.2,marble)
    t.box(-29.24,y,-11.276,22.45,.081,.152,marble)
  }
  for(let k=0;k<=6;k++){
    t.box(-40.552,0,-11.203+k*4.433,.352,24.884,.228,marble)
    t.box(-40.201+k*3.649,20.435,-11.31,.221,4.53,.32,pale)
  }
  for(let side=0;side<2;side++){
    const start=t.data.length,detail=f.data.length
    // A dark frame sets each coloured bay back from the sun. The gaps
    // between horizontal blades reveal the glazed auditorium wall.
    const n=13,w=4.743
    t.box(.12,5.734,15.074,62.048,12.655,.268,atrium)
    for(let j=0;j<=n;j++){
      const x=.12+(j-n*.5)*w
      t.box(x,5.437,15.351,.725,13.46,.867,basalt)
      t.box(x-.053,5.321,15.763,.516,13.37,.112,stone(0x746f65))
      if(j===n)continue
      const u=x+w*.5
      for(let b=0;b<3;b++){
        const y=5.74+b*3.47
        const tint=finishes[mosaic[b][side===0?12-j:j]]
        t.box(u,y,15.407,4.064,1.526,.393,tint)
        t.box(u,y+1.548,15.44,4.138,.714,.711,pale)
        f.box(u,y+2.258,15.486,4.162,.09,.774,bronze)
        f.box(u,y+1.524,15.643,4.021,.085,.062,marble)
        if(b===2)for(let k=0;k<4;k++)f.box(u-1.541+k*1.04,15.011,15.21,.07,1.704,.124,grille)
      }
      t.box(u,16.789,15.54,4.06,.768,.716,marble)
      if(j%3===1){
        t.box(u,1.007,15.109,3.201,4.305,.275,atrium)
        for(let v=0;v<16;v++)f.box(u-1.537+v*.205,1.028,15.295,.044,4.287,.091,grille)
      }
      if(!(j%2))f.box(u,17.943,15.41,.505,.287,.447,lamp)
    }
    for(let j=0;j<32;j++){
      const x=(j-15.5)*2.525
      f.box(x,18.865,15.487,.042,1.774,.087,iron)
    }
    // The reading direction stays left to right on both street facades.
    for(const [u,w,id] of [[-21.94,26.77,121],[21.48,29.033,122]]){
      t.box(u,20.754,15.29,w+.23,1.594,.206,dark)
      t.sign(u,20.81,15.446,w,1.45,screen(id,.662))
      for(let j=0;j<6;j++)t.box(u+w*(j*.2-.5),20.536,15.244,.101,1.891,.288,grille)
    }
    for(const j of [0,1]){
      const x=-7.074+14.213*j
      t.box(x,6.481,15.944,3.981,11.837,.124,bronze)
      t.sign(x,6.617,16.039,3.807,11.57,screen(123+side+j,.47),0,true)
      for(const y of [6.47,18.33])t.box(x,y,16.04,4.422,.157,.183,brass)
    }
    // Openwork over the tall central stairwell.
    t.box(0,6.124,15.742,8.514,12.128,.21,slate)
    for(let j=0;j<4;j++)for(let k=0;k<7;k++){
      const x=(j-1.5)*1.864,y=7.33+k*1.588
      const frame:Vec[]=[[x-.856,y,15.908],[x,y+.746,15.908],[x+.856,y,15.908],[x,y-.746,15.908]]
      for(let i=0;i<4;i++)f.rod(frame[i],frame[(i+1)%4],.112,bronze,4)
      f.box(x,y-.089,15.926,.164,.178,.158,brass)
    }
    if(side===0){
      t.place(0,0,0,pi,1,start);f.place(0,0,0,pi,1,detail)
    }
  }
  // Twin columns in front of the recessed entrance. The high windows
  // are divided into panes on the outer face and sit over a deep reveal.
  const first=t.data.length,second=f.data.length
  m.box(37.639,5.687,0,6.339,13.212,30.89,basalt)
  t.box(0,5.34,2.102,30.748,.452,4.636,marble)
  t.box(0,-3,1.651,30.756,3.322,4.362,paving)
  for(let j=0;j<6;j++)t.box(0,-2,3.921+j*.303,30.8,2.192-j*.156,.318,marble)
  for(let i=0;i<7;i++){
    const x=(i-3)*4.968
    for(const s of [-1,1]){
      t.cylinder(x+.565*s,-2,3.12,.329,7.34,9,basalt)
      f.cylinder(x+.565*s,5.01,3.12,.349,.236,9,bronze)
    }
    t.box(x,5.609,4.187,1.614,13.288,.679,basalt)
    t.box(x,6.86,4.552,.656,11.101,.13,teal)
    if(i===6)break
    const u=x+2.484
    t.box(u,.322,.051,3.47,4.897,.398,atrium)
    t.box(u,6.03,3.859,3.62,11.363,.202,pane(0x415151,3.68,3))
    t.box(u,5.626,4.211,3.361,1.372,.699,teal)
    for(let k=1;k<=13;k++)f.box(u,6.791+k*.789,4.023,3.381,.061,.091,grille)
    for(const v of [-1,0,1]){
      f.box(u+v*.843,6.915,4.031,.076,10.287,.092,metal(0xa5aeac))
      f.box(u+v*1.059,.322,.328,.076,3.009,.099,bronze)
    }
    f.box(u,3.36,.331,3.42,.135,.11,basalt)
    f.box(u,5.194,2.765,2.69,.118,.321,lamp)
    for(const s of [-1,1])f.box(u+s*.184,1.233,.482,.064,1.073,.133,brass)
  }
  t.box(0,5.31,4.663,15.412,1.23,.362,dark)
  t.sign(0,5.377,4.867,15.255,1.049,screen(122,.69))
  for(const x of [-9.9,0,9.9]){
    f.box(x,1.137,3.534,1.325,2.787,.147,grille)
    f.sign(x,1.19,3.633,1.232,2.66,screen(x<0?124:x>0?123:125,.514),0,true)
  }
  t.place(36.972,0,0,-pi*.5,1,first);f.place(36.972,0,0,-pi*.5,1,second)
  m.wash(0,2)
}


// OSM 1023976070 records the southern addition as a single, six-metre
// level. Follow the tapered boundary and divide its roof with monitors.
export const rehearsal:Draft=(m,t,f)=>{
  const shell:XZ[]=[[-922.9,-3905.3],[-939.9,-3915.34],[-908.34,-3968.28],[-900.23,-3969.01],[-818.88,-3976.39],[-815.54,-3913],[-848.99,-3910.62],[-883.05,-3908.21]]
  const ground=153.27
  m.prism(shell,149.31,ground+6-149.31,plaster,tile(0xaba599,1.38))
  t.edging(shell,159.14,.67,.524,stone(0x847d6e))
  for(let i=0;i<4;i++){
    const x=-897+i*18.877,z=-3930.4-i*1.389
    const angle=-4.11*TAU/360
    m.box(x,159.27,z,15.37,.89,25.65,slate,angle)
    for(let j=0;j<4;j++){
      const u=x+.068*(j*6.152-9.221),v=z+j*6.152-9.221
      t.box(u,160.16,v,14.75,.334,5.861,atrium,angle)
      for(let k=0;k<5;k++)f.box(u+(k-2)*2.916,160.495,v-(k-2)*.211,2.647,.082,5.644,teal,angle)
    }
    for(let j=0;j<5;j++){
      const u=x+(j-2)*3.582,v=-3907.237-i*1.339-(j-2)*.256
      t.box(u,154.31,v,3.042,3.32,.55,atrium,angle)
      t.box(u,157.64,v,3.363,.329,1.21,basalt,angle)
    }
  }
  for(let j=0;j<12;j++){
    const z=-3972+j*4.968,x=-818.64+.0526*(z+3972)
    t.box(x,153.699,z,.614,4.471,3.004,atrium,-.052)
    t.box(x+.31,158.17,z,1.691,.411,3.44,marble,-.052,true)
    f.box(x+.332,153.696,z,.12,4.471,.119,bronze)
  }
  t.sign(-817.06,157.6,-3959.2,12.459,2.433,screen(120,.73),-pi*.516)
}

const kerb=stone(0xae9f8b,.51)
const green=metal(0x16302d,.21)
function pathLight(m:Fabric,f:Fabric,x:number,y:number,z:number){
  m.cylinder(x,y-.12,z,.143,2.212,6,green)
  m.cylinder(x,y+2.092,z,.231,.465,8,lamp)
  m.cylinder(x,y+2.557,z,.291,.103,8,bronze)
  m.dome(x,y+2.651,z,.277,.211,green,8,2)
  for(const s of [-1,1])for(const u of [-1,1])f.box(x+.164*s,y+2.079,z+.166*u,.051,.494,.054,green)
}
function court(railway:boolean): (terrain:Relief)=>Draft{
  return terrain=>(m,t,f)=>{
    const plan=railway?stationGround:theatreGround
    const walks=railway?stationWalks:theatreWalks
    const stonework=tile(0x9e8e7b,.612)
    drape(m,terrain,plan,grass(0x687b37),.073)
    for(const [i,trail] of walks.entries()){
      const width=!railway&&i===0?6.49:3.8
      drape(t,terrain,path(trail,width+.37),kerb,.106+i*.004)
      drape(t,terrain,path(trail,width),paving,.132+i*.004)
    }
    const x=railway?-754.5:-839.04,z=railway?-3414.96:-4026.35
    const angle=railway?.122:-.105
    const w=railway?11.64:16.09,d=railway?8.66:10.92
    const c=Math.cos(angle),s=Math.sin(angle)
    const at=(u:number,v:number):XZ=>[x+u*c-v*s,z+u*s+v*c]
    drape(m,terrain,rounded(x,z,w+1,d+1,1.04,3,angle),stonework,.166)
    const head=rounded(x,z,w,d,.71,3,angle)
    drape(t,terrain,head,tile(0xa5a193,.354),.185)
    // Low iron rail. Two centre aisles remain open to the paths.
    for(const u of [-1,1]){
      const p=at(u*w*.49,0)
      const y=terrain.at(...p)
      for(const v of [-1,1]){
        const a=at(.29*w*u,.5*d*v),b=at(.5*w*u,.5*d*v)
        fence(t,f,terrain,[a,b,p],basalt,kerb,green,1.111,2.68)
        pathLight(t,f,b[0],terrain.at(...b),b[1])
        const [px,pz]=at(.433*w*u,.398*d*v)
        rosette(f,px,terrain.at(px,pz)+.186,pz,1.109,2.11,19)
      }
      t.box(p[0],y+.65,p[1],.61,.77,.612,marble,angle)
    }
    const shrubs=railway?
      [[-754,-3438,6.49],[-760,-3430,5.79],[-743,-3401,2.92]]:
      [[-831.36,-4044.78,6.31],[-861,-4031,5.77],[-858,-4017.06,3.47],[-880,-4017,5.76],[-857,-4046,5.62]]
    for(const [u,v,h] of shrubs){
      palm(t,u,terrain.at(u,v)+.065,v,h)
      rosette(f,u,terrain.at(u,v)+.112,v,1.01,1.46,19)
    }
    for(const [i,trail] of walks.entries()){
      if(!railway&&i===0)continue
      const [sx,sz]=trail[0],[dx,dz]=trail.at(-1)!
      const a=Math.atan2(dz-sz,dx-sx)
      const n=Math.ceil(Math.hypot(dx-sx,dz-sz)/11.4)
      for(let j=0;j<n;j++){
        const u=sx+(dx-sx)*(j+.5)/n+Math.sin(a)*2.46
        const v=sz+(dz-sz)*(j+.5)/n-Math.cos(a)*2.46
        if(Math.abs(u-x)<w*.5+1&&Math.abs(v-z)<d*.5+1)continue
        if(!railway&&u>-825)continue
        if(railway&&u>-744)continue
        const y=terrain.at(u,v)
        t.cylinder(u,y+.041,v,.148,.822,6,basalt)
        t.cylinder(u,y+.863,v,.132,.132,6,lamp)
      }
    }
    if(railway){
      for(const [u,v] of [[-774,-3283],[-751,-3284],[-742,-3283],[-719,-3279],[-754,-3301],[-732,-3298]]){
        const h=terrain.at(u,v)
        t.cylinder(u,h-.34,v,.145,.747,8,basalt)
        t.cylinder(u,h+.36,v,.077,4.183,7,dark)
        t.cylinder(u,h+4.38,v,.362,.124,8,bronze)
        t.cylinder(u,h+4.484,v,.296,.54,8,lamp)
        t.cylinder(u,h+4.987,v,.36,.147,8,dark)
      }
      return
    }
    // A broad shelter on the west side of the garden for a coffee stand
    // and an outdoor programme board, framed by native shade trees.
    const a=-.088,u=-877.06,v=-4033.76,y=terrain.at(u,v)+.611
    const roofline=rounded(u,v,10.32,6.389,.762,3,a)
    t.prism(roofline,y+2.644,.373,teal,green,true)
    for(const x of [u-4,u+4])for(const z of [v-2,v+2])t.cylinder(x,terrain.at(x,z),z,.117,3.551,8,green)
    t.box(u,y+1.366,v+3.139,6.501,1.595,.217,bronze,a)
    t.sign(u,y+1.45,v+3.296,6.371,1.429,screen(39,.614),a)
    for(let j=0;j<3;j++){
      const b=-859.37+j*2.497,k=-4015.33-j*.232,h=terrain.at(b,k)
      t.box(b,h,k,2.063,3.331,.254,dark,a)
      t.sign(b,h+.536,k-.168,1.794,2.721,screen(123+j,.843),pi+a,true)
      t.sign(b,h+.536,k+.168,1.794,2.721,screen(123+j,.843),a,true)
    }
    for(let j=0;j<4;j++){
      const b=-841.013+j*2.419,k=-4043.51,h=terrain.at(b,k)
      t.cylinder(b,h,k,.064,6.879,6,bronze)
      t.flag(b,h+5.856,k,1.761)
    }
  }
}
export const theatreCourt=court(false),stationCourt=court(true)

export function courtTrees(terrain:Relief,railway:boolean){
  const data:number[]=[]
  const specimens=railway?
    [[-760,-3441,8.1,1],[-753,-3430,7,2],[-742,-3409,4.5,1],[-743,-3403,3.1,1]]:
    [[-852.7,-4024.6,16.5,1],[-881,-4013,11,2],[-891,-4009,7.5,1],[-861,-4038,10.5,1],
      [-873,-4045,9.5,0],[-873.3,-4014,8.5,1],[-878,-4027,6,1],[-857,-4028,5,1],
      [-862,-4043,4,1],[-854,-4018.34,3.5,1],[-874,-4017,4,1],[-858,-4044,3,2],
      [-841,-4017,3,1],[-837,-4017,4,1],[-856,-4026,4.5,1]]
  for(const [x,z,r,j] of specimens)data.push(x,terrain.at(x,z)+.076,z,Math.round(2*r)*4+j)
  return new Float32Array(data)
}
