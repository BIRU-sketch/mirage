import * as T from 'three'

const common=`varying vec2 vUv;`
const vertexShader=common+`
  void main(){gl_Position=vec4(position.xy,0.,1.);vUv=position.xy*.5+.5;}`

/** Infinite sweep, studio floor and lights are in camera-relative units.
 * The subjects, orbit and camera lens remain fully three-dimensional. */
export function stage(){
  const uniforms={
    aspect:{value:1},paper:{value:new T.Vector3()},light:{value:new T.Vector3()},
    left:{value:new T.Vector3()},right:{value:new T.Vector3()},strength:{value:1},
    ground:{value:new T.Vector3()},scale:{value:1},view:{value:0},angle:{value:0},
  }
  const fragmentShader=common+`
    uniform float aspect,angle,view,scale;
    uniform vec3 paper,light,ground,left,right;
    uniform float strength;
    float falloff(vec2 p){return exp(-dot(p,p));}
    float noise(vec2 a){return fract(52.982*fract(dot(a,vec2(.06711,.00583))));}
    void main(){
      vec2 p=(vUv-.5)*vec2(aspect,1.);
      float spot=falloff((p-vec2(-.136,.043))*vec2(1.64,1.113));
      spot+=.39*falloff((p-vec2(.27,-.034))*vec2(3.31,2.5));
      vec3 c=paper+light*(.086+.897*spot);
      float rim=1.-smoothstep(.15,1.22,length((vUv-.5)*vec2(1.73,1.103)));
      c*=.57+.43*rim;
      vec2 d=(vUv-ground.xy)*vec2(aspect,1.)*scale;
      d.y/=max(.107,abs(ground.z));
      float pool=falloff(d*vec2(.78,.448));
      float floorLight=pool*smoothstep(.0,.167,ground.z+.046);
      float sn=sin(angle),cs=cos(angle);
      vec2 local=mat2(cs,-sn,sn,cs)*d;
      float soft=falloff(local*vec2(2.29,2.26));
      float l=left.z*falloff((local-left.xy)*vec2(11.,5.2));
      float r=right.z*falloff((local-right.xy)*vec2(11.,5.2));
      c+=view*light*floorLight*.327;
      c*=1.-view*strength*min(.88,.57*soft+.56*(l+r))*smoothstep(-.08,.021,ground.z);
      c+=(noise(gl_FragCoord.xy)-.51)*.0121;
      gl_FragColor=vec4(c,1.);
    }`
  const geo=new T.PlaneGeometry(2,2)
  const screen=new T.Mesh(geo,new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,vertexShader,fragmentShader}))
  screen.frustumCulled=false
  screen.renderOrder=-100
  return screen
}

/** Resolve multisample silhouettes to a single native presentation without
 * running the city's depth reconstruction on hair or shirt threads. */
export class Print {
  readonly output=new T.Scene()
  private target?:T.WebGLRenderTarget
  private u={portrait:{value:null as T.Texture|null}}
  constructor(){
    const frame=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      depthTest:false,depthWrite:false,vertexShader,uniforms:this.u,
      fragmentShader:common+`uniform sampler2D portrait;
        void main(){gl_FragColor=vec4(texture2D(portrait,vUv).rgb,1.);}`
    }))
    frame.frustumCulled=false
    this.output.add(frame)
  }
  render(renderer:T.WebGLRenderer,scene:T.Scene,cam:T.Camera){
    const {width:w,height:h}=renderer.domElement
    this.target??=new T.WebGLRenderTarget(w,h,{samples:4,generateMipmaps:false})
    this.target.setSize(w,h)
    renderer.setRenderTarget(this.target)
    renderer.render(scene,cam)
    renderer.setRenderTarget(null)
    this.u.portrait.value=this.target.texture
    renderer.render(this.output,cam)
  }
  release(){
    this.u.portrait.value=null
    this.target?.dispose()
    this.target=undefined
  }
}
