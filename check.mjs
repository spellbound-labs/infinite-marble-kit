import {statSync,readFileSync} from 'node:fs'
import {maxBytes} from './rules.js'
import {openPackage,review} from './bundle.js'

const files=process.argv.slice(2)
if(!files.length){
  console.error('Usage: node check.mjs machine.zip [main.js machine.json ...]')
  process.exitCode=2
}
for(const file of files){
  try{
    const stat=statSync(file)
    if(!stat.isFile())throw Error('Choose a JS, ZIP or JSON file.')
    if(stat.size>maxBytes)throw Error('Over 10 MB. The complete file is '+stat.size+' bytes.')
    const pkg=await openPackage(readFileSync(file),file)
    const {errors,data,size}=review(pkg.text,pkg)
    if(errors.length)throw Error(errors.join('\n  '))
    console.log(data.entry?'PACKAGE OK':'PASS',file,'·',stat.size,'bytes ·',...(pkg.files?[size,'unpacked bytes ·']:[]),data.seconds,data.entry?'s total · JS not executed. Play both previews.':'s total · centered · automatic · one player marble')
    console.log('Watch overview and POV for visibility, camera clearance and audio before replying to the announcement tweet.')
  }catch(error){
    process.exitCode=1
    console.error('FAIL',file,'\n  '+error.message)
  }
}
