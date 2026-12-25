import {Fabric,type Surface,type XZ,rounded,metal,pane,light,screen,paint,slate,iron,silver} from './fabric.ts'

export const chassis:Surface=[10,0,0,0]
export const stripe:Surface=[11,0,0,0]
export const detail:Surface=[12,0,0,0]
const window=pane(0x172731,1,0),coachWindow=pane(0x20313a,1,1)
const rubber=paint(0x151617),white=metal(0xe8e5de)
const head=light(0xfff4d2,5.3,.11),tail=light(0xff1d0a,2.3,-.042)
const clrBlue=metal(0x1459a3)

function shell(m:Fabric,profile:[number,XZ[]][],finishes:Surface[],roof:Surface){
  for(let i=1;i<profile.length;i++)m.link(profile[i-1][1],profile[i-1][0],profile[i][1],profile[i][0],finishes[i-1],0)
  const [y,r]=profile.at(-1)!
  m.cap(r,y,roof)
  m.cap(profile[0][1],profile[0][0],rubber,true)
}

// At typical focal lengths this body is only a few pixels tall by the
// time it enters the long range batch. Preserve the roof silhouette,
// contrasting window band, wheel positions and both lamp clusters.
export function distant(type:number){
  const m=new Fabric()
  const [l,w,floor,sill,roof,front,back,forward,aft,axle,r]=[
    [4.476,1.872,.16,.881,1.439,1.269,-1.869,.415,-1.111,1.399,.336],
    [4.682,1.966,.22,1.018,1.659,1.329,-2.094,.676,-1.784,1.466,.374],
    [5.122,1.964,.22,1.224,2.194,2.478,-2.477,2.102,-2.408,1.611,.353],
    [11.746,2.51,.286,1.314,3.187,5.787,-5.818,5.606,-5.736,3.54,.511],
    [4.163,1.677,.177,.939,1.464,1.084,-1.302,.653,-.912,1.251,.303],
  ][type]
  const paint=type===2?clrBlue:chassis
  const shoulder=rounded(0,0,l,w,.279,1)
  const panel=rounded((front+back)*.5,0,front-back,w-.034,.157,1)
  const crown=rounded((forward+aft)*.5,0,forward-aft,w-(type>1?.102:.363),.116,1)
  const reveal=type===3?.229:type===2?.162:type===4?.106:.052
  m.link(rounded(0,0,l-.116,w-.093,.202,1),floor,shoulder,sill,paint,0)
  m.cap(shoulder,sill,paint)
  m.link(panel,sill-.012,crown,roof-reveal,window,0)
  if(type>=2)m.link(crown,roof-reveal,crown,roof,type===3?stripe:white,0)
  m.cap(crown,roof-(type<2?reveal:0),type>1?white:chassis)
  for(const k of [-1,1]){
    for(const s of [-1,1]){
      m.sign(s*axle,0,k*(w*.5+.01),r*1.77,r*1.663,rubber,k>0?0:Math.PI)
      m.sign(s*l*.5+s*.017,sill*.691,k*w*.276,.417,.146,s>0?head:tail,s>0?-Math.PI*.5:Math.PI*.5)
    }
    if(type===3)m.sign(0,1.051,w*k*.504,l-.44,.246,stripe,k>0?0:Math.PI)
  }
  return m
}

export function tram(cab:boolean){
  const m=new Fabric()
  const bottom=rounded(0,0,10.25,2.67,.335,2)
  const waist=rounded(0,0,10.65,2.86,.42,2)
  const sill=rounded(0,0,10.61,2.88,.45,2)
  const cornice=rounded(cab?-.35:0,0,cab?9.88:10.48,2.8,.381,2)
  const roof=rounded(cab?-.44:0,0,cab?9.62:10.39,2.54,.39,2)
  shell(m,[[.27,bottom],[.56,waist],[1.21,sill],[2.66,cornice],[3.17,roof]],[chassis,white,coachWindow,chassis],white)
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++)m.box(i*1.72-.1,1.14,1.44*side,.132,1.59,.07,white)
    for(let j=0;j<2;j++){
      const x=j*4.41-2.85
      m.box(x,.41,1.436*side,1.54,2.38,.04,white)
      for(const k of [-.37,.37])m.box(x+k,.73,1.467*side,.63,1.85,.041,window)
    }
    m.box(-.34,.89,1.456*side,9.24,.157,.061,chassis)
    m.box(-2.12,.08,side*.78,2.1,.34,.18,iron)
    if(cab){
      m.box(5.21,.75,side*.861,.27,.21,.502,head)
      m.sign(.17,1.51,1.496*side,1.55,.36,screen(11),side>0?0:Math.PI)
    }
  }
  m.box(0,3.07,0,7.48,.39,1.84,silver)
  m.box(-5.59,.58,0,.659,2.36,2.12,iron)
  if(!cab){
    m.rod([-1.4,3.31,0],[.16,4.11,0],.12,slate)
    m.rod([.16,4.11,0],[-1.03,4.86,0],.112,iron)
    m.box(-1.03,4.86,0,.13,.079,2.36,iron)
  }
  return m
}

