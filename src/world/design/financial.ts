import {nibBase,nibCrown,nibWaist,awashBase,awashBow,zemenBase,zemenBody,wegagenBase,wegagenLow,wegagenHigh,northBase,northBody} from '../financialPlan.ts'
import {
  type Draft,type Surface,type XZ,type Vec,Fabric,rounded,circle,screen,TAU,pane,
  ivory,metal,iron,light,tile,silver,slate,pearl,brass,smoke,stone,grass,
} from './fabric.ts'

const aluminium=metal(0xb5c1c6,.55),white=stone(0xe5e1d7),rind=metal(0xbbbdba,.29)
const plate=stone(0xc9bca9,.58),granite=tile(0x736e67,.67),frame=metal(0x35343a,.31)
const copper=metal(0xc87835,.49),glow=light(0xffb454,3.04,.12),lobby=pane(0x1a3843,4.41,1)
const beacon=light(0xf52417,7,.11),calm=light(0x8ae6ef,1.76,.084)
const half=Math.PI*.5

function equipment(f:Fabric,x:number,y:number,z:number,n:number){
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)*.5)*2.685
    f.box(u,y,z,2.416,1.24,2.262,rind)
    f.cylinder(u,y+1.24,z,.934,.185,8,frame,iron)
    f.cylinder(u,y+1.429,z,.237,.074,6,rind)
  }
}

// Wegagen's arch spans the long, almost north-south edge of the parcel.
// Three banked volumes step down from the services spine. In the street
// elevation a tall recessed oculus sits over a narrow colonnade.
export const wegagen:Draft=(m,t,f)=>{
  const blue=pane(0x223650,4.05,1)
  const orange=metal(0xc26b34,.36),inside=metal(0x944523,.34)
  const podium=wegagenBase
  m.prism(podium,-4.7,24.45,lobby,plate)
  m.box(-6.73,90.24,-1.11,18.32,16.76,8.1,aluminium)
  m.prism(wegagenLow,19.661,59.699,blue,slate)
  m.prism(wegagenHigh,79.36,10.88,blue,slate)
  // Alternating sun fins on the stepped curtain walls.
  const bays=[[-10.6,-.54,24.71,25.31,90.24],[10.42,-1.62,19.66,24.6,79.36],[-9.84,10.75,15.16,8.47,41.9]]
  for(const [x,z,w,d,hi] of bays){
    if(hi===41.9){
      // Shallow glazed nose on the outward face. Interior glazing remains continuous.
      m.box(x,19.73,13.933,w,hi-19.73,1.936,blue)
    }
    const ledge=rounded(x,z,w+.57,d+.57,2.69,3)
    t.walls(ledge,hi-.57,.737,aluminium)
    t.edging(ledge,hi+.157,.46,.163,aluminium)
    const n=Math.round((w-5)/1.79)
    for(let i=0;i<=n;i++){
      const u=x+(i/n-.5)*(w-5)
      for(const s of [-1,1])t.box(u,19.75,z+s*(d*.5+.149),.159,hi-19.07,.372,i%4?aluminium:white)
    }
    for(const side of [-1,1])if(side*x>0)for(let i=0;i<=d-5;i+=1.78)
      f.box(x+side*(w*.5+.15),19.75,z-d*.5+2.5+i,.37,hi-19.11,.161,aluminium)
    for(let y=23.71;y<hi-1;y+=4.05){
      f.box(x,y,z+d*.5+.16,w-4.4,.142,.227,frame)
      f.box(x,y,z-d*.5-.16,w-4.4,.142,.227,frame)
    }
  }
  t.cylinder(-9.84,41.92,11,3.65,.54,16,pane(0x086a74,1),calm)
  const from=m.data.length
  const cap=(v:number,offset:number,z:number):Vec=>[25.1*Math.sin(v)-offset*Math.sin(v),88.14+(16.72-offset)*Math.cos(v),z]
  for(let j=0;j<28;j++){
    const a=-half+j*Math.PI/28,b=a+Math.PI/28
    const R=(r:number,z:number)=>cap(a,r,z),S=(r:number,z:number)=>cap(b,r,z)
    m.quad(R(0,-7.96),R(0,7.96),S(0,7.96),S(0,-7.96),orange)
    m.quad(R(2.21,7.96),R(2.21,-7.96),S(2.21,-7.96),S(2.21,7.96),inside)
    m.quad(R(0,7.96),R(2.21,7.96),S(2.21,7.96),S(0,7.96),orange)
    m.quad(S(0,-7.96),S(2.21,-7.96),R(2.21,-7.96),R(0,-7.96),orange)
    for(const s of [-1,1])t.rod(R(1.972,s*8.01),S(1.972,s*8.01),.164,glow,4)
    if(j%2===1)f.rod(R(.088,-7.94),R(.088,7.94),.276,inside,4)
  }
  for(const s of [-1,1]){
    m.box(s*23.995,19.75,0,2.213,68.418,15.912,orange)
    for(const k of [-1,1]){
      t.box(s*23.145,19.7,k*8.02,.18,68.471,.152,glow)
      t.box(s*25.176,19.75,k*6.47,.32,68.4,.31,inside)
    }
    t.box(-6.73+s*8.91,107,-1.11,.424,.338,.42,beacon)
    for(let i=0;i<8;i++)t.box(25.11*s,19.74,i*1.827-6.395,.153,68.401,.1,inside)
  }
  m.wash(from,1)
  t.edging(podium,19.76,.618,.445,white)
  t.box(-8.22,-3.27,15.59,34.52,22.99,.62,white)
  // Stone portal glazing and four panes divided by a cross.
  const o=(theta:number,r:number,z:number):Vec=>[-7.4+Math.cos(theta)*r,10.826+Math.sin(theta)*r,z]
  for(let j=0;j<28;j++){
    const a=j*TAU/28,b=a+TAU/28
    t.triangle([-7.4,10.826,16.025],o(a,4.32,16.025),o(b,4.32,16.025),blue)
    t.quad(o(a,4.318,16.04),o(a,4.612,16.157),o(b,4.612,16.157),o(b,4.318,16.04),aluminium)
  }
  t.box(-7.4,6.57,16.212,.41,8.51,.266,white)
  t.box(-7.4,10.615,16.212,8.65,.41,.267,white)
  for(let i=1;i<4;i++)t.box(17,4.36*i,15.747,16.06,.32,.682,silver)
  t.sign(11.18,16.076,16.046,12.31,3.05,screen(118))
  for(let i=0;i<4;i++){
    t.box(30.5,4.29*i+.94,0,.76,.51,30.63,white)
    for(const s of [-1,1])t.box(30.63,4.29*i+1,s*11.7,.819,1,4.086,orange)
  }
  equipment(f,10.74,79.36,-4.3,5)
  equipment(f,-10,90.24,-9.35,6)
}

export const awash:Draft=(m,t,f)=>{
  const curtain=pane(0x092d20,3.75,5)
  const base=awashBase
  m.prism(base,-3,10.8,ivory,tile(0xb7b7aa))
  const path=awashBow
  m.prism(path,7.8,60.22,curtain,slate)
  // The backing block meets the bowed north wall, without an internal
  // service wall crossing the office floors.
  const service:XZ[]=[[-10,-13.15],[14,-13.15],[14,-7.63],...path.slice(3,11).reverse()]
  m.prism(service,7.8,59.22,stone(0xb9b4a0),plate)
  m.box(-.36,68.02,2.82,27,4.62,8,white)
  m.box(-.36,72.64,3.75,28.79,.33,9.88,silver)
  for(const z of [7.01,-1.26]){
    t.sign(-.36,68.27,z,20.13,4.03,screen(119),z<0?Math.PI:0)
    for(let k=0;k<=11;k++)f.box(-13.5+k*2.366,66.2,z,.27,2.1,.277,aluminium)
  }
  const expanded=path.map(([x,z]):XZ=>[x*1.012,z*1.024])
  for(let i=0;i<=16;i++){
    const y=7.8+i*3.75
    t.link(expanded,y,expanded,y+.183,i===16?aluminium:frame)
    if(i%4===0)f.link(expanded,y+.183,path,y+.235,silver)
  }
  for(let j=0;j<=12;j++){
    const [x,z]=expanded[13+j]
    f.box(x,7.9,z,.063,59.88,.093,silver)
  }
  t.edging(expanded,68.027,.511,.22,aluminium)
  for(let i=0;i<2;i++){
    const ring=rounded(0,0,52.6,28.29,3.34,2)
    t.link(ring,.67+3.477*i,ring,3.42+3.477*i,lobby)
    t.edging(ring,3.44+3.477*i,.21,.359,rind)
  }
  for(let i=0;i<10;i++)t.box(-23.3+i*5.086,-2,14.07,.45,9.77,.576,ivory)
  equipment(f,0,67.02,-8.74,6)
}


// Nib. The sun screen facing Ras Abebe Aregay Street uses a hexagonal
// copper lattice. A convex bronze curtain wall emerges above the podium.
export const nib:Draft=(m,t,f)=>{
  const glazed=pane(0x4f3225,3.86,5),warm=metal(0xbc9055,.42)
  const bronze=pane(0x39251d,3.86,4),brown=metal(0x58423a,.42)
  const base=nibBase
  m.prism(base,-4.3,20.5,lobby,plate)
  const rim=rounded(.25,0,88.3,37.43,9.7,5)
  for(const [y,h] of [[5.31,1.32],[10.16,.98],[14.56,1.91]]){
    m.link(rim,y,rim,y+h,white)
    t.edging(rim,y+h,.17,.56,aluminium)
  }
  for(let i=0;i<6;i++){
    const x=-33.26+13.51*i
    for(const side of [-1,1])t.box(x,-2.08,18.29*side,1.08,17.87,1.24,white)
  }
  t.box(-11.6,10.96,18.763,34.22,5.86,.712,ivory)
  t.sign(-11.6,11.267,19.19,21.4,5.306,screen(4))
  m.prism(nibWaist,16.169,76.257,glazed,frame)
  m.prism(nibCrown,92.426,38.654,glazed,frame)
  m.box(.27,131.08,-8.525,30.4,3.92,15.85,brown)
  m.box(.27,92.43,-15.546,30.4,38.65,1.64,brown)
  m.box(15,16.188,15.598,20.78,76.238,.259,bronze)
  m.box(25.4,16.18,.524,.622,76.84,30.2,warm)
  m.box(5.519,16.18,15.771,.762,76.78,.392,warm)
  const crown=rounded(15,.48,21.52,31.04,1.95,2)
  m.walls(crown,92.27,.661,warm)
  // An outer cowl with an arched cut-out hugs the cylindrical upper
  // volume. Vertical seams continue down the uncovered glass.
  const start=m.data.length
  for(let i=0;i<28;i++){
    const a=i*TAU/28,b=(i+1)*TAU/28
    const bottom=(angle:number)=>Math.max(16.18,16.18+108*Math.pow(Math.max(.0,Math.sin(angle)),.47))
    const p=(v:number,y:number,r=1):Vec=>[-4.64+17.99*r*Math.cos(v),y,.15+16.542*r*Math.sin(v)]
    const A=p(a,bottom(a)),B=p(b,bottom(b))
    const C=p(a,133.76),D=p(b,133.76)
    m.quad(A,C,D,B,metal(0xb29c78,.43),3.84,112)
    m.quad(C,p(a,133.76,.868),p(b,133.76,.868),D,warm)
    m.quad(B,p(b,bottom(b),.9),p(a,bottom(a),.9),A,brown)
    t.rod(A,B,.298,warm,5)
    t.rod(A,C,.11,brown,4)
    if(i<14)t.rod(p(a,16.28,.967),p(a,bottom(a)+1,.967),.175,rind,4)
    if(i<14)t.rod(p(a,bottom(a),1.004),p(b,bottom(b),1.004),.129,glow,4)
    t.rod(C,D,.232,warm,4)
  }
  m.wash(start)
  for(let i=0;i<=11;i++){
    const x=5.6+i*1.78
    f.box(x,16.35,15.714,.039,75.82,.122,brass)
  }
  for(const s of [-1,1]){
    t.box(s*10.1,135,-6,.351,.346,.37,beacon)
    t.box(14.4+s*10,16.21,15.792,.172,76.51,.223,glow)
  }
  equipment(f,13.815,92.94,3.63,5)
  equipment(f,-2.2,135,-5.8,6)
  for(let i=-6;i<=6;i++)f.box(i*2.09,135,-11.18,1.921,.16,5.745,smoke)
}

// Zemen. A bowed curtain wall rises to a row of suspended fins. Each
// silver rib changes inclination with the local tangent of the glass.
export const zemen:Draft=(m,t,f)=>{
  const curtain=pane(0x193444,3.815,1),red=metal(0x982e2e,.44)
  const podium=zemenBase
  m.prism(podium,-3.1,26.29,lobby,ivory)
  const ribbon=rounded(0,0,47.48,46.55,6.45,3)
  for(let i=0;i<5;i++){
    const y=i*3.738+5.724
    t.link(ribbon,y,ribbon,y+1.68,white)
    t.link(ribbon,y+1.68,podium,y+1.68,plate)
    t.link(podium,y,ribbon,y,aluminium)
  }
  m.link(ribbon,21.968,ribbon,23.62,white)
  t.edging(ribbon,23.62,.19,.271,red)
  m.box(-1.22,23.12,-15.64,27.81,86.27,4.64,frame)
  m.box(0,109,-14.73,18.66,5.38,2.916,stone(0xb5bfc2))
  const path=zemenBody
  const h=(u:number)=>23.191+91.52*u
  const strips=10
  for(let i=0;i<strips;i++){
    const a=i/strips,b=(i+1)/strips
    m.link(path(a),h(a),path(b),h(b),curtain)
  }
  m.cap(path(1),h(1),slate)
  for(let i=0;i<7;i++){
    const x=i/6-.5
    const p=(u:number):Vec=>[x*(32.33-7.1*u*u),h(u),13.84+4.35*Math.sin(Math.PI*(.11+.89*u))-11.36*u*u-1.038*Math.pow(Math.abs(x)*2,8)]
    const value=23.2+Math.abs(x)*-1.31
    for(let j=0;j<strips;j++){
      const a=p(j/strips),b=p((j+1)/strips)
      t.rod(a,b,i===0||i===6?.994:.47,aluminium,5)
      if(j<2)t.rod([a[0],a[1],a[2]+.51],[b[0],b[1],b[2]+.5],.87-j*.39,red,5,.62-j*.38)
      if(j>=2&&!(i%2))f.rod([a[0],a[1],a[2]+.543],[b[0],b[1],b[2]+.543],.092,pearl,4)
    }
    const roof=p(1),tip:Vec=[roof[0],value+99.72,-3.49]
    t.rod(roof,tip,.785,white,5,.576)
    t.rod(tip,[roof[0],113.9,-12.42],.634,aluminium,5)
    t.rod(tip,[roof[0],114.66,-3.49],.303,iron,4)
  }
  for(const side of [-1,1]){
    m.box(side*16.334,23.14,-9.092,1.381,91.88,13.407,aluminium)
    t.box(side*16.79,23.14,-10.69,.153,91.98,1.422,red)
    for(let j=0;j<6;j++)f.box(side*16.81,23.14,-12.36+j*2.026,.207,91.98,.146,white)
    t.box(side*12.63,122,-3.491,.481,.457,.461,beacon)
  }
  t.box(1.04,19.84,23.41,15.16,3.957,.376,red)
  t.sign(1.04,19.96,23.626,14.89,3.719,screen(5))
  for(const x of [-18.3,-13.79,13.79,18.3])
    t.rod([x-1.403,-2.124,23.79],[x,6.353,23.162],.872,red,6)
  equipment(f,0,114.714,-3.64,6)
}

// Narrow office slab at the north end of the sloping block. A broad
// low podium follows the street. Continuous white spandrels wrap the
// dark curtain wall and end just below the elevator overrun.
export const sengateraNorth:Draft=(m,t,f)=>{
  const limestone=stone(0xe2e0d3),dark=pane(0x0c171e,3.86,5)
  const low=northBase
  const slab=northBody
  m.prism(low,-2.1,19.74,lobby,plate)
  m.prism(slab,17.64,77.2,dark,limestone)
  m.box(14.73,94.84,-.21,20.3,4.96,11.75,stone(0xc9c7b8,.71))
  const soffit=rounded(14.73,-.21,33.58,28.89,.65,1)
  for(let i=0;i<=20;i++){
    const a=17.64+i*3.86
    m.link(soffit,a,soffit,a+.963,limestone)
    t.link(soffit,a+.963,slab,a+.98,rind)
    t.link(slab,a,soffit,a,slate)
    if(i%5===0)f.link(soffit,a+.963,soffit,a+1.052,aluminium)
  }
  for(let i=0;i<4;i++){
    const h=5.61+3.79*i
    t.edging(low,h,1.035,.73,limestone)
    for(let k=0;k<20;k++)f.box(-29.53+3.04*k,h-.21,17.887,.137,3.72,.323,white)
  }
  for(const s of [-1,1]){
    for(let k=0;k<13;k++)t.box(-30.03+k*4.91,-1.8,17.95*s-.6,.68,19.56,1.39,limestone)
    f.box(14.73+s*9.9,99.79,-.2,.33,.48,.36,beacon)
    for(let k=0;k<4;k++)f.box(-.67+10*k,17.69,12.3*s,7.634,.12,1.88,smoke)
  }
  for(let j=0;j<3;j++)f.box(-20.3,17.65,-8+j*6.02,18.73,.369,4.11,smoke)
  equipment(f,13.2,94.84,-9.2,9)
  equipment(f,-22.77,17.64,10.78,7)
  f.rod([22.8,99.8,3.12],[22.8,104.93,3.12],.11,iron,5,.042)
}
