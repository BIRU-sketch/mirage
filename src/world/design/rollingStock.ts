import {Fabric,paint,metal,timber,brass,iron,ivory,silver,light,screen,stone,tile,type Draft} from './fabric.ts'
import {cup} from './cafe.ts'
import {truss} from './railPeriod.ts'
import {chair,table} from './joinery.ts'
import {hangingSign} from './offices.ts'

const pi=Math.PI,sea=paint(0x287276),turquoise=metal(0x4f9697,.286),stripe=metal(0x90bbb5,.191)
const faded=paint(0x90a9a5),bogie=metal(0x302a24,.346),coupler=metal(0x735139,.289)
const boards=timber(0xb38c5f),varnish=timber(0x7b502e),piping=metal(0x365454)
const upholstery=paint(0x614331),amber=light(0xffdeb3,1.61,.675),milk=metal(0xc0c4b9,.216)
const grey=stone(0x8f8470),sleeper=timber(0x674f3d),buff=paint(0xd6c08d)
const railZ=19.192,floor=.383

function chassis(m:Fabric,t:Fabric,f:Fabric,x:number,w:number){
  m.box(x,.091,railZ,w,.286,2.661,bogie,0,true)
  for(const s of [-1,1]){
    const u=x+(w*.5-2.104)*s
    t.box(u,-.279,railZ,3.174,.293,1.798,bogie)
    t.box(x+(w*.5+.184)*s,.023,railZ,.528,.161,.264,coupler)
    for(const a of [-1,1]){
      const v=railZ+.751*a
      f.box(u,-.166,v,3.444,.099,.334,bogie)
      t.box(u,-.218,v,3.221,.092,.276,coupler)
      f.box(x+(w*.5+.071)*s,.136,v,.31,.206,.313,bogie)
      for(const i of [-1,1]){
        const j=u+i*.986
        t.rod([j,-.263,railZ+.406*a],[j,-.263,railZ+.594*a],.746,bogie,12,.741,true)
        f.rod([j,-.263,railZ+.561*a],[j,-.263,railZ+.626*a],.635,coupler,12,.636,true)
        f.rod([j,-.263,railZ+.602*a],[j,-.263,railZ+.932*a],.216,iron,7,.216,true)
        for(let turn=0;turn<4;turn++)f.cylinder(j-.413*i,-.29+.072*turn,v,.13,.051,6,coupler)
      }
    }
  }
}
/** A metre-gauge passenger coach. Both doors open towards the platform.
 * Tables run down one side so the drone can fly the length of the aisle. */
function carriage(m:Fabric,t:Fabric,f:Fabric,x:number){
  chassis(m,t,f,x,20.506)
  m.box(x,.343,railZ,20.521,.04,2.767,boards)
  for(const s of [-1,1]){
    const u=x+10.149*s
    m.box(u,floor,railZ,.146,2.547,2.701,sea)
    t.box(u+s*.064,.359,railZ,.094,2.164,1.015,iron)
    t.box(u+s*.124,.449,railZ,.067,2.024,.919,turquoise)
    t.box(u+s*.173,1.586,railZ,.045,.779,.747,iron)
    for(const a of [-1,1]){
      const v=railZ+a*.905
      t.box(u+s*.086,1.567,v,.094,.829,.587,piping)
      t.sign(u+s*.139,.913,v,.539,.146,screen(155,.319),-s*pi/2)
      f.rod([u+s*.081,.691,v-a*.285],[u+s*.171,1.39,v-a*.285],.063,silver,5)
      f.cylinder(u+s*.139,2.511,v,.067,.157,6,amber)
      f.box(x+s*10.26,.497,v+a*.313,.047,1.938,.045,piping)
    }
    const z=railZ+s*1.324
    m.box(x,2.39,z,20.332,.421,.131,turquoise)
    m.box(x,.358,z,16.163,.999,.137,sea)
    m.box(x,1.349,z,16.163,.131,.154,stripe)
    t.box(x,1.179,z+s*.076,16.149,.053,.018,buff)
    for(const a of [-1,1]){
      const end=x+a*9.706
      m.box(end,.363,z,1.072,2.059,.144,turquoise)
      t.sign(end,.91,z+s*.079,.844,.229,screen(155,.32),s<0?pi:0)
      const entry=x+a*8.621
      if(s>0){
        m.box(entry,.352,z,1.142,2.082,.157,sea)
        t.box(entry,1.537,z+.093,.797,.651,.041,piping)
      }else{
        for(const j of [-1,1])f.box(entry+j*.562,.394,z-.15,.04,1.631,.076,silver)
        f.box(entry,.111,z-.207,1.162,.064,.362,bogie,0,true)
        f.box(entry,.356,z,1.106,.039,.313,brass)
        f.box(entry,2.367,z-.086,1.116,.041,.11,amber,0,true)
      }
    }
    for(let j=-6;j<=6;j++){
      const p=x+j*1.33
      m.box(p,1.476,z,.257,.927,.14,turquoise)
      for(const k of [-1,1])f.box(p+k*.125,1.467,z,.029,.942,.159,iron)
      f.box(p,1.272,z+s*.073,.024,.091,.026,brass)
    }
    t.box(x,2.172,z,16.033,.049,.092,milk)
    t.box(x,2.561,z+s*.061,20.517,.097,.029,stripe)
    t.box(x,2.751,z+s*.054,20.48,.063,.119,piping)
  }
  // Curved metal barrel roof with an ivory lining.
  const arc=(j:number):[number,number]=>[railZ+1.429*Math.sin(j*pi/12),2.72+.493*Math.cos(j*pi/12)]
  for(let i=-6;i<6;i++){
    const [z,y]=arc(i),[v,h]=arc(i+1)
    const a=x-10.32,b=x+10.32
    m.quad([a,y,z],[a,h,v],[b,h,v],[b,y,z],faded,1,20.61)
    m.quad([a,y-.051,z],[b,y-.051,z],[b,h-.051,v],[a,h-.051,v],ivory,20.61,1)
    m.triangle([a,2.694,railZ],[a,h,v],[a,y,z],turquoise)
    m.triangle([b,2.694,railZ],[b,y,z],[b,h,v],turquoise)
  }
  for(let j=-3;j<=3;j++){
    const u=x+j*2.3
    t.box(u,3.17,railZ,.571,.119,.426,iron)
    t.box(u,2.966,railZ,1.42,.132,.164,milk,0,true)
    t.box(u,2.94,railZ,1.294,.049,.117,amber,0,true)
    for(const s of [-1,1]){
      const v=railZ+.752
      f.box(u+s*.724,.393,v,.513,.379,.945,varnish,0,true)
      f.box(u+s*.724,.753,v,.487,.114,.961,upholstery)
      f.box(u+s*.924,.854,v,.111,.668,.962,upholstery,0,true)
      f.box(u+s*.924,1.502,v,.128,.074,.966,varnish)
      f.box(u+s*.65,.704,v-.474,.457,.091,.066,brass)
    }
    f.box(u,.387,railZ+.807,.145,.744,.14,bogie)
    f.box(u,1.074,railZ+.807,.741,.076,.916,boards,0,true)
    cup(f,u-.23,1.151,railZ+.741)
    cup(f,u+.23,1.151,railZ+.862)
  }
}

function freight(m:Fabric,t:Fabric,f:Fabric,x:number){
  const red=paint(0x6a3929),burnt=metal(0x462d24,.232)
  chassis(m,t,f,x,13.122)
  m.box(x,2.909,railZ,13.422,.164,2.919,bogie,0,true)
  m.box(x,.341,railZ,13.2,.048,2.798,sleeper)
  m.box(x,.38,railZ+1.317,13.126,2.53,.109,red)
  m.box(x,2.637,railZ-1.317,13.156,.319,.111,red)
  for(const s of [-1,1]){
    const u=x+4.024*s
    m.box(u,.38,railZ-1.316,5.101,2.53,.112,red)
    m.box(x+s*6.513,.379,railZ,.11,2.53,2.745,red)
    for(let j=-2;j<=2;j++)t.box(u+j*1.229,.389,railZ-1.399,.098,2.553,.095,burnt)
    for(const j of [-1,1]){
      t.rod([u+j*2.457,.546,railZ-1.404],[u+j*.022,2.846,railZ-1.404],.128,burnt)
    }
    for(let j=1;j<=11;j++)f.box(u,.366+j*.201,railZ-1.375,5.121,.023,.021,burnt)
    for(let j=0;j<3;j++){
      const a=x+s*(2.532+1.031*j)
      f.box(a,.399,railZ+.342,.96,.942,1.177,boards)
      for(let k=0;k<4;k++)f.box(a,.476+.235*k,railZ-.257,.939,.033,.023,coupler)
      f.box(a,.47,railZ-.286,.879,.831,.089,sleeper)
    }
    t.box(u,1.069,railZ-1.474,1.697,.526,.057,ivory)
    t.sign(u,1.123,railZ-1.511,1.601,.402,screen(159,.272),pi)
  }
}

function roof(m:Fabric,t:Fabric,f:Fabric){
  const sheet=metal(0xb6c5bd,.356),skylight=light(0xfff6d9,1.093,.84)
  const edge=metal(0x565042,.434)
  for(const s of [-1,1]){
    for(let j=0;j<8;j++){
      const v=(i:number):[number,number]=>[11.953+s*i*.618,7.566-i*.244]
      const [z,y]=v(j),[u,h]=v(j+1)
      const a=-35.572*s,b=35.572*s
      const mat=j<4?skylight:ivory
      m.quad([a,y,z],[a,h,u],[b,h,u],[b,y,z],j<4?milk:sheet,.635,71.144)
      m.quad([a,y-.073,z],[b,y-.073,z],[b,h-.073,u],[a,h-.073,u],mat,71.144,.637)
      t.box(0,y-.163,z,71.154,.113,.114,edge,0,true)
    }
    t.box(0,5.313,11.953+s*4.973,71.47,.351,.174,piping,0,true)
    t.box(0,4.792,11.953+s*4.907,71.47,.116,.124,piping,0,true)
  }
  for(let j=-6;j<=6;j++){
    const x=j*5.884
    truss(t,x,5.453,11.953,4.937,1.95,piping)
    for(const z of [7.215,16.675]){
      if(z>8||Math.abs(x)>25){
        t.cylinder(x,0,z,.223,.469,8,bogie)
        t.cylinder(x,.363,z,.13,4.873,9,piping)
        t.cylinder(x,4.961,z,.205,.427,8,iron)
        f.cylinder(x,.517,z,.165,.1,9,brass)
        f.cylinder(x,4.079,z,.152,.108,9,milk)
        f.cylinder(x,3.959,z,.166,.065,9,piping)
        for(const s of [-1,1]){
          if(Math.abs(j+s)>6)continue
          t.rod([x,3.98,z],[x+s*1.606,4.886,z],.116,piping)
          t.rod([x,4.322,z],[x+s*.451,4.847,z],.073,piping)
        }
      }
    }
    if(j<6){
      for(let i=0;i<10;i++){
        const u=x+i*.5884
        f.rod([u,4.866,16.833],[u+.294,5.349,16.833],.044,piping)
        f.rod([u+.294,5.349,16.833],[u+.5884,4.866,16.833],.044,piping)
      }
      t.box(x+2.942,5.138,11.953,4.114,.122,.16,piping,0,true)
      t.box(x+2.942,5.118,11.953,3.95,.026,.132,amber,0,true)
      for(let i=1;i<4;i++)for(const s of [-1,1]){
        f.rod([x+i*1.471,7.461,11.95],[x+i*1.471,5.52,11.95+s*4.926],.113,milk)
      }
    }
  }
}

export const railPlatform:Draft=(m,t,f)=>{
  // The rail centre lies south of the restored passenger hall.
  m.box(0,-1.997,12.293,76.42,1.984,10.461,grey)
  m.box(0,-.047,12.382,76.437,.059,10.321,tile(0xbdab92,.286))
  t.box(0,.012,17.026,76.434,.009,.249,buff)
  for(let j=0;j<84;j++)t.box(-37.951+j*.913,.013,16.791,.63,.012,.055,ivory)
  m.box(0,-2.17,railZ,92.281,1.266,3.509,stone(0x786b59,.144))
  for(const s of [-1,1]){
    m.box(0,-.819,railZ+s*.503,92.139,.184,.086,bogie)
    t.box(0,-.662,railZ+s*.503,92.139,.044,.118,silver)
  }
  for(let j=-69;j<=69;j++)t.box(j*.658,-.922,railZ,.227,.149,2.187,sleeper)
  roof(m,t,f)
  carriage(m,t,f,4.299)
  freight(m,t,f,-13.333)
  for(const s of [-1,1]){
    hangingSign(t,s*17.645,3.306,11.928,5.444,2.903,156,pi*.5)
    hangingSign(t,s*5.884,3.526,12.082,5.449,2.713,159,pi*.5)
    hangingSign(t,s*29.42,3.157,11.953,5.44,2.433,153,pi*.5)
  }
  for(const x of [-29.117,-24.631,-21.053,-10.094,-3.233,3.642,8.971,17.593,21.764,26.625,30.804]){
    const z=Math.abs(x)<8?9.267:9.061
    table(f,x,.014,z,0,1.333,.782,.739,boards)
    for(const s of [-1,1]){
      chair(f,x+.874*s,.012,z,pi*.5*s,piping)
      cup(f,x+.42*s,.754,z+.092*s)
    }
  }
  for(const u of [-31.966,-23.54,-11.768,0,5.884,17.652,29.42,35.304]){
    t.cylinder(u,.012,15.746,.396,.513,8,paint(0x905237))
    t.tree(u,.393,15.746,2.347,1)
  }
}
