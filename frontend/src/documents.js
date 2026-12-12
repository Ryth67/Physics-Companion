import {unzipSync,strFromU8} from 'fflate'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?raw'
export function locate(doc,i){
 return /\.pdf$/i.test(doc.name)?'第 '+(i+1)+' 页':'第 '+(i+1)+' 段'
}
export function matches(text,q){
 const norm=s=>s.toLowerCase().replace(/\s/g,'')
 return norm(text).includes(norm(q))
}
let workerURL
export async function pdf(doc){
 const api=await import('pdfjs-dist/build/pdf.mjs')
 workerURL??=URL.createObjectURL(new Blob([worker],{type:'text/javascript'}))
 api.GlobalWorkerOptions.workerSrc=workerURL
 const data=doc.src?await (await fetch(doc.src)).arrayBuffer():await doc.file.arrayBuffer()
 return api.getDocument({data,isEvalSupported:false,useSystemFonts:true}).promise
}
export async function pageText(page){
 return (await page.getTextContent()).items.map(t=>t.str+(t.hasEOL?'\n':'')).join('')
}
export function paragraphs(name,data){
 if(/\.docx$/i.test(name)){
  const content=unzipSync(new Uint8Array(data),{filter:f=>f.name==='word/document.xml'&&f.originalSize<32000000})['word/document.xml']
  if(!content)throw Error('无法读取 DOCX 正文')
  const xml=new DOMParser().parseFromString(strFromU8(content),'application/xml')
  return Array.from(xml.getElementsByTagNameNS('*','p'),p=>p.textContent.trim()).filter(Boolean)
 }
 return new TextDecoder().decode(data).split(/\r?\n\s*\r?\n/).map(t=>t.trim()).filter(Boolean)
}
export async function indexFile(doc){
 let entries
 if(/\.pdf$/i.test(doc.name)){
  const source=await pdf(doc)
  entries=[]
  try{
   for(let n=1;n<=source.numPages;n++) entries.push(await pageText(await source.getPage(n)))
  }finally{await source.destroy()}
 }else entries=paragraphs(doc.name,await doc.file.arrayBuffer())
 if(!entries.length)throw Error('没有可读内容')
 return entries.map((text,n)=>{
  const parts=text.split(/\n/).map(s=>s.trim()).filter(Boolean)
  const field=re=>parts.find(s=>re.test(s))
  return {title:parts[0]?.replace(/^#+\s*/,'').slice(0,44)||locate(doc,n),text,
   formula:text.match(/\${1,2}([^$\n]+)\${1,2}/)?.[1]||field(/^[a-zA-Z]\s*=\s*[^\u4e00-\u9fff]+$/),
   exercise:field(/^(练习|习题|例题)/),meaning:field(/^物理意义/),steps:field(/^推导/),condition:field(/^适用条件/)}
 })
}
