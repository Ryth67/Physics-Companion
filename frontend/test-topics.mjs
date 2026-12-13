// Build a self-contained browser fixture from the production bundle.
// Run after npm run offline. Use a temporary browser profile for screenshots.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const tex=String.raw
const examples=[
 ['Euler 公式','复指数为什么同时包含余弦和正弦？',[
 ['从复指数的幂级数出发',tex`e^{i\theta}=\sum_{n=0}^\infty\frac{(i\theta)^n}{n!}`, '对实数 θ，将虚数单位与角度的乘积代入指数函数。'],
 ['按奇偶次幂分组',tex`\begin{aligned}e^{i\theta}&=\sum_{k=0}^\infty\frac{(-1)^k\theta^{2k}}{(2k)!}\\&\quad+i\sum_{k=0}^\infty\frac{(-1)^k\theta^{2k+1}}{(2k+1)!}\end{aligned}`,'级数绝对收敛，可以重排。偶次项为实数，奇次项为纯虚数。'],
 ['识别三角函数',tex`e^{i\theta}=\cos\theta+i\sin\theta`,'对照余弦和正弦的泰勒级数，得到单位圆上点的复数表示。']],
 [['复数相乘为什么对应旋转？','单位复数相乘时，相位相加。'],['怎样表示简谐振动？','旋转相量的实部给出余弦振动。']]],
 ['杨氏双缝干涉','两束相干光为什么形成明暗相间的条纹？',[
 ['建立两束光的电场表达式',tex`\begin{aligned}E_1&=A\cos\omega t\\E_2&=A\cos(\omega t+\delta)\end{aligned}`,'取同频、同偏振、等幅的两束光，观察点处相位差固定。'],
 ['叠加电场',tex`E_1+E_2=2A\cos\frac{\delta}{2}\cos\left(\omega t+\frac{\delta}{2}\right)`,'用和差化积，合振幅随相位差变化。'],
 ['计算时间平均光强',tex`I=4I_0\cos^2\frac{\delta}{2}`,'同一介质中，光强正比于电场平方的时间平均值。这里 $I_0$ 为单束光强。'],
 ['确定亮纹和暗纹',tex`\delta=2m\pi\quad\text{或}\quad(2m+1)\pi`,'整数 m 对应的两组相位差分别给出亮纹和暗纹。光程差随位置改变，形成条纹。']],
 [['两束光不等强时还有暗纹吗？','相消位置会留下振幅之差。'],['偏振正交时会怎样？','电场内积决定光强中的干涉项。']]],
 ['Fourier 变换','怎样从离散的频率分量过渡到连续频谱？',[
 ['在有限区间作周期延拓',tex`c_n=\frac1T\int_{-T/2}^{T/2} f(t)e^{-i\omega_n t}\,dt`,'取快速衰减的光滑函数，在长度为 T 的区间上向正交复指数投影。'],
 ['提取频率间距',tex`\omega_n=n\Delta\omega,\quad\Delta\omega=\frac{2\pi}{T},\quad F_T(\omega_n)=T c_n`,'区间越长，频率采样越密。'],
 ['重写级数',tex`f(t)=\frac1{2\pi}\sum_n F_T(\omega_n)e^{i\omega_n t}\Delta\omega`,'在区间内部将系数代回，得到频域求和。'],
 ['取连续极限',tex`\begin{aligned}F(\omega)&=\int_{\mathbb R} f(t)e^{-i\omega t}\,dt\\f(t)&=\frac1{2\pi}\int_{\mathbb R} F(\omega)e^{i\omega t}\,d\omega\end{aligned}`,'取 Schwartz 函数，在可控的衰减条件下使周期趋于无穷，得到连续的变换对。']],
 [['为什么需要正交性？','投影到指定频率时，其他频率的积分消失。'],['动量表象怎样得到？','平面波展开将位置波函数变换到动量空间。']]]
]
const samples=examples.map(([topic,q,rows,ideas],i)=>{
 const steps=rows.map(([goal,formula,operation],j)=>({goal,formula,operation,meaning:operation,basis:operation,conditions:rows[0][2],citations:[],phase:j===0?'A':j===rows.length-1?'C':'B'}))
 const relations=steps.slice(1).map((s,j)=>({start:j+1,end:j+2,kind:'推导得到',basis:s.operation,conditions:steps[0].operation,citations:[]}))
 const insights=ideas.map(([exploration,connection])=>({exploration,connection,rigor:'依赖条件',conditions:steps[0].operation}))
 return {messages:[{q,id:'topic'+i,content:steps.at(-1).operation,references:[],suggestions:ideas.map(v=>v[0]),construction:{topic,recommended:1,paths:[{title:topic,entry:q,steps,relations}],insights}}],draft:''}
})
function inspect(){
 const one=s=>document.querySelector(s)
 const sample=samples[Number(location.hash.slice(1))||0]
 const memory=new Map([['pc-conversations',JSON.stringify({'0-4:fixture':sample})]])
 Object.defineProperty(window,'localStorage',{value:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}})
 addEventListener('load',()=>setTimeout(()=>{
  one('[title="对话历史"]').click()
  setTimeout(()=>{
   one('.historyRow button').click()
   setTimeout(async()=>{
    await document.fonts.ready
    const article=one('.workspace article')
    const ok=one('.studyGrid')&&!one('.formulaFallback')&&article.scrollWidth<=article.clientWidth+1&&
      document.documentElement.scrollWidth<=innerWidth&&one('.ideas').offsetWidth>0===(innerWidth>=960)&&
      (one('.spectrum').offsetWidth>0)===(innerWidth>=960)&&!one('.explore').open
    document.title=(ok?'PASS':'FAIL')+' '+innerWidth+' '+article.scrollWidth
    if(!ok)document.body.prepend(document.title)
    parent.postMessage(document.title,'*')
   },300)
  },150)
 },200))
}
mkdirSync('../output/v090',{recursive:true})
const fixture='<script>const samples='+JSON.stringify(samples)+';('+inspect.toString()+')()</script>'
writeFileSync('../output/v090/topics.html',readFileSync('../Physics-Companion.html','utf8').replace('<head>',()=>'<head><meta charset="utf-8">'+fixture))
writeFileSync('../output/v090/mobile.html',`<!doctype html><body style="margin:0"><iframe width="390" height="844" style="border:none"></iframe><script>
addEventListener('message',e=>document.title=e.data)
document.querySelector('iframe').src='topics.html'+location.hash
</script>`)
