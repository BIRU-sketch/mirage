// Orthographic canopy captures for the middle distances. Rasterize actual
// tree windings against a depth buffer at 3×3 samples, retaining leaf alpha,
// baked sky access and local normals. Runs offline, without requiring a GPU.
import {specimen} from '../../src/world/design/canopy.ts'
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'

const out=process.env.OUT||'public/art'
mkdirSync(out,{recursive:true})
const tile=128,scale=3,side=tile*scale,views=8
const width=tile*views,height=tile*16
const color=Buffer.alloc(width*height*4)
const form=Buffer.alloc(width*height)
// Empty pixels encode a neutral depth and an upward lobe for filtering.
for(let j=0;j<form.length;j+=4){form[j]=form[j+2]=form[j+3]=128;form[j+1]=186}
const depth=new Float32Array(side*side)
const attribute=new Float32Array(side*side*6)
function bitmap(name){
  const path='public/art/'+name+'.webp'
  const [w,h]=execFileSync('magick',['identify','-format','%w %h',path]).toString().split(' ').map(Number)
  const bytes=execFileSync('magick',[path,'-depth','8','RGBA:-'],{maxBuffer:4*w*h+4096})
  return {w,h,bytes}
}
const leaf=bitmap('sprays'),wood=bitmap('cortex')
function draw(mesh,kind,angle,lift){
  const {data:p,indices}=mesh
  const col=angle*Math.PI*.25,elev=lift*Math.PI/6
  const c=Math.cos(col),s=Math.sin(col),cy=Math.cos(elev),sy=Math.sin(elev)
  const span=kind===0||kind===3?.759:1.154,vertical=lift===3?span:1.32
  const projection=new Float32Array(p.length/4)
  depth.fill(-1e9)
  for(let j=0;j<p.length;j+=12){
    const x=p[j],y=p[j+1]-.5,z=p[j+2],k=j/4
    const axial=s*x+c*z
    projection[k]=(.5+(c*x-s*z)/span)*side-.5
    projection[k+1]=(.5-(y*cy-axial*sy)/vertical)*side-.5
    projection[k+2]=axial*cy+y*sy
  }
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3
    const x=projection[a],y=projection[a+1]
    const u=projection[b]-x,v=projection[b+1]-y,r=projection[c]-x,t=projection[c+1]-y
    const area=u*t-v*r
    if(Math.abs(area)<.0001)continue
    const x0=Math.max(0,Math.ceil(x+Math.min(0,u,r)))
    const y0=Math.max(0,Math.ceil(y+Math.min(0,v,t)))
    const x1=Math.min(side-1,Math.floor(x+Math.max(0,u,r)))
    const y1=Math.min(side-1,Math.floor(y+Math.max(0,v,t)))
    const ia=a*4,ib=b*4,ic=c*4,spray=p[ia+8]>0
    const texture=spray?leaf:wood,index=spray?p[ia+8]-1:kind
    const {w,h,bytes}=texture
    const left=.5*(index%2),top=.5*Math.floor(index/2)
    for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
      const wb=((tx-x)*t-(ty-y)*r)/area,wc=((ty-y)*u-(tx-x)*v)/area
      const wa=1-wb-wc
      if(Math.min(wa,wb,wc)<-1e-6)continue
      const z=wa*projection[a+2]+wb*projection[b+2]+wc*projection[c+2]
      const dest=ty*side+tx
      if(z<=depth[dest])continue
      const s=wa*p[ia+6]+wb*p[ib+6]+wc*p[ic+6]
      const t0=wa*p[ia+7]+wb*p[ib+7]+wc*p[ic+7]
      const ax=left+(spray?.0025+.495*s:.009+.482*(s-Math.floor(s)))
      const az=top+(spray?.0025+.495*t0:.009+.482*(t0-Math.floor(t0)))
      const q=(Math.floor(az*h)*w+Math.floor(ax*w))*4
      const pale=Math.min(bytes[q],bytes[q+1],bytes[q+2])
      if(spray&&(bytes[q+3]<148||pale>181))continue
      const daylight=wa*p[ia+11]+wb*p[ib+11]+wc*p[ic+11]
      const weight=spray?daylight*.835*(1-.55*Math.min(1,Math.max(0,pale-120)/62)):daylight*.77
      const i=dest*6
      depth[dest]=z
      attribute[i]=bytes[q]*weight*(spray&&index===0?.838:1)
      attribute[i+1]=bytes[q+1]*weight*(spray&&index===0?.929:1)
      attribute[i+2]=bytes[q+2]*weight*(spray&&index===0?.822:1)
      for(let k=3;k<6;k++)attribute[i+k]=wa*p[ia+k]+wb*p[ib+k]+wc*p[ic+k]
    }
  }
  const clamp=x=>Math.max(0,Math.min(255,Math.round(x)))
  // Mipmapping straight alpha causes backdrops to bleed into treetops.
  // Filter premultiplied albedo with a slight coverage boost for twigs.
  for(let j=0;j<tile;j++)for(let i=0;i<tile;i++){
    let r=0,g=0,b=0,count=0
    for(let v=0;v<scale;v++)for(let u=0;u<scale;u++){
      const k=(j*scale+v)*side+i*scale+u
      if(depth[k]<-1)continue
      // A small, view-local horizon integral: twigs behind other pads
      // receive less skylight. All test directions stay in this capture.
      let occ=0
      for(let a=3;a<=39;a*=3){
        const start=depth[k]+a*.00044,gain=side*.58/a
        const row=a*side
        if(k%side>=a)occ+=Math.min(1,Math.max(0,(depth[k-a]-start)*gain))
        if(k%side+a<side)occ+=Math.min(1,Math.max(0,(depth[k+a]-start)*gain))
        if(k>=row)occ+=Math.min(1,Math.max(0,(depth[k-row]-start)*gain))
        if(k+row<depth.length)occ+=Math.min(1,Math.max(0,(depth[k+row]-start)*gain))
      }
      const shade=Math.max(.49,1.065-.077*occ)
      r+=attribute[k*6]*shade;g+=attribute[k*6+1]*shade;b+=attribute[k*6+2]*shade;count++
    }
    if(!count)continue
    const coverage=Math.min(1,count*1.08/(scale*scale))
    const q=4*((tile*(kind*4+lift)+j)*width+tile*angle+i)
    color[q]=clamp(r*coverage/count)
    color[q+1]=clamp(g*coverage/count)
    color[q+2]=clamp(b*coverage/count)
    color[q+3]=clamp(coverage*255)
  }
  // Average a wider support for normals. Magnitude represents directional
  // agreement, so opposing directions revert to ambient illumination.
  for(let j=0;j<tile;j+=2)for(let i=0;i<tile;i+=2){
    let x=0,y=0,z=0,d=0,count=0
    for(let v=0;v<2*scale;v++)for(let u=0;u<2*scale;u++){
      const k=(j*scale+v)*side+i*scale+u
      if(depth[k]<-1)continue
      d+=depth[k];x+=attribute[k*6+3];y+=attribute[k*6+4];z+=attribute[k*6+5];count++
    }
    if(!count)continue
    const q=(tile*(kind*4+lift)+j)*width+2*(tile*angle+i)
    const f=Math.max(.54*count,Math.sqrt(x*x+y*y+z*z))
    form[q]=clamp(127.5+126*x/f)
    form[q+1]=clamp(127.5+126*y/f)
    form[q+2]=clamp(127.5+126*z/f)
    form[q+3]=clamp(128+190*d/count)
  }
}

for(let k=0;k<4;k++){
  const mesh=specimen(k,true)
  for(let l=0;l<4;l++)for(let a=0;a<views;a++)draw(mesh,k,a,l)
  console.log(k,mesh.indices.length/3,'triangles ×',views*4,'views')
}
function write(data,w,h,name,quality){
  execFileSync('magick',['-size',w+'x'+h,'-depth','8','RGBA:-','-quality',String(quality),
    '-define','webp:exact=true','-define','webp:method=4',out+'/'+name+'.webp'],{input:data})
}
write(color,width,height,'woodcuts',93)
write(form,width/2,height/2,'leaf-vectors',100)
