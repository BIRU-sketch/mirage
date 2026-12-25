import {Fabric,type Draft,type Vec,type XZ,type Surface,metal,paint,light,ivory,pearl,
  stone,tile,slate,grass,brass,iron,TAU,circle,rectangle,rounded} from './fabric.ts'
import {sweep,bead,type Section} from './sculpt.ts'
import {palm,rosette} from './planting.ts'
import {random} from '../movement.ts'

const bronze=metal(0x77613d,.53)
const dark=metal(0x3b3324,.35)
const polished=metal(0xad874b,.65)
const cloth=metal(0x625339,.39)
const rock=stone(0xafa084,.51)
const plinth=stone(0x716753)
const rim=stone(0x9f957e)
const gold=light(0xffbd65,1.98)

// Static bronze, hand-shaped in profile. The silhouette is kept separate
// from the reins and surface details so it can be read from across Piassa.
export function equestrian(m:Fabric,f:Fabric){
  // Body, hindquarters, chest and arched neck.
  sweep(m,[[-1.58,1.86,0,.003],[-1.51,1.85,0,.28,.221],[-1.33,1.88,0,.49,.376],
    [-1.05,1.934,0,.526,.422],[-.64,2.064,0,.485,.409],[-.19,2.23,0,.54,.415],
    [.22,2.383,0,.513,.423],[.54,2.52,0,.417,.371],[.69,2.69,0,.249,.242],[.692,2.69,0,.025]],bronze,16)
  sweep(m,[[.23,2.31,0,.31,.37],[.476,2.738,0,.475,.368],[.59,3.077,0,.386,.29],
    [.735,3.405,0,.309,.226],[.944,3.61,0,.224,.179],[1.23,3.65,0,.066,.115]],bronze,14)
  // Large cheek, poll, brow, bridge and darker muzzle.
  sweep(m,[[.917,3.589,0,.15,.188],[1.075,3.538,0,.267,.21],[1.203,3.437,0,.222,.176],
    [1.34,3.283,0,.163,.134],[1.454,3.061,0,.118,.104],[1.49,2.93,0,.131,.137],
    [1.5,2.842,0,.093,.092],[1.5,2.807,0,.016]],bronze,12)
  for(const side of [-1,1]){
    const z=side*.109
    sweep(m,[[1.01,3.575,z,.1,.059],[1.032,3.813,z*1.37,.076,.035],[1.091,3.99,z*1.606,.004]],bronze,7)
    bead(f,1.23,3.46,.171*side,.068,.055,.03,polished)
    bead(f,1.245,3.469,.195*side,.037,.036,.021,dark)
    bead(f,1.51,2.917,.122*side,.05,.032,.022,dark,7)
    // Rear legs support the casting. Narrow hocks, cannon bones and hoof walls.
    const t=side*.274,u=side===1?.04:-.123
    sweep(m,[[-1.14,1.962,t,.349,.206],[-1.066,1.692,t,.349,.198],
      [-1.038,1.31,t,.228,.147],[-1.301+u,.81,t,.139,.088],
      [-1.272+u,.671,t,.096,.072],[-1.164+u,.322,t,.066,.059],
      [-1.116+u,.238,t,.085,.076],[-1.013+u,.094,t,.098,.087]],bronze,10)
    m.prism(rounded(-.996+u,t,.335,.238,.078,3),0,.152,dark)
    // Forelegs are suspended over the forward edge of the base.
    const v=side===1?-.083:.117,h=side===1?.06:-.093
    sweep(m,[[.365,2.483,t,.239,.17],[.487,2.256,t,.21,.165],[.706,2.229+h,t,.151,.106],
      [1.056+v,2.54+h,t,.103,.091],[1.176+v,2.573+h,t,.118,.088],
      [1.285+v,2.533+h,t,.088,.062],[1.65+v,2.223+h,t,.058,.046],
      [1.719+v,2.164+h,t,.092,.067],[1.789+v,2.071+h,t,.075,.072]],bronze,10)
    sweep(m,[[1.742+v,2.129+h,t,.095,.077],[1.869+v,2.022+h,t,.132,.09],[1.952+v,1.93+h,t,.019,.049]],dark,8)
    // Brow band, bit, reins and bridle.
    const chain:Vec[]=[[.84,3.73,side*.147],[1.14,3.38,.189*side],[1.425,2.945,.132*side],
      [.87,2.969,.29*side],[.12,3.139,.196*side]]
    for(let i=1;i<chain.length;i++)f.rod(chain[i-1],chain[i],.029,polished,5)
    bead(f,1.425,2.945,side*.149,.056,.055,.024,polished,8)
  }
  // Continuous tail gives the patinated sculpture a third support.
  sweep(m,[[-1.39,2.18,0,.117],[-1.655,1.996,0,.154],[-1.814,1.658,.019,.184],
    [-1.834,1.251,.068,.186],[-1.7,.819,.107,.157],[-1.677,.458,.06,.123],[-1.781,.038,.027,.071]],cloth)
  for(let i=0;i<10;i++){
    const z=(i-5)*.029
    sweep(f,[[-1.42,2.22,z,.021],[-1.756,2.04,z,.035],[-1.958,1.693,z,.033],
      [-1.996,1.27,z+.058,.024],[-1.821,.754,z+.097,.017],[-1.771,.481,z+.053,.006]],i%3?dark:bronze,5)
    const k=i/10,x=i*.094,y=2.85+1.022*Math.sqrt(k)
    const a:Section[]=[[x-.066,y,.03,.083],[x-.039,y-.084,.135,.083],[x+.025,y-.293,.258,.047],[x-.06,y-.524,.274,.002]]
    sweep(f,a,cloth,6)
  }
  // Saddle blanket, cloak, belt, folded legs, boots and regalia.
  sweep(m,[[-.995,2.236,0,.227,.45],[-.751,2.308,0,.316,.484],[-.237,2.486,0,.309,.476],[.011,2.564,0,.132,.421]],cloth)
  sweep(m,[[-.533,2.498,0,.267,.253],[-.567,2.729,0,.23,.247],[-.619,3.029,0,.21,.237],
    [-.649,3.337,0,.248,.317],[-.668,3.515,0,.145,.223],[-.652,3.603,0,.107,.135]],bronze,12)
  sweep(m,[[-.704,3.472,0,.238,.364],[-.84,3.232,0,.176,.384],[-1.041,2.888,0,.105,.43],
    [-1.329,2.471,.07,.113,.452],[-1.453,2.207,.073,.014,.324]],cloth,12)
  for(const s of [-1,1]){
    const u=s*.233,b=s*.457
    sweep(m,[[-.67,3.37,u,.119],[-.56,3.285,u*1.248,.15],[-.374,2.994,u*1.208,.105],[-.161,3.038,u,.082],[.053,3.13,.18*s,.059]],bronze,9)
    bead(m,.053,3.134,.18*s,.112,.071,.077,bronze,8)
    sweep(m,[[-.47,2.702,u,.196],[-.21,2.353,b,.176,.103],[-.239,2.21,b,.129,.109],
      [-.419,1.95,b,.123,.091],[-.48,1.677,b,.09,.084]],bronze,9)
    bead(m,-.392,1.688,b,.242,.093,.11,dark,9)
    f.rod([-.55,1.585,b],[-.16,1.585,b],.04,polished)
    f.rod([-.39,1.585,b],[-.29,2.46,b],.027,polished)
    f.rod([-.65,3.422,.327*s],[-1.449,2.284,.409*s],.044,polished)
    for(let i=0;i<4;i++)f.rod([-.77,3.284,.313*s-i*.106],[-1.394,2.26,.344*s-i*.106],.041,bronze)
  }
  bead(m,-.637,3.712,0,.194,.236,.173,bronze,12)
  bead(m,-.534,3.559,0,.145,.146,.149,dark,10)
  bead(m,-.465,3.704,0,.068,.049,.044,polished)
  for(const s of [-1,1])bead(f,-.502,3.773,s*.09,.024,.017,.025,dark,7)
  m.cylinder(-.66,3.832,0,.218,.167,14,cloth,bronze)
  m.dome(-.66,3.997,0,.212,.105,bronze,12,4)
  f.ring(-.66,3.887,0,.236,.036,.048,18,polished)
  f.rod([-.713,4.03,0],[-.8,4.254,0],.082,bronze,6,.009)
  f.rod([-.328,2.994,.315],[-1.28,1.585,.36],.063,polished,8,.013)
}

export const menelik:Draft=(m,t,f)=>{
  const base=1.24
  m.cylinder(0,-2,0,19.87,base+2,64,plinth,grass(0x394626))
  m.link(circle(0,0,24.8,24.8,72),.01,circle(0,0,19.8,19.8,72),base-.36,tile(0x7a7062,.72))
  m.ring(0,base-.116,0,19.998,1.83,.122,64,plinth,tile(0xbaa483))
  t.ring(0,base,0,16.21,.68,.334,56,plinth,rim)
  for(let j=0;j<4;j++){
    const a=Math.PI*.25+j*TAU*.25
    m.box(Math.cos(a)*10.25,base,Math.sin(a)*10.25,14,.04,2.14,tile(0x948469),a)
  }
  const start=m.data.length
  for(let i=0;i<4;i++)m.box(0,base+i*.182,0,7.42-i*.694,.186,6.034-i*.682,i%2?plinth:rock)
  m.box(0,base+.72,0,5.138,5.455,3.68,rock)
  m.box(0,base+.76,0,5.412,.689,3.99,plinth)
  m.box(0,base+5.814,0,5.46,.276,3.925,rim,0,true)
  m.box(0,base+6.09,0,5.947,.22,4.284,plinth,0,true)
  m.box(0,base+6.306,0,5.664,.173,4.105,rim)
  m.box(0,base+6.48,0,5.177,.234,3.67,metal(0x62523c))
  for(const s of [-1,1]){
    for(let i=-3;i<=3;i++)t.box(i*.753,base+1.42,1.881*s,.117,4.511,.13,rim)
    for(let i=-2;i<=2;i++)t.box(2.619*s,base+1.42,i*.734,.132,4.46,.121,rim)
  }
  const form=new Fabric(),trim=new Fabric()
  equestrian(form,trim)
  m.copy(form,0,base+6.71,0,0,1.212)
  f.copy(trim,0,base+6.71,0,0,1.212)
  m.wash(start)
  t.wash()
  f.wash()
  for(let i=0;i<112;i++){
    const a=i*TAU/112,x=16*Math.cos(a),z=16*Math.sin(a)
    if(i%7===0){
      t.box(x,base+.29,z,.39,1.51,.39,plinth,a)
      t.box(x,base+1.77,z,.512,.175,.512,rim,a)
      t.dome(x,base+2,z,.129,.181,pearl,8,2)
    }else{
      for(let j=0;j<3;j++){
        const b=a+j*TAU/336
        f.rod([16*Math.cos(b),base+.32,16*Math.sin(b)],[16*Math.cos(b),base+1.66,16*Math.sin(b)],.053,iron)
      }
    }
    if(i%8!==0){
      const r=12+random(i)*2.51
      t.dome(r*Math.cos(a),base,r*Math.sin(a),1.01,.73+random(i+51)*.43,grass(i%4?0x415624:0x656127),7,2)
    }
  }
  for(const y of [.67,1.478])t.ring(0,base+y,0,16.059,.072,.063,72,iron)
  for(let j=0;j<4;j++){
    const a=j*TAU*.25
    t.cylinder(Math.cos(a)*4.652,base,Math.sin(a)*4.652,.24,.13,8,iron,gold)
    palm(t,10.5*Math.cos(a),base,10.5*Math.sin(a),4.42+j*.37)
    for(let i=-3;i<=3;i++){
      const ang=a+i*.16,r=6.32+random(j+i*7)
      rosette(f,r*Math.cos(ang),base,r*Math.sin(ang),.86,1.72,14)
    }
  }
}

