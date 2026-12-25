import {Downwash} from '../world/downwash.ts'
import {shadowUniforms} from './shadows.ts'
import {Matrix4,Vector3,Vector4,type DataTexture,type CubeTexture,type Texture} from 'three'
import {lampLevel,valleyAir} from '../world/day.ts'
import { smooth, wrap } from '../world/geo.ts'
import type {Assets} from '../world/assets.ts'

import {weather,cloudFloor,type Weather} from '../world/weather.ts'
export {weather,type Weather}
export const startingHour=7.81
export class Climate {
  hour=startingHour
  rate=0
  day=315
  elapsed=0
  preset:Weather='broken'
  private cloud=.55
  private humidity=.17
  private wet=0
  private rain=0
  private grey=new Vector3()
  private calendar:Assets['calendar']
  readonly downwash=new Downwash()
  readonly uniforms
  constructor(assets:Assets){
    this.calendar=assets.calendar
    this.uniforms={
      uDownwash:{value:this.downwash.impulses},
      uLocal:{value:null as DataTexture|null},uLampPixels:{value:0},uLampGrid:{value:new Vector3()},uLampLimit:{value:8},
      ...shadowUniforms(),uSoilRange:{value:730},uSoil:{value:assets.soil},uGrass:{value:assets.grass},uCover:{value:assets.cover},
      uFoliage:{value:assets.foliage},uGroveEye:{value:new Vector4(0,0,0,2250)},uPlanting:{value:1},
      uMass:{value:assets.mass},uShelter:{value:.79},uReflection:{value:1},uPaving:{value:assets.paving},uStreetscape:{value:null as DataTexture|null},
      uProbe:{value:null as CubeTexture|null},uProbeOrigin:{value:new Vector4(0,0,0,0)},
      uRoadMatrix:{value:new Matrix4()},uRoadLens:{value:new Vector4()},uPuddle:{value:1},uFlow:{value:0},uFacadePitch:{value:1},
      uRoadDepth:{value:null as Texture|null},uRoadFrame:{value:null as Texture|null},
      uBanks:{value:new Vector3()},uClumps:{value:null as DataTexture|null},uBed:{value:new Vector4()},
      uPatch:{value:new Vector3(-1e6,-1e6,1)},
      uFields:{value:assets.fields},uOrtho:{value:assets.ortho},uRelief:{value:assets.elevation},uRooms:{value:assets.rooms},
      uAloft:{value:0},uCloudLayer:{value:null as Texture|null},uTime:{value:0},uHour:{value:0},uCloudShadow:{value:new Vector4()},uCloud:{value:.5},uHumidity:{value:0},uWet:{value:0},uRain:{value:0},
      uSun:{value:new Vector3()},uDay:{value:1},uNight:{value:0},uLighting:{value:0},uDusk:{value:0},
      uMoon:{value:new Vector3()},uOrbits:{value:new Vector4()},uCelestial:{value:new Vector4()},uLunar:{value:null as DataTexture|null},
      uAir:{value:null as Texture|null},
      uLight:{value:new Vector3()},uAmbient:{value:new Vector3()},
      uHorizon:{value:new Vector3()},uZenith:{value:new Vector3()},uHaze:{value:0},
      uBasin:{value:new Vector3()},uAirLayer:{value:new Vector3()},
      uBeamWindow:{value:new Vector4()},uBeamStrength:{value:0},
    }
    this.update(0,true)
  }
  update(dt:number,snap=false){
    const u=this.uniforms,t=weather[this.preset],k=snap?1:1-Math.exp(-dt*1.5)
    this.elapsed+=dt
    const hour=this.hour+dt*this.rate/3600
    if(hour>=24||hour<0)this.day=wrap(this.day-1+Math.floor(hour/24),365)+1
    this.hour=wrap(hour,24)
    this.cloud+=(t.cloud-this.cloud)*k
    this.humidity+=(t.humidity-this.humidity)*k
    this.wet+=(t.wet-this.wet)*(snap?1:1-Math.exp(-dt*.7))
    this.rain+=(t.rain-this.rain)*k
    u.uCloud.value=this.cloud
    u.uHumidity.value=this.humidity
    u.uWet.value=this.wet
    u.uRain.value=this.rain
    u.uTime.value=this.elapsed
    u.uHour.value=this.hour
    const q=this.calendar.at(this.day,this.hour)
    const sun=u.uSun.value.set(q[0],q[1],q[2]).normalize()
    const moon=u.uMoon.value.set(q[4],q[5],q[6]).normalize()
    const phase=.5-.5*sun.dot(moon)
    u.uOrbits.value.set(q[3],q[7],q[8],q[9])
    u.uCelestial.value.set(q[10],q[11],phase,phase*smooth(-.06,.4,moon.y))
    const h=sun.y, day=smooth(-.14,.22,h), night=1-smooth(-.145,.04,h)
    const slope=1/Math.max(.128,h)
    u.uCloudShadow.value.set(sun.x*slope,sun.z*slope,2.45+1.55*(1-smooth(.13,.62,h)),cloudFloor+330)
    const dusk=smooth(-.17,.04,h)*(1-smooth(.045,.49,h))
    const cover=smooth(.56,1,this.cloud), mist=this.humidity
    u.uDay.value=day
    u.uNight.value=night
    u.uLighting.value=lampLevel(h,cover,this.rain,mist)
    u.uDusk.value=dusk
    u.uLight.value.set(1.48+dusk*.68,1.41-dusk*.38,1.27-dusk*.86).multiplyScalar(
      (1-cover*.92)*(1-mist*.5)*smooth(-.028,.12,h))
    // Golden raking light in the morning. A shorter path through the
    // atmosphere at midday returns the direct beam towards neutral.
    const low=1-smooth(.246,.741,h)
    const clear=(1-cover*.957)*(1-.60*mist)
    const beam=clear*smooth(.008,.201,h)
    const direct=u.uLight.value
    direct.x*=1+beam*(.415+.929*low)
    direct.y*=1+beam*(.348+.406*low)
    direct.z*=1+beam*(.253-.182*low)
    u.uAmbient.value.set(.027+.303*day,.049+.389*day,.084+.529*day)
      .multiplyScalar((1-cover*.15)*(1-.38*night*(1-u.uCelestial.value.w))*(1.-beam*(.421+.233*low)))
    u.uHorizon.value.set(.016+.532*day+dusk*.467,.034+.69*day+dusk*.026,.076+.968*day-dusk*.202)
    u.uZenith.value.set(.003+.023*day+dusk*.018,.009+.117*day-dusk*.013,.027+.36*day-dusk*.107)
    const overcast=.06+day*.65
    u.uZenith.value.lerp(this.grey.set(overcast*.63,overcast*.74,overcast*.88),cover*.9+mist*.08)
    u.uHorizon.value.lerp(this.grey.set(overcast*.9,overcast*.96,overcast),cover*.65+mist*.3)
    // An illustrative suspended layer centred on the lower city.
    // A cool morning inversion disperses as the plateau heats up.
    const layer=valleyAir(this.day,h,this.wet,mist,cover)
    const warmth=clear*layer.warmth
    u.uHaze.value=layer.haze
    u.uAirLayer.value.set(1/layer.scale,layer.molecular,warmth*day)
    const basin=u.uBasin.value.set(.018+.064*day,.022+.127*day,.043+.209*day)
    basin.x+=.118*warmth*day
    basin.y+=.044*warmth*day
    basin.z-=.059*warmth*day
    basin.lerp(this.grey.set(.025+.326*day,.033+.358*day,.04+.366*day),mist*mist*.87)
  }
  get timeLabel(){
    const mins=Math.floor(this.hour*60+.00001)
    return String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0')
  }
}
