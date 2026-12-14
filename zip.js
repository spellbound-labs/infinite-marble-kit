// Portable ZIP32 for the browser and Node 22. Never extract to the filesystem.
import {maxBytes} from './rules.js'
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true})
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength)
const table=Uint32Array.from({length:256},(_,c)=>{
  for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
  return c
})
function crc32(bytes){
  let c=-1
  for(const b of bytes)c=(c>>>8)^table[(c^b)&255]
  return ~c>>>0
}
function valid(ok,why='Damaged or unsupported ZIP. Compress the folder again.'){
  if(!ok)throw Error(why)
}
function path(name){
  const clean=name.normalize('NFC').replace(/^(\.\/)+/,'')
  valid(clean.length<=1024&&!/[\\:\x00-\x1f]/.test(clean)&&
    clean.replace(/\/$/,'').split('/').every(p=>p&&p!=='.'&&p!=='..'),'Unsafe ZIP path.')
  return clean
}
function budget(count,size){
  valid(count<=4096,'Use up to 4,096 ZIP entries.')
  valid(size<=maxBytes,'Unpacked contents exceed 10 MB.')
}
async function inflate(input,size){
  const reader=new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const out=new Uint8Array(size)
  let pos=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    if(pos+value.length>size){await reader.cancel();throw Error('Incorrect ZIP entry size.')}
    out.set(value,pos);pos+=value.length
  }
  valid(pos===size)
  return out
}
export async function unzip(raw){
  valid(raw.length<=maxBytes,'ZIP exceeds 10 MB.')
  const v=view(raw),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true)
  let end=raw.length-22
  while(end>=Math.max(0,raw.length-65557)&&(u32(end)!==0x06054b50||end+22+u16(end+20)!==raw.length))end--
  valid(end>=Math.max(0,raw.length-65557)&&!u32(end+4)&&u16(end+8)===u16(end+10))
  const count=u16(end+10),directory=u32(end+16),entries=[],names=new Set()
  valid(directory+u32(end+12)===end)
  let pos=directory,total=0
  budget(count,0)
  for(let i=0;i<count;i++){
    valid(pos+46<=end&&u32(pos)===0x02014b50)
    const method=u16(pos+10),compressed=u32(pos+20),size=u32(pos+24),len=u16(pos+28),offset=u32(pos+42)
    valid(!(u16(pos+8)&1)&&[0,8].includes(method),'Use a standard, unencrypted ZIP.')
    valid((u32(pos+38)>>>28)!==10,'Remove symbolic links from the ZIP.')
    total+=size;budget(count,total)
    valid(offset+30<=directory&&u32(offset)===0x04034b50&&u16(offset+8)===method)
    const start=offset+30+u16(offset+26)+u16(offset+28)
    valid(start+compressed<=directory&&len===u16(offset+26))
    const name=decoder.decode(raw.subarray(pos+46,pos+46+len))
    valid(name===decoder.decode(raw.subarray(offset+30,offset+30+len)))
    const key=name==='./'?'':path(name)
    valid(!names.has(key),'Duplicate ZIP path '+key)
    names.add(key)
    if(key&&!key.endsWith('/')&&!/(^|\/)(__MACOSX\/|\.DS_Store$|\._)/.test(key))
      entries.push({key,method,size,crc:u32(pos+16),input:raw.subarray(start,start+compressed)})
    pos+=46+len+u16(pos+30)+u16(pos+32)
  }
  valid(pos===end)
  const files=new Map()
  for(const {key,method,size,crc,input} of entries){
    const bytes=method?await inflate(input,size):input
    valid(bytes.length===size&&crc32(bytes)===crc,'Corrupt ZIP entry '+key)
    files.set(key,bytes)
  }
  return files
}
export async function zipFiles(files){
  budget(files.size,[...files.values()].reduce((s,b)=>s+b.length,0))
  const body=[],index=[]
  let offset=0,indexSize=0
  for(const [key,bytes] of files){
    const name=encoder.encode(path(key)),crc=crc32(bytes)
    let data=bytes,method=0
    if(bytes.length>100&&typeof CompressionStream!=='undefined'){
      const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))
      const packed=new Uint8Array(await new Response(stream).arrayBuffer())
      if(packed.length<bytes.length){data=packed;method=8}
    }
    const local=new Uint8Array(30),central=new Uint8Array(46)
    const h=view(local),c=view(central)
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true)
    h.setUint16(8,method,true);h.setUint16(12,33,true);h.setUint32(14,crc,true)
    h.setUint32(18,data.length,true);h.setUint32(22,bytes.length,true);h.setUint16(26,name.length,true)
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);central.set(local.subarray(4),6)
    c.setUint32(42,offset,true)
    body.push(local,name,data);index.push(central,name)
    offset+=30+name.length+data.length;indexSize+=46+name.length
  }
  const end=new Uint8Array(22),e=view(end)
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.size,true);e.setUint16(10,files.size,true)
  e.setUint32(12,indexSize,true);e.setUint32(16,offset,true)
  valid(offset+indexSize+22<=maxBytes,'Exported ZIP exceeds 10 MB.')
  return new Uint8Array(await new Blob([...body,...index,end]).arrayBuffer())
}
