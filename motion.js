// The same normalized clock drives the route sketch, the scene and both cameras.
export const freeRide=data=>data.motion!=null||data.guide!=null||data.rails===false

export function motionError(keys){
  if(!Array.isArray(keys)||keys.length<2)return 'Give motion at least two [time,x,y,z] beats.'
  let last=-1
  for(const key of keys){
    if(!Array.isArray(key)||![4,5].includes(key.length)||!key.slice(0,4).every(Number.isFinite))
      return 'Use [time,x,y,z] or [time,x,y,z,arrival] for each motion beat.'
    const [u,x,y,z,arrival='linear']=key
    if(u<=last||u<0||u>1)return 'Motion times must increase from 0 to 1.'
    if(!['linear','smooth','in','out'].includes(arrival)&&!Number.isFinite(arrival))
      return 'Use linear, smooth, in, out or a numeric arc height for arrival.'
    if(Math.max(Math.abs(x),Math.abs(y),Math.abs(z),typeof arrival==='number'?Math.abs(arrival):0)>10000)
      return 'Scale the scene down to keep coordinates within 10,000 world units.'
    last=u
  }
  if(keys[0][0]!==0||last!==1)return 'Begin motion at time 0 and end at 1.'
}

export function motionAt(keys,t,out={}){
  let lo=0,hi=keys.length-1
  while(hi-lo>1){
    const mid=(lo+hi)>>1
    if(keys[mid][0]<=t)lo=mid
    else hi=mid
  }
  const a=keys[lo],b=keys[hi],arrival=b[4]
  const u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])))
  const f=arrival==='smooth'?u*u*(3-2*u):arrival==='in'?u*u:arrival==='out'?u*(2-u):u
  out.x=a[1]+(b[1]-a[1])*f
  out.y=a[2]+(b[2]-a[2])*f+(typeof arrival==='number'?4*arrival*f*(1-f):0)
  out.z=a[3]+(b[3]-a[3])*f
  return out
}

// A marker may ride an animated parent such as a crane or a moving platform.
export function checkGuide(name,models){
  if(typeof name!=='string'||!name.trim())throw Error('Name the animated guide node.')
  let found=0
  for(const {json} of models??[]){
    const nodes=json.nodes??[],parents=new Map()
    nodes.forEach((node,i)=>{for(const child of node.children??[])parents.set(child,i)})
    for(const [i,node] of nodes.entries()){
      if(node.name!==name)continue
      found++
      const chain=new Set()
      for(let j=i;j!=null;j=parents.get(j)){
        if(chain.has(j))throw Error('Check the guide hierarchy.')
        chain.add(j)
      }
      const roots=json.scenes[json.scene??0]?.nodes??[]
      if(!roots.some(id=>chain.has(id)))throw Error('Place the guide in the active scene.')
      if(!json.animations?.some(clip=>clip.channels.some(({target})=>chain.has(target.node)&&['translation','rotation','scale'].includes(target.path))))
        throw Error('Animate the guide or a parent and include its clip.')
    }
  }
  if(found!==1)throw Error('Include exactly one animated node named '+name+' in the supplied model files.')
}
