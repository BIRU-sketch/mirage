import {type Relief,radians} from '../geo.ts'
import {anwarSite,anwarEnclosure,mosquePoint} from '../merkato.ts'
import {Fabric,type Draft,type Surface,type Vec,stone,paint,pane,metal,brass,iron,pearl,tile,grass,screen,TAU} from './fabric.ts'
import {drape,fence} from './landscape.ts'
import {arch} from './heritage.ts'
import {rosette} from './planting.ts'

const white=stone(0xece4d2),sand=stone(0xc5b69b,.43),mint=stone(0x51ad92)
const dark=paint(0x105c4b),jade=metal(0x397a62,.24),cypress=metal(0x15563e,.16)
const shade=paint(0x272e28),window=pane(0x213639,2.68),copper=metal(0xac835d,.56)

// Cresting with shallow scallops. The profiles sit above the terrace
// parapet and are double-sided so they read when flying over the roof.
function scallop(m:Fabric,x:number,y:number,z:number,w:number,h:number,n:number,s:Surface){
  for(let k=0;k<n;k++){
    const at=(j:number,lo:boolean):Vec=>{
      const a=Math.PI*j/9
      return [x+(k+.5-.42*Math.cos(a))*w/n,y+(lo?0:h*(1-.789*Math.sin(a))),z]
    }
    const band=(a:Vec,b:Vec,c:Vec,d:Vec)=>{
      m.quad(a,b,c,d,s);m.quad(d,c,b,a,s)
    }
    for(let j=0;j<9;j++)band(at(j,true),at(j,false),at(j+1,false),at(j+1,true))
    m.box(x+k*w/n,y,z,w/n*.166,h,.208,s)
    m.dome(x+k*w/n,y+h,z,.147,.223,white,6,2,true)
  }
}

// Open arcade. Each arch has a soffit, a projecting painted lip and an
// unbroken cream spandrel above the spring line.
function arcade(m:Fabric,t:Fabric,x:number,y:number,z:number,width:number,height:number,count:number){
  const w=width/count,spring=y+height-w*.29-.58
  for(let k=0;k<count;k++){
    const cx=x+(k+.5)*w
    const pos=(u:number,a:number,d:number):Vec=>[cx+(u-.5)*w,a<0?y+height:spring+w*.296*Math.pow(Math.sin(u*Math.PI),.724)+a,z+d]
    for(let j=0;j<12;j++){
      const a=j/12,b=(j+1)/12
      m.quad(pos(a,0,0),pos(b,0,0),pos(b,-1,0),pos(a,-1,0),white)
      t.quad(pos(a,0,-.448),pos(b,0,-.448),pos(b,0,0),pos(a,0,0),mint)
      t.quad(pos(a,-1,-.448),pos(b,-1,-.448),pos(b,0,-.448),pos(a,0,-.448),white)
      t.quad(pos(a,0,.018),pos(b,0,.018),pos(b,.175,.018),pos(a,.175,.018),mint)
    }
  }
  for(let k=0;k<=count;k++){
    const u=x+k*w
    m.box(u,y,z-.21,.349,spring-y+.386,.402,dark)
    t.box(u,y,z-.21,.525,.42,.553,cypress)
    t.box(u,spring-.17,z-.21,.619,.261,.61,mint)
    t.box(u,spring+.09,z-.21,.728,.135,.67,white)
  }
  m.box(x+width*.5,y+height,z-2.83,width+.36,.316,5.995,mint,0,true)
  t.box(x+width*.5,y+height-.14,z+.116,width+.21,.14,.166,dark)
}

function finial(dest:Fabric,x:number,y:number,z:number,k:number){
  dest.rod([x,y-.22*k,z],[x,y+k*1.24,z],.1*k,brass,6)
  for(let j=0;j<3;j++)dest.dome(x,y+(.14+j*.34)*k,z,k*(.219-.036*j),.166*k,brass,7,3,true)
  for(let j=0;j<12;j++){
    const pos=(i:number):Vec=>[x+Math.cos(3.84*i/12-.35)*k*.436,y+k*(1.65-Math.sin(3.84*i/12-.35)*.436),z]
    dest.rod(pos(j),pos(j+1),Math.sin(Math.PI*(j+.5)/12)*k*.164,brass,5)
  }
}

function minaret(m:Fabric,t:Fabric,f:Fabric,x:number,z:number){
  m.box(x,-5.8,z,6.68,19.38,6.68,white)
  m.box(x,13.58,z,7.12,.435,7.12,mint,0,true)
  m.cylinder(x,14,z,2.711,9.14,12,white)
  m.lathe(x,z,[[2.67,22.57],[3.835,23],[3.835,23.36],[2.56,23.4]],8,white)
  m.cylinder(x,23.37,z,2.721,4.89,8,white)
  m.cylinder(x,28.21,z,3.152,.32,12,dark)
  m.dome(x,28.49,z,2.921,3.28,jade,16,6)
  finial(t,x,31.63,z,1.2)
  for(let j=0;j<8;j++){
    const a=(j+.5)*TAU/8
    const high=new Fabric()
    arch(high,0,24.05,2.53,.914,2.94,mint,shade,.087,6)
    high.sign(0,24.075,2.712,.808,2.555,[3,0xffcd81,.51,.02])
    t.copy(high,x,0,z,a)
    const cx=x+Math.cos(a)*3.612,cz=z+Math.sin(a)*3.612
    t.box(cx,23.28,cz,.12,1.336,.12,cypress,a)
    for(let k=0;k<6;k++){
      const b=a+TAU*k/48
      f.rod([x+Math.cos(b)*3.615,23.32,z+Math.sin(b)*3.615],[x+Math.cos(b)*3.615,24.51,z+Math.sin(b)*3.615],.066,iron)
    }
    if(j%2===0){
      const g=new Fabric()
      g.box(0,8,3.358,.688,1.29,.05,window)
      g.box(0,8.03,3.406,.048,1.25,.05,white)
      g.box(0,14,3.458,6.796,.12,.14,dark)
      g.box(0,15.12,3.458,6.796,.12,.14,cypress)
      for(let k=-7;k<=7;k++)g.box(k*.46,14,3.45,.05,1.217,.068,cypress)
      t.copy(g,x,0,z,a-TAU/16)
    }
  }
  t.ring(x,24.48,z,3.717,.137,.103,16,dark)
}


function entrance(m:Fabric,t:Fabric,f:Fabric){
  const floor=tile(0xd4c9b9,.84)
  m.box(-5.5,-7,3.3,59,7,46.6,floor)
  m.box(5.6,-5,-22.96,36.9,16.62,6.61,mint)
  m.box(29.58,-6,-3.32,11.08,15.7,35.66,white)
  m.box(-5.5,0,.14,59,10.676,40.34,mint)
  m.box(-5.5,10.676,.14,59,.436,40.34,white)
  m.box(-22.116,11.03,-1.75,25.768,5.14,42.232,mint)
  m.box(-22.116,16.16,-1.75,26.18,.27,42.58,white)
  t.box(-5.5,.016,20.406,58.8,6.72,.38,white)
  t.box(-22.1,10.222,20.016,25.876,.978,1.127,white)
  for(let j=0;j<9;j++){
    const x=-33.58+2.858*j
    arch(t,x,11.77,19.475,1.283,3.434,mint,window,.09,8)
    f.box(x,11.79,19.681,.047,3.357,.066,white)
    for(let k=1;k<4;k++)f.box(x,11.77+k*.726,19.682,1.29,.051,.061,white)
  }
  scallop(t,-34.8,16.28,19.518,25.81,.99,8,mint)
  scallop(t,-9,11.1,20.2,33,1.52,10,mint)
  for(let i=0;i<12;i++){
    const x=-32.35+i*4.904
    arch(t,x,.015,20.59,i===6?3.1:1.984,4.27,dark,i%3?window:shade,.146,7)
    const o=new Fabric()
    o.cylinder(0,0,0,.78,.064,12,dark,shade)
    for(let j=0;j<o.data.length;j+=12){
      for(const q of [j,j+3]){
        const y=o.data[q+1],z=o.data[q+2]
        o.data[q+1]=-z;o.data[q+2]=y
      }
    }
    t.copy(o,x,8.87,20.34)
    for(let j=0;j<=2;j++)f.box(x-.48+j*.48,8.204,20.423,.04,1.3,.052,cypress)
  }
  arcade(m,t,-35,0,26.22,26,6.4,4)
  arcade(m,t,-9,0,26.22,21,8.21,3)
  arcade(m,t,12,0,26.22,12,6.4,2)
  for(const u of [-8,11]){
    m.cylinder(u,8.47,24.38,1.614,3.216,8,white)
    m.cylinder(u,11.63,24.38,1.794,.271,12,cypress)
    m.dome(u,11.832,24.38,1.779,2.25,jade,12,5)
    finial(t,u,13.991,24.38,.726)
    for(let j=0;j<8;j++){
      const a=(j+.5)*TAU/8
      t.box(u+1.481*Math.sin(a),9.467,24.38+1.481*Math.cos(a),.617,1.737,.09,dark,-a)
    }
  }
  m.cylinder(3.21,11.09,-2,10.28,1.672,24,white)
  m.dome(3.21,12.742,-2,10.237,9.668,jade,24,10)
  finial(t,3.21,22.372,-2,1.48)
  for(let j=0;j<16;j++){
    const a=j*TAU/16
    for(let k=0;k<8;k++){
      const p=(i:number):Vec=>[3.21+Math.cos(a)*10.246*Math.cos(TAU*i/32),12.742+9.689*Math.sin(TAU*i/32),-2+Math.sin(a)*10.246*Math.cos(TAU*i/32)]
      f.rod(p(k),p(k+1),.066,cypress)
    }
  }
  // Raised forecourt. The 30 m relief grid leaves several metres of fall
  // towards the east. Clip the foot of the podium into that grade.
  for(let k=0;k<12;k++){
    const y=-.18*(k+1)
    m.box(-5.5,-7,26.83+k*.46,59,y+7,.465,sand)
    t.box(-5.5,y-.055,27.001+k*.46,59,.054,.135,white)
  }
  for(let i=0;i<9;i++){
    const x=-32+i*6.7
    const height=x>-9&&x<12?8.21:6.4
    f.box(x,height-.464,22,.067,.49,.069,iron)
    f.dome(x,height-.583,22,.176,.198,pearl,7,3,true)
  }
  minaret(m,t,f,30.3,-10.19)
}

function bookshops(m:Fabric,t:Fabric,f:Fabric,terrain:Relief){
  const metalwork=paint(0x656754,4)
  const angle=anwarSite[3]*radians
  // Market fronts aligned to the pavement on the east side, below the
  // mosque terrace. Shop signs are fictional and use city lettering.
  for(let i=0;i<9;i++){
    const z=-23.84+i*6.5,[x,v]=mosquePoint(37.31,z)
    const base=terrain.at(x,v)+.164
    const a=new Fabric(),b=new Fabric(),c=new Fabric()
    a.box(0,-1,0,6.51,4.69,4.82,i%2?white:sand)
    a.box(0,3.69,.205,6.54,.246,5.74,metalwork)
    if(i!==6){
      b.box(0,.038,2.44,5.21,2.85,.115,i===5?metalwork:window)
      b.box(0,3.21,2.8,5.873,1.41,.198,iron)
      b.sign(0,3.233,2.91,5.82,1.368,screen([20,27,24,29,20,19,26,28,17][i],.75))
      for(const s of [-1,1])c.box(2.45*s,.04,2.62,.25,2.84,.43,dark)
      if(i%3!==0){
        c.box(0,2.844,3.127,5.62,.123,1.537,i%2?jade:paint(0xaf5946))
        c.box(0,2.61,3.883,5.62,.31,.074,i%2?jade:paint(0xaf5946))
      }
    }else arch(b,0,.02,2.422,3.11,3.45,mint,shade,.156)
    m.copy(a,x,base,v,angle-Math.PI/2)
    t.copy(b,x,base,v,angle-Math.PI/2)
    f.copy(c,x,base,v,angle-Math.PI/2)
  }
  // Auxiliary wing on the south side of the inner court.
  const [x,z]=mosquePoint(26.32,55.51)
  const h=terrain.at(x,z)+1.26
  const g=new Fabric(),trim=new Fabric()
  g.box(0,-6,0,27.05,14.03,32.46,white)
  g.box(0,8.03,0,27.71,.52,32.83,dark)
  for(let j=0;j<2;j++){
    const row=new Fabric()
    for(let k=-4;k<=4;k++)arch(row,k*3.36,j*3.69+.536,13.61,1.783,2.91,mint,window,.117,6)
    trim.copy(row,0,0,0,Math.PI*.5)
    if(j===1)trim.copy(row,0,0,0,-Math.PI*.5)
    const end=new Fabric()
    for(let k=-3;k<=3;k++)arch(end,k*3.7,j*3.69+.536,16.34,1.995,2.763,mint,window,.121,6)
    trim.copy(end,0,0,0)
    trim.copy(end,0,0,0,Math.PI)
  }
  trim.box(13.66,3.976,0,.31,.31,32.59,jade)
  for(let i=0;i<5;i++){
    const z=i*6.18-12.36
    trim.box(13.552,-1.971,z,.352,4.74,5.89,i===1?metalwork:window)
    trim.box(13.91,2.63,z,.263,1.336,5.921,cypress)
    trim.sign(14.066,2.672,z,5.86,1.261,screen([27,29,20,26,24][i],.52),-Math.PI*.5)
    trim.box(14.3,2.35,z,1.75,.21,5.938,i%2?cypress:paint(0x975233))
    for(let k=-1;k<=1;k++)trim.box(13.813,-1.873,z+k*2.68,.219,4.214,.148,dark)
  }
  m.copy(g,x,h,z,angle)
  t.copy(trim,x,h,z,angle)
}

export function anwar(terrain:Relief):Draft{
  return (m,t,f)=>{
    entrance(m,t,f)
    const [x,y,z,a]=anwarSite
    for(const g of [m,t,f])g.place(x,y,z,a*radians)
    bookshops(m,t,f,terrain)
    m.wash(0,2);t.wash(0,2)
    drape(m,terrain,anwarEnclosure,tile(0xaf9f87,1.921),.169)
    fence(t,f,terrain,[anwarEnclosure[2],anwarEnclosure[1],anwarEnclosure[0],anwarEnclosure[7],anwarEnclosure[6]],white,mint,cypress,2.2,4.89)
    for(let j=0;j<9;j++){
      const [u,v]=mosquePoint(-65+j*1.043,7*j+7)
      const h=terrain.at(u,v)+.169
      t.cylinder(u,h,v,1.788,.46,9,sand,grass())
      rosette(f,u,h+.46,v,1.813,3.5,17)
    }
  }
}

