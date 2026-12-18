// Original three-page exercise. No imported course files, embedded fonts or metadata.
import {pdf} from './pdf-fixtures.mjs'
import {writeFileSync} from 'node:fs'
const sheets=[
 ['位移与回复力','把小车放到一根水平轻弹簧的自由端。','从平衡位置量起，向右取正方向。','F = -kx','在弹性限度内，拉得越远，回复力越大。','试一试：把小车推向左侧，力指向哪里？'],
 ['简谐振动的动力学方程','无摩擦的水平轨道上，只有弹簧提供水平力。','把回复力代入牛顿第二定律，得到','ma = -kx     a = -(k/m)x','加速度与非零位移方向相反，大小与位移大小成正比。','经过平衡点时，加速度为零，速率达到最大值。'],
 ['弹簧振子的振动周期','比较运动方程和简谐振动标准方程，得到','ω² = k/m     T = 2π/ω','T = 2π√(m/k)','振动周期由质量和弹簧的劲度系数决定。','保持弹簧不变，质量变为四倍，周期变为两倍。']
]
const pages=sheets.map((lines,i)=>{
 const commands=['0.12 0.32 0.48 rg 48 695 502 2 re f']
 for(const [n,line] of [...lines,'物理练习   /   0'+(i+1)].entries()){
  const hex=Buffer.from(line,'utf16le').swap16().toString('hex')
  commands.push('BT /F '+(n===0?24:n===3?21:14)+' Tf 48 '+[720,640,596,516,430,365,52][n]+' Td <'+hex+'> Tj ET')
 }
 return commands.join('\n')
})
writeFileSync('src/spring-demo.pdf',pdf(pages,'<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /FontDescriptor << /Type /FontDescriptor /FontName /STSong-Light /Flags 6 /Ascent 880 /Descent -120 /CapHeight 700 /ItalicAngle 0 /StemV 80 /FontBBox [-25 -254 1000 880] >> /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> >>] >>'))
writeFileSync('src/spring-demo.json',JSON.stringify(sheets.map(lines=>lines.join('\n')),null,2)+'\n')
