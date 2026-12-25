import {Fabric,circle,ivory,silver,slate,metal,stone,pane,light,paint,tile,grass,screen,TAU,type Draft,type Surface,type Vec} from './fabric.ts'
import {disc,orrery,ringY,domeY,rotundaZ,outerRadius,innerRadius,roofY,galleryY,capY} from '../sciencePark.ts'
import {slab} from './circulation.ts'
import {arc,pol,radial} from './radial.ts'
import {stairs} from './stairs.ts'
import {hedge,rosette} from './planting.ts'
import {domeSeam} from '../observatory.ts'
import type {Relief} from '../geo.ts'
const satin=metal(0xd5d9db,.344),chalk=stone(0xe2e0d7),pavement=tile(0xbfb2a4,1.26)
const cool=light(0xc9ecff,2.431,.187),gold=light(0xffc487,2.231,.164),blue=metal(0x0d4e8d,.412)
const granite=stone(0x838486,.62),basalt=stone(0x34363a,.381),lawn=grass(0x668442)
const glazing=pane(0x263844,4.857,2),pv=metal(0x30426a,.794)
const pi=Math.PI

/** Concentric terraces around an open, planted amphitheatre. Leave the
 * main axes clear between the two diametrically opposed doors. */
function bowl(m:Fabric,t:Fabric,f:Fabric){
  m.cylinder(0,-7,0,32.69,7.024,80,granite,pavement)
  m.cylinder(0,.013,0,12.187,.088,64,chalk,grass(0x69844c))
  for(let i=0;i<6;i++){
    const r=13.248+i*2.194,h=.721+i*.489
    for(let q=0;q<4;q++){
      const start=pi*.5*q+.337,end=pi*.5*(q+1)-.337
      const shrub=q%2===i%2
      arc(t,.009,h-.012,r,2.189,start,end,chalk,14,shrub?lawn:pavement)
      arc(f,h-.136,.041,r-1.094,.032,start,end,gold,14)
      if(!shrub){
        arc(f,h,.044,r-.725,.491,start,end,stone(0xb38d63),14)
        for(let j=0;j<11;j++)f.rod(pol(r-.952,start+(end-start)*j/11,h+.05),pol(r-.5,start+(end-start)*j/11,h+.05),.027,slate)
      }
    }
  }
  for(let j=0;j<4;j++){
    const a=j*pi*.5+pi*.25
    for(let i=0;i<4;i++){
      const r=24.089-2.204*(i%2)
      const [x,z]=radial(r,a+(i-1.5)*.291)
      f.tree(x,3.162-.49*(i%2),z,5.501+(j*197+i*583)%43*.091,i%2?4:1)
    }
    const p=radial(28.241,a)
    f.tree(p[0],.016,p[1],6.664,1)
    // A short stair climbs each lateral bank from the lawn.
    for(const s of [-1,1]){
      // The stair runs parallel to the cut edge, with its outer
      // stringer embedded in the bank. Leave a level top landing.
      const q=j*pi*.5+s*.337
      const point=(r:number,v:number):[number,number]=>[r*Math.sin(q)-s*v*Math.cos(q),r*Math.cos(q)+s*v*Math.sin(q)]
      const w=1.983
      stairs(f,{from:point(12.121,w*.5-.023),to:point(23.17,w*.5-.023),width:w,base:.098,rise:3.073,steps:19})
      const p=point(24.133,w*.5-.023)
      t.box(p[0],0,p[1],w,3.171,1.944,chalk,-q)
      for(let k=0;k<19;k++){
        const pos=point(12.121+(k+.5)*11.049/19,w*.5-.023)
        t.box(pos[0],0,pos[1],w-.036,.07+k*3.073/19,11.049/19+.001,granite,-q)
      }
      const a=point(23.17,w-.12),b=point(25.061,w-.12)
      f.rod([a[0],4.249,a[1]],[b[0],4.249,b[1]],.103,silver,6)
      f.rod([b[0],3.138,b[1]],[b[0],4.26,b[1]],.093,slate,6)
    }
  }
}

function panelArray(m:Fabric,r:number,start:number,end:number,n:number){
  const step=(end-start)/n
  for(let j=0;j<n;j++){
    const a=start+step*(j+.5)
    const first=m.data.length,w=r*step-.056
    m.box(0,.109,0,w-.17,.261,.188,slate)
    m.box(0,.351,0,w,.063,3.143,silver,0,true)
    for(const s of [-1,1]){
      m.box(s*w*.247,.408,0,w*.489,.039,3.091,pv)
    }
    for(let q=-3;q<=3;q++)m.box(0,.445,q*.414,w,.012,.021,satin)
    m.place(r*Math.sin(a),roofY,r*Math.cos(a),-a,1,first)
  }
}

/** A circular roof garden around the much smaller eccentric lantern,
 * with two partial photovoltaic rings on the south side. */
function landscapedRoof(m:Fabric,t:Fabric,f:Fabric){
  const hole=circle(0,rotundaZ,15.217,15.217,64)
  const outer=circle(0,0,66.647,66.647,96),inner=circle(0,0,31.657,31.657,80)
  // The cap joins the outer wall at the tangent. The narrow metal edge
  // closes the small strip on either side of the lobby's round skylight.
  slab(m,outer,[inner,hole],roofY,pavement)
  m.ring(0,roofY-.772,0,66.63,1.457,.764,96,chalk,satin)
  m.ring(0,roofY-.829,0,33.144,1.507,.867,80,chalk,satin)
  arc(m,roofY-.174,.365,64.0,5.332,.272,TAU-.272,satin,96,chalk,true)
  m.ring(0,roofY-.128,0,35.212,3.625,.307,80,satin,chalk)
  for(const r of [31.691,66.396]){
    t.ring(0,roofY+.157,0,r,.158,1.136,96,satin)
    t.ring(0,roofY+.987,0,r+.101,.331,.138,96,cool)
  }
  const gaps=[.345,.982,1.541,2.443,3.177,4.373,5.292,TAU-.345]
  for(let j=1;j<gaps.length;j++){
    const start=gaps[j-1]+.028,end=gaps[j]-.028
    arc(t,roofY,.136,56.768,8.524,start,end,lawn)
    if(j!==1&&j!==7)arc(t,roofY,.136,43.328,12.163,start,end,grass(0x6f8841))
    else arc(t,roofY,.136,41.917,8.301,start+.057,end-.048,lawn)
    for(let i=0;i<5;i++){
      const a=start+(end-start)*(i+.5)/5
      const [x,z]=radial(52.447,a)
      f.cylinder(x,roofY,z,.114,.748,7,slate)
      f.cylinder(x,roofY+.66,z,.119,.148,7,gold)
    }
  }
  panelArray(t,39.51,pi+.026,4.812,39)
  panelArray(t,44.113,pi+.026,4.812,44)
  for(const [r,a] of [[40.29,1.147],[41.251,2.477],[54.835,5.325]]){
    const [x,z]=radial(r,a)
    m.box(x,roofY,z,6.718,3.14,5.329,glazing,-a)
    t.box(x,roofY+3.127,z,7.099,.369,5.704,chalk,-a)
    for(const s of [-1,1]){
      const [u,v]=radial(r+s*2.599,a)
      f.box(u,roofY+.133,v,6.709,2.464,.077,basalt,-a)
      for(let j=0;j<16;j++)f.box(u,roofY+.269+j*.142,v,6.772,.063,.152,satin,-a)
    }
  }
  // The lantern has its own doors to the roof next to the stair and lift.
  m.walls(circle(0,rotundaZ,15.223,15.223,64),roofY,capY-roofY,glazing)
  for(let i=0;i<48;i++){
    const a=i*TAU/48
    t.box(15.249*Math.sin(a),roofY,rotundaZ+15.249*Math.cos(a),.121,capY-roofY,.167,satin,-a)
  }
  m.cylinder(0,capY,rotundaZ,15.985,.462,64,satin)
  m.dome(0,capY+.422,rotundaZ,15.996,1.187,satin,64,5)
  t.ring(0,capY+.042,rotundaZ,16.071,.211,.177,64,gold)
}

export const science:Draft=(m,t,f)=>{
  const out=circle(0,0,outerRadius,outerRadius,96),court=circle(0,0,innerRadius,innerRadius,80)
  m.ring(0,-10,0,outerRadius,outerRadius-innerRadius,10.016,96,granite,pavement)
  m.walls(out,0,roofY,glazing)
  m.walls(court.slice().reverse(),0,roofY,glazing)
  for(const [r,n,side] of [[outerRadius,96,1],[innerRadius,80,-1]]){
    t.ring(0,galleryY-.417,0,r+.491,.985,.526,n,satin)
    t.ring(0,galleryY-.544,0,r+.27,.547,.122,n,cool)
    for(let i=0;i<n;i++){
      const a=i*TAU/n
      t.rod(pol(r,a,.234),pol(r,a,10.633),.178,satin)
      for(let j=0;j<4;j++){
        const h=galleryY+1.177*j-.099
        f.rod(pol(r+side*.681,a,h),pol(r+side*.681,a+TAU/n,h),.274,satin)
        if(i%2===0)f.rod(pol(r,a,h-.127),pol(r+side*.679,a,h),.106,slate)
      }
    }
  }
  m.ring(0,-.41,0,66.297,.853,1.037,96,chalk)
  landscapedRoof(m,t,f)
  bowl(m,t,f)
  m.box(0,-4.419,68.216,24.63,4.429,8.05,pavement)
  m.box(0,4.644,68.511,22.173,.496,8.191,satin,0,true)
  t.box(0,4.566,72.694,22.209,.124,.193,cool)
  stairs(t,{from:[0,74.717],to:[0,72.206],width:23.994,base:-1.096,rise:1.113,steps:7})
  for(const s of [-1,1]){
    t.cylinder(10.622*s,0,71.628,.262,4.644,12,satin)
    t.box(6.556*s,.147,69.371,6.497,2.207,.341,chalk)
    t.sign(6.556*s,.317,69.552,6.248,1.713,screen(3))
    f.box(8.04*s,4.515,68.022,3.266,.123,.171,gold)
  }
  for(let i=0;i<6;i++)t.rod([-9.277,4.484,65.193+i*1.408],[9.277,4.484,65.193+i*1.408],.117,satin)
  m.box(0,-6,-68.879,18.064,6.056,8.434,pavement)
  stairs(t,{from:[0,-82.371],to:[0,-73.043],width:11.315,base:-5.749,rise:5.809})
}

const terracotta=stone(0x856a54)
function marker(f:Fabric){
  // Freestanding enamel sheet with the outline open to the shell behind.
  // A stylised wayfinding device in the shape of Ethiopia.
  const outline:[number,number][]=[[-2.693,-.821],[-2.344,-.993],[-2.31,-1.451],[-2.079,-1.546],[-1.679,-2.478],
    [-1.442,-2.446],[-1.442,-2.802],[-1.081,-2.927],[-.843,-2.746],[-.732,-3.141],[-.314,-3.188],
    [.031,-3.049],[.696,-3.073],[.932,-2.71],[1.304,-2.538],[1.733,-2.003],[1.535,-1.813],
    [1.623,-1.529],[1.957,-1.494],[2.183,-1.103],[3.729,-.612],[2.648,.289],[2.003,.661],
    [1.621,1.062],[.692,1.234],[.364,1.563],[-.171,1.376],[-1.341,1.681],[-1.974,1.523],
    [-2.591,1.026],[-2.532,.681],[-2.914,.264],[-3.18,.247],[-3.412,-.028],[-3.117,-.454],[-2.836,-.477]]
  const panel:[number,number][]=[[-4.413,-3.798],[4.413,-3.798],[4.413,3.832],[-4.413,3.832]]
  const mesh=new Fabric()
  slab(mesh,panel,[outline],.112,basalt)
  slab(mesh,panel,[outline],-.112,basalt,true)
  mesh.walls(panel,-.112,.224,basalt)
  mesh.walls(outline.slice().reverse(),-.112,.224,satin)
  const v=mesh.data
  for(let k=0;k<v.length;k+=12){
    const z=v[k+2],nz=v[k+5]
    v[k+2]=v[k+1];v[k+1]=-z;v[k+5]=v[k+4];v[k+4]=-nz
  }
  f.copy(mesh,-10.984,2.961,19.618,.243)
  const j=f.data.length
  f.box(0,-.871,0,9.117,1.124,.531,granite)
  f.sign(0,.243,.201,8.334,1.952,screen(208))
  for(const s of [-1,1])f.box(s*4.318,-.106,.153,.046,6.724,.071,cool)
  f.place(-10.984,-.661,19.618,.243,1,j)
}

export const domeTheatre:Draft=(m,t,f)=>{
  // Brushed aluminium panels, an equatorial belt and a flattened portal.
  const coating:Surface=[1,0xd8e0e4,.871,-10]
  const path:[number,number][]=[]
  for(let i=-2;i<=12;i++){
    const phi=i*pi/24
    path.push([18*Math.cos(phi),domeSeam+18*Math.sin(phi)])
  }
  m.walls(circle(0,0,16.57,16.57,64),-6,8.54,glazing)
  m.lathe(0,0,path,64,coating)
  m.ring(0,domeSeam-4.678,0,17.42,.87,.049,64,slate)
  for(let i=0;i<path.length-1;i++){
    const [r,y]=path[i]
    t.ring(0,y,0,r+.031,.076,.046,64,satin)
    const [q,b]=path[i+1]
    for(let j=0;j<64;j++){
      if(i>9&&j%2)continue
      const a=TAU*j/64
      f.rod(pol(r+.012,a,y),pol(q+.012,a,b),.049,satin)
    }
  }
  m.box(0,-1.837,18.122,8.933,1.858,5.367,pavement)
  m.box(0,3.701,17.671,7.98,.468,4.167,satin,0,true)
  t.box(0,3.704,19.789,7.396,.137,.109,cool)
  for(const side of [-1,1]){
    t.box(3.183*side,0,17.576,1.731,3.714,3.476,glazing)
    t.box(2.291*side,0,19.409,.281,3.72,.338,satin)
    f.box(2.293*side,.188,19.594,.071,3.329,.049,cool)
  }
  stairs(t,{from:[0,22.978],to:[0,20.753],base:-1.055,rise:1.076,width:8.817,steps:6})
  for(const s of [-1,1]){
    const a=s>0?.341:pi+.327,b=s>0?pi-.327:TAU-.341
    arc(t,-4,3.996,17.242,1.178,a,b,granite,31,lawn)
    arc(f,-.073,.568,17.237,1.017,a,b,grass(0x3a5123),38)
    for(let j=0;j<15;j++){
      const [x,z]=radial(17.222,a+(b-a)*j/15)
      rosette(f,x,.423,z,.553,.724,13)
    }
  }
  marker(f)
}
