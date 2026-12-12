import React,{useEffect,useRef,useState} from 'react'
import {X,ChevronLeft,ChevronRight,Minus,Plus,Search,Download} from 'lucide-react'
import {pdf,locate} from './documents'
import {readLink,norm} from './search'
import {Rich} from './Rich'
export function Citation({doc,i,open}){
 if(!doc?.pages[i])return null
 return <><button className="cite" title={doc.name} onClick={()=>open(doc,i)}>{doc.src?'示例讲义':doc.name} · {locate(doc,i)}</button> <a className="link" target="_blank" rel="noopener" href={readLink(doc,i)}>知识库 ↗</a></>
}
export default function Reader({doc,start,close,term="",onPage}){
 const [page,P]=useState(start),[zoom,Z]=useState(100),[query,Q]=useState(term),[source,S]=useState(),[error,E]=useState('')
 const texts=React.useMemo(()=>doc.pages.map(p=>p.raw||p.text),[doc])
 const layer=useRef(),[version,ready]=useState(0)
 useEffect(()=>{onPage?.(page)},[page])
 useEffect(()=>{
  const root=body.current
  root.querySelectorAll('.matched').forEach(s=>s.classList.remove('matched'))
  const key=norm(query)
  if(!key)return
  const spans=[...root.querySelectorAll('.textLayer span:not(.markedContent),.plain span')]
  const parts=spans.map(s=>norm(s.textContent))
  const full=parts.join('')
  let at=full.indexOf(key),offset=0
  spans.forEach((s,i)=>{
   while(at>=0&&at+key.length<=offset)at=full.indexOf(key,at+key.length)
   if(at>=0&&offset+parts[i].length>at)s.classList.add('matched')
   offset+=parts[i].length
  })
  root.querySelector('.matched')?.scrollIntoView?.({block:'center'})
 },[query,version,page])
 const canvas=useRef(),body=useRef(),isPdf=/\.pdf$/i.test(doc.name)
 useEffect(()=>{
  if(!isPdf)return
  let active=true,handle
  pdf(doc).then(async file=>{
   if(!active)return file.destroy()
   handle=file;S(file)

  }).catch(()=>active&&E('无法读取 PDF，请尝试下载原件。'))
  return ()=>{active=false;handle?.destroy()}
 },[doc])
 useEffect(()=>{
  body.current.scrollTop=0
  if(!source)return
  E('')
  let active=true,task,textLayer,observer
  Promise.all([source.getPage(page+1),import('pdfjs-dist/build/pdf.mjs')]).then(async ([p,{TextLayer}])=>{
   if(!active)return
   const node=canvas.current,base=p.getViewport({scale:1})
   const scale=Math.min(2.5,3000/Math.max(base.width,base.height))
   const viewport=p.getViewport({scale})
   node.width=viewport.width;node.height=viewport.height
   task=p.render({canvasContext:node.getContext('2d'),viewport})
   const container=layer.current
   container.replaceChildren()
   container.style.setProperty('--total-scale-factor',scale)
   textLayer=new TextLayer({textContentSource:p.streamTextContent(),container,viewport})
   const rotation={90:'rotate(90deg) translateY(-100%)',180:'rotate(180deg) translate(-100%,-100%)',270:'rotate(270deg) translateX(-100%)'}
   const fit=()=>{container.style.transform='scale('+node.clientWidth/viewport.width+') '+(rotation[viewport.rotation]||'')}
   observer=new ResizeObserver(fit);observer.observe(node);fit()
   await Promise.all([task.promise,textLayer.render()])
   if(active)ready(n=>n+1)
  }).catch(()=>active&&E('无法渲染此页'))
  return ()=>{active=false;task?.cancel();textLayer?.cancel();observer?.disconnect()}
 },[source,page])
 const hits=query?texts.flatMap((t,i)=>norm(t).includes(norm(query))?[i]:[]):[]
 function find(){if(hits.length)P(hits.find(n=>n>page)??hits[0])}
 function download(){
  const link=document.createElement('a')
  link.href=doc.src||URL.createObjectURL(doc.file);link.download=doc.name;link.click()
  if(!doc.src)setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 }
 return <aside className={onPage?"reader centerReader":"reader"}>
 <nav><b>{doc.name}</b><span className="grow"/><button title="下载原件" onClick={download}><Download/></button>{close&&<button title="关闭阅读器" onClick={close}><X/></button>}</nav>
 <div className="row tools">
 <button disabled={!page} title="上一页" onClick={()=>P(page-1)}><ChevronLeft/></button>
 <span>{locate(doc,page)} / {texts.length}</span>
 <input key={page} type="number" min="1" max={texts.length} defaultValue={page+1} aria-label="跳转页码" onKeyDown={e=>{if(e.key==='Enter')e.target.blur()}} onBlur={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=texts.length)P(n-1);else e.target.value=page+1}}/>
 <button disabled={page===texts.length-1} title="下一页" onClick={()=>P(page+1)}><ChevronRight/></button>
 <span className="grow"/><button title="缩小" disabled={zoom<=50} onClick={()=>Z(zoom-25)}><Minus/></button>{zoom}%
 <button title="放大" disabled={zoom>=300} onClick={()=>Z(zoom+25)}><Plus/></button>
 </div>
 <form className="row" onSubmit={e=>{e.preventDefault();find()}}><input placeholder="搜索原文，回车跳到匹配页" value={query} onChange={e=>Q(e.target.value)}/>{query&&hits.length+(isPdf?' 页匹配':' 段匹配')}<button title="下一个匹配"><Search/></button></form>
 <div className="paper" ref={body}>
 {error&&<p>{error}</p>}{(isPdf?<div className="sheet" style={{width:zoom+'%'}}><canvas ref={canvas} aria-label={locate(doc,page)}/><div className="textLayer" ref={layer}/></div>:<div style={{fontSize:zoom+'%'}}>{query?<div className="plain">{texts[page].split(/(\n|[。！？])/).map((s,j)=><span key={j}>{s}</span>)}</div>:<Rich>{texts[page]}</Rich>}</div>)}
 </div>
 </aside>
}
