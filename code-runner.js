import {resource} from './bundle.js'

// The only script in the iframe is this fixed launcher. No project content
// is interpolated into HTML. The worker has no DOM, cookies or host origin.
const launcher=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src blob: data:; img-src blob: data:; base-uri 'none'; form-action 'none'">
<script>
let worker
addEventListener('message',function start(e){
  if(e.source!==parent||!e.ports[0])return
  removeEventListener('message',start)
  const port=e.ports[0],{source,init}=e.data
  try{
    worker=new Worker(URL.createObjectURL(new Blob([source],{type:'text/javascript'})))
    worker.onerror=event=>parent.postMessage({failure:event.message||'Unable to start the rendering worker.'},'*')
    worker.postMessage(init,[port])
    addEventListener('message',event=>{if(event.source===parent)worker.terminate()})
  }catch(error){port.postMessage({type:'error',message:error.message})}
})
</script>`

let source
async function engine(url){
  if(!source){
    source=fetch(url).then(response=>{
      if(!response.ok)throw Error('Unable to load the Three.js player.')
      return response.text()
    }).catch(error=>{source=null;throw error})
  }
  return source
}

// The host controls time, pause, viewing direction and the mandatory exit.
// Queue only the latest frame so a slower GPU never accumulates a backlog.
export function codeRunner({url,canvas,program,manifest,profile,state,onReady,onError,onSound,onDistance}){
  const iframe=document.createElement('iframe')
  iframe.hidden=true
  iframe.setAttribute('sandbox','allow-scripts')
  iframe.setAttribute('aria-hidden','true')
  iframe.srcdoc=launcher
  const output=canvas.getContext('bitmaprenderer')??canvas.getContext('2d')
  const channel=new MessageChannel(),port=channel.port1
  let disposed=false,ready=false,busy=true,next,watch
  function fail(message){
    if(disposed)return
    dispose()
    onError(String(message||'Unable to preview this level.').slice(0,800))
  }
  const receive=event=>{
    if(event.source===iframe.contentWindow&&event.data?.failure)fail(event.data.failure)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    clearTimeout(watch)
    document.removeEventListener('visibilitychange',visibility)
    removeEventListener('message',receive)
    port.close()
    iframe.contentWindow?.postMessage('stop','*')
    iframe.remove()
    canvas.remove()
  }
  // A background tab can suspend a worker while the timeout still runs.
  function visibility(){
    if(document.hidden)clearTimeout(watch)
    else if(busy)watchdog(ready?5500:18000)
  }
  document.addEventListener('visibilitychange',visibility)
  function watchdog(ms){
    clearTimeout(watch)
    if(document.hidden)return
    watch=setTimeout(()=>fail('The level stopped responding. Check setup, shaders and update().'),ms)
  }
  function render(frame){
    if(disposed)return
    if(busy){
      if(next?.drag&&frame.drag){
        frame.drag.x+=next.drag.x;frame.drag.y+=next.drag.y;frame.drag.zoom+=next.drag.zoom
      }
      next=frame
    }else{
      busy=true
      watchdog(5500)
      port.postMessage(frame)
    }
  }
  port.onmessage=({data})=>{
    if(disposed)return
    if(data?.type==='error')return fail(data.message)
    if(data?.type!=='frame')return
    clearTimeout(watch)
    const {image}=data
    if(!(image instanceof ImageBitmap))return fail('Invalid frame returned by the renderer.')
    if(canvas.width!==image.width||canvas.height!==image.height){canvas.width=image.width;canvas.height=image.height}
    if(output.transferFromImageBitmap)output.transferFromImageBitmap(image)
    else{output.drawImage(image,0,0);image.close()}
    busy=false
    if(!ready){ready=true;onReady()}
    onDistance?.(data.distance)
    if(Array.isArray(data.sounds))for(const hit of data.sounds.slice(0,12))onSound?.(hit)
    if(next){const frame=next;next=null;render(frame)}
  }
  addEventListener('message',receive)
  watchdog(18000)
  iframe.onload=async()=>{
    try{
      const source=await engine(url)
      if(source.trimStart().startsWith('<'))throw Error('Missing engine script.')
      if(disposed)return
      if(!window.OffscreenCanvas)throw Error('This browser needs OffscreenCanvas and WebGL 2 to play JavaScript levels.')
      const init={program,manifest,profile,state}
      iframe.contentWindow.postMessage({source,init},'*',[channel.port2])
    }catch(error){fail(error.message)}
  }
  document.body.append(iframe)
  return {render,dispose}
}

// Cues are resolved against files already present in the ZIP. Author code
// never supplies a URL to the host. A mute, pause or exit cancels late cues.
export function samplePlayer(program,getBus){
  const cache=new Map(),voices=new Set()
  let stopped=false,activeBus
  function silence(){
    for(const voice of voices)voice.stop()
    voices.clear()
    activeBus=null
  }
  async function play(hit){
    const bus=getBus()
    if(!bus||stopped||!hit||typeof hit.path!=='string')return
    if(activeBus!==bus){silence();activeBus=bus}
    if(voices.size>=24)return
    const ctx=bus.context
    try{
      const {raw}=resource(program.files,program.manifest,hit.path)
      if(!cache.has(raw))cache.set(raw,ctx.decodeAudioData(Uint8Array.from(raw).buffer))
      const buffer=await cache.get(raw)
      if(stopped||activeBus!==bus||getBus()!==bus||voices.size>=24)return
      const voice=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
      const clamp=(n,min,max,base)=>Number.isFinite(n)?Math.min(max,Math.max(min,n)):base
      gain.gain.value=clamp(hit.volume,0,1,.5)
      pan.pan.value=clamp(hit.pan,-1,1,0)
      voice.playbackRate.value=clamp(hit.rate,.1,8,1)
      voice.buffer=buffer
      voice.connect(gain).connect(pan).connect(bus)
      voices.add(voice)
      voice.onended=()=>voices.delete(voice)
      voice.start()
    }catch(error){console.warn('Unable to play local cue',error)}
  }
  return {play,silence,dispose(){stopped=true;silence();cache.clear()}}
}
