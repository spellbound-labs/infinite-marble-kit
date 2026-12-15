import {review} from './bundle.js?v=live1'
import {linkModule} from './imports.js'
import {codeTiming,dropTime,fallTime,shaftTime,overhead} from './rules.js'
import published from './stats-floors.js'

// Resolve the exact module graph the player will request. Use placeholder
// URLs and discard the output. Only an explicit preview runs user code.
const provided=new Map(['three','three/addons/loaders/GLTFLoader.js'].map(name=>[name,'blob:library']))
export function checkProject(text,pkg){
  const result=review(text,pkg)
  const {errors,data,program}=result
  if(!errors.length&&published.includes(data.id))errors.push('The live tour already has “'+data.id+'”. Give this machine a different id.')
  if(!errors.length&&program){
    try{linkModule(program.files,program.entry,provided,()=>'blob:checked')}
    catch(error){errors.push('Check your JavaScript imports. '+error.message)}
  }
  return result
}

export function timing(data){
  const {arrival,duration,release,tunnel}=data.entry?codeTiming(data.seconds):
    {arrival:dropTime,duration:data.seconds-overhead,release:fallTime,tunnel:shaftTime}
  const seconds=n=>Number(n.toFixed(3))+' s'
  return [seconds(arrival)+' entry',seconds(duration)+' action',seconds(release)+' release',seconds(tunnel)+' tunnel'].join(' · ')
}

export function replyText({title,author,seconds},url){
  const link=new URL(url)
  if(!['http:','https:'].includes(link.protocol)||link.username||link.password)throw Error('Use a public download link.')
  return 'My machine for Infinite Marble Machine\n'+title+' · '+author+' · '+seconds+' s\n'+link.href
}
