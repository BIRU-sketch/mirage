// Pass to Playwright page.evaluate. Time the main camera pass without
// blocking queries or counting frames that received no WebGL submission.
export async function sampleColor(input){
  const {renderer,scene,budget,optics,daylight}=window.mirage
  const mirror=input.mirror,beams=input.beams,full=input.full,pass=input.pass,object=input.object,ms=beams||full||pass||object||mirror?input.ms:input
  const target=object?scene.getObjectByName(object):null
  if(object&&!target)throw Error('No draw for '+object)
  const {submissions}=budget
  const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const host=beams?daylight:full?optics:renderer,key=beams?'beams':full?'draw':object?'renderBufferDirect':'render',old=host[key]
  const pending=[],times=[],gpu=[]
  if(ext)host[key]=function(...args){
    if(mirror?args[0]!== (mirror==='floor'?window.mirage.polish.scene:window.mirage.lakes.mirror.scene):object?args[4]!==target||!args[0].isPerspectiveCamera:pass?args[0]!==optics[pass]:!beams&&!full&&(args[0]!==scene||!args[1].isPerspectiveCamera))return old.apply(host,args)
    const q=gl.createQuery()
    gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
    try{return old.apply(host,args)}
    finally{gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(q)}
  }
  const read=()=>{
    if(!ext||pending.length===0)return
    const bad=gl.getParameter(ext.GPU_DISJOINT_EXT)
    while(pending.length){
      if(!bad&&!gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE))break
      const q=pending.shift()
      if(!bad)gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
      gl.deleteQuery(q)
    }
  }
  let start,last,serial=submissions.serial
  try{
    await new Promise(resolve=>{
      function step(t){
        if(submissions.serial!==serial){
          serial=submissions.serial
          if(!start)start=t
          if(last)times.push(t-last)
          last=t
          if(pending.length>9)read()
        }
        if(start&&t-start>=ms)resolve()
        else requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
  }finally{host[key]=old}
  for(let i=0;i<40&&pending.length;i++){await new Promise(requestAnimationFrame);read()}
  const avg=a=>+(a.reduce((s,v)=>s+v,0)/a.length).toFixed(2)
  const pct=(a,p)=>+(a.slice().sort((a,b)=>a-b)[Math.floor(a.length*p)]||0).toFixed(2)
  return {width:renderer.domElement.width,frames:times.length,fps:+(1000/avg(times)).toFixed(1),p95:pct(times,.95),gpuSamples:gpu.length,gpu:avg(gpu),gpu50:pct(gpu,.5),gpu90:pct(gpu,.9),calls:budget.calls,tris:budget.triangles}
}
