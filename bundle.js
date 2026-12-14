import {inspect,issues,checkGLB,maxBytes,bytes,encode} from './rules.js'
import {unzip,zipFiles} from './zip.js'

const decoder=new TextDecoder('utf-8',{fatal:true}),encoder=new TextEncoder()
export const folder=name=>name.slice(0,name.lastIndexOf('/')+1)
export async function openPackage(raw,name){
  if(raw.length>maxBytes)throw Error('Choose a ZIP or JSON up to 10 MB.')
  if(!/\.zip$/i.test(name)&&!(raw[0]===80&&raw[1]===75))return {text:decoder.decode(raw)}
  const files=await unzip(raw)
  const json=[...files.keys()].filter(k=>/\.json$/i.test(k))
  const candidates=json.length===1?json:json.filter(k=>/(^|\/)machine\.json$/i.test(k))
  if(candidates.length!==1)throw Error('Include one machine.json in your ZIP so we can find the ride.')
  const manifest=candidates[0]
  return {files,manifest,text:decoder.decode(files.get(manifest))}
}

function resource(files,base,uri){
  if(typeof uri!=='string'||!uri||/^[\/\\]|[:\\?#\x00-\x1f]/.test(uri))throw Error('Use local relative paths inside the ZIP.')
  const parts=folder(base).split('/').filter(Boolean)
  for(const part of uri.normalize('NFC').split('/')){
    if(part==='..'){
      if(!parts.length)throw Error('Path escapes the ZIP.')
      parts.pop()
    }else if(part&&part!=='.')parts.push(part)
  }
  const name=parts.join('/'),raw=files.get(name)
  if(!raw?.length)throw Error('Missing or empty file in ZIP — '+name)
  return {name,raw}
}
const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}
function model(files,base,uri,seen){
  const {name,raw}=resource(files,base,uri)
  if(seen.has(name))throw Error('List each scene file once.')
  seen.add(name)
  if(/\.glb$/i.test(name)){checkGLB(raw);return {raw}}
  if(!/\.gltf$/i.test(name))throw Error('Use GLB or glTF 2.0 models.')
  const json=JSON.parse(decoder.decode(raw))
  if(json?.asset?.version!=='2.0'||!json.scenes?.length||!json.meshes?.length)throw Error('Include a glTF 2.0 scene with a mesh.')
  if(json.extensionsRequired?.some(k=>!['KHR_materials_unlit','KHR_mesh_quantization','KHR_materials_emissive_strength','EXT_texture_webp'].includes(k)))throw Error('Use a standard glTF without extra codecs.')
  const resources=new Map()
  for(const [items,image] of [[json.buffers,false],[json.images,true]])for(const item of items??[]){
    if(image&&item.uri==null&&item.bufferView!=null)continue
    const uri=item.uri
    if(typeof uri!=='string')throw Error('Missing glTF resource URI.')
    let data,type
    if(/^data:(image\/(png|jpeg|webp)|application\/(octet-stream|gltf-buffer));base64,/.test(uri)){
      type=uri.slice(5,uri.indexOf(';'))
      data=Uint8Array.from(atob(uri.split(',')[1]),c=>c.charCodeAt(0))
    }else{
      const asset=resource(files,name,decodeURIComponent(uri))
      data=asset.raw
      type=image?mime[asset.name.split('.').at(-1).toLowerCase()]:'application/octet-stream'
    }
    if(image&&!Object.values(mime).includes(type))throw Error('Use PNG, JPEG or WebP textures.')
    if(!image&&data.length!==item.byteLength)throw Error('Incorrect glTF buffer length.')
    resources.set(uri,{data,type})
  }
  return {json,resources}
}
function audio(files,base,uri){
  const {name,raw:b}=resource(files,base,uri)
  const tag=new TextDecoder().decode(b.subarray(0,12))
  if(b.length>128&&(
    (/\.mp3$/i.test(name)&&(tag.startsWith('ID3')||(b[0]===255&&(b[1]&224)===224)))||
    (/\.wav$/i.test(name)&&tag.startsWith('RIFF')&&tag.endsWith('WAVE'))||
    (/\.ogg$/i.test(name)&&tag.startsWith('OggS'))
  ))return b
  throw Error('Use a valid MP3, WAV or Ogg soundtrack.')
}

// Keep the original file tree while the creator edits just the manifest.
export function review(text,pkg={}){
  if(!pkg.files)return inspect(text)
  const {files,manifest}=pkg
  const sidecars=[...files].reduce((n,[k,v])=>n+(k===manifest?0:v.length),0)
  const size=sidecars+bytes(text)
  if(size>maxBytes)return {errors:['Unpacked contents exceed 10 MB.']}
  try{
    const data=JSON.parse(text)
    if(!data||typeof data!=='object'||Array.isArray(data))return {errors:['Supply one machine object.']}
    if(sidecars+bytes(encode(data))>maxBytes)throw Error('Exported contents exceed 10 MB.')
    const fields={...data}
    let models,music
    if('model' in data&&!String(data.model).startsWith('data:')){
      const list=Array.isArray(data.model)?data.model:[data.model]
      if(!list.length)throw Error('Include at least one scene file or remove model.')
      const seen=new Set()
      models=list.map(uri=>model(files,manifest,uri,seen))
      delete fields.model
    }
    if('music' in data&&!String(data.music).startsWith('data:')){
      music=audio(files,manifest,data.music)
      delete fields.music
    }
    return {data,size,models,music,errors:issues(fields)}
  }catch(e){return {errors:[e.message]}}
}
export async function savePackage(data,pkg={}){
  const text=encode(data)
  if(!pkg.files)return {name:data.id+'.json',blob:new Blob([text],{type:'application/json'})}
  const files=new Map(pkg.files)
  files.set(pkg.manifest,encoder.encode(text))
  return {name:data.id+'.zip',blob:new Blob([await zipFiles(files)],{type:'application/zip'})}
}
export function downloadFile({name,blob}){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function bindUpload(button,input,receive){
  button.onclick=()=>input.click()
  input.onchange=()=>{
    const file=input.files[0]
    input.value=''
    if(file)receive(file)
  }
  button.ondragover=e=>{e.preventDefault();button.classList.add('over')}
  button.ondragleave=()=>button.classList.remove('over')
  button.ondrop=e=>{
    e.preventDefault();button.classList.remove('over')
    const file=e.dataTransfer.files[0]
    if(file&&!button.disabled)receive(file)
  }
}
