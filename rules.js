// The same module runs in the player, creator page and Node checker.
// Only the host controls the incoming marble, cameras and handoff clock.
export const maxBytes=10_000_000, maxSeconds=20
export const dropTime=1.06,shaftTime=1.35,fallTime=.397
export const overhead=dropTime+shaftTime+fallTime
export const builtins=['death-machine','midnight-midway','hyperspace']
const keys=['id','title','author','sky','mist','rail','light','seconds','marbles','path','props','model','music']
const types=['Wheel','Roundabout','Bouquet','Kiosk','Tent','Engine','Bell','Cog','Bear','Backdrop','Box','Sphere','Ring','Cone','Cylinder']
const motions=['still','turn','sway','bob','ride','strike']
const bounded=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
const color=h=>typeof h==='string'&&/^#[a-fA-F0-9]{6}$/.test(h)
export const bytes=text=>new TextEncoder().encode(text).length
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
}
export function issues(data,builtin=false){
  const errors=[]
  const check=(ok,message)=>{if(!ok)errors.push(message)}
  if(!data||typeof data!=='object'||Array.isArray(data))return ['Supply one machine object.']
  const native=builtin&&['midnight-midway','hyperspace'].includes(data.id)
  const allowed=native?[...keys,'speed']:keys
  for(const key of Object.keys(data))check(allowed.includes(key),'Remove unsupported field “'+key.slice(0,40)+'”. The ride is automatic and the host supplies both views.')
  check(typeof data.id==='string'&&/^[a-z][a-z0-9-]{1,39}$/.test(data.id)&&(native||!builtins.includes(data.id)),'Use a unique lowercase id, 2–40 characters, starting with a letter. Built-in ids are reserved.')
  for(const key of ['title','author'])check(typeof data[key]==='string'&&data[key].trim().length>0&&data[key].length<=32&&!/[<>\u0000-\u001f]/.test(data[key]),key+' needs 1–32 plain text characters.')
  for(const key of ['sky','mist','rail','light'])check(color(data[key]),key+' needs a six-digit hex color.')
  check(data.marbles===1,'Set marbles to 1. The host supplies the player’s marble.')
  if(!native)check(bounded(data.seconds,overhead,maxSeconds)&&data.seconds>overhead,'Total seconds must exceed the '+overhead.toFixed(3)+' s handoff time and be at most 20 s.')
  const {path,props}=data
  if(!Array.isArray(path)||!bounded(path.length,2,128))errors.push('Give the track 2–128 points.')
  else{
    check(native||path[0]?.[0]===0,'Center the first point at X = 0.')
    check(path[0]?.[1]>=6,'Start at height 6 or higher.')
    const end=native?[.42,1.42,2.46]:[0,1.42,2.46]
    check(JSON.stringify(path.at(-1))===JSON.stringify(end),'End at '+JSON.stringify(end)+' over the exit.')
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
      if(!types.includes(type)||!motions.includes(motion)||!bounded(x,-6,6)||!bounded(y,0,10)||!bounded(z,-3,3)||!bounded(size,.05,2)||
         !(row.length===6||(row.length===10&&color(tint)&&[sx,sy,sz].every(s=>bounded(s,.05,6))))){errors.push(error);return}
      weight+=({Backdrop:12,Roundabout:10,Wheel:8,Bouquet:6,Kiosk:3,Engine:3,Tent:2}[type]??1)
    })
    check(weight<=100,'Use up to 100 prop points.')
  }
  if('model' in data)try{checkGLB(mediaBytes(data.model,'model/gltf-binary'))}catch(e){errors.push('Model — '+e.message)}
  if('music' in data)try{
    const b=mediaBytes(data.music,'audio/mpeg')
    check(b.length>128&&((b[0]===73&&b[1]===68&&b[2]===51)||(b[0]===255&&(b[1]&224)===224)),'Music must be an MP3.')
  }catch(e){errors.push('Music — '+e.message)}
  return errors
}

export function inspect(text){
  const size=bytes(text)
  if(size>maxBytes)return {size,errors:['The complete file is over 10 MB (10,000,000 bytes).']}
  let data
  try{data=JSON.parse(text)}catch(e){return {size,errors:['Invalid JSON — '+e.message]}}
  const errors=issues(data)
  if(!errors.length&&bytes(encode(data))>maxBytes)errors.push('The exported file would exceed 10 MB.')
  return {data,size,errors}
}
