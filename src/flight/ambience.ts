import {places,type PlaceSound,type SoundField,type Listener,type Ear} from '../world/listening.ts'

/** Decode on approach. Playback is aligned to the audio clock so leaving
 * and returning to a place never restarts a loop at the same sound. */
class Bed{
  private source?:AudioBufferSourceNode
  private loading=false
  private failed=false
  private last=-1
  private buffer?:AudioBuffer
  private filter:BiquadFilterNode
  private stereo:StereoPannerNode
  private level:GainNode
  private ctx:AudioContext
  readonly name:PlaceSound
  constructor(ctx:AudioContext,output:AudioNode,name:PlaceSound){
    this.ctx=ctx
    this.name=name
    this.filter=ctx.createBiquadFilter()
    this.filter.type='lowpass'
    this.filter.Q.value=-2.6
    this.stereo=ctx.createStereoPanner()
    this.level=ctx.createGain()
    this.level.gain.value=0
    this.filter.connect(this.stereo).connect(this.level).connect(output)
  }
  private async decode(){
    this.loading=true
    try{
      const response=await fetch('/audio/'+this.name+'.ogg')
      if(!response.ok)throw new Error(String(response.status))
      const data=await this.ctx.decodeAudioData(await response.arrayBuffer())
      if(this.ctx.state!=='closed')this.buffer=data
    }catch{
      // Audio is optional. Avoid repeated requests on an unsupported codec.
      this.failed=true
    }finally{this.loading=false}
  }
  update(ear:Ear,audible:boolean,rate:number){
    const {ctx,level}=this,t=ctx.currentTime
    if(!audible||ear.gain<.0018){
      if(this.source){
        if(t-this.last>1.26){
          this.source.stop()
          this.source.disconnect()
          this.source=undefined
          level.gain.value=0
        }else level.gain.setTargetAtTime(0,t,.15)
      }
      if(!this.source&&t-this.last>31)this.buffer=undefined
      return
    }
    this.last=t
    if(!this.buffer){
      if(!this.loading&&!this.failed)void this.decode()
      return
    }
    if(!this.source){
      const source=this.source=ctx.createBufferSource()
      source.buffer=this.buffer
      source.loop=true
      source.playbackRate.value=rate
      source.connect(this.filter)
      source.start(t,(t*rate)%this.buffer.duration)
      this.stereo.pan.value=ear.pan
      this.filter.frequency.value=ear.cutoff
    }
    this.source.playbackRate.setTargetAtTime(rate,t,.8)
    this.filter.frequency.setTargetAtTime(ear.cutoff,t,.23)
    this.stereo.pan.setTargetAtTime(ear.pan,t,.127)
    level.gain.setTargetAtTime(ear.gain,t,.204)
  }
}

export class Ambience{
  private layers:Bed[]
  private field:SoundField
  constructor(ctx:AudioContext,output:AudioNode,field:SoundField,local:AudioNode=output){
    this.field=field
    this.layers=places.map(k=>new Bed(ctx,k==='stage'?local:output,k))
  }
  update(input:Listener,audible:boolean){
    const mix=this.field.sample(input)
    for(const bed of this.layers){
      const rate=bed.name==='tin'?.923+input.rain*.137:
        bed.name==='gefersa'?.951+.129*input.rain:
        bed.name==='akaki'?.968+.081*input.rain:
        bed.name==='arterial'?.934+.083*input.traffic:1
      bed.update(mix[bed.name],audible,rate)
    }
    return mix
  }
}
