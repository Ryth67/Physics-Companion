import React,{useMemo} from 'react'
import MarkdownIt from 'markdown-it'
import katex from 'katex'

const md=new MarkdownIt({breaks:true}).disable('image')
const escape=md.utils.escapeHtml
const delimiters=[['$$','$$'],['\\[','\\]'],['\\(','\\)'],['$','$']]
function match(source,start){
 const pair=delimiters.find(([open])=>source.startsWith(open,start))
 if(!pair)return null
 const [open,close]=pair
 let end=start+open.length
 while(end<source.length){
  if(source.startsWith(close,end)&&!(close==='$'&&source[end+1]==='$')){
   const body=source.slice(start+open.length,end)
   return body.trim()?{body,end:end+close.length,display:open==='$$'||open==='\\['}:null
  }
  if(open==='$'&&source[end]==='\n')return null
  end+=source[end]==='\\'?2:1
 }
 return null
}
function math(token){
 const {body,display}=token
 const tag=display&&!token.inline?'div':'span'
 let content
 try{content=katex.renderToString(body,{displayMode:display,trust:false,maxExpand:500,maxSize:20,strict:'ignore'})}
 catch{content='<code class="formulaFallback">'+escape(body)+'</code>'}
 return '<'+tag+' class="formula '+(display?'formulaBlock':'formulaInline')+'" data-source="'+escape(body)+'">'+
  content+'<button type="button" data-copy title="复制公式">复制</button></'+tag+'>'
}
md.inline.ruler.before('escape','formula',(state,silent)=>{
 const m=match(state.src,state.pos)
 if(!m||m.end>state.posMax){
  const open=delimiters.find(([delimiter])=>state.src.startsWith(delimiter,state.pos))?.[0]
  if(!open)return false
  if(!silent)state.pending+=open
  state.pos+=open.length
  return true
 }
 if(!silent){
  // Promote relations only in Tutor prose. Markdown handles code spans first.
  const relation=/(?:=|\\(?:approx|equiv|propto|Rightarrow|simeq|begin|tag)\b)/.test(m.body)
  state.push('formula','',0).meta={...m,inline:true,display:m.display||!!(state.env.tutor&&relation)}
 }
 state.pos=m.end
 return true
})
md.block.ruler.before('paragraph','formula_block',(state,start,end,silent)=>{
 const offset=state.bMarks[start]+state.tShift[start]
 const m=match(state.src.slice(0,state.eMarks[end-1]),offset)
 if(!m?.display)return false
 let line=start
 while(line<end&&state.eMarks[line]<m.end)line++
 if(line>=end||state.src.slice(m.end,state.eMarks[line]).trim())return false
 if(silent)return true
 state.line=line+1
 state.push('formula','',0).meta=m
 return true
},{alt:['paragraph','reference','blockquote','list']})
md.renderer.rules.formula=(tokens,index)=>math(tokens[index].meta)

export const renderRich=(text,tutor=false)=>md.render(String(text??''),{tutor}).replace(/<pre>/g,'<pre><button type="button" data-copy>复制</button>')
export function formulas(text){
 const found=[]
 for(const block of md.parse(String(text??''),{})){
  for(const token of block.children||[block])if(token.type==='formula'&&!found.includes(token.meta.body))found.push(token.meta.body)
 }
 return found
}
export function renderLiteralMath(text){
 let html='',cursor=0
 for(let i=0;i<text.length;){
  if(text.charCodeAt(i)===96){
   const fence=text.slice(i).match(/^\x60+/)[0]
   const end=text.indexOf(fence,i+fence.length)
   if(end>=0){i=end+fence.length;continue}
  }
  const token=match(text,i)
  if(token){
   html+=escape(text.slice(cursor,i))+math(token)
   cursor=i=token.end
  }else i+=text[i]==='\\'?2:1
 }
 return html+escape(text.slice(cursor))
}
export function Rich({children,tutor=false,streaming=false,compact=false,literalMath=false}){
 // Render settled Markdown once. During streaming the original text stays stable.
 const html=useMemo(()=>streaming?'':literalMath?renderLiteralMath(String(children??'')):compact?md.renderInline(String(children)).replace(/<button[^>]*>复制<\/button>/g,''):renderRich(children,tutor),[children,tutor,streaming,compact,literalMath])
 async function copy(e){
  const button=e.target.closest('[data-copy]')
  if(!button)return
  const value=button.parentElement.dataset.source??button.parentElement.querySelector('code')?.textContent
  if(value==null)return
  try{await navigator.clipboard.writeText(value);button.textContent='已复制'}
  catch{button.textContent='复制失败'}
  setTimeout(()=>button.textContent='复制',1300)
 }
 if(compact)return <span dangerouslySetInnerHTML={{__html:html}}/>
 return streaming?<div className="rich rawStream">{children}</div>:<div className="rich" onClick={copy} dangerouslySetInnerHTML={{__html:html}}/>
}
