import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {inspect,encode,maxBytes} from './rules.js'

const text=readFileSync('examples/lunar-pier.json','utf8')
const example=JSON.parse(text)
const test=patch=>inspect(encode({...example,...patch})).errors
assert.deepEqual(test({seconds:20}),[])
assert.deepEqual(test({props:[]}),[])
assert.deepEqual(inspect(text.padEnd(maxBytes)).errors,[])
assert(inspect(text.padEnd(maxBytes+1)).errors.length)
for(const patch of [
  {seconds:20.01},{seconds:0},{seconds:'17'},{marbles:2},{marbles:0},
  {id:'hyperspace'},{controls:'click'},{pov:false},{script:'test'},
  {path:[[1,8,2],...example.path.slice(1)]},{path:example.path.slice(0,-1)},
  {path:[[0,1,1],[0,1.42,2.46]]},{path:[null,null]},
  {music:'https://example.org/song.mp3'},{model:'invalid'},
  {props:[['Bell',0,1,0,1,'waitForClick']]}
])assert(test(patch).length,JSON.stringify(patch))
assert(inspect('{').errors.length)
assert.deepEqual(JSON.parse(readFileSync('ASTRA.txt','utf8').split('\n').find(line=>line.startsWith('{"id"'))),{id:'my-world',title:'My World',author:'Anonymous',seconds:20,entry:'main.js'})
console.log('Timing, entry, exit, size, assets, views, input, identity and prompt checks passed.')

import {openPackage,review,savePackage} from './bundle.js'
import {zipFiles,unzip} from './zip.js'
const sample=await openPackage(readFileSync('examples/lunar-pier.zip'),'example.zip')
const result=review(sample.text,sample)
assert.deepEqual(result.errors,[])
assert.equal(result.models[0].resources.size,2)
assert(result.music.length>100)
const exported=await savePackage({...result.data,title:'New moon'},sample)
assert.equal(exported.name,'lunar-pier.zip')
const reopened=await openPackage(new Uint8Array(await exported.blob.arrayBuffer()),exported.name)
assert.deepEqual(review(reopened.text,reopened).errors,[])
assert.equal(JSON.parse(reopened.text).title,'New moon')
for(const [key,value] of sample.files)if(key!==sample.manifest)assert.deepEqual([...reopened.files.get(key)],[...value])
for(const patch of [{seconds:21},{model:'../../scene.glb'},{model:'https://example.com/a.glb'},{music:'missing.wav'},{music:'credits.txt'},{model:['scene/stars.gltf','missing.glb']}]){
  assert(review(encode({...result.data,...patch}),sample).errors.length)
}
const copy=new Map(sample.files)
copy.delete('Lunar Pier/textures/glaze.png')
assert.match(review(sample.text,{...sample,files:copy}).errors[0],/glaze.png/)
copy.set('oversize.bin',new Uint8Array(maxBytes))
assert.match(review(sample.text,{...sample,files:copy}).errors[0],/10 MB/)
const pack=names=>zipFiles(new Map(names.map(name=>[name,new TextEncoder().encode(text)])))
await assert.rejects(pack(['../machine.json']),/Unsafe/)
for(const names of [['no.txt'],['machine.json','sub/machine.json'],['one.json','two.json']])
  await assert.rejects(openPackage(await pack(names),'ambiguous.zip'),/machine.json/)
const raw=await pack(['my-machine.json'])
assert.equal((await openPackage(raw,'example.zip')).text,text)
const v=new DataView(raw.buffer),offset=v.getUint32(raw.length-6,true)
v.setUint32(offset+16,0,true)
await assert.rejects(unzip(raw),/Corrupt/)
v.setUint32(offset+24,maxBytes+1,true)
await assert.rejects(unzip(raw),/10 MB/)
await assert.rejects(unzip(raw.slice(0,-1)),/Damaged/)
assert.deepEqual(review((await openPackage(Buffer.from(text),'old.json')).text).errors,[])
console.log('ZIP round trip, nested assets, missing files, bad paths, corruption and size checks passed.')

import {motionAt} from './motion.js'
const minimal={id:'a-b',title:'Cloud',author:'Maker',seconds:20}
const motion=[[0,2,4,0],[.5,2,4,0],[1,-3,2,-1,3]]
const plain=d=>inspect(JSON.stringify({...minimal,...d}))
assert.deepEqual(plain({motion}).errors,[])
assert.deepEqual(motionAt(motion,.4),{x:2,y:4,z:0})
assert.deepEqual(motionAt(motion,.75),{x:-.5,y:6,z:-.5})
assert.deepEqual(plain({rails:false,path:[[2,1,-7],[-2,5,-2]]}).errors,[])
for(const patch of [{},{motion,marbles:2},{motion,seconds:20.01},{motion,controls:'steer'},
  {motion,rails:true},{motion,guide:'Seed'},{motion,path:[[0,1,1],[0,2,2]]},
  {motion:[[0,0,2,0],[0,0,1,0]]},{motion:[[0,0,1,0],[1,0,0,0,'bad']]},
  {guide:'Seed'},{motion:[[0,0,1,0],[.7,0,2,1]]},{motion:[null,null]}])
  assert(plain(patch).errors.length,JSON.stringify(patch))
const bloom=await openPackage(readFileSync('examples/moonseed.zip'),'moonseed.zip')
const guide=review(bloom.text,bloom)
assert.deepEqual(guide.errors,[])
assert(!guide.data.path)
assert(review(encode({...guide.data,guide:'Missing'}),bloom).errors.length)
console.log('Free motion, timing, rail-free curves and animated guide checks passed.')
const source=Buffer.from('throw Error("Checker must never execute project code")')
const js=await openPackage(source,'Strange planet.js')
const checked=review(js.text,js)
assert.deepEqual(checked.errors,[])
assert.equal(checked.data.id,'level-strange-planet')
const custom={...checked.data,seconds:20,config:{custom:true}}
assert.deepEqual(review(encode(custom),js).errors,[])
assert(inspect(encode(custom)).errors.length)
for(const patch of [{entry:'missing.js'},{entry:'https://example.com/level.js'},{entry:'machine.json'},{entry:'../main.js'},
  {seconds:20.001},{seconds:0},{controls:'steer'},{pov:false},{marbles:2},{id:'hyperspace'}])
  assert(review(encode({...custom,...patch}),js).errors.length)
const project=await openPackage(readFileSync('examples/undertow.zip'),'undertow.zip')
const ride=review(project.text,project)
assert.deepEqual(ride.errors,[])
assert.equal(ride.program.entry,'main.js')
const again=await savePackage(ride.data,project)
const saved=await openPackage(new Uint8Array(await again.blob.arrayBuffer()),again.name)
for(const [name,bytes] of project.files)assert.deepEqual(bytes,saved.files.get(name))
console.log('JavaScript package checks, script-free inspection and ZIP round trip passed.')

import {checkProject,replyText,timing} from './checks.js'
import published from './stats-floors.js'
assert.deepEqual(checkProject(project.text,project).errors,[])
assert.deepEqual(checkProject(js.text,js).errors,[]) // never execute the module
const badImport=async code=>{
  const pkg=await openPackage(Buffer.from(code),'island.js')
  return checkProject(pkg.text,pkg).errors.join(' ')
}
assert.match(await badImport('import "./missing.js"'),/Missing module/)
assert.match(await badImport('import "./main.js"'),/circular/)
assert.match(await badImport('import "https://example.com/remote.js"'),/inside your project/)
assert.equal(await badImport('import * as T from "three"; import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js"'),'')
const homepage=readFileSync('index.html','utf8')
for(const id of published){
  assert(checkProject(encode({...custom,id}),js).errors.length)
  assert(checkProject(encode({...example,id})).errors.length)
  assert(homepage.includes('https://infinitemarblemachine.com/#floor/'+id+'"'))
}
for(const path of ['README.md','ASTRA.txt','index.html']){
  const body=readFileSync(path,'utf8')
  assert(body.includes('https://infinitemarblemachine.com/#build'))
  assert(body.includes('https://x.com/mxvdl/status/2132837114911871372?s=20'))
  assert(!body.includes('github.io/eternalmarchine'))
}
assert.match(timing(custom),/17\.193 s action/)
assert.match(timing({...custom,seconds:1}),/0\.263 s action/)
assert.match(timing({...example,seconds:9}),/6\.193 s action/)
assert.throws(()=>replyText(custom,'javascript:alert(1)'))
assert.throws(()=>replyText(custom,'https://user:pass@example.com/ride.zip'))
assert.match(replyText(ride.data,'https://example.com/ride.zip'),/Undertow · Spellbound · 16 s\nhttps:\/\/example.com\/ride.zip/)
console.log('Live IDs, workshop links, static imports, timing and reply checks passed.')
