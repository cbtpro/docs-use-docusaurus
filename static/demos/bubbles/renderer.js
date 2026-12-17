// The analytic surface, brass wire and thin-film model are adapted from
// https://github.com/cbtpro/glsl-studies/blob/main/everyday/lib/09_soap_bubble_leaving_a_wand.glsl
// Use one bounded draw per object so the optical shader only runs near a bubble.
function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!gl) throw new Error('WebGL 2 unavailable');

  const vertex = `#version 300 es
    uniform vec2 uResolution;
    uniform vec4 uBounds;
    out vec2 uv;
    void main() {
      vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
      uv = (uBounds.xy + corner * uBounds.zw) / uResolution;
      gl_Position = vec4(uv * vec2(2.,-2.) + vec2(-1.,1.),0.,1.);
    }`;
  const fragment = `#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
out vec4 fragColor;
uniform sampler2D uGarden;
uniform vec2 uResolution, uCenter;
uniform float uTime, uOpen, uScale, uAngle, uOpacity;
uniform int uKind;
uniform vec4 uShape;
#define S smoothstep
const float R=.475, K=.38, C=.9249865;
float ph,px;
vec2 p;
float sq(float x){return x*x;}
float hash(vec2 a){
 vec3 v=fract(a.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noise2(vec2 a){
 vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 env(vec3 d){
 float tree=.15;
 if(abs(d.y)<.52) tree=noise2(d.xz*10.)*.18+.075*noise2(d.xz*26.)+.035*noise2(d.xz*70.)+.014*noise2(d.xz*167.);
 float sky=S(-.082,.13,d.y+.045-tree+.12*d.x);
 vec3 e=mix(vec3(.025,.05,.05),mix(vec3(1.85,1.45,1.16),vec3(.18,.56,1.15),S(.13,.76,d.y)),sky);
 e+=vec3(.3,.56,.66)*exp(-sq((d.y+.71)*5.));
 vec2 w=vec2(d.x+.54,d.y-.61);
 float panel=length(vec2(w.x+w.y*.4,w.y*4.6))-.24;
 e+=vec3(51.,55.,59.)*(1.-S(-.075,.05,panel))*S(.0,.35,d.z);
 float h=dot(d,normalize(vec3(.76,.49,-.45)));
 e+=vec3(1.,.62,.3)*(6.*exp(25.*(h-1.))+105.*exp(360.*(h-1.)));
 e+=vec3(6.,7.,8.)*exp(-sq((panel-.075)*30.))*S(.12,.56,d.z)*S(.015,.09,w.y);
 e+=vec3(.4,1.1,1.6)*exp(-sq((d.x+.91)*27.))*S(-.7,.1,-d.y);
 // Narrow reflected skylights give small bubbles a readable silhouette.
 float arc=length(vec2(d.x+.65,d.y-.57));
 e+=vec3(13.,14.,16.)*exp(-sq((arc-.26)*31.))*S(.35,.75,d.y)*S(.1,.33,d.z);
 e+=vec3(3.4,2.6,3.1)*exp(-sq((d.y+.65+.28*d.x)*14.))*S(-.5,.85,-d.z);
 return e;
}
float flow(vec2 q){
 vec2 center=vec2(.47+.28*sin(ph),.48+.21*cos(ph));
 vec2 dif=q-center;
 q=center+rot(3.9*exp(-2.4*dot(dif,dif)))*dif;
 q+=.19*vec2(sin(ph+q.y),cos(ph+q.x));
 vec2 start=q;
 for(int i=0;i<4;i++){
  vec2 u=vec2(noise2(q+7.),noise2(q+19.))-.5;
  q=mat2(1.57,1.15,-1.15,1.57)*(q+u*.4);
 }
 float stria=noise2(q*vec2(.26,1.33));
 return .27*stria+.73*noise2(start*2.+.017*q)+.036*sin(32.*stria+q.y);
}
vec3 film(vec3 col,vec3 n,vec3 point,float weight){
 vec3 d=reflect(vec3(0,0,-1),n);
 d.xy=rot(uAngle)*d.xy;
 float mu=abs(n.z);
 vec2 q=vec2(point.x+.52*point.z,point.y+.27*point.x);
 float f=flow(q*1.64);
 f+=.024*sin(47.*f+22.*q.y+ph)*S(-.26,.26,q.y);
 float h=536.+220.*uOpen-218.*q.y+192.*(f-.5)+44.*sin(7.*q.y+4.*f+ph);
 vec3 ir=1.-.82*cos(h*12.56637*sqrt(.77+mu*mu)/vec3(650,535,445));
 float F=.021+.81*pow(1.-min(mu,1.),4.);
 vec3 a=min(vec3(.92),ir*F);
 return mix(col,col*(1.-a)+env(d)*a*vec3(1.12,.91,1.22)+vec3(.35,.56,.65)*exp(-14.*mu),weight);
}
// Each section is a quadratic in axial distance s. In this basis
// radial depth z points toward the eye and s = x/C + K*z/C.
vec4 lo,hi;
void hit(float z,float s,float slope,float mask){
 vec4 h=vec4(z,s,slope,mask);
 if(z<lo.x)lo=h;
 if(z>hi.x)hi=h;
}
void profile(float l,float r,float center,float radius2,float A,float B){
 float x=p.x/C-center,k=K/C;
 float a=1.-A*k*k,b=-(A*x+.5*B)*k,c=p.y*p.y-radius2-(A*x+B)*x;
 float D=b*b-a*c;
 if(D<=0.)return;
 float root=sqrt(D);
 float v=-b-(b<0.?-root:root);
 vec2 z=vec2(v/(abs(a)<1e-7?1e-7:a),c/v);
 for(int i=0;i<2;i++){
  float s=x+k*z[i]+center;
  if(s>=l&&s<r)hit(z[i],s,A*(s-center)+.5*B,S(0.,px*R,D));
 }
}
void section(float l,float r,float center,float radius2,float A){
 profile(l,r,center,radius2,A,0.);
}
vec3 shade(vec3 col,vec4 h,float mid){
 vec3 n=normalize(vec3(-h.z,p.y,h.x+1.e-9));
 n.xz=vec2(C*n.x-K*n.z,K*n.x+C*n.z);
 return film(col,n,vec3(h.y-mid*S(.36,.70,h.y),p.y,h.x),h.w);
}
// Brass core with a fine helical winding, wet edge and collected drops.
vec4 wand(){
 float tilt=uAngle+(uResolution.x<uResolution.y?.56:.42);
 vec2 b=rot(tilt)*(p-vec2(-.085,-.419));
 if(abs(p.x)>.25&&abs(b.x)>.09)return vec4(0.);

 vec2 q=vec2(p.x/K,p.y);
 float theta=atan(q.y,q.x+1e-7);
 vec2 m=normalize(q+1e-7);
 vec2 g=vec2(m.x/K,m.y);
 float d=(length(q)-R)/length(g);
 float u=theta*81.+d*97.;
 float rad=.028+.0012*cos(u);
 vec2 nn=normalize(g);
 bool handle=b.y<0.&&abs(b.x)-.039<abs(d)-rad;
 if(handle){
 d=b.x;rad=.046+.012*S(-.17,-.12,b.y)+.002*cos(210.*b.y)*S(-.27,-.19,b.y);
 nn=vec2(cos(tilt),-sin(tilt));u=b.y*210.+d*17.;
 }
 if(abs(d)>rad+.027+px)return vec4(0.);
 float grain=noise2(p*196.);
 float v=clamp(d/rad,-1.,1.);
 float winding=handle?S(-.26,-.19,b.y):1.;
 vec3 n=normalize(vec3(nn*v+(.054*sin(u)*winding+.038*(grain-.5))*vec2(-nn.y,nn.x),sqrt(max(.001,1.-v*v))));
 vec3 ray=reflect(vec3(0,0,-1),n);
 vec3 metal=(vec3(.13,.045,.009)*(1.+.51*n.y)+env(ray)*vec3(.36,.18,.064)
 +vec3(.86,.51,.19)*exp(-sq((v+.49)*7.)))*(.82+.29*grain+.13*winding*cos(u));
 float alpha=1.-S(rad-px,rad+px,abs(d));
 if(!handle){
  float wet=noise2(vec2(17.*theta,2.))*.005;
  float men=abs(d)-rad-wet;
  float glint=exp(-sq(men/(px+.001)));
  metal+=vec3(.36,.64,.84)*glint*(.35+.65*sq(sin(theta*3.1)));
  alpha=max(alpha,.76*(1.-S(0.,px,men)));
  float id=floor(theta*6.);
  float size=min(.004+.014*sq(hash(vec2(id,6.))),.034*length(vec2(m.y*K,m.x)));
  vec2 drop=vec2((fract(theta*6.)-.5)*length(vec2(m.y*K,m.x))*R/6.,d+.029)/size;
  float rr=length(drop);
  if(rr<1.1){
   vec3 water=vec3(.011,.026,.033)+vec3(.27,.55,.58)*exp(-sq((rr-.85)*6.))
    +vec3(3.)*exp(-26.*dot(drop+.32,drop+.32));
   float cover=1.-S(.76,1.08,rr);
   metal=mix(metal,water,cover);
   alpha=max(alpha,cover);
  }
 }
 return vec4(metal,alpha);
}

void main(){
 if(uKind==0){fragColor=texture(uGarden,uv);return;}
 ph=uTime;
 px=1./uScale;
 p=rot(-uAngle)*((uv*uResolution-uCenter)*vec2(px,-px));
 lo=vec4(10.); hi=vec4(-10.);
 vec4 ring=vec4(0.);
 float mid=0.;
 if(uKind==1){
  ring=wand();
  // The user controls inflation. During release the bridge narrows
  // to a point, then the residual film recoils against the rim.
  float r=uShape.x, m=uShape.y, a=uShape.z, c=uShape.w;
  if(a<.00001){
   section(0.,2.,0.,R*R,-sq(R/r));
  }else{
   float j=c-(r*r-m*m)/(c-a);
   section(0.,a,a,m*m,(R*R-m*m)/(a*a));
   if(j>a+.000001)section(a,j,a,m*m,(c-j)/max(1e-7,j-a));
   section(j,4.,c,r*r,-1.);
   mid=c;
  }
 }else{
  // Scale the axes reciprocally to conserve volume during wobble.
  float v=uShape.x;
  section(-2.,2.,0.,.4489/v,-1./(v*v*v));
 }
 if(lo.x>9. && ring.a==0.)discard;
 bool back=p.x>0.&&p.y>-.47;
 vec3 col=vec3(0.);
 if(back)col=ring.rgb*ring.a;
 if(lo.x<9.)col=shade(col,lo,mid);
 if(hi.x>lo.x)col=shade(col,hi,mid);
 if(!back)col=mix(col,ring.rgb,ring.a);
 col=clamp(col*(2.51*col+.03)/(col*(2.43*col+.59)+.14),0.,1.);
 col=pow(col,vec3(.45455));
 // Premultiplied reflections leave the previously drawn layers visible.
 float rim=lo.x<9.?1.-S(0.,.3,abs(hi.x-lo.x)):0.;
 float cover=max(ring.a,lo.x<9.?.046+.55*rim:0.);
 cover=max(cover,.68*max(col.r,max(col.g,col.b)));
 fragColor=vec4(col,cover)*uOpacity;
}`;

  const program = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc = (name) => gl.getUniformLocation(program, 'u' + name);
  const bounds = loc('Bounds'),
    center = loc('Center'),
    scale = loc('Scale'),
    angle = loc('Angle');
  const kind = loc('Kind'),
    time = loc('Time'),
    open = loc('Open'),
    opacity = loc('Opacity');
  const resolution = loc('Resolution'),
    shape = loc('Shape');
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let width, height;
  return {
    resize(w, h, background) {
      width = w;
      height = h;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(resolution, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, background);
    },
    start() {
      gl.uniform1i(kind, 0);
      gl.uniform4f(bounds, 0, 0, width, height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    draw(isWand, x, y, unit, tilt, phase, tint, alpha, profile) {
      if (isWand) {
        const left = x - unit * 0.52 - (height - y) * 0.65;
        const right = x + unit * (profile[3] + profile[0] + 0.55);
        const top = y - unit * (profile[3] * Math.sin(tilt) + profile[0] + 0.54);
        gl.uniform4f(bounds, left, top, right - left, height - top);
      } else {
        const r = 0.78 * unit;
        gl.uniform4f(bounds, x - r, y - r, r * 2, r * 2);
      }
      gl.uniform1i(kind, isWand ? 1 : 2);
      gl.uniform2f(center, x, y);
      gl.uniform1f(scale, unit);
      gl.uniform1f(angle, tilt);
      gl.uniform1f(time, phase);
      gl.uniform1f(open, tint);
      gl.uniform1f(opacity, alpha);
      gl.uniform4fv(shape, profile);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
