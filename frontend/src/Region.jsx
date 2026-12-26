import React,{useEffect,useRef,useState} from 'react'
import {pdf,recognizeImage} from './documents'
import {rectangle,scriptHints} from './recognition'
import {visionImage} from './PhysicsTools'

function point(event){
 const box=event.currentTarget.getBoundingClientRect()
 const clamp=value=>Math.max(0,Math.min(1,value))
 return {x:clamp((event.clientX-box.left)/box.width),y:clamp((event.clientY-box.top)/box.height)}
}

export default function Region({doc,index,onDraft,busy,run}){
 const canvas=useRef(null),file=useRef(null),drag=useRef(null)
 const [area,setArea]=useState(null),[hints,setHints]=useState([])
 const [ready,setReady]=useState(false),[error,setError]=useState('')
 useEffect(()=>{
  const controller=new AbortController()
  const {signal}=controller
  async function load(){
   const source=await pdf(doc)
   if(signal.aborted){await source.destroy();return}
   file.current={source,signal}
   const page=await source.getPage(index+1)
   signal.throwIfAborted()
   const base=page.getViewport({scale:1})
   const viewport=page.getViewport({scale:1400/Math.max(base.width,base.height)})
   const node=canvas.current
   node.width=Math.ceil(viewport.width)
   node.height=Math.ceil(viewport.height)
   await page.render({canvasContext:node.getContext('2d'),viewport,background:'white'}).promise
   if(signal.aborted)return
   setReady(true)
   const content=await page.getTextContent().catch(()=>null)
   if(content&&!signal.aborted)setHints(scriptHints(content.items))
  }
  load().catch(()=>{if(!signal.aborted)setError('无法预览此页，请重新打开讲义')})
  return ()=>{controller.abort();file.current?.source.destroy()}
 },[doc,index])
 function move(event){
  if(drag.current?.id===event.pointerId)setArea(rectangle(drag.current,point(event)))
 }
 const disabled=busy||!area||area.width<.025||area.height<.012
 async function recognize(online){
  const {source,signal}=file.current
  if(location.protocol==='file:')throw Error('请先启动本地服务')
  const render=()=>recognizeImage(source,index,signal,2200,false,online,area)
  const text=online?await visionImage(render,signal,'PDF 第 '+(index+1)+' 页框选区域'):await render()
  if(text&&!signal.aborted)onDraft(text)
 }
 return <section className="region">
  <p>{error||(ready?'拖动框选一行公式。识别后可在下方编辑框选中要替换的文字。':'正在读取原页…')}</p>
  <div className="cropSurface" onPointerDown={event=>{
   if(!ready||busy||!event.isPrimary||event.button!==0)return
   event.currentTarget.setPointerCapture(event.pointerId)
   drag.current={...point(event),id:event.pointerId}
   setArea(null)
  }} onPointerMove={move} onPointerUp={event=>{if(event.isPrimary){move(event);drag.current=null}}}
   onPointerCancel={()=>{drag.current=null;setArea(null)}}>
   <canvas ref={canvas}/>
   {area&&<div style={{left:area.x*100+'%',top:area.y*100+'%',width:area.width*100+'%',height:area.height*100+'%'}}/>}
  </div>
  <button disabled={disabled} onClick={()=>run(()=>recognize(false))}>框内文字 · 本地 OCR</button>
  <button disabled={disabled} onClick={()=>run(()=>recognize(true))}>识别框选区域 · 在线</button>
  {hints.length>0&&<div><p>根据本页字形推测的上下标，点击生成局部草稿。</p>
   {hints.map(h=><button key={h} disabled={busy} onClick={()=>onDraft(h)}><code>{h}</code></button>)}
  </div>}
 </section>
}
