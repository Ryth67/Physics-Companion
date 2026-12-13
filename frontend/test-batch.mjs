import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const {batchTask,recoverable}=await vite.ssrLoadModule('/src/batch.js')
 const pages=[
  {status:'blank',raw:''},
  {status:'text',raw:'x=1'},
  {status:'text',raw:'保留',corrected:true,ocrCandidate:true},
  {status:'text',raw:'旧',ocr:true},
  {status:'text',raw:'乱码',quality:'疑似乱码'},
  ...Array.from({length:120},(_,n)=>({status:'scan',raw:'',pageNumber:n+6}))
 ]
 let inFlight=0,max=0,closed=0,last
 const open=async()=>({destroy:()=>closed++})
 const read=async(_,i)=>{
  max=Math.max(max,++inFlight)
  await Promise.resolve()
  inFlight--
  if(i===6)throw Error('failed')
  return 'OCR '+i
 }
 const task=batchTask({pages},s=>last=s,null,open,read)
 task.pause()
 const running=task.run()
 await new Promise(resolve=>setTimeout(resolve,15))
 assert.equal(last.completed,0)
 assert.ok(last.paused)
 task.resume()
 const result=await running
 assert.equal(max,1)
 assert.equal(closed,1)
 assert.equal(result.completed,120)
 assert.equal(last.review,121)
 assert.deepEqual(last.failures,[{i:6,reason:'failed'}])
 assert.deepEqual(result.pages.slice(0,4),pages.slice(0,4))
 assert.equal(result.pages[4].originalRaw,'乱码')
 assert.equal(result.pages[4].corrected,false)
 assert.equal(result.pages[4].ocr,true)
 const retry=batchTask(result,()=>{},[6],open,async()=> '重试')
 const done=await retry.run()
 assert.equal(done.completed,1)
 assert.equal(done.pages[6].raw,'重试')
 const stop=batchTask({pages},s=>{if(s.completed===3)stop.cancel()},null,open,async()=> 'OK')
 const partial=await stop.run()
 assert.equal(partial.completed,3)
 assert.equal(partial.cancelled,true)
 assert.equal(closed,3)
 assert.equal(pages[4].raw,'乱码')
 const source={id:'test',revision:'v1',pages}
 const saved={schema:1,id:'test',revision:'v1',total:pages.length,status:'Processing',done:[{i:4,text:'第一段'}],pending:[4,5,5,2,3],failures:[]}
 assert.ok(recoverable(saved,source))
 assert.ok(!recoverable(saved,{...source,revision:'edited'}))
 const seen=[]
 const resumed=await batchTask(source,()=>{},null,open,async(_,i)=>{seen.push(i);return '第二段'},{saved}).run()
 assert.deepEqual(seen,[5])
 assert.equal(resumed.pages[4].text,'第一段')
 assert.equal(resumed.pages[2].corrected,true)
 assert.equal(resumed.completed,2)
 console.log('Checkpoint deduplication, revision rejection and correction protection passed')
 console.log('Batch OCR: 125 pages, serial execution, skip, pause/resume, retry, cancel and original preservation passed')
}finally{await vite.close()}
