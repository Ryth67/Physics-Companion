export const titles=["穿过金箔","正电荷在哪里","一颗粒子的轨迹","从圆环到球带","靶核也会动","能量与元素","能量与深度","从能谱推测膜厚"]
const script=[
{"j":0,"k":0,"scene":[0,0],"heading":"一束带正电的粒子","lead":"从左边出发的亮点代表 α 粒子。","follow":"它们穿过狭缝，排成一束，射向中央的薄金箔。","formulas":[]},
{"j":0,"k":1,"scene":[1,0],"heading":"穿过金箔","lead":"先看金箔另一侧。多数粒子仍朝前飞。","follow":"再看束流边缘，有几条轨迹稍稍偏离了原来的方向。","formulas":[]},
{"j":0,"k":2,"scene":[1,1],"heading":"有一颗折回来了","lead":"现在慢放一次少见的散射。跟着金色轨迹看。","follow":"它竟然飞回了入射的一侧。是什么让它转了这么大的弯？","formulas":[]},
{"j":1,"k":0,"scene":[0,2],"heading":"把正电荷摊开","lead":"先看左图。假设正电荷均匀散布在整个原子里。","follow":"正电荷会排斥 α 粒子，但在这个模型里，一次经过只让它略微偏转。","formulas":[]},
{"j":1,"k":1,"scene":[1,2],"heading":"把正电荷集中起来","lead":"右图把同样多的正电荷集中在很小的区域里。","follow":"贴近这个区域的粒子受到很强的排斥，甚至能折回来。","formulas":[]},
{"j":1,"k":2,"scene":[0,1],"heading":"原子中央的一小块","lead":"把金箔放大，能看见一个个原子。再往里看。","follow":"正电荷集中的地方叫原子核。它只占极小的空间，所以很少有粒子能靠得足够近。","formulas":[]},
{"j":2,"k":0,"scene":[2,0],"heading":"留下原来的方向","lead":"单独看一颗粒子。暂时关掉电荷间的作用力。","follow":"记住这条直线。接下来用它作参照，看粒子偏了多少。","formulas":[]},
{"j":2,"k":1,"scene":[2,1],"heading":"轨迹开始弯曲","lead":"恢复电斥力。红箭头沿着两者的连线，指向远离核的一侧。","follow":"距离越小，排斥越强。粒子的运动方向也随之改变。","formulas":["F\\propto 1/r^2"]},
{"j":2,"k":2,"scene":[2,2],"heading":"看绿箭头的方向","lead":"绿箭头指向粒子此刻前进的方向。","follow":"红箭头指向受力方向。它从侧面推了一把，绿箭头就跟着转了。","formulas":[]},
{"j":2,"k":3,"scene":[2,3],"heading":"把入射线移近一点","lead":"核中心到原来那条直线的垂直距离，叫碰撞参数 b。","follow":"比较留下的几条轨迹。起初瞄得越准，最后转的弯越大。","formulas":[]},
{"j":2,"k":4,"scene":[2,4],"heading":"离得最近的一刻","lead":"这次粒子从旁边掠过。注意它离核最近时的绿箭头。","follow":"两者的距离暂时不再缩短，但粒子仍在横向运动。这里的实际间距才是最近接距离。","formulas":[]},
{"j":2,"k":5,"scene":[2,5],"heading":"正对着核飞来","lead":"现在让入射线正对核中心，碰撞参数为零。","follow":"这一次没有横向运动。两者靠近到一定距离，相对速度瞬间为零，然后分开。","formulas":[]},
{"j":2,"k":6,"scene":[2,6],"heading":"减速时的能量","lead":"靠近时，粒子要克服斥力，相对运动的动能逐渐减少。","follow":"这部分能量转成了电势能。远离时，电势能又转回动能。","formulas":["E=K+U"]},
{"j":3,"k":0,"scene":[3,0],"heading":"从一条线到一圈","lead":"把入射线绕束轴转一圈，始终保持相同的偏距。","follow":"粒子转过的角度相同，朝向各异。所有出射方向合起来，就形成了一个圆锥。","formulas":[]},
{"j":3,"k":1,"scene":[3,1],"heading":"选一条窄环","lead":"从迎着束流的方向看，把偏距相近的粒子圈出来。","follow":"它们来自一条窄环。束流均匀时，环的面积越大，选中的粒子就越多。","formulas":["d\\sigma=2\\pi b\\,|db|"]},
{"j":3,"k":2,"scene":[3,2],"heading":"同一批粒子的去向","lead":"想象在靶核周围放一个球形屏幕。","follow":"刚才那圈粒子落在一条球带上。球带面积除以半径的平方，叫作立体角。","formulas":["d\\Omega=2\\pi\\sin\\theta\\,|d\\theta|"]},
{"j":3,"k":3,"scene":[3,3],"heading":"把两边对应起来","lead":"接收范围大，收到的粒子自然也可能更多。怎样公平比较不同方向？","follow":"用入射圆环的面积除以出射球带的立体角。环很窄时，这个比值就近似等于微分散射截面。","formulas":["\\frac{d\\sigma}{d\\Omega}=\\frac b{\\sin\\theta}\\left|\\frac{db}{d\\theta}\\right|"]},
{"j":3,"k":4,"scene":[3,4],"heading":"回到最初的金箔","lead":"要转很大的弯，粒子一开始就得瞄得很准。","follow":"满足条件的入射区域很小。看右边的统计，粒子积累得越多，角分布就越清楚。","formulas":[]},
{"j":4,"k":0,"scene":[4,0],"heading":"先把核固定住","lead":"刚才我们一直盯着飞来的粒子。现在把目光移到靶核上。","follow":"为了看清差别，先把核固定在原地，再放开它。","formulas":[]},
{"j":4,"k":1,"scene":[4,1],"heading":"较轻的碳核","lead":"这次换成能自由运动的碳核。它也被推着动了起来。","follow":"靶核获得了动量，也带走了一部分动能。这个运动叫反冲。","formulas":["\\vec p_0=\\vec p_1+\\vec p_R"]},
{"j":4,"k":2,"scene":[4,2],"heading":"跟着质心一起看","lead":"把观察位置移到两个粒子的共同质心，跟着它一起运动。","follow":"从这里看，两者的动量始终大小相等、方向相反。","formulas":[]},
{"j":4,"k":3,"scene":[4,3],"heading":"回到实验室看金核","lead":"换成重得多的金核，再看它的反冲。","follow":"接下来把探测器固定在同一方向，只比较粒子折回来后还剩多少能量。","formulas":[]},
{"j":5,"k":0,"scene":[5,0],"heading":"同一个角度，不同的读数","lead":"让能量相同的粒子在不同材料表面散射，都在 170° 接收。","follow":"看刻度上的标记。从硅换到金，折回来的粒子保留了更多能量。","formulas":[]},
{"j":5,"k":1,"scene":[5,1],"heading":"遮住元素名称","lead":"每条刻线都代表一种材料的表面散射能量。","follow":"刚才金对应的读数最高。以后拿到未知样品，就能先用这张刻度表缩小范围。","formulas":[]},
{"j":6,"k":0,"scene":[6,0],"heading":"从表面折回","lead":"现在只看金膜。第一颗粒子刚到表面就折回来了。","follow":"它几乎没在膜里走动。能量的下降主要来自金核的反冲。","formulas":[]},
{"j":6,"k":1,"scene":[6,1],"heading":"多走一段路","lead":"第二颗粒子深入金膜才折返。比较两条路径的终点读数。","follow":"它进去和出来都要穿过材料，沿途也会损失能量，所以回来时剩得更少。","formulas":[]},
{"j":6,"k":2,"scene":[6,2],"heading":"从膜底折回","lead":"第三颗到达膜底附近，往返的路最长。","follow":"三颗粒子碰到的都是金核。仅仅因为深度不同，探测器就收到了不同的能量。","formulas":[]},
{"j":6,"k":3,"scene":[6,3],"heading":"把金膜加厚","lead":"横轴代表能量，曲线的高度表示有多少粒子落在这个能量范围。","follow":"膜越厚，最深处的粒子走得越远。金的信号向低能一侧展开，宽度就能帮我们估计膜厚。","formulas":[]},
{"j":7,"k":0,"scene":[7,0],"heading":"只看测到的曲线","lead":"现在把样品藏起来。先找曲线最右边明显下降的位置。","follow":"它对应能量较高的那批粒子。拿它和刚才的表面读数对照，选出可能的材料。","formulas":[]},
{"j":7,"k":1,"scene":[7,1],"heading":"试着搭一层薄膜","lead":"先猜一个厚度，算出这块假想样品的曲线。","follow":"比较两条曲线。下方的差值图把它们没对上的地方放大了。","formulas":[]},
{"j":7,"k":2,"scene":[7,2],"heading":"让两条曲线靠近","lead":"先保持材料不变，只调整薄膜厚度。","follow":"每试一个厚度，就比较一次预测和观测。差异较小的厚度更符合这组数据。","formulas":[]},
{"j":7,"k":3,"scene":[7,3],"heading":"揭开样品","lead":"把推测的结构和模拟样品并排看，比较各层的厚度。","follow":"最先看到的是一颗粒子折回来。现在，许多粒子带回的能量，连薄膜有多厚都能告诉我们。","formulas":[]}
]

// Seconds per shot. The renderer and seek bar use the same boundaries.
const lengths = [
  [8,15,20], [17,27,33], [7,11,10,21,15,11,15],
  [14,21,23,43,19], [9,15,20,16], [32,28], [15,20,23,32], [14,15,18,13],
]
let cursor=0
export const course=script.map(step=>{
  const start=cursor, duration=lengths[step.j][step.k]
  cursor+=duration
  return {...step,id:step.j+'-'+step.k,title:titles[step.j],start,duration,camera:step.j<2?'装置':'俯视'}
})
export const total=cursor
export function locate(seconds:number){
  const t=Math.max(0,Math.min(total,seconds))
  const index=course.findIndex(s=>t<s.start+s.duration)
  const g=index<0?course.length-1:index
  return {g,offset:t-course[g].start}
}
export const timecode=(t:number)=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
export const notes=[
 'α 粒子是带两个单位正电荷的氦核。实验记录它们离开金箔时的方向。',
 '两种模型有相同的总正电荷。比较时只改变电荷在空间中的分布。',
 '碰撞参数从核中心量到入射直线。最近接距离则要在真实轨道上找。试着接管实验并把 b 调到零。',
 '设束流均匀。圆环越大，入射数越多。球带越窄，出射方向越集中。用两者的比值比较不同方向。',
 '反冲核带走了动量和动能。换到质心系，两者的总动量为零。再切回实验室系观察读数。',
 '这里固定入射能量为 2 MeV、接收角为 170°。只比较表面散射，同一种元素埋在深处时读数会降低。',
 '从左到右读碰撞前、碰撞后和出射能量。比较同一种元素时，膜厚与探测器分辨率都会影响谱宽。',
 '差值为观测减预测。先比较高能边，再调膜厚。两条曲线接近时，仍可能存在其他可行结构。'
]
export function narration(g:number,t:number){
  const s=course[g], u=t/s.duration
  if(s.id==='0-2'){
    if(t<5)return ''
    if(t<9)return '沿着金色轨迹看，它又飞回了入射的一侧。'
    if(t<12)return '是什么让它转了这么大的弯？'
    if(t<16)return '再看一次。先顺着它原本的方向，想象它会飞到哪里。'
    return '接下来，试试两种不同的电荷分布。'
  }
  if(s.id==='3-3'){
    if(t<8)return '同一批粒子，从金色圆环出发，落在青色球带上。'
    if(t<16)return s.lead
    if(t<16)return '金色表示入射面积，青色表示接收范围。把前者除以后者。'
    return '把圆环逐渐缩窄，这个比值就趋近于微分散射截面。'
  }
  if(s.id==='5-1'&&u>.77)return '从左到右依次是硅、钛、铜、银和金。'
  return u<(s.id==='0-1'?.53:.46)?s.lead:s.follow
}
export function equation(g:number,u:number){
  const step=course[g]
  if(step.id==='3-3'){
    const area=String.raw`{\color{#ffca7c}2\pi b\lvert db\rvert}`
    const band=String.raw`{\color{#79edda}2\pi\sin\theta\lvert d\theta\rvert}`
    if(u<.19)return ''
    if(u<.37)return area
    const ratio='\\frac{'+area+'}{'+band+'}'
    return u<.67?ratio:step.formulas[0]
  }
  const f=step.formulas[0]
  if(!f||u<.6)return ''
  return step.j===3?'\\color{'+(step.k===1?'#ffca7c':'#79edda')+'}'+f:f
}
