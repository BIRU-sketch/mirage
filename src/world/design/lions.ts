import {type Draft,type Vec,type XZ,type Surface,Fabric,metal,stone,tile,light,TAU,rounded} from './fabric.ts'
import {sweep,bead,type Section} from './sculpt.ts'

// Two separate monuments. Both are oriented along their plinths in local
// coordinates. The larger modern figure is strongly geometric. The earlier
// bronze rests on a much taller pierced base near the old railway terminus.
const basalt=stone(0x41413c,.61),dark=metal(0x2c2924,.18),aged=metal(0x675335,.32)
const chalk=stone(0xc6bfae,.48),gold=metal(0xbb904e,.68)
const ground=tile(0x978e80,.63),pale=stone(0xb7b5aa,.43)
const star=light(0xf9c46e,1.22,.12)

function crown(m:Fabric,f:Fabric,x:number,y:number,z:number,r:number,body:Surface,trim:Surface){
  const part=new Fabric(),near=new Fabric()
  part.lathe(0,0,[[.823,0],[.889,.15],[.99,.94],[1.044,1.04],[.9,1.16],[.71,1.245],[0,1.27]],16,body)
  part.ring(0,.13,0,.923,.074,.096,16,trim)
  part.ring(0,.71,0,1.02,.07,.117,16,trim)
  part.cylinder(0,1.195,0,.093,.91,6,body)
  part.box(0,1.715,0,.62,.157,.163,body)
  part.box(0,1.726,0,.149,.143,.62,body)
  for(let i=0;i<12;i++){
    const a=i*TAU/12,c=Math.cos(a),s=Math.sin(a)
    near.rod([.912*c,.26,.912*s],[.955*c,.676,.955*s],.083,trim,4,.149)
    near.box(c*.994,.482,s*.994,.114,.205,.205,trim,a+Math.PI*.25)
    part.rod([c,.984,s],[c*1.04,1.348,s*1.04],.209,body,5,.162,true)
    near.dome(c*1.04,1.323,s*1.04,.112,.116,trim,6,2,true)
  }
  m.copy(part,x,y,z,0,r);f.copy(near,x,y,z,0,r)
}

// A profile in elevation, extruded normal to the long side of the plinth.
// Keeping this outline angular preserves the void below the lion's body.
function side(m:Fabric,points:XZ[],z:number,depth:number,s:Surface){
  const panel=new Fabric()
  const area=points.reduce((a,[x,y],j)=>a+x*points[(j+1)%points.length][1]-y*points[(j+1)%points.length][0],0)
  panel.prism(area<0?points.slice().reverse():points,-z-depth*.5,depth,s,s,true)
  const v=panel.data
  for(let k=0;k<v.length;k+=12){
    for(const j of [k+1,k+4]){
      const a=v[j];v[j]=v[j+1];v[j+1]=-a
    }
  }
  m.copy(panel,0,0,0)
}

function paw(m:Fabric,f:Fabric,x:number,y:number,z:number,w:number){
  m.prism(rounded(x,z,1.24*w,w,.226*w,2),y,.455*w,dark)
  for(let i=0;i<4;i++){
    const b=z+(i-1.5)*w*.241
    f.rod([x+.48*w,y+.389*w,b],[x+.58*w,y+.016*w,b],w*.237,aged,5,w*.281)
  }
}

export const theatreLion:Draft=(m,t,f)=>{
  const grey=stone(0x939189,.326),bronze=metal(0x554f42,.28),accent=metal(0x6c6351,.31)
  m.box(0,-1,0,10.26,1.11,4.66,ground)
  m.box(0,.11,0,9.42,2.035,3.56,grey)
  m.box(0,2.145,0,9.61,.187,3.702,stone(0xaba595))
  m.box(2.837,2.332,.41,2.212,.95,1.49,basalt)
  for(const s of [-1,1]){
    t.box(0,2.025,s*1.799,9.33,.042,.06,star)
    for(let i=0;i<4;i++)for(let j=0;j<7;j++){
      if((17+j*11+i*3)%4!==1)continue
      t.box(-4.03+j*1.343,.124+i*.478,s*1.789,1.32,.462,.034,(i+j)%3?chalk:pale)
    }
  }
  const h=2.332
  const far=m.data.length,mid=t.data.length,near=f.data.length
  // The flat chest rises into the elongated neck. The front leg on the
  // near side reaches out over the raised stone block.
  side(m,[[-3.52,.33],[-2.34,2.32],[.98,3.51],[2.01,3.07],[2.98,1.59],[3.33,1.17],[2.21,1.16],[1.36,1.982],[-1.66,1.432],[-2.41,.31]],.39,.982,bronze)
  side(m,[[-3.61,.36],[-2.46,2.41],[.93,3.522],[1.81,2.99],[1.461,.35],[.641,.28],[.524,1.921],[-1.65,1.47],[-2.373,.29]],-.42,1.01,bronze)
  m.box(-.664,1.636,0,3.321,.559,1.084,dark)
  paw(t,f,2.951,.957,.431,1.19)
  paw(t,f,1.332,.003,-.492,1.084)
  for(const s of [-1,1]){
    paw(t,f,-2.966,.003,s*.482,.948)
    const line:Vec[]=[[-2.801,1.493,s*.946],[-2.248,2.111,s*.946],[-1.446,2.237,s*.946],[-.334,2.638,s*.946],[.614,3.193,s*.946]]
    for(let i=1;i<line.length;i++)f.rod(line[i-1],line[i],.044,dark,4)
  }
  sweep(m,[[-3.77,.047,0,.24,.34],[-3.999,.421,0,.223,.342],[-3.962,1.108,0,.213,.34],[-3.55,1.747,0,.199,.33],[-2.946,2.084,0,.18,.34],[-1.828,2.449,0,.141,.316]],bronze,7)
  t.box(-3.778,.001,0,.654,.195,.769,dark)
  const profile:XZ[]=[[1.417,2.918],[1.49,3.338],[.822,5.371],[.671,6.56],[.294,6.87]]
  m.lathe(.907,0,profile,12,dark,.839)
  // Rows of overlapping chisel cuts. Short tapering blocks form the
  // scalloped silhouette of the mane even in the moving street view.
  for(let row=0;row<12;row++){
    const q=row/11,r=1.488-.844*q-.111*Math.sin(q*Math.PI),n=22-row%2
    for(let j=0;j<n;j++){
      const a=(j+(row%2)*.26)*TAU/n,c=Math.cos(a),s=Math.sin(a)
      if(row>8&&c>.65)continue
      const y=3.109+q*3.337-.435*(1-q)*Math.max(0,-c)
      const u=TAU*r/n
      const local=new Fabric()
      local.link(rounded(0,.013,.918*u,.297,.041,1),-.051,rounded(0,-.159,.82*u,.187,.032,1),.402,(row+2*j)%4?bronze:accent)
      local.cap(rounded(0,.013,.918*u,.297,.041,1),-.051,dark,true)
      t.copy(local,.907+c*(r+.052),y,s*(r*.841+.072),a-Math.PI*.5)
    }
  }
  // A truncated muzzle, a brow ridge and a deep notch for the mouth.
  side(m,[[1.03,5.68],[1.754,5.615],[2.398,5.76],[2.44,6.138],[1.837,6.514],[1.198,6.594]],0,.878,bronze)
  t.box(2.27,5.941,0,.381,.254,.691,dark)
  t.box(2.097,5.649,0,.679,.082,.91,dark)
  t.box(2.041,5.541,0,.576,.098,.806,accent)
  for(const s of [-1,1]){
    t.rod([1.456,6.56,s*.519],[2.073,6.29,s*.421],.153,accent,5,.113)
    t.box(1.858,6.22,s*.449,.194,.063,.077,dark)
    t.rod([1.227,6.28,s*.363],[1.061,6.56,s*.655],.263,bronze,5,.165,true)
  }
  crown(m,f,1.135,6.511,0,.635,bronze,accent)
  m.place(0,h,0,0,1,far);t.place(0,h,0,0,1,mid);f.place(0,h,0,0,1,near)
  m.wash(far)
}


// The railway monument. A three-bay pier with openings above its granite
// pedestal carries the gilded lion. Only the near layer needs the fine
// twists around the staff, paw pads and engraved rosettes.
export const stationLion:Draft=(m,t,f)=>{
  const raven=stone(0x282b29),obsidian=metal(0x1e2525,.416)
  for(const [w,h,d,y,finish] of [
    [7.283,.98,4.76,-.77,ground],[6.58,.19,4.05,.21,pale],
    [6.02,.199,3.5,.40,pale],[5.53,.194,3.08,.599,ground],
    [5.18,.374,2.934,.793,raven],[4.86,3.203,2.719,1.167,obsidian],
    [5.15,.201,2.98,4.37,chalk],[5.598,.197,3.495,4.571,pale],
    [4.561,.301,2.327,6.181,pale],[4.882,.258,2.537,6.482,chalk],
    [5.024,.159,2.69,6.74,pale],[4.27,.357,2.26,6.899,ground],
    [4.022,.127,2.017,7.256,aged],
  ] as [number,number,number,number,Surface][])m.box(0,y,0,w,h,d,finish,0,y>4.4)
  const columns=[-1.811,0,1.811]
  for(const x of columns){
    m.box(x,4.768,0,.703,1.427,1.836,chalk)
    for(const y of [4.768,6.012])t.box(x,y,0,.841,.17,2.111,pale)
  }
  for(const side of [-1,1]){
    for(const x of [-1.02,1.02])t.box(x,1.175,1.366*side,.018,3.177,.016,basalt)
    for(const y of [1.99,3.1])t.box(0,y,1.367*side,4.855,.017,.019,basalt)
    t.box(0,4.466,side*1.521,4.981,.031,.051,star)
  }
  for(const k of [0,1,2,3]){
    const a=k*TAU/4,z=k%2===0?1.388:2.46
    const medal=new Fabric()
    medal.rod([0,0,0],[0,0,.08],1.11,aged,20,1.051,true)
    medal.rod([0,0,.08],[0,0,.123],.96,dark,18,.948,true)
    for(let j=0;j<8;j++){
      const phi=j*TAU/8
      const row:Vec=[.362*Math.cos(phi),.364*Math.sin(phi),.161]
      medal.rod([0,0,.132],row,.149,gold,4,.041)
    }
    medal.dome(0,0,.173,.128,.128,gold,8,3,true)
    f.copy(medal,-Math.sin(a)*z,2.983,Math.cos(a)*z,a)
  }
  const begin=m.data.length,y=7.382
  // Taper each joint independently so the two hind legs take different
  // loads and the forward paw can carry the cross staff.
  const cast=metal(0x897241,.46)
  const model=new Fabric(),locks=new Fabric(),filigree=new Fabric()
  const body=(line:Section[],s:Surface=cast,n=9)=>sweep(model,line,s,n)
  body([[-1.337,1.063,0,.061],[-1.168,1.058,0,.32,.278],[-.928,1.064,0,.432,.373],[-.458,1.147,0,.376,.33],[.029,1.128,0,.442,.409],[.541,1.165,0,.518,.441],[.91,1.311,0,.474,.401],[1.041,1.397,0,.316,.3]],cast,12)
  body([[-.886,1.201,.193,.271],[-1.071,.864,.204,.201],[-1.411,.581,.211,.138],[-1.49,.367,.201,.101],[-1.614,.125,.21,.071]])
  body([[-.914,1.154,-.204,.226],[-.687,.737,-.215,.177],[-.797,.352,-.209,.094],[-.604,.082,-.205,.065]])
  body([[.645,1.198,.204,.224],[.924,.803,.23,.166],[1.123,.627,.216,.124],[1.416,.151,.242,.095]])
  body([[.773,1.236,-.221,.235],[.986,.866,-.3,.131],[1.335,.884,-.324,.133],[1.553,1.023,-.311,.101],[1.623,.963,-.312,.079]])
  for(const [x,z,y] of [[-1.565,.21,.076],[-.55,-.21,.078],[1.513,.242,.086],[1.656,-.313,.929]]){
    bead(model,x,y,z,.169,.094,.12,cast,7)
    for(const i of [-1,0,1])bead(filigree,x+.118,y-.02,z+i*.061,.073,.053,.041,aged,6)
  }
  // Curled tail on the back and the heavy mane in front.
  body([[-1.075,1.308,0,.078],[-1.328,1.187,.055,.056],[-1.604,1.242,.111,.046],[-1.764,1.443,.123,.048],[-1.691,1.635,.137,.048],[-1.451,1.721,.122,.041],[-.821,1.612,.058,.04],[-.628,1.61,.031,.057],[-.538,1.692,.031,.063],[-.634,1.792,.04,.009]])
  body([[.71,1.073,0,.328,.367],[.866,1.496,0,.438,.382],[.96,1.844,.022,.382,.36],[1.035,2.023,.052,.303,.298],[1.048,2.155,.063,.109,.123]],aged,10)
  for(let j=0;j<13;j++){
    const a=j*TAU/13,c=Math.cos(a),s=Math.sin(a),l=.2+.116*Math.cos(a*3)
    sweep(locks,[[1+c*.219,2.06,s*.19,.115],[.911+c*.357,1.84,.335*s,.136],[.86+c*.409,1.565,.361*s,.13],[.785+c*.451,1.24+l*.44,.419*s,.082],[.624+c*.506,1.167-l,.402*s,.007]],j%2?gold:cast,6)
  }
  // Three-quarter head, split muzzle and raised chin.
  const head=new Fabric()
  bead(head,0,0,0,.315,.352,.315,cast,10)
  bead(head,.204,-.049,.005,.185,.155,.166,gold,9)
  bead(head,.318,-.077,0,.099,.058,.122,dark,7)
  bead(head,.247,-.22,0,.141,.054,.155,dark,7)
  bead(head,.22,-.28,0,.169,.075,.153,cast,7)
  for(const s of [-1,1]){
    bead(head,.257,-.146,s*.082,.142,.071,.119,cast,7)
    bead(head,-.109,.162,s*.269,.114,.093,.081,aged,6)
    bead(head,.233,.055,s*.154,.021,.027,.032,dark,6)
    head.rod([.245,.084,s*.094],[.161,.136,s*.253],.077,gold,4,.043)
  }
  model.copy(head,1.113,1.898,.075,.565)
  crown(model,filigree,1.067,2.116,.059,.265,cast,gold)
  model.rod([1.92,.539,-.32],[-.286,2.467,-.36],.062,aged,8)
  const cross:Vec=[-.236,2.425,-.36]
  for(let j=0;j<4;j++){
    const a=TAU*(j+.5)/4
    const point:Vec=[cross[0]+.225*Math.cos(a),cross[1]+.225*Math.sin(a),-.36]
    model.rod(cross,point,.061,cast,5,.133,true)
    bead(filigree,...point,.076,.063,.056,gold,6)
  }
  // Two tapered metal streamers with an open curl beneath the cross.
  for(const k of [-1,1]){
    const row:Section[]=[]
    for(let j=0;j<=11;j++){
      const t=j/11
      row.push([-.059-1.35*t,2.284-.296*t+.157*Math.sin(t*6.33+k*.81),-.33+.087*Math.sin(t*8),.019,.059*(1-t*t)+.004])
    }
    sweep(locks,row,cast,5)
  }
  m.copy(model,0,y,0);t.copy(locks,0,y,0);f.copy(filigree,0,y,0)
  m.wash(begin);t.wash(0);f.wash(0)
}
