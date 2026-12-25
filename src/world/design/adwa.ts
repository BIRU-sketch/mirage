import {aradaOffice,aradaY,officeShell,officeYards,officePlinth,archiveLevel} from '../piassa.ts'
import {slab} from './circulation.ts'
import {panRoof} from './panRoof.ts'
import {drumHill} from './drumHill.ts'
import {equestrian} from './monument.ts'
import {adwaBlock,adwaCourt,innerPlaza,axis,podiumY,terraces} from '../arada.ts'
import {type Relief,radians} from '../geo.ts'
import {Fabric,type Draft,type Surface,type XZ,stone,pane,tile,metal,pool,screen,grass,light,iron,pearl,brass,ivory,TAU} from './fabric.ts'
import {sweep,bead} from './sculpt.ts'
import {drape,path} from './landscape.ts'
import {rosette,planter} from './planting.ts'

const rose=stone(0xc88b65,.62),honey=stone(0xd6a782,.68),porphyry=stone(0x7d4736,.54)
const canopy=stone(0xe2c9ac),pavers=tile(0xc6ad93,1.27),glazing=pane(0x594637,4.32)
const bronze=metal(0x78402d,.82),wheat=light(0xffc268,1.79)
const east=-27.35*radians,west=106.55*radians
function wing(i:number):XZ[]{
  const path:XZ[]=[]
  const r=32.1-i
  for(let k=0;k<=16;k++){
    const a=east+(west-east)*k/16
    path.push([-751+Math.cos(a)*r,-5900+Math.sin(a)*r])
  }
  const [x,z]=path[0],[xx,zz]=path[16]
  return [[x+66*Math.sin(east),z-66*Math.cos(east)],...path,[xx-93*Math.sin(west),zz+93*Math.cos(west)]]
}
function strip(depth:number,start=0){
  return [...wing(start),...wing(depth).reverse()]
}

// Faceted, concentric trapezoids on the rounded south-east corner. The
// screen is held off the glazing by a public gallery at street level.
function gallery(m:Fabric,t:Fabric,f:Fabric){
  const south=strip(21.2,3.4)
  m.prism(strip(22),247,7.08,porphyry,honey)
  m.prism(south,254.08,18.2,glazing)
  m.prism(strip(22,-.68),272.28,1.89,honey,pavers,true)
  m.prism(strip(17.8,6.4),274.17,.53,rose,grass(0x54822d))
  m.prism(strip(5.2,4.9),274.17,1.2,rose,canopy)
  m.prism(strip(21.75,21.21),274.17,1.02,rose,canopy)
  t.prism(strip(22,.5),259.39,.26,rose,pavers,true)
  t.prism(strip(-.627,-.718),272.5,.142,wheat)
  const radii=wing(0)
  for(let k=0;k<radii.length-1;k++){
    const [x,z]=radii[k],[ex,ez]=radii[k+1]
    const dx=ex-x,dz=ez-z,d=Math.hypot(dx,dz),a=Math.atan2(dz,dx)
    const bays=Math.round(d/4.635),width=d/bays
    for(let j=0;j<bays;j++){
      const p=(j+.5)/bays
      const u=x+dx*p,v=z+dz*p,c=dx/d,s=dz/d
      t.box(x+dx*j/bays,253.2,z+dz*j/bays,.51,19.16,.78,honey,a)
      for(let row=0;row<3;row++){
        const y=258.52+row*3.72,h=3.02
        t.box(u,y,v,width*.775,h,.35,rose,a,true)
        t.box(u,y-.4,v,.89,.45,.29,honey,a)
        f.sign(u+s*.186,y+.13,v-c*.186,2.76,2.76,[12,0xb0754c,0,0],a+Math.PI)
        for(const side of [-1,1]){
          const q=side*width*.426
          f.box(u+c*q,y-.38,v+s*q,.113,3.79,.106,brass,a)
          f.box(u+c*q,y+.59,v+s*q,.58,1.74,.166,rose,a)
        }
      }
      if((j+k)%2===0){
        t.box(u+.692*s,272.24,v-.692*c,.364,.246,.178,pearl,a)
        t.dome(u-9*s,274.6,v+9*c,1.4,1.215,grass(0x506727),6,3)
        f.rod([u-1.12*s,274.1,v+1.12*c],[u-1.12*s,275.05,v+1.12*c],.062,iron)
      }
      f.box(u-1.12*s,275.04,v+1.12*c,width+.028,.084,.105,iron,a)
    }
  }
  const a=(west+east)*.5
  const located=(u:number,inset:number):XZ=>[-751+(32.1-inset)*Math.cos(a)+u*Math.sin(a),-5900+(32.1-inset)*Math.sin(a)-u*Math.cos(a)]
  const [x,z]=located(0,3.9)
  t.box(x,274.32,z,15.9,3.71,.2,bronze,a-Math.PI/2)
  t.sign(x+.112*Math.cos(a),274.35,z+.112*Math.sin(a),15.75,3.64,screen(104,1.29),a-Math.PI/2)
  for(const u of [-5,0,5]){
    const [x,z]=located(u,3.9)
    f.rod([x,274.1,z],[x,277.96,z],.146,iron)
  }
  for(const i of [0,1,2]){
    const [x,z]=located(i*3.47-3.47,10.4)
    f.box(x,275.001,z,3.22,.136,5.1,metal(0x393932),a+Math.PI*.5)
    for(let s=-4;s<=4;s++){
      const [u,v]=located(i*3.47-3.47+s*.365,10.4)
      f.box(u,275.118,v,.105,.082,5.38,brass,a+Math.PI*.5)
    }
  }
}

// North hall and wedge-shaped exhibition spaces surrounding the open core.
function hall(m:Fabric,t:Fabric,outline:XZ[],base:number,height:number,top:Surface,facade:Surface=glazing){
  const y=base+height
  m.prism(outline,246,base-246,rose)
  m.prism(outline,base,height,facade)
  m.prism(outline,y,1.94,honey,top)
  m.edging(outline,y+1.94,.635,.51,honey)
  for(const [k,[x,z]] of outline.entries()){
    const [ex,ez]=outline[(k+1)%outline.length]
    const a=Math.atan2(ez-z,ex-x),w=Math.hypot(ex-x,ez-z),n=Math.ceil(w/7.1)
    t.box((x+ex)*.5+Math.sin(a)*.05,y+.13,(z+ez)*.5-Math.cos(a)*.05,w,.118,.18,wheat,a)
    for(let j=0;j<n;j++){
      const u=x+(ex-x)*j/n,v=z+(ez-z)*j/n
      t.box(u,base-.26,v,.9,height+.32,1.06,honey,a)
    }
  }
}

function museum(m:Fabric,t:Fabric,f:Fabric,terrain:Relief){
  drape(m,terrain,adwaBlock,tile(0xd0b097,1.94),.114)
  // The central floor sits below the hill. The upper walk joins the roof
  // gardens and the portals on Churchill Avenue.
  const atrium:XZ[]=[[-879,-5993],[-813,-6001],[-735,-5938],[-758,-5881],[-880,-5916]]
  m.prism(atrium,246.7,9.44,porphyry,tile(0xe2c7a7,1.46))
  panRoof(m,t,f)
  drumHill(m,t,f)
  hall(m,t,[[-786,-5991],[-764,-6008],[-742,-5965],[-744,-5947],[-766,-5942]],256.3,14.9,grass(0x64843c))
  hall(m,t,[[-886,-6005],[-868,-5991],[-887,-5925],[-914,-5941]],255.12,15.26,tile(0xd4c2ad))
  hall(m,t,[[-910,-5939],[-868,-5923],[-817,-5938],[-836,-5891],[-899,-5910],[-913,-5922]],252.8,14.77,grass(0x728f3d))
  // Recesses and balconies in the inner court.
  for(let j=0;j<2;j++){
    const ring=strip(24.21,20.81)
    t.prism(ring,261.37+j*5.33,.53,ivory,pavers,true)
    t.prism(strip(24.31,24),261.9+j*5.33,.914,canopy)
  }
  t.cylinder(-790,256.14,-5932,9.15,.74,20,porphyry,pool())
  t.ring(-790,256.82,-5932,9.33,.61,.29,20,honey)
  // Broad illuminated stairway facing the road to City Hall.
  const a=.438
  for(let j=0;j<47;j++){
    const u=j*.531,x=-922+Math.cos(a)*u,z=-5933+Math.sin(a)*u
    const h=252.01+j*.295
    t.box(x,249,z,.554,h-249,20,honey,a)
    f.box(x-.276*Math.cos(a),h-.062,z-.276*Math.sin(a),.047,.054,19.87,wheat,a)
  }
  for(const [x,z] of [[-864,-5964],[-793,-5956],[-814,-5945],[-779,-5919],[-783,-5942]]){
    t.cylinder(x,256.14,z,1.268,.61,10,rose,grass())
    rosette(f,x,256.75,z,1.65,3.02,14)
  }
  for(let j=0;j<10;j++){
    const x=-775-j*3.65,z=-5881-j*1.12
    planter(f,x,274.73,z,.57,porphyry)
  }
  gallery(m,t,f)
}


// Arada's older slab and podium occupy the final sliver south of the road.
// Use the mapped podium extent here, not the tower width.
function arada(m:Fabric,t:Fabric,f:Fabric){
  m.prism(officePlinth,246,aradaY-245.997,porphyry)
  for(const [i,path] of officeShell.entries()){
    const y=officeYards[i],end=officeYards[i+1]
    m.link(path,y,path,end,i===2?pane(0x322d2b,3.3):glazing)
    if(i<2){
      // Leave the vertical core continuous through both setbacks.
      m.edging(path,end-.476,.654,.579,i===0?honey:bronze)
      slab(m,path,[officeShell[i+1]],end-.038,pavers)
    }
  }
  t.edging(archiveLevel,255.716,.811,.364,bronze)
  m.box(0,301.9,0,25.56,1.13,14.21,porphyry,0,true)
  m.box(0,303.03,0,12.56,3.21,8.11,honey)
  for(const s of [-1,1]){
    t.box(0,255.33,s*12.357,46.9,.167,.08,wheat)
    t.box(0,302.19,s*7.15,25.63,.18,.094,pearl)
    t.box(s*12.85,302.19,0,.12,.18,14.33,pearl)
    for(let i=0;i<=8;i++){
      const x=(i-4)*3.011
      t.box(x,258.94,s*6.994,.65,42.99,.5,honey)
      t.box(x,259.09,s*7.261,.151,42.2,.052,wheat)
    }
    for(let i=-2;i<=2;i++){
      t.box(s*12.262,258.94,i*3.317,.49,42.99,.67,honey)
      t.box(s*12.53,259.09,i*3.317,.063,42.2,.148,wheat)
    }
    for(let k=1;k<13;k++){
      t.box(0,258.549+3.3*k,s*6.869,24.21,.98,.13,stone(0xc6925c))
      t.box(s*12.267,258.549+3.3*k,0,.139,.98,13.61,stone(0xc6925c))
    }
    for(let k=-5;k<=5;k++)f.box(k*4.46,250.73,s*12.11,.421,4.37,.556,honey)
    t.box(0,255.914,s*8.938,8.032,2.197,.284,bronze)
    f.sign(0,256.024,s*9.088,7.78,1.946,screen(279,.714),s<0?Math.PI:0)
    // Broad pavement steps run the whole width of each paired entrance.
    m.box(0,249,s*12.639,9.311,aradaY-248.997,1.236,pavers)
    const steps=s<0?7:9
    for(let j=0;j<steps;j++)m.box(0,249,s*(13.443+j*.37),9.31,aradaY-249-.162*j,.373,pavers)
  }
  t.rod([-5,306.11,-1],[-5,311.42,-1],.146,iron)
  t.dome(-5,311.42,-1,.23,.18,light(0xf82919,6))
  for(const g of [m,t,f])g.place(aradaOffice.x,0,aradaOffice.z,aradaOffice.a)
}

function memorial(m:Fabric,t:Fabric,f:Fabric){
  const patina=metal(0x925d42,.47)
  m.cylinder(0,-.48,0,6.43,4.71,8,porphyry,patina)
  m.lathe(0,0,[[4.63,4.23],[4.09,5.84],[3.59,7.28],[3.12,11.2],[2.88,18.49],[2.9,22.47]],16,patina)
  m.cylinder(0,22.08,0,3.42,1.54,8,bronze)
  m.cylinder(0,23.62,0,3.26,.78,8,patina)
  t.cylinder(0,24.34,0,3.58,.38,8,brass)
  const horse=new Fabric(),reins=new Fabric()
  equestrian(horse,reins)
  const guard=new Fabric()
  sweep(guard,[[0,.03,0,.58,.41],[-.12,.71,0,.41,.315],[0,1.78,0,.365,.284],[0,2.42,0,.538,.403],[.039,2.67,0,.512,.345],[.062,2.782,.078,.202]],patina,8)
  for(const s of [-1,1]){
    sweep(guard,[[s*.41,2.58,0,.157],[s*.56,2.07+s*.152,.227,.146],[s*.65,2.46,.516,.098]],bronze,6)
    guard.rod([s*.15,.731,0],[s*.302,-.11,s*.16],.223,bronze,6)
  }
  bead(guard,.082,2.956,.082,.218,.336,.249,patina,8)
  bead(guard,.082,3.13,.044,.252,.213,.24,bronze,8)
  bead(guard,-.556,2.04,.572,.586,.592,.276,brass,9)
  guard.rod([1.192,.185,.342],[.171,4.824,.621],.061,brass,6)
  guard.rod([.171,4.824,.621],[.041,5.34,.668],.191,bronze,4,.014)
  for(let k=0;k<8;k++){
    const a=k*TAU/8+1.14,y=4.9+k*1.74,r=3.67-.132*k
    const x=r*Math.cos(a),z=r*Math.sin(a)
    t.rod([x*.76,y-1.28,z*.76],[x,y,z],2.594,patina,5,2.21,true)
    if(k===0||k===4)f.copy(horse,x,y,z,a+1.23,.972)
    else f.copy(guard,x,y,z,a-Math.PI*.5,1.2-.03*k)
  }
  // Blue enamel and rim lighting on the continent silhouette.
  const africa:XZ[]=[[-2.46,1.79],[-1.25,2.9],[-.19,2.74],[1.09,2.37],[1.87,1.13],[2.68,.854],[1.93,-.31],[1.66,-1.41],[.58,-2.92],[-.116,-2.87],[-.985,-.59],[-1.34,.2],[-2.168,.32],[-2.827,1.04]]
  for(const s of [-1,1]){
    const mark=africa.map(([x,y])=>[s*x,27.69+y,.177*s] as const)
    for(let j=0;j<mark.length;j++){
      const a=mark[j],b=mark[(j+1)%mark.length]
      t.triangle([0,28,a[2]],[...b],[...a],metal(0x205146,.74))
      t.rod([...a],[...b],.12,light(0x68caff,5.7),4)
    }
  }
  for(let i=0;i<40;i++){
    const a=i*TAU/40,u=Math.cos(a),v=Math.sin(a)
    f.rod([u*2.48,27.69+v*2.48,-.2],[u*3.328,27.69+v*3.328,-.2],.078,brass)
  }
  for(const g of [m,t,f])g.place(-46.1,podiumY,-2.9,.26)
}

function plaza(m:Fabric,t:Fabric,f:Fabric){
  memorial(m,t,f)
  m.prism(innerPlaza,246,podiumY-246,rose,tile(0xb7aa9b,1.61))
  for(const [cx,w,a,d,n] of terraces){
    m.box(cx,246,a*.5,w,podiumY-246,a,honey)
    for(let j=0;j<n;j++){
      const y=podiumY-.194*(j+1),v=a+d*(j+.5)
      m.box(cx,246,v,w,y-246,d+.012,rose)
      t.box(cx,y-.081,v+d*.5+.016,w-.08,.077,.057,wheat)
    }
    const h=podiumY-.194*n
    for(const s of [-1,1]){
      const x=cx+s*(w-.52)*.5
      const length=n*d,end=a+length
      t.rod([x,podiumY+.91,a],[x,h+.91,end],.096,brass,6)
      for(let j=0;j<=n;j+=3)f.rod([x,podiumY-.194*j-.41,a+d*j],[x,podiumY-.194*j+.92,a+d*j],.061,iron)
    }
  }
  m.box(-1.5,246,22,33,8.355,10.12,porphyry)
  m.box(-1.5,246,29.84,29,4.67,5.72,honey)
  m.box(-1.5,250.67,29.61,28.4,.048,5.121,pool(0x32798c))
  m.sign(-1.5,250.71,27.095,26.13,3.49,[13,0x64aebd,0,0])
  for(const s of [-1,1]){
    const x=-1.5+s*14.34
    m.box(x,250.66,26.91,2.44,4.66,2.06,honey)
    t.box(x,255.32,26.91,2.49,.097,2.12,wheat)
    for(let j=0;j<3;j++)planter(f,x+s*6,254.36,4.75+j*2,.574)
  }
  const fountain:XZ[]=[[-18,5],[8,3],[20,9],[10,13],[-5,12]]
  m.prism(fountain,podiumY,.36,porphyry,pool(0x25768b))
  t.edging(fountain,podiumY+.26,.16,.273,light(0x5ae3ff,2.3))
  for(let i=0;i<20;i++){
    const x=i*1.08-10
    f.rod([x,254.72,8],[x,255.41+Math.cos(x*.458)*.37,8],.073,light(0x74dffe,2.3),5,.017)
  }
  for(const g of [m,t,f])g.place(-936,0,-5880,axis)
}

export function adwa(terrain:Relief):Draft{
  return (m,t,f)=>{
    const second=[new Fabric(),new Fabric(),new Fabric()] as const
    plaza(...second)
    arada(m,t,f)
    drape(m,terrain,adwaCourt,tile(0xbcb7ad,1.53),.13)
    const border:XZ[]=[[-1001,-5902],[-1010,-5891],[-979,-5840],[-898,-5830]]
    drape(t,terrain,path(border,2.95),grass(0x547032),.155)
    for(const [j,g] of [m,t,f].entries())g.copy(second[j],0,0,0)
    museum(m,t,f,terrain)
    gardens(t,f,terrain)
    m.wash()
    t.wash()
    f.wash()
  }
}

const flank:XZ[]=[[-858,-5894],[-835,-5887],[-807,-5878],[-777,-5869],[-754,-5864],[-729,-5871],[-716,-5889],[-717,-5913],[-729,-5934],[-742,-5960],[-753,-5985]]
const wedge:XZ[]=[[-787,-5846],[-761,-5841],[-718,-5833],[-719,-5814],[-758,-5815],[-787,-5818]]
const curb:XZ[]=[[-802,-6106],[-768,-6044],[-728,-5966],[-699,-5912],[-680,-5873],[-689,-5842],[-702,-5839],[-731,-5846],[-718,-5862],[-706,-5884],[-755,-5992]]
const podiumTrees:XZ[]=[[-814,-5927],[-805,-5920],[-796,-5916],[-786,-5912],[-778,-5907],[-766,-5904],[-761,-5914]]
const stripTrees:XZ[]=[[-791,-5830],[-777,-5829],[-723,-5822],[-888,-5834],[-902,-5835],[-961,-5836],[-991,-5875]]
function gardens(t:Fabric,f:Fabric,terrain:Relief){
  const bed:XZ[]=[]
  for(let j=0;j<=36;j++){
    const a=east+(west-east)*j/36
    bed.push([-751+35.26*Math.cos(a),-5900+35.26*Math.sin(a)])
  }
  const garden=path([[-743,-5962],...bed,[-874,-5899]],4.82)
  drape(t,terrain,garden,grass(0x58672a),.179)
  for(const p of [garden,wedge]){
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i],[u,v]=p[(i+1)%p.length]
      t.rod([x,terrain.at(x,z)+.216,z],[u,terrain.at(u,v)+.216,v],.298,honey,4)
    }
  }
  drape(t,terrain,curb,tile(0x978677,.647),.094)
  drape(t,terrain,wedge,tile(0xc6aea0,1.34),.104)
  const island:XZ[]=[[-784,-5837],[-766,-5833],[-737,-5826],[-756,-5823],[-781,-5822]]
  drape(t,terrain,island,grass(0x628039),.185)
  const point:XZ[]=[[-711,-5882],[-700,-5873],[-708,-5853],[-732,-5853],[-725,-5864]]
  drape(t,terrain,point,grass(0x628839),.154)
  const flower:Surface=[4,0xb9433a,1,0]
  drape(t,terrain,path([[-721,-5863],[-714,-5860],[-708,-5867],[-713,-5875]],2.045),flower,.176)
  for(let i=0;i<36;i+=2){
    const [x,z]=bed[i],h=terrain.at(x,z)+.168
    t.dome(x,h,z,1.38,.591,grass(i%6?0x4b6823:0x496023),7,3)
    if(i%4===0)rosette(f,x,h+.23,z,1.293,1.71,13)
    const a=east+(west-east)*i/36,u=x+Math.cos(a)*2.5,v=z+Math.sin(a)*2.5
    t.box(u,h-.36,v,.22,.773,.24,iron,a)
    t.box(u,h+.41,v,.223,.19,.243,wheat,a)
  }
  // Ringed paving and guide lines around the corner.
  for(const r of [39.5,42.9,43.61,49.7]){
    const pts:XZ[]=[]
    const start=r<44?-21:-2,end=r<44?101:82
    for(let i=0;i<=23;i++){
      const a=(start+(end-start)*i/23)*radians
      pts.push([-751+r*Math.cos(a),-5900+r*Math.sin(a)])
    }
    drape(f,terrain,path(pts,r===42.9?.862:.224),tile(0x705f56,.62),.139)
  }
  for(const [x,z] of [[-696,-5875],[-719,-5848],[-804,-5874],[-742,-5977],[-886,-5896],[-909,-5915],[-845.71,-6057.17],[-755,-5830]]){
    const y=terrain.at(x,z)+.13
    t.rod([x,y,z],[x,y+15.3,z],.362,iron,6,.147)
    t.ring(x,y+15.26,z,1.271,.162,.139,10,iron)
    for(let j=0;j<5;j++){
      const a=j*TAU/5
      t.rod([x,y+15,z],[x+Math.cos(a)*1.26,y+15.3,z+Math.sin(a)*1.256],.119,iron)
      t.box(x+Math.cos(a)*1.29,y+15.167,z+Math.sin(a)*1.29,.512,.237,.335,pearl,a)
    }
  }
  for(const [x,z] of stripTrees){
    const y=terrain.at(x,z)+.12
    t.cylinder(x,y-.42,z,2.32,.847,10,honey,grass(0x527138))
    t.ring(x,y+.4,z,2.51,.376,.095,12,canopy)
    rosette(f,x,y+.47,z,1.13,1.6,12)
  }
  for(let i=1;i<=12;i++){
    const a=(east+(west-east)*i/13)
    const x=-751+30.62*Math.cos(a),z=-5900+30.62*Math.sin(a)
    t.cylinder(x,274.17,z,.26,.816,6,bronze,pearl)
  }
}

export function adwaTrees(terrain:Relief){
  const data:number[]=[]
  for(const [i,[x,z]] of [...flank,...stripTrees].entries()){
    data.push(x,terrain.at(x,z)+(i<flank.length?.148:.55),z,4*(8+(i*7)%6)+(i%3===0?2:3))
  }
  for(let j=0;j<16;j++){
    const a=east+(west-east)*j/15
    data.push(-751+18.01*Math.cos(a),274.63,-5900+18.01*Math.sin(a),4*(5+(j*7)%4)+2)
  }
  for(const [x,z] of podiumTrees)data.push(x,256.14,z,39)
  return new Float32Array(data)
}
