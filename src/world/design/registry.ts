import {Fabric,screen,silver,brass,ivory,stone,timber,metal,light,paint,iron,type XZ} from './fabric.ts'
import {bronze,soft,dark,spot} from './offices.ts'
import {caption,canvas,vitrine,barrier} from './exhibition.ts'
import {chair,table,notebooks} from './joinery.ts'
import {decor,walnut} from './furnishings.ts'

const brassPlate=metal(0xc6984b,.493),felt=paint(0x293935),post=timber(0x915d3a,true)
const marble=decor(13,1.582),oak=timber(0xbe8c59)
const sheet=stone(0xe4d8bd)
const enamel=metal(0xbbccc1,.382),graphite=metal(0x455659,.297)

/** A stylised brass relief, also used on the raised table in the
 * geography room. The artwork can be hung flat or laid horizontally. */
export const africa:XZ[]=[[-1.68,1.023],[-1.414,1.442],[-1.018,1.534],[-.642,1.592],[-.227,1.635],
  [.158,1.437],[.414,1.354],[.449,1.24],[.815,1.372],[1.323,1.321],
  [1.441,1.019],[1.582,.718],[1.749,.409],[1.827,.313],[2.137,.433],[1.991,.099],
  [1.678,-.191],[1.446,-.402],[1.312,-.788],[1.374,-1.088],[1.114,-1.304],[1.137,-1.692],
  [.74,-2.141],[.404,-2.226],[.339,-2.11],[.146,-1.577],[.026,-1.27],[.111,-.942],
  [.021,-.606],[-.324,-.284],[-.243,.009],[-.497,.144],[-.876,.071],[-1.226,-.053],[-1.662,.064],
  [-1.944,.398],[-1.951,.678]]
export function reliefMap(m:Fabric,x:number,y:number,z:number,scale:number,hang=false){
  const k=m.data.length
  const path=africa.map(([u,v]):XZ=>[u,-v])
  m.prism(path,.012,.156,post,brassPlate,true)
  m.edging(path,.164,.016,.036,brass)
  m.prism([[1.762,1.26],[1.953,1.096],[1.905,1.594],[1.738,1.784],[1.682,1.601]],.028,.135,post,brassPlate)
  const routes:XZ[]=[[-1.774,-.486],[-.64,-.241],[.196,.13],[.569,1.908],[1.293,.688],[1.159,-1.281],[.704,-.659],[-1.299,-1.392]]
  for(const [u,v] of routes){
    m.cylinder(u,.171,v,.058,.068,8,iron,soft)
    for(let j=0;j<6;j++){
      const p=(j:number):[number,number,number]=>[u+(1.417-u)*j/6,.216+.161*Math.sin(Math.PI*j/6),v+(-.31-v)*j/6]
      m.rod(p(j),p(j+1),.026,ivory)
    }
  }
  m.cylinder(1.417,.171,-.31,.105,.081,9,felt,light(0x84f3e2,1.212,.791))
  if(hang){
    const v=m.data
    for(let i=k;i<v.length;i+=12){
      const a=v[i+1],b=v[i+2],c=v[i+4],d=v[i+5]
      v[i+1]=-b;v[i+2]=a;v[i+4]=-d;v[i+5]=c
    }
  }
  m.place(x,y,z,0,scale,k)
}

function registry(m:Fabric,x:number,z:number){
  const k=m.data.length
  m.box(0,0,0,10.722,3.167,.311,walnut)
  // Dispatch drawers with brass pulls and paper labels.
  for(let i=-7;i<=7;i++){
    const u=i*.642
    m.box(u,.089,.276,.627,2.179,.405,post)
    for(let j=0;j<8;j++){
      const y=.189+j*.257
      if((i+3*j)%5===0){
        m.box(u,y,.492,.527,.214,.026,dark)
        m.box(u,y,.531,.452,.051+(j%4)*.017,.156,sheet)
        m.box(u-.011,y+.041,.56,.439,.029,.151,ivory)
      }else{
        m.box(u,y,.502,.594,.234,.062,oak)
        m.box(u,y+.087,.543,.176,.094,.031,brassPlate)
        m.box(u,y+.102,.562,.151,.066,.011,sheet)
        m.box(u,y+.036,.543,.217,.024,.074,bronze)
      }
    }
  }
  m.box(0,2.289,.316,10.293,.136,.627,walnut,0,true)
  m.box(0,2.246,.544,9.661,.054,.077,soft,0,true)
  m.sign(0,2.429,.166,2.166,.557,screen(192,.347))
  for(const s of [-1,1]){
    table(m,2.587*s,.024,2.453,0,4.129,1.273,.824,oak)
    chair(m,2.689*s,.029,1.459,0)
    chair(m,1.322*s,.029,1.459,0)
    notebooks(m,s*1.542,.849,2.461,138)
    notebooks(m,s*3.276,.849,2.271,28931)
    m.box(s*2.344,.846,2.276,.551,.084,.421,iron)
    m.box(s*2.344,.903,2.394,.487,.147,.221,graphite)
    m.box(s*2.344,1.011,2.422,.577,.097,.096,iron)
    m.box(s*2.342,1.042,2.399,.324,.215,.017,sheet)
    for(let i=0;i<4;i++)for(let j=-5;j<=5;j++)m.box(s*2.344+j*.037,.931,2.113+i*.041,.031,.02,.03,ivory)
    m.box(s*4.264,.174,2.431,.363,.631,.941,post)
  }
  barrier(m,-4.84,3.716,4.84,3.716)
  m.place(x,0,z,0,1,k)
}
function tabulator(m:Fabric,x:number,z:number){
  const k=m.data.length
  m.box(0,0,0,10.681,3.148,.248,felt)
  m.sign(0,2.316,.161,2.667,.653,screen(193,.566))
  for(let j=-3;j<=3;j++){
    const u=j*1.344
    m.box(u,.023,.811,1.233,.184,.888,graphite)
    m.box(u,.181,.812,1.311,1.785,.933,enamel)
    m.box(u,.974,1.295,1.146,.89,.048,iron)
    for(const s of [-1,1]){
      m.rod([u+s*.287,1.527,1.322],[u+s*.287,1.527,1.374],.494,silver,18,.494,true)
      m.rod([u+s*.287,1.527,1.371],[u+s*.287,1.527,1.407],.168,graphite,8,.168,true)
      for(let n=0;n<5;n++){
        const a=n*Math.PI*.4+.273*j,c=u+s*.287+.164*Math.sin(a),y=1.527+.164*Math.cos(a)
        m.rod([c,y,1.377],[c,y,1.388],.094,iron,8,.094,true)
      }
      m.rod([u+s*.287,1.261,1.354],[u+s*.404,1.076,1.354],.026,sheet)
    }
    m.box(u,.869,1.303,1.165,.082,.076,graphite)
    for(let n=0;n<13;n++)m.box(u+(n-6)*.077,.889,1.356,.024,.023,.022,(n+j)%5===0?soft:brassPlate)
    for(let n=0;n<7;n++)m.box(u,.314+n*.052,1.29,.817,.016,.016,graphite)
    m.box(u,1.943,.858,1.321,.095,.883,graphite,0,true)
  }
  table(m,-1.1,.026,2.789,0,4.12,1.143,.79,enamel)
  for(const s of [-1,1]){
    m.box(-1.1+s*1.018,.813,2.758,.637,.166,.494,graphite)
    m.box(-1.1+s*1.018,.971,2.771,.497,.192,.421,sheet)
    chair(m,-1.1+s*1.018,.025,3.776,Math.PI)
  }
  barrier(m,-4.976,4.756,4.976,4.756)
  m.place(x,0,z,0,1,k)
}
export function exhibitionWing(m:Fabric){
  registry(m,-14.315,-8.614)
  tabulator(m,.005,-8.614)
  m.box(14.101,0,-8.842,10.721,3.067,.148,ivory)
  for(let j=-1;j<=1;j++){
    const x=14.101+j*2.966
    canvas(m,x,.684,-8.772,2.694,1.915,[6,11,4][j+1],0,bronze)
    spot(m,x,2.986,-7.536,.144)
    vitrine(m,x,.019,-5.313,2.446,1.543,1.362,.839,dark,marble,false)
    for(let k=-1;k<=1;k++)notebooks(m,x+k*.528,.896,-5.33,49+j*8+k)
    caption(m,x,.464,-4.523,.643)
  }
  for(let j=0;j<5;j++){
    const x=-15.8+j*7.61
    m.box(x,.873,5.048,4.248,.127,3.623,marble,0,true)
    m.box(x,0,5.048,3.689,.884,3.109,felt)
    if(j===2)reliefMap(m,x,1.003,5.048,.71)
    else for(let k=-2;k<=2;k++)for(let a=-2;a<=2;a++){
      const height=.097+.125*((k*k+7*a*a+3*j)%4)
      m.box(x+a*.54,1.003,5.048+k*.54,.379,height,.379,oak)
      m.box(x+a*.54,1.003+height,5.048+k*.54,.393,.041,.391,brassPlate)
    }
    m.box(x,2.821,5.048,3.567,.147,.741,ivory)
    m.box(x,2.788,5.048,3.254,.067,.596,soft,0,true)
  }
}
