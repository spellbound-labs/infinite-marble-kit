import {codeRunner,samplePlayer} from './code-runner.js?v=live1'
import {codeTiming} from './rules.js?v=code1'
import {tiers} from './quality.js'

const $=id=>document.getElementById(id)
const profiles={
  stardust:{id:'EM-171FE006',color:'#ffbb58',finish:2,trail:2,glow:72,wear:23},
  opaline:{id:'EM-18FC4D80',color:'#68ceff',finish:0,trail:3,glow:0,wear:52},
  prism:{id:'EM-89DE60F1',color:'#fe82b2',finish:5,trail:0,glow:100,wear:0}
}

export function preview({manifest,program,music},pov){
  const dialog=$('playback'),screen=$('screen'),status=$('progress')
  const tier=tiers[$('quality').value],profile=profiles[$('marble').value]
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
  let elapsed=0,previous=0,animation,stopped=false,track,meters=0
  const audio=new AudioContext()
  audio.resume()
  const sound=samplePlayer(program,()=>audio.destination)
  const backing=music?audio.decodeAudioData(Uint8Array.from(music).buffer).catch(()=>null):null
  function visibility(){
    previous=0
    if(document.hidden)audio.suspend()
    else audio.resume()
  }
  document.addEventListener('visibilitychange',visibility)
  function state(){
    const width=screen.clientWidth,height=screen.clientHeight
    const scale=Math.min(devicePixelRatio,tier.dpr,Math.sqrt(tier.pixels/(width*height)))
    return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale)),time:elapsed,pov,tier}
  }
  function stop(){
    if(stopped)return
    stopped=true
    document.removeEventListener('visibilitychange',visibility)
    cancelAnimationFrame(animation)
    runner.dispose();sound.dispose()
    audio.close()
  }
  function tick(ms){
    if(stopped)return
    if(document.hidden){animation=requestAnimationFrame(tick);return}
    if(previous)elapsed+=Math.min(.15,(ms-previous)/1000)
    previous=ms
    if(elapsed>=arrival+duration+release){
      stop()
      status.textContent='Preview complete · '+meters.toFixed(1)+' m traveled · '+tunnel.toFixed(2)+' s reserved for the tunnel. See the handoff in the workshop.'
      if(!meters)status.textContent+=' No marble movement measured. Check marble.position in update().'
      return
    }
    status.textContent=elapsed.toFixed(1)+' s · '+meters.toFixed(1)+' m · '+(elapsed<arrival?'Centered drop':elapsed<arrival+duration?'Playing':'Release')
    runner.render(state())
    animation=requestAnimationFrame(tick)
  }
  const runner=codeRunner({url:'./engine.js?v=live1',canvas,program,manifest,profile,state:state(),onSound:sound.play,
    onDistance(delta){if(Number.isFinite(delta)&&delta>0)meters+=delta},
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
