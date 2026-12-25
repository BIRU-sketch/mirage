import {circle,rectangle,type Geometry,type Vec,type XZ,type Surface} from '../mesh.ts'
import type {Building} from '../massing.ts'
import {foldedTrim} from './fold.ts'
import {roofPlan} from '../rooftop.ts'
import {Fabric,light,paint,metal,iron,silver,ivory} from './fabric.ts'

// Large forms in the detailed shell are also the silhouette casters.
// The closer, separately culled mesh adds only rails, conduits and vents.
export function roofForms(m:Geometry,b:Building,points:XZ[]){
  const {x,y,z,w,d,h,seed,a}=b
  const c=Math.cos(a),s=Math.sin(a),top=y+h
  if(w>7&&d>5&&points.length<35){
    const trim:Surface=[14,0,seed,.674]
    for(let k=0;k<points.length;k++){
      const [ax,az]=points[k],[bx,bz]=points[(k+1)%points.length]
      const len=Math.hypot(bx-ax,bz-az)
      if(len<.42)continue
      const dx=(bx-ax)*.093/len,dz=(bz-az)*.093/len
      const p:Vec=[ax-dz,top+.43,az+dx],q:Vec=[bx-dz,top+.43,bz+dx]
      const r:Vec=[ax+dz,top+.43,az-dx],t:Vec=[bx+dz,top+.43,bz-dx]
      m.quad([r[0],top-.24,r[2]],r,t,[t[0],top-.24,t[2]],trim,len,.67)
      m.quad([q[0],top-.035,q[2]],q,p,[p[0],top-.035,p[2]],trim,len,.465)
      m.quad(r,p,q,t,trim,len,.186)
    }
  }
  if(b.terrace)return
  for(const u of roofPlan(b)){
    const X=x+c*u.u-s*u.v,Z=z+c*u.v+s*u.u
    if(u.type==='stair'){
      m.box(X,top-.052,Z,u.w,u.h+.052,u.d,[14,1,seed,u.h],a)
      m.box(X,top+u.h-.054,Z,u.w+.235,.183,u.d+.237,[14,0,seed,.18],a,true)
    }else if(u.type==='tank'){
      const ring=circle(X,Z,u.w*.482,u.w*.482,11)
      const plastic:Surface=[15,0,seed,u.h]
      m.walls(ring,top,u.h,plastic)
      m.cap(ring,top+u.h,plastic)
    }else if(u.type==='vent'){
      m.box(X,top,Z,u.w,u.h,u.d,[14,5,seed,u.h],a)
    }else{
      const corners=rectangle(X,Z,u.w,u.d,a)
      const raised=corners.map(([x,z],i):Vec=>[x,top+(i<2?u.h:.223),z])
      const lowers=corners.map(([x,z],i):Vec=>[x,raised[i][1]-.088,z])
      const rail:Surface=[14,0,seed,.12]
      m.quad(raised[0],raised[3],raised[2],raised[1],[14,4,seed,.08],u.w,u.d)
      for(let j=0;j<4;j++){
        const next=(j+1)%4
        m.quad(lowers[j],raised[j],raised[next],lowers[next],rail,j%2?u.d:u.w,.088)
      }
      m.quad(lowers[1],lowers[2],lowers[3],lowers[0],rail,u.w,u.d)
      const support:Surface=[14,6,seed,.4]
      // Two end rails hold the panels clear of standing water.
      for(const side of [-.391,.391]){
        const dz=side*u.d,height=.25+(.5-side)*(u.h-.224)
        m.box(X-dz*s,top,Z+dz*c,u.w*.8,height-.085,.095,support,a)
      }
    }
  }
}

export function roofDetails(m:Fabric,b:Building,seed:number){
  if(b.terrace)return
  const {x,y,z,w,a,pitch}=b
  const c=Math.cos(a),s=Math.sin(a),top=y+b.h
  if(b.roof){
    if(pitch>0){
      // The ridge projects past the footprint. Seal the lower surface of
      // that projection for views from the door, then hang a fascia.
      const zinc=b.roof!==2&&b.kind!==2
      const trim=zinc?metal(seed%3===1?0x62554d:0x938678,.18):paint(seed%2?0xd6cfc0:0x907b63)
      if(b.ring.length)return foldedTrim(m,b,trim)
      const eave=rectangle(x,z,w+.46,b.d+.48,a)
      const [p,q,r,t]=eave.map(([u,v]):Vec=>[u,top-.064,v])
      m.quad(p,q,r,t,zinc?paint(0x846657):paint(0x9e8e79))
      m.walls(eave,top-.128,.131,trim)
      if(w>5.4&&seed%4===1){
        const h=top+pitch-.093
        const length=w-(b.roof===2?.605*b.d:.08)
        m.box(x,h,z,length,.153,.211,trim,a)
      }
    }
    if(!b.ring.length&&w>6&&seed%5===1){
      const X=x-c*w*.23,Z=z-s*w*.23,foot=top+pitch
      m.rod([X,foot-.36,Z],[X,foot+2.3,Z],.084,iron)
      m.rod([X-c*.58,foot+2.19,Z-s*.58],[X+c*.58,foot+2.19,Z+s*.58],.046,silver)
    }
    return
  }
  for(const u of roofPlan(b)){
    const X=x+c*u.u-s*u.v,Z=z+c*u.v+s*u.u
    const y=top+u.h
    if(u.type==='stair'){
      const v=u.d*.5+.016
      const w=Math.min(1.05,u.w*.65),h=Math.min(2.12,u.h*.844)
      m.box(X-s*v,top,Z+c*v,w,h,.115,iron,a)
      m.box(X-s*v,top+.1,Z+c*v,w-.111,h-.16,.132,metal(0x506866,.18),a)
      m.box(X-s*(v+.13)+w*.34*c,top+.95,Z+c*(v+.13)+w*.34*s,.214,.061,.144,silver,a)
      if(seed%3===1&&b.h>10){
        m.rod([X,y,Z],[X,y+4.36,Z],.175,silver,5,.079)
        m.cylinder(X,y+4.36,Z,.096,.19,6,light(0xf73722,3.2))
        m.rod([X-c*.93,y+3.54,Z-s*.93],[X+c*.93,y+3.54,Z+s*.93],.074,silver)
        m.rod([X-c*.83,y+2.08,Z-s*.83],[X-c*.83,y+3.86,Z-s*.83],.158,ivory,6)
      }
    }else if(u.type==='tank'){
      m.cylinder(X,y,Z,.29,.11,8,iron)
      const U=X+u.w*.535*c,V=Z+u.w*.535*s
      m.rod([U,top,V],[U,y+.13,V],.062,silver)
      m.rod([U,y+.124,V],[X,y+.124,Z],.062,silver)
    }else if(u.type==='vent'){
      m.cylinder(X,y,Z,.676,.093,10,metal(0x495455),paint(0x242729))
      for(let j=-3;j<=3;j++){
        const v=j*.17
        m.box(X-v*s,y+.091,Z+v*c,1.21-.029*j*j,.041,.051,silver,a)
      }
    }
  }
}
