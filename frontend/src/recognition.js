// Only suggest script marks for adjacent glyphs with a clear baseline and size change.
// Keep the original extraction and all of its offsets untouched.
export function scriptHints(items){
 const hints=[]
 let base
 for(const glyph of items){
  if(!glyph.str?.trim())continue
  const {transform,height,str}=glyph
  if(!transform||transform[1]||transform[2]||!height){base=null;continue}
  if(base&&!base.hasEOL&&/[a-zA-Zα-ωΑ-Ω)]$/.test(base.str)&&/^[a-zA-Z0-9α-ωΑ-Ω+-]{1,4}$/.test(str)){
   const gap=(transform[4]-base.transform[4]-base.width)/base.height
   const shift=(transform[5]-base.transform[5])/base.height
   const ratio=height/base.height
   if(gap>=-.15&&gap<.32&&ratio>=.43&&ratio<=.86&&Math.abs(shift)>=.15&&Math.abs(shift)<=.75){
    const formula=base.str.slice(-1)+(shift>0?'^':'_')+'{'+str+'}'
    if(!hints.includes(formula))hints.push(formula)
   }
  }
  base=glyph
  if(hints.length===12)break
 }
 return hints
}

export function auditText(text,original=''){
 const warnings=[]
 if(/【待核对】|�|\(cid:\d+\)|[\uE000-\uF8FF]/.test(text))warnings.push('含待核对标记或异常字符')
 if((text.match(/(?<!\\)\$/g)||[]).length%2)warnings.push('公式定界符未配对')
 let braces=0
 for(const m of text.matchAll(/(?<!\\)[{}]/g)){
  braces+=m[0]==='{'?1:-1
  if(braces<0)break
 }
 if(braces)warnings.push('花括号未配对')
 if(original.trim()){
  const signs=[['减号',/[-−]/g],['积分号',/∫|\\int\b/g],['等号',/=/g],['上标',/\^/g],['下标',/_/g]]
  for(const [name,pattern] of signs){
   const previous=original.match(pattern)?.length||0
   const current=text.match(pattern)?.length||0
   if(previous!==current)warnings.push(name+' '+previous+' → '+current)
  }
 }
 return warnings
}

export function rectangle(start,end){
 return {x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),
  width:Math.abs(end.x-start.x),height:Math.abs(end.y-start.y)}
}
