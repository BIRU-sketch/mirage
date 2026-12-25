// Integrate visibility over disjoint distance intervals along a camera
// ray. The screen grid is small. Geometry will interpolate between its
// rays and integrate only as far as the visible point on each ray.
varying vec3 vRay;
uniform highp sampler2DShadow uShadow,uShadowNear;
uniform mat4 uSunMatrix,uNearMatrix;
uniform vec4 uShadowInfo;
uniform int uSamples;
float confidence(vec3 p){
  vec2 edge=abs(p.xy-.5);
  return 1.-smoothstep(.416,.499,max(edge.x,edge.y));
}
float loss(vec3 p,vec3 q,float d){
  float far=1.-texture(uShadow,p);
  float blocked=far*confidence(p);
  if(uShadowInfo.y>0.&&d<196.){
    float near=1.-texture(uShadowNear,q);
    blocked=mix(blocked,near,confidence(q));
  }
  return blocked;
}
void main(){
  vec3 ray=normalize(vRay);
  vec3 origin=(uSunMatrix*vec4(cameraPosition,1.)).xyz;
  vec3 axis=mat3(uSunMatrix)*ray;
  vec3 eye=(uNearMatrix*vec4(cameraPosition,1.)).xyz;
  vec3 fine=mat3(uNearMatrix)*ray;
  float shift=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec4 result=vec4(0.);
  vec4 reach=vec4(46.,116.,297.,767.);
  float begin=0.;
  for(int i=0;i<4;i++){
    int count=uSamples+2*i;
    float stepSize=reach[i]/float(count);
    float total=0.;
    for(int j=0;j<count;j++){
      float t=begin+stepSize*(float(j)+shift);
      total+=loss(origin+axis*t,eye+fine*t,t);
    }
    result[i]=total/float(count);
    shift=fract(shift+.618034);
    begin+=reach[i];
  }
  gl_FragColor=result;
}
