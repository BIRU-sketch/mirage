import assert from 'node:assert/strict'
import test from 'node:test'
import {stride,stepRate,runningRate} from '../src/world/stride.ts'

type Joint=[number,number]
function bone([x,y]:Joint,u:number,v:number,r:number):Joint{
  return [x+u*Math.cos(r)-v*Math.sin(r),y+v*Math.cos(r)+u*Math.sin(r)]
}
for(const gait of [1,2]){
  test('world-space heel and toe lock for '+(gait===1?'walking':'running'),()=>{
    const span=gait===1?.604:.313
    const period=2*Math.PI/(gait===1?stepRate:runningRate)
    const strike=(gait===1?.241:.148)*period-.008
    const a=new Float32Array(8),b=new Float32Array(8)
    let peak=0,error=0
    for(let i=0;i<=1000;i++){
      const t=i/1000
      stride(a,0,t*2*Math.PI,gait)
      stride(b,0,t*2*Math.PI-Math.PI,gait)
      for(let j=0;j<3;j++)assert.ok(Math.abs(a[j]-b[j+4])<.000001)
      assert.ok(Math.abs(a[3]-b[3])<.000001)
      const knee=bone([t*period,.886+a[3]],.014,-.431,a[0])
      const ankle=bone(knee,-.022,-.36,a[0]+a[1])
      const r=a[0]+a[1]+a[2]
      const anchor=r>0?-.078:.159
      const [x,y]=bone(ankle,anchor,-.089,r)
      assert.ok(y>.0054)
      if(t<span)error=Math.max(error,Math.abs(y-.006),Math.abs(x-strike-anchor))
      peak=Math.max(peak,y)
    }
    assert.ok(error<.0005,'sticking contact point, worst drift '+error+' m')
    assert.ok(peak>(gait===1?.07:.29),'swing leg clears ground')
  })
}
test('idle poses stay planted and instance writes are bounded',()=>{
  const a=new Float32Array(20).fill(.31)
  const mark=a[0]
  stride(a,12,3444.62,.08)
  assert.ok(a.slice(0,12).every(x=>x===mark))
  assert.ok(a.slice(12).every(x=>x===0))
})
