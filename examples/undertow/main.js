// A spring tide throws a visitor between translucent bells in the deep.
import * as T from 'three'
import {ocean,jelly} from './water.js'
export default function create({scene,marble,camera,anchor,duration,play}) {
  const pulse={value:0}, time={value:0}
  scene.background=new T.Color(0x020819)
  ocean(scene,time,pulse)
  const bells=[[-3.4,6.2,0],[2.8,5.2,-1],[-1.85,3,1.5],[3.55,2.1,0],[0,.8,-1]]
    .map((xyz,i)=>jelly(scene,xyz,i,time))
  const p=marble.position.set(0,8.5,0)
  const v=new T.Vector3(),gravity=-6.4
  const flights=[.14,.245,.21,.23,.175].map(k=>k*duration)
  let target=0,remaining=0
  function toss(){
    remaining=flights[target]
    v.subVectors(bells[target].top,p).divideScalar(remaining)
    v.y-=.5*gravity*remaining
  }
  toss()
  return {
    update({dt,t,u}){
      time.value=t
      pulse.value*=Math.exp(-dt*5)
      // Integrate analytically up to each impact, even on a long frame.
      while(dt>1e-8&&target<bells.length){
        const h=Math.min(dt,remaining)
        p.addScaledVector(v,h)
        p.y+=.5*gravity*h*h
        v.y+=gravity*h
        remaining-=h;dt-=h
        if(remaining<1e-7){
          const hit=bells[target++]
          hit.energy=1
          pulse.value=1
          play('ping.wav',.5,1+target*.16,p.x/6)
          if(target<bells.length)toss()
        }
      }
      for(const b of bells)b.update(t)
      // Keep wide and narrow compositions legible.
      const k=T.MathUtils.smoothstep(u,0,.13)
      anchor.set(.52*k*p.x,5+(p.y-5)*k*.62,0)
      camera.position.set(anchor.x+2.6*Math.sin(5*u),anchor.y+1,Math.max(14.5,12/camera.aspect))
      camera.lookAt(anchor)
    },
    render({renderer,view}){renderer.render(scene,view)}
  }
}
