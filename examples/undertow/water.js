import * as T from 'three'
const vert=`
varying vec3 v,n; varying vec2 st;
void main(){
  st=uv; n=normalMatrix*normal;
  vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz;
  gl_Position=projectionMatrix*p;
}`
export function ocean(scene,time,pulse){
  const water=new T.ShaderMaterial({side:T.BackSide,uniforms:{time,pulse},vertexShader:vert,fragmentShader:`
    varying vec3 v; uniform float time,pulse;
    void main(){
      vec3 d=normalize(-v);
      vec2 p=d.xz/(1.3+d.y);
      float light=.0;
      for(int i=1;i<5;i++){
        float f=float(i);
        p+=.032*cos(p.yx*6.+.15*time);
        light+=pow(.5+.5*cos(p.x*f*29.+p.y*9.+time*.35),7.)/f;
      }
      float h=pow(.5+.5*d.y,2.);
      vec3 col=mix(vec3(.015,.021,.12),vec3(.01,.53,.63),h);
      col+=vec3(.14,.46,.54)*light*h*.65;
      gl_FragColor=vec4(col*(1.+pulse*.42),1.);
    }`})
  scene.add(new T.Mesh(new T.SphereGeometry(130,48,32),water))
  let seed=127
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const stars=Float32Array.from({length:5000*3},(_,i)=>(rand()-.5)*36+(i%3===1?5:0))
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(stars,3))
  scene.add(new T.Points(g,new T.PointsMaterial({color:0xb1ffff,size:.028,blending:T.AdditiveBlending,transparent:true,opacity:.65})))
}
export function jelly(scene,xyz,index,time){
  const o=new T.Group()
  o.position.set(...xyz)
  scene.add(o)
  const hot=new T.Color([0xff618f,0x24fdcc,0xff9831,0xb280ff,0xff497a][index])
  const glow={value:0}
  const mat=new T.ShaderMaterial({uniforms:{time,hot:{value:hot},glow},vertexShader:vert,
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    fragmentShader:`
      varying vec3 v,n; varying vec2 st;
      uniform vec3 hot;uniform float glow,time;
      void main(){
        float rim=pow(1.-abs(dot(normalize(v),normalize(n))),2.);
        float ribs=pow(.5+.5*cos(st.x*75.398+sin(5.*st.y+time)),14.);
        float spots=smoothstep(.8,1.,sin(st.y*56.+time)*sin(st.x*175.93));
        float lace=pow(.5+.5*cos(st.y*6.+sin(st.x*100.53)),22.);
        vec3 col=mix(hot,vec3(.83,.99,1.),rim*.78+glow*.52);
        gl_FragColor=vec4(col,(.17+rim*.7+ribs*.28+spots*.36+lace*.54+glow*.25)*.72);
      }`})
  const hood=new T.Mesh(new T.SphereGeometry(1.48,80,30,0,Math.PI*2,0,1.82),mat)
  hood.scale.y=.54
  o.add(hood)
  const core=new T.Mesh(new T.SphereGeometry(.48,24,16),new T.MeshBasicMaterial({color:hot}))
  core.scale.y=.62;o.add(core)
  const lines=[]
  for(let i=0;i<24;i++){
    const a=2*Math.PI*i/24
    for(let j=0;j<34;j++)for(const k of [j,j+1]){
      const u=k/34, r=(1-.48*u)*(.9+.28*Math.sin(i*3))+.11*Math.cos(23*u+i)
      lines.push(Math.cos(a+u)*r+.28*u, .14-u*(1.9+Math.sin(7*i)*.8),Math.sin(a+u)*r)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(lines,3))
  const legs=new T.LineSegments(geo,new T.LineBasicMaterial({color:hot,transparent:true,opacity:.62,blending:T.AdditiveBlending}))
  o.add(legs)
  const top=o.position.clone();top.y+=.965
  let last=0
  return {top,energy:0,update(t){
    this.energy*=Math.exp(-3.65*(t-last));last=t
    glow.value=this.energy
    o.position.y=xyz[1]-.38*this.energy
    hood.scale.x=hood.scale.z=1+.07*Math.sin(t*3+index)+.18*this.energy
    legs.rotation.y=t*.27
    legs.rotation.z=.24*Math.sin(t*1.72+index)
    core.rotation.z=t
  }}
}
