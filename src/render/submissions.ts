/**
 * WebGL can accept frames faster than the compositor can consume them.
 * Under pressure that becomes stale flight input and a long eventual
 * pause. A zero-timeout test lets us defer without stalling the JS thread.
 * Never replace this poll with finish() or a spinning wait.
 */
export class Submissions{
  private queued:{sync:WebGLSync,t:number}[]=[]
  private active=true
  private skipped=false
  serial=0
  deferred=0
  retired=0
  age=0
  limit=3
  get pending(){return this.queued.length}
  private gl:WebGL2RenderingContext
  constructor(gl:WebGL2RenderingContext){this.gl=gl}
  clear(){
    for(const item of this.queued)this.gl.deleteSync(item.sync)
    this.queued.length=0
    this.skipped=false
  }
  private disable(){
    this.active=false
    this.clear()
    return true
  }
  ready(now:number){
    if(!this.active||!this.queued.length||this.limit<=0)return true
    const gl=this.gl
    while(this.queued.length){
      const oldest=this.queued[0]
      const status=gl.clientWaitSync(oldest.sync,0,0)
      if(status===gl.WAIT_FAILED)return this.disable()
      if(status===gl.TIMEOUT_EXPIRED){
        // A driver with an unusable sync implementation must not prevent
        // the world from ever drawing. Initial compilation is unmetered.
        if(now-oldest.t>1800&&!gl.isContextLost())return this.disable()
        break
      }
      this.retired++
      this.age=Math.max(0,now-oldest.t)
      gl.deleteSync(oldest.sync)
      this.queued.shift()
    }
    if(this.queued.length<this.limit){
      this.skipped=false
      return true
    }
    // During a run of skipped frames the swap chain can be idle. Prompt
    // the driver to drain outstanding commands once, without blocking.
    if(!this.skipped)gl.flush()
    this.skipped=true
    this.deferred++
    return false
  }
  note(now:number){
    this.serial++
    if(!this.active||this.limit<=0)return
    const sync=this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    if(!sync){this.disable();return}
    this.queued.push({sync,t:now})
  }
}

