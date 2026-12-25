import {signCell} from './signSheet.ts'
import {random} from '../world/movement.ts'

/** Original stained-glass illustration for the museum. Work upright and
 * compensate for the city lettering atlas' 4:1 cells when baking. */
export function museumLight(c:CanvasRenderingContext2D){
  c.save()
  signCell(c,62)
  c.beginPath();c.rect(0,0,512,128);c.clip()
  c.scale(512/64,128/136)
  const swatches=[
    ['#426473','#336276','#619088','#e0a45e','#6b845f','#6fa5af'],
    ['#b66a35','#c0864a','#dca057','#804846','#bd8a60','#7b6355'],
    ['#385969','#913f27','#463a66','#594337','#30476c','#8b7157'],
  ]
  function glass(xy:number[],fill:string,lead=.46){
    c.beginPath()
    for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.closePath();c.fillStyle=fill;c.fill()
    c.strokeStyle='#201d26';c.lineWidth=lead;c.stroke()
  }
  const grid=(i:number,j:number)=>[i*8+(random(372+17*i+j)*4-2),j*10+(random(372+18*i-j)*4-2)]
  for(let i=-1;i<=8;i++)for(let j=-1;j<14;j++){
    const a=grid(i,j),b=grid(i+1,j),d=grid(i,j+1),e=grid(i+1,j+1)
    const row=swatches[j<3?0:j<8?1:2]
    const k=i*31+j
    glass([...a,...b,...d],row[Math.floor(random(k+938)*row.length)])
    glass([...d,...b,...e],row[Math.floor(random(k+978)*row.length)])
  }
  const cx=33,cy=38
  const radial=(a:number,r:number)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)]
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10,b=a+.31415
    const r=i%2?20:29+8*random(i+51)
    glass([...radial(a,7.4),...radial(a+.157,r),...radial(b,7.9)],i%3?'#e1a856':'#f0d790')
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    glass([cx,cy,...radial(a,10),...radial(a+.5236,10)],i%2?'#ffc45f':'#ffc86e',.24)
  }
  glass([0,69,17,52,28,69,38,61,44,72,63,57,64,83,2,87],'#345152')
  glass([0,81,11,71,18,77,33,59,43,75,58,70,64,74,64,95,43,91,4,96],'#635763')
  for(let i=0;i<4;i++){
    const x=5+i*14,h=25+Math.floor(random(20+i)*34),y=114-h
    glass([x,115,x+1,y,x+5,y-4,x+8,y,x+10,114],i%2?'#ba6634':'#d19859')
    glass([x+10,114,x+8,y,x+10,y+2,x+13,114],'#46352b')
    for(let j=y+6;j<111;j+=6){
      glass([x+3,j,x+3,j+2,x+6,j+2,x+6,j],'#292f43')
    }
  }
  for(let i=0;i<6;i++){
    glass([i*12,132,i*12+6,116,i*12+12,132],i%2?'#326c87':'#b5834c')
  }
  c.strokeStyle='#29232b';c.lineWidth=2.2;c.strokeRect(1,1,62,134)
  c.restore()
}

