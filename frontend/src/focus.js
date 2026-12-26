// Offsets refer to the exact transcript used for citations, including whitespace.
export function neighborhood(raw,{offset,length}){
 const end=offset+length
 let left=Math.max(0,offset-400),right=Math.min(raw.length,end+240)
 if(/[\uDC00-\uDFFF]/.test(raw[left]))left++
 if(/[\uD800-\uDBFF]/.test(raw[right-1]))right--
 return {selection:raw.slice(offset,end),before:raw.slice(left,offset),after:raw.slice(end,right)}
}

const patterns=[
 [/sin|小角|正弦|余弦|cos/i,/≈|近似|simeq|approx|小角/,'这里忽略了角度的哪一阶项？角度增大时误差怎样变化？'],
 [/u_?\{?xx|∂²|二阶导/,/张力|弦|斜率/,'两端张力的竖直分量相减，为什么留下位移的二阶空间导数？'],
 [/2\s*(?:π|\\pi)|傅里叶|Fourier/i,/变换|频谱|积分|Fourier/i,'按讲义的正逆变换约定，归一化系数分配在哪一步？'],
 [/F\(\w[-+]|平移/,/频域|平移|调制/,'从指数的符号怎样判断频谱的平移方向？'],
 [/I|光强/,/相干|干涉|双缝/,'把两束同偏振相干光的相位差改成 π，交叉项和总光强怎样变化？'],
 [/E|能量/,/发射|跃迁|吸收/,'怎样从初末态能量的顺序判断光子能量的符号？'],
 [/留数|半圆|小圆弧/,/积分|极点|绕行/,'小圆弧的绕行方向怎样影响这一项的符号？'],
 [/边界|u\(|u_x/,/绝热|无热流/,'绝热端约束的是温度还是温度梯度？怎样从热流推出？'],
 [/散射|质心|E_/,/散射|靶核/,'这里的能量属于哪个参考系？靶核反冲怎样影响结果？']
]
export function localQuestions({selection,before,after}){
 const text=before.slice(-130)+selection+after.slice(0,90)
 const label='「'+selection.replace(/\s+/g,' ').slice(0,32)+(selection.length>32?'…':'')+'」'
 const questions=patterns.filter(([focus,context])=>focus.test(selection)&&context.test(text)).map(([, ,q])=>q)
 if(questions.length)questions[0]=label+'中，'+questions[0]
 const previous=before.trim().split(/[。；\n]/).filter(s=>/≈|=|∝|定义|设|假定/.test(s)).at(-1)
 if(previous&&previous.length<=42)questions.push('从「'+previous.replace(/\$/g,'')+'」到'+label+'，中间省略了哪一步？')
 if(/≈|simeq|approx/.test(selection))questions.push(label+' 的小参数是什么，何时不能这样近似？')
 return questions
}

// Use the same source spans in the analysis panel and in follow-up Tutor requests.
export function derivationSources(doc,page,range){
 const current=doc.pages[page]
 const raw=current.raw??current.text
 const {selection,before,after}=neighborhood(raw,range)
 const sources=[]
 function add(i,offset,text,role){
  if(!text.trim()||sources.some(s=>s.text.includes(text)))return
  const p=doc.pages[i]
  const origin=p.corrected?'校对文本':p.ocr?'OCR 待核对':/疑似乱码|识别存疑/.test(p.quality)?'识别存疑':'原文'
  sources.push({page:i+1,offset,text,role,origin})
 }
 add(page,range.offset,selection,'选段')
 add(page,range.offset-before.length,before,'选段前文')
 add(page,range.offset+range.length,after,'选段后文')
 const local=before+selection+after
 const numbers=new Set([...local.matchAll(/(?:由|代入|利用|根据|式|公式|见|将)\s*[（(](\d+(?:[.-]\d+)*)[)）]/g)].map(m=>m[1]))
 const symbols=new Set(selection.match(/\\[a-zA-Z]+|[A-Za-zα-ωΑ-Ω]/g)||[])
 const candidates=[]
 for(let i=page;i>=Math.max(0,page-(numbers.size?8:2));i--){
  const p=doc.pages[i]
  const text=p.raw??p.text
  const end=i===page?range.offset-before.length:text.length
  if(!end)continue
  const earlier=text.slice(0,end)
  let previousLine
  for(const line of earlier.matchAll(/[^\n]+/g)){
   let value=line[0],start=line.index
   const label=value.match(/(?:[（(]|\\tag\{)(\d+(?:[.-]\d+)*)[)）}]\s*\$*\s*$/)
   const numbered=label&&numbers.has(label[1])
   if(numbered&&label[0]===value.trimStart()&&previousLine&&line.index-previousLine.index-previousLine[0].length<=2){
    start=previousLine.index
    value=earlier.slice(start,line.index+value.length)
   }
   previousLine=line
   const referenced=numbered&&/[=≈∝⇒]/.test(value)
   const premise=/定义|记为|假设|条件|设|令|取|忽略|近似|边界|满足/.test(value)
   const formula=/[=≈∝⇒]|\\(?:approx|equiv|simeq)/.test(value)
   if(!referenced&&(!premise&&!formula||i<page-2))continue
   const shared=(value.match(/\\[a-zA-Z]+|[A-Za-zα-ωΑ-Ω]/g)||[]).some(s=>symbols.has(s))
   if(!referenced&&!shared&&(!premise||end-line.index>1200))continue
   const score=(referenced?100:0)+(premise?5:0)+(shared?4:0)-(page-i)*2
   const length=Math.min(value.length,550)
   let offset=start+(referenced?value.length-length:0)
   let stop=offset+length
   if(/[\uDC00-\uDFFF]/.test(text[offset]))offset++
   if(/[\uD800-\uDBFF]/.test(text[stop-1]))stop--
   candidates.push({i,offset,score,text:text.slice(offset,stop),
    role:referenced?'引用公式':premise?'定义与条件':'前置公式'})
  }
 }
 candidates.sort((a,b)=>b.score-a.score||b.i-a.i||b.offset-a.offset)
 const base=sources.length
 for(const item of candidates){
  if(sources.length>=base+2)break
  add(item.i,item.offset,item.text,item.role)
 }
 if(before.trim().length<120&&page>0&&!sources.some(s=>s.page===page)){
  const previous=doc.pages[page-1]
  const text=previous.raw??previous.text
  const tail=text.slice(-400).replace(/^[\uDC00-\uDFFF]/,'')
  if(!/^(目录|参考文献)/.test(tail.trim()))add(page-1,text.length-tail.length,tail,'上页结尾')
 }
 return sources
}
