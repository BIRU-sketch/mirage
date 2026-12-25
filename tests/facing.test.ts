import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Fabric,slate} from '../src/world/design/fabric.ts'
import {stadiumBowl} from '../src/world/design/arena.ts'
import {partition,planeStride,selectFaces,packFaces} from '../src/world/facing.ts'
import {CameraFaces} from '../src/render/cameraFaces.ts'
import {surfaceGeometry} from '../src/render/geometry.ts'
import {bounded} from '../src/world/mesh.ts'

test('every removed stadium face points away or lies outside a clip plane, including between view refreshes',()=>{
  const forms=[new Fabric(),new Fabric(),new Fabric()] as const
  stadiumBowl(...forms)
  const cam=new T.PerspectiveCamera(65,16/9,.2,90000)
  const view=new T.Frustum(),m=new T.Matrix4()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const v=new T.Vector3(),u=new T.Vector3(),n=new T.Vector3()
  const update=()=>{
    cam.updateMatrixWorld()
    view.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  }
  let kept=0,hidden=0
  for(const form of forms){
    const g=form.place(-482,150,-3674,.7).packet()
    const {cuts,ids}=partition(g)
    const mask=new Uint8Array(1+cuts.length/planeStride)
    const out=g.indices.slice()
    for(let j=0;j<7;j++){
      cam.position.set(-471+Math.sin(j)*145,151+j**3,-3661+Math.cos(j*.81)*166)
      cam.lookAt(-483,163,-3672)
      update()
      selectFaces(cuts,mask,cam.position,view.planes)
      assert.equal(selectFaces(cuts,mask,cam.position,view.planes),false)
      const count=packFaces(out,g.indices,ids,mask)
      cam.position.addScaledVector(u.set(Math.sin(j*21),.19,Math.cos(j*21)),1.73)
      cam.rotateY(.0156)
      update()
      let k=0
      for(let i=0;i<ids.length;i++){
        if(mask[ids[i]]){
          kept++
          for(let t=0;t<3;t++)assert.equal(g.indices[i*3+t],out[k++])
          continue
        }
        hidden++
        a.fromArray(g.data,12*g.indices[i*3])
        b.fromArray(g.data,12*g.indices[i*3+1])
        c.fromArray(g.data,12*g.indices[i*3+2])
        n.crossVectors(u.subVectors(b,a),v.subVectors(c,a))
        if(n.dot(v.subVectors(cam.position,a))<=0)continue
        assert.ok(view.planes.some(p=>p.distanceToPoint(a)<0&&p.distanceToPoint(b)<0&&p.distanceToPoint(c)<0))
      }
      assert.equal(k,count)
    }
  }
  assert.ok(kept>45000&&hidden>kept*.45)
})

test('camera selection shares vertices but leaves light-facing geometry and moving flags intact',()=>{
  const f=new Fabric()
  f.box(0,0,0,12,19,14,slate)
  f.flag(0,19,0,2.8)
  const chunk=bounded(f.packet()),original=chunk.indices.slice()
  const compass=partition(chunk)
  assert.ok(compass.ids.includes(0))
  const all=new T.Mesh(surfaceGeometry(chunk),new T.ShaderMaterial())
  const faces=new CameraFaces(),front=faces.attach(all,compass)
  const cam=new T.PerspectiveCamera(61,1,.2,1000)
  let before
  for(const sign of [1,-1]){
    cam.position.set(0,11,sign*35)
    cam.lookAt(0,11,0)
    cam.updateMatrixWorld()
    faces.update(cam,1)
    const {geometry:g}=front
    assert.equal(g.attributes.position,all.geometry.attributes.position)
    assert.deepEqual(all.geometry.index!.array,original)
    assert.equal(all.layers.test(cam.layers),false)
    assert.ok(g.drawRange.count>0&&g.drawRange.count<original.length)
    const selected=g.index!.array.slice(0,g.drawRange.count)
    if(before)assert.notDeepEqual(selected,before)
    before=selected
    const version=g.index!.version
    faces.update(cam,1)
    assert.equal(g.index!.version,version)
    for(let i=0;i<compass.ids.length;i++)if(!compass.ids[i])assert.ok(selected.includes(original[i*3]))
  }
})
