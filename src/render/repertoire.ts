import {signCell} from './signSheet.ts'

// Portrait posters share the 512 × 128 landscape slots used for signs.
// Work in the intended poster aspect so circles project as circles again.
type Brush=CanvasRenderingContext2D
const tau=Math.PI*2
const cream='#fff1cf',butter='#ecb650',ink='#241c30'
function poster(c:Brush,i:number,colour:string,accent:string,name:string,line:string){
  c.save()
  signCell(c,i)
  c.beginPath();c.rect(0,0,512,128);c.clip()
  // Turn the print on its side so the long axis gets 512 texels.
  c.translate(512,0)
  c.rotate(Math.PI*.5)
  c.scale(128/152,512/320)
  c.fillStyle=colour
  c.fillRect(0,0,152,320)
  const disk=(x:number,y:number,r:number,fill:string)=>{
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
  }
  const linework=(points:number[][],width:number,colour:string,fill=false)=>{
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.lineWidth=width;c.fillStyle=c.strokeStyle=colour
    if(fill)c.fill()
    else c.stroke()
  }
  c.lineWidth=2;c.strokeStyle=accent;c.strokeRect(6,6,140,308)
  c.fillStyle=cream
  c.font='700 13px Amharic'
  c.fillText('ብሔራዊ ቲያትር',76,26,130)
  for(const x of [24,128])disk(x,26,2.5,accent)
  disk(76,128,58,accent)
  if(i===123){
    // Krar. Six strings over a curved, skin-covered sound box.
    disk(76,170,39,ink);disk(76,170,34,cream)
    disk(76,169,17,colour);disk(76,169,13,ink)
    for(const s of [-1,1]){
      linework([[76+46*s,56],[76+22*s,177]],8,ink)
      linework([[76+45*s,60],[76+24*s,169]],2,butter)
    }
    linework([[17,70],[135,70]],10,ink)
    for(let j=0;j<6;j++){
      const x=(j-2.5)*12
      disk(76+x,65,4,ink)
      linework([[76+x,70],[76+x*.37,188]],1.65,j%2?colour:butter)
    }
    linework([[56,189],[96,189]],6,ink)
  }else if(i===124){
    // Layered ridges around a country road in the highlands.
    for(const [j,fill] of [cream,'#df8360','#a53336',ink].entries()){
      const pts:number[][]=[]
      for(let x=7;x<146;x+=3)pts.push([x,99+25*j+20*Math.sin(.035*x-1.95*j)+Math.sin(.32*x)*3])
      linework(pts.concat([[145,202],[7,202]]),1,fill,true)
    }
    linework([[37,210],[65,188],[90,185],[99,175],[80,163],[95,161],[86,164],[107,175],[91,191],[77,193],[65,210]],1,butter,true)
  }else{
    // A proscenium, curtains, and the halo of a footlight.
    linework([[28,199],[60,91],[96,102],[134,199]],2,cream,true)
    for(const x of [15,137]){
      c.save();c.translate(x,0);if(x>76)c.scale(-1,1)
      for(let k=0;k<5;k++)linework([[k*8,49],[k*7,100],[k*3,146],[k*5,207]],10,k%2?'#933841':'#5d2140')
      c.restore()
    }
    disk(78,116,12,ink)
    linework([[67,136],[77,124],[89,137],[98,170],[107,196],[53,196],[74,154]],1,ink,true)
    linework([[49,121],[67,137],[92,141],[103,113]],6,ink)
    linework([[64,169],[90,160],[97,173],[60,180]],1,colour,true)
    linework([[56,185],[98,178]],3,butter)
  }
  c.fillStyle=cream
  c.font='800 32px Amharic'
  c.fillText(name,76,238,132)
  c.font='800 13px Manrope'
  c.fillText(line.toUpperCase(),76,263,124)
  c.fillStyle=accent;c.fillRect(22,278,108,2)
  c.fillStyle=cream;c.font='800 12px Manrope'
  c.fillText('ADDIS   /   2057',76,296)
  c.restore()
}

export function repertoire(c:Brush){
  poster(c,123,'#481827','#d78a39','ክራር','Krar • in concert')
  poster(c,124,'#123844','#eaa740','መንገድ','The road')
  poster(c,125,'#271939','#ed7957','ጥላ','Shadow')
  for(const [i,title] of ['የኢትዮጵያ ብሔራዊ ቲያትር','ETHIOPIAN NATIONAL THEATRE'].entries()){
    const id=i+121
    c.save()
    signCell(c,id)
    c.fillStyle='#403e39';c.fillRect(0,0,512,128)
    c.scale(1,3.34);c.fillStyle='#ffefd2';c.font=i?'800 30px Manrope':'700 31px Amharic'
    c.translate(256,20)
    c.scale(498/c.measureText(title).width,1);c.fillText(title,0,0)
    c.restore()
  }
}
