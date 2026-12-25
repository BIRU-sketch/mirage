import {Fabric,paint,iron,silver,type Surface} from './fabric.ts'
import {resident} from './people.ts'
import {chassis,stripe} from './vehicles.ts'
import {random} from '../movement.ts'

const tyre=paint(0x27211e),card=paint(0xa67846),label=paint(0xd9c7a7)
const aluminium=paint(0x69767a)
const axle=1.181,radius=.297

/** A goods cart and its operator share a transform. In this rig 6 locks
 * both arms onto the handlebar and 7 rotates the wheel about its axle. */
export function porter(lod:number){
  const near=lod===0
  const m=resident(1,Math.min(1,lod))
  const angle=.557,c=Math.cos(angle),s=Math.sin(angle)
  for(let i=0;i<m.data.length;i+=12){
    const a=m.data,b=Math.abs(a[i+11])
    if(!(b>=3&&b<4||b===5))continue
    const x=a[i],y=a[i+1]-1.396
    const nx=a[i+3],ny=a[i+4]
    a[i]=x*c-y*s
    a[i+1]=x*s+y*c+1.396
    a[i+3]=nx*c-ny*s
    a[i+4]=nx*s+ny*c
    a[i+11]=6
  }
  const frame=new Fabric()
  frame.rod([.389,.926,-.356],[.389,.926,.356],.057,iron,6)
  frame.rod([axle,radius,-.489],[axle,radius,.489],.079,iron)
  for(const k of [-1,1]){
    frame.rod([.389,.926,k*.313],[.907,.412,k*.313],.07,aluminium)
    frame.box(1.22,.311,k*.304,1.076,.071,.064,iron)
  }
  frame.box(1.221,.373,0,1.136,.083,.758,chassis)
  for(let i=0;i<4;i++){
    const x=.946+(i%2)*.541,z=(Math.floor(i/2)-.5)*.363
    const y=.461,h=.285+random(i+93)*.132
    frame.box(x,y,z,.512,h,.347,i===2?stripe:card)
    if(near){
      frame.box(x,y+h,z,.072,.008,.349,label)
      frame.box(x,y+.122,2*z,.192,.112,.012,label)
      frame.box(x,y+.162,2.04*z,.152,.016,.009,tyre)
    }
  }
  frame.box(1.226,.873,-.042,1.01,.269,.514,stripe,.037)
  for(const x of [.926,1.561]){
    frame.box(x,1.141,-.042,.047,.023,.551,tyre)
    for(const k of [-1,1])frame.rod([x,.39,.386*k],[x,1.15,k*.274-.04],.029,tyre)
  }
  const wheels=new Fabric()
  for(const k of [-1,1]){
    const z=k*.422
    wheels.rod([axle,radius,z-.038],[axle,radius,z+.038],2*radius,tyre,near?14:8,2*radius,true)
    wheels.rod([axle,radius,z+k*.039],[axle,radius,z+k*.044],2*radius-.092,aluminium,near?14:8,2*radius-.092,true)
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.25
      wheels.rod([axle-.228*Math.cos(a),radius-.228*Math.sin(a),z+k*.055],
        [axle+.228*Math.cos(a),radius+.228*Math.sin(a),z+k*.055],.023,silver)
    }
  }
  const attach=(part:Fabric,bone:number)=>{
    for(let i=11;i<part.data.length;i+=12)part.data[i]=bone
    m.copy(part,0,0,0)
  }
  attach(frame,6);attach(wheels,7)
  return m
}
