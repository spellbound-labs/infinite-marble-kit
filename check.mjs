import {statSync,readFileSync} from 'node:fs'
import {maxBytes} from './rules.js'
import {openPackage} from './bundle.js'
import {checkProject,timing} from './checks.js'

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
    const {errors,data,size}=checkProject(pkg.text,pkg)
    if(errors.length)throw Error(errors.join('\n  '))
    console.log(data.entry?'PACKAGE OK':'PASS',file,'·',stat.size,'bytes ·',...(pkg.files?[size,'unpacked bytes ·']:[]),data.seconds,data.entry?'s total · JS not executed. Play both previews.':'s total · centered · automatic · one player marble')
    console.log(data.title,'·',data.author,'·',data.id,'\n'+timing(data))
    console.log('Test both views and audio at https://infinitemarblemachine.com/#build and reply with a video and public download link at https://x.com/mxvdl/status/2132837114911871372?s=20')
  }catch(error){
    process.exitCode=1
    console.error('FAIL',file,'\n  '+error.message)
  }
}
