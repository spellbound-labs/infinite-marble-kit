import {encode,bytes,maxBytes,dropTime,overhead} from './rules.js?v=code1'
import {motionAt,freeRide} from './motion.js'
import {bindUpload,openPackage,savePackage,downloadFile,folder} from './bundle.js?v=live1'
import {checkProject,timing,replyText} from './checks.js'
const $=id=>document.getElementById(id)
const load=async path=>(await fetch(path)).text()
const [prompt,example]=await Promise.all([load('ASTRA.txt?v=live1'),load('examples/aftertouch.json')])
const panel=document.querySelector('.panel')
const reviews=[...document.querySelectorAll('.review')]
const report=(status,message,result='')=>{
  $('status').textContent=status;$('report').textContent=message
  panel.dataset.result=result
}
let download,program,checked,version=0
function reset(){
  $('program').hidden=true;program=null
  version++;download=null;$('save').hidden=true
  checked=null
  $('submission').hidden=true
  $('downloadLink').value=$('replyStatus').textContent=''
  reviews.forEach(input=>input.checked=false)
  $('reply').classList.remove('done')
  report('Draft','Check the current file before downloading.')
  $('guide').hidden=$('map').hidden=true
  $('ball').replaceChildren()
  for(const id of ['time','size','name'])$(id).textContent=''
}
function plot(data,length){
  $('program').hidden=!data.entry
  if(data.entry){
    $('map').hidden=$('guide').hidden=true
    $('plotLabel').textContent='Custom code'
    $('entry').textContent=data.entry
    $('name').textContent=data.title
    $('time').textContent=data.seconds+' s'
    $('size').textContent=length.toLocaleString()+' B'
    return
  }
  $('guide').hidden=!data.guide
  $('map').hidden=!!data.guide
  $('plotLabel').textContent=data.guide?'Movement · 3D model':data.motion?'Timed motion · front view':'Curve · front view'
  $('time').textContent=data.seconds+' s'
  $('size').textContent=length.toLocaleString()+' B'
  $('name').textContent=data.title
  // Project the same centripetal Catmull-Rom points used by the player.
  if(data.guide){
    $('guideName').textContent=data.guide
    $('examplePlay').hidden=!showingDemo
    return
  }
  const timed=data.motion!=null
  const times=Array.from({length:301},(_,i)=>i/300)
  const pts=timed?times.map(t=>{
    const {x,y,z}=motionAt(data.motion,t)
    return [x,y,z]
  }):data.path
  let cx=0,cy=5,scale=1
  if(freeRide(data)){
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
    cx=(Math.min(...xs)+Math.max(...xs))/2
    cy=(Math.min(...ys)+Math.max(...ys))/2
    scale=Math.min(12/Math.max(.01,Math.max(...xs)-Math.min(...xs)),9/Math.max(.01,Math.max(...ys)-Math.min(...ys)))
  }
  const gap=(a,b)=>Math.sqrt(Math.hypot(...a.map((v,k)=>v-b[k])))
  const reflect=(a,b)=>a.map((v,k)=>2*v-b[k])
  const xy=p=>((p[0]-cx)*scale)+' '+(5-(p[1]-cy)*scale)
  function handle(a,b,c,dist){
    const l=gap(a,b),r=gap(b,c)
    return b.map((v,k)=>v+dist*((v-a[k])/l-(c[k]-a[k])/(l+r)+(c[k]-v)/r)/3)
  }
  let path='M0 -1 L'+xy(pts[0])
  for(let i=1;i<pts.length;i++){
    const b=pts[i-1],c=pts[i],d=gap(b,c)
    if(timed||!d||!gap(pts[i-2]??c,b)||!gap(c,pts[i+1]??b)){
      path+=' L'+xy(c)
      continue
    }
    const start=handle(pts[i-2]??reflect(b,c),b,c,d)
    const end=handle(b,c,pts[i+1]??reflect(c,b),-d)
    path+=' C'+xy(start)+' '+xy(end)+' '+xy(c)
  }
  path+=' L0 11'
  for(const key of ['rail','glow'])$(key).setAttribute('d',path)
  const ball=$('ball')
  ball.replaceChildren();ball.removeAttribute('cy')
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    ball.setAttribute('cy','8.58');return
  }
  const motion=document.createElementNS('http://www.w3.org/2000/svg','animateMotion')
  if(timed){
    motion.setAttribute('values',['0 -1',...pts.map(xy),'0 11'].join(';'))
    motion.setAttribute('calcMode','linear')
    motion.setAttribute('keyTimes',[0,...times.map(t=>(dropTime+t*(data.seconds-overhead))/data.seconds),1].join(';'))
  }else motion.setAttribute('path',path)
  motion.setAttribute('dur',data.seconds+'s')
  motion.setAttribute('repeatCount','indefinite')
  ball.append(motion);motion.beginElement()
}
let showingDemo=false
plot(JSON.parse(example),bytes(example))
$('copy').onclick=async()=>{
  const text=prompt.replace('{{idea}}',()=>$('idea').value.trim()||'Surprise me.')
  try{await navigator.clipboard.writeText(text);$('copy').textContent='Copied · Paste into Astra'}
  catch{const box=document.createElement('textarea');box.value=text;$('copy').after(box);box.select()}
}
$('idea').oninput=()=>$('copy').textContent='Copy Astra prompt ↗'
$('draft').oninput=()=>{showingDemo=false;reset()}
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
async function receive(file,demo=false){
  reset()
  const run=version
  report('Opening','Reading your project…')
  try{
    if(file.size>maxBytes)throw Error('Choose a JS, ZIP or JSON up to 10 MB.')
    const next=await openPackage(new Uint8Array(await file.arrayBuffer()),file.name)
    if(run!==version)return
    showingDemo=demo
    project(next)
    await check()
  }catch(e){if(version===run)report('Needs work',e.message,'fail')}
}
bindUpload($('open'),$('file'),receive)
$('beats').onclick=()=>{showingDemo=false;project({text:example});check()}
$('codeDemo').onclick=()=>exampleZip('undertow')
$('sample').onclick=()=>exampleZip('moonseed')
$('classic').onclick=()=>exampleZip('lunar-pier')
async function exampleZip(id){
  reset()
  const run=version
  try{
    const response=await fetch('examples/'+id+'.zip')
    if(!response.ok)throw Error('Could not load the sample ZIP.')
    const file=await response.blob()
    if(run===version)await receive(file,id==='moonseed')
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
    if(version!==run)return
    const {size,errors,data,program:source,music}=checkProject(raw,bundle)
    if(errors.length)throw Error(errors.join('\n'))
    report('Packing','Preparing your download…')
    const output=await savePackage(data,bundle)
    if(version!==run)return
    plot(data,size)
    const details=data.author+' · '+data.id+'\n'+timing(data)+'\n'+
      (bundle.files?output.blob.size.toLocaleString()+' B zipped · '+size.toLocaleString()+' B unpacked\n':'')
    if(source){
      program={manifest:data,program:source,music}
      report('Package checked',details+'Entry and imports resolved. Code has not run. Play both views to check movement, assets and audio.','pass')
    }else report('Format passed',details+'Centered endpoints · Within time and file limits · Automatic · One player marble\nWatch both camera views to check visibility and media playback.','pass')
    download=output
    checked=data
    $('submission').hidden=false
    $('save').textContent=bundle.files?'Download ZIP ↓':'Download JSON ↓'
    $('save').hidden=false
  }catch(e){if(version===run)report('Needs work',e.message,'fail')}
  if(innerWidth<=820)panel.scrollIntoView({block:'center'})
}
$('check').onclick=check
$('save').onclick=()=>{if(download)downloadFile(download)}
reviews.forEach(input=>input.onchange=()=>$('reply').classList.toggle('done',!!download&&reviews.every(i=>i.checked)))

$('downloadLink').oninput=()=>$('replyStatus').textContent=''
$('copyReply').onclick=async()=>{
  if(!checked)return
  let text
  try{text=replyText(checked,$('downloadLink').value.trim())}
  catch{$('replyStatus').textContent='Enter a public http or https link.';return}
  try{
    await navigator.clipboard.writeText(text)
    $('replyStatus').textContent='Copied. Paste into your reply on X and attach the video.'
  }catch{$('replyStatus').textContent=text}
}
import {preview} from './preview.js?v=live1'
$('runWide').onclick=()=>preview(program,false)
$('runPov').onclick=()=>preview(program,true)
