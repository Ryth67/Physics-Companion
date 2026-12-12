import {correctedPage,pageInfo,pdf,recognizeImage} from './documents'

export function needsOcr(page){
 const {status,quality}=pageInfo(page)
 return !page.corrected&&!page.ocr&&status!=='blank'&&
  (page.ocrCandidate||quality==='疑似乱码'||status!=='text')
}

// Keep a single PDF handle and at most one raster in flight. Only publish
// one new document revision after the queue finishes or is cancelled.
export function batchTask(doc,report,retry,open=pdf,read=recognizeImage){
 const controller=new AbortController(),signal=controller.signal
 const pages=doc.pages.slice()
 const pending=pages.flatMap((p,i)=>needsOcr(p)&&(!retry||retry.includes(i))?[i]:[])
 let paused=false,resume,completed=0,review=pages.filter(p=>p.ocr).length,current
 const failures=[]
 function progress(){
  report({paused,completed,review,current,count:pending.length,total:pages.length,failures:[...failures]})
 }
 async function run(){
  progress()
  if(!pending.length)return {pages,completed}
  const source=await open(doc)
  try{
   for(const i of pending){
    if(paused)await new Promise(resolve=>{resume=resolve})
    if(signal.aborted)break
    current=i
    progress()
    try{
     const text=await read(source,i,signal)
     if(signal.aborted)break
     pages[i]={...correctedPage(pages[i],text),ocr:true,corrected:false,quality:'OCR 待校对'}
     completed++
     review++
    }catch(error){
     if(signal.aborted)break
     failures.push({i,reason:error.message||'识别失败'})
    }
    progress()
    await new Promise(resolve=>setTimeout(resolve,0))
   }
  }finally{await source.destroy()}
  return {pages,completed,cancelled:signal.aborted}
 }
 function proceed(){paused=false;resume?.();resume=null}
 return {run,pause(){paused=true;progress()},resume(){proceed();progress()},cancel(){controller.abort();proceed()}}
}
