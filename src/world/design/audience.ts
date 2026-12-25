import {Fabric,paint,metal,timber,brass,rounded,type Surface} from './fabric.ts'
import {arc} from './radial.ts'
import type {Auditorium} from '../auditorium.ts'

/** One shared prototype for a complete hall. Its back tilts away from
 * the stage. Centre spacing is adjusted by the instance transform. */
export function foldingSeat(hue:number){
  const m=new Fabric()
  const enamel=metal(0x312c2b,.282),wool=paint(hue),trim=timber(0x77492e)
  const body=rounded(0,.227,.524,.131,.047,1)
  m.prism(body,.283,.662,trim,trim,true)
  const u=rounded(0,.161,.483,.133,.057,1)
  m.link(u,.393,u,.892,wool)
  m.link(u,.892,rounded(0,.164,.437,.081,.038,1),.949,wool)
  m.cap(rounded(0,.164,.437,.081,.038,1),.949,wool)
  m.prism(rounded(0,-.081,.503,.453,.066,1),.352,.118,wool,wool,true)
  // One armrest per place. Aisle caps are built in the common frame.
  m.box(-.278,.007,.071,.063,.586,.201,enamel)
  m.box(-.278,.56,-.012,.069,.061,.528,trim,0,true)
  m.box(-.278,.552,-.28,.069,.068,.034,brass)
  m.box(0,.777,.298,.069,.046,.008,brass)
  m.shelter()
  return m
}
export function seatingRails(m:Fabric,{rows,style,hue}:Auditorium){
  for(const {x,y,z,a,n,pitch,radius} of rows){
    const from=m.data.length,w=n*pitch
    if(radius){
      const extent=(w-.162)/(2*radius),count=Math.max(3,Math.ceil(n/3))
      arc(m,y+.338,.535,radius+.229,.069,-a-extent,-a+extent,paint(hue),count)
      arc(m,y+.281,.088,radius-.017,.41,-a-extent,-a+extent,metal(0x292d34),count)
      m.place(x+radius*Math.sin(a),0,z-radius*Math.cos(a),0,1,from)
      continue
    }
    if(style==='velvet'){
      m.box(0,.376,.18,w-.034,.731,.099,paint(hue))
      m.box(0,.326,-.061,w-.019,.121,.512,paint(hue))
      m.box(w*.5-.049,.055,.007,.076,.58,.489,paint(hue))
      m.place(x,y,z,a,1,from)
      continue
    }
    if(style==='dome'){
      m.box(0,.352,.189,w-.05,.727,.091,paint(hue))
      m.box(0,.282,-.02,w-.028,.133,.521,metal(0x1b222a))
      m.box(w*.5-.031,.214,.016,.072,.484,.501,metal(0x363943))
      m.place(x,y,z,a,1,from)
      continue
    }
    if(style==='delegate'){
      m.box(0,.393,.222,w-.159,.501,.047,paint(hue))
      m.box(0,.308,0,w-.125,.103,.401,paint(hue),0,true)
      m.place(x,y,z,a,1,from)
      continue
    }
    if(style==='gate'){
      const chrome=metal(0xb4bcbf,.363)
      m.box(0,.379,.207,w-.111,.477,.047,paint(hue))
      m.box(0,.308,0,w-.022,.058,.442,paint(hue),0,true)
      m.box(0,.228,0,w,.085,.107,chrome,0,true)
      for(let i=0;i<n;i+=4){
        m.box((i+.887)*pitch-w*.5,0,0,.063,.256,.09,chrome)
        m.box((i+.887)*pitch-w*.5,0,0,.109,.055,.437,chrome)
      }
      m.place(x,y,z,a,1,from)
      continue
    }
    // No flight through the seat backs, independent of instance culling.
    m.box(0,.109,.213,w-.036,.775,.085,paint(0x54382b))
    m.box(0,.298,-.03,w-.034,.103,.523,metal(0x352b25,.3),0,true)
    m.box(w*.5-.019,.011,.016,.06,.563,.213,metal(0x36302c))
    m.box(w*.5-.019,.554,0,.073,.069,.492,timber(0x754834))
    m.place(x,y,z,a,1,from)
  }
}

/** Moulded terminal chairs are carried by a steel spine. Keep a separate
 * form from the timber seat and fabric back of the theatre. */
export function gateSeat(hue:number){
  const m=new Fabric()
  const shell=paint(hue),alloy=metal(0x9babb0,.361),dark=metal(0x384041,.324)
  m.box(0,.349,-.037,.521,.107,.474,shell,0,true)
  const back=rounded(0,.208,.516,.097,.032,1)
  m.link(back,.31,rounded(0,.26,.51,.105,.045,1),.889,shell)
  m.cap(rounded(0,.26,.51,.105,.045,1),.889,shell)
  m.box(-.288,.239,.181,.03,.359,.049,alloy)
  m.box(-.288,.579,-.023,.049,.047,.443,dark,0,true)
  m.box(-.288,.367,-.226,.037,.246,.036,alloy)
  m.shelter()
  return m
}

/** Low upholstered conference chair with paired desk arms and a
 * five-point pedestal. One mesh is shared across the two galleries. */
export function conferenceSeat(hue:number){
  const m=new Fabric(),cloth=paint(hue),piping=metal(0x31413f,.211)
  const steel=metal(0x797c7b,.528)
  m.cylinder(0,.092,0,.037,.309,7,steel)
  for(let k=0;k<5;k++){
    const a=k*Math.PI*.4,x=Math.sin(a)*.27,z=Math.cos(a)*.27
    m.rod([0,.14,0],[x,.079,z],.044,steel)
    m.box(x,.006,z,.047,.069,.077,piping,a)
  }
  m.prism(rounded(0,-.021,.517,.479,.077,2),.336,.113,cloth,cloth,true)
  const section=(z:number,w:number)=>rounded(0,z,w,.138,.056,2)
  const lower=section(.172,.481),upper=section(.263,.519)
  m.link(lower,.413,upper,.913,cloth)
  m.link(upper,.913,section(.269,.473),.943,cloth)
  m.cap(section(.269,.473),.943,cloth)
  for(const s of [-1,1]){
    m.box(s*.264,.33,.092,.031,.263,.172,steel)
    m.box(s*.261,.565,.037,.061,.052,.362,piping,0,true)
    m.box(s*.261,.602,.034,.062,.035,.369,cloth)
  }
  m.shelter()
  return m
}

/** The collision rails carry the centre of the seat, back and arm posts.
 * Complete the outline with a faceted cushion and the curved backrest. */
export function chairShell(hue:number,delegate=false){
  const m=new Fabric(),cloth=paint(hue),painted=metal(0x262629,.26)
  const v=delegate?.223:.171
  const outline=rounded(0,v,.514,.134,.044,1)
  m.link(outline,.387,rounded(0,v+.032,.507,.122,.045,1),.925,cloth)
  m.cap(rounded(0,v+.032,.507,.122,.045,1),.925,cloth)
  m.box(0,.352,-.065,.517,.103,.439,cloth,0,true)
  if(delegate){
    m.box(0,.051,0,.073,.324,.078,painted)
    m.box(-.274,.513,-.042,.063,.096,.387,painted)
  }else m.box(0,.301,.257,.489,.628,.062,timber(0x77492e))
  m.shelter()
  return m
}

/** Blue high-backed seats recline toward the planetarium ceiling. */
export function skySeat(hue:number){
  const m=new Fabric(),body=paint(hue),crown=paint(0x477bb0)
  const support=metal(0x303748,.196),piping=paint(0x1d3353)
  m.prism(rounded(0,-.041,.498,.529,.077,2),.369,.117,body,body,true)
  const u=rounded(0,.163,.488,.191,.046,2)
  const v=rounded(0,.329,.497,.166,.047,2)
  m.link(u,.394,v,1.086,body)
  m.link(v,1.086,rounded(0,.357,.416,.119,.048,2),1.221,crown)
  m.cap(rounded(0,.357,.416,.119,.048,2),1.221,crown)
  m.box(0,.991,.254,.385,.163,.087,piping)
  m.box(0,.985,.214,.316,.138,.027,crown)
  m.box(-.264,.011,.01,.067,.624,.474,support)
  m.box(-.264,.609,.014,.081,.083,.603,piping,0,true)
  m.cylinder(-.264,.684,-.19,.049,.014,7,support)
  m.shelter()
  return m
}

/** Full upholstery wraps the backs of the theatre seats at Mazegaja.
 * Preserve the padded crest in both distance bands. */
export function velvetSeat(hue:number,simple=false){
  const m=new Fabric(),cloth=paint(hue),piping=paint(0x38455b),frame=metal(0x262935)
  const lo=rounded(0,.137,.52,.14,.037,1),hi=rounded(0,.234,.508,.157,.044,1)
  m.link(lo,.176,hi,1.067,cloth)
  const crown=rounded(0,.235,.473,.097,.035,1)
  m.link(hi,1.067,crown,1.109,piping)
  m.cap(crown,1.109,cloth)
  if(simple){
    m.box(0,.358,-.043,.494,.113,.466,cloth)
    m.box(-.263,.13,-.012,.076,.523,.508,cloth)
  }else{
    m.prism(rounded(0,-.065,.515,.493,.076,2),.346,.138,cloth,cloth,true)
    m.box(-.268,.047,.041,.074,.497,.445,frame)
    m.prism(rounded(-.268,-.012,.088,.539,.032,1),.508,.139,cloth,piping,true)
    m.box(0,.592,.281,.076,.033,.008,metal(0xb5986a))
    m.box(0,.152,.157,.461,.066,.152,frame)
  }
  m.shelter()
  return m
}

/** Oatmeal upholstery wraps a dark inner panel in Pan-African Hall. */
export function panSeat(hue:number,simple=false){
  const m=new Fabric(),lining=paint(hue),cloth=paint(0xc8b397)
  const arm=timber(0x5b3729),leg=metal(0x50443b)
  const ring=(z:number,w:number,d:number)=>rounded(0,z,w,d,.048,1)
  const base=ring(.146,.529,.171),high=ring(.22,.521,.158)
  m.link(base,.281,high,.992,cloth)
  m.cap(high,.992,cloth)
  m.box(0,.363,.275,.418,.551,.062,lining)
  m.box(0,.359,-.054,.499,.117,.456,cloth)
  m.box(-.276,.089,.011,.064,.471,.347,leg)
  m.box(-.276,.547,-.017,.068,.079,.517,arm)
  if(!simple){
    m.prism(ring(-.074,.485,.458),.392,.09,cloth)
    m.box(0,.911,.301,.094,.04,.022,brass)
    m.prism(ring(.148,.452,.094),.466,.485,cloth)
    m.box(-.276,.601,-.177,.057,.047,.139,metal(0xc4afa3,.37))
  }
  m.shelter()
  return m
}
