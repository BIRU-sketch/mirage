// Lower bound study. Constant pixel shader in 1 / 3 / 5. Removing the
// layer completely in 2 / 4 / 6 can expose what the layer once hid.
import * as T from 'three'
export async function stage(world:any){
  const {city,architecture,scene,drone,renderer}=world
  const flat=new Map()
  const materials=[architecture.material,city.materials.simple,city.materials.outline]
  for(const material of materials){
    const other=new T.ShaderMaterial({
      fragmentShader:'void main(){gl_FragColor=vec4(.12,.15,.19,1.);}',
      vertexShader:material.vertexShader,defines:material.defines,uniforms:material.uniforms,side:material.side,
    })
    flat.set(material,other);flat.set(other,material)
  }
  let mode=0
  const render=renderer.render
  renderer.render=function(obj:any,camera:T.Camera){
    if(mode===0||obj!==scene||camera!==drone.camera)return render.call(this,obj,camera)
    const old:T.Mesh[]=[]
    const material=materials[Math.floor((mode-1)/2)]
    const gone=mode===2||mode===4||mode===6
    function apply(node:T.Object3D){
      const mesh=node as T.Mesh
      if(!mesh.isMesh)return
      if(mode===7&&mesh.userData.early||mode===8&&mesh.userData.early&&mesh.parent?.material===architecture.material){
        mesh.visible=false;old.push(mesh)
      }else if(mesh.material===material){
        old.push(mesh)
        if(gone)mesh.visible=false
        else mesh.material=flat.get(material)
      }
    }
    scene.traverseVisible(apply)
    try{return render.call(this,obj,camera)}
    finally{
      for(const mesh of old){
        if(gone||mode>6)mesh.visible=true
        else mesh.material=material
      }
    }
  }
  return (m:number)=>mode=m
}
