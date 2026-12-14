// Windows integration test. Serve only the built offline app on an ephemeral origin.
import {createServer} from 'node:http'
import {readFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {fixtures} from './pdf-fixtures.mjs'
async function exercise(){
 const find=s=>document.querySelector(s)
 async function wait(s,test=Boolean){
  for(let i=0;i<120;i++){
   if(test(find(s)))return find(s)
   await new Promise(r=>setTimeout(r,80))
  }
  throw Error(s)
 }
 const click=async s=>(await wait(s)).click()
 const done=result=>fetch('/result',{method:'POST',body:result})
 try{
  if(!sessionStorage.fixture){
   await click('.library nav .upload')
   await click('.paste summary')
   const t=await wait('.paste textarea')
   Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(t,'Fixture092\n\n光波频率与波速的关系 $v=fL$')
   t.dispatchEvent(new Event('input',{bubbles:true}))
   await click('.paste button:enabled')
   await wait('.filename',n=>n?.textContent.includes('Fixture092'))
   await wait('body',()=>sessionStorage.review==='yes')
   sessionStorage.fixture='1'
   location.reload()
  }else{
   await wait('.filename',n=>n?.textContent.includes('Fixture092'))
   await click('[title="页面关联"]')
   await click('.paste summary')
   await wait('.paste pre',n=>n?.textContent.includes('光波频率'))
   await click('.filename')
   await click('[aria-label="删除 Fixture092.md"]')
   await click('.confirmRemoval')
   await wait('.filename',n=>n&&!n.textContent.includes('Fixture092'))
   await click('.library nav .upload')
   const input=await wait('input[type=file]')
   const data=new DataTransfer()
   data.items.add(new File([await (await fetch('/mixed')).blob()],'mixed092.pdf',{type:'application/pdf'}))
   input.files=data.files
   sessionStorage.review=''
   input.dispatchEvent(new Event('change',{bubbles:true}))
   await wait('body',()=>sessionStorage.review==='ocr')
   await done('PASS')
  }
 }catch(e){await done('FAIL '+e.message)}
}
const html=readFileSync('../Physics-Companion.html','utf8').replace('</body>',()=>'<script>('+exercise.toString()+')()</script></body>')
const server=createServer(async(req,res)=>{
 let body=''
 for await(const part of req)body+=part
 if(req.url==='/result'){
  console.log(body)
  res.end()
  finish(body==='PASS')
 }else if(req.url==='/mixed')res.end(fixtures().mixed)
 else if(req.url.startsWith('/api/')){
  res.setHeader('Content-Type','application/json')
  if(req.url.startsWith('/api/ocr'))res.end(JSON.stringify({text:'模拟扫描文字包含振动周期与回复力'}))
  else if(req.url==='/api/classify'){
   const payload=JSON.parse(body)
   console.log('mock classification',payload.title,payload.excerpts.length)
   res.end(JSON.stringify({primary:'光学',fields:['光学'],confidence:'high'}))
  }else res.end('{}')
 }else{
  res.setHeader('Content-Type','text/html;charset=utf-8')
  res.end(html.replace('<head>',()=>'<head><meta charset="utf-8"><script>const nativeFetch=fetch;window.fetch=async(u,o)=>{const r=await nativeFetch(u,o);if(u==="/api/classify")sessionStorage.review=o.body.includes("模拟扫描文字")?"ocr":"yes";return r}</script>'))
 }
})
server.listen(0,'127.0.0.1',()=>{
 const profile=mkdtempSync(join(tmpdir(),'Physics092-'))
 const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--no-first-run','--disable-background-networking','--disable-gpu','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port+'/knowledge'],{windowsHide:true,stdio:'ignore'})
 globalThis.finish=ok=>{edge.kill();server.closeAllConnections();server.close();process.exitCode=ok?0:1;clearTimeout(timer)}
 const timer=setTimeout(()=>finish(false),30000)
})
