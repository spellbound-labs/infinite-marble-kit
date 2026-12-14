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
assert.deepEqual(JSON.parse(readFileSync('ASTRA.txt','utf8').split('\n').find(line=>line.startsWith('{'))),example)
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
