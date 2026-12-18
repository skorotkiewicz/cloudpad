import * as T from 'three';

// Shore bands follow the same polar contour as the sand mesh. The distant
// sea is screen-aligned so the horizon stays level when orbiting the island.
export function ocean() {
  const material = new T.ShaderMaterial({
    uniforms:{ time:{value:0}, horizon:{value:.78}, tint:{value:new T.Vector3(1,1,1)}, yaw:{value:0} },
    vertexShader:`varying vec2 world;
      varying float screenY;
      void main(){
        world=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        screenY=(gl_Position.y+1.)*.5;
      }`,
    fragmentShader:`varying vec2 world;
    varying float screenY;
    uniform float time, horizon, yaw;
    uniform vec3 tint;
    float rand(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.9898,78.233)))*43758.5453);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
    }
    float edge(float x,float w){return 1.-smoothstep(w,w+.013,abs(x));}
    void main(){
      float h=horizon-screenY;
      if(h<0.) discard;
      float t=time*.36;
      vec2 p=world;
      vec2 s=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*p;
      vec2 q=p/vec2(10.1,6.28);
      float a=atan(q.y,q.x);
      float r=length(q)-1.-.032*sin(3.*a)-.027*cos(5.*a)-.023*sin(8.*a+.4)-.011*cos(14.*a);
      float ripples=noise(s*vec2(.81,2.1)+t)+.38*noise(s*vec2(2.,6.)-t);
      float d=r+ripples*.046+.012*sin(t*4.+a*7.);
      vec3 sea=mix(vec3(.13,.76,.93),vec3(.02,.57,.87),smoothstep(.06,.68,h));
      sea=mix(vec3(.48,.875,.986),sea,smoothstep(0.,.155,h));
      sea=mix(vec3(.08,.855,.843),sea,smoothstep(.15,.83,d));
      sea=mix(vec3(.336,.94,.838),sea,smoothstep(.13,.22,d));
      sea=mix(vec3(.65,.976,.824),sea,smoothstep(.01,.115,d));
      sea+=.052*(ripples-.56)+.024*step(.79,ripples);
      float foam=max(edge(d-.026,.023),max(edge(d-.113,.002)*smoothstep(.43,.88,ripples),edge(d-.24,.001)*smoothstep(.73,.97,ripples)));
      for(int i=0;i<3;i++) {
        vec2 cen=i==0?vec2(10.85,3.28):(i==1?vec2(-12.4,1.5):vec2(12.84,-1.7));
        float dist=length((p-cen)*vec2(.74,1.))+.16*ripples;
        sea*=.78+.22*smoothstep(.38,1.21,dist);
        foam=max(foam,edge(dist-1.09-.1*sin(4.*t),.043)*smoothstep(.43,.7,ripples));
      }
      vec2 dock=mat2(.93,.36,-.36,.93)*(p-vec2(-1.5,6.6));
      sea*=.78+.22*smoothstep(.65,1.65,length(dock*vec2(1.,.51)));
      vec2 uv=s*vec2(.64,1.9);uv.x+=.22*sin(uv.y*.8+t);
      float n=rand(floor(uv));
      vec2 l=fract(uv)-.5;
      float shimmer=.5+.5*sin(n*311.+t*3.);
      float streak=1.-smoothstep(.042,.11,length(l*vec2(.24,1.)));
      foam=max(foam,streak*step(.73,n)*(.14+.58*shimmer));
      float star=pow(abs(l.x)*2.5,.55)+pow(abs(l.y)*.86,.55);
      foam=max(foam,(1.-smoothstep(.47,.54,star))*step(.985,n)*shimmer);
      sea=mix(sea,vec3(.98,1.,1.),foam);
      gl_FragColor=vec4(sea*tint,1.);
    }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(500,500).rotateX(-Math.PI/2),material);
  return mesh;
}
