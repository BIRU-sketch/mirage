// Bake close-range indirect visibility for Vale's pores, seams and overlapping
// layers. Only compact vertex channels are shipped, not Embree or this baker.
#include <embree4/rtcore.h>
#include <cmath>
#include <algorithm>
#include <cstdint>
#include <cstring>
struct P { float x,y,z;
  P operator+(P b) const { return {x+b.x,y+b.y,z+b.z}; }
  P operator*(float s) const {return {x*s,y*s,z*s};}
  P cross(P b) const {return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
  float dot(P b) const {return x*b.x+y*b.y+z*b.z;}
  P unit() const {return *this*(1.f/sqrtf(std::max(.00000001f,dot(*this))));}
};
extern "C" void shade(P* v,int nv,uint32_t* f,int nf,P* origins,P* normals,int k,int rays,float bias,float radius,float* out){
  RTCDevice device=rtcNewDevice("threads=3");
  RTCScene scene=rtcNewScene(device);
  RTCGeometry geo=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
  auto* vertices=rtcSetNewGeometryBuffer(geo,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(P),nv);
  auto* indices=rtcSetNewGeometryBuffer(geo,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,3*sizeof(uint32_t),nf);
  memcpy(vertices,v,sizeof(P)*nv);
  memcpy(indices,f,3*sizeof(uint32_t)*nf);
  rtcCommitGeometry(geo);rtcAttachGeometry(scene,geo);rtcReleaseGeometry(geo);rtcCommitScene(scene);
  #pragma omp parallel for num_threads(4) schedule(dynamic,96)
  for(int i=0;i<k;i++){
    P n=normals[i].unit();
    P origin=origins[i]+n*bias;
    P e1=n.cross(fabs(n.y)<.87?P{0,1,0}:P{1,0,0}).unit();
    P e2=n.cross(e1);
    float total=0;
    float offset=float((uint32_t(i*2654435761u)>>16))*(6.2831853f/65536.f);
    for(int r=0;r<rays;r++){
      float t=(r+.5f)/rays;
      float phi=offset+r*2.39996323f;
      P ray=n*sqrtf(1.f-t)+(e1*cosf(phi)+e2*sinf(phi))*sqrtf(t);
      RTCRayHit h={};
      h.ray.org_x=origin.x;h.ray.org_y=origin.y;h.ray.org_z=origin.z;
      h.ray.dir_x=ray.x;h.ray.dir_y=ray.y;h.ray.dir_z=ray.z;
      h.ray.tnear=bias*.26;h.ray.tfar=radius;h.ray.mask=~0u;
      h.hit.geomID=RTC_INVALID_GEOMETRY_ID;
      rtcIntersect1(scene,&h);
      float d=h.ray.tfar/radius;
      total+=d*(2.f-d);
    }
    out[i]=total/rays;
  }
  rtcReleaseScene(scene);
  rtcReleaseDevice(device);
}
