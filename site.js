import {encode,bytes,maxBytes} from './rules.js'
import {bindUpload,openPackage,review,savePackage,downloadFile,folder} from './bundle.js'
const $=id=>document.getElementById(id)
const load=async path=>(await fetch(path)).text()
const [prompt,example]=await Promise.all([load('ASTRA.txt?v=zip'),load('examples/lunar-pier.json')])
const panel=document.querySelector('.panel')
const reviews=[...document.querySelectorAll('.review')]
const report=(status,message,result='')=>{
  $('status').textContent=status;$('report').textContent=message
  panel.dataset.result=result
}
let download,version=0
function reset(){
  version++;download=null;$('save').hidden=true
  reviews.forEach(input=>input.checked=false)
  $('reply').classList.remove('done')
  report('Draft','Check the current file before downloading.')
  $('map').hidden=true
  for(const id of ['time','size','name'])$(id).textContent=''
}
function plot(data,length){
  $('map').hidden=false
  $('time').textContent=data.seconds+' s'
  $('size').textContent=length.toLocaleString()+' B'
  $('name').textContent=data.title
  // Project the same centripetal Catmull-Rom points used by the player.
  const pts=data.path
  const gap=(a,b)=>Math.sqrt(Math.hypot(...a.map((v,k)=>v-b[k])))
  const reflect=(a,b)=>a.map((v,k)=>2*v-b[k])
  const xy=p=>p[0]+' '+(10-p[1])
  function handle(a,b,c,dist){
    const l=gap(a,b),r=gap(b,c)
    return b.map((v,k)=>v+dist*((v-a[k])/l-(c[k]-a[k])/(l+r)+(c[k]-v)/r)/3)
  }
  let path='M0 -1 L'+xy(pts[0])
  for(let i=1;i<pts.length;i++){
    const b=pts[i-1],c=pts[i],d=gap(b,c)
    const start=handle(pts[i-2]??reflect(b,c),b,c,d)
    const end=handle(b,c,pts[i+1]??reflect(c,b),-d)
    path+=' C'+xy(start)+' '+xy(end)+' '+xy(c)
  }
  path+=' L0 11'
  for(const key of ['rail','glow'])$(key).setAttribute('d',path)
  const ball=$('ball')
  ball.replaceChildren()
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    ball.setAttribute('cy','8.58');return
  }
  const motion=document.createElementNS('http://www.w3.org/2000/svg','animateMotion')
  motion.setAttribute('path',path);motion.setAttribute('dur',data.seconds+'s')
  motion.setAttribute('repeatCount','indefinite')
  ball.append(motion);motion.beginElement()
}
plot(JSON.parse(example),bytes(example))
$('copy').onclick=async()=>{
  const text=prompt.replace('{{idea}}',()=>$('idea').value.trim()||'Surprise me.')
  try{await navigator.clipboard.writeText(text);$('copy').textContent='Copied · Paste into Astra'}
  catch{const box=document.createElement('textarea');box.value=text;$('copy').after(box);box.select()}
}
$('idea').oninput=()=>$('copy').textContent='Copy Astra prompt ↗'
$('draft').oninput=reset
for(const key of ['model','music'])$(key).onchange=reset
$('clear').onclick=()=>{$('model').value=$('music').value='';reset()}
let pkg={}
function project(next){
  $('clear').click()
  pkg=next
  $('draft').value=pkg.text??''
  $('tree').hidden=!pkg.files
  $('list').textContent=''
  if(pkg.files){
    $('count').textContent=pkg.files.size+' files in this ZIP · View contents'
    $('list').textContent=[...pkg.files].map(([name,b])=>name+'   '+b.length.toLocaleString()+' B').join('\n')
  }
}
$('remove').onclick=()=>project({})
async function receive(file){
  reset()
  const run=version
  report('Opening','Reading your project…')
  try{
    if(file.size>maxBytes)throw Error('Choose a ZIP or JSON up to 10 MB.')
    const next=await openPackage(new Uint8Array(await file.arrayBuffer()),file.name)
    if(run!==version)return
    project(next)
    await check()
  }catch(e){if(version===run)report('Needs work',e.message,'fail')}
}
bindUpload($('open'),$('file'),receive)
$('sample').onclick=async()=>{
  const run=version
  try{
    const response=await fetch('examples/lunar-pier.zip')
    if(!response.ok)throw Error('Could not load the sample ZIP.')
    const file=await response.blob()
    if(run===version)await receive(file)
  }catch(e){if(version===run)report('Example unavailable',e.message,'fail')}
}
async function check(){
  reset()
  const run=version
  try{
    let raw=$('draft').value
    if(bytes(raw)>maxBytes)throw Error('The JSON alone exceeds 10 MB.')
    if(!raw.trim())throw Error('Paste a machine first, or load the example.')
    if(raw.trimStart().startsWith('```'))raw=raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'')
    let bundle=pkg
    if($('model').files.length||$('music').files.length){
      const data=JSON.parse(raw)
      const files=new Map(pkg.files),manifest=pkg.manifest??'machine.json'
      for(const key of ['model','music']){
        const file=$(key).files[0]
        if(!file)continue
        if(file.size>maxBytes)throw Error('One attachment alone exceeds 10 MB.')
        const root=folder(manifest)
        let path='assets/'+file.name
        for(let i=2;files.has(root+path);i++)path='assets/'+i+'-'+file.name
        files.set(root+path,new Uint8Array(await file.arrayBuffer()))
        data[key]=path
      }
      raw=encode(data);bundle={files,manifest}
    }
    const {size,errors,data}=review(raw,bundle)
    if(errors.length)throw Error(errors.join('\n'))
    const output=await savePackage(data,bundle)
    if(version!==run)return
    plot(data,size)
    const details=bundle.files?output.blob.size.toLocaleString()+' B zipped · '+size.toLocaleString()+' B unpacked\n':''
    report('Format passed',details+'Centered endpoints · Within time and file limits · Automatic · One player marble\nWatch both camera views to check visibility and media playback.','pass')
    download=output
    $('save').textContent=bundle.files?'Download ZIP ↓':'Download JSON ↓'
    $('save').hidden=false
  }catch(e){if(version===run)report('Needs work',e.message,'fail')}
  if(innerWidth<=820)panel.scrollIntoView({block:'center'})
}
$('check').onclick=check
$('save').onclick=()=>{if(download)downloadFile(download)}
reviews.forEach(input=>input.onchange=()=>$('reply').classList.toggle('done',!!download&&reviews.every(i=>i.checked)))
