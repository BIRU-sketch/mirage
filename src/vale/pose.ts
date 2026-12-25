import {Euler,Matrix3,Matrix4,Quaternion,Vector2,Vector3,Vector4} from 'three'
import {Stride,clamp,lag,mix,smooth,wrap,TAU} from './stride.ts'
import {pump} from './running.ts'
import type {Motion,Step} from './stride.ts'

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const axisX=V(1),axisY=V(0,1),axisZ=V(0,0,1)
const pelvis=V(0,1,-.008),lumbar=V(0,1.157,-.006),thorax=V(0,1.382,-.005)
const nape=V(0,1.609,.009),skull=V(0,1.714,.003)
const temp=V(),rotation=new Quaternion(),angles=new Euler()
export const boneCount=49
function at(m:Matrix4,r:Quaternion,origin:Vector3,target:Vector3){
  m.makeRotationFromQuaternion(r)
  m.setPosition(temp.copy(origin).applyQuaternion(r).negate().add(target))
}
function attach(m:Matrix4,parent:Matrix4,pivot:Vector3,pitch=0,yaw=0,bank=0){
  rotation.setFromEuler(angles.set(pitch,yaw,bank,'YXZ'))
  at(m,rotation,pivot,pivot)
  m.premultiply(parent)
}
const joint=(s:number)=>{
  const hip=V(s*.097,1,-.008),knee=V(s*.099,.530,.023),ankle=V(s*.107,.086,-.002)
  const shoulder=V(s*.232,1.541,-.004),elbow=V(s*.277,1.212,-.023),wrist=V(s*.289,.924,.034)
  const dir=(a:Vector3,b:Vector3)=>b.clone().sub(a).normalize()
  // Measured on the relaxed hand after cupping the palm. Units in mm.
  const fingers=[
    [250,796,-2,238,770,-5,225,759,-4],
    [255,796,22,242,755,21,224,741,21],
    [257,796,45,245,747,45,229,731,43],
    [256,796,67,247,754,65,232,739,66],
    [238,832,82,232,813,81,0,0,0],
  ].map(([x,y,z,px,py,pz,dx,dy,dz])=>({
    base:V(s*(x+32),y+32,z).multiplyScalar(.001),
    pip:V(s*(px+32),py+32,pz).multiplyScalar(.001),
    tip:V(s*(dx+32),dy+32,dz).multiplyScalar(.001),
  }))
  return {s,hip,knee,ankle,shoulder,elbow,wrist,fingers,
    toe:V(s*.118,.012,.13),clavicle:V(s*.066,1.556,-.003),
    thigh:dir(hip,knee),shin:dir(knee,ankle),upper:dir(shoulder,elbow),lower:dir(elbow,wrist),
    a:hip.distanceTo(knee),b:knee.distanceTo(ankle),swing:s>0?5:12,leg:s>0?13:17,arm:s>0?5:9,digit:s>0?21:31}
}
type Joints=ReturnType<typeof joint>
const left=joint(1),right=joint(-1)

/** Skeleton expressed as model-space bind-to-pose transforms. Render LODs,
 * footwear contacts, attachments and shadow casters share the same pose. */
export class Performance {
  readonly bones=Array.from({length:49},()=>new Matrix4())
  readonly head=new Matrix3()
  readonly gaze=new Vector2()
  /** Smile, brow, cheek and lid tension, lip pressure. */
  readonly expression=new Vector4(.155,0,.03,0)
  readonly sway=new Vector3()
  readonly folds=new Vector4()
  readonly hem=new Vector4()
  readonly stride=new Stride()
  readonly hip=V()
  readonly eye=V()
  blink=0
  time=0
  exertion=0
  private focus=0
  private lift=0
  private swing=V()
  private lastBlink=0
  private nextBlink=2.78
  private blinkIndex=0
  private gazeClock=0
  private glanceX=0
  private glanceY=0
  private lookIndex=0
  private airSpeed=0
  private carriedY=NaN
  // Critically damped angular response. The shoulder leads the
  // forearm through changes of pace, including short taps of Shift.
  private armAngles=new Float64Array(8).fill(NaN)
  private armRates=new Float64Array(8)
  private bend(i:number,target:number,frequency:number,dt:number){
    const value=this.armAngles[i]
    if(!Number.isFinite(value))return this.armAngles[i]=target
    const offset=value-target,rate=this.armRates[i]
    const fall=Math.exp(-frequency*dt)
    const slope=rate+frequency*offset
    this.armRates[i]=(rate-slope*frequency*dt)*fall
    return this.armAngles[i]=target+(offset+slope*dt)*fall
  }
  reset(){
    this.stride.reset()
    this.carriedY=NaN
    this.armAngles.fill(NaN)
    this.armRates.fill(0)
    this.focus=this.lift=this.airSpeed=0
    this.swing.set(0,0,0)
    this.sway.set(0,0,0)
  }
  private attention(f:Motion,dt:number){
    const t=this.time
    // Independent fixations. Eyes acquire the next target before the neck.
    if(t>this.gazeClock){
      const k=++this.lookIndex
      this.glanceX=.08*Math.sin(k*14.22)+.033*Math.sin(k*6.913)
      this.glanceY=.029*Math.sin(k*16.81)
      this.gazeClock=t+.62+1.77*(.5+.5*Math.cos(k*4.93))
    }
    if(t>this.nextBlink){
      this.lastBlink=t
      this.nextBlink=t+2.3+1.19*(1+Math.sin(++this.blinkIndex*6.97))
      if(this.blinkIndex%9===4)this.nextBlink=t+.34
    }
    const b=t-this.lastBlink
    this.blink=this.lastBlink?smooth(0,.064,b)*smooth(.206,.083,b):0
    const look=clamp(f.focus??0,-1.18,1.18)+this.glanceX
    const angle=clamp(f.elevation??0,-.48,.39)+this.glanceY
    this.focus=lag(this.focus,look*.74,5.9,dt)
    this.lift=lag(this.lift,angle*.73,5.4,dt)
    this.gaze.x=lag(this.gaze.x,clamp(look-this.focus,-.345,.345),33,dt)
    this.gaze.y=lag(this.gaze.y,clamp(angle-this.lift,-.23,.248),31,dt)
  }
  update(f:Motion,dt:number){
    const st=this.stride
    const B=this.bones
    this.time+=dt
    st.update(f,dt)
    this.attention(f,dt)
    const {left:L,right:R,accents:a,move,run,dash,phase,air,tuck,turn,accel,landing,forward,lateral}=st
    const t=this.time
    const c=f.crouch
    const jump=st.leap,free=1-jump.influence
    const climbing=(f.stairs??0)*smooth(.095,.461,st.speed)*(1-air)
    const ascending=(f.riser??0)>0
    const active=move*(1-.53*air)*st.loading
    const weight=active*(1-.4*c)
    const swing=weight*(.34+.66*Math.abs(forward))*mix(2*smooth(-.41,.313,forward)-1,1,st.backward)
    const still=1-active
    this.exertion=lag(this.exertion,move*(.24+.51*run+.25*dash),move>.6?.9:.16,dt)
    this.airSpeed+=dt*(1.5+1.51*this.exertion)
    const breath=Math.sin(this.airSpeed+.122*Math.cos(t*.82))+.12*Math.sin(2*this.airSpeed+.61)
    const breathLift=breath*(.003+.0025*this.exertion)
    const idleWeight=.018*Math.sin(t*.708)+.011*Math.sin(1.09*t+.6)+.006
    // The outer brow follows a new fixation after the eyes. Lift the
    // malar tissue with the half-smile, tighten the lids under exertion.
    const interest=smooth(.016,.093,Math.abs(this.glanceX))
    const smile=.197+.128*Math.sin(t*.813+.224)+.104*Math.sin(1.67*t+.211)
    const e=this.expression
    e.x=lag(e.x,smile*still-.264*this.exertion-.089*c,3.87,dt)
    e.y=lag(e.y,.32*interest+.18*Math.sin(t*1.44)+.47*this.lift-.213*run-.314*landing,6.42,dt)
    e.z=lag(e.z,clamp(.033+.23*e.x+.219*this.exertion+.186*c+.35*landing),5.5,dt)
    e.w=lag(e.w,.184*breath+.31*run+.22*landing,7.26,dt)
    const walking=free*st.walk*(1-air)*(1-smooth(.07,.32,landing))
    const drive=st.drive*st.loading
    const plant=clamp(st.cut*smooth(4.73,.51,st.speed)+.765*st.brake)*(1-air)
    const sideStep=st.sidle*weight*(1-climbing)*free
    const quick=smooth(.89,1.91,st.speed)
    const sideWave=Math.cos(TAU*(phase-.043))
    const belt=mix(a[1],-(.096+.045*dash)*Math.cos(TAU*(phase+.106)),drive)
    const yawHip=(belt*swing*(1+.085*walking)+.052*st.steer+.149*lateral*sideStep+.044*still+.066*st.airLead*tuck)*free+.014*jump.tuck
    const rollHip=(a[2]*weight*.69+still*(.008+idleWeight*.63))*free
    const turnLean=-clamp(turn*.047,-.19,.19)*Math.max(active,.81*plant)
    const leanX=-lateral*active*(.064-.04*st.sidle)+turnLean
    const leanZ=-(.048*st.sidle+.06*st.backward)*active+climbing*(ascending?.163:.056)+.063*active+sideStep*(.062+.126*quick)+walking*(.94*a[20]-.002+.012*Math.sin(TAU*2*phase-.61))+.15*run+.096*dash-.018*drive+.009*accel*drive+.153*st.launch+.267*plant+.61*c+.52*landing+.15*tuck+.012*accel
    const rootPitch=mix(jump.lean*.174,.049*c+.026*run+.035*landing,free)
    const q=new Quaternion().setFromEuler(angles.set(rootPitch,yawHip,rollHip,'YXZ'))
    const stepHeight=f.leap?(f.datum??f.y)-f.y+jump.liftOffset:(L.sole.y+R.sole.y)*.5*(1-air)
    const spread=.5+.5*sideWave*lateral
    const sideHeight=.921-.023*quick-(.025+.015*quick)*spread-.287*c-.011*run-.242*landing+stepHeight
    const flat=mix(.967,.924,active)-.004*run+.006*dash+.019*walking
      +a[0]*weight*(1-.208*run+.166*dash)-.31*c+.077*c*active-.014*active*Math.abs(lateral)-.242*landing-.045*st.brace-.064*tuck+stepHeight
    const bearing=phase<.5?L:R
    const trail=bearing===L?R:L
    // Before each footfall a descent has already shifted weight down.
    // On ascent, accept weight at the low level, then rise over the
    // supporting leg as its knee extends. World Y stays continuous even
    // when the collision capsule changes floors in one tick.
    const base=Math.min(trail.y,bearing.y)
    const end=Math.min(bearing.y,trail.destination)
    const transfer=smooth(.031,.49,bearing.phase)
    const carriage=mix(base,end,transfer)-f.y+.896-.311*c+.009*Math.sin(TAU*2*bearing.phase)
    const lowBack=mix(flat,flat+.011-.019*Math.cos(TAU*phase*2),st.backward*active*(1-c))
    const ordinary=.030-.034*st.launch-.056*c+mix(mix(lowBack,sideHeight,st.sidle*active),carriage,climbing)
    const sprint=.967-(.029-.006*dash)*Math.cos(2*TAU*(phase-.118))+stepHeight-.16*landing
    const naturalHeight=mix(jump.height+stepHeight,mix(ordinary,sprint,drive*(1-air)),free)
    const hip=this.hip.set(idleWeight*still+weight*mix(.026*Math.sin(TAU*phase+.22),a[19]*.79,walking)*(1-run*.41)+.518*run*a[19]+.007*c,
      naturalHeight,-.018-.122*c-.07*landing-.016*run+.01*forward*active)
    hip.z=mix(jump.hips,hip.z-.049*plant-sideStep*(.040+.041*quick),free)
    hip.x*=free
    // Carry weight through the stance leg. The leading knee compresses
    // just after heel strike, then extends as the torso passes over it.
    // Preserve a soft knee through the handoff between supporting legs.
    let ceiling=Infinity,balance=0,support=0
    for(const j of [left,right]){
      const foot=j.s===1?L:R
      const {ankle,phase:p}=foot
      const offset=temp.copy(j.hip).sub(pelvis).applyQuaternion(q)
      const dx=ankle.x-hip.x-offset.x,dz=ankle.z-hip.z-offset.z
      const reach=Math.sqrt(Math.max(0,(j.a+j.b-.001)**2-dx*dx-dz*dz))
      const maxHip=ankle.y-offset.y+reach
      ceiling=Math.min(ceiling,maxHip)
      if(walking>0&&foot.stance&&p<.61){
        const flex=.102+.218*smooth(-.039,.085,p)*smooth(.343,.136,p)+.097*smooth(.396,.523,p)+.494*smooth(.486,.62,p)
        const extension=j.a*j.a+j.b*j.b+2*j.a*j.b*Math.cos(flex)
        const influence=smooth(0,.072,p)*smooth(.572,.491,p)
        balance+=influence*(ankle.y-offset.y+Math.sqrt(Math.max(0,extension-dx*dx-dz*dz)))
        support+=influence
      }
    }
    const strideLength=st.speed/Math.max(.7,st.cycle)
    const reachDrop=.132*clamp(strideLength-1.45,0,.175)*(1-smooth(1.3,4.16,Math.abs(accel)))
    const centre=.978+a[0]*.127-(.0156+reachDrop*.5)*Math.cos(2*TAU*phase)
      -reachDrop*.5+stepHeight-.242*landing-.045*st.brace
    const measured=support>.001?Math.min(1.006+stepHeight,balance/support):centre
    const carried=mix(naturalHeight,mix(centre,measured,.599*smooth(.0,.281,support)),walking)
    // Round the transition onto the reach limit, so the knee never
    // switches abruptly from free bending to full extension.
    const softness=.0084*walking+.034*run*free
    const eased=Math.max(0,softness-Math.abs(carried-ceiling))
    const next=Math.min(carried,ceiling)-eased*eased/(4*softness+.000001)-.106*plant*free
    hip.y=Math.max(naturalHeight-.115-.094*(f.stairs??0),next)
    // A lifted shoe can release the leg-length constraint in one
    // frame. Ease the weight upwards in world space during the stop.
    if((f.stairs??0)>.12&&!f.load&&Number.isFinite(this.carriedY)&&f.grounded&&air<.03&&c<.052){
      hip.y=Math.min(hip.y,this.carriedY-f.y+dt*(.952+.489*st.speed))
    }else if(st.collecting>=0&&free>.999&&Number.isFinite(this.carriedY)&&c<.052&&f.grounded&&air<.03){
      const room=hip.y+f.y-this.carriedY
      if(room>0)hip.y=this.carriedY-f.y+Math.min(.25*dt,room*(1-Math.exp(-18*dt)))
    }
    if(st.returning>0&&f.grounded&&free>.999&&Number.isFinite(this.carriedY)){
      hip.y=Math.min(hip.y,this.carriedY-f.y+dt*(.464+.603*smooth(.134,0,st.returning)))
    }
    if(f.grounded&&free>.999&&Number.isFinite(this.carriedY)&&c<.03&&(f.stairs??0)<.058&&landing<.086){
      const turning=Math.max(Math.abs(st.turn),Math.abs(f.bearing??0))
      if(turning>.178)hip.y=Math.min(hip.y,this.carriedY-f.y+dt*(.71+.22*run))
    }
    this.carriedY=f.y+hip.y
    at(B[0],q,pelvis,hip)
    const yawUpper=.088*jump.tuck+.238*st.steer*free+sideStep*(.158*lateral+.076*sideWave)+(a[3]*swing*(1.14+.13*dash+.176*walking)-.036*still)*free+this.focus*.172
    const rollUpper=(mix(a[4],.92*a[4]+.382*a[21]-.009*Math.sin(TAU*phase),walking)*weight+leanX+still*(-idleWeight*.56+.003))*free
    const pitchUpper=mix(jump.lean,leanZ-.019*still+.005*Math.sin(t*1.32)-breathLift*1.15,free)
    const dy=wrap(yawUpper-yawHip)
    const dz=rollUpper-rollHip
    attach(B[1],B[0],lumbar,(pitchUpper-rootPitch)*.53,dy*.54,dz*.57)
    attach(B[2],B[1],thorax,(pitchUpper-rootPitch)*.47,dy*.46,dz*.43)
    B[2].elements[13]+=breathLift*.66
    const dYaw=this.focus+sideStep*lateral*(.247+.124*quick)+.123*st.steer-yawUpper*(1-.196*walking)+.047*turn
    const dPitch=climbing*(ascending?.049:.214)-this.lift-.84*pitchUpper+.043*run+.042*c+.003*Math.cos(t*1.48)
      +walking*(.026+.009*Math.cos(2*TAU*phase-.3)+.005*Math.sin(t*1.866))
    attach(B[3],B[2],nape,.46*dPitch,.476*dYaw,-.39*rollUpper)
    attach(B[4],B[3],skull,.54*dPitch,.524*dYaw,-.361*rollUpper+.009*Math.cos(t*.97))
    this.head.setFromMatrix4(B[4]).premultiply(new Matrix3().setFromMatrix4(new Matrix4().makeRotationY(f.yaw)))
    this.eye.set(0,1.79,.101).applyMatrix4(B[4])
    for(const j of [left,right]){
      this.leg(j,j.s>0?L:R)
      this.arm(j,c,swing,breathLift,dt)
    }
    this.secondary(f,dt)
  }

  private leg(j:Joints,foot:Step){
    const {s,a,b,leg:i}=j,B=this.bones
    const hip=j.hip.clone().applyMatrix4(B[0])
    const axis=foot.ankle.clone().sub(hip)
    const d=clamp(axis.length(),.14,a+b-.0001)
    axis.normalize()
    const along=(d*d+a*a-b*b)*.5/d
    const offset=Math.sqrt(Math.max(0,a*a-along*along))
    const pole=V(.103*s+Math.sin(foot.twist)*.47,0,1)
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const knee=hip.clone().addScaledVector(axis,along).addScaledVector(pole,offset)
    const ankle=hip.clone().addScaledVector(axis,d)
    rotation.setFromUnitVectors(j.thigh,temp.copy(knee).sub(hip).normalize())
    at(B[i],rotation,j.hip,hip)
    rotation.setFromUnitVectors(j.shin,temp.copy(ankle).sub(knee).normalize())
    at(B[i+1],rotation,j.knee,knee)
    rotation.setFromEuler(angles.set(foot.pitch,foot.twist,foot.roll,'YXZ'))
    at(B[i+2],rotation,j.ankle,ankle)
    attach(B[i+3],B[i+2],j.toe,-foot.toe)
    this.folds.setComponent(s===1?0:1,clamp((offset-.032)*3.12))
  }
  private arm(j:Joints,c:number,swing:number,breath:number,dt:number){
    const B=this.bones
    const {s,arm:i,swing:k}=j
    const st=this.stride
    const {run,dash,tuck,air,accents:a,landing,lateral,airLead}=st
    const move=st.move*st.loading
    // Retarget captured unit directions to the length of the tailored sleeves.
    // Blend vertical flexion separately from the direction of the stride.
    const guided=Math.max(st.backward,st.low)
    const wave=clamp((1+.33*st.low)*Math.abs(swing)*1.12+.334*Math.abs(lateral)*move)
    const idle=1-wave
    const restPitch=-.114-.031*s+.021*Math.cos(1.342*this.time+s*.85)
    // The optical capture's large forearm swing reads as marching in
    // fitted sleeves. Keep its timing and elbow lag, soften the arc.
    const relaxed=1-run
    const strolling=st.walk*st.loading*(1-air)
    const relaxedSwing=strolling*(.042+.009*s+.014*Math.sin(this.time*1.64+s*.833))
    const pitch=mix(restPitch,mix(a[k],.795*a[k]-.036,relaxed*(1-.83*guided)),wave)-relaxedSwing
    const bent=clamp(a[k+2]-a[k],.184,2.31)
    const flex=mix(bent,.084+.509*bent,relaxed*(1-.807*guided))
      +relaxedSwing*1.36+strolling*(.028-.045*s*Math.cos(TAU*st.phase-.28))
    const jump=airLead===s?-1:1
    const reach=dash*.157*Math.sin(st.phase*TAU-1.26)*s
    const target=mix(pitch+reach,.12+tuck*(jump*.82-.081),air)
      +.22*c*(1-.85*st.low)+.225*landing+.22*run*st.accel*.01+.017*st.sidle*move
    const flexion=mix(mix(.376+.047*s+.021*Math.sin(this.time*1.111+s),flex,wave)+.064*run+.29*c*(1-.8*st.low)+.102*st.sidle*move,.536+1.08*tuck,air)
    const frequency=42+6*run+4*dash
    const base=s>0?0:4
    const leap=st.leap,both=leap.influence
    const effort=Math.max(st.launch,st.drive*st.loading)*(1-air)
    const cycle=pump(st.phase,s)
    const carry=st.brake*(1-air)
    const cut=st.cut*(1-.817*effort)*(1-air)
    const side=s*st.steer
    // Finish the arm stroke while the last two steps gather.
    const runoff=pump(st.phase+.236*(1-Math.exp(-Math.max(0,st.collecting)*8.77)),s)
    const stroke=mix(target,-.376+(.791+.182*dash)*cycle,effort)
    const pumpAngle=mix(stroke,-.219+.426*runoff,carry*.91)
    const drive=mix(pumpAngle,-.29+.49*side+.128*cycle,cut)
    const flexAngle=mix(flexion+.436*Math.max(0,st.recover-run),1.543+(.17+.078*dash)*cycle,effort)
    const fold=mix(mix(flexAngle,1.182+.107*runoff,carry),1.168+.211*side,cut)
    const shuffle=st.sidle*move*(1-c*.56)
    const quick=smooth(.89,1.91,st.speed)
    const sweep=Math.sin(TAU*(st.phase-.093))*s
    const sideArm=-.164-.201*quick+.324*sweep+.075*s*lateral
    const pitchArm=mix(drive,sideArm,shuffle)
    const elbowBend=mix(fold,.778+.578*quick-.106*sweep,shuffle)
    const upper=this.bend(base,mix(pitchArm,leap.shoulder+s*(.037+.219*leap.tuck),both),frequency,dt)
    const lower=upper+this.bend(base+1,mix(elbowBend,leap.elbow+s*(.028+.093*leap.tuck),both),frequency*.81,dt)
    const extend=.098*c+.17*landing+.105*move*st.sidle+.24*air+.148*carry+cut*(.182-.076*side)
    const spread=mix(.134+.014*s+.009*Math.cos(.76*this.time+s),clamp(.086+a[k+1]*(.7-.22*relaxed),.122,.382),wave)+extend
    const balance=mix(mix(spread,.171+.056*cycle,effort),.169+.034*quick-.111*sweep,shuffle)
    const abduction=this.bend(base+2,mix(balance,leap.spread-s*.062*leap.tuck,both),frequency*.93,dt)
    const lowerSide=mix(.063-.014*s,clamp(a[k+3]*.72+.031,-.47,.15),wave)+.091*landing
      -strolling*(.053-.073*s*Math.cos(st.phase*TAU-.403))
    const brace=mix(mix(lowerSide,-.192-.201*cycle,effort)-cut*(.134+.191*side),-.196-.105*sweep,shuffle)
    const fore=this.bend(base+3,mix(brace,-.199+.27*leap.spread,both),frequency*.83,dt)
    const lift=breath*.73+.011*run+.009*air+.006*upper
    attach(B[i],B[2],j.clavicle,-.037*upper,-.13*s*upper,lift*5.33*s)
    const shoulder=j.shoulder.clone().applyMatrix4(B[i])
    const dir=(theta:number,phi:number)=>V(s*Math.sin(phi),-Math.cos(theta)*Math.cos(phi),Math.sin(theta)*Math.cos(phi))
    const du=dir(upper,abduction)
    const elbow=shoulder.clone().addScaledVector(du,j.shoulder.distanceTo(j.elbow))
    const df=dir(lower,fore)
    // Maintain knuckle clearance on the inside swing while allowing a
    // leading hand to cross the chest in a sprint.
    const forward=elbow.z+.342*df.z-this.hip.z
    const clear=1-smooth(.041,.605,forward)
    const turning=smooth(.23,2.66,Math.abs(st.turn))
    const clearance=.274+.016*c+.019*run+.081*both+.030*cut+.023*carry+.052*turning+.046*st.sidle+.013*st.launch
    const min=mix(.073,clearance,clear)
    const limit=(min-elbow.x*s)/.294
    const local=df.x*s
    // Round the clearance limit to avoid a sideways kink as the
    // knuckles pass the side seam. Drive the fastest stroke by phase.
    const band=.24
    const edge=Math.max(0,band-Math.abs(local-limit))
    const free=Math.max(limit,local)+edge*edge/(4*band)
    const across=smooth(-.466,.974,pump(st.phase-.066,s))
    const strokeX=(.302+.14*landing+.023*st.launch+.024*cut-.122*across-elbow.x*s)/.294
    const flexing=effort*(1-both)
    df.x=s*mix(free,strokeX,flexing)
    df.normalize()
    const wrist=elbow.clone().addScaledVector(df,j.elbow.distanceTo(j.wrist))
    rotation.setFromUnitVectors(j.upper,du)
    at(B[i+1],rotation,j.shoulder,shoulder)
    rotation.setFromUnitVectors(j.lower,df)
    at(B[i+2],rotation,j.elbow,elbow)
    const drift=idle*.033*Math.cos(this.time*1.583+s)-.057*strolling*s*Math.sin(TAU*st.phase-.413)
    const roll=across*flexing
    attach(B[i+3],B[i+2],j.wrist,.046+drift-.105*run,-s*(.112*idle+.086*run+.046*c+.263*roll),s*(.024*idle-.081*run+.063*roll))
    // Loose grip, the small fingers leading the index into the palm.
    const grip=Math.max(run*move,.64*cut,.576*carry)*(1-.85*both)
    const curl=.086+.186*move+strolling*(.062-.041*s*Math.cos(TAU*st.phase-.27))+.642*grip+.118*dash*(1-both)+.084*c+.121*tuck
    for(let finger=0;finger<5;finger++){
      const {base,pip,tip}=j.fingers[finger]
      const n=j.digit+finger*2
      const thumb=finger===4
      // The thumb opposes the index. Cup the outside of the palm
      // first so the short fifth finger does not flare out in a run.
      const strength=thumb?.651-.341*grip:1-finger*.053-(.091-.021*finger)*grip
      const f=strength*(curl+.022*Math.sin(this.time*1.9+s+finger*.45)+.019*grip*cycle)
      const close=thumb?f*.535:(.036+.019*f)*(finger-1.48)
      const cup=thumb?-.93*f+.144*grip:(1.46-finger)*(.104*grip+.025*move)+(finger===0?.246*grip:0)
      attach(B[n],B[i+3],base,thumb?close-.12*grip:close,s*cup,-s*f)
      attach(B[n+1],B[n],pip,thumb?-.186*f+.18*grip:close*.22,thumb?-s*.519*grip:0,-s*f*(thumb?.88:1.071+.186*grip))
      if(!thumb)attach(B[(s>0?41:45)+finger],B[n+1],tip,0,0,-s*f*.613)
    }
    this.folds.setComponent(s===1?2:3,clamp((lower-upper-.27)*.56))
  }
  private secondary(f:Motion,dt:number){
    const st=this.stride
    const t=this.time
    const wind=(f.wind??.2)*(.67+.24*Math.sin(5.29*t)+.18*Math.cos(7.16*t))
    const gust=wind+.23*st.speed
    const target=temp.set(.002*wind-.00082*st.turn,.0018*gust+.004*st.landing,
      -.0028*gust-.00031*st.accel)
    // Damped springs in local space, substepped to survive a long frame.
    for(let left=Math.min(dt,.11);left>0;left-=1/120){
      const h=Math.min(1/120,left)
      this.swing.addScaledVector(target,h*362).addScaledVector(this.sway,-h*362).multiplyScalar(Math.exp(-22*h))
      this.sway.addScaledVector(this.swing,h)
    }
    this.hem.set(-.034*st.turn+.018*Math.sin(t*5)*wind,
      -.096*gust+.017*Math.sin(st.phase*TAU)*st.move,st.move,f.crouch)
  }
}
