import {inspect,encode,bytes,maxBytes} from './rules.js'
const $=id=>document.getElementById(id)
const load=async path=>(await fetch(path)).text()
const [prompt,example]=await Promise.all([load('ASTRA.txt'),load('examples/lunar-pier.json')])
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
$('sample').onclick=()=>{$('clear').click();$('draft').value=example;check()}
$('open').onclick=()=>$('file').click()
$('file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value='';$('clear').click();$('draft').value=''
  if(file.size>maxBytes)return report('Over limit','File exceeds 10,000,000 bytes.','fail')
  $('draft').value=await file.text();check()
}
function attach(file,type){
  if(file.size>maxBytes)throw Error('One attachment alone exceeds 10 MB.')
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onerror=()=>reject(reader.error)
    reader.onload=()=>resolve('data:'+type+';base64,'+reader.result.split(',')[1])
    reader.readAsDataURL(file)
  })
}
async function check(){
  reset()
  const run=version
  try{
    const raw=$('draft').value
    if(bytes(raw)>maxBytes)throw Error('The JSON alone exceeds 10 MB.')
    if(!raw.trim())throw Error('Paste a machine first, or load the example.')
    const data=JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''))
    for(const [key,type] of [['model','model/gltf-binary'],['music','audio/mpeg']]){
      const file=$(key).files[0]
      if(file)data[key]=await attach(file,type)
    }
    if(version!==run)return
    const text=encode(data),{size,errors}=inspect(text)
    if(errors.length)throw Error(errors.join('\n'))
    plot(data,size)
    report('Format passed','Centered endpoints · Within time and file limits · Automatic · One player marble\nWatch both camera views to check visibility and media playback.','pass')
    download={text,name:data.id+'.json'};$('save').hidden=false
  }catch(e){if(version===run)report('Needs work',e.message,'fail')}
  if(innerWidth<=820)panel.scrollIntoView({block:'center'})
}
$('check').onclick=check
$('save').onclick=()=>{
  if(!download)return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([download.text],{type:'application/json'}))
  a.download=download.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
reviews.forEach(input=>input.onchange=()=>$('reply').classList.toggle('done',!!download&&reviews.every(i=>i.checked)))
