// Exercise a copy of the final HTML using file: and a disposable browser profile.
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'

async function test(endpoint){
 const requests=[]
 const fetchLocal=window.fetch
 window.fetch=(url,...args)=>{
  if(!String(url).startsWith('data:')&&!String(url).startsWith('blob:'))requests.push(String(url))
  return fetchLocal(url,...args)
 }
 const wait=async select=>{
  for(let i=0;i<150;i++){
   const node=document.querySelector(select)
   if(node)return node
   await new Promise(done=>setTimeout(done,80))
  }
  throw Error('Missing '+select)
 }
 let status='PASS'
 try{
  if(location.protocol!=='file:')throw Error('Expected file mode')
  const welcome=await wait('.firstUse')
  if(welcome.querySelectorAll('button').length!==1)throw Error('Unexpected online setup')
  welcome.querySelector('button').click()
  ;(await wait('[title=用户设置]')).click()
  const box=await wait('.preferences input[type=checkbox]')
  if(!box.disabled||box.checked)throw Error('Online checkbox')
  if(!document.querySelector('.preferences').textContent.includes('Cole Bemis'))throw Error('Missing notices')
  ;(await wait('.brand')).click()
  const field=await wait('[aria-label=物理问题]')
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(field,'弹簧振子的振动周期怎么求？')
  field.dispatchEvent(new Event('input',{bubbles:true}))
  ;(await wait('.send:enabled')).click()
  const answer=await wait('.tutorAnswer')
  if(!answer.textContent.includes('周期')||!answer.querySelector('.katex'))throw Error('Local answer')
  if(requests.length)throw Error('Unexpected network request')
 }catch(error){status=error.message}
 // Only report a test result to the ephemeral loopback listener.
 location.href=endpoint+'?result='+encodeURIComponent(status)
}
const html=readFileSync(process.env.PC_OFFLINE_OUTPUT||'../Physics-Companion.html','utf8')
const server=createServer((req,res)=>{
 const value=new URL(req.url,'http://localhost').searchParams.get('result')
 res.end()
 if(value)finish(value)
})
const dir=mkdtempSync(join(tmpdir(),'PC-Release-'))
const path=join(dir,'test.html')
let browser,timer
function finish(result){
 console.log(result)
 process.exitCode=result==='PASS'?0:1
 clearTimeout(timer)
 browser?.kill()
 server.closeAllConnections()
 server.close()
}
server.listen(0,'127.0.0.1',()=>{
 const endpoint='http://127.0.0.1:'+server.address().port
 writeFileSync(path,html.replace('</body>',()=>'<script>('+test.toString()+')('+JSON.stringify(endpoint)+')</script></body>'))
 browser=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ['--headless','--no-first-run','--disable-background-networking','--disable-gpu','--user-data-dir='+join(dir,'profile'),pathToFileURL(path).href],
  {stdio:'ignore',windowsHide:true})
 timer=setTimeout(()=>finish('Edge test timed out'),35000)
})
