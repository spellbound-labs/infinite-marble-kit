import {statSync,readFileSync} from 'node:fs'
import {inspect,maxBytes} from './rules.js'

const files=process.argv.slice(2)
if(!files.length){
  console.error('Usage: node check.mjs machine.json [another.json ...]')
  process.exitCode=2
}
for(const file of files){
  try{
    const stat=statSync(file)
    if(!stat.isFile())throw Error('Choose a single portable JSON file.')
    if(stat.size>maxBytes)throw Error('Over 10 MB. The complete file is '+stat.size+' bytes.')
    const {errors,data}=inspect(new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(file)))
    if(errors.length)throw Error(errors.join('\n  '))
    console.log('PASS',file,'·',stat.size,'bytes ·',data.seconds,'s total · centered · automatic · one player marble')
    console.log('Watch overview and POV for visibility, camera clearance and audio before replying to the announcement tweet.')
  }catch(error){
    process.exitCode=1
    console.error('FAIL',file,'\n  '+error.message)
  }
}
