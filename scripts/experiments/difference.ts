// Draw the same instantaneous geometry, jitter and weather to a matching
// offscreen target. Comparing screenshots would also measure moving people.
export function difference(world:any,set:(m:number)=>void,modes:number[]){
  const {renderer,drone,scene,optics,architecture}=world,camera=drone.camera
  const prior=renderer.getRenderTarget()
  const dest=optics.color.clone()
  const {width:w,height:h}=dest
  function render(mode:number){
    set(mode)
    architecture.faces.update(camera,architecture.version)
    renderer.setRenderTarget(dest)
    const start=renderer.info.autoReset?0:renderer.info.render.triangles
    renderer.render(scene,camera)
    const triangles=renderer.info.render.triangles-start
    const data=new Uint8Array(w*h*4)
    renderer.readRenderTargetPixels(dest,0,0,w,h,data)
    return {triangles,data}
  }
  try{
    const base=render(0)
    const errors:any={0:{triangles:base.triangles}}
    for(const key of modes){
      if(errors[key])continue
      const {triangles,data}=render(key)
      let aboveOne=0,above24=0,above64=0,max=0,sum=0,ssd=0
      const nb=Math.ceil(w/32)
      const heat=new Uint32Array(nb*Math.ceil(h/32))
      for(let i=0;i<w*h;i++){
        let peak=0
        for(let channel=0;channel<3;channel++){
          const j=i*4+channel,e=Math.abs(data[j]-base.data[j])
          sum+=e;ssd+=e*e;peak=Math.max(peak,e)
        }
        max=Math.max(max,peak)
        if(peak>1)aboveOne++
        if(peak>24)above24++
        if(peak>64)above64++
        heat[((i%w)>>5)+((i/w)>>5)*nb]+=peak
      }
      const focus=Math.max(...heat),k=heat.indexOf(focus)
      errors[key]={triangles,mean:+(sum/(w*h*3)).toFixed(6),max,aboveOne,above24,above64,
        psnr:ssd?+(10*Math.log10(65025*w*h*3/ssd)).toFixed(2):100,focus:+(focus/1024).toFixed(3),x:k%nb*32,y:h-32-Math.floor(k/nb)*32}
    }
    return {w,h,errors}
  }finally{
    set(0)
    architecture.faces.update(camera,architecture.version)
    renderer.setRenderTarget(prior)
    dest.dispose()
  }
}
