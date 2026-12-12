import React from 'react'
import MarkdownIt from 'markdown-it'
import texmath from 'markdown-it-texmath'
import katex from 'katex'
const md=new MarkdownIt({breaks:true}).disable('image').use(texmath,{engine:katex,delimiters:'dollars',katexOptions:{trust:false,maxSize:20}})
export function Rich({children}){
 async function copy(e){
  const button=e.target.closest('button')
  if(!button) return
  const value=button.parentElement.querySelector('annotation,code')?.textContent
  if(!value)return
  try {await navigator.clipboard.writeText(value);button.textContent='已复制'}
  catch {button.textContent='复制失败'}
  setTimeout(()=>button.textContent='复制',1300)
 }
 const html=md.render(children)
 .replace(/<pre>/g,'<pre><button>复制</button>')
 .replace(/<eqn>/g,'<eqn><button>复制</button>')
 .replace(/<eq>/g,'<eq><button>复制</button>')
 return <div className="rich" onClick={copy} dangerouslySetInnerHTML={{__html:html}}/>
}
