import * as T from 'three'
import {streets as streetMesh} from '../../src/world/streets.ts'
import {surfaceGeometry} from '../../src/render/geometry.ts'
import {fromCell} from '../../src/world/packets.ts'

// 0 full, 1 old profile, 2 no shoulder transition / drains / seams,
// 3 both reductions, 4–6 use the full materials and a tighter near LOD.
export function stage(world:any){
  const {streets,renderer,drone,scene}=world
  const current=streets.material
  let shader:string=current.fragmentShader
  const l=shader.indexOf('// Loose shoulders')
  const r=shader.indexOf('if(k>=3.){\n      float along=',l)
  if(l<0||r<0)throw Error('Street appearance probe no longer matches source')
  shader=shader.slice(0,l)+`
    if(border<0.){
      if(vNormal.x<.05)discard;
      base=paving*vec3(1.04,1.04,1.13)*(.74+noise*.5);
      if(k==4.&&w>4.2&&border>-1.61&&vNormal.z>2.3){
        float track=step(.46,-border);
        vec3 bike=mix(vec3(.078,.271,.219),vec3(.176,.326,.257),noise);
        base=mix(base,bike*(.52+asphalt.g*1.52),track);
        base=mix(base,vec3(.85,.839,.666),max(edge(border+1.55,.061),edge(border+.52,.054)));
      }
      if(k>=3.||!(setts||loose)){
        float curb=step(-.235,border);
        float stripe=step(.5,fract(v*.61));
        vec3 paint=mix(vec3(.131,.14,.15),vec3(.716,.71,.652),stripe);
        if(k<3.)paint=vec3(.529,.506,.461);
        float gap=edge(abs(fract(v*1.22+.5)-.5),.013);
        base=mix(base,paint*(.72+.6*paving.r-.389*gap),curb);
        relief=-gap*.016*curb;
      }else{
        base*=vec3(.81,.768,.69);
        relief=0.;
      }
      wet*=.39;
    }
    `+shader.slice(r)
  const reduced=new T.ShaderMaterial({vertexShader:current.vertexShader,fragmentShader:shader,
    uniforms:current.uniforms,side:current.side,defines:current.defines})
  const flat=new WeakMap<T.BufferGeometry,{geometry:T.BufferGeometry,ranges:number[]}>()
  const render=renderer.render
  let mode=0
  renderer.render=function(o:T.Object3D,camera:T.Camera){
    if(!mode||o!==scene||camera!==drone.camera)return render.call(this,o,camera)
    const backup:[T.Mesh,T.BufferGeometry,number,number][]=[]
    for(const [id,list] of streets.tiles){
      for(const m of list){
        if(m.material!==current||!m.visible)continue
        const g=m.geometry as T.BufferGeometry
        const {start,count}=g.drawRange
        const ranges=m.userData.ranges
        backup.push([m,g,start,count])
        if(mode===2||mode===3)m.material=reduced
        if(mode===1||mode===3){
          if(!flat.has(g)){
            const {surface,ranges}=streetMesh(streets.network,id,drone.terrain,true)
            const geometry=surfaceGeometry(surface)
            g.addEventListener('dispose',()=>{geometry.dispose();flat.delete(g)})
            flat.set(g,{geometry,ranges})
          }
          const b=flat.get(g)!,t=start===0?0:start===ranges[0]?1:2
          b.geometry.setDrawRange(t===0?0:t===1?b.ranges[0]:b.ranges[0]+b.ranges[1],b.ranges[t])
          m.geometry=b.geometry
        }else if(mode>=4&&start===0){
          const [x,z]=fromCell(id)
          const p=drone.position,dist=Math.hypot(Math.max(0,Math.abs(x+256-p.x)-256),Math.max(0,Math.abs(z+256-p.z)-256),drone.altitude*.82)
          if(dist>[176,99,46][mode-4])g.setDrawRange(ranges[0],ranges[1])
        }
      }
    }
    try{return render.call(this,o,camera)}
    finally{
      for(const [m,g,start,count] of backup){
        m.material=current;m.geometry=g;g.setDrawRange(start,count)
      }
    }
  }
  return (v:number)=>mode=v
}
