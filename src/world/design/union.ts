import {type Draft,metal,pane,stone,iron,light,silver,pearl,screen,tile} from './fabric.ts'
import {centre,officeArc,officeInner,officeOuter,officeOutline,stack,porticoY,lobbyFace,enfilade,rotundaR,wingRing,wingStart,wingSpan,wingOuter,wingDecks} from '../unionCampus.ts'
import {arc,radial,pol,sector} from './radial.ts'
import {stairs} from './stairs.ts'

const cream=stone(0xe0cdbc,.703),warm=metal(0xad8870,.49)
const pearlWhite=metal(0xbac0c2,.538),reveal=metal(0x494b50)
const mullion=metal(0x898887,.32),titanium=metal(0x979fa6,.593)
const sea=pane(0x0d363b,4.816,1),lobbyGlass=pane(0x0c3931,6.453,2)
const foot=stone(0x887d6c,.651),gold=light(0xffdc9f,1.572,.274)

/** Cladding folds continuously from the long bronze ends over a
 * curved skyline. The structure below the crown terminates at 99.9 m. */
export const auTower:Draft=(m,t,f)=>{
  const outline=officeOutline()
  m.prism(outline,-12,12.002,foot)
  m.link(outline,0,outline,99.9,sea,0)
  m.prism(officeOutline(.167),98.134,1.766,cream,reveal,true)
  const edge=officeOutline(.232)
  t.edging(edge,99.741,.565,.215,cream)
  for(const s of [1,-1]){
    const startY=s<0?porticoY-.183:0
    const radius=s===1?officeOuter:officeInner
    const surround=(mat:typeof cream,y:number,h:number,d:number,from=-officeArc,to=officeArc)=>{
      const i=t.data.length
      arc(t,y,h,radius+s*d*.35,d,from,to,mat,24,mat,true)
      t.place(0,0,-centre,0,1,i)
    }
    for(const y of stack.slice(1))surround(reveal,y-.532,.413,.148)
    surround(iron,.023,.418,.188)
    for(let j=-11;j<=11;j++){
      const q=j*officeArc/12
      const [x,z]=radial(radius+.237*s,q)
      const thick=Math.abs(j)>=9
      t.box(x,0,z-centre,thick?1.722:.244,99.718,.741,thick?cream:mullion,-q)
      const [u,v]=radial(radius+.614*s,q)
      if(!thick)t.box(u,.14,v-centre,.173,99.581,.127,pearlWhite,-q)
      if(j%5===0)t.box(u,7.21,v-centre,.038,91.163,.174,gold,-q)
    }
    // Deep scalloped fluting has a complete return at the roof.
    for(let j=0;j<8;j++){
      const a=officeArc*s
      const r=officeInner+(j+.5)*(officeOuter-officeInner)/8
      const peak=99.19+.758*j
      const start=m.data.length
      m.box(1.216*s,startY,0,3.181,peak-4.387-startY,1.593,warm)
      m.box(1.319*s,startY,0,3.794,peak-5.896-startY,.279,cream)
      m.box(-.89*s,98.097,0,4.913,peak-98.097,1.59,warm)
      m.box(.317*s,peak-4.524,0,3.851,4.531,1.582,warm)
      m.rod([2.794*s,peak-5.936,0],[1.775*s,peak-.422,0],1.741,warm,6)
      m.box(-.13*s,peak-.073,0,4.536,.138,1.773,cream)
      const [x,z]=radial(r,a)
      m.place(x,0,z-centre,-a,1,start)
      const from=t.data.length
      t.box(2.859*s,startY+.022,.462,.108,peak-5.017-startY,.333,cream)
      t.box(2.859*s,startY+.022,-.462,.108,peak-5.017-startY,.333,cream)
      t.box(2.959*s,8.611,.448,.052,peak-15,.051,gold)
      t.box(1.438*s,peak-.057,0,.047,.782,.183,pearlWhite)
      t.place(x,0,z-centre,-a,1,from)
      const k=t.data.length
      const p=sector(r-.774,r+.774,-officeArc+.023,officeArc-.023,18)
      t.prism(p,99.857,.442,warm,cream)
      t.place(0,0,-centre,0,1,k)
    }
    for(let j=-3;j<=3;j++)f.box(j*2.66,100.295,5.373*s,1.821,.613,3.317,reveal)
  }
  // The nominal structural roof is lower than the architectural tip.
  // A thin equipment mast keeps the reference height without adding a storey.
  t.cylinder(10.418,99.761,1.438,.306,4.838,8,reveal)
  t.cylinder(10.418,103.894,1.438,.128,9.038,8,pearlWhite)
  t.cylinder(10.418,112.897,1.438,.197,.303,7,light(0xff4934,3.143,.636))
  for(const sign of [-1,1]){
    f.cylinder(13*sign,100.197,-.819,.111,3.651,7,iron,pearl)
    f.rod([10.418,108.684,1.438],[10.418+4.622*sign,100.251,-2.942],.047,mullion)
  }
}

export const auDome:Draft=(m,t)=>{
  m.cylinder(0,-13,0,rotundaR,14.006,96,foot)
  m.lathe(0,0,[[rotundaR,.938],[rotundaR,6.388],[30.958,7.883],[32.19,10.073],[32.627,13.862],
    [32.511,16.717],[31.868,19.149],[30.921,21.762],[29.674,23.577],[28.01,25.387],[25.86,26.743],
    [22.514,28.204],[18.519,29.377],[13.193,30.739],[6.749,31.422],[.001,31.638]],96,titanium)
  // Reflected highlights sit on the rolled edges, leaving the alloy grey in shade.
  for(const [r,y,lip] of [[30.812,7.219,.22],[31.73,8.972,.17],[32.33,10.716,.14],[32.554,12.451,.13],[32.68,14.153,.11],
    [32.602,15.928,.12],[32.309,17.639,.15],[31.86,19.339,.2],[31.26,20.987,.193],[30.501,22.452,.246],
    [29.187,24.146,.531],[27.28,25.904,.842],[24.815,27.269,.845],[21.586,28.596,.794],[16.65,29.883,.671]]){
    t.lathe(0,0,[[r-.267,y-.162],[r+lip,y-.119],[r+lip,y+.056],[r-.331,y+.251]],96,pearlWhite)
    t.lathe(0,0,[[r+.003,y-.295],[r+.167,y-.143]],96,y>21?reveal:silver)
    if(y>23)t.lathe(0,0,[[r+.27,y-.141],[r+.38,y-.061]],96,gold)
  }
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48
    t.rod(pol(32.698,a,14.229),pol(32.489,a,16.938),.038,mullion)
  }
}

export const auPortico:Draft=(m,t,f)=>{
  const outline=enfilade()
  m.prism(outline,-14,14.001,foot)
  m.link(outline,0,outline,porticoY,lobbyGlass)
  m.prism(outline,porticoY-.237,.342,cream,stone(0xb4a18b))
  m.box(-7.912,6.281,lobbyFace+.271,127.983,.591,1.346,cream,0,true)
  m.box(0,4.671,38.623,48.027,.268,5.991,silver,0,true)
  m.box(0,4.893,38.691,47.915,.188,5.294,titanium)
  t.box(0,4.836,41.643,48.031,.054,.035,gold)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=(7.038+i*3.98)*s
      t.cylinder(x,-.798,40.721,.136,5.494,9,pearlWhite)
      t.cylinder(x,-.149,40.721,.184,.194,9,iron)
      f.box(x,4.552,38.71,.115,.184,5.676,reveal,0,true)
    }
    for(let j=0;j<4;j++)t.rod([24.129*s,5.856,35.91],[s*(22.03-j*4.27),5.033,41.349],.069,silver)
  }
  for(let j=-30;j<=23;j++){
    const x=j*2.328
    if(Math.abs(x)<6.18)continue
    t.box(x,0,lobbyFace+.092,.137,6.358,.261,mullion)
    if(j%3===0)t.box(x,.01,lobbyFace+.308,.265,6.361,.517,cream)
  }
  for(const h of [.224,3.775,5.83])t.box(-7.92,h,lobbyFace+.035,126.371,.101,.137,warm)
  t.sign(0,3.756,36.02,3.413,.853,screen(237))
  // The roof ribs across the two hidden corners would otherwise cross
  // into the assembly room. Trim the inboard ends against its drum.
  for(let i=0;i<17;i++){
    const z=1.807+i*2.029,r=Math.sqrt(Math.max(0,rotundaR**2-z*z))
    for(const s of [-1,1]){
      const outside=s<0?71.113:Math.min(54.73,z<33?Math.max(35.942,Math.sqrt(Math.max(0,officeInner**2-z*z))):54.712)
      t.box((r+outside)*.5*s,6.753,z,outside-r,.049,.062,cream)
    }
  }
  m.box(0,-1.332,38.767,46.994,1.35,5.936,foot)
  m.box(0,-.052,38.751,46.992,.086,5.961,tile(0xcac2b1,.796))
  stairs(t,{from:[0,43.356],to:[0,41.728],base:-.738,rise:.769,width:46.968,steps:5})
}

/** Five bays with a folded roof and an external sun screen. The deep
 * jamb of the final bay is seen edge-on from the main entrance. */
export const auWing:Draft=(m,t,f)=>{
  const plan=wingRing()
  const glass=pane(0x284659,5.671,1)
  m.prism(plan,-14,14.001,foot)
  m.link(plan,0,plan,16.764,glass)
  m.prism(plan,16.627,.317,warm,pearlWhite)
  for(let j=0;j<5;j++){
    const q0=wingStart+j*wingSpan+.042,q1=q0+wingSpan-.084
    const color=j%2===0?cream:stone(0xb59a80,.71)
    arc(m,16.926,.721,49.945,33.091,q0,q1,color,j===4?24:12,titanium)
    for(const h of wingDecks.slice(1))arc(t,h-.478,.416,wingOuter+.05,.261,q0-.033,q1+.033,mullion,14)
    for(let k=0;k<8;k++){
      const r=wingOuter-8.526+k*1.173,h=17.949+.415*k
      arc(m,16.911,h-16.911,r,.733,q0,q1,warm,10,cream)
      arc(t,h-.132,.194,r,.849,q0,q1,cream,13)
      for(const s of [0,1]){
        const a=s?q1:q0,[x,z]=radial(r,a)
        const b=t.data.length
        t.box(0,4.621,0,.936,h-5.563,.689,warm)
        t.box(s?.445:-.445,4.617,0,.224,h-5.757,.324,cream)
        t.rod([0,h-1,0],[s?-.682:.682,h-.166,0],.932,cream,6)
        t.place(x,0,z,-a,1,b)
      }
    }
    arc(m,16.922,3.418,wingOuter-.357,.964,q0,q1,cream,12,cream,true)
    if(j===0||j===4||j===2){
      for(let i=0;i<11;i++){
        const y=5.711+i*1.092
        arc(t,y,.32,wingOuter+.489,.906,q0+.017,q1-.017,cream,11,cream,true)
      }
    }
    for(let i=0;i<=14;i++){
      const a=q0+(q1-q0)*i/14,[x,z]=radial(wingOuter+.154,a)
      t.box(x,.007,z,.187,16.938,.621,silver,-a)
      const r=33.837+(i%3)*.441
      const end=pol(57.811,a,17.697)
      t.rod(pol(r,a,17.692),end,.165,cream)
      if(i%4===0)f.rod(pol(wingOuter+.436,a,1.336),pol(wingOuter+.436,a,16.93),.055,pearl)
    }
  }
  for(let j=0;j<11;j++){
    const x=-33.922-j*2.596
    t.box(x,6.526,.212,.291,10.491,.654,pearlWhite)
    t.rod([x,16.952,.259],[x,17.988,-2.06],.419,cream)
  }
  for(let j=0;j<9;j++)t.box(-62.977,7.327+j*1.247,.544,6.855,.447,.649,cream,0,true)
  for(let j=0;j<3;j++)t.box(-48.973,7.074+j*4.611,.116,31.811,.257,.392,mullion)
  m.box(0,-3.018,-67.793,9.795,3.032,2.852,foot)
  stairs(t,{from:[0,-78.775],to:[0,-69.199],base:-5.738,rise:5.756,width:9.285})
}
