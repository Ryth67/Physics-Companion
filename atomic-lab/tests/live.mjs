
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
await p.goto(new URL('../Atomic-Lab.html',import.meta.url).href)
await p.click('#teach')
await p.selectOption('#chapter','1')
const c=await p.context().newCDPSession(p)
await p.evaluate(()=>{
 const v=document.createElement('canvas');v.width=1280;v.height=720
 const g=v.getContext('2d'),chunks=[]
 window.frame=data=>{const im=new Image();im.onload=()=>g.drawImage(im,0,0,1280,720);im.src='data:image/jpeg;base64,'+data}
 const r=new MediaRecorder(v.captureStream(24),{mimeType:'video/webm;codecs=vp8'})
 r.ondataavailable=e=>chunks.push(e.data)
 window.finish=()=>new Promise(resolve=>{r.onstop=()=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(new Blob(chunks))};r.stop()})
 r.start()
})
let n=0,busy=false
c.on('Page.screencastFrame',async({data,sessionId})=>{
 await c.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
 if(busy)return
 busy=true;await p.evaluate(data=>window.frame(data),data).catch(()=>{});n++;busy=false
})
await c.send('Page.startScreencast',{format:'jpeg',quality:84})
for(const [v,t] of [['1',7800],['2',10600],['3',11200]]){
 await p.selectOption('#chapter',v)
 await p.selectOption('#rate','2×')
 await p.waitForTimeout(t)
 if(v==='1')await p.waitForTimeout(18400)
 if(v==='3')await p.waitForTimeout(16500)
}
await c.send('Page.stopScreencast')
const bytes=Buffer.from(await p.evaluate(()=>window.finish()),'base64')
console.log(n,bytes.length)
writeFileSync('docs/live.webm',bytes)
}finally{await b.close()}
