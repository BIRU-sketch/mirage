// The capsule, toe placement and landing prediction use one vertical acceleration.
export const gravity=10.28
export const TAU=2*Math.PI
export const clamp=(x:number,a=0,b=1)=>Math.min(Math.max(x,a),b)
export const mix=(a:number,b:number,w:number)=>a+(b-a)*w
export const smooth=(a:number,b:number,x:number)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export const lag=(a:number,b:number,hz:number,dt:number)=>mix(a,b,-Math.expm1(-dt*hz))
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
