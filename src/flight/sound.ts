import {Ambience} from './ambience.ts'
import type {SoundField} from '../world/listening.ts'
import type {Settings} from './settings.ts'
import type {Drone} from './drone.ts'
import type {Climate} from '../render/climate.ts'
import type {Traffic} from '../render/traffic.ts'
import {clamp,radians,smooth} from '../world/geo.ts'
import {random} from '../world/movement.ts'

const ramp=(p:AudioParam,value:number,t:number,lag=.26)=>p.setTargetAtTime(value,t,lag)
type Voice={gain:GainNode,osc:OscillatorNode}

/** Recorded ambience and synthesized sources share one private audio graph.
 * The first trusted gesture unlocks the
 * device, so background tabs and a fresh load remain silent. */
export class Soundscape{
  private mix?:Mix
  private cooldown=0
  constructor(private settings:Settings,field:SoundField){
    const start=(event:Event)=>{
      if(!event.isTrusted||!settings.ambience||!settings.volume||!window.AudioContext)return
      try{
        this.mix??=new Mix(field)
        const ctx=this.mix.ctx
        if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
      }catch{/* Audio output is optional. */}
    }
    window.addEventListener('keydown',start)
    window.addEventListener('pointerdown',start)
    window.addEventListener('pointerup',start)
    document.addEventListener('visibilitychange',()=>{
      if(!this.mix)return
      if(document.hidden)void this.mix.ctx.suspend().catch(()=>{})
      else if(this.settings.ambience)void this.mix.ctx.resume().catch(()=>{})
    })
    window.addEventListener('pagehide',()=>{void this.mix?.ctx.close().catch(()=>{})})
  }
  update(dt:number,drone:Drone,climate:Climate,traffic:Traffic,screen:string){
    this.cooldown-=dt
    if(!this.mix||this.cooldown>0)return
    this.cooldown=.094
    const volume=this.settings.ambience?this.settings.volume:0
    this.mix.update(drone,climate,traffic,volume,screen)
  }
}

class Mix {
  readonly ctx=new AudioContext({latencyHint:'playback'})
  private master=this.ctx.createGain()
  private local=this.ctx.createGain()
  private ambience:Ambience
  private movement=this.ctx.createStereoPanner()
  private overhead=this.ctx.createStereoPanner()
  private noise:AudioBuffer
  private air:GainNode
  private city:GainNode
  private rain:GainNode
  private tyres:GainNode
  private whirr:Voice[]
  private engine:Voice
  private train:Voice
  private lift:Voice[]
  private wash:GainNode
  private nextEvent=2.1
  private event=903
  private cabin=false
  private walls=this.ctx.createBiquadFilter()
  constructor(field:SoundField){
    const ctx=this.ctx
    this.local.gain.value=0
    this.local.connect(ctx.destination)
    this.ambience=new Ambience(ctx,this.master,field,this.local)
    this.master.gain.value=0
    this.walls.type='lowpass'
    this.walls.Q.value=-.85
    this.walls.frequency.value=19600
    this.master.connect(this.walls).connect(ctx.destination)
    this.movement.connect(this.master)
    this.overhead.connect(this.master)
    this.noise=ctx.createBuffer(2,Math.round(ctx.sampleRate*4.9),ctx.sampleRate)
    for(let i=0;i<2;i++){
      const channel=this.noise.getChannelData(i)
      for(let j=0;j<channel.length;j++)channel[j]=random(j*2+i)*2-1
    }
    this.air=this.bed(313,1.09,.64)
    this.city=this.bed(134,.83,.84)
    this.rain=this.bed(3150,1.21,1.06)
    this.tyres=this.bed(1024,.77,1.13,this.movement)
    this.whirr=[this.tone(79),this.tone(161),this.tone(163)]
    this.engine=this.tone(77,this.movement)
    this.train=this.tone(282)
    this.lift=[61,122,184,247].map(hz=>this.tone(hz,this.overhead))
    this.wash=this.bed(567,.85,1.23,this.overhead)
  }
  private bed(frequency:number,q:number,rate:number,output:AudioNode=this.master){
    const ctx=this.ctx,source=ctx.createBufferSource()
    source.buffer=this.noise;source.loop=true;source.playbackRate.value=rate
    const filter=ctx.createBiquadFilter()
    filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q
    const gain=ctx.createGain()
    gain.gain.value=0
    source.connect(filter).connect(gain).connect(output)
    source.start(0,random(frequency)*4)
    return gain
  }
  private tone(freq:number,output:AudioNode=this.master):Voice{
    const osc=this.ctx.createOscillator(),gain=this.ctx.createGain()
    gain.gain.value=0
    osc.frequency.value=freq
    osc.type='sine'
    osc.connect(gain).connect(output)
    osc.start()
    return {gain,osc}
  }
  private note(start:number,duration:number,pitch:number,to:number,strength:number,pan:number){
    const ctx=this.ctx
    const osc=ctx.createOscillator(),gain=ctx.createGain(),place=ctx.createStereoPanner()
    osc.frequency.setValueAtTime(pitch,start)
    osc.frequency.exponentialRampToValueAtTime(to,start+duration*.83)
    gain.gain.setValueAtTime(0,start)
    gain.gain.linearRampToValueAtTime(strength,start+.025)
    gain.gain.exponentialRampToValueAtTime(.00004,start+duration)
    place.pan.value=pan
    osc.connect(gain).connect(place).connect(this.master)
    osc.start(start);osc.stop(start+duration+.01)
  }
  update(drone:Drone,climate:Climate,traffic:Traffic,volume:number,screen:string){
    const t=this.ctx.currentTime,h=drone.altitude,speed=drone.speed
    const k=clamp(speed/115,0,1)
    const quiet=screen==='map'?0:screen==='flight'?1:.36
    const room=!!drone.interior
    ramp(this.local.gain,volume*quiet*(drone.riding?.29:.889),t,.126)
    ramp(this.master.gain,volume*quiet*(room?.356:.74),t,.083)
    ramp(this.walls.frequency,room?(drone.riding?917:1950):19600,t,.136)
    if(this.cabin&&!drone.riding&&room){
      this.note(t,.74,786,786,.093,0)
      this.note(t+.131,.83,988,988,.054,0)
    }
    this.cabin=drone.riding
    const altitude=smooth(0,3500,h)
    const rain=climate.uniforms.uRain.value*(1-smooth(1320,2320,drone.position.y))
    const night=climate.uniforms.uNight.value
    const air=.65+.13*Math.sin(t*1.45)+.12*Math.sin(t*2.6)
    const density=Math.min(1,Math.sqrt(traffic.presence*.0018))
    const near=Math.exp(-h*.006)
    const beds=this.ambience.update({x:drone.position.x,z:drone.position.z,height:h,heading:drone.heading,
      hour:climate.hour,rain,night,traffic:density},volume*quiet>0)
    ramp(this.air.gain,(.099+.32*k+.14*altitude)*air,t)
    ramp(this.city.gain,(.104+.168*density)*(.23+.77*near)*(1-.66*beds.gums.gain)*(1-night*.54)*(1-altitude),t)
    ramp(this.rain.gain,rain*(.104-.036*beds.tin.gain),t)
    this.whirr.forEach(({gain,osc},i)=>{
      const f=(i===0?77:i===1?156:159)*(1+.32*k+.04*clamp(drone.velocity.y/22,-1,1))
      ramp(osc.frequency,f+Math.sin(t*(i+.65))*.78,t,.12)
      ramp(gain.gain,(i?.0035:.0105)*(.59+k),t,.17)
    })
    const vehicle=traffic.closest
    const level=1/(1+vehicle.range*.082)
    const omega=drone.heading*radians
    const pan=((vehicle.x-drone.position.x)*Math.cos(omega)+(vehicle.z-drone.position.z)*Math.sin(omega))/Math.max(1,vehicle.range)
    ramp(this.movement.pan,clamp(pan,-1,1),t,.106)
    ramp(this.tyres.gain,level*.23,t,.126)
    ramp(this.engine.gain.gain,level*.046,t,.11)
    ramp(this.engine.osc.frequency,vehicle.motor+4*Math.sin(t),t,.34)
    ramp(this.train.gain.gain,.021*Math.exp(-traffic.railRange*.028),t)
    ramp(this.train.osc.frequency,219+36*Math.sin(t*.67),t)
    // Detuned harmonics and broadband rotor wash. Pitch follows motor
    // load and the projected relative velocity, including the listener.
    const jet=traffic.kinf.closest
    const x=jet.x-drone.position.x,z=jet.z-drone.position.z,range=Math.max(jet.range,1)
    const listen=(x*drone.velocity.x+z*drone.velocity.z+(jet.y-drone.position.y)*drone.velocity.y)/range
    const doppler=338/(338-clamp(jet.closing+listen,-79,79))
    const levelAir=(.17+.83*jet.load)*(1-smooth(153,260,range))/(1+range*.064)
    ramp(this.overhead.pan,clamp((x*Math.cos(omega)+z*Math.sin(omega))/range,-1,1),t,.079)
    ramp(this.wash.gain,levelAir*.39,t,.126)
    this.lift.forEach(({gain,osc},i)=>{
      const motor=(54+jet.load*43)*(i+1)+Math.sin(t*(1.81+i))*.8+i*.57
      ramp(osc.frequency,motor*doppler,t,.137)
      ramp(gain.gain,.082*levelAir/(1+i*.69),t,.123)
    })
    if(t<this.nextEvent||screen!=='flight')return
    const id=this.event++,amount=near*(1-.94*night)*(1-rain)
    const bearing=random(id)*1.7-.85
    if(density>.47&&random(id+123)<.55&&beds.merkato.gain<.27){
      // Muted paired horn harmonics, with a short reflected tail.
      const hz=325+66*random(id+17)
      for(const f of [1,1.258,2]){
        this.note(t,.83,hz*f,hz*f*.989,.024*amount/f,bearing)
        this.note(t+.157,.71,hz*f,hz*f*.981,.0058*amount/f,-bearing)
      }
    }else if(beds.gums.gain<.04&&beds.merkato.gain<.04&&night<.24){
      for(let i=0;i<3;i++){
        const base=1550+random(id+i+91)*550
        this.note(t+.215*i,.17,base,base*(i===1?.732:1.336),.013*amount,bearing)
      }
    }
    this.nextEvent=t+4+random(id+826)*10.8
  }
}
