import React,{useEffect,useRef,useState} from 'react'
import {pdf,locate} from './documents'
import {Rich} from './Rich'

const withoutLayoutSpace=value=>String(value??'').replace(/\s/g,'')

export function quoteBounds(items,quote,viewport){
 const needle=withoutLayoutSpace(quote)
 if(needle.length<4)return null
 const spans=[]
 let full=''
 for(const item of items){
  const text=withoutLayoutSpace(item.str)
  if(!text)continue
  const start=full.length
  full+=text
  spans.push({item,start,end:full.length})
 }
 const start=full.indexOf(needle)
 if(start<0||full.indexOf(needle,start+1)!==-1)return null
 const matched=spans.filter(span=>span.start<start+needle.length&&span.end>start).map(span=>span.item)
 const rects=[]
 let font=0
 for(const {transform,width,height} of matched){
  if(!transform||Math.abs(transform[1])>.01||Math.abs(transform[2])>.01||transform[0]<=0||
     !Number.isFinite(width)||width<=0||!Number.isFinite(height)||height<=0)return null
  const x=transform[4],y=transform[5]
  rects.push(viewport.convertToViewportRectangle([x,y-height*.45,x+width,y+height*1.25]))
  font=Math.max(font,height)
 }
 if(!rects.length)return null
 // Extra room preserves accents, neighboring superscripts and fraction rules.
 const pad=Math.max(9,font*.85)
 const xs=rects.flatMap(r=>[r[0],r[2]]),ys=rects.flatMap(r=>[r[1],r[3]])
 const x=Math.max(0,Math.floor(Math.min(...xs)-pad)),y=Math.max(0,Math.floor(Math.min(...ys)-pad))
 const right=Math.min(viewport.width,Math.ceil(Math.max(...xs)+pad)),bottom=Math.min(viewport.height,Math.ceil(Math.max(...ys)+pad))
 return right>x&&bottom>y?{x,y,width:right-x,height:bottom-y}:null
}

function OriginalClip({doc,index,quote,open}){
 const canvas=useRef(null)
 const [status,Status]=useState('loading')
 useEffect(()=>{
  let alive=true,source,task
  Status('loading')
  async function draw(){
   source=await pdf(doc)
   if(!alive){await source.destroy();return}
   const page=await source.getPage(index+1)
   const content=await page.getTextContent()
   if(!alive)return
   const viewport=page.getViewport({scale:1})
   const rect=quoteBounds(content.items,quote,viewport)
   if(!rect){Status('unmatched');return}
   const scale=Math.min(2.3,1800/rect.width,1500/rect.height)
   const node=canvas.current
   node.width=Math.ceil(rect.width*scale)
   node.height=Math.ceil(rect.height*scale)
   node.style.width=rect.width+'px'
   task=page.render({canvasContext:node.getContext('2d'),viewport:page.getViewport({scale}),
    transform:[1,0,0,1,-rect.x*scale,-rect.y*scale],background:'#fff'})
   await task.promise
   if(alive)Status('ready')
  }
  draw().catch(()=>{if(alive)Status('unmatched')})
  return ()=>{alive=false;task?.cancel();source?.destroy().catch(()=>{})}
 },[doc,index,quote])
 return <div className="sourceClip">
  {status==='loading'&&<p role="status">正在读取 PDF 原版局部…</p>}
  {status==='unmatched'&&<p className="note">这段文字无法在 PDF 文字层中唯一定位。请打开原页查看公式排版。</p>}
  <canvas ref={canvas} hidden={status!=='ready'} aria-label={'PDF '+locate(doc,index)+' 引用附近的原版排版'}/>
  {open&&<button onClick={()=>open(doc,index,quote)}>查看 {locate(doc,index)} 原页</button>}
 </div>
}

export function SourceQuote({doc,index,quote,label,open}){
 const [visible,Visible]=useState(false)
 const isPdf=doc&&/\.pdf$/i.test(doc.name)&&Number.isInteger(index)
 const isMarkdown=doc&&/\.(?:md|markdown)$/i.test(doc.name)
 return <div className="sourceQuote">
  {label&&<strong>{label}</strong>}
  <div className={isMarkdown?'':'sourceQuoteText'}>{isMarkdown?<Rich literalMath>{quote}</Rich>:quote}</div>
  {isPdf&&<details onToggle={e=>Visible(e.currentTarget.open)}>
   <summary>查看 PDF 原版排版</summary>
   {visible&&<OriginalClip {...{doc,index,quote,open}}/>}
  </details>}
 </div>
}
