import rawPages from './spring-demo.json'
import sample from './spring-demo.pdf?inline'
export const courses = [
 {name:'大学物理（上）', chapters:['质点运动学','牛顿运动定律','动量与能量','刚体的转动','简谐振动','机械波']},
 {name:'大学物理（下）', chapters:['静电场','恒定磁场','电磁感应','电磁振荡']}
]
export const modes = ['常规教学','苏格拉底式引导','分级提示','完整讲解','考试训练']
export const levels = ['Beginner','Standard','Expert']
export const types = ['教师讲义','教材','辅助理解材料','习题与试卷','用户个人笔记']
export const sampleDoc = {
 id:'sample',revision:'spring-demo-v2',name:'简谐振动 · 示例讲义.pdf',type:types[0],course:0,chapter:4,src:sample,
 pages:[
 {title:'位移与回复力',text:'从平衡位置量起，向右取正方向。',formula:'F=-kx',steps:'弹簧伸长时向左拉，压缩时向右推。',meaning:'负号表示回复力始终指向平衡位置。',condition:'水平轻弹簧，形变在弹性限度内。',exercise:'当位移为负时，回复力的符号是什么？'},
 {title:'简谐振动的动力学方程',text:'加速度与非零位移方向相反，大小与位移大小成正比。',formula:'ma=-kx\\quad\\Rightarrow\\quad a=-\\frac{k}{m}x',steps:'由胡克定律和牛顿第二定律得到上式。',meaning:'离平衡位置越远，加速度的大小越大。',condition:'忽略摩擦和阻尼，弹簧满足胡克定律。',exercise:'经过平衡位置时，速度和加速度都为零吗？'},
 {title:'振动周期',text:'振动周期由质量和弹簧的劲度系数决定。',formula:'T=2\\pi\\sqrt{m/k}',steps:'将运动方程与简谐振动标准方程比较，可得角频率。',meaning:'增大质量会延长周期，增大劲度系数会缩短周期。',condition:'理想线性弹簧，自由振动。',exercise:'保持劲度系数不变，将质量增至四倍，周期怎样改变？'}
 ]}
export const question='为什么简谐振动中，加速度总是与位移方向相反？'
const responses=[
 '把弹簧想成一只把物块拉回中间的手。向右拉，松手时它就向左加速。\n\n1. $x$ 是离开平衡位置的有向距离，$k$ 表示弹簧有多硬。\n2. 回复力 $F=-kx$ 中的负号表示方向相反。\n3. 用力除以质量 $m$ 就得到加速度 $a=F/m$。\n\n如果改为向左压缩弹簧呢？',
 '回复力指向平衡位置。由 $ma=-kx$ 得 $a=-(k/m)x$，所以加速度与非零位移反向。在平衡位置，二者均为零。',
 '**从牛顿第二定律出发**，忽略阻尼和外驱动，在胡克定律成立的范围内有\n\n$$m\\ddot x=-kx\\quad\\Rightarrow\\quad\\ddot x+\\omega^2x=0,\\quad\\omega=\\sqrt{k/m}.$$\n\n通解为 $x=A\\cos(\\omega t+\\phi)$。对时间求两次导数即得 $a=-\\omega^2x$。在平衡位置加速度为零，在端点其大小为 $\\omega^2 A$。\n\n也可从势能 $U=kx^2/2$ 出发，用 $F=-dU/dx$ 得到相同结果。当 $k\\to0^+$ 时，周期趋向无穷。'
]
export function demo(level,style,deep,step){
 if(deep) return responses[2]+'\n\n**量纲检查**　$k/m$ 的量纲为 $\\mathrm{s}^{-2}$，乘以位移后恰为加速度。'
 if(style===1) return ['先看物块被拉到右边的情形。松手后，弹簧会把它推向哪里？','取向右为正，当 $x>0$ 时，$F=-kx$ 的符号是什么？','由 $m\\ddot x=-kx$，你能从势能曲率解释稳定性吗？'][level]
 if(style===2) return ['提示 1 · 标出平衡位置和位移的正方向。','提示 2 · 写出回复力 $F=-kx$。','提示 3 · 代入 $ma=F$，比较 $a$ 与 $x$ 的符号。'][Math.min(step,2)]
 if(style===4) return sampleDoc.pages[level].exercise+' 请先独立作答。'
 return responses[level]+(style===3?'\n\n**检验**　代入 $x<0$，得到 $a>0$，符合物块向右加速的情形。':'')
}


sampleDoc.pages.forEach((p,i)=>p.raw=rawPages[i])
