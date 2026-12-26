import React,{useEffect,useRef,useState} from 'react'
import {X,ChevronLeft,ChevronRight,Minus,Plus,Search,Download,MoveHorizontal,MoveVertical} from 'lucide-react'
import {pdf,locate} from './documents'
import {readLink,norm,normalized,url,documentVersion} from './search'
import {Rich} from './Rich'
export function Citation({doc,i,open,term="",position}){
 if(!doc?.pages[i])return null
 return <><button className="cite" title={doc.name} onClick={()=>open(doc,i,term,position)}>{doc.src?'示例讲义':doc.name} · {locate(doc,i)}</button> <a className="link" target="_blank" rel="noopener" href={readLink(doc,i,term,position)}>知识库 ↗</a></>
}

// Pass only page numbers and character offsets between tabs, never selected prose.
function AskPages({doc,page,body,onReading,progress}){
 const [pages,setPages]=useState([]),[selected,setSelected]=useState(null)
 useEffect(()=>{
  function capture(){
   const selection=window.getSelection()
   if(!selection?.rangeCount||selection.isCollapsed){setSelected(null);return}
   const range=selection.getRangeAt(0)
   if(!body.current?.contains(range.commonAncestorContainer))return
   const element=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement
   const sheet=element?.closest('.sheet')
   const i=sheet?[...body.current.children].indexOf(sheet):page
   const raw=doc.pages[i]?.raw??doc.pages[i]?.text
   if(!raw)return
   const math=element?.closest('.katex')
   const latex=math?.contains(range.endContainer)&&math.querySelector('annotation')?.textContent
   const key=norm(latex||selection.toString().trim())
   const {value,positions}=normalized(raw)
   let at=value.indexOf(key)
   if(sheet&&key&&at>=0){
    const prefix=document.createRange()
    prefix.selectNodeContents(sheet)
    prefix.setEnd(range.startContainer,range.startOffset)
    const expected=norm(prefix.toString()).length
    for(let next=value.indexOf(key,at+1);next>=0;next=value.indexOf(key,next+1)){
     if(Math.abs(expected-next)<Math.abs(expected-at))at=next
    }
   }
   if(!key||at<0||sheet&&!sheet.contains(range.endContainer)){
    setSelected({error:'无法核对选区，请在单页内选取或改用整页'});return
   }
   const start=positions[at]
   const literal=latex||selection.toString().trim()
   const length=raw.startsWith(literal,start)?literal.length:positions[at+key.length-1]-start+1
   setSelected(length>550?{error:'请选取不超过 550 字的片段'}:{i,start,length})
  }
  let dragging=false
  const down=e=>{dragging=body.current?.contains(e.target)}
  const up=()=>{if(dragging){dragging=false;capture()}}
  const change=()=>{if(!dragging)capture()}
  document.addEventListener('pointerdown',down)
  document.addEventListener('pointerup',up)
  document.addEventListener('pointercancel',up)
  document.addEventListener('selectionchange',change)
  return ()=>{
   document.removeEventListener('pointerdown',down)
   document.removeEventListener('pointerup',up)
   document.removeEventListener('pointercancel',up)
   document.removeEventListener('selectionchange',change)
  }
 },[doc,page])
 React.useLayoutEffect(()=>{
  if(!onReading)return
  const range=selected&&!selected.error&&selected.i===page?{offset:selected.start,length:selected.length}:null
  const location={attachment:doc.id,revision:documentVersion(doc),page,
   selection:range,fraction:progress.page===page?progress.fraction:0}
  if(selected){onReading(location);return}
  const timer=setTimeout(()=>onReading(location),240)
  return ()=>clearTimeout(timer)
 },[doc,page,selected,progress])
 const included=pages.includes(page)
 const chosen=pages.length?pages:[page]
 const link=(list,extra={})=>url('',{doc:doc.id,course:doc.course,chapter:doc.chapter,
  revision:documentVersion(doc),p:list[0]+1,pages:list.map(i=>i+1).join(','),...extra})
 return <>
  <button title={included?'移出提问页':'加入提问页'} aria-pressed={included}
   disabled={!included&&(pages.length>=8||!doc.pages[page]?.text.trim())}
   onClick={()=>setPages(included?pages.filter(i=>i!==page):[...pages,page])}>{included?'− 本页':'+ 本页'}</button>
  <a className="link" onMouseDown={e=>e.preventDefault()} title={'围绕第 '+chosen.map(i=>i+1).join('、')+(doc.sourceType==='Pasted Text'?' 段提问':' 页提问')} target="_blank" rel="noopener" href={selected&&!selected.error?link([selected.i],{start:selected.start,length:selected.length}):link(chosen)}>提问{pages.length?' · '+pages.length:' ↗'}</a>
  {pages.length>0&&<button title="清空提问页" onClick={()=>setPages([])}><X/></button>}
  {selected&&(selected.error?<small>{selected.error}</small>:<a className="link" target="_blank" rel="noopener" onMouseDown={e=>e.preventDefault()}
    href={link([selected.i],{start:selected.start,length:selected.length})}>选段提问 ↗</a>)}
 </>
}

function highlight(root,query,position=0){
 root.querySelectorAll('.matched').forEach(s=>s.classList.remove('matched'))
 const key=norm(query)
 if(!key)return
 const spans=[...root.querySelectorAll('.textLayer span:not(.markedContent),.plain span')]
 const parts=spans.map(s=>norm(s.textContent)),full=parts.join('')
 let at=full.indexOf(key),offset=0,nearest,distance=Infinity
 spans.forEach((s,i)=>{
  while(at>=0&&at+key.length<=offset)at=full.indexOf(key,at+key.length)
  if(at>=0&&offset+parts[i].length>at){
   s.classList.add('matched')
   if(Math.abs(at-position)<distance){nearest=s;distance=Math.abs(at-position)}
  }
  offset+=parts[i].length
 })
 return nearest
}

function Sheet({source,index,width,query,body,target,initial,position}){
 const box=useRef(),layer=useRef(),canvas=useRef()
 const [visible,V]=useState(false),[error,E]=useState(''),[ready,R]=useState(false)
 useEffect(()=>{
  if(typeof IntersectionObserver==='undefined'){V(Math.abs(initial-index)<=1);return}
  const observer=new IntersectionObserver(([entry])=>V(entry.isIntersecting),{root:body.current,rootMargin:'650px 0px'})
  observer.observe(box.current)
  return ()=>observer.disconnect()
 },[])
 useEffect(()=>{
  if(!visible)return
  let active=true,task,textLayer
  E('');R(false)
  source.getPage(index+1).then(async p=>{
   if(!active)return
   const base=p.getViewport({scale:1})
   const scale=Math.min(width*(window.devicePixelRatio||1)/base.width,5000/Math.max(base.width,base.height))
   const viewport=p.getViewport({scale}),node=canvas.current
   node.width=Math.ceil(viewport.width);node.height=Math.ceil(viewport.height)
   task=p.render({canvasContext:node.getContext('2d'),viewport})
   await task.promise
   if(!active)return
   try{
    const {TextLayer}=await import('pdfjs-dist/build/pdf.mjs')
    if(!active)return
    const container=layer.current
    container.replaceChildren()
    container.style.setProperty('--total-scale-factor',scale)
    const rotation={90:'rotate(90deg) translateY(-100%)',180:'rotate(180deg) translate(-100%,-100%)',270:'rotate(270deg) translateX(-100%)'}
    container.style.transform='scale('+width/viewport.width+') '+(rotation[viewport.rotation]||'')
    textLayer=new TextLayer({textContentSource:p.streamTextContent(),container,viewport})
    await textLayer.render()
    if(active)R(true)
   }catch{if(active)E('文字层不可用，仍可阅读原页')}
  }).catch(()=>active&&E('无法渲染此页，请下载原件查看'))
  return ()=>{active=false;task?.cancel();textLayer?.cancel()}
 },[visible,width,source])
 useEffect(()=>{
  if(!ready||!visible)return
  const match=highlight(box.current,query,position)
  if(match&&target.current===index){
   target.current=null
   const root=body.current
   root.scrollTop+=match.getBoundingClientRect().top-root.getBoundingClientRect().top-Math.min(root.clientHeight/3,220)
  }
 },[ready,visible,query,index])
 return <div ref={box} className="pageSurface">{visible&&<><canvas ref={canvas} aria-label={'第 '+(index+1)+' 页'}/><div className="textLayer" ref={layer}/></>}{error&&<small>{error}</small>}</div>
}

export default function Reader({doc,start,close,term="",position=0,onPage,onReading,toolbar,search,initialFraction=0,children}){
 const [page,P]=useState(start),[zoom,Z]=useState(100),[query,Q]=useState(term),[source,S]=useState(),[error,E]=useState('')
 const [ratios,A]=useState([]),[size,B]=useState([900,720])
 const body=useRef(),current=useRef(start),target=useRef(term?start:null),fraction=useRef(initialFraction)
 const [progress,Progress]=useState({page:start,fraction:initialFraction})
 function report(i,value){
  const tick=Math.max(0,Math.min(.99,Math.floor(value*20)/20))
  Progress(old=>old.page===i&&old.fraction===tick?old:{page:i,fraction:tick})
 }
 const isPdf=/\.pdf$/i.test(doc.name)
 const [transcript,setTranscript]=useState(false)
 const showPage=isPdf&&!transcript
 const texts=React.useMemo(()=>doc.pages.map(p=>p.raw||p.text),[doc])
 const key=search??query
 const anchor=React.useMemo(()=>norm(texts[start]?.slice(0,position)||"").length,[texts,start,position])
 useEffect(()=>{onPage?.(page)},[page])
 useEffect(()=>{
  const root=body.current
  const measure=()=>B([Math.max(120,root.clientWidth-40),Math.max(100,root.clientHeight-32)])
  const observer=new ResizeObserver(measure)
  observer.observe(root);measure()
  return ()=>observer.disconnect()
 },[])
 useEffect(()=>{
  if(!isPdf)return
  let active=true,handle
  pdf(doc).then(async file=>{
   if(!active)return file.destroy()
   handle=file
   const sizes=[]
   for(let i=0;i<file.numPages&&active;i+=24){
    sizes.push(...await Promise.all(Array.from({length:Math.min(24,file.numPages-i)},async (_,j)=>{
     try{
      const v=(await file.getPage(i+j+1)).getViewport({scale:1})
      return v.height/v.width
     }catch{return 1.414}
    })))
   }
   if(active){A(sizes);S(file)}
  }).catch(()=>active&&E('无法读取 PDF，请尝试下载原件。'))
  return ()=>{active=false;handle?.destroy()}
 },[doc])
 function jump(i,match=false){
  const root=body.current
  current.current=i;fraction.current=0;target.current=match?i:null;P(i);report(i,0)
  const sheet=root.children[i]
  root.scrollTop=showPage&&sheet?sheet.offsetTop-16:0
  if(match&&sheet?.querySelector('.matched')){
   sheet.querySelector('.matched').scrollIntoView?.({block:'center'})
   target.current=null
  }
 }
 React.useLayoutEffect(()=>{
  const root=body.current,sheet=root.children[current.current]
  if(showPage&&source&&sheet)root.scrollTop=sheet.offsetTop-16+fraction.current*sheet.offsetHeight
 },[size,source,zoom,showPage])
 function sync(){
  if(!showPage){
   const root=body.current
   report(page,root.scrollTop/Math.max(1,root.scrollHeight))
   return
  }
  if(!source)return
  const root=body.current,nodes=root.children
  const y=root.scrollTop+Math.min(root.clientHeight*.35,240)
  let lo=0,hi=nodes.length
  while(lo+1<hi){
   const mid=(lo+hi)>>1
   if(nodes[mid].offsetTop<=y)lo=mid
   else hi=mid
  }
  if(root.scrollTop>0&&root.scrollTop+root.clientHeight>=root.scrollHeight-1)lo=nodes.length-1
  fraction.current=(root.scrollTop+16-nodes[lo].offsetTop)/Math.max(1,nodes[lo].offsetHeight)
  current.current=lo;P(lo);report(lo,fraction.current)
 }
 useEffect(()=>{
  if(!source)return
  function handle(e){
   if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.target.isContentEditable||e.target.closest?.('input,textarea,select,[role=dialog]'))return
   const root=body.current
   const next={Home:0,End:root.scrollHeight,PageUp:root.scrollTop-root.clientHeight*.9,PageDown:root.scrollTop+root.clientHeight*.9}
   if(Object.hasOwn(next,e.key)){e.preventDefault();root.scrollTop=next[e.key]}
  }
  window.addEventListener('keydown',handle)
  return ()=>window.removeEventListener('keydown',handle)
 },[source])
 useEffect(()=>{
  if(!showPage){
   if(!key&&page===start&&initialFraction)body.current.scrollTop=body.current.scrollHeight*initialFraction
   const match=highlight(body.current,key,page===start?anchor:0)
   if(match&&target.current===page){target.current=null;match.scrollIntoView?.({block:'center'})}
  }
 },[key,page,start,anchor,showPage])
 const hits=React.useMemo(()=>query?texts.flatMap((t,i)=>norm(t).includes(norm(query))?[i]:[]):[],[query,texts])
 function find(){if(hits.length)jump(hits.find(n=>n>page)??hits[0],true)}
 function download(){
  const link=document.createElement('a')
  link.href=doc.src||URL.createObjectURL(doc.file);link.download=doc.name;link.click()
  if(!doc.src)setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 }

 const percent=zoom||Math.round(size[1]/(ratios[page]||1)/size[0]*100)
 const controls=<div className="row tools">
 <button disabled={!page} title="上一页" onClick={()=>jump(page-1)}><ChevronLeft/></button>
 <input key={page} type="number" min="1" max={texts.length} defaultValue={page+1} aria-label="跳转页码" onKeyDown={e=>{if(e.key==='Enter')e.target.blur()}} onBlur={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=texts.length)jump(n-1);else e.target.value=page+1}}/>
 <span><span hidden>{locate(doc,page)}</span> / {texts.length}</span>
 <button disabled={page===texts.length-1} title="下一页" onClick={()=>jump(page+1)}><ChevronRight/></button>
 <button title="缩小" disabled={percent<=25} onClick={()=>Z(Math.max(25,percent-25))}><Minus/></button>{percent}%
 <button title="放大" disabled={percent>=300} onClick={()=>Z(Math.min(300,percent+25))}><Plus/></button>
 {isPdf&&(transcript||doc.pages[page].ocr||doc.pages[page].corrected)&&
  <button aria-pressed={transcript} onClick={()=>{setTranscript(!transcript);fraction.current=0;body.current.scrollTop=0;Z(100)}}>{transcript?'返回原页':'阅读转录'}</button>}
 {showPage&&<><button title="适应宽度" aria-pressed={zoom===100} onClick={()=>Z(100)}><MoveHorizontal/></button>
 <button title="适应高度" aria-pressed={!zoom} onClick={()=>Z(0)}><MoveVertical/></button></>}
 <AskPages key={String(transcript)} doc={doc} page={page} body={body} onReading={onReading} progress={progress}/>
 <button title="下载原件" onClick={download}><Download/></button>
 </div>
 return <aside className={onPage?"reader centerReader":"reader"}>
 {toolbar?toolbar(controls):<><nav><b>{doc.name}</b><span className="grow"/><button title="关闭阅读器" onClick={close}><X/></button></nav>
 {controls}
 <form className="row" onSubmit={e=>{e.preventDefault();find()}}><input placeholder="搜索原文，回车跳到匹配页" value={query} onChange={e=>Q(e.target.value)}/>{query&&hits.length+(isPdf?' 页匹配':' 段匹配')}<button title="下一个匹配"><Search/></button></form></>}
 {transcript&&<div className="note transcriptMatch">转录视图 · 可选中公式提问，请对照原页核实</div>}
 {showPage&&term&&page===start&&(doc.pages[page].ocr||doc.pages[page].corrected)&&<div className="note transcriptMatch">转录摘录 · <mark>{term}</mark></div>}
 <div className="paper" ref={body} onScroll={sync} tabIndex={0} aria-label="原始讲义">
 {showPage?(source?ratios.map((ratio,index)=>{
  const width=zoom?size[0]*zoom/100:size[1]/ratio
  return <div className="sheet" key={index} style={{width,height:width*ratio}}>
   <Sheet {...{source,index,width,body,target}} initial={start} position={index===start?anchor:0} query={key}/>
  </div>
 }):<p>{error||'正在读取原页…'}</p>):<div style={{fontSize:zoom+'%'}}>{key?<div className="plain">{texts[page].split(/(\n|[。！？])/).map((s,j)=><span key={j}>{s}</span>)}</div>:<Rich>{texts[page]}</Rich>}</div>}
 </div>
 {children}
 </aside>
}
