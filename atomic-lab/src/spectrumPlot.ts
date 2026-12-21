import {binSize} from "./core"

// The fine prediction is in 1 keV channels; sum five to match each measured bin.
export function regroup(fine:number[]){
  const bins:number[]=[]
  for(let i=0;i<fine.length;i+=binSize)
    bins.push(fine.slice(i,i+binSize).reduce((a,b)=>a+b,0))
  return bins
}

export function spectrumPlot(width:number,height:number,fine:number[],counts:number[],marks:number[],zoom:boolean){
  const w=Math.max(260,Math.round(width)), h=Math.max(130,Math.round(height))
  const left=w<450?38:51, right=w-22, top=13, base=h-31
  const selected=zoom&&marks[0]>=100
  const extent=counts.length*binSize
  const first=counts.findIndex((v,j)=>v>0||fine[j*binSize]>0.002)
  const lo=selected?Math.max(0,marks[2]-45):Math.max(0,Math.floor((first*binSize-100)/100)*100)
  const hi=selected?Math.min(extent,marks[0]+45):extent
  const X=(v:number)=>left+(right-left)*(v-lo)/(hi-lo)
  let peak=1
  const points:Array<[number,number]>=[]
  for(let j=0;j<counts.length;j++){
    const v=(j+.5)*binSize
    if(v<lo||v>hi)continue
    peak=Math.max(peak,counts[j])
    if(counts[j]>0)points.push([v,counts[j]])
  }
  const start=Math.max(0,Math.floor(lo)-1),end=Math.min(fine.length,Math.ceil(hi)+1)
  for(let j=start;j<end;j++)peak=Math.max(peak,fine[j]*binSize)
  const unit=10**Math.floor(Math.log10(peak/4))
  const step=Math.max(1,Math.ceil(peak/4/unit)*unit)
  const Y=(v:number)=>base-(base-top)*v/(step*4)
  let grid='',path=''
  for(let j=0;j<=4;j++){
    const y=Y(j*step)
    grid+='<path d="M'+left+' '+y+'H'+right+'" stroke="currentColor" opacity=".15"/><text x="'+(left-8)+'" y="'+(y+4)+'" text-anchor="end">'+(j*step)+'</text>'
  }
  const ticks=Math.max(2,Math.min(10,Math.floor((right-left)/86)))
  for(let j=0;j<=ticks;j++){
    const v=lo+j*(hi-lo)/ticks,x=X(v)
    grid+='<path d="M'+x+' '+base+'v4" stroke="currentColor"/><text x="'+x+'" y="'+(base+20)+'" text-anchor="middle">'+Math.round(v)+'</text>'
  }
  for(let j=start;j<end;j++)path+=(j===start?'M':'L')+X(j+.5).toFixed(2)+' '+Y(fine[j]*binSize).toFixed(2)
  const dots=points.map(([x,y])=>'<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="1.9"/>').join('')
  const guides=marks.map((v,j)=>v<lo||v>hi||v<100?'':'<path d="M'+X(v)+' '+top+'V'+base+'" stroke="'+['#d19632','#16b99e','#9386de'][j]+'" stroke-dasharray="'+(j===1?'none':'4 4')+'" stroke-width="'+(j===1?1.8:1.25)+'"/>').join('')
  return '<svg data-plot="spec" data-left="'+left+'" data-right="'+right+'" data-lo="'+lo+'" data-hi="'+hi+'" role="img" aria-label="返回能谱，横轴为能量 keV，纵轴为每 5 keV 计数" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" fill="currentColor" font-size="12">'+grid+
    '<path d="'+path+'V'+base+'H'+left+'Z" fill="#219f91" opacity=".10"/>'+guides+
    '<path d="'+path+'" fill="none" stroke="#20aa99" stroke-width="2" stroke-linejoin="round"/><g fill="#8195ae" opacity=".85">'+dots+'</g></svg>'
}
