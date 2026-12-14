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
