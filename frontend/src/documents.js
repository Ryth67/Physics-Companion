import {unzipSync,strFromU8} from 'fflate'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?raw'
export function locate(doc,i){
 return /\.pdf$/i.test(doc.name)?'第 '+(i+1)+' 页':'第 '+(i+1)+' 段'
}
export function matches(text,q){
 const norm=s=>s.toLowerCase().replace(/\s/g,'')
 return norm(text).includes(norm(q))
}
import resources from 'virtual:pdf-resources'
function resource(file){
 if(!Object.hasOwn(resources,file))throw Error('PDF 资源不可用 '+file)
 return Uint8Array.from(atob(resources[file]),c=>c.charCodeAt(0))
}
export const pdfOptions={
 isEvalSupported:false,useSystemFonts:true,useWorkerFetch:false,cMapPacked:true,
 CMapReaderFactory:class{
  async fetch({name}){return {cMapData:resource(name+'.bcmap'),isCompressed:true}}
 },
 StandardFontDataFactory:class{
  async fetch({filename}){return resource(filename)}
 }
}
let workerURL
export async function pdf(doc){
 const api=await import('pdfjs-dist/build/pdf.mjs')
 workerURL??=URL.createObjectURL(new Blob([worker],{type:'text/javascript'}))
 api.GlobalWorkerOptions.workerSrc=workerURL
 const data=doc.src?await (await fetch(doc.src)).arrayBuffer():await doc.file.arrayBuffer()
 return api.getDocument({data,...pdfOptions}).promise
}
// Only reorder repeated, well-separated pairs of horizontal text lines.
function columnOrder(page,items){
 const width=page.view?.[2]-page.view?.[0]
 if(!width||page.rotate)return items
 const middle=page.view[0]+width/2
 const lines=items.filter(t=>t.str?.trim())
 if(lines.length<6||lines.some(t=>!t.transform||t.transform[1]||t.dir!=='ltr'))return items
 const x=t=>t.transform[4],y=t=>t.transform[5]
 const left=lines.filter(t=>x(t)<middle&&x(t)+t.width<middle&&t.width>width*.15)
 const right=lines.filter(t=>x(t)>middle&&x(t)<middle+width*.16&&t.width>width*.15)
 if(left.length<3||right.length<3)return items
 const rows=new Set(right.map(t=>Math.round(y(t)/4)))
 const pairs=left.filter(t=>rows.has(Math.round(y(t)/4)))
 if(new Set(pairs.map(t=>Math.round(y(t)/4))).size<3)return items
 const top=Math.max(...pairs.map(y))+2,bottom=Math.min(...pairs.map(y))-2
 const body=lines.filter(t=>y(t)<=top&&y(t)>=bottom)
 const a=body.filter(t=>x(t)<middle),b=body.filter(t=>x(t)>=middle)
 if(Math.min(...b.map(x))-Math.max(...a.map(t=>x(t)+t.width))<width*.035)return items
 const order=(u,v)=>Math.abs(y(u)-y(v))<2?x(u)-x(v):y(v)-y(u)
 const boundary={str:'',hasEOL:true}
 return [...items.filter(t=>t.transform&&y(t)>top),...a.sort(order),boundary,...b.sort(order),boundary,
  ...items.filter(t=>t.transform&&y(t)<bottom)]
}

export async function pageText(page){
 const {items}=await page.getTextContent()
 let result='',prev
 for(const item of columnOrder(page,items)){
  if(typeof item.str!=='string')continue
  if(prev?.transform&&item.transform&&!prev.hasEOL&&prev.str&&item.str&&
     !prev.transform[1]&&!item.transform[1]&&item.dir==='ltr'){
   const height=Math.max(prev.height,item.height,1)
   const dy=Math.abs(item.transform[5]-prev.transform[5])
   const gap=item.transform[4]-prev.transform[4]-prev.width
   if(dy>height*.85||gap>height*3)result+='\n'
   else if(gap>height*.23&&!/\s$/.test(prev.str)&&!/^\s/.test(item.str))result+=' '
  }
  result+=item.str+(item.hasEOL?'\n':'')
  prev=item
 }
 return result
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
function fields(text, fallback){
 const parts=text.split(/\n/).map(s=>s.trim()).filter(Boolean)
 const field=re=>parts.find(s=>re.test(s))
 const heading=field(/^(?:第[一二三四五六七八九十百\d]+[章节]|§\s*\d|chapter\s+\d|\d+(\.\d+)+\s)/i)
 const formulas=[...new Set(parts.flatMap(line=>{
  const latex=[...line.matchAll(/\${1,2}([^$\n]+)\${1,2}/g)].map(m=>m[1])
  if(latex.length)return latex
  return /^[a-zA-Zα-ωΑ-Ω][^=]{0,24}=\s*[^=\u4e00-\u9fff]{1,100}$/.test(line)?[line]:[]
 }))]
 for(const m of text.matchAll(/\\\[([\s\S]*?)\\\]|\\\((.+?)\\\)|\$\$([\s\S]*?)\$\$/g)){
  const formula=(m[1]||m[2]||m[3]||'').trim()
  if(formula&&!formulas.includes(formula))formulas.push(formula)
 }
 const title=heading||parts.find(line=>!/^[-—\s\d/]+$/.test(line))
 return {title:title?.replace(/^#+\s*/,'').slice(0,60)||fallback,
  formulas,formula:formulas[0],
  exercise:field(/^(练习|习题|例题)/),meaning:field(/^物理意义/),steps:field(/^推导/),condition:field(/^适用条件/)}
}

export function pageInfo(p){
 const chars=p.chars??(p.raw??p.text).replace(/\s/g,'').length
 const status=p.status||(chars?'text':'unknown')
 return {chars,status,quality:p.quality||(chars?'未评估':'需重新分析')}
}
export const labels={text:'文本',blank:'空白',scan:'疑似扫描',failed:'解析失败',unknown:'待判定'}
export function summary(pages){
 const counts={text:0,blank:0,scan:0,failed:0,unknown:0}
 for(const p of pages)counts[pageInfo(p).status]++
 const ocr=counts.scan?'建议':counts.unknown||counts.failed||pages.some(p=>p.quality==='疑似乱码')?'待确认':'无需'
 return pages.length+' 页 · 提取 '+counts.text+' · 无文本 '+(counts.blank+counts.scan+counts.unknown)+' · 失败 '+counts.failed+' · OCR '+ocr+(pages.some(p=>p.ocr)?' · OCR 已识别 '+pages.filter(p=>p.ocr).length:'')+(pages.some(p=>p.quality==='疑似乱码')?' · 部分页疑似乱码，请核对原页':'')
}

// Rasterize only pages without a text layer. White backgrounds and empty
// vector paths alone should not trigger an OCR recommendation.
async function hasInk(page){
 const {OPS}=await import('pdfjs-dist/build/pdf.mjs')
 const {fnArray}=await page.getOperatorList()
 const paints=new Set(Object.entries(OPS)
  .filter(([name])=>/^(paint|shadingFill|stroke|fill|eoFill|constructPath)/.test(name))
  .map(([,op])=>op))
 if(!fnArray.some(op=>paints.has(op)))return false
 const base=page.getViewport({scale:1})
 const viewport=page.getViewport({scale:320/Math.max(base.width,base.height)})
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.ceil(viewport.width))
 canvas.height=Math.max(1,Math.ceil(viewport.height))
 const context=canvas.getContext('2d',{willReadFrequently:true})
 await page.render({canvasContext:context,viewport,background:'white'}).promise
 const pixels=context.getImageData(0,0,canvas.width,canvas.height).data
 let ink=0
 for(let i=0;i<pixels.length;i+=4){
  if(Math.min(pixels[i],pixels[i+1],pixels[i+2])<238&&++ink>12)return true
 }
 return false
}

export function correctedPage(page,value){
 const text=value.trim()
 if(!text||text.length>60000)throw Error('校对内容需要 1 到 60000 个字符')
 return {...fields(text,'校对文本'),pageNumber:page.pageNumber,originalRaw:page.originalRaw??page.raw??page.text,
  text,raw:text,chars:text.replace(/\s/g,'').length,status:'text',quality:'已人工校对',corrected:true}
}

export async function recognizePage(doc,index,signal,asImage=false){
 if(location.protocol==='file:')throw Error('自动识别请用 start-ai.cmd 启动本地服务，也可直接手工录入。')
 const source=await pdf(doc)
 try{
  return await recognizeImage(source,index,signal,2400,false,asImage)
 }finally{await source.destroy()}
}

export async function recognizeImage(source,index,signal,size=2400,details=false,asImage=false,area=null){
  signal.throwIfAborted()
  const page=await source.getPage(index+1)
  const base=page.getViewport({scale:1})
  const crop=area||{x:0,y:0,width:1,height:1}
  const scale=Math.min(size/Math.max(base.width*crop.width,base.height*crop.height),12000/Math.max(base.width,base.height))
  const viewport=page.getViewport({scale})
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(viewport.width*crop.width)
  canvas.height=Math.ceil(viewport.height*crop.height)
  const transform=area?[1,0,0,1,-viewport.width*crop.x,-viewport.height*crop.y]:undefined
  const ctx=canvas.getContext('2d')
  const task=page.render({canvasContext:ctx,viewport,transform,background:'white'})
  const abort=()=>task.cancel()
  signal.addEventListener('abort',abort)
  try{await task.promise}
  finally{signal.removeEventListener('abort',abort);page.cleanup()}
  signal.throwIfAborted()
  return asImage?jpeg(canvas):recognizeCanvas(canvas,signal,details)
}

function jpeg(canvas){
 return new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.9))
}

export async function recognizeAttachment(file,asImage=false){
 if(location.protocol==='file:')throw Error('图片文字识别需要通过 start-ai.cmd 启动本地服务')
 if(file.size>20*1024*1024)throw Error('图片超过 20 MiB')
 const bitmap=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 try{
  const scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height))
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  if(asImage)return await jpeg(canvas)
  return await recognizeCanvas(canvas,AbortSignal.timeout(30000))
 }finally{bitmap.close()}
}

async function recognizeCanvas(canvas,signal,details=false){
  const {width,height}=canvas
  const pixels=canvas.getContext('2d').getImageData(0,0,width,height).data
  const body=new Uint8Array(width*height)
  for(let i=0,j=0;i<body.length;i++,j+=4)body[i]=(pixels[j]*77+pixels[j+1]*150+pixels[j+2]*29)>>8
  canvas.width=canvas.height=0
  const response=await fetch('/api/ocr?width='+width+'&height='+height,{
   method:'POST',headers:{'X-Physics-Client':'workspace','Content-Type':'application/octet-stream'},body,signal})
  if(!response.ok)throw Error('请检查本地服务和 Windows OCR 语言包')
  const {text,confidence}=await response.json()
  if(!text?.trim())throw Error('未识别到文字')
  return details?{text,confidence}:text
}

async function classify(page,n){
 const raw=await pageText(page)
 const chars=raw.replace(/\s/g,'').length
 const unusualScript=(raw.match(/[\u1200-\u18AF\u2800-\u28FF\uA000-\uA4CF]/g)||[]).length
 let status='text',quality='正常'
 if(!chars){
  status=await hasInk(page)?'scan':'blank'
  quality=status==='scan'?'需要文字识别':'无可见正文'
 }else if((raw.match(/[\uFFFD\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\uE000-\uF8FF]/g)||[]).length/chars>0.02||unusualScript>=12&&unusualScript/chars>.035||/\(cid:\d+\)/i.test(raw))quality='疑似乱码'
 else if(chars<20)quality='文字较少'
 return {raw,chars,status,quality,pageNumber:n,ocrCandidate:status==='scan'||quality==='疑似乱码'}
}

function removeMargins(pages){
 const lines=pages.map(p=>p.raw.split('\n').map(t=>t.trim()).filter(Boolean))
 const frequency=new Map()
 const key=line=>line?.replace(/\s+/g,' ').replace(/(?:page\s*|第\s*)?\d+(?:\s*\/\s*\d+|\s*页)?$/i,'#')
 for(const part of lines){
  if(part.length<3)continue
  for(const token of new Set([key(part[0]),key(part.at(-1))])){
   frequency.set(token,(frequency.get(token)||0)+1)
  }
 }
 const threshold=Math.max(2,Math.ceil(pages.filter(p=>p.status==='text').length*0.6))
 return pages.map((p,i)=>{
  const part=lines[i]
  const repeated=line=>line.length<=90&&frequency.get(key(line))>=threshold&&!/^(?:第.+[章节]|chapter\s)/i.test(line)
  if(part.length>=3){
   if(repeated(part[0]))part.shift()
   if(repeated(part.at(-1))||/^(?:page\s*)?\d+(\s*\/\s*\d+)?$/i.test(part.at(-1)))part.pop()
  }
  const text=part.join('\n')
  return {...p,text,...fields(text,'第 '+(i+1)+' 页')}
 })
}

export async function parsePages(source,onProgress){
 const pages=[]
 for(let n=1;n<=source.numPages;n++){
  try{
   const page=await source.getPage(n)
   pages.push(await classify(page,n))
  }catch{
   pages.push({pageNumber:n,raw:'',chars:0,status:'failed',quality:'页面读取失败'})
  }
  onProgress?.(n,source.numPages)
 }
 return removeMargins(pages)
}
async function pdfStructure(source){
 const [metadata,items]=await Promise.all([source.getMetadata().catch(()=>null),source.getOutline().catch(()=>null)])
 const entries=[]
 function collect(list){
  for(const item of list||[]){
   if(entries.length>=32)return
   if(item.title?.trim()&&item.dest)entries.push(item)
   collect(item.items)
  }
 }
 collect(items)
 const outline=await Promise.all(entries.map(async item=>{
  try{
   const destination=typeof item.dest==='string'?await source.getDestination(item.dest):item.dest
   const ref=destination?.[0]
   const index=Number.isInteger(ref)?ref:ref?await source.getPageIndex(ref):-1
   if(index>=0&&index<source.numPages)return {title:item.title.trim().slice(0,120),page:index+1}
  }catch{}
 }))
 return {documentAuthor:metadata?.info?.Author?.trim()?.slice(0,120),documentTitle:metadata?.info?.Title?.trim().slice(0,160)||undefined,outline:outline.filter(Boolean)}
}

export async function indexFile(doc,onProgress,onStructure){
 if(/\.pdf$/i.test(doc.name)){
  const source=await pdf(doc)
  try{
   const pages=await parsePages(source,onProgress)
   if(onStructure)onStructure(await pdfStructure(source))
   return pages
  }finally{await source.destroy()}
 }
 const entries=paragraphs(doc.name,await doc.file.arrayBuffer())
 if(!entries.length)throw Error('没有可读内容')
 return entries.map((text,n)=>({text,...fields(text,locate(doc,n))}))
}
