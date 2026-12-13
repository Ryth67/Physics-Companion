import ids from './modelIds.json'

const tau=2*Math.PI
const radians=degrees=>degrees*Math.PI/180
export const sinc=x=>Math.abs(x)<1e-8?1-x*x/6:Math.sin(x)/x
export function intensity(theta,wavelength,gap,width,count=2){
 const q=Math.PI*Math.sin(theta)/wavelength
 const beta=gap*q
 // Reduce around the nearest principal maximum before taking the ratio.
 const reduced=beta-Math.round(beta/Math.PI)*Math.PI
 return (sinc(width*q)*sinc(count*reduced)/sinc(reduced))**2
}
export function squareWave(x,terms){
 let sum=0
 for(let k=0;k<terms;k++)sum+=Math.sin((2*k+1)*x)/(2*k+1)
 return 4*sum/Math.PI
}
export function jones(t,angle,axis,delay){
 const a=radians(angle-axis),b=radians(axis)
 const fast=Math.cos(a)*Math.cos(t),slow=Math.sin(a)*Math.cos(t-delay)
 return [fast*Math.cos(b)-slow*Math.sin(b),fast*Math.sin(b)+slow*Math.cos(b)]
}
const p=(id,label,min,max,step,initial)=>({id,label,min,max,step,initial})
const xAxis=(label,domain)=>({label,domain})
const curve=(name,assumptions,formula,parameters,x,y,evaluate,initial='由参数初值确定曲线。')=>
 ({name,assumptions,formula,parameters,x,y,evaluate,initial,method:'均匀采样解析式'})
const wavelength=p('lambda','波长 (nm)',400,700,5,550)
const width=p('a','缝宽 (μm)',1,8,.25,4)
const gap=p('d','缝中心间距 (μm)',8,28,.5,16)
const angle=xAxis('观察角 θ (°)',[-8,8])
const normalized=xAxis('I/I(0)',[0,1])
const fraunhofer='单色均匀相干照明、正入射、等宽矩形缝、标量夫琅禾费区；忽略偏振效应。sinc(u)=sin(u)/u。'
const diffraction=(name,formula,parameters,count)=>curve(name,fraunhofer,formula,parameters,angle,normalized,
 (x,v)=>intensity(radians(x),v.lambda/1000,v.d??0,v.a,count??v.n),'轴上各缝同相，强度归一化为 1。')
const delay=p('delta','相位延迟 (°)',-180,180,1,90)
const plate=(name,delta)=>({
 ...curve(name,'完全偏振的单色平面波；波片理想、无损且正入射。δ 是在场采用 cos(ωt) 约定时的慢轴延迟。',
  '\\mathbf{E}(t)=R(\\beta)[\\cos(\\alpha-\\beta)\\cos t,\\;\\sin(\\alpha-\\beta)\\cos(t-\\delta)]^{T}',
  [p('inc','入射线偏振角 α (°)',0,180,1,45),p('axis','快轴角 β (°)',0,180,1,0),...(delta==null?[delay]:[])],
  xAxis('Eₓ/E₀',[-1.06,1.06]),xAxis('Eᵧ/E₀',[-1.06,1.06]),
  (t,v)=>jones(t,v.inc,v.axis,delta??radians(v.delta)),
  '入射振幅归一化为 1；曲线从相位 t=0 开始。'),
 domain:[0,tau],parametric:true
})

export const models={
 wave:curve('简谐行波','线性、无衰减、匀速一维波；速度使用单位制 v=1。',
  'u(x,t)=A\\sin(2\\pi(x-t)/\\lambda)',
  [p('a','振幅',.1,2,.05,1),p('l','波长',.5,4,.1,2),p('t','时刻',0,8,.025,0)],
  xAxis('位置 x',[-4,4]),xAxis('位移 u',[-2,2]),(x,v)=>v.a*Math.sin(tau*(x-v.t)/v.l),
  't=0 时为 A sin(2πx/λ)，向 +x 传播。'),
 superposition:curve('两列相干波叠加','幅度相同、同频、同方向传播，截取同一时刻。',
  'u(x)=\\cos(2\\pi x/\\lambda)+\\cos(2\\pi x/\\lambda+\\delta)',
  [p('l','波长',.5,4,.1,2),delay],xAxis('位置 x',[-4,4]),xAxis('位移 u',[-2,2]),
  (x,v)=>Math.cos(tau*x/v.l)+Math.cos(tau*x/v.l+radians(v.delta)),'第一列波在 x=0 为波峰。'),
 double_slit:diffraction('双缝干涉与衍射包络','I/I(0)=\\operatorname{sinc}^{2}(q a)\\cos^{2}(qd),\\quad q=\\pi\\sin\\theta/\\lambda',[wavelength,width,gap],2),
 single_slit:diffraction('单缝衍射','I/I(0)=\\operatorname{sinc}^{2}(q a),\\quad q=\\pi\\sin\\theta/\\lambda',[wavelength,width],1),
 multi_slit:diffraction('等距多缝衍射','I/I(0)=\\operatorname{sinc}^{2}(qa)\\left[\\sin(Nqd)/(N\\sin(qd))\\right]^2,\\quad q=\\pi\\sin\\theta/\\lambda',[wavelength,width,gap,p('n','缝数',1,12,1,5)]),
 polarization:plate('偏振椭圆',null),
 quarter_wave:plate('四分之一波片（δ = π/2）',Math.PI/2),
 half_wave:plate('半波片（δ = π）',Math.PI),
 square_wave:curve('周期奇方波傅里叶级数','周期 2π、幅值 ±1 的奇方波；跳变处收敛到左右极限的平均。',
  'S_N(x)=\\frac4\\pi\\sum_{j=0}^{N-1}\\frac{\\sin((2j+1)x)}{2j+1}',
  [p('n','奇次谐波项数',1,25,1,5)],xAxis('相位 x',[-Math.PI,Math.PI]),xAxis('部分和',[-1.25,1.25]),
  (x,v)=>squareWave(x,v.n),'从第一项正弦开始，图中使用有限项。'),
 fourier_transform:curve('矩形窗的傅里叶变换','实矩形函数，采用 exp(−ikx) 的变换约定；展示归一化有符号振幅。',
  '\\widehat{f}(k)/\\widehat{f}(0)=\\operatorname{sinc}(ka/2)',
  [p('a','窗宽 a',.5,5,.1,2)],xAxis('角空间频率 k',[-16,16]),xAxis('归一化振幅',[-.25,1]),
  (x,v)=>sinc(x*v.a/2),'实空间窗关于零点居中，窗内值为 1。'),
 wave_packet:curve('高斯波包叠加','连续高斯波数分布；线性关系 ω(k)=vk，使用无色散的解析积分。',
  'u(x,t)=e^{-\\sigma_k^2(x-vt)^2/2}\\cos(k_0(x-vt))',
  [p('sigma','波数展宽 σₖ',.25,1.6,.05,.6),p('k','载波波数 k₀',2,9,.25,5),p('t','时刻 t（v=1）',0,4,.025,0)],
  xAxis('位置 x',[-10,10]),xAxis('波幅',[-1,1]),(x,v)=>{
   const r=x-v.t
   return Math.exp(-((v.sigma*r)**2)/2)*Math.cos(v.k*r)
  },'t=0 时包络中心位于 x=0，中心幅度为 1。'),
 ode:curve('欠阻尼振子的常微分方程解','单位质量，无外驱动，x″+2γx′+ω₀²x=0，ω₀=1 且 0≤γ≤0.9。',
  'x(t)=e^{-\\gamma t}\\big[\\cos(\\omega_d t)+(\\gamma/\\omega_d)\\sin(\\omega_d t)\\big],\\quad \\omega_d=\\sqrt{1-\\gamma^2}',
  [p('g','阻尼 γ',0,.9,.025,.2)],xAxis('时间 t',[0,16]),xAxis('位移 x',[-1,1]),(x,v)=>{
   const w=Math.sqrt(1-v.g*v.g)
   return Math.exp(-v.g*x)*(Math.cos(w*x)+v.g/w*Math.sin(w*x))
  },'初始位移为 1，初始速度为 0。'),
 eigenfunction:curve('无限深势阱的本征函数','一维无限深势阱，阱宽按 x/L 归一化，能量以 E₁ 为单位。',
  '\\sqrt{L}\\,\\psi_n(x)=\\sqrt{2}\\sin(n\\pi x/L),\\quad E_n/E_1=n^2',
  [p('n','本征态 n',1,12,1,2)],xAxis('位置 x/L',[0,1]),xAxis('√L ψₙ',[-1.5,1.5]),
  (x,v)=>Math.sqrt(2)*Math.sin(v.n*Math.PI*x),'定态空间波函数采用实相位。ψ(0)=ψ(L)=0。')
}
if(ids.some(id=>!Object.hasOwn(models,id))||ids.length!==Object.keys(models).length)throw Error('Model registry mismatch')

