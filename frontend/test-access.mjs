import assert from 'node:assert/strict'
import {allowed,bindService,choose,consent} from './src/access.js'
const entries=new Map([['pc-auto-classification','on']])
globalThis.window={location:{protocol:'http:'},localStorage:{
 getItem:key=>entries.get(key),setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)
}}
bindService({configured:false})
assert.throws(()=>consent('check'))
bindService({configured:true,destination:'first'})
for(const key of ['classify','tutor'])assert.throws(()=>consent(key))
choose('classify',true)
assert.equal(consent('classify')['X-Physics-Consent'],'classify:first')
assert.equal(allowed('tutor'),false)
choose('tutor',true)
choose('classify',false)
assert.throws(()=>consent('classify'))
assert.equal(allowed('tutor'),true)
bindService({configured:true,destination:'second'})
assert.throws(()=>consent('tutor'))
bindService({configured:true,destination:'first'})
assert.equal(allowed('tutor'),true)
window.location.protocol='file:'
assert.equal(allowed('tutor'),false)
console.log('No key, independent opt-in, revoke, destination change and file mode passed')
