import {freeRide,motionError,checkGuide} from './motion.js'

// The same module runs in the player, creator page and Node checker.
// Only the host controls the incoming marble, cameras and handoff clock.
export const maxBytes=10_000_000, maxSeconds=20
export const dropTime=1.06,shaftTime=1.35,fallTime=.397
export const overhead=dropTime+shaftTime+fallTime
// Short code rides scale the handoffs down so seconds always includes the tunnel.
export function codeTiming(seconds){
  const k=Math.min(1,seconds/(overhead+1))
  return {arrival:dropTime*k,release:fallTime*k,tunnel:shaftTime*k,duration:seconds-overhead*k}
}
export const builtins=['death-machine','midnight-midway','hyperspace']
const keys=['id','title','author','sky','mist','rail','light','seconds','marbles','path','props','model','music','motion','guide','rails']
const types=['Wheel','Roundabout','Bouquet','Kiosk','Tent','Engine','Bell','Cog','Bear','Backdrop','Box','Sphere','Ring','Cone','Cylinder']
const motions=['still','turn','sway','bob','ride','strike']
const bounded=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
const color=h=>typeof h==='string'&&/^#[a-fA-F0-9]{6}$/.test(h)
const encoder=new TextEncoder()
export const bytes=text=>encoder.encode(text).length
export const encode=data=>JSON.stringify(data)+'\n'

export function mediaBytes(uri,type){
  const prefix='data:'+type+';base64,'
  if(typeof uri!=='string'||!uri.startsWith(prefix)||uri.length>maxBytes)throw Error('Use an embedded '+type+' file.')
  const base=uri.slice(prefix.length)
  if(!base.length||base.length%4||/[^A-Za-z0-9+/=]/.test(base))throw Error('Invalid base64 data.')
  const binary=atob(base),data=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)data[i]=binary.charCodeAt(i)
  return data
}
export function checkGLB(raw){
  const v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  const word=i=>v.getUint32(i,true)
  if(raw.length<28||word(0)!==0x46546c67||word(4)!==2||word(8)!==raw.length||word(16)!==0x4e4f534a)throw Error('Use a valid GLB 2.0 model.')
  const bin=20+word(12)
  if(bin+8>raw.length||word(bin+4)!==0x004e4942||bin+8+word(bin)!==raw.length)throw Error('Missing or incomplete binary chunk.')
  const header=JSON.parse(new TextDecoder().decode(raw.subarray(20,20+word(12))))
  if(header.asset?.version!=='2.0'||!header.meshes?.length||!header.scenes?.length)throw Error('Include a GLB scene with a mesh.')
  if(header.buffers?.length!==1||!bounded(header.buffers[0].byteLength,1,word(bin))||header.images?.some(im=>im.bufferView==null))throw Error('Pack geometry and images inside the GLB.')
  if(header.extensionsRequired?.some(k=>!['KHR_materials_unlit','KHR_mesh_quantization','KHR_materials_emissive_strength'].includes(k)))throw Error('Export a standard GLB without optional codecs.')
  JSON.stringify(header,(k,value)=>{
    if(k==='uri'||k==='url')throw Error('Remove external references from the GLB.')
    return value
  })
  return header
}
export function normalize(data){
  if(!data||typeof data!=='object'||Array.isArray(data)||'entry' in data||!freeRide(data))return data
  return {sky:'#0b1021',mist:'#564471',light:'#ffce92',rail:'#23838c',marbles:1,props:[],...data}
}
export function issues(data,builtin=false,assets={}){
  const errors=[]
  const check=(ok,message)=>{if(!ok)errors.push(message)}
  if(!data||typeof data!=='object'||Array.isArray(data))return ['Supply one machine object.']
  if('entry' in data){
    check(typeof data.id==='string'&&/^[a-z][a-z0-9-]{1,39}$/.test(data.id)&&!builtins.includes(data.id),'Choose an unused lowercase id of 2–40 letters, digits or hyphens, starting with a letter.')
    for(const key of ['title','author'])check(typeof data[key]==='string'&&data[key].trim()&&!/[<>\u0000-\u001f]/.test(data[key]),'Include plain text for '+key+'.')
    check(Number.isFinite(data.seconds)&&data.seconds>0&&data.seconds<=maxSeconds,'Set seconds above zero and at most 20, including the tunnel.')
    check(assets.program,'Include the JavaScript entry file in your ZIP.')
    check(!('music' in data)||assets.music,'Include your soundtrack in the ZIP.')
    check(!data.controls&&data.pov!==false&&(!('marbles' in data)||data.marbles===1),'Use one player marble, both views and no controls.')
    return errors
  }
  const native=builtin&&['midnight-midway','hyperspace'].includes(data.id)
  if(native&&freeRide(data))return ['Built-in rides need their authored track.']
  const allowed=native?[...keys,'speed']:keys
  for(const key of Object.keys(data))check(allowed.includes(key),'Remove unsupported field “'+key.slice(0,40)+'”. The ride is automatic and the host supplies both views.')
  check(typeof data.id==='string'&&/^[a-z][a-z0-9-]{1,39}$/.test(data.id)&&(native||!builtins.includes(data.id)),'Use a unique lowercase id, 2–40 characters, starting with a letter. Built-in ids are reserved.')
  for(const key of ['title','author'])check(typeof data[key]==='string'&&data[key].trim().length>0&&data[key].length<=32&&!/[<>\u0000-\u001f]/.test(data[key]),key+' needs 1–32 plain text characters.')
  for(const key of ['sky','mist','rail','light'])check(color(data[key]),key+' needs a six-digit hex color.')
  check(data.marbles===1,'Set marbles to 1. The host supplies the player’s marble.')
  if(native&&data.id==='hyperspace')return errors // Analytic orbits are supplied by the player.
  if(!native)check(bounded(data.seconds,overhead,maxSeconds)&&data.seconds>overhead,'Total seconds must exceed the '+overhead.toFixed(3)+' s handoff time and be at most 20 s.')
  const {path,props}=data,free=freeRide(data)
  const modes=['guide','motion','path'].filter(key=>key in data)
  check(modes.length===1,'Choose exactly one way to carry the marble — guide, motion or path.')
  if('rails' in data)check(typeof data.rails==='boolean'&&(!data.rails||'path' in data),'Only path supports generated rails.')
  if('motion' in data){
    const error=motionError(data.motion)
    if(error)errors.push(error)
  }else if('guide' in data){
    check(!!data.model,'Include a model containing your animated guide.')
  }else if(free){
    check(Array.isArray(path)&&path.length>=2&&path.length<=4096&&path.every(p=>Array.isArray(p)&&p.length===3&&p.every(n=>bounded(n,-10000,10000))),
      'For a rail-free path use 2–4,096 finite [x,y,z] points.')
  }else if(!Array.isArray(path)||!bounded(path.length,2,128))errors.push('Give the track 2–128 points.')
  else{
    check(native||path[0]?.[0]===0,'Center the first point at X = 0.')
    check(path[0]?.[1]>=6,'Start at height 6 or higher.')
    const end=native?[.42,1.42,2.46]:[0,1.42,2.46]
    check(end.every((v,i)=>path.at(-1)?.[i]===v),'End at '+JSON.stringify(end)+' over the exit.')
    for(let i=0;i<path.length;i++){
      const p=path[i]
      if(!Array.isArray(p)||p.length!==3||!bounded(p[0],-6,6)||!bounded(p[1],.75,9.5)||!bounded(p[2],-2,3)){
        errors.push('Track point '+(i+1)+' needs [x,y,z] inside the stage.');break
      }
      const a=path[i-1]
      if(i&&Math.hypot(a[0]-p[0],a[1]-p[1])<.35)errors.push('Separate points '+i+' and '+(i+1)+' by at least 0.35 in XY.')
    }
  }
  if(!Array.isArray(props)||props.length>100)errors.push('Provide a props array with up to 100 entries.')
  else{
    let weight=0
    props.forEach((row,i)=>{
      const error='Check prop '+(i+1)+' against the format.'
      if(!Array.isArray(row)){errors.push(error);return}
      const [type,x,y,z,size,motion,tint,sx,sy,sz]=row
      const placed=free?[x,y,z].every(n=>bounded(n,-10000,10000))&&bounded(size,.001,10000)
        :bounded(x,-6,6)&&bounded(y,0,10)&&bounded(z,-3,3)&&bounded(size,.05,2)
      if(!types.includes(type)||!motions.includes(motion)||!placed||
         !(row.length===6||(row.length===10&&color(tint)&&[sx,sy,sz].every(s=>bounded(s,.05,6))))){errors.push(error);return}
      weight+=({Backdrop:12,Roundabout:10,Wheel:8,Bouquet:6,Kiosk:3,Engine:3,Tent:2}[type]??1)
    })
    check(weight<=100,'Use up to 100 prop points.')
  }
  if('model' in data)try{
    if(!assets.models){
      const raw=mediaBytes(data.model,'model/gltf-binary')
      assets.models=[{raw,json:checkGLB(raw)}]
    }
    if('guide' in data)checkGuide(data.guide,assets.models)
  }catch(e){errors.push('Model — '+e.message)}
  if('music' in data&&!assets.music)try{
    const b=mediaBytes(data.music,'audio/mpeg')
    check(isMP3(b),'Music must be an MP3.')
    assets.music=b
  }catch(e){errors.push('Music — '+e.message)}
  return errors
}

export const isMP3=b=>b.length>128&&((b[0]===73&&b[1]===68&&b[2]===51)||(b[0]===255&&(b[1]&224)===224))

export function inspect(text,{extraBytes=0,resolve}={}){
  const size=extraBytes+bytes(text)
  if(size>maxBytes)return {size,errors:['The complete file is over 10 MB (10,000,000 bytes).']}
  let data
  try{data=normalize(JSON.parse(text))}catch(e){return {size,errors:['Invalid JSON — '+e.message]}}
  try{
    const assets=resolve?.(data)??{}
    const errors=issues(data,false,assets)
    if(!errors.length&&extraBytes+bytes(encode(data))>maxBytes)errors.push('The exported file would exceed 10 MB.')
    return {data,size,errors,...assets}
  }catch(e){return {size,errors:[e.message]}}
}
