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
