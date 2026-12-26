// Windows integration test. Serve only the built offline app on an ephemeral origin.
import {createServer} from 'node:http'
import {readFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {fixtures} from './pdf-fixtures.mjs'
async function exercise(){
 if(window!==window.top)return
 const find=s=>document.querySelector(s)
 async function wait(s,test=Boolean){
  for(let i=0;i<120;i++){
   if(test(find(s)))return find(s)
   await new Promise(r=>setTimeout(r,80))
  }
  throw Error(s+' '+sessionStorage.fixture+' '+(find('[role=alert]')?.textContent||'no alert')+' '+location.pathname)
 }
 const click=async s=>(await wait(s)).click()
 const done=result=>fetch('/result',{method:'POST',body:result})
 try{
  if(sessionStorage.fixture==='free'){
   await wait('.workspace .promptRow',n=>n?.textContent.includes('频域平移'))
   const field=find('[aria-label="物理问题"]')
   Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(field,'解释氢原子自旋')
   field.dispatchEvent(new Event('input',{bubbles:true}))
   await wait('body',()=>!find('.workspace .promptRow'))
   await click('.send:enabled')
   await wait('article',n=>n?.textContent.includes('自由提问已接收'))
   const small=document.createElement('iframe')
   small.style.cssText='width:390px;height:844px;border:0;position:fixed;top:0;left:0'
   small.src='/'
   document.body.appendChild(small)
   await wait('iframe',node=>node?.contentDocument?.querySelector('.workspace .promptRow button'))
   const doc=small.contentDocument
   const bar=doc.querySelector('.workspace .promptRow')
   if(small.contentWindow.innerWidth!==390||doc.documentElement.scrollWidth>390||
    bar.children.length>3||bar.getBoundingClientRect().bottom>doc.querySelector('.composer').getBoundingClientRect().top+1)
    throw Error('mobile suggestion placement')
   if(!bar.textContent.includes('频域平移'))throw Error('mobile reading context')
   await done('PASS')
  }else if(sessionStorage.fixture==='resume'){
   const row=await wait('.reader .promptRow',n=>n?.textContent.includes('频域平移'))
   if(row.children.length>3||find('[aria-label="跳转页码"]').value!=='2')throw Error('resume section')
   const math=await wait('.paper .katex-html .base')
   const range=document.createRange()
   range.selectNodeContents(math)
   const selection=getSelection()
   selection.removeAllRanges()
   selection.addRange(range)
   await wait('.reader .promptRow button',n=>n?.title.includes('「G(k)=F(k-a)」'))
   await click('.reader .focusAction')
   await wait('.reader .focusStep summary',n=>n?.textContent.includes('选段'))
   await wait('.reader .focusHints',n=>n?.textContent.includes('合并指数'))
   await click('.reader .promptRow button')
   await wait('article',n=>n?.textContent.includes('平移方向如何确定'))
   await click('.physicsReview button')
   await wait('.physicsReview blockquote',n=>n?.textContent==='平移方向')
   sessionStorage.fixture='free'
   location.href='/'
  }else if(sessionStorage.fixture==='personal'){
   await click('.library nav .upload')
   await click('.paste summary')
   const t=await wait('.paste textarea')
   Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(t,'第一章 傅里叶变换\n变换的定义与约定。\n\n第二章 频域平移\n空间调制后的频谱 $G(k)=F(k-a)$')
   t.dispatchEvent(new Event('input',{bubbles:true}))
   await click('.paste button:enabled')
   await wait('.reader .promptRow',n=>n?.textContent.includes('傅里叶变换'))
   await click('[title="下一页"]')
   await wait('.reader .promptRow',n=>n?.textContent.includes('频域平移'))
   sessionStorage.fixture='resume'
   location.href='/knowledge'
  }else if(sessionStorage.fixture==='tutor'){
   await wait('.composer',n=>n?.textContent.includes('mixed092.pdf'))
   const t=await wait('[aria-label="物理问题"]')
   Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(t,'请解释加速度')
   t.dispatchEvent(new Event('input',{bubbles:true}))
   await click('.send:enabled')
   await click('.lectureLink')
   await wait('.reader .sheet:nth-child(4) .matched',n=>n?.textContent.includes('Acceleration'))
   await click('[title="关闭阅读器"]')
   async function submit(text,expected){
    const field=await wait('[aria-label="物理问题"]:enabled')
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(field,text)
    field.dispatchEvent(new Event('input',{bubbles:true}))
    await click('.send:enabled')
    await wait('article',n=>n?.textContent.includes(expected))
   }
   await submit('帮我复习这一章','速度不变时加速度是多少')
   await submit('等于速度','混淆速度和加速度')
   await click('[title="对话历史"]')
   await click('.learningRecords > summary')
   await click('.learningRecords details summary')
   const gap=await wait('.learningRecords textarea[name=gap]',n=>n?.value==='混淆速度和加速度')
   gap.value='复习变化率'
   await click('.learningRecords form button')
   const records=()=>Object.values(JSON.parse(localStorage.getItem('pc-conversations'))).flatMap(c=>c.messages)
   await wait('article',()=>records().some(m=>m.learning?.gap==='复习变化率'))
   await wait('.reviewQueue',n=>n?.textContent.includes('复习变化率'))
   await click('.learningRecords > button')
   await click('.learningRecords .confirmRemoval')
   await wait('article',()=>records().some(m=>m.q==='等于速度')&&!records().some(m=>m.learning))
   sessionStorage.fixture='personal'
   location.href='/knowledge'
  }else if(!sessionStorage.fixture){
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
   await click('[title="检索讲义"]')
   const field=await wait('input[type="search"]')
   Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,'Acceleration')
   field.dispatchEvent(new Event('input',{bubbles:true}))
   const hit=await wait('[title="围绕命中片段提问"]')
   sessionStorage.fixture='tutor'
   location.href=hit.href
  }
 }catch(e){await done('FAIL '+e.message)}
}
const html=readFileSync(process.env.PC_OFFLINE_OUTPUT||'../Physics-Companion.html','utf8').replace('</body>',()=>'<script>('+exercise.toString()+')()</script></body>')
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
  if(req.url==='/api/status')return res.end(JSON.stringify({configured:true,host:'mock',destination:'demo',model:'deepseek-flash'}))
  if(req.url==='/api/focus'){
   const job=JSON.parse(body)
   if(job.selection!=='G(k)=F(k-a)'||!job.sources.some(s=>s.text.includes('频域平移')))return res.end('{}')
   return res.end(JSON.stringify({step:'合并指数',steps:[{source:1,quote:job.selection,reason:'核对频移'}],questions:['G(k)=F(k-a) 的平移方向如何确定？']}))
  }
  if(req.url==='/api/physics-review'){
   if(!JSON.parse(body).answer.includes('平移方向'))return res.end('{}')
   return res.end(JSON.stringify({items:[{kind:'符号',quote:'平移方向',finding:'核对指数符号'}]}))
  }
  if(req.url==='/api/tutor'){
   const job=JSON.parse(body)
   const first=job.fragments[0]
   if(job.question==='解释氢原子自旋'){
    if(job.coaching||job.instruction.includes('讲义位置和学习线索')||job.history.length||first?.reason==='指定页')return res.end('{}')
    return res.end(JSON.stringify({answer:'自由提问已接收'}))
   }
   if(job.question.includes('F(k-a)')){
    console.log('formula payload',first?.page,first?.excerpt==='G(k)=F(k-a)',first?.excerpt.length,job.coaching)
    if(first?.page!==2||first.excerpt!=='G(k)=F(k-a)'||job.coaching||!job.instruction.includes('合并指数')||!job.fragments.some(f=>f.excerpt.includes('频域平移')))return res.end('{}')
    const question='平移方向如何确定？'
    return res.end(JSON.stringify({answer:question,coaching:{question}}))
   }
   if(job.coaching==='start'){
    const question='速度不变时加速度是多少？'
    return res.end(JSON.stringify({answer:question,coaching:{question}}))
   }
   if(job.coaching==='assess'&&job.instruction.includes('速度不变时')&&first?.page===4){
    const question='速度变化量是多少？'
    return res.end(JSON.stringify({answer:'混淆速度和加速度。'+question,coaching:{question,gap:'混淆速度和加速度',evidence:'等于速度'}}))
   }
   if(first?.page!==4||!first.excerpt.includes('Acceleration'))return res.end('{}')
   res.end(JSON.stringify({answer:'加速度的定义',basis:'依据资料推导',citations:[{fragmentId:first.fragmentId,quote:'Acceleration',anchor:'加速度的定义'}]}))
  }else if(req.url.startsWith('/api/ocr'))res.end(JSON.stringify({text:'模拟扫描文字包含振动周期与回复力'}))
  else if(req.url==='/api/classify'){
   const payload=JSON.parse(body)
   console.log('mock classification',payload.title,payload.excerpts.length)
   res.end(JSON.stringify({primary:'光学',fields:['光学'],confidence:'high'}))
  }else res.end('{}')
 }else{
  res.setHeader('Content-Type','text/html;charset=utf-8')
  res.end(html.replace('<head>',()=>'<head><meta charset="utf-8"><script>localStorage.setItem("pc-external-v1-tutor","demo");localStorage.setItem("pc-external-v1-classify","demo");const nativeFetch=fetch;window.fetch=async(u,o)=>{const r=await nativeFetch(u,o);if(u==="/api/classify")sessionStorage.review=o.body.includes("模拟扫描文字")?"ocr":"yes";return r}</script>'))
 }
})
server.listen(0,'127.0.0.1',()=>{
 const profile=mkdtempSync(join(tmpdir(),'Physics092-'))
 const edge=spawn(process.env.PC_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--no-first-run','--disable-background-networking','--disable-gpu','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port+'/knowledge'],{windowsHide:true,stdio:'ignore'})
 globalThis.finish=ok=>{edge.kill();server.closeAllConnections();server.close();process.exitCode=ok?0:1;clearTimeout(timer)}
 const timer=setTimeout(()=>finish(false),30000)
})
