import {ray,thickness,type Layer,type Config} from './core'
import {fmt,colors} from './plots'

// Expand the selected layer; preserve the true path lengths for the physics.
export function compareDepth(c:Config,layers:Layer[],depth:number){
  const total=thickness(layers)
  const d=Math.max(0,Math.min(total,depth))
  const index=layers.findIndex((l,k)=>l.nm>0&&d<=thickness(layers.slice(0,k+1)))
  const start=thickness(layers.slice(0,index)),end=start+layers[index].nm
  const rays=[start,d,end].map(z=>ray(c,layers,z,index))
  return {index,start,end,rays,total}
}

export function depthPanel(c:Config,layers:Layer[],depth:number){
  const {index,start,end,rays,total}=compareDepth(c,layers,depth)
  const q=rays[1], incoming=c.energy*1000
  const stops=['上界','选中','下界']
  const inks=['#ffd180','#61ebd1','#b7bcff']
  const film=layers[index]
  // Normalised drawing coordinates only. The labels report absolute depth.
  let bands='',paths=''
  for(let n=0;n<3;n++){
    const r=rays[n],x=85+n*170,y=59+86*(r.depth-start)/film.nm
    const color=inks[n]
    bands+='<g transform="translate('+x+' 0)" text-anchor="middle" fill="'+color+'"><text y="16">'+stops[n]+' · '+fmt(r.depth,1)+' nm</text><text y="36" font-weight="bold">'+fmt(r.out,1)+' keV</text></g>'
    paths+='<g transform="translate('+x+' 0)"><path id="'+(n===1?'samplePath':'track'+n)+'" d="M-32 44 L0 '+y+' L32 44" fill="none" stroke="'+color+'" stroke-width="'+(n===1?2.8:1.6)+'"/><circle cy="'+y+'" r="4" fill="'+color+'"/><path d="M26 48L32 44L33 52" stroke="'+color+'" fill="none"/></g>'
  }
  const z=59+86*(q.depth-start)/film.nm
  const tabs=layers.map((l,k)=>'<button type="button" data-layer="'+k+'" '+(!l.nm?'disabled':'')+' aria-pressed="'+(k===index)+'">'+l.el+' '+l.nm+' nm</button>').join('')
  return '<div class="depthLab"><div class="probe"><div class="strata">'+tabs+'</div>'+
  '<svg id="probe" viewBox="0 0 510 160" role="img" aria-label="拖动中间的散射点，比较同层三个深度的返回能量">'+
  '<rect y="59" width="510" height="86" fill="'+colors[index+1]+'" opacity=".21"/><path d="M0 59H510M0 145H510" stroke="'+colors[index+1]+'"/>'+
  '<path d="M0 '+z+'H510" stroke="#63dec8" stroke-dasharray="5 5" opacity=".64"/>'+bands+paths+
  '<circle id="pin0" r="3.5" fill="#ffd180"/><circle id="pin2" r="3.5" fill="#b7bcff"/><circle id="sampleDot" r="4" fill="white"/></svg></div>'+
  '<div class="loss"><b>'+q.el+' · '+fmt(q.depth,1)+' nm</b>　<span>返回 '+fmt(q.out,1)+' keV'+(q.out<100?' · 低于计数阈值':'')+'</span>'+
  '<input type="range" aria-label="连续改变散射深度" id="probeRange" min="0" step=".1" max="'+total+'" value="'+q.depth+'">'+
  '<div>入射 '+fmt(incoming,0)+'　→　碰撞前 '+fmt(q.pre,1)+'　→　碰撞后 '+fmt(q.post,1)+'</div>'+
  '<div>沿途损失 '+fmt(incoming-q.pre+q.post-q.out,1)+'　反冲 '+fmt(q.recoil,1)+' keV</div>'+
  '<div>本层能量跨度 '+fmt(rays[0].out-rays[2].out,1)+' keV</div>'+
  '<small>拖动截面或点选能谱 · 层内放大示意，角度未按比例</small></div></div>'
}

