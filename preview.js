import {codeRunner,samplePlayer} from './code-runner.js?v=code1'
import {codeTiming} from './rules.js?v=code1'

const $=id=>document.getElementById(id)
const profile={id:'EM-171FE006',color:'#ffbb58',finish:2,trail:2,glow:72,wear:23}
const tier={layers:4,segments:80,dpr:1.5,pixels:1800000,samples:2,steps:56}

export function preview({manifest,program,music},pov){
  const dialog=$('playback'),screen=$('screen'),status=$('progress')
  const {arrival,duration,release,tunnel}=codeTiming(manifest.seconds)
  $('now').textContent=manifest.title
  const label=()=>$('flip').textContent=pov?'Overview':'Marble POV'
  label()
  $('flip').onclick=()=>{pov=!pov;label()}
  $('stop').onclick=()=>dialog.close()
  const canvas=document.createElement('canvas')
  screen.replaceChildren(canvas)
  dialog.showModal()
  status.textContent='Starting isolated preview…'
  let elapsed=0,previous=0,animation,stopped=false,track
  const audio=new AudioContext()
  audio.resume()
  const sound=samplePlayer(program,()=>audio.destination)
  const backing=music?audio.decodeAudioData(Uint8Array.from(music).buffer).catch(()=>null):null
  function state(){
    const width=screen.clientWidth,height=screen.clientHeight
    const scale=Math.min(devicePixelRatio,tier.dpr,Math.sqrt(tier.pixels/(width*height)))
    return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale)),time:elapsed,pov,tier}
  }
  function stop(){
    if(stopped)return
    stopped=true
    cancelAnimationFrame(animation)
    runner.dispose();sound.dispose()
    audio.close()
  }
  function tick(ms){
    if(previous)elapsed+=Math.min(.15,(ms-previous)/1000)
    previous=ms
    if(elapsed>=arrival+duration+release){
      stop()
      status.textContent='Preview complete · '+tunnel.toFixed(2)+' s reserved for the shared tunnel. Open the workshop to see the handoff.'
      return
    }
    status.textContent=elapsed.toFixed(1)+' s · '+(elapsed<arrival?'Centered drop':elapsed<arrival+duration?'Playing':'Release')
    runner.render(state())
    animation=requestAnimationFrame(tick)
  }
  const runner=codeRunner({url:'./engine.js?v=code1',canvas,program,manifest,profile,state:state(),onSound:sound.play,
    async onReady(){
      if(backing){
        const buffer=await backing
        if(stopped)return
        if(!buffer){stop();status.textContent='Unable to decode the backing track.';return}
        track=audio.createBufferSource()
        track.buffer=buffer
        track.connect(audio.destination)
        track.start()
      }
      animation=requestAnimationFrame(tick)
    },
    onError(message){stop();status.textContent=message}
  })
  dialog.onclose=stop
}
