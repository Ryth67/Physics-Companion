import {createCanvas} from '@napi-rs/canvas'

// Small deterministic PDFs. The raster page has no hidden text layer.
function scan(){
 const canvas=createCanvas(260,80)
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white'
 ctx.fillRect(0,0,260,80)
 ctx.fillStyle='black'
 ctx.font='24px Arial'
 ctx.fillText('Force = mass x a',10,45)
 const gray=ctx.getImageData(0,0,260,80).data.filter((_,i)=>i%4===0)
 return 'q 520 0 0 160 30 470 cm BI /W 260 /H 80 /CS /G /BPC 8 /F /AHx ID\n'+Buffer.from(gray).toString('hex')+'>\nEI Q'
}
const line=(text,y,x=36)=>'BT /F 13 Tf '+x+' '+y+' Td ('+text+') Tj ET\n'
export function pdf(pages,font='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'){
 const objects=['<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(4+2*i)+' 0 R').join(' ')+'] >>',
  font]
 for(const body of pages){
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F 3 0 R >> >> /Contents '+(objects.length+2)+' 0 R >>')
  objects.push('<< /Length '+body.length+' >>\nstream\n'+body+'\nendstream')
 }
 let data='%PDF-1.4\n'
 const offsets=[]
 objects.forEach((obj,i)=>{
  offsets.push(String(data.length).padStart(10,'0')+' 00000 n \n')
  data+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'
 })
 const start=data.length
 data+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.join('')
 return new TextEncoder().encode(data+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF')
}
export function fixtures(){
 const pages=['Inertia','Acceleration','Momentum'].map((title,i)=>
  line('Physics course',765)+line('Chapter '+(i+1)+' '+title,700)+line('Basic concepts of '+title,620)+line('Page '+(i+1),25))
 const image=scan()
 return {
  long:pdf(Array.from({length:120},(_,i)=>line('Lecture '+(i+1),700))),
  chinese:pdf(Array.from({length:4},()=>Array.from({length:28},(_,i)=>{
   const hex=Buffer.from('大学物理讲义 简谐振动与动量守恒 速度 加速度','utf16le').swap16().toString('hex')
   return 'BT /F 13 Tf 36 '+(750-i*24)+' Td <'+hex+'> Tj ET'
  }).join('\n')),'<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /FontDescriptor << /Type /FontDescriptor /FontName /STSong-Light /Flags 6 /Ascent 880 /Descent -120 /CapHeight 700 /ItalicAngle 0 /StemV 80 /FontBBox [-25 -254 1000 880] >> /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> >>] >>'),
  text:pdf(pages),scan:pdf([image]),mixed:pdf([pages[0],image,'1 g 0 0 600 800 re f',pages[1]]),
  columns:pdf([line('Left column: kinetic energy',720)+line('Right column: potential energy',720,320)+line('Left column: second line',690)+line('Right column: second line',690,320)+line('Left column: last line',660)+line('Right column: last line',660,320)]),
  formulas:pdf([['F = ma','E = mc^2','p = mv','F = -kx','v = dx/dt','a = dv/dt','P = Fv'].map((s,i)=>line(s,720-i*45)).join('')])
 }
}
